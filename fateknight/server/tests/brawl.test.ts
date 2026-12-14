/**
 * The online ศึกตะลุมบอน (src/brawl.ts) through the real command engine, with a controllable clock: migration 8's
 * tables, other players' defence teams as opponents (filled with generated teams), the server re-runs every brawl
 * itself (a real result is accepted, a tampered claim changes nothing and is signalled), the daily limit, injuries
 * written to the player's own knights only (never a death, never to the other teams' owners), housekeeping.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { brawlHousekeeping } from '../src/brawl.js';
import { runToEnd, summarize } from '../src/verify.js';
import { BR } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { edit, signalsOf } from './helpers.js';

const MIN = 6e4;
const T0 = Date.UTC(2026, 11, 10, 5);
type Ret = BR.BrawlRet;

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = (seed: string, floor = 14) => {
    const account = createAccount(db);
    const p = veteran(`srv-brawl-test-${seed}`, floor);
    p.res.arenaCoin = 200;
    p.res.arenaTicket = 20;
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
const truth = (m: BR.BrawlMatchInit) => summarize(runToEnd(BR.createGrandMelee(m)));
const claimOf = (m: BR.BrawlMatchInit) => { const t = truth(m); return { result: t.result, time: t.time, units: t.units }; };

describe('online grand melee', () => {
  it('migration 8 adds its own tables; locked below the arena floor without creating anything', async () => {
    const w = world();
    const t = (w.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'brawl_%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['brawl_matches', 'brawl_teams']);
    const low = w.join('low', 4);
    const h = await low.cmd('brawlHome');
    expect(h.ok).toBe(true);
    expect(h.ret.view!.unlocked).toBe(false);
    expect(low.prof().arena).toBeUndefined();
    expect((await low.cmd('brawlStart', { sheet: low.sheet(), n: 4 })).ok).toBe(false);
  });

  it('accepts a real result: other players\' defence teams as opponents, re-run, placing, reward, injuries (never a death)', async () => {
    const w = world();
    const others = ['o1', 'o2'].map(s => w.join(s));
    for (const o of others) expect((await o.cmd('arenaHome')).ok).toBe(true); // their auto defence teams
    const a = w.join('a');
    expect((await a.cmd('brawlHome')).ret.view!.unlocked).toBe(true);
    expect((await a.cmd('brawlStart', { sheet: a.sheet(), n: 5 })).ok).toBeFalsy(); // refused by the argument check
    const p0 = a.prof();
    const others0 = others.map(o => o.prof());
    const st = await a.cmd('brawlStart', { sheet: a.sheet(), n: 6 });
    expect(st.ok, st.ret.msg).toBe(true);
    const m = st.ret.match!;
    expect(m.teams).toHaveLength(6);
    expect(m.teams[0].kind).toBe('you');
    expect(m.teams.filter(t => t.kind === 'player')).toHaveLength(2);
    expect(m.teams.filter(t => t.kind === 'bot')).toHaveLength(3);
    expect(a.prof().res.arenaTicket).toBe(p0.res.arenaTicket - 1);
    // a second start while one is pending is refused
    expect((await a.cmd('brawlStart', { sheet: a.sheet(), n: 4 })).ok).toBe(false);
    const t = truth(m);
    w.at(w.now + 3 * MIN);
    const fin = await a.cmd('brawlFinish', { id: m.id, claim: { result: t.result, time: t.time, units: t.units } });
    expect(fin.ok, fin.ret.msg).toBe(true);
    const r = fin.ret.result!;
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(0);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(0);
    expect(r.reward).toEqual(BR.brawlReward(r.place, 6, p0.stats.highestFloor));
    const p1 = a.prof();
    expect(p1.res.arenaCoin).toBe(p0.res.arenaCoin + r.reward.arenaCoin);
    expect(p1.res.gold).toBe(p0.res.gold + r.reward.gold);
    const down = t.units.filter(u => !u.alive && u.id.startsWith('p')).length;
    expect(r.injured.length).toBeLessThanOrEqual(5);
    for (const k of p1.roster) {
      const was = p0.roster.find(x => x.uuid === k.uuid)!;
      expect(k.life).toBe(r.injured.some(x => x.uuid === k.uuid) ? 'injured' : was.life);
    }
    expect(r.injured.length).toBe(down);
    expect(p1.roster).toHaveLength(p0.roster.length);
    expect(p1.fallen).toEqual(p0.fallen);
    // the other teams' owners are never touched
    others.forEach((o, i) => expect(o.prof().roster).toEqual(others0[i].roster));
    // log and replay; a second report is refused
    const log = (await a.cmd('brawlLog')).ret.rows!;
    expect(log[0]).toMatchObject({ id: m.id, n: 6, place: r.place, coin: r.reward.arenaCoin, injured: r.injured.length });
    const rep = (await a.cmd('brawlReplay', { id: m.id })).ret.match!;
    expect(truth(rep)).toEqual(t);
    expect((await a.cmd('brawlFinish', { id: m.id, claim: claimOf(m) })).ok).toBe(false);
  }, 120_000);

  it('a tampered claim changes nothing: the server placing stands and the mismatch is signalled; too fast is signalled', async () => {
    const w = world();
    const a = w.join('forge');
    const m = (await a.cmd('brawlStart', { sheet: a.sheet(), n: 4 })).ret.match!;
    const t = truth(m);
    const forged = { result: 'win', time: 1, units: t.units.map(u => ({ ...u, hp: 99999, alive: true })) };
    w.at(w.now + 5_000); // seconds after the start: no one watched a fight of that length
    const fin = await a.cmd('brawlFinish', { id: m.id, claim: forged });
    expect(fin.ok).toBe(true);
    const r = fin.ret.result!;
    const s = runToEnd(BR.createGrandMelee(m));
    const truthPlace = BR.brawlResult(m, s as never, a.prof().stats.highestFloor).place;
    expect(r.place).toBe(truthPlace);
    expect(r.injured).toHaveLength(BR.brawlInjured(s).length);
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(1);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(1);
  }, 60_000);

  it(`allows ${BR.GRAND_MELEE.perDay} brawls a day; a wrong id is refused; a stale one is abandoned (last place, nothing paid, the real fight's injuries); housekeeping`, async () => {
    const w = world();
    const a = w.join('limit');
    expect((await a.cmd('brawlFinish', { id: '999', claim: { result: 'loss' } })).ok).toBe(false);
    for (let i = 0; i < BR.GRAND_MELEE.perDay; i++) {
      const s = await a.cmd('brawlStart', { sheet: a.sheet(), n: 4 });
      expect(s.ok, s.ret.msg).toBe(true);
      w.at(w.now + 3 * MIN);
      expect((await a.cmd('brawlFinish', { id: s.ret.match!.id, claim: claimOf(s.ret.match!) })).ok).toBe(true);
      edit(w.db, a.account, p => { for (const k of p.roster) if (k.life === 'injured') k.life = 'healthy'; });
    }
    const no = await a.cmd('brawlStart', { sheet: a.sheet(), n: 4 });
    expect(no.ok).toBe(false);
    expect(no.ret.msg).toContain(String(BR.GRAND_MELEE.perDay));
    // the next day: one more, never reported
    w.at(w.now + 864e5);
    const s = await a.cmd('brawlStart', { sheet: a.sheet(), n: 8 });
    expect(s.ok, s.ret.msg).toBe(true);
    expect(s.ret.match!.teams).toHaveLength(8);
    const coin = a.prof().res.arenaCoin;
    w.at(w.now + 864e5);
    expect(brawlHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 1, matches: 0 }); // its injuries: tests/abandonInjury.test.ts
    const log = (await a.cmd('brawlLog')).ret.rows!;
    expect(log[0]).toMatchObject({ id: s.ret.match!.id, abandoned: true, place: 8, coin: 0 });
    expect(a.prof().res.arenaCoin).toBe(coin);
    expect((await a.cmd('brawlReplay', { id: s.ret.match!.id })).ok).toBe(false);
    // old brawls are pruned with their teams
    w.at(w.now + 40 * 864e5);
    expect(brawlHousekeeping(w.db, w.now).matches).toBe(BR.GRAND_MELEE.perDay + 1);
    expect((w.db.prepare('SELECT COUNT(*) n FROM brawl_teams').get() as { n: number }).n).toBe(0);
  }, 120_000);
});
