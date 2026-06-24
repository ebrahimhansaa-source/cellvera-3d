import { config } from '../config';
import { getRepository } from '../db';
import { log } from '../lib/logger';
import { notifyTeam } from '../lib/notify';
import { withSla } from '../tasks/service';

/**
 * SLA reminders (spec §6). Any protected (policy_change / new_claim) task open
 * past its SLA gets a reminder to its assignee (or the whole team if
 * unassigned). The "overdue" visual state itself is derived live in the
 * dashboard via withSla(); this cron is the active nag. Schedule hourly.
 */
async function main() {
  const repo = getRepository();
  const open = await repo.listTasks({ openOnly: true });
  const overdue = open.map(withSla).filter((t) => t.overdue);

  if (overdue.length === 0) {
    log.info('SLA check: nothing overdue');
    return;
  }

  // Group by assignee so each person gets one reminder.
  const byAssignee = new Map<string, typeof overdue>();
  for (const t of overdue) {
    const key = t.assigned_to ?? '__unassigned__';
    if (!byAssignee.has(key)) byAssignee.set(key, []);
    byAssignee.get(key)!.push(t);
  }

  for (const [assignee, tasks] of byAssignee) {
    const recipients =
      assignee === '__unassigned__'
        ? config.staffEmails.length
          ? config.staffEmails
          : [config.alerts.email]
        : [assignee];
    const body = [
      `The following ${tasks.length} item(s) are past their ${config.slaBusinessHours}-business-hour SLA and still open:`,
      '',
      ...tasks.map((t) => {
        const who = t.client_name ?? t.message.raw_from;
        return `• [${t.category}] ${who}: ${t.requested_action}`;
      }),
      '',
      'Please action or reassign them in the dashboard.',
    ].join('\n');

    await notifyTeam(recipients, `OVERDUE: ${tasks.length} triage item(s) past SLA`, body);
    // Record the nag in the audit trail per task.
    for (const t of tasks) {
      await repo.addAudit({
        task_id: t.id,
        actor: 'system',
        action: 'sla.reminder_sent',
        after: { assignee: assignee === '__unassigned__' ? null : assignee },
      });
    }
  }

  log.info('SLA reminders sent', { overdue: overdue.length });
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    log.error('sla cron failed', { err: String(err) });
    process.exit(1);
  });
