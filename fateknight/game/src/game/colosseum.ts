/**
 * สนามโคลอสเซียม, the save side (rules and numbers: core/colosseum.ts). The OFFLINE form: everything kept in
 * `p.arena.colosseum` (an online import drops it with the rest of the offline arena), the nine other gladiators all
 * generated bots at powers spread round the player's knight. No arena ticket: the entry fee is gold. Every function returns the
 * ColoRet shape the server's colosseum commands return (server/src/colosseum.ts), so ui/colosseumUi.ts does not care
 * which mode it runs in.
 *
 * Abandoned (a stale pending fight, ARENA.pendingMin): the fee is forfeited and nothing is paid (a refund would let a client
 * look at the outcome and walk away from a bad one), and the knight is hurt exactly as the real fight would have hurt it (the
 * fight is run from its snapshots and seed; abandoning a lost fight dodges nothing).
 */
import { ARENA, arenaDay, dayStart, type ArenaSnap } from '../core/arena';
import { COLO_ITEMS, COLO_TIERS, COLOSSEUM, botGladiator, coloBots, coloFee, coloInjured, coloResult, coloSimulate, createColosseum, bossOf, tierOf, type ColoLogRow, type ColoMatchInit, type ColoRet, type ColoView,
  type ColoResult, type GladiatorKind } from '../core/colosseum';
import { arenaNormalize, arenaSave, arenaUnlocked, teamSnap } from './arena';
import { applyInjuries, isoSheetBlock } from './isoArena';
import { knight, type Profile } from './profile';

type SnapRef = { h: string } | { bot: string; r: number };
export interface ColoGladiatorRef { name: string; kind: GladiatorKind; power: number; ref: SnapRef }
interface ColoPending { id: string; seed: string; t: number; fee: number; tier: number; gladiators: ColoGladiatorRef[] }
interface ColoEntry extends ColoLogRow { seed: string; gladiators: ColoGladiatorRef[] }
export interface ColosseumSave {
  day: number; fightsToday: number; fights: number;
  /** the highest tier this save may enter (1..5); surviving a tier opens the next */
  tierOpen?: number;
  pending?: ColoPending;
  log: ColoEntry[];
  snaps: Record<string, ArenaSnap>;
}

const no = (msg: string): ColoRet => ({ ok: false, msg });
export const coloLockMsg = () => `สนามโคลอสเซียมเปิดพร้อมอารีน่า เมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor}`;
export const coloLimitMsg = () => `วันนี้ลงสนามโคลอสเซียมครบ ${COLOSSEUM.perDay} ครั้งแล้ว — รอบใหม่เวลา 06:00`;

function snapHash(s: ArenaSnap): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + str.length.toString(36);
}
function keep(c: ColosseumSave, s: ArenaSnap): { h: string } { const h = snapHash(s); c.snaps[h] ??= s; return { h }; }
const resolve = (c: ColosseumSave, r: SnapRef): ArenaSnap | undefined => ('h' in r ? c.snaps[r.h] : botGladiator(r.bot, r.r).snap);

export function colosseumSave(p: Profile): ColosseumSave {
  const ar = arenaSave(p);
  ar.colosseum ??= { day: 0, fightsToday: 0, fights: 0, log: [], snaps: {} };
  return ar.colosseum;
}

function normalize(p: Profile, now: number): ColosseumSave {
  arenaNormalize(p, now);
  const c = colosseumSave(p);
  const day = arenaDay(now);
  if (c.day !== day) { c.day = day; c.fightsToday = 0; }
  if (c.pending && now - c.pending.t > ARENA.pendingMin * 6e4) abandon(p, c, c.pending);
  return c;
}

function matchOf(c: ColosseumSave, m: ColoPending, replay = false): ColoMatchInit | undefined {
  const gl = m.gladiators.map(g => ({ g, snap: resolve(c, g.ref) }));
  if (gl.some(x => !x.snap)) return undefined;
  return { id: m.id, seed: m.seed, gladiators: gl.map(({ g, snap }) => ({ name: g.name, kind: g.kind, power: g.power, snap: snap!, ...('r' in g.ref ? { rating: g.ref.r } : {}) })),
    tier: m.tier, ...(replay ? { replay: true } : {}) };
}

