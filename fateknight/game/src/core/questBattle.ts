/**
 * Quest battles (ภารกิจ, game/quests.ts): special stages fought outside the tower, on the normal engine.
 *
 * A quest battle is an ordinary BattleState with one extra plain-JSON field, `quest` (QuestRt). Every rule
 * of a mission type, modifier and condition runs in questTick, right after the engine's own tick, on the
 * same fixed 60 Hz clock and with its own seeded stream (QuestRt.rng), so the battle's own RNG sequence is
 * never disturbed and the same seed + the same party always give the same fight. Nothing here is real-time
 * or random outside that stream, so a server can re-simulate a quest from (spec, party, seed) and check
 * the result (hire board, docs/QUESTS_HIRE_DESIGN_TH.md).
 *
 * The engine is only touched through a few small hooks in core/battle.ts: BattleState.clock0 (a new wave
 * restarts the rage and time-limit clock), Unit.lure (foes prefer the escort ward) and the exported
 * addStatus / addBuff / lethal helpers so modifiers follow the engine's own rules (wards, tenacity, boss
 * immunity, undying, Death's Door). Presentation reads the 'quest' events and never changes the outcome.
 *
 * Quest battles never kill anyone for good: game/quests.ts turns a knight who fell here into 'injured'.
 */
import { addBuff, addStatus, createBattle, DT, FIGHT_LIMIT, lethal, tick, took, type BattleEvent, type BattleState, type PartyMember, type Unit } from './battle';
import { CLASSES, ENEMIES, SKILLS, type Role } from './data';
import { DEX_FAMILIES } from './dex';
import { ROLE_INFO } from './guide';
import { RARITY_TH } from './knight';
import { rollKnight } from './knight';
import { Rng, seedState, type RngState } from './rng';
import { fieldTick, type FieldEvent, type FoeMul } from './field/field';
import { cartLeft, cartOf, createEscort, escortAfter, escortBefore, escortFlee, escortGoal, escortVerdict, isEscort, type EscortSpec, type EscortState } from './field/escort';

// ------------------------------------------------------------------ catalogue
export type MissionType = 'hunt' | 'boss' | 'escort' | 'hold' | 'restrict' | 'twin' | 'duel' | 'ritual' | 'cart' | 'guard';
/** the two battle forms a quest can be fought in: the lane (แบบแถว, core/battle.ts) or the iso field (แบบลาน, core/field) */
export type QuestForm = 'lane' | 'field';
export const FORM_TH: Record<QuestForm, string> = { lane: 'แบบแถว', field: 'แบบลาน' };
export const formOf = (spec: Pick<QuestSpec, 'field'>): QuestForm => (spec.field ? 'field' : 'lane');

export interface MissionDef {
  id: MissionType;
  name: string;
  icon: string;
  /** the mission-type medallion in /ui-art (art/quest_src/qtype_<type>.png) */
  art: string;
  /** one line: how this mission is won and lost */
  rule: string;
}
export const MISSIONS: Record<MissionType, MissionDef> = {
  hunt: { id: 'hunt', name: 'กำจัด', icon: '⚔', art: 'qtype_hunt', rule: 'ศัตรูมาเป็นระลอกติดกัน ไม่มีพักฟื้น HP ระหว่างระลอก — ล้มเป้าหมายให้ครบทุกระลอก' },
  boss: { id: 'boss', name: 'ล่าบอส', icon: '♛', art: 'qtype_boss', rule: 'ล้มบอสที่ระบุชื่อ ซึ่งมีพลังพิเศษเพิ่มจากในหอคอย' },
  escort: { id: 'escort', name: 'คุ้มกัน', icon: '⛨', art: 'qtype_escort', rule: 'ผู้ร่วมทางสู้อยู่ในทีม (ใช้ 1 ช่อง) ศัตรูจะพุ่งหาเขาก่อน — เขาล้ม = ภารกิจล้มเหลว' },
  hold: { id: 'hold', name: 'ยืนหยัด', icon: '⛫', art: 'qtype_hold', rule: 'ศัตรูบุกเป็นระลอกตามเวลา แรงขึ้นทุกระลอก — ยืนให้ครบเวลาหรือล้มทุกระลอก' },
  restrict: { id: 'restrict', name: 'เงื่อนไขทีม', icon: '⚖', art: 'qtype_restrict', rule: 'ศึกปกติ แต่จัดทีมได้ตามเงื่อนไขที่กำหนดเท่านั้น' },
  twin: { id: 'twin', name: 'แฝดอสูร', icon: '♊', art: 'qtype_twin', rule: 'บอสสองตัวผูกวิญญาณกัน ล้มตัวหนึ่ง อีกตัวคลั่ง — ไล่ดาเมจให้ล้มพร้อมกัน' },
  duel: { id: 'duel', name: 'ดวลเดี่ยว', icon: '⚔', art: 'qtype_duel', rule: 'อัศวิน 1 คนดวลกับแชมเปี้ยนตัวต่อตัว' },
  ritual: { id: 'ritual', name: 'หยุดพิธีกรรม', icon: '✶', art: 'qtype_ritual', rule: 'ล้มผู้ประกอบพิธีก่อนพิธีเสร็จ (ศัตรูที่เหลือจะหนี) — พิธีเสร็จเมื่อไร ศัตรูทั้งหมดคลั่งและฟื้น HP' },
  cart: { id: 'cart', name: 'ปกป้องเกวียน', icon: '⛟', art: 'qtype_cart', rule: 'คนขับเกวียนไม่สู้ (ใช้ 1 ช่อง) ศัตรูพุ่งหาเขาตลอด — เขาต้องรอดจนครบเวลา' },
  // the iso-field escort (core/field/escort.ts): the art reuses the lane escort's medallion until its own is painted
  guard: { id: 'guard', name: 'คุ้มกันขบวน', icon: '⛟', art: 'qtype_escort', rule: 'สู้บนลาน: ของที่ต้องคุ้มกันไม่สู้ (ไม่ใช้ช่องทีม) โจรบางพวกพุ่งหามัน บางพวกไล่ล่าอัศวิน — มันพัง = ภารกิจล้มเหลว' },
};

