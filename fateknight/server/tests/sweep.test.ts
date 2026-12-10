/**
 * กวาดชั้น online (src/sweep.ts): the server plays the whole block itself, through the real command engine.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { runToEnd } from '../src/verify.js';
import { SW } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { ledgerRows, makeServer, signalsOf } from './helpers.js';

/** 2026-12-10 15:00 Thai */
const T0 = Date.UTC(2026, 11, 10, 8);

function world(kill?: (s: BattleState, n: number) => void) {
  const db = openDb(':memory:');
  let now = T0;
  let fights = 0;
  const e: Engine = {
    db, now: () => now,
    verify: async s => { fights++; const f = runToEnd(s); kill?.(f, fights); return f; },
  };
  let keyN = 0;
  const join = (seed: string, floor = 10, level = 40) => {
    const account = createAccount(db);
    const p = veteran(`srv-sweep-test-${seed}`, floor, level);
    insertProfile(db, account, p, 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, key = `k${++keyN}xxxxxx`, baseRev = loadRow(db, account)!.rev) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev, key });
      return { status: r.status, replay: r.replay, body: r.body as { ok: boolean; rev: number; ret: SW.SweepResult; msg?: string; error?: string } };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    return { account, cmd, prof };
  };
  return { db, e, join, at: (t: number) => { now = t; }, get now() { return now; }, get fights() { return fights; } };
}

