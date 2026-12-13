/**
 * Skill levels and branches (สกิลเลเวล / ทางแยก).
 *
 * Every owned knight instance has a level 1-5 for its skill and for its ultimate (KnightInstance.sk; a knight
 * without it is level 1 with no picks, so old saves need nothing). Each level adds LV_STEP to the skill's
 * effect (damage / heal / barrier / buff size, minion stats, energy...; never durations or chances). At level
 * 3 and level 5 the player picks one of two branches; a branch changes what the skill DOES (who it hits, what
 * it leaves behind, what it gives the team) and how it looks (FX kit part, tint, size), not just a number.
 *
 * Branches are authored once per role archetype (BRANCHES, drawn from docs/SKILL_BOSS_REFERENCE_TH.md B) as
 * transforms of the knight's own SkillDef, and mapped to knights by role (ROLE_TREE, with per-knight exceptions
 * in TREE_ROLE / TREE_NODES) with Thai names per knight (TREE_NAMES). The two branches of one node are tuned to the same power budget with the balance
 * harness (`npm run balance -- skills`).
 *
 * Price (SKILL_COST, per track; raised on the owner's order, 13 Dec; gold x5 later as a gold sink): Lv2 2000 gold + 1 Fate Stone, Lv3 6000 + 2,
 * Lv4 18000 + 3 + 1 boss core, Lv5 50000 + 2 boss cores + 1 stone of the knight's own family. A pick
 * is required before the next level. Branch reset at the camp (game/profile.ts skillReset): levels stay, every
 * pick is cleared and can be chosen again at once; the first reset is free, then 100 + 50 gold per pick cleared.
 *
 * The engine never reads this module's tables during a fight: createBattle resolves the knight's skills
 * once (skillVariants) and stores the resulting SkillDefs on the unit (Unit.sv), so a saved battle replays
 * exactly and enemy / reference knights (no `sk`) fight with their plain level-1 skills.
 */
import { CLASSES, SKILLS, type Effect, type KitFx, type Role, type SkillDef, type StatusId, type TargetShape } from './data';
import { DEX_FAMILIES } from './dex';
import type { SkillProg, SkillTrack } from './knight';
import { SKILL_TH } from '../scenes/barks';

export type { Branch, SkillProg, SkillTrack } from './knight';
export type TrackKey = 's' | 'u';
export type Node = 3 | 5;

export const SKILL_LV_MAX = 5;
/** effect size added per skill level (level 5 = +10%) */
export const LV_STEP = 0.025;
export const BRANCH_LEVELS: Node[] = [3, 5];
/** the families whose knights have skill levels: every family of the collection book (opened in three steps:
 *  martial / guardian / ranged, then holy / dark / elemental, then the other twelve) */
export const TREE_FAMILIES: string[] = DEX_FAMILIES.map(([f]) => f);
/** false for an unknown class id (no family) */
export const hasTree = (classId: string) => TREE_FAMILIES.includes(CLASSES[classId]?.family ?? '');

/** upgrade price to reach level `lv` (index = target level) */
export const SKILL_COST: Record<number, { gold: number; fateStones?: number; bossCore?: number; familyStone?: number }> = {
  2: { gold: 2000, fateStones: 1 }, 3: { gold: 6000, fateStones: 2 }, 4: { gold: 18000, fateStones: 3, bossCore: 1 },
  // the last level takes a stone of the knight's own family (หินตระกูล, game/stones.ts) and nothing can stand in for it
  5: { gold: 50000, bossCore: 2, familyStone: 1 },
};
/** branch reset at the camp: the first one free, then gold per branch pick cleared (levels are kept) */
export const resetCost = (picks: number, resets: number) => (resets === 0 ? 0 : 100 + 50 * picks);

export const trackOf = (k: { sk?: SkillProg }, t: TrackKey): SkillTrack => {
  const tr = k.sk?.[t];
  return { lv: Math.min(SKILL_LV_MAX, Math.max(1, Math.floor(tr?.lv ?? 1))), ...(tr?.b3 ? { b3: tr.b3 } : {}), ...(tr?.b5 ? { b5: tr.b5 } : {}) };
};
export const lvMul = (lv: number) => 1 + LV_STEP * (Math.max(1, lv) - 1);
export const picksOf = (k: { sk?: SkillProg }) => (['s', 'u'] as TrackKey[]).reduce((n, t) => n + (k.sk?.[t]?.b3 ? 1 : 0) + (k.sk?.[t]?.b5 ? 1 : 0), 0);

// ------------------------------------------------------------------ transforms
type Dmg = Extract<Effect, { kind: 'damage' }>;
const SINGLE: TargetShape[] = ['enemy_front', 'enemy_any_lowest', 'enemy_back'];
const dmgs = (d: SkillDef) => d.effects.filter((e): e is Dmg => e.kind === 'damage');
const scaleDmg = (d: SkillDef, m: number) => { for (const e of dmgs(d)) e.coef = r3(e.coef * m); };
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const statusOf = (d: SkillDef, s: StatusId) => d.effects.find((e): e is Extract<Effect, { kind: 'status' }> => e.kind === 'status' && e.status === s);
/** add a status, or lengthen the one the skill already lays */
function addStatus(d: SkillDef, status: StatusId, turns: number, extra: Partial<Extract<Effect, { kind: 'status' }>> = {}) {
  const ex = statusOf(d, status);
  if (ex) ex.turns = r3(ex.turns + turns / 2);
  else d.effects.push({ kind: 'status', status, turns, ...extra });
}
/** widen a hostile skill by one step: single -> cone, line2 -> cone, cone -> everyone; returns the damage share kept */
function widen(d: SkillDef, single: number, line: number, cone: number): number {
  if (SINGLE.includes(d.target)) { d.target = 'enemy_cone'; d.anyRange = undefined; return single; }
  if (d.target === 'enemy_line2') { d.target = 'enemy_cone'; return line; }
  if (d.target === 'enemy_cone') { d.target = 'enemy_all'; return cone; }
  return 1;
}
const undyingOf = (d: SkillDef) => d.effects.find((e): e is Extract<Effect, { kind: 'buff' }> => e.kind === 'buff' && e.buff === 'undying');
const fx = (d: SkillDef, k: Partial<KitFx>) => { d.kit = { ...(d.kit ?? {}), ...k }; };
/** a self / team boon riding on any skill (`to` makes it land on the caster / allies whatever the skill aims at) */
function boon(d: SkillDef, buff: Extract<Effect, { kind: 'buff' }>['buff'], pct: number, turns: number, to: TargetShape, charges?: number) {
  const ex = d.effects.find((e): e is Extract<Effect, { kind: 'buff' }> => e.kind === 'buff' && e.buff === buff && (e.to ?? d.target) === to);
  if (ex) { ex.pct = r3(ex.pct + pct * 0.5); if (charges) ex.charges = (ex.charges ?? 1) + charges; ex.turns = Math.max(ex.turns, turns); return; }
  d.effects.push({ kind: 'buff', buff, pct, turns, to, ...(charges ? { charges } : {}) });
}

export interface BranchDef {
  /** reference pattern (docs/SKILL_BOSS_REFERENCE_TH.md B) */
  ref: string;
  /** what the branch does, in the archetype's words (the card adds the real numbers); a function when it
   *  depends on the knight's own skill (what it hits, whether it already shields...) */
  desc: string | ((base: SkillDef) => string);
  /** turn the knight's skill into the branch's version (works on a deep copy) */
  apply: (d: SkillDef) => void;
}

/**
 * The branch library. Numbers are tuned so the two branches of one node land on the same power budget
 * (balance harness `skills` report); the comments name the behaviour, the kit change is the visible FX.
 */
