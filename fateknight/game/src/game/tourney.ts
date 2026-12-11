/**
 * งานประลองของราชา, the save side (rules and numbers: core/tourney.ts). The OFFLINE form: everything kept in
 * `p.arena.tourney` (so an online import drops it with the rest of the offline arena). Offline the city is the player
 * and the knightly houses: a bracket is the player's team (if signed up) and houses to fill, drawn at the lock time
 * from the same seeds as the server's, so a tournament nobody signed up for has the same champion offline and online.
 * Every function returns the TRet shape the server's tourney commands return (server/src/tourney.ts), so
 * ui/tourneyUi.ts does not care which mode it runs in.
 *
 * The matches are worked out lazily: only the rounds already revealed (all of them once the final is), and only the
 * latest finished tournament of each tier when the player comes back after days away (its champion holds the title).
 * `budgetMs` lets the UI spread the work over a few frames (the view says `busy` until it is done).
 *
 * Injuries: once, when the player's tournament is settled at the end, the knights that fell in their LAST match
 * become injured (never killed); the prize waits for a claim.
 */
import type { ArenaSnap } from '../core/arena';
import { fieldSimulate } from '../core/field/field';
import { rollItem, type Quality } from '../core/items';
import { Rng, seedState } from '../core/rng';
import {
  bracketView, buildBracket, championOf, complete, decide, focusN, houseOf, lastFallen, lastFinishedN, matchInit, nextMatch, parseTid,
  placeOf, prizeFor, revealed, roundsOf, tidOf, TIERS, tourneyMeta, tourneyState, TOURNEY,
  type Bracket, type Champion, type MatchRes, type Prize, type TCard, type TEntrant, type Tier, type TourneyView, type TResult, type TRet,
} from '../core/tourney';
import { ISO_PVP } from '../core/isoPvp';
import { snapFaces } from '../core/arena';
import { arenaSave, arenaUnlocked, giftArena, teamSnap, type Sheet } from './arena';
import { applyInjuries, isoSheetBlock } from './isoArena';
import { nextId, type Profile } from './profile';

export const ME = 'me';
interface TRun {
  tid: string;
  /** the player's sign-up: the frozen team, when, the fee paid (arena tickets), the name it was entered under */
  me?: { snap: ArenaSnap; at: number; fee: number; name: string };
  /** drawn at the lock */
  br?: Bracket;
  res: MatchRes[][];
  /** the final is in and the champion crowned */
  done?: boolean;
  /** the player's placement, prize and injuries (settled once at the end) */
  result?: TResult;
}
export interface TourneySave {
  runs: Record<string, TRun>;
  /** title holders by tier */
  champs: Partial<Record<Tier, Champion>>;
  hall: Champion[];
  /** tester link ?gift=tourney: the tournament clock runs this far ahead (ms) */
  warp?: number;
}

const no = (msg: string): TRet => ({ ok: false, msg });
const lockMsg = () => `งานประลองเปิดพร้อมอารีน่า เมื่อผ่านหอคอยชั้น ${TOURNEY.unlockFloor}`;

export function tourneySave(p: Profile): TourneySave {
  const a = arenaSave(p);
  a.tourney ??= { runs: {}, champs: {}, hall: [] };
  return a.tourney;
}
/** the tournament clock (the real one, unless the tester link moved it) */
export const tourneyNow = (p: Profile, now: number) => now + (p.arena?.tourney?.warp ?? 0);

/** the player as a bracket entrant */
function meEntrant(p: Profile, me: NonNullable<TRun['me']>): TEntrant {
  return { id: ME, name: me.name, power: me.snap.power, house: houseOf(`me|${p.seed}`), snap: me.snap };
}
export const myHouse = (p: Profile) => houseOf(`me|${p.seed}`);

/** knights that fell in the player's last match: injured (never killed) */
function settle(p: Profile, run: TRun) {
  const br = run.br!;
  const slot = br.slots.findIndex(e => e.id === ME);
  const pl = slot >= 0 ? placeOf(br, run.res, slot) : undefined;
  if (!pl) return;
  const { tier } = parseTid(run.tid)!;
  run.result = { place: pl.place, prize: prizeFor(tier, pl.place, p.stats.highestFloor), claimed: false, injured: applyInjuries(p, lastFallen(run.res, pl.last)) };
}

const play = (s: Parameters<typeof fieldSimulate>[0]) => { fieldSimulate(s, ISO_PVP.fight.limit + 5); return s; };

