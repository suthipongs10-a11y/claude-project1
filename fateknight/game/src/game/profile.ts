/**
 * The player's persistent save (GDD ch.17-19, 22): Citadel resources, roster, stash, graveyard,
 * recovery caches and research. Every operation validates, mutates and returns a result message;
 * the UI saves after each call. No real-time timers anywhere (GDD ch.18).
 */
import type { SweepSave } from './sweep';
import { farmClean, type FarmSave } from './farm';
import { loginClean, type LoginSave } from './login';
import { passClean, type PassSave } from './pass';
import { isPickRarity, normalizePickStones, pickFamilyOk, pickStoneName, pickStonePull, pickStonesOf, spendPickStone } from './pickStones';
import { applySynergies } from '../core/synergy';
import { emptyBonus, type Bonus, type BattleState, type GearFx, type PartyMember } from '../core/battle';
import { applyAwakening } from '../core/awakening';
import { applyCrest, crestLevel, familyOf } from '../core/trials';
import { CLASSES } from '../core/data';
import { canLearn, FATE_BY_ID, fateSpent, respecCost } from '../core/fate';
import {
  addItemBonus, canEquip, CLASS_WEAPON, fillAffixes, FUSE_GOLD, FUSE_ORE, itemScore, itemValue, PLUS_CAP, QUALITY_MAX, QUALITY_TH,
  rollItem, rollPower, SLOTS, addSetBonus, affixTarget, type Item, type Quality, type Slot,
} from '../core/items';
import { heroName, rollKnight, type KnightInstance } from '../core/knight';
import { charmUseful, failedLevel, REFINE, REFINE_ORE_TH, refineCost, refineStep, type RefineFail, type RefineOre } from '../core/refine';
import {
  CRYSTAL_EXP, emptyCareer, grantExp, LEVEL_CAP, MENTOR_GAP, RESEARCH, SUMMON_COST, summonOne, trainGold,
  type Career, type Pity, type SummonResult,
} from '../core/meta';
import { Rng, seedState, type RngState } from '../core/rng';
import { campCap, campExtraOf, normalizeCamp } from './camp';
export { addCampSlots, grantCampFull, campCap, campExtraOf, campPassActive, campSplit, normalizeCamp } from './camp';
import { hasTree, picksOf, resetCost, SKILL_COST, SKILL_LV_MAX, trackOf, type Branch, type Node, type TrackKey } from '../core/skilltree';
import type { RunState } from './tower';
import type { QuestSave } from './quests';
import type { ArenaSave } from './arena';
import { familyPool, isStoneFamily, retroStones, stoneName, stonesOf } from './stones';
import { clampBound, type Bound } from './bound';
import { isRarityStone, normalizeRarityStones, rarityStoneName, rarityStonePull, rarityStonesOf, retroRarityStones, spendRarityStone } from './rarityStones';

export interface KnightRec extends KnightInstance {
  gear: Partial<Record<Slot, string>>;
  fate: string[];
  respecs: number;
  career: Career;
  summonedAt: number; // summon number (no real-time dependency)
  locked: boolean;
  /** awakening stars 0..5 from absorbed duplicates (core/awakening.ts) */
  awaken: number;
  /** skill-tree branch resets done at the camp (the first is free) */
  skResets?: number;
}

export interface FallenRec {
  uuid: string; name: string; classId: string; rarity: number; growth: string; level: number;
  floor: number; cause: string; run: number; career: Career; legacy: number; cacheId?: string;
}

export interface Cache { id: string; floor: number; owner: string; items: Item[]; runsLeft: number }

export interface Resources { gold: number; shards: number; crystals: number; expCrystals: number; ore: number; legacy: number; recallSeals: number; fateStones: number;
  /** แก่นจ้าวหนาม: one per big-boss victory (floor % 10 === 0); spent on divine fusion */
  bossCore: number;
  /** refine (core/refine.ts): แร่โอริเดียน (+6..+8), แร่ดาวตก (+9..+10), ยันต์ช่างตีเหล็ก (failure protection).
   *  `ore` above is the common แร่เหล็กกล้า (+1..+5, fusion, barracks) */
  oreRare: number; oreStar: number; smithCharm: number;
  /** อารีน่า (game/arena.ts): เหรียญอารีน่า (the arena shop's currency) and arena tickets (one per attack) */
  arenaCoin: number; arenaTicket: number }

export interface Profile {
  v: 1;
  seed: string;
  rng: RngState;
  uid: number;
  res: Resources;
  roster: KnightRec[];
  /** the camp's PERMANENT capacity: the barracks level's cap + campExtra (see addCampSlots, campCap) */
  rosterCap: number;
  /** ช่องค่ายซื้อเพิ่ม: permanent slots from a granted shop order / the starter pack / the Battle Pass (multiple of 5, 0..60).
   *  Raised only by addCampSlots, on the server; a client-made profile can never carry it (server importSave / validate) */
  campExtra?: number;
  /** ms epoch the monthly pass ends, mirrored into the profile by the server when the pass is bought or refunded (+10 lent slots while it runs) */
  campPassUntil?: number;
  /** ค่ายนักสะสม: set only by the server's camp_collector grant (game/camp.ts grantCampFull). The FREE barracks cap the camp had (12..40); while set rosterCap is 180 and the camp has no other source of slots */
  campFull?: number;
  /** collection book: best rarity ever obtained per class id */
  dex?: Record<string, number>;
  items: Item[];
  formation: (string | null)[]; // 5 slots: 0-1 front, 2-4 back
  /** saved formations the player can switch between (game/teams.ts) */
  teams?: { name: string; slots: (string | null)[] }[];
  pity: Pity;
  research: Record<string, number>;
  fallen: FallenRec[];
  caches: Cache[];
  stats: { runs: number; clears: number; highestFloor: number; summons: number; bossFirstClear: boolean; wipes: number; bossFirst?: Record<string, boolean>;
    /** cumulative counters of normal play (bump; game/quests.ts personal tasks read them) */
    tally?: Record<string, number> };
  run?: RunState;
  /** the map of a run that was left before anything on it was played: the next run from the same floor gets it again (tower.ts startRun) */
  mapHold?: { base: number; chain: boolean; map: RunState['map'] };
  /** ลานฝึก: camp sparring + family trials (game/training.ts) */
  train: TrainingState;
  /** หินตระกูล: family id -> stones owned (game/stones.ts) */
  stones: Record<string, number>;
  /** once-only stone rewards already paid: source key -> family given (game/stones.ts) */
  stoneGrants: Record<string, string>;
  /** หินระดับ: rarity index ("3".."7") -> stones owned (game/rarityStones.ts) */
  rarityStones: Record<string, number>;
  /** account-bound part of the balances: never sellable (game/bound.ts) */
  bound?: Bound;
  /** once-only rarity-stone rewards already paid: source key -> rarity given (game/rarityStones.ts) */
  rarityStoneGrants: Record<string, number>;
  /** tower events met lately, oldest first (game/events.ts: they weigh less in the next maps) */
  evSeen?: string[];
  /** ภารกิจ (game/quests.ts owns it; created on first use, so old saves need nothing) */
  quests?: QuestSave;
  /** อารีน่า, offline mode only (game/arena.ts owns it; created on first use). Online, the server keeps the arena */
  arena?: ArenaSave;
  /** กวาดชั้น: today's sweep count and the last one's time (game/sweep.ts; created on first use) */
  sweep?: SweepSave;
  /** repeat-farming counter of the 06:00-Thai day (game/farm.ts; created on the first repeat win, so old saves need nothing) */
  farm?: FarmSave;
  /** รางวัลล็อกอินรายวัน: claims this 28-day cycle and the last claimed game day (game/login.ts; created on the first claim) */
  login?: LoginSave;
  /** บัตรศึก (Battle Pass): points, claimed levels and today's tally per season (game/pass.ts; online the server's tables are the truth) */
  pass?: PassSave;
  /** หินเลือกตระกูล: rarity ("5" Mythic, "6" Divine) -> stones owned; from the pass only, never tradeable (game/pickStones.ts) */
  pickStones?: Record<string, number>;
}

