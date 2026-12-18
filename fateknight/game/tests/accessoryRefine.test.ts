import { describe, expect, it } from 'vitest';
import { emptyBonus } from '../src/core/battle';
import { accMul, addItemBonus, affixValue, baseValue, itemLines, itemScore, powerValue, type Item } from '../src/core/items';
import { describeItem } from '../src/core/itemDesc';

/** the ring of the owner's report: INT 3, WIS 3, attack +5%, crit damage +10%, a kill-heal power */
const ring = (plus: number): Item => ({
  id: 'i1', slot: 'ring', name: 'แหวนอัญมณีเวท', tier: 3, quality: 4, plus,
  base: { INT: 3, WIS: 3 }, affixes: [{ key: 'atkPct', value: 5 }, { key: 'critDmg', value: 10 }, { key: 'STR', value: 3 }],
  power: { id: 'fortune', lvl: 1 },
});
const helm = (plus: number): Item => ({ id: 'i2', slot: 'head', name: 'หมวก', tier: 3, quality: 4, plus, base: { VIT: 3, DEF: 40 }, affixes: [{ key: 'atkPct', value: 5 }], power: { id: 'steadfast', lvl: 1 } });
const bonusOf = (it: Item) => { const b = emptyBonus(); addItemBonus(b, it); return b as unknown as Record<string, number> & { stats: Record<string, number> }; };

describe('refining shows: accessories and small base stats', () => {
  it('an item at +0 is exactly what it was', () => {
    for (const it of [ring(0), helm(0)]) {
      const b = bonusOf(it);
      for (const [k, v] of Object.entries(it.base)) expect(b.stats[k]).toBeGreaterThanOrEqual(v!);
      expect(accMul(it)).toBe(1);
      expect(baseValue(it, 3)).toBe(3);
      expect(affixValue(it, it.affixes[0])).toBe(5);
    }
    expect(bonusOf(ring(0)).stats.INT).toBe(3);
    expect(bonusOf(ring(0)).atkPct).toBe(0.05);
    expect(bonusOf(ring(0)).killHeal).toBe(powerValue({ id: 'fortune', lvl: 1 }));
  });
  it('a base stat grows by at least 1 a level in every slot; large ones keep the multiplier', () => {
    expect(bonusOf(ring(1)).stats.INT).toBe(4);
    expect(bonusOf(ring(2)).stats.INT).toBe(5);
    expect(bonusOf(helm(2)).stats.VIT).toBe(5);
    expect(bonusOf(helm(2)).stats.DEF).toBeCloseTo(48, 9);
    expect(describeItem(ring(2)).base.map(l => l.value)).toEqual([5, 5]);
  });
  it('a ring\'s blue lines and power grow 4% a level; other slots\' do not', () => {
    const b1 = bonusOf(ring(1)), b2 = bonusOf(ring(2)), b5 = bonusOf(ring(5));
    expect(b1.atkPct).toBeCloseTo(0.052, 9);
    expect(b2.atkPct).toBeCloseTo(0.054, 9);
    expect(b2.critDmg).toBeCloseTo(0.108, 9);
    expect(b5.atkPct).toBeCloseTo(0.06, 9);
    expect(b2.stats.STR).toBeCloseTo(3.2, 9);
    expect(b2.killHeal).toBeCloseTo(powerValue({ id: 'fortune', lvl: 1 }) * 1.08, 12);
    const h = bonusOf(helm(5));
    expect(h.atkPct).toBe(0.05);
    expect(h.tenacity).toBe(powerValue({ id: 'steadfast', lvl: 1 }));
  });
  it('the screen shows the numbers the engine uses, and every level of the reported ring changes something', () => {
    const d = describeItem(ring(2));
    expect(d.affixes.map(l => l.value)).toEqual([5.4, 10.8, 3.2]);
    expect(d.affixes[0].enh).toBe(0.4);
    expect(d.power!.desc).not.toBe(describeItem(ring(0)).power!.desc);
    for (let n = 0; n < 10; n++) {
      expect(itemLines(ring(n + 1))).not.toEqual(itemLines(ring(n)));
      expect(itemScore(ring(n + 1))).toBeGreaterThan(itemScore(ring(n)));
    }
  });
});
