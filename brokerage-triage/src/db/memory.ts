import { randomUUID } from 'node:crypto';
import type {
  AuditRow,
  MessageRow,
  NewMessage,
  TaskRow,
  TaskWithMessage,
} from '../types';
import type {
  AuditInput,
  Repository,
  TaskCreateInput,
  TaskFilter,
} from './repository';

/**
 * In-memory Repository for DEV_MODE and tests. Not durable — process restart
 * loses everything. Mirrors the Postgres semantics, including dedup-on-insert
 * and the one-task-per-message constraint.
 */
export class InMemoryRepository implements Repository {
  private messages = new Map<string, MessageRow>();
  private byGmailId = new Map<string, string>(); // gmail_message_id -> message id
  private tasks = new Map<string, TaskRow>();
  private byMessageId = new Map<string, string>(); // message_id -> task id
  private audit: AuditRow[] = [];
  private state = new Map<string, string>();

  async init(): Promise<void> {
    /* nothing to do */
  }

  async insertMessageIfNew(msg: NewMessage): Promise<MessageRow | null> {
    if (this.byGmailId.has(msg.gmail_message_id)) return null;
    const row: MessageRow = {
      id: randomUUID(),
      gmail_message_id: msg.gmail_message_id,
      thread_id: msg.thread_id,
      received_at: msg.received_at,
      raw_from: msg.raw_from,
      raw_subject: msg.raw_subject,
      body_text: msg.body_text,
      is_forwarded_whatsapp: msg.is_forwarded_whatsapp,
      processed_at: null,
    };
    this.messages.set(row.id, row);
    this.byGmailId.set(row.gmail_message_id, row.id);
    return row;
  }

  async getMessage(id: string): Promise<MessageRow | null> {
    return this.messages.get(id) ?? null;
  }

  async markMessageProcessed(id: string): Promise<void> {
    const m = this.messages.get(id);
    if (m) m.processed_at = new Date().toISOString();
  }

  async createTask(input: TaskCreateInput): Promise<TaskRow> {
    if (this.byMessageId.has(input.message_id)) {
      // one-task-per-message: return the existing one (idempotent)
      return this.tasks.get(this.byMessageId.get(input.message_id)!)!;
    }
    const now = new Date().toISOString();
    const row: TaskRow = {
      id: randomUUID(),
      ...input,
      status: input.needs_human_classification ? 'new' : 'new',
      assigned_to: null,
      snooze_until: null,
      created_at: now,
      updated_at: now,
      done_at: null,
    };
    this.tasks.set(row.id, row);
    this.byMessageId.set(row.message_id, row.id);
    return row;
  }

  async getTask(id: string): Promise<TaskRow | null> {
    return this.tasks.get(id) ?? null;
  }

  async getTaskWithMessage(id: string): Promise<TaskWithMessage | null> {
    const t = this.tasks.get(id);
    if (!t) return null;
    const m = this.messages.get(t.message_id);
    if (!m) return null;
    return { ...t, message: m };
  }

  async listTasks(filter: TaskFilter = {}): Promise<TaskWithMessage[]> {
    let rows = [...this.tasks.values()];
    if (filter.openOnly) {
      rows = rows.filter((t) => t.status !== 'done' && t.status !== 'dismissed');
    }
    if (filter.status?.length) {
      rows = rows.filter((t) => filter.status!.includes(t.status));
    }
    if (filter.category?.length) {
      rows = rows.filter((t) => filter.category!.includes(t.category));
    }
    if (filter.assigned_to) {
      rows = rows.filter((t) => t.assigned_to === filter.assigned_to);
    }
    rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); // newest first
    return rows
      .map((t) => {
        const m = this.messages.get(t.message_id);
        return m ? { ...t, message: m } : null;
      })
      .filter((x): x is TaskWithMessage => x !== null);
  }

  async updateTask(id: string, patch: Partial<TaskRow>): Promise<TaskRow> {
    const t = this.tasks.get(id);
    if (!t) throw new Error(`Task ${id} not found`);
    const updated: TaskRow = { ...t, ...patch, updated_at: new Date().toISOString() };
    this.tasks.set(id, updated);
    return updated;
  }

  async addAudit(input: AuditInput): Promise<AuditRow> {
    const row: AuditRow = {
      id: randomUUID(),
      task_id: input.task_id,
      actor: input.actor,
      action: input.action,
      before: input.before ?? null,
      after: input.after ?? null,
      created_at: new Date().toISOString(),
    };
    this.audit.push(row);
    return row;
  }

  async listAudit(taskId: string): Promise<AuditRow[]> {
    return this.audit
      .filter((a) => a.task_id === taskId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  async getState(key: string): Promise<string | null> {
    return this.state.get(key) ?? null;
  }

  async setState(key: string, value: string): Promise<void> {
    this.state.set(key, value);
  }
}
