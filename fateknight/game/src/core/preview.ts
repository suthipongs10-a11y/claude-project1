/**
 * Skill preview (ดูตัวอย่าง): a tiny real battle in which one knight performs one skill on training dummies.
 *
 * It is built by the normal createBattle path and played by the normal battle scene, so what the player
 * sees is exactly what a fight shows (same SkillDef, same events, same FX kit). Nothing here is saved or
 * rewarded. The dummies (Unit.dummy) never act or move; a wounded sparring partner stands beside the
 * knight so heals, guards and ally buffs have someone to land on.
 */
import { createBattle, type BattleState, type PartyMember } from './battle';
import { CLASSES, type EncounterDef } from './data';
import { rollKnight } from './knight';
import { Rng, seedState } from './rng';

export type PreviewWhich = 'skill' | 'ult';
const DUMMIES: EncounterDef = { id: 'PREVIEW', slots: ['E_DUMMY', 'E_DUMMY', null, 'E_DUMMY', null] };
/** dummy feet: one in front of the knight, one above-behind, one in the back row (enemy_back / spreads) */
const SPOTS: Record<number, [number, number]> = { 0: [330, 272], 1: [352, 304], 3: [392, 250] };

/** the skill id the knight would cast (its class skill / ultimate) */
export const previewSkillId = (classId: string, which: PreviewWhich) => CLASSES[classId].skills[which === 'skill' ? 0 : 1];

export function previewBattle(member: PartyMember, which: PreviewWhich, seed = 'preview'): BattleState {
  const k = member.knight;
  const ally: PartyMember = { knight: { ...rollKnight(new Rng(seedState('preview-ally')), 'K003', 'preview-ally', 0, Math.max(1, k.level)), name: 'คู่ซ้อม' }, slot: 2 };
  const s = createBattle([{ ...member, slot: 0, hp: undefined, deathsDoorUsed: false }, ally], DUMMIES, 1, seed);
  const me = s.units.find(u => u.id === 'p0')!;
  const mate = s.units.find(u => u.id === 'p2')!;
  // the knight starts close to the dummies and only performs the chosen skill
  me.x = me.homeX = me.melee ? 262 : 214; me.y = me.homeY = 272;
  me.atkCd = 99;
  me.energy = which === 'ult' ? 100 : 0;
  if (which === 'skill') for (const id of me.skills) me.cd[id] = 0;
  else for (const id of me.skills) me.cd[id] = 99;
  mate.dummy = true;
  mate.hp = Math.floor(mate.maxHp * 0.45);
  mate.x = mate.homeX = 178; mate.y = mate.homeY = 300;
  for (const e of s.units.filter(u => u.side === 'e')) {
    const [x, y] = SPOTS[e.slot];
    e.dummy = true;
    e.x = e.homeX = x; e.y = e.homeY = y; e.face = -1;
    e.maxHp = e.hp = 999999;
    e.agi = -1000; // a dummy never dodges: the preview always shows the skill landing
  }
  return s;
}
