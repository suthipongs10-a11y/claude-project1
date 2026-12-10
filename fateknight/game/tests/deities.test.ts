import { describe, expect, it } from 'vitest';
import { CLASSES } from '../src/core/data';
import { DEITY, DEITY_COUNT, DEITY_FAMILIES, familyOf, pickDeities } from '../src/scenes/deities';

const pull = (classId: string, rarity: number, uuid = `u-${classId}-${rarity}`) => ({ uuid, classId, rarity });

describe('summon knight-deities (presentation)', () => {
  it('every family has its deity art and a Thai name', () => {
    const fams = new Set(Object.values(CLASSES).map(c => c.family));
    for (const f of fams) expect(DEITY_FAMILIES).toContain(f);
    for (const f of DEITY_FAMILIES) {
      expect(DEITY[f].name.length).toBeGreaterThan(1);
      expect(DEITY[f].f.size[0]).toBeGreaterThan(0);
      expect(DEITY[f].s.size[0]).toBeGreaterThan(0);
    }
  });

  it('below Legendary no deity comes', () => {
    for (let r = 0; r < 4; r++) expect(pickDeities([pull('K001', r)], pull('K001', r))).toEqual([]);
  });

  it('the primary is the pulled knight\'s family; the others are other families, all different', () => {
    for (const id of Object.keys(CLASSES)) for (let r = 4; r <= 7; r++) {
      const p = pull(id, r);
      const ds = pickDeities([p], p);
      expect(ds.length).toBe(DEITY_COUNT[r]);
      expect(ds[0]).toBe(familyOf(id));
      expect(new Set(ds).size).toBe(ds.length);
    }
  });

  it('is deterministic per result and varies between results', () => {
    const a = pull('K001', 7, 'abc'), b = pull('K001', 7, 'xyz');
    expect(pickDeities([a], a)).toEqual(pickDeities([a], a));
    expect(pickDeities([a], a)).not.toEqual(pickDeities([b], b));
  });

  it('in a ten-pull the other Legendary+ pulls bring their own families first', () => {
    const best = pull('K131', 7);
    const batch = [pull('K001', 1), pull('K121', 4), best, pull('K151', 5), pull('K002', 0)];
    const ds = pickDeities(batch, best);
    expect(ds.slice(0, 3)).toEqual([familyOf('K131'), familyOf('K151'), familyOf('K121')]);
  });
});
