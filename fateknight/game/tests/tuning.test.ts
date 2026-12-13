/**
 * Follow-up tuning rules: per-boss scaling for bosses met again past the written stretches (REPEAT),
 * the grieving twin, and the mini-boss gimmicks that decide their fights.
 * Win rates themselves live in the opt-in harness: `npm run balance -- tower` / `gimmick`.
 */
import { describe, expect, it } from 'vitest';
import { bossWall, createBattle, emptyBonus, enemyStatFactor, REPEAT, REPEAT_FROM, repeatScale, tick, TUNE, TWIN, type BattleEvent, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS, ENEMIES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { LEGENDS, STRETCHES, stretchOf } from '../src/game/stretches';

const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
function team(ids: string[], seed: string, level: number, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
const bossIds = () => [...STRETCHES.flatMap(st => [st.miniBoss, st.bigBoss]), ...LEGENDS.flatMap(l => [l.miniBoss, l.bigBoss])]
  .flatMap(id => enc(id).slots.filter((x): x is string => !!x && !!ENEMIES[x].boss));

describe('repeat scaling (bosses met again past the written stretches)', () => {
  it('starts exactly where the written content ends', () => {
    expect(REPEAT_FROM).toBe(STRETCHES.length * 10);
    // the floor after the last written one is the first stretch again
    expect(stretchOf(REPEAT_FROM + 1).id).toBe(STRETCHES[0].id);
  });

  it('every stretch boss has its own entry, and nothing else does', () => {
    const ids = bossIds();
    expect(new Set(Object.keys(REPEAT))).toEqual(new Set(ids));
    for (const id of ids) {
      // the REPEAT share alone: the big bosses' deep wall (BOSS_WALL, HANDOFF 9.8) comes on top of it by design
      const w = bossWall(id, REPEAT_FROM + 10), r0 = repeatScale(id, REPEAT_FROM + 10);
      const r = { hp: r0.hp / w.hp, atk: r0.atk / w.atk };
      expect(r.hp, id).toBeGreaterThan(0.5);
      expect(r.atk, id).toBeGreaterThan(0.5);
      expect(r.hp, id).toBeLessThan(2);
      expect(r.atk, id).toBeLessThan(2);
    }
  });

  it('the first pass is untouched; regular foes are never scaled', () => {
    for (const id of bossIds()) for (const f of [1, 5, 10, 25, REPEAT_FROM]) expect(repeatScale(id, f)).toEqual({ hp: 1, atk: 1 });
    for (const id of Object.keys(ENEMIES).filter(x => !ENEMIES[x].boss)) expect(repeatScale(id, 90)).toEqual({ hp: 1, atk: 1 });
  });

  it('the twins share one scale, so neither twin is the obvious first kill', () => {
    expect(REPEAT.B_LUNAR_FANG).toEqual(REPEAT.B_UMBRAL_FANG);
  });

  it('createBattle applies it on top of the floor scaling, to the boss only', () => {
    // (floors 90 and up hold the painted bosses, which carry their own calibration trim: tests/roster.test.ts)
    for (const f of [REPEAT_FROM + 10, 80]) {
      const id = stretchOf(f).bigBoss;
      const s = createBattle(team(['K001'], 'rep', f), enc(id), f, 'rep');
      const b = s.units.find(u => u.boss)!;
      const e = ENEMIES[b.defId];
      const r = repeatScale(e.id, f);
      const fac = enemyStatFactor(f);
      expect(b.maxHp).toBe(Math.floor(e.hp * fac * TUNE.hpScale * TUNE.bossHp * r.hp));
      expect(b.patk).toBe(Math.floor(e.atk * fac * TUNE.enemyAtk * TUNE.bossAtk * r.atk));
      // the boss's escort is a regular foe at plain floor scaling
      const add = s.units.find(u => u.side === 'e' && !u.boss)!;
      expect(add.patk).toBe(Math.floor(ENEMIES[add.defId].atk * fac * TUNE.enemyAtk));
    }
  });
});

describe('Moonshadow Twins: a twin left alone grieves', () => {
  it('each telegraphed move it makes alone adds to its rage, up to the cap', () => {
    const s: BattleState = createBattle(team(['K001', 'K021', 'K003'], 'grief', 35), enc('C5_BOSS'), 35, 'grief');
    const [a, b] = s.units.filter(u => u.boss);
    a.hp = 1;
    b.hp = b.maxHp * 10; b.maxHp *= 10; // keep the survivor standing for the whole test
    const atk = () => b.buffs?.find(x => x.id === 'atk')?.pct ?? 0;
    let died = false;
    const seen: number[] = [];
    for (let i = 0; i < 60 * 90 && s.phase !== 'done'; i++) {
      const ev: BattleEvent[] = tick(s);
      if (ev.some(e => e.t === 'death' && e.unit === a.id)) { died = true; expect(b.grief).toBe(true); seen.push(atk()); }
      if (died && ev.some(e => e.t === 'telegraph' && e.unit === b.id)) seen.push(atk());
    }
    expect(died).toBe(true);
    expect(seen[0]).toBeCloseTo(TWIN.atk, 5);
    // grows move by move, never past the cap
    expect(seen[1]).toBeCloseTo(Math.min(TWIN.max, TWIN.atk + TWIN.ramp), 5);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1] - 1e-9);
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...seen)).toBeLessThanOrEqual(TWIN.max + 1e-9);
    expect(seen[seen.length - 1]).toBeCloseTo(Math.min(TWIN.max, TWIN.atk + TWIN.ramp * (seen.length - 1)), 5);
  }, 30000);

  it('a twin whose pair still stands does not grieve', () => {
    const s = createBattle(team(['K001'], 'nogrief', 35), enc('C5_BOSS'), 35, 'nogrief');
    for (let i = 0; i < 60 * 20; i++) tick(s);
    for (const u of s.units.filter(x => x.boss && x.alive)) expect(u.grief).toBeFalsy();
  });
});

describe('melee reach around a boss', () => {
  it('a fourth melee knight on the boss still gets to swing (no standing spot out of reach)', () => {
    // the boss's lowest standing spots sit 36 px off its feet: a paladin parked there and never swung,
    // which is why the Templar / Eldritch slot test lost most fights
    const s = createBattle(team(['K003', 'K001', 'K031', 'K033', 'K021'], 'p-0', 10), enc('F10_BOSS'), 10, 'f-0');
    const pal = s.units.find(u => u.defId === 'K031')!;
    let swings = 0;
    for (let i = 0; i < 60 * 30 && s.phase !== 'done'; i++)
      swings += tick(s).filter(e => e.t === 'cast' && e.unit === pal.id && e.skill === 'BASIC_MELEE').length;
    expect(swings).toBeGreaterThan(8);
  });
});
