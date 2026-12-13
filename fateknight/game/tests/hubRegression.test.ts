/**
 * Regression for the hub-features work (docs/HUB_FEATURES_TH.md): the battle engine gained a presentation-only
 * counter (`Unit.tally.taken`, damage taken, read by the floor-end summary card) and tower.ts gained the sweep
 * (game/sweep.ts) and the power check (core/powerCheck.ts). None of that may change a fight or a climb.
 *
 * The digests below were captured on the engine BEFORE those changes (same parties, encounters and seeds).
 * The digest drops the new counter (`stripNew`) and otherwise hashes the whole final state, every event, and
 * for the climbs the whole profile after the run, so any difference in an outcome, a drop or a level shows up.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { createQuestBattle, questSimulate, type QuestSpec } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { applySynergies } from '../src/core/synergy';
import { createPvp, snapOf } from '../src/core/arena';
import { commitRng, newProfile, nextId, rng, toRec, type Profile } from '../src/game/profile';
import { chooseNode, closeRun, finishBattle, floorNodes, leaveShop, startRun } from '../src/game/tower';
import { setQuestClock } from '../src/game/quests';

function party(ids: string[], level: number, rarity: number, tag: string): PartyMember[] {
  const r = new Rng(seedState('hubreg-' + tag));
  const out = ids.map((c, slot) => ({ knight: rollKnight(r, c, `${tag}${slot}`, rarity, level), slot, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}
/** the counters added by this work, removed before hashing (they are presentation only) */
function stripNew(v: unknown): unknown {
  return JSON.parse(JSON.stringify(v, (k, x) => (k === 'taken' ? undefined : x)));
}
function fnv(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16);
}
const digest = (s: BattleState, ev: unknown[]) => `${s.result}/${Math.round(s.time * 60)}/${fnv(JSON.stringify(stripNew(s)) + JSON.stringify(stripNew(ev)))}`;

const A = ['K003', 'K001', 'K031', 'K021', 'K062'];
const B = ['K010', 'K040', 'K052', 'K024', 'K070'];
const TOWER: [string, string[], number, number, number, string][] = [
  ['F1_A', A, 1, 2, 0, 'a1'], ['F3_B', B, 7, 4, 1, 'b3'], ['F5_BOSS', A, 5, 7, 1, 'a5'], ['W6_A', B, 20, 18, 2, 'b16'],
  ['F10_BOSS', B, 10, 12, 2, 'b10'], ['H8_A', A, 32, 30, 2, 'a28'], ['F10_BOSS', A, 50, 45, 3, 'a50'],
];
const QUEST: QuestSpec = {
  type: 'hold', zone: 'woods', tier: 9, hp: 1, atk: 1, waves: [[null, 'E_HOLLOW_SQUIRE'], ['E_HOLLOW_SQUIRE', null, 'E_HOLLOW_SQUIRE']],
  every: 8, holdSec: 30, mods: ['storm', 'fog', 'frenzy'], cond: {},
};

/** a whole climb through the game functions: always the first fight on the floor, rests otherwise */
function climb(seed: string, level: number, rarity: number, base: number): string {
  const p: Profile = newProfile(seed);
  const r = rng(p);
  p.roster = []; p.formation = [null, null, null, null, null];
  A.forEach((c, i) => { const k = toRec(p, rollKnight(r, c, nextId(p, 'k'), rarity, level)); p.roster.push(k); p.formation[i] = k.uuid; });
  commitRng(p, r);
  p.stats.highestFloor = base;
  if (startRun(p, base)) throw new Error('start');
  for (let guard = 0; guard < 40 && p.run && !p.run.done; guard++) {
    const nodes = floorNodes(p.run);
    let i = nodes.findIndex(n => n.kind === 'battle' || n.kind === 'boss');
    if (i < 0) i = nodes.findIndex(n => n.kind === 'rest');
    if (i < 0) i = nodes.findIndex(n => n.kind === 'shop');
    if (chooseNode(p, i)) throw new Error('node');
    if (p.run.shop && !p.run.shop.closed) leaveShop(p);
    if (p.run.battle) { simulate(p.run.battle.state); finishBattle(p); }
  }
  closeRun(p);
  const s = JSON.stringify(stripNew(p));
  return `${p.stats.highestFloor}/${p.fallen.length}/${fnv(s)}`;
}

