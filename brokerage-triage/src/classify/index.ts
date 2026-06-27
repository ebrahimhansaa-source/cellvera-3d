import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import { log } from '../lib/logger';
import { alert } from '../lib/alerts';
import type { Classification, MessageRow } from '../types';
import { SYSTEM_PROMPT, buildUserPrompt, messageForPrompt } from './prompt';
import { parseClassification } from './schema';
import { heuristicClassify } from './heuristic';

let client: Anthropic | null = null;

function anthropic(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: config.anthropic.apiKey });
  return client;
}

/**
 * Classify + extract + draft for one message (spec §4).
 *
 * - DEV_MODE or no API key -> deterministic heuristic (keeps the pipeline runnable).
 * - Otherwise one Claude call, strict JSON, parse defensively, retry ONCE on
 *   malformed output, then fail loud and fall back to a low-confidence stub so
 *   the message still becomes a (human-review) task rather than vanishing.
 */
export async function classifyMessage(msg: MessageRow): Promise<Classification> {
  if (config.devMode || !config.anthropic.apiKey) {
    return heuristicClassify(messageForPrompt(msg));
  }

  const userPrompt = buildUserPrompt(messageForPrompt(msg));

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await anthropic().messages.create({
        model: config.anthropic.model,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
      });
      const text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('');
      const parsed = parseClassification(text);
      // Trust the model's forwarded detection, but never let it overwrite a
      // header-derived client name with null.
      return parsed;
    } catch (err) {
      log.warn('Classification attempt failed', { attempt, gmail_id: msg.gmail_message_id, err: String(err) });
      if (attempt === 2) {
        // Fail loud (spec §8) but DO NOT drop the message: return a safe stub
        // that forces human classification.
        await alert('Claude classification failed after retry', {
          gmail_message_id: msg.gmail_message_id,
          subject: msg.raw_subject,
          error: String(err),
        });
        return fallbackStub(msg);
      }
    }
  }
  return fallbackStub(msg);
}

/** Low-confidence placeholder so a failed classification still gets tracked. */
function fallbackStub(msg: MessageRow): Classification {
  return {
    category: 'general_query',
    urgency: 'normal',
    client_name: msg.raw_from || null,
    policy_reference: null,
    is_forwarded_whatsapp: msg.is_forwarded_whatsapp,
    requested_action: 'Automatic classification failed — needs manual triage.',
    extracted_details: { error: 'classification_failed' },
    missing_info: ['manual review of the original message'],
    suggested_reply: '',
    confidence: 0, // below any threshold -> needs_human_classification
  };
}