export type ModId = 'frenzy' | 'rot' | 'storm' | 'ironhide' | 'keen' | 'haste' | 'miasma' | 'regen' | 'warded' | 'nodoor' | 'drain' | 'fog';

export interface ModDef {
  id: ModId;
  name: string;
  icon: string;
  desc: string;
  /** difficulty it adds (share): the generator lowers the foes' stats by 1 + cost so a rank stays a rank */
  cost: number;
  /** lowest rank index (0 = D) it can appear on */
  minRank: number;
}
/** quest modifiers (affixes): every number here is what the card shows before accepting */
export const QMOD = {
  frenzy: { every: 10, atk: 0.12, max: 5 },
  rot: { heal: 0.5 },
  storm: { min: 5, max: 9, dmg: 0.1 },
  ironhide: { hp: 0.35 },
  keen: { atk: 0.25 },
  haste: { speed: 22 },
  miasma: { every: 6, dmg: 0.025 },
  regen: { pct: 0.012 },
  warded: { barrier: 0.25 },
  drain: { energy: 0.35 },
  fog: { every: 12, n: 2 },
};
export const MODS: Record<ModId, ModDef> = {
  frenzy: { id: 'frenzy', name: 'คลั่งเลือด', icon: '☠', desc: `ศัตรูคลั่งทุก ${QMOD.frenzy.every} วิ: พลังโจมตี +${QMOD.frenzy.atk * 100}% ต่อครั้ง (สูงสุด +${QMOD.frenzy.atk * QMOD.frenzy.max * 100}%)`, cost: 0.22, minRank: 1 },
  rot: { id: 'rot', name: 'แผลไม่สมาน', icon: '✖', desc: `การรักษาที่ทีมได้รับลดลง ${QMOD.rot.heal * 100}% ตลอดศึก`, cost: 0.12, minRank: 1 },
  storm: { id: 'storm', name: 'ฟ้าผ่าสุ่ม', icon: 'ϟ', desc: `ทุก ${QMOD.storm.min}–${QMOD.storm.max} วิ ฟ้าผ่าอัศวินสุ่ม 1 คน ${QMOD.storm.dmg * 100}% ของ HP สูงสุด`, cost: 0.15, minRank: 1 },
  ironhide: { id: 'ironhide', name: 'หนังเหล็ก', icon: '⛊', desc: `ศัตรู HP +${QMOD.ironhide.hp * 100}%`, cost: 0.28, minRank: 0 },
  keen: { id: 'keen', name: 'คมดาบ', icon: '⚔', desc: `ศัตรูพลังโจมตี +${QMOD.keen.atk * 100}%`, cost: 0.25, minRank: 0 },
  haste: { id: 'haste', name: 'เร่งเร้า', icon: '≋', desc: 'ศัตรูโจมตีเร็วขึ้นราว 30%', cost: 0.2, minRank: 1 },
  miasma: { id: 'miasma', name: 'ม่านพิษ', icon: '☁', desc: `ทุก ${QMOD.miasma.every} วิ ทั้งทีมติดพิษ (${QMOD.miasma.dmg * 100 * 3}% ของ HP สูงสุดต่อครั้ง)`, cost: 0.16, minRank: 2 },
  regen: { id: 'regen', name: 'ฟื้นคืน', icon: '✚', desc: `ศัตรูฟื้น HP ${QMOD.regen.pct * 100}% ทุกวินาที`, cost: 0.15, minRank: 1 },
  warded: { id: 'warded', name: 'โล่อาคม', icon: '◈', desc: `ศัตรูเริ่มศึกพร้อมโล่ ${QMOD.warded.barrier * 100}% ของ HP สูงสุด`, cost: 0.15, minRank: 0 },
  nodoor: { id: 'nodoor', name: 'ประตูมรณะปิด', icon: '⛌', desc: 'ไม่มีประตูมรณะ: HP หมดคือล้มทันที', cost: 0.12, minRank: 2 },
  drain: { id: 'drain', name: 'ผนึกพลัง', icon: '⌛', desc: `พลังท่าไม้ตายของทีมชาร์จช้าลง ${QMOD.drain.energy * 100}%`, cost: 0.12, minRank: 1 },
  fog: { id: 'fog', name: 'หมอกบังตา', icon: '◌', desc: `ทุก ${QMOD.fog.every} วิ อัศวินสุ่ม ${QMOD.fog.n} คนตาพร่า (พลาดบ่อย)`, cost: 0.1, minRank: 1 },
};
export const MOD_IDS = Object.keys(MODS) as ModId[];