/** the training grounds part of the save (game/training.ts owns the rules) */
export interface TrainingState {
  /** ตราประลอง: +1 per tower battle won, capped; a spar or a trial replay costs one */
  tokens: number;
  /** spar team sheets: 5 slots each (0-1 front, 2-4 back); a knight is on one side at most */
  sparA: (string | null)[];
  sparB: (string | null)[];
  /** the trial team sheet and the family it was last set up for */
  trialTeam: (string | null)[];
  trialFamily?: string;
  /** family id -> highest stage cleared (0 = none) */
  trials: Record<string, number>;
  /** training battles started (seeds each one) */
  fights: number;
  /** a spar / trial in progress (survives a reload, like the tower's battle) */
  battle?: TrainingBattle;
}

export interface TrainingBattle {
  kind: 'spar' | 'trial';
  state: BattleState;
  /** uuids by side: a = left (player side), b = right (spar only) */
  a: string[];
  b: string[];
  /** free practice spar: no token, no EXP */
  practice?: boolean;
  family?: string;
  stage?: number;
}

export const SPAR_TOKEN_START = 3;
export const newTraining = (): TrainingState => ({
  tokens: SPAR_TOKEN_START, sparA: [null, null, null, null, null], sparB: [null, null, null, null, null],
  trialTeam: [null, null, null, null, null], trials: {}, fights: 0,
});

export type Result = { ok: true; msg?: string } | { ok: false; msg: string };
const fail = (msg: string): Result => ({ ok: false, msg });
const ok = (msg?: string): Result => ({ ok: true, msg });

/** count one more of something the player did (personal quest tasks, game/quests.ts) */
export function bump(p: Profile, key: string, n = 1) {
  const t = (p.stats.tally ??= {});
  t[key] = (t[key] ?? 0) + n;
}

// ------------------------------------------------------------------ creation
export function rng(p: Profile): Rng {
  const r = new Rng(p.rng);
  return r;
}
export function commitRng(p: Profile, r: Rng) { p.rng = r.state; }
export const nextId = (p: Profile, prefix: string) => `${prefix}${(p.uid++).toString(36)}`;

export function toRec(p: Profile, k: KnightInstance): KnightRec {
  return { ...k, gear: {}, fate: [], respecs: 0, career: emptyCareer(), summonedAt: p.stats.summons, locked: false, awaken: 0 };
}

/** GDD onboarding: three tutorial knights (Sword, Shield, Bow) + resources for two free summons */
export function newProfile(seed = 'fk-' + Date.now().toString(36)): Profile {
  const p: Profile = {
    v: 1, seed, rng: seedState(seed), uid: 1,
    res: { gold: 400, shards: 200, crystals: 0, expCrystals: 3, ore: 8, legacy: 0, recallSeals: 1, fateStones: 0, bossCore: 0, oreRare: 0, oreStar: 0, smithCharm: 0, arenaCoin: 0, arenaTicket: 0 },
    roster: [], rosterCap: 12, items: [], formation: [null, null, null, null, null],
    pity: { sinceEpic: 0, sinceLegend: 0 }, research: {}, fallen: [], caches: [],
    stats: { runs: 0, clears: 0, highestFloor: 0, summons: 0, bossFirstClear: false, wipes: 0 },
    train: newTraining(),
    stones: {}, stoneGrants: {}, rarityStones: {}, rarityStoneGrants: {},
  };
  const r = rng(p);
  const starters: [string, number][] = [['K003', 0], ['K001', 1], ['K021', 3]];
  for (const [cls, slot] of starters) {
    const k = toRec(p, rollKnight(r, cls, nextId(p, 'k'), 0, 2));
    p.roster.push(k);
    p.formation[slot] = k.uuid;
  }
  // a starter weapon so the first "equip 1 item" step is obvious
  // (same number of draws as P1, so the profile stream and every later summon stay as they were)
  p.items.push(rollItem(r, nextId(p, 'i'), 1, 'normal', 'main'));
  commitRng(p, r);
  return p;
}

// ------------------------------------------------------------------ lookups
export const knight = (p: Profile, uuid: string) => p.roster.find(k => k.uuid === uuid);
export const item = (p: Profile, id: string) => p.items.find(i => i.id === id);
export const equippedBy = (p: Profile, id: string) => p.roster.find(k => Object.values(k.gear).includes(id));
export const freeItems = (p: Profile) => p.items.filter(i => !equippedBy(p, i.id));
export const canFight = (k: KnightRec) => k.life === 'healthy' || k.life === 'injured';

/** gear + fate + legacy research merged into one engine Bonus */
export function bonusFor(p: Profile, k: KnightRec): Bonus {
  const b = emptyBonus();
  for (const id of Object.values(k.gear)) {
    const it = id ? item(p, id) : undefined;
    if (it) addItemBonus(b, it);
  }
  addSetBonus(b, Object.values(k.gear).map(id => (id ? item(p, id) : undefined)));
  for (const id of k.fate) FATE_BY_ID[id]?.apply(b);
  b.atkPct += 0.02 * (p.research.sword_memory ?? 0);
  b.hpPct += 0.03 * (p.research.guardian_vow ?? 0);
  applyAwakening(b, k);
  applyCrest(b, crestLevel(p.train?.trials[familyOf(k.classId) ?? ''] ?? 0));
  return b;
}

