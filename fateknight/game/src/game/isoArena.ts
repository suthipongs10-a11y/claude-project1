/**
 * ลานประลองกลาดิเอเตอร์, the save side (rules and numbers: core/isoPvp.ts). The OFFLINE form: everything kept in
 * `p.arena.iso` (so an online import drops it with the rest of the offline arena), opponents from the same generated
 * ladder and generated teams as the lane arena (game/arena.ts), tickets shared with it. Every function returns the
 * IsoRet shape the server's iso commands return (server/src/isoArena.ts), so ui/isoArenaUi.ts does not care which
 * mode it runs in.
 *
 * Unlike the lane arena a fight here writes the attacker's knights: one that went down is injured (never killed),
 * and the wager (arena coins) is taken at the start and paid back doubled on a win. A fight abandoned (never reported) is a
 * lost one in every way, injuries included: it is run from its snapshots and seed and the knights it would have hurt are hurt.
 */
import { applyDelta, ARENA, arenaDay, arenaName, botSnap, dayStart, ladder, leagueIx, ratingDeltas, seasonEnd, seasonOf, snapFaces, softReset, type ArenaSnap, type LadderBot, type OppCard } from '../core/arena';
import { fieldSimulate } from '../core/field/field';
import { attackerFallen, createIsoPvp, isoReward, ISO_PVP, stakeBlock, stakePayout, wagerCap, type IsoFightResult, type IsoLogRow, type IsoMatchInit, type IsoRet, type IsoView } from '../core/isoPvp';
import { Rng, seedState } from '../core/rng';
import type { BattleState } from '../core/battle';
import { arenaNormalize, arenaSave, arenaUnlocked, sheetBlock, teamSnap, type Sheet } from './arena';
import { knight, type Profile } from './profile';

/** a team as kept: a stored snapshot (by hash) or a generated team (key + rating) */
type SnapRef = { h: string } | { bot: string; r: number };
interface OppRef { id: string; name: string; rating: number; band: 'below' | 'near' | 'above'; key: string }
interface IsoPending { id: string; seed: string; t: number; att: SnapRef; def: SnapRef; opp: OppRef; ratingA: number; ratingD: number; stake: number }
interface IsoEntry extends IsoLogRow { seed: string; att: SnapRef; def: SnapRef; oppSnapKey: string }
export interface IsoSave {
  rating: number; season: number; best: number;
  day: number; fightsToday: number; wagersToday: number;
  pairs: Record<string, number>;
  opps: OppRef[]; oppSeq: number;
  pending?: IsoPending;
  log: IsoEntry[];
  snaps: Record<string, ArenaSnap>;
  fights: number;
}

const no = (msg: string): IsoRet => ({ ok: false, msg });
const lockMsg = () => `ลานประลองเปิดพร้อมอารีน่า เมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor}`;

/** a knight may fight here only healthy: an injury from an earlier fight must be treated first */
export function isoSheetBlock(p: Profile, sheet: Sheet): string | undefined {
  const why = sheetBlock(p, sheet);
  if (why) return why;
  for (const u of sheet) {
    const k = u ? knight(p, u) : undefined;
    if (k && k.life !== 'healthy') return `${k.name} บาดเจ็บอยู่ — รักษาที่ค่ายก่อนลงลานประลอง`;
  }
  return undefined;
}

/** knights that went down: injured (a knight already worse off stays as it is). Returns who */
export function applyInjuries(p: Profile, uuids: string[]): { uuid: string; name: string }[] {
  const out: { uuid: string; name: string }[] = [];
  for (const u of uuids) {
    const k = knight(p, u);
    if (!k) continue;
    if (k.life === 'healthy') k.life = 'injured';
    out.push({ uuid: k.uuid, name: k.name });
  }
  return out;
}

// ------------------------------------------------------------------ the save
function snapHash(s: ArenaSnap): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + str.length.toString(36);
}
function keep(a: IsoSave, s: ArenaSnap): { h: string } { const h = snapHash(s); a.snaps[h] ??= s; return { h }; }
const resolve = (a: IsoSave, r: SnapRef): ArenaSnap | undefined => ('h' in r ? a.snaps[r.h] : botSnap(r.bot, r.r));

