/**
 * Knight guide (GDD ch.05 / appendix A): plain-language role, strengths and upgrade advice,
 * derived from the same class data the simulation uses so the advice cannot drift from the rules.
 */
import { CLASSES, MINIONS, SKILLS, type BuffId, type Effect, type Role, type SkillDef, type StatKey, type StatusId, type TargetShape } from './data';
import { PATHS, type FatePath } from './fate';
import { SYNERGIES } from './synergy';
import { ARCH, CAPS, CREATURE_RULES, HEFT, PVP_KIT, PVP_MODE_TUNE, PVP_RULES, PVP_TUNE_LV, pvpGrowthOf, pvpKitOf, SPELL_RIDER } from './battle';

export const ROLE_INFO: Record<Role, { th: string; desc: string }> = {
  DPS: { th: 'โจมตี', desc: 'ทำดาเมจเป็นหลัก ฆ่าศัตรูให้เร็วที่สุด' },
  Tank: { th: 'ป้องกัน', desc: 'ยืนแนวหน้า ดึงความสนใจและรับดาเมจแทนเพื่อน' },
  Support: { th: 'สนับสนุน', desc: 'ฮีล ให้โล่พลัง และช่วยให้ทีมยืนได้นาน' },
  Control: { th: 'ควบคุม', desc: 'ทำให้ศัตรูช้า มึน หรืออ่อนแรง เปิดช่องให้เพื่อน' },
  Summon: { th: 'อัญเชิญ', desc: 'เรียกสัตว์อัญเชิญชั่วคราวมาช่วยรบ: ลูกสมุนจากสกิลปกติ สัตว์อัญเชิญใหญ่หรือตำนานจากท่าไม้ตาย สัตว์รับดาเมจแทนและโจมตีเอง ทีมหนึ่งมีลูกสมุนกับสัตว์ใหญ่รวมกันได้ 2 ตัว (ไม่นับเป็นอัศวิน ไม่ได้ EXP หรือของ)' },
  Hybrid: { th: 'ไฮบริด', desc: 'ทำได้สองบทบาท: ลงดาเมจเองและเสริมพลังทั้งทีมในท่าเดียว' },
};

export const STAT_INFO: Record<StatKey, { th: string; desc: string }> = {
  STR: { th: 'พละกำลัง', desc: 'พลังโจมตีกายภาพ +2 ต่อแต้ม' },
  VIT: { th: 'พลังชีวิต', desc: 'HP สูงสุด +12 ต่อแต้ม' },
  DEF: { th: 'ป้องกัน', desc: 'เกราะ +2 ต่อแต้ม ลดดาเมจกายภาพ' },
  AGI: { th: 'ว่องไว', desc: 'ความเร็ว +1 ต่อแต้ม ออกท่าถี่ขึ้น' },
  INT: { th: 'ปัญญา', desc: 'พลังเวท +2 ต่อแต้ม' },
  WIS: { th: 'จิตวิญญาณ', desc: 'ต้านเวท +2 ต่อแต้ม และเพิ่มพลังรักษา' },
  DEX: { th: 'แม่นยำ', desc: 'โอกาสคริติคอล +0.2% ต่อแต้ม' },
  LUK: { th: 'โชค', desc: 'มีผลเล็กน้อยกับเหตุการณ์และของดรอป' },
};

/** growth weight per level: primary 1.2, secondary 0.8, other 0.4 (see knight.ts statAt) */
export function statWeight(classId: string, s: StatKey): number {
  const c = CLASSES[classId];
  return c.primary.includes(s) ? 1.2 : c.secondary.includes(s) ? 0.8 : 0.4;
}

const PATH_STATS: Record<FatePath, StatKey[]> = {
  war: ['STR', 'DEX'], guardian: ['VIT', 'DEF'], shadow: ['AGI', 'DEX'], divinity: ['WIS', 'VIT'], arcane: ['INT', 'WIS'], doom: ['STR', 'VIT'],
};
const PATH_WHY: Record<FatePath, string> = {
  war: 'เพิ่มพลังโจมตีและเจาะเกราะ', guardian: 'เพิ่ม HP เกราะ และโล่พลังตอนเริ่มศึก', shadow: 'เพิ่มคริติคอลและการหลบหลีก',
  divinity: 'เพิ่มพลังรักษาและการฟื้น HP', arcane: 'ลดคูลดาวน์และชาร์จท่าไม้ตายเร็วขึ้น', doom: 'ดูดเลือดและแรงขึ้นเมื่อ HP ต่ำ',
};

