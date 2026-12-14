/**
 * Online, every report of an arena fight carries a claim (the server requires it so the too-fast signal cannot be skipped):
 * the four screens that report a fight (lane arena, iso arena, brawl, colosseum) build it from the finished fight, and the
 * "skip to the result" button runs the fight headlessly first instead of reporting without one.
 */
import { describe, expect, it } from 'vitest';
// @ts-ignore -- the game has no @types/node; vitest runs in node
import { readFileSync } from 'node:fs';

const UIS = ['arenaUi', 'isoArenaUi', 'brawlUi', 'colosseumUi'];

describe('arena finish calls always send a claim online', () => {
  for (const f of UIS) {
    const src = readFileSync(new URL(`../src/ui/${f}.ts`, import.meta.url), 'utf8');
    it(`${f}: the finish call sends battleClaim of a state, and the skip button simulates one`, () => {
      const calls = [...src.matchAll(/call\(host, '(\w+Finish)', \{([^}]*)\}/g)];
      expect(calls).toHaveLength(1);
      expect(calls[0][2]).toContain('claim: battleClaim(s)');
      expect(calls[0][2]).toContain('host.online && s');
      // nothing reports with an undefined fight any more
      expect(src).not.toMatch(/finish\(host, \w+\.id, undefined\)/);
      expect(src).toMatch(/function skipToResult\(/);
      expect(src).toMatch(/if \(host\.online\) \{[^}]*Simulate\(|if \(host\.online\) \{ s = createPvp[^}]*simulate\(/);
    });
  }
});
