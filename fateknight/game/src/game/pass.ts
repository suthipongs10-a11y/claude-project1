/**
 * บัตรศึก (Battle Pass): one pass per 28-day arena season, a free row for everyone and a premium row for those who bought
 * the season's premium (core/shop.ts `battle_pass`). 28 levels in 4 chapters of 7 = the 4 weeks of the season.
 *
 * Season and day (everything is a day number, no time zone):
 *  - the day is the arena day (core/arena.ts arenaDay, turns at 06:00 Thai); the season is the arena season, 28 arena days
 *    counted from ARENA.season.epochDay, numbered like core/arena.ts seasonOf (1, 2, ...).
 *  - week k of the season = days 7(k-1) .. 7k-1 of it. Chapter k (levels 7(k-1)+1 .. 7k) cannot be progressed before week k has
 *    begun, so the milestone rewards (levels 7 / 14 / 21 / 28) really arrive one tier per week. Points are never refused:
 *    a player who is behind keeps earning them, and when a later chapter opens the levels the points already pay for open
 *    with it (catching up is allowed).
 *
 * Points come from SERVER-VERIFIED play only (online: the server counts them in its own tables, db.ts migration 21, exactly as
 * it counts login claims; the offline save counts them locally, with no way to prove them), each source with a small cap per
 * game day so a bot or an idle account cannot rush it: see PASS_SOURCES. A level costs PASS.perLevel points.
 *
 * Rewards are claimed per level (or all at once). Free row: everyone. Premium row: needs the premium of THAT season; buying late
 * pays the premium rewards of the levels already reached (claimable, never automatic). A finished season's unclaimed rewards stay
 * claimable for PASS.graceDays days of the next season and are then gone.
 *
 * Everything the market could list is account-bound (game/bound.ts) on arrival. The two premium milestones are family-pick
 * stones (game/pickStones.ts), which are not tradeable at all. Summon odds and pity are not touched by anything here: a
 * rarity stone / pick stone pull draws from a stream of its own.
 *
 * Pure: no clock here, callers pass `now`.
 */
import { ARENA, arenaDay, dayStart } from '../core/arena';
import { addBound, type BoundKind } from './bound';
import { addCampSlots } from './camp';
import { CAMP } from '../core/shop';
import type { Profile, Resources } from './profile';
import { addPickStone, pickStoneName } from './pickStones';
import { grantRarityStone, rarityStoneName } from './rarityStones';

export const PASS = {
  levels: 28, chapters: 4, perChapter: 7,
  /** points one level costs */
  perLevel: 60,
  /** arena day of the first season (the arena's own epoch) */
  epochDay: ARENA.season.epochDay, days: ARENA.season.days,
  /** days of the next season a finished one's rewards stay claimable */
  graceDays: 7,
};

// ------------------------------------------------------------------ points
export type PassSource = 'tower' | 'arena' | 'quest' | 'login';
export interface PassSourceDef { th: string; /** points per counted event */ pts: number; /** events counted per game day */ cap: number; what: string }
export const PASS_SOURCES: Record<PassSource, PassSourceDef> = {
  tower: { th: 'ชนะศึกหอคอย', pts: 4, cap: 10, what: 'ชนะศึกในหอคอย/กวาดชั้น (ศึกที่จ่ายรางวัลเต็ม ไม่นับศึกซ้ำชั้นที่โดนลดรางวัล)' },
  arena: { th: 'จบศึกอารีน่า/โคลอสเซียม', pts: 10, cap: 3, what: 'ศึกอารีน่า ดวลอารีน่า หรือโคลอสเซียมที่จบแล้ว (ชนะหรือแพ้ก็นับ)' },
  quest: { th: 'รับรางวัลภารกิจ', pts: 8, cap: 5, what: 'รับรางวัลใบภารกิจ ภารกิจประจำวัน/สัปดาห์ หรือหีบประจำสัปดาห์' },
  login: { th: 'รับรางวัลล็อกอิน', pts: 20, cap: 1, what: 'กดรับรางวัลล็อกอินรายวัน' },
};
export const PASS_SOURCE_KEYS = Object.keys(PASS_SOURCES) as PassSource[];
/** most points one game day can pay */
export const PASS_DAY_MAX = PASS_SOURCE_KEYS.reduce((n, k) => n + PASS_SOURCES[k].pts * PASS_SOURCES[k].cap, 0);
export const PASS_TOTAL = PASS.levels * PASS.perLevel;

