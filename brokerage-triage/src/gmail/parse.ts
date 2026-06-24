import type { gmail_v1 } from 'googleapis';
import { detectForwarded } from '../classify/heuristic';
import type { NewMessage } from '../types';

function header(payload: gmail_v1.Schema$MessagePart | undefined, name: string): string {
  const h = payload?.headers?.find((x) => x.name?.toLowerCase() === name.toLowerCase());
  return h?.value ?? '';
}

function decodeBase64Url(data: string): string {
  return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

/** Recursively pull the best text body out of a MIME tree (prefer text/plain). */
function extractBody(part: gmail_v1.Schema$MessagePart | undefined): string {
  if (!part) return '';
  if (part.mimeType === 'text/plain' && part.body?.data) {
    return decodeBase64Url(part.body.data);
  }
  if (part.parts?.length) {
    // try text/plain first, then anything
    const plain = part.parts.find((p) => p.mimeType === 'text/plain');
    if (plain?.body?.data) return decodeBase64Url(plain.body.data);
    for (const child of part.parts) {
      const got = extractBody(child);
      if (got) return got;
    }
  }
  if (part.mimeType === 'text/html' && part.body?.data) {
    // crude HTML -> text fallback
    return decodeBase64Url(part.body.data)
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return '';
}

/** Convert a full Gmail message resource into our NewMessage shape. */
export function gmailToNewMessage(m: gmail_v1.Schema$Message): NewMessage {
  const payload = m.payload;
  const body = extractBody(payload);
  const internalMs = m.internalDate ? Number(m.internalDate) : Date.now();
  const { forwarded } = detectForwarded(body);

  return {
    gmail_message_id: m.id ?? '',
    thread_id: m.threadId ?? '',
    received_at: new Date(internalMs).toISOString(),
    raw_from: header(payload, 'From'),
    raw_subject: header(payload, 'Subject'),
    body_text: body,
    is_forwarded_whatsapp: forwarded,
  };
}
