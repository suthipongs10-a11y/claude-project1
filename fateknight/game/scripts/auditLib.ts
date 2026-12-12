/**
 * Shared builders for the balance audit scripts (scripts/audit*.ts, docs/BALANCE_AUDIT_TH.md). Opt-in, never part
 * of `vitest run`, never imported by the game. Read-only use of the real game code: knights, items, Fate, awakening,
 * crest, research and synergies are built exactly as game/profile.ts bonusFor + partyFromFormation build them, only
 * programmatically (any stage from a fresh account to the true maximum).
 *
 * A "stage" fixes what a knight can have: level, rarity, growth, rolls, awakening stars, skill levels, gear tier /
 * quality / refine, Fate points spent, crest and research. A "gear plan" fixes WHICH affixes / powers / sets a
 * knight wears for its build (bruiser = life steal + HP, dps = crit / pen / true damage, caster, support, tank).
 */
import { createBattle, emptyBonus, simulate, type BattleState, type Bonus, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS, MINIONS, type StatKey, type Effect } from '../src/core/data';
import { STAT_KEYS, type Growth, type KnightInstance } from '../src/core/knight';
import * as ITEMS from '../src/core/items';
import { FATE_BY_ID, fatePoints } from '../src/core/fate';
import { applyAwakening } from '../src/core/awakening';
import { applyCrest } from '../src/core/trials';
import { applySynergies } from '../src/core/synergy';
import { hasTree } from '../src/core/skilltree';
import { Rng, seedState } from '../src/core/rng';
import { createPvp, snapOf } from '../src/core/arena';
import { createIsoPvp } from '../src/core/isoPvp';
import { fieldTick, type FieldState } from '../src/core/field/field';
import { createBrawl, brawlPlaces } from '../src/core/field/brawl';
import { createGuildBattle, gwWinner, gwPrefix } from '../src/core/field/guildwar';
import { DT, hpShare, PVP_RULES, CAPS, HEFT, CREATURE_RULES, ARCH, SPELL_RIDER, PVP_TUNE, PVP_SKILL_GROWTH, PVP_MODE_TUNE } from '../src/core/battle';
import { readFileSync } from 'node:fs';

export type Plan = 'bruiser' | 'tank' | 'dps' | 'caster' | 'support'
  /** ablations of the bruiser (sustain questions): no life steal anywhere / no life steal and no regeneration */
  | 'noLs' | 'noSustain';

export interface Stage {
  name: string;
  level: number;
  rarity: number;
  growth: Growth;
  roll: number;
  awaken: number;
  skillLv: number;
  /** gear: undefined = naked */
  gear?: { tier: number; quality: ITEMS.Quality; plus: number; sets: boolean };
  /** spend Fate points (all that the level gives) */
  fate: boolean;
  crest: number;
  research: number;
}

/** the true maximum the code allows: Lv.100, Primordial, growth S, rolls 1.10, ★5, skills Lv.5, divine tier VIII +10,
 *  all 21 Fate points, crest 2, research 3/3 */
export const MAX: Stage = { name: 'max', level: 100, rarity: 7, growth: 'S', roll: 1.1, awaken: 5, skillLv: 5,
  gear: { tier: 8, quality: 5, plus: 10, sets: true }, fate: true, crest: 2, research: 3 };
/** the owner's case: Lv.100, Legendary knight, full LEGENDARY-quality (orange) set +10, tier VIII */
export const LEG10: Stage = { ...MAX, name: 'leg+10', rarity: 4, growth: 'A', roll: 1.05, gear: { tier: 8, quality: 4, plus: 10, sets: true } };
export const MID: Stage = { name: 'mid30', level: 30, rarity: 3, growth: 'B', roll: 1.0, awaken: 2, skillLv: 3,
  gear: { tier: 3, quality: 2, plus: 5, sets: false }, fate: true, crest: 1, research: 2 };
export const NOW: Stage = { name: 'now', level: 8, rarity: 1, growth: 'C', roll: 1.0, awaken: 0, skillLv: 1,
  gear: { tier: 1, quality: 1, plus: 2, sets: false }, fate: true, crest: 0, research: 0 };