/** how many of `n` new events of a source still count today, given `have` already counted */
export const passCounted = (src: PassSource, have: number, n: number) => Math.max(0, Math.min(n, PASS_SOURCES[src].cap - have));

/** the pass events a command's return value stands for (the same on the server and offline). Only an accepted, settled command counts. */
export function passEventsOf(cmd: string, ret: unknown): { src: PassSource; n: number }[] {
  const r = ret as { ok?: boolean; won?: boolean; tooFast?: boolean; farm?: unknown; fights?: { won?: boolean }[] } | undefined | null;
  if (!r || typeof r !== 'object') return [];
  switch (cmd) {
    // a tower fight: won, not settled faster than a person could watch, and not cut by the repeat-farming limiter
    case 'battleFinish': return r.won && !r.tooFast && !r.farm ? [{ src: 'tower', n: 1 }] : [];
    case 'sweepRun': { const n = r.ok === false ? 0 : (r.fights ?? []).filter(f => f?.won).length; return n ? [{ src: 'tower', n }] : []; }
    case 'arenaFinish': case 'isoFinish': case 'colosseumFinish': return r.ok ? [{ src: 'arena', n: 1 }] : [];
    case 'questClaim': case 'questTask': case 'questChest': return r.ok ? [{ src: 'quest', n: 1 }] : [];
    case 'loginClaim': return r.ok ? [{ src: 'login', n: 1 }] : [];
    default: return [];
  }
}

// ------------------------------------------------------------------ rewards
export interface PassReward {
  gold: number;
  ore?: number; expCrystals?: number; arenaTicket?: number; shards?: number;
  /** premium row only */
  oreRare?: number; smithCharm?: number; recallSeals?: number;
  /** one ordinary rarity stone of this rarity (free row: 3 Epic at level 7, 4 Legendary at level 14) */
  rarityStone?: number;
  /** one family-pick stone of this rarity (premium row: 5 Mythic at level 21, 6 Divine at level 28) */
  pickStone?: number;
  /** premium row only: permanent knight-camp slots (game/camp.ts addCampSlots), once per season at PASS_CAMP_LEVEL */
  campSlots?: number;
}
export const PASS_RES_KEYS = ['gold', 'ore', 'expCrystals', 'arenaTicket', 'shards', 'oreRare', 'smithCharm', 'recallSeals'] as const;
/** the keys of a reward the player market could list: bound on arrival (gold, shards and tickets cannot be traded anyway) */
export const PASS_BOUND_RES = ['ore', 'expCrystals', 'oreRare', 'smithCharm', 'recallSeals'] as const;
/** the most soul stones (shards) each row may pay in a whole season (the owner's cap) */
export const PASS_SHARDS_CAP = { f: 200, p: 300 } as const;
export const PASS_RARITY: Record<number, number> = { 7: 3, 14: 4 };
export const PASS_PICK: Record<number, number> = { 21: 5, 28: 6 };
/** the premium level that pays +CAMP.step permanent camp slots (one level of one row is paid once per season: pass_claims) */
export const PASS_CAMP_LEVEL = 10;

