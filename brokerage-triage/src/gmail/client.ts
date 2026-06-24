import { google, gmail_v1 } from 'googleapis';
import { config } from '../config';
import { log } from '../lib/logger';

/**
 * Thin Gmail API wrapper for the single shared brokerage mailbox.
 *
 * Uses OAuth with a stored refresh token (least-privilege scopes — see README).
 * In DEV_MODE the client is never constructed; ingestion is simulated and sends
 * are logged (see dashboard/actions).
 */
let gmailClient: gmail_v1.Gmail | null = null;

function gmail(): gmail_v1.Gmail {
  if (gmailClient) return gmailClient;
  const oauth2 = new google.auth.OAuth2(config.gmail.clientId, config.gmail.clientSecret);
  oauth2.setCredentials({ refresh_token: config.gmail.refreshToken });
  gmailClient = google.gmail({ version: 'v1', auth: oauth2 });
  return gmailClient;
}

export interface WatchResult {
  historyId: string;
  expiration: string; // ms epoch as string, per Gmail API
}

/** Register/refresh the INBOX watch (spec §3.2). Returns historyId + expiry. */
export async function registerWatch(): Promise<WatchResult> {
  const res = await gmail().users.watch({
    userId: 'me',
    requestBody: {
      topicName: config.gmail.pubsubTopic,
      labelIds: ['INBOX'],
      labelFilterAction: 'include',
    },
  });
  const historyId = String(res.data.historyId ?? '');
  const expiration = String(res.data.expiration ?? '');
  log.info('Gmail watch registered', { historyId, expiration });
  return { historyId, expiration };
}

export async function stopWatch(): Promise<void> {
  await gmail().users.stop({ userId: 'me' });
}

/**
 * List history since `startHistoryId` and return the new message ids
 * (messagesAdded). Handles pagination. (spec §3.4)
 */
export async function listNewMessageIds(startHistoryId: string): Promise<string[]> {
  const ids = new Set<string>();
  let pageToken: string | undefined;
  do {
    const res = await gmail().users.history.list({
      userId: 'me',
      startHistoryId,
      historyTypes: ['messageAdded'],
      labelId: 'INBOX',
      pageToken,
    });
    for (const h of res.data.history ?? []) {
      for (const added of h.messagesAdded ?? []) {
        if (added.message?.id) ids.add(added.message.id);
      }
    }
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);
  return [...ids];
}

/** Current mailbox historyId — used to seed the cursor after registering watch. */
export async function currentHistoryId(): Promise<string> {
  const res = await gmail().users.getProfile({ userId: 'me' });
  return String(res.data.historyId ?? '');
}

export async function getMessage(id: string): Promise<gmail_v1.Schema$Message> {
  const res = await gmail().users.messages.get({ userId: 'me', id, format: 'full' });
  return res.data;
}

/**
 * Send a reply on an existing thread (spec §6 Approve & send).
 * Builds a minimal RFC 2822 message and posts via messages.send with threadId
 * so Gmail keeps it in the original conversation.
 */
export async function sendReply(opts: {
  threadId: string;
  to: string;
  subject: string;
  inReplyToMessageId?: string;
  body: string;
}): Promise<string> {
  const subject = opts.subject.toLowerCase().startsWith('re:')
    ? opts.subject
    : `Re: ${opts.subject}`;

  const headers = [
    `To: ${opts.to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
  ];
  if (opts.inReplyToMessageId) {
    headers.push(`In-Reply-To: ${opts.inReplyToMessageId}`);
    headers.push(`References: ${opts.inReplyToMessageId}`);
  }
  const raw = Buffer.from(headers.join('\r\n') + '\r\n\r\n' + opts.body)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await gmail().users.messages.send({
    userId: 'me',
    requestBody: { raw, threadId: opts.threadId },
  });
  log.info('Gmail reply sent', { thread_id: opts.threadId, message_id: res.data.id });
  return res.data.id ?? '';
}

/** Send a plain standalone email (digests, SLA reminders) — not a thread reply. */
export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  body: string;
}): Promise<string> {
  const to = Array.isArray(opts.to) ? opts.to.join(', ') : opts.to;
  const headers = [
    `To: ${to}`,
    `Subject: ${opts.subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
  ];
  const raw = Buffer.from(headers.join('\r\n') + '\r\n\r\n' + opts.body)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const res = await gmail().users.messages.send({ userId: 'me', requestBody: { raw } });
  return res.data.id ?? '';
}
