import { log } from '../lib/logger';
import { renewWatch } from '../gmail/watch';

/**
 * Daily cron (spec §3.3). Re-registers the Gmail watch before its 7-day expiry
 * and refreshes the stored historyId/expiration. Schedule once per day.
 */
renewWatch()
  .then(() => {
    log.info('renewWatch cron finished');
    process.exit(0);
  })
  .catch((err) => {
    log.error('renewWatch cron failed', { err: String(err) });
    process.exit(1);
  });
