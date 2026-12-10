import { describe, expect, test } from 'vitest';
import { createBattle, emptyBonus, simulate, tick, type Bonus, type BattleEvent, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { addItemBonus, AFFIX_COUNT, itemScore, POWERS, rollItem, type Item, type LootSource, type PowerId, type Quality } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import {
  autoEquip, equip, fuse, fusionBlock, fusionCandidates, fusionCost, item, migrateProfile, newProfile, salvage, salvageMany, type Profile,
} from '../src/game/profile';
import { chooseNode, finishBattle, startRun } from '../src/game/tower';

// ------------------------------------------------------------------ drop odds
function shares(source: LootSource, floor: number, n = 20000): number[] {
  const r = new Rng(seedState(`odds-${source}-${floor}`));
  const c = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) c[rollItem(r, 'i' + i, floor, source).quality]++;
  return c.map(x => x / n);
}
const near = (got: number, want: number, tol = 0.012) => expect(Math.abs(got - want)).toBeLessThanOrEqual(tol);

describe('item qualities and drop odds', () => {
  test('normal / shop: rare 6%, magic 30%, rest normal, nothing above rare', () => {
    for (const src of ['normal', 'shop'] as const) {
      const s = shares(src, 3);
      near(s[2], 0.06); near(s[1], 0.30); near(s[0], 0.64);
      expect(s[3] + s[4] + s[5]).toBe(0);
    }
  });
  test('elite: epic 3%, rare 22%, magic 50%, normal 25%', () => {
    const s = shares('elite', 8);
    near(s[3], 0.03, 0.006); near(s[2], 0.22); near(s[1], 0.50); near(s[0], 0.25);
    expect(s[4] + s[5]).toBe(0);
  });
  test('big boss (floor 10): legendary 3%, epic 12%, rare 40%, rest magic', () => {
    const s = shares('boss', 10);
    near(s[4], 0.03, 0.006); near(s[3], 0.12); near(s[2], 0.40); near(s[1], 0.45);
    expect(s[0] + s[5]).toBe(0);
  });
  test('floor 5 boss: never legendary, epic 15%', () => {
    const s = shares('boss', 5);
    expect(s[4]).toBe(0);
    near(s[3], 0.15); near(s[2], 0.40); near(s[1], 0.45);
  });
  test('divine never drops from any source', () => {
    for (const [src, f] of [['normal', 10], ['elite', 10], ['boss', 10], ['boss', 20], ['shop', 10]] as const) expect(shares(src, f, 5000)[5]).toBe(0);
  });
  test('affix counts follow quality; legendary items carry a level-1 power of their slot', () => {
    const r = new Rng(seedState('aff'));
    let legends = 0;
    for (let i = 0; i < 6000; i++) {
      const it = rollItem(r, 'x' + i, 10, 'boss');
      expect(it.affixes.length).toBe(AFFIX_COUNT[it.quality]);
      expect(new Set(it.affixes.map(a => a.key)).size).toBe(it.affixes.length);
      if (it.quality >= 4) { legends++; expect(it.power?.lvl).toBe(1); expect(POWERS[it.power!.id].slot).toBe(it.slot); }
      else expect(it.power).toBeUndefined();
    }
    expect(legends).toBeGreaterThan(50);
  });
  test('a power adds a flat score bonus so auto-equip prefers it', () => {
    const base: Item = { id: 'a', slot: 'ring', name: 'r', tier: 1, quality: 3, base: { DEX: 2, LUK: 2 }, affixes: [], plus: 0 };
    expect(itemScore({ ...base, quality: 4, power: { id: 'fortune', lvl: 1 } })).toBeGreaterThan(itemScore(base) + 5);
    const p = newProfile('autoeq');
    const k = p.roster[0];
    p.items.push({ ...base, id: 'plain', base: { DEX: 3, LUK: 3 } }, { ...base, id: 'legend', quality: 4, power: { id: 'fortune', lvl: 1 } });
    expect(autoEquip(p, k.uuid).ok).toBe(true);
    expect(k.gear.ring).toBe('legend');
  });
});

