/**
 * What keeps the database small: ledger + abuse-signal retention (retention.ts, migration 3), incremental
 * auto-vacuum on new files, deflated replay answers in the idempotency table (engine.ts).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { migrate, openDb } from '../src/db.js';
import { pruneRetention } from '../src/retention.js';
import { signal, writeLedger } from '../src/ledger.js';
import { packAnswer, unpackAnswer } from '../src/engine.js';
import { makeServer } from './helpers.js';

const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });
const tmp = () => { const d = mkdtempSync(join(tmpdir(), 'fk-ret-')); dirs.push(d); return d; };

describe('ledger retention', () => {
  const DAY = 86_400_000;
  it('removes only rows older than the window, keeps rows of open escrow holds, and nobody else can delete', async () => {
    const db = openDb(':memory:');
    const now = Date.now();
    for (let i = 0; i < 1200; i++) writeLedger(db, { account: 'acc', cmd: 'summon', ok: true, ts: now - 200 * DAY + i * 1000 });
    writeLedger(db, { account: 'acc', cmd: 'hold', ok: true, ref: 'hold-open', ts: now - 150 * DAY });
    writeLedger(db, { account: 'acc', cmd: 'hold', ok: true, ref: 'hold-done', ts: now - 150 * DAY });
    db.prepare("INSERT INTO holds (id, account_id, ref, assets, status, created_at) VALUES ('hold-open', 'acc', 'market:1', '{}', 'held', ?), ('hold-done', 'acc', 'market:2', '{}', 'transferred', ?)").run(now, now);
    for (let i = 0; i < 30; i++) writeLedger(db, { account: 'acc', cmd: 'summon', ok: true, ts: now - 10 * DAY + i });
    for (let i = 0; i < 7; i++) signal(db, 'flood', { account: 'acc' });
    db.prepare('UPDATE signals SET ts = ? WHERE id <= 5').run(now - 100 * DAY);

    // the append-only rule still holds outside retention
    expect(() => db.prepare('DELETE FROM ledger WHERE id = 1').run()).toThrow(/append-only/);
    expect(() => db.prepare('UPDATE ledger SET cmd = ? WHERE id = 1').run('x')).toThrow(/append-only/);

    const r = await pruneRetention(db, { keepDays: 90, batch: 100, pauseMs: 0, now });
    expect(r.ledgerDeleted).toBe(1201);
    expect(r.ledgerKeptOpenHolds).toBe(1);
    expect(r.signalsDeleted).toBe(5);
    expect(r.batches).toBeGreaterThan(12);
    const left = db.prepare('SELECT ref, ts FROM ledger ORDER BY id').all() as { ref: string | null; ts: number }[];
    expect(left).toHaveLength(31);
    expect(left[0].ref).toBe('hold-open');
    expect(left.slice(1).every(x => x.ts >= now - 90 * DAY)).toBe(true);
    expect((db.prepare('SELECT COUNT(*) AS n FROM ledger_prune_gate').get() as { n: number }).n).toBe(0);
    expect(() => db.prepare('DELETE FROM ledger').run()).toThrow(/append-only/);
    // a second run has nothing to do and stops at once
    const again = await pruneRetention(db, { keepDays: 90, pauseMs: 0, now });
    expect(again.ledgerDeleted).toBe(0);
    // keepDays 0 = keep everything
    expect((await pruneRetention(db, { keepDays: 0, now: now + 1000 * DAY })).ledgerDeleted).toBe(0);
  });

  it('new database files use incremental auto-vacuum; retention hands pages back without VACUUM', async () => {
    const dir = tmp();
    const db = openDb(dir);
    expect(db.pragma('auto_vacuum', { simple: true })).toBe(2);
    const now = Date.now();
    const big = 'x'.repeat(2000);
    const ins = db.transaction(() => { for (let i = 0; i < 3000; i++) writeLedger(db, { account: 'acc', cmd: 'summon', ok: true, note: big, ts: now - 100 * 86_400_000 }); });
    ins();
    const before = db.pragma('page_count', { simple: true }) as number;
    const r = await pruneRetention(db, { keepDays: 90, pauseMs: 0, now });
    expect(r.ledgerDeleted).toBe(3000);
    expect(r.pagesFreed).toBeGreaterThan(0);
    expect(r.pageCount).toBeLessThan(before);
    db.close();
    // an existing file keeps its mode (no rewrite on upgrade)
    const old = new Database(join(dir, 'old.sqlite3'));
    old.exec('CREATE TABLE t (x)');
    migrate(old);
    expect(old.pragma('auto_vacuum', { simple: true })).toBe(0);
    old.close();
  });
});

describe('stored command answers (idempotency)', () => {
  it('are stored deflated, replay identically, and rows written as plain JSON still replay', async () => {
    const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 });
    try {
      const pl = await s.player();
      const base = pl.rev;
      const a = await pl.cmd('summon', { n: 1 }, { key: 'pack-key-0001', baseRev: base });
      const row = s.db.prepare("SELECT response FROM idempotency WHERE key = 'pack-key-0001'").get() as { response: Buffer };
      expect(Buffer.isBuffer(row.response)).toBe(true);
      expect(row.response.length).toBeLessThan(JSON.stringify(a.body).length);
      const b = await pl.cmd('summon', { n: 1 }, { key: 'pack-key-0001', baseRev: base });
      expect(b.headers['idempotent-replay']).toBe('true');
      expect(b.body).toEqual(a.body);
      // a row from before this change (JSON text)
      s.db.prepare("UPDATE idempotency SET response = ? WHERE key = 'pack-key-0001'").run(JSON.stringify(a.body));
      expect((await pl.cmd('summon', { n: 1 }, { key: 'pack-key-0001', baseRev: base })).body).toEqual(a.body);
      expect(unpackAnswer(packAnswer({ x: 'ไทย' }))).toEqual({ x: 'ไทย' });
    } finally { await s.app.close(); }
  });
});
