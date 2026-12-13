/**
 * Skill-tree probes shared by tests/skilltree.test.ts and scripts/auditTree.ts (npm run audit-tree):
 * how a branch is judged to "do something" for a knight.
 *
 *   stagedCast  one cast on a staged preview battle (core/preview.ts): armoured, resistant, half-dead foes that
 *               already carry an ailment, a hurt and poisoned caster, a hurt and weakened partner with its skill
 *               on cooldown and no energy. The outcome is every unit's state after the cast (HP, barrier, energy,
 *               cooldowns, statuses, buffs, place, break), with the same RNG on both sides, so two SkillDefs that
 *               land the same way give the same string.
 *   fightSig    a short real tower fight (createBattle / simulate): the knight swapped into a reference party
 *               against a boss; the outcome is the result, the length and every unit's HP and tally.
 *   rawBranch   the knight's plain class skill with one branch applied (no level scaling): what the role
 *               table's branch would do before any per-knight swap.
 */
import { applySkillNow, createBattle, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS, type SkillDef } from '../src/core/data';
import { rollKnight, type KnightInstance, type SkillProg } from '../src/core/knight';
import { previewBattle } from '../src/core/preview';
import { Rng, seedState } from '../src/core/rng';
import { BRANCHES, type TrackKey } from '../src/core/skilltree';

export const skillIdOf = (id: string, t: TrackKey) => CLASSES[id].skills[t === 's' ? 0 : 1];

export const probeKnight = (id: string, sk?: SkillProg, level = 12, rarity = 2): KnightInstance =>
  ({ ...rollKnight(new Rng(seedState(`st-${id}`)), id, 'u0', rarity, level), ...(sk ? { sk } : {}) });

export function stagedCast(id: string, d: SkillDef): string {
  const s = stagedRun(id, d);
  // minions called by the cast count too (their stats come from the summon effect)
  return JSON.stringify(s.units.map(u => [u.id, u.hp, u.maxHp, u.patk, u.matk, u.barrier, Math.round(u.energy * 100), u.cd, u.statuses, u.buffs ?? [], Math.round(u.x), Math.round(u.y), u.brk ?? 0, u.minion?.time ?? 0]));
}
/** the staged battle after the cast */
export function stagedRun(id: string, d: SkillDef): BattleState {
  const which = d.ultimate ? 'ult' : 'skill';
  const s = previewBattle({ knight: probeKnight(id), slot: 0 }, which, `noop-${id}`);
  const me = s.units.find(u => u.id === 'p0')!, mate = s.units.find(u => u.id === 'p2')!;
  me.sv = { [d.id]: d };
  me.hp = Math.floor(me.maxHp * 0.6);
  me.statuses.push({ id: 'poison', time: 30, stacks: 1, power: 1, tick: 1 });
  mate.statuses.push({ id: 'weaken', time: 30, stacks: 1, power: 0, tick: 1 });
  mate.cd = { [mate.skills[0]]: 5 };
  mate.energy = 0;
  for (const e of s.units.filter(u => u.side === 'e')) {
    e.hp = Math.floor(e.maxHp * 0.5);
    e.armor = 60; e.resist = 40;
    e.statuses.push({ id: 'poison', time: 30, stacks: 1, power: 1, tick: 1 });
  }
  applySkillNow(s, 'p0', d.id);
  return s;
}
/** what a pick does to its own side that the cast without it does not: an ailment on an ally (a hostile status
 *  aimed at a team skill), or HP paid on a skill that deals no damage */
export function selfHarm(id: string, none: SkillDef, pick: SkillDef): string[] {
  const a = stagedRun(id, none), b = stagedRun(id, pick);
  const out: string[] = [];
  for (const u of b.units.filter(x => x.side === 'p')) {
    const before = new Set(a.units.find(x => x.id === u.id)?.statuses.map(x => x.id) ?? []);
    for (const st of u.statuses) if (!before.has(st.id)) out.push(`${st.id} on own ${u.id}`);
  }
  if (pick.effects.some(e => e.kind === 'selfCost') && !none.effects.some(e => e.kind === 'selfCost') && !pick.effects.some(e => e.kind === 'damage')) out.push('pays HP on a skill with no damage');
  return out;
}

export function rawBranch(id: string, t: TrackKey, branch: string): SkillDef {
  const d = JSON.parse(JSON.stringify(SKILLS[skillIdOf(id, t)])) as SkillDef;
  BRANCHES[branch].apply(d);
  return d;
}

/** the reference party of scripts/balance.ts and the member a knight replaces there */
export const REF = ['K003', 'K001', 'K031', 'K021', 'K062'];
export function swapFor(id: string): string {
  const c = CLASSES[id];
  if (c.role === 'Tank') return 'K003';
  if (c.role === 'Support') return 'K031';
  if (c.role === 'Control') return 'K062';
  return c.range === 'melee' ? 'K001' : 'K021';
}
/** melee to the front slots, ranged to the back */
function slotsOf(ids: string[]): number[] {
  const front = [0, 1], back = [2, 3, 4];
  return ids.map(c => (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!);
}
export interface FightOut { win: boolean; time: number; own: number; sig: string }
/** one tower fight of the reference party with `id` swapped in (skill progress `sk` on `id` only) */
export function fight(id: string, sk: SkillProg | undefined, enc: string, floor: number, level: number, seed: string, rarity = 2): FightOut {
  const ids = REF.includes(id) ? REF : REF.map(x => (x === swapFor(id) ? id : x));
  const r = new Rng(seedState(`tree-${seed}`));
  const slots = slotsOf(ids);
  const party: PartyMember[] = ids.map((c, i) => {
    const k = rollKnight(r, c, `u${i}`, rarity, level);
    if (c === id && sk) k.sk = sk;
    return { knight: k, slot: slots[i] };
  });
  const s = createBattle(party, ENCOUNTERS.find(e => e.id === enc)!, floor, `tree-${seed}`);
  simulate(s);
  const f = s.units.find(u => u.side === 'p' && u.defId === id && !u.minion)!;
  const own = (f.tally.dmg + f.tally.heal + s.units.filter(u => u.minion?.owner === f.id).reduce((a, u) => a + u.tally.dmg, 0)) / Math.max(1, s.time);
  const sig = JSON.stringify([s.result, s.time, s.units.map(u => [u.id, u.hp, u.tally.dmg, u.tally.heal, u.tally.guarded])]);
  return { win: s.result === 'win', time: s.time, own, sig };
}