/** what the team must be / must do (shown on the card; the team ones are checked before the fight) */
export interface Conditions {
  /** fail at once if any knight falls (Death's Door still holds them at 1 HP) */
  noDeaths?: boolean;
  /** win within this many seconds of fight */
  timeLimit?: number;
  /** at most this many knights (the ward does not count) */
  maxKnights?: number;
  /** only knights of these families */
  families?: string[];
  /** only knights of this one family (harder than the list; never together with `families`) */
  family?: string;
  /** only knights whose class has one of these roles (CLASSES[].role): the defence line = Tank, the attackers = DPS / Hybrid */
  roles?: Role[];
  /** only melee or only ranged knights (CLASSES[].range) */
  rangeOnly?: 'melee' | 'ranged';
  /** only knights of this summon rarity or lower */
  rarityMax?: number;
  /** no knight whose skills heal allies */
  noHealer?: boolean;
  /** every knight fights at this level (gear and Fate still count) */
  fixedLevel?: number;
}
/** the defence line and the attackers, as the writ generator names them (game/quests.ts) */
export const ROLES_DEFENCE: Role[] = ['Tank'];
export const ROLES_ATTACK: Role[] = ['DPS', 'Hybrid'];
export const famTh = (f: string) => DEX_FAMILIES.find(([x]) => x === f)?.[1] ?? f;
export const RANGE_TH = { melee: 'ระยะประชิด', ranged: 'ระยะไกล' } as const;
/** "ป้องกัน" / "โจมตี (รวมไฮบริด)", for "เฉพาะสาย…" */
export const rolesTh = (roles: Role[]) => roles.includes('DPS') && roles.includes('Hybrid') && roles.length === 2 ? `${ROLE_INFO.DPS.th} (รวมไฮบริด)` : roles.map(r => ROLE_INFO[r].th).join('/');

export interface WardSpec {
  /** class whose look and kit the ward borrows */
  classId: string;
  name: string;
  level: number;
  rarity: number;
  /** formation slot it takes (that slot stays empty for the party) */
  slot: number;
  /** fights back (escort) or only stands and cowers (cart) */
  fights: boolean;
  /** max HP multiplier */
  hp: number;
  /** how strongly foes go for it (Unit.lure, px; a taunt is 60) */
  lure: number;
}

/** everything needed to build a quest battle; public (a contractor sees all of it, game/quests.ts Writ) */
export interface QuestSpec {
  type: MissionType;
  /** stretch id of the arena / flavour (game/stretches.ts) */
  zone: string;
  /** stat floor fed to createBattle */
  tier: number;
  /** quest-local multipliers on the foes' HP / attack (the knights and the tower are never retuned) */
  hp: number;
  atk: number;
  /** foe slots per wave; wave 0 is on the field at the start */
  waves: (string | null)[][];
  /** each later wave is this much stronger (share, compounding per wave) */
  ramp?: number;
  /** hold / cart: seconds between waves and the time to hold out */
  every?: number;
  holdSec?: number;
  /** hunt: the foe to hunt and how many (every wave must fall anyway) */
  target?: { enemy: string; n: number };
  ward?: WardSpec;
  /** ritual: the ritualist's slot in wave 0 and when the ritual completes */
  ritual?: { slot: number; sec: number };
  /** bosses of wave 0 are soul-linked (EnemyDef.twin rules) */
  twin?: boolean;
  /** boss hunt: the boss's extra might (HP / attack share on top) and its Thai title */
  champion?: { title: string; hp: number; atk: number };
  mods: ModId[];
  cond: Conditions;
  /** fought on the iso field (แบบลาน): the escort's cart, road and ambush waves (core/field/escort.ts). `waves` then
   *  lists each wave's foes for the card only */
  field?: EscortSpec;
}