export const BRANCHES: Record<string, BranchDef> = {
  // ---------------- DPS (D01 / D05 / D06 / D10 / D07 / D09)
  pierce: { ref: 'D03', desc: 'ทะลวงเกราะ: ไม่สนเกราะของเป้าส่วนหนึ่ง แรงขึ้นเล็กน้อย',
    apply: d => { for (const e of dmgs(d)) e.ignoreArmor = r3(Math.min(0.8, (e.ignoreArmor ?? 0) + 0.2)); fx(d, { size: 1.4, tint: 0xffb070 }); } },
  /** single-target skills open a burning wound instead of widening (a second target is worth far more than a
   *  share of damage against bosses with an escort, so widening a single-target skill would outweigh any pair) */
  spread: { ref: 'D05/D07', desc: b => (SINGLE.includes(b.target) ? 'เปิดแผล: ทิ้งไฟลุกเผาเป้าต่อเนื่อง (ทับได้ 3 ชั้น) แรงตีตรงลดลง' : 'แผ่ไปโดนศัตรูมากขึ้น แรงต่อเป้าลดลง'),
    apply: d => { if (SINGLE.includes(d.target)) { addStatus(d, 'burn', 1); scaleDmg(d, 0.75); fx(d, { hit: 'bind', tint: 0xff7a30 }); } else { scaleDmg(d, widen(d, 0.45, 0.6, 0.55)); fx(d, { size: 0.8, tint: 0xcfe8ff }); } } },
  /** 2% of max HP a cast: at 4% the toll on top of the floor-10 boss's poison took 7-16 win points off the
   *  DPS who picked it (skill Lv5 AAAA below level 1) */
  blood: { ref: 'D06', desc: 'แลกเลือดตัวเองก่อนฟัน ยิ่ง HP ตัวเองเหลือน้อยยิ่งแรง',
    apply: d => { d.effects.unshift({ kind: 'selfCost', pctMaxHp: 0.02 }); for (const e of dmgs(d)) e.rage = r3((e.rage ?? 0) + 0.35); fx(d, { cast: 'bind', tint: 0xff2a48 }); } },
  exploit: { ref: 'D10', desc: 'ยิ่งเป้ามีสถานะผิดปกติหลายแบบยิ่งแรง (นับสูงสุด 3 แบบ)',
    apply: d => { for (const e of dmgs(d)) e.exploit = r3((e.exploit ?? 0) + 0.05); fx(d, { hit: 'bind', tint: 0xd090ff }); } },
  execute: { ref: 'D01', desc: 'ท่าปิดฉาก: ยิ่งเป้า HP เหลือน้อยยิ่งแรง',
    apply: d => { for (const e of dmgs(d)) e.execute = r3((e.execute ?? 0) + 0.25); fx(d, { size: 1.3, tint: 0xff4a30 }); } },
  breaker: { ref: 'D02', desc: 'ทิ้งเกราะแตกไว้ ให้ทั้งทีมตีเป้านั้นแรงขึ้น',
    apply: d => { addStatus(d, 'sunder', 1); scaleDmg(d, 0.8); fx(d, { hit: 'bind', tint: 0xffa040 }); } },
  echo: { ref: 'D11', desc: 'ฟาดซ้ำสองจังหวะ แต่ละจังหวะเบาลง (ทอนโล่ได้ดีและติดคริได้สองครั้ง)',
    apply: d => { for (const e of dmgs(d)) { e.hits = (e.hits ?? 1) * 2; e.coef = r3(e.coef * 0.48); } fx(d, { size: 0.9, tint: 0xfff0a0 }); } },
  shock: { ref: 'D09', desc: b => (SINGLE.includes(b.target) || b.target === 'enemy_all' ? 'ทิ้งไฟลุกเผาเป้าต่อเนื่อง แรงตีตรงลดลง' : 'ระเบิดออกกว้างขึ้น โดนศัตรูมากขึ้น แรงต่อเป้าลดลง'),
    apply: d => { const k = SINGLE.includes(d.target) ? 1 : widen(d, 0.45, 0.62, 0.55); if (k === 1) { addStatus(d, 'burn', 2); scaleDmg(d, 0.72); } else scaleDmg(d, k); fx(d, { size: 1.25, tint: 0xffe080 }); } },
  // ---------------- Tank (T05 / T03 / T08 / T04 / S02)
  bulwark: { ref: 'T05', desc: b => (b.effects.some(e => e.kind === 'barrier') ? 'โล่พลังของท่านี้หนาขึ้นมาก' : 'ได้โล่พลังให้ตัวเองทุกครั้งที่ใช้'),
    apply: d => { const b = d.effects.find((e): e is Extract<Effect, { kind: 'barrier' }> => e.kind === 'barrier'); if (b) b.pctMaxHp = r3(b.pctMaxHp * 1.2); else d.effects.push({ kind: 'barrier', pctMaxHp: 0.04, ofCaster: true, to: 'self' }); fx(d, { size: 1.4 }); } },
  mirror: { ref: 'T08', desc: 'ตัวเองสะท้อนดาเมจที่โดนกลับไปหาผู้ตี (ไม่เกิน 10% HP ต่อครั้ง)',
    apply: d => { boon(d, 'reflect', 0.2, 2, 'self'); fx(d, { tint: 0xc8ecff }); } },
  riposte: { ref: 'T03', desc: 'เข้าท่าตั้งรับ: ใครตีตัวเอง โดนฟันสวนกลับทันที (วิละครั้ง)',
    apply: d => { boon(d, 'riposte', 0.3, 3, 'self'); fx(d, { tint: 0xffb040 }); } },
  regen: { ref: 'H08', desc: 'ฟื้น HP ตัวเองทุกวินาทีระยะหนึ่ง',
    apply: d => { boon(d, 'regen', 0.0065, 3, 'self'); fx(d, { cast: 'bless', tint: 0x80ff90 }); } },
  fortress: { ref: 'T12', desc: b => (b.effects.some(e => e.kind === 'barrier') ? 'โล่พลังของท่าไม้ตายหนาขึ้นมาก' : 'ทั้งทีมได้โล่พลังจาก HP ของผู้ร่าย'),
    apply: d => { const b = d.effects.find((e): e is Extract<Effect, { kind: 'barrier' }> => e.kind === 'barrier'); if (b) b.pctMaxHp = r3(b.pctMaxHp * 1.3); else d.effects.push({ kind: 'barrier', pctMaxHp: 0.06, ofCaster: true, to: 'ally_all' }); fx(d, { size: 1.35 }); } },
  wardall: { ref: 'S02', desc: b => (b.effects.some(e => e.kind === 'buff' && e.buff === 'ward') ? 'ทั้งทีมได้รับดาเมจลดลงระยะหนึ่ง' : 'เพื่อนที่ท่านี้คุ้มครองได้ม่านกันสถานะผิดปกติ 1 ครั้ง'),
    apply: d => { if (d.effects.some(e => e.kind === 'buff' && e.buff === 'ward')) boon(d, 'guard', 0.15, 3, 'ally_all'); else boon(d, 'ward', 0, 2, d.target.startsWith('ally') ? d.target : 'ally_all', 1); fx(d, { tint: 0xc0a0ff }); } },
  /** a skill that already lays undying (Immortal Knight's vow) gets a second charge on it instead of a
   *  self-only copy, which would add nothing to the caster who already holds one */
  undying: { ref: 'T04', desc: b => (undyingOf(b) ? 'ม่านไม่ล้มของท่านี้กันท่าปิดฉากได้ 2 ครั้ง' : 'ตัวเองไม่ล้มเมื่อโดนท่าปิดฉาก 1 ครั้ง (ค้าง HP 1)'),
    apply: d => { const ud = undyingOf(d); if (ud) ud.charges = (ud.charges ?? 1) + 1; else boon(d, 'undying', 0, 3, 'self', 1); d.effects.push({ kind: 'barrier', pctMaxHp: 0.03, ofCaster: true, to: 'self' }); fx(d, { tint: 0xff3a50 }); } },
  thorns: { ref: 'T08', desc: 'ทั้งทีมสะท้อนดาเมจที่โดนกลับไปหาผู้ตี และตัวเองได้โล่พลังเล็กน้อย',
    apply: d => { boon(d, 'reflect', 0.06, 3, 'ally_all'); d.effects.push({ kind: 'barrier', pctMaxHp: 0.05, ofCaster: true, to: 'self' }); fx(d, { tint: 0xc8ecff }); } },
  // ---------------- Support (S01 / S02 / S12 / S04 / S05 / S06)
  overflow: { ref: 'S01', desc: b => (b.effects.some(e => e.kind === 'heal' || e.kind === 'barrier') ? 'ฮีลและโล่พลังของท่านี้แรงขึ้น' : 'ฮีลเพื่อนที่ HP น้อยสุดด้วยทุกครั้งที่ใช้'),
    apply: d => { let any = false; for (const e of d.effects) { if (e.kind === 'heal') { e.coef = r3(e.coef * 1.12); any = true; } if (e.kind === 'barrier') { e.pctMaxHp = r3(e.pctMaxHp * 1.12); any = true; } }
      if (!any) d.effects.push({ kind: 'heal', coef: 0.8, to: 'ally_lowest' }); fx(d, { size: 1.35 }); } },
  purify: { ref: 'S02', desc: 'ล้างสถานะผิดปกติให้ทั้งทีม และให้ม่านกันสถานะผิดปกติแก่เพื่อนที่ HP น้อยสุด',
    apply: d => { d.effects.push({ kind: 'cleanse', count: 1, to: 'ally_all' }); boon(d, 'ward', 0, 1, 'ally_lowest', 1); fx(d, { tint: 0xa0f0ff }); } },
  tempo: { ref: 'S12', desc: 'เร่งคูลดาวน์สกิลของทั้งทีม',
    apply: d => { d.effects.push({ kind: 'haste', sec: 0.4, to: 'ally_all' }); fx(d, { tint: 0x80d0ff }); } },
  battery: { ref: 'S04', desc: 'ส่งพลังท่าไม้ตายให้เพื่อนทั้งทีม',
    apply: d => { d.effects.push({ kind: 'energy', amount: 4, to: 'ally_all' }); fx(d, { tint: 0xffe060 }); } },
  regenfield: { ref: 'S05', desc: 'ทั้งทีมฟื้น HP ทุกวินาทีระยะหนึ่ง',
    apply: d => { boon(d, 'regen', 0.006, 3, 'ally_all'); fx(d, { tint: 0x80ff90 }); } },
  aegis: { ref: 'S01', desc: 'ทั้งทีมได้โล่พลังจาก HP ของผู้ร่าย',
    apply: d => { d.effects.push({ kind: 'barrier', pctMaxHp: 0.035, ofCaster: true, to: 'ally_all' }); fx(d, { tint: 0x7ff3ff }); } },
  warcry: { ref: 'S06', desc: 'ปลุกใจ: ทั้งทีมพลังโจมตีเพิ่มขึ้นระยะหนึ่ง',
    apply: d => { boon(d, 'atk', 0.05, 3, 'ally_all'); fx(d, { tint: 0xff8050 }); } },
  sanctum: { ref: 'S13', desc: 'ทั้งทีมได้รับดาเมจลดลงระยะหนึ่ง',
    apply: d => { boon(d, 'guard', 0.06, 3, 'ally_all'); fx(d, { tint: 0xfff0c0 }); } },
  // ---------------- Control (C02 / C04 / C05 / P05 break / C09-blind / curse / doom / C07)
  bindtight: { ref: 'C11', desc: 'พันธนาการแน่นขึ้น: สถานะชะลอนานขึ้นและทำให้เสียหลัก (บอส: เกจเบรกเพิ่ม)',
    apply: d => { const st = d.effects.filter((e): e is Extract<Effect, { kind: 'status' }> => e.kind === 'status' && ['slow', 'weaken', 'stun'].includes(e.status));
      if (st.length) for (const e of st) e.turns = r3(e.turns + 0.5); else addStatus(d, 'slow', 1.5);
      const sg = d.effects.find((e): e is Extract<Effect, { kind: 'stagger' }> => e.kind === 'stagger');
      if (sg) sg.brk += 5; else d.effects.push({ kind: 'stagger', sec: 0.3, brk: 6 }); fx(d, { hit: 'bind', size: 1.3 }); } },
  seal: { ref: 'C04', desc: 'ผนึกเวท: เป้าใช้สกิลไม่ได้ ท่าที่ง้างอยู่หลุด (บอส: ท่าถัดไปช้าลงและเกจเบรกเพิ่ม)',
    apply: d => { addStatus(d, 'silence', 1); scaleDmg(d, 1.1); fx(d, { hit: 'bind', tint: 0xc080ff }); } },
  gather: { ref: 'C05', desc: b => (b.effects.some(e => e.kind === 'pull') ? 'กวาดรวบ: เกี่ยวลากศัตรูมาได้อีก 1 ตัว พร้อมสถานะทั้งหมด แรงต่อเป้าลดลง' : 'กวาดรวบ: โดนเป้าหลักและศัตรูใกล้ๆ เพิ่ม พร้อมสถานะทั้งหมด แรงต่อเป้าลดลง'),
    apply: d => {
      // a hook drags only one more foe (pulling a whole cone into the front line outweighs any pair), and a boss
      // caught in the sweep jars less than one hooked on purpose (catching the boss every cast outweighed any pair)
      if (d.effects.some(e => e.kind === 'pull') && !d.target.startsWith('enemy_all')) {
        d.target = 'enemy_line2'; d.anyRange = undefined; scaleDmg(d, 0.5);
        for (const e of d.effects) if (e.kind === 'pull') e.brk = 12;
      }
      else scaleDmg(d, widen(d, 0.6, 0.6, 0.55));
      fx(d, { size: 1.2 });
    } },
  blind: { ref: 'C2-27', desc: 'สาดฝุ่น: เป้าตาพร่า โจมตีพลาด 1 ใน 3',
    // short on a front-line skill, where it lands on the boss; long on a back-line hook, where it lands on an escort
    apply: d => { addStatus(d, 'blind', d.target === 'enemy_back' ? 3 : 0.6); scaleDmg(d, 1.15); fx(d, { tint: 0xe0d080 }); } },
  crush: { ref: 'P05', desc: 'กระแทกหนัก: ทำให้เสียหลักนานขึ้น (บอส: เกจเบรกเพิ่มมาก)',
    apply: d => { const sg = d.effects.find((e): e is Extract<Effect, { kind: 'stagger' }> => e.kind === 'stagger'); if (sg) { sg.brk += 10; sg.sec = r3(sg.sec + 0.1); } else d.effects.push({ kind: 'stagger', sec: 0.4, brk: 18 });
      // a heavy blow lands as an impact burst on a binding skill, so it never looks like a tighter bind (bindtight,
      // its Lv3 pair on the Sand Knight); ultimates keep their own hit
      fx(d, !d.ultimate && d.kit?.hit === 'bind' ? { size: 1.3, hit: 'burst' } : { size: 1.3 }); } },
  curse: { ref: 'C2-28', desc: 'คำสาป: เป้ารับฮีลลดลงและโดนแรงขึ้น',
    apply: d => { addStatus(d, 'curse', 0.5); fx(d, { hit: 'bind', tint: 0x9050d0 }); } },
  doom: { ref: 'C2-33', desc: 'ฝังตราหายนะ: อีกครู่หนึ่งระเบิดดาเมจก้อนใหญ่ใส่เป้า',
    apply: d => { d.effects.push({ kind: 'status', status: 'doom', turns: 2, coef: 0.35 }); fx(d, { tint: 0xffb030 }); } },
  terror: { ref: 'C07', desc: 'หวาดกลัว: เป้าใช้สกิลไม่ได้และตีเบาลง (บอส: ท่าถัดไปช้าลงและเกจเบรกเพิ่ม)',
    apply: d => { addStatus(d, 'fear', 1); scaleDmg(d, 1.1); fx(d, { tint: 0x7050c0 }); } },
  // ---------------- Summon (M04 / M05 / M06 / M03) and Hybrid (H02 / H04 / H01). The Hybrid tree is Divine Knight's
  // (K040; its Lv3 skill node swaps leech | stance for two self boons, see TREE_NODES), leech also serves Black Knight;
  // the Summon tree serves the summoner family (the six knights whose skill calls a minion; see TREE_NODES for the
  // summoners whose skill does something else)
  brute: { ref: 'M04', desc: 'ลูกสมุนตัวใหญ่ขึ้น HP มากขึ้น',
    apply: d => { for (const e of d.effects) if (e.kind === 'summon') e.hpPct = r3(e.hpPct * 1.35); fx(d, { size: 1.3 }); } },
  fang: { ref: 'M05', desc: 'ลูกสมุนดุขึ้น พลังโจมตีมากขึ้น',
    apply: d => { for (const e of d.effects) if (e.kind === 'summon') e.atkPct = r3(e.atkPct * 1.35); fx(d, { tint: 0xff7060 }); } },
  linger: { ref: 'M06', desc: 'ลูกสมุนอยู่ได้นานขึ้น',
    apply: d => { for (const e of d.effects) if (e.kind === 'summon') e.sec += 6; fx(d, { tint: 0x80ffd0 }); } },
  leech: { ref: 'H02', desc: 'ดูดเลือดจากดาเมจที่ทำ',
    apply: d => { for (const e of dmgs(d)) e.drain = r3((e.drain ?? 0) + 0.3); fx(d, { tint: 0xff4060 }); } },
  stance: { ref: 'H04', desc: 'ได้โล่พลังให้ตัวเองทุกครั้งที่ใช้',
    apply: d => { d.effects.push({ kind: 'barrier', pctMaxHp: 0.08, ofCaster: true, to: 'self' }); fx(d, { size: 1.2 }); } },
};

