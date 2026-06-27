import path from 'node:path';
import express from 'express';
import { config } from './config';
import { getRepository } from './db';
import { log } from './lib/logger';
import { api } from './dashboard/routes';
import { pubsubPushHandler, simulateInboundHandler, seedSamplesHandler } from './ingestion/webhook';
import { getHistoryId, getLastPushAt, getWatchExpiration } from './ingestion/state';
import { startScheduler } from './scheduler';

async function main() {
  const repo = getRepository();
  await repo.init();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ── Pub/Sub push (no dashboard auth; guarded by the shared ?token=) ─────────
  app.post('/gmail/push', pubsubPushHandler);

  // ── DEV-only inbound simulator + sample seeding ─────────────────────────────
  app.post('/dev/simulate', simulateInboundHandler);
  app.post('/dev/seed', seedSamplesHandler);

  // ── Public bootstrap for the SPA (decides dev vs Google sign-in) ─────────────
  app.get('/bootstrap', (_req, res) => {
    res.json({ devMode: config.devMode, googleClientId: config.dashboard.googleClientId ?? null });
  });

  // ── Health / runbook endpoint ───────────────────────────────────────────────
  // Surfaces the things the runbook tells you to check when messages stop.
  app.get('/healthz', async (_req, res) => {
    const [historyId, lastPush, watchExp] = await Promise.all([
      getHistoryId(),
      getLastPushAt(),
      getWatchExpiration(),
    ]);
    const watchExpiresMs = watchExp ? Number(watchExp) : null;
    res.json({
      ok: true,
      devMode: config.devMode,
      gmail: {
        hasHistoryCursor: Boolean(historyId),
        lastPushAt: lastPush,
        watchExpiresAt: watchExpiresMs ? new Date(watchExpiresMs).toISOString() : null,
        watchExpired: watchExpiresMs ? watchExpiresMs < Date.now() : null,
      },
    });
  });

  // ── Dashboard API + static front-end ────────────────────────────────────────
  app.use('/api', api);
  app.use('/', express.static(path.join(__dirname, 'dashboard', 'public')));

  app.listen(config.port, () => {
    log.info('Brokerage Triage up', {
      port: config.port,
      devMode: config.devMode,
      url: config.publicBaseUrl,
    });
    if (config.devMode) {
      log.info('DEV_MODE: open the dashboard, then POST /dev/simulate to inject test messages.');
    }
  });

  // Single-container scheduler (crons in-process). For Cloud Run + Cloud
  // Scheduler, disable this and trigger the cron scripts externally instead.
  startScheduler();
}

main().catch((err) => {
  log.error('Fatal startup error', { err: String(err) });
  process.exit(1);
});
