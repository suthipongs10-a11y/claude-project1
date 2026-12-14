/**
 * The online ลานประลองกลาดิเอเตอร์ (src/isoArena.ts) through the real command engine, with a controllable clock:
 * the server re-runs every fight itself (a real result is accepted, a forged claim changes nothing), the wager is
 * capped and settled, injuries are written to the attacker's knights only, nobody dies, the lane arena is untouched.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { isoHousekeeping } from '../src/isoArena.js';
import { runToEnd, summarize } from '../src/verify.js';
import { A, IP } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { signalsOf } from './helpers.js';

const { ARENA } = A;
const MIN = 6e4;
const T0 = Date.UTC(2026, 11, 10, 5);
type Ret = IP.IsoRet;

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = (seed: string, floor = 14) => {
    const account = createAccount(db);
    const p = veteran(`srv-iso-test-${seed}`, floor);
    p.res.arenaCoin = 200;
    insertProfile(db, account, p, 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, key = `k${++keyN}`) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key });
      return r.body as { ok: boolean; rev: number; ret: Ret; msg?: string };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const sheet = () => prof().formation.slice(0, 5);
    return { account, cmd, prof, sheet };
  };
  return { db, join, at: (t: number) => { now = t; }, get now() { return now; } };
}
const truth = (m: IP.IsoMatchInit) => summarize(runToEnd(IP.createIsoPvp(m.att, m.def, m.seed)));
const claimOf = (m: IP.IsoMatchInit) => { const t = truth(m); return { result: t.result, time: t.time, units: t.units }; };

describe('online iso arena', () => {
  it('migration 6 adds its own tables; locked below the arena floor without creating anything', async () => {
    const w = world();
    const t = (w.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'iso_pvp_%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['iso_pvp_matches', 'iso_pvp_players']);
    const low = w.join('low', 4);
    const h = await low.cmd('isoHome');
    expect(h.ok).toBe(true);
    expect(h.ret.view!.unlocked).toBe(false);
    expect(low.prof().arena).toBeUndefined();
    expect((await low.cmd('isoOpponents', { refresh: false })).ok).toBe(false);
  });

  it('accepts a real result: re-runs the fight, settles rating, reward, wager and injuries (never a death)', async () => {
    const w = world();
    const a = w.join('a');
    const home = (await a.cmd('isoHome')).ret.view!;
    expect(home.rating).toBe(ARENA.rating.start);
    expect(home.wagerCap).toBe(20);
    const opps = (await a.cmd('isoOpponents', { refresh: false })).ret.opps!;
    expect(opps).toHaveLength(3);
    expect((await a.cmd('isoStart', { opp: opps[0].id, sheet: a.sheet(), stake: 25 })).ok).toBe(false);
    const p0 = a.prof();
    const st = await a.cmd('isoStart', { opp: opps[0].id, sheet: a.sheet(), stake: 20 });
    expect(st.ok).toBe(true);
    const m = st.ret.match!;
    expect(m.stake).toBe(20);
    expect(a.prof().res.arenaCoin).toBe(p0.res.arenaCoin - 20);
    expect(a.prof().res.arenaTicket).toBe(p0.res.arenaTicket - 1);
    const t = truth(m);
    w.at(w.now + 3 * MIN);
    const fin = await a.cmd('isoFinish', { id: m.id, claim: { result: t.result, time: t.time, units: t.units } });
    expect(fin.ok).toBe(true);
    const r = fin.ret.result!;
    expect(r.won).toBe(t.result === 'win');
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(0);
    const p1 = a.prof();
    expect(p1.res.arenaCoin).toBe(p0.res.arenaCoin - 20 + r.payout + r.reward.arenaCoin);
    expect(r.payout).toBe(r.won ? 40 : 0);
    const down = t.units.filter(u => !u.alive).map(u => u.id);
    expect(r.injured).toHaveLength(down.length);
    for (const k of p1.roster) {
      const was = p0.roster.find(x => x.uuid === k.uuid)!;
      expect(k.life).toBe(r.injured.some(x => x.uuid === k.uuid) ? 'injured' : was.life);
    }
    expect(p1.roster).toHaveLength(p0.roster.length);
    expect(p1.fallen).toEqual(p0.fallen);
    expect((await a.cmd('isoHome')).ret.view!.rating).toBe(r.after);
    // the lane arena did not move
    expect((await a.cmd('arenaHome')).ret.view!.rating).toBe(ARENA.rating.start);
    // log and replay
    const log = (await a.cmd('isoLog')).ret.rows!;
    expect(log[0]).toMatchObject({ id: m.id, won: r.won, stake: 20, injured: r.injured.length });
    const rep = (await a.cmd('isoReplay', { id: m.id })).ret.match!;
    expect(truth(rep)).toEqual(t);
    // a second report of the same fight is refused
    expect((await a.cmd('isoFinish', { id: m.id, claim: claimOf(m) })).ok).toBe(false);
  }, 60_000);

  it('a forged claim changes nothing: the server result stands and the mismatch is signalled', async () => {
    const w = world();
    const a = w.join('forge');
    const opps = (await a.cmd('isoOpponents', { refresh: false })).ret.opps!;
    const m = (await a.cmd('isoStart', { opp: opps[2].id, sheet: a.sheet(), stake: 10 })).ret.match!;
    const t = truth(m);
    const forged = { result: t.result === 'win' ? 'loss' : 'win', time: 1, units: t.units.map(u => ({ ...u, hp: 99999, alive: true })) };
    w.at(w.now + 3 * MIN);
    const fin = await a.cmd('isoFinish', { id: m.id, claim: forged });
    expect(fin.ok).toBe(true);
    expect(fin.ret.result!.won).toBe(t.result === 'win');
    expect(fin.ret.result!.injured).toHaveLength(t.units.filter(u => !u.alive).length);
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(1);
  }, 60_000);

  it('injured knights must be treated first; the wager is capped per day and never drives coins below zero', async () => {
    const w = world();
    const a = w.join('cap');
    const opps = (await a.cmd('isoOpponents', { refresh: false })).ret.opps!;
    // an injured knight in the sheet is refused until healed
    const k = a.sheet()[0]!;
    const { edit } = await import('./helpers.js');
    edit(w.db, a.account, p => { p.roster.find(x => x.uuid === k)!.life = 'injured'; });
    const no = await a.cmd('isoStart', { opp: opps[0].id, sheet: a.sheet() });
    expect(no.ok).toBe(false);
    expect(no.ret.msg).toContain('รักษา');
    expect((await a.cmd('heal', { uuid: k })).ok).toBe(true);
    // the wager cap: none with no coins
    edit(w.db, a.account, p => { p.res.arenaCoin = 0; });
    expect((await a.cmd('isoStart', { opp: opps[0].id, sheet: a.sheet(), stake: 5 })).ok).toBe(false);
    expect(a.prof().res.arenaCoin).toBe(0);
    edit(w.db, a.account, p => { p.res.arenaCoin = 1000; p.res.arenaTicket = 20; });
    // per-day limit: after `perDay` wagered fights the cap drops to 0
    for (let i = 0; i < IP.ISO_PVP.wager.perDay; i++) {
      const o = (await a.cmd('isoOpponents', { refresh: true })).ret.opps!;
      const s = await a.cmd('isoStart', { opp: o[0].id, sheet: a.sheet(), stake: 5 });
      expect(s.ok, s.ret.msg).toBe(true);
      w.at(w.now + 2 * MIN);
      // healed between fights so the next one may start
      const f = await a.cmd('isoFinish', { id: s.ret.match!.id, claim: claimOf(s.ret.match!) });
      for (const x of f.ret.result!.injured) await a.cmd('heal', { uuid: x.uuid });
    }
    const v = (await a.cmd('isoHome')).ret.view!;
    expect(v.wagersToday).toBe(IP.ISO_PVP.wager.perDay);
    expect(v.wagerCap).toBe(0);
    const o = (await a.cmd('isoOpponents', { refresh: true })).ret.opps!;
    expect((await a.cmd('isoStart', { opp: o[0].id, sheet: a.sheet(), stake: 5 })).ok).toBe(false);
    expect((await a.cmd('isoStart', { opp: o[0].id, sheet: a.sheet(), stake: 0 })).ok).toBe(true);
  }, 60_000);

  it('another player\'s defence is an opponent; their knights are never hurt; an abandoned fight is a loss', async () => {
    const w = world();
    const d = w.join('def');
    await d.cmd('arenaHome'); // puts up an automatic defence
    const a = w.join('att');
    const opps = (await a.cmd('isoOpponents', { refresh: false })).ret.opps!;
    const real = opps.find(o => o.id.startsWith('p:'));
    expect(real).toBeDefined();
    const dp0 = d.prof();
    const s = await a.cmd('isoStart', { opp: real!.id, sheet: a.sheet(), stake: 10 });
    expect(s.ok).toBe(true);
    const coins = a.prof().res.arenaCoin;
    w.at(w.now + (ARENA.pendingMin + 1) * MIN);
    const v = (await a.cmd('isoHome')).ret.view!;
    expect(v.pending).toBeUndefined();
    expect(v.rating).toBeLessThan(ARENA.rating.start);
    expect(a.prof().res.arenaCoin).toBe(coins);
    expect(a.prof().roster.every(k => k.life !== 'fallen')).toBe(true);
    expect(d.prof().roster).toEqual(dp0.roster);
    expect(isoHousekeeping(w.db, w.now).abandoned).toBe(0);
  }, 60_000);
});