// level -> [gold, ore, expCrystals, arenaTicket, shards, oreRare, smithCharm, recallSeals]
type Row = [number, number, number, number, number, number, number, number];
const FREE: Row[] = [
  [950, 5, 0, 0, 0, 0, 0, 0], [950, 0, 1, 0, 0, 0, 0, 0], [950, 4, 0, 1, 0, 0, 0, 0], [950, 0, 0, 0, 20, 0, 0, 0], [950, 5, 0, 0, 0, 0, 0, 0], [950, 0, 0, 1, 0, 0, 0, 0], [1800, 10, 2, 2, 0, 0, 0, 0],
  [1100, 5, 0, 0, 0, 0, 0, 0], [1100, 0, 1, 0, 0, 0, 0, 0], [1100, 4, 0, 1, 0, 0, 0, 0], [1100, 0, 0, 0, 20, 0, 0, 0], [1100, 5, 0, 0, 0, 0, 0, 0], [1100, 0, 0, 1, 0, 0, 0, 0], [2600, 14, 3, 2, 30, 0, 0, 0],
  [1250, 6, 0, 0, 0, 0, 0, 0], [1250, 0, 1, 0, 0, 0, 0, 0], [1250, 5, 0, 1, 0, 0, 0, 0], [1250, 0, 0, 0, 20, 0, 0, 0], [1250, 6, 0, 0, 0, 0, 0, 0], [1250, 0, 1, 1, 0, 0, 0, 0], [3400, 18, 4, 3, 40, 0, 0, 0],
  [1400, 6, 0, 0, 0, 0, 0, 0], [1400, 0, 1, 0, 0, 0, 0, 0], [1400, 5, 0, 1, 0, 0, 0, 0], [1400, 0, 0, 0, 20, 0, 0, 0], [1400, 6, 0, 0, 0, 0, 0, 0], [1400, 0, 1, 1, 0, 0, 0, 0], [4200, 22, 5, 3, 50, 0, 0, 0],
];
const PREM: Row[] = [
  [2500, 9, 0, 0, 0, 0, 0, 0], [2500, 0, 2, 1, 0, 0, 0, 0], [2500, 7, 0, 0, 0, 1, 0, 0], [2500, 0, 1, 0, 0, 0, 0, 1], [2500, 9, 0, 1, 30, 0, 0, 0], [2500, 0, 2, 0, 0, 1, 0, 0], [5000, 24, 4, 2, 0, 2, 1, 2],
  [2800, 9, 0, 0, 0, 0, 0, 0], [2800, 0, 2, 1, 0, 0, 0, 0], [2800, 7, 0, 0, 0, 1, 0, 0], [2800, 0, 1, 0, 0, 0, 0, 1], [2800, 9, 0, 1, 30, 0, 0, 0], [2800, 0, 2, 0, 0, 1, 0, 0], [7000, 36, 6, 2, 50, 3, 1, 2],
  [3100, 11, 0, 0, 0, 0, 0, 0], [3100, 0, 3, 1, 0, 0, 0, 0], [3100, 9, 0, 0, 0, 1, 0, 0], [3100, 0, 1, 0, 0, 0, 0, 1], [3100, 11, 0, 1, 30, 0, 0, 0], [3100, 0, 3, 0, 0, 1, 0, 0], [9000, 48, 8, 3, 60, 4, 2, 3],
  [3400, 11, 0, 0, 0, 0, 0, 0], [3400, 0, 3, 1, 0, 0, 0, 0], [3400, 9, 0, 0, 0, 1, 0, 0], [3400, 0, 1, 0, 0, 0, 0, 1], [3400, 11, 0, 1, 30, 0, 0, 0], [3400, 0, 3, 0, 0, 1, 0, 0], [12000, 60, 10, 3, 70, 5, 2, 3],
];
export type PassLane = 'f' | 'p';
const mk = (row: Row, level: number, lane: PassLane): PassReward => {
  const [gold, ore, expCrystals, arenaTicket, shards, oreRare, smithCharm, recallSeals] = row;
  return {
    gold, ...(ore ? { ore } : {}), ...(expCrystals ? { expCrystals } : {}), ...(arenaTicket ? { arenaTicket } : {}), ...(shards ? { shards } : {}),
    ...(oreRare ? { oreRare } : {}), ...(smithCharm ? { smithCharm } : {}), ...(recallSeals ? { recallSeals } : {}),
    ...(lane === 'f' && PASS_RARITY[level] ? { rarityStone: PASS_RARITY[level] } : {}),
    ...(lane === 'p' && PASS_PICK[level] ? { pickStone: PASS_PICK[level] } : {}),
    ...(lane === 'p' && level === PASS_CAMP_LEVEL ? { campSlots: CAMP.step } : {}),
  };
};
export const PASS_FREE: readonly PassReward[] = FREE.map((r, i) => mk(r, i + 1, 'f'));
export const PASS_PREMIUM: readonly PassReward[] = PREM.map((r, i) => mk(r, i + 1, 'p'));
if (PASS_FREE.length !== PASS.levels || PASS_PREMIUM.length !== PASS.levels) throw new Error('the pass needs one reward per level and row');
export const passReward = (level: number, lane: PassLane): PassReward | undefined => (lane === 'f' ? PASS_FREE : PASS_PREMIUM)[level - 1];
export const isPassMilestone = (level: number) => level % PASS.perChapter === 0;
export const chapterOf = (level: number) => Math.ceil(level / PASS.perChapter);

