import { log } from './logger';

/**
 * Dead-simple in-process FIFO worker queue.
 *
 * Its only job is to let the Pub/Sub webhook ACK in <5s and process async
 * (spec §3.5). For a single managed container this is sufficient; if you scale
 * to multiple instances, swap this for a real queue (Cloud Tasks / SQS /
 * BullMQ) behind the same `enqueue` signature.
 */
type Job = () => Promise<void>;

class WorkerQueue {
  private q: Job[] = [];
  private running = false;

  enqueue(job: Job): void {
    this.q.push(job);
    void this.drain();
  }

  /** Resolves when the queue is empty — handy for tests. */
  async onIdle(): Promise<void> {
    while (this.running || this.q.length > 0) {
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (this.q.length) {
        const job = this.q.shift()!;
        try {
          await job();
        } catch (err) {
          log.error('Queue job failed', { err: String(err) });
        }
      }
    } finally {
      this.running = false;
    }
  }
}

export const queue = new WorkerQueue();
