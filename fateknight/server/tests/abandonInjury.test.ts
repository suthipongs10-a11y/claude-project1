/**
 * An abandoned PvP match injures the knights exactly as fighting it and losing would (src/abandon.ts): brawl, colosseum and
 * the iso arena. The start call hands the client the whole start state and seed, so a modified client could simulate the
 * fight, see a loss and never report it; the server therefore runs the real fight itself when it settles the match as
 * abandoned and applies that run's injury list. Everything else stays as it was: no reward (not even for a real win), the
 * rating of a loss, the daily counts, the fee / ticket / wager stay spent.
 *
 * Settlement is triggered both ways it can happen: the player's next command (lazy, inside its transaction, the real fight
 * run by the command's `pre` step on the worker pool, or inline when the pool had no answer) and the nightly housekeeping
 * (the player never came back: injuries written onto the stored profile). Each time exactly once, with a ledger note.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { brawlHousekeeping } from '../src/brawl.js';
import { colosseumHousekeeping } from '../src/colosseum.js';
import { isoHousekeeping } from '../src/isoArena.js';
import { runToEnd, summarize } from '../src/verify.js';
import { A, BR, CO, IP } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { edit, ledgerRows, signalsOf } from './helpers.js';

const MIN = 6e4;
const T0 = Date.UTC(2026, 11, 10, 5);
const LATE = (A.ARENA.pendingMin + 1) * MIN;

/** `verify` runs the fight inline (as the other tests do); `down(true)` makes it fail, so only the inline fallback is left */
function world(startDown = false) {
  const db = openDb(':memory:');
  let now = T0;
  let poolDown = startDown;
  const e: Engine = { db, now: () => now, verify: async s => { if (poolDown) throw new Error('pool down'); return runToEnd(s); } };
  let keyN = 0;
  const join = (seed: string, floor = 14) => {
    const account = createAccount(db);
    const p = veteran(`srv-abandon-test-${seed}`, floor);
    p.res.arenaCoin = 500;
    p.res.arenaTicket = 20;
    p.res.gold = 1_000_000;
    insertProfile(db, account, p, 'new');
    const raw = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key: `k${++keyN}` });
      return r.body as { ok: boolean; rev: number; ret: any; error?: string };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    /** the first formation knight, made weak (level 1) so a lone fight against real opposition is lost */
    const weakKnight = () => {
      const uuid = prof().formation.find(u => !!u)!;
      edit(db, account, p => { p.roster.find(k => k.uuid === uuid)!.level = 1; });
      return uuid;
    };
    const lone = (uuid: string) => [uuid, null, null, null, null];
    const heal = () => edit(db, account, p => { for (const k of p.roster) k.life = 'healthy'; });
    return { account, raw, prof, weakKnight, lone, heal };
  };
  return { db, e, join, at: (t: number) => { now = t; }, down: (v: boolean) => { poolDown = v; }, get now() { return now; } };
}
type Who = ReturnType<ReturnType<typeof world>['join']>;
const lives = (p: Profile) => Object.fromEntries(p.roster.map(k => [k.uuid, k.life]));
const claimOf = (s: BattleState) => { const t = summarize(s); return { result: t.result, time: t.time, units: t.units }; };
const abandonRows = (db: ReturnType<typeof world>['db'], account: string, cmd: string) => ledgerRows(db, account).filter(r => r.cmd === cmd);
/** the knights that would be injured, and every other knight's life stays as it was */
function expectInjured(before: Profile, after: Profile, hurt: string[]) {
  expect(hurt.length).toBeGreaterThan(0);
  for (const k of after.roster) expect(k.life).toBe(hurt.includes(k.uuid) && before.roster.find(x => x.uuid === k.uuid)!.life === 'healthy' ? 'injured' : before.roster.find(x => x.uuid === k.uuid)!.life);
  expect(after.roster).toHaveLength(before.roster.length);
  expect(after.fallen).toEqual(before.fallen);
}