/** which branch pair each node offers, per role archetype: [branch A, branch B] */
export type TreeNodes = Record<'s3' | 's5' | 'u3' | 'u5', [string, string]>;
export const ROLE_TREE: Record<Role, TreeNodes> = {
  DPS: { s3: ['pierce', 'spread'], s5: ['blood', 'exploit'], u3: ['execute', 'breaker'], u5: ['echo', 'shock'] },
  Tank: { s3: ['bulwark', 'mirror'], s5: ['riposte', 'regen'], u3: ['fortress', 'wardall'], u5: ['undying', 'thorns'] },
  Support: { s3: ['overflow', 'purify'], s5: ['tempo', 'battery'], u3: ['regenfield', 'aegis'], u5: ['warcry', 'sanctum'] },
  Control: { s3: ['bindtight', 'seal'], s5: ['gather', 'blind'], u3: ['crush', 'curse'], u5: ['doom', 'terror'] },
  Summon: { s3: ['brute', 'fang'], s5: ['linger', 'aegis'], u3: ['brute', 'fang'], u5: ['regenfield', 'warcry'] },
  Hybrid: { s3: ['leech', 'stance'], s5: ['tempo', 'battery'], u3: ['execute', 'breaker'], u5: ['warcry', 'sanctum'] },
};
/** knights whose kit plays another archetype than their role tag (Mirror Knight: a Control tag on a pure self-guard kit) */
const TREE_ROLE: Record<string, Role> = { K018: 'Tank' };
/** per-knight node pairs where the archetype's pair does not fit the kit. Tower Knight's skill guards the team
 *  from range only and nothing guards the knight itself, so a self-barrier (bulwark) outweighs a self-reflect
 *  (mirror) by far: its Lv3 node offers the two self-sustain branches and Lv5 the two strike-back ones */
export const TREE_NODES: Record<string, Partial<TreeNodes>> = {
  K017: { s3: ['bulwark', 'regen'], s5: ['riposte', 'mirror'] },
  /** Gun Knight: its rune shot is a spell, so pierce (armour only) did nothing -> a twin shot instead (seal was
   *  tried: silencing the floor-10 boss's spore shaman outweighed the burning wound by 40+ points) */
  K026: { s3: ['echo', 'spread'] },
  // ---- holy / dark / elemental: every swap below replaces a branch that would do nothing for the kit (pierce
  // only cuts armour, so a spell ignores it; spread cannot widen a skill that already hits everyone; a second
  // doom mark lighter than the skill's own changes nothing) or would only top up what the skill already does
  // (silence on a sealing skill, execute on an executioner, regen / atk / blind / barrier the skill already lays)
  /** Templar: the skill already seals (silence) -> its Lv3 B breaks armour instead */
  K033: { s3: ['bindtight', 'breaker'] },
  /** Dawn Knight / Saint Knight / Nature Knight: the ultimate already lays team regen -> a team ward in its place */
  K034: { u3: ['wardall', 'aegis'] },
  K039: { u3: ['wardall', 'aegis'] },
  K057: { u3: ['wardall', 'aegis'] },
  /** Radiant Knight: a spell (pierce does nothing to resist) -> dazzling light */
  K035: { s3: ['blind', 'spread'] },
  /** Oracle Knight: the ultimate already raises the team's attack -> foreseen blows bounce back */
  K037: { u5: ['thorns', 'sanctum'] },
  /** Seraph Knight: a heal with nothing against ailments, so the team cleanse (purify) outweighed a 12% bigger heal
   *  by 14+ points against the poisoning floor-10 boss: its Lv3 skill node offers two answers to ailments (cure or
   *  ward); the ultimate already shields the team -> damage cut instead of a second barrier, thorns at Lv5 */
  K038: { s3: ['purify', 'wardall'], u3: ['regenfield', 'sanctum'], u5: ['warcry', 'thorns'] },
  /** Tide Knight: the same pair as Seraph Knight's for a heal-all with no cleanse */
  K053: { s3: ['purify', 'wardall'] },
  /** Divine Knight (Hybrid): its skill deals no damage (leech) and already shields itself (stance) */
  K040: { s3: ['mirror', 'regen'] },
  /** Black Knight / Executioner: the ultimate already executes */
  K041: { u3: ['leech', 'breaker'] },
  K050: { u3: ['pierce', 'breaker'] },
  /** Blood Knight: the skill already pays HP for rage -> a twin cut */
  K044: { s5: ['echo', 'exploit'] },
  /** Doom Knight: the ultimate already lays a heavier doom mark (doom does nothing); crush and terror on a curse
   *  that reaches every foe pushed the Lv5 team speed-up past +20% at floor 40 -> blind | curse, breaker | bindtight */
  K045: { u3: ['blind', 'curse'], u5: ['breaker', 'bindtight'] },
  /** Abyss Knight: a spell that already hits everyone (pierce and spread both do nothing); terror instead of a
   *  second shock so the two nodes differ */
  K046: { s3: ['curse', 'shock'], u5: ['echo', 'terror'] },
  /** Fallen Knight: the skill already cleanses the team, the ultimate already raises attack */
  K048: { s3: ['overflow', 'sanctum'], u5: ['undying', 'wardall'] },
  /** Flame Knight: the skill already burns -> the flame sweeps wider instead */
  K051: { s3: ['pierce', 'gather'] },
  /** Thunder Knight: a spell (pierce does nothing) -> a twin bolt (seal or blind on top of the bolt's own 40 break
   *  broke the floor-40 boss in two casts instead of three: +12 points, +28% team speed) */
  K055: { s3: ['echo', 'spread'] },
  /** Frost Knight: silence on its frost bind left the floor-40 fight no faster than no pick (+2% vs +14% for every
   *  other branch) -> blind at Lv3, exploit at Lv5; a breaker in place of terror's second hold on the boss */
  K052: { s3: ['bindtight', 'blind'], s5: ['gather', 'exploit'], u5: ['doom', 'breaker'] },
  /** Magma Knight: the ultimate already burns everyone -> molten rock cuts armour */
  K058: { u5: ['echo', 'pierce'] },
  /** Sand Knight: the skill already blinds (blind at Lv5 -> exploit). Its sand cone hits the boss and its escort
   *  every cast, so seal held the boss back every cast (and doom fell 25 win points behind a break pick on the
   *  floor-10 boss) -> two break picks at Lv3: a tighter bind | a heavier crush */
  K060: { s3: ['bindtight', 'crush'], s5: ['gather', 'exploit'] },
  // ---- the other twelve families (K061-K180): the same rules, measured with `npm run audit-tree -- --from K061 --raw`
  // (a role-table branch that does nothing on the knight's skill, or only tops up what it already does, is replaced;
  // the replacement comes from the node's own budget tier where it can: a spell's pierce becomes a twin cast like
  // Gun / Thunder Knight's, a second execute becomes pierce like Executioner's, a second team boon becomes the one
  // Seraph / Dawn / Oracle Knight got)
  /** spells (pierce cuts armour only) -> a twin cast */
  K061: { s3: ['echo', 'spread'] },
  K087: { s3: ['echo', 'spread'] },
  K102: { s3: ['echo', 'spread'] },
  K105: { s3: ['echo', 'spread'] },
  K138: { s3: ['echo', 'spread'] },
  K155: { s3: ['echo', 'spread'] },
  /** Arcane Knight: a spell that already hits everyone (Abyss Knight's pair); the meteor already burns everyone */
  K064: { s3: ['curse', 'shock'], u5: ['echo', 'terror'] },
  /** Alchemist Knight: a spell that already exploits ailments; the flask storm already poisons and burns everyone */
  K165: { s3: ['echo', 'spread'], s5: ['blood', 'curse'], u5: ['echo', 'blind'] },
  /** Mana Knight: the skill already pours energy, the ultimate already shields the team (Seraph Knight's ultimate pair) */
  K063: { s5: ['tempo', 'wardall'], u3: ['regenfield', 'sanctum'], u5: ['warcry', 'thorns'] },
  /** Chrono Knight: the skill already hastes the team */
  K066: { s5: ['wardall', 'battery'] },
  /** Eldritch Knight: the ultimate already curses everyone */
  K065: { u3: ['crush', 'breaker'] },
  /** ultimates that already raise the team's attack -> foreseen blows bounce back (Oracle Knight) */
  K070: { u5: ['thorns', 'sanctum'] },
  K077: { u5: ['thorns', 'sanctum'] },
  K090: { u5: ['thorns', 'sanctum'] },
  K134: { u5: ['thorns', 'sanctum'] },
  /** Commander Knight: the ultimate is a team order with no damage (execute does nothing, breaker would sunder the
   *  team it buffs) -> the support ultimate pairs; it already raises attack -> thorns */
  K161: { u3: ['regenfield', 'aegis'], u5: ['thorns', 'sanctum'] },
  /** Bard Knight: the skill already hastes and pours energy; the ultimate already raises attack */
  K168: { s5: ['warcry', 'wardall'], u5: ['thorns', 'sanctum'] },
  /** skills that already silence -> breaker (Templar) */
  K074: { s3: ['bindtight', 'breaker'] },
  K172: { s3: ['bindtight', 'breaker'] },
  /** ultimates that already execute -> pierce (Executioner) */
  K078: { u3: ['pierce', 'breaker'] },
  K124: { u3: ['pierce', 'breaker'] },
  K132: { u3: ['pierce', 'breaker'] },
  K176: { u3: ['pierce', 'breaker'] },
  /** Godslayer: the ultimate already executes and sunders -> pierce | leech (Black Knight's leech) */
  K177: { u3: ['pierce', 'leech'] },
  /** Plasma Knight: the lance already sunders */
  K145: { u3: ['execute', 'pierce'] },
  /** skills that already blind -> exploit (Sand Knight) */
  K080: { s5: ['gather', 'exploit'] },
  K156: { s5: ['gather', 'exploit'] },
  /** ultimates that already burn everyone -> molten armour cut (Magma Knight) */
  K081: { u5: ['echo', 'pierce'] },
  /** Inferno Dragon / Steam Knight: the skill already burns its one target -> the flame sweeps wider (Flame Knight);
   *  Inferno's ultimate already burns its target too */
  K084: { s3: ['pierce', 'gather'], u5: ['echo', 'pierce'] },
  K142: { s3: ['pierce', 'gather'] },
  /** Lion Knight: the ultimate already shields the team and raises attack */
  K091: { u3: ['regenfield', 'sanctum'], u5: ['wardall', 'thorns'] },
  /** Phoenix Knight: the ultimate already lays team regen (Dawn Knight) */
  K099: { u3: ['wardall', 'aegis'] },
  /** skills that already pay HP for rage -> a twin cut (Blood Knight) */
  K104: { s5: ['echo', 'exploit'] },
  K140: { s5: ['echo', 'exploit'] },
  /** Warlord Knight: the axe already rages and exploits -> a twin cut | a drinking cut */
  K163: { s5: ['echo', 'leech'] },
  /** ultimates that already frighten -> a breaker in place of a second fear (Frost Knight) */
  K107: { u5: ['doom', 'breaker'] },
  K125: { u5: ['doom', 'breaker'] },
  K133: { u5: ['doom', 'breaker'] },
  /** Apocalypse Knight: the bell already lays a heavier doom and frightens (Doom Knight's Lv5 pair) */
  K174: { u5: ['breaker', 'bindtight'] },
  /** summoners whose skill is a call with no blow (every damage branch did nothing, blood only cost HP) -> the
   *  summon tree on that skill; the ultimate keeps the damage tree */
  K113: { s3: ['brute', 'fang'], s5: ['linger', 'aegis'] },
  K117: { s3: ['brute', 'fang'], s5: ['linger', 'aegis'] },
  /** Necromancer Knight: the ultimate calls a legend, not a minion (brute / fang do nothing) -> curse | breaker */
  K114: { u3: ['curse', 'breaker'] },
  /** Legion Knight: the ultimate already raises attack and cuts damage for the team */
  K119: { u5: ['regenfield', 'aegis'] },
  /** ultimates that already shield the team -> damage cut, thorns at Lv5 (Seraph Knight) */
  K120: { u3: ['regenfield', 'sanctum'], u5: ['warcry', 'thorns'] },
  K123: { u3: ['regenfield', 'sanctum'], u5: ['warcry', 'thorns'] },
  K173: { u3: ['regenfield', 'sanctum'], u5: ['warcry', 'thorns'] },
  /** skills that already cleanse -> a ward instead of a second cleanse */
  K129: { s3: ['overflow', 'wardall'] },
  K152: { s3: ['overflow', 'wardall'] },
  /** Lotus / Medic / Nano Knight: the skill already cleanses (Lotus, Medic) and the ultimate already lays team regen
   *  (and a barrier: Nano) -> ward and damage cut, thorns at Lv5 */
  K139: { s3: ['overflow', 'sanctum'], u3: ['wardall', 'aegis'], u5: ['warcry', 'thorns'] },
  K166: { s3: ['overflow', 'wardall'], u3: ['sanctum', 'aegis'], u5: ['warcry', 'thorns'] },
  K148: { u3: ['wardall', 'sanctum'], u5: ['warcry', 'thorns'] },
  /** Eternal / Infinity Knight: the skill already hastes the team */
  K160: { s5: ['wardall', 'battery'] },
  K179: { s5: ['wardall', 'battery'] },
  /** hybrids whose skill already shields the caster (stance) -> a self reflect (Divine Knight's pair) */
  K130: { s3: ['leech', 'mirror'] },
  K147: { s3: ['leech', 'mirror'] },
  K154: { s3: ['leech', 'mirror'] },
  K178: { s3: ['leech', 'mirror'] },
  /** Steel / Solar Knight: the skill already reflects -> the two self-sustain branches at Lv3 (Tower Knight) and a
   *  team damage cut beside riposte at Lv5 */
  K141: { s3: ['bulwark', 'regen'], s5: ['riposte', 'sanctum'] },
  K151: { s3: ['bulwark', 'regen'], s5: ['riposte', 'sanctum'] },
  /** Primordial Knight: the skill already regenerates */
  K175: { s5: ['riposte', 'sanctum'] },
};