describe('sweepRun', () => {
  it('plays a cleared block on the server: rewards banked, ledger note, every fight verified on the pool once', async () => {
    const w = world();
    const a = w.join('a');
    const before = a.prof();
    expect(SW.sweepBlock(before, 0, T0)).toBeUndefined();
    const r = await a.cmd('sweepRun', { base: 0 });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.stop).toBe('cleared');
    expect(r.body.ret.fights).toHaveLength(8);
    expect(w.fights).toBe(8); // the pre step's runs, reused by the transaction (no second simulation)
    const after = a.prof();
    expect(after.run).toBeUndefined();
    expect(after.stats.clears).toBe(before.stats.clears + 1);
    const gold = r.body.ret.reports.reduce((s, x) => s + x.loot.gold, 0);
    expect(after.res.gold).toBe(before.res.gold + gold);
    expect(after.sweep).toMatchObject({ n: 1, last: T0 });
    const row = ledgerRows(w.db, a.account).at(-1)!;
    expect(row.cmd).toBe('sweepRun');
    expect(row.ok).toBe(1);
    expect(String(row.note)).toMatch(/^sweep base=0 fights=8 stop=cleared deaths=0 verify=\d+ms cached=8$/);
  });

  it('a replayed Idempotency-Key returns the same answer and pays nothing twice', async () => {
    const w = world();
    const a = w.join('b');
    const rev = loadRow(w.db, a.account)!.rev;
    const r1 = await a.cmd('sweepRun', { base: 0 }, 'same-key-123', rev);
    const gold = a.prof().res.gold;
    w.at(T0 + 60_000);
    const r2 = await a.cmd('sweepRun', { base: 0 }, 'same-key-123', rev); // the client retrying a lost answer
    expect(w.fights).toBe(8);
    expect(r2.replay).toBe(true);
    expect(r2.body).toEqual(r1.body);
    expect(a.prof().res.gold).toBe(gold);
    expect(a.prof().sweep!.n).toBe(1);
  });

  it('refuses forged or impossible requests: results in the args, an uncleared block, a bad base, during a climb', async () => {
    const w = world();
    const a = w.join('c');
    const forged = await a.cmd('sweepRun', { base: 0, result: 'win', loot: { gold: 1e9 } });
    expect(forged.status).toBe(400);
    expect(forged.body.error).toBe('bad_args');
    const far = await a.cmd('sweepRun', { base: 10 });
    expect(far.body.ok).toBe(false);
    expect(far.body.msg).toContain('พิชิตบอสใหญ่');
    expect((await a.cmd('sweepRun', { base: 5 })).body.ok).toBe(false);
    expect((await a.cmd('sweepRun', { base: -10 })).status).toBe(400);
    expect(w.fights).toBe(0); // refused sweeps never reach a fight
    expect((await a.cmd('startRun', { base: 0 })).body.ok).toBe(true);
    const during = await a.cmd('sweepRun', { base: 0 });
    expect(during.body.ok).toBe(false);
    expect(signalsOf(w.db, a.account, 'impossible_sequence').length).toBe(1);
    expect(a.prof().sweep).toBeUndefined();
  });

  it('enforces the cooldown and the daily limit by the server clock', async () => {
    const w = world();
    const a = w.join('d');
    expect((await a.cmd('sweepRun', { base: 0 })).body.ok).toBe(true);
    const soon = await a.cmd('sweepRun', { base: 0 });
    expect(soon.body.ok).toBe(false);
    expect(soon.body.msg).toContain('วินาที');
    w.at(T0 + SW.SWEEP.cooldownSec * 1000);
    expect((await a.cmd('sweepRun', { base: 0 })).body.ok).toBe(true);
    // spend the rest of the day
    for (let i = 2; i < SW.SWEEP.perDay; i++) { w.at(w.now + SW.SWEEP.cooldownSec * 1000); expect((await a.cmd('sweepRun', { base: 0 })).body.ok).toBe(true); }
    w.at(w.now + SW.SWEEP.cooldownSec * 1000);
    const over = await a.cmd('sweepRun', { base: 0 });
    expect(over.body.ok).toBe(false);
    expect(over.body.msg).toContain(`วันละ ${SW.SWEEP.perDay}`);
    w.at(Date.UTC(2026, 11, 11, 0)); // 07:00 Thai next day
    expect((await a.cmd('sweepRun', { base: 0 })).body.ok).toBe(true);
  }, 60_000);

  it('refuses a block whose power bar is not green, without spending CPU', async () => {
    const w = world();
    const weak = w.join('e', 10, 4);
    const r = await weak.cmd('sweepRun', { base: 0 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('ไม่เป็นสีเขียว');
    expect(w.fights).toBe(0);
  });

  it('stops right after a fight in which a knight died; the climb stays open and the death is permanent', async () => {
    // the server's own fight result has a knight fall in the 3rd fight (a stand-in for an unlucky real fight:
    // the game tests show the real sim doing it, tests/hubFeatures.test.ts)
    const w = world((s, n) => { if (n === 3) { const u = s.units.find(x => x.side === 'p' && x.alive)!; u.alive = false; u.hp = 0; } });
    const a = w.join('f');
    const r = await a.cmd('sweepRun', { base: 0 });
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.stop).toBe('death');
    expect(r.body.ret.fights).toHaveLength(3);
    expect(r.body.ret.runOpen).toBe(true);
    const p = a.prof();
    expect(p.run && !p.run.done).toBe(true);
    expect(p.fallen).toHaveLength(1);
    expect(w.fights).toBe(3);
    // the player takes over on the map: the ordinary climb commands work
    expect((await a.cmd('retreat', { useSeal: true })).body.ok).toBe(true);
    expect((await a.cmd('closeRun', {})).body.ok).toBe(true);
    expect(String(ledgerRows(w.db, a.account).find(x => x.cmd === 'sweepRun')!.note)).toContain('stop=death deaths=1');
  });
});

describe('sweepRun over HTTP', () => {
  it('goes through /api/v1/cmd with the normal envelope (rate limit, idempotency header)', async () => {
    const s = await makeServer();
    const pl = await s.player({ profile: p => Object.assign(p, veteran('srv-sweep-http', 10, 40), { seed: p.seed }) });
    const r = await pl.cmd('sweepRun', { base: 0 });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.fights.length).toBe(8);
    // the answer carries the profile delta (resources and stats changed)
    expect(Object.keys(r.body.delta.set)).toEqual(expect.arrayContaining(['res', 'stats']));
    await s.app.close();
  });
});
