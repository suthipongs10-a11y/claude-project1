import { describe, expect, it } from 'vitest';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { newProfile, nextId, toRec, type Profile } from '../src/game/profile';
import { giftCamp, GIFT_CAMP } from '../src/game/campGift';
import {
  CAMP_CAP, CAMP_H, CAMP_W, campKnights, campOrder, campRng, DOORS, kindOf, pickActivity, PROPS, rotation, SLOTS, soloSchedule, stationWeights,
  type CampKnight, type StationId,
} from '../src/ui/campPlan';
import { ALL_BARKS, barkPool } from '../src/ui/campBarks';

/** a profile with `n` knights cycling through every class */
function camp(n: number): Profile {
  const p = newProfile('camp-test');
  p.roster = [];
  p.formation = [null, null, null, null, null];
  const ids = Object.keys(CLASSES);
  const r = new Rng(seedState('camp-roster'));
  for (let i = 0; i < n; i++) p.roster.push(toRec(p, rollKnight(r, ids[i % ids.length], nextId(p, 'k'), i % 8, 1 + (i % 30))));
  p.rosterCap = Math.max(p.rosterCap, n);
  return p;
}
const knightOf = (kind: CampKnight['kind'], role: CampKnight['role'] = 'DPS', hurt: 0 | 1 | 2 = 0) => ({ kind, role, hurt });

describe('living camp: who is in camp (presentation only)', () => {
  it('sorts knights by how they train: melee, bow/gun, spell', () => {
    expect(kindOf('K001')).toBe('melee');
    expect(kindOf('K021')).toBe('shooter');
    expect(kindOf('K064')).toBe('caster');
    expect(kindOf('K038')).toBe('caster'); // holy bolts
    for (const id of Object.keys(CLASSES)) expect(['melee', 'shooter', 'caster']).toContain(kindOf(id));
  });

  it('fallen knights and knights out climbing never appear; the formation is flagged, the hurt are marked', () => {
    const p = camp(10);
    const [a, b, c, d] = p.roster;
    a.life = 'fallen';
    p.fallen.push({ uuid: b.uuid, name: b.name, classId: b.classId, rarity: b.rarity, growth: b.growth, level: b.level, floor: 3, cause: 'x', run: 1, career: b.career, legacy: 0 });
    p.run = { members: [{ uuid: c.uuid, slot: 0, ddUsed: false, fallen: false }] } as unknown as Profile['run'];
    p.formation[0] = d.uuid;
    p.roster[5].life = 'injured';
    p.roster[6].life = 'severe';
    const ks = campKnights(p);
    const ids = ks.map(k => k.uuid);
    expect(ids).not.toContain(a.uuid);
    expect(ids).not.toContain(b.uuid);
    expect(ids).not.toContain(c.uuid);
    expect(ks).toHaveLength(7);
    expect(ks.find(k => k.uuid === d.uuid)!.team).toBe(true);
    expect(ks.filter(k => k.team)).toHaveLength(1);
    expect(ks.find(k => k.uuid === p.roster[5].uuid)!.hurt).toBe(1);
    expect(ks.find(k => k.uuid === p.roster[6].uuid)!.hurt).toBe(2);
    // the sprite is the battle's sheet for the class
    for (const k of ks) expect(k.sprite).toBe(CLASSES[k.classId].sprite);
  });

  it('reading the camp never changes the profile', () => {
    const p = camp(30);
    const before = JSON.stringify(p);
    const ks = campKnights(p);
    rotation(campOrder(ks, 5), CAMP_CAP, 3);
    for (const k of ks) pickActivity(k, SLOTS, false, campRng(1));
    expect(JSON.stringify(p)).toBe(before);
  });
});

describe('living camp: rotation through the tents', () => {
  it('a single knight is always there', () => {
    const ks = campKnights(camp(1));
    for (let s = 0; s < 5; s++) expect(rotation(campOrder(ks, 9), CAMP_CAP, s)).toEqual([ks[0].uuid]);
  });

  it('a roster that fits is shown whole; a big one is capped', () => {
    const small = campKnights(camp(CAMP_CAP));
    expect(rotation(campOrder(small, 1), CAMP_CAP, 7)).toHaveLength(CAMP_CAP);
    const big = campKnights(camp(180));
    for (let s = 0; s < 400; s += 37) {
      const on = rotation(campOrder(big, 1), CAMP_CAP, s);
      expect(on).toHaveLength(CAMP_CAP);
      expect(new Set(on).size).toBe(CAMP_CAP);
    }
  });

  it('the formation stays; one knight leaves and one arrives per step; everyone gets a turn', () => {
    const p = camp(60);
    p.formation = p.roster.slice(0, 5).map(k => k.uuid);
    const order = campOrder(campKnights(p), 42);
    const team = p.formation as string[];
    const seen = new Set<string>();
    let prev = rotation(order, CAMP_CAP, 0);
    for (let s = 1; s <= 60; s++) {
      const on = rotation(order, CAMP_CAP, s);
      for (const u of team) expect(on).toContain(u);
      expect(on.filter(u => !prev.includes(u))).toHaveLength(1);
      on.forEach(u => seen.add(u));
      prev = on;
    }
    expect(seen.size).toBe(60);
  });

  it('the order is fixed for a seed and differs between seeds', () => {
    const ks = campKnights(camp(40));
    const a = campOrder(ks, 123).map(k => k.uuid), b = campOrder([...ks].reverse(), 123).map(k => k.uuid);
    expect(a).toEqual(b);
    expect(campOrder(ks, 124).map(k => k.uuid)).not.toEqual(a);
  });
});

