import { describe, expect, it } from 'vitest';
import { botSnap } from '../src/core/arena';
import { simulate } from '../src/core/battle';
import { attackerOf, capBlock, fightResult, ROOM, roomFee, roomFight, roomNet, roomRulesBlock, seriesResult, type RoomFightResult } from '../src/core/duelRoom';

const f = (won: 'a' | 'b' | 'draw', hpA: number, hpB: number): RoomFightResult => ({ att: 'a', won, hpA, hpB, secs: 30 });

describe('ห้องประลอง: the rules', () => {
  it('the fee is the economy\'s 5% (at least 1); a friendly room has none', () => {
    expect(roomFee(0)).toBe(0);
    expect(roomFee(10)).toBe(1);
    expect(roomFee(1000)).toBe(50);
    expect(roomNet(1000)).toBe(950);
    expect(roomNet(ROOM.stake.max)).toBe(19_000);
  });
  it('room numbers are checked', () => {
    expect(roomRulesBlock({ size: 2, cap: 0, stake: 0 })).toBeNull();
    expect(roomRulesBlock({ size: 4, cap: 0, stake: 0 })).toBeTruthy();
    expect(roomRulesBlock({ size: 1, cap: -1, stake: 0 })).toBeTruthy();
    expect(roomRulesBlock({ size: 1, cap: 0, stake: ROOM.stake.max + 1 })).toBeTruthy();
    expect(capBlock(0, 99_999)).toBeNull();
    expect(capBlock(5000, 5000)).toBeNull();
    expect(capBlock(5000, 5001)).toBeTruthy();
  });
  it('more won fights take the room; equal wins go to the HP left; equal again is a draw', () => {
    expect(seriesResult([f('a', 0.5, 0)]).winner).toBe('a');
    expect(seriesResult([f('a', 0.2, 0), f('b', 0, 0.6)]).winner).toBe('b');
    expect(seriesResult([f('a', 0.4, 0), f('b', 0, 0.4)]).winner).toBe('draw');
    expect(seriesResult([f('a', 0.1, 0), f('b', 0, 0.9), f('a', 0.1, 0)]).winner).toBe('a');
    expect(seriesResult([f('draw', 0.3, 0.3)]).winner).toBe('draw');
  });
  it('the left side alternates from seat to seat', () => {
    expect(attackerOf('seed', 0)).not.toBe(attackerOf('seed', 1));
    expect(attackerOf('seed', 0)).toBe(attackerOf('seed', 2));
  });
  it('a room fight is deterministic and reads the same from either seat order', () => {
    const a = botSnap('room-a', 1200), b = botSnap('room-b', 1200);
    const run = (seed: string, ix: number) => { const s = roomFight(a, b, seed, ix); simulate(s, 120); return fightResult(s, seed, ix); };
    const r0 = run('s1', 0);
    expect(run('s1', 0)).toEqual(r0);
    expect(['a', 'b', 'draw']).toContain(r0.won);
    // a far stronger team wins whichever side of the screen it stands on
    const strong = botSnap('room-c', 2600), weak = botSnap('room-d', 900);
    for (const ix of [0, 1]) {
      const s = roomFight(strong, weak, 's2', ix); simulate(s, 120);
      expect(fightResult(s, 's2', ix).won).toBe('a');
      const t = roomFight(weak, strong, 's2', ix); simulate(t, 120);
      expect(fightResult(t, 's2', ix).won).toBe('b');
    }
  });
});