// ------------------------------------------------------------------ runtime
export interface QuestRt {
  spec: QuestSpec;
  /** index of the last wave on the field */
  wave: number;
  /** hold / cart: time of the next timed wave */
  next?: number;
  rng: RngState;
  /** next fire time per periodic modifier */
  at: Partial<Record<'frenzy' | 'storm' | 'miasma' | 'fog', number>>;
  frenzy: number;
  /** hunt: target foes felled */
  kills: number;
  ward?: string;
  ritualist?: string;
  ritualDone?: boolean;
  /** how it ended (set once); `left`: an escort's cart HP left (share) when it ended */
  done?: { won: boolean; why: string; left?: number };
}
export type QuestBattle = BattleState & { quest: QuestRt };
export const isQuestBattle = (s: BattleState): s is QuestBattle => !!(s as Partial<QuestBattle>).quest;

const NO_FOES = { id: 'QUEST', slots: [null, null, null, null, null] };

/** classes whose own skills heal allies (the "no healer" condition) */
export function isHealer(classId: string): boolean {
  const c = CLASSES[classId];
  if (!c) return false;
  return c.skills.some(id => SKILLS[id]?.effects.some(e => e.kind === 'heal') && !SKILLS[id].target.startsWith('enemy') && SKILLS[id].target !== 'self');
}

export interface TeamKnight { classId: string; rarity: number; level: number }
/** why this one knight may not go on the quest (undefined = may): every per-knight condition, none about the party size */
export function knightBlock(c: Conditions, k: TeamKnight): string | undefined {
  const cl = CLASSES[k.classId];
  const nm = cl?.nameTh ?? k.classId;
  if (c.families?.length && !c.families.includes(cl?.family ?? '')) return `เฉพาะอัศวินตระกูล ${c.families.map(famTh).join(', ')} — ${nm} ไม่ใช่`;
  if (c.family && cl?.family !== c.family) return `เฉพาะอัศวินตระกูล${famTh(c.family)}เท่านั้น — ${nm} เป็นตระกูล${famTh(cl?.family ?? '')}`;
  if (c.roles?.length && !(cl && c.roles.includes(cl.role))) return `เฉพาะสาย${rolesTh(c.roles)} — ${nm} เป็นสาย${cl ? ROLE_INFO[cl.role].th : '?'}`;
  if (c.rangeOnly && cl?.range !== c.rangeOnly) return `เฉพาะ${RANGE_TH[c.rangeOnly]} — ${nm} เป็น${RANGE_TH[cl?.range ?? 'melee']}`;
  if (c.rarityMax !== undefined && k.rarity > c.rarityMax) return `ระดับสูงกว่าที่ภารกิจกำหนด (ไม่เกินระดับ${RARITY_TH[c.rarityMax]})`;
  if (c.noHealer && isHealer(k.classId)) return `ภารกิจนี้ห้ามมีผู้รักษา — ${nm} รักษาได้`;
  return undefined;
}
/** why this team may not take the quest (undefined = it may). `n` counts knights only (the ward is extra) */
export function teamBlock(spec: QuestSpec, team: TeamKnight[]): string | undefined {
  if (!team.length) return 'ยังไม่ได้จัดทีม';
  const cap = maxTeam(spec);
  if (team.length > cap) return `ภารกิจนี้ลงสนามได้ไม่เกิน ${cap} คน`;
  for (const k of team) {
    const why = knightBlock(spec.cond, k);
    if (why) return why;
  }
  return undefined;
}
/** most knights this quest takes */
export const maxTeam = (spec: QuestSpec) => Math.min(spec.type === 'duel' ? 1 : 5 - (spec.ward ? 1 : 0), spec.cond.maxKnights ?? 5);

/** the ward's battle unit: a knight of its class at its level, with no save record behind it */
function wardUnit(spec: QuestSpec, seed: string): Unit {
  const w = spec.ward!;
  const k = rollKnight(new Rng(seedState(`${seed}|ward`)), w.classId, `ward-${seed}`, w.rarity, w.level);
  const u = createBattle([{ knight: k, slot: w.slot }], NO_FOES, 1, seed).units[0];
  delete u.knightUuid;
  u.id = `w${w.slot}`;
  u.name = w.name;
  u.maxHp = u.hp = Math.floor(u.maxHp * w.hp);
  u.lure = w.lure;
  u.taunt = false;
  u.ddCharges = 0;
  if (!w.fights) { u.dummy = true; u.x = u.homeX; }
  return u;
}