/** gear aura shown on the knight in battle (presentation only); classes without an off-hand have 5 usable slots */
export function gearFxFor(p: Profile, k: KnightRec): GearFx {
  const usable = SLOTS.filter(s => s !== 'off' || CLASS_WEAPON[k.classId]?.shield);
  const worn = usable.map(s => (k.gear[s] ? item(p, k.gear[s]!) : undefined));
  const w = k.gear.main ? item(p, k.gear.main) : undefined;
  const full = worn.every(Boolean);
  return { wPlus: w ? w.plus : -1, wQuality: w ? w.quality : -1, setFull: full, setMin: full ? Math.min(...worn.map(it => it!.plus)) : -1 };
}

export function partyFromFormation(p: Profile): PartyMember[] {
  const out: PartyMember[] = [];
  p.formation.forEach((uuid, slot) => {
    const k = uuid ? knight(p, uuid) : undefined;
    if (k && canFight(k)) out.push({ knight: k, slot, bonus: bonusFor(p, k), gearFx: gearFxFor(p, k) });
  });
  const ids = out.map(x => x.knight.classId);
  for (const x of out) applySynergies(x.bonus!, ids);
  return out;
}

// ------------------------------------------------------------------ summoning hall
export function summon(p: Profile, n: 1 | 10, now: number = Date.now()): { res: Result; got: SummonResult[] } {
  const cost = SUMMON_COST * n;
  if (p.res.shards < cost) return { res: fail(`หินวิญญาณไม่พอ (ต้องใช้ ${cost})`), got: [] };
  const cap = campCap(p, now);
  if (p.roster.length + n > cap) {
    const free = cap - p.roster.length;
    return { res: fail(free > 0 ? `อัญเชิญ x${n} ต้องมีที่ว่าง ${n} ช่อง (ว่าง ${free}/${cap}) — อัญเชิญทีละ 1 หรือปลดประจำการก่อน` : `ค่ายอัศวินเต็ม (${p.roster.length}/${cap}) ปลดประจำการก่อน`), got: [] };
  }
  p.res.shards -= cost; // one transaction for x10
  const r = rng(p);
  const got: SummonResult[] = [];
  for (let i = 0; i < n; i++) {
    const res = summonOne(r, p.pity, nextId(p, 'k'));
    p.stats.summons++;
    p.roster.push(toRec(p, res.knight));
    dexMark(p, res.knight.classId, res.knight.rarity);
    got.push(res);
  }
  commitRng(p, r);
  bump(p, 'summon', n);
  // auto-fill empty formation slots so new players aren't stuck
  for (const g of got) {
    const free = p.formation.indexOf(null);
    if (free >= 0) p.formation[free] = g.knight.uuid;
  }
  return { res: ok(), got };
}

/**
 * หินตระกูล: one summon guaranteed to be of `family` (uniform over its classes). Rarity is rolled with the
 * normal odds and the normal pity counters advance / trigger exactly as for a normal pull.
 */
export function summonStone(p: Profile, family: string, now: number = Date.now()): { res: Result; got: SummonResult[] } {
  if (!isStoneFamily(family)) return { res: fail('ไม่พบตระกูลนี้'), got: [] };
  if (p.run) return { res: fail('อัญเชิญระหว่างปีนหอคอยไม่ได้'), got: [] };
  if (stonesOf(p, family) < 1) return { res: fail(`ไม่มี${stoneName(family)}`), got: [] };
  if (p.roster.length + 1 > campCap(p, now)) return { res: fail(`ค่ายอัศวินเต็ม (${p.roster.length}/${campCap(p, now)}) ปลดประจำการก่อน`), got: [] };
  p.stones[family]--;
  if (p.stones[family] <= 0) delete p.stones[family];
  const r = rng(p);
  const res = summonOne(r, p.pity, nextId(p, 'k'), familyPool(family));
  p.stats.summons++;
  p.roster.push(toRec(p, res.knight));
  dexMark(p, res.knight.classId, res.knight.rarity);
  commitRng(p, r);
  bump(p, 'summon');
  const free = p.formation.indexOf(null);
  if (free >= 0) p.formation[free] = res.knight.uuid;
  return { res: ok(), got: [res] };
}

/**
 * หินระดับ: one summon of exactly `rarity`, class uniform over the whole pool. Outside the pity system:
 * the pity counters and the profile RNG are left as they were (game/rarityStones.ts).
 */
export function summonRarityStone(p: Profile, rarity: number, now: number = Date.now()): { res: Result; got: SummonResult[] } {
  if (!isRarityStone(rarity)) return { res: fail('ไม่พบหินระดับนี้'), got: [] };
  if (p.run) return { res: fail('อัญเชิญระหว่างปีนหอคอยไม่ได้'), got: [] };
  if (rarityStonesOf(p, rarity) < 1) return { res: fail(`ไม่มี${rarityStoneName(rarity)}`), got: [] };
  if (p.roster.length + 1 > campCap(p, now)) return { res: fail(`ค่ายอัศวินเต็ม (${p.roster.length}/${campCap(p, now)}) ปลดประจำการก่อน`), got: [] };
  spendRarityStone(p, rarity);
  const res = rarityStonePull(p.seed, rarity, nextId(p, 'k'));
  p.stats.summons++;
  p.roster.push(toRec(p, res.knight));
  dexMark(p, res.knight.classId, res.knight.rarity);
  const free = p.formation.indexOf(null);
  if (free >= 0) p.formation[free] = res.knight.uuid;
  return { res: ok(), got: [res] };
}

/**
 * หินเลือกตระกูล: one summon of exactly `rarity` (Mythic or Divine) in the family the player picks, class uniform over
 * that family. Outside the pity system: counters and the profile RNG are left as they were (game/pickStones.ts).
 */
export function summonPickStone(p: Profile, rarity: number, family: string, now: number = Date.now()): { res: Result; got: SummonResult[] } {
  if (!isPickRarity(rarity)) return { res: fail('ไม่พบหินเลือกตระกูลนี้'), got: [] };
  if (!pickFamilyOk(family)) return { res: fail('เลือกตระกูลที่ต้องการ'), got: [] };
  if (p.run) return { res: fail('อัญเชิญระหว่างปีนหอคอยไม่ได้'), got: [] };
  if (pickStonesOf(p, rarity) < 1) return { res: fail(`ไม่มี${pickStoneName(rarity)}`), got: [] };
  if (p.roster.length + 1 > campCap(p, now)) return { res: fail(`ค่ายอัศวินเต็ม (${p.roster.length}/${campCap(p, now)}) ปลดประจำการก่อน`), got: [] };
  spendPickStone(p, rarity);
  const res = pickStonePull(p.seed, rarity, family, nextId(p, 'k'));
  p.stats.summons++;
  p.roster.push(toRec(p, res.knight));
  dexMark(p, res.knight.classId, res.knight.rarity);
  const free = p.formation.indexOf(null);
  if (free >= 0) p.formation[free] = res.knight.uuid;
  return { res: ok(), got: [res] };
}