export function colosseumView(p: Profile, now: number): ColoView {
  const c = colosseumSave(p);
  const pm = c.pending && matchOf(c, c.pending);
  return { unlocked: arenaUnlocked(p), tierOpen: c.tierOpen ?? 1, name: arenaSave(p).name, fightsToday: c.fightsToday, dayEndsAt: dayStart((c.day || arenaDay(now)) + 1), ...(pm ? { pending: pm } : {}) };
}
const withView = (p: Profile, now: number, r: ColoRet): ColoRet => ({ ...r, view: colosseumView(p, now) });
export const lockedColoView = (now: number): ColoView => ({ unlocked: false, tierOpen: 1, name: '', fightsToday: 0, dayEndsAt: dayStart(arenaDay(now) + 1) });

export function colosseumHome(p: Profile, now: number): ColoRet {
  if (!arenaUnlocked(p)) return { ok: true, view: lockedColoView(now) };
  normalize(p, now);
  return withView(p, now, { ok: true });
}

/** why this entry may not start (shared by both modes; undefined = fine). `gold` is the fee the profile must hold */
export function colosseumBlock(p: Profile, o: { knight: unknown; pending: boolean; fightsToday: number; fee: number; tier?: number; tierOpen?: number }): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่';
  if (o.pending) return 'มีศึกในสนามโคลอสเซียมที่ยังไม่จบ';
  if (o.tier !== undefined && (!Number.isInteger(o.tier) || o.tier < 1 || o.tier > COLO_TIERS || o.tier > (o.tierOpen ?? 1))) return 'ยังไม่ได้ปลดล็อกด่านนี้ — รอดชีวิตจากด่านก่อนหน้าก่อน';
  if (o.fightsToday >= COLOSSEUM.perDay) return coloLimitMsg();
  if (typeof o.knight !== 'string' || !knight(p, o.knight)) return 'ไม่พบอัศวินที่เลือก';
  const why = isoSheetBlock(p, [o.knight, null, null, null, null]);
  if (why) return why;
  if (p.res.gold < o.fee) return `ทองไม่พอ — ค่าเข้า ${o.fee.toLocaleString()} ทอง`;
  return undefined;
}

export function colosseumStart(p: Profile, knightUuid: string, now: number, tierIn: unknown = 1): ColoRet {
  if (!arenaUnlocked(p)) return no(coloLockMsg());
  const c = normalize(p, now);
  const tier = typeof tierIn === 'number' ? tierIn : 1;
  const fee = coloFee(p.stats.highestFloor, tierOf(tier));
  const why = colosseumBlock(p, { knight: knightUuid, pending: !!c.pending, fightsToday: c.fightsToday, fee, tier, tierOpen: c.tierOpen ?? 1 });
  if (why) return no(why);
  const mine = teamSnap(p, [knightUuid, null, null, null, null]);
  const seed = `${p.seed}|colo|${c.fights + 1}`;
  const bots = coloBots(seed, mine.power, COLOSSEUM.size - 1, COLOSSEUM.size, i => `${p.seed}|colo|${c.fights + 1}|${i}`);
  p.res.gold -= fee;
  c.fights++; c.fightsToday++;
  c.pending = {
    id: `c${c.fights}`, seed, t: now, fee, tier,
    gladiators: [{ name: arenaSave(p).name, kind: 'you', power: mine.power, ref: keep(c, mine) },
      ...bots.map(x => ({ name: x.name, kind: 'bot' as const, power: x.snap.power, ref: { bot: x.key, r: x.rating } }))],
  };
  return withView(p, now, { ok: true, match: matchOf(c, c.pending)! });
}

/** a stale pending fight: the real fight is run from its snapshots and seed (as `colosseumFinish` runs it); only its injuries are used */
function abandon(p: Profile, c: ColosseumSave, m: ColoPending): void {
  const init = matchOf(c, m);
  let real: ReturnType<typeof createColosseum> | undefined;
  if (init) { real = createColosseum(init); coloSimulate(real, COLOSSEUM.fight.limit + 5); }
  settle(p, c, m, undefined, real);
}