export function isoSave(p: Profile): IsoSave {
  const ar = arenaSave(p);
  ar.iso ??= { rating: ARENA.rating.start, season: 0, best: 0, day: 0, fightsToday: 0, wagersToday: 0, pairs: {}, opps: [], oppSeq: 0, log: [], snaps: {}, fights: 0 };
  return ar.iso;
}

const LADDERS = new Map<string, LadderBot[]>();
function ladderOf(p: Profile, season: number): LadderBot[] {
  const k = `${p.seed}|${season}`;
  let l = LADDERS.get(k);
  if (!l) { l = ladder(p.seed, season); LADDERS.set(k, l); if (LADDERS.size > 4) LADDERS.delete(LADDERS.keys().next().value!); }
  return l;
}
function standing(p: Profile, a: IsoSave) {
  const l = ladderOf(p, a.season);
  return { rank: 1 + l.filter(b => b.rating > a.rating).length, total: l.length + 1 };
}
const leagueNow = (p: Profile, a: IsoSave) => leagueIx(a.rating, standing(p, a).rank);

/** bring the form up to `now`: the lane arena's own roll-over first (tickets), then this one's season and day */
function normalize(p: Profile, now: number): IsoSave {
  arenaNormalize(p, now);
  const a = isoSave(p);
  const season = seasonOf(now), day = arenaDay(now);
  if (a.season !== season) {
    if (a.season) for (let s = a.season; s < season && s < a.season + 12; s++) a.rating = softReset(a.rating);
    a.season = season; a.opps = [];
    a.best = leagueNow(p, a);
  }
  if (a.day !== day) { a.day = day; a.fightsToday = 0; a.wagersToday = 0; a.pairs = {}; a.opps = []; }
  if (a.pending && now - a.pending.t > ARENA.pendingMin * 6e4) abandon(p, a, a.pending);
  return a;
}

function capOf(p: Profile, a: IsoSave): number {
  return wagerCap({ league: leagueNow(p, a), highestFloor: p.stats.highestFloor, coins: p.res.arenaCoin ?? 0, wagersToday: a.wagersToday });
}

function matchOf(p: Profile, a: IsoSave, m: IsoPending): IsoMatchInit {
  const att = resolve(a, m.att)!, def = resolve(a, m.def)!;
  return {
    id: m.id, seed: m.seed, att, def, you: 'att', stake: m.stake,
    a: { id: 'me', name: arenaSave(p).name, rating: m.ratingA, league: leagueIx(m.ratingA), power: att.power },
    d: { id: m.opp.id, name: m.opp.name, rating: m.ratingD, league: leagueIx(m.ratingD), power: def.power },
  };
}

export function isoView(p: Profile, now: number): IsoView {
  const a = isoSave(p);
  const st = standing(p, a);
  return {
    unlocked: arenaUnlocked(p), name: arenaSave(p).name, rating: a.rating, league: leagueIx(a.rating, st.rank), best: a.best, rank: st.rank, total: st.total,
    season: a.season || seasonOf(now), seasonEndsAt: seasonEnd(a.season || seasonOf(now)), dayEndsAt: dayStart((a.day || arenaDay(now)) + 1),
    fightsToday: a.fightsToday, wagersToday: a.wagersToday, wagerCap: capOf(p, a),
    ...(a.pending ? { pending: matchOf(p, a, a.pending) } : {}),
  };
}
const withView = (p: Profile, now: number, r: IsoRet): IsoRet => ({ ...r, view: isoView(p, now) });

/** the home view while the arena is still locked (both modes; nothing is created) */
export function lockedIsoView(now: number): IsoView {
  const season = seasonOf(now), day = arenaDay(now);
  return { unlocked: false, name: '', rating: ARENA.rating.start, league: 0, best: 0, rank: 0, total: 0, season, seasonEndsAt: seasonEnd(season), dayEndsAt: dayStart(day + 1),
    fightsToday: 0, wagersToday: 0, wagerCap: 0 };
}

export function isoHome(p: Profile, now: number): IsoRet {
  if (!arenaUnlocked(p)) return { ok: true, view: lockedIsoView(now) };
  normalize(p, now);
  return withView(p, now, { ok: true });
}

