import { describe, expect, it } from 'vitest';
import { addBound, boundOf, clampBound, freeOf } from '../src/game/bound';
import { migrateProfile, newProfile } from '../src/game/profile';

describe('account-bound goods', () => {
  it('only the part above the bound count is free', () => {
    const p = newProfile('bound-1');
    p.res.ore = 50; addBound(p, 'res', 'ore', 30);
    p.rarityStones = { 4: 2 }; addBound(p, 'rarityStones', 4, 1);
    expect(freeOf(p, 'res', 'ore')).toBe(20);
    expect(freeOf(p, 'rarityStones', 4)).toBe(1);
    expect(freeOf(p, 'rarityStones', 5)).toBe(0);
    expect(freeOf(p, 'res', 'expCrystals')).toBe(p.res.expCrystals);
  });
  it('the count follows the balance down and never comes back', () => {
    const p = newProfile('bound-2');
    p.res.ore = 50; addBound(p, 'res', 'ore', 30);
    p.res.ore = 10; migrateProfile(p);
    expect(boundOf(p, 'res', 'ore')).toBe(10);
    p.res.ore = 40; migrateProfile(p);
    expect(freeOf(p, 'res', 'ore')).toBe(30);
    p.rarityStones = { 4: 1 }; addBound(p, 'rarityStones', 4, 1);
    p.rarityStones = {}; p.res.ore = 0; clampBound(p);
    expect(p.bound).toBeUndefined();
  });
  it('gold is never bound, junk is dropped', () => {
    const p = newProfile('bound-3');
    addBound(p, 'res', 'gold', 500);
    expect(boundOf(p, 'res', 'gold')).toBe(0);
    (p as { bound?: unknown }).bound = { res: { ore: 'x', oreRare: -3 }, rarityStones: 7 };
    clampBound(p);
    expect(p.bound).toBeUndefined();
  });
});