/** Thai branch names per knight: s3 A|B, s5 A|B, u3 A|B, u5 A|B */
export const TREE_NAMES: Record<string, string> = {
  // martial
  K001: 'ฟันทะลวงใจ|ฟันเปิดแผล|ดาบเดิมพันเลือด|ฟันซ้ำแผลเก่า|คำสาบานปลิดชีพ|คำสาบานทลายเกราะ|สองคำสาบาน|คำสาบานเพลิง',
  K002: 'ฟาดทะลวงเกราะ|กวาดทั้งลาน|ดาบใหญ่กระหายเลือด|บดซ้ำจุดอ่อน|ไททันปลิดชีพ|ไททันทลายเกราะ|ฟันไททันสองจังหวะ|แผ่นดินแยก',
  K004: 'คู่ดาบทะลวง|ดาบคู่กรีดแผล|ดาบคู่เลือดเดือด|ไล่เชือดบาดแผล|พายุปลิดชีพ|พายุฉีกเกราะ|พายุสองระลอก|พายุเพลิงคมดาบ',
  K005: 'ทวนปลุกใจเต็มเปี่ยม|ทวนชำระใจ|จังหวะบุก|ส่งไฟศึก|ธงแห่งการเยียวยา|ธงโล่หลวง|เสียงแตรรบ|ธงคุ้มภัย',
  K006: 'ง้าวตรึงขา|ง้าวปิดปาก|ง้าวกวาดรวบ|ง้าวสาดฝุ่น|เคียวกระแทก|เคียวต้องสาป|เคียวหมายชีวิต|เคียวสยอง',
  K007: 'ผ่าทะลวงเกราะ|ขวานผ่าเลือด|ขวานเลือดคลั่ง|ผ่าตามรอยร้าว|ขวานประหาร|ขวานทลายปราการ|สายฟ้าสองคม|ขวานเพลิงผลาญ',
  K008: 'ค้อนปราการ|ค้อนสะท้อนแรง|ค้อนตอบโต้|ลมหายใจช่างเหล็ก|ปฐพีกำแพงเหล็ก|ปฐพีผนึกภัย|ปฐพีไม่ล้ม|ปฐพีหนามเหล็ก',
  K009: 'ตะบองทะลวงเกราะ|โซ่หมุนทั้งลาน|โซ่เลือด|หวดซ้ำแผล|อุกกาบาตปลิดชีพ|อุกกาบาตบดเกราะ|อุกกาบาตคู่|อุกกาบาตเพลิง',
  K010: 'หมัดทะลวง|หมัดเพลิงกรีด|หมัดเลือดเดือด|หมัดจู่จุดอ่อน|พันหมัดปลิดชีพ|พันหมัดทลายเกราะ|หมื่นหมัด|หมัดเพลิง',
  // guardian
  K003: 'โล่หนาสองชั้น|โล่กระจกเงา|โล่สวนกลับ|ใจเหล็กฟื้นกาย|ปราการเหล็กหนา|ปราการกันคำสาป|ปราการไม่มีวันล้ม|ปราการหนามเหล็ก',
  K011: 'คำสาบานหนักแน่น|คำสาบานสะท้อนภัย|คำสาบานตอบแทน|คำสาบานฟื้นกาย|ปราการคำสัตย์|ม่านคำสัตย์|คำสัตย์ไม่มีวันล้ม|คำสัตย์หนามแหลม',
  K012: 'ป้อมหนาขึ้น|ป้อมกระจก|ป้อมยิงสวน|ป้อมซ่อมตัว|ป้อมปราการเหล็ก|ป้อมผนึกภัย|ป้อมไม่แตก|ป้อมหนาม',
  K013: 'ขวานเหล็กทะลวง|ขวานเหล็กเปิดแผล|เหล็กเดิมพันเลือด|เหล็กซ้ำรอยร้าว|พายุเหล็กปลิดชีพ|พายุเหล็กฉีกเกราะ|พายุเหล็กสองระลอก|พายุเหล็กคลุมลาน',
  K014: 'ยามตรึงทาง|ยามสั่งเงียบ|ยามล้อมจับ|ยามส่องไฟ|หยุด! แล้วล้ม|หยุด! ด้วยคำสาป|หยุด! ตราประหาร|หยุด! ด้วยความกลัว',
  K015: 'กำแพงหนาสองชั้น|กำแพงชำระ|กำแพงเร่งทัพ|กำแพงส่งพลัง|มหากำแพงเยียวยา|มหากำแพงโล่ซ้อน|มหากำแพงปลุกใจ|มหากำแพงคุ้มภัย',
  K016: 'อารักขาเต็มกำลัง|อารักขาชำระมลทิน|อารักขาเร่งทัพ|อารักขาส่งพลัง|โองการฟื้นฟู|โองการโล่หลวง|โองการออกศึก|โองการคุ้มภัย',
  K017: 'หอคอยหนาขึ้น|หอคอยซ่อมแซม|หอคอยยิงสวน|หอคอยกระจก|กำแพงเมืองเหล็ก|กำแพงเมืองผนึกภัย|หอคอยไม่ล่ม|หอคอยหนาม',
  K018: 'กระจกหนาสองชั้น|กระจกคมเงา|กระจกตอบโต้|กระจกประสาน|ห้องกระจกปราการ|ห้องกระจกผนึกภัย|เงาไม่แตกสลาย|ห้องกระจกหนาม',
  K019: 'โดมหนาสองชั้น|โดมชำระ|โดมเร่งจังหวะ|โดมส่งพลัง|วิหารเยียวยา|วิหารโล่ซ้อน|วิหารปลุกใจ|วิหารคุ้มภัย',
  K020: 'ยืนหยัดหนาแน่น|ยืนหยัดสะท้อน|ยืนหยัดสวนกลับ|ยืนหยัดฟื้นกาย|ปฏิญาณปราการ|ปฏิญาณผนึกภัย|อมตะสองชีวิต|ปฏิญาณหนาม',
  // ranged
  K021: 'ศรทะลวงเกราะ|ศรแยกสาม|ศรเลือด|ศรเจาะแผล|ห่าธนูปลิดชีพ|ห่าธนูเจาะเกราะ|ห่าธนูสองระลอก|ห่าธนูเพลิง',
  K022: 'ลูกดอกทะลวงเกราะ|ลูกดอกเพลิง|ลูกดอกเลือด|ลูกดอกซ้ำจุดอ่อน|ระดมยิงปลิดชีพ|ระดมยิงเจาะเกราะ|ระดมยิงสองชุด|ระดมยิงเพลิง',
  K023: 'ยิงไกลทะลวงเกราะ|ศรไฟไกล|ศรยาวเดิมพัน|ศรยาวซ้ำแผล|ศรทะลุฟ้าปลิดชีพ|ศรทะลุฟ้าเจาะเกราะ|ศรทะลุฟ้าคู่|ศรฟ้าเพลิง',
  K024: 'ทวนทะลวง|ทวนเพลิง|ทวนเลือด|ทวนซ้ำแผล|ฝนทวนปลิดชีพ|ฝนทวนเจาะเกราะ|ฝนทวนสองระลอก|ฝนทวนเพลิง',
  K025: 'ยิงทลายทะลวงเกราะ|ยิงทลายกระจาย|ศรยักษ์เดิมพัน|ศรยักษ์ซ้ำรอย|ลูกศรประหาร|ลูกศรทลายเกราะ|ลูกศรยักษ์คู่|ลูกศรกระจายแนว',
  K026: 'กระสุนรูนสองนัด|กระสุนเพลิง|กระสุนเลือด|กระสุนซ้ำจุดอ่อน|กระสุนประหาร|กระสุนเจาะเกราะ|กระสุนคู่|กระสุนระเบิดเพลิง',
  K027: 'ป้อมปืนหนา|ป้อมปืนสะท้อน|ปืนใหญ่ยิงสวน|ปืนใหญ่ซ่อมตัว|ปืนใหญ่ปราการ|ปืนใหญ่ผนึกภัย|ปืนใหญ่ไม่ล้ม|ปืนใหญ่หนามเหล็ก',
  K028: 'ศรเวทล้นเปี่ยม|ศรเวทชำระ|ศรเวทเร่งจังหวะ|ศรเวทส่งพลัง|ห่าศรเยียวยา|ห่าศรโล่ปริซึม|ห่าศรปลุกใจ|ห่าศรคุ้มภัย',
  K029: 'โซ่รัดแน่น|โซ่ปิดปาก|โซ่กวาดรวบ|โซ่สาดฝุ่น|โซ่กระแทก|โซ่ต้องสาป|โซ่หมายชีวิต|โซ่สยอง',
  K030: 'ศรวิญญาณทะลวง|ศรวิญญาณกัดกร่อน|ศรวิญญาณเลือด|ศรวิญญาณซ้ำแผล|ห่าศรภูตปลิดชีพ|ห่าศรภูตเจาะเกราะ|ห่าศรภูตสองระลอก|ห่าศรภูตเพลิง',
  // holy
  K031: 'แสงเยียวยาล้นเปี่ยม|แสงชำระมลทิน|คำภาวนาเร่งจังหวะ|คำภาวนาส่งพลัง|พรศักดิ์สิทธิ์ฟื้นฟู|โล่แสงศักดิ์สิทธิ์|แสงศรัทธาปลุกใจ|วิหารแสงคุ้มภัย',
  K032: 'ดาบครูเสดทะลวงเกราะ|ดาบครูเสดเผาแผล|ดาบพลีโลหิต|ฟันซ้ำบาปเก่า|สงครามศักดิ์สิทธิ์ปลิดชีพ|สงครามศักดิ์สิทธิ์ทลายเกราะ|ครูเสดสองระลอก|เพลิงศักดิ์สิทธิ์คลุมลาน',
  K033: 'ตราผนึกรัดแน่น|ตราผนึกทลายเกราะ|ผนึกกวาดรวบ|ผนึกแสงจ้า|ตราศักดิ์สิทธิ์กระแทก|ตราทัณฑ์สวรรค์|ตราพิพากษาหน่วงเวลา|ตราผนึกสยองขวัญ',
  K034: 'อรุณเยียวยาล้นเปี่ยม|แสงอรุณชำระ|อรุณเร่งจังหวะ|อรุณส่งพลัง|ม่านรุ่งอรุณ|โล่ตะวันขึ้น|ตะวันปลุกใจ|อรุณคุ้มภัย',
  K035: 'รัศมีแสงจ้า|ลำแสงแยกแฉก|รัศมีเผาผลาญตน|ลำแสงเจาะจุดอ่อน|รัศมีปลิดชีพ|รัศมีหลอมเกราะ|รัศมีสองระลอก|รัศมีเพลิงสุริยะ',
  K036: 'คำตัดสินทะลวงเกราะ|คำตัดสินเผาแผล|คำพิพากษาแลกเลือด|ลงทัณฑ์ซ้ำบาป|วันพิพากษาปลิดชีพ|วันพิพากษาทลายเกราะ|พิพากษาสองครา|ไฟพิพากษา',
  K037: 'นิมิตเยียวยา|นิมิตชำระ|นิมิตเร่งกาล|นิมิตส่งพลัง|คำทำนายฟื้นฟู|คำทำนายโล่แสง|คำทำนายย้อนภัย|คำทำนายคุ้มภัย',
  K038: 'ขนปีกชำระ|ม่านปีกเซราฟ|ปีกเร่งลม|ปีกส่งพลัง|บทเพลงสวรรค์ฟื้นฟู|ปีกโอบคุ้มภัย|แตรสวรรค์ปลุกใจ|ปีกเซราฟย้อนภัย',
  K039: 'มือนักบุญเยียวยา|น้ำมนต์ชำระ|บทสวดเร่งทัพ|บทสวดส่งพลัง|ม่านนักบุญ|โล่นักบุญ|ปาฏิหาริย์ปลุกใจ|ปาฏิหาริย์คุ้มภัย',
  K040: 'ปฏิญาณกระจกเทพ|ปฏิญาณฟื้นกาย|ปฏิญาณเร่งทัพ|ปฏิญาณส่งพลัง|คำสาบานเทพปลิดชีพ|คำสาบานเทพทลายเกราะ|เทพโองการปลุกใจ|เทพโองการคุ้มภัย',
  // dark
  K041: 'ดาบดำทะลวงเกราะ|ดาบดำกวาดลาน|ดาบดำแลกเลือด|ดาบดำซ้ำแผล|ฟันดำกลืนเลือด|ฟันดำทลายเกราะ|ฟันดำสองระลอก|ความมืดคลุมลาน',
  K042: 'ดาบทมิฬทะลวง|ดาบทมิฬเผาแผล|สัญญาโลหิตทมิฬ|ทมิฬซ้ำจุดอ่อน|ทมิฬปลิดชีพ|ทมิฬทลายเกราะ|ทมิฬสองคม|เพลิงทมิฬ',
  K043: 'ดาบมรณะทะลวง|ดาบมรณะเปิดแผล|มรณะแลกเลือด|มรณะซ้ำแผล|เคียวมรณะปลิดชีพ|เคียวมรณะทลายเกราะ|มรณะสองครา|เพลิงนรกมรณะ',
  K044: 'กรงเล็บโลหิตทะลวง|โลหิตเปิดแผล|โลหิตสองคม|โลหิตซ้ำแผล|ราชันโลหิตปลิดชีพ|ราชันโลหิตทลายเกราะ|ราชันโลหิตสองระลอก|เพลิงโลหิต',
  K045: 'ตราหายนะรัดแน่น|ตราหายนะปิดปาก|หายนะแผ่ลาม|หายนะม่านมืด|วันสิ้นโลกม่านมืด|วันสิ้นโลกต้องสาป|วันสิ้นโลกทลายเกราะ|วันสิ้นโลกตรึงร่าง',
  K046: 'ห้วงลึกต้องสาป|เปลวห้วงลึก|ห้วงลึกกลืนชีวิต|ห้วงลึกกัดแผล|ห้วงลึกปลิดชีพ|ห้วงลึกกัดกร่อนเกราะ|ห้วงลึกสองระลอก|ห้วงลึกสยองขวัญ',
  K047: 'เกราะสยองหนา|เงาสยองสะท้อน|สยองสวนกลับ|เงามืดฟื้นกาย|ปราการสยองหนา|ม่านเงาสยอง|สยองไม่มีวันล้ม|หนามสยอง',
  K048: 'ผู้ร่วงหล่นเยียวยา|ผู้ร่วงหล่นคุ้มภัย|คำสาบานแตกเร่งทัพ|คำสาบานแตกส่งพลัง|ปีกหักฟื้นฟู|โล่ปีกหัก|ร่วงแล้วไม่ล้ม|ม่านคำสาบานใหม่',
  K049: 'คำสาปทะลวงเกราะ|คำสาปเผาแผล|คำสาปกินเลือด|คำสาปซ้ำแผล|คำสาปปลิดชีพ|คำสาปทลายเกราะ|คำสาปสองระลอก|คำสาปลามทั้งลาน',
  K050: 'ขวานประหารทะลวง|ขวานประหารเปิดแผล|เพชฌฆาตกระหายเลือด|เพชฌฆาตจ้องจุดอ่อน|ดาบตัดหัวทะลุเกราะ|ลานประหารทลายเกราะ|ประหารสองครั้ง|ประหารด้วยเพลิง',
  // elemental
  K051: 'เปลวทะลวงเกราะ|วังวนเพลิง|เพลิงเผาตน|เพลิงซ้ำแผลไหม้|ไฟบรรลัยปลิดชีพ|ไฟหลอมเกราะ|ไฟบรรลัยสองระลอก|ทะเลเพลิง',
  K052: 'น้ำแข็งรัดแน่น|หมอกน้ำแข็งพร่าตา|ธารน้ำแข็งกวาดรวบ|น้ำแข็งกัดแผล|ยุคน้ำแข็งกระแทก|ยุคน้ำแข็งต้องสาป|ผลึกน้ำแข็งระเบิด|ความหนาวทลายเกราะ',
  K053: 'คลื่นชำระ|ม่านละอองคลื่น|กระแสเร่ง|กระแสส่งพลัง|ธารฟื้นฟู|โล่คลื่น|คลื่นปลุกใจ|ทะเลคุ้มภัย',
  K054: 'ลมคมทะลวงเกราะ|พายุกวาดลาน|พายุเดิมพันเลือด|ลมกรีดซ้ำแผล|พายุปลิดชีพ|พายุฉีกเกราะ|พายุสองระลอก|พายุเพลิง',
  K055: 'อัสนีสองสาย|อัสนีเผาแผล|อัสนีแลกเลือด|อัสนีซ้ำแผล|ฟ้าผ่าปลิดชีพ|ฟ้าผ่าทลายเกราะ|ฟ้าผ่าสองครา|ฟ้าผ่าไฟลุก',
  K056: 'หินผาหนาขึ้น|หินผาสะท้อน|หินผาสวนกลับ|ผืนดินฟื้นกาย|แผ่นดินปราการ|แผ่นดินผนึกภัย|ขุนเขาไม่ล้ม|หนามหิน',
  K057: 'พฤกษาเยียวยาล้นเปี่ยม|ละอองเกสรชำระ|ใบไม้ผลิเร่ง|รากไม้ส่งพลัง|ม่านเถาวัลย์|โล่เปลือกไม้|ป่าปลุกใจ|ป่าคุ้มภัย',
  K058: 'ลาวาหลอมเกราะ|ลาวาทะลักทั้งลาน|แกนลาวาเดือด|ลาวาซ้ำแผลไหม้|ภูเขาไฟปลิดชีพ|ภูเขาไฟทลายเกราะ|ภูเขาไฟสองระลอก|หินหลอมทะลวงเกราะ',
  K059: 'ผลึกหนาสองชั้น|ผลึกกระจกเงา|ผลึกสวนกลับ|ผลึกซ่อมตัว|ปราการผลึก|ม่านผลึก|ผลึกไม่แตก|หนามผลึก',
  K060: 'ทรายดูดรัดแน่น|ทรายถล่มกระแทก|พายุทรายกวาดรวบ|ทรายกัดแผล|พายุทะเลทรายกระแทก|ทะเลทรายต้องสาป|ทรายดูดหายนะ|พายุทรายสยอง',
  // arcane
  K061: 'ดาบเวทสองจังหวะ|ดาบเวทเผาแผล|ดาบเวทแลกเลือด|ดาบเวทเจาะตรา|พายุอาคมปลิดชีพ|พายุอาคมทลายเกราะ|พายุอาคมสองระลอก|พายุอาคมแผ่กว้าง',
  K062: 'รูนผนึกรัดแน่น|รูนผนึกปิดปาก|รูนกวาดรวบ|รูนแสงพร่า|รูนถล่มกระแทก|รูนถล่มต้องสาป|รูนหายนะ|รูนสยอง',
  K063: 'มานาเยียวยาล้นปรี่|มานาชำระ|มานาเร่งกาล|ม่านมานากันภัย|มานาฟื้นฟูต่อเนื่อง|ม่านมานาลดแรงปะทะ|มานาปลุกใจ|มานาสะท้อนภัย',
  K064: 'อาคมระเบิดต้องสาป|อาคมระเบิดไฟลุก|อาคมแลกโลหิต|อาคมเจาะจุดอ่อน|ดาวตกปลิดชีพ|ดาวตกทลายเกราะ|ดาวตกสองระลอก|ดาวตกสยองขวัญ',
  K065: 'คัมภีร์ต้องห้ามรัดแน่น|คัมภีร์ต้องห้ามปิดปาก|หน้าต้องห้ามกวาดรวบ|หน้าต้องห้ามพร่าตา|ดวงตากระแทกจิต|ดวงตาทลายเกราะ|ดวงตาหายนะ|ดวงตาสยองขวัญ',
  K066: 'กาลเวลาเยียวยาล้น|กาลเวลาชำระ|ม่านกาลเวลา|กาลเวลาส่งพลัง|หยุดเวลาฟื้นฟู|หยุดเวลาโล่ซ้อน|หยุดเวลาปลุกใจ|หยุดเวลาคุ้มภัย',
  K067: 'บ่อโน้มถ่วงหนาแน่น|บ่อโน้มถ่วงสะท้อน|แรงดึงสวนกลับ|แรงโน้มถ่วงฟื้นกาย|เอกฐานปราการ|เอกฐานผนึกภัย|เอกฐานไม่มีวันล้ม|เอกฐานหนามแหลม',
  K068: 'หอกว่างทะลวงลึก|หอกว่างเปิดแผล|หอกว่างแลกเลือด|หอกว่างเจาะจุดอ่อน|ความว่างปลิดชีพ|ความว่างทลายเกราะ|แทงทะลุสองครา|ความว่างแผ่กว้าง',
  K069: 'รอยแยกรัดแน่น|รอยแยกปิดปาก|รอยแยกเกี่ยวคู่|รอยแยกพร่าตา|ฉีกมิติกระแทก|ฉีกมิติต้องสาป|มิติหายนะ|มิติสยองขวัญ',
  K070: 'ด้ายชะตาเยียวยาล้น|ด้ายชะตาชำระ|ด้ายชะตาเร่งกาล|ด้ายชะตาส่งพลัง|ทอชะตาฟื้นฟู|ทอชะตาโล่ซ้อน|ชะตาย้อนภัย|ชะตาคุ้มภัย',
  // assassin
  K071: 'ก้าวเงาทะลวงเกราะ|ก้าวเงาเปิดแผล|ก้าวเงาแลกเลือด|ก้าวเงาซ้ำจุดอ่อน|ประหารเงาปลิดชีพ|ประหารเงาทลายเกราะ|ประหารเงาสองครา|ประหารเงาลามไฟ',
  K072: 'จุดตายทะลวงเกราะ|จุดตายเปิดแผล|จุดตายแลกเลือด|จุดตายซ้ำแผล|ด้ายสังหารปลิดชีพ|ด้ายสังหารทลายเกราะ|ด้ายสังหารสองเส้น|ด้ายสังหารเพลิง',
  K073: 'ร่างภูตโล่หนา|ร่างภูตสะท้อน|ร่างภูตสวนกลับ|ร่างภูตฟื้นกาย|ภูตพุ่งโล่ทั้งทัพ|ภูตพุ่งผนึกภัย|ภูตไม่มีวันดับ|ภูตหนามเงา',
  K074: 'ฟันเงียบตรึงร่าง|ฟันเงียบทลายเกราะ|ฟันเงียบกวาดรวบ|ฟันเงียบพร่าตา|ความเงียบกระแทก|ความเงียบต้องสาป|ความเงียบหายนะ|ความเงียบสยอง',
  K075: 'ราตรีทะลวงเกราะ|ราตรีเปิดแผล|ราตรีแลกเลือด|ราตรีซ้ำจุดอ่อน|คืนไร้จันทร์ปลิดชีพ|คืนไร้จันทร์ทลายเกราะ|คืนไร้จันทร์สองระลอก|คืนไร้จันทร์แผ่กว้าง',
  K076: 'ดาบพิษทะลวงเกราะ|ดาบพิษเปิดแผลไหม้|ดาบพิษแลกเลือด|ดาบพิษกัดแผล|บุปผาพิษปลิดชีพ|บุปผาพิษกัดกร่อนเกราะ|บุปผาพิษสองระลอก|บุปผาพิษบานทั้งลาน',
  K077: 'ลาดตระเวนเยียวยา|ลาดตระเวนชำระ|กาเร่งทัพ|กาส่งพลัง|ฝูงกาฟื้นฟู|ฝูงกาโล่ซ้อน|ฝูงกาจิกสวน|ฝูงกาคุ้มภัย',
  K078: 'เก็บเกี่ยวทะลวงเกราะ|เก็บเกี่ยวทั้งลาน|เก็บเกี่ยวด้วยเลือด|เก็บเกี่ยวจุดอ่อน|เคียวมรณะทะลุเกราะ|เคียวมรณะทลายเกราะ|เคียวมรณะสองรอบ|เคียวมรณะเพลิงผลาญ',
  K079: 'พริบตาทะลวงเกราะ|พริบตาเปิดแผล|พริบตาแลกเลือด|พริบตาซ้ำจุดอ่อน|ก้าวสายฟ้าปลิดชีพ|ก้าวสายฟ้าทลายเกราะ|ก้าวสายฟ้าสองช่วง|ก้าวสายฟ้าแผ่กว้าง',
  K080: 'หมอกหนาตรึงขา|หมอกปิดปาก|หมอกกวาดรวบ|หมอกกัดจุดอ่อน|หมอกกระแทก|หมอกต้องสาป|หมอกหายนะ|หมอกสยองขวัญ',
  // dragon
  K081: 'มังกรร่วงทะลวงเกราะ|มังกรร่วงทั้งลาน|มังกรร่วงแลกเลือด|มังกรร่วงซ้ำแผลไหม้|เพลิงพญานาคปลิดชีพ|เพลิงพญานาคหลอมเกราะ|เพลิงพญานาคสองระลอก|เพลิงพญานาคทะลวงเกราะ',
  K082: 'โฉบทะลวงเกราะ|โฉบเปิดแผล|โฉบแลกเลือด|โฉบซ้ำจุดอ่อน|ฉีกฟ้าปลิดชีพ|ฉีกฟ้าทลายเกราะ|ฉีกฟ้าสองครา|ฉีกฟ้าเพลิง',
  K083: 'หนอนกระดูกตัวโต|หนอนกระดูกเขี้ยวคม|หนอนกระดูกอยู่นาน|หนอนกระดูกโล่ทัพ|มังกรศพร่างยักษ์|มังกรศพเขี้ยวพิษ|พิธีศพฟื้นฟู|พิธีศพปลุกใจ',
  K084: 'นรกเพลิงทะลวงเกราะ|นรกเพลิงกวาดลาน|นรกเพลิงแลกเลือด|นรกเพลิงซ้ำแผลไหม้|เถ้าถ่านปลิดชีพ|เถ้าถ่านทลายเกราะ|เถ้าถ่านสองระลอก|เถ้าถ่านทะลุเกราะ',
  K085: 'ลมเยือกรัดแน่น|ลมเยือกปิดปาก|ลมเยือกกวาดรวบ|ลมเยือกพร่าตา|คุกน้ำแข็งกระแทก|คุกน้ำแข็งต้องสาป|คุกน้ำแข็งหายนะ|คุกน้ำแข็งสยอง',
  K086: 'อัสนีทะลวงเกราะ|อัสนีเผาแผล|อัสนีแลกเลือด|อัสนีซ้ำแผล|หอกพายุปลิดชีพ|หอกพายุทลายเกราะ|หอกพายุสองสาย|หอกพายุแผ่กว้าง',
  K087: 'ลมห้วงลึกสองระลอก|ลมห้วงลึกทั้งลาน|ห้วงลึกแลกเลือด|ห้วงลึกกัดแผล|อเวจีปลิดชีพ|อเวจีทลายเกราะ|อเวจีสองครา|อเวจีไฟนรก',
  K088: 'เกล็ดโบราณหนาขึ้น|เกล็ดโบราณสะท้อน|เกล็ดโบราณสวนกลับ|เกล็ดโบราณฟื้นกาย|ขุนเขาโล่หนา|ขุนเขาผนึกภัย|ขุนเขาไม่มีวันล้ม|ขุนเขาหนามเกล็ด',
  K089: 'พรนภาล้นเปี่ยม|พรนภาชำระ|พรนภาเร่งลม|พรนภาส่งพลัง|ม่านสวรรค์ฟื้นฟู|ม่านสวรรค์โล่ซ้อน|ม่านสวรรค์ปลุกใจ|ม่านสวรรค์คุ้มภัย',
  K090: 'บัญชาดูดโลหิต|บัญชาโล่มังกร|บัญชาเร่งทัพ|บัญชาส่งพลัง|ราชโองการปลิดชีพ|ราชโองการทลายเกราะ|ราชโองการย้อนภัย|ราชโองการคุ้มภัย',
  // beast
  K091: 'คำรามเยียวยา|คำรามชำระ|คำรามเร่งทัพ|คำรามส่งพลัง|ราชาฟื้นฟูฝูง|ราชาลดแรงปะทะ|ราชาผนึกภัย|ราชาหนามแผงคอ',
  K092: 'ฝูงทะลวงเกราะ|ฝูงฉีกแผล|ฝูงแลกเลือด|ฝูงรุมจุดอ่อน|หอนปลิดชีพ|หอนทลายเกราะ|หอนสองระลอก|หอนก้องทั้งลาน',
  K093: 'ตะครุบทะลวงเกราะ|ตะครุบเปิดแผล|ตะครุบแลกเลือด|ตะครุบซ้ำแผล|เขี้ยวพยัคฆ์ปลิดชีพ|เขี้ยวพยัคฆ์ทลายเกราะ|เขี้ยวพยัคฆ์สองคู่|เขี้ยวพยัคฆ์เพลิง',
  K094: 'หนังหมีหนาขึ้น|หนังหมีสะท้อน|หมีตบสวน|หมีจำศีลฟื้นกาย|โทสะหมีปราการ|โทสะหมีผนึกภัย|หมีป่าไม่มีวันล้ม|หมีป่าหนามขน',
  K095: 'กรงเล็บทะลวงเกราะ|กรงเล็บเปิดแผล|ล่าฟ้าแลกเลือด|ล่าฟ้าซ้ำจุดอ่อน|พายุเล็บปลิดชีพ|พายุเล็บทลายเกราะ|พายุเล็บสองระลอก|พายุเล็บเพลิง',
  K096: 'ขดรัดแน่นขึ้น|ขดรัดปิดปาก|ขดรัดกวาดรวบ|ขดรัดพ่นพิษตา|อสรพิษกระแทก|อสรพิษต้องสาป|อสรพิษหายนะ|อสรพิษสยอง',
  K097: 'ใยรัดแน่น|ใยปิดปาก|ใยกวาดรวบ|ใยพ่นพร่าตา|คุกใยกระแทก|คุกใยต้องสาป|คุกใยหายนะ|คุกใยสยอง',
  K098: 'เหล็กในทะลวงลึก|เหล็กในเปิดแผล|เหล็กในแลกเลือด|เหล็กในซ้ำแผลพิษ|แมงป่องปลิดชีพ|แมงป่องทลายเกราะ|แมงป่องต่อยสองครา|แมงป่องพิษแผ่กว้าง',
  K099: 'เถ้าถ่านเยียวยาล้น|เถ้าถ่านชำระ|เถ้าถ่านเร่งปีก|เถ้าถ่านส่งพลัง|เปลวคืนชีพกันภัย|เปลวคืนชีพโล่ทอง|เปลวคืนชีพปลุกใจ|เปลวคืนชีพคุ้มภัย',
  K100: 'เขี้ยวร้อยทะลวงเกราะ|เขี้ยวร้อยเปิดแผล|เขี้ยวร้อยแลกเลือด|เขี้ยวร้อยซ้ำแผล|ไฮดราปลิดชีพ|ไฮดราทลายเกราะ|ไฮดราสองระลอก|ไฮดราคลั่งทั้งลาน',
  // spirit
  K101: 'ม่านภูตหนาขึ้น|ม่านภูตสะท้อน|ภูตผีสวนกลับ|ภูตผีฟื้นกาย|หลอกหลอนโล่ทั้งทัพ|หลอกหลอนผนึกภัย|ภูตไม่มีวันสลาย|หลอกหลอนหนามเย็น',
  K102: 'ดูดวิญญาณสองครา|ดูดวิญญาณเผาแผล|วิญญาณแลกเลือด|วิญญาณกัดจุดอ่อน|เก็บวิญญาณปลิดชีพ|เก็บวิญญาณทลายเกราะ|เก็บวิญญาณสองระลอก|เก็บวิญญาณไฟผี',
  K103: 'เกราะกระดูกหนาขึ้น|เกราะกระดูกสะท้อน|กระดูกแทงสวน|กระดูกต่อกาย|กำแพงกระดูกหนา|กำแพงกระดูกผนึกภัย|กระดูกไม่มีวันแหลก|กำแพงหนามกระดูก',
  K104: 'แค้นทะลวงเกราะ|แค้นเปิดแผล|แค้นสองจังหวะ|แค้นซ้ำแผลเก่า|คำสาบานปลิดชีพ|คำสาบานทลายเกราะ|คำสาบานสองระลอก|คำสาบานแผ่กว้าง',
  K105: 'ดาบวิญญาณสองจังหวะ|ดาบวิญญาณเผาแผล|ดาบวิญญาณแลกเลือด|ดาบวิญญาณซ้ำจุดอ่อน|ฉีกภพปลิดชีพ|ฉีกภพทลายเกราะ|ฉีกภพสองครา|ฉีกภพแผ่กว้าง',
  K106: 'ทาสกระดูกร่างใหญ่|ทาสกระดูกเขี้ยวคม|ทาสกระดูกอยู่นาน|ทาสกระดูกโล่ทัพ|โถวิญญาณร่างยักษ์|โถวิญญาณเขี้ยวดุ|โถวิญญาณฟื้นฟู|โถวิญญาณปลุกใจ',
  K107: 'บุกไร้เศียรตรึงร่าง|บุกไร้เศียรปิดปาก|บุกไร้เศียรกวาดรวบ|บุกไร้เศียรพร่าตา|รถม้ากระแทก|รถม้าต้องสาป|รถม้าหายนะ|รถม้าบดเกราะ',
  K108: 'สายใยเยียวยาล้น|สายใยชำระ|สายใยเร่งจังหวะ|สายใยส่งพลัง|ดวงจิตฟื้นฟู|ดวงจิตโล่ประสาน|ดวงจิตปลุกใจ|ดวงจิตคุ้มภัย',
  K109: 'เปลือกกลวงหนาขึ้น|เปลือกกลวงสะท้อน|เปลือกกลวงสวนกลับ|เปลือกกลวงฟื้นกาย|ความว่างปราการ|ความว่างลดแรงปะทะ|ความว่างไม่มีวันล้ม|ความว่างหนามแหลม',
  K110: 'หลุมศพรัดแน่น|หลุมศพปิดปาก|หลุมศพกวาดรวบ|หลุมศพฝุ่นพร่า|ฝังทั้งเป็นกระแทก|ฝังทั้งเป็นต้องสาป|ฝังทั้งเป็นหายนะ|ฝังทั้งเป็นสยอง',
  // summoner
  K111: 'หมาป่าน้ำแข็งตัวโต|หมาป่าน้ำแข็งเขี้ยวคม|หมาป่าน้ำแข็งอยู่นาน|หมาป่าน้ำแข็งโล่ทัพ|ไฮดราร่างยักษ์|ไฮดราเขี้ยวพิษ|พิธีอัญเชิญฟื้นฟู|พิธีอัญเชิญปลุกใจ',
  K112: 'บทเพลงเยียวยาล้น|บทเพลงชำระ|บทเพลงเร่งจังหวะ|บทเพลงส่งพลัง|คณะผีฟื้นฟู|คณะผีโล่ซ้อน|คณะผีปลุกใจ|คณะผีคุ้มภัย',
  K113: 'หมาป่าดำตัวโต|หมาป่าดำเขี้ยวคม|พันธะยืนนาน|พันธะโล่ฝูง|ล่าด้วยกันปลิดชีพ|ล่าด้วยกันทลายเกราะ|ล่าด้วยกันสองระลอก|ล่าด้วยกันแผ่กว้าง',
  K114: 'พลธนูกระดูกร่างใหญ่|พลธนูกระดูกเล็งคม|พลธนูกระดูกอยู่นาน|พลธนูกระดูกโล่ทัพ|จักรพรรดิกระดูกสาปแช่ง|จักรพรรดิกระดูกบดเกราะ|จักรพรรดิกระดูกฟื้นฟู|จักรพรรดิกระดูกปลุกใจ',
  K115: 'ชักใยรัดแน่น|ชักใยปิดปาก|ชักใยเกี่ยวคู่|ชักใยพร่าตา|โรงละครกระแทก|โรงละครต้องสาป|โรงละครหายนะ|โรงละครสยองขวัญ',
  K116: 'หุ่นไขลานโล่หนา|หุ่นไขลานสะท้อน|หุ่นไขลานสวนกลับ|หุ่นไขลานซ่อมตัว|หมัดลาวาปราการ|หมัดลาวาผนึกภัย|โกเลมไม่มีวันล้ม|โกเลมหนามหิน',
  K117: 'อิมป์ร่างโต|อิมป์เขี้ยวไฟ|สัญญาอิมป์ยาวนาน|สัญญาอิมป์โล่ทัพ|ตราไฟนรกปลิดชีพ|ตราไฟนรกทลายเกราะ|ตราไฟนรกสองระลอก|ตราไฟนรกแผ่กว้าง',
  K118: 'ดาบสะท้อนทะลวงเกราะ|ดาบสะท้อนเปิดแผล|ดาบสะท้อนแลกเลือด|ดาบสะท้อนซ้ำแผล|ร่างกระจกปลิดชีพ|ร่างกระจกทลายเกราะ|ร่างกระจกสองเงา|ร่างกระจกแผ่กว้าง',
  K119: 'กองพันร่างใหญ่|กองพันหอกคม|กองพันยืนนาน|กองพันโล่ทัพ|นักรบโบราณร่างยักษ์|นักรบโบราณคมดาบ|นำทัพฟื้นฟู|นำทัพโล่ซ้อน',
  K120: 'ม่านบรรพชนล้นเปี่ยม|ม่านบรรพชนชำระ|บรรพชนเร่งจังหวะ|บรรพชนส่งพลัง|โถงบรรพชนฟื้นฟู|โถงบรรพชนลดแรงปะทะ|โถงบรรพชนปลุกใจ|โถงบรรพชนย้อนภัย',
  // mounted
  K121: 'ทวนบุกทะลวงเกราะ|ทวนบุกเปิดแผล|ทวนบุกแลกเลือด|ทวนบุกซ้ำจุดอ่อน|กีบเท้าปลิดชีพ|กีบเท้าทลายเกราะ|กีบเท้าสองระลอก|กีบเท้าสะท้านทั้งลาน',
  K122: 'เกราะม้าหนาขึ้น|เกราะม้าสะท้อน|ม้าเหล็กสวนกลับ|ม้าเหล็กฟื้นกาย|ขบวนเหล็กปราการ|ขบวนเหล็กผนึกภัย|ขบวนเหล็กไม่มีวันล้ม|ขบวนเหล็กหนามแหลม',
  K123: 'ฟากฟ้าเยียวยาล้น|ฟากฟ้าชำระ|ฟากฟ้าเร่งปีก|ฟากฟ้าส่งพลัง|ปีกรุ่งอรุณฟื้นฟู|ปีกรุ่งอรุณลดแรงปะทะ|ปีกรุ่งอรุณปลุกใจ|ปีกรุ่งอรุณย้อนภัย',
  K124: 'กริฟฟอนทะลวงเกราะ|กริฟฟอนเปิดแผล|กริฟฟอนแลกเลือด|กริฟฟอนซ้ำจุดอ่อน|เล็บนภาทะลุเกราะ|เล็บนภาทลายเกราะ|เล็บนภาสองครา|เล็บนภาเพลิง',
  K125: 'ฝันร้ายตรึงร่าง|ฝันร้ายปิดปาก|ฝันร้ายกวาดรวบ|ฝันร้ายพร่าตา|ล่าป่าเถื่อนกระแทก|ล่าป่าเถื่อนต้องสาป|ล่าป่าเถื่อนหายนะ|ล่าป่าเถื่อนบดเกราะ',
  K126: 'งาแมมมอธโล่หนา|ขนแมมมอธสะท้อน|เหยียบย่ำสวนกลับ|แมมมอธฟื้นกาย|โขลงแมมมอธปราการ|โขลงแมมมอธผนึกภัย|แมมมอธไม่มีวันล้ม|โขลงแมมมอธหนามงา',
  K127: 'แร็พเตอร์ทะลวงเกราะ|แร็พเตอร์ฉีกแผล|แร็พเตอร์แลกเลือด|แร็พเตอร์ซ้ำแผล|ฝูงคลั่งปลิดชีพ|ฝูงคลั่งทลายเกราะ|ฝูงคลั่งสองระลอก|ฝูงคลั่งเพลิง',
  K128: 'รถศึกทะลวงเกราะ|รถศึกกวาดกว้าง|รถศึกแลกเลือด|รถศึกซ้ำจุดอ่อน|ชัยชนะปลิดชีพ|ชัยชนะทลายเกราะ|ชัยชนะสองระลอก|ชัยชนะเพลิงศึก',
  K129: 'ชำระล้างล้นเปี่ยม|ชำระล้างม่านกันภัย|ควบเร่งจังหวะ|ควบส่งพลัง|เขาเงินฟื้นฟู|เขาเงินโล่ซ้อน|เขาเงินปลุกใจ|เขาเงินคุ้มภัย',
  K130: 'คลื่นบุกดูดโลหิต|คลื่นบุกสะท้อน|คลื่นบุกเร่งทัพ|คลื่นบุกส่งพลัง|ม่านคลื่นปลิดชีพ|ม่านคลื่นทลายเกราะ|ม่านคลื่นปลุกใจ|ม่านคลื่นคุ้มภัย',
  // eastern
  K131: 'ไอจุทสึทะลวงเกราะ|ไอจุทสึเปิดแผล|ไอจุทสึแลกเลือด|ไอจุทสึซ้ำแผล|ตัดจันทร์ปลิดชีพ|ตัดจันทร์ทลายเกราะ|ตัดจันทร์สองคม|ตัดจันทร์แผ่กว้าง',
  K132: 'ดาบเดียวดายทะลวงเกราะ|ดาบเดียวดายเปิดแผล|ดาบเดียวดายแลกเลือด|ดาบเดียวดายซ้ำแผล|คมสุดท้ายทะลุเกราะ|คมสุดท้ายทลายเกราะ|คมสุดท้ายสองคม|คมสุดท้ายเพลิง',
  K133: 'ทุบอสูรตรึงร่าง|ทุบอสูรปิดปาก|ทุบอสูรกวาดรวบ|ทุบอสูรพร่าตา|คานาโบกระแทก|คานาโบต้องสาป|คานาโบหายนะ|คานาโบบดเกราะ',
  K134: 'บัญชาเยียวยา|บัญชาชำระ|บัญชาเร่งทัพ|บัญชาส่งพลัง|ธงโชกุนฟื้นฟู|ธงโชกุนโล่ซ้อน|ธงโชกุนย้อนภัย|ธงโชกุนคุ้มภัย',
  K135: 'เกราะหยกหนาขึ้น|เกราะหยกสะท้อน|หยกสวนกลับ|หยกฟื้นกาย|เจดีย์หยกหนา|เจดีย์หยกลดแรงปะทะ|หยกไม่มีวันแตก|เจดีย์หยกหนาม',
  K136: 'องครักษ์โล่หนา|องครักษ์สะท้อน|องครักษ์สวนกลับ|องครักษ์ฟื้นกาย|นครต้องห้ามปราการ|นครต้องห้ามผนึกภัย|องครักษ์ไม่มีวันล้ม|นครต้องห้ามหนามแหลม',
  K137: 'ลมปราณดูดพลัง|ลมปราณโล่กาย|ลมปราณเร่งทัพ|ลมปราณส่งพลัง|ร้อยฝ่ามือปลิดชีพ|ร้อยฝ่ามือทลายเกราะ|ร้อยฝ่ามือปลุกใจ|ร้อยฝ่ามือคุ้มภัย',
  K138: 'กระบี่นภาสองสาย|กระบี่นภาเผาแผล|กระบี่นภาแลกเลือด|กระบี่นภาซ้ำจุดอ่อน|หมื่นกระบี่ปลิดชีพ|หมื่นกระบี่ทลายเกราะ|หมื่นกระบี่สองระลอก|หมื่นกระบี่เพลิง',
  K139: 'บัวบานล้นเปี่ยม|บัวบานลดแรงปะทะ|บัวบานเร่งจังหวะ|บัวบานส่งพลัง|พันกลีบกันภัย|พันกลีบโล่ทิพย์|พันกลีบปลุกใจ|พันกลีบย้อนภัย',
  K140: 'โทสะทะลวงเกราะ|โทสะเปิดแผล|โทสะสองระลอก|โทสะซ้ำแผล|หกกรปลิดชีพ|หกกรทลายเกราะ|หกกรสองระลอก|หกกรแผ่กว้าง',
  // mechanical
  K141: 'เหล็กกล้าหนาขึ้น|เหล็กกล้าซ่อมตัว|เหล็กกล้าสวนกลับ|เหล็กกล้าลดแรงปะทะ|ม่านเหล็กปราการ|ม่านเหล็กผนึกภัย|เหล็กกล้าไม่มีวันล้ม|ม่านเหล็กหนามแหลม',
  K142: 'ลูกสูบทะลวงเกราะ|ลูกสูบกวาดลาน|ลูกสูบแลกเลือด|ลูกสูบซ้ำแผลไหม้|หม้อไอน้ำปลิดชีพ|หม้อไอน้ำทลายเกราะ|หม้อไอน้ำสองระลอก|หม้อไอน้ำระเบิดทั้งลาน',
  K143: 'เฟืองล็อกแน่น|เฟืองล็อกปิดปาก|เฟืองกวาดรวบ|เฟืองพ่นไอพร่า|ชั่วโมงหยุดกระแทก|ชั่วโมงหยุดต้องสาป|ชั่วโมงหายนะ|ชั่วโมงสยอง',
  K144: 'เล็บข้อมูลทะลวงเกราะ|เล็บข้อมูลเปิดแผล|เล็บข้อมูลแลกเลือด|เล็บข้อมูลซ้ำจุดอ่อน|ระบบล่มปลิดชีพ|ระบบล่มทลายเกราะ|ระบบล่มสองครา|ระบบล่มไฟลุก',
  K145: 'คมพลาสมาทะลวงลึก|คมพลาสมาเผาแผล|คมพลาสมาแลกเลือด|คมพลาสมาซ้ำแผล|หอกพลาสมาปลิดชีพ|หอกพลาสมาทะลุเกราะ|หอกพลาสมาสองสาย|หอกพลาสมาแผ่กว้าง',
  K146: 'โครงไททันหนาขึ้น|โครงไททันสะท้อน|ไททันสวนกลับ|ไททันซ่อมตัว|ไททันโล่ทั้งทัพ|ไททันผนึกภัย|ไททันไม่มีวันล้ม|ไททันหนามเหล็ก',
  K147: 'ฟันจักรกลดูดพลัง|ฟันจักรกลสะท้อน|จักรกลเร่งทัพ|จักรกลส่งพลัง|เครื่องยนต์ปลิดชีพ|เครื่องยนต์ทลายเกราะ|เครื่องยนต์ปลุกใจ|เครื่องยนต์คุ้มภัย',
  K148: 'ซ่อมนาโนล้นเปี่ยม|ซ่อมนาโนชำระ|นาโนเร่งจังหวะ|นาโนส่งพลัง|ฝูงนาโนกันภัย|ฝูงนาโนลดแรงปะทะ|ฝูงนาโนปลุกใจ|ฝูงนาโนย้อนภัย',
  K149: 'หอกเหลื่อมตรึงแน่น|หอกเหลื่อมปิดปาก|หอกเหลื่อมกวาดรวบ|หอกเหลื่อมพร่าตา|สนามยุบกระแทก|สนามยุบต้องสาป|สนามยุบหายนะ|สนามยุบสยอง',
  K150: 'เตาปฏิกรณ์ทะลวงเกราะ|เตาปฏิกรณ์เผาแผล|เตาปฏิกรณ์แลกเลือด|เตาปฏิกรณ์ซ้ำแผล|โอเมกาปลิดชีพ|โอเมกาทลายเกราะ|โอเมกาสองระลอก|โอเมกาหลอมละลาย',
  // cosmic
  K151: 'โล่สุริยะหนาขึ้น|โล่สุริยะฟื้นกาย|สุริยะสวนกลับ|สุริยะลดแรงปะทะ|เปลวสุริยะปราการ|เปลวสุริยะผนึกภัย|สุริยะไม่มีวันดับ|เปลวสุริยะหนามแสง',
  K152: 'แสงจันทร์ล้นเปี่ยม|แสงจันทร์ม่านกันภัย|แสงจันทร์เร่งจังหวะ|แสงจันทร์ส่งพลัง|จันทร์เต็มดวงฟื้นฟู|จันทร์เต็มดวงโล่ซ้อน|จันทร์เต็มดวงปลุกใจ|จันทร์เต็มดวงคุ้มภัย',
  K153: 'ดาบดาราทะลวงเกราะ|ดาบดาราเปิดแผล|ดาบดาราแลกเลือด|ดาบดาราซ้ำแผล|ดาวตกปลิดชีพ|ดาวตกทลายเกราะ|ดาวตกสองระลอก|ดาวตกเพลิง',
  K154: 'เงามืดดูดพลัง|เงามืดสะท้อน|เงามืดเร่งทัพ|เงามืดส่งพลัง|สุริยุปราคาปลิดชีพ|สุริยุปราคาทลายเกราะ|สุริยุปราคาปลุกใจ|สุริยุปราคาคุ้มภัย',
  K155: 'หอกดาวสองสาย|หอกดาวเผาแผล|หอกดาวแลกเลือด|หอกดาวซ้ำจุดอ่อน|กลุ่มดาวปลิดชีพ|กลุ่มดาวทลายเกราะ|กลุ่มดาวสองระลอก|กลุ่มดาวเพลิง',
  K156: 'ควันดารารัดแน่น|ควันดาราปิดปาก|ควันดารากวาดรวบ|ควันดารากัดจุดอ่อน|เนบิวลากระแทก|เนบิวลาต้องสาป|เนบิวลาหายนะ|เนบิวลาสยอง',
  K157: 'ดาวหางทะลวงเกราะ|ดาวหางเปิดแผล|ดาวหางแลกเลือด|ดาวหางซ้ำแผล|หางดาวหางปลิดชีพ|หางดาวหางทลายเกราะ|หางดาวหางสองสาย|หางดาวหางแผ่กว้าง',
  K158: 'เกลียวดาวหนาขึ้น|เกลียวดาวสะท้อน|เกลียวดาวสวนกลับ|เกลียวดาวฟื้นกาย|ดาราจักรปราการ|ดาราจักรผนึกภัย|ดาราจักรไม่มีวันล้ม|ดาราจักรหนามดาว',
  K159: 'ขอบฟ้ารัดแน่น|ขอบฟ้าปิดปาก|ขอบฟ้าเกี่ยวคู่|ขอบฟ้าพร่าตา|เอกฐานกระแทก|เอกฐานต้องสาป|เอกฐานหายนะ|เอกฐานสยอง',
  K160: 'นาฬิกาทรายเยียวยา|นาฬิกาทรายชำระ|นาฬิกาทรายกันภัย|นาฬิกาทรายส่งพลัง|นิรันดร์ฟื้นฟู|นิรันดร์โล่ซ้อน|นิรันดร์ปลุกใจ|นิรันดร์คุ้มภัย',
  // strategic
  K161: 'นำทัพดูดโลหิต|นำทัพโล่กาย|นำทัพเร่งจังหวะ|นำทัพส่งพลัง|ยุทธศาสตร์ฟื้นฟู|ยุทธศาสตร์โล่ซ้อน|ยุทธศาสตร์ย้อนภัย|ยุทธศาสตร์คุ้มภัย',
  K162: 'แนวรับหนาขึ้น|แนวรับสะท้อน|แนวรับสวนกลับ|แนวรับฟื้นกาย|ธงศึกปราการ|ธงศึกผนึกภัย|ธงศึกไม่มีวันล้ม|ธงศึกหนามแหลม',
  K163: 'ขวานศึกทะลวงเกราะ|ขวานศึกเปิดแผล|ขวานศึกสองจังหวะ|ขวานศึกดื่มเลือด|ผู้พิชิตปลิดชีพ|ผู้พิชิตทลายเกราะ|ผู้พิชิตสองระลอก|ผู้พิชิตแผ่กว้าง',
  K164: 'อ่านเกมตรึงแน่น|อ่านเกมปิดปาก|อ่านเกมกวาดรวบ|อ่านเกมพร่าตา|รุกฆาตกระแทก|รุกฆาตต้องสาป|รุกฆาตหายนะ|รุกฆาตสยอง',
  K165: 'ขวดกรดสองขวด|ขวดกรดเผาแผล|ขวดกรดแลกเลือด|ขวดกรดต้องสาป|ศิลาอาถรรพ์ปลิดชีพ|ศิลาอาถรรพ์ทลายเกราะ|ศิลาอาถรรพ์สองระลอก|ศิลาอาถรรพ์ควันพร่า',
  K166: 'ปฐมพยาบาลเต็มที่|ปฐมพยาบาลกันภัย|ปฐมพยาบาลเร่งมือ|ปฐมพยาบาลส่งพลัง|หน่วยแพทย์ลดแรงปะทะ|หน่วยแพทย์โล่ซ้อน|หน่วยแพทย์ปลุกใจ|หน่วยแพทย์ย้อนภัย',
  K167: 'หมุดเหล็กหนาขึ้น|หมุดเหล็กสะท้อน|ค้อนช่างสวนกลับ|ช่างซ่อมตัว|เตาหลอมโล่ทั้งทัพ|เตาหลอมผนึกภัย|ช่างใหญ่ไม่มีวันล้ม|เตาหลอมหนามเหล็ก',
  K168: 'เพลงเดินทัพเยียวยา|เพลงเดินทัพชำระ|เพลงเดินทัพปลุกใจ|เพลงเดินทัพกันภัย|บทกวีฟื้นฟู|บทกวีโล่ซ้อน|บทกวีย้อนภัย|บทกวีคุ้มภัย',
  K169: 'ตะขอโซ่รัดแน่น|ตะขอโซ่ปิดปาก|ตะขอโซ่เกี่ยวคู่|ตะขอโซ่พร่าตา|ตรวนเหล็กกระแทก|ตรวนเหล็กต้องสาป|ตรวนเหล็กหายนะ|ตรวนเหล็กสยอง',
  K170: 'โล่สาบานหนาขึ้น|โล่สาบานสะท้อน|โล่สาบานสวนกลับ|โล่สาบานฟื้นกาย|สัตย์มั่นปราการ|สัตย์มั่นลดแรงปะทะ|สัตย์มั่นไม่มีวันล้ม|สัตย์มั่นหนามแหลม',
  // mythical
  K171: 'โกลาหลทะลวงเกราะ|โกลาหลเปิดแผล|โกลาหลแลกเลือด|โกลาหลซ้ำแผล|มิติแตกปลิดชีพ|มิติแตกทลายเกราะ|มิติแตกสองระลอก|มิติแตกเพลิง',
  K172: 'คำพิพากษาตรึงแน่น|คำพิพากษาทลายเกราะ|คำพิพากษากวาดรวบ|คำพิพากษาแสงจ้า|กฎสัมบูรณ์กระแทก|กฎสัมบูรณ์ต้องสาป|กฎสัมบูรณ์หายนะ|กฎสัมบูรณ์สยอง',
  K173: 'ดอกแรกล้นเปี่ยม|ดอกแรกชำระ|ดอกแรกเร่งจังหวะ|ดอกแรกส่งพลัง|อรุณสร้างโลกฟื้นฟู|อรุณสร้างโลกลดแรงปะทะ|อรุณสร้างโลกปลุกใจ|อรุณสร้างโลกย้อนภัย',
  K174: 'ระฆังมรณะตรึงร่าง|ระฆังมรณะปิดปาก|ระฆังมรณะกวาดรวบ|ระฆังมรณะพร่าตา|ระฆังสุดท้ายกระแทก|ระฆังสุดท้ายต้องสาป|ระฆังสุดท้ายทลายเกราะ|ระฆังสุดท้ายตรึงร่าง',
  K175: 'หนังบรรพกาลหนาขึ้น|หนังบรรพกาลสะท้อน|บรรพกาลสวนกลับ|บรรพกาลลดแรงปะทะ|คำรามยุคแรกปราการ|คำรามยุคแรกผนึกภัย|อสูรยุคแรกไม่มีวันล้ม|คำรามยุคแรกหนามแหลม',
  K176: 'ลิขิตทะลวงเกราะ|ลิขิตเปิดแผล|ลิขิตแลกเลือด|ลิขิตซ้ำตรา|จารึกดาวทะลุเกราะ|จารึกดาวทลายเกราะ|จารึกดาวสองครา|จารึกดาวเพลิง',
  K177: 'ผ่าสวรรค์ทะลวงเกราะ|ผ่าสวรรค์เปิดแผล|ผ่าสวรรค์แลกเลือด|ผ่าสวรรค์ซ้ำแผล|สังหารเทพทะลุเกราะ|สังหารเทพดื่มเลือด|สังหารเทพสองครา|สังหารเทพเพลิง',
  K178: 'รอยเลื่อนดูดพลัง|รอยเลื่อนสะท้อน|รอยเลื่อนเร่งทัพ|รอยเลื่อนส่งพลัง|ทลายพิภพปลิดชีพ|ทลายพิภพบดเกราะ|ทลายพิภพปลุกใจ|ทลายพิภพคุ้มภัย',
  K179: 'วงวนเยียวยาล้น|วงวนชำระ|วงวนกันภัย|วงวนส่งพลัง|อนันต์ฟื้นฟู|อนันต์โล่ซ้อน|อนันต์ปลุกใจ|อนันต์คุ้มภัย',
  K180: 'ป้อมราชาหนาขึ้น|ป้อมราชาสะท้อน|ราชาสวนกลับ|ราชาฟื้นกาย|มงกุฎปราการ|มงกุฎลดแรงปะทะ|มงกุฎไม่มีวันล้ม|มงกุฎหนามแหลม',
};

