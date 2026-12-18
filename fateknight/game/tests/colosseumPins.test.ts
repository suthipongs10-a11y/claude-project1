/**
 * Byte-for-byte pins of the Colosseum (สนามโคลอสเซียม, core/colosseum.ts): ten generated gladiators (one knight each, at
 * five power levels (one per tier), from fixed keys) against the boss a fixed seed draws, run to the end. A digest is the result, the time in
 * ticks and an FNV-1a hash of the whole final state. They move only when the colosseum's own numbers move (COLOSSEUM.scale,
 * COLOSSEUM.trim, the ring, the boss pick) or a shared rule the fight uses does: then re-pin on purpose and say why.
 * Every OTHER mode's pins (tests/brawlPins, isoQuestPins, arena, duel, tourney, tower, quests) are untouched by this mode: it
 * adds code, it changes no shared rule.
 */
import { describe, expect, it } from 'vitest';
import { DT } from '../src/core/battle';
import { bossOf, coloBots, coloSimulate, COLOSSEUM, createColosseum, type ColoMatchInit, type Gladiator } from '../src/core/colosseum';
import type { FieldState } from '../src/core/field/field';

function pinDigest(s: FieldState): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.field.ended}/${s.result}/${Math.round(s.time / DT)}/${(h >>> 0).toString(16)}`;
}

function matchOf(seed: string, power: number, tier: number): ColoMatchInit {
  const you = coloBots(seed, power, 1, COLOSSEUM.size, i => `${seed}|you${i}`)[0];
  const others = coloBots(seed, power, COLOSSEUM.size - 1, COLOSSEUM.size, i => `${seed}|b${i}`);
  const gl: Gladiator[] = [{ name: 'you', kind: 'you', power: you.snap.power, snap: you.snap },
    ...others.map(o => ({ name: o.name, kind: 'bot' as const, power: o.snap.power, snap: o.snap, rating: o.rating }))];
  return { id: 'p', seed, gladiators: gl, tier };
}

export function coloPinRuns(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [tag, power, tier] of [['p500', 500, 1], ['p1500', 1500, 2], ['p3000', 3000, 3], ['p6000', 6000, 4], ['p15000', 15000, 5]] as const) {
    for (const k of [1, 2]) {
      const seed = `colo-pin-${tag}-${k}`;
      const s = createColosseum(matchOf(seed, power, tier));
      coloSimulate(s, COLOSSEUM.fight.limit + 5);
      out[`${tag}-${k}-${bossOf(seed, tier)}`] = pinDigest(s);
    }
  }
  return out;
}

// Re-pinned for the accessory refine rule (HANDOFF 9.33): generated gladiators of power 1500+ wear refined gear, whose
// base stats / ring affixes / ring blessing changed, and the boss scales with their power; both p500 fights (+0 gear) did not move.
// Two single seeds flipped from a clear to a time-out; over 120 fights per band the home-tier rates did not move (see 9.33)
const PINNED: Record<string, string> = {
  'p500-1-B_N09': 'time/loss/7201/2d5c999b', 'p500-2-B_MEDUSA': 'time/loss/7201/86b47202',
  'p1500-1-B_MEDUSA': 'time/loss/7201/13468de8', 'p1500-2-B_N28': 'time/loss/7201/34a795f9',
  'p3000-1-B_N48': 'time/loss/7201/3ee50ce3', 'p3000-2-B_N08': 'wipe/loss/5926/8f4d5164',
  'p6000-1-B_ICE_DRAGON': 'time/loss/7201/603b1e7c', 'p6000-2-B_ICE_DRAGON': 'time/loss/7201/acfcebcf',
  'p15000-1-B_FIRE_DRAGON': 'wipe/loss/2832/7f88ee8a', 'p15000-2-B_FIRE_DRAGON': 'wipe/loss/7018/eb23d979',
};

describe('colosseum fights are byte-identical run to run', () => {
  it('ten generated gladiators against the seed\'s boss at five power levels (one per tier) replay exactly as pinned', () => {
    const got = coloPinRuns();
    expect(Object.keys(got)).toHaveLength(10);
    expect(got).toEqual(PINNED);
  }, 120_000);
});
