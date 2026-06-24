import { config } from '../config';
import { log } from '../lib/logger';
import { alert } from '../lib/alerts';
import { getHistoryId, setHistoryId, markSync } from './state';
import { ingestGmailIds } from './processor';

/**
 * The core sync (spec §3.4): from the STORED historyId, list what changed,
 * fetch + ingest each new message, then persist the latest historyId so we
 * never re-scan the same window. Skipped entirely in DEV_MODE (no Gmail).
 */
export async function syncFromHistory(newHistoryId?: string): Promise<number> {
  if (config.devMode) {
    log.debug('syncFromHistory skipped (DEV_MODE)');
    return 0;
  }

  const stored = await getHistoryId();
  if (!stored) {
    // No cursor yet — we cannot list history without a baseline. Establishing
    // it is the watch-registration cron's job; alert so this isn't silent.
    await alert('Gmail history sync skipped: no stored historyId', {
      hint: 'Run the watch-registration cron to establish a baseline historyId.',
    });
    return 0;
  }

  const { listNewMessageIds } = await import('../gmail/client');
  const ids = await listNewMessageIds(stored);
  const created = await ingestGmailIds(ids);

  // Persist the newest historyId we know about so the next sync starts here.
  if (newHistoryId) {
    await setHistoryId(newHistoryId);
  }
  await markSync();

  log.info('History sync complete', { from: stored, fetched: ids.length, tasksCreated: created });
  return created;
}
