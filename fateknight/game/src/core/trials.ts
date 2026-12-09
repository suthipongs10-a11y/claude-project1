/**
 * ทดสอบประจำตระกูล (family trials): a fixed ladder of challenge stages per knight family.
 *
 * - Ladders exist for every family that has a summonable knight right now: the list is read from the
 *   summon pool, so a family added to CLASSES (dragon, ...) gets its ladder with no change here.
 * - Team rule: at least TRIAL_MIN_FAMILY knights of the family (the team is at most 5, so they are
 *   always the majority). No permadeath and no injuries: HP and Death's Door do not carry out.
 * - Stages reuse the tower's encounters and bosses at a fixed stat tier (the floor fed to
 *   createBattle). Which of a stage's encounters a family meets is fixed per family.
 *   Each stage has a recommended level: tiers were set by sim so that a Rare, growth-B team with no
 *   gear or Fate wins a little over half the time at that level (tier = ~82% of the tier where it
 *   wins half, 90% for the two boss stages). A trial is one fight at full HP, so its tier is much
 *   higher than the tower floor a team of that level climbs through.
 * - Rewards follow the recommended level, not the tier: a won stage pays TRIAL_EXP_SHARE of a tower
 *   battle's team EXP at that level (the floor such a team is climbing) and TRIAL_GOLD_SHARE of its gold.
 * - First clear (free to attempt): Fate Stones + EXP Crystals; stages 5 and 10 also give the family
 *   crest (ตราตระกูล), a permanent HP/ATK bonus for that family's knights. Replays cost a training
 *   token and pay only EXP and some gold, below a tower battle of the same tier.
 */
import type { Bonus } from './battle';
import { CLASSES, ENCOUNTERS, ENEMIES, type EncounterDef } from './data';
import { DEX_FAMILIES } from './dex';
import { battleExp, battleLoot, SUMMON_POOL, type NodeKind } from './meta';
import { SYNERGIES } from './synergy';

export const TRIAL_MIN_FAMILY = 3;
export const TEAM_MAX = 5;
/** share of a tower battle's team EXP / gold that a won trial pays (first clear or replay) */
export const TRIAL_EXP_SHARE = 0.5;
export const TRIAL_GOLD_SHARE = 0.5;
/** stages that grant a crest level on first clear; each level = +CREST_PCT HP and ATK for the family */
export const CREST_STAGES = [5, 10];
export const CREST_PCT = 0.03;

export interface TrialStage {
  n: number;
  name: string;
  /** recommended knight level; rewards are those of a tower battle at this floor */
  level: number;
  /** stat tier of the foes (the floor fed to createBattle) */
  tier: number;
  boss?: boolean;
  /** encounter ids; a family always meets the same one */
  encs: string[];
}

export const TRIAL_STAGES: TrialStage[] = [
  { n: 1, name: 'ปฐมบท', level: 3, tier: 20, encs: ['F2_A', 'F2_B'] },
  { n: 2, name: 'ศรเงา', level: 5, tier: 15, encs: ['F3_A', 'F3_B'] },
  { n: 3, name: 'กำแพงกระดูก', level: 8, tier: 20, encs: ['F4_B', 'F4_A'] },
  { n: 4, name: 'เขี้ยวพงลึก', level: 11, tier: 20, encs: ['F6_B', 'F6_A'] },
  { n: 5, name: 'อัศวินหนาม', level: 14, tier: 23, boss: true, encs: ['F5_BOSS'] },
  { n: 6, name: 'ม่านพิษ', level: 18, tier: 27, encs: ['F7_A', 'F7_B'] },
  { n: 7, name: 'ทหารยามหนาม', level: 22, tier: 28, encs: ['F8_B', 'F8_A'] },
  { n: 8, name: 'ฝูงคลั่ง', level: 27, tier: 34, encs: ['F9_A', 'F7_B'] },
  { n: 9, name: 'พิธีป่าลึก', level: 33, tier: 37, encs: ['F8_A', 'F8_B'] },
  { n: 10, name: 'ผู้พิทักษ์พงหนาม', level: 40, tier: 41, boss: true, encs: ['F10_BOSS'] },
];

