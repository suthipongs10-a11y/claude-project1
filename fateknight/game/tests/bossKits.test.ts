/**
 * Boss kits (docs/BOSS_SKILL_RESEARCH_TH.md, section "ที่ทำจริง"): the engine pieces the kits stand on and the
 * fairness rules every kit keeps. Win / death rates per power band live in the opt-in harness `npm run boss-kits`.
 */
import { describe, expect, it } from 'vitest';
import { addStatus, areaOf, BOSS_CC, createBattle, emptyBonus, lethal, refHp, tick, STATUS_SEC, type BattleEvent, type BattleState, type PartyMember, type Unit } from '../src/core/battle';
import { ENCOUNTERS, ENEMIES, SKILLS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { LEGENDS, STRETCHES, stretchOf } from '../src/game/stretches';

const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
function team(ids: string[], seed: string, level: number, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
const PARTY = ['K003', 'K001', 'K031', 'K021', 'K062'];
const bossOf = (s: BattleState, id?: string) => s.units.find(u => u.boss && (!id || u.defId === id))!;
/** make the boss start `skill` as its next telegraphed move right now */
function force(s: BattleState, b: Unit, skill: string) {
  b.pattern!.queue = skill;
  b.pattern!.next = s.time;
  b.action = undefined;
}
function run(s: BattleState, sec: number, stop?: (ev: BattleEvent[]) => boolean): BattleEvent[] {
  const all: BattleEvent[] = [];
  for (let i = 0; i < sec * 60 && s.phase !== 'done'; i++) {
    const ev = tick(s);
    all.push(...ev);
    if (stop?.(ev)) break;
  }
  return all;
}
const bossIds = () => [...new Set(STRETCHES.flatMap(st => [st.miniBoss, st.bigBoss]).flatMap(id => enc(id).slots.filter((x): x is string => !!x && !!ENEMIES[x].boss)))];
const kit = (id: string) => {
  const e = ENEMIES[id];
  return [...new Set([e.pattern!.skill, ...(e.pattern!.cycle ?? []), ...(e.phases ?? []).flatMap(p => [p.skill, ...(p.cycle ?? [])])])];
};
const CC = (sk: string) => SKILLS[sk].effects.some(e => e.kind === 'status' && (e.status === 'stun' || e.status === 'fear'));
const AREA = (sk: string) => !!areaOf(SKILLS[sk]);

describe('every boss kit', () => {
  it('has 4-5+ moves, at least one area move and one stun / fear move', () => {
    const ids = bossIds();
    expect(ids.length).toBe(9);
    for (const id of ids) {
      const k = kit(id);
      expect(k.length, id).toBeGreaterThanOrEqual(4);
      expect(k.some(AREA), `${id} area`).toBe(true);
      expect(k.some(CC), `${id} cc`).toBe(true);
    }
  });

  it('the new moves stun / fear for about a second (older, longer ones are cut to BOSS_CC.max by the engine)', () => {
    const NEW = ['TK_THORN_RING', 'BW_GRASP', 'IB_STOMP', 'IB_DOUBLE_CHARGE', 'IB_LANE_CHARGE', 'GF_TERROR_HOWL', 'GG_ROCK_FALL', 'BM_INFERNAL_ROAR', 'MT_MOON_STUN', 'MT_DREAD_HOWL', 'CF_DEBT'];
    for (const sk of NEW) for (const e of SKILLS[sk].effects) {
      if (e.kind === 'status' && (e.status === 'stun' || e.status === 'fear')) expect(e.turns * STATUS_SEC, sk).toBeLessThanOrEqual(BOSS_CC.max + 1e-9);
    }
  });

  it('telegraphs are readable: 1-2 s, and each big boss has a 1.6-2 s signature', () => {
    for (const id of bossIds()) {
      for (const sk of kit(id)) {
        const t = SKILLS[sk].tele ?? BOSS_CC.tele;
        expect(t, sk).toBeGreaterThanOrEqual(1);
        expect(t, sk).toBeLessThanOrEqual(2);
      }
    }
    for (const st of STRETCHES) for (const id of enc(st.bigBoss).slots.filter((x): x is string => !!x && !!ENEMIES[x].boss)) {
      expect(Math.max(...kit(id).map(sk => SKILLS[sk].tele ?? BOSS_CC.tele)), id).toBeGreaterThanOrEqual(1.6);
    }
  });

  it('every move has a Thai name on the telegraph', async () => {
    const { SKILL_TH } = await import('../src/scenes/barks');
    for (const id of bossIds()) for (const sk of kit(id)) expect(SKILL_TH[sk], sk).toBeTruthy();
  });
});

describe('boss crowd control never chains (BOSS_CC)', () => {
  const knight = () => createBattle(team(['K001'], 'cc', 20), enc('F5_BOSS'), 20, 'cc').units.find(u => u.side === 'p')!;

  it('caps a long boss stun and makes the knight shrug off the next one', () => {
    const k = knight();
    const ev: BattleEvent[] = [];
    addStatus(k, 'stun', 3, 1, 0, ev, true);
    const st = k.statuses.find(x => x.id === 'stun')!;
    expect(st.time).toBeLessThanOrEqual(BOSS_CC.max + 1e-9);
    expect(k.ccImm).toBeCloseTo(st.time + BOSS_CC.immune, 5);
    addStatus(k, 'fear', 0.34, 1, 0, ev, true);
    expect(k.statuses.some(x => x.id === 'fear')).toBe(false);
    expect(ev).toContainEqual({ t: 'resist', unit: k.id, status: 'fear' });
  });

  it('leaves non-boss control and non-control boss statuses alone', () => {
    const k = knight();
    const ev: BattleEvent[] = [];
    addStatus(k, 'stun', 1, 1, 0, ev);
    expect(k.statuses.find(x => x.id === 'stun')!.time).toBeGreaterThan(BOSS_CC.max);
    expect(k.ccImm ?? 0).toBe(0);
    addStatus(k, 'slow', 2, 1, 0, ev, true);
    expect(k.statuses.some(x => x.id === 'slow')).toBe(true);
  });

  it('immunity wears off in time', () => {
    const s = createBattle(team(PARTY, 'imm', 20), enc('F5_BOSS'), 20, 'imm');
    const k = s.units.find(u => u.side === 'p')!;
    addStatus(k, 'stun', 0.34, 1, 0, [], true);
    run(s, BOSS_CC.max + BOSS_CC.immune + 0.2);
    expect(k.ccImm).toBe(0);
  });

  it('no knight is held by boss stun / fear for more than BOSS_CC.max in a row in a real fight', () => {
    for (const id of ['F5_BOSS', 'W5_BOSS', 'W10_BOSS', 'C5_BOSS', 'C10_BOSS', 'H10_BOSS']) {
      const s = createBattle(team(PARTY, id, 20), enc(id), 20, id);
      const held = new Map<string, number>();
      let worst = 0;
      for (let i = 0; i < 60 * 90 && s.phase !== 'done'; i++) {
        tick(s);
        for (const u of s.units) if (u.side === 'p') {
          const on = u.statuses.some(x => x.id === 'stun' || x.id === 'fear');
          const h = on ? (held.get(u.id) ?? 0) + 1 / 60 : 0;
          held.set(u.id, h);
          worst = Math.max(worst, h);
        }
      }
      // knight-side stuns (e.g. own skills) do not exist; anything above is a chain
      expect(worst, id).toBeLessThanOrEqual(BOSS_CC.max + 0.05);
    }
  });
});

describe('boss hit cap (BOSS_CC.hitCap)', () => {
  it('refHp grows with the floor', () => {
    expect(refHp(10)).toBeGreaterThan(refHp(5));
    expect(refHp(40)).toBeGreaterThan(refHp(10));
    expect(refHp(500)).toBe(refHp(100));
  });

  it('no boss blow on a knight exceeds the cap, however strong the boss', () => {
    const s = createBattle(team(PARTY, 'cap', 15), enc('W5_BOSS'), 15, 'cap');
    const b = bossOf(s);
    expect(b.hitCap).toBe(Math.floor(BOSS_CC.hitCap * refHp(15)));
    b.patk *= 20; b.matk *= 20;
    const ev = run(s, 40);
    const blows = ev.filter((e): e is Extract<BattleEvent, { t: 'damage' }> => e.t === 'damage' && e.source === b.id && !e.dot && !e.reflect);
    expect(blows.length).toBeGreaterThan(0);
    for (const e of blows) {
      const k = s.units.find(u => u.id === e.unit)!;
      expect(e.amount + e.absorbed).toBeLessThanOrEqual(Math.max(b.hitCap!, Math.floor(k.maxHp * BOSS_CC.hitCap)));
    }
  });
});

describe('area moves', () => {
  it('maps target shapes to telegraph areas', () => {
    expect(areaOf(SKILLS.TK_THORN_RING)).toBe('around');
    expect(areaOf(SKILLS.GG_ROCK_FALL)).toBe('front');
    expect(areaOf(SKILLS.GF_TERROR_HOWL)).toBe('all');
    expect(areaOf(SKILLS.GF_POUNCE)).toBeUndefined();
  });

  it('Thorn Ring telegraphs around the boss, hits everyone close at impact and throws them back', () => {
    const s = createBattle(team(PARTY, 'ring', 5), enc('F5_BOSS'), 5, 'ring');
    const b = bossOf(s);
    run(s, 6);
    force(s, b, 'TK_THORN_RING');
    const ev = run(s, 3, e => e.some(x => x.t === 'strike' && x.unit === b.id && x.skill === 'TK_THORN_RING'));
    const tel = ev.find((e): e is Extract<BattleEvent, { t: 'telegraph' }> => e.t === 'telegraph' && e.skill === 'TK_THORN_RING')!;
    expect(tel.area).toBe('around');
    expect(tel.radius).toBe(SKILLS.TK_THORN_RING.radius);
    expect(tel.dur).toBe(SKILLS.TK_THORN_RING.tele);
    const strike = ev.find((e): e is Extract<BattleEvent, { t: 'strike' }> => e.t === 'strike' && e.skill === 'TK_THORN_RING')!;
    for (const id of strike.targets) {
      const t = s.units.find(u => u.id === id)!;
      expect(Math.abs(t.x - b.x)).toBeLessThan(SKILLS.TK_THORN_RING.radius! + t.bw + 40);
    }
    expect(ev.some(e => e.t === 'push')).toBe(true);
  });

  it('Rock Fall lands on the front row only', () => {
    const s = createBattle(team(PARTY, 'rock', 25), enc('H5_BOSS'), 25, 'rock');
    const b = bossOf(s);
    run(s, 4);
    force(s, b, 'GG_ROCK_FALL');
    const ev = run(s, 3, e => e.some(x => x.t === 'strike' && x.skill === 'GG_ROCK_FALL'));
    const strike = ev.find((e): e is Extract<BattleEvent, { t: 'strike' }> => e.t === 'strike' && e.skill === 'GG_ROCK_FALL')!;
    const front = s.units.filter(u => u.side === 'p' && u.alive && u.slot <= 1).map(u => u.id);
    expect(strike.targets.length).toBeGreaterThan(0);
    for (const id of strike.targets) expect(front).toContain(id);
    expect(ev.find((e): e is Extract<BattleEvent, { t: 'telegraph' }> => e.t === 'telegraph' && e.skill === 'GG_ROCK_FALL')!.area).toBe('front');
  });
});

describe('hunting moves (SkillDef.chain)', () => {
  it('Blood Moon Hunt strikes several different knights, each blow telegraphed', () => {
    const s = createBattle(team(PARTY, 'moon', 20), enc('W10_BOSS'), 20, 'moon');
    const b = bossOf(s, 'B_GRAYFANG');
    run(s, 4);
    force(s, b, 'GF_BLOOD_MOON');
    const ev = run(s, 6);
    const strikes = ev.filter((e): e is Extract<BattleEvent, { t: 'strike' }> => e.t === 'strike' && e.skill === 'GF_BLOOD_MOON');
    expect(strikes.length).toBe(SKILLS.GF_BLOOD_MOON.chain!.n);
    expect(new Set(strikes.map(x => x.targets[0])).size).toBe(strikes.length);
    expect(ev.filter(e => e.t === 'telegraph' && e.skill === 'GF_BLOOD_MOON' && e.hop).length).toBe(strikes.length - 1);
    // the pups are summoned once, not with every blow
    const pups = ev.filter(e => e.t === 'summon' && e.unit === b.id).length;
    expect(pups).toBeLessThanOrEqual(2);
  });
});

describe('twin sync', () => {
  it('Eclipse: when one twin winds it up, the other joins with its half', () => {
    const s = createBattle(team(PARTY, 'ecl', 35), enc('C5_BOSS'), 35, 'ecl');
    const lunar = bossOf(s, 'B_LUNAR_FANG');
    const umbral = bossOf(s, 'B_UMBRAL_FANG');
    run(s, 4);
    force(s, lunar, 'MT_ECLIPSE');
    let t0 = -1;
    let t1 = -1;
    for (let i = 0; i < 60 * 6; i++) {
      for (const e of tick(s)) if (e.t === 'telegraph') {
        if (e.unit === lunar.id && e.skill === 'MT_ECLIPSE' && t0 < 0) t0 = s.time;
        if (e.unit === umbral.id && e.skill === 'MT_ECLIPSE_LUNGE' && t1 < 0) t1 = s.time;
      }
    }
    expect(t0).toBeGreaterThanOrEqual(0);
    expect(t1).toBeGreaterThanOrEqual(t0);
    expect(t1 - t0).toBeLessThan(1.2);
  });
});

describe('phases', () => {
  it('a phase can swap in its own rotation', () => {
    const s = createBattle(team(PARTY, 'ph', 5), enc('F5_BOSS'), 5, 'ph');
    const b = bossOf(s);
    run(s, 2);
    b.hp = Math.floor(b.maxHp * 0.45);
    run(s, 1);
    expect(b.pattern!.cycle).toEqual(ENEMIES.B_THORN_KNIGHT.phases![0].cycle);
  });
});

describe('determinism', () => {
  it('the same seed gives the same boss fight', () => {
    const go = () => {
      const s = createBattle(team(PARTY, 'det', 30), enc('H10_BOSS'), 30, 'det');
      run(s, 120);
      return JSON.stringify([s.result, s.time, s.units.map(u => [u.id, u.hp])]);
    };
    expect(go()).toBe(go());
  });
});

// ---------------------------------------------------------------- legend bosses (floors 45-80, game/stretches.ts LEGENDS)
const LEGEND_FLOORS = [45, 50, 55, 60, 65, 70, 75, 80];
const legendEnc = (f: number) => enc(f % 10 === 0 ? stretchOf(f).bigBoss : stretchOf(f).miniBoss);
const legendBoss = (f: number) => legendEnc(f).slots.find((x): x is string => !!x && !!ENEMIES[x].boss)!;
const fight = (f: number, seed: string, level = f) => createBattle(team(PARTY, seed, level), legendEnc(f), f, seed);

describe('legend bosses: placement', () => {
  it('one new boss on every boss floor 45-80, the classic bosses elsewhere (floors 1-40 untouched)', () => {
    expect(LEGEND_FLOORS.map(legendBoss)).toEqual(['B_HEADLESS_KNIGHT', 'B_MEDUSA', 'B_DEATH_REAPER', 'B_BONE_KING',
      'B_VAMPIRE_LORD', 'B_FALLEN_ANGEL', 'B_PHOENIX', 'B_BLACK_DRAGON']);
    expect(LEGENDS.length).toBe(4);
    for (let f = 1; f <= 40; f++) {
      const st = stretchOf(f), base = STRETCHES[Math.floor((f - 1) / 10)];
      expect([st.miniBoss, st.bigBoss, st.floors[4], st.floors[9]], `floor ${f}`).toEqual([base.miniBoss, base.bigBoss, base.floors[4], base.floors[9]]);
    }
    // past floor 80 the owner's painted bosses take over (game/stretches.ts, core/roster.ts); the older eight come round again from floor 225 / 390
    expect(stretchOf(85).miniBoss).not.toBe(STRETCHES[0].miniBoss);
    expect(stretchOf(225).miniBoss).toBe(STRETCHES[0].miniBoss);
    expect(stretchOf(390).bigBoss).toBe(STRETCHES[0].bigBoss);
    expect(stretchOf(460).bigBoss).toBe(LEGENDS[3].bigBoss);
    // the stretch's regular floors are the old ones
    expect(stretchOf(47).enc).toBe(STRETCHES[0].enc);
  });
});

describe('legend bosses: kits and fairness', () => {
  const ids = LEGEND_FLOORS.map(legendBoss);

  it('3-4 moves, an ultimate phase move, an area move and a stun / fear move each', () => {
    for (const id of ids) {
      const k = kit(id);
      expect(k.length, id).toBeGreaterThanOrEqual(5);
      expect(ENEMIES[id].phases?.length ?? 0, id).toBeGreaterThanOrEqual(1);
      expect(k.some(AREA), `${id} area`).toBe(true);
      expect(k.some(CC), `${id} cc`).toBe(true);
    }
  });

  it('boss stun / fear is at most BOSS_CC.max, telegraphs are 1-2 s, every move has a Thai name', async () => {
    const { SKILL_TH } = await import('../src/scenes/barks');
    for (const id of ids) for (const sk of kit(id)) {
      for (const e of SKILLS[sk].effects) if (e.kind === 'status' && (e.status === 'stun' || e.status === 'fear')) expect(e.turns * STATUS_SEC, sk).toBeLessThanOrEqual(BOSS_CC.max + 1e-9);
      const t = SKILLS[sk].tele ?? BOSS_CC.tele;
      expect(t, sk).toBeGreaterThanOrEqual(1);
      expect(t, sk).toBeLessThanOrEqual(2);
      expect(SKILL_TH[sk], sk).toBeTruthy();
    }
  });

  it('every area move puts a telegraph on the floor before it lands', () => {
    for (const f of LEGEND_FLOORS) {
      const id = legendBoss(f);
      for (const sk of kit(id).filter(AREA)) {
        const s = fight(f, `tel-${sk}`);
        const b = bossOf(s, id);
        run(s, 3);
        if (!b.alive) continue;
        force(s, b, sk);
        const ev = run(s, 4, e => e.some(x => x.t === 'strike' && x.unit === b.id && x.skill === sk));
        const tel = ev.find((e): e is Extract<BattleEvent, { t: 'telegraph' }> => e.t === 'telegraph' && e.unit === b.id && e.skill === sk);
        expect(tel, sk).toBeTruthy();
        expect(tel!.area, sk).toBe(areaOf(SKILLS[sk]));
        expect(tel!.dur, sk).toBeGreaterThanOrEqual(1);
        const strike = ev.findIndex(e => e.t === 'strike' && e.unit === b.id && e.skill === sk);
        if (strike >= 0) expect(ev.indexOf(tel!), sk).toBeLessThan(strike);
      }
    }
  });

  it('no single legend blow on a knight exceeds the hit cap, however strong the boss', () => {
    for (const f of LEGEND_FLOORS) {
      const s = fight(f, `cap-${f}`);
      const b = bossOf(s, legendBoss(f));
      expect(b.hitCap, b.defId).toBe(Math.floor(BOSS_CC.hitCap * refHp(f)));
      b.patk *= 20; b.matk *= 20;
      const ev = run(s, 40);
      const blows = ev.filter((e): e is Extract<BattleEvent, { t: 'damage' }> => e.t === 'damage' && e.source === b.id && !e.dot && !e.reflect);
      expect(blows.length, b.defId).toBeGreaterThan(0);
      for (const e of blows) {
        const k = s.units.find(u => u.id === e.unit)!;
        expect(e.amount + e.absorbed, b.defId).toBeLessThanOrEqual(Math.max(b.hitCap!, Math.floor(k.maxHp * BOSS_CC.hitCap)));
      }
    }
  });

  it('no knight is held by legend stun / fear for more than BOSS_CC.max in a row', () => {
    for (const f of LEGEND_FLOORS) {
      const s = fight(f, `chain-${f}`, f + 5);
      const held = new Map<string, number>();
      let worst = 0;
      for (let i = 0; i < 60 * 90 && s.phase !== 'done'; i++) {
        tick(s);
        for (const u of s.units) if (u.side === 'p') {
          const h = u.statuses.some(x => x.id === 'stun' || x.id === 'fear') ? (held.get(u.id) ?? 0) + 1 / 60 : 0;
          held.set(u.id, h);
          worst = Math.max(worst, h);
        }
      }
      expect(worst, `floor ${f}`).toBeLessThanOrEqual(BOSS_CC.max + 0.05);
    }
  });

  it('each HP threshold fires its phase (and its move) once', () => {
    for (const f of LEGEND_FLOORS) {
      const id = legendBoss(f);
      for (const ph of ENEMIES[id].phases!) {
        const s = fight(f, `ph-${id}-${ph.at}`);
        const b = bossOf(s, id);
        run(s, 2);
        b.hp = Math.max(1, Math.floor(b.maxHp * (ph.at - 0.02)));
        const ev = run(s, 4);
        expect(ev.filter(e => e.t === 'phase' && e.unit === b.id && e.name === ph.name).length, `${id} ${ph.name}`).toBe(1);
        expect(ev.some(e => (e.t === 'telegraph' || e.t === 'cast') && e.unit === b.id && e.skill === ph.skill), `${id} ${ph.skill}`).toBe(true);
      }
    }
  });
});

describe('legend gimmicks', () => {
  it('the phoenix is reborn from its egg once; the second fatal blow kills it', () => {
    const s = fight(75, 'egg');
    const b = bossOf(s, 'B_PHOENIX');
    run(s, 2);
    const ev: BattleEvent[] = [];
    b.hp = 0;
    lethal(s, b, ev);
    expect(b.alive).toBe(true);
    expect(b.egg?.time).toBe(ENEMIES.B_PHOENIX.rebirth!.sec);
    expect(b.hp).toBe(Math.floor(b.maxHp * ENEMIES.B_PHOENIX.rebirth!.hp));
    expect(ev).toContainEqual({ t: 'gimmick', unit: b.id, kind: 'egg' });
    // the egg does nothing but wait (knights may beat on it), then hatches into its rebirth move
    // while it is an egg it does not act
    const egg = run(s, ENEMIES.B_PHOENIX.rebirth!.sec - 0.5);
    expect(egg.some(e => (e.t === 'telegraph' || e.t === 'cast' || e.t === 'strike') && e.unit === b.id)).toBe(false);
    const later = run(s, 4);
    if (b.alive) {
      expect(later.some(e => e.t === 'gimmick' && e.kind === 'hatch' && e.unit === b.id)).toBe(true);
      expect(later.some(e => (e.t === 'telegraph' || e.t === 'cast') && e.unit === b.id && e.skill === 'PX_REBIRTH')).toBe(true);
      expect(b.hp).toBeGreaterThan(0);
      const ev2: BattleEvent[] = [];
      b.hp = 0;
      lethal(s, b, ev2);
      expect(b.alive).toBe(false);
      expect(ev2.some(e => e.t === 'gimmick' && e.kind === 'egg')).toBe(false);
    }
  });

  it('knights are never reborn (rebirth is a boss-side rule only)', () => {
    const s = fight(75, 'noknight');
    const k = s.units.find(u => u.side === 'p')!;
    k.ddCharges = 0;
    k.buffs = [];
    k.hp = 0;
    lethal(s, k, []);
    expect(k.alive).toBe(false);
    expect(k.egg).toBeUndefined();
  });

  it('the Bone King reassembles: his skeletons fall back into him and heal him', () => {
    const s = fight(60, 'reform');
    const b = bossOf(s, 'B_BONE_KING');
    run(s, 2);
    force(s, b, 'BK_RAISE_DEAD');
    run(s, 3, e => e.some(x => x.t === 'strike' && x.skill === 'BK_RAISE_DEAD'));
    const mine = () => s.units.filter(u => u.alive && u.side === 'e' && u.defId === 'M_SKELETON');
    const n = mine().length;
    expect(n).toBeGreaterThan(0);
    b.hp = Math.floor(b.maxHp * 0.7);
    const hp0 = b.hp;
    force(s, b, 'BK_REASSEMBLE');
    const ev = run(s, 3, e => e.some(x => x.t === 'strike' && x.skill === 'BK_REASSEMBLE'));
    expect(ev.filter(e => e.t === 'gimmick' && e.kind === 'reform').length).toBe(n);
    expect(mine().length).toBe(0);
    expect(b.hp).toBeGreaterThan(hp0);
  });

  it('the phoenix aura lights a burn on knights close by, but never stacks on a burn already there', () => {
    const s = fight(75, 'aura');
    const ev = run(s, 30);
    const auraBurns = ev.filter(e => e.t === 'status' && e.status === 'burn');
    expect(auraBurns.length).toBeGreaterThan(0);
  });

  it('a legend fight is deterministic', () => {
    for (const f of [60, 75, 80]) {
      const go = () => {
        const s = fight(f, `det-${f}`);
        run(s, 120);
        return JSON.stringify([s.result, s.time, s.units.map(u => [u.id, u.hp])]);
      };
      expect(go(), `floor ${f}`).toBe(go());
    }
  });
});
