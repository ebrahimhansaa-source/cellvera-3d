import { config } from '../config';
import { log } from '../lib/logger';
import { alert } from '../lib/alerts';
import { getHistoryId, setHistoryId, setWatchExpiration } from '../ingestion/state';

/**
 * Register/renew the Gmail watch and keep the historyId cursor fresh (spec §3.2/§3.3).
 *
 * The watch expires every 7 days — this MUST run daily. On failure it alerts
 * loudly (a silent failure here recreates the exact missed-message problem the
 * system exists to solve).
 */
export async function renewWatch(): Promise<void> {
  if (config.devMode) {
    log.info('renewWatch skipped (DEV_MODE)');
    return;
  }
  try {
    const { registerWatch, currentHistoryId } = await import('./client');
    const { historyId, expiration } = await registerWatch();

    // Seed the cursor the first time so history.list has a baseline.
    const existing = await getHistoryId();
    if (!existing) {
      const baseline = historyId || (await currentHistoryId());
      await setHistoryId(baseline);
      log.info('Seeded baseline historyId', { baseline });
    }
    await setWatchExpiration(expiration);
    log.info('Watch renewed', { expiration });
  } catch (err) {
    await alert('Gmail watch renewal FAILED', {
      error: String(err),
      impact: 'New client messages may stop being ingested within 7 days. Investigate now.',
    });
    throw err;
  }
}
