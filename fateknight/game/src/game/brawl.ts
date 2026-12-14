/**
 * ศึกตะลุมบอน, the save side (rules and numbers: core/brawl.ts). The OFFLINE form: everything kept in `p.arena.brawl`
 * (so an online import drops it with the rest of the offline arena), the other teams generated at powers spread round
 * the player's team (core/brawl.ts botAtPower / brawlTargets), arena tickets shared with the other arena forms. Every
 * function returns the BrawlRet shape the server's brawl commands return (server/src/brawl.ts), so ui/brawlUi.ts does not
 * care which mode it runs in.
 *
 * A brawl writes the player's knights: one that went down is injured (never killed, game/isoArena.ts applyInjuries); an abandoned one injures the same knights as fighting it would.
 */
import { ARENA, arenaDay, arenaName, botSnap, dayStart, type ArenaSnap } from '../core/arena';
import { botAtPower, brawlInjured, brawlResult, brawlSizeOk, brawlTargets, createGrandMelee, GRAND_MELEE, type BrawlKind, type BrawlLogRow,
  type BrawlMatchInit, type BrawlResult, type BrawlRet, type BrawlView } from '../core/brawl';
import { fieldSimulate } from '../core/field/field';
import { Rng, seedState } from '../core/rng';
import { arenaNormalize, arenaSave, arenaUnlocked, teamSnap, type Sheet } from './arena';
import { applyInjuries, isoSheetBlock } from './isoArena';
import type { Profile } from './profile';

/** a team as kept: a stored snapshot (by hash) or a generated team (key + rating) */
type SnapRef = { h: string } | { bot: string; r: number };
export interface BrawlTeamRef { name: string; kind: BrawlKind; power: number; ref: SnapRef }
interface BrawlPending { id: string; seed: string; t: number; teams: BrawlTeamRef[] }
interface BrawlEntry extends BrawlLogRow { seed: string; teams: BrawlTeamRef[] }
export interface BrawlSave {
  day: number; fightsToday: number; fights: number;
  pending?: BrawlPending;
  log: BrawlEntry[];
  snaps: Record<string, ArenaSnap>;
}

const no = (msg: string): BrawlRet => ({ ok: false, msg });
export const brawlLockMsg = () => `ศึกตะลุมบอนเปิดพร้อมอารีน่า เมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor}`;
export const brawlLimitMsg = () => `วันนี้ลงศึกตะลุมบอนครบ ${GRAND_MELEE.perDay} ครั้งแล้ว — รอบใหม่เวลา 06:00`;

// ------------------------------------------------------------------ the save
function snapHash(s: ArenaSnap): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + str.length.toString(36);
}
function keep(b: BrawlSave, s: ArenaSnap): { h: string } { const h = snapHash(s); b.snaps[h] ??= s; return { h }; }
const resolve = (b: BrawlSave, r: SnapRef): ArenaSnap | undefined => ('h' in r ? b.snaps[r.h] : botSnap(r.bot, r.r));

export function brawlSave(p: Profile): BrawlSave {
  const ar = arenaSave(p);
  ar.brawl ??= { day: 0, fightsToday: 0, fights: 0, log: [], snaps: {} };
  return ar.brawl;
}

/** bring the form up to `now`: the lane arena's own roll-over first (tickets), then this one's day */
function normalize(p: Profile, now: number): BrawlSave {
  arenaNormalize(p, now);
  const b = brawlSave(p);
  const day = arenaDay(now);
  if (b.day !== day) { b.day = day; b.fightsToday = 0; }
  if (b.pending && now - b.pending.t > ARENA.pendingMin * 6e4) abandon(p, b, b.pending);
  return b;
}

