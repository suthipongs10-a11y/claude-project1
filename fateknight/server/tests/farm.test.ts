/**
 * Tower anti-farming on the server: repeat-reward counter through commands (game/farm.ts), the minimum fight time
 * (a fight over faster than sim time / MAX_SPEED pays nothing), and the farm_heavy / farm_marathon signals
 * (src/farmWatch.ts).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, type DB } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { MAX_SPEED, runCommand, type Engine } from '../src/engine.js';
import { FARM_WATCH, noteTowerFights, resetFarmWatch } from '../src/farmWatch.js';
import { insertProfile, loadRow, saveProfile } from '../src/store.js';
import { runToEnd, summarize } from '../src/verify.js';
import { A } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { signalsOf } from './helpers.js';

/** 2026-12-10 15:00 Thai */
const T0 = Date.UTC(2026, 11, 10, 8);
const DAY = A.arenaDay(T0);

beforeEach(() => resetFarmWatch());

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = (seed: string, floor = 10) => {
    const account = createAccount(db);
    insertProfile(db, account, veteran(`srv-farm-${seed}`, floor, 40), 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key: `k${++keyN}xxxxxx` });
      return { status: r.status, body: r.body as { ok: boolean; rev: number; ret: any; msg?: string; error?: string } };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    /** edit the stored profile directly (test setup) */
    const edit = (fn: (p: Profile) => void) => { const row = loadRow(db, account)!; const p = JSON.parse(row.data) as Profile; fn(p); saveProfile(db, account, row.rev, p, now); };
    /** start a fresh climb, open the floor-1 fight, and settle it `elapsedMs` later with an honest claim */
    const fightAt = async (elapsedMs: number | ((simSeconds: number) => number)) => {
      edit(p => { p.run = undefined; });
      expect((await cmd('startRun', { base: 0 })).body.ok).toBe(true);
      const node = await cmd('chooseNode', { idx: 0 });
      expect(node.body.ok).toBe(true);
      const state = prof().run!.battle!.state as BattleState;
      const end = summarize(runToEnd(JSON.parse(JSON.stringify(state))));
      const t = typeof elapsedMs === 'function' ? elapsedMs(end.time) : elapsedMs;
      const opened = now;
      now = opened + t;
      const fin = await cmd('battleFinish', { claim: { result: end.result, time: end.time, units: end.units } });
      return { fin, sim: end.time, result: end.result };
    };
    return { account, cmd, prof, edit, fightAt };
  };
  return { db, join, at: (t: number) => { now = t; }, get now() { return now; } };
}

const zero = (l: Record<string, number>) => Object.values(l).every(v => v === 0);

describe('repeat-farm counter through commands', () => {
  it('counts a repeat win, keeps the count across other commands, and cuts the pay once past 30', async () => {
    const w = world();
    const a = w.join('count');
    const slow = (sim: number) => sim * 1000; // a person watching at x1
    const first = await a.fightAt(slow);
    expect(first.result).toBe('win');
    expect(first.fin.body.ok).toBe(true);
    expect(first.fin.body.ret.farm).toBeUndefined();
    expect(first.fin.body.ret.loot.gold).toBeGreaterThan(0);
    expect(a.prof().farm).toMatchObject({ day: DAY, n: 1 });
    // other commands do not disturb it
    expect((await a.cmd('closeRun')).status).toBe(200);
    expect(a.prof().farm).toMatchObject({ day: DAY, n: 1 });
    // jump to repeat number 31
    a.edit(p => { p.farm = { day: DAY, n: 30 }; });
    const cut = await a.fightAt(slow);
    expect(cut.fin.body.ret.farm).toMatchObject({ loot: 0.5, exp: 1, k: 31 });
    expect(cut.fin.body.ret.loot.gold).toBe(Math.floor(first.fin.body.ret.loot.gold * 0.5));
    expect(a.prof().farm).toMatchObject({ day: DAY, n: 31 });
    // the next Thai day starts again at full pay
    w.at(T0 + 24 * 3_600_000);
    const next = await a.fightAt(slow);
    expect(next.fin.body.ret.farm).toBeUndefined();
    expect(a.prof().farm).toMatchObject({ day: DAY + 1, n: 1 });
  });

  it('a fight on a floor above the highest one is not a repeat (bosses: game/tests/farm.test.ts)', async () => {
    const w = world();
    const a = w.join('boss');
    a.edit(p => { p.stats.highestFloor = 0; }); // floor 1 is a new floor
    await a.fightAt(s => s * 1000);
    expect(a.prof().farm).toBeUndefined();
  });
});

