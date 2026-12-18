/**
 * Equipment expansion: base types and names, slot affix pools, 21 powers, sets, party-aware drops, and
 * that items from before the expansion load and work exactly as they did (tests/fixtures/items_v1.json
 * was rolled with the P1 code: item, its Bonus, the classes that could wield it, its score).
 */
import { describe, expect, test } from 'vitest';
import { createBattle, emptyBonus, tick, type Bonus, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS } from '../src/core/data';
import { describeItem } from '../src/core/itemDesc';
import {
  addItemBonus, addSetBonus, AFFIX_COUNT, atTier, tierMul, TIER_CURVE, AFFIX_POOL, AFFIX_TH, affixTarget, BASE_NAMES, BASES, baseOf, canEquip, CLASS_WEAPON, classKinds,
  itemScore, partyKinds, POWERS, rollItem, SET_PIECES, setCounts, setForFloor, SETS, SLOT_POWERS, SLOTS, slotAffixes, WEAPON_KINDS,
  type AffixKey, type Item, type PowerId, type Quality, type SetId, type Slot,
} from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { bonusFor, equip, fuse, item, migrateProfile, newProfile } from '../src/game/profile';
import fixture from './fixtures/items_v1.json';
import manifest from '../src/ui/art-manifest.json';
import { itemArtName, ITEM_ART, missingItemArt } from '../src/ui/forgeArt';

type Fx = { item: Item; bonus: Record<string, unknown>; equip?: string[]; score: number };
const OLD = fixture as unknown as Fx[];
const nonZero = (b: Bonus) => Object.fromEntries(Object.entries(b).filter(([, v]) => v !== 0 && !(typeof v === 'object' && !Object.keys(v as object).length)));

describe('old saves (items rolled before the expansion)', () => {
  test('every old item gives exactly the same bonus and score', () => {
    expect(OLD.length).toBeGreaterThan(100);
    for (const o of OLD) {
      const b = emptyBonus();
      addItemBonus(b, structuredClone(o.item));
      // refined pieces changed on purpose in Dec 2026 (a base stat gains at least 1 a level; a ring's affixes and
      // power grow with its level: tests/accessoryRefine.test.ts). Everything else is bit for bit what it was.
      const small = Object.values(o.item.base).some(v => v! * (1 + 0.1 * Math.min(5, o.item.plus)) < v! + o.item.plus);
      if (o.item.plus > 0 && (o.item.slot === 'ring' || small)) { expect(itemScore(o.item), o.item.id).toBeGreaterThanOrEqual(o.score); continue; }
      expect(nonZero(b), o.item.id).toEqual(o.bonus);
      expect(itemScore(o.item), o.item.id).toBeCloseTo(o.score, 9);
    }
    // the rule above must not swallow the fixture: most old items are still checked exactly
    const exact = OLD.filter(o => !(o.item.plus > 0 && (o.item.slot === 'ring' || Object.values(o.item.base).some(v => v! * (1 + 0.1 * Math.min(5, o.item.plus)) < v! + o.item.plus))));
    expect(exact.length).toBeGreaterThan(OLD.length * 0.6);
  });
  test('loading a save keeps items rolled before the tier curve exactly as they were', () => {
    const p = newProfile('old-curve');
    p.items.push(...OLD.map(o => structuredClone(o.item)));
    const json = JSON.parse(JSON.stringify(p));
    migrateProfile(json);
    for (const o of OLD) expect(json.items.find((x: Item) => x.id === o.item.id)).toEqual(o.item);
  });
  test('tier curve: tier I x1, flat stats climb faster than percentages, new drops sit on it', () => {
    expect(tierMul(1)).toBe(1);
    expect(tierMul(4)).toBeCloseTo(1 + 3 * TIER_CURVE.stat, 9);
    expect(tierMul(8, true)).toBeCloseTo(1 + 7 * TIER_CURVE.pct, 9);
    expect(tierMul(8)).toBeLessThan(8);
    expect(tierMul(8, true)).toBeLessThan(tierMul(8));
    const r = new Rng(seedState('curve'));
    for (let i = 0; i < 200; i++) {
      const it = rollItem(r, 'c' + i, 35, 'elite', undefined, 3);
      const b = baseOf(it)!;
      for (const [k, v] of Object.entries(b.base)) expect(it.base[k as keyof Item['base']]).toBe(atTier(v!, it.tier));
    }
  });
  test('every class that could wield an old weapon or shield still can', () => {
    for (const o of OLD) for (const c of o.equip ?? []) expect(canEquip(c, o.item), `${c} ${o.item.name}`).toBe(true);
  });
  test('old items describe, find their base and their picture', () => {
    const files = new Set(manifest.files);
    for (const o of OLD) {
      const d = describeItem(o.item);
      expect(d.base.length + d.affixes.length).toBeGreaterThan(0);
      for (const a of d.affixes) expect(a.range![0]).toBeLessThanOrEqual(a.value);
      expect(baseOf(o.item), o.item.name).toBeTruthy();
      expect(files.has(itemArtName(o.item))).toBe(true);
    }
  });
  test('a save with old items loads, equips and fuses without rerolling what is owned', () => {
    const p = newProfile('old-save');
    const olds = OLD.filter(o => o.item.slot === 'ring' && o.item.quality === 2).slice(0, 3).map(o => structuredClone(o.item));
    for (const it of olds) { it.tier = 3; it.quality = 2; }
    p.items.push(...olds);
    const json = JSON.parse(JSON.stringify(p));
    migrateProfile(json);
    expect(json.items).toEqual(JSON.parse(JSON.stringify(p.items)));
    const k = json.roster[0];
    expect(equip(json, k.uuid, olds[0].id).ok).toBe(true);
    const before = structuredClone(item(json, olds[0].id)!);
    json.res.gold = 1e6; json.res.ore = 1e4;
    expect(fuse(json, olds[0].id, olds[1].id, olds[2].id).ok).toBe(true);
    const m = item(json, olds[0].id)!;
    // the kept affixes are untouched; one new affix from the ring pool tops it up
    expect(m.affixes.slice(0, before.affixes.length)).toEqual(before.affixes);
    expect(m.affixes.length).toBe(AFFIX_COUNT[3]);
    expect(slotAffixes('ring').map(a => a.key)).toContain(m.affixes[m.affixes.length - 1].key);
    expect(bonusFor(json, k).stats.DEX).toBeGreaterThan(0);
  });
});