// ------------------------------------------------------------------ build per plan
/** Fate paths (3 complete paths = 21 points at Lv.100); lower levels spend in this order as points allow */
const FATE_ORDER: Record<Plan, string[]> = {
  bruiser: ['doo1', 'doo2', 'doo3', 'gua1', 'gua2', 'gua3', 'div1', 'div2', 'div3', 'doo4', 'gua4', 'div4'],
  tank: ['gua1', 'gua2', 'gua3', 'div1', 'div2', 'div3', 'doo1', 'doo2', 'doo3', 'gua4', 'div4', 'doo4'],
  noLs: ['gua1', 'gua2', 'gua3', 'div1', 'div2', 'div3', 'war1', 'war2', 'war3', 'gua4', 'div4', 'war4'],
  noSustain: ['gua1', 'gua2', 'gua3', 'war1', 'war2', 'war3', 'sha1', 'sha2', 'sha3', 'gua4', 'war4', 'sha4'],
  dps: ['war1', 'war2', 'war3', 'sha1', 'sha2', 'sha3', 'doo1', 'doo2', 'doo3', 'war4', 'sha4', 'doo4'],
  caster: ['arc1', 'arc2', 'arc3', 'sha1', 'sha2', 'sha3', 'war1', 'war2', 'war3', 'arc4', 'sha4', 'war4'],
  support: ['div1', 'div2', 'div3', 'arc1', 'arc2', 'arc3', 'gua1', 'gua2', 'gua3', 'div4', 'arc4', 'gua4'],
};
export function fateFor(plan: Plan, level: number): string[] {
  let pts = fatePoints(level);
  const owned: string[] = [];
  const inv: Record<string, number> = {};
  for (const id of FATE_ORDER[plan]) {
    const n = FATE_BY_ID[id];
    if ((inv[n.path] ?? 0) < n.need || pts < n.cost) continue;
    owned.push(id); pts -= n.cost; inv[n.path] = (inv[n.path] ?? 0) + n.cost;
  }
  return owned;
}

type AK = ITEMS.AffixKey;
interface SlotPlan { base: string; power?: ITEMS.PowerId; affixes: AK[]; set?: ITEMS.SetId }
const MAINSTAT = (c: string): AK => {
  const p = CLASSES[c].primary.find(s => s !== 'LUK' && s !== 'VIT' && s !== 'DEF') ?? 'STR';
  return p as AK;
};
const isMagic = (c: string) => {
  const cl = CLASSES[c];
  return (cl.base.INT > cl.base.STR) || cl.basic === 'BASIC_MAGIC';
};

