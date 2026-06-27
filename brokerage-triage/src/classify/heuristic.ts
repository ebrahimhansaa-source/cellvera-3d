import type { Category, Classification, Urgency } from '../types';

/**
 * Deterministic keyword classifier used when DEV_MODE is on or no Anthropic key
 * is configured. It is intentionally simple — its job is to let the full
 * pipeline and dashboard run and be demoed without external dependencies, NOT
 * to be accurate. Production accuracy comes from the Claude call.
 */
const RULES: { category: Category; urgency: Urgency; patterns: RegExp[] }[] = [
  {
    category: 'new_claim',
    urgency: 'high',
    patterns: [/\bclaim\b/i, /\baccident\b/i, /\bdamage(d)?\b/i, /\bstolen\b/i, /\bcollision\b/i, /\bflood|fire|burgl/i],
  },
  {
    category: 'policy_change',
    urgency: 'high',
    patterns: [
      /\badd\b.*\b(driver|vehicle|car|property|address|beneficiary|cover)/i,
      /\bremove\b.*\b(driver|vehicle|car|cover)/i,
      /\bchange\b.*\b(policy|cover|coverage|address|beneficiary)/i,
      /\bupdate\b.*\b(policy|cover|coverage)/i,
      /\bcancel\b.*\bpolicy\b/i,
      /\bamend\b/i,
    ],
  },
  { category: 'claim_update', urgency: 'normal', patterns: [/\bclaim\b.*\b(update|status|number|ref)/i] },
  { category: 'quote_request', urgency: 'normal', patterns: [/\bquote\b/i, /\bhow much\b/i, /\bpremium\b.*\bfor\b/i, /\bnew policy\b/i] },
  { category: 'admin', urgency: 'low', patterns: [/\binvoice\b/i, /\bpayment\b/i, /\breceipt\b/i, /\bdocument\b/i, /\bcertificate\b/i] },
  { category: 'spam', urgency: 'low', patterns: [/\bunsubscribe\b/i, /\bcongratulations\b.*\bwon\b/i, /\bviagra\b/i, /\bcrypto\b.*\binvest/i] },
];

const FORWARD_MARKERS = [/forwarded message/i, /-{3,}\s*forwarded/i, /via whatsapp/i, /whatsapp/i];

export function detectForwarded(body: string): { forwarded: boolean; client: string | null } {
  const forwarded = FORWARD_MARKERS.some((re) => re.test(body));
  if (!forwarded) return { forwarded: false, client: null };
  // Try to recover a "From: Name" or "Name (+number)" inside the body.
  const m =
    body.match(/from:\s*([A-Z][\w' .-]{1,40})/i) ||
    body.match(/^([A-Z][\w' .-]{1,40})\s*[:(]\s*\+?\d/m);
  return { forwarded: true, client: m ? m[1].trim() : null };
}

export function heuristicClassify(msg: {
  raw_from: string;
  raw_subject: string;
  body_text: string;
}): Classification {
  const hay = `${msg.raw_subject}\n${msg.body_text}`;
  const { forwarded, client } = detectForwarded(msg.body_text);

  let category: Category = 'general_query';
  let urgency: Urgency = 'normal';
  for (const rule of RULES) {
    if (rule.patterns.some((re) => re.test(hay))) {
      category = rule.category;
      urgency = rule.urgency;
      break;
    }
  }

  const senderName =
    client ??
    (msg.raw_from.match(/^"?([^"<]+?)"?\s*</)?.[1]?.trim() || null);

  // Require the captured token to contain a digit so we match real references
  // (e.g. "POL-44821") and not the following English word.
  const policyRef =
    hay.match(/\b(?:policy|pol|ref)[ \t#:]*((?=[A-Z0-9-]*\d)[A-Z0-9-]{3,})/i)?.[1] ?? null;

  return {
    category,
    urgency,
    client_name: senderName,
    policy_reference: policyRef,
    is_forwarded_whatsapp: forwarded,
    requested_action: summarise(category, msg.raw_subject),
    extracted_details: {
      subject: msg.raw_subject,
      detected_by: 'heuristic',
    },
    missing_info: policyRef ? [] : ['policy reference number'],
    suggested_reply:
      `Hi${senderName ? ' ' + senderName.split(' ')[0] : ''},\n\n` +
      `Thanks for your message — we've received it and a member of our team will get back to you shortly.` +
      (policyRef ? '' : ` To help us action this quickly, could you confirm your policy reference number?`) +
      `\n\nKind regards,\nThe Brokerage Team`,
    // Heuristic confidence is deliberately modest so borderline cases land in
    // the "needs human classification" queue rather than being trusted.
    confidence: category === 'general_query' ? 0.45 : 0.6,
  };
}

function summarise(category: Category, subject: string): string {
  const subj = subject?.trim() || 'their message';
  switch (category) {
    case 'policy_change':
      return `Client requests a change to their policy: "${subj}".`;
    case 'new_claim':
      return `Client is reporting a new claim: "${subj}".`;
    case 'claim_update':
      return `Client sent an update on an existing claim: "${subj}".`;
    case 'quote_request':
      return `Client is requesting a quote: "${subj}".`;
    case 'admin':
      return `Administrative request: "${subj}".`;
    case 'spam':
      return `Likely spam/irrelevant: "${subj}".`;
    default:
      return `General query: "${subj}".`;
  }
}
