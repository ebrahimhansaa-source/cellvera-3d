import { config } from './config';
import { log } from './lib/logger';

/**
 * In-process scheduler for single-container hosting (Render/Railway/Fly).
 *
 * Runs the same logic as the standalone cron scripts on intervals:
 *  - watch renewal: daily (the 7-day-expiry guard, spec §3.3)
 *  - reconciliation: every RECONCILE/2 minutes (dropped-push safety, §3.7)
 *  - SLA reminders: hourly (§6)
 *  - daily digest: once per day near DIGEST_SEND_TIME (§6)
 *
 * On Cloud Run, prefer Cloud Scheduler hitting the npm cron:* scripts instead,
 * and leave SCHEDULER_DISABLED=true. Crons are skipped entirely in DEV_MODE.
 */
export function startScheduler(): void {
  if (config.devMode) {
    log.info('Scheduler disabled (DEV_MODE)');
    return;
  }

  const DAY = 86_400_000;
  const HOUR = 3_600_000;

  safeInterval('watch-renewal', DAY, async () => {
    const { renewWatch } = await import('./gmail/watch');
    await renewWatch();
  });

  safeInterval('reconcile', Math.max(5, config.reconcileAfterMinutes / 2) * 60_000, async () => {
    const { getLastPushAt } = await import('./ingestion/state');
    const { syncFromHistory } = await import('./ingestion/sync');
    const last = await getLastPushAt();
    const staleMs = config.reconcileAfterMinutes * 60_000;
    if (!last || Date.now() - new Date(last).getTime() > staleMs) {
      await syncFromHistory();
    }
  });

  safeInterval('sla', HOUR, async () => {
    const { getRepository } = await import('./db');
    const { withSla } = await import('./tasks/service');
    const { notifyTeam } = await import('./lib/notify');
    const open = await getRepository().listTasks({ openOnly: true });
    const overdue = open.map(withSla).filter((t) => t.overdue);
    if (overdue.length) {
      await notifyTeam(
        config.staffEmails.length ? config.staffEmails : [config.alerts.email],
        `OVERDUE: ${overdue.length} triage item(s) past SLA`,
        overdue.map((t) => `• [${t.category}] ${t.client_name ?? t.message.raw_from}: ${t.requested_action}`).join('\n')
      );
    }
  });

  // Daily digest: check every 15 min, fire once when we cross DIGEST_SEND_TIME.
  let lastDigestDay = '';
  safeInterval('digest', 15 * 60_000, async () => {
    const now = new Date();
    const [h, m] = config.digestSendTime.split(':').map(Number);
    const dayKey = now.toISOString().slice(0, 10);
    const past = now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
    if (past && lastDigestDay !== dayKey) {
      lastDigestDay = dayKey;
      const { buildDigest, renderDigestEmail } = await import('./tasks/digest');
      const { notifyTeam } = await import('./lib/notify');
      const d = await buildDigest();
      await notifyTeam(
        config.staffEmails.length ? config.staffEmails : [config.alerts.email],
        `Brokerage triage digest — ${d.counts.policyChanges} policy changes, ${d.counts.claims} claims`,
        renderDigestEmail(d)
      );
    }
  });

  log.info('Scheduler started');
}

function safeInterval(name: string, ms: number, fn: () => Promise<void>): void {
  const run = () =>
    fn().catch((err) => log.error(`Scheduled job ${name} failed`, { err: String(err) }));
  setInterval(run, ms).unref();
}