function matchOf(b: BrawlSave, m: BrawlPending, replay = false): BrawlMatchInit | undefined {
  const teams = m.teams.map(t => ({ t, snap: resolve(b, t.ref) }));
  if (teams.some(x => !x.snap)) return undefined;
  return { id: m.id, seed: m.seed, teams: teams.map(({ t, snap }) => ({ name: t.name, kind: t.kind, power: t.power, snap: snap!, ...('r' in t.ref ? { rating: t.ref.r } : {}) })),
    ...(replay ? { replay: true } : {}) };
}

export function brawlView(p: Profile, now: number): BrawlView {
  const b = brawlSave(p);
  const pm = b.pending && matchOf(b, b.pending);
  return { unlocked: arenaUnlocked(p), name: arenaSave(p).name, fightsToday: b.fightsToday, dayEndsAt: dayStart((b.day || arenaDay(now)) + 1), ...(pm ? { pending: pm } : {}) };
}
const withView = (p: Profile, now: number, r: BrawlRet): BrawlRet => ({ ...r, view: brawlView(p, now) });

/** the home view while the arena is still locked (both modes; nothing is created) */
export const lockedBrawlView = (now: number): BrawlView => ({ unlocked: false, name: '', fightsToday: 0, dayEndsAt: dayStart(arenaDay(now) + 1) });

export function brawlHome(p: Profile, now: number): BrawlRet {
  if (!arenaUnlocked(p)) return { ok: true, view: lockedBrawlView(now) };
  normalize(p, now);
  return withView(p, now, { ok: true });
}

/** why this brawl may not start (shared by both modes; undefined = fine) */
export function brawlBlock(p: Profile, o: { sheet: Sheet; n: unknown; pending: boolean; fightsToday: number }): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่';
  if (o.pending) return 'มีศึกตะลุมบอนที่ยังไม่จบ';
  if (!brawlSizeOk(o.n)) return `จำนวนทีมต้องเป็น ${GRAND_MELEE.sizes.join(' / ')}`;
  if (o.fightsToday >= GRAND_MELEE.perDay) return brawlLimitMsg();
  if ((p.res.arenaTicket ?? 0) < 1) return 'ตั๋วอารีน่าหมด — ได้ใหม่ทุกวันเวลา 06:00';
  return isoSheetBlock(p, o.sheet);
}