/** best-in-slot by plan (affix keys must be in the slot's pool; fills up to the quality's count in order) */
function planSlots(plan: Plan, c: string): Record<ITEMS.Slot, SlotPlan> {
  const ms = MAINSTAT(c);
  const w = ITEMS.CLASS_WEAPON[c];
  const mainBase = ITEMS.BASES.find(b => b.slot === 'main' && b.kind === w.main)!.id;
  const mag = isMagic(c);
  const P: Record<Plan, Record<ITEMS.Slot, SlotPlan>> = {
    bruiser: {
      main: { base: mainBase, power: 'soulDrain', affixes: ['lifesteal', 'atkPct', mag ? 'critDmg' : 'armorPen', ms] },
      off: { base: 'shield', power: 'bulwark', affixes: ['hpPct', 'armorPct', 'resistPct', 'VIT'], set: 'moonpact' },
      head: { base: 'greathelm', power: 'steadfast', affixes: ['hpPct', 'resistPct', 'VIT', 'DEF'], set: 'moonpact' },
      armor: { base: 'mail', power: 'ironskin', affixes: ['hpPct', 'armorPct', 'resistPct', 'VIT'], set: 'ashen' },
      boots: { base: 'greaves', power: 'secondWind', affixes: ['hpPct', 'VIT', 'DEF', 'tenacity'], set: 'ashen' },
      ring: { base: 'band', power: 'fortune', affixes: ['lifesteal', 'atkPct', 'killHeal', 'VIT'], set: 'moonpact' },
    },
    tank: {
      main: { base: mainBase, power: 'soulDrain', affixes: ['lifesteal', 'atkPct', ms, 'killHeal'] },
      off: { base: 'shield', power: 'bulwark', affixes: ['hpPct', 'armorPct', 'resistPct', 'DEF'], set: 'ashen' },
      head: { base: 'greathelm', power: 'steadfast', affixes: ['hpPct', 'resistPct', 'VIT', 'DEF'], set: 'ashen' },
      armor: { base: 'mail', power: 'thorns', affixes: ['hpPct', 'armorPct', 'resistPct', 'thorns'], set: 'ashen' },
      boots: { base: 'greaves', power: 'secondWind', affixes: ['hpPct', 'VIT', 'DEF', 'tenacity'], set: 'ashen' },
      ring: { base: 'band', power: 'fortune', affixes: ['lifesteal', 'VIT', 'DEF', 'killHeal'], set: 'briar' },
    },
    dps: {
      main: { base: mainBase, power: 'judgement', affixes: ['atkPct', 'critDmg', 'armorPen', ms] },
      off: { base: 'buckler', power: 'reprisal', affixes: ['hpPct', 'armorPct', 'STR', 'resistPct'], set: 'grayfang' },
      head: { base: 'helm', power: 'sovereign', affixes: ['atkPct', 'hpPct', 'cdr', 'energyGain'], set: 'grayfang' },
      armor: { base: 'leather', power: 'lastStand', affixes: ['hpPct', ms === 'INT' ? 'STR' : ms, 'evade', 'armorPct'], set: 'grayfang' },
      boots: { base: 'boots', power: 'windstep', affixes: ['critAdd', 'critDmg', 'evade', 'DEX'], set: 'grayfang' },
      ring: { base: 'ring', power: 'deathMark', affixes: ['critAdd', 'critDmg', 'atkPct', 'DEX'], set: 'hellash' },
    },
    caster: {
      main: { base: mainBase, power: 'judgement', affixes: ['atkPct', 'critDmg', 'INT', 'critAdd'] },
      off: { base: 'ward', power: 'spellward', affixes: ['hpPct', 'resistPct', 'WIS', 'armorPct'], set: 'hellash' },
      head: { base: 'circlet', power: 'sovereign', affixes: ['atkPct', 'INT', 'cdr', 'hpPct'], set: 'hellash' },
      armor: { base: 'robe', power: 'lastStand', affixes: ['hpPct', 'evade', 'resistPct', 'armorPct'], set: 'hellash' },
      boots: { base: 'sandals', power: 'windstep', affixes: ['critAdd', 'critDmg', 'cdr', 'evade'], set: 'hellash' },
      ring: { base: 'signet', power: 'deathMark', affixes: ['atkPct', 'critAdd', 'critDmg', 'INT'], set: 'grayfang' },
    },
    support: {
      main: { base: mainBase, power: 'judgement', affixes: ['atkPct', ms, 'WIS', 'critAdd'] },
      off: { base: 'ward', power: 'bulwark', affixes: ['healPct', 'hpPct', 'WIS', 'resistPct'], set: 'ashen' },
      head: { base: 'circlet', power: 'clarity', affixes: ['healPct', 'cdr', 'hpPct', 'WIS'], set: 'ashen' },
      armor: { base: 'mail', power: 'ironskin', affixes: ['hpPct', 'armorPct', 'resistPct', 'VIT'], set: 'ashen' },
      boots: { base: 'greaves', power: 'secondWind', affixes: ['hpPct', 'cdr', 'tenacity', 'VIT'], set: 'ashen' },
      ring: { base: 'signet', power: 'mending', affixes: ['healPct', 'cdr', 'WIS', 'energyGain'], set: 'moonpact' },
    },
  };
  if (plan === 'noLs' || plan === 'noSustain') {
    // the bruiser's slots with every life-steal source swapped for its plain counterpart (and regen too for noSustain)
    const b = JSON.parse(JSON.stringify(P.bruiser)) as Record<ITEMS.Slot, SlotPlan>;
    b.main.power = 'judgement';
    for (const sl of ITEMS.SLOTS) b[sl].affixes = b[sl].affixes.map(k => (k === 'lifesteal' ? (sl === 'main' ? 'critDmg' : 'STR') : k === 'killHeal' ? 'critAdd' : k));
    for (const sl of ITEMS.SLOTS) if (b[sl].set === 'moonpact') b[sl].set = 'ashen';
    b.ring.power = 'deathMark';
    if (plan === 'noSustain') b.boots.power = 'firstStep';
    return b;
  }
  return P[plan];
}

