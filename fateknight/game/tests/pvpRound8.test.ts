/**
 * PvP balance round 8 (docs/BALANCE_RULES_TH.md 7.6, docs/BALANCE_AUDIT_TH.md "รอบ 8"):
 *  - unguarded (PVP_RULES.unguarded): in a team with no melee knight, every knight that is not a damage dealer (role DPS)
 *    casts magic and heals weaker at low levels, none from Lv.30 (the early mage + healer cores)
 *  - petFree (PVP_RULES.petFree): on the iso field the front-liners of a team with three or more shrug off creature taunts
 *  - huddle (PVP_RULES.huddle): on the iso field the same front-liners take less from a magic area blow
 * The tower and quests have none of them.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, PVP_RULES, untaunted, applyEffects, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS, SKILLS, type SkillDef } from '../src/core/data';
import { createDuel } from '../src/core/field/duel';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r8', level = 8): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 1, level), slot, bonus: emptyBonus() }));
}
const unit = (s: BattleState, defId: string, side: 'p' | 'e' = 'p') => s.units.find(u => u.defId === defId && u.side === side && !u.minion)!;
// the early mage + healer core: K064 / K102 DPS, K070 / K089 Support, K174 Control, all five ranged
const CORE = ['K064', 'K102', 'K070', 'K174', 'K089'];
const MELEE5 = ['K177', 'K176', 'K002', 'K004', 'K132'];
const FRONT5 = ['K012', 'K088', 'K003', 'K175', 'K020'];

describe('the unguarded back line', () => {
  it('reaches the non-DPS knights of a team with no melee knight, by level, in the lane and on the field', () => {
    for (const s of [createSpar(team(CORE), team(MELEE5, 'b'), 'u1'), createDuel(team(CORE), team(MELEE5, 'b'), 'u1d') as BattleState]) {
      for (const c of ['K070', 'K089', 'K174']) expect(unit(s, c).alone).toBeCloseTo(PVP_RULES.unguarded.lo, 5);
      for (const c of ['K064', 'K102']) expect(unit(s, c).alone).toBeFalsy();
      for (const u of s.units.filter(x => x.side === 'e')) expect(u.alone).toBeFalsy();
    }
    // halfway to Lv.to: half of it; from Lv.to: none
    const mid = Math.round((8 + PVP_RULES.unguarded.to) / 2);
    const sm = createSpar(team(CORE, 'r8', mid), team(MELEE5, 'b', mid), 'u2');
    expect(unit(sm, 'K070').alone).toBeCloseTo(PVP_RULES.unguarded.lo * (1 - (mid - 8) / (PVP_RULES.unguarded.to - 8)), 5);
    const s30 = createSpar(team(CORE, 'r8', PVP_RULES.unguarded.to), team(MELEE5, 'b', PVP_RULES.unguarded.to), 'u3');
    for (const u of s30.units) expect(u.alone).toBeFalsy();
  });

  it('does not reach a team with a melee knight in it, nor the tower', () => {
    const s = createSpar(team(['K064', 'K102', 'K070', 'K174', 'K003']), team(MELEE5, 'b'), 'u4');
    for (const u of s.units) expect(u.alone).toBeFalsy();
    const p = createBattle(team(CORE), ENCOUNTERS[0], 1, 'u5');
    for (const u of p.units) expect(u.alone).toBeFalsy();
  });

  it('cuts its magic blows and its skill heals by the share', () => {
    const run = (lo: number) => {
      const old = { ...PVP_RULES.unguarded };
      PVP_RULES.unguarded.lo = lo;
      try {
        const s = createSpar(team(CORE), team(MELEE5, 'b'), 'u6');
        const me = unit(s, 'K174'), foe = unit(s, 'K177', 'e'), mate = unit(s, 'K064');
        const hp0 = foe.hp;
        const bolt: SkillDef = { ...SKILLS.SK_APOCALYPSE_01, effects: [{ kind: 'damage', coef: 1, type: 'magic' }] };
        applyEffects(s, new Rng(seedState('x')), me, bolt, [foe], []);
        const healer = unit(s, 'K070');
        mate.hp = 1;
        const mend: SkillDef = { ...SKILLS.SK_FATE_01, effects: [{ kind: 'heal', coef: 1 }] };
        applyEffects(s, new Rng(seedState('y')), healer, mend, [mate], []);
        return { dmg: hp0 - foe.hp, heal: mate.hp - 1 };
      } finally { Object.assign(PVP_RULES.unguarded, old); }
    };
    const full = run(0), cut = run(0.6);
    expect(cut.dmg).toBeLessThan(full.dmg * 0.5);
    expect(cut.dmg).toBeGreaterThan(full.dmg * 0.3);
    expect(cut.heal).toBeLessThan(full.heal * 0.5);
  });
});

describe('front-liners on the iso field', () => {
  it('petFree and huddle are set on the front-liners of a team of three or more, in the duel only', () => {
    const d = createDuel(team(FRONT5, 'r8', 60), team(['K115', 'K155', 'K062', 'K046', 'K009'], 'b', 60), 'f1') as BattleState;
    for (const c of FRONT5) { const u = unit(d, c); expect(u.firmPets).toBe(PVP_RULES.petFree.field); expect(u.huddle ?? 0).toBe(PVP_RULES.huddle.field); }
    for (const u of d.units.filter(x => x.side === 'e')) { expect(u.firmPets).toBeFalsy(); expect(u.huddle).toBeFalsy(); }
    const s = createSpar(team(FRONT5, 'r8', 60), team(['K001'], 'b', 60), 'f2');
    for (const c of FRONT5) { expect(unit(s, c).firmPets).toBeFalsy(); expect(unit(s, c).huddle ?? 0).toBe(PVP_RULES.huddle.lane); }
    const p = createBattle(team(FRONT5, 'r8', 60), ENCOUNTERS[0], 1, 'f3');
    for (const u of p.units) { expect(u.firmPets).toBeFalsy(); expect(u.huddle).toBeFalsy(); }
  });

  it('a pet-free front-liner shrugs off a creature taunt, not a knight taunt', () => {
    const d = createDuel(team(FRONT5, 'r8', 60), team(['K003', 'K001'], 'b', 60), 'f4') as BattleState;
    const me = unit(d, 'K012'), them = unit(d, 'K003', 'e');
    expect(me.firm).toBeFalsy();
    expect(untaunted(me, them, true)).toBe(false);
    expect(untaunted(me, { ...them, minion: { owner: them.id } } as never, true)).toBe(true);
  });

  it('a huddled front-liner takes less from a magic area blow, not from a single-target one', () => {
    const blow = (huddle: number, many: boolean) => {
      const d = createDuel(team(['K155', 'K062', 'K046'], 'b', 60), team(FRONT5, 'r8', 60), 'f5') as BattleState;
      const src = unit(d, 'K155'), foes = d.units.filter(u => u.side === 'e' && !u.minion);
      for (const f of foes) f.huddle = huddle || undefined;
      const tgt = many ? foes : [foes[0]];
      const hp0 = foes[0].hp;
      applyEffects(d, new Rng(seedState('z')), src, { ...SKILLS.SK_ARC_01, effects: [{ kind: 'damage', coef: 1, type: 'magic' }] }, tgt, []);
      return hp0 - foes[0].hp;
    };
    expect(blow(0.3, true)).toBeLessThan(blow(0, true) * 0.8);
    expect(blow(0.3, false)).toBe(blow(0, false));
  });
});

describe('what round 8 ships', () => {
  it('the three rules are on', () => {
    expect(PVP_RULES.unguarded.lo).toBeGreaterThan(0);
    expect(PVP_RULES.unguarded.to).toBeGreaterThan(8);
    expect(PVP_RULES.petFree.field).toBe(true);
    expect(PVP_RULES.huddle.field).toBeGreaterThan(0);
  });

  it('the guide names them where a player can see them', () => {
    expect(pvpLines('K070').some(l => l.includes('ไม่มีนักรบประชิด'))).toBe(true);
    expect(pvpLines('K064').some(l => l.includes('ไม่มีนักรบประชิดเลย'))).toBe(false);
    expect(pvpLines('K003').some(l => l.includes('สัตว์อัญเชิญ'))).toBe(true);
    expect(pvpLines('K003').some(l => l.includes('เวทหมู่'))).toBe(true);
  });
});
