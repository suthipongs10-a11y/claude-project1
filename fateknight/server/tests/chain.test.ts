/**
 * สู้ต่อเนื่อง on the server: command `startRun {base, chain:true}` (schema), the chain climb played through
 * chooseNode / battleFinish with the server's own re-simulation matching the client's, the stronger foes in the
 * state the server issues, the minimum-fight-time rule and the farm counter as for any tower fight.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { MAX_SPEED, runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow, saveProfile } from '../src/store.js';
import { runToEnd, summarize } from '../src/verify.js';
import { A, T } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { signalsOf } from './helpers.js';

const T0 = Date.UTC(2026, 11, 10, 8);

function world(floor = 10, level = 60) {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const account = createAccount(db);
  insertProfile(db, account, veteran('srv-chain', floor, level), 'new');
  const cmd = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key: `k${++keyN}xxxxxx` });
    return { status: r.status, body: r.body as { ok: boolean; rev: number; ret: any; msg?: string; error?: string; verify?: { match: boolean; result: string; time: number } } };
  };
  const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
  const edit = (fn: (p: Profile) => void) => { const row = loadRow(db, account)!; const p = JSON.parse(row.data) as Profile; fn(p); saveProfile(db, account, row.rev, p, now); };
  /** play the open fight honestly: the client's sim (a copy run to the end) is the claim, settled after the time a person would take */
  const play = async (speed = 1) => {
    const state = prof().run!.battle!.state as BattleState;
    const end = summarize(runToEnd(JSON.parse(JSON.stringify(state))));
    now += (end.time * 1000) / speed + 10;
    const fin = await cmd('battleFinish', { claim: { result: end.result, time: end.time, units: end.units } });
    return { fin, end };
  };
  return { db, account, cmd, prof, edit, play, at: (t: number) => { now = t; } };
}

describe('startRun {base, chain}', () => {
  it('accepts the flag, stores it on the run, and builds the one-fight-per-floor map', async () => {
    const w = world();
    const r = await w.cmd('startRun', { base: 0, chain: true });
    expect(r.body.ok).toBe(true);
    const run = w.prof().run!;
    expect(run.chain).toBe(true);
    expect(run.map).toHaveLength(10);
    expect(run.map.every(n => n.length === 1 && (n[0].kind === 'battle' || n[0].kind === 'boss'))).toBe(true);
    expect(run.map[4][0].kind).toBe('boss');
    expect(run.map[9][0].kind).toBe('boss');
  });
  it('without the flag (or chain:false) the run is a normal one', async () => {
    const w = world();
    expect((await w.cmd('startRun', { base: 0 })).body.ok).toBe(true);
    expect(w.prof().run!.chain).toBeUndefined();
    expect(w.prof().run!.map[3].length).toBeGreaterThan(1);
    w.edit(p => { p.run = undefined; });
    expect((await w.cmd('startRun', { base: 0, chain: false })).body.ok).toBe(true);
    expect(w.prof().run!.chain).toBeUndefined();
  });
  it('schema: chain must be a boolean, nothing else is accepted', async () => {
    const w = world();
    for (const chain of ['yes', 1, null, {}]) {
      const r = await w.cmd('startRun', { base: 0, chain });
      expect(r.status).toBe(400);
      expect(r.body.error).toBe('bad_args');
    }
    expect((await w.cmd('startRun', { base: 0, chain: true, extra: 1 })).status).toBe(400);
    expect(w.prof().run).toBeUndefined();
  });
  it('the block must be open, as for a normal start', async () => {
    const w = world(0, 5);
    w.edit(p => { p.stats.highestFloor = 0; });
    const r = await w.cmd('startRun', { base: 10, chain: true });
    expect(r.body.ok).toBe(false);
    expect(w.prof().run).toBeUndefined();
  });
});