/** a wave's foes, scaled by the quest, the wave ramp and the modifiers (ids unique per wave) */
function foes(spec: QuestSpec, wave: number, seed: string, frenzy: number): Unit[] {
  const s = createBattle([], { id: `QW${wave}`, slots: spec.waves[wave] ?? [] }, spec.tier, seed);
  const ramp = Math.pow(1 + (spec.ramp ?? 0), wave);
  const has = (m: ModId) => spec.mods.includes(m);
  for (const u of s.units) {
    if (wave > 0) u.id = `e${u.slot}w${wave}`;
    let hp = spec.hp * ramp * (has('ironhide') ? 1 + QMOD.ironhide.hp : 1);
    let atk = spec.atk * ramp * (has('keen') ? 1 + QMOD.keen.atk : 1) * (1 + QMOD.frenzy.atk * frenzy);
    if (u.boss && spec.champion && wave === 0) { hp *= 1 + spec.champion.hp; atk *= 1 + spec.champion.atk; }
    u.maxHp = u.hp = Math.max(1, Math.floor(u.maxHp * hp));
    u.patk = Math.max(1, Math.floor(u.patk * atk));
    u.matk = Math.max(1, Math.floor(u.matk * atk));
    if (has('haste')) u.speed += QMOD.haste.speed;
    if (has('regen')) u.mod.regen = QMOD.regen.pct;
    if (has('warded')) u.barrier = Math.floor(u.maxHp * QMOD.warded.barrier);
  }
  return s.units;
}

/**
 * Build a quest battle. `party` = the fighters' knights (from whichever account fights it: the
 * writ's owner or, later, a hired contractor); the spec alone decides the foes and rules.
 */
export function createQuestBattle(spec: QuestSpec, party: PartyMember[], seed: string): QuestBattle {
  if (spec.field) return createFieldQuest(spec, party, seed);
  const s = createBattle(party, NO_FOES, spec.tier, seed) as QuestBattle;
  s.units.push(...foes(spec, 0, `${seed}|w0`, 0));
  const q: QuestRt = { spec: JSON.parse(JSON.stringify(spec)), wave: 0, rng: seedState(`${seed}|quest`), at: {}, frenzy: 0, kills: 0 };
  const has = (m: ModId) => spec.mods.includes(m);
  for (const u of s.units) {
    if (u.side !== 'p') continue;
    if (has('nodoor')) u.ddCharges = 0;
    if (has('drain')) u.mod.energy -= QMOD.drain.energy;
  }
  if (spec.ward) {
    const w = wardUnit(spec, seed);
    s.units.push(w);
    q.ward = w.id;
  }
  if (spec.twin) for (const u of s.units) if (u.side === 'e' && u.boss) u.twin = true;
  if (spec.ritual) q.ritualist = s.units.find(u => u.side === 'e' && u.slot === spec.ritual!.slot)?.id;
  if (spec.every) q.next = spec.every;
  if (has('frenzy')) q.at.frenzy = QMOD.frenzy.every;
  if (has('miasma')) q.at.miasma = QMOD.miasma.every;
  if (has('fog')) q.at.fog = QMOD.fog.every;
  if (has('storm')) q.at.storm = QMOD.storm.min + new Rng(q.rng).next() * (QMOD.storm.max - QMOD.storm.min);
  s.quest = q;
  return s;
}

/** an escort fought on the iso field: the same quest runtime and rules, the field's foes scaled like a wave's (foes()) */
export type FieldQuest = EscortState & { quest: QuestRt };
export const isFieldQuest = (s: BattleState): s is FieldQuest => isQuestBattle(s) && isEscort(s);
function createFieldQuest(spec: QuestSpec, party: PartyMember[], seed: string): FieldQuest {
  const has = (m: ModId) => spec.mods.includes(m);
  const foe: FoeMul = {
    hp: spec.hp * (has('ironhide') ? 1 + QMOD.ironhide.hp : 1), atk: spec.atk * (has('keen') ? 1 + QMOD.keen.atk : 1), ramp: spec.ramp ?? 0,
    ...(has('haste') ? { speed: QMOD.haste.speed } : {}), ...(has('regen') ? { regen: QMOD.regen.pct } : {}), ...(has('warded') ? { barrier: QMOD.warded.barrier } : {}),
  };
  const s = createEscort(spec.field!, party, spec.tier, seed, foe) as FieldQuest;
  const q: QuestRt = { spec: JSON.parse(JSON.stringify(spec)), wave: 0, rng: seedState(`${seed}|quest`), at: {}, frenzy: 0, kills: 0, ward: s.escort.cargo };
  for (const u of s.units) {
    if (u.side !== 'p' || !u.knightUuid) continue;
    if (has('nodoor')) u.ddCharges = 0;
    if (has('drain')) u.mod.energy -= QMOD.drain.energy;
  }
  if (has('frenzy')) q.at.frenzy = QMOD.frenzy.every;
  if (has('miasma')) q.at.miasma = QMOD.miasma.every;
  if (has('fog')) q.at.fog = QMOD.fog.every;
  if (has('storm')) q.at.storm = QMOD.storm.min + new Rng(q.rng).next() * (QMOD.storm.max - QMOD.storm.min);
  s.quest = q;
  return s;
}

