/**
 * อารีน่า, the save side (docs/ARENA_DESIGN_TH.md; the rules and numbers are in core/arena.ts).
 *
 * Two halves:
 *  - team helpers both modes use: a snapshot of knights from a profile (`teamSnap`), the default defence
 *    (`strongestSheet`), sheet checks. The server (server/src/arena.ts) builds snapshots with these from its own
 *    copy of the profile.
 *  - the OFFLINE arena: everything kept in `p.arena`, opponents generated (a deterministic ladder per season),
 *    two generated attacks on the player's defence per day. Every function returns the same `ArenaRet` shape the
 *    server's commands return, so the UI (ui/arenaUi.ts) does not care which mode it runs in.
 *
 * Offline is a sandbox like the rest of the offline save: nothing here is ever uploaded (an online import drops
 * `p.arena`, server/src/importSave.ts).
 */
import {
  applyDelta, ARENA, arenaDay, arenaName, arenaWeek, botSnap, createPvp, dailyReward, dayStart, fightReward, ladder, leagueIx,
  ratingDeltas, seasonEnd, seasonOf, seasonReward, shopItem, snapFaces, snapOf, snapPower, softReset,
  type ArenaSnap, type ArenaView, type BoardRow, type FightResult, type LadderBot, type LogRow, type MatchInit, type OppCard, type ShopId,
} from '../core/arena';
import { simulate, type BattleState, type PartyMember } from '../core/battle';
import { CLASSES } from '../core/data';
import { rollItem, type Slot } from '../core/items';
import { rollKnight } from '../core/knight';
import { SUMMON_POOL } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import { applySynergies } from '../core/synergy';
import { autoEquip, bonusFor, canFight, dexMark, gearFxFor, knight, nextId, toRec, type KnightRec, type Profile } from './profile';
import { addRarityStones } from './rarityStones';
import { addStones, isStoneFamily, seededFamily, stoneName } from './stones';
import type { IsoSave } from './isoArena';
import type { TourneySave } from './tourney';
import type { BrawlSave } from './brawl';
import type { ColosseumSave } from './colosseum';

// ------------------------------------------------------------------ team helpers (both modes)
export type Sheet = (string | null)[];

/** the battle party of a sheet: real gear, Fate, awakening, crest, the team's own synergies; injuries ignored */
export function arenaParty(p: Profile, sheet: Sheet): PartyMember[] {
  const out: PartyMember[] = [];
  sheet.slice(0, 5).forEach((u, slot) => {
    const k = u ? knight(p, u) : undefined;
    if (!k || !canFight(k)) return;
    out.push({ knight: { ...k, life: 'healthy' }, slot, bonus: bonusFor(p, k), gearFx: gearFxFor(p, k) });
  });
  const ids = out.map(x => x.knight.classId);
  for (const x of out) applySynergies(x.bonus!, ids);
  return out;
}

/** why this sheet cannot fight in the arena (undefined = it can) */
export function sheetBlock(p: Profile, sheet: Sheet): string | undefined {
  if (!Array.isArray(sheet) || sheet.length !== 5) return 'ทีมไม่ถูกต้อง';
  const ids = sheet.filter((u): u is string => !!u);
  if (!ids.length) return 'จัดอัศวินอย่างน้อย 1 คน';
  if (new Set(ids).size !== ids.length) return 'อัศวินซ้ำในทีม';
  for (const u of ids) {
    const k = knight(p, u);
    if (!k) return 'ไม่พบอัศวินในทีม';
    if (!canFight(k)) return `${k.name} บาดเจ็บสาหัส ต้องรักษาก่อน`;
  }
  return undefined;
}

/** a frozen snapshot of a sheet's knights */
export const teamSnap = (p: Profile, sheet: Sheet): ArenaSnap => snapOf(arenaParty(p, sheet));

/** the default defence: the five strongest knights who can fight, melee to the front */
export function strongestSheet(p: Profile): Sheet {
  const ks = p.roster.filter(canFight).map(k => ({ k, pw: snapPower(snapOf(arenaParty(p, [k.uuid, null, null, null, null]))) }))
    .sort((a, b) => b.pw - a.pw || a.k.uuid.localeCompare(b.k.uuid)).slice(0, 5).map(x => x.k);
  const out: Sheet = [null, null, null, null, null];
  const front = [0, 1], back = [2, 3, 4];
  for (const k of ks.filter(k => CLASSES[k.classId]?.range === 'melee')) { const s = front.shift() ?? back.shift(); if (s !== undefined) out[s] = k.uuid; }
  for (const k of ks.filter(k => CLASSES[k.classId]?.range !== 'melee')) { const s = back.shift() ?? front.shift(); if (s !== undefined) out[s] = k.uuid; }
  return out;
}

