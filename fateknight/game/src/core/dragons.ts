/**
 * The Fire Dragon (มังกรเพลิง เอมบราคาร์) and the Ice Dragon (มังกรน้ำแข็ง กลาซิริน): two big bosses drawn on the black dragon's
 * rig (art/beast_boss.py FIRE_DRAGON / ICE_DRAGON, sheets b_fire_dragon / b_ice_dragon). Kits in the shape of the other big
 * bosses (HANDOFF 9.12): a basic rake, a run-down that chases the weakest knights (the hunt chain), a stomp that stuns
 * everyone close, two telegraphed casts, a move at the first phase (60% HP) and one at the enrage (30% HP, the boss's last
 * phase carries `enrage`). Each also carries a GAMEPLAY AURA (EnemyDef.aura, the phoenix's mechanism): the Fire Dragon sets
 * ablaze every knight that stands near it; the Ice Dragon chills them (slowed), and its biggest cast can freeze.
 *
 * They stand on the deep tower floors DRAGON_FLOORS (game/stretches.ts) and are the bosses of the top two Colosseum tiers
 * (core/colosseum.ts COLO_TIERS). Pure data, merged into ENEMIES / SKILLS / ENCOUNTERS by core/data.ts: nothing here reads
 * the clock, a random number or the renderer; the drawn aura (scenes/DragonAura.ts) never changes a simulation.
 */
import type { Effect, EncounterDef, EnemyDef, SkillDef } from './data';

type Skill = Omit<SkillDef, 'id' | 'name'>;
const st = (status: Extract<Effect, { kind: 'status' }>['status'], turns: number, more: Partial<Extract<Effect, { kind: 'status' }>> = {}): Effect => ({ kind: 'status', status, turns, ...more });
const phys = (coef: number): Effect => ({ kind: 'damage', coef, type: 'physical' });
const mag = (coef: number): Effect => ({ kind: 'damage', coef, type: 'magic' });
const STUN = st('stun', 0.34);

export const FIRE_DRAGON = 'B_FIRE_DRAGON';
export const ICE_DRAGON = 'B_ICE_DRAGON';
export const DRAGONS = [FIRE_DRAGON, ICE_DRAGON];
export const dragonEnc = (id: string) => (id === FIRE_DRAGON ? 'FIRE_DRAGON_BIG' : 'ICE_DRAGON_BIG');

/** [id, 'ไทย|English', definition]: the moves of the two dragons in kit order */
const MOVES: [string, string, Skill][] = [
  // ---- Embrakar the Cinder Dragon
  ['FD_RAKE', 'ข่วนเพลิงเถ้า|Searing Rake', { target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'heavy', dash: true, effects: [phys(1.9), st('burn', 2, { stacks: 1, coef: 0.45 }), st('sunder', 2)] }],
  ['FD_RUNDOWN', 'ไล่ขย้ำเหยื่อ|Run Down', { target: 'enemy_any_lowest', cooldown: 0, anim: 'leap', fx: 'bite', leapTo: true, tele: 1.6, chain: { n: 3, gap: 0.5 },
    effects: [phys(1.25), st('burn', 1.5, { stacks: 1, coef: 0.4 })] }],
  ['FD_STOMP', 'กระทืบลาวา|Magma Stomp', { target: 'enemy_around', radius: 120, cooldown: 0, anim: 'power', fx: 'heavy', anyRange: true, tele: 1.4, pose: 'stomp',
    effects: [phys(1.3), STUN, st('burn', 2, { stacks: 1, coef: 0.45 }), { kind: 'push', px: 30 }] }],
  ['FD_CINDER_BREATH', 'ลมหายใจถ่านแดง|Cinder Breath', { target: 'enemy_row_front', cooldown: 0, anim: 'cast', fx: 'heavy', anyRange: true, tele: 1.5, pose: 'roar',
    effects: [mag(1.2), st('burn', 2, { stacks: 1, coef: 0.5 })] }],
  ['FD_MOLTEN_RAIN', 'ฝนหินหลอมเหลว|Molten Rain', { target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'heavy', anyRange: true, tele: 2.0, pose: 'roar',
    effects: [mag(0.8), st('burn', 2, { stacks: 1, coef: 0.45 })] }],
  ['FD_FURNACE_ROAR', 'เสียงคำรามเตาเผา|Furnace Roar', { target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'heavy', anyRange: true, tele: 1.8, pose: 'roar',
    effects: [mag(0.9), st('burn', 3, { stacks: 1, coef: 0.5 })] }],
  ['FD_CALDERA', 'ปล่องภูเขาไฟระเบิด|Caldera Burst', { target: 'enemy_around', radius: 145, cooldown: 0, anim: 'power', fx: 'heavy', anyRange: true, tele: 1.8, pose: 'stomp',
    effects: [phys(1.7), st('stun', 0.4), st('burn', 3, { stacks: 1, coef: 0.5 }), { kind: 'push', px: 34 }] }],
  // ---- Glaciryn the Rime Dragon
  ['ID_FROST_RAKE', 'ข่วนน้ำแข็ง|Frost Rake', { target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'rune', dash: true, effects: [phys(1.8), st('chill', 1, { stacks: 1 }), st('sunder', 2)] }],
  ['ID_RIME_RUSH', 'พุ่งไล่ในพายุหิมะ|Rime Rush', { target: 'enemy_any_lowest', cooldown: 0, anim: 'leap', fx: 'bite', leapTo: true, tele: 1.6, chain: { n: 3, gap: 0.5 },
    effects: [phys(1.2), st('chill', 1, { stacks: 1 })] }],
  ['ID_GLACIER_STOMP', 'กระทืบธารน้ำแข็ง|Glacier Stomp', { target: 'enemy_around', radius: 120, cooldown: 0, anim: 'power', fx: 'rune', anyRange: true, tele: 1.4, pose: 'stomp',
    effects: [phys(1.2), STUN, st('chill', 1, { stacks: 1 }), { kind: 'push', px: 30 }] }],
  ['ID_BLIZZARD_BREATH', 'ลมหายใจพายุหิมะ|Blizzard Breath', { target: 'enemy_row_front', cooldown: 0, anim: 'cast', fx: 'rune', anyRange: true, tele: 1.5, pose: 'roar',
    effects: [mag(1.2), st('chill', 1, { stacks: 1 }), st('freeze', 0.34, { chance: 0.3 })] }],
  ['ID_COLD_SNAP', 'ลมหนาวสั่งหยุด|Cold Snap', { target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'rune', anyRange: true, tele: 2.2, pose: 'roar',
    effects: [mag(0.85), st('chill', 1, { stacks: 1 }), st('freeze', 0.34, { chance: 0.5 })] }],
  ['ID_WHITEOUT', 'หิมะขาวบดบัง|Whiteout', { target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'rune', anyRange: true, tele: 1.8, pose: 'roar',
    effects: [mag(0.9), st('chill', 2, { stacks: 1 }), st('slow', 2)] }],
  ['ID_ABSOLUTE_ZERO', 'ศูนย์สัมบูรณ์|Absolute Zero', { target: 'enemy_around', radius: 150, cooldown: 0, anim: 'power', fx: 'rune', anyRange: true, tele: 1.8, pose: 'stomp',
    effects: [phys(1.4), st('stun', 0.4), st('chill', 1, { stacks: 1 }), st('freeze', 0.34, { chance: 0.5 }), { kind: 'push', px: 30 }] }],
];