// ------------------------------------------------------------------ tick
const knightsUp = (s: BattleState) => s.units.filter(u => u.alive && u.side === 'p' && !!u.knightUuid);
const foesUp = (s: BattleState) => s.units.filter(u => u.alive && u.side === 'e');

function finish(s: QuestBattle, ev: BattleEvent[], won: boolean, why: string) {
  const q = s.quest;
  for (let i = ev.length - 1; i >= 0; i--) if (ev[i].t === 'end') ev.splice(i, 1);
  q.done = { won, why };
  s.result = won ? 'win' : 'loss';
  s.phase = 'done';
  ev.push({ t: 'quest', kind: won ? 'info' : 'fail', text: won ? 'ภารกิจสำเร็จ' : 'ภารกิจล้มเหลว', sub: why });
  ev.push({ t: 'end', result: s.result });
}

function spawnWave(s: QuestBattle, ev: BattleEvent[]) {
  const q = s.quest;
  q.wave++;
  const add = foes(q.spec, q.wave, `${s.rng.join('.')}|w${q.wave}`, q.frenzy);
  for (const u of add) {
    if (u.pattern) { u.pattern.next += s.time; }
    s.units.push(u);
  }
  const n = q.spec.waves.length;
  ev.push({ t: 'quest', kind: 'wave', text: `ระลอก ${q.wave + 1}/${n}`, sub: q.spec.type === 'hold' || q.spec.type === 'cart' ? 'ศัตรูบุกเพิ่ม!' : 'ไม่มีเวลาพัก!' });
}

/** the quest's modifiers and the ritual, one tick (the lane and the field alike; `rng` is the quest's own stream) */
function tickMods(s: QuestBattle, ev: BattleEvent[], rng: Rng) {
  const q = s.quest, spec = q.spec;
  const has = (m: ModId) => spec.mods.includes(m);
  const party = knightsUp(s);
  // rot: healing received halved for the whole fight (kept on through cleanses)
  if (has('rot')) for (const u of party) if (!u.statuses.some(x => x.id === 'rot')) {
    u.statuses.push({ id: 'rot', time: 9999, stacks: 1, power: 0, tick: 1 });
    ev.push({ t: 'status', unit: u.id, status: 'rot', on: true, stacks: 1 });
  }
  if (q.at.frenzy !== undefined && s.time >= q.at.frenzy) {
    q.at.frenzy += QMOD.frenzy.every;
    if (q.frenzy < QMOD.frenzy.max) {
      q.frenzy++;
      const f = (1 + QMOD.frenzy.atk * q.frenzy) / (1 + QMOD.frenzy.atk * (q.frenzy - 1));
      for (const u of foesUp(s)) { u.patk = Math.floor(u.patk * f); u.matk = Math.floor(u.matk * f); }
      ev.push({ t: 'quest', kind: 'frenzy', text: 'ศัตรูคลั่ง!', sub: `พลังโจมตี +${Math.round(QMOD.frenzy.atk * q.frenzy * 100)}%` });
    }
  }
  if (q.at.storm !== undefined && s.time >= q.at.storm) {
    q.at.storm = s.time + QMOD.storm.min + rng.next() * (QMOD.storm.max - QMOD.storm.min);
    const pool = knightsUp(s);
    if (pool.length) {
      const u = pool[Math.floor(rng.next() * pool.length)];
      const dmg = Math.max(1, Math.floor(u.maxHp * QMOD.storm.dmg));
      const soak = Math.min(u.barrier, dmg);
      u.barrier -= soak;
      u.hp -= dmg - soak;
      took(u, dmg - soak);
      ev.push({ t: 'quest', kind: 'bolt', unit: u.id, text: 'ฟ้าผ่า!' });
      ev.push({ t: 'damage', unit: u.id, source: u.id, amount: dmg - soak, absorbed: soak, crit: false, hp: Math.max(0, u.hp), heavy: true });
      lethal(s, u, ev);
    }
  }
  if (q.at.miasma !== undefined && s.time >= q.at.miasma) {
    q.at.miasma += QMOD.miasma.every;
    for (const u of knightsUp(s)) addStatus(u, 'poison', QMOD.miasma.every / 3, 1, Math.max(1, Math.floor(u.maxHp * QMOD.miasma.dmg)), ev);
    ev.push({ t: 'quest', kind: 'miasma', text: 'ม่านพิษ', sub: 'ทั้งทีมติดพิษ' });
  }
  if (q.at.fog !== undefined && s.time >= q.at.fog) {
    q.at.fog += QMOD.fog.every;
    const pool = knightsUp(s);
    for (let i = 0; i < QMOD.fog.n && pool.length; i++) {
      const u = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
      addStatus(u, 'blind', 1, 1, 0, ev);
      ev.push({ t: 'quest', kind: 'fog', unit: u.id, text: 'หมอกบังตา' });
    }
  }
  // ritual: the ritualist completes the rite at `sec`: every foe heals and rages for good
  if (spec.ritual && !q.ritualDone && s.time >= spec.ritual.sec && s.units.some(u => u.id === q.ritualist && u.alive)) {
    q.ritualDone = true;
    for (const u of foesUp(s)) {
      addBuff(u, 'atk', 0.6, 999, undefined, ev);
      const real = Math.min(Math.floor(u.maxHp * 0.3), u.maxHp - u.hp);
      if (real > 0) { u.hp += real; ev.push({ t: 'heal', unit: u.id, amount: real, hp: u.hp }); }
    }
    ev.push({ t: 'quest', kind: 'ritual', text: 'พิธีกรรมสำเร็จ!', sub: 'ศัตรูทั้งหมดคลั่งและฟื้น HP' });
  }
}