/** a sheet with gone / unfit knights removed (an empty one falls back to the strongest team) */
export function cleanSheet(p: Profile, sheet: Sheet | undefined): Sheet {
  const s = (sheet ?? []).slice(0, 5).map(u => (u && knight(p, u) && canFight(knight(p, u)!) ? u : null));
  while (s.length < 5) s.push(null);
  return s.some(Boolean) ? s : strongestSheet(p);
}

export const arenaUnlocked = (p: Profile) => p.stats.highestFloor >= ARENA.unlockFloor || !!p.arena?.gift;

/** the one shape every arena call returns (offline here, online from the server's commands) */
export interface ArenaRet {
  ok: boolean;
  msg?: string;
  view?: ArenaView;
  opps?: OppCard[];
  match?: MatchInit;
  result?: FightResult;
  rows?: LogRow[];
  board?: BoardRow[];
  me?: BoardRow;
  /** what a claim / purchase gave (resource key -> amount; `stones` family ids; `rarity` stone rarity) */
  got?: Record<string, number | string[]>;
}
const no = (msg: string): ArenaRet => ({ ok: false, msg });

// ------------------------------------------------------------------ offline save
/** a team as a log or a match keeps it: a stored snapshot (by hash) or a generated team (key + rating) */
type SnapRef = { h: string } | { bot: string; r: number };
interface OppRef { id: string; name: string; rating: number; band: 'below' | 'near' | 'above'; key: string }
interface LogEntry {
  id: string; t: number; kind: 'att' | 'def';
  opp: { id: string; name: string; rating: number; league: number };
  won: boolean; delta: number; seed: string;
  att: SnapRef; def: SnapRef;
  /** the opponent's own key (bots: generation key), for a revenge */
  key?: string;
  revenged?: boolean;
  abandoned?: boolean;
}
interface Pending {
  id: string; seed: string; t: number;
  att: SnapRef; def: SnapRef;
  opp: OppRef;
  ratingA: number; ratingD: number;
  revenge?: string;
}
export interface ArenaSave {
  name: string; renames: number;
  rating: number; season: number; best: number; seasonFights: number;
  day: number; fightsToday: number; chestClaimed: boolean; refreshes: number;
  /** attacks per opponent today */
  pairs: Record<string, number>;
  week: number; shop: Partial<Record<ShopId, number>>;
  /** the defence sheet set by the player (undefined = the strongest team, kept fresh) */
  defence?: Sheet;
  /** snapshot hash of the frozen defence (explicit) or of the last auto one */
  defSnap?: string;
  opps: OppRef[];
  oppSeq: number;
  /** generated players' rating changes this season (they lose to the player, win against the defence) */
  adj: Record<string, number>;
  log: LogEntry[];
  snaps: Record<string, ArenaSnap>;
  pending?: Pending;
  fights: number;
  seasonClaim?: { season: number; league: number };
  /** generated attacks on the defence still to come today (resolved once their time has passed) */
  incoming: { at: number; id: string; rating: number }[];
  /** tester link ?gift=arena: open whatever the tower floor */
  gift?: boolean;
  /** ลานประลองกลาดิเอเตอร์, the iso field's PvP form (game/isoArena.ts): its own rating, log and pending fight */
  iso?: IsoSave;
  /** งานประลองของราชา offline (game/tourney.ts): sign-ups, brackets, champions, hall of fame */
  tourney?: TourneySave;
  /** ศึกตะลุมบอน offline (game/brawl.ts): today's count, the pending brawl, the log */
  brawl?: BrawlSave;
  /** สนามโคลอสเซียม offline (game/colosseum.ts): today's count, the pending fight, the log */
  colosseum?: ColosseumSave;
}

/** FNV-1a over a snapshot (dedup key in `snaps`) */
function snapHash(s: ArenaSnap): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + str.length.toString(36);
}
function keep(a: ArenaSave, s: ArenaSnap): { h: string } {
  const h = snapHash(s);
  a.snaps[h] ??= s;
  return { h };
}
const resolve = (a: ArenaSave, r: SnapRef): ArenaSnap | undefined => ('h' in r ? a.snaps[r.h] : botSnap(r.bot, r.r));

