/**
 * Retention for the two tables that grow with every request: the ledger and the abuse signals.
 * Run by the daily backup job (`node dist/backup.js <dir> <days> --prune`) only AFTER the backup
 * file was written and checked, so a removed row is always still in the newest backups.
 *
 * Light on a shared machine: small batches (one short transaction each, oldest rows first by id, so
 * no full-table scan), a pause between batches so the game server's writes go first, no VACUUM.
 * Free pages are reused by new rows; on files created with auto_vacuum=INCREMENTAL (every file made
 * by this version, see db.ts) a bounded number of pages is handed back to the file system per run.
 *
 * Kept regardless of age: ledger rows that name an escrow hold that is still open (a market listing or
 * a hire wage outlives the window, and support needs its trail).
 */
import type { DB } from './db.js';

export interface PruneOpts {
  keepDays: number;
  /** rows per transaction */
  batch?: number;
  /** pause between transactions (ms) */
  pauseMs?: number;
  now?: number;
  /** at most this many pages are returned to the file system per run (auto_vacuum=INCREMENTAL only) */
  maxVacuumPages?: number;
}
export interface PruneResult {
  keepDays: number; cutoff: number; ledgerDeleted: number; ledgerKeptOpenHolds: number; signalsDeleted: number;
  batches: number; ms: number; pagesFreed: number; freePages: number; pageCount: number;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function pruneRetention(db: DB, o: PruneOpts): Promise<PruneResult> {
  const t0 = Date.now();
  const now = o.now ?? Date.now();
  const batch = Math.max(1, o.batch ?? 500);
  const pause = o.pauseMs ?? 25;
  const cutoff = now - o.keepDays * 86_400_000;
  const out: PruneResult = { keepDays: o.keepDays, cutoff, ledgerDeleted: 0, ledgerKeptOpenHolds: 0, signalsDeleted: 0, batches: 0, ms: 0, pagesFreed: 0, freePages: 0, pageCount: 0 };
  if (!(o.keepDays > 0)) return { ...out, ms: Date.now() - t0 };

  // ---- ledger: walk from the oldest id; stop at the first row inside the window (ids grow with time)
  const qNext = db.prepare('SELECT id, ts, ref FROM ledger WHERE id > ? ORDER BY id LIMIT ?');
  const qOpen = db.prepare("SELECT 1 FROM holds WHERE id = ? AND status = 'held'");
  const qDel = db.prepare('DELETE FROM ledger WHERE id = ?');
  const gateOn = db.prepare('INSERT INTO ledger_prune_gate (before_ts) VALUES (?)');
  const gateOff = db.prepare('DELETE FROM ledger_prune_gate');
  let after = 0;
  for (;;) {
    const step = db.transaction(() => {
      const rows = qNext.all(after, batch) as { id: number; ts: number; ref: string | null }[];
      let deleted = 0, kept = 0, reachedWindow = rows.length < batch;
      gateOn.run(cutoff);
      try {
        for (const r of rows) {
          if (r.ts >= cutoff) { reachedWindow = true; break; }
          after = r.id;
          if (r.ref && qOpen.get(r.ref)) { kept++; continue; }
          qDel.run(r.id);
          deleted++;
        }
      } finally { gateOff.run(); }
      return { deleted, kept, done: reachedWindow };
    });
    const r = step();
    out.batches++;
    out.ledgerDeleted += r.deleted;
    out.ledgerKeptOpenHolds += r.kept;
    if (r.done) break;
    await sleep(pause);
  }

  // ---- signals: plain table, same window
  const qSig = db.prepare('DELETE FROM signals WHERE id IN (SELECT id FROM signals WHERE ts < ? ORDER BY id LIMIT ?)');
  for (;;) {
    const n = qSig.run(cutoff, batch).changes;
    out.batches++;
    out.signalsDeleted += n;
    if (n < batch) break;
    await sleep(pause);
  }

  // ---- give some pages back (never a full VACUUM: that rewrites the whole file and locks it)
  if ((db.pragma('auto_vacuum', { simple: true }) as number) === 2) {
    const free = db.pragma('freelist_count', { simple: true }) as number;
    const pages = db.pragma('page_count', { simple: true }) as number;
    // keep up to 10% of the file free for new rows; return the rest, bounded per run
    const give = Math.min(o.maxVacuumPages ?? 4000, Math.max(0, free - Math.floor(pages * 0.1)));
    if (give > 0) { db.pragma(`incremental_vacuum(${give})`); out.pagesFreed = give; }
  }
  out.freePages = db.pragma('freelist_count', { simple: true }) as number;
  out.pageCount = db.pragma('page_count', { simple: true }) as number;
  out.ms = Date.now() - t0;
  return out;
}
