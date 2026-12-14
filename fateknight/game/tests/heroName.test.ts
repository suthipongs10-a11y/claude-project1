import { describe, expect, it } from 'vitest';
import { CLASSES } from '../src/core/data';
import { heroName, rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';

describe('heroName', () => {
  it('gives the same name however many times it is applied, for every class', () => {
    for (const id of Object.keys(CLASSES)) {
      const k = rollKnight(new Rng(seedState(`hn|${id}`)), id, 'u');
      let n = k.name;
      for (let i = 0; i < 5; i++) n = heroName(id, n);
      expect(n, id).toBe(k.name);
      expect(n.length, id).toBeLessThan(40);
    }
  });
  it('cuts back a name that grew on earlier passes', () => {
    expect(heroName('K136', 'Zhen Wei Wei Wei Wei Oathkept')).toBe('Zhen Wei Oathkept');
    expect(heroName('K136', 'Zhen Wei Wei of the Vale')).toBe('Zhen Wei of the Vale');
  });
  it('still renames an old random first name', () => {
    expect(heroName('K136', 'Aldric the Grey')).toBe('Zhen Wei the Grey');
  });
});

describe('dexOf', () => {
  it('reads the book without writing the profile', async () => {
    const { dexOf, newProfile } = await import('../src/game/profile');
    const p = newProfile('dex-read');
    delete p.dex;
    const before = JSON.stringify(p);
    const d = dexOf(p);
    expect(JSON.stringify(p)).toBe(before);
    for (const k of p.roster) expect(d[k.classId]).toBeGreaterThanOrEqual(k.rarity);
  });
});
