/**
 * Regression for the arena's engine hook (BattleState.pvp, core/battle.ts): tower, quest and camp-spar fights
 * must come out byte for byte as they did before the hook existed. The digests below were taken from the
 * engine before the arena was added (same parties, encounters and seeds); a change here means a non-arena
 * fight changed, which must never happen silently.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { createQuestBattle, questSimulate, type QuestSpec } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { applySynergies } from '../src/core/synergy';

const IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];
function party(level: number, rarity: number, tag: string): PartyMember[] {
  const r = new Rng(seedState('reg-' + tag));
  const out = IDS.map((c, slot) => ({ knight: rollKnight(r, c, `${tag}${slot}`, rarity, level), slot, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, IDS);
  return out;
}
/** FNV-1a over the final state and every event: any difference in the fight changes it */
function digest(s: BattleState, ev: unknown[]): string {
  // the damage-taken counter (Unit.tally.taken, added later for the summary card) is presentation only: left out
  const strip = (v: unknown) => JSON.stringify(v, (k, x) => (k === 'taken' ? undefined : x));
  const str = strip(s) + strip(ev);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time * 60)}/${(h >>> 0).toString(16)}`;
}

const TOWER: [string, number, number, string][] = [
  ['F1_A', 1, 2, 't1'], ['F5_BOSS', 5, 6, 't5'], ['F10_BOSS', 10, 11, 't10'], ['F10_BOSS', 10, 7, 't10b'],
];
const QUEST: QuestSpec = {
  type: 'hold', zone: 'woods', tier: 6, hp: 1, atk: 1, waves: [[null, 'E_HOLLOW_SQUIRE'], ['E_HOLLOW_SQUIRE', null, 'E_HOLLOW_SQUIRE']],
  every: 8, holdSec: 30, mods: ['storm', 'fog', 'frenzy'], cond: {},
};

/** digests captured before the arena existed (see the file comment). The three boss fights (F5_BOSS, F10_BOSS)
 *  were re-pinned once on purpose with the boss kits (docs/BOSS_SKILL_RESEARCH_TH.md "ที่ทำจริง"): new moves,
 *  BOSS_CC caps; every non-boss fight is unchanged */
// re-pinned with the PvP balance rules (docs/BALANCE_RULES_TH.md) and again with round 2 (family tools, spell riders,
// per-class PvP tuning): only the PvP / spar fights moved
// Re-pinned for the boss enrage (HANDOFF 9.8): only fights with a big boss pushed below 30% HP moved (the two floor-10
// Briar Warden fights: enrage, its wolves and drain); the spar, the quest and the other tower fights are unchanged.
// re-pinned for the tower depth change (HANDOFF 9.12): every big boss gained a signature slam / spell in its move cycle, so fights against it replay differently (tower:F10_BOSS t10 / t10b); no PvP, arena, duel, tourney or brawl digest moved
const GOLDEN: Record<string, string> = {"tower:F1_A:t1":"win/530/e1635958","tower:F5_BOSS:t5":"win/2337/7b2fa462","tower:F10_BOSS:t10":"loss/3500/c5a8ce58","tower:F10_BOSS:t10b":"loss/2920/43654ae7","quest":"win/914/86992bb9","spar":"loss/4049/1f05c066"};

function compute(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [enc, floor, level, seed] of TOWER) {
    const e = ENCOUNTERS.find(x => x.id === enc);
    if (!e) throw new Error(`no encounter ${enc}`);
    const s = createBattle(party(level, 1, seed), e, floor, seed);
    out[`tower:${enc}:${seed}`] = digest(s, simulate(s));
  }
  const q = createQuestBattle(QUEST, party(8, 1, 'q'), 'reg-quest');
  out.quest = digest(q, questSimulate(q));
  const sp = createSpar(party(12, 2, 'sa'), party(12, 2, 'sb'), 'reg-spar');
  out.spar = digest(sp, simulate(sp));
  return out;
}

describe('arena engine hook leaves every other fight unchanged', () => {
  it('tower, quest and spar fights match the pre-arena digests', () => {
    expect(compute()).toEqual(GOLDEN);
  });
});
