import assert from 'node:assert';
import { test } from 'node:test';
import { InMemoryRepository } from '../src/db/memory';
import type { NewMessage } from '../src/types';

function msg(id: string): NewMessage {
  return {
    gmail_message_id: id,
    thread_id: 't',
    received_at: new Date().toISOString(),
    raw_from: 'a@b.com',
    raw_subject: 's',
    body_text: 'b',
    is_forwarded_whatsapp: false,
  };
}

test('insertMessageIfNew dedups on gmail id (a message never creates two rows)', async () => {
  const repo = new InMemoryRepository();
  const first = await repo.insertMessageIfNew(msg('gmail-1'));
  const second = await repo.insertMessageIfNew(msg('gmail-1'));
  assert.ok(first, 'first insert returns the row');
  assert.equal(second, null, 'duplicate insert returns null');
});

test('one task per message (idempotent createTask)', async () => {
  const repo = new InMemoryRepository();
  const m = await repo.insertMessageIfNew(msg('gmail-2'));
  assert.ok(m);
  const base = {
    message_id: m!.id,
    category: 'general_query' as const,
    urgency: 'normal' as const,
    priority: 'normal' as const,
    client_name: null,
    policy_reference: null,
    requested_action: 'x',
    extracted_details: {},
    missing_info: [],
    suggested_reply: '',
    confidence: 0.9,
    needs_human_classification: false,
    protected: false,
  };
  const t1 = await repo.createTask(base);
  const t2 = await repo.createTask(base);
  assert.equal(t1.id, t2.id, 'second create returns the same task');
  const all = await repo.listTasks();
  assert.equal(all.length, 1);
});
