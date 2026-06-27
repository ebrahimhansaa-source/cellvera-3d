import type {
  AuditRow,
  Classification,
  MessageRow,
  NewMessage,
  TaskRow,
  TaskStatus,
  TaskWithMessage,
  Urgency,
} from '../types';
import type { Category, Priority } from '../config';

export interface TaskCreateInput {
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
  needs_human_classification: boolean;
  protected: boolean;
}

export interface AuditInput {
  task_id: string | null;
  actor: string;
  action: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

export interface TaskFilter {
  status?: TaskStatus[];
  category?: Category[];
  assigned_to?: string;
  openOnly?: boolean; // status not in (done, dismissed)
}

/**
 * Storage contract. Implemented by Postgres (prod) and an in-memory store
 * (DEV_MODE / tests). The rest of the app depends only on this interface.
 */
export interface Repository {
  init(): Promise<void>;

  // ── messages ──────────────────────────────────────────────────────────────
  /** Insert, ignoring duplicates on gmail_message_id. Returns the row, or null
   *  if it already existed (the dedup signal the ingestion pipeline relies on). */
  insertMessageIfNew(msg: NewMessage): Promise<MessageRow | null>;
  getMessage(id: string): Promise<MessageRow | null>;
  markMessageProcessed(id: string): Promise<void>;

  // ── tasks ─────────────────────────────────────────────────────────────────
  createTask(input: TaskCreateInput): Promise<TaskRow>;
  getTask(id: string): Promise<TaskRow | null>;
  getTaskWithMessage(id: string): Promise<TaskWithMessage | null>;
  listTasks(filter?: TaskFilter): Promise<TaskWithMessage[]>;
  updateTask(id: string, patch: Partial<TaskRow>): Promise<TaskRow>;

  // ── audit ─────────────────────────────────────────────────────────────────
  addAudit(input: AuditInput): Promise<AuditRow>;
  listAudit(taskId: string): Promise<AuditRow[]>;

  // ── system state (cursors) ─────────────────────────────────────────────────
  getState(key: string): Promise<string | null>;
  setState(key: string, value: string): Promise<void>;
}

/** Convenience: turn a Classification into TaskCreateInput. */
export function classificationToTask(
  messageId: string,
  c: Classification,
  priority: Priority,
  needsHuman: boolean,
  isProtectedCat: boolean
): TaskCreateInput {
  return {
    message_id: messageId,
    category: c.category,
    urgency: c.urgency,
    priority,
    client_name: c.client_name,
    policy_reference: c.policy_reference,
    requested_action: c.requested_action,
    extracted_details: c.extracted_details ?? {},
    missing_info: c.missing_info ?? [],
    suggested_reply: c.suggested_reply,
    confidence: c.confidence,
    needs_human_classification: needsHuman,
    protected: isProtectedCat,
  };
}