export function dexMark(p: Profile, classId: string, rarity: number) {
  const d = (p.dex ??= {});
  if (d[classId] === undefined || d[classId] < rarity) d[classId] = rarity;
}
/** record everyone currently or formerly in the roster in the stored book (old saves, starters); the same result however often it runs */
export function dexSync(p: Profile) {
  for (const k of p.roster) dexMark(p, k.classId, k.rarity);
  for (const f of p.fallen) dexMark(p, f.classId, f.rarity);
}
/**
 * The collection book as shown: the stored one topped up from the roster and the fallen. It only reads: a screen
 * that wrote the profile while drawing would be a change the server never made (net/authority.ts guard).
 */
export function dexOf(p: Profile): Record<string, number> {
  const d: Record<string, number> = { ...(p.dex ?? {}) };
  for (const k of [...p.roster, ...p.fallen]) if (d[k.classId] === undefined || d[k.classId] < k.rarity) d[k.classId] = k.rarity;
  return d;
}

/** Knight Barracks building (GDD ch.21): each level adds roster slots; gold 250xN^2 + ore 20xN, gated by tower progress */
export interface BarracksLevel { level: number; cap: number; gold: number; ore: number; floor: number }
export const BARRACKS: BarracksLevel[] = [
  { level: 1, cap: 12, gold: 0, ore: 0, floor: 0 },
  { level: 2, cap: 18, gold: 1000, ore: 40, floor: 5 },
  { level: 3, cap: 24, gold: 2250, ore: 60, floor: 10 },
  { level: 4, cap: 32, gold: 4000, ore: 80, floor: 20 },
  { level: 5, cap: 40, gold: 6250, ore: 100, floor: 40 },
];
/** the barracks level: bought slots do not count (rosterCap = the level's cap + campExtra) */
export const barracksLevel = (p: Profile) => BARRACKS.filter(b => b.cap <= (p.campFull ?? p.rosterCap - campExtraOf(p))).length || 1;
/** the next level and why it cannot be bought yet (`why` undefined = can buy); undefined = already max */
export function barracksNext(p: Profile): { next: BarracksLevel; why?: string } | undefined {
  if (p.campFull) return undefined; // the collector's camp is at its maximum: no level adds anything
  const next = BARRACKS[barracksLevel(p)];
  if (!next) return undefined;
  const why = p.stats.highestFloor < next.floor ? `ต้องผ่านหอคอยชั้น ${next.floor} ก่อน (สูงสุดตอนนี้ชั้น ${p.stats.highestFloor})`
    : p.res.gold < next.gold ? `Gold ไม่พอ (มี ${p.res.gold} ต้องใช้ ${next.gold})`
    : p.res.ore < next.ore ? `แร่ไม่พอ (มี ${p.res.ore} ต้องใช้ ${next.ore})` : undefined;
  return { next, why };
}
export function expandBarracks(p: Profile): Result {
  const n = barracksNext(p);
  if (!n) return fail(p.campFull ? `ค่ายอยู่ที่ ${p.rosterCap} ช่องสูงสุดแล้ว (ค่ายนักสะสม) — ไม่ต้องขยายอีก` : 'ค่ายอัศวินขยายเต็มที่แล้ว');
  if (n.why) return fail(n.why);
  p.res.gold -= n.next.gold; p.res.ore -= n.next.ore;
  p.rosterCap = n.next.cap + campExtraOf(p);
  return ok(`ขยายค่ายเป็นระดับ ${n.next.level} — รับอัศวินได้ ${n.next.cap} คน`);
}

/** lock / unlock a knight (the 🔒 button): a locked knight cannot be retired and cannot be an awakening material */
export function setLocked(p: Profile, uuid: string, locked: boolean): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบอัศวิน');
  k.locked = locked;
  return ok();
}

/** retire: small reward, separate from the Fallen (never gives legacy) */
export function retire(p: Profile, uuid: string): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบอัศวิน');
  if (k.locked) return fail('อัศวินถูกล็อกไว้');
  if (p.run) return fail('ปลดประจำการระหว่างปีนหอคอยไม่ได้');
  k.gear = {};
  p.roster = p.roster.filter(x => x.uuid !== uuid);
  p.formation = p.formation.map(f => (f === uuid ? null : f));
  const { gold, shards } = retireReward(k);
  p.res.gold += gold; p.res.shards += shards;
  return ok(`ได้ ${gold} Gold, หินวิญญาณ ${shards}`);
}

// ------------------------------------------------------------------ training ground / infirmary
export const retireReward = (k: KnightRec) => ({ gold: 30 + 25 * k.rarity, shards: 10 + 10 * k.rarity });
/** retire several at once: all or nothing */
export function retireMany(p: Profile, ids: string[]): Result {
  const uuids = [...new Set(ids)];
  if (!uuids.length) return fail('ยังไม่ได้เลือกอัศวิน');
  if (p.run) return fail('ปลดประจำการระหว่างปีนหอคอยไม่ได้');
  const ks = uuids.map(u => knight(p, u));
  if (ks.some(k => !k)) return fail('ไม่พบอัศวิน');
  if (ks.some(k => k!.locked)) return fail('มีอัศวินที่ถูกล็อกอยู่ในรายการ');
  let gold = 0, shards = 0;
  for (const k of ks) { const r = retireReward(k!); gold += r.gold; shards += r.shards; retire(p, k!.uuid); }
  return ok(`ปลดประจำการ ${ks.length} คน — ได้ ${gold} Gold, หินวิญญาณ ${shards}`);
}

export function mentorBonus(p: Profile, k: KnightRec): boolean {
  return p.roster.some(o => o.uuid !== k.uuid && o.level >= k.level + MENTOR_GAP);
}

export function train(p: Profile, uuid: string): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบอัศวิน');
  if (k.level >= LEVEL_CAP) return fail(`เลเวลสูงสุดแล้ว (Lv.${LEVEL_CAP})`);
  const gold = trainGold(k.level);
  if (p.res.expCrystals < 1) return fail('ไม่มี EXP Crystal');
  if (p.res.gold < gold) return fail(`Gold ไม่พอ (ต้องใช้ ${gold})`);
  p.res.expCrystals--; p.res.gold -= gold;
  const xp = Math.round(CRYSTAL_EXP * (mentorBonus(p, k) ? 1.2 : 1));
  const up = grantExp(k, xp);
  return ok(up ? `เลเวลอัป! Lv.${k.level}` : `+${xp} EXP`);
}

