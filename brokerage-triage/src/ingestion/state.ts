import { getRepository } from '../db';

/** Keys used in the system_state table for Gmail ingestion cursors. */
export const STATE = {
  historyId: 'gmail.history_id',
  watchExpiration: 'gmail.watch_expiration',
  lastPushAt: 'gmail.last_push_at',
  lastSyncAt: 'gmail.last_sync_at',
} as const;

export async function getHistoryId(): Promise<string | null> {
  return getRepository().getState(STATE.historyId);
}

export async function setHistoryId(id: string): Promise<void> {
  await getRepository().setState(STATE.historyId, id);
}

export async function setWatchExpiration(exp: string): Promise<void> {
  await getRepository().setState(STATE.watchExpiration, exp);
}

export async function getWatchExpiration(): Promise<string | null> {
  return getRepository().getState(STATE.watchExpiration);
}

export async function markPush(): Promise<void> {
  await getRepository().setState(STATE.lastPushAt, new Date().toISOString());
}

export async function markSync(): Promise<void> {
  await getRepository().setState(STATE.lastSyncAt, new Date().toISOString());
}

export async function getLastPushAt(): Promise<string | null> {
  return getRepository().getState(STATE.lastPushAt);
}