/** per-knight wording for a branch whose archetype words name the wrong element (slot = index into TREE_NAMES):
 *  the lead-in before the colon is replaced, the mechanics after it stay the archetype's */
export const TREE_LEAD: Record<string, Record<number, string>> = {
  K033: { 3: 'แสงจ้า' },
  K035: { 0: 'แสงจ้า' },
  K045: { 3: 'ม่านมืด', 4: 'ม่านมืด' },
  K052: { 1: 'หมอกน้ำแข็ง' },
  K062: { 3: 'แสงรูน' },
  K065: { 3: 'แสงต้องห้าม' },
  K069: { 3: 'แสงรอยแยก' },
  K074: { 3: 'ม่านมืด' },
  K085: { 3: 'ลมหิมะ' },
  K096: { 3: 'พ่นพิษ' },
  K097: { 3: 'พ่นใย' },
  K107: { 3: 'ม่านมืด' },
  K115: { 3: 'ด้ายพันตา' },
  K125: { 3: 'ภาพลวง' },
  K143: { 3: 'พ่นไอน้ำ' },
  K149: { 3: 'แสงเหลื่อม' },
  K159: { 3: 'ม่านมืด' },
  K164: { 3: 'ลวงตา' },
  K165: { 7: 'ควันพิษ' },
  K172: { 3: 'แสงจ้า' },
  K174: { 3: 'ม่านมืด' },
};