/** one item at the top of its roll range on the tier curve */
export function makeItem(slot: ITEMS.Slot, sp: SlotPlan, tier: number, quality: ITEMS.Quality, plus: number, withSet: boolean): ITEMS.Item {
  const b = ITEMS.BASES.find(x => x.id === sp.base)!;
  const pool = ITEMS.slotAffixes(slot);
  const keys = sp.affixes.filter(k => pool.some(a => a.key === k));
  for (const a of pool) if (!keys.includes(a.key)) keys.push(a.key); // fallback fill
  const affixes: ITEMS.Affix[] = keys.slice(0, ITEMS.AFFIX_COUNT[quality]).map(k => {
    const d = ITEMS.AFFIX_TH[k];
    return { key: k, value: ITEMS.atTier(d.max, tier, !!d.pct) };
  });
  const base: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(b.base)) base[k as StatKey] = ITEMS.atTier(v!, tier);
  const it: ITEMS.Item = { id: `${slot}`, slot, kind: b.kind, name: b.names[ITEMS.nameBand(tier)][0], tier, quality, base, affixes, plus };
  if (quality >= 4 && sp.power && ITEMS.POWERS[sp.power].slot === slot) it.power = { id: sp.power, lvl: quality >= 5 ? 2 : 1 };
  if (withSet && sp.set && slot !== 'main') it.set = sp.set;
  if (!it.kind) delete it.kind;
  return it;
}

export function planFor(c: string): Plan {
  const cl = CLASSES[c];
  if (cl.role === 'Tank' || cl.family === 'guardian') return 'tank';
  if (cl.role === 'Support') return 'support';
  return isMagic(c) ? 'caster' : 'dps';
}

export interface KOpts { plan?: Plan; uuid?: string; seed?: string; gearOverride?: Partial<Record<ITEMS.Slot, ITEMS.Item | null>> }

/** a knight + its full Bonus (no synergies yet: those need the team) */
export function buildKnight(c: string, st: Stage, o: KOpts = {}): { knight: KnightInstance; bonus: Bonus; plan: Plan; items: ITEMS.Item[] } {
  const plan = o.plan ?? planFor(c);
  const rolls = Object.fromEntries(STAT_KEYS.map(s => [s, st.roll])) as Record<StatKey, number>;
  const k: KnightInstance & { awaken?: number } = { uuid: o.uuid ?? c, classId: c, name: c, rarity: st.rarity, growth: st.growth, rolls, level: st.level, xp: 0, life: 'healthy' };
  if (st.awaken) k.awaken = st.awaken;
  if (st.skillLv > 1 && hasTree(c)) {
    const r = new Rng(seedState(`br|${o.seed ?? ''}|${c}`));
    const tr = () => ({ lv: st.skillLv, ...(st.skillLv >= 3 ? { b3: (r.next() < 0.5 ? 'A' : 'B') as 'A' | 'B' } : {}), ...(st.skillLv >= 5 ? { b5: (r.next() < 0.5 ? 'A' : 'B') as 'A' | 'B' } : {}) });
    k.sk = { s: tr(), u: tr() };
  }
  const b = emptyBonus();
  const items: ITEMS.Item[] = [];
  if (st.gear) {
    const sp = planSlots(plan, c);
    for (const slot of ITEMS.SLOTS) {
      if (slot === 'off' && !ITEMS.CLASS_WEAPON[c].shield) continue;
      if (o.gearOverride && slot in o.gearOverride) { const x = o.gearOverride[slot]; if (x) items.push(x); continue; }
      items.push(makeItem(slot, sp[slot], st.gear.tier, st.gear.quality, st.gear.plus, st.gear.sets));
    }
    for (const it of items) ITEMS.addItemBonus(b, it);
    ITEMS.addSetBonus(b, items);
  }
  if (st.fate) for (const id of fateFor(plan, st.level)) FATE_BY_ID[id].apply(b);
  b.atkPct += 0.02 * st.research;
  b.hpPct += 0.03 * st.research;
  applyAwakening(b, k);
  applyCrest(b, st.crest);
  return { knight: k, bonus: b, plan, items };
}