/** what a whole row pays: resources by key, rarity stones by rarity, pick stones by rarity */
export function passTotals(lane: PassLane) {
  const res: Record<string, number> = Object.fromEntries(PASS_RES_KEYS.map(k => [k, 0]));
  const rarity: Record<number, number> = {}, pick: Record<number, number> = {};
  for (const r of lane === 'f' ? PASS_FREE : PASS_PREMIUM) {
    for (const k of PASS_RES_KEYS) res[k] += r[k] ?? 0;
    if (r.rarityStone !== undefined) rarity[r.rarityStone] = (rarity[r.rarityStone] ?? 0) + 1;
    if (r.pickStone !== undefined) pick[r.pickStone] = (pick[r.pickStone] ?? 0) + 1;
  }
  return { res, rarity, pick };
}

export const RES_LINE_TH: Record<string, string> = { gold: 'Gold', ore: 'แร่', expCrystals: 'EXP Crystal', arenaTicket: 'ตั๋วอารีน่า', shards: 'หินวิญญาณ', oreRare: 'แร่โอริเดียน', smithCharm: 'ยันต์ช่างตีเหล็ก', recallSeals: 'Recall Seal' };
/** a Thai line for a reward ("Gold 950 • แร่ 5") */
export function passRewardText(r: PassReward): string {
  const out: string[] = [];
  for (const k of PASS_RES_KEYS) if (r[k]) out.push(`${RES_LINE_TH[k]} ${k === 'gold' ? r[k]!.toLocaleString('en-US') : r[k]}`);
  if (r.rarityStone !== undefined) out.push(`${rarityStoneName(r.rarityStone)} 1 ก้อน`);
  if (r.pickStone !== undefined) out.push(`${pickStoneName(r.pickStone)} 1 ก้อน (เลือกตระกูลเอง)`);
  if (r.campSlots) out.push(`ช่องค่ายอัศวินถาวร +${r.campSlots}`);
  return out.join(' • ');
}

// ------------------------------------------------------------------ time
export const passSeasonOfDay = (day: number) => Math.floor((day - PASS.epochDay) / PASS.days) + 1;
export const passSeasonOf = (now: number) => passSeasonOfDay(arenaDay(now));
/** first arena day of a season */
export const passSeasonStart = (season: number) => PASS.epochDay + (season - 1) * PASS.days;
/** ms when a season ends (= when the next one's first day begins) */
export const passSeasonEnd = (season: number) => dayStart(passSeasonStart(season) + PASS.days);
/** the week of the season (1..4) a day is in; 0 before the season, 4 after it */
export const passWeekOf = (season: number, day: number) => Math.max(0, Math.min(PASS.chapters, Math.floor((day - passSeasonStart(season)) / 7) + 1));
/** ms when chapter `ch` (1..4) of a season opens */
export const passChapterOpens = (season: number, ch: number) => dayStart(passSeasonStart(season) + (ch - 1) * 7);
/** game days left in the season counting today */
export const passDaysLeft = (season: number, day: number) => Math.max(0, passSeasonStart(season) + PASS.days - day);
/** a finished season's rewards are still claimable on this day */
export const passGraceOpen = (season: number, day: number) => day >= passSeasonStart(season) + PASS.days && day < passSeasonStart(season) + PASS.days + PASS.graceDays;
/** when a finished season's rewards are gone (ms) */
export const passGraceEnds = (season: number) => dayStart(passSeasonStart(season) + PASS.days + PASS.graceDays);