/**
 * Bring the tournaments up to `now` (real clock; the tester warp is added here): keep the shown and the last finished
 * one of each tier (and any the player has an unclaimed result in), draw brackets whose lock has passed, decide the
 * matches that are due (within `budgetMs`), crown champions, settle the player's result. Returns false if work is left.
 */
export function tourneyNormalize(p: Profile, nowReal: number, budgetMs = Infinity): boolean {
  const t = tourneySave(p);
  const now = tourneyNow(p, nowReal);
  for (const tier of TIERS) {
    const keep = new Set([tidOf(tier, focusN(tier, now)), tidOf(tier, lastFinishedN(tier, now))]);
    for (const [id, r] of Object.entries(t.runs)) {
      if (parseTid(id)?.tier !== tier || keep.has(id)) continue;
      if (r.me && !(r.result?.claimed)) continue; // the player's own result waits for them
      delete t.runs[id];
    }
    for (const id of keep) t.runs[id] ??= { tid: id, res: [] };
  }
  const t0 = Date.now();
  let left = false;
  for (const run of Object.values(t.runs).sort((a, b) => tmeta(a.tid).lockAt - tmeta(b.tid).lockAt)) {
    const m = tmeta(run.tid);
    if (now < m.lockAt) continue;
    run.br ??= buildBracket(run.tid, run.me ? [meEntrant(p, run.me)] : []);
    const br = run.br;
    const rounds = roundsOf(br.size);
    const due = now >= m.endAt ? rounds : revealed(m, rounds, now);
    for (;;) {
      const nx = nextMatch(br, run.res);
      if (!nx || nx.r >= due) break;
      if (Date.now() - t0 > budgetMs) { left = true; break; }
      decide(br, run.res, play);
    }
    if (!run.done && now >= m.endAt && complete(br, run.res)) {
      run.done = true;
      const c = championOf(br, run.res)!;
      if (c.id === ME) c.you = true;
      const { tier } = parseTid(run.tid)!;
      const cur = t.champs[tier];
      if (!cur || cur.n <= c.n) t.champs[tier] = c;
      if (!t.hall.some(h => h.tid === c.tid)) { t.hall.push(c); t.hall.sort((a, b) => b.at - a.at); t.hall = t.hall.slice(0, TOURNEY.hallKeep); }
    }
    if (run.done && run.me && !run.result) settle(p, run);
  }
  return !left;
}
const tmeta = (tid: string) => { const x = parseTid(tid)!; return tourneyMeta(x.tier, x.n); };

/** the titles held right now (title holder id or name -> title) */
function titles(t: TourneySave): Map<string, string> {
  const out = new Map<string, string>();
  for (const c of Object.values(t.champs)) if (c) { out.set(c.you ? ME : c.name, c.title); }
  return out;
}
/** the titles the player holds (offline): shown beside their name */
export function myTitles(p: Profile): string[] {
  const t = p.arena?.tourney;
  return t ? TIERS.map(x => t.champs[x]).filter((c): c is Champion => !!c?.you).map(c => c.title) : [];
}

function card(p: Profile, t: TourneySave, run: TRun, now: number): TCard {
  const x = parseTid(run.tid)!, m = tourneyMeta(x.tier, x.n);
  const tv = titles(t);
  const tl = new Map<string, string>();
  if (run.br) for (const e of run.br.slots) { const v = tv.get(e.id === ME ? ME : e.name); if (v) tl.set(e.id, v); }
  return {
    tid: run.tid, tier: x.tier, n: x.n, state: tourneyState(m, now), openAt: m.openAt, lockAt: m.lockAt, startAt: m.startAt, endAt: m.endAt, roundMs: m.roundMs,
    signed: run.me ? 1 : 0, max: TOURNEY.tiers[x.tier].max,
    ...(run.me ? { me: { power: run.me.snap.power, faces: snapFaces(run.me.snap), at: run.me.at } } : {}),
    ...(run.br ? { bracket: bracketView(run.br, run.res, m, now, ME, tl) } : {}),
    ...(run.result ? { result: { ...run.result, injured: run.result.injured.map(k => ({ ...k })) } } : {}),
  };
}