/** a front-liner: taunts (battle.ts knightUnit: guardian family or Tank role) */
export const frontLiner = (c: string) => CLASSES[c].role === 'Tank' || CLASSES[c].family === 'guardian';
/** five different classes drawn from all 180 (the mixed field of scripts/auditCoverage.ts) */
export function drawTeam(r: Rng): string[] {
  const pool = Object.keys(CLASSES), ids: string[] = []; // the summon pool's order (core/meta.ts SUMMON_POOL)
  for (let k = 0; k < 5; k++) ids.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
  return ids;
}

/** melee to the front slots (0-1), the rest behind; like the game's bot teams */
export function arrange(ids: string[]): number[] {
  const front = [0, 1], back = [2, 3, 4];
  return ids.map(c => (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!);
}

export function team(ids: string[], st: Stage, plans?: (Plan | undefined)[], prefix = '', seed = ''): PartyMember[] {
  const slots = arrange(ids);
  const party = ids.map((c, i) => {
    const { knight, bonus } = buildKnight(c, st, { plan: plans?.[i], uuid: `${prefix}${i}${c}`, seed });
    return { knight, slot: slots[i], bonus } as PartyMember;
  });
  for (const m of party) applySynergies(m.bonus!, ids);
  return party;
}

// ------------------------------------------------------------------ rule knobs (experiments)
/** engine knobs: --set key=value,key=value (PVP_RULES paths like drCap=0.75 or sd.def=0.2) */
export function applySets(sets: string, rules = '') {
  // --tune file.json: replace the PvP per-class table (PVP_TUNE) with the file's, in every worker
  const ti = process.argv.indexOf('--tune');
  if (ti >= 0) { for (const k of Object.keys(PVP_TUNE)) delete PVP_TUNE[k]; Object.assign(PVP_TUNE, JSON.parse(readFileSync(process.argv[ti + 1], 'utf8'))); }
  // --growth file.json: replace the PvP skill growth table (PVP_SKILL_GROWTH) with the file's, in every worker
  const gi = process.argv.indexOf('--growth');
  if (gi >= 0) { for (const k of Object.keys(PVP_SKILL_GROWTH)) delete PVP_SKILL_GROWTH[k]; Object.assign(PVP_SKILL_GROWTH, JSON.parse(readFileSync(process.argv[gi + 1], 'utf8'))); }
  if (rules === 'old') {
    // the rules before the balance fix: no sudden death, no margin, no barrier / defence / stat caps, no control DR
    Object.assign(PVP_RULES, { margin: 0, startBarrier: 10, sd: { def: 0, heal: 0 }, cc: { window: 6, steps: new Array(1000).fill(1) }, ultGap: 0 });
    Object.assign(CAPS, { def: 1e9, evade: 10, lifesteal: 10, regen: 10, thorns: 10 });
  }
  for (const kv of sets.split(',').filter(Boolean)) {
    const [k0, v] = kv.split('=');
    const roots: Record<string, unknown> = { heft: HEFT, caps: CAPS, cre: CREATURE_RULES, skill: SKILLS, minion: MINIONS, arch: ARCH, rider: SPELL_RIDER, sg: PVP_SKILL_GROWTH, tune: PVP_TUNE, mt: PVP_MODE_TUNE };
    const pre = Object.keys(roots).find(r => k0.startsWith(r + '.')) ?? '';
    const path = (pre ? k0.slice(pre.length + 1) : k0).split('.');
    let o = (pre ? roots[pre] : PVP_RULES) as Record<string, unknown>;
    for (const p of path.slice(0, -1)) o = (o[p] ??= pre === 'mt' ? [0, 0] : {}) as Record<string, unknown>;
    o[path[path.length - 1]] = v === 'true' ? true : v === 'false' ? false : Number(v);
  }
}

// ------------------------------------------------------------------ fights
export type Mode = 'lane' | 'duel' | 'guild3' | 'brawl4';
export interface PvpRes { aWin: boolean; time: boolean; t: number; a: number; b: number; by?: 'dmg' | 'tie'; sd?: number }

/** A vs B in one PvP mode; A = attacker / left / team 0 / alliance A */
export function pvp(mode: Mode, A: PartyMember[], B: PartyMember[], seed: string): PvpRes {
  if (mode === 'lane') {
    const s = createPvp(snapOf(A), snapOf(B), seed);
    simulate(s, 100);
    return { aWin: s.result === 'win', time: s.pvp!.end === 'time', t: s.time, a: s.pvp!.a ?? 0, b: s.pvp!.b ?? 0, by: s.pvp!.by, sd: s.sd ?? 0 };
  }
  if (mode === 'duel') {
    const s = createIsoPvp(snapOf(A), snapOf(B), seed);
    let n = 0;
    while (s.phase !== 'done' && n++ < 110 / DT) fieldTick(s);
    return { aWin: s.result === 'win', time: s.pvp!.end === 'time', t: s.time, a: s.pvp!.a ?? 0, b: s.pvp!.b ?? 0, by: s.pvp!.by, sd: s.sd ?? 0 };
  }
  if (mode === 'guild3') {
    // three squads of the same team per alliance (a guild of one build)
    const sq = (P: PartyMember[], al: 0 | 1) => [0, 1, 2].map(j => P.map(m => ({ ...m, knight: { ...m.knight, uuid: gwPrefix(al, j) + m.knight.uuid }, bonus: m.bonus })));
    const s = createGuildBattle(sq(A, 0), sq(B, 1), seed);
    let n = 0;
    while (s.phase !== 'done' && n++ < 160 / DT) fieldTick(s);
    return { aWin: gwWinner(s) === 0, time: s.field.ended === 'time', t: s.time, a: hpShare(s, 'p'), b: hpShare(s, 'f1') };
  }
  // brawl4: A against three copies of B (does one A team outlast a room of B?) -> A "wins" when it places 1st
  const teams = [A, B, B, B].map((P, i) => P.map(m => ({ ...m, knight: { ...m.knight, uuid: `t${i}:` + m.knight.uuid } })));
  const s = createBrawl(teams, seed);
  let n = 0;
  while (s.phase !== 'done' && n++ < 160 / DT) fieldTick(s);
  const places = brawlPlaces(s);
  return { aWin: places[0] === 0, time: s.field.ended === 'time', t: s.time, a: hpShare(s, 'p'), b: 0 };
}

/** a boss floor fight: party vs the floor's big (or mini) boss encounter at that floor */
export function bossFight(party: PartyMember[], encId: string, floor: number, seed: string): { win: boolean; t: number; hpLeft: number; dead: number; s: BattleState } {
  const enc = ENCOUNTERS.find(e => e.id === encId)!;
  const s = createBattle(party, enc, floor, seed);
  simulate(s);
  const ks = s.units.filter(u => u.side === 'p' && !u.minion);
  const hp = ks.reduce((n, u) => n + (u.alive ? u.hp : 0), 0), max = ks.reduce((n, u) => n + u.maxHp, 0);
  return { win: s.result === 'win', t: s.time, hpLeft: hp / max, dead: ks.filter(u => !u.alive).length, s };
}

/** skills of a class (plain level-1 definitions) flattened to effects */
export function classEffects(c: string): Effect[] {
  const cl = CLASSES[c];
  const ids = [...cl.skills, ...(cl.ultX ? [cl.ultX] : [])];
  return ids.flatMap(id => SKILLS[id]?.effects ?? []);
}

export const fmt = (x: number, d = 0) => x.toFixed(d);
export const pc = (x: number) => `${Math.round(x * 100)}%`;
/** 95% normal-approximation half-width of a rate, in points */
export const ci = (p: number, n: number) => Math.round(196 * Math.sqrt(Math.max(1e-9, p * (1 - p)) / Math.max(1, n)));
export type { FieldState };

// ------------------------------------------------------------------ worker pool (same bundle runs as main and workers)
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
export { isMainThread };
/** run jobs over worker threads (AUDIT_WORKERS, default min(3, cores)); each worker calls the same `run` */
export function serveWorker<J, R>(run: (j: J) => R) {
  if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: J[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));
}
export async function runPool<J, R>(jobs: J[], batch = 4, onProgress?: (done: number) => void): Promise<R[]> {
  const n = Math.max(1, Math.min(Number(process.env.AUDIT_WORKERS) || Math.min(3, cpus().length), 8));
  const out: R[] = new Array(jobs.length);
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((ok, fail) => {
    // workers see the same command line (scripts read their options at the top level, in every thread)
    const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) });
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); ok(); return; }
      const start = next; next = Math.min(jobs.length, next + batch);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: R[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); done += m.res.length; onProgress?.(done); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}