describe('base types and names', () => {
  test('30 base types, 15 weapon kinds, three name bands each, no duplicate names', () => {
    expect(BASES.length).toBe(30);
    expect(new Set(BASES.map(b => b.id)).size).toBe(30);
    const names = BASE_NAMES.map(b => b.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThanOrEqual(90);
    for (const b of BASES) for (const band of b.names) expect(band.length, b.id).toBeGreaterThan(0);
    for (const k of WEAPON_KINDS) expect(BASES.filter(b => b.kind === k).length, k).toBe(1);
    for (const s of SLOTS) expect(BASES.filter(b => b.slot === s).length, s).toBeGreaterThanOrEqual(3);
  });
  test('stat budgets: one-handers and armour 7 per tier, two-handers 9-10 (new bases are sidegrades)', () => {
    const sum = (b: (typeof BASES)[number]) => Object.values(b.base).reduce((a, v) => a + v!, 0);
    for (const b of BASES) {
      const two = ['greatsword', 'axe', 'scythe'].includes(b.id) ? 10 : ['lance', 'hammer'].includes(b.id) ? 9 : b.slot === 'ring' ? 4 : b.slot === 'head' ? 5 : b.slot === 'boots' ? 5 : 7;
      expect(sum(b), b.id).toBe(two);
    }
  });
  test('every class wields a kind that drops; every new kind has classes; remapped classes keep their old kind', () => {
    for (const id of Object.keys(CLASSES)) {
      const w = CLASS_WEAPON[id];
      expect(w, id).toBeTruthy();
      for (const k of classKinds(id)) expect(BASES.some(b => b.kind === k), `${id} ${k}`).toBe(true);
      if (w.alt) expect(WEAPON_KINDS.indexOf(w.alt)).toBeLessThan(7);
    }
    for (const k of WEAPON_KINDS.slice(7)) expect(Object.values(CLASS_WEAPON).some(w => w.main === k), k).toBe(true);
    const sword: Item = { id: 'x', slot: 'main', kind: 'sword', name: 'ดาบเหล็กกล้า', tier: 1, quality: 0, base: {}, affixes: [], plus: 0 };
    expect(CLASS_WEAPON.K071.main).toBe('dagger');
    expect(canEquip('K071', sword)).toBe(true);
    expect(canEquip('K071', { ...sword, kind: 'dagger' })).toBe(true);
    expect(canEquip('K001', { ...sword, kind: 'dagger' })).toBe(false);
  });
  test('deeper tiers drop the deeper names', () => {
    const r = new Rng(seedState('bands'));
    for (const [floor, band] of [[5, 0], [35, 1], [75, 2]] as const) for (let i = 0; i < 200; i++) {
      const it = rollItem(r, 'n' + i, floor, 'normal');
      expect(BASE_NAMES.find(b => b.name === it.name)!.band).toBe(band);
    }
  });
  test('every name has an icon entry; the missing ones fall back to an existing picture', () => {
    const files = new Set(manifest.files);
    for (const b of BASE_NAMES) {
      expect(ITEM_ART[b.name], b.name).toMatch(/^item_[a-z_]+$/);
      expect(files.has(itemArtName(b)), b.name).toBe(true);
    }
    const missing = BASE_NAMES.filter(b => !files.has(ITEM_ART[b.name]));
    expect(missingItemArt().length).toBe(missing.length);
    expect(missing.every(b => b.band > 0 || BASES.findIndex(x => x.id === b.base) >= 7 || b.name.startsWith('ขวานเขี้ยว'))).toBe(true);
  });
});

describe('affixes', () => {
  test('24 affixes, unique keys, each rolls on some slot, every slot pool can fill a divine item', () => {
    expect(AFFIX_POOL.length).toBe(24);
    expect(new Set(AFFIX_POOL.map(a => a.key)).size).toBe(24);
    for (const a of AFFIX_POOL) { expect(a.slots.length, a.key).toBeGreaterThan(0); expect(a.min).toBeLessThanOrEqual(a.max); }
    for (const s of SLOTS) expect(slotAffixes(s).length, s).toBeGreaterThanOrEqual(AFFIX_COUNT[5] + 4);
    // slots feel different: no two slots share the same pool
    expect(new Set(SLOTS.map(s => slotAffixes(s).map(a => a.key).join())).size).toBe(6);
  });
  test('new drops roll only their slot pool, no duplicates, values in range on the tier curve', () => {
    const r = new Rng(seedState('pools'));
    for (let i = 0; i < 4000; i++) {
      const it = rollItem(r, 'p' + i, 1 + (i % 80), i % 3 ? 'elite' : 'boss');
      const pool = slotAffixes(it.slot).map(a => a.key);
      expect(new Set(it.affixes.map(a => a.key)).size).toBe(it.affixes.length);
      expect(it.affixes.length).toBe(affixTarget(it));
      for (const a of it.affixes) {
        expect(pool, `${it.slot} ${a.key}`).toContain(a.key);
        const d = AFFIX_TH[a.key];
        expect(a.value).toBeGreaterThanOrEqual(atTier(d.min, it.tier, !!d.pct));
        expect(a.value).toBeLessThanOrEqual(atTier(d.max, it.tier, !!d.pct));
      }
    }
  });
  test('slot shares of drops stay as in P1 (main 7/12, others 1/12)', () => {
    const r = new Rng(seedState('slots'));
    const c: Record<string, number> = {};
    const n = 24000;
    for (let i = 0; i < n; i++) { const it = rollItem(r, 's' + i, 10, 'normal'); c[it.slot] = (c[it.slot] ?? 0) + 1; }
    expect(Math.abs(c.main / n - 7 / 12)).toBeLessThan(0.012);
    for (const s of ['off', 'head', 'armor', 'boots', 'ring']) expect(Math.abs(c[s] / n - 1 / 12)).toBeLessThan(0.008);
  });
});

describe('powers', () => {
  test('21 powers, 3-5 per slot, each listed under its own slot once', () => {
    const ids = Object.keys(POWERS) as PowerId[];
    expect(ids.length).toBe(21);
    const listed = SLOTS.flatMap(s => SLOT_POWERS[s]);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...ids].sort());
    for (const s of SLOTS) { expect(SLOT_POWERS[s].length).toBeGreaterThanOrEqual(3); for (const id of SLOT_POWERS[s]) expect(POWERS[id].slot).toBe(s); }
    for (const id of ids) {
      const d = POWERS[id];
      expect(d.values[1]).toBeGreaterThan(d.values[0]);
      expect(d.desc(d.values[0]).length).toBeGreaterThan(8);
      expect(d.guide.length).toBeGreaterThan(8);
      expect(d.field in emptyBonus() || d.field === 'ultPower', id).toBe(true);
    }
  });
  test('legendary drops spread over every power of the slot', () => {
    const r = new Rng(seedState('pw-spread'));
    const seen = new Set<string>();
    for (let i = 0; i < 3000; i++) { const it = rollItem(r, 'l' + i, 30, 'boss', undefined, 4); seen.add(it.power!.id); expect(POWERS[it.power!.id].slot).toBe(it.slot); }
    expect(seen.size).toBe(21);
  });
});

