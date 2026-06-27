import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';
import { config } from '../config';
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

/** Postgres-backed Repository (production). */
export class PostgresRepository implements Repository {
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      ssl: config.database.ssl ? { rejectUnauthorized: false } : undefined,
    });
  }

  async init(): Promise<void> {
    const sql = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
    await this.pool.query(sql);
  }

  async insertMessageIfNew(msg: NewMessage): Promise<MessageRow | null> {
    // ON CONFLICT DO NOTHING returns zero rows when the gmail id already exists,
    // which is exactly the dedup signal the pipeline needs.
    const { rows } = await this.pool.query<MessageRow>(
      `INSERT INTO messages
        (gmail_message_id, thread_id, received_at, raw_from, raw_subject, body_text, is_forwarded_whatsapp)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (gmail_message_id) DO NOTHING
       RETURNING *`,
      [
        msg.gmail_message_id,
        msg.thread_id,
        msg.received_at,
        msg.raw_from,
        msg.raw_subject,
        msg.body_text,
        msg.is_forwarded_whatsapp,
      ]
    );
    return rows[0] ?? null;
  }

  async getMessage(id: string): Promise<MessageRow | null> {
    const { rows } = await this.pool.query<MessageRow>('SELECT * FROM messages WHERE id=$1', [id]);
    return rows[0] ?? null;
  }

  async markMessageProcessed(id: string): Promise<void> {
    await this.pool.query('UPDATE messages SET processed_at=now() WHERE id=$1', [id]);
  }

  async createTask(input: TaskCreateInput): Promise<TaskRow> {
    const { rows } = await this.pool.query<TaskRow>(
      `INSERT INTO tasks
        (message_id, category, urgency, priority, client_name, policy_reference,
         requested_action, extracted_details, missing_info, suggested_reply,
         confidence, needs_human_classification, protected)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (message_id) DO UPDATE SET updated_at = now()
       RETURNING *`,
      [
        input.message_id,
        input.category,
        input.urgency,
        input.priority,
        input.client_name,
        input.policy_reference,
        input.requested_action,
        JSON.stringify(input.extracted_details),
        JSON.stringify(input.missing_info),
        input.suggested_reply,
        input.confidence,
        input.needs_human_classification,
        input.protected,
      ]
    );
    return rows[0];
  }

  async getTask(id: string): Promise<TaskRow | null> {
    const { rows } = await this.pool.query<TaskRow>('SELECT * FROM tasks WHERE id=$1', [id]);
    return rows[0] ?? null;
  }

  async getTaskWithMessage(id: string): Promise<TaskWithMessage | null> {
    const t = await this.getTask(id);
    if (!t) return null;
    const m = await this.getMessage(t.message_id);
    if (!m) return null;
    return { ...t, message: m };
  }

  async listTasks(filter: TaskFilter = {}): Promise<TaskWithMessage[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (filter.openOnly) {
      where.push(`t.status NOT IN ('done','dismissed')`);
    }
    if (filter.status?.length) {
      params.push(filter.status);
      where.push(`t.status = ANY($${params.length})`);
    }
    if (filter.category?.length) {
      params.push(filter.category);
      where.push(`t.category = ANY($${params.length})`);
    }
    if (filter.assigned_to) {
      params.push(filter.assigned_to);
      where.push(`t.assigned_to = $${params.length}`);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await this.pool.query(
      `SELECT t.*, row_to_json(m.*) AS message
         FROM tasks t JOIN messages m ON m.id = t.message_id
         ${clause}
         ORDER BY t.created_at DESC`,
      params
    );
    return rows as TaskWithMessage[];
  }

  async updateTask(id: string, patch: Partial<TaskRow>): Promise<TaskRow> {
    const cols = Object.keys(patch).filter((k) => k !== 'id');
    if (cols.length === 0) {
      const t = await this.getTask(id);
      if (!t) throw new Error(`Task ${id} not found`);
      return t;
    }
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const col of cols) {
      params.push(serialize(col, (patch as Record<string, unknown>)[col]));
      sets.push(`${col} = $${params.length}`);
    }
    params.push(id);
    const { rows } = await this.pool.query<TaskRow>(
      `UPDATE tasks SET ${sets.join(', ')}, updated_at = now() WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!rows[0]) throw new Error(`Task ${id} not found`);
    return rows[0];
  }

  async addAudit(input: AuditInput): Promise<AuditRow> {
    const { rows } = await this.pool.query<AuditRow>(
      `INSERT INTO audit_log (task_id, actor, action, before, after)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [
        input.task_id,
        input.actor,
        input.action,
        input.before ? JSON.stringify(input.before) : null,
        input.after ? JSON.stringify(input.after) : null,
      ]
    );
    return rows[0];
  }

  async listAudit(taskId: string): Promise<AuditRow[]> {
    const { rows } = await this.pool.query<AuditRow>(
      'SELECT * FROM audit_log WHERE task_id=$1 ORDER BY created_at DESC',
      [taskId]
    );
    return rows;
  }

  async getState(key: string): Promise<string | null> {
    const { rows } = await this.pool.query<{ value: string }>(
      'SELECT value FROM system_state WHERE key=$1',
      [key]
    );
    return rows[0]?.value ?? null;
  }

  async setState(key: string, value: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO system_state (key, value, updated_at) VALUES ($1,$2,now())
       ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`,
      [key, value]
    );
  }
}

/** jsonb columns must be stringified; everything else passes through. */
function serialize(col: string, value: unknown): unknown {
  if (col === 'extracted_details' || col === 'missing_info') {
    return JSON.stringify(value ?? (col === 'missing_info' ? [] : {}));
  }
  return value;
}
