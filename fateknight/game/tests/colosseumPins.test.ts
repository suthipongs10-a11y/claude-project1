/**
 * Byte-for-byte pins of the Colosseum (สนามโคลอสเซียม, core/colosseum.ts): ten generated gladiators (one knight each, at
 * four power levels, from fixed keys) against the boss a fixed seed draws, run to the end. A digest is the result, the time in
 * ticks and an FNV-1a hash of the whole final state. They move only when the colosseum's own numbers move (COLOSSEUM.scale,
 * COLOSSEUM.trim, the ring, the boss pick) or a shared rule the fight uses does: then re-pin on purpose and say why.
 * Every OTHER mode's pins (tests/brawlPins, isoQuestPins, arena, duel, tourney, tower, quests) are untouched by this mode: it
 * adds code, it changes no shared rule.
 */
import { describe, expect, it } from 'vitest';
import { DT } from '../src/core/battle';
import { bossOf, coloBots, COLOSSEUM, createColosseum, type ColoMatchInit, type Gladiator } from '../src/core/colosseum';
import { fieldSimulate, type FieldState } from '../src/core/field/field';

function pinDigest(s: FieldState): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.field.ended}/${s.result}/${Math.round(s.time / DT)}/${(h >>> 0).toString(16)}`;
}

function matchOf(seed: string, power: number): ColoMatchInit {
  const you = coloBots(seed, power, 1, COLOSSEUM.size, i => `${seed}|you${i}`)[0];
  const others = coloBots(seed, power, COLOSSEUM.size - 1, COLOSSEUM.size, i => `${seed}|b${i}`);
  const gl: Gladiator[] = [{ name: 'you', kind: 'you', power: you.snap.power, snap: you.snap },
    ...others.map(o => ({ name: o.name, kind: 'bot' as const, power: o.snap.power, snap: o.snap, rating: o.rating }))];
  return { id: 'p', seed, gladiators: gl };
}

export function coloPinRuns(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [tag, power] of [['p500', 500], ['p1500', 1500], ['p3000', 3000], ['p6000', 6000]] as const) {
    for (const k of [1, 2]) {
      const seed = `colo-pin-${tag}-${k}`;
      const s = createColosseum(matchOf(seed, power));
      fieldSimulate(s, COLOSSEUM.fight.limit + 5);
      out[`${tag}-${k}-${bossOf(seed)}`] = pinDigest(s);
    }
  }
  return out;
}

const PINNED: Record<string, string> = {
  'p500-1-B_N09': 'clear/win/4291/6a23f3e7', 'p500-2-B_MEDUSA': 'clear/win/4374/cdd04349',
  'p1500-1-B_MEDUSA': 'wipe/loss/5327/427b0385', 'p1500-2-B_N28': 'clear/win/5650/810ce4ce',
  'p3000-1-B_N48': 'clear/win/4741/9a933493', 'p3000-2-B_N08': 'wipe/loss/5276/1349e42b',
  'p6000-1-B_N54': 'wipe/loss/4976/49725fc7', 'p6000-2-B_N29': 'clear/win/6178/dc4a554a',
};

describe('colosseum fights are byte-identical run to run', () => {
  it('ten generated gladiators against the seed\'s boss at four power levels replay exactly as pinned', () => {
    const got = coloPinRuns();
    expect(Object.keys(got)).toHaveLength(8);
    expect(got).toEqual(PINNED);
  }, 120_000);
});