// ------------------------------------------------------------------ the engine honours every affix and power
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
/** a small party; the first knight wears the bonus; starts at 40% HP so low-HP effects can show */
function party(b: Bonus | undefined, cls: string, frail = false): PartyMember[] {
  const r = new Rng(seedState('eq-duo'));
  return [
    { knight: rollKnight(r, cls, 'u0', 3, 6), slot: 0, bonus: b ?? emptyBonus(), hp: undefined },
    { knight: rollKnight(r, 'K031', 'u1', 2, 4), slot: 2, bonus: emptyBonus() },
    { knight: rollKnight(r, 'K021', 'u2', 1, 3), slot: 3, bonus: emptyBonus(), hp: frail ? 1 : undefined },
  ];
}
/** how a fight ended, without the bonus fields themselves (those always differ) */
const end = (s: ReturnType<typeof createBattle>) => JSON.stringify(s.units.map(u => [u.hp, u.alive, u.tally, u.statuses, u.barrier, u.energy]));
/** the whole fight tick by tick: events plus where every unit stands (a status that runs out sooner shows here) */
function traj(s: ReturnType<typeof createBattle>): string {
  const out: string[] = [];
  for (let i = 0; i < 60 * 300 && s.phase !== 'done'; i++) out.push(JSON.stringify(tick(s)) + end(s));
  return out.join('|');
}
function differs(b: Bonus, classes = ['K001', 'K064', 'K003'], frail = false): { unit: boolean; fight: boolean } {
  let unit = false, fight = false;
  for (const cls of classes) for (const [e, f] of [['F10_BOSS', 10], ['F5_BOSS', 5], ['F4_A', 4]] as const) {
    const a = createBattle(party(undefined, cls, frail), enc(e), f, 'eqfx'), c = createBattle(party(b, cls, frail), enc(e), f, 'eqfx');
    if (JSON.stringify(a.units[0]) !== JSON.stringify(c.units[0])) unit = true;
    // the fight: its events, or where it ended up (statuses that run out sooner leave no event of their own)
    if (traj(a) !== traj(c)) fight = true;
    if (unit && fight) return { unit, fight };
  }
  return { unit, fight };
}
describe('every affix and power changes the battle', () => {
  test.each(AFFIX_POOL.map(a => a.key))('affix %s', key => {
    const b = emptyBonus();
    addItemBonus(b, { id: 'a', slot: 'ring', name: 'x', tier: 4, quality: 1, base: {}, affixes: [{ key: key as AffixKey, value: AFFIX_TH[key as AffixKey].max * 4 }], plus: 0 });
    // heal-power affixes need a healer wearing them
    expect(differs(b, key === 'healPct' ? ['K031'] : undefined)).toEqual({ unit: true, fight: true });
  });
  test.each(Object.keys(POWERS))('power %s', id => {
    const b = emptyBonus();
    addItemBonus(b, { id: 'p', slot: POWERS[id as PowerId].slot, name: 'x', tier: 1, quality: 5, base: {}, affixes: [], plus: 0, power: { id: id as PowerId, lvl: 2 } });
    // ตราเถ้าเพลิง only matters for a knight that sets fires (K064's ultimate burns)
    // พรเยียวยา needs a healer wearing it; แค้นแทนสหาย a fallen ally (the archer starts at 1 HP)
    expect(differs(b, id === 'cinder' ? ['K064', 'K051'] : id === 'mending' ? ['K031'] : undefined, id === 'reprisal')).toEqual({ unit: true, fight: true });
  });
  test.each(Object.keys(SETS))('set %s at 4 pieces', id => {
    const b = emptyBonus();
    addSetBonus(b, [0, 1, 2, 3].map(i => ({ id: 's' + i, slot: (['off', 'head', 'armor', 'boots'] as Slot[])[i], name: 'x', tier: 3, quality: 2, base: {}, affixes: [], plus: 0, set: id as SetId })));
    expect(differs(b)).toEqual({ unit: true, fight: true });
  });
});