/** the arena part of an offline save, created on first use */
export function arenaSave(p: Profile): ArenaSave {
  if (!p.arena) {
    p.arena = {
      name: arenaName(p.seed), renames: 0, rating: ARENA.rating.start, season: 0, best: 0, seasonFights: 0,
      day: 0, fightsToday: 0, chestClaimed: false, refreshes: 0, pairs: {}, week: 0, shop: {},
      opps: [], oppSeq: 0, adj: {}, log: [], snaps: {}, fights: 0, incoming: [],
    };
  }
  return p.arena;
}

// ------------------------------------------------------------------ standings (offline ladder)
const LADDERS = new Map<string, LadderBot[]>();
function ladderOf(p: Profile, season: number): LadderBot[] {
  const k = `${p.seed}|${season}`;
  let l = LADDERS.get(k);
  if (!l) { l = ladder(p.seed, season); LADDERS.set(k, l); if (LADDERS.size > 4) LADDERS.delete(LADDERS.keys().next().value!); }
  return l;
}
const botRating = (a: ArenaSave, b: LadderBot) => b.rating + (a.adj[b.id] ?? 0);
/** the player's rank among the generated ladder (ties go to the player) and the field size */
function standing(p: Profile, a: ArenaSave): { rank: number; total: number } {
  const l = ladderOf(p, a.season);
  return { rank: 1 + l.filter(b => botRating(a, b) > a.rating).length, total: l.length + 1 };
}
function botRank(p: Profile, a: ArenaSave, rating: number, id: string): number {
  const l = ladderOf(p, a.season);
  return 1 + l.filter(b => b.id !== id && botRating(a, b) > rating).length + (a.rating > rating ? 1 : 0);
}
const leagueNow = (p: Profile, a: ArenaSave) => leagueIx(a.rating, standing(p, a).rank);

// ------------------------------------------------------------------ calendar: day / week / season, pending, generated defences
/** bring the offline arena up to `now`: season and day roll-overs, ticket refill, an abandoned attack, generated attacks on the defence */
export function arenaNormalize(p: Profile, now: number): ArenaSave {
  const a = arenaSave(p);
  // nothing runs (no tickets, no calendar) until the arena opens: the first day starts then
  if (!arenaUnlocked(p)) return a;
  const season = seasonOf(now), day = arenaDay(now), week = arenaWeek(now);
  if (a.season !== season) {
    if (a.season && a.seasonFights >= ARENA.season.minFights) a.seasonClaim = { season: a.season, league: a.best };
    if (a.season) for (let s = a.season; s < season && s < a.season + 12; s++) a.rating = softReset(a.rating);
    a.season = season; a.seasonFights = 0; a.adj = {}; a.opps = []; a.incoming = [];
    a.best = leagueNow(p, a);
  }
  if (a.day !== day) {
    const days = a.day ? Math.max(1, day - a.day) : 1;
    const t = p.res.arenaTicket ?? 0;
    if (t < ARENA.tickets.cap) p.res.arenaTicket = Math.min(ARENA.tickets.cap, t + ARENA.tickets.daily * days);
    a.day = day; a.fightsToday = 0; a.chestClaimed = false; a.refreshes = 0; a.pairs = {}; a.opps = [];
    // today's generated attacks on the defence (offline only; missed days are not caught up)
    a.incoming = [];
    if (arenaUnlocked(p)) {
      const r = new Rng(seedState(`${p.seed}|arena-incoming|${day}`));
      for (let i = 0; i < ARENA.bots.defencesPerDay; i++) {
        const near = ladderOf(p, a.season).filter(b => Math.abs(botRating(a, b) - a.rating) <= 150);
        const b = near.length ? r.pick(near) : undefined;
        const at = dayStart(day) + Math.floor((0.15 + 0.8 * (i + r.next()) / ARENA.bots.defencesPerDay) * 864e5);
        a.incoming.push({ at, id: b?.id ?? `x:${season}:${day}:in${i}`, rating: b ? botRating(a, b) : a.rating + Math.round((r.next() - 0.5) * 200) });
      }
    }
  }
  if (a.week !== week) { a.week = week; a.shop = {}; }
  if (a.pending && now - a.pending.t > ARENA.pendingMin * 6e4) settle(p, a, a.pending, undefined, now);
  if (arenaUnlocked(p)) {
    for (const inc of a.incoming.filter(x => x.at <= now)) defend(p, a, inc);
    a.incoming = a.incoming.filter(x => x.at > now);
  }
  return a;
}

/** the defence as it stands: the frozen explicit one, else the strongest team now */
function defenceSnap(p: Profile, a: ArenaSave): ArenaSnap {
  if (a.defence && a.defSnap && a.snaps[a.defSnap]) return a.snaps[a.defSnap];
  const s = teamSnap(p, strongestSheet(p));
  return s;
}