export const TARGET_TH: Record<TargetShape, string> = {
  enemy_front: 'ศัตรูที่อยู่ใกล้สุด', enemy_any_lowest: 'ศัตรูที่ HP เหลือน้อยสุด', enemy_line2: 'ศัตรู 2 ตัวหน้าสุด', enemy_all: 'ศัตรูทุกตัว',
  ally_lowest: 'เพื่อนที่ HP เหลือน้อยสุด', ally_all: 'เพื่อนทั้งทีม', self: 'ตัวเอง', enemy_back: 'ศัตรูแนวหลัง',
  enemy_cone: 'ศัตรูตรงหน้าและอีก 2 ตัวที่ยืนใกล้กัน (ลมหายใจ)', ally_front: 'เพื่อนแนวหน้า',
  enemy_row_front: 'ศัตรูแถวหน้าทั้งแถว', enemy_row_back: 'ศัตรูแถวหลังทั้งแถว', enemy_around: 'ศัตรูทุกตัวรอบตัวผู้ใช้',
};
export const STATUS_TH: Record<StatusId, string> = { poison: 'ติดพิษ', burn: 'ไฟลุก', slow: 'ช้าลง', mark: 'ติดหมาย (โดนแรงขึ้น)', stun: 'มึนงง (บอสไม่มึน แต่เกจเบรกเพิ่มมาก)', weaken: 'อ่อนแรง',
  curse: 'ต้องสาป (รับฮีลลด 30% โดนแรงขึ้น 10%)', stagger: 'เสียหลัก (ท่าที่ง้างอยู่หลุด)', sunder: 'เกราะแตก (เกราะและต้านเวท -25%)',
  silence: 'ถูกผนึกเวท (ใช้สกิลไม่ได้ ท่าที่ง้างอยู่หลุด; บอส: ท่าถัดไปช้าลง 1 วิ และเติมเกจเบรก)',
  doom: 'ตราหายนะ (หมดเวลาแล้วระเบิด; ล้างออกได้)',
  blind: 'ตาพร่า (โจมตีพลาด 1 ใน 3)',
  fear: 'หวาดกลัว (ใช้สกิลไม่ได้ ตีเบาลง 25%; บอส: ท่าถัดไปช้าลง 1 วิ และเติมเกจเบรก)',
  rot: 'เน่าสลาย (รับฮีลลด 50%)',
  chill: 'หนาวเหน็บ (ช้าลง สะสมครบ 3 ชั้นแล้วแช่แข็ง)', freeze: 'แช่แข็ง (ขยับและใช้ท่าไม่ได้ ท่าที่ง้างอยู่หลุด)' };
export const BUFF_TH: Record<BuffId, string> = { guard: 'ลดดาเมจที่ได้รับ', atk: 'พลังโจมตี', ward: 'ม่านกันสถานะผิดปกติ',
  reflect: 'สะท้อนดาเมจกลับ (ไม่เกิน 10% HP สูงสุดต่อครั้ง)', shelter: 'ลดดาเมจจากระยะไกล', undying: 'ไม่ล้มเมื่อโดนท่าปิดฉาก (ค้าง HP 1)',
  vigil: 'เฝ้าระวัง: สวนกลับศัตรูที่ตีเพื่อนใกล้ๆ', crystal: 'เปลือกผลึก', phase: 'ร่างเงา: หลบการโจมตีได้ทั้งหมด',
  regen: 'ฟื้น HP ต่อวินาที', riposte: 'สวนกลับศัตรูที่ตีตัวเอง', stone: 'ร่างศิลา' };
const STATUS_SEC = 3; // same as battle.ts
/** a share as a percentage with at most one decimal (levelled skills land between whole percents) */
const pct1 = (x: number) => String(Math.round(x * 1000) / 10);

