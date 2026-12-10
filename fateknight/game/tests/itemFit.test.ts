/** "who can use this item": class rule text, the knights listed, their order, and that it never changes the profile */
import { describe, expect, test } from 'vitest';
import { CLASSES } from '../src/core/data';
import { canEquip, CLASS_WEAPON, itemScore, rollItem, type Item } from '../src/core/items';
import { Rng, seedState } from '../src/core/rng';
import { fitSummary, itemClasses, itemClassText, itemFits } from '../src/game/itemFit';
import { equip, newProfile } from '../src/game/profile';

function setup() {
  const p = newProfile('fit-test');
  const rng = new Rng(seedState(11));
  const items: Item[] = [];
  for (let i = 0; i < 80; i++) items.push(rollItem(rng, 'f' + i, 1 + (i % 40), i % 3 ? 'elite' : 'boss'));
  p.items.push(...items);
  const [first] = p.roster;
  return { p, items, first };
}

describe('item fit', () => {
  test('lists exactly the owned knights whose class may wear the piece', () => {
    const { p, items } = setup();
    for (const it of items) {
      const rows = itemFits(p, it);
      expect(rows.map(r => r.knight.uuid).sort()).toEqual(p.roster.filter(k => canEquip(k.classId, it)).map(k => k.uuid).sort());
    }
  });

  test('armour is for every class; weapons and shields name a limit', () => {
    const { items } = setup();
    const total = Object.keys(CLASS_WEAPON).filter(id => CLASSES[id]).length;
    for (const it of items) {
      const c = itemClasses(it);
      if (it.slot !== 'main' && it.slot !== 'off') { expect(c.all).toBe(true); expect(itemClassText(it)).toBe('ทุกอาชีพใส่ได้'); }
      else { expect(c.ids.length).toBeGreaterThan(0); expect(c.ids.length).toBeLessThan(total); expect(itemClassText(it)).toContain(`${c.ids.length} อาชีพ`); }
    }
  });

  test('biggest gain first, the wearer on top, and the gain matches itemScore', () => {
    const { p, items, first } = setup();
    const armor = items.filter(i => i.slot === 'armor').sort((a, b) => itemScore(a) - itemScore(b));
    expect(armor.length).toBeGreaterThan(2);
    const [weak, , strong] = [armor[0], armor[1], armor[armor.length - 1]];
    expect(equip(p, first.uuid, weak.id).ok).toBe(true);
    const before = JSON.stringify(p);
    const rows = itemFits(p, strong);
    expect(JSON.stringify(p)).toBe(before);
    const r1 = rows.find(r => r.knight.uuid === first.uuid)!;
    expect(r1.cur?.id).toBe(weak.id);
    expect(r1.gain).toBeCloseTo(itemScore(strong, first.classId) - itemScore(weak, first.classId));
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].gain).toBeGreaterThanOrEqual(rows[i].gain);
    expect(fitSummary(rows).can).toBe(p.roster.length);
    const worn = itemFits(p, weak);
    expect(worn[0].knight.uuid).toBe(first.uuid);
    expect(worn[0].wearing).toBe(true);
    expect(worn[0].gain).toBe(0);
  });
});