export const healCost = (k: KnightRec) => (k.life === 'severe' ? 60 + 20 * k.level : k.life === 'injured' ? 30 + 10 * k.level : 0);
export function heal(p: Profile, uuid: string): Result {
  const k = knight(p, uuid);
  if (!k || (k.life !== 'injured' && k.life !== 'severe')) return fail('ไม่ได้บาดเจ็บ');
  const c = healCost(k);
  if (p.res.gold < c) return fail(`Gold ไม่พอ (ต้องใช้ ${c})`);
  p.res.gold -= c;
  k.life = 'healthy';
  return ok('รักษาหายแล้ว');
}

// ------------------------------------------------------------------ gear / blacksmith
export function equip(p: Profile, uuid: string, itemId: string): Result {
  const k = knight(p, uuid), it = item(p, itemId);
  if (!k || !it) return fail('ไม่พบ');
  if (!canEquip(k.classId, it)) return fail(`${CLASSES[k.classId].nameTh} ใช้ไอเทมนี้ไม่ได้`);
  const other = equippedBy(p, itemId);
  if (other) delete other.gear[it.slot];
  k.gear[it.slot] = itemId;
  return ok();
}
/** per slot: unequipped items this knight can wear that beat what is worn (best first) */
export function gearUpgrades(p: Profile, k: KnightRec): Partial<Record<Slot, Item[]>> {
  const out: Partial<Record<Slot, Item[]>> = {};
  for (const it of freeItems(p)) {
    if (!canEquip(k.classId, it)) continue;
    const cur = k.gear[it.slot] ? item(p, k.gear[it.slot]!) : undefined;
    if (cur && itemScore(it, k.classId) <= itemScore(cur, k.classId)) continue;
    (out[it.slot] ??= []).push(it);
  }
  for (const l of Object.values(out)) l.sort((a, b) => itemScore(b, k.classId) - itemScore(a, k.classId));
  return out;
}
export const upgradeCount = (p: Profile, k: KnightRec) => Object.keys(gearUpgrades(p, k)).length;

/** put the best free item in every slot that has an upgrade */
export function autoEquip(p: Profile, uuid: string): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบ');
  const up = gearUpgrades(p, k);
  const n = Object.keys(up).length;
  if (!n) return fail('ไม่มีอุปกรณ์ที่ดีกว่าในคลัง');
  for (const l of Object.values(up)) k.gear[l[0].slot] = l[0].id;
  return ok(`ใส่อุปกรณ์ที่ดีที่สุดแล้ว ${n} ช่อง`);
}

export function unequip(p: Profile, uuid: string, slot: Slot): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบ');
  delete k.gear[slot];
  return ok();
}
/** what one refine attempt did (returned to the UI, offline and online alike) */
export interface RefineRoll {
  itemId: string;
  /** level before the attempt and the level attempted */
  from: number; to: number;
  /** level after (undefined = the item was destroyed) */
  after?: number;
  success: boolean;
  /** success | keep | downgrade | destroy | protected (a charm saved it) */
  outcome: 'success' | RefineFail | 'protected';
  chance: number;
  /** a charm was spent on this attempt */
  charm: boolean;
  gold: number; ore: RefineOre; oreN: number;
}
export type RefineResult = Result & { refine?: RefineRoll };

/** why this refine attempt cannot happen (undefined = it can) */
export function refineBlock(p: Profile, it: Item | undefined, charm = false): string | undefined {
  if (!it) return 'ไม่พบไอเทม';
  const c = refineCost(it);
  if (!c) return `ตีบวกสูงสุดแล้ว (+${PLUS_CAP})`;
  if (p.res.gold < c.gold) return `Gold ไม่พอ (มี ${p.res.gold} ต้องใช้ ${c.gold})`;
  if ((p.res[c.ore] ?? 0) < c.oreN) return `${REFINE_ORE_TH[c.ore]}ไม่พอ (มี ${p.res[c.ore] ?? 0} ต้องใช้ ${c.oreN})`;
  if (charm && charmUseful(it.plus, it.quality) && (p.res.smithCharm ?? 0) < 1) return 'ไม่มียันต์ช่างตีเหล็ก';
  return undefined;
}

/**
 * ตีบวก one attempt (core/refine.ts has the table). Ore and gold are spent whatever happens; a charm is
 * spent only where it can matter (charmUseful). 100% steps (up to the quality's safe level, core/refine.ts
 * safeCap) draw no random number. Online the server runs this with a fresh CSPRNG state.
 */
