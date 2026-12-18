/**
 * Byte-for-byte pins taken BEFORE the free-for-all (ศึกตะลุมบอน, core/field/brawl.ts) generalised the field sim to N
 * factions: iso escort quests (convoy and hold, two ranks), iso duels / tournament matches from generated teams, and a
 * PvE trial with a boss. Every free-for-all hook in core/field/field.ts and core/battle.ts is gated on a field only a
 * brawl sets (or is exactly equivalent with two sides), so none of these may move. (tests/isoQuestPins.test.ts pins
 * the older trial / duel / lane quest / lane runs the same way.)
 */
import { describe, expect, it } from 'vitest';
import { emptyBonus, type PartyMember } from '../src/core/battle';
import { botSnap } from '../src/core/arena';
import { CLASSES } from '../src/core/data';
import { fieldSimulate } from '../src/core/field/field';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { createQuestBattle, questSimulate, type QuestSpec } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { matchState } from '../src/core/tourney';
import { genSpec } from '../src/game/quests';
import { isoBattle } from '../src/game/isoTrial';
import type { BattleState } from '../src/core/battle';

/** the same digest as tests/isoQuestPins.test.ts (state + events) */
function pinDigest(s: BattleState, ev: unknown[] = []): string {
  const str = JSON.stringify(s) + JSON.stringify(ev);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time * 60)}/${(h >>> 0).toString(16)}`;
}

function party(tag: string, level: number, rarity = 2, n = 5): PartyMember[] {
  const r = new Rng(seedState('bp-' + tag));
  const ids = ['K003', 'K031', ...Array.from({ length: n - 2 }, () => r.pick(SUMMON_POOL))].slice(0, n);
  const front = [0, 1], back = [2, 3, 4];
  const out = ids.map((c, i) => ({ knight: rollKnight(r, c, `${tag}${i}`, rarity, level), slot: (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}
function guardSpec(mode: 'convoy' | 'hold', rank: number): QuestSpec {
  for (let i = 0; i < 80; i++) {
    const { spec } = genSpec(new Rng(seedState(`bp-spec-${mode}-${rank}-${i}`)), { seed: 'bp', floor: 20, families: [] }, 'guard', rank, false);
    if (spec.field!.mode === mode) return spec;
  }
  throw new Error('no spec');
}

export function brawlPinRuns(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const mode of ['convoy', 'hold'] as const) for (const rank of [0, 3]) {
    const s = createQuestBattle(guardSpec(mode, rank), party(`${mode}${rank}`, 22), `bp-esc-${mode}-${rank}`);
    out[`escort-${mode}-${rank}`] = pinDigest(s, questSimulate(s));
  }
  for (const [ra, rb] of [[900, 1000], [1300, 1250], [1700, 1900]] as const) {
    const m = { a: { snap: botSnap(`bp-a${ra}`, ra) }, b: { snap: botSnap(`bp-b${rb}`, rb) }, seed: `bp-t-${ra}-${rb}` };
    const s = matchState(m as never);
    out[`tourney-${ra}-${rb}`] = pinDigest(s, fieldSimulate(s, 200));
  }
  const t = isoBattle(party('trial', 30, 3), 30, 'bp-trial', { boss: true });
  out.trial = pinDigest(t, fieldSimulate(t));
  return out;
}

/** taken from the code as it was before the free-for-all (commit 06339d4). Re-pinned on purpose with the summoner
 *  creatures (docs/SUMMON_BEASTS_TH.md): only tourney-1300-1250, the one match with a summoner knight, moved */
const PINNED: Record<string, string> = {
  'escort-convoy-0': 'win/6398/babbd53a', 'escort-convoy-3': 'loss/5227/e4ca1a1d', 'escort-hold-0': 'win/4357/2c0d339', 'escort-hold-3': 'loss/5623/b7cbcf15',
  // escort-convoy-3 / escort-hold-3 re-pinned for the harder quest team conditions (HANDOFF_TH 9.9): their rank-A specs
  // got other conditions (convoy: dropped noDeaths, gained 'attackers only', foes no longer weakened; hold: a fixed level 18).
  // The same code fed the old specs reproduces the old digests byte for byte; the rank-D escorts and everything else did not move
  // re-pinned with the PvP balance rules (docs/BALANCE_RULES_TH.md) and again with round 2 (family tools, spell riders,
  // per-class PvP tuning): only the PvP / spar fights moved. Round 6 (front-liner penetration cap): tourney-1300-1250
  // moved (still a win). Skill trees for all 18 families: arena bots of level 12+ carry skill levels and picks
  // (core/arena.ts botSnap), and now so do the bots' K061-K180 knights (K113 / K151 / K144 at Lv25, K125 ... at Lv23,
  // K165 at Lv45, K093 / K078 / K108 / K173 at Lv55): tourney-1300-1250 and tourney-1700-1900 moved (same results);
  // the Lv5 / Lv10 bots of tourney-900-1000 and every fight here with level-1 skills stay
  // Re-pinned for the accessory refine rule (HANDOFF 9.33: a refined item's base stat gains at least +1 per level, a
  // refined ring also raises its affixes and blessing): arena bots wear refined gear from rating 1100, so
  // tourney-1300-1250 and tourney-1700-1900 moved (same results); the +0 bots of tourney-900-1000, the escorts and the trial stay
  'tourney-900-1000': 'loss/1916/12864a48', 'tourney-1300-1250': 'win/1981/560b95a', 'tourney-1700-1900': 'loss/1019/f871f87d',
  // Re-pinned for the boss enrage (HANDOFF 9.8): only fights with a big boss pushed below 30% HP moved: the floor-30 boss trial
  // (Imp Broodmother); the duels, tournament matches and escorts are unchanged.
// re-pinned for the tower depth change (HANDOFF 9.12): every big boss gained a signature slam / spell in its move cycle, so fights against it replay differently (the PvE trial against that boss); no PvP, arena, duel, tourney or brawl digest moved
  trial: 'win/11838/52e17acf',
};

describe('older field fights are byte-identical after the free-for-all', () => {
  it('iso escorts, iso duels / tournament matches and a PvE trial replay exactly as before', () => {
    const got = brawlPinRuns();
    expect(got).toEqual(PINNED);
  }, 120_000);
});