// ------------------------------------------------------------------ state
export interface PassSeason {
  /** points earned this season (the server sets it from its table) */
  pts: number;
  /** claimed levels of the free / premium row */
  f: number[]; p: number[];
  /** the account holds this season's premium (set by the server from its table; offline there is none) */
  prem?: boolean;
}
export interface PassSave {
  /** the game day `today` counts, and the events already counted on it per source */
  day: number;
  today: Partial<Record<PassSource, number>>;
  /** per season number (as a string): only the current one and the one before it are kept */
  s: Record<string, PassSeason>;
}
const seasonOfSave = (p: Pick<Profile, 'pass'>, season: number): PassSeason => p.pass?.s?.[season] ?? { pts: 0, f: [], p: [] };
/** the pass part of a save as it stands for `season` */
export const passSeasonState = (p: Pick<Profile, 'pass'>, season: number): PassSeason => seasonOfSave(p, season);

/** the level the points pay for, held back by the chapter that is open (`week` 1..4) */
export const passLevelOf = (pts: number, week: number) => Math.max(0, Math.min(PASS.levels, week * PASS.perChapter, Math.floor(pts / PASS.perLevel)));
/** the week that limits a season's levels on `day`: the current week for the running season, all four once it has ended */
const weekFor = (season: number, cur: number, day: number) => (season < cur ? PASS.chapters : passWeekOf(season, day));

export interface PassClaimable { season: number; level: number; lane: PassLane }
export interface PassSeasonView {
  season: number; running: boolean;
  pts: number; level: number; levelByPts: number; week: number;
  /** points into the current level and the cost of it (the bar), 0/0 at level 28 */
  into: number; need: number;
  f: Set<number>; p: Set<number>; prem: boolean;
  claimable: PassClaimable[];
  startDay: number; endsAt: number; daysLeft: number;
  /** the finished season's rewards are gone at this ms (running seasons: 0) */
  graceEnds: number;
}
function seasonView(p: Pick<Profile, 'pass'>, season: number, cur: number, day: number): PassSeasonView {
  const s = seasonOfSave(p, season);
  const week = weekFor(season, cur, day), levelByPts = Math.min(PASS.levels, Math.floor(s.pts / PASS.perLevel));
  const level = passLevelOf(s.pts, week);
  const f = new Set(s.f), pr = new Set(s.p);
  const claimable: PassClaimable[] = [];
  for (let l = 1; l <= level; l++) {
    if (!f.has(l)) claimable.push({ season, level: l, lane: 'f' });
    if (s.prem && !pr.has(l)) claimable.push({ season, level: l, lane: 'p' });
  }
  const atEnd = level >= PASS.levels;
  return {
    season, running: season === cur, pts: s.pts, level, levelByPts, week,
    into: atEnd ? 0 : s.pts - level * PASS.perLevel < 0 ? 0 : Math.min(PASS.perLevel, s.pts - level * PASS.perLevel), need: atEnd ? 0 : PASS.perLevel,
    f, p: pr, prem: !!s.prem, claimable,
    startDay: passSeasonStart(season), endsAt: passSeasonEnd(season), daysLeft: passDaysLeft(season, day),
    graceEnds: season < cur ? passGraceEnds(season) : 0,
  };
}

export interface PassView {
  season: number; day: number; now: number;
  cur: PassSeasonView;
  /** the previous season, only while its rewards can still be claimed */
  prev?: PassSeasonView;
  /** today's counted events per source, with the caps */
  today: Record<PassSource, { n: number; cap: number; pts: number }>;
  todayPts: number;
  /** all claimable rewards (the current season and the one in its grace days) */
  claimable: PassClaimable[];
  /** premium could be bought right now for this season (days left, not owned); the server also checks the account */
  premiumOpen: boolean;
  dayEndsAt: number;
}
export function passView(p: Pick<Profile, 'pass'>, now: number): PassView {
  const day = arenaDay(now), season = passSeasonOfDay(day);
  const cur = seasonView(p, season, season, day);
  const prev = passGraceOpen(season - 1, day) ? seasonView(p, season - 1, season, day) : undefined;
  const t = p.pass && p.pass.day === day ? p.pass.today : {};
  const today = Object.fromEntries(PASS_SOURCE_KEYS.map(k => [k, { n: Math.min(PASS_SOURCES[k].cap, Math.max(0, Math.floor(t[k] ?? 0))), cap: PASS_SOURCES[k].cap, pts: PASS_SOURCES[k].pts }])) as PassView['today'];
  const todayPts = PASS_SOURCE_KEYS.reduce((n, k) => n + today[k].n * today[k].pts, 0);
  return {
    season, day, now, cur, ...(prev ? { prev } : {}), today, todayPts,
    claimable: [...(prev?.claimable ?? []), ...cur.claimable],
    premiumOpen: !cur.prem && cur.daysLeft >= 3,
    dayEndsAt: dayStart(day + 1),
  };
}
/** something can be claimed right now (the hub button's dot) */
export const passWaiting = (p: Pick<Profile, 'pass' | 'run'>, now: number) => !p.run && passView(p, now).claimable.length > 0;