// ------------------------------------------------------------------ opponents (the lane arena's generated ladder, by this form's rating)
function oppCard(p: Profile, a: IsoSave, o: OppRef): OppCard {
  const s = botSnap(o.key, o.rating);
  return { id: o.id, name: o.name, rating: o.rating, league: leagueIx(o.rating), power: s.power, faces: snapFaces(s), band: o.band, left: Math.max(0, ARENA.pairPerDay - (a.pairs[o.id] ?? 0)) };
}
function pickOpps(p: Profile, a: IsoSave) {
  const r = new Rng(seedState(`${p.seed}|iso-opps|${a.day}|${a.oppSeq}`));
  const used = new Set<string>();
  const out: OppRef[] = [];
  for (const band of ['below', 'near', 'above'] as const) {
    const [lo, hi] = ARENA.bands[band];
    const pool = ladderOf(p, a.season).filter(b => !used.has(b.id) && (a.pairs[b.id] ?? 0) < ARENA.pairPerDay && b.rating >= a.rating + lo && b.rating <= a.rating + hi);
    const b = pool.length ? r.pick(pool) : undefined;
    if (b) { used.add(b.id); out.push({ id: b.id, name: b.name, rating: b.rating, band, key: `${p.seed}|${b.id}` }); continue; }
    const id = `x:${a.season}:${a.day}:${a.oppSeq}:${band}`;
    const rating = Math.max(0, a.rating + Math.round((lo + hi) / 2 + (r.next() - 0.5) * 30));
    out.push({ id, name: arenaName(`${p.seed}|${id}`), rating, band, key: `${p.seed}|iso|${id}` });
  }
  a.opps = out;
  a.oppSeq++;
}

export function isoOpponents(p: Profile, refresh: boolean, now: number): IsoRet {
  if (!arenaUnlocked(p)) return no(lockMsg());
  const a = normalize(p, now);
  if (refresh && a.opps.length) {
    // a new list is never free here: free lists would let a script draw until the weakest opponents come up
    if (p.res.gold < ARENA.refresh.gold) return no(`Gold ไม่พอ (ต้องใช้ ${ARENA.refresh.gold})`);
    p.res.gold -= ARENA.refresh.gold;
  }
  if (refresh || !a.opps.length) pickOpps(p, a);
  return withView(p, now, { ok: true, opps: a.opps.map(o => oppCard(p, a, o)) });
}

// ------------------------------------------------------------------ a fight
export function isoStart(p: Profile, opp: string, sheet: Sheet, stake: number, now: number): IsoRet {
  if (!arenaUnlocked(p)) return no(lockMsg());
  const a = normalize(p, now);
  if (p.run) return no('กำลังปีนหอคอยอยู่');
  if (a.pending) return no('มีการประลองที่ยังไม่จบ');
  if ((p.res.arenaTicket ?? 0) < 1) return no('ตั๋วอารีน่าหมด — ได้ใหม่ทุกวันเวลา 06:00');
  const why = isoSheetBlock(p, sheet);
  if (why) return no(why);
  const o = a.opps.find(x => x.id === opp);
  if (!o) return no('ไม่พบคู่ต่อสู้นี้ — รีเฟรชรายชื่อ');
  if ((a.pairs[o.id] ?? 0) >= ARENA.pairPerDay) return no(`ท้าคนเดิมได้วันละ ${ARENA.pairPerDay} ครั้ง`);
  const bad = stakeBlock(stake, capOf(p, a));
  if (bad) return no(bad);
  p.res.arenaTicket--;
  if (stake > 0) { p.res.arenaCoin -= stake; a.wagersToday++; }
  a.fights++; a.fightsToday++;
  a.pending = {
    id: `i${a.fights}`, seed: `${p.seed}|iso|${a.fights}`, t: now, att: keep(a, teamSnap(p, sheet)), def: { bot: o.key, r: o.rating },
    opp: o, ratingA: a.rating, ratingD: o.rating, stake: stake || 0,
  };
  return withView(p, now, { ok: true, match: matchOf(p, a, a.pending) });
}

/** a stale pending fight: the real fight is run from its snapshots and seed (as `isoFinish` runs it); a win there still counts as a loss, only its injuries are used */
function abandon(p: Profile, a: IsoSave, m: IsoPending): void {
  const att = resolve(a, m.att), def = resolve(a, m.def);
  let real: BattleState | undefined;
  if (att && def) { const s = createIsoPvp(att, def, m.seed); fieldSimulate(s, ISO_PVP.fight.limit + 5); real = s; }
  settle(p, a, m, undefined, real);
}