describe('sets', () => {
  const piece = (set: SetId, slot: Slot, tier = 2): Item => ({ id: `${set}-${slot}`, slot, name: 'x', tier, quality: 2, base: {}, affixes: [], plus: 0, set });
  test('five sets with 2 / 4 piece tiers; counting uses the lowest tier worn', () => {
    expect(Object.keys(SETS).length).toBe(5);
    for (const s of Object.values(SETS)) expect(s.tiers.map(t => t.n)).toEqual([2, SET_PIECES]);
    const worn = [piece('briar', 'off', 3), piece('briar', 'head', 2), piece('briar', 'armor', 4), piece('grayfang', 'ring'), undefined];
    expect(setCounts(worn).get('briar')).toEqual({ n: 3, tier: 2 });
    expect(setCounts(worn).get('grayfang')).toEqual({ n: 1, tier: 2 });
    const b1 = emptyBonus(); addSetBonus(b1, worn.slice(0, 1));
    expect(b1.thorns).toBe(0);
    const b2 = emptyBonus(); addSetBonus(b2, worn);
    // set bonuses climb on the percentage tier curve, at the lowest tier worn (II)
    expect(b2.thorns).toBeCloseTo(0.03 * tierMul(2, true), 9);
    expect(b2.tenacity).toBe(0);
    const b4 = emptyBonus(); addSetBonus(b4, [...worn, piece('briar', 'boots', 5)]);
    expect(b4.tenacity).toBeCloseTo(0.05 * tierMul(2, true), 9);
    expect(b4.armorPct).toBeCloseTo(0.04 * tierMul(2, true), 9);
  });
  test('set pieces drop from elites and bosses of their stretch, never as weapons, with the usual affix count', () => {
    const r = new Rng(seedState('set-drops'));
    const by: Record<string, number> = {};
    let n = 0;
    for (const floor of [3, 14, 27, 38, 55]) for (let i = 0; i < 1500; i++) {
      const src = (['normal', 'elite', 'boss', 'shop'] as const)[i % 4];
      const it = rollItem(r, 'd' + n++, floor, src);
      if (!it.set) continue;
      expect(['elite', 'boss']).toContain(src);
      expect(it.slot).not.toBe('main');
      expect(it.quality).toBeGreaterThanOrEqual(1);
      expect(it.affixes.length).toBe(AFFIX_COUNT[it.quality]);
      by[`${floor}:${it.set}`] = (by[`${floor}:${it.set}`] ?? 0) + 1;
    }
    expect(Object.keys(by).filter(k => k.startsWith('3:'))).toEqual(['3:briar']);
    expect(Object.keys(by).filter(k => k.startsWith('14:'))).toEqual(['14:grayfang']);
    expect(Object.keys(by).filter(k => k.startsWith('27:'))).toEqual(['27:hellash']);
    expect(Object.keys(by).filter(k => k.startsWith('38:'))).toEqual(['38:moonpact']);
    expect(Object.keys(by).filter(k => k.startsWith('55:')).sort()).toEqual(['55:ashen', '55:grayfang']);
    expect(setForFloor(41, 0.2)).toBe('ashen');
  });
  test('a fused set piece tops up like any item; the wearer gets the set bonus through bonusFor', () => {
    const p = newProfile('sets');
    p.res.gold = 1e6; p.res.ore = 1e4;
    const mk = (id: string, slot: Slot): Item => ({ id, slot, name: 'หมวกหนัง', tier: 1, quality: 1, base: { VIT: 2 }, affixes: [], plus: 0, set: 'briar' });
    const hs = ['h1', 'h2', 'h3'].map(id => mk(id, 'head'));
    p.items.push(...hs, mk('a1', 'armor'));
    expect(fuse(p, 'h1', 'h2', 'h3').ok).toBe(true);
    expect(item(p, 'h1')!.affixes.length).toBe(AFFIX_COUNT[2]);
    const k = p.roster[0];
    equip(p, k.uuid, 'h1'); equip(p, k.uuid, 'a1');
    expect(bonusFor(p, k).thorns).toBeCloseTo(0.03, 9);
    expect(describeItem(item(p, 'h1')!, 2).set).toMatchObject({ name: SETS.briar.name, have: 2, total: 4 });
    expect(describeItem(item(p, 'h1')!, 2).set!.tiers.map(t => t.on)).toEqual([true, false]);
  });
});

describe('party-aware weapon drops', () => {
  test('with the party kinds, at least half of the weapons are ones the party can wield; deterministic', () => {
    const kinds = partyKinds(['K071', 'K131']);
    expect(kinds.sort()).toEqual(['dagger', 'katana', 'sword']);
    const roll = (seed: string) => { const r = new Rng(seedState(seed)); return Array.from({ length: 3000 }, (_, i) => rollItem(r, 'w' + i, 12, 'normal', 'main', undefined as Quality | undefined, { kinds })); };
    const a = roll('smart'), b = roll('smart');
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const mine = a.filter(it => kinds.includes(it.kind as never)).length / a.length;
    expect(mine).toBeGreaterThan(0.5 + 0.5 * 3 / 15 - 0.03);
    expect(mine).toBeLessThan(0.5 + 0.5 * 3 / 15 + 0.03);
  });
});