// ------------------------------------------------------------------ claiming
export interface PassClaimRet { ok: boolean; msg: string; claimed?: PassClaimable[]; got?: PassReward[] }
const fail = (msg: string): PassClaimRet => ({ ok: false, msg });

/** why this level of this row cannot be claimed now (undefined = it can) */
export function passClaimBlock(p: Pick<Profile, 'pass' | 'run'>, c: PassClaimable, now: number): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่ — กลับฐานก่อนค่อยรับรางวัล';
  if (!Number.isInteger(c.level) || c.level < 1 || c.level > PASS.levels) return 'ไม่พบด่านนี้';
  if (c.lane !== 'f' && c.lane !== 'p') return 'ไม่พบแถวนี้';
  const v = passView(p, now), sv = c.season === v.season ? v.cur : c.season === v.season - 1 ? v.prev : undefined;
  if (!sv) return c.season < v.season ? 'ฤดูกาลนี้จบไปนานแล้ว — รางวัลที่ไม่ได้รับหมดอายุแล้ว' : 'ยังไม่ถึงฤดูกาลนี้';
  if (c.lane === 'p' && !sv.prem) return 'ต้องมีบัตรศึก พรีเมียมของฤดูกาลนี้ก่อน';
  if ((c.lane === 'f' ? sv.f : sv.p).has(c.level)) return 'รับด่านนี้ไปแล้ว';
  if (c.level > sv.level) {
    const ch = chapterOf(c.level);
    if (c.level <= sv.levelByPts) return `ด่านนี้อยู่ในบทที่ ${ch} ซึ่งยังไม่เปิด (เปิด ${new Date(passChapterOpens(sv.season, ch)).toISOString().slice(0, 10)})`;
    return `ยังไปไม่ถึงด่านที่ ${c.level} (ต้องมี ${c.level * PASS.perLevel} แต้ม มี ${sv.pts})`;
  }
  return undefined;
}

/** put one reward into the profile: resources, the account-bound marks, the stones */
function apply(p: Profile, c: PassClaimable, r: PassReward) {
  const res = p.res as unknown as Record<string, number>;
  for (const k of PASS_RES_KEYS) {
    const add = r[k] ?? 0;
    if (!add) continue;
    // arena tickets stop at the arena's own ceiling, as the login calendar's do
    res[k] = k === 'arenaTicket' ? Math.min(Math.max(res.arenaTicket ?? 0, ARENA.tickets.max), (res.arenaTicket ?? 0) + add) : (res[k] ?? 0) + add;
    // what the market could list is account-bound (game/bound.ts); gold is never bound
    if ((PASS_BOUND_RES as readonly string[]).includes(k)) addBound(p, 'res' as BoundKind, k, add);
  }
  if (r.rarityStone !== undefined && grantRarityStone(p, r.rarityStone, `pass:${c.season}:${c.level}`)) addBound(p, 'rarityStones', r.rarityStone, 1);
  if (r.pickStone !== undefined) addPickStone(p, r.pickStone, 1);
  // permanent camp slots: clamped at the camp's ceiling (a season that pays them past it simply adds nothing)
  if (r.campSlots) addCampSlots(p, r.campSlots);
}