// ------------------------------------------------------------------ powers in the engine
function duo(power: PowerId | undefined, lvl: 1 | 2 = 1, cls = 'K001', hp?: number): PartyMember[] {
  const r = new Rng(seedState('duo'));
  const b: Bonus = emptyBonus();
  if (power) addItemBonus(b, { id: 'p', slot: POWERS[power].slot, name: 'x', tier: 1, quality: lvl === 2 ? 5 : 4, base: {}, affixes: [], plus: 0, power: { id: power, lvl } });
  return [{ knight: rollKnight(r, cls, 'u0', 3, 8), slot: 0, bonus: b, hp }, { knight: rollKnight(r, 'K031', 'u1', 3, 8), slot: 2, bonus: emptyBonus() }];
}
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
const dmgBy = (ev: BattleEvent[], src: string) => ev.filter((e): e is Extract<BattleEvent, { t: 'damage' }> => e.t === 'damage' && e.source === src && !e.dot && !e.reflect);

describe('special powers', () => {
  test('เพลิงพิพากษา adds its share of every hit as extra damage', () => {
    const v = POWERS.judgement.values[0];
    const a = simulate(createBattle(duo(undefined), enc('F4_A'), 4, 'pw'));
    const b = simulate(createBattle(duo('judgement'), enc('F4_A'), 4, 'pw'));
    const ha = dmgBy(a, 'p0')[0], hb = dmgBy(b, 'p0')[0];
    const raw = ha.amount + ha.absorbed;
    expect(hb.amount + hb.absorbed).toBe(raw + Math.floor(raw * v));
  });
  test('ดูดวิญญาณ heals the wearer from its damage', () => {
    const s = createBattle(duo('soulDrain', 2, 'K001', 200), enc('F4_A'), 4, 'pw');
    const ev = simulate(s);
    const first = dmgBy(ev, 'p0')[0];
    const i = ev.indexOf(first);
    const heal = ev[i - 1];
    // life-steal heals right after the damage is dealt (reported before the damage event)
    expect(heal.t === 'heal' && heal.unit === 'p0' ? heal.amount : -1).toBe(Math.floor(first.amount * POWERS.soulDrain.values[1]));
  });
  test('ปราการ starts the battle with a shield of its share of max HP', () => {
    const s = createBattle(duo('bulwark', 2, 'K003'), enc('F4_A'), 4, 'pw');
    const u = s.units.find(x => x.id === 'p0')!;
    expect(u.barrier).toBe(Math.floor(u.maxHp * POWERS.bulwark.values[1]));
    expect(createBattle(duo(undefined, 1, 'K003'), enc('F4_A'), 4, 'pw').units[0].barrier).toBe(0);
  });
  test('สติมั่น shortens statuses on the wearer', () => {
    const v = POWERS.steadfast.values[1];
    const firstStatus = (pw?: PowerId) => {
      const s = createBattle(duo(pw, 2, 'K003'), enc('F10_BOSS'), 10, 'st');
      for (let i = 0; i < 60 * 120; i++) {
        const ev = tick(s);
        const e = ev.find(x => x.t === 'status' && x.on && x.unit === 'p0');
        if (e) return s.units[0].statuses.find(x => x.id === (e as { status: string }).status)!.time;
      }
      throw new Error('no status');
    };
    const plain = firstStatus(), short = firstStatus('steadfast');
    expect(short).toBeCloseTo(plain * (1 - v), 5);
  });
  test('หนามสะท้อน reflects melee damage, never crits, and the reflection is not reflected again', () => {
    const v = POWERS.thorns.values[1];
    const s = createBattle(duo('thorns', 2, 'K003'), enc('F5_BOSS'), 5, 'th');
    const ev = simulate(s);
    const refl = ev.filter((e): e is Extract<BattleEvent, { t: 'damage' }> => e.t === 'damage' && !!e.reflect);
    expect(refl.length).toBeGreaterThan(0);
    for (const r of refl) {
      expect(r.source).toBe('p0');
      expect(r.crit).toBe(false);
      const hitIdx = ev.lastIndexOf(ev.slice(0, ev.indexOf(r)).reverse().find(e => e.t === 'damage' && e.unit === 'p0' && !e.reflect)!);
      const hitEv = ev[hitIdx] as Extract<BattleEvent, { t: 'damage' }>;
      expect(r.amount + r.absorbed).toBe(Math.floor((hitEv.amount + hitEv.absorbed) * v));
    }
    // no reflect ever targets the knight back
    expect(refl.every(r => r.unit.startsWith('e'))).toBe(true);
  });
  test('ก้าวแรก starts the battle with ultimate energy', () => {
    const s = createBattle(duo('firstStep', 2), enc('F4_A'), 4, 'pw');
    expect(s.units[0].energy).toBe(Math.floor(100 * POWERS.firstStep.values[1]));
    expect(s.units[1].energy).toBe(0);
  });
  test('โชคชะตา heals a share of max HP on a kill', () => {
    const v = POWERS.fortune.values[1];
    const s = createBattle(duo('fortune', 2, 'K001', 150), enc('F1_A'), 1, 'ft');
    const ev = simulate(s);
    const k = ev.findIndex(e => e.t === 'death' && e.killer === 'p0');
    expect(k).toBeGreaterThan(0);
    const h = ev[k + 1];
    expect(h.t).toBe('heal');
    const u = s.units[0];
    if (h.t === 'heal') { expect(h.unit).toBe('p0'); expect(h.amount).toBeLessThanOrEqual(Math.floor(u.maxHp * v)); expect(h.amount).toBeGreaterThan(0); }
  });
  test('battles with powers stay deterministic', () => {
    const team = () => ['K003', 'K001', 'K031', 'K021', 'K062'].map((c, slot) => {
      const b = emptyBonus();
      for (const id of Object.keys(POWERS) as PowerId[]) addItemBonus(b, { id, slot: POWERS[id].slot, name: '', tier: 1, quality: 5, base: {}, affixes: [], plus: 0, power: { id, lvl: 2 } });
      return { knight: rollKnight(new Rng(seedState('d' + slot)), c, 'u' + slot, 2, 6), slot, bonus: b };
    });
    const a = createBattle(team(), enc('F10_BOSS'), 10, 'det-pw'), b = createBattle(team(), enc('F10_BOSS'), 10, 'det-pw');
    expect(JSON.stringify(simulate(a))).toBe(JSON.stringify(simulate(b)));
    expect(a.result).toBe(b.result);
  });
});

