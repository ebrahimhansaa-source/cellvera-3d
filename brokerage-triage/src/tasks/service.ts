import { config, isProtected, priorityForCategory } from '../config';
import { getRepository } from '../db';
import { classificationToTask } from '../db/repository';
import { log } from '../lib/logger';
import { isOverdue, slaDeadline } from '../lib/sla';
import type { Classification, MessageRow, TaskRow, TaskWithMessage } from '../types';

const SYSTEM = 'system';

/**
 * Create exactly one task from a classified message (spec §4/§5).
 * Applies the priority mapping, the protected-category flag, and the
 * confidence -> needs_human_classification rule. Writes an audit row.
 */
export async function createTaskFromClassification(
  message: MessageRow,
  c: Classification
): Promise<TaskRow> {
  const repo = getRepository();
  const priority = priorityForCategory(c.category);
  const isProt = isProtected(c.category);
  const needsHuman = c.confidence < config.confidenceThreshold;

  const task = await repo.createTask(
    classificationToTask(message.id, c, priority, needsHuman, isProt)
  );

  await repo.markMessageProcessed(message.id);
  await repo.addAudit({
    task_id: task.id,
    actor: SYSTEM,
    action: 'task.created',
    after: {
      category: c.category,
      priority,
      protected: isProt,
      confidence: c.confidence,
      needs_human_classification: needsHuman,
      is_forwarded_whatsapp: c.is_forwarded_whatsapp,
    },
  });

  log.info('Task created', {
    task_id: task.id,
    category: c.category,
    protected: isProt,
    needs_human: needsHuman,
  });
  return task;
}

export interface ActionContext {
  actor: string; // signed-in staff email
}

async function transition(
  taskId: string,
  action: string,
  patch: Partial<TaskRow>,
  ctx: ActionContext,
  extra?: Record<string, unknown>
): Promise<TaskRow> {
  const repo = getRepository();
  const before = await repo.getTask(taskId);
  if (!before) throw new Error(`Task ${taskId} not found`);
  const after = await repo.updateTask(taskId, patch);
  await repo.addAudit({
    task_id: taskId,
    actor: ctx.actor,
    action,
    before: snapshot(before),
    after: { ...snapshot(after), ...(extra ?? {}) },
  });
  return after;
}

function snapshot(t: TaskRow): Record<string, unknown> {
  return {
    status: t.status,
    assigned_to: t.assigned_to,
    snooze_until: t.snooze_until,
    done_at: t.done_at,
  };
}

/** Move to in_review (a human has opened/claimed it). */
export function startReview(taskId: string, ctx: ActionContext) {
  return transition(taskId, 'task.in_review', { status: 'in_review' }, ctx);
}

export function assignTask(taskId: string, assignee: string, ctx: ActionContext) {
  return transition(taskId, 'task.assigned', { assigned_to: assignee }, ctx, { assignee });
}

export function snoozeTask(taskId: string, until: string, ctx: ActionContext) {
  return transition(
    taskId,
    'task.snoozed',
    { status: 'awaiting_client', snooze_until: until },
    ctx,
    { snooze_until: until }
  );
}

/**
 * Dismiss with a mandatory logged reason (spec §6). Protected categories CAN be
 * dismissed, but only explicitly and with the reason recorded — never bulk /
 * silent (spec §6 no-drop guarantee).
 */
export function dismissTask(taskId: string, reason: string, ctx: ActionContext) {
  if (!reason || !reason.trim()) {
    throw new Error('A dismissal reason is required.');
  }
  return transition(taskId, 'task.dismissed', { status: 'dismissed' }, ctx, { reason });
}

/**
 * Mark a policy change as actioned (spec §6). The human has made the change in
 * whatever system holds the policy; we only TRACK completion — the AI never
 * writes to the system of record (spec §8).
 */
export function markPolicyActioned(taskId: string, ctx: ActionContext) {
  return transition(
    taskId,
    'task.policy_actioned',
    { status: 'done', done_at: new Date().toISOString() },
    ctx,
    { note: 'Staff confirmed the policy change was made in the system of record.' }
  );
}

/** Record that an approved reply was sent and advance the task. */
export function recordReplySent(
  taskId: string,
  sentBody: string,
  finalStatus: 'awaiting_client' | 'done',
  ctx: ActionContext
) {
  return transition(
    taskId,
    'reply.sent',
    {
      status: finalStatus,
      ...(finalStatus === 'done' ? { done_at: new Date().toISOString() } : {}),
    },
    ctx,
    { sent_body: sentBody }
  );
}

/** Decorate tasks with derived SLA fields for the dashboard. */
export function withSla(task: TaskWithMessage) {
  const overdue =
    task.protected && task.status !== 'done' && task.status !== 'dismissed'
      ? isOverdue(task.created_at)
      : false;
  return {
    ...task,
    sla_deadline: task.protected ? slaDeadline(new Date(task.created_at)).toISOString() : null,
    overdue,
  };
}