/** claim one level of one row. Refuses (changing nothing) when it cannot be claimed. */
export function passClaim(p: Profile, c: PassClaimable, now: number): PassClaimRet {
  const why = passClaimBlock(p, c, now);
  if (why) return fail(why);
  const r = passReward(c.level, c.lane)!;
  apply(p, c, r);
  const s = ((p.pass ??= { day: 0, today: {}, s: {} }).s[c.season] ??= { pts: 0, f: [], p: [] });
  (c.lane === 'f' ? s.f : s.p).push(c.level);
  return { ok: true, msg: `รับรางวัลด่านที่ ${c.level} (${c.lane === 'f' ? 'ฟรี' : 'พรีเมียม'}): ${passRewardText(r)}`, claimed: [c], got: [r] };
}
/** claim everything that can be claimed (free row first, in level order) */
export function passClaimAll(p: Profile, now: number): PassClaimRet {
  if (p.run) return fail('กำลังปีนหอคอยอยู่ — กลับฐานก่อนค่อยรับรางวัล');
  const list = passView(p, now).claimable;
  if (!list.length) return fail('ยังไม่มีรางวัลให้รับ');
  const claimed: PassClaimable[] = [], got: PassReward[] = [];
  for (const c of list) {
    const r = passClaim(p, c, now);
    if (r.ok) { claimed.push(...r.claimed!); got.push(...r.got!); }
  }
  return { ok: claimed.length > 0, msg: `รับรางวัลทั้งหมด ${claimed.length} ช่อง`, claimed, got };
}
/** sum of a list of rewards (for the "ได้รับ" line) */
export function passSum(list: readonly PassReward[]): PassReward {
  const out: PassReward = { gold: 0 };
  const o = out as unknown as Record<string, number>;
  for (const r of list) for (const k of PASS_RES_KEYS) if (r[k]) o[k] = (o[k] ?? 0) + (r[k] as number);
  return out;
}

// ------------------------------------------------------------------ offline counting
/**
 * Count the pass events of a command's return value in the offline save (the server does the same from its own table
 * online and then overwrites p.pass). Returns the points added.
 */
export function passRecord(p: Profile, cmd: string, ret: unknown, now: number): number {
  const ev = passEventsOf(cmd, ret);
  if (!ev.length) return 0;
  const day = arenaDay(now), season = passSeasonOfDay(day);
  const ps = (p.pass ??= { day, today: {}, s: {} });
  if (ps.day !== day) { ps.day = day; ps.today = {}; }
  let added = 0;
  for (const e of ev) {
    const n = passCounted(e.src, ps.today[e.src] ?? 0, e.n);
    if (!n) continue;
    ps.today[e.src] = (ps.today[e.src] ?? 0) + n;
    added += n * PASS_SOURCES[e.src].pts;
  }
  if (added) {
    (ps.s[season] ??= { pts: 0, f: [], p: [] }).pts += added;
    for (const k of Object.keys(ps.s)) if (Number(k) < season - 1) delete ps.s[k];
  }
  return added;
}

/** a loaded save's pass part: only a well-formed one survives (counts whole, levels in 1..28 and unique) */
export function passClean(p: Profile) {
  const raw = p.pass as unknown;
  if (raw === undefined) return;
  const o = raw as Partial<PassSave> | null;
  if (!o || typeof o !== 'object' || typeof o.s !== 'object' || !o.s) { delete p.pass; return; }
  const int = (v: unknown) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 ? n : 0; };
  const lv = (a: unknown) => [...new Set((Array.isArray(a) ? a : []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= PASS.levels))].sort((a, b) => a - b);
  const s: Record<string, PassSeason> = {};
  for (const [k, v] of Object.entries(o.s)) {
    const sn = Number(k);
    if (!Number.isInteger(sn) || sn < 1 || !v || typeof v !== 'object') continue;
    const x = v as Partial<PassSeason>;
    s[sn] = { pts: Math.min(PASS_TOTAL * 4, int(x.pts)), f: lv(x.f), p: lv(x.p), ...(x.prem ? { prem: true } : {}) };
  }
  const today: Partial<Record<PassSource, number>> = {};
  for (const k of PASS_SOURCE_KEYS) { const n = Math.min(PASS_SOURCES[k].cap, int(o.today?.[k])); if (n) today[k] = n; }
  p.pass = { day: int(o.day), today, s };
}

export type { Resources };
