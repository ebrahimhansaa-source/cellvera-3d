import { config } from '../config';
import { log } from '../lib/logger';
import { notifyTeam } from '../lib/notify';
import { buildDigest, renderDigestEmail } from '../tasks/digest';

/**
 * Daily 8am digest (spec §6): open policy changes, open claims, anything
 * overdue, emailed to the team. Schedule at DIGEST_SEND_TIME.
 */
async function main() {
  const digest = await buildDigest();
  const body = renderDigestEmail(digest);
  const recipients = config.staffEmails.length ? config.staffEmails : [config.alerts.email];

  await notifyTeam(recipients, `Brokerage triage digest — ${digest.counts.policyChanges} policy changes, ${digest.counts.claims} claims`, body);
  log.info('Digest sent', { counts: digest.counts, recipients });
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    log.error('digest cron failed', { err: String(err) });
    process.exit(1);
  });
