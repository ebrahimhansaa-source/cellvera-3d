import type { Request, Response } from 'express';
import { config } from '../config';
import { log } from '../lib/logger';
import { queue } from '../lib/queue';
import { markPush, setHistoryId } from './state';
import { syncFromHistory } from './sync';
import { ingestMessage } from './processor';
import type { NewMessage } from '../types';

/**
 * Pub/Sub push endpoint (spec §3.5): ACK fast, process async.
 *
 * The body is the standard Pub/Sub push envelope; message.data is base64 JSON
 * { emailAddress, historyId }. The historyId is a WATERMARK, not the message —
 * we hand the real work (history.list -> messages.get -> classify) to the
 * background queue and return 200 immediately.
 */
export async function pubsubPushHandler(req: Request, res: Response): Promise<void> {
  // Only Pub/Sub (which knows the shared token) may post here.
  if (req.query.token !== config.gmail.pushToken) {
    res.status(401).send('unauthorized');
    return;
  }

  try {
    const message = req.body?.message;
    const dataB64 = message?.data;
    if (!dataB64) {
      // Malformed but ack anyway so Pub/Sub doesn't hot-loop retrying it.
      log.warn('Pub/Sub push had no message.data');
      res.status(204).end();
      return;
    }
    const decoded = JSON.parse(Buffer.from(dataB64, 'base64').toString('utf8')) as {
      emailAddress?: string;
      historyId?: string | number;
    };
    const newHistoryId = decoded.historyId != null ? String(decoded.historyId) : undefined;

    await markPush();
    // ACK first; do the fetch/classify off the request path.
    queue.enqueue(() => syncFromHistory(newHistoryId).then(() => undefined));

    res.status(204).end();
  } catch (err) {
    // Still ACK: a 5xx makes Pub/Sub redeliver, which (because ingestion is
    // idempotent) is safe but noisy. We log and move on.
    log.error('Pub/Sub push handler error', { err: String(err) });
    res.status(204).end();
  }
}

/**
 * DEV-only simulator: lets you POST a fake inbound email as JSON so the whole
 * pipeline (dedup -> classify -> task) can be exercised without Gmail/Pub/Sub.
 * Disabled when DEV_MODE is off.
 */
export async function simulateInboundHandler(req: Request, res: Response): Promise<void> {
  if (!config.devMode) {
    res.status(404).send('not found');
    return;
  }
  const b = req.body ?? {};
  const msg: NewMessage = {
    gmail_message_id: String(b.gmail_message_id ?? `sim-${Date.now()}-${Math.round(Math.random() * 1e6)}`),
    thread_id: String(b.thread_id ?? `thread-${Date.now()}`),
    received_at: new Date().toISOString(),
    raw_from: String(b.from ?? 'client@example.com'),
    raw_subject: String(b.subject ?? ''),
    body_text: String(b.body ?? ''),
    is_forwarded_whatsapp: Boolean(b.is_forwarded_whatsapp ?? false),
  };
  // Seed a history cursor so the dashboard's runbook checks look healthy in dev.
  await setHistoryId(String(Date.now()));
  const created = await ingestMessage(msg);
  res.json({ created, gmail_message_id: msg.gmail_message_id });
}

/**
 * DEV-only: inject the bundled sample messages into the running server's store
 * so the dashboard has data to show. Disabled when DEV_MODE is off.
 */
export async function seedSamplesHandler(_req: Request, res: Response): Promise<void> {
  if (!config.devMode) {
    res.status(404).send('not found');
    return;
  }
  const { SAMPLES } = await import('../db/samples');
  await setHistoryId(String(Date.now()));
  let created = 0;
  for (const s of SAMPLES) {
    const ok = await ingestMessage({ ...s, received_at: new Date().toISOString() });
    if (ok) created++;
  }
  res.json({ created });
}