/** settle the pending fight: `final` = run to its end; undefined = abandoned (a loss, the stake lost), with `real` = that fight's real end, whose injuries are applied */
function settle(p: Profile, a: IsoSave, m: IsoPending, final: BattleState | undefined, real?: BattleState): IsoFightResult {
  const won = !!final && final.result === 'win';
  const d = ratingDeltas(m.ratingA, m.ratingD, won);
  const before = a.rating, lb = leagueNow(p, a);
  a.rating = applyDelta(a.rating, d.att);
  a.pairs[m.opp.id] = (a.pairs[m.opp.id] ?? 0) + 1;
  const reward = final ? isoReward(won, p.stats.highestFloor) : { arenaCoin: 0, gold: 0 };
  const payout = stakePayout(m.stake, won);
  p.res.arenaCoin = (p.res.arenaCoin ?? 0) + reward.arenaCoin + payout;
  p.res.gold += reward.gold;
  const injured = final || real ? applyInjuries(p, attackerFallen((final ?? real)!)) : [];
  a.pending = undefined;
  a.best = Math.max(a.best, leagueNow(p, a));
  a.log.unshift({ id: m.id, t: m.t, opp: { id: m.opp.id, name: m.opp.name, rating: m.ratingD, league: leagueIx(m.ratingD) }, won, delta: a.rating - before,
    stake: m.stake, injured: injured.length, seed: m.seed, att: m.att, def: m.def, oppSnapKey: m.opp.key, ...(final ? {} : { abandoned: true }) });
  a.log = a.log.slice(0, ISO_PVP.logKeep);
  const used = new Set<string>();
  for (const e of a.log) for (const r of [e.att, e.def]) if ('h' in r) used.add(r.h);
  for (const h of Object.keys(a.snaps)) if (!used.has(h)) delete a.snaps[h];
  return {
    won, end: final?.pvp?.end ?? 'time', hpA: final?.pvp?.a ?? 0, hpB: final?.pvp?.b ?? 0,
    ...(final?.pvp?.by ? { by: final.pvp.by, da: final.pvp.da, db: final.pvp.db } : {}),
    before, after: a.rating, delta: a.rating - before, leagueBefore: lb, leagueAfter: leagueNow(p, a), reward,
    opp: { name: m.opp.name, delta: d.def }, stake: m.stake, payout, injured,
  };
}

/** report the end of the pending fight: it is run again here from its snapshots and seed */
export function isoFinish(p: Profile, id: string, now: number): IsoRet {
  const a = normalize(p, now);
  const m = a.pending;
  if (!m || m.id !== id) return no('ไม่มีการประลองที่รอผลอยู่');
  const att = resolve(a, m.att), def = resolve(a, m.def);
  if (!att || !def) { a.pending = undefined; return no('ข้อมูลการประลองเสีย — ยกเลิกแล้ว'); }
  const s = createIsoPvp(att, def, m.seed);
  fieldSimulate(s, ISO_PVP.fight.limit + 5);
  const result = settle(p, a, m, s);
  return withView(p, now, { ok: true, result, msg: result.won ? 'ชนะการประลอง!' : 'แพ้การประลอง' });
}

export function isoLog(p: Profile, now: number): IsoRet {
  const a = normalize(p, now);
  return withView(p, now, { ok: true, rows: a.log.map(e => ({ id: e.id, t: e.t, opp: { ...e.opp }, won: e.won, delta: e.delta, stake: e.stake, injured: e.injured, ...(e.abandoned ? { abandoned: true } : {}) })) });
}

export function isoReplay(p: Profile, id: string, now: number): IsoRet {
  const a = normalize(p, now);
  const e = a.log.find(x => x.id === id);
  if (!e) return no('ไม่พบบันทึกนี้');
  if (e.abandoned) return no('การประลองนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
  const att = resolve(a, e.att), def = resolve(a, e.def);
  if (!att || !def) return no('ข้อมูลทีมของบันทึกนี้ไม่อยู่แล้ว');
  return { ok: true, match: {
    id: e.id, seed: e.seed, att, def, replay: true, you: 'att', stake: e.stake,
    a: { id: 'me', name: arenaSave(p).name, rating: a.rating, league: leagueIx(a.rating), power: att.power },
    d: { id: e.opp.id, name: e.opp.name, rating: e.opp.rating, league: e.opp.league, power: def.power },
  } };
}