/** what each summoner creature does on its own (MINIONS C_*): shown after its call */
export const CREATURE_TH: Record<string, string> = {
  C_WOLF_DARK: 'ไล่กัดศัตรูที่ HP เหลือน้อยสุด',
  C_WOLF_FROST: 'กัดแล้วมีโอกาส 30% ทำให้ช้าลง',
  C_STORM_HAWK: 'โฉบข้ามแนวหน้าไปจิกศัตรูแนวหลัง',
  C_BONE_ARCHER: 'ยิงธนูจากระยะไกลใส่ตัวที่ HP น้อยสุด',
  C_FIRE_IMP: 'พ่นไฟ มีโอกาส 50% ให้ติดไฟลุก',
  C_CLOCKWORK_DOLL: 'ตีกลองยั่วยุศัตรูรอบตัวให้หันมาตีมัน',
  C_GHOST_PIRATE: 'ฟันสองดาบ มีโอกาส 30% ขโมยพลังท่าไม้ตายศัตรูไปให้ผู้เรียก',
  C_LEGIONARY: 'ยกโล่ยืนแนวหน้า ดึงความสนใจศัตรู รับดาเมจลด 20%',
  C_LEGIONARY_A: 'ยกโล่ยืนแนวหน้า ดึงความสนใจศัตรู รับดาเมจลด 20%',
  C_STONE_BEAR: 'ตัวใหญ่ถึกทน ท่าประจำตัว ทุบพื้น: ตีศัตรูทุกตัวรอบตัว',
  C_LAVA_GOLEM: 'ถึกทน ดึงความสนใจศัตรู ท่าประจำตัว บ่อลาวา: ศัตรูรอบตัวติดไฟลุก',
  C_HEADLESS_RIDER: 'ท่าประจำตัว ควบทะลวง: พุ่งตีศัตรู 2 ตัวเป็นแนว',
  C_BOG_WITCH: 'ยิงเวทจากระยะไกล ท่าประจำตัว คำสาปหนองน้ำ: ศัตรู 3 ตัวอ่อนแรง (ตีเบาลง)',
  C_ANCIENT_WARRIOR: 'ท่าประจำตัว กวาดดาบครึ่งวง: ตีศัตรูตรงหน้าและอีก 2 ตัวข้างๆ',
  C_HYDRA: 'ยิงจากระยะไกล ท่าประจำตัว พ่นพิษ: ศัตรู 3 ตัวติดพิษ',
  C_GHOST_CAPTAIN: 'ยิงปืนผีจากระยะไกล ท่าประจำตัว ระดมปืนใหญ่: ถล่มแนวหลังศัตรูทั้งแถว',
};
const turnSec = (t?: number) => ((t ?? 0) * 3).toFixed(1);
/** a legend's one move (Effect 'legend') */
export function legendText(e: Extract<Effect, { kind: 'legend' }>): string {
  const gap = CREATURE_RULES.legendGap ? ` (ตำนานมาได้ครั้งละ 1 ครั้งต่อ ${CREATURE_RULES.legendGap} วิ)` : '';
  return legendMove(e) + gap;
}
function legendMove(e: Extract<Effect, { kind: 'legend' }>): string {
  const c = Math.round((e.coef ?? 0) * 100), p = Math.round((e.pct ?? 0) * 100);
  switch (e.legend) {
    case 'ice_dragon': return `ตำนาน มังกรน้ำแข็ง: บินผ่านแนวหน้าศัตรู ตี ${e.n ?? 4} ตัวที่ใกล้สุด ${c}% และแช่แข็ง ${turnSec(e.turns)} วิ`;
    case 'hellfire_lord': return `ตำนาน เจ้าไฟนรก: ประทับตราศัตรูที่ตีแรงสุด ${c}% แล้วติดหมายและต้องสาป ${turnSec(e.turns)} วิ (โดนแรงขึ้น)`;
    case 'fate_meteor': return `ตำนาน อุกกาบาตชะตา: ตกกลางกลุ่มศัตรู ตีทุกตัวในวง ${c}%`;
    case 'cave_titan': return `ตำนาน ยักษ์ถ้ำ: ทุบสองมือทั้งสนาม ตีศัตรูทุกตัว ${c}% และมึน ${turnSec(e.turns)} วิ`;
    case 'bone_king': return `ตำนาน จักรพรรดิกระดูก: ปลุกโครงกระดูก ${e.n ?? 3} ตัว (HP ${p}% พลังโจมตี ${c}% ของผู้เรียก) อยู่ 10 วิ`;
    case 'moon_goddess': return `ตำนาน เทพีจันทรา: ฟื้น HP ทั้งทีม ${p}% ของ HP สูงสุด และล้างสถานะผิดปกติคนละ ${e.n ?? 2} อย่าง`;
    case 'kraken': return `ตำนาน หมึกยักษ์ทะเลลึก: หนวดรัดศัตรูที่ตีแรงสุด ${e.n ?? 3} ตัว ${c}% และมัดไว้ ${turnSec(e.turns)} วิ`;
    case 'phoenix_small': return `ตำนาน ลูกนกเพลิง: ชุบชีวิตเพื่อนที่ล้มในศึกนี้ 1 คน ด้วย HP ${p}% (คนละครั้งต่อศึก ถ้ารอดถึงจบศึกก็รอด) ไม่มีใครล้ม = ฟื้น HP คนที่เจ็บสุด ${p}%`;
    case 'shadow_self': return `ตำนาน เงาตัวตน: เงาของผู้ร่ายออกมาใช้สกิลปกติซ้ำอีกครั้ง (แรง ${c}%)${p ? ` แล้วยืนบังหลัง ให้โล่ ${p}% ของ HP สูงสุด` : ''}`;
  }
}