export function enhance(p: Profile, itemId: string, charm = false): RefineResult {
  const it = item(p, itemId);
  const why = refineBlock(p, it, charm);
  if (why || !it) return fail(why ?? 'ไม่พบไอเทม');
  const c = refineCost(it)!;
  const useCharm = charm && charmUseful(it.plus, it.quality);
  p.res.gold -= c.gold;
  p.res[c.ore] -= c.oreN;
  if (useCharm) p.res.smithCharm--;
  const from = it.plus;
  let success = true;
  if (c.chance < 1) {
    const r = rng(p);
    success = r.next() < c.chance;
    commitRng(p, r);
  }
  bump(p, 'enhance');
  const base = { itemId, from, to: from + 1, chance: c.chance, charm: useCharm, gold: c.gold, ore: c.ore, oreN: c.oreN };
  if (success) {
    it.plus = from + 1;
    return { ok: true, msg: `ตีบวก +${it.plus} สำเร็จ!`, refine: { ...base, after: it.plus, success, outcome: 'success' } };
  }
  const after = failedLevel(from, useCharm, it.quality);
  const step = refineStep(from, it.quality)!;
  if (after === undefined) {
    // destroyed: off whoever wore it, out of the stash
    const who = equippedBy(p, itemId);
    if (who) delete who.gear[it.slot];
    p.items = p.items.filter(i => i.id !== itemId);
    return { ok: true, msg: `ตีไม่ติด — ${it.name} แตกหายไป`, refine: { ...base, success, outcome: 'destroy' } };
  }
  it.plus = after;
  const outcome = useCharm ? 'protected' : step.fail;
  const msg = after < from ? `ตีไม่ติด — ระดับลดเหลือ +${after}` : useCharm ? `ตีไม่ติด — ยันต์คุ้มครองไว้ ไอเทมคงเดิม +${after}` : `ตีไม่ติด — ไอเทมคงเดิม +${after}`;
  return { ok: true, msg, refine: { ...base, after, success, outcome } };
}
export function salvage(p: Profile, itemId: string): Result {
  const it = item(p, itemId);
  if (!it) return fail('ไม่พบไอเทม');
  if (equippedBy(p, itemId)) return fail('ถอดออกก่อน');
  p.items = p.items.filter(i => i.id !== itemId);
  const v = salvageValue(it);
  p.res.gold += v.gold; p.res.ore += v.ore; p.res.oreRare += v.oreRare;
  // the top two qualities may also leave a meteor ore (profile RNG; only those items draw a number)
  const star = salvageStarChance(it);
  let got = 0;
  if (star > 0) {
    const r = rng(p);
    if (r.chance(star)) got = 1;
    commitRng(p, r);
  }
  p.res.oreStar += got;
  bump(p, 'salvage');
  return ok(`ได้ ${salvageLine({ ...v, oreStar: got })}`);
}
/** salvage several items in one go: all or nothing (any missing/equipped id fails the whole call) */
export function salvageMany(p: Profile, ids: string[]): Result {
  const uniq = [...new Set(ids)];
  if (!uniq.length) return fail('ยังไม่ได้เลือกไอเทม');
  for (const id of uniq) {
    const it = item(p, id);
    if (!it) return fail('ไม่พบไอเทมบางชิ้น');
    if (equippedBy(p, id)) return fail(`${it.name} ถูกสวมอยู่ — ถอดออกก่อน`);
  }
  const sum = { gold: 0, ore: 0, oreRare: 0, oreStar: 0 };
  for (const id of uniq) {
    const v = salvageValue(item(p, id)!);
    const star0 = p.res.oreStar;
    const r = salvage(p, id);
    if (!r.ok) return r; // unreachable: validated above
    sum.gold += v.gold; sum.ore += v.ore; sum.oreRare += v.oreRare; sum.oreStar += p.res.oreStar - star0;
  }
  return ok(`ย่อยสลาย ${uniq.length} ชิ้น ได้ ${salvageLine(sum)}`);
}
/** what salvaging pays for sure (a meteor ore chance comes on top: salvageStarChance) */
export const salvageValue = (it: Item) => ({ gold: Math.round(itemValue(it) * 0.5), ore: 1 + it.quality + Math.floor(it.plus / 2), oreRare: REFINE.sources.salvageRare[it.quality] ?? 0 });
export const salvageStarChance = (it: Item) => REFINE.sources.salvageStar[it.quality] ?? 0;
const salvageLine = (v: { gold: number; ore: number; oreRare: number; oreStar?: number }) =>
  [`${v.gold} Gold`, `${v.ore} แร่`, v.oreRare ? `${REFINE_ORE_TH.oreRare} ${v.oreRare}` : '', v.oreStar ? `${REFINE_ORE_TH.oreStar} ${v.oreStar}` : ''].filter(Boolean).join(', ');

// ------------------------------------------------------------------ fusion (หลอมรวม)
/** price to raise `it` one quality (undefined at the top quality): gold/ore x tier, divine also takes a boss core */
export function fusionCost(it: Item): { gold: number; ore: number; bossCore: number } | undefined {
  if (it.quality >= QUALITY_MAX) return undefined;
  return { gold: FUSE_GOLD[it.quality] * it.tier, ore: FUSE_ORE[it.quality] * it.tier, bossCore: it.quality === 4 ? 1 : 0 };
}
/** free (unequipped) items that can be fed to `mainId`: same quality, slot and tier */
export function fusionCandidates(p: Profile, mainId: string): Item[] {
  const m = item(p, mainId);
  if (!m || m.quality >= QUALITY_MAX) return [];
  return freeItems(p).filter(i => i.id !== m.id && i.quality === m.quality && i.slot === m.slot && i.tier === m.tier);
}
/** why this fusion cannot happen (undefined = it can); materials may be partly chosen for the UI's hint */
export function fusionBlock(p: Profile, mainId: string, mats: string[]): string | undefined {
  const m = item(p, mainId);
  if (!m) return 'ไม่พบไอเทมหลัก';
  const c = fusionCost(m);
  if (!c) return `${QUALITY_TH[m.quality]} คือคุณภาพสูงสุดแล้ว`;
  if (mats.length < 2) return `เลือกวัตถุดิบ${QUALITY_TH[m.quality]}ช่องเดียวกันอีก ${2 - mats.length} ชิ้น`;
  if (mats.length > 2 || mats[0] === mats[1]) return 'ต้องใช้วัตถุดิบ 2 ชิ้นที่ต่างกัน';
  for (const id of mats) {
    const x = item(p, id);
    if (!x || id === m.id) return 'ไม่พบวัตถุดิบ';
    if (equippedBy(p, id)) return `${x.name} ถูกสวมอยู่ — ถอดออกก่อน`;
    if (x.quality !== m.quality) return `วัตถุดิบต้องเป็นคุณภาพ${QUALITY_TH[m.quality]}เหมือนกัน`;
    if (x.slot !== m.slot) return 'วัตถุดิบต้องเป็นช่องเดียวกัน';
    if (x.tier !== m.tier) return 'วัตถุดิบต้องเป็น Tier เดียวกัน';
  }
  if (p.res.gold < c.gold) return `Gold ไม่พอ (มี ${p.res.gold} ต้องใช้ ${c.gold})`;
  if (p.res.ore < c.ore) return `แร่ไม่พอ (มี ${p.res.ore} ต้องใช้ ${c.ore})`;
  if ((p.res.bossCore ?? 0) < c.bossCore) return 'ต้องใช้แก่นจ้าวหนาม 1 (ชนะบอสใหญ่ชั้น 10)';
  return undefined;
}
/**
 * Fuse two materials into the main piece (always succeeds). The main keeps id, name, base, tier,
 * plus and affixes; it gains a quality, random new affixes up to the new count, a power at legendary
 * and power level 2 at divine. Materials are destroyed.
 */
export function fuse(p: Profile, mainId: string, matA: string, matB: string): Result {
  const why = fusionBlock(p, mainId, [matA, matB]);
  if (why) return fail(why);
  const m = item(p, mainId)!;
  const c = fusionCost(m)!;
  p.res.gold -= c.gold; p.res.ore -= c.ore; p.res.bossCore -= c.bossCore;
  p.items = p.items.filter(i => i.id !== matA && i.id !== matB);
  const r = rng(p);
  const q = (m.quality + 1) as Quality;
  m.quality = q;
  fillAffixes(r, m.affixes, m.tier, affixTarget(m), m.slot);
  if (q >= 4) m.power = m.power ? { ...m.power, lvl: q >= 5 ? 2 : m.power.lvl } : rollPower(r, m.slot, q >= 5 ? 2 : 1);
  commitRng(p, r);
  bump(p, 'fuse');
  return ok(`หลอมรวมสำเร็จ — ${m.name} กลายเป็น${QUALITY_TH[q]}`);
}

