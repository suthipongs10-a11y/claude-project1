/**
 * The online งานประลองของราชา (src/tourney.ts) through the real command engine with a controllable clock: the same
 * house-only bracket as offline, sign-ups frozen at sign-up, the draw and every match decided by the server at the
 * lock (or on the first request after it, with the same result), results revealed by the clock, champions crowned
 * once and announced in the world chat, injuries only from the player's last match, prizes claimed once.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { titlesByPub, tourneyAnnounce, tourneyBuildDue, tourneyTick } from '../src/tourney.js';
import { getSnap } from '../src/arena.js';
import { runToEnd } from '../src/verify.js';
import { GT, P, TN } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';

const MIN = 6e4, H = 36e5;
type Ret = TN.TRet;
const DN = TN.focusN('daily', Date.UTC(2026, 11, 8, 5));
const DM = TN.tourneyMeta('daily', DN);
const tid = TN.tidOf('daily', DN);

function world() {
  const db = openDb(':memory:');
  let now = DM.openAt + H;
  const verify = async (s: Parameters<typeof runToEnd>[0]) => runToEnd(s);
  const e: Engine = { db, now: () => now, verify };
  let keyN = 0;
  const join = (seed: string, floor = 20) => {
    const account = createAccount(db);
    const p = veteran(`srv-tourney-${seed}`, floor);
    insertProfile(db, account, p, 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, key = `k${++keyN}`) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key });
      return r.body as { ok: boolean; rev: number; ret: Ret; msg?: string };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const sheet = () => prof().formation.slice(0, 5);
    return { account, cmd, prof, sheet };
  };
  return { db, join, verify, at: (t: number) => { now = t; }, get now() { return now; } };
}
const stored = (db: ReturnType<typeof openDb>, t: string) => db.prepare('SELECT * FROM tourneys WHERE tid = ?').get(t) as { results: string; bracket: string } | undefined;

describe('online tournament', () => {
  it('migration 7 adds its tables', () => {
    const w = world();
    const t = (w.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'tourney%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['tourney_champions', 'tourney_entries', 'tourneys']);
  });

  it('a house-only bracket: the server draws and decides exactly what the offline game does', async () => {
    const w = world();
    expect(await tourneyBuildDue(w.db, DM.lockAt - MIN, w.verify)).not.toContain(tid); // (earlier ones are drawn on the way)
    const built = await tourneyBuildDue(w.db, DM.lockAt + MIN, w.verify);
    expect(built).toContain(tid);
    // building again changes nothing
    expect(await tourneyBuildDue(w.db, DM.lockAt + 2 * MIN, w.verify)).toEqual([]);
    const off = P.newProfile('offline-parity');
    GT.tourneyNormalize(off, DM.endAt + MIN);
    const run = GT.tourneySave(off).runs[tid];
    expect(stored(w.db, tid)!.results).toBe(JSON.stringify(run.res));
    expect((JSON.parse(stored(w.db, tid)!.bracket).slots as { id: string }[]).map(s => s.id)).toEqual(run.br!.slots.map(s => s.id));
    // crowned at the final's time, once, with the herald's line in the world chat
    expect(tourneyAnnounce(w.db, DM.endAt - 1).map(x => x.tid)).not.toContain(tid); // (earlier ones are crowned on the way)
    const sys0 = (w.db.prepare("SELECT COUNT(*) n FROM chat_messages WHERE kind = 'system'").get() as { n: number }).n;
    const c = tourneyAnnounce(w.db, DM.endAt + 1);
    expect(c.map(x => [x.tid, x.id])).toEqual([[tid, GT.tourneySave(off).champs.daily!.id]]);
    expect(tourneyAnnounce(w.db, DM.endAt + 2)).toEqual([]);
    const sys = w.db.prepare("SELECT text FROM chat_messages WHERE kind = 'system' ORDER BY id").all() as { text: string }[];
    expect(sys.length).toBe(sys0 + 1);
    expect(sys.at(-1)!.text).toContain('ราชาประกาศ');
    expect(sys.at(-1)!.text).toContain(c[0].name);
  }, 120_000);

  it('sign-up, the clock reveals rounds, settles once: last-match injuries only, never a death, prize claimed once', async () => {
    const w = world();
    const a = w.join('a', 30), b = w.join('b', 30), low = w.join('low', 4);
    expect((await low.cmd('tourneySignup', { tier: 'daily', sheet: low.sheet() })).ret.msg).toMatch(/ชั้น 10/);
    const r = await a.cmd('tourneySignup', { tier: 'daily', sheet: a.sheet() });
    expect(r.ok).toBe(true);
    expect(r.ret.view!.cards.find(c => c.tier === 'daily')!.me?.faces.length).toBe(5);
    expect((await b.cmd('tourneySignup', { tier: 'daily', sheet: b.sheet() })).ok).toBe(true);
    // the royal tournament costs a ticket (not open yet on this day unless it is Thursday-Saturday)
    const royalOpen = TN.tourneyState(TN.tourneyMeta('royal', TN.focusN('royal', w.now)), w.now) === 'open';
    expect((await a.cmd('tourneySignup', { tier: 'royal', sheet: a.sheet() })).ok).toBe(royalOpen);
    // after sign-up the team can change freely: the frozen one fights
    const before = a.prof().roster.length;
    w.at(DM.lockAt - MIN);
    expect((await b.cmd('tourneySignup', { tier: 'daily', sheet: b.sheet() })).ok).toBe(true); // re-sign: replaced, no new row
    expect((w.db.prepare('SELECT COUNT(*) n FROM tourney_entries WHERE tid = ?').get(tid) as { n: number }).n).toBe(2);
    w.at(DM.lockAt + MIN);
    expect((await a.cmd('tourneySignup', { tier: 'daily', sheet: a.sheet() })).ret.msg).toBe('ปิดรับสมัครแล้ว');
    let v = (await a.cmd('tourneyHome')).ret.view!;
    let card = v.cards.find(c => c.tier === 'daily')!;
    expect(card.state).toBe('locked');
    expect(card.bracket!.size).toBe(16);
    expect(card.bracket!.entrants.filter(e => !e.bot).length).toBe(2);
    expect(card.bracket!.entrants.filter(e => e.you).length).toBe(1);
    expect(card.bracket!.matches[0].every(m => m.w === undefined)).toBe(true); // nothing revealed before the clock says so
    expect((await a.cmd('tourneyMatch', { tid, r: 0, i: 0 })).ok).toBe(false);
    w.at(TN.revealAt(DM, 4, 0) + MIN);
    v = (await a.cmd('tourneyHome')).ret.view!;
    card = v.cards.find(c => c.tier === 'daily')!;
    expect(card.bracket!.revealed).toBe(1);
    expect(card.bracket!.matches[0].every(m => m.w !== undefined)).toBe(true);
    expect(card.bracket!.matches[1].every(m => m.w === undefined)).toBe(true);
    expect(card.result).toBeUndefined();
    expect(a.prof().roster.every(k => k.life === 'healthy')).toBe(true);
    const mi = (await a.cmd('tourneyMatch', { tid, r: 0, i: 0 })).ret.match!;
    expect(mi.seed).toBe(TN.matchSeed(tid, 0, 0));
    // the end: champion crowned, A's result settled in A's own command
    w.at(DM.endAt + MIN);
    v = (await a.cmd('tourneyHome')).ret.view!;
    card = v.cards.find(c => c.tier === 'daily')!;
    expect(card.state).toBe('finished');
    expect(v.champs.find(c => c.tier === 'daily')!.tid).toBe(tid);
    const t = JSON.parse(stored(w.db, tid)!.results) as TN.MatchRes[][];
    const br = JSON.parse(stored(w.db, tid)!.bracket) as { size: number; slots: TN.TEntrant[] };
    const pub = (w.db.prepare('SELECT pub FROM arena_players WHERE account_id = ?').get(a.account) as { pub: string }).pub;
    const pl = TN.placeOf({ tid, size: br.size, slots: br.slots }, t, br.slots.findIndex(s => s.id === pub))!;
    expect(card.result!.place).toBe(pl.place);
    const fell = TN.lastFallen(t, pl.last);
    for (const k of a.prof().roster) expect(k.life).toBe(fell.includes(k.uuid) ? 'injured' : 'healthy');
    expect(a.prof().roster.length).toBe(before);
    // once: heal everyone, come back, nothing again
    w.db.prepare('UPDATE profiles SET data = ? WHERE account_id = ?').run(JSON.stringify({ ...a.prof(), roster: a.prof().roster.map(k => ({ ...k, life: 'healthy' })) }), a.account);
    await a.cmd('tourneyHome');
    expect(a.prof().roster.every(k => k.life === 'healthy')).toBe(true);
    // B is settled only in B's own command
    expect((w.db.prepare('SELECT settled_at FROM tourney_entries WHERE account_id = ?').get(b.account) as { settled_at: number | null }).settled_at).toBeNull();
    // the prize, once
    const coin0 = a.prof().res.arenaCoin, gold0 = a.prof().res.gold;
    const cl = await a.cmd('tourneyClaim', { tid });
    expect(cl.ok).toBe(true);
    const prize = TN.prizeFor('daily', pl.place, a.prof().stats.highestFloor);
    expect(a.prof().res.arenaCoin - coin0).toBe(prize.arenaCoin);
    expect(a.prof().res.gold - gold0).toBe(prize.gold);
    expect((await a.cmd('tourneyClaim', { tid })).ok).toBe(false);
    expect(a.prof().res.arenaCoin - coin0).toBe(prize.arenaCoin);
  }, 180_000);

  it('catch-up: a server that was down at the lock draws the same bracket on the first request, days later; titles roll over', async () => {
    const results = async (late: boolean) => {
      const w = world();
      const a = w.join('cu', 30);
      await a.cmd('tourneySignup', { tier: 'daily', sheet: a.sheet() });
      // after sign-up the knights change (one sold): the frozen team still fights
      const p = a.prof();
      w.db.prepare('UPDATE profiles SET data = ? WHERE account_id = ?').run(JSON.stringify({ ...p, roster: p.roster.map(k => ({ ...k, level: 1 })) }), a.account);
      if (!late) { w.at(DM.lockAt + MIN); await tourneyTick(w.db, w.now, w.verify); }
      w.at(DM.endAt + (late ? 50 * H : MIN));
      const v = (await a.cmd('tourneyHome')).ret.view!;
      return { res: stored(w.db, tid)!.results, place: v.cards.find(c => c.tid === tid)?.result?.place, w, a, v };
    };
    const onTime = await results(false), late = await results(true);
    expect(late.res).toBe(onTime.res);
    expect(late.place).toBe(onTime.place);
    expect(late.place).toBeTruthy();
    // titles: the daily title holder is the latest champion; the next day's champion takes it over
    const w = late.w;
    const t1 = titlesByPub(w.db);
    const c1 = late.v.champs.find(c => c.tier === 'daily')!;
    expect(c1.n).toBeGreaterThanOrEqual(DN);
    expect(t1.get(c1.id)).toContain(TN.TOURNEY.tiers.daily.title);
    w.at(TN.tourneyMeta('daily', TN.focusN('daily', w.now) + 1).endAt + MIN);
    await tourneyTick(w.db, w.now, w.verify);
    const c2 = (await late.a.cmd('tourneyHome')).ret.view!.champs.find(c => c.tier === 'daily')!;
    expect(c2.n).toBeGreaterThan(c1.n);
    const t2 = titlesByPub(w.db);
    expect(t2.get(c2.id)).toContain(TN.TOURNEY.tiers.daily.title);
    if (c2.id !== c1.id) expect(t2.get(c1.id)?.includes(TN.TOURNEY.tiers.daily.title) ?? false).toBe(false);
    expect((await late.a.cmd('tourneyHome')).ret.view!.hall.length).toBeGreaterThanOrEqual(2);
  }, 240_000);

  it('houses scale around the signed-up teams; a bracket stored before that (fixed houses) still loads, plays and settles', async () => {
    // new draw: the houses are the ones core/tourney.ts scales around the median real team (the same function offline)
    const w = world();
    const a = w.join('sa', 30), b = w.join('sb', 45);
    await a.cmd('tourneySignup', { tier: 'daily', sheet: a.sheet() });
    await b.cmd('tourneySignup', { tier: 'daily', sheet: b.sheet() });
    w.at(DM.lockAt + MIN);
    await tourneyTick(w.db, w.now, w.verify);
    const br = JSON.parse(stored(w.db, tid)!.bracket) as { slots: TN.TEntrant[] };
    const real = br.slots.filter(e => !e.bot), houses = br.slots.filter(e => e.bot);
    expect(real.length).toBe(2);
    const want = TN.scaledHouses(tid, 14, TN.refPower(real));
    expect(houses.map(e => `${e.id}@${e.bot!.rating}`).sort()).toEqual(want.map(e => `${e.id}@${e.bot!.rating}`).sort());
    expect(houses.map(e => `${e.id}@${e.bot!.rating}`).sort()).not.toEqual(TN.tourneyHouses(tid, 16).map(e => `${e.id}@${e.bot!.rating}`).sort().slice(0, 14));

    // a bracket drawn by the earlier release (houses from the tier's fixed range) is already in the table: it is kept
    const o = world();
    const c = o.join('old', 30);
    await c.cmd('tourneySignup', { tier: 'daily', sheet: c.sheet() });
    const e = o.db.prepare('SELECT * FROM tourney_entries WHERE tid = ?').get(tid) as { pub: string; name: string; power: number; snap_hash: string };
    const me: TN.TEntrant = { id: e.pub, name: e.name, power: e.power, house: TN.houseOf(e.pub), snap: getSnap(o.db, e.snap_hash)! };
    const old = TN.buildBracket(tid, [me], true);
    const res: TN.MatchRes[][] = [];
    for (let r = 0; r < TN.roundsOf(old.size); r++) {
      const pairs = TN.roundPairs(old, res, r)!;
      res.push(await Promise.all(pairs.map(async ([x, y], i) => TN.matchResult(await o.verify(TN.createMatch(old.slots[x], old.slots[y], TN.matchSeed(tid, r, i))), old.slots[x], old.slots[y]))));
    }
    const slots = old.slots.map(({ snap, ...s }) => (snap ? { ...s, h: e.snap_hash } : s));
    o.db.prepare('INSERT INTO tourneys (tid, tier, n, bracket, results, built_at, verify_ms) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(tid, 'daily', DN, JSON.stringify({ tid, size: old.size, slots }), JSON.stringify(res), DM.lockAt, 0);
    const before = stored(o.db, tid)!;
    o.at(DM.endAt + MIN);
    const v = (await c.cmd('tourneyHome')).ret.view!;
    expect([stored(o.db, tid)!.bracket, stored(o.db, tid)!.results]).toEqual([before.bracket, before.results]);
    const pl = TN.placeOf(old, res, old.slots.findIndex(s => s.id === e.pub))!;
    expect(v.cards.find(x => x.tid === tid)!.result!.place).toBe(pl.place);
    expect(v.cards.find(x => x.tid === tid)!.bracket!.entrants.map(x => x.id + x.power)).toEqual(old.slots.map(x => x.id + x.power));
  }, 240_000);

  it('withdrawal before the lock gives the fee back; a full bracket refuses more', async () => {
    const w = world();
    const RM = TN.tourneyMeta('royal', TN.focusN('royal', DM.openAt));
    w.at(RM.openAt + H);
    const a = w.join('fee', 30);
    const t0 = a.prof().res.arenaTicket;
    await a.cmd('arenaHome'); // the day's tickets
    const t1 = a.prof().res.arenaTicket;
    expect((await a.cmd('tourneySignup', { tier: 'royal', sheet: a.sheet() })).ok).toBe(true);
    expect(a.prof().res.arenaTicket).toBe(t1 - 1);
    expect((await a.cmd('tourneyWithdraw', { tier: 'royal' })).ok).toBe(true);
    expect(a.prof().res.arenaTicket).toBe(t1);
    expect(t1).toBeGreaterThanOrEqual(t0);
    // full: 32 others already in
    const rt = TN.tidOf('royal', RM.n);
    for (let i = 0; i < 32; i++) w.db.prepare('INSERT INTO tourney_entries (tid, account_id, pub, name, snap_hash, power, fee, signed_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)')
      .run(rt, createAccount(w.db), `p:x${i}`, `x${i}`, 'none', w.now, w.now);
    expect((await a.cmd('tourneySignup', { tier: 'royal', sheet: a.sheet() })).ret.msg).toMatch(/ครบ 32/);
  });
});