/** one engine tick plus the quest's rules. Returns the engine's events and the quest's own. */
export function questTick(s: QuestBattle): BattleEvent[] {
  const q = s.quest;
  if (s.phase === 'done') return [];
  if (isFieldQuest(s)) return fieldQuestTick(s);
  const ev = tick(s);
  const spec = q.spec;
  const rng = new Rng(q.rng);
  const timed = spec.type === 'hold' || spec.type === 'cart';

  // hunt objective
  if (spec.target) for (const e of ev) if (e.t === 'death') { const u = s.units.find(x => x.id === e.unit); if (u?.side === 'e' && u.defId === spec.target.enemy) q.kills++; }

  // waves: a cleared field brings the next wave at once (hunt: and a fresh fight clock); hold also on a timer
  const more = q.wave < spec.waves.length - 1;
  if ((s.phase as string) === 'done' && s.result === 'win' && more && spec.type !== 'ritual') {
    for (let i = ev.length - 1; i >= 0; i--) if (ev[i].t === 'end') ev.splice(i, 1);
    s.phase = 'fight';
    s.result = undefined;
    if (!timed) { s.clock0 = s.time; s.rage = 0; }
    spawnWave(s, ev);
    if (timed && spec.every) q.next = s.time + spec.every;
  } else if (timed && more && q.next !== undefined && s.time >= q.next && s.phase === 'fight') {
    spawnWave(s, ev);
    q.next = s.time + (spec.every ?? 20);
  }

  if (s.phase === 'fight') tickMods(s, ev, rng);
  q.rng = rng.state;

  // outcome: the quest's own rules can end a fight the engine would go on with, or turn its result
  if (!q.done) {
    const ward = q.ward ? s.units.find(u => u.id === q.ward) : undefined;
    const fail = (why: string) => finish(s, ev, false, why);
    if (ward && !ward.alive) fail(`${ward.name}ล้มลง`);
    else if (spec.cond.noDeaths && s.units.some(u => u.side === 'p' && u.knightUuid && !u.alive)) fail('มีอัศวินล้ม (เงื่อนไข: ห้ามมีผู้ล้ม)');
    else if (!knightsUp(s).length) fail('ทีมล้มทั้งหมด');
    else if (spec.cond.timeLimit && s.time > spec.cond.timeLimit && s.phase === 'fight') fail(`เกินเวลา ${spec.cond.timeLimit} วิ`);
    else if (spec.ritual && q.ritualist && !s.units.find(u => u.id === q.ritualist)?.alive && s.phase === 'fight') {
      for (const u of foesUp(s)) { u.alive = false; ev.push({ t: 'quest', kind: 'flee', unit: u.id, text: 'หนี!' }); ev.push({ t: 'expire', unit: u.id }); }
      finish(s, ev, true, 'ผู้ประกอบพิธีล้ม ศัตรูที่เหลือแตกหนี');
    } else if (timed && spec.holdSec && s.time >= spec.holdSec && s.phase === 'fight') {
      for (const u of foesUp(s)) { u.alive = false; ev.push({ t: 'quest', kind: 'flee', unit: u.id, text: 'ถอย!' }); ev.push({ t: 'expire', unit: u.id }); }
      finish(s, ev, true, `ยืนหยัดครบ ${spec.holdSec} วิ`);
    } else if ((s.phase as string) === 'done') {
      if (s.result === 'win') finish(s, ev, true, spec.type === 'hunt' ? `ล้มครบ ${spec.waves.length} ระลอก` : 'ศัตรูล้มทั้งหมด');
      else finish(s, ev, false, (s.time - (s.clock0 ?? 0)) >= FIGHT_LIMIT ? 'หมดเวลา' : 'ทีมล้มทั้งหมด');
    }
  }
  return ev;
}