// ------------------------------------------------------------------ fate tree
export function learn(p: Profile, uuid: string, node: string): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบ');
  const c = canLearn(k.level, k.fate, node);
  if (!c.ok) return fail(c.why!);
  k.fate.push(node);
  return ok(`เรียน ${FATE_BY_ID[node].name}`);
}
export function respec(p: Profile, uuid: string): Result {
  const k = knight(p, uuid);
  if (!k || !k.fate.length) return fail('ยังไม่ได้ลงแต้ม');
  const c = respecCost(k.fate, k.respecs);
  if (p.res.gold < c) return fail(`Gold ไม่พอ (ต้องใช้ ${c})`);
  p.res.gold -= c;
  k.fate = [];
  k.respecs++;
  return ok(`คืนแต้มแล้ว${c ? ` (−${c} Gold)` : ' (ครั้งแรกฟรี)'}`);
}

// ------------------------------------------------------------------ skill levels (core/skilltree.ts)
const TRACK_TH: Record<TrackKey, string> = { s: 'สกิล', u: 'ท่าไม้ตาย' };
/** why this track cannot be upgraded right now (undefined = it can, given the resources) */
export function skillBlock(p: Profile, k: KnightRec, t: TrackKey): string | undefined {
  if (!hasTree(k.classId)) return 'เร็ว ๆ นี้';
  if (p.run) return 'กำลังปีนหอคอยอยู่ — กลับฐานก่อน';
  const tr = trackOf(k, t);
  if (tr.lv >= SKILL_LV_MAX) return 'เลเวลสูงสุดแล้ว';
  if ((tr.lv >= 3 && !tr.b3) || (tr.lv >= 5 && !tr.b5)) return 'เลือกทางแยกก่อน';
  return undefined;
}
export function skillUpgrade(p: Profile, uuid: string, t: TrackKey): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบ');
  const why = skillBlock(p, k, t);
  if (why) return fail(why);
  const tr = trackOf(k, t);
  const c = SKILL_COST[tr.lv + 1];
  if (p.res.gold < c.gold) return fail(`Gold ไม่พอ (ต้องใช้ ${c.gold})`);
  if ((c.fateStones ?? 0) > p.res.fateStones) return fail(`Fate Stone ไม่พอ (ต้องใช้ ${c.fateStones})`);
  if ((c.bossCore ?? 0) > p.res.bossCore) return fail(`แกนบอสไม่พอ (ต้องใช้ ${c.bossCore})`);
  const fam = CLASSES[k.classId]?.family ?? '';
  if ((c.familyStone ?? 0) > stonesOf(p, fam)) return fail(`${stoneName(fam)}ไม่พอ (ต้องใช้ ${c.familyStone})`);
  if (c.familyStone) { p.stones[fam] -= c.familyStone; if (p.stones[fam] <= 0) delete p.stones[fam]; }
  p.res.gold -= c.gold;
  p.res.fateStones -= c.fateStones ?? 0;
  p.res.bossCore -= c.bossCore ?? 0;
  k.sk = { ...(k.sk ?? {}), [t]: { ...tr, lv: tr.lv + 1 } };
  return ok(`${TRACK_TH[t]} Lv.${tr.lv + 1}${tr.lv + 1 === 3 || tr.lv + 1 === 5 ? ' — เลือกทางแยกได้แล้ว' : ''}`);
}
export function skillPick(p: Profile, uuid: string, t: TrackKey, node: Node, b: Branch): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบ');
  if (!hasTree(k.classId)) return fail('เร็ว ๆ นี้');
  if (p.run) return fail('กำลังปีนหอคอยอยู่ — กลับฐานก่อน');
  const tr = trackOf(k, t);
  if (tr.lv < node) return fail(`ต้องถึง Lv.${node} ก่อน`);
  if (node === 3 ? tr.b3 : tr.b5) return fail('เลือกไปแล้ว (รีเซ็ตทางแยกได้ที่ค่าย)');
  if (b !== 'A' && b !== 'B') return fail('ไม่พบ');
  k.sk = { ...(k.sk ?? {}), [t]: { ...tr, [node === 3 ? 'b3' : 'b5']: b } };
  return ok('เลือกทางแยกแล้ว');
}
/** clear every branch pick of a knight (levels are kept; the first reset is free, then gold per pick) */
export function skillReset(p: Profile, uuid: string): Result {
  const k = knight(p, uuid);
  if (!k) return fail('ไม่พบ');
  if (p.run) return fail('กำลังปีนหอคอยอยู่ — กลับฐานก่อน');
  const n = picksOf(k);
  if (!n) return fail('ยังไม่ได้เลือกทางแยก');
  const c = resetCost(n, k.skResets ?? 0);
  if (p.res.gold < c) return fail(`Gold ไม่พอ (ต้องใช้ ${c})`);
  p.res.gold -= c;
  const keep = (tr: ReturnType<typeof trackOf>) => ({ lv: tr.lv });
  k.sk = { s: keep(trackOf(k, 's')), u: keep(trackOf(k, 'u')) };
  k.skResets = (k.skResets ?? 0) + 1;
  return ok(`รีเซ็ตทางแยกแล้ว${c ? ` (−${c} Gold)` : ' (ครั้งแรกฟรี)'}`);
}

export const fateFree = (k: KnightRec) => 1 + Math.floor(k.level / 5) - fateSpent(k.fate);

// ------------------------------------------------------------------ formation
export function setFormation(p: Profile, slot: number, uuid: string | null): Result {
  if (p.run) return fail('จัดทีมระหว่างปีนหอคอยไม่ได้');
  if (uuid) {
    const k = knight(p, uuid);
    if (!k) return fail('ไม่พบ');
    const prev = p.formation.indexOf(uuid);
    if (prev >= 0) p.formation[prev] = p.formation[slot];
  }
  p.formation[slot] = uuid;
  return ok();
}

// ------------------------------------------------------------------ hall of the fallen
export function research(p: Profile, id: string): Result {
  const r = RESEARCH.find(x => x.id === id);
  if (!r) return fail('ไม่พบ');
  const lvl = p.research[id] ?? 0;
  if (lvl >= r.max) return fail('สูงสุดแล้ว');
  const c = r.cost(lvl);
  if (p.res.legacy < c) return fail(`Legacy Soul ไม่พอ (ต้องใช้ ${c})`);
  p.res.legacy -= c;
  p.research[id] = lvl + 1;
  return ok(`${r.name} ขั้น ${lvl + 1}`);
}