export interface TrialReward { fateStones: number; expCrystals: number; crest: boolean }

/** one-time reward for clearing stage n the first time */
export function firstClearReward(n: number): TrialReward {
  return {
    fateStones: (n % 2 === 0 ? 1 : 0) + (CREST_STAGES.includes(n) ? 1 : 0),
    expCrystals: 1 + Math.floor((n - 1) / 3),
    crest: CREST_STAGES.includes(n),
  };
}

const kindOf = (st: TrialStage): NodeKind => (st.boss ? 'boss' : 'battle');
/** team EXP of a won trial (split between every knight on the team: nobody falls here) */
export const trialExp = (st: TrialStage) => Math.round(battleExp(st.level, kindOf(st)) * TRIAL_EXP_SHARE);
/** gold of a won trial (first clear or replay) */
export const trialGold = (st: TrialStage) => Math.round(battleLoot(st.level, kindOf(st)).gold * TRIAL_GOLD_SHARE);

// ------------------------------------------------------------------ families
export interface TrialFamily { id: string; name: string; icon: string; synergy?: string; classes: string[] }

/** families with at least one summonable knight, in collection-book order (new families appear by themselves) */
export function trialFamilies(): TrialFamily[] {
  const by = new Map<string, string[]>();
  for (const id of SUMMON_POOL) {
    const f = CLASSES[id]?.family;
    if (f) by.set(f, [...(by.get(f) ?? []), id]);
  }
  const order = (f: string) => { const i = DEX_FAMILIES.findIndex(([x]) => x === f); return i < 0 ? 999 : i; };
  return [...by.keys()].sort((a, b) => order(a) - order(b) || a.localeCompare(b)).map(id => {
    const syn = SYNERGIES.find(s => s.family === id);
    return { id, name: DEX_FAMILIES.find(([x]) => x === id)?.[1] ?? id, icon: syn?.icon ?? '✦', synergy: syn?.name, classes: by.get(id)! };
  });
}

export const familyOf = (classId: string) => CLASSES[classId]?.family;

/** small stable hash so each family meets a fixed but different mix of encounters */
function famHash(f: string): number {
  let h = 7;
  for (const ch of f) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export function stageEncounter(family: string, st: TrialStage): EncounterDef {
  const id = st.encs[famHash(family) % st.encs.length];
  return ENCOUNTERS.find(e => e.id === id)!;
}

/** foe names of a stage for the preview (boss first) */
export function stageFoes(family: string, st: TrialStage): string[] {
  const ids = stageEncounter(family, st).slots.filter((x): x is string => !!x);
  ids.sort((a, b) => +!!ENEMIES[b].boss - +!!ENEMIES[a].boss);
  return ids.map(id => ENEMIES[id].nameTh);
}

// ------------------------------------------------------------------ team rule + crest
export function familyCount(classIds: string[], family: string): number {
  return classIds.filter(c => familyOf(c) === family).length;
}

/** why this team may not enter the family's trial (undefined = it may) */
export function trialTeamBlock(classIds: string[], family: string): string | undefined {
  if (!classIds.length) return 'ยังไม่ได้จัดทีม';
  if (classIds.length > TEAM_MAX) return `ทีมได้ไม่เกิน ${TEAM_MAX} คน`;
  const n = familyCount(classIds, family);
  if (n < TRIAL_MIN_FAMILY) return `ต้องมีอัศวินตระกูลนี้อย่างน้อย ${TRIAL_MIN_FAMILY} คน (ตอนนี้ ${n})`;
  return undefined;
}

/** crest level earned from the stages cleared so far (0..CREST_STAGES.length) */
export const crestLevel = (cleared: number) => CREST_STAGES.filter(n => cleared >= n).length;

export function applyCrest(b: Bonus, level: number) {
  if (level <= 0) return;
  b.hpPct += CREST_PCT * level;
  b.atkPct += CREST_PCT * level;
}