/** the generated teams of an offline brawl: n-1 at powers spread round `power`, in an order drawn from `seed` */
export function brawlBots(seed: string, power: number, n: number, keyOf: (i: number) => string): { key: string; rating: number; snap: ArenaSnap; name: string }[] {
  const r = new Rng(seedState(seed + '|order'));
  const order = Array.from({ length: n - 1 }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return brawlTargets(power, n, order).map((target, i) => {
    const key = keyOf(i);
    const { rating, snap } = botAtPower(key, target);
    return { key, rating, snap, name: arenaName(key) };
  });
}

// ------------------------------------------------------------------ a brawl
export function brawlStart(p: Profile, sheet: Sheet, n: number, now: number): BrawlRet {
  if (!arenaUnlocked(p)) return no(brawlLockMsg());
  const b = normalize(p, now);
  const why = brawlBlock(p, { sheet, n, pending: !!b.pending, fightsToday: b.fightsToday });
  if (why) return no(why);
  const mine = teamSnap(p, sheet);
  const seed = `${p.seed}|brawl|${b.fights + 1}`;
  const bots = brawlBots(seed, mine.power, n, i => `${p.seed}|brawl|${b.fights + 1}|${i}`);
  p.res.arenaTicket--;
  b.fights++; b.fightsToday++;
  b.pending = {
    id: `g${b.fights}`, seed, t: now,
    teams: [{ name: arenaSave(p).name, kind: 'you', power: mine.power, ref: keep(b, mine) },
      ...bots.map(x => ({ name: x.name, kind: 'bot' as const, power: x.snap.power, ref: { bot: x.key, r: x.rating } }))],
  };
  return withView(p, now, { ok: true, match: matchOf(b, b.pending)! });
}

/**
 * A pending brawl left past ARENA.pendingMin is settled as abandoned: last place, no reward, but the knights the real fight
 * would have hurt ARE hurt (so abandoning a brawl the player saw coming as a loss dodges nothing). The real fight is run
 * from its snapshots and seed, the same as `brawlFinish` runs it; only its injury list is used.
 */
function abandon(p: Profile, b: BrawlSave, m: BrawlPending): void {
  const init = matchOf(b, m);
  let real: ReturnType<typeof createGrandMelee> | undefined;
  if (init) { real = createGrandMelee(init); fieldSimulate(real, GRAND_MELEE.fight.limit + 5); }
  settle(p, b, m, undefined, real);
}

/** settle the pending brawl: `final` = run to its end; undefined = abandoned (last place, no reward), with `real` = that brawl's real end, whose injuries are applied */
function settle(p: Profile, b: BrawlSave, m: BrawlPending, final: ReturnType<typeof createGrandMelee> | undefined, real?: ReturnType<typeof createGrandMelee>): BrawlResult | undefined {
  let result: BrawlResult | undefined;
  let hurt = 0;
  if (final) {
    result = brawlResult(m, final, p.stats.highestFloor);
    p.res.arenaCoin = (p.res.arenaCoin ?? 0) + result.reward.arenaCoin;
    p.res.gold += result.reward.gold;
    result.injured = applyInjuries(p, brawlInjured(final));
  } else if (real) hurt = applyInjuries(p, brawlInjured(real)).length;
  b.pending = undefined;
  b.log.unshift({ id: m.id, t: m.t, n: m.teams.length, place: result?.place ?? m.teams.length, coin: result?.reward.arenaCoin ?? 0, gold: result?.reward.gold ?? 0,
    injured: result?.injured.length ?? hurt, winner: result ? result.table[0].name : '', seed: m.seed, teams: m.teams, ...(final ? {} : { abandoned: true }) });
  b.log = b.log.slice(0, GRAND_MELEE.logKeep);
  const used = new Set<string>();
  for (const e of b.log) for (const t of e.teams) if ('h' in t.ref) used.add(t.ref.h);
  for (const h of Object.keys(b.snaps)) if (!used.has(h)) delete b.snaps[h];
  return result;
}

/** report the end of the pending brawl: it is run again here from its snapshots and seed */
export function brawlFinish(p: Profile, id: string, now: number): BrawlRet {
  const b = normalize(p, now);
  const m = b.pending;
  if (!m || m.id !== id) return no('ไม่มีศึกตะลุมบอนที่รอผลอยู่');
  const init = matchOf(b, m);
  if (!init) { b.pending = undefined; return no('ข้อมูลศึกเสีย — ยกเลิกแล้ว'); }
  const s = createGrandMelee(init);
  fieldSimulate(s, GRAND_MELEE.fight.limit + 5);
  const result = settle(p, b, m, s)!;
  return withView(p, now, { ok: true, result, msg: result.place === 1 ? 'ชนะศึกตะลุมบอน!' : `จบอันดับ ${result.place} จาก ${result.n}` });
}

export function brawlLog(p: Profile, now: number): BrawlRet {
  const b = normalize(p, now);
  return withView(p, now, { ok: true, rows: b.log.map(e => ({ id: e.id, t: e.t, n: e.n, place: e.place, coin: e.coin, gold: e.gold, injured: e.injured, winner: e.winner, ...(e.abandoned ? { abandoned: true } : {}) })) });
}

export function brawlReplay(p: Profile, id: string, now: number): BrawlRet {
  const b = normalize(p, now);
  const e = b.log.find(x => x.id === id);
  if (!e) return no('ไม่พบบันทึกนี้');
  if (e.abandoned) return no('ศึกนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
  const match = matchOf(b, { id: e.id, seed: e.seed, t: e.t, teams: e.teams }, true);
  if (!match) return no('ข้อมูลทีมของบันทึกนี้ไม่อยู่แล้ว');
  return { ok: true, match };
}