export interface BranchChoice { key: string; branch: BranchDef; nameTh: string; /** the branch in words, for this knight's skill */ desc: string }
/** the two branches a knight is offered at a node, or undefined (no skill tree for this class yet) */
export function branchesAt(classId: string, t: TrackKey, node: Node): [BranchChoice, BranchChoice] | undefined {
  if (!hasTree(classId)) return undefined;
  const c = CLASSES[classId];
  const nodes = ROLE_TREE[TREE_ROLE[classId] ?? c.role];
  const key = `${t}${node}` as keyof TreeNodes;
  const pair = TREE_NODES[classId]?.[key] ?? nodes[key];
  const names = (TREE_NAMES[classId] ?? '').split('|');
  const at = (t === 's' ? 0 : 4) + (node === 3 ? 0 : 2);
  const base = SKILLS[c.skills[t === 's' ? 0 : 1]];
  return [0, 1].map(i => {
    const b = BRANCHES[pair[i]];
    let desc = typeof b.desc === 'function' ? b.desc(base) : b.desc;
    const lead = TREE_LEAD[classId]?.[at + i];
    if (lead && desc.includes(':')) desc = lead + desc.slice(desc.indexOf(':'));
    return { key: pair[i], branch: b, nameTh: names[at + i] || desc.split(':')[0], desc };
  }) as [BranchChoice, BranchChoice];
}

