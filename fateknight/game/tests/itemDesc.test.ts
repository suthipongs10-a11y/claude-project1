import { describe, expect, test } from 'vitest';
import { compareItems, describeItem, fmtStat, itemPlain, tierRoman } from '../src/core/itemDesc';
import { AFFIX_TH, atTier, itemLines, QUALITY_COL, QUALITY_TH, type Item } from '../src/core/items';

const sword: Item = {
  id: 's', slot: 'main', kind: 'sword', name: 'ดาบเหล็กกล้า', tier: 2, quality: 2,
  base: { STR: 10, DEX: 4 }, affixes: [{ key: 'critAdd', value: 4 }, { key: 'VIT', value: 4 }], plus: 2,
};

describe('item description (structured lines for the one renderer)', () => {
  test('name, +N, meta line = quality • type • tier', () => {
    const d = describeItem(sword);
    expect([d.name, d.plus, d.quality]).toEqual(['ดาบเหล็กกล้า', 2, 2]);
    expect(d.meta).toBe(`${QUALITY_TH[2]} • ดาบ • Tier II`);
    expect(describeItem({ ...sword, slot: 'boots', kind: undefined, name: 'รองเท้าเดินป่า' }).typeTh).toBe('รองเท้า');
    expect(describeItem({ ...sword, slot: 'boots', kind: undefined, name: 'สนับแข้งเหล็ก' }).typeTh).toBe('สนับแข้ง');
    expect(tierRoman(8)).toBe('VIII');
  });
  test('base lines carry the enhancement share; affix lines carry the tier range and the max marker', () => {
    const d = describeItem(sword);
    // +2 = x1.2: STR 10 -> 12 (2 from enhancement), DEX 4 -> 6 (x1.2 would be 4.8; a level always gives at least 1)
    expect(d.base).toEqual([
      { key: 'STR', label: 'STR', value: 12, pct: false, enh: 2 },
      { key: 'DEX', label: 'DEX', value: 6, pct: false, enh: 2 },
    ]);
    const crit = d.affixes[0];
    expect(crit).toMatchObject({ key: 'critAdd', label: AFFIX_TH.critAdd.th, value: 4, pct: true });
    // the roll range on the tier curve (percentages climb slowly: tier II 2-4%, the same as tier I)
    expect(crit.range).toEqual([atTier(AFFIX_TH.critAdd.min, 2, true), atTier(AFFIX_TH.critAdd.max, 2, true)]);
    expect(crit.range).toEqual([2, 4]);
    expect(crit.max).toBe(true); // 4 at tier II is the best roll
    expect(d.affixes[1].max).toBe(false);
    expect(fmtStat(crit)).toBe('+4%');
    expect(fmtStat(d.base[0])).toBe('+12');
  });
  test('the old plain lines keep their numbers (the forge count-up still reads them)', () => {
    const d = describeItem(sword);
    expect(itemLines(sword)).toEqual([...d.base.map(l => `${l.key} +${l.value}`), ...d.affixes.map(l => `${l.label} +${l.value}${l.pct ? '%' : ''}`)]);
  });
  test('power block: legendary and divine', () => {
    const d = describeItem({ ...sword, quality: 5, power: { id: 'judgement', lvl: 2 } });
    expect(d.power?.name).toContain('II');
    expect(d.power?.desc).toContain('9%');
    expect(d.power?.lvl).toBe(2);
    expect(describeItem(sword).power).toBeUndefined();
  });
  test('comparison: per-stat deltas, gains first; an empty slot compares against nothing', () => {
    const cur: Item = { ...sword, id: 'c', plus: 0, base: { STR: 10, DEX: 4 }, affixes: [{ key: 'atkPct', value: 6 }] };
    const d = compareItems(sword, cur);
    expect(d).toEqual([
      { key: 'STR', label: 'STR', pct: false, delta: 2 },
      { key: 'DEX', label: 'DEX', pct: false, delta: 2 },
      { key: 'critAdd', label: AFFIX_TH.critAdd.th, pct: true, delta: 4 },
      { key: 'VIT', label: 'VIT', pct: false, delta: 4 },
      { key: 'atkPct', label: AFFIX_TH.atkPct.th, pct: true, delta: -6 },
    ]);
    expect(compareItems(sword, undefined).every(x => x.delta > 0)).toBe(true);
    expect(compareItems(sword, sword)).toEqual([]);
  });
  test('plain text for title attributes', () => {
    const t = itemPlain({ ...sword, quality: 4, power: { id: 'soulDrain', lvl: 1 } });
    expect(t.split('\n')[0]).toBe('ดาบเหล็กกล้า +2');
    expect(t).toContain('+4% คริติคอล');
    expect(t).toContain('✦ ดูดวิญญาณ');
  });
  test('quality colours follow the white / green / blue / purple / orange / red ladder', () => {
    const hue = (c: number) => {
      const r = (c >> 16) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (!d) return -1;
      const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return (h * 60 + 360) % 360;
    };
    const [w, g, b, p, o, r] = QUALITY_COL.map(hue);
    void w;
    expect(g).toBeGreaterThan(90); expect(g).toBeLessThan(150);
    expect(b).toBeGreaterThan(200); expect(b).toBeLessThan(230);
    expect(p).toBeGreaterThan(255); expect(p).toBeLessThan(290);
    expect(o).toBeGreaterThan(20); expect(o).toBeLessThan(40);
    expect(r < 10 || r > 350).toBe(true);
  });
});