export function tourneyView(p: Profile, nowReal: number, busy = false): TourneyView {
  const t = tourneySave(p);
  const now = tourneyNow(p, nowReal);
  const cards: TCard[] = TIERS.map(tier => card(p, t, t.runs[tidOf(tier, focusN(tier, now))] ?? { tid: tidOf(tier, focusN(tier, now)), res: [] }, now));
  // an unclaimed result of an earlier tournament comes first
  for (const run of Object.values(t.runs)) if (run.result && !run.result.claimed && !cards.some(c => c.tid === run.tid)) cards.unshift(card(p, t, run, now));
  const champs = TIERS.map(x => t.champs[x]).filter((c): c is Champion => !!c).map(c => ({ ...c }));
  return {
    unlocked: arenaUnlocked(p), now, cards, champs, hall: t.hall.map(c => ({ ...c })),
    herald: champs.filter(c => now - c.at < TOURNEY.heraldHours * 36e5 && now >= c.at),
    ...(t.warp ? { warp: t.warp } : {}), ...(busy ? { busy: true as const } : {}),
  };
}

const withView = (p: Profile, now: number, r: TRet, busy = false): TRet => ({ ...r, view: tourneyView(p, now, busy) });

// ------------------------------------------------------------------ commands (offline)
export function tourneyHome(p: Profile, now: number, budgetMs = Infinity): TRet {
  const done = tourneyNormalize(p, now, budgetMs);
  return withView(p, now, { ok: true }, !done);
}

/** why this team cannot sign up (undefined = it can): 5 different healthy knights */
export function signupBlock(p: Profile, sheet: Sheet): string | undefined {
  const why = isoSheetBlock(p, sheet);
  if (why) return why;
  if (sheet.filter(Boolean).length !== TOURNEY.team) return `ส่งทีมครบ ${TOURNEY.team} คน`;
  return undefined;
}

/** sign up (or replace the team) for the tier's tournament that is open now */
export function tourneySignup(p: Profile, tier: Tier, sheet: Sheet, nowReal: number): TRet {
  if (!arenaUnlocked(p)) return no(lockMsg());
  tourneyNormalize(p, nowReal, 0);
  const now = tourneyNow(p, nowReal);
  const tid = tidOf(tier, focusN(tier, now)), m = tmeta(tid);
  const st = tourneyState(m, now);
  if (st !== 'open') return no(st === 'upcoming' ? `${TOURNEY.tiers[tier].th} ยังไม่เปิดรับสมัคร (เปิดวันพฤหัสบดี 06:00)` : 'ปิดรับสมัครแล้ว');
  if (p.run) return no('กำลังปีนหอคอยอยู่');
  const why = signupBlock(p, sheet);
  if (why) return no(why);
  const t = tourneySave(p);
  const run = (t.runs[tid] ??= { tid, res: [] });
  const fee = TOURNEY.tiers[tier].fee;
  const again = !!run.me;
  if (!again && fee > 0) {
    if ((p.res.arenaTicket ?? 0) < fee) return no(`ค่าสมัคร: ตั๋วอารีน่า ${fee} ใบ`);
    p.res.arenaTicket -= fee;
  }
  run.me = { snap: teamSnap(p, sheet), at: now, fee: again ? run.me!.fee : fee, name: arenaSave(p).name };
  return withView(p, nowReal, { ok: true, msg: again ? 'เปลี่ยนทีมที่ส่งแข่งแล้ว — ใช้ทีมนี้ตอนปิดรับสมัคร' : `สมัคร${TOURNEY.tiers[tier].th}แล้ว!` });
}

export function tourneyWithdraw(p: Profile, tier: Tier, nowReal: number): TRet {
  tourneyNormalize(p, nowReal, 0);
  const now = tourneyNow(p, nowReal);
  const tid = tidOf(tier, focusN(tier, now));
  const run = tourneySave(p).runs[tid];
  if (!run?.me) return no('ยังไม่ได้สมัคร');
  if (tourneyState(tmeta(tid), now) !== 'open') return no('ปิดรับสมัครแล้ว ถอนตัวไม่ได้');
  p.res.arenaTicket = (p.res.arenaTicket ?? 0) + run.me.fee;
  run.me = undefined;
  return withView(p, nowReal, { ok: true, msg: 'ถอนตัวแล้ว' });
}

