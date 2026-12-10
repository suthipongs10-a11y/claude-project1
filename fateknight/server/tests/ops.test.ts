import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeServer, signalsOf } from './helpers.js';
import { runAdmin } from '../src/admin.js';
import { Pool, PoolBusy } from '../src/pool.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async (rate = {}) => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000, ...rate }); close = () => s.app.close(); return s; };

describe('bans (admin CLI)', () => {
  it('ban closes sessions and refuses the account; unban restores it; both are in the ledger', async () => {
    const { app, db, player, auth } = await setup();
    const pl = await player();
    const out = runAdmin(['ban', pl.accountId, 'battle results forged'], db) as { sessionsClosed: number };
    expect(out.sessionsClosed).toBe(1);
    expect((await app.inject({ url: '/api/v1/state', headers: pl.h })).statusCode).toBe(401);
    // a new session for the account (transfer code issued earlier, say) is refused too
    db.prepare('INSERT INTO sessions (token_hash, account_id, created_at, last_used, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run((await import('../src/tokens.js')).hashToken('t-banned'), pl.accountId, Date.now(), Date.now(), Date.now() + 1e9);
    const r = await app.inject({ method: 'POST', url: '/api/v1/cmd', headers: { ...auth('t-banned'), 'idempotency-key': 'banned-key-1' }, payload: { cmd: 'summon', args: { n: 1 }, baseRev: 1 } });
    expect(r.statusCode).toBe(403);
    runAdmin(['unban', pl.accountId, 'appeal ok'], db);
    expect((await app.inject({ url: '/api/v1/state', headers: auth('t-banned') })).statusCode).toBe(200);
    const info = runAdmin(['account', pl.accountId], db) as { account: { banned: number }; commands: { n: number } };
    expect(info.account.banned).toBe(0);
    const led = runAdmin(['ledger', pl.accountId], db) as { cmd: string; note: string }[];
    expect(led.map(l => l.cmd)).toEqual(['admin:unban', 'admin:ban', 'new']);
    expect(led[1].note).toBe('battle results forged');
    expect(() => runAdmin(['ban', pl.accountId], db)).toThrow(/usage/);
  });

  it('IP ban (by hash) blocks every API call from that address', async () => {
    const { app, db, player, guest } = await setup();
    const pl = await player({ ip: '10.9.9.9' });
    const res = runAdmin(['ban', pl.accountId, 'farm accounts', '--ip'], db) as { ipBanned: string };
    expect(res.ipBanned).toMatch(/^[0-9a-f]{32}$/);
    const blocked = await app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-real-ip': '10.9.9.9' } });
    expect(blocked.statusCode).toBe(403);
    expect((await app.inject({ url: '/api/v1/health', headers: { 'x-real-ip': '10.9.9.9' } })).statusCode).toBe(200);
    await guest('10.9.9.10'); // others are fine
    runAdmin(['unban-ip', res.ipBanned], db);
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-real-ip': '10.9.9.9' } })).statusCode).toBe(201);
  });
});

describe('abuse signals (log only)', () => {
  it('many accounts from one IP, request floods, out-of-sync replays are recorded for review', async () => {
    const { app, db, guest, player } = await setup({ cmdPerMin: 2 });
    for (let i = 0; i < 7; i++) await guest('10.7.7.7');
    const rows = db.prepare("SELECT account_id FROM signals WHERE kind = 'accounts_per_ip'").all();
    expect(rows.length).toBe(2); // the 6th and 7th account in 24 h (limit 5)
    const pl = await player();
    for (let i = 0; i < 4; i++) await pl.cmd('setFormation', { slot: 0, uuid: null });
    expect(signalsOf(db, pl.accountId, 'flood')).toHaveLength(1);
    const s = runAdmin(['signals', '--kind', 'accounts_per_ip'], db) as { rows: unknown[]; top: unknown[] };
    expect(s.rows).toHaveLength(2);
    void app;
  });
});

describe('health + worker pool', () => {
  it('health reports the verification pool', async () => {
    const { app } = await setup();
    const h = (await app.inject({ url: '/api/v1/health' })).json();
    expect(h.ok).toBe(true);
    expect(h.verify).toEqual({ workers: 0 });
  });

  it('pool: runs jobs on threads, bounds the queue, replaces a worker that hangs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fkpool-'));
    const script = join(dir, 'w.mjs');
    writeFileSync(script, `import { parentPort } from 'node:worker_threads';
parentPort.on('message', m => { if (m.data === 'hang') { for (;;) {} } parentPort.postMessage({ id: m.id, ok: true, value: m.data * 2 }); });`);
    const pool = new Pool(script, 2, { maxQueue: 3, timeoutMs: 300 });
    try {
      expect(await Promise.all([1, 2, 3, 4].map(n => pool.run<number>(n)))).toEqual([2, 4, 6, 8]);
      await expect(pool.run('hang')).rejects.toThrow(/timed out/);
      expect(await pool.run<number>(21)).toBe(42); // a fresh worker took its place
      const many = Array.from({ length: 8 }, (_, i) => pool.run<number>(i).catch(e => e));
      const res = await Promise.all(many);
      expect(res.filter(r => r instanceof PoolBusy).length).toBeGreaterThan(0);
      expect(pool.stats.timeouts).toBe(1);
    } finally { await pool.close(); }
  });
});

describe('shared rules: the server imports no DOM / Phaser code', () => {
  it('walks the import graph of src/shared.ts', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const seen = new Set<string>();
    const resolveImport = (from: string, spec: string) => {
      const base = resolve(dirname(from), spec);
      for (const c of [base, `${base}.ts`, base.replace(/\.js$/, '.ts'), join(base, 'index.ts')]) { try { readFileSync(c); return c; } catch { /* next */ } }
      throw new Error(`cannot resolve ${spec} from ${from}`);
    };
    const walk = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s+'([^']+)'|import\s+'([^']+)'/g)) {
        const spec = m[1] ?? m[2];
        if (!spec.startsWith('.')) { expect(spec, `${file} imports a package`).toMatch(/^node:/); continue; }
        walk(resolveImport(file, spec));
      }
    };
    walk(join(here, '..', 'src', 'shared.ts'));
    const game = [...seen].filter(f => f.includes('/game/src/'));
    expect(game.length).toBeGreaterThan(20);
    for (const f of game) {
      expect(f, 'no UI module').not.toMatch(/\/ui\//);
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/from 'phaser'|\bdocument\.|\bwindow\./);
      if (/\/scenes\//.test(f)) expect(f).toMatch(/scenes\/barks\.ts$/); // pure text tables only
    }
  });
});
