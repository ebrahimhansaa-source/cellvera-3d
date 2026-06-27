import { config } from '../config';
import { log } from './logger';

/**
 * Fail loud, not silent (spec §8).
 *
 * Watch-renewal failures, Pub/Sub gaps and malformed AI output all route here.
 * Posts to Slack when SLACK_WEBHOOK_URL is set; otherwise logs at error level
 * (and, in a real deployment, would also email ALERT_EMAIL). The whole point of
 * this system is to stop silent drops, so an alert must never itself fail
 * quietly — we catch and log transport errors too.
 */
export async function alert(title: string, detail: Record<string, unknown> = {}): Promise<void> {
  log.error(`ALERT: ${title}`, detail);

  const webhook = config.alerts.slackWebhookUrl;
  if (!webhook) {
    // No Slack configured — the error log above is the alert. A prod build
    // would also send email to config.alerts.email here.
    return;
  }

  try {
    const text =
      `:rotating_light: *${title}*\n` +
      Object.entries(detail)
        .map(([k, v]) => `• *${k}*: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
        .join('\n');
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      log.error('Alert webhook returned non-2xx', { status: res.status });
    }
  } catch (err) {
    log.error('Alert webhook threw', { err: String(err) });
  }
}