describe('minimum fight time', () => {
  it('too fast: the run advances exactly as before, nothing is paid, the counter stays, the signal is raised', async () => {
    const w = world();
    const a = w.join('fast');
    const before = a.prof();
    const r = await a.fightAt(0);
    expect(r.result).toBe('win');
    expect(r.fin.body.ok).toBe(true);
    expect(r.fin.body.ret.tooFast).toBe(true);
    expect(r.fin.body.ret.won).toBe(true);
    expect(zero(r.fin.body.ret.loot)).toBe(true);
    expect(r.fin.body.ret.items).toEqual([]);
    expect(r.fin.body.ret.exp).toBe(0);
    const after = a.prof();
    expect(after.run!.floor).toBe(2);              // the climb went on
    expect(after.run!.battle).toBeUndefined();
    expect(zero(after.run!.loot as unknown as Record<string, number>)).toBe(true);
    expect(after.farm).toBeUndefined();
    expect(after.train.tokens).toBe(before.train.tokens);
    expect(after.roster.map(k => k.xp)).toEqual(before.roster.map(k => k.xp));
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(1);
  });

  it('exactly at sim time / MAX_SPEED the fight pays; one millisecond sooner it does not', async () => {
    const w = world();
    const a = w.join('edge');
    const atEdge = await a.fightAt(sim => Math.ceil((sim * 1000) / MAX_SPEED)); // ceil = the first whole ms that is not "sooner"
    expect(atEdge.fin.body.ret.tooFast).toBeUndefined();
    expect(atEdge.fin.body.ret.loot.gold).toBeGreaterThan(0);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(0);
    const sooner = await a.fightAt(sim => Math.ceil((sim * 1000) / MAX_SPEED) - 1);
    expect(sooner.fin.body.ret.tooFast).toBe(true);
    expect(zero(sooner.fin.body.ret.loot)).toBe(true);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(1);
  });

  it('a legitimate fight at the client\'s top speed (x3) is never too fast', async () => {
    const w = world();
    const a = w.join('x3');
    for (let i = 0; i < 3; i++) {
      const r = await a.fightAt(sim => Math.ceil((sim * 1000) / 3));
      expect(r.fin.body.ret.tooFast).toBeUndefined();
      expect(r.fin.body.ret.loot.gold).toBeGreaterThan(0);
    }
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(0);
    expect(MAX_SPEED).toBeGreaterThan(3);
  });

  it('a sweep is exempt from both the time check and the repeat counter', async () => {
    const w = world();
    const a = w.join('sweep');
    const r = await a.cmd('sweepRun', { base: 0 });
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.reports.some((x: { tooFast?: boolean }) => x.tooFast)).toBe(false);
    expect(a.prof().farm).toBeUndefined();
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(0);
  });
});

describe('farm_heavy / farm_marathon signals', () => {
  const count = (db: DB, acc: string, kind: string) => signalsOf(db, acc, kind).length;

  it('farm_heavy is raised once per account per day, when the day passes 300 settled fights (engine path)', async () => {
    const w = world();
    const a = w.join('heavy');
    noteTowerFights(w.db, a.account, undefined, FARM_WATCH.heavyPerDay - 2, T0); // 298 so far
    await a.fightAt(s => s * 1000);                                              // 299
    await a.fightAt(s => s * 1000);                                              // 300: not yet past it
    expect(count(w.db, a.account, 'farm_heavy')).toBe(0);
    await a.fightAt(s => s * 1000);                                              // 301
    expect(count(w.db, a.account, 'farm_heavy')).toBe(1);
    await a.fightAt(s => s * 1000);
    expect(count(w.db, a.account, 'farm_heavy')).toBe(1);
    // a new day can raise it again; a loss or a too-fast fight counts as a settled fight too
    noteTowerFights(w.db, a.account, undefined, 400, T0 + 24 * 3_600_000);
    expect(count(w.db, a.account, 'farm_heavy')).toBe(2);
    noteTowerFights(w.db, a.account, undefined, 400, T0 + 24 * 3_600_000 + 1000);
    expect(count(w.db, a.account, 'farm_heavy')).toBe(2);
  });

  it('a sweep counts all of its fights', async () => {
    const w = world();
    const a = w.join('heavysweep');
    noteTowerFights(w.db, a.account, undefined, FARM_WATCH.heavyPerDay - 5, T0);
    await a.cmd('sweepRun', { base: 0 }); // 8 fights
    expect(count(w.db, a.account, 'farm_heavy')).toBe(1);
  });

  it('farm_marathon: a fight in every 10-minute window for 6 hours raises it once a day; a gap restarts the streak', () => {
    const db = openDb(':memory:');
    const acc = createAccount(db);
    const MIN = 60_000;
    // one fight every 9 minutes: 5h59m is not enough, 6h is
    let t = T0;
    const streakStart = t;
    while (t - streakStart < FARM_WATCH.marathonMs - 9 * MIN) { noteTowerFights(db, acc, undefined, 1, t); t += 9 * MIN; }
    expect(count(db, acc, 'farm_marathon')).toBe(0);
    while (t - streakStart < FARM_WATCH.marathonMs) { noteTowerFights(db, acc, undefined, 1, t); t += 9 * MIN; }
    noteTowerFights(db, acc, undefined, 1, t);
    expect(count(db, acc, 'farm_marathon')).toBe(1);
    noteTowerFights(db, acc, undefined, 1, t + 9 * MIN);
    expect(count(db, acc, 'farm_marathon')).toBe(1); // once per day

    // a person who plays 5 hours, takes an 11-minute break and plays 5 more: never raised
    const b = createAccount(db);
    let u = T0 + 24 * 3_600_000 * 3;
    for (let i = 0; i < 5 * 6; i++) { noteTowerFights(db, b, undefined, 1, u); u += 10 * MIN; }
    u += 11 * MIN;
    for (let i = 0; i < 5 * 6; i++) { noteTowerFights(db, b, undefined, 1, u); u += 10 * MIN; }
    expect(count(db, b, 'farm_marathon')).toBe(0);
    // a gap of exactly 10 minutes between fights still counts as covering every window
    const c = createAccount(db);
    let v = T0 + 24 * 3_600_000 * 6;
    for (let i = 0; i <= 36; i++) { noteTowerFights(db, c, undefined, 1, v); v += 10 * MIN; }
    expect(count(db, c, 'farm_marathon')).toBe(1);
  });
});
