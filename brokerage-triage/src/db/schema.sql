-- Brokerage Triage schema (spec §5). Idempotent: safe to re-run.

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()

-- Raw inbound messages. Unique on the Gmail id so a message can never create
-- two rows / two tasks no matter how many times Pub/Sub redelivers it (§3.6).
CREATE TABLE IF NOT EXISTS messages (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gmail_message_id      TEXT NOT NULL UNIQUE,
  thread_id             TEXT NOT NULL,
  received_at           TIMESTAMPTZ NOT NULL,
  raw_from              TEXT NOT NULL DEFAULT '',
  raw_subject           TEXT NOT NULL DEFAULT '',
  body_text             TEXT NOT NULL DEFAULT '',
  is_forwarded_whatsapp BOOLEAN NOT NULL DEFAULT FALSE,
  processed_at          TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS tasks (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id                  UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  category                    TEXT NOT NULL,
  urgency                     TEXT NOT NULL DEFAULT 'normal',
  priority                    TEXT NOT NULL DEFAULT 'normal',
  client_name                 TEXT,
  policy_reference            TEXT,
  requested_action            TEXT NOT NULL DEFAULT '',
  extracted_details           JSONB NOT NULL DEFAULT '{}'::jsonb,
  missing_info                JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggested_reply             TEXT NOT NULL DEFAULT '',
  confidence                  DOUBLE PRECISION NOT NULL DEFAULT 0,
  status                      TEXT NOT NULL DEFAULT 'new',
  needs_human_classification  BOOLEAN NOT NULL DEFAULT FALSE,
  protected                   BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_to                 TEXT,
  snooze_until                TIMESTAMPTZ,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  done_at                     TIMESTAMPTZ,
  -- One task per message: enforces the no-duplicate-task guarantee at the DB.
  CONSTRAINT tasks_message_unique UNIQUE (message_id)
);

CREATE INDEX IF NOT EXISTS tasks_status_idx   ON tasks (status);
CREATE INDEX IF NOT EXISTS tasks_category_idx ON tasks (category);
CREATE INDEX IF NOT EXISTS tasks_assigned_idx ON tasks (assigned_to);
CREATE INDEX IF NOT EXISTS tasks_created_idx  ON tasks (created_at);

-- Every state change and every sent reply gets a row (§5, §8).
CREATE TABLE IF NOT EXISTS audit_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     UUID REFERENCES tasks(id) ON DELETE SET NULL,
  actor       TEXT NOT NULL,
  action      TEXT NOT NULL,
  before      JSONB,
  after       JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_task_idx ON audit_log (task_id);

-- Runtime cursors: Gmail historyId, watch expiration, last-push timestamp, etc.
CREATE TABLE IF NOT EXISTS system_state (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