describe('abandoned brawl injures like a lost one', () => {
  async function setup(w: ReturnType<typeof world>) {
    const a = w.join('brawl');
    const k = a.weakKnight();
    // a brawl the knight does not survive unhurt (a lone level-1 knight: nearly always; a lucky one is finished honestly and the next day tried again)
    for (let day = 0; day < 6; day++) {
      const st = await a.raw('brawlStart', { sheet: a.lone(k), n: 8 });
      expect(st.ok, st.ret.msg).toBe(true);
      const m = st.ret.match as BR.BrawlMatchInit;
      const real = runToEnd(BR.createGrandMelee(m));
      const hurt = BR.brawlInjured(real);
      if (hurt.length) return { a, m, hurt, before: a.prof() };
      w.at(w.now + 3 * MIN);
      expect((await a.raw('brawlFinish', { id: m.id, claim: claimOf(real) })).ok).toBe(true);
      w.at(w.now + 864e5);
    }
    throw new Error('the knight survived six brawls unhurt');
  }

  it('the player\'s next command settles it: the real fight\'s injuries, no reward, last place, once', async () => {
    const w = world();
    const { a, m, hurt, before } = await setup(w);
    expect(hurt.length).toBeGreaterThan(0); // the lone knight goes down
    w.at(w.now + LATE);
    const h = await a.raw('brawlHome');
    expect(h.ok).toBe(true);
    expect(h.ret.view.pending).toBeUndefined();
    const after = a.prof();
    expectInjured(before, after, hurt);
    expect(after.res.arenaCoin).toBe(before.res.arenaCoin);
    expect(after.res.gold).toBe(before.res.gold);
    expect(after.res.arenaTicket).toBe(before.res.arenaTicket); // the ticket stays spent
    const row = w.db.prepare('SELECT status, place, coin, gold, injured FROM brawl_matches WHERE id = ?').get(Number(m.id)) as { status: string; place: number; coin: number; gold: number; injured: string };
    expect(row).toMatchObject({ status: 'abandoned', place: 8, coin: 0, gold: 0 });
    expect(JSON.parse(row.injured)).toEqual(hurt);
    const log = (await a.raw('brawlLog')).ret.rows;
    expect(log[0]).toMatchObject({ id: m.id, abandoned: true, place: 8, coin: 0, gold: 0, injured: hurt.length });
    // a ledger note, once
    const led = abandonRows(w.db, a.account, 'brawlAbandon');
    expect(led).toHaveLength(1);
    expect(led[0].note).toContain(`brawl #${m.id} abandoned: real fight run, injured=${hurt.length}`);
    // exactly once: healed, then every way of settling again changes nothing
    a.heal();
    await a.raw('brawlHome');
    expect(brawlHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 0, injured: 0 });
    expect(Object.values(lives(a.prof())).every(l => l === 'healthy')).toBe(true);
    expect(abandonRows(w.db, a.account, 'brawlAbandon')).toHaveLength(1);
  }, 120_000);

  it('the housekeeping settles it for a player who never came back: the injuries land on the stored profile, once', async () => {
    const w = world();
    const { a, m, hurt, before } = await setup(w);
    const rev0 = loadRow(w.db, a.account)!.rev;
    w.at(w.now + 864e5);
    const r = brawlHousekeeping(w.db, w.now);
    expect(r).toMatchObject({ abandoned: 1, matches: 0, injured: hurt.length });
    console.log(`brawl n=8 abandoned fight: ${r.ms} ms in housekeeping`);
    const after = a.prof();
    expectInjured(before, after, hurt);
    expect(after.res.arenaCoin).toBe(before.res.arenaCoin);
    expect(after.res.gold).toBe(before.res.gold);
    expect(loadRow(w.db, a.account)!.rev).toBe(rev0 + 1);
    const led = abandonRows(w.db, a.account, 'brawlAbandon');
    expect(led).toHaveLength(1);
    expect(led[0].note).toContain('housekeeping');
    expect(led[0].rev_after).toBe(rev0 + 1);
    // a second pass and the player's own next command do nothing more
    a.heal();
    const rev1 = loadRow(w.db, a.account)!.rev;
    expect(brawlHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 0, injured: 0 });
    await a.raw('brawlHome');
    expect(loadRow(w.db, a.account)!.rev).toBe(rev1);
    expect(Object.values(lives(a.prof())).every(l => l === 'healthy')).toBe(true);
    expect((await a.raw('brawlLog')).ret.rows[0]).toMatchObject({ id: m.id, abandoned: true, injured: hurt.length });
  }, 120_000);

  it('with the worker pool down the lazy settle runs the real fight inline: nobody escapes', async () => {
    const w = world();
    const { a, hurt, before } = await setup(w);
    w.down(true);
    w.at(w.now + LATE);
    expect((await a.raw('brawlHome')).ok).toBe(true);
    expectInjured(before, a.prof(), hurt);
  }, 120_000);

  it('a brawl reported in time is untouched by all this: placing, reward and injuries from the finish', async () => {
    const w = world();
    const a = w.join('honest');
    const k = a.weakKnight();
    const st = await a.raw('brawlStart', { sheet: a.lone(k), n: 4 });
    const m = st.ret.match as BR.BrawlMatchInit;
    const real = runToEnd(BR.createGrandMelee(m));
    w.at(w.now + 3 * MIN);
    const fin = await a.raw('brawlFinish', { id: m.id, claim: claimOf(real) });
    expect(fin.ok).toBe(true);
    expect(fin.ret.result.injured.map((x: { uuid: string }) => x.uuid)).toEqual(BR.brawlInjured(real));
    expect(abandonRows(w.db, a.account, 'brawlAbandon')).toHaveLength(0);
    expect(brawlHousekeeping(w.db, w.now + 864e5)).toMatchObject({ abandoned: 0 });
  }, 120_000);
});