/**
 * GDD ch.14 relief: if nobody can fight any more, grant an "army relief kit":
 * 3 Common knights + gold to train them.
 */
export function reliefIfNeeded(p: Profile): string | undefined {
  if (p.roster.some(canFight)) return undefined;
  const r = rng(p);
  const cls = ['K003', 'K001', 'K031'];
  cls.forEach((c, i) => {
    const k = toRec(p, rollKnight(r, c, nextId(p, 'k'), 0, 2));
    p.roster.push(k);
    if (p.formation[i] === null || !knight(p, p.formation[i]!)) p.formation[i] = k.uuid;
  });
  p.res.gold += 200;
  p.res.expCrystals += 2;
  commitRng(p, r);
  return 'ชุดกู้ชีพกองทัพ: อัศวินใหม่ 3 คน + 200 Gold + EXP Crystal 2';
}

// ------------------------------------------------------------------ persistence
let KEY = 'fateknight_profile_v1';
/** the offline save's storage key (stage-1 cloud sync uploads this one) */
export const PROFILE_KEY = KEY;
/** online mode (src/net) keeps its server-owned copy under another key, so the offline save is never touched */
export const useProfileKey = (k: string) => { KEY = k; };
/** optional listener after every local save (src/net cloud sync; unset = offline build, no effect) */
let afterSave: (() => void) | undefined;
export const onProfileSaved = (fn: (() => void) | undefined) => { afterSave = fn; };
export function saveProfile(p: Profile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage full / unavailable */ }
  afterSave?.();
}
/** family stones paid retroactively by the last loadProfile (the UI names them once, then clears this) */
export let retroStoneGrants: string[] = [];
export const clearRetroStoneGrants = () => { retroStoneGrants = []; retroRarityStoneGrants = []; };
/** rarity stones paid retroactively by the last migrateProfile (named once by the UI, cleared with the above) */
export let retroRarityStoneGrants: number[] = [];
/** fill fields added after a save was written (boss cores); returns family stones paid retroactively */
export function migrateProfile(p: Profile): string[] {
  normalizeCamp(p);
  dexSync(p);
  farmClean(p);
  loginClean(p);
  passClean(p);
  normalizePickStones(p);
  p.res.bossCore ??= 0;
  if (p.run) p.run.loot.bossCore ??= 0;
  // refine ores and charms (saves from before the refine system)
  p.res.oreRare ??= 0; p.res.oreStar ??= 0; p.res.smithCharm ??= 0;
  // arena coins and tickets (saves from before the arena)
  p.res.arenaCoin ??= 0; p.res.arenaTicket ??= 0;
  if (p.run) { p.run.loot.oreRare ??= 0; p.run.loot.oreStar ??= 0; p.run.loot.smithCharm ??= 0; }
  // training grounds + awakening (saves from before they existed)
  p.train ??= newTraining();
  const t = newTraining();
  p.train.tokens ??= t.tokens; p.train.sparA ??= t.sparA; p.train.sparB ??= t.sparB;
  p.train.trialTeam ??= t.trialTeam; p.train.trials ??= t.trials; p.train.fights ??= 0;
  for (const k of p.roster) {
    k.awaken ??= 0;
    // skill levels: keep only well-formed tracks (missing = level 1, no picks)
    if (k.sk) {
      const sk: NonNullable<KnightRec['sk']> = {};
      for (const t of ['s', 'u'] as TrackKey[]) {
        const tr = k.sk[t];
        if (!tr || typeof tr !== 'object') continue;
        const lv = Math.min(SKILL_LV_MAX, Math.max(1, Math.floor(Number(tr.lv) || 1)));
        sk[t] = { lv, ...(lv >= 3 && (tr.b3 === 'A' || tr.b3 === 'B') ? { b3: tr.b3 } : {}), ...(lv >= 5 && (tr.b5 === 'A' || tr.b5 === 'B') ? { b5: tr.b5 } : {}) };
      }
      if (Object.keys(sk).length) k.sk = sk; else delete k.sk;
    }
  }
  // family stones: missing = none; stones for trials / big bosses cleared before they existed, once
  if (!p.stones || typeof p.stones !== 'object') p.stones = {};
  for (const [f, n] of Object.entries(p.stones)) {
    const v = Math.floor(Number(n) || 0);
    if (v > 0) p.stones[f] = v; else delete p.stones[f];
  }
  if (!p.stoneGrants || typeof p.stoneGrants !== 'object') p.stoneGrants = {};
  // rarity stones: same idea (the floor-40 big boss cleared before they existed pays once)
  normalizeRarityStones(p);
  clampBound(p);
  retroRarityStoneGrants = retroRarityStones(p);
  return retroStones(p);
}
export function loadProfile(): Profile | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    const p = JSON.parse(raw) as Profile;
    if (p.v !== 1) return undefined;
    // older saves rolled a random first name; every class now carries its hero's name
    for (const k of p.roster) k.name = heroName(k.classId, k.name);
    retroStoneGrants = migrateProfile(p);
    return p;
  } catch { return undefined; }
}
export function wipeSave() {
  try { localStorage.removeItem(KEY); localStorage.removeItem('fateknight_rt_save'); } catch { /* ignore */ }
}

/**
 * Tester link ?gift=refine (remove before public launch, like the other ?gift= links): refine materials and
 * three epic items already at +5, so the risky levels can be tried at once. The items come from a stream of
 * their own (save seed + uid), never the profile RNG.
 */
export const GIFT_REFINE = { gold: 15_000, ore: 120, oreRare: 30, oreStar: 12, smithCharm: 5, items: 3, plus: 5 };
export function giftRefine(p: Profile): Item[] {
  const g = GIFT_REFINE;
  p.res.gold += g.gold; p.res.ore += g.ore;
  p.res.oreRare = (p.res.oreRare ?? 0) + g.oreRare; p.res.oreStar = (p.res.oreStar ?? 0) + g.oreStar; p.res.smithCharm = (p.res.smithCharm ?? 0) + g.smithCharm;
  const r = new Rng(seedState(`${p.seed}|gift-refine|${p.uid}`));
  const floor = Math.max(1, Math.min(80, p.stats.highestFloor || 1));
  const slots: Slot[] = ['main', 'armor', 'ring'];
  const out: Item[] = [];
  for (let i = 0; i < g.items; i++) {
    const it = rollItem(r, nextId(p, 'i'), floor, 'boss', slots[i % slots.length], 3);
    it.plus = g.plus;
    p.items.push(it);
    out.push(it);
  }
  return out;
}
