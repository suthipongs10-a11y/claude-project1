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
 * Price (SKILL_COST, per track): Lv2 120 gold, Lv3 300, Lv4 700 + 1 Fate Stone, Lv5 1200 + 1 boss core. A pick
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
/** the families whose knights have skill levels so far: the first six of the collection book's family order
 *  (martial, guardian, ranged, then holy, dark, elemental) */
export const TREE_FAMILIES: string[] = DEX_FAMILIES.slice(0, 6).map(([f]) => f);
export const hasTree = (classId: string) => TREE_FAMILIES.includes(CLASSES[classId]?.family ?? '');

/** upgrade price to reach level `lv` (index = target level) */
export const SKILL_COST: Record<number, { gold: number; fateStones?: number; bossCore?: number }> = {
  2: { gold: 120 }, 3: { gold: 300 }, 4: { gold: 700, fateStones: 1 }, 5: { gold: 1200, bossCore: 1 },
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
  // no knight of the open families calls a minion, so the Summon tree waits for the summoner family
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
};

/** per-knight wording for a branch whose archetype words name the wrong element (slot = index into TREE_NAMES):
 *  the lead-in before the colon is replaced, the mechanics after it stay the archetype's */
export const TREE_LEAD: Record<string, Record<number, string>> = {
  K033: { 3: 'แสงจ้า' },
  K035: { 0: 'แสงจ้า' },
  K045: { 3: 'ม่านมืด', 4: 'ม่านมืด' },
  K052: { 1: 'หมอกน้ำแข็ง' },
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
export function resolveSkill(classId: string, t: TrackKey, tr: SkillTrack): SkillDef {
  const id = CLASSES[classId].skills[t === 's' ? 0 : 1];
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
  for (const t of ['s', 'u'] as TrackKey[]) {
    const tr = trackOf({ sk: prog }, t);
    const d = resolveSkill(classId, t, tr);
    if (d !== SKILLS[d.id]) out[d.id] = d;
  }
  return Object.keys(out).length ? out : undefined;
}