describe('abandoned colosseum fight injures like a lost one', () => {
  async function setup(w: ReturnType<typeof world>) {
    const a = w.join('colo');
    const k = a.weakKnight();
    // a fight the knight does not survive unhurt (a lone level-1 knight: nearly always; a lucky one is finished honestly and the next day tried again)
    for (let day = 0; day < 6; day++) {
      const st = await a.raw('colosseumEnter', { knight: k });
      expect(st.ok, st.ret.msg).toBe(true);
      const m = st.ret.match as CO.ColoMatchInit;
      const real = runToEnd(CO.createColosseum(m));
      const hurt = CO.coloInjured(real);
      if (hurt.length) return { a, k, m, hurt, before: a.prof() };
      w.at(w.now + 3 * MIN);
      expect((await a.raw('colosseumFinish', { id: m.id, claim: claimOf(real) })).ok).toBe(true);
      w.at(w.now + 864e5);
    }
    throw new Error('the knight survived six fights unhurt');
  }

  it('the player\'s next command settles it: the fee stays spent, nothing paid, the real injury lands, once', async () => {
    const w = world();
    const { a, k, m, hurt, before } = await setup(w);
    expect(hurt).toEqual([k]);
    const fee = CO.coloFee(before.stats.highestFloor);
    w.at(w.now + LATE);
    expect((await a.raw('colosseumHome')).ok).toBe(true);
    const after = a.prof();
    expectInjured(before, after, hurt);
    expect(after.res.gold).toBe(before.res.gold);
    expect(after.res.arenaCoin).toBe(before.res.arenaCoin);
    const log = (await a.raw('colosseumLog')).ret.rows;
    expect(log[0]).toMatchObject({ id: m.id, abandoned: true, survived: false, coin: 0, gold: 0, fee, injured: true });
    expect(w.db.prepare('SELECT status, injured FROM colosseum_matches WHERE id = ?').get(Number(m.id))).toEqual({ status: 'abandoned', injured: JSON.stringify(hurt) });
    expect(abandonRows(w.db, a.account, 'colosseumAbandon')).toHaveLength(1);
    // the next entry of the day counts the abandoned one, as before
    a.heal();
    await a.raw('colosseumHome');
    expect((await a.raw('colosseumHome')).ret.view.fightsToday).toBe(1);
    expect(colosseumHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 0, injured: 0 });
    expect(Object.values(lives(a.prof())).every(l => l === 'healthy')).toBe(true);
  }, 120_000);

  it('the housekeeping settles it for a player who never came back, once', async () => {
    const w = world();
    const { a, m, hurt, before } = await setup(w);
    w.at(w.now + 864e5);
    const r = colosseumHousekeeping(w.db, w.now);
    expect(r).toMatchObject({ abandoned: 1, injured: hurt.length });
    console.log(`colosseum abandoned fight: ${r.ms} ms in housekeeping`);
    const after = a.prof();
    expectInjured(before, after, hurt);
    expect(after.res.gold).toBe(before.res.gold);
    expect(abandonRows(w.db, a.account, 'colosseumAbandon')).toHaveLength(1);
    a.heal();
    expect(colosseumHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 0, injured: 0 });
    await a.raw('colosseumHome');
    expect(Object.values(lives(a.prof())).every(l => l === 'healthy')).toBe(true);
    expect((await a.raw('colosseumLog')).ret.rows[0]).toMatchObject({ id: m.id, abandoned: true, injured: true });
  }, 120_000);

  it('with the worker pool down the lazy settle runs the real fight inline', async () => {
    const w = world();
    const { a, hurt, before } = await setup(w);
    w.down(true);
    w.at(w.now + LATE);
    expect((await a.raw('colosseumHome')).ok).toBe(true);
    expectInjured(before, a.prof(), hurt);
  }, 120_000);
});