/** a generated attack on the player's defence */
function defend(p: Profile, a: ArenaSave, inc: { at: number; id: string; rating: number }) {
  const def = defenceSnap(p, a);
  if (!def.m.length) return;
  const key = `${p.seed}|${inc.id}`;
  const att = botSnap(key, inc.rating);
  const seed = `${p.seed}|arena-def|${inc.at}`;
  const s = createPvp(att, def, seed);
  simulate(s, ARENA.fight.limit + 5);
  const attWon = s.result === 'win';
  const d = ratingDeltas(inc.rating, a.rating, attWon);
  const before = a.rating;
  a.rating = applyDelta(a.rating, d.def, true);
  if (inc.id.startsWith('bot:')) a.adj[inc.id] = (a.adj[inc.id] ?? 0) + d.att;
  const name = inc.id.startsWith('bot:') ? ladderOf(p, a.season).find(b => b.id === inc.id)?.name ?? arenaName(key) : arenaName(key);
  pushLog(a, {
    id: `d${inc.at}`, t: inc.at, kind: 'def', opp: { id: inc.id, name, rating: inc.rating, league: leagueIx(inc.rating, botRank(p, a, inc.rating, inc.id)) },
    won: !attWon, delta: a.rating - before, seed, att: { bot: key, r: inc.rating }, def: keep(a, def), key,
  });
  bumpBest(p, a);
}

function pushLog(a: ArenaSave, e: LogEntry) {
  a.log.unshift(e);
  a.log.sort((x, y) => y.t - x.t);
  const att = a.log.filter(x => x.kind === 'att').slice(0, ARENA.logKeep), def = a.log.filter(x => x.kind === 'def').slice(0, ARENA.logKeep);
  a.log = [...att, ...def].sort((x, y) => y.t - x.t);
  // drop stored snapshots nothing points at any more (the explicit defence and a pending attack stay)
  const used = new Set<string>();
  const mark = (r: SnapRef | undefined) => { if (r && 'h' in r) used.add(r.h); };
  for (const x of a.log) { mark(x.att); mark(x.def); }
  if (a.pending) { mark(a.pending.att); mark(a.pending.def); }
  if (a.defSnap) used.add(a.defSnap);
  for (const h of Object.keys(a.snaps)) if (!used.has(h)) delete a.snaps[h];
}

function bumpBest(p: Profile, a: ArenaSave) {
  a.best = Math.max(a.best, leagueNow(p, a));
}

// ------------------------------------------------------------------ the view
export function arenaView(p: Profile, now: number): ArenaView {
  const a = arenaSave(p);
  const st = standing(p, a);
  const def = defenceSnap(p, a);
  return {
    unlocked: arenaUnlocked(p), name: a.name, rating: a.rating, league: leagueIx(a.rating, st.rank), best: a.best, rank: st.rank, total: st.total,
    season: a.season, seasonEndsAt: seasonEnd(a.season), dayEndsAt: dayStart(a.day + 1),
    fightsToday: a.fightsToday, chestClaimed: a.chestClaimed, refreshesUsed: a.refreshes,
    defence: { set: !!a.defence, power: def.power, faces: snapFaces(def) },
    ...(a.seasonClaim ? { seasonClaim: { ...a.seasonClaim } } : {}),
    ...(a.pending ? { pending: matchOf(p, a, a.pending) } : {}),
    shop: { ...a.shop }, seasonFights: a.seasonFights,
  };
}
const withView = (p: Profile, now: number, r: ArenaRet): ArenaRet => ({ ...r, view: arenaView(p, now) });
const lockMsg = () => `อารีน่าเปิดเมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor}`;

/** the home view while the arena is still locked (both modes; nothing is created or granted) */
export function lockedArenaView(now: number): ArenaView {
  const season = seasonOf(now), day = arenaDay(now);
  return {
    unlocked: false, name: '', rating: ARENA.rating.start, league: 0, best: 0, rank: 0, total: 0, season, seasonEndsAt: seasonEnd(season), dayEndsAt: dayStart(day + 1),
    fightsToday: 0, chestClaimed: false, refreshesUsed: 0, defence: { set: false, power: 0, faces: [] }, shop: {}, seasonFights: 0,
  };
}

