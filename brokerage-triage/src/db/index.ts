import { config } from '../config';
import { log } from '../lib/logger';
import { InMemoryRepository } from './memory';
import { PostgresRepository } from './postgres';
import type { Repository } from './repository';

let repo: Repository | null = null;

/**
 * Returns the process-wide Repository singleton.
 * DEV_MODE (or a missing DATABASE_URL) -> in-memory; otherwise Postgres.
 */
export function getRepository(): Repository {
  if (repo) return repo;
  if (config.devMode || !config.database.url) {
    if (!config.devMode) {
      log.warn('DATABASE_URL not set — falling back to in-memory store (data is not durable)');
    } else {
      log.info('DEV_MODE on — using in-memory store');
    }
    repo = new InMemoryRepository();
  } else {
    repo = new PostgresRepository(config.database.url);
  }
  return repo;
}

export type { Repository } from './repository';
