import { z } from 'zod';
import type { Classification } from '../types';

/** Validates the strict JSON the model is told to emit (spec §4). */
export const classificationSchema = z.object({
  category: z.enum([
    'policy_change',
    'new_claim',
    'claim_update',
    'quote_request',
    'general_query',
    'admin',
    'spam',
  ]),
  urgency: z.enum(['high', 'normal', 'low']),
  client_name: z.string().nullable(),
  policy_reference: z.string().nullable(),
  is_forwarded_whatsapp: z.boolean(),
  requested_action: z.string(),
  extracted_details: z.record(z.unknown()).default({}),
  missing_info: z.array(z.string()).default([]),
  suggested_reply: z.string(),
  confidence: z.number().min(0).max(1),
});

/**
 * Parse model output defensively. Strips accidental ```json fences, finds the
 * outermost JSON object, validates against the schema. Throws on failure so the
 * caller can retry once then escalate (never guess).
 */
export function parseClassification(raw: string): Classification {
  let text = raw.trim();
  // Tolerate a stray code fence even though we instruct against it.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fence) text = fence[1].trim();
  // Grab the outermost object if the model added any prose.
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('No JSON object found in model output');
  }
  const obj = JSON.parse(text.slice(start, end + 1));
  return classificationSchema.parse(obj) as Classification;
}