/** home screen (also rolls the day / season over) */
export function arenaHome(p: Profile, now: number): ArenaRet {
  if (!arenaUnlocked(p)) return { ok: true, view: lockedArenaView(now) };
  const a = arenaNormalize(p, now);
  // an automatic defence follows the roster: freeze today's strongest team for the log's replays
  if (!a.defence && arenaUnlocked(p)) a.defSnap = keep(a, teamSnap(p, strongestSheet(p))).h;
  return withView(p, now, { ok: true });
}

// ------------------------------------------------------------------ defence
export function arenaSetDefence(p: Profile, sheet: Sheet | null, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  if (!arenaUnlocked(p)) return no(lockMsg());
  if (sheet === null) { a.defence = undefined; a.defSnap = keep(a, teamSnap(p, strongestSheet(p))).h; return withView(p, now, { ok: true, msg: 'ใช้ทีมที่แข็งแกร่งที่สุดเป็นทีมป้องกันอัตโนมัติ' }); }
  const why = sheetBlock(p, sheet);
  if (why) return no(why);
  a.defence = sheet.slice(0, 5);
  a.defSnap = keep(a, teamSnap(p, a.defence)).h;
  return withView(p, now, { ok: true, msg: 'บันทึกทีมป้องกันแล้ว — ผู้ท้าจะเจอทีมนี้ตามที่เป็นตอนนี้' });
}

// ------------------------------------------------------------------ opponents
function oppCard(p: Profile, a: ArenaSave, o: OppRef): OppCard {
  const s = botSnap(o.key, o.rating);
  return {
    id: o.id, name: o.name, rating: o.rating, league: leagueIx(o.rating, botRank(p, a, o.rating, o.id)), power: s.power, faces: snapFaces(s), band: o.band,
    left: Math.max(0, ARENA.pairPerDay - (a.pairs[o.id] ?? 0)),
  };
}

function pickOpps(p: Profile, a: ArenaSave) {
  const r = new Rng(seedState(`${p.seed}|arena-opps|${a.day}|${a.oppSeq}`));
  const used = new Set<string>();
  const out: OppRef[] = [];
  for (const band of ['below', 'near', 'above'] as const) {
    const [lo, hi] = ARENA.bands[band];
    const pool = ladderOf(p, a.season).filter(b => !used.has(b.id) && (a.pairs[b.id] ?? 0) < ARENA.pairPerDay
      && botRating(a, b) >= a.rating + lo && botRating(a, b) <= a.rating + hi);
    const b = pool.length ? r.pick(pool) : undefined;
    if (b) { used.add(b.id); out.push({ id: b.id, name: b.name, rating: botRating(a, b), band, key: `${p.seed}|${b.id}` }); continue; }
    // nobody in the band: a fill-in at the band's middle
    const id = `x:${a.season}:${a.day}:${a.oppSeq}:${band}`;
    const rating = Math.max(0, a.rating + Math.round((lo + hi) / 2 + (r.next() - 0.5) * 30));
    out.push({ id, name: arenaName(`${p.seed}|${id}`), rating, band, key: `${p.seed}|${id}` });
  }
  a.opps = out;
  a.oppSeq++;
}

export function arenaOpponents(p: Profile, refresh: boolean, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  if (!arenaUnlocked(p)) return no(lockMsg());
  if (refresh) {
    const free = a.refreshes < ARENA.refresh.free;
    if (!free && p.res.gold < ARENA.refresh.gold) return no(`Gold ไม่พอ (ต้องใช้ ${ARENA.refresh.gold})`);
    if (!free) p.res.gold -= ARENA.refresh.gold;
    a.refreshes++;
    pickOpps(p, a);
  } else if (!a.opps.length) pickOpps(p, a);
  return withView(p, now, { ok: true, opps: a.opps.map(o => oppCard(p, a, o)) });
}

// ------------------------------------------------------------------ attack
function matchOf(p: Profile, a: ArenaSave, m: Pending): MatchInit {
  const att = resolve(a, m.att)!, def = resolve(a, m.def)!;
  return {
    id: m.id, seed: m.seed, att, def, you: 'att', ...(m.revenge ? { revenge: true } : {}),
    a: { id: 'me', name: a.name, rating: m.ratingA, league: leagueIx(m.ratingA), power: att.power },
    d: { id: m.opp.id, name: m.opp.name, rating: m.ratingD, league: leagueIx(m.ratingD, botRank(p, a, m.ratingD, m.opp.id)), power: def.power },
  };
}