export function effectText(e: Effect, healer = false): string {
  switch (e.kind) {
    case 'damage': {
      let s = `ดาเมจ${e.type === 'magic' ? 'เวท' : 'กายภาพ'} ${Math.round(e.coef * 100)}% ของพลัง${e.type === 'magic' ? 'เวท' : 'โจมตี'}`;
      if (e.ignoreArmor) s += ` เจาะเกราะ ${Math.round(e.ignoreArmor * 100)}%`;
      if (e.markBonus) s += ` แรงขึ้น ${Math.round(e.markBonus * 100)}% กับเป้าที่ติดหมาย`;
      if (e.drain) s += ` ดูดเลือด ${Math.round(e.drain * 100)}%`;
      if (e.markCrit) s += ` โอกาสคริติคอล +${Math.round(e.markCrit * 100)}% ใส่เป้าที่ติดหมาย`;
      if (e.killEnergy) s += ` ถ้าเป้าล้ม ได้พลังอัลติ +${e.killEnergy}`;
      if (e.pack) s += ` แรงขึ้น ${Math.round(e.pack * 100)}% ต่อเพื่อนที่ยืนใกล้เป้า`;
      if (e.hits && e.hits > 1) s += ` (โจมตี ${e.hits} ครั้ง)`;
      if (e.sap) s += ` ดูดพลังท่าไม้ตายเป้า ${e.sap} มาเป็นของตัวเอง`;
      if (e.avenge) s += ` แรงขึ้น ${Math.round(e.avenge * 100)}% ต่อเพื่อนที่ล้มไป`;
      if (e.charge) s += ` (8 วิแรกของการต่อสู้ แรงขึ้น ${Math.round(e.charge * 100)}%)`;
      if (e.lone) s += ` แรงขึ้น ${Math.round(e.lone * 100)}% ต่อที่ว่างในทีม (เพื่อนล้มหรือไม่ได้มา)`;
      if (e.ramp) s += ` แรงขึ้น ${Math.round(e.ramp * 100)}% ทุก 10 วิของการต่อสู้ (สูงสุด 3 ขั้น)`;
      if (e.gravity) s += ` แรงขึ้นสูงสุด ${Math.round(e.gravity * 100)}% ตาม HP ที่เป้ายังเหลือ`;
      if (e.exploit) s += ` แรงขึ้น ${Math.round(e.exploit * 100)}% ต่อสถานะผิดปกติแต่ละแบบบนเป้า (สูงสุด 3)`;
      if (e.surge) s += ` แรงขึ้นสูงสุด ${Math.round(e.surge * 100)}% ตามพลังท่าไม้ตายที่สะสมไว้`;
      if (e.execute) s += ` แรงขึ้นสูงสุด ${Math.round(e.execute * 100)}% ตาม HP ที่เป้าเสียไป`;
      if (e.rage) s += ` แรงขึ้นสูงสุด ${Math.round(e.rage * 100)}% ตาม HP ที่ตัวเองเสียไป`;
      if (e.undeadBonus) s += ` แรงขึ้น ${Math.round(e.undeadBonus * 100)}% กับอันเดด`;
      if (e.ghost) s += e.ghost >= 1 ? ' ทะลุโล่พลัง บัฟลดดาเมจ และผู้รับแทน' : ` ${Math.round(e.ghost * 100)}% ของดาเมจทะลุโล่พลังและบัฟลดดาเมจ`;
      return s;
    }
    case 'heal': return `${e.to ? `${TARGET_TH[e.to]}: ` : ''}ฟื้น HP (แรงตาม${healer ? 'พลังเวท' : ' WIS'})`;
    case 'status':
      if (e.status === 'doom') return `ฝังตราหายนะ: อีก ${(e.turns * STATUS_SEC).toFixed(1)} วิ ระเบิด ${Math.round((e.coef ?? 1) * 100)}% ของพลังโจมตี (ล้างออกได้)`;
      return `${e.chance && e.chance < 1 ? `โอกาส ${Math.round(e.chance * 100)}% ` : ''}ทำให้${STATUS_TH[e.status]} ${(e.turns * STATUS_SEC).toFixed(1)} วิ`;
    case 'barrier': return `${e.to ? `${TARGET_TH[e.to]}: ` : ''}โล่พลัง ${pct1(e.pctMaxHp)}% ของ HP สูงสุด${e.ofCaster ? 'ของผู้ร่าย' : ''}`;
    case 'guard': return 'เข้าไปรับดาเมจแทน';
    case 'pull': return 'เกี่ยวเป้าหมายมายืนตรงหน้า ท่าที่ง้างอยู่หลุด (บอสไม่ขยับ แต่เกจเบรกเพิ่ม)';
    case 'strip': return 'ทำลายโล่พลังและบัฟลดดาเมจของเป้าหมาย';
    case 'cleanse': return `${e.to ? `${TARGET_TH[e.to]}: ` : ''}ล้างสถานะผิดปกติ ${e.count} อย่าง`;
    case 'selfCost': return `แลกด้วย HP ตัวเอง ${Math.round(e.pctMaxHp * 100)}%`;
    case 'buff': {
      const who = e.to ? `${TARGET_TH[e.to]}: ` : '';
      const sec = `${(e.turns * STATUS_SEC).toFixed(0)} วิ`;
      if (e.buff === 'ward') return `${who}${BUFF_TH.ward} กันได้ ${e.charges ?? 1} ครั้ง นาน ${sec}`;
      if (e.buff === 'phase') return `${who}${BUFF_TH.phase} ${e.charges ?? 1} ครั้ง ภายใน ${sec}`;
      if (e.buff === 'undying') return `${who}${BUFF_TH.undying} ${e.charges ?? 1} ครั้ง ภายใน ${sec}`;
      if (e.buff === 'regen') return `${who}${BUFF_TH.regen} ${(e.pct * 100).toFixed(1)}% ของ HP สูงสุด นาน ${sec}`;
      if (e.buff === 'riposte') return `${who}${BUFF_TH.riposte} แรง ${Math.round(e.pct * 100)}% ATK (วิละครั้ง) นาน ${sec}`;
      if (e.buff === 'crystal') return `${who}${BUFF_TH.crystal}: โดนคริติคอลแล้วได้โล่ ${Math.round(e.pct * 100)}% HP สูงสุด นาน ${sec}`;
      if (e.buff === 'vigil') return `${who}${BUFF_TH.vigil} แรง ${Math.round(e.pct * 100)}% ATK (วิละครั้ง) นาน ${sec}`;
      if (e.buff === 'reflect' || e.buff === 'shelter') return `${who}${BUFF_TH[e.buff]} ${Math.round(e.pct * 100)}% นาน ${sec}`;
      const fam = e.family ? ` (ตระกูล${e.family === 'dragon' ? 'มังกร' : e.family} +${Math.round((e.famPct ?? e.pct) * 100)}%)` : '';
      const oath = e.perDebuff ? ` (+${Math.round(e.perDebuff * 100)}% ต่อดีบัฟที่ติดตัวอยู่)` : '';
      return `${who}${BUFF_TH[e.buff]} ${e.buff === 'guard' ? '-' : '+'}${Math.round(e.pct * 100)}%${fam}${oath} นาน ${sec}`;
    }
    case 'stagger': return `ทำให้เสียหลัก ${e.sec.toFixed(1)} วิ ท่าที่กำลังง้างจะหลุด (บอส: เติมเกจเบรก ${e.brk}% • ตอนบอสง้างท่าใหญ่ได้ x2 • เกจเต็ม = บอสเสียหลัก 2.5 วิ โดนแรงขึ้น 20%)`;
    case 'taunt': return 'ยั่วยุศัตรูประชิดรอบตัวให้หันมาตีตัวเอง';
    case 'energy': return `${e.to ? `${TARGET_TH[e.to]}: ` : ''}เติมพลังอัลติ +${Math.round(e.amount * 10) / 10} (ไม่รวมตัวเอง)`;
    case 'haste': return `${e.to ? `${TARGET_TH[e.to]}: ` : ''}เร่งคูลดาวน์สกิล ${e.sec.toFixed(1)} วิ`;
    case 'summon': {
      const m = MINIONS[e.minion];
      const trait = CREATURE_TH[e.minion];
      return `เรียก${m?.nameTh ?? 'ลูกสมุน'} (HP ${Math.round(e.hpPct * 100)}% ของผู้เรียก, พลังโจมตี ${Math.round(e.atkPct * 100)}%) อยู่ ${e.sec} วิ${trait ? ` — ${trait}` : ''}`;
    }
    case 'legend': return legendText(e);
    case 'rally': return `หอนเรียกพลัง: ทั้งฝ่ายพลังโจมตี +${Math.round(e.per * 100)}% ต่อพวกที่ยังยืนอยู่ (ทบได้ สูงสุด ${Math.round(e.max * 100)}%)`;
    case 'stone': return `กลายเป็นหิน ${e.sec} วิ: ไม่ขยับ ดาเมจที่ได้รับ -${Math.round(e.dr * 100)}% ฟื้น HP — ตีแรงๆ หรือควบคุมจนเกจเบรกเต็มเพื่อทุบให้แตก`;
    case 'detonate': return `สั่งลูกสมุนทุกตัวระเบิด (${Math.round(e.coef * 100)}% ของพลังโจมตี ใส่ทุกคนรอบตัวมัน)`;
    case 'push': return `กระแทกกระเด็นถอยไปราว ${e.px} หน่วย`;
    case 'reform': return `ลูกสมุนทุกตัวกลับเข้าร่าง ฟื้น HP ${pct1(e.heal)}% ต่อตัว`;
    case 'pledge': return `ทำสัญญาเลือด: โล่ ${Math.round(e.pctMaxHp * 100)}% HP — ทำลายโล่ใน ${e.sec} วิ บอสจะเซ ไม่ทันบอสฟื้น HP และใช้ท่าลงทัณฑ์`;
  }
}