// ------------------------------------------------------------------ fusion
const mk = (id: string, q: Quality, over: Partial<Item> = {}): Item =>
  ({ id, slot: 'ring', name: 'แหวน ' + id, tier: 1, quality: q, base: { DEX: 2, LUK: 2 }, affixes: [], plus: 0, ...over });
function fuseProfile(q: Quality): Profile {
  const p = newProfile('fuse-' + q);
  p.items = [];
  const aff = (n: number) => (['STR', 'VIT', 'DEF', 'AGI'] as const).slice(0, n).map(key => ({ key, value: 3 }));
  p.items.push(mk('main', q, { affixes: aff(AFFIX_COUNT[q]), plus: 3, power: q >= 4 ? { id: 'fortune', lvl: 1 } : undefined }),
    mk('a', q, { affixes: aff(AFFIX_COUNT[q]) }), mk('b', q, { affixes: aff(AFFIX_COUNT[q]) }));
  p.res.gold = 100000; p.res.ore = 1000; p.res.bossCore = 1;
  return p;
}

describe('fusion (หลอมรวม)', () => {
  test('happy path for every step: quality +1, affixes topped up, power at legendary, level 2 at divine', () => {
    for (const q of [0, 1, 2, 3, 4] as Quality[]) {
      const p = fuseProfile(q);
      const c = fusionCost(item(p, 'main')!)!;
      const g0 = p.res.gold, o0 = p.res.ore, b0 = p.res.bossCore;
      expect(fusionCandidates(p, 'main').map(i => i.id).sort()).toEqual(['a', 'b']);
      const r = fuse(p, 'main', 'a', 'b');
      expect(r.ok).toBe(true);
      const m = item(p, 'main')!;
      expect(m.quality).toBe(q + 1);
      expect(m.affixes.length).toBe(AFFIX_COUNT[q + 1]);
      expect(new Set(m.affixes.map(a => a.key)).size).toBe(m.affixes.length);
      expect([m.name, m.plus, m.tier, m.base]).toEqual(['แหวน main', 3, 1, { DEX: 2, LUK: 2 }]);
      if (q + 1 === 4) { expect(m.power?.lvl).toBe(1); expect(POWERS[m.power!.id].slot).toBe('ring'); }
      if (q + 1 === 5) expect(m.power).toEqual({ id: 'fortune', lvl: 2 });
      if (q + 1 < 4) expect(m.power).toBeUndefined();
      expect(p.items.map(i => i.id)).toEqual(['main']);
      expect([p.res.gold, p.res.ore, p.res.bossCore]).toEqual([g0 - c.gold, o0 - c.ore, b0 - c.bossCore]);
      expect(c.bossCore).toBe(q === 4 ? 1 : 0);
    }
  });
  test('costs per tier', () => {
    expect(fusionCost(mk('x', 0, { tier: 2 }))).toEqual({ gold: 300, ore: 10, bossCore: 0 });
    expect(fusionCost(mk('x', 4))).toEqual({ gold: 6000, ore: 80, bossCore: 1 });
    expect(fusionCost(mk('x', 5))).toBeUndefined();
  });
  test('an equipped main piece may be fused; equipped materials may not', () => {
    const p = fuseProfile(1);
    const k = p.roster[0];
    expect(equip(p, k.uuid, 'main').ok).toBe(true);
    expect(fuse(p, 'main', 'a', 'b').ok).toBe(true);
    expect(k.gear.ring).toBe('main');
    const q = fuseProfile(1);
    equip(q, q.roster[0].uuid, 'a');
    expect(fusionCandidates(q, 'main').map(i => i.id)).toEqual(['b']);
    expect(fuse(q, 'main', 'a', 'b').ok).toBe(false);
    expect(fusionBlock(q, 'main', ['a', 'b'])).toContain('ถูกสวมอยู่');
  });
  test('every failure reason leaves the profile untouched', () => {
    const cases: [string, (p: Profile) => [string, string, string]][] = [
      ['missing main', () => ['nope', 'a', 'b']],
      ['missing material', () => ['main', 'a', 'nope']],
      ['same material twice', () => ['main', 'a', 'a']],
      ['main as material', () => ['main', 'main', 'a']],
      ['wrong quality', p => { item(p, 'b')!.quality = 1; return ['main', 'a', 'b']; }],
      ['wrong slot', p => { item(p, 'b')!.slot = 'boots'; return ['main', 'a', 'b']; }],
      ['wrong tier', p => { item(p, 'b')!.tier = 2; return ['main', 'a', 'b']; }],
      ['gold', p => { p.res.gold = 10; return ['main', 'a', 'b']; }],
      ['ore', p => { p.res.ore = 1; return ['main', 'a', 'b']; }],
      ['max quality', p => { for (const i of p.items) i.quality = 5; return ['main', 'a', 'b']; }],
    ];
    for (const [name, setup] of cases) {
      const p = fuseProfile(2);
      const [m, a, b] = setup(p);
      const before = JSON.stringify(p);
      const r = fuse(p, m, a, b);
      expect(r.ok, name).toBe(false);
      expect(JSON.stringify(p), name).toBe(before);
    }
    const p = fuseProfile(4); p.res.bossCore = 0;
    expect(fuse(p, 'main', 'a', 'b').ok).toBe(false);
    expect(fusionBlock(p, 'main', ['a', 'b'])).toContain('แก่นจ้าวหนาม');
    expect(fusionBlock(p, 'main', ['a'])).toContain('อีก 1 ชิ้น');
  });
  test('no profit loop: fusing then salvaging never beats salvaging the three pieces', () => {
    for (const q of [0, 1, 2, 3, 4] as Quality[]) for (const plus of [0, 5]) {
      const direct = fuseProfile(q);
      item(direct, 'main')!.plus = plus;
      const d0 = { ...direct.res };
      for (const id of ['main', 'a', 'b']) salvage(direct, id);
      const viaFuse = fuseProfile(q);
      item(viaFuse, 'main')!.plus = plus;
      const paid = fusionCost(item(viaFuse, 'main')!)!;
      fuse(viaFuse, 'main', 'a', 'b');
      const g1 = viaFuse.res.gold, o1 = viaFuse.res.ore;
      salvage(viaFuse, 'main');
      expect(viaFuse.res.gold).toBeLessThan(direct.res.gold);
      expect(viaFuse.res.ore).toBeLessThan(direct.res.ore);
      // the salvage of a fused piece alone never returns what the fusion cost
      expect(viaFuse.res.gold - g1).toBeLessThan(paid.gold);
      expect(viaFuse.res.ore - o1).toBeLessThan(paid.ore);
      expect(d0.gold).toBeLessThan(direct.res.gold);
    }
  });
});

