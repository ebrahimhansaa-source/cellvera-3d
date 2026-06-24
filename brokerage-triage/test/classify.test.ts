import assert from 'node:assert';
import { test } from 'node:test';
import { parseClassification } from '../src/classify/schema';
import { heuristicClassify, detectForwarded } from '../src/classify/heuristic';

test('parseClassification tolerates code fences and surrounding prose', () => {
  const raw =
    'Here you go:\n```json\n' +
    JSON.stringify({
      category: 'policy_change',
      urgency: 'high',
      client_name: 'Jane',
      policy_reference: 'POL-1',
      is_forwarded_whatsapp: false,
      requested_action: 'add car',
      extracted_details: { reg: 'AB12' },
      missing_info: [],
      suggested_reply: 'Hi Jane',
      confidence: 0.8,
    }) +
    '\n```';
  const c = parseClassification(raw);
  assert.equal(c.category, 'policy_change');
  assert.equal(c.confidence, 0.8);
});

test('parseClassification rejects malformed output', () => {
  assert.throws(() => parseClassification('not json at all'));
});

test('heuristic flags policy changes as high priority category', () => {
  const c = heuristicClassify({
    raw_from: 'Jane <jane@x.com>',
    raw_subject: 'Add my new car to the policy',
    body_text: 'Please add my new vehicle to policy POL-44821.',
  });
  assert.equal(c.category, 'policy_change');
  assert.equal(c.urgency, 'high');
  assert.equal(c.policy_reference, 'POL-44821');
});

test('heuristic detects new claims', () => {
  const c = heuristicClassify({
    raw_from: 'x@y.com',
    raw_subject: 'accident',
    body_text: 'I had an accident and want to make a claim.',
  });
  assert.equal(c.category, 'new_claim');
});

test('forwarded WhatsApp: recovers real sender from the body', () => {
  const body =
    '---------- Forwarded message ----------\nFrom: Ahmed Raza (+44 7700 900123)\n\nI want to make a claim.';
  const { forwarded, client } = detectForwarded(body);
  assert.equal(forwarded, true);
  assert.equal(client, 'Ahmed Raza');
});