/** pay a prize into a profile (both modes); `key` seeds the item roll. Returns what was given */
export function payPrize(p: Profile, prize: Prize, key: string): Record<string, number | string> {
  p.res.arenaCoin = (p.res.arenaCoin ?? 0) + prize.arenaCoin;
  p.res.gold += prize.gold;
  p.res.shards += prize.shards;
  const got: Record<string, number | string> = { arenaCoin: prize.arenaCoin, ...(prize.gold ? { gold: prize.gold } : {}), ...(prize.shards ? { shards: prize.shards } : {}) };
  if (prize.item) {
    const it = rollItem(new Rng(seedState(`${key}|tourney-prize`)), nextId(p, 'i'), Math.min(TOURNEY.prizeFloorCap, Math.max(10, p.stats.highestFloor)), 'elite', undefined, prize.item as Quality);
    p.items.push(it);
    got.item = it.id;
  }
  return got;
}

export function tourneyClaim(p: Profile, tid: string, nowReal: number): TRet {
  tourneyNormalize(p, nowReal, 0);
  const run = tourneySave(p).runs[tid];
  const r = run?.result;
  if (!r) return no('ไม่มีรางวัลรอรับ');
  if (r.claimed) return no('รับรางวัลนี้ไปแล้ว');
  const got = payPrize(p, r.prize, `${p.seed}|${tid}`);
  r.claimed = true;
  return withView(p, nowReal, { ok: true, msg: 'รับรางวัลงานประลองแล้ว', got });
}

/** a revealed match to watch */
export function tourneyMatch(p: Profile, tid: string, r: number, i: number, nowReal: number): TRet {
  const run = tourneySave(p).runs[tid];
  const now = tourneyNow(p, nowReal);
  const m = run?.br ? matchInit(run.br, run.res, tmeta(tid), r, i, now, ME) : undefined;
  return m ? { ok: true, match: m } : no('ยังดูการแข่งขันนี้ไม่ได้');
}

// ------------------------------------------------------------------ tester link ?gift=tourney (tester builds only: ui/tester.ts)
/**
 * A player build (no VITE_TESTER) calls this at boot: a save that picked up the tester clock (the ?gift=tourney link
 * was live before the tester gate) goes back to the real clock, the same as the tester bar's 'off' (its runs, drawn
 * on the warped clock, are dropped). True if it changed the save.
 */
export function dropTourneyWarp(p: Profile): boolean {
  const t = p.arena?.tourney;
  if (!t?.warp) return false;
  delete t.warp;
  t.runs = {};
  return true;
}
/**
 * Opens the arena if needed (the arena tester gift: tickets, coins, five geared knights), and moves the tournament
 * clock to three minutes before the royal tournament's sign-up closes, so a whole tournament can be run at once with
 * `tourneyWarp` (the tester bar on the tournament screen). Offline only; the real clock is never touched.
 */
export function giftTourney(p: Profile, nowReal: number): { gaveTeam: boolean } {
  let gaveTeam = false;
  const healthy = p.roster.filter(k => k.life === 'healthy').length;
  if (!arenaUnlocked(p) || healthy < TOURNEY.team) { giftArena(p); gaveTeam = true; }
  const t = tourneySave(p);
  let n = focusN('royal', tourneyNow(p, nowReal));
  let m = tourneyMeta('royal', n);
  if (tourneyNow(p, nowReal) >= m.lockAt - 5 * 6e4) { n++; m = tourneyMeta('royal', n); }
  t.warp = m.lockAt - 3 * 6e4 - nowReal;
  return { gaveTeam };
}
/** tester: jump the tournament clock to the royal tournament's next moment ('next'), its end ('end'), or back ('off') */
export function tourneyWarp(p: Profile, step: 'next' | 'end' | 'off', nowReal: number): TRet {
  const t = tourneySave(p);
  if (step === 'off') { delete t.warp; t.runs = {}; return withView(p, nowReal, { ok: true, msg: 'นาฬิกางานประลองกลับเป็นเวลาจริง' }); }
  const now = tourneyNow(p, nowReal);
  const m = tourneyMeta('royal', focusN('royal', now));
  const rounds = roundsOf(TOURNEY.tiers.royal.size);
  const marks = [m.openAt, m.lockAt, ...Array.from({ length: rounds }, (_, r) => m.endAt - (rounds - 1 - r) * m.roundMs)];
  const target = step === 'end' ? m.endAt : marks.find(x => x > now) ?? tourneyMeta('royal', m.n + 1).openAt;
  t.warp = (t.warp ?? 0) + (target + 1000 - now);
  return withView(p, nowReal, { ok: true, msg: 'ข้ามเวลางานประลอง (ทดสอบ)' });
}
