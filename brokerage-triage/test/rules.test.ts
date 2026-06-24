import assert from 'node:assert';
import { test } from 'node:test';
import { isProtected, priorityForCategory } from '../src/config';
import { addBusinessHours } from '../src/lib/sla';

test('policy_change and new_claim are protected categories', () => {
  assert.equal(isProtected('policy_change'), true);
  assert.equal(isProtected('new_claim'), true);
  assert.equal(isProtected('general_query'), false);
});

test('default category->priority mapping pins policy/claim as high', () => {
  assert.equal(priorityForCategory('policy_change'), 'high');
  assert.equal(priorityForCategory('new_claim'), 'high');
  assert.equal(priorityForCategory('admin'), 'low');
});

test('addBusinessHours rolls past the end of a business day', () => {
  // Tuesday 16:00, +4 business hours (9-17 window): 1h to 17:00, then 3h from
  // 09:00 Wednesday -> Wednesday 12:00.
  const start = new Date('2026-06-23T16:00:00');
  const due = addBusinessHours(start, 4);
  assert.equal(due.getDate(), 24);
  assert.equal(due.getHours(), 12);
});

test('addBusinessHours skips the weekend', () => {
  // Friday 16:00, +4h: 1h to 17:00, then 3h from 09:00 Monday (Sat/Sun skipped)
  // -> Monday 12:00.
  const start = new Date('2026-06-26T16:00:00'); // Friday
  const due = addBusinessHours(start, 4);
  assert.equal(due.getDay(), 1, 'lands on a Monday');
  assert.equal(due.getHours(), 12);
});