/** settle the pending fight: `final` = the fight run to its end; undefined = abandoned (no reward, the fee is gone), with `real` = that fight's real end, whose injuries are applied */
function settle(p: Profile, c: ColosseumSave, m: ColoPending, final: ReturnType<typeof createColosseum> | undefined, real?: ReturnType<typeof createColosseum>): ColoResult | undefined {
  let result: ColoResult | undefined;
  let hurt = 0;
  if (final) {
    result = coloResult(matchOf(c, m)!, final, p.stats.highestFloor);
    p.res.arenaCoin = (p.res.arenaCoin ?? 0) + result.reward.arenaCoin;
    p.res.gold += result.reward.gold;
    for (const k of COLO_ITEMS) if (result.reward.items[k]) p.res[k] = (p.res[k] ?? 0) + result.reward.items[k]!;
    const mt = m.tier ?? 1;
    if (result.survived && mt < COLO_TIERS && (c.tierOpen ?? 1) < mt + 1) c.tierOpen = mt + 1;
    result.injured = applyInjuries(p, coloInjured(final));
  } else if (real) hurt = applyInjuries(p, coloInjured(real)).length;
  c.pending = undefined;
  c.log.unshift({ id: m.id, t: m.t, tier: m.tier, rank: result?.rows[0].rank ?? 0, score: result?.rows[0].score ?? 0, items: result?.reward.items ?? {}, survived: result?.survived ?? false, bossKilled: result?.bossKilled ?? false, survivors: result?.survivors ?? 0,
    coin: result?.reward.arenaCoin ?? 0, gold: result?.reward.gold ?? 0, fee: m.fee, injured: (result?.injured.length ?? hurt) > 0, boss: bossOf(m.seed, m.tier),
    seed: m.seed, gladiators: m.gladiators, ...(final ? {} : { abandoned: true }) });
  c.log = c.log.slice(0, COLOSSEUM.logKeep);
  const used = new Set<string>();
  for (const e of c.log) for (const g of e.gladiators) if ('h' in g.ref) used.add(g.ref.h);
  for (const h of Object.keys(c.snaps)) if (!used.has(h)) delete c.snaps[h];
  return result;
}

export function colosseumFinish(p: Profile, id: string, now: number): ColoRet {
  const c = normalize(p, now);
  const m = c.pending;
  if (!m || m.id !== id) return no('ไม่มีศึกในสนามโคลอสเซียมที่รอผลอยู่');
  const init = matchOf(c, m);
  if (!init) { c.pending = undefined; return no('ข้อมูลศึกเสีย — ยกเลิกแล้ว'); }
  const s = createColosseum(init);
  coloSimulate(s, COLOSSEUM.fight.limit + 5);
  const result = settle(p, c, m, s)!;
  return withView(p, now, { ok: true, result, msg: result.survived ? (result.bossKilled ? 'โค่นบอสแล้ว และคุณรอด!' : 'คุณรอดชีวิต!') : 'อัศวินล้มในสนาม — บาดเจ็บ ไม่ตายถาวร' });
}

export function colosseumLog(p: Profile, now: number): ColoRet {
  const c = normalize(p, now);
  return withView(p, now, { ok: true, rows: c.log.map(({ seed: _s, gladiators: _g, ...row }) => row) });
}

export function colosseumReplay(p: Profile, id: string, now: number): ColoRet {
  const c = normalize(p, now);
  const e = c.log.find(x => x.id === id);
  if (!e) return no('ไม่พบบันทึกนี้');
  if (e.abandoned) return no('ศึกนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
  const match = matchOf(c, { id: e.id, seed: e.seed, t: e.t, fee: e.fee, tier: e.tier ?? 1, gladiators: e.gladiators }, true);
  if (!match) return no('ข้อมูลของบันทึกนี้ไม่อยู่แล้ว');
  return { ok: true, match };
}