/** scale every effect size of a skill by `m` (durations, chances and counts stay) */
export function scaleDef(d: SkillDef, m: number) {
  if (m === 1) return;
  for (const e of d.effects) {
    switch (e.kind) {
      case 'damage': case 'heal': case 'detonate': e.coef = r3(e.coef * m); break;
      case 'barrier': case 'pledge': e.pctMaxHp = r3(e.pctMaxHp * m); break;
      case 'buff': if (e.pct) e.pct = r3(e.pct * m); if (e.famPct) e.famPct = r3(e.famPct * m); break;
      case 'summon': e.hpPct = r3(e.hpPct * m); e.atkPct = r3(e.atkPct * m); break;
      case 'energy': e.amount = r3(e.amount * m); break;
      case 'haste': e.sec = r3(e.sec * m); break;
      case 'status': if (e.coef) e.coef = r3(e.coef * m); break;
    }
  }
}

const clone = (d: SkillDef): SkillDef => JSON.parse(JSON.stringify(d)) as SkillDef;

/**
 * The SkillDef a knight casts for one track at this level and these picks (the class skill when the track is
 * level 1 with no picks). Same id as the class skill, so the battle scene's per-skill presentation still
 * applies; `variant` marks it and `nameTh` carries the chosen branch name for the battle callouts.
 */