/** an escort on the iso field, one tick: the cart rolls on (convoy), the field ticks, the cart stays on its road, then
 *  the same modifiers and the escort's verdict (the cart destroyed / every knight down / arrived / held / time) */
function fieldQuestTick(s: FieldQuest): BattleEvent[] {
  const q = s.quest, spec = q.spec;
  const pre: FieldEvent[] = [];
  escortBefore(s, pre);
  const ev = [...pre, ...fieldTick(s)] as BattleEvent[];
  escortAfter(s);
  const rng = new Rng(q.rng);
  if (s.phase === 'fight') {
    tickMods(s, ev, rng);
    // later ambushes come in with the frenzy reached so far (as a lane wave does)
    s.field.foe!.atkNow = 1 + QMOD.frenzy.atk * q.frenzy;
  }
  q.rng = rng.state;
  if (!q.done) {
    const cart = cartOf(s);
    const fail = (why: string) => { finish(s, ev, false, why); q.done!.left = cartLeft(s); };
    if (cart && !cart.alive) fail(`${cart.name}ถูกทำลาย`);
    else if (spec.cond.noDeaths && s.units.some(u => u.side === 'p' && u.knightUuid && !u.alive)) fail('มีอัศวินล้ม (เงื่อนไข: ห้ามมีผู้ล้ม)');
    else if (!knightsUp(s).length) fail('ทีมล้มทั้งหมด');
    else if (spec.cond.timeLimit && s.time > spec.cond.timeLimit) fail(`เกินเวลา ${spec.cond.timeLimit} วิ`);
    else {
      const v = escortVerdict(s);
      if (v?.won) { escortFlee(s, ev); finish(s, ev, true, v.why); q.done!.left = cartLeft(s); }
      else if (v) fail(v.why);
    }
  }
  return ev;
}

/** advance by `seconds` of game time (fixed ticks), like core/battle.ts advance */
export function questAdvance(s: QuestBattle, seconds: number, carry = { acc: 0 }): BattleEvent[] {
  carry.acc += seconds;
  const out: BattleEvent[] = [];
  while (carry.acc >= DT && s.phase !== 'done') {
    carry.acc -= DT;
    out.push(...questTick(s));
  }
  return out;
}

/** run to the end (tests, balance, a server's re-simulation) */
export function questSimulate(s: QuestBattle, maxSeconds = 600): BattleEvent[] {
  const all: BattleEvent[] = [];
  for (let i = 0; i < maxSeconds / DT && s.phase !== 'done'; i++) all.push(...questTick(s));
  return all;
}

/** the live objective line shown over the battle (presentation) */
export function questGoal(s: QuestBattle): string {
  const q = s.quest, sp = q.spec;
  if (isFieldQuest(s)) return escortGoal(s) + (sp.cond.noDeaths ? ' • ห้ามมีผู้ล้ม' : '');
  const parts: string[] = [];
  if (sp.waves.length > 1) parts.push(`ระลอก ${q.wave + 1}/${sp.waves.length}`);
  if (sp.target) parts.push(`${ENEMIES[sp.target.enemy]?.nameTh ?? ''} ${Math.min(q.kills, sp.target.n)}/${sp.target.n}`);
  if (sp.holdSec) parts.push(`ยืนหยัดอีก ${Math.max(0, Math.ceil(sp.holdSec - s.time))} วิ`);
  if (sp.ritual && !q.ritualDone) parts.push(`พิธีเสร็จใน ${Math.max(0, Math.ceil(sp.ritual.sec - s.time))} วิ`);
  if (sp.ritual && q.ritualDone) parts.push('พิธีสำเร็จแล้ว!');
  if (sp.cond.timeLimit) parts.push(`เหลือเวลา ${Math.max(0, Math.ceil(sp.cond.timeLimit - s.time))} วิ`);
  const w = q.ward ? s.units.find(u => u.id === q.ward) : undefined;
  if (w) parts.push(`${w.name} ${Math.max(0, Math.round((w.hp / w.maxHp) * 100))}%`);
  if (sp.cond.noDeaths) parts.push('ห้ามมีผู้ล้ม');
  return parts.join(' • ');
}

/** how a finished quest battle went (undefined while it runs) */
export const questOutcome = (s: QuestBattle) => s.quest.done;
