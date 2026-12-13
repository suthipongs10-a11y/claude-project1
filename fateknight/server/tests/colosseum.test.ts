/**
 * The online สนามโคลอสเซียม (src/colosseum.ts) through the real command engine, with a controllable clock: migration 17's tables,
 * the gold fee taken once at entry (and the ledger note), other players' knights as gladiators (filled with generated ones),
 * the server re-runs every fight itself (a real result is accepted, a lying claim changes nothing and is signalled), the daily
 * limit, an injured knight or too little gold cannot enter, no double finish, an abandoned fight settles with the fee
 * forfeited, injuries written to the player's own knight only (never a death), gold never negative, housekeeping.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { colosseumHousekeeping } from '../src/colosseum.js';
import { runToEnd, summarize } from '../src/verify.js';
import { A, CO } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { edit, ledgerRows, signalsOf } from './helpers.js';

const MIN = 6e4;
const T0 = Date.UTC(2026, 11, 10, 5);
type Ret = CO.ColoRet;

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = (seed: string, floor = 14) => {
    const account = createAccount(db);
    const p = veteran(`srv-colo-test-${seed}`, floor);
    p.res.arenaCoin = 200;
    p.res.gold = 100_000;
    insertProfile(db, account, p, 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, key = `k${++keyN}`) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key });
      return r.body as { ok: boolean; rev: number; ret: Ret; msg?: string };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const knight = () => prof().formation.find(u => !!u)!;
    return { account, cmd, prof, knight };
  };
  return { db, join, at: (t: number) => { now = t; }, get now() { return now; } };
}
const truth = (m: CO.ColoMatchInit) => summarize(runToEnd(CO.createColosseum(m)));

describe('online colosseum', () => {
  it('migration 17 adds its own tables; locked below the arena floor without creating anything or charging', async () => {
    const w = world();
    const t = (w.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'colosseum_%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['colosseum_gladiators', 'colosseum_matches']);
    expect(w.db.pragma('user_version', { simple: true })).toBeGreaterThanOrEqual(17);
    const low = w.join('low', 4);
    const h = await low.cmd('colosseumHome');
    expect(h.ok).toBe(true);
    expect(h.ret.view!.unlocked).toBe(false);
    expect(low.prof().arena).toBeUndefined();
    const gold = low.prof().res.gold;
    expect((await low.cmd('colosseumEnter', { knight: low.knight() })).ok).toBe(false);
    expect(low.prof().res.gold).toBe(gold);
  });

  it('accepts a real result: the fee taken once at entry, other players\' knights as gladiators, re-run, reward, injury of the own knight only', async () => {
    const w = world();
    const others = ['o1', 'o2'].map(s => w.join(s));
    for (const o of others) expect((await o.cmd('arenaHome')).ok).toBe(true); // their auto defence teams
    const a = w.join('a');
    expect((await a.cmd('colosseumHome')).ret.view!.unlocked).toBe(true);
    const p0 = a.prof();
    const others0 = others.map(o => o.prof());
    const fee = CO.coloFee(p0.stats.highestFloor);
    const st = await a.cmd('colosseumEnter', { knight: a.knight() });
    expect(st.ok, st.ret.msg).toBe(true);
    const m = st.ret.match!;
    expect(m.gladiators).toHaveLength(10);
    expect(m.gladiators[0].kind).toBe('you');
    expect(m.gladiators[0].snap.m).toHaveLength(1);
    expect(m.gladiators.every(g => g.snap.m.length === 1)).toBe(true);
    expect(m.gladiators.filter(g => g.kind === 'player')).toHaveLength(2);
    expect(m.gladiators.filter(g => g.kind === 'bot')).toHaveLength(7);
    // the fee is gold, taken once, now; nothing else moved
    expect(a.prof().res.gold).toBe(p0.res.gold - fee);
    expect(a.prof().res.shards).toBe(p0.res.shards);
    expect(a.prof().res.crystals).toBe(p0.res.crystals);
    expect(a.prof().res.arenaTicket).toBe(p0.res.arenaTicket);
    const entry = ledgerRows(w.db, a.account).find(r => r.cmd === 'colosseumEnter')!;
    expect(String(entry.note)).toContain(`fee=${fee}`);
    // a second entry while one is pending is refused and charges nothing
    expect((await a.cmd('colosseumEnter', { knight: a.knight() })).ok).toBe(false);
    expect(a.prof().res.gold).toBe(p0.res.gold - fee);
    const t = truth(m);
    w.at(w.now + 3 * MIN);
    const fin = await a.cmd('colosseumFinish', { id: m.id, claim: { result: t.result, time: t.time, units: t.units } });
    expect(fin.ok, fin.ret.msg).toBe(true);
    const r = fin.ret.result!;
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(0);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(0);
    expect(r.survived).toBe(t.units.find(u => u.id === 'g0')!.alive);
    expect(r.reward).toEqual(CO.coloReward({ survived: r.survived, bossKilled: r.bossKilled, top: r.top === 0 }, p0.stats.highestFloor));
    const p1 = a.prof();
    expect(p1.res.arenaCoin).toBe(p0.res.arenaCoin + r.reward.arenaCoin);
    expect(p1.res.gold).toBe(p0.res.gold - fee + r.reward.gold);
    expect(p1.res.gold).toBeGreaterThanOrEqual(0);
    expect(p1.res.shards).toBe(p0.res.shards);
    expect(p1.res.crystals).toBe(p0.res.crystals);
    for (const k of p1.roster) {
      const was = p0.roster.find(x => x.uuid === k.uuid)!;
      expect(k.life).toBe(k.uuid === a.knight() && !r.survived ? 'injured' : was.life);
    }
    expect(r.injured.length).toBe(r.survived ? 0 : 1);
    expect(p1.roster).toHaveLength(p0.roster.length);
    expect(p1.fallen).toEqual(p0.fallen);
    // the other players are never touched
    others.forEach((o, i) => expect(o.prof().roster).toEqual(others0[i].roster));
    // the ledger note carries the fee and the payout; log and replay; a second report is refused
    const led = ledgerRows(w.db, a.account).find(r2 => r2.cmd === 'colosseumFinish')!;
    expect(String(led.note)).toContain(`gold=${r.reward.gold}`);
    const log = (await a.cmd('colosseumLog')).ret.rows!;
    expect(log[0]).toMatchObject({ id: m.id, survived: r.survived, bossKilled: r.bossKilled, survivors: r.survivors, fee, coin: r.reward.arenaCoin, gold: r.reward.gold });
    const rep = (await a.cmd('colosseumReplay', { id: m.id })).ret.match!;
    expect(truth(rep)).toEqual(t);
    expect((await a.cmd('colosseumFinish', { id: m.id })).ok).toBe(false);
    expect(a.prof().res.gold).toBe(p1.res.gold);
  }, 120_000);

  it('a lying claim changes nothing: the server\'s own result settles and the mismatch is signalled; too fast is signalled', async () => {
    const w = world();
    const a = w.join('forge');
    const m = (await a.cmd('colosseumEnter', { knight: a.knight() })).ret.match!;
    const t = truth(m);
    const forged = { result: 'win', time: 1, units: t.units.map(u => ({ ...u, hp: 99999, alive: true })) };
    w.at(w.now + 5_000); // seconds after the start: no one watched a fight of that length
    const p0 = a.prof();
    const fin = await a.cmd('colosseumFinish', { id: m.id, claim: forged });
    expect(fin.ok).toBe(true);
    const r = fin.ret.result!;
    const s = runToEnd(CO.createColosseum(m));
    const own = CO.coloResult(m, s as never, a.prof().stats.highestFloor);
    expect(r.survived).toBe(own.survived);
    expect(r.bossKilled).toBe(own.bossKilled);
    expect(r.reward).toEqual(own.reward);
    expect(a.prof().res.gold).toBe(p0.res.gold + own.reward.gold);
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(1);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(1);
  }, 60_000);

  it('an injured knight, a knight that is not yours or too little gold cannot enter, and nothing is charged', async () => {
    const w = world();
    const a = w.join('block');
    const k = a.knight();
    const gold = a.prof().res.gold;
    expect((await a.cmd('colosseumEnter', { knight: 'k-nobody' })).ok).toBe(false);
    edit(w.db, a.account, p => { p.roster.find(x => x.uuid === k)!.life = 'injured'; });
    const inj = await a.cmd('colosseumEnter', { knight: k });
    expect(inj.ok).toBe(false);
    expect(a.prof().res.gold).toBe(gold);
    edit(w.db, a.account, p => { p.roster.find(x => x.uuid === k)!.life = 'healthy'; p.res.gold = CO.coloFee(p.stats.highestFloor) - 1; });
    const poor = await a.cmd('colosseumEnter', { knight: k });
    expect(poor.ok).toBe(false);
    expect(a.prof().res.gold).toBe(CO.coloFee(a.prof().stats.highestFloor) - 1);
    expect(w.db.prepare('SELECT COUNT(*) n FROM colosseum_matches').get()).toEqual({ n: 0 });
  });

  it(`allows ${CO.COLOSSEUM.perDay} entries a day; a wrong id is refused; a stale fight is abandoned (fee forfeited, nothing paid, no injury); housekeeping`, async () => {
    const w = world();
    const a = w.join('limit');
    expect((await a.cmd('colosseumFinish', { id: '999' })).ok).toBe(false);
    for (let i = 0; i < CO.COLOSSEUM.perDay; i++) {
      const s = await a.cmd('colosseumEnter', { knight: a.knight() });
      expect(s.ok, s.ret.msg).toBe(true);
      w.at(w.now + 3 * MIN);
      expect((await a.cmd('colosseumFinish', { id: s.ret.match!.id })).ok).toBe(true);
      edit(w.db, a.account, p => { for (const k of p.roster) if (k.life === 'injured') k.life = 'healthy'; });
    }
    const gold = a.prof().res.gold;
    const no = await a.cmd('colosseumEnter', { knight: a.knight() });
    expect(no.ok).toBe(false);
    expect(no.ret.msg).toContain(String(CO.COLOSSEUM.perDay));
    expect(a.prof().res.gold).toBe(gold);
    // the next day: one more, never reported
    w.at(w.now + 864e5);
    const s = await a.cmd('colosseumEnter', { knight: a.knight() });
    expect(s.ok, s.ret.msg).toBe(true);
    const fee = CO.coloFee(a.prof().stats.highestFloor);
    expect(a.prof().res.gold).toBe(gold - fee);
    w.at(w.now + 864e5);
    expect(colosseumHousekeeping(w.db, w.now)).toEqual({ abandoned: 1, matches: 0 });
    const log = (await a.cmd('colosseumLog')).ret.rows!;
    expect(log[0]).toMatchObject({ id: s.ret.match!.id, abandoned: true, survived: false, coin: 0, gold: 0, fee });
    expect(a.prof().res.gold).toBe(gold - fee);
    expect(a.prof().roster.every(k => k.life === 'healthy')).toBe(true);
    expect((await a.cmd('colosseumReplay', { id: s.ret.match!.id })).ok).toBe(false);
    // a fight reported after the window is refused too (the server settles it as abandoned instead)
    w.at(w.now + 1);
    const late = await a.cmd('colosseumEnter', { knight: a.knight() });
    expect(late.ok).toBe(true);
    w.at(w.now + (A.ARENA.pendingMin + 1) * MIN);
    expect((await a.cmd('colosseumFinish', { id: late.ret.match!.id })).ok).toBe(false);
    // old fights are pruned with their gladiators
    w.at(w.now + 40 * 864e5);
    expect(colosseumHousekeeping(w.db, w.now).matches).toBe(CO.COLOSSEUM.perDay + 2);
    expect((w.db.prepare('SELECT COUNT(*) n FROM colosseum_gladiators').get() as { n: number }).n).toBe(0);
  }, 180_000);
});
