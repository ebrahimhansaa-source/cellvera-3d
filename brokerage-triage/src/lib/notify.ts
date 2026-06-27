import { config } from './../config';
import { log } from './logger';

/**
 * Outbound team notifications (digest, SLA reminders).
 * DEV_MODE / no Gmail credentials -> log only. Prod -> Gmail sendEmail.
 */
export async function notifyTeam(to: string | string[], subject: string, body: string): Promise<void> {
  if (config.devMode || !config.gmail.refreshToken) {
    log.info('notifyTeam (dev — not actually sent)', { to, subject, body });
    return;
  }
  const { sendEmail } = await import('../gmail/client');
  await sendEmail({ to, subject, body });
  log.info('notifyTeam sent', { to, subject });
}