export interface SkillGuide { def: SkillDef; target: string; lines: string[]; scales: StatKey[] }
export function skillGuide(id: string, healer = false): SkillGuide {
  const def = SKILLS[id];
  const scales = new Set<StatKey>();
  for (const e of def.effects) {
    if (e.kind === 'damage') scales.add(e.type === 'magic' ? 'INT' : 'STR');
    if (e.kind === 'heal') scales.add(healer ? 'INT' : 'WIS');
    if (e.kind === 'barrier') scales.add('VIT');
    if (e.kind === 'summon') { scales.add('INT'); scales.add('VIT'); }
  }
  return { def, target: TARGET_TH[def.target], lines: def.effects.map(e => effectText(e, healer)), scales: [...scales] };
}

export interface ClassGuide {
  role: Role; roleTh: string; roleDesc: string;
  range: 'melee' | 'ranged'; position: string;
  primary: StatKey[]; secondary: StatKey[];
  gear: string[];
  fate: { path: FatePath; name: string; color: string; why: string }[];
  skills: SkillGuide[];
  synergy?: { name: string; icon: string; tiers: { n: number; text: string }[] };
  /** what this class carries into PvP only (core/battle.ts pvpKitOf) */
  pvp: string[];
}

const pc = (x: number) => `${Math.round(x * 100)}%`;
/** the PvP-only tools of one class, in plain Thai (the numbers are the ones the fight uses) */
export function pvpLines(classId: string): string[] {
  const c = CLASSES[classId], k = pvpKitOf(classId, c.range === 'melee'), out: string[] = [];
  if (k.arch === 'assassin') out.push(`นักฆ่า: ไม่โดนยั่วยุ ไล่ล่าแนวหลัง พุ่งเงา 1 ครั้ง ตีเป้า HP ต่ำกว่า ${pc(ARCH.assassin.below)} แรงขึ้น ${pc(ARCH.assassin.execute)} ตีโล่แรงขึ้น ${pc(ARCH.assassin.barrier)} HP +${pc(ARCH.assassin.hp)}`);
  if (k.arch === 'ranged') out.push(`นักยิง: ${ARCH.ranged.far ? `ยิงจากไกลแรงขึ้น ${pc(ARCH.ranged.far)} ` : ''}ถอยหนีศัตรูประชิด ยิงนักรบประชิดที่เข้ามาใกล้ให้ช้าลง HP ไม่ต่ำกว่า ${pc(ARCH.ranged.hpFloor)} ของค่าเฉลี่ยในศึก`);
  if (k.arch === 'breaker') out.push(`นักรบทะลวง: ${ARCH.breaker.free ? (ARCH.breaker.tank ? 'ไม่โดนยั่วยุ (ยกเว้นยั่วยุของแทงก์) ' : 'ไม่โดนยั่วยุ ') : ''}${ARCH.breaker.guard ? `ทะลุการลดดาเมจของบัฟป้องกัน ${pc(ARCH.breaker.guard)} ` : ''}ตีโล่แรงขึ้น ${pc(ARCH.breaker.barrier)} HP +${pc(ARCH.breaker.hp)}`);
  const sks = [...c.skills.map(id => SKILLS[id])];
  if (ARCH.breaker.free && ARCH.breaker.tank && c.role === 'Tank' && sks.some(sk => sk?.effects.some(e => e.kind === 'taunt'))) out.push('ยั่วยุของแทงก์ลากนักรบทะลวงได้ด้วย (นักฆ่ายังไม่โดน)');
  if (sks.some(sk => sk?.effects.some(e => e.kind === 'buff' && e.buff === 'reflect'))) out.push(`กระจกสะท้อน: สะท้อนได้ไม่เกิน ${pc(PVP_RULES.reflectCap)} ของ HP สูงสุดผู้ถือต่อครั้ง (หอคอย 10%)`);
  if (k.dps) out.push(`หลังเริ่มท่าไม้ตาย ${ARCH.opening.sec} วินาที เจาะเกราะ/ต้านเวทเพิ่ม ${pc(ARCH.opening.pen)}`);
  if (k.rider === 'elemental') out.push(`ท่าเวทติดหนาวเหน็บ ครบ ${SPELL_RIDER.elemental.stacks} ชั้นแช่แข็ง ${SPELL_RIDER.elemental.freeze} วินาที`);
  if (k.rider === 'arcane') out.push(`ท่าเวทตีโล่แรงขึ้น ${pc(SPELL_RIDER.arcane.bonus)} และทลายโล่ที่เหลือ ${pc(SPELL_RIDER.arcane.burn)}`);
  if (k.rider === 'cosmic') out.push(`ท่าเวททำให้ช้าลง ${+(SPELL_RIDER.cosmic.slow * STATUS_SEC).toFixed(2)} วินาที`);
  if (k.rider === 'holy') out.push(`ท่าเวททำให้มึน ${+(SPELL_RIDER.holy.stun * STATUS_SEC).toFixed(2)} วินาที`);
  const rp = ARCH.repel;
  if (k.back && (rp.knock || rp.chill || rp.freeze || rp.barrier)) out.push(`แนวหลัง ผลักถอย: นักรบประชิดตีโดนครั้งแรก (แล้วทุก ${rp.gap} วินาที) ผลักนักรบประชิดรอบตัวถอยไป${rp.chill ? ` หนาวเหน็บ ${rp.chill} วินาที` : ''}${rp.freeze ? ` แช่แข็ง ${rp.freeze} วินาที` : ''}${rp.barrier ? ` และได้โล่ ${pc(rp.barrier)} ของ HP` : ''}`);
  if (k.back && rp.hpFloor && k.arch !== 'ranged') out.push(`แนวหลัง: ถ้าทีมไม่มีแนวหน้า (ไม่มีอัศวินที่ยั่วยุ) HP ไม่ต่ำกว่า ${pc(rp.hpFloor)} ของค่าเฉลี่ย HP อัศวินในศึก`);
  if (k.back && PVP_RULES.cover) out.push(`แนวหลังที่ทีมมีนักรบประชิด: ดาเมจเวทลดลง ${pc(PVP_RULES.cover)} (ทีมแนวหลังล้วนไม่ลด)`);
  const U = PVP_RULES.unguarded;
  if (k.back && U.lo && c.role !== 'DPS') out.push(`ทีมที่ไม่มีนักรบประชิดเลย: ดาเมจเวท${U.heal ? 'และฮีลจากสกิล' : ''}ลดลง ${pc(U.lo)} ที่ Lv.${PVP_TUNE_LV[0]} ลดลงเรื่อย ๆ จนไม่ลดเลยที่ Lv.${U.to} (สายดาเมจไม่โดน)`);
  if (k.offHand) out.push('ตีและติดสถานะด้วยพลังโจมตีด้านที่สูงกว่า (กายหรือเวท) ส่วนเกราะ/ต้านเวทของเป้ายังนับตามชนิดดาเมจ');
  const G = PVP_RULES.gearHp;
  if (G.lo !== 1 || G.hi !== 1) out.push(`HP ที่อุปกรณ์และโบนัสเพิ่มจากตัวอัศวิน นับ ${pc(G.lo)} ที่ Lv.${PVP_TUNE_LV[0]} ถึง ${pc(G.hi)} ที่ Lv.${PVP_TUNE_LV[1]}`);
  const R = PVP_RULES, front = c.role === 'Tank' || c.family === 'guardian';
  if (front && R.penCap < 0.8 && R.penFront) out.push(`แนวหน้า: เกราะ/ต้านเวทโดนเจาะได้ไม่เกิน ${pc(R.penCap)} (หอคอย 80%)`);
  if (front && (R.ward.res || R.ward.cap)) out.push(`แนวหน้า: ต้านเวทนับ ${pc(1 + R.ward.res)} นับได้ถึง ${CAPS.def + R.ward.cap}`);
  if (front && (R.wall.lane || R.wall.field)) out.push(`ขบวนโล่: ทีมที่มีแนวหน้าตั้งแต่ ${R.wall.min} ตัว ตีแรงขึ้น เลน ${pc(R.wall.lane)} ลาน ${pc(R.wall.field)} ต่อแนวหน้า 1 ตัวตั้งแต่ตัวที่ ${R.wall.min}`);
  if (front && R.firm.min) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.firm.min} ตัว: ไม่โดนยั่วยุของศัตรูลาก${R.firm.seek ? ' ไม่วิ่งเข้าหาตัวที่ยั่วยุก่อน' : ''}${R.firm.pets ? ' (รวมสัตว์อัญเชิญ)' : ''} และท่าพุ่งไม่โดนแนวหน้าศัตรูขวาง${R.firm.field ? '' : ' (เฉพาะเลน)'}`);
  if (front && (R.smash.lane || R.smash.field)) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.smash.min} ตัว: ตีโล่แรงขึ้น เลน ${pc(R.smash.lane)} ลาน ${pc(R.smash.field)} (เฉพาะส่วนที่โล่รับ)`);
  if (front && R.petFree.field && !R.firm.field) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.firm.min} ตัว: ในลานไม่โดนยั่วยุของสัตว์อัญเชิญลาก`);
  if (front && (R.huddle.lane || R.huddle.field)) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.huddle.min} ตัว: โดนเวทหมู่ (ท่าเวทที่โดนหลายตัวพร้อมกัน) เบาลง${R.huddle.lane ? ` เลน ${pc(R.huddle.lane)}` : ''}${R.huddle.field ? ` ลาน ${pc(R.huddle.field)}` : ''}`);
  if (front && (R.aim.evade < 1 || R.aim.hit)) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.aim.min} ตัว: การตีกายภาพเจอการหลบหลีกของเป้าได้ไม่เกิน ${pc(R.aim.evade)}${R.aim.hit ? ` และเข้าเป้าอย่างน้อย ${pc(R.aim.hit)}` : ''}`);
  if (HEFT.per && (c.role === 'Tank' || c.family === 'guardian' || c.role === 'Support')) out.push(`น้ำหนักเกราะ: เกราะ/ต้านเวทส่วนที่เกิน ${CAPS.def} ลดแรงคริติคอลที่โดน (ทุก ${HEFT.per} ลด 100% สูงสุด ${pc(HEFT.max)})`);
  if (CAPS.critDmg < 9 && c.role === 'DPS') out.push(`คริติคอลแรงขึ้นจากอุปกรณ์และโบนัสได้ไม่เกิน +${pc(CAPS.critDmg)} (คริติคอลตีได้ไม่เกิน ${pc(1.5 + CAPS.critDmg)})`);
  const M = PVP_RULES.mend;
  if (M.healLo !== M.heal && sks.some(sk => sk?.effects.some(e => e.kind === 'heal'))) out.push(`ฮีลจากสกิล นับ ${pc(M.healLo)} ที่ Lv.${PVP_TUNE_LV[0]} ถึง ${pc(M.heal)} ที่ Lv.${PVP_TUNE_LV[1]}`);
  const L = PVP_RULES.lsLv;
  if ((L.lo !== 1 || L.hi !== 1) && c.range === 'melee') out.push(`ดูดเลือดจากอุปกรณ์และโบนัส นับ ${pc(L.lo)} ที่ Lv.${PVP_TUNE_LV[0]} ถึง ${pc(L.hi)} ที่ Lv.${PVP_TUNE_LV[1]}`);
  if (sks.some(sk => sk?.effects.some(e => e.kind === 'energy')) && PVP_RULES.spill) out.push(`พลังท่าไม้ตายที่ให้เพื่อนแต่ล้นเกจ กลายเป็นโล่ ${+(100 * PVP_RULES.spill).toFixed(1)}% ของ HP ต่อแต้มที่ล้น`);
  if (PVP_KIT[classId]) out.push('สกิลปรับเฉพาะ PvP: ' + Object.keys(PVP_KIT[classId]).map(id => SKILLS[id]?.name ?? id).join(', ') + ' (ดูหน้ากติกาสมดุล)');
  const mt = PVP_MODE_TUNE[classId];
  if (mt) out.push(`ค่าปรับตามสนาม: เลน ${mt[0] > 0 ? '+' : ''}${pc(mt[0])} ลานประลอง/ตะลุมบอน/ภาคี ${mt[1] > 0 ? '+' : ''}${pc(mt[1])}`);
  const t = k.tune, sg = (x: number) => `${x > 0 ? '+' : ''}${pc(x)}`;
  const gr = pvpGrowthOf(classId);
  if (gr) out.push(`การเติบโตของสกิล PvP ${sg(gr)}: ส่วนที่สกิลและท่าไม้ตายแรงขึ้นจากระดับหายากและเลเวลสกิล ${gr > 0 ? 'มากขึ้น' : 'น้อยลง'} ${pc(Math.abs(gr))} (HP และค่าพลังไม่เปลี่ยน)`);
  if (t) out.push(`ค่าปรับสมดุล PvP (HP พลังโจมตี และพลังรักษา): Lv.${PVP_TUNE_LV[0]} ${sg(t[0])} ถึง Lv.${PVP_TUNE_LV[1]} ${sg(t[1])}`);
  return out;
}

const GEAR_BY_ROLE: Record<Role, string> = {
  DPS: 'ลงทุนกับอาวุธก่อน แล้วหาค่าเสริม พลังโจมตี คริติคอล และเจาะเกราะ',
  Tank: 'ลงทุนกับเกราะและโล่ก่อน แล้วหาค่าเสริม HP เกราะ และต้านเวท',
  Support: 'ต้องรอดให้นานที่สุด หาค่าเสริม HP ลดคูลดาวน์ และพลังรักษา',
  Control: 'ยิ่งใช้สกิลบ่อยยิ่งดี หาค่าเสริม ลดคูลดาวน์ และชาร์จพลัง',
  Summon: 'ลูกสมุนเก่งตาม HP และพลังโจมตีของผู้เรียก หาค่าเสริม INT VIT และลดคูลดาวน์',
  Hybrid: 'ต้องตีให้แรงและยืนให้นาน หาค่าเสริม พลังโจมตี HP และลดคูลดาวน์',
};

export function classGuide(classId: string): ClassGuide {
  const c = CLASSES[classId];
  const healer = false; // knights heal from WIS; only enemy healers scale from magic attack
  const score = (p: FatePath) => PATH_STATS[p].reduce((s, k) => s + (c.primary.includes(k) ? 2 : c.secondary.includes(k) ? 1 : 0), 0)
    + (c.family === 'dark' && p === 'doom' ? 1.5 : 0) + (c.role === 'Tank' && p === 'guardian' ? 1 : 0)
    + (c.role === 'Support' && p === 'divinity' ? 1 : 0) + (c.role === 'Control' && p === 'arcane' ? 1 : 0)
    + (c.role === 'Summon' && p === 'arcane' ? 1 : 0) + (c.role === 'Hybrid' && p === 'war' ? 1 : 0);
  const fate = PATHS.slice().sort((a, b) => score(b.id) - score(a.id)).slice(0, 2).map(p => ({ path: p.id, name: p.name, color: p.color, why: PATH_WHY[p.id] }));
  const syn = SYNERGIES.find(s => s.family === c.family);
  return {
    role: c.role, roleTh: ROLE_INFO[c.role].th, roleDesc: ROLE_INFO[c.role].desc,
    range: c.range, position: c.role === 'Tank' || c.range === 'melee' ? 'แนวหน้า' : 'แนวหลัง',
    primary: c.primary, secondary: c.secondary,
    gear: [`เลือกของที่ให้ ${c.primary.join(' และ ')} ก่อน รองลงมาคือ ${c.secondary.join(' และ ')}`, GEAR_BY_ROLE[c.role]],
    fate,
    skills: c.skills.map((s, i) => {
      const g = skillGuide(s, healer);
      // summoners: a Legendary-or-better or ★3-awakened knight's ultimate also calls a legend (ClassDef.ultX)
      const lg = i === 1 && c.ultX ? SKILLS[c.ultX]?.effects.find(e => e.kind === 'legend') : undefined;
      if (lg) g.lines.push(`ระดับ Legendary ขึ้นไป หรือปลุกพลัง ★3: ${effectText(lg)}`);
      return g;
    }),
    synergy: syn && { name: syn.name, icon: syn.icon, tiers: syn.tiers.map(t => ({ n: t.n, text: t.text })) },
    pvp: pvpLines(classId),
  };
}
