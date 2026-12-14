/**
 * The Fire Dragon and the Ice Dragon (core/dragons.ts): two big bosses on the black dragon's rig. Their kits have the
 * shape of the other big bosses (phases, enrage, telegraphed casts, a run-down hunt), their gameplay aura (burn / chill) is
 * the engine's own EnemyDef.aura, and on the tower they stand on floors 480 and 490, which no other test pins (the
 * stretch of 390 / 460 / 470 and every floor below 480 is unchanged).
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, has, simulate, tick, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS, ENEMIES, ENRAGE_AT, SKILLS, isBigBoss } from '../src/core/data';
import { DRAGONS, FIRE_DRAGON, ICE_DRAGON, dragonEnc } from '../src/core/dragons';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { BIG_ORDER, bigEnc } from '../src/core/roster';
import { DRAGON_FLOORS, stretchOf } from '../src/game/stretches';

const party = (n: number): PartyMember[] => Array.from({ length: n }, (_, i) => {
  const k = rollKnight(new Rng(seedState('dr' + i)), ['K003', 'K001', 'K031', 'K062', 'K021'][i % 5], `k${i}`, 3, 40);
  return { knight: k, slot: i, bonus: emptyBonus() };
});

describe('dragons: the kits', () => {
  it('are big bosses with two phases (60% / enrage), a hunt, a stomp, telegraphed casts, own names and an aura', () => {
    expect(DRAGONS).toEqual([FIRE_DRAGON, ICE_DRAGON]);
    for (const id of DRAGONS) {
      const e = ENEMIES[id];
      expect(isBigBoss(e)).toBe(true);
      expect(e.nameTh).toMatch(/[ก-๙]/);
      expect(e.aura).toBeTruthy();
      const ph = e.phases!;
      expect(ph.length).toBe(2);
      expect(ph[0].at).toBeGreaterThan(ph[1].at);
      expect(ph[1].enrage).toBeGreaterThan(0);
      expect(ph[1].at).toBe(ENRAGE_AT);
      const cycle = e.pattern!.cycle ?? [];
      expect(cycle.some(s => SKILLS[s].chain)).toBe(true);
      expect(cycle.some(s => SKILLS[s].effects.some(x => x.kind === 'status' && x.status === 'stun'))).toBe(true);
      expect(cycle.filter(s => (SKILLS[s].tele ?? 0) >= 1.6).length).toBeGreaterThanOrEqual(2);
      expect(ENCOUNTERS.some(x => x.id === dragonEnc(id))).toBe(true);
    }
    expect(ENEMIES[FIRE_DRAGON].aura!.status).toBe('burn');
    expect(ENEMIES[ICE_DRAGON].aura!.status).toBe('chill');
    expect(ENEMIES[FIRE_DRAGON].name).not.toBe(ENEMIES[ICE_DRAGON].name);
  });

  it('the aura really lights / chills knights standing close; the ice dragon\'s big move can freeze', () => {
    for (const [id, status] of [[FIRE_DRAGON, 'burn'], [ICE_DRAGON, 'chill']] as const) {
      const enc = ENCOUNTERS.find(x => x.id === dragonEnc(id))!;
      const s = createBattle(party(5), enc, 120, 'dragon-aura-' + id);
      let got = false;
      for (let i = 0; i < 60 * 40 && s.phase !== 'done' && !got; i++) { tick(s); got = s.units.some(u => u.side === 'p' && u.alive && has(u, status)); }
      expect(got, id).toBe(true);
    }
    expect(SKILLS.ID_ABSOLUTE_ZERO.effects.some(x => x.kind === 'status' && x.status === 'freeze')).toBe(true);
    expect(SKILLS.ID_COLD_SNAP.effects.some(x => x.kind === 'status' && x.status === 'freeze')).toBe(true);
  }, 60_000);

  it('a fight against each dragon runs to an end', () => {
    for (const id of DRAGONS) {
      const enc = ENCOUNTERS.find(x => x.id === dragonEnc(id))!;
      const s = createBattle(party(5), enc, 120, 'dragon-run-' + id);
      simulate(s, 150);
      expect(s.phase).toBe('done');
    }
  }, 60_000);
});

describe('dragons: the tower', () => {
  it('stand on floors 480 and 490 and nowhere else; every pinned stretch is as it was', () => {
    expect(stretchOf(480).bigBoss).toBe(dragonEnc(FIRE_DRAGON));
    expect(stretchOf(490).bigBoss).toBe(dragonEnc(ICE_DRAGON));
    expect(DRAGON_FLOORS).toEqual({ 480: FIRE_DRAGON, 490: ICE_DRAGON });
    expect(stretchOf(390).bigBoss).toBe('F10_BOSS');
    expect(stretchOf(460).bigBoss).toBe('L80_BOSS');
    expect(stretchOf(470).bigBoss).toBe(bigEnc(BIG_ORDER[0]));
    for (let f = 1; f <= 461; f += 10) expect([dragonEnc(FIRE_DRAGON), dragonEnc(ICE_DRAGON)]).not.toContain(stretchOf(f).bigBoss);
  });
});
