/**
 * Skills of the regular tower foes (fateknight/HANDOFF_TH.md 9.15): every non-boss, non-chief foe of the tower belongs to
 * a family in core/mobs.ts; the family kit opens by floor; it only ever exists in a tower fight (`deep`) without a boss.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS, ENEMIES, SKILLS } from '../src/core/data';
import { MOB_DEEP, MOB_FAMILIES, MOB_FAMILY_OF, MOB_SKILLS, MOB_STEPS, mobKit } from '../src/core/mobs';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { depthEncounter } from '../src/game/depth';
import { SKILL_TH } from '../src/scenes/barks';

const IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];
function party(level: number, seed: string): PartyMember[] {
  const r = new Rng(seedState(seed));
  const out = IDS.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 2, level), slot, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, IDS);
  return out;
}
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
const fight = (id: string, floor: number, kind = 'normal', seed = 'ms') => createBattle(party(100, seed), depthEncounter(enc(id), floor, kind, seed), floor, seed);
const foes = (s: BattleState) => s.units.filter(u => u.side === 'e' && !u.boss);

/** every regular foe a tower encounter can field */
const REGULARS = [...new Set(ENCOUNTERS.flatMap(e => e.slots).filter((x): x is string => !!x).filter(id => ENEMIES[id] && !ENEMIES[id].boss && !ENEMIES[id].chief))];

describe('data integrity', () => {
  it('every regular tower foe has a family', () => {
    expect(REGULARS.length).toBeGreaterThan(15);
    for (const id of REGULARS) expect(MOB_FAMILY_OF[id], id).toBeTruthy();
  });
  it('every move of every family exists, has a Thai name and uses an engine effect', () => {
    for (const [name, fam] of Object.entries(MOB_FAMILIES)) {
      expect(fam.moves.length, name).toBeGreaterThan(0);
      const ids = [...fam.moves, ...(fam.tele?.moves ?? [])].map(m => m.id).filter(x => x !== '$own');
      for (const id of ids) {
        expect(SKILLS[id], id).toBeTruthy();
        expect(SKILL_TH[id], id).toMatch(/[฀-๿]/);
      }
    }
    for (const sk of Object.values(MOB_SKILLS)) expect(sk.effects.length).toBeGreaterThan(0);
  });
  it('every rhythm move is a telegraphed one', () => {
    for (const fam of Object.values(MOB_FAMILIES)) for (const m of fam.tele?.moves ?? []) if (m.id !== '$own') expect(SKILLS[m.id].tele, m.id).toBeGreaterThan(0);
  });
});

describe('floor gating', () => {
  it('floors 1-10 never get a kit', () => {
    for (const id of REGULARS) for (const f of [1, 5, 10]) expect(mobKit(id, ENEMIES[id].skills, f, 0), `${id}@${f}`).toBeUndefined();
  });
  it('11-20 at most one simple move, only for foes with no skill of their own, never a rhythm', () => {
    for (const id of REGULARS) for (const f of [11, 20]) {
      const k = mobKit(id, ENEMIES[id].skills, f, 0);
      if (!k) continue;
      expect(k.fresh.length).toBeLessThanOrEqual(1);
      expect(ENEMIES[id].skills.length).toBe(0);
      expect(k.pattern).toBeUndefined();
    }
  });
  it('21 opens the family kit, 41 a second move and a faster rhythm', () => {
    const early = mobKit('E_BONE_GUARD', ENEMIES.E_BONE_GUARD.skills, 21, 0)!, late = mobKit('E_BONE_GUARD', ENEMIES.E_BONE_GUARD.skills, 41, 0)!;
    expect(early.fresh).toEqual(['MS_HOLD_LINE']);
    expect(late.pattern?.skill).toBe('MS_STUN_SLAM');
    const last = MOB_STEPS[MOB_STEPS.length - 1];
    for (const id of late.fresh) expect(late.cdMul[id]).toBe(last.cd);
    expect(last.cd).toBeLessThan(MOB_STEPS[0].cd);
  });
  it('slots stagger the rhythm', () => {
    const a = mobKit('E_BONE_GUARD', [], 45, 0)!, b = mobKit('E_BONE_GUARD', [], 45, 1)!;
    expect(b.pattern!.first).toBeGreaterThan(a.pattern!.first);
  });
  it('no kit without `deep`, in a boss fight, or for a chief or boss', () => {
    const plain = createBattle(party(100, 'p'), enc('F2_A'), 30, 'p');
    for (const u of foes(plain)) expect(u.cdMul).toBeUndefined();
    const boss = ENCOUNTERS.find(e => e.slots.some(s => s && ENEMIES[s]?.boss))!;
    const bs = createBattle(party(100, 'b'), depthEncounter(boss, 45, 'mini', 'b'), 45, 'b');
    for (const u of bs.units.filter(x => x.side === 'e' && !x.boss && !ENEMIES[x.defId]?.chief)) expect(u.cdMul, u.defId).toBeUndefined();
  });
  it('a tower fight on floor 30 gives the regular foes their kit', () => {
    const s = fight('F2_A', 30);
    expect(foes(s).some(u => u.cdMul)).toBe(true);
  });
  it('MOB_DEEP.on = 0 restores the old foes', () => {
    MOB_DEEP.on = 0;
    try { for (const u of foes(fight('F2_A', 30))) expect(u.cdMul).toBeUndefined(); } finally { MOB_DEEP.on = 1; }
  });
});

describe('fights', () => {
  it('are deterministic', () => {
    const run = () => { const s = fight('F2_A', 60); const ev = simulate(s); return JSON.stringify({ ev, units: s.units.map(u => [u.id, u.hp]) }); };
    expect(run()).toBe(run());
  });
  it('telegraph the rhythm moves of a deep fight', () => {
    const s = fight('F1_A', 60);
    const ev = simulate(s);
    const sk = ev.filter(e => e.t === 'telegraph').map(e => (e as { skill: string }).skill);
    expect(sk.some(id => id in MOB_SKILLS)).toBe(true);
  });
});
