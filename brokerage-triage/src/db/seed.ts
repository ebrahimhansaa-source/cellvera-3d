import { config } from '../config';
import { getRepository } from '../db';
import { ingestMessage } from '../ingestion/processor';
import { setHistoryId } from '../ingestion/state';
import { log } from '../lib/logger';
import { SAMPLES } from './samples';

/**
 * Seed sample inbound messages (Postgres / staging). Safe to re-run (dedup).
 * NOTE: DEV_MODE uses an in-memory store, so a standalone `npm run seed` does
 * NOT share state with a running dev server — use `POST /dev/seed` against the
 * running server instead.
 */
async function main() {
  const repo = getRepository();
  await repo.init();
  await setHistoryId(String(Date.now()));

  let created = 0;
  for (const s of SAMPLES) {
    const ok = await ingestMessage({ ...s, received_at: new Date().toISOString() });
    if (ok) created++;
  }
  log.info('Seed complete', { created, devMode: config.devMode });
  if (config.devMode) {
    log.warn('DEV_MODE in-memory store: this seed will not appear in a separately-running server. Use POST /dev/seed.');
  }
  process.exit(0);
}

main().catch((err) => {
  log.error('Seed failed', { err: String(err) });
  process.exit(1);
});