/** start an attack on an offered opponent (or a revenge on a log record): spends one ticket now */
export function arenaStart(p: Profile, opp: string, sheet: Sheet, now: number, revenge?: string): ArenaRet {
  const a = arenaNormalize(p, now);
  if (!arenaUnlocked(p)) return no(lockMsg());
  if (p.run) return no('กำลังปีนหอคอยอยู่');
  if (a.pending) return no('มีการประลองที่ยังไม่จบ');
  if ((p.res.arenaTicket ?? 0) < 1) return no('ตั๋วอารีน่าหมด — ได้ใหม่ทุกวันเวลา 06:00');
  const why = sheetBlock(p, sheet);
  if (why) return no(why);
  let o: OppRef | undefined;
  if (revenge) {
    const e = a.log.find(x => x.id === revenge);
    if (!e || e.kind !== 'def' || e.won || e.revenged || !e.key) return no('แก้แค้นรายการนี้ไม่ได้');
    o = { id: e.opp.id, name: e.opp.name, rating: e.opp.id.startsWith('bot:') ? botRatingOf(p, a, e.opp.id) ?? e.opp.rating : e.opp.rating, band: 'near', key: e.key };
  } else {
    o = a.opps.find(x => x.id === opp);
    if (!o) return no('ไม่พบคู่ต่อสู้นี้ — รีเฟรชรายชื่อ');
    if ((a.pairs[o.id] ?? 0) >= ARENA.pairPerDay) return no(`ท้าคนเดิมได้วันละ ${ARENA.pairPerDay} ครั้ง`);
  }
  p.res.arenaTicket--;
  a.fights++;
  a.fightsToday++;
  a.seasonFights++;
  a.pending = {
    id: `m${a.fights}`, seed: `${p.seed}|arena|${a.fights}`, t: now,
    att: keep(a, teamSnap(p, sheet)), def: { bot: o.key, r: o.rating }, opp: o, ratingA: a.rating, ratingD: o.rating,
    ...(revenge ? { revenge } : {}),
  };
  return withView(p, now, { ok: true, match: matchOf(p, a, a.pending) });
}
const botRatingOf = (p: Profile, a: ArenaSave, id: string) => { const b = ladderOf(p, a.season).find(x => x.id === id); return b ? botRating(a, b) : undefined; };

/** settle a pending attack: `final` = the fight run to its end (undefined = abandoned: a loss) */
function settle(p: Profile, a: ArenaSave, m: Pending, final: BattleState | undefined, now: number): FightResult {
  const won = !!final && final.result === 'win';
  const d = ratingDeltas(m.ratingA, m.ratingD, won);
  const before = a.rating, lb = leagueNow(p, a);
  a.rating = applyDelta(a.rating, d.att);
  if (m.opp.id.startsWith('bot:')) a.adj[m.opp.id] = (a.adj[m.opp.id] ?? 0) + (applyDelta(m.ratingD, d.def, true) - m.ratingD);
  a.pairs[m.opp.id] = (a.pairs[m.opp.id] ?? 0) + 1;
  const reward = final ? fightReward(won, p.stats.highestFloor) : { arenaCoin: 0, gold: 0 };
  p.res.arenaCoin = (p.res.arenaCoin ?? 0) + reward.arenaCoin;
  p.res.gold += reward.gold;
  if (m.revenge) { const e = a.log.find(x => x.id === m.revenge); if (e) e.revenged = true; }
  a.pending = undefined;
  // the opponent's offered card shows its new rating
  const card = a.opps.find(x => x.id === m.opp.id);
  if (card && m.opp.id.startsWith('bot:')) card.rating = botRatingOf(p, a, m.opp.id) ?? card.rating;
  pushLog(a, { id: m.id, t: m.t, kind: 'att', opp: { id: m.opp.id, name: m.opp.name, rating: m.ratingD, league: leagueIx(m.ratingD) }, won, delta: a.rating - before, seed: m.seed,
    att: m.att, def: m.def, key: m.opp.key, ...(final ? {} : { abandoned: true }) });
  bumpBest(p, a);
  return {
    won, end: final?.pvp?.end ?? 'time', hpA: final?.pvp?.a ?? 0, hpB: final?.pvp?.b ?? 0,
    ...(final?.pvp?.by ? { by: final.pvp.by, da: final.pvp.da, db: final.pvp.db } : {}),
    before, after: a.rating, delta: a.rating - before, leagueBefore: lb, leagueAfter: leagueNow(p, a), reward,
    opp: { name: m.opp.name, delta: d.def },
  };
}