describe('abandoned iso fight injures like a lost one', () => {
  /** start a fight with `sheet` against the first opponent; `want` picks the real result the test is about (a few tries) */
  async function setup(w: ReturnType<typeof world>, a: Who, sheet: (string | null)[], stake: number, want: (real: BattleState) => boolean) {
    for (let tries = 0; tries < 8; tries++) {
      const o = (await a.raw('isoOpponents', { refresh: tries > 0 })).ret.opps;
      const st = await a.raw('isoStart', { opp: o[tries % o.length].id, sheet, stake });
      expect(st.ok, st.ret.msg).toBe(true);
      const m = st.ret.match as IP.IsoMatchInit;
      const real = runToEnd(IP.createIsoPvp(m.att, m.def, m.seed));
      if (want(real)) return { m, real, hurt: IP.attackerFallen(real), before: a.prof() };
      // not the one: settle it honestly and try another
      w.at(w.now + 3 * MIN);
      expect((await a.raw('isoFinish', { id: m.id, claim: claimOf(real) })).ok).toBe(true);
      a.heal();
    }
    throw new Error('no fight with the wanted real result in 8 tries');
  }

  it('a real loss: the next command settles it (rating of a loss, wager gone, injuries of the real fight), once', async () => {
    const w = world();
    const a = w.join('iso-loss');
    const k = a.weakKnight();
    const { m, hurt, before } = await setup(w, a, a.lone(k), 10, r => r.result !== 'win');
    expect(hurt).toEqual([k]);
    const rating = A.applyDelta(A.ARENA.rating.start, A.ratingDeltas(A.ARENA.rating.start, (w.db.prepare('SELECT rating_d FROM iso_pvp_matches WHERE id = ?').get(Number(m.id)) as { rating_d: number }).rating_d, false).att);
    const ratingBefore = (await a.raw('isoHome')).ret.view; // not yet late: still pending
    expect(ratingBefore.pending).toBeDefined();
    w.at(w.now + LATE);
    const v = (await a.raw('isoHome')).ret.view;
    expect(v.pending).toBeUndefined();
    const after = a.prof();
    expectInjured(before, after, hurt);
    expect(v.rating).toBe(rating);
    expect(v.fightsToday).toBeGreaterThanOrEqual(1);
    expect(after.res.arenaCoin).toBe(before.res.arenaCoin); // the wager stays gone, nothing paid
    expect(after.res.gold).toBe(before.res.gold);
    expect(after.res.arenaTicket).toBe(before.res.arenaTicket);
    expect((await a.raw('isoLog')).ret.rows[0]).toMatchObject({ id: m.id, abandoned: true, won: false, stake: 10, injured: hurt.length });
    expect(abandonRows(w.db, a.account, 'isoAbandon')).toHaveLength(1);
    a.heal();
    expect(isoHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 0, injured: 0 });
    await a.raw('isoHome');
    expect(Object.values(lives(a.prof())).every(l => l === 'healthy')).toBe(true);
    expect((await a.raw('isoHome')).ret.view.rating).toBe(rating);
  }, 120_000);

  it('a real WIN that was never reported pays nothing (no reward, no payout, the wager is lost, a loss in rating) but its injuries land', async () => {
    const w = world();
    const a = w.join('iso-win');
    // five knights against a weaker opponent: wins (the tries skip a rare loss)
    const { m, real, hurt, before } = await setup(w, a, a.prof().formation.slice(0, 5), 10, r => r.result === 'win');
    expect(real.result).toBe('win');
    const ratingD = (w.db.prepare('SELECT rating_d FROM iso_pvp_matches WHERE id = ?').get(Number(m.id)) as { rating_d: number }).rating_d;
    const ratingA = (w.db.prepare('SELECT rating_a FROM iso_pvp_matches WHERE id = ?').get(Number(m.id)) as { rating_a: number }).rating_a;
    w.at(w.now + LATE);
    const v = (await a.raw('isoHome')).ret.view;
    const after = a.prof();
    for (const k of after.roster) expect(k.life).toBe(hurt.includes(k.uuid) ? 'injured' : before.roster.find(x => x.uuid === k.uuid)!.life);
    expect(v.rating).toBe(A.applyDelta(ratingA, A.ratingDeltas(ratingA, ratingD, false).att));
    expect(after.res.arenaCoin).toBe(before.res.arenaCoin);
    expect(after.res.gold).toBe(before.res.gold);
    expect((await a.raw('isoLog')).ret.rows[0]).toMatchObject({ id: m.id, abandoned: true, won: false, injured: hurt.length });
  }, 120_000);

  it('the housekeeping settles it for a player who never came back, once', async () => {
    const w = world();
    const a = w.join('iso-hk');
    const k = a.weakKnight();
    const { m, hurt, before } = await setup(w, a, a.lone(k), 0, r => r.result !== 'win');
    w.at(w.now + 864e5);
    const r = isoHousekeeping(w.db, w.now);
    expect(r).toMatchObject({ abandoned: 1, injured: hurt.length });
    console.log(`iso abandoned fight: ${r.ms} ms in housekeeping`);
    expectInjured(before, a.prof(), hurt);
    expect(abandonRows(w.db, a.account, 'isoAbandon')).toHaveLength(1);
    a.heal();
    expect(isoHousekeeping(w.db, w.now)).toMatchObject({ abandoned: 0, injured: 0 });
    await a.raw('isoHome');
    expect(Object.values(lives(a.prof())).every(l => l === 'healthy')).toBe(true);
    expect((await a.raw('isoLog')).ret.rows[0]).toMatchObject({ id: m.id, abandoned: true, won: false, injured: hurt.length });
  }, 120_000);

  it('with the worker pool down the lazy settle runs the real fight inline', async () => {
    const w = world();
    const a = w.join('iso-down');
    const k = a.weakKnight();
    const { hurt, before } = await setup(w, a, a.lone(k), 0, r => r.result !== 'win');
    w.down(true);
    w.at(w.now + LATE);
    expect((await a.raw('isoHome')).ok).toBe(true);
    expectInjured(before, a.prof(), hurt);
  }, 120_000);
});

describe('the claim of a finish command is required', () => {
  it('arenaFinish, brawlFinish, colosseumFinish and isoFinish refuse a report without one (nothing settles)', async () => {
    const w = world();
    const a = w.join('claim');
    for (const cmd of ['arenaFinish', 'brawlFinish', 'colosseumFinish', 'isoFinish']) {
      const r = await a.raw(cmd, { id: '1' });
      expect(r.error, cmd).toBe('bad_args');
    }
    expect(signalsOf(w.db, a.account, 'bad_args')).toHaveLength(4);
  });
});
