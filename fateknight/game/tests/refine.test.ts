import { afterEach, describe, expect, test } from 'vitest';
import { charmUseful, expectedRefine, failedLevel, failText, glowTier, plusMulOf, REFINE, refineCost, refineStep, safeCap, type RefineStep } from '../src/core/refine';
import { addItemBonus, itemScore, plusMul, PLUS_CAP, rollItem, type Item, type Quality } from '../src/core/items';
import { emptyBonus } from '../src/core/battle';
import { emptyLoot } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { enhance, equip, equippedBy, giftRefine, GIFT_REFINE, item, migrateProfile, newProfile, nextId, salvage, salvageValue, type Profile } from '../src/game/profile';
import { refineDrops } from '../src/game/tower';
import { rewardLines, rollReward } from '../src/game/quests';
import { enhanceReason } from '../src/game/forgeHelp';

/** the config is mutable on purpose (owner retunes it): tests that change it put it back */
const saved: RefineStep[] = REFINE.steps.map(s => ({ ...s }));
const savedQuest = REFINE.sources.quest;
afterEach(() => { REFINE.steps.forEach((s, i) => Object.assign(s, saved[i])); REFINE.sources.quest = savedQuest; });

function rich(seed = 'refine'): Profile {
  const p = newProfile(seed);
  Object.assign(p.res, { gold: 1_000_000_000, ore: 100_000, oreRare: 100_000, oreStar: 100_000, smithCharm: 1000 });
  return p;
}
function addItem(p: Profile, plus: number, slot: Item['slot'] = 'main', quality: Quality = 0): Item {
  const it = rollItem(new Rng(seedState(`${p.seed}-${p.uid}`)), nextId(p, 'i'), 25, 'boss', slot, quality);
  it.plus = plus;
  p.items.push(it);
  return it;
}
/** force the attempt from `plus` to succeed (1) or fail (0), and what a failure does */
const force = (plus: number, chance: number, fail?: RefineStep['fail']) => { const s = REFINE.steps[plus]; s.chance = chance; if (fail) s.fail = fail; };