/** report the end of the pending attack: the fight is run again here from its snapshots and seed */
export function arenaFinish(p: Profile, id: string, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  const m = a.pending;
  if (!m || m.id !== id) return no('ไม่มีการประลองที่รอผลอยู่');
  const att = resolve(a, m.att), def = resolve(a, m.def);
  if (!att || !def) { a.pending = undefined; return no('ข้อมูลการประลองเสีย — ยกเลิกแล้ว'); }
  const s = createPvp(att, def, m.seed);
  simulate(s, ARENA.fight.limit + 5);
  const result = settle(p, a, m, s, now);
  return withView(p, now, { ok: true, result, msg: result.won ? 'ชนะการประลอง!' : 'แพ้การประลอง' });
}

// ------------------------------------------------------------------ chests, season, shop, name
export function arenaDaily(p: Profile, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  if (!arenaUnlocked(p)) return no(lockMsg());
  if (a.chestClaimed) return no('รับหีบประจำวันไปแล้ว');
  if (a.fightsToday < 1) return no('ประลองอย่างน้อย 1 ครั้งวันนี้ก่อน');
  const g = dailyReward(leagueNow(p, a), p.stats.highestFloor);
  p.res.arenaCoin += g.arenaCoin; p.res.gold += g.gold; p.res.ore += g.ore;
  a.chestClaimed = true;
  return withView(p, now, { ok: true, msg: `หีบประจำวัน: เหรียญอารีน่า ${g.arenaCoin}, ${g.gold} Gold, แร่ ${g.ore}`, got: { ...g } });
}

/** pay a season reward into a profile (both modes); returns what was given */
export function paySeason(p: Profile, league: number, key: string): Record<string, number | string[]> {
  const r = seasonReward(league);
  p.res.shards += r.shards; p.res.ore += r.ore;
  if (r.oreRare) p.res.oreRare += r.oreRare;
  if (r.oreStar) p.res.oreStar += r.oreStar;
  const fams: string[] = [];
  const rng = new Rng(seedState(`${key}|arena-season-stones`));
  for (let i = 0; i < (r.stones ?? 0); i++) { const f = seededFamily('', rng); addStones(p, f, 1); fams.push(f); }
  if (r.rarity) addRarityStones(p, r.rarity, 1);
  return { shards: r.shards, ore: r.ore, ...(r.oreRare ? { oreRare: r.oreRare } : {}), ...(r.oreStar ? { oreStar: r.oreStar } : {}), ...(fams.length ? { stones: fams } : {}), ...(r.rarity ? { rarity: r.rarity } : {}) };
}

export function arenaSeasonClaim(p: Profile, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  const c = a.seasonClaim;
  if (!c) return no('ไม่มีรางวัลฤดูกาลรอรับ');
  const got = paySeason(p, c.league, `${p.seed}|${c.season}`);
  a.seasonClaim = undefined;
  return withView(p, now, { ok: true, msg: `รับรางวัลฤดูกาลที่ ${c.season} แล้ว`, got });
}

/** buy from the arena shop (both modes; `bought` = this week's count of the item so far) */
export function shopBlock(p: Profile, id: string, bought: number, family?: string): string | undefined {
  const it = shopItem(id);
  if (!it) return 'ไม่มีสินค้านี้';
  if (bought >= it.week) return `สินค้านี้ซื้อได้สัปดาห์ละ ${it.week} ครั้ง`;
  if ((p.res.arenaCoin ?? 0) < it.price) return `เหรียญอารีน่าไม่พอ (ต้องใช้ ${it.price})`;
  if (it.stone && (!family || !isStoneFamily(family))) return 'เลือกตระกูลของหิน';
  return undefined;
}
export function payShop(p: Profile, id: string, family?: string): Record<string, number | string[]> {
  const it = shopItem(id)!;
  p.res.arenaCoin -= it.price;
  const res = p.res as unknown as Record<string, number>;
  for (const [k, v] of Object.entries(it.give)) res[k] = (res[k] ?? 0) + (v ?? 0);
  if (it.stone && family) { addStones(p, family, 1); return { stones: [family] }; }
  return { ...it.give } as Record<string, number>;
}
export function arenaShop(p: Profile, id: string, family: string | undefined, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  if (!arenaUnlocked(p)) return no(lockMsg());
  const why = shopBlock(p, id, a.shop[id as ShopId] ?? 0, family);
  if (why) return no(why);
  const got = payShop(p, id, family);
  a.shop[id as ShopId] = (a.shop[id as ShopId] ?? 0) + 1;
  const it = shopItem(id)!;
  return withView(p, now, { ok: true, msg: `ซื้อ ${it.stone && family ? stoneName(family) : it.th} แล้ว`, got });
}