describe('living camp: stations and schedules', () => {
  it('every spot stands on the ground band inside the world, with unique ids', () => {
    expect(new Set(SLOTS.map(s => s.id)).size).toBe(SLOTS.length);
    for (const s of [...SLOTS, ...DOORS, ...Object.values(PROPS)]) {
      expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThanOrEqual(CAMP_W);
      expect(s.y).toBeGreaterThanOrEqual(112); expect(s.y).toBeLessThanOrEqual(CAMP_H - 8);
    }
    expect(SLOTS.length).toBeGreaterThanOrEqual(CAMP_CAP); // room for a full camp before anyone has to use a tent
  });

  it('knights train where it makes sense', () => {
    expect(stationWeights(knightOf('melee'), false).range).toBe(0);
    expect(stationWeights(knightOf('shooter'), false).dummy).toBe(0);
    expect(stationWeights(knightOf('shooter'), false).spar).toBe(0);
    const sup = stationWeights(knightOf('caster', 'Support'), false), dps = stationWeights(knightOf('caster'), false);
    expect(sup.fire).toBeGreaterThan(dps.fire);
    for (const hurt of [1, 2] as const) {
      const w = stationWeights(knightOf('melee', 'DPS', hurt), false);
      expect(w.dummy + w.spar + w.range + w.forge).toBe(0);
    }
    // night: the fire draws a crowd
    expect(stationWeights(knightOf('melee'), true).fire).toBeGreaterThan(stationWeights(knightOf('melee'), false).fire * 2);
    expect(stationWeights(knightOf('melee'), false, true).spar).toBeGreaterThan(stationWeights(knightOf('melee'), false).spar);
  });

  it('picks only free slots the knight may use, night seats only at night, and a tent when all is full', () => {
    const r = campRng(7);
    for (let i = 0; i < 400; i++) {
      const kind = (['melee', 'shooter', 'caster'] as const)[i % 3];
      const free = SLOTS.filter((_, j) => (i + j) % 3 !== 0);
      const night = i % 2 === 0;
      const p = pickActivity(knightOf(kind), free, night, r);
      if (p.slot) {
        expect(free).toContain(p.slot);
        expect(p.slot.st).toBe(p.st);
        if (p.slot.kinds) expect(p.slot.kinds).toContain(kind);
        if (p.slot.night) expect(night).toBe(true);
        if (kind === 'melee') expect(p.st).not.toBe('range');
        if (kind !== 'melee') expect(['dummy', 'spar']).not.toContain(p.st);
      } else {
        expect(p.st).toBe('tent');
        expect(DOORS).toContain(p.door);
      }
      expect(p.dur).toBeGreaterThan(0);
    }
    expect(pickActivity(knightOf('melee'), [], false, r).st).toBe('tent');
  });

  it('a schedule is the same for the same seed and differs for another', () => {
    const k = knightOf('melee', 'Tank');
    const a = soloSchedule(k, 99, 30), b = soloSchedule(k, 99, 30), c = soloSchedule(k, 100, 30);
    expect(a).toEqual(b);
    expect(c).not.toEqual(a);
    // it moves about: no station twice in a row, and over time it visits several
    for (let i = 1; i < a.length; i++) expect(a[i].st).not.toBe(a[i - 1].st);
    expect(new Set(a.map(x => x.st)).size).toBeGreaterThanOrEqual(4);
    const sts = new Set<StationId>(soloSchedule(knightOf('shooter'), 3, 60).map(x => x.st));
    expect(sts.has('range')).toBe(true);
  });
});

describe('living camp: barks and the tester gift', () => {
  it('has at least 30 short Thai lines, and a pool for every moment', () => {
    expect(ALL_BARKS.length).toBeGreaterThanOrEqual(30);
    for (const l of ALL_BARKS) { expect(l).toMatch(/[฀-๿]/); expect(l.length).toBeLessThanOrEqual(40); }
    for (const st of ['dummy', 'spar', 'fire', 'forge', 'board', 'range', 'tent', 'wander'] as StationId[]) {
      expect(barkPool({ st, night: false, hurt: false, team: false, family: 'martial' }).length).toBeGreaterThan(3);
    }
    expect(barkPool({ st: 'fire', night: false, hurt: true, team: false, family: 'holy' }).length).toBeGreaterThan(0);
  });

  it('?gift=campfull adds a varied roster without touching the save stream or the summon pity', () => {
    const p = newProfile('gift-test');
    const rng = JSON.stringify(p.rng), pity = JSON.stringify(p.pity), n0 = p.roster.length;
    const ks = giftCamp(p);
    expect(ks).toHaveLength(GIFT_CAMP.knights);
    expect(p.roster.length).toBe(n0 + GIFT_CAMP.knights);
    expect(p.rosterCap).toBeGreaterThanOrEqual(p.roster.length);
    expect(JSON.stringify(p.rng)).toBe(rng);
    expect(JSON.stringify(p.pity)).toBe(pity);
    expect(new Set(ks.map(k => CLASSES[k.classId].family)).size).toBe(new Set(Object.values(CLASSES).map(c => c.family)).size);
    expect(new Set(ks.map(k => k.rarity)).size).toBeGreaterThanOrEqual(5);
    expect(ks.some(k => k.life === 'injured')).toBe(true);
    const kinds = new Set(campKnights(p).map(k => k.kind));
    expect(kinds.size).toBe(3);
  });
});
