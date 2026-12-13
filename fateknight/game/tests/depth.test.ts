/**
 * Tower depth (fateknight/HANDOFF_TH.md 9.12): floor chiefs from floor 41, big-boss retinues that grow with the floor,
 * boss wards (magic resistance, capped reflect, anti-gang-up) and the depth scale. Everything is data in core/depth.ts;
 * knight-vs-knight fights and fights without `EncounterDef.deep` never meet any of it.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CHIEFS, ENCOUNTERS, ENEMIES, MINIONS, isBigBoss } from '../src/core/data';
import { bossDepth, chiefCount, chiefMul, depthScale, retinueFor, wardFor } from '../src/core/depth';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { chiefsFor, depthEncounter } from '../src/game/depth';
import { STRETCHES, LEGENDS, stretchOf } from '../src/game/stretches';
import { bossCallSheets } from '../src/scenes/sheets';
import manifest from '../public/assets/sprites.json';

const IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];
function party(level: number, seed: string): PartyMember[] {
  const r = new Rng(seedState(seed));
  const out = IDS.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 2, level), slot, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, IDS);
  return out;
}
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
const deepFight = (id: string, floor: number, kind: string, seed = 'dp') =>
  createBattle(party(100, seed), depthEncounter(enc(id), floor, kind, seed), floor, seed);
const foesOf = (s: BattleState) => s.units.filter(u => u.side === 'e');

describe('retinue by floor', () => {
  it('2 up to floor 40, rising to 6 from floor 101; never fewer than 2, never more than 6', () => {
    for (const f of [1, 10, 20, 30, 40]) expect(retinueFor(f).start).toBe(2);
    expect(retinueFor(41).start).toBe(3);
    expect(retinueFor(61).start).toBe(4);
    expect(retinueFor(81).start).toBe(5);
    expect(retinueFor(101).start).toBe(6);
    expect(retinueFor(190).start).toBe(6);
    let prev = 0;
    for (let f = 1; f <= 400; f++) {
      const r = retinueFor(f);
      expect(r.start).toBeGreaterThanOrEqual(2);
      expect(r.cap).toBeLessThanOrEqual(6);
      expect(r.cap).toBeGreaterThanOrEqual(r.start);
      expect(r.start).toBeGreaterThanOrEqual(prev);
      prev = r.start;
    }
  });

  it('every big boss starts its fight with exactly `start` minions beside it, and calls never pass the cap', () => {
    const bigs = [...STRETCHES.map(st => st.bigBoss), ...LEGENDS.map(lg => lg.bigBoss)];
    for (const id of bigs) {
      for (const floor of [10, 50, 100, 150]) {
        const s = deepFight(id, floor, 'boss');
        const boss = foesOf(s).find(u => u.boss && isBigBoss(ENEMIES[u.defId]));
        expect(boss, id).toBeTruthy();
        const kin = foesOf(s).filter(u => u.minion);
        expect(kin.length, `${id}@${floor}`).toBe(retinueFor(floor).start);
        for (const m of kin) expect(MINIONS[m.defId].byBoss, m.defId).toBeTruthy();
      }
    }
    // a whole fight: the brood alive never passes the cap
    const s = deepFight('F10_BOSS', 100, 'boss');
    for (const u of s.units) if (u.side === 'p') { u.maxHp *= 50; u.hp = u.maxHp; }
    let most = 0;
    for (let i = 0; i < 60 * 60 && s.phase !== 'done'; i++) { tick(s); most = Math.max(most, s.units.filter(u => u.side === 'e' && u.minion && u.alive).length); }
    expect(most).toBeLessThanOrEqual(retinueFor(100).cap);
    expect(most).toBeGreaterThanOrEqual(retinueFor(100).start);
  });

  it('a fight without the depth flag (quest, trial, mirror) has no retinue and no ward', () => {
    const s = createBattle(party(10, 'x'), enc('F10_BOSS'), 10, 'x');
    expect(foesOf(s).filter(u => u.minion).length).toBe(0);
    expect(foesOf(s).every(u => !u.depthWard)).toBe(true);
  });

  it('retinue sprites are loaded with the fight and exist in the sprite manifest', () => {
    for (const e of Object.values(ENEMIES)) {
      if (!e.retinue) continue;
      for (const r of e.retinue) expect((manifest as Record<string, unknown>)[MINIONS[r.minion].sprite], r.minion).toBeTruthy();
      expect(bossCallSheets([e])).toEqual(expect.arrayContaining(e.retinue.map(r => MINIONS[r.minion].sprite)));
    }
  });
});

describe('boss wards by floor', () => {
  it('none at floor 10, never falling as the floor rises, rising in steps', () => {
    expect(wardFor(10)).toEqual({ mres: 0, reflect: 0, cap: 0, crowd: 0 });
    let prev = wardFor(1);
    const seen = new Set<number>();
    for (let f = 1; f <= 400; f++) {
      const w = wardFor(f);
      expect(w.mres).toBeGreaterThanOrEqual(prev.mres);
      expect(w.reflect).toBeGreaterThanOrEqual(prev.reflect);
      expect(w.cap).toBeGreaterThanOrEqual(prev.cap);
      expect(w.crowd).toBeGreaterThanOrEqual(prev.crowd);
      seen.add(w.mres);
      prev = w;
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
    expect(wardFor(190).mres).toBeLessThanOrEqual(0.5);
    expect(wardFor(190).cap).toBeLessThanOrEqual(0.1);
  });

  it('a big boss in a deep fight carries the ward of its floor; minis and regular foes do not', () => {
    for (const floor of [20, 100, 190]) {
      const s = deepFight('F10_BOSS', floor, 'boss');
      const boss = foesOf(s).find(u => u.boss)!;
      expect(boss.depthWard).toMatchObject(wardFor(floor));
    }
    const mini = deepFight('F5_BOSS', 95, 'boss');
    expect(foesOf(mini).every(u => !u.depthWard)).toBe(true);
  });

  it('reflect never takes more than `cap` of the attacker\'s max HP per blow', () => {
    for (const floor of [60, 150, 190]) {
      const s = deepFight('F10_BOSS', floor, 'boss', 'rf');
      for (const u of s.units) if (u.side === 'p') { u.maxHp *= 20; u.hp = u.maxHp; }
      const cap = wardFor(floor).cap;
      let backs = 0;
      for (let i = 0; i < 60 * 40 && s.phase !== 'done'; i++) {
        for (const e of tick(s)) {
          if (e.t !== 'damage' || !e.reflect) continue;
          const src = s.units.find(u => u.id === e.source);
          if (!src?.boss) continue; // other reflects (thorns, mirrors) have their own caps
          const target = s.units.find(u => u.id === e.unit)!;
          backs++;
          expect(e.amount + e.absorbed).toBeLessThanOrEqual(Math.floor(target.maxHp * cap));
        }
      }
      expect(backs, `floor ${floor}`).toBeGreaterThan(0);
    }
  });
});

describe('floor chiefs', () => {
  it('none through floor 40; 1 on 41-60, 2 on 61-80, 3 on 81-100, 4 from 101 on', () => {
    for (const f of [1, 20, 40]) expect(chiefCount(f)).toBe(0);
    for (const f of [41, 45, 60]) expect(chiefCount(f)).toBe(1);
    for (const f of [61, 65, 80]) expect(chiefCount(f)).toBe(2);
    for (const f of [81, 99, 100]) expect(chiefCount(f)).toBe(3);
    for (const f of [101, 150, 190, 400]) expect(chiefCount(f)).toBe(4);
  });

  it('a normal fight past floor 40 holds exactly that many chiefs, each bigger and from existing art', () => {
    for (const floor of [41, 45, 63, 77, 99, 125, 188]) {
      const e = stretchOf(floor).enc['1'] ? enc(Object.values(stretchOf(floor).enc)[0][0]) : enc('F1_A');
      const out = depthEncounter(e, floor, 'normal', `s${floor}`);
      const chiefs = out.slots.filter(id => id && ENEMIES[id].chief);
      expect(chiefs.length, `floor ${floor}`).toBe(chiefCount(floor));
      // a zone holds 3 kinds of chief: the fourth of a floor repeats one
      expect(new Set(chiefs).size).toBe(Math.min(chiefs.length, 3));
      expect(out.slots.filter(Boolean).length).toBeGreaterThanOrEqual(e.slots.filter(Boolean).length);
      for (const id of chiefs) {
        const def = ENEMIES[id!];
        expect(def.look!.scale).toBeGreaterThan(1);
        expect(def.nameTh).toMatch(/^หัวหน้า/);
        expect((manifest as Record<string, unknown>)[def.sprite], def.sprite).toBeTruthy();
      }
      const s = createBattle(party(100, 'c'), out, floor, 'c');
      const ch = foesOf(s).filter(u => ENEMIES[u.defId].chief);
      expect(ch.length).toBe(chiefCount(floor));
      for (const u of ch) expect(u.look).toBeTruthy();
    }
  });

  it('floors 1-40 and boss floors get none; the zone has chiefs to give and strength steps up every 5 floors', () => {
    expect(depthEncounter(enc('F1_A'), 30, 'normal', 's').slots.some(id => id && ENEMIES[id].chief)).toBe(false);
    expect(depthEncounter(enc('W5_BOSS'), 55, 'boss', 's').slots.some(id => id && ENEMIES[id].chief)).toBe(false);
    for (const z of ['woods', 'wilds', 'hollows', 'crypt']) expect(CHIEFS.filter(c => c.zone === z).length).toBeGreaterThanOrEqual(3);
    expect(chiefsFor(30, 's')).toEqual([]);
    expect(chiefMul(46).hp).toBeGreaterThan(chiefMul(45).hp);
    expect(chiefMul(46).atk).toBeGreaterThan(chiefMul(45).atk);
    expect(chiefMul(45)).toEqual(chiefMul(41));
  });

  it('the depth scale and boss scale are 1 up to floor 40 / 10 (bare parties never get harder)', () => {
    expect(depthScale(40)).toEqual({ hp: 1, atk: 1, def: 1 });
    expect(depthScale(1)).toEqual({ hp: 1, atk: 1, def: 1 });
    expect(bossDepth(10).hp).toBeLessThanOrEqual(1);
  });
});

describe('determinism', () => {
  it('the same depth fight gives the same events twice; the encounter pick is a pure function of its seed', () => {
    const run = () => {
      const s = deepFight('F10_BOSS', 100, 'boss', 'det');
      const ev = simulate(s);
      return JSON.stringify([s.result, s.time, ev.length, ev.slice(0, 400), ev.slice(-50)]);
    };
    expect(run()).toBe(run());
    const a = depthEncounter(enc('F1_A'), 130, 'normal', 'seed1');
    expect(depthEncounter(enc('F1_A'), 130, 'normal', 'seed1')).toEqual(a);
    const n = deepFight('F1_A', 70, 'normal', 'detn');
    const m = deepFight('F1_A', 70, 'normal', 'detn');
    expect(JSON.stringify(simulate(n))).toBe(JSON.stringify(simulate(m)));
  });
});