export function resolveSkill(classId: string, t: TrackKey, tr: SkillTrack, skillId?: string): SkillDef {
  const id = skillId ?? CLASSES[classId].skills[t === 's' ? 0 : 1];
  const base = SKILLS[id];
  const lv = Math.min(SKILL_LV_MAX, Math.max(1, tr.lv));
  if (lv <= 1 || !hasTree(classId)) return base;
  const d = clone(base);
  const names: string[] = [];
  for (const node of BRANCH_LEVELS) {
    const b = node === 3 ? tr.b3 : tr.b5;
    if (lv < node || !b) continue;
    const ch = branchesAt(classId, t, node)![b === 'A' ? 0 : 1];
    ch.branch.apply(d);
    names.push(ch.nameTh);
  }
  scaleDef(d, lvMul(lv));
  d.variant = { lv, ...(tr.b3 && lv >= 3 ? { b3: tr.b3 } : {}), ...(tr.b5 && lv >= 5 ? { b5: tr.b5 } : {}) };
  d.nameTh = names.length ? names[names.length - 1] : (SKILL_TH[id] ?? base.name);
  return d;
}

/** the variants createBattle stores on a knight's unit (undefined: both skills plain) */
export function skillVariants(classId: string, prog: SkillProg | undefined): Record<string, SkillDef> | undefined {
  if (!prog || !hasTree(classId)) return undefined;
  const out: Record<string, SkillDef> = {};
  // a Legendary / ★3 summoner casts its ultimate with the extra legend (ClassDef.ultX): the ultimate's level and
  // picks apply to that version too, or the whole ultimate track would do nothing for those knights
  const ux = CLASSES[classId].ultX;
  for (const [t, id] of [['s', undefined], ['u', undefined], ...(ux ? [['u', ux]] : [])] as [TrackKey, string | undefined][]) {
    const tr = trackOf({ sk: prog }, t);
    const d = resolveSkill(classId, t, tr, id);
    if (d !== SKILLS[d.id]) out[d.id] = d;
  }
  return Object.keys(out).length ? out : undefined;
}