describe('a chain climb on the server', () => {
  it('plays floors 1 to 5 by chooseNode / battleFinish; every fight verifies against the client sim (no battle_mismatch) and the camp opens after floor 5', async () => {
    const w = world();
    expect((await w.cmd('startRun', { base: 0, chain: true })).body.ok).toBe(true);
    for (let f = 1; f <= 5; f++) {
      expect(w.prof().run!.floor).toBe(f);
      const c = await w.cmd('chooseNode', { idx: 0 });
      expect(c.body.ok).toBe(true);
      const { fin, end } = await w.play();
      expect(end.result).toBe('win');
      expect(fin.body.ok).toBe(true);
      expect(fin.body.verify).toMatchObject({ match: true, result: 'win' });
      expect(fin.body.ret.won).toBe(true);
      expect(fin.body.ret.tooFast).toBeUndefined();
      expect(fin.body.ret.loot.gold).toBeGreaterThan(0);
      if (f === 5) expect(fin.body.ret.camp).toBe(true);
    }
    expect(signalsOf(w.db, w.account, 'battle_mismatch')).toHaveLength(0);
    const run = w.prof().run!;
    expect(run.floor).toBe(6);
    expect(run.camp).toBe(true);
    expect(run.chain).toBe(true);
    // the free retreat from the camp banks it all
    const gold = run.loot.gold;
    const before = w.prof().res.gold;
    expect((await w.cmd('retreat', { useSeal: false })).body.ok).toBe(true);
    expect(w.prof().res.gold).toBe(before + gold);
    expect((await w.cmd('closeRun')).body.ok).toBe(true);
  });
  it('the fight the server issues has foes +8% over the same fight of a normal climb', async () => {
    const w = world();
    await w.cmd('startRun', { base: 0, chain: true });
    await w.cmd('chooseNode', { idx: 0 });
    const run = w.prof().run!;
    const issued = run.battle!.state as BattleState;
    const p = w.prof();
    p.run = { ...run, chain: undefined, battle: undefined } as never;
    delete (p.run as { chain?: boolean }).chain;
    const normal = T.nodeBattle(p, p.run!, run.battle!.node);
    const e = issued.units.filter(u => u.side === 'e'), n = normal.units.filter(u => u.side === 'e');
    expect(e.length).toBe(n.length);
    e.forEach((u, i) => { expect(u.maxHp).toBe(Math.round(n[i].maxHp * 1.08)); expect(u.patk).toBe(Math.round(n[i].patk * 1.08)); expect(u.matk).toBe(Math.round(n[i].matk * 1.08)); });
  });
  it('a chain fight settled faster than a person could watch it pays nothing (the minimum-fight-time rule), like any tower fight', async () => {
    const w = world();
    await w.cmd('startRun', { base: 0, chain: true });
    await w.cmd('chooseNode', { idx: 0 });
    const state = w.prof().run!.battle!.state as BattleState;
    const end = summarize(runToEnd(JSON.parse(JSON.stringify(state))));
    const fin = await w.cmd('battleFinish', { claim: { result: end.result, time: end.time, units: end.units } }); // no time passed
    expect(fin.body.ok).toBe(true);
    expect(fin.body.ret.tooFast).toBe(true);
    expect(signalsOf(w.db, w.account, 'battle_too_fast')).toHaveLength(1);
    expect(MAX_SPEED).toBe(4);
  });
  it('the repeat-farm counter counts a chain fight like a normal one (floor already beaten)', async () => {
    const w = world();
    await w.cmd('startRun', { base: 0, chain: true });
    await w.cmd('chooseNode', { idx: 0 });
    const { fin } = await w.play();
    expect(fin.body.ok).toBe(true);
    expect(w.prof().farm).toMatchObject({ day: A.arenaDay(T0), n: 1 });
  });
  it('while a chain climb is open the sweep and everything off the run screen are refused', async () => {
    const w = world();
    await w.cmd('startRun', { base: 0, chain: true });
    for (const [name, args] of [['sweepRun', { base: 0 }], ['startRun', { base: 0, chain: true }], ['summon', { n: 1 }]] as const) {
      const r = await w.cmd(name, args as never);
      expect(r.body.ok).toBe(false);
    }
    // a shop or event command has nothing to act on in a chain climb
    expect((await w.cmd('leaveShop')).body.ok).toBe(false);
    expect((await w.cmd('eventChoose', { idx: 0 })).body.ok).toBe(false);
    expect((await w.cmd('chooseNode', { idx: 1 })).body.ok).toBe(false); // one node per floor
    expect(w.prof().run!.floor).toBe(1);
  });
});
