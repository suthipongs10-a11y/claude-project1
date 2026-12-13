/**
 * Byte-for-byte pins taken BEFORE the iso escort quest (core/field/escort.ts) was added: the PvE trial
 * (game/isoTrial.ts), the iso duel (core/isoPvp.ts), every lane quest type (core/questBattle.ts) and a lane tower
 * fight must replay exactly as they did. The escort hooks in core/field/field.ts are all gated on fields only an
 * escort fight sets, so none of these may move.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS } from '../src/core/data';
import { fieldSimulate } from '../src/core/field/field';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { createQuestBattle, questSimulate, type MissionType } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { createIsoPvp } from '../src/core/isoPvp';
import { snapOf } from '../src/core/arena';
import { genSpec } from '../src/game/quests';
import { isoBattle } from '../src/game/isoTrial';

export function pinDigest(s: BattleState, ev: unknown[] = []): string {
  const str = JSON.stringify(s) + JSON.stringify(ev);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time * 60)}/${(h >>> 0).toString(16)}`;
}
function team(tag: string, level: number, rarity: number, n = 5): PartyMember[] {
  const r = new Rng(seedState('pin-' + tag));
  const ids = Array.from({ length: n }, () => r.pick(SUMMON_POOL));
  const front = [0, 1], back = [2, 3, 4];
  const out = ids.map((c, i) => ({ knight: rollKnight(r, c, `${tag}${i}`, rarity, level), slot: (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}

const LANE_TYPES: MissionType[] = ['hunt', 'boss', 'escort', 'hold', 'restrict', 'twin', 'duel', 'ritual', 'cart'];

export function pinRuns(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [floor, lvl, rar, boss] of [[6, 8, 1, false], [10, 14, 2, true], [24, 26, 2, false], [45, 50, 3, true]] as const) {
    const s = isoBattle(team(`t${floor}`, lvl, rar), floor, `pin-trial-${floor}`, { boss });
    out[`trial-${floor}`] = pinDigest(s, fieldSimulate(s));
  }
  for (const [lvl, rar] of [[20, 2], [40, 3]] as const) {
    const s = createIsoPvp(snapOf(team(`a${lvl}`, lvl, rar)), snapOf(team(`b${lvl}`, lvl, rar)), `pin-duel-${lvl}`);
    out[`duel-${lvl}`] = pinDigest(s, fieldSimulate(s, 200));
  }
  for (const type of LANE_TYPES) for (const rank of [0, 3]) {
    const r = new Rng(seedState(`pin-q-${type}-${rank}`));
    const { spec } = genSpec(r, { seed: 'pin', floor: 20, families: [] }, type, rank, rank >= 3);
    const p = team(`q${type}${rank}`, 20, 2, type === 'duel' ? 1 : spec.ward ? 4 : 5).map((m, i) => ({ ...m, slot: spec.ward && m.slot === spec.ward.slot ? [0, 1, 2, 3, 4].find(x => x !== spec.ward!.slot && x > i) ?? 4 : m.slot }));
    const s = createQuestBattle(spec, p, `pin-q-${type}-${rank}`);
    out[`quest-${type}-${rank}`] = pinDigest(s, questSimulate(s));
  }
  const lane = createBattle(team('lane', 12, 2), ENCOUNTERS[7], 12, 'pin-lane');
  out.lane = pinDigest(lane, simulate(lane));
  return out;
}

/** taken from the code as it was before the escort quest (commit 3767777). Re-pinned on purpose with the summoner
 *  creatures (docs/SUMMON_BEASTS_TH.md): only the five fights with a summoner knight in them moved (trial-6,
 *  quest-boss-3, quest-escort-0 / 3, quest-hunt-3); every other pin stayed byte-identical. Re-pinned again with the
 *  PvP balance rules (docs/BALANCE_RULES_TH.md): the PvP duels (duel-20 / 40: sudden death, margin, caps, control DR, ultimate gap, archetype tools; round 2: spell riders, breakers, per-class tuning)
 *  and the summoner fights (trial-6, quest-boss-3 / escort-3 / hunt-3: a creature renewed, a legend at most every
 *  15 s, the shade's barrier 20%); every other PvE pin stayed byte-identical. Round 6 (front-liner penetration cap
 *  in PvP): duel-40 moved (still a loss). Round 8 (front-liners on the iso field shrug off creature taunts and take
 *  less from area magic): duel-40 moved again (still a loss).
 * Re-pinned for the harder quest team conditions (HANDOFF_TH 9.9): all nine rank-A lane entries (quest-*-3) and quest-restrict-0 moved because `genSpec` now draws a writ's
 *  conditions on a stream of its own (new kinds, counts per rank) and a condition no longer divides the foes' strength.
 *  Nothing in the engine moved: this same code, fed the specs the generator made before (the `spec` objects of the
 *  commit before this change), reproduces every old digest byte for byte, and every rank-D spec except restrict's own
 *  team condition is identical old and new. The trial, duel and lane pins did not move */
const PINNED: Record<string, string> = {
  // Re-pinned for the boss enrage (HANDOFF 9.8): only fights with a big boss pushed below 30% HP moved: trial-10 (the floor-10 big boss)
  // and quest-boss-3 (a big-boss writ). The iso duel and every other pin are unchanged.
// re-pinned for the tower depth change (HANDOFF 9.12): every big boss gained a signature slam / spell in its move cycle, so fights against it replay differently (trial-10 and quest-boss-3 face that boss); no PvP, arena, duel, tourney or brawl digest moved
  'trial-6': 'win/4767/8b1aeac7', 'trial-10': 'loss/8200/a1666246', 'trial-24': 'win/4732/699cb987', 'trial-45': 'loss/10678/b800de91',
  'duel-20': 'win/2880/a9d67b64', 'duel-40': 'loss/3365/4fe67ad9',
  'quest-hunt-0': 'win/2470/f6f984ec', 'quest-hunt-3': 'win/2443/edd0f4bc', 'quest-boss-0': 'win/1462/844495f6', 'quest-boss-3': 'loss/2026/9ad4f90c',
  'quest-escort-0': 'win/1210/a3e8673c', 'quest-escort-3': 'loss/2128/cb86d95', 'quest-hold-0': 'win/2323/6e374a7c', 'quest-hold-3': 'win/4048/806202d5',
  'quest-restrict-0': 'win/1302/96d26289', 'quest-restrict-3': 'loss/2719/650eaf07', 'quest-twin-0': 'win/1855/cc4c69c0', 'quest-twin-3': 'loss/2324/cf50fb86',
  'quest-duel-0': 'loss/995/182df36b', 'quest-duel-3': 'loss/1046/64399b98', 'quest-ritual-0': 'win/1217/b8e89755', 'quest-ritual-3': 'loss/1140/c83cad79',
  'quest-cart-0': 'win/2767/58184c95', 'quest-cart-3': 'win/3901/4644957b',
  lane: 'win/1128/41bc805',
};

describe('older fights are byte-identical after the iso escort quest', () => {
  it('PvE trial, iso duel, every lane quest type and a lane tower fight replay exactly as before', () => {
    const got = pinRuns();
    expect(got).toEqual(PINNED);
  });
});
