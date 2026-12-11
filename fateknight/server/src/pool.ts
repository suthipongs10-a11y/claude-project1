/**
 * A small worker-thread pool with a bounded queue, for battle verification (one tower fight costs
 * ~40-140 ms of CPU, a long quest fight up to ~0.5 s: too much for the event loop). Each job gets a
 * time limit; a worker that overruns is replaced. When the queue is full, callers get PoolBusy and the
 * route answers 503 + Retry-After (the client retries the same Idempotency-Key, so nothing doubles).
 */
import { Worker } from 'node:worker_threads';

export class PoolBusy extends Error { constructor() { super('verification queue full'); } }

interface Job { id: number; data: unknown; timeoutMs?: number; resolve: (v: unknown) => void; reject: (e: Error) => void; timer?: ReturnType<typeof setTimeout> }
interface Slot { w: Worker; job?: Job }

export class Pool {
  private slots: Slot[] = [];
  private queue: Job[] = [];
  private seq = 0;
  private closed = false;
  /** jobs done / failed, for /health and logs */
  stats = { done: 0, failed: 0, timeouts: 0, busy: 0 };

  constructor(private script: URL | string, size: number, private opts: { maxQueue?: number; timeoutMs?: number } = {}) {
    for (let i = 0; i < size; i++) this.slots.push(this.spawn());
  }

  get size() { return this.slots.length; }
  get queued() { return this.queue.length; }

  private spawn(): Slot {
    const slot: Slot = { w: new Worker(this.script) };
    slot.w.on('message', (m: { id: number; ok: boolean; value?: unknown; error?: string }) => {
      const j = slot.job;
      if (!j || j.id !== m.id) return;
      clearTimeout(j.timer);
      slot.job = undefined;
      if (m.ok) { this.stats.done++; j.resolve(m.value); } else { this.stats.failed++; j.reject(new Error(m.error ?? 'worker error')); }
      this.pump();
    });
    slot.w.on('error', err => this.fail(slot, err));
    slot.w.on('exit', code => { if (!this.closed && code !== 0) this.fail(slot, new Error(`worker exited ${code}`)); });
    slot.w.unref();
    return slot;
  }

  private fail(slot: Slot, err: Error) {
    const j = slot.job;
    slot.job = undefined;
    if (j) { clearTimeout(j.timer); this.stats.failed++; j.reject(err); }
    if (this.closed) return;
    const i = this.slots.indexOf(slot);
    if (i >= 0) { void slot.w.terminate(); this.slots[i] = this.spawn(); }
    this.pump();
  }

  /** `timeoutMs`: this job's own time limit (default: the pool's) */
  run<T>(data: unknown, timeoutMs?: number): Promise<T> {
    if (this.closed) return Promise.reject(new Error('pool closed'));
    if (this.queue.length >= (this.opts.maxQueue ?? 200)) { this.stats.busy++; return Promise.reject(new PoolBusy()); }
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ id: ++this.seq, data, timeoutMs, resolve: resolve as (v: unknown) => void, reject });
      this.pump();
    });
  }

  private pump() {
    for (const slot of this.slots) {
      if (slot.job || !this.queue.length) continue;
      const j = this.queue.shift()!;
      slot.job = j;
      j.timer = setTimeout(() => { this.stats.timeouts++; this.fail(slot, new Error('verification timed out')); }, j.timeoutMs ?? this.opts.timeoutMs ?? 5000);
      slot.w.postMessage({ id: j.id, data: j.data });
    }
  }

  async close() {
    this.closed = true;
    for (const j of this.queue) j.reject(new Error('pool closed'));
    this.queue = [];
    await Promise.all(this.slots.map(s => s.w.terminate()));
  }
}