// ------------------------------------------------------------------ salvage many, boss cores
describe('salvageMany', () => {
  test('sums the rewards and is all-or-nothing', () => {
    const p = fuseProfile(2);
    const g0 = p.res.gold, o0 = p.res.ore;
    equip(p, p.roster[0].uuid, 'main');
    const before = JSON.stringify(p);
    expect(salvageMany(p, ['a', 'main']).ok).toBe(false); // equipped
    expect(salvageMany(p, ['a', 'zzz']).ok).toBe(false); // missing
    expect(salvageMany(p, []).ok).toBe(false);
    expect(JSON.stringify(p)).toBe(before);
    const r = salvageMany(p, ['a', 'b', 'a']);
    expect(r.ok).toBe(true);
    expect(p.items.map(i => i.id)).toEqual(['main']);
    expect([p.res.gold - g0, p.res.ore - o0]).toEqual([2 * 55, 2 * 3]);
  });
});

describe('boss cores (แก่นจ้าวหนาม)', () => {
  const bossWin = (floor: number) => {
    const p = newProfile('core' + floor);
    startRun(p);
    const run = p.run!;
    run.floor = floor;
    chooseNode(p, 0);
    const s = run.battle!.state;
    for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
    s.result = 'win'; s.phase = 'done';
    return { p, rep: finishBattle(p) };
  };
  test('the floor-10 boss grants one, banked when the run is cleared', () => {
    const { p, rep } = bossWin(10);
    expect(rep.loot.bossCore).toBe(1);
    expect(rep.runOver).toBe('cleared');
    expect(p.res.bossCore).toBe(1);
  });
  test('the floor-5 boss grants none', () => {
    const { p, rep } = bossWin(5);
    expect(rep.loot.bossCore).toBe(0);
    expect(p.run!.loot.bossCore).toBe(0);
  });
  test('old saves are migrated', () => {
    const p = newProfile('old');
    startRun(p);
    const old = JSON.parse(JSON.stringify(p));
    delete old.res.bossCore; delete old.run.loot.bossCore;
    migrateProfile(old);
    expect(old.res.bossCore).toBe(0);
    expect(old.run.loot.bossCore).toBe(0);
  });
});
