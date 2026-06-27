import { config } from '../config';
import { log } from '../lib/logger';
import { alert } from '../lib/alerts';
import { getLastPushAt } from '../ingestion/state';
import { syncFromHistory } from '../ingestion/sync';

/**
 * Fallback reconciliation poll (spec §3.7). If no Pub/Sub push has arrived for
 * RECONCILE_AFTER_MINUTES, force a history.list sync so a dropped notification
 * never means a missed client request. Schedule every ~10-15 minutes.
 */
async function main() {
  if (config.devMode) {
    log.info('reconcile skipped (DEV_MODE)');
    return;
  }
  const lastPush = await getLastPushAt();
  const staleMs = config.reconcileAfterMinutes * 60_000;
  const isStale = !lastPush || Date.now() - new Date(lastPush).getTime() > staleMs;

  if (isStale) {
    log.warn('No recent Pub/Sub push — running reconciliation sync', { lastPush });
    const created = await syncFromHistory();
    if (!lastPush) {
      // Never having seen a push could mean the watch/subscription is broken.
      await alert('No Gmail push notifications seen yet', {
        hint: 'Check the Pub/Sub push subscription and the 7-day watch.',
      });
    }
    log.info('Reconciliation complete', { tasksCreated: created });
  } else {
    log.info('Push notifications are recent — no reconciliation needed', { lastPush });
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    log.error('reconcile cron failed', { err: String(err) });
    process.exit(1);
  });