/** a new generated display name (no typed names: nothing to moderate) */
export const RENAME_MAX = 5;
export function arenaRename(p: Profile, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  if (a.renames >= RENAME_MAX) return no(`เปลี่ยนชื่อได้ ${RENAME_MAX} ครั้ง`);
  a.renames++;
  a.name = arenaName(`${p.seed}|rename|${a.renames}`);
  return withView(p, now, { ok: true, msg: `ชื่อใหม่: ${a.name}` });
}

// ------------------------------------------------------------------ board, log, replay
export const BOARD_TOP = 50;
export function arenaBoard(p: Profile, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  const all = [...ladderOf(p, a.season).map(b => ({ id: b.id, name: b.name, rating: botRating(a, b), you: false })), { id: 'me', name: a.name, rating: a.rating, you: true }]
    .sort((x, y) => y.rating - x.rating || +y.you - +x.you || x.id.localeCompare(y.id));
  const rows: BoardRow[] = all.map((x, i) => ({ rank: i + 1, id: x.id, name: x.name, rating: x.rating, league: leagueIx(x.rating, i + 1), ...(x.you ? { you: true } : {}) }));
  return withView(p, now, { ok: true, board: rows.slice(0, BOARD_TOP), me: rows.find(x => x.you) });
}

export function arenaLog(p: Profile, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  const rows: LogRow[] = a.log.map(e => ({
    id: e.id, t: e.t, kind: e.kind, opp: { ...e.opp }, won: e.won, delta: e.delta, seed: e.seed,
    ...(e.kind === 'def' && !e.won && !e.revenged && e.key ? { canRevenge: true } : {}), ...(e.revenged ? { revenged: true } : {}),
  }));
  return withView(p, now, { ok: true, rows });
}

export function arenaReplay(p: Profile, id: string, now: number): ArenaRet {
  const a = arenaNormalize(p, now);
  const e = a.log.find(x => x.id === id);
  if (!e) return no('ไม่พบบันทึกนี้');
  if (e.abandoned) return no('การประลองนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
  const att = resolve(a, e.att), def = resolve(a, e.def);
  if (!att || !def) return no('ข้อมูลทีมของบันทึกนี้ไม่อยู่แล้ว');
  const me = { id: 'me', name: a.name, rating: a.rating, league: leagueIx(a.rating), power: 0 };
  const them = { id: e.opp.id, name: e.opp.name, rating: e.opp.rating, league: e.opp.league, power: 0 };
  const match: MatchInit = {
    id: e.id, seed: e.seed, att, def, replay: true, you: e.kind,
    a: e.kind === 'att' ? { ...me, power: att.power } : { ...them, power: att.power },
    d: e.kind === 'att' ? { ...them, power: def.power } : { ...me, power: def.power },
  };
  return { ok: true, match };
}

// ------------------------------------------------------------------ tester link ?gift=arena (remove before public launch)
export const GIFT_ARENA = { tickets: 10, coins: 600, knights: 5, level: 14, items: 2 };
/**
 * Opens the arena whatever the tower floor and gives tickets, coins and a small ready team (five knights of
 * rarity 2-3 at level 14, two pieces of gear each) so it can be tried at once on the offline site. Own seeded stream, never the
 * profile RNG. Returns what it added.
 */
export function giftArena(p: Profile): { knights: KnightRec[]; items: number } {
  const g = GIFT_ARENA;
  const a = arenaSave(p);
  a.gift = true;
  p.res.arenaTicket = (p.res.arenaTicket ?? 0) + g.tickets;
  p.res.arenaCoin = (p.res.arenaCoin ?? 0) + g.coins;
  const r = new Rng(seedState(`${p.seed}|gift-arena|${p.uid}`));
  const ks: KnightRec[] = [];
  for (let i = 0; i < g.knights; i++) {
    const k = toRec(p, rollKnight(r, r.pick(SUMMON_POOL), nextId(p, 'k'), 2 + (r.next() < 0.35 ? 1 : 0), g.level));
    p.roster.push(k);
    dexMark(p, k.classId, k.rarity);
    ks.push(k);
  }
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  // a few pieces for each knight, put on that knight at once (so the first knight does not take them all)
  const slots: Slot[] = ['armor', 'head', 'ring', 'boots'];
  let n = 0;
  for (const [ix, k] of ks.entries()) {
    for (let i = 0; i < g.items; i++) {
      p.items.push(rollItem(r, nextId(p, 'i'), 15, 'elite', slots[(ix + i) % slots.length], 2));
      n++;
    }
    autoEquip(p, k.uuid);
  }
  return { knights: ks, items: n };
}
