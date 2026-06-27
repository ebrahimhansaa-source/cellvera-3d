import type { Category, Priority } from './config';

export type { Category, Priority };

export type Urgency = 'high' | 'normal' | 'low';

export type TaskStatus =
  | 'new'
  | 'in_review'
  | 'awaiting_client'
  | 'approved'
  | 'done'
  | 'dismissed';

/** A raw inbound message persisted exactly once per Gmail message id (spec §5). */
export interface MessageRow {
  id: string;
  gmail_message_id: string;
  thread_id: string;
  received_at: string; // ISO
  raw_from: string;
  raw_subject: string;
  body_text: string;
  is_forwarded_whatsapp: boolean;
  processed_at: string | null; // ISO, set once classified
}

export interface NewMessage {
  gmail_message_id: string;
  thread_id: string;
  received_at: string;
  raw_from: string;
  raw_subject: string;
  body_text: string;
  is_forwarded_whatsapp: boolean;
}

/** Strict JSON returned by the Claude classification layer (spec §4). */
export interface Classification {
  category: Category;
  urgency: Urgency;
  client_name: string | null;
  policy_reference: string | null;
  is_forwarded_whatsapp: boolean;
  requested_action: string;
  extracted_details: Record<string, unknown>;
  missing_info: string[];
  suggested_reply: string;
  confidence: number;
}

export interface TaskRow {
  id: string;
  message_id: string;
  category: Category;
  urgency: Urgency;
  priority: Priority;
  client_name: string | null;
  policy_reference: string | null;
  requested_action: string;
  extracted_details: Record<string, unknown>;
  missing_info: string[];
  suggested_reply: string;
  confidence: number;
  status: TaskStatus;
  needs_human_classification: boolean;
  protected: boolean; // policy_change / new_claim — cannot be auto-archived
  assigned_to: string | null;
  snooze_until: string | null;
  created_at: string;
  updated_at: string;
  done_at: string | null;
}

export interface AuditRow {
  id: string;
  task_id: string | null;
  actor: string; // user email or "system"
  action: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string;
}

/** Key-value store for runtime cursors: the Gmail historyId, watch expiry, etc. */
export interface SystemStateRow {
  key: string;
  value: string;
  updated_at: string;
}

/** A task joined with its source message — what the dashboard renders. */
export interface TaskWithMessage extends TaskRow {
  message: MessageRow;
}
