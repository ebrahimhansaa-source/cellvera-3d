import { Router, type Request, type Response } from 'express';
import { config } from '../config';
import { getRepository } from '../db';
import { log } from '../lib/logger';
import { buildDigest } from '../tasks/digest';
import {
  assignTask,
  dismissTask,
  markPolicyActioned,
  recordReplySent,
  snoozeTask,
  startReview,
  withSla,
} from '../tasks/service';
import { requireAuth } from './auth';
import type { Category, TaskStatus } from '../types';

export const api = Router();
api.use(requireAuth);

function actor(req: Request): string {
  return req.actor ?? 'unknown';
}

// ── Read-only views (Phase 3) ────────────────────────────────────────────────

/** Owner-configurable settings the UI needs (§9), minus any secrets. */
api.get('/config', (_req, res) => {
  res.json({
    devMode: config.devMode,
    staffEmails: config.staffEmails,
    slaBusinessHours: config.slaBusinessHours,
    confidenceThreshold: config.confidenceThreshold,
    categoryPriority: config.categoryPriority,
  });
});

api.get('/me', (req, res) => res.json({ actor: actor(req) }));

/** The triage board with filters (category, urgency, assignee, status). */
api.get('/tasks', async (req: Request, res: Response) => {
  const repo = getRepository();
  const status = (req.query.status as string | undefined)?.split(',').filter(Boolean) as
    | TaskStatus[]
    | undefined;
  const category = (req.query.category as string | undefined)?.split(',').filter(Boolean) as
    | Category[]
    | undefined;
  const openOnly = req.query.open !== 'false';

  let tasks = await repo.listTasks({
    status,
    category,
    assigned_to: (req.query.assignee as string) || undefined,
    openOnly: openOnly && !status,
  });

  if (req.query.urgency) {
    const u = (req.query.urgency as string).split(',');
    tasks = tasks.filter((t) => u.includes(t.urgency));
  }

  // Decorate with SLA + sort: pinned protected/overdue first, then newest.
  const decorated = tasks.map(withSla).sort((a, b) => {
    const score = (t: typeof a) =>
      (t.overdue ? 100 : 0) + (t.protected ? 10 : 0) + (t.needs_human_classification ? 5 : 0);
    const d = score(b) - score(a);
    return d !== 0 ? d : a.created_at < b.created_at ? 1 : -1;
  });

  res.json({ tasks: decorated });
});

/** The prominent "needs action" counters (§6). */
api.get('/summary', async (_req, res) => {
  const d = await buildDigest();
  res.json(d.counts);
});

/** Task detail: the task, derived SLA, and its full audit trail. */
api.get('/tasks/:id', async (req, res) => {
  const repo = getRepository();
  const task = await repo.getTaskWithMessage(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  const audit = await repo.listAudit(task.id);
  res.json({ task: withSla(task), audit });
});

// ── Actions (Phase 4) — human-in-the-loop is mandatory (§6/§8) ────────────────

api.post('/tasks/:id/review', async (req, res) => {
  const t = await startReview(req.params.id, { actor: actor(req) });
  res.json({ task: t });
});

api.post('/tasks/:id/assign', async (req, res) => {
  const assignee = String(req.body?.assignee ?? '');
  if (!assignee) {
    res.status(400).json({ error: 'assignee required' });
    return;
  }
  const t = await assignTask(req.params.id, assignee, { actor: actor(req) });
  res.json({ task: t });
});

api.post('/tasks/:id/snooze', async (req, res) => {
  const until = String(req.body?.until ?? '');
  if (!until) {
    res.status(400).json({ error: 'until (ISO timestamp) required' });
    return;
  }
  const t = await snoozeTask(req.params.id, until, { actor: actor(req) });
  res.json({ task: t });
});

api.post('/tasks/:id/dismiss', async (req, res) => {
  const reason = String(req.body?.reason ?? '');
  try {
    const t = await dismissTask(req.params.id, reason, { actor: actor(req) });
    res.json({ task: t });
  } catch (err) {
    res.status(400).json({ error: String(err instanceof Error ? err.message : err) });
  }
});

/** Mark a policy change actioned — staff confirm they made the change (§6). */
api.post('/tasks/:id/mark-actioned', async (req, res) => {
  const t = await markPolicyActioned(req.params.id, { actor: actor(req) });
  res.json({ task: t });
});

/**
 * Approve & send the (possibly edited) draft reply via Gmail, then advance the
 * task (§6). Nothing is sent without this explicit human action. In DEV_MODE
 * the send is logged, not transmitted.
 */
api.post('/tasks/:id/approve-reply', async (req, res) => {
  const repo = getRepository();
  const task = await repo.getTaskWithMessage(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  const body = String(req.body?.body ?? task.suggested_reply ?? '').trim();
  if (!body) {
    res.status(400).json({ error: 'reply body is empty' });
    return;
  }
  const finalStatus = req.body?.final_status === 'done' ? 'done' : 'awaiting_client';

  try {
    if (config.devMode || !config.gmail.refreshToken) {
      log.info('approve-reply (dev — not actually sent)', {
        task_id: task.id,
        to: task.message.raw_from,
        body,
      });
    } else {
      const { sendReply } = await import('../gmail/client');
      await sendReply({
        threadId: task.message.thread_id,
        to: task.message.raw_from,
        subject: task.message.raw_subject || 'Your enquiry',
        inReplyToMessageId: task.message.gmail_message_id,
        body,
      });
    }
    const updated = await recordReplySent(task.id, body, finalStatus, { actor: actor(req) });
    res.json({ task: updated, sent: !(config.devMode || !config.gmail.refreshToken) });
  } catch (err) {
    log.error('approve-reply send failed', { task_id: task.id, err: String(err) });
    res.status(502).json({ error: 'failed to send reply', detail: String(err) });
  }
});
