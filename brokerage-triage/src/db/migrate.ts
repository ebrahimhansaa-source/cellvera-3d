import { config } from '../config';
import { log } from '../lib/logger';
import { PostgresRepository } from './postgres';

/**
 * Apply the schema. Run with `npm run migrate`.
 * Refuses to run without a real DATABASE_URL (the in-memory store needs no
 * migration).
 */
async function main() {
  if (!config.database.url) {
    log.error('Cannot migrate: DATABASE_URL is not set. (DEV_MODE uses the in-memory store.)');
    process.exit(1);
  }
  const repo = new PostgresRepository(config.database.url);
  await repo.init();
  log.info('Migration complete — schema is up to date.');
  process.exit(0);
}

main().catch((err) => {
  log.error('Migration failed', { err: String(err) });
  process.exit(1);
});