export interface Dragons { enemies: Record<string, EnemyDef>; skills: Record<string, SkillDef>; skillTh: Record<string, string>; encounters: EncounterDef[]; kits: Record<string, string[]> }

export function buildDragons(enrageAt: number, ret: { fire: EnemyDef['retinue']; ice: EnemyDef['retinue'] }): Dragons {
  const skills: Record<string, SkillDef> = {}, skillTh: Record<string, string> = {};
  for (const [id, nm, s] of MOVES) {
    const [th, en] = nm.split('|');
    skills[id] = { id, name: en, ...s };
    skillTh[id] = th;
  }
  const kit = (p: string, ids: string[]) => ids.map(x => `${p}_${x}`);
  const kits: Record<string, string[]> = {
    [FIRE_DRAGON]: kit('FD', ['RAKE', 'RUNDOWN', 'STOMP', 'CINDER_BREATH', 'MOLTEN_RAIN', 'FURNACE_ROAR', 'CALDERA']),
    [ICE_DRAGON]: kit('ID', ['FROST_RAKE', 'RIME_RUSH', 'GLACIER_STOMP', 'BLIZZARD_BREATH', 'COLD_SNAP', 'WHITEOUT', 'ABSOLUTE_ZERO']),
  };
  const call = (m: string) => ({ minion: m, n: 2, hp: 0.05, atk: 0.35, sec: 40 });
  const make = (id: string, name: string, nameTh: string, sprite: string, element: 'fire' | 'ice', aura: EnemyDef['aura'], retinue: NonNullable<EnemyDef['retinue']>,
    hp: number, atk: number, phaseTh: string, enrageTh: string): EnemyDef => {
    const k = kits[id];
    return {
      id, name, nameTh, hp, atk, armor: 30, speed: 64, dex: 14, agi: 10, resist: 26, range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite, boss: true, bodyW: 34, element, aura,
      pattern: { skill: k[0], every: 2.6, first: 2, cycle: [k[0], k[1], k[2], k[3], k[4]] },
      retinue,
      phases: [
        { at: 0.6, skill: k[5], hasten: 0.86, name: phaseTh, leech: 0.15, call: call(retinue[0].minion) },
        { at: enrageAt, skill: k[6], hasten: 0.9, name: enrageTh, enrage: 0.3, leech: 0.3, call: call(retinue[1].minion), cycle: [k[0], k[1], k[2], k[3], k[4], k[6]] },
      ],
    };
  };
  const enemies: Record<string, EnemyDef> = {
    [FIRE_DRAGON]: make(FIRE_DRAGON, 'Embrakar the Cinder Dragon', 'มังกรเพลิง เอมบราคาร์', 'b_fire_dragon', 'fire',
      { radius: 72, every: 2.2, status: 'burn', turns: 0.67, coef: 0.2 }, ret.fire!, 820, 104, 'เตาเผาลั่น', 'ภูเขาไฟตื่น'),
    [ICE_DRAGON]: make(ICE_DRAGON, 'Glaciryn the Rime Dragon', 'มังกรน้ำแข็ง กลาซิริน', 'b_ice_dragon', 'ice',
      { radius: 72, every: 2.0, status: 'chill', turns: 1, coef: 0.15 }, ret.ice!, 800, 100, 'พายุหิมะโหมกระหน่ำ', 'ยุคน้ำแข็งกลับมา'),
  };
  const encounters: EncounterDef[] = DRAGONS.map(id => ({ id: dragonEnc(id), slots: [id, null, null, null, null] }));
  return { enemies, skills, skillTh, encounters, kits };
}