describe('refine table', () => {
  test('cap +10; +1..+5 are 100%; then 80 / 65 / 50 / 35 / 20 and strictly falling', () => {
    expect(PLUS_CAP).toBe(10);
    expect(REFINE.steps).toHaveLength(10);
    expect(REFINE.steps.map(s => s.to)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(REFINE.steps.slice(0, 5).every(s => s.chance === 1)).toBe(true);
    expect(REFINE.steps.slice(5).map(s => s.chance)).toEqual([0.8, 0.65, 0.5, 0.35, 0.2]);
    for (let i = 5; i < 10; i++) expect(REFINE.steps[i].chance).toBeLessThan(REFINE.steps[i - 1].chance);
    expect(safeCap()).toBe(5);
    expect(refineStep(10)).toBeUndefined();
    expect(refineCost({ plus: 10, tier: 3, quality: 3 })).toBeUndefined();
  });

  test('ores by the level attempted: common to +5, oridian +6..+8, meteor +9..+10; cost climbs', () => {
    expect(REFINE.steps.map(s => s.ore)).toEqual(['ore', 'ore', 'ore', 'ore', 'ore', 'oreRare', 'oreRare', 'oreRare', 'oreStar', 'oreStar']);
    const it = { tier: 3, quality: 3 as const };
    const gold = REFINE.steps.map((_, k) => refineCost({ ...it, plus: k })!.gold);
    for (let i = 1; i < gold.length; i++) expect(gold[i]).toBeGreaterThan(gold[i - 1]);
    // the rare ores: 1-3 per attempt within a band
    expect(REFINE.steps.slice(5).map(s => s.oreN)).toEqual([1, 2, 3, 1, 2]);
    // gold grows with quality above +5 (not below: the old price stays)
    expect(refineCost({ tier: 3, quality: 5, plus: 6 })!.gold).toBeGreaterThan(refineCost({ tier: 3, quality: 0, plus: 6 })!.gold);
    expect(refineCost({ tier: 3, quality: 5, plus: 2 })!.gold).toBeGreaterThan(refineCost({ tier: 3, quality: 0, plus: 2 })!.gold);
    // the owner's order: rarer gear and higher levels cost clearly more gold
    expect(refineCost({ tier: 1, quality: 0, plus: 9 })!.gold).toBe(7000);
    expect(refineCost({ tier: 1, quality: 5, plus: 9 })!.gold).toBe(21000);
  });

  test('+1..+5 cost exactly what the old enhancement cost', () => {
    for (let tier = 1; tier <= 8; tier++) for (let plus = 0; plus < 5; plus++) {
      const n = plus + 1;
      const c = refineCost({ plus, tier, quality: 0 })!;
      expect(c).toMatchObject({ gold: Math.round(80 * Math.pow(1.45, n) * tier), ore: 'ore', oreN: n * 2 * tier });
      expect(refineCost({ plus, tier, quality: 0 })!.chance).toBe(1);
    }
  });

  test('power: +0..+5 exactly as before (1 + 0.1 x plus), more per level above, about x2.1 at +10', () => {
    for (let n = 0; n <= 5; n++) expect(plusMulOf(n)).toBe(1 + 0.1 * n);
    for (let n = 6; n <= 10; n++) expect(plusMulOf(n) - plusMulOf(n - 1)).toBeGreaterThan(0.1);
    expect(plusMulOf(10)).toBeCloseTo(2.1, 10);
    const it = rollItem(new Rng(seedState('pm')), 'x', 30, 'boss', 'main', 3);
    it.affixes = []; delete it.power; delete it.set; // base stats only
    for (let n = 0; n <= 5; n++) {
      it.plus = n;
      const b = emptyBonus(); addItemBonus(b, it);
      // the multiplier, or 1 a level where that is more (a small base stat must not look untouched)
      for (const [k, v] of Object.entries(it.base)) expect(b.stats[k as 'STR']).toBe(n ? Math.max(v! * (1 + 0.1 * n), v! + n) : v!);
      expect(plusMul(it)).toBe(1 + 0.1 * n);
    }
    it.plus = 10;
    const s10 = itemScore(it);
    it.plus = 5;
    expect(s10).toBeGreaterThan(itemScore(it));
  });

  test('glow tiers (presentation): none to +6, 1 from +7, 2 at +10', () => {
    expect([0, 5, 6, 7, 9, 10].map(glowTier)).toEqual([0, 0, 0, 1, 1, 2]);
  });

  test('failure text in plain Thai per level', () => {
    expect(failText(2)).toMatch(/สำเร็จแน่นอน/);
    expect(failText(5)).toMatch(/คงเดิมที่ \+5/);
    expect(failText(7)).toMatch(/ลดลงเหลือ \+6/);
    expect(failText(7, true)).toMatch(/ยันต์คุ้มครอง/);
    force(9, 0.2, 'destroy');
    expect(failText(9)).toMatch(/แตก/);
  });
});

describe('refine attempts (offline: the profile RNG)', () => {
  test('+1..+5 never fail and draw no random number (the profile stream is untouched)', () => {
    const p = rich('safe');
    const it = addItem(p, 0);
    const rng0 = [...p.rng];
    for (let n = 1; n <= 5; n++) {
      const r = enhance(p, it.id);
      expect(r.ok).toBe(true);
      expect(r.refine).toMatchObject({ from: n - 1, to: n, after: n, success: true, outcome: 'success', chance: 1, charm: false });
      expect(it.plus).toBe(n);
    }
    expect(p.rng).toEqual(rng0);
  });

  test('resources are spent on success and on failure alike; the charm only when ticked and useful', () => {
    const p = rich('spend');
    const it = addItem(p, 5);
    let c = refineCost(it)!;
    let before = { ...p.res };
    force(5, 1);
    expect(enhance(p, it.id).refine!.success).toBe(true);
    expect(p.res.gold).toBe(before.gold - c.gold);
    expect(p.res.oreRare).toBe(before.oreRare - c.oreN);
    expect(p.res.ore).toBe(before.ore);
    expect(p.res.smithCharm).toBe(before.smithCharm);
    // a failure at +7 -> +8 (downgrade level) with a charm
    it.plus = 7;
    c = refineCost(it)!;
    before = { ...p.res };
    force(7, 0);
    const r = enhance(p, it.id, true);
    expect(r.refine).toMatchObject({ success: false, outcome: 'protected', charm: true, after: 7 });
    expect(p.res.gold).toBe(before.gold - c.gold);
    expect(p.res.oreRare).toBe(before.oreRare - c.oreN);
    expect(p.res.smithCharm).toBe(before.smithCharm - 1);
    // a charm ticked where a failure keeps the level anyway is not spent
    it.plus = 6;
    force(6, 0);
    before = { ...p.res };
    expect(charmUseful(6)).toBe(false);
    expect(enhance(p, it.id, true).refine).toMatchObject({ outcome: 'keep', charm: false, after: 6 });
    expect(p.res.smithCharm).toBe(before.smithCharm);
  });

  test("failure mode 'keep': the item stays", () => {
    const p = rich('keep');
    const it = addItem(p, 6);
    force(6, 0, 'keep');
    const r = enhance(p, it.id);
    expect(r.ok).toBe(true);
    expect(r.msg).toBe('ตีไม่ติด — ไอเทมคงเดิม +6');
    expect(r.refine).toMatchObject({ success: false, outcome: 'keep', after: 6 });
    expect(it.plus).toBe(6);
  });

  test("failure mode 'downgrade': one level down", () => {
    const p = rich('down');
    const it = addItem(p, 8);
    force(8, 0, 'downgrade');
    const r = enhance(p, it.id);
    expect(r.msg).toBe('ตีไม่ติด — ระดับลดเหลือ +7');
    expect(r.refine).toMatchObject({ success: false, outcome: 'downgrade', from: 8, to: 9, after: 7 });
    expect(it.plus).toBe(7);
  });

  test("failure mode 'destroy': the item is gone (and taken off its wearer); a charm saves it", () => {
    const p = rich('destroy');
    const k = p.roster.find(x => x.classId === 'K001')!;
    const it = addItem(p, 9, 'armor');
    expect(equip(p, k.uuid, it.id).ok).toBe(true);
    force(9, 0, 'destroy');
    expect(failedLevel(9, false)).toBeUndefined();
    // with a charm: kept
    const saved = enhance(p, it.id, true);
    expect(saved.refine).toMatchObject({ outcome: 'protected', after: 9 });
    expect(item(p, it.id)).toBeDefined();
    // without: destroyed
    const r = enhance(p, it.id);
    expect(r.ok).toBe(true);
    expect(r.refine).toMatchObject({ success: false, outcome: 'destroy' });
    expect(r.refine!.after).toBeUndefined();
    expect(item(p, it.id)).toBeUndefined();
    expect(equippedBy(p, it.id)).toBeUndefined();
    expect(k.gear.armor).toBeUndefined();
  });

  test('refusals change nothing: cap, missing ore, missing charm, unknown item', () => {
    const p = rich('refuse');
    const it = addItem(p, 10);
    const before = JSON.stringify(p);
    expect(enhance(p, it.id)).toEqual({ ok: false, msg: 'ตีบวกสูงสุดแล้ว (+10)' });
    it.plus = 8;
    p.res.oreStar = 0;
    const b2 = JSON.stringify(p);
    expect(enhance(p, it.id).ok).toBe(false);
    expect(enhance(p, it.id).msg).toMatch(/แร่ดาวตกไม่พอ/);
    expect(enhanceReason(p, it)).toMatch(/แร่ดาวตกไม่พอ — มี 0 ต้องการ 1/);
    expect(JSON.stringify(p)).toBe(b2);
    p.res.oreStar = 5; p.res.smithCharm = 0;
    expect(enhance(p, it.id, true)).toEqual({ ok: false, msg: 'ไม่มียันต์ช่างตีเหล็ก' });
    expect(enhance(p, 'nope').ok).toBe(false);
    expect(before).not.toBe(b2);
  });

  test('the seeded roll: deterministic per save, and its success rate matches the table', () => {
    // same seed, same choices -> same outcomes
    const seq = (seed: string) => {
      const p = rich(seed);
      const it = addItem(p, 5);
      const out: boolean[] = [];
      for (let i = 0; i < 40; i++) { it.plus = 5 + (i % 5); out.push(enhance(p, it.id).refine!.success); }
      return out;
    };
    expect(seq('det-a')).toEqual(seq('det-a'));
    expect(seq('det-a')).not.toEqual(seq('det-b'));
    // rate per level within 4 standard deviations over 3000 attempts each
    const N = 3000;
    const p = rich('stat');
    const it = addItem(p, 5);
    for (let k = 5; k < 10; k++) {
      let wins = 0;
      for (let i = 0; i < N; i++) { it.plus = k; if (enhance(p, it.id).refine!.success) wins++; }
      const q = REFINE.steps[k].chance, sd = Math.sqrt(q * (1 - q) / N);
      expect(Math.abs(wins / N - q)).toBeLessThan(4 * sd);
    }
  });

  test('expected cost from +5 to +10 (the numbers in docs/REFINE_DESIGN_TH.md)', () => {
    const withCharm = expectedRefine(5, 10, true);
    expect(withCharm.attempts).toBeCloseTo(1 / 0.8 + 1 / 0.65 + 1 / 0.5 + 1 / 0.35 + 1 / 0.2, 6);
    expect(withCharm.destroyed).toBe(0);
    const none = expectedRefine(5, 10, false);
    expect(none.attempts).toBeGreaterThan(withCharm.attempts);
    expect(none.charm).toBe(0);
    expect(none.ore.ore).toBe(0);
    expect(expectedRefine(0, 5, false).attempts).toBeCloseTo(5, 9);
  });
});

describe('sources and saves', () => {
  test('old saves get zero refine materials', () => {
    const p = newProfile('old') as Profile & { res: Record<string, number> };
    delete (p.res as Partial<Profile['res']>).oreRare; delete (p.res as Partial<Profile['res']>).oreStar; delete (p.res as Partial<Profile['res']>).smithCharm;
    migrateProfile(p);
    expect([p.res.oreRare, p.res.oreStar, p.res.smithCharm]).toEqual([0, 0, 0]);
  });

  test('tower: rare ore only on mid-floor elite / boss wins; big bosses add meteor ore, the first clear a charm', () => {
    const sum = (floor: number, kind: string, big = false, first = false) => {
      const l = emptyLoot();
      for (let i = 0; i < 400; i++) refineDrops(l, `run${i}`, floor, kind, big, first);
      return l;
    };
    expect(sum(5, 'boss')).toMatchObject({ oreRare: 0, oreStar: 0, smithCharm: 0 });
    expect(sum(15, 'battle')).toMatchObject({ oreRare: 0, oreStar: 0, smithCharm: 0 });
    const elite = sum(15, 'elite').oreRare / 400, boss = sum(15, 'boss').oreRare / 400;
    expect(elite).toBeGreaterThan(0.04); expect(elite).toBeLessThan(0.18);
    expect(boss).toBeGreaterThan(0.2); expect(boss).toBeLessThan(0.4);
    const big = sum(20, 'boss', true, true);
    expect(big.smithCharm).toBe(400);
    expect(big.oreRare).toBe(800);
    expect(big.oreStar).toBeGreaterThanOrEqual(400);
    // deterministic per run seed and floor
    const a = emptyLoot(), b = emptyLoot();
    refineDrops(a, 'same', 30, 'boss', true, false); refineDrops(b, 'same', 30, 'boss', true, false);
    expect(a).toEqual(b);
  });

  test('quests: B rank and up pay refine materials, on a stream that leaves the rest of the reward as it was', () => {
    const mk = () => new Rng(seedState('writ-stream'));
    const withRefine = rollReward(mk(), 'empire', 'SS', 30, 'w1');
    REFINE.sources.quest = {};
    const without = rollReward(mk(), 'empire', 'SS', 30, 'w1');
    REFINE.sources.quest = savedQuest;
    const { oreRare, oreStar, smithCharm, ...rest } = withRefine;
    expect(rest).toEqual(without);
    expect(oreRare).toBeGreaterThanOrEqual(3);
    expect(rewardLines(withRefine).join(' ')).toMatch(/แร่โอริเดียน/);
    expect(oreStar === undefined || oreStar >= 1).toBe(true);
    expect(smithCharm === undefined || smithCharm >= 1).toBe(true);
    // D / C city writs: none
    for (let i = 0; i < 50; i++) {
      const r = rollReward(new Rng(seedState(`d${i}`)), 'city', 'C', 10, `c${i}`);
      expect(r.oreRare ?? 0).toBe(0);
    }
    // A+ writs can pay a charm; S/SS empire a meteor ore
    let charms = 0, stars = 0;
    for (let i = 0; i < 400; i++) {
      const r = rollReward(new Rng(seedState(`e${i}`)), 'empire', 'S', 30, `e${i}`);
      charms += r.smithCharm ?? 0; stars += r.oreStar ?? 0;
    }
    expect(charms).toBeGreaterThan(20); expect(charms).toBeLessThan(110);
    expect(stars).toBeGreaterThan(110); expect(stars).toBeLessThan(220);
  });

  test('salvage: purple+ items leave oridian ore; the top two qualities sometimes a meteor ore', () => {
    const p = rich('salv');
    p.res.oreRare = 0; p.res.oreStar = 0;
    const epic = addItem(p, 0, 'ring', 3);
    expect(salvageValue(epic).oreRare).toBe(1);
    expect(salvage(p, epic.id).msg).toMatch(/แร่โอริเดียน 1/);
    expect(p.res.oreRare).toBe(1);
    const blue = addItem(p, 0, 'ring', 2);
    const rng0 = [...p.rng];
    salvage(p, blue.id);
    expect(p.rng).toEqual(rng0); // below legendary: no roll, the profile stream untouched
    let stars = 0;
    for (let i = 0; i < 600; i++) { const it = addItem(p, 0, 'ring', 5); const s0 = p.res.oreStar; salvage(p, it.id); stars += p.res.oreStar - s0; }
    expect(stars / 600).toBeGreaterThan(0.06); expect(stars / 600).toBeLessThan(0.2);
  });

  test('?gift=refine grants materials and three epic +5 items', () => {
    const p = newProfile('gift');
    const gold = p.res.gold;
    const its = giftRefine(p);
    expect(its).toHaveLength(GIFT_REFINE.items);
    expect(its.every(i => i.plus === 5 && i.quality === 3 && item(p, i.id))).toBe(true);
    expect(p.res).toMatchObject({ gold: gold + GIFT_REFINE.gold, oreRare: GIFT_REFINE.oreRare, oreStar: GIFT_REFINE.oreStar, smithCharm: GIFT_REFINE.smithCharm });
    expect(enhanceReason(p, its[0])).toBeUndefined();
  });
});

describe('rarer gear is harder to refine', () => {
  test('the safe level drops with quality: +5, +4, +3, +2, +1, +1', () => {
    expect([0, 1, 2, 3, 4, 5].map(q => safeCap(q))).toEqual([5, 4, 3, 2, 1, 1]);
    for (let q = 0; q <= 5; q++) for (let plus = 0; plus < 10; plus++) {
      const c = refineCost({ plus, tier: 2, quality: q as Quality })!.chance;
      if (plus < safeCap(q)) expect(c).toBe(1); else expect(c).toBeLessThan(1);
    }
  });

  test('common gear keeps the old table; every rarer quality is never easier at any level, and harder to +10', () => {
    expect([5, 6, 7, 8, 9].map(plus => refineCost({ plus, tier: 1, quality: 0 })!.chance)).toEqual([0.8, 0.65, 0.5, 0.35, 0.2]);
    for (let q = 1; q <= 5; q++) for (let plus = 0; plus < 10; plus++)
      expect(refineCost({ plus, tier: 1, quality: q as Quality })!.chance).toBeLessThanOrEqual(refineCost({ plus, tier: 1, quality: (q - 1) as Quality })!.chance);
    expect([0, 1, 2, 3, 4, 5].map(q => refineCost({ plus: 9, tier: 1, quality: q as Quality })!.chance)).toEqual([0.2, 0.15, 0.12, 0.1, 0.08, 0.08]);
  });

  test('a risky level below +6 costs what it always did and a failure there only spends the materials', () => {
    const p = rich('early-risk');
    const it = addItem(p, 2, 'main', 5);
    expect(refineCost(it)).toMatchObject({ ore: 'ore', chance: 0.65, fail: 'keep' });
    expect(charmUseful(2, 5)).toBe(false);
    let fails = 0;
    for (let i = 0; i < 200; i++) { it.plus = 2; const r = enhance(p, it.id).refine!; if (!r.success) { fails++; expect(it.plus).toBe(2); } else expect(it.plus).toBe(3); p.res.gold = 1e9; p.res.ore = 1e6; }
    expect(fails).toBeGreaterThan(30);
  });
});
