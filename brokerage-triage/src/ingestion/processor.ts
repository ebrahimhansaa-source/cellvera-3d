import { getRepository } from '../db';
import { classifyMessage } from '../classify';
import { createTaskFromClassification } from '../tasks/service';
import { log } from '../lib/logger';
import type { NewMessage } from '../types';

/**
 * Persist one raw message (dedup) then classify it into a task.
 *
 * Idempotent end-to-end: insertMessageIfNew returns null for a gmail id we've
 * already stored, so a redelivered Pub/Sub notification can never create a
 * second task (spec §3.6). Returns true if a NEW task was created.
 */
export async function ingestMessage(msg: NewMessage): Promise<boolean> {
  const repo = getRepository();

  const stored = await repo.insertMessageIfNew(msg);
  if (!stored) {
    log.debug('Duplicate message ignored', { gmail_message_id: msg.gmail_message_id });
    return false;
  }

  const classification = await classifyMessage(stored);
  await createTaskFromClassification(stored, classification);
  return true;
}

/**
 * Pull full message bodies for a set of Gmail ids and ingest each.
 * Used by both the push handler and the reconciliation poll.
 */
export async function ingestGmailIds(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  // Imported lazily so DEV_MODE / tests never construct a real Gmail client.
  const { getMessage } = await import('../gmail/client');
  const { gmailToNewMessage } = await import('../gmail/parse');

  let created = 0;
  for (const id of ids) {
    try {
      const full = await getMessage(id);
      const created_ = await ingestMessage(gmailToNewMessage(full));
      if (created_) created++;
    } catch (err) {
      log.error('Failed to ingest gmail message', { id, err: String(err) });
    }
  }
  return created;
}