function compute(): Record<string, string> {
  setQuestClock(() => Date.UTC(2026, 11, 10, 6)); // writ drops read the clock: fixed so the climbs are repeatable
  const out: Record<string, string> = {};
  for (const [enc, ids, floor, level, rarity, seed] of TOWER) {
    const e = ENCOUNTERS.find(x => x.id === enc);
    if (!e) throw new Error(`no encounter ${enc}`);
    const s = createBattle(party(ids, level, rarity, seed), e, floor, seed);
    out[`tower:${enc}:${seed}`] = digest(s, simulate(s));
  }
  const q = createQuestBattle(QUEST, party(A, 10, 1, 'q'), 'hubreg-quest');
  out.quest = digest(q, questSimulate(q));
  const sp = createSpar(party(A, 14, 2, 'sa'), party(B, 14, 2, 'sb'), 'hubreg-spar');
  out.spar = digest(sp, simulate(sp));
  const pv = createPvp(snapOf(party(A, 25, 2, 'pa')), snapOf(party(B, 25, 2, 'pb')), 'hubreg-pvp');
  out.pvp = digest(pv, simulate(pv));
  out['climb:0'] = climb('hubreg-c0', 8, 1, 0);
  out['climb:10'] = climb('hubreg-c10', 22, 2, 10);
  setQuestClock(undefined);
  return out;
}

/** captured before the hub-features changes (see the file comment) */
// re-pinned once on purpose with the boss kits (docs/BOSS_SKILL_RESEARCH_TH.md "ที่ทำจริง"): only the boss fights
// (F5_BOSS, F10_BOSS) and the two climbs, which pass through boss floors, changed; every other entry is unchanged
// re-pinned with the PvP balance rules (docs/BALANCE_RULES_TH.md) and again with round 2 (family tools, spell riders,
// per-class PvP tuning): only the PvP / spar fights moved
// climb:0 re-pinned when S / SS writs were made harder (quests.ts RANK_HARD): the climb finds such a writ, whose
// foe multiplier is stored in the profile; with RANK_HARD all 1 the old digest comes back. No fight moved.
// climb:0 re-pinned again for the harder quest team conditions (HANDOFF_TH 9.9): the same found writ (d-hubreg-c0-run0-f5-boss)
// now carries other conditions (maxKnights 4, noDeaths), foes 1.955 -> 2.346 (no longer divided by the conditions' cost), and
// its reward items / stone / ore are other random rolls (the writ stream consumes fewer draws before the reward). Diffing the
// whole profile JSON before and after: the ONLY differing paths are under quests.held[0] (spec.hp, spec.atk, spec.cond, reward);
// knights, gold, items, run, stats are identical. climb:10 and every fight did not move.
// ... and once more when a writ only needs two qualifying knights to carry a condition (quests.ts FEASIBLE_MIN): same writ, its cond
// Re-pinned for the boss enrage (HANDOFF 9.8): only fights with a big boss pushed below 30% HP moved: the Briar Warden
// fights (b10; a50 also carries the deep big-boss wall, battle.ts BOSS_WALL, as it stands past floor 40). The spar,
// pvp, quest, the other tower fights and both climbs are unchanged.
// re-pinned for the tower depth change (HANDOFF 9.12): every big boss gained a signature slam / spell in its move cycle, so fights against it replay differently (tower:F10_BOSS b10 / a50 and climb:10, which fights it; pvp unchanged); climb:10 also plays floor-10 depth rules (retinue 2, BOSS_DEPTH) through tower.ts nodeBattle; no PvP, arena, duel, tourney or brawl digest moved
// climb:10 re-pinned for the painted-boss work (HANDOFF 9.14): BOSS_DEPTH rows 20 / 30 were retuned (0.93 -> 0.98, 0.85 -> 0.9, so the natural-mix big bosses of floors 20 / 30 sit near 30% / 40%), and the climb
// fights the floor-20 boss (Grayfang). Only that climb moved; every single fight, the PvP / spar / quest digests and climb:0 are unchanged.
const GOLDEN: Record<string, string> = {"tower:F1_A:a1":"win/645/1b0c9920","tower:F3_B:b3":"win/1015/fe708903","tower:F5_BOSS:a5":"win/2119/2a0096a1","tower:W6_A:b16":"win/1020/b5341653","tower:F10_BOSS:b10":"win/1654/c7d535f3","tower:H8_A:a28":"win/1088/cd83e512","tower:F10_BOSS:a50":"loss/2157/5cbc4115","quest":"win/1011/2a152463","spar":"loss/2885/34d82a05","pvp":"loss/2461/69cc748d","climb:0":"7/5/b86126c3","climb:10":"18/5/739f8f8b"};

describe('hub features leave every fight and climb unchanged', () => {
  it('fights and whole climbs match the digests captured before the change', () => {
    expect(compute()).toEqual(GOLDEN);
  });
});
