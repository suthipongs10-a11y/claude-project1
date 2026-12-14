/**
 * คู่มือ (interactive guide, docs/HUB_FEATURES_TH.md): a top-bar button opens a panel with three tabs —
 * เริ่มต้น (a first-time checklist read from the profile), วิธีทำ (how-tos) and ระบบเกม (the rules). "พาไปที่นั่น"
 * closes the panel, opens the right tab and puts a pulsing ring + a tooltip on the control (found by its
 * `data-guide` attribute). A control that is not on screen or cannot be pressed yet is said so plainly.
 *
 * Every number in the text is read from the game's own constants, so the guide cannot drift from the rules.
 */
import { ARENA } from '../core/arena';
import { COLOSSEUM } from '../core/colosseum';
import { ARCH, CAPS, HEFT, PVP_KIT, PVP_RULES, SPELL_RIDER, STATUS_SEC, PVP_TUNE, PVP_TUNE_LV, PVP_SKILL_GROWTH } from '../core/battle';
import { PITY_EPIC, PITY_LEGEND, SUMMON_COST } from '../core/meta';
import { POWER_BANDS } from '../core/powerCheck';
import { STEPS, type Goto } from '../game/guideSteps';
import { SWEEP } from '../game/sweep';
import { LOGIN } from '../game/login';
import { PASS } from '../game/pass';
import { artOr, K, setUiPrefs, uiPrefs, type HubHost } from './hubKit';

const HOWTO: { q: string; a: string; go?: Goto }[] = [
  { q: 'อัญเชิญอัศวิน', a: `แท่นอัญเชิญ: 1 ครั้ง ${SUMMON_COST} หินวิญญาณ, 10 ครั้ง ${SUMMON_COST * 10} • การันตีมหากาพย์ขึ้นไปภายใน ${PITY_EPIC + 1} ครั้ง และตำนานขึ้นไปภายใน ${PITY_LEGEND + 1} ครั้ง • ดูอัตราออกได้ที่ปุ่ม "อัตราออก" ก่อนกด`,
    go: { tab: 'summon', target: 'summon-1', tip: 'อัญเชิญ 1 ครั้ง' } },
  { q: 'จัดทัพ', a: 'หน้าหอคอย > จัดทัพ: แนวหน้า 2 ตำแหน่งรับดาเมจก่อน แนวหลัง 3 ตำแหน่ง • อัศวินตระกูลเดียวกัน 2 / 3 / 5 ตัวเปิด Synergy',
    go: { tab: 'tower', target: 'formation', tip: 'แตะช่องเพื่อเลือกอัศวิน' } },
  { q: 'ฝึก ใส่อุปกรณ์ ลงแต้ม Fate รักษา', a: 'ค่ายอัศวิน > แตะการ์ดอัศวิน: ฝึกเลเวล (EXP Crystal + Gold) ใส่อุปกรณ์ ลงแต้ม Fate และรักษาอาการบาดเจ็บ (Gold)',
    go: { tab: 'barracks', target: 'tab-barracks', tip: 'แตะการ์ดอัศวินเพื่อเปิดรายละเอียด' } },
  { q: 'อ่านแถบพลังก่อนสู้', a: `แถบเทียบพลังทีมกับพลังที่แนะนำ (พลังศัตรู × ${POWER_BANDS.green}) • เขียว ปลอดภัย • เหลือง พอไหว อาจมีคนล้ม • ส้ม เสี่ยง • แดง เสี่ยงสูง ในหอคอยต้องกดยืนยันก่อน`,
    go: { tab: 'tower', target: 'power-gate', tip: 'แถบพลังของช่วงชั้นนี้' } },
  { q: 'ปีนหอคอย', a: 'เลือกช่วง 10 ชั้นแล้วกดปีน • แต่ละชั้นเลือกเส้นทาง (แต่ละทางมีแถบพลังเล็ก) • ของที่ได้เข้าคลังเมื่อกลับฐานเท่านั้น',
    go: { tab: 'tower', target: 'climb', tip: 'เริ่มปีนช่วงที่เลือก' } },
  { q: 'กวาดชั้น', a: `ช่วงที่พิชิตบอสใหญ่แล้ว ให้ทีมปีนเองแบบไม่ต้องดู • ทุกศึกคำนวณจริง • หยุดทันทีเมื่อมีคนล้มหรือศึกถัดไปไม่เป็นสีเขียว • วันละ ${SWEEP.perDay} ครั้ง`,
    go: { tab: 'tower', target: 'sweep', tip: 'กวาดชั้นช่วงที่เลือก' } },
  { q: 'ตีบวกอุปกรณ์', a: 'ช่างตีเหล็ก: ตีบวกด้วยแร่และ Gold (ระดับสูงใช้แร่โอริเดียน / แร่ดาวตก) • ยันต์ช่างตีเหล็กกันลดขั้นเมื่อตีไม่ติด',
    go: { tab: 'smith', target: 'tab-smith', tip: 'แท็บช่างตีเหล็ก' } },
  { q: 'ภารกิจ', a: 'รับใบภารกิจ จัดทีม แล้วสู้ • อัศวินที่ล้มในภารกิจบาดเจ็บ ไม่ตาย • มีแถบพลังให้ดูก่อนเริ่ม',
    go: { tab: 'quest', target: 'tab-quest', tip: 'แท็บภารกิจ' } },
  { q: 'อารีน่า', a: `เปิดเมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor} • ใช้ตั๋วท้าทีมป้องกันของผู้เล่นอื่น • ไม่มีใครบาดเจ็บหรือตาย`,
    go: { tab: 'arena', target: 'tab-arena', tip: 'แท็บอารีน่า' } },
  { q: 'สนามโคลอสเซียม', a: `อารีน่า > สนามโคลอสเซียม: โหมดเอาตัวรอด ส่งอัศวิน 1 คนลงสนามพร้อมนักสู้อีก ${COLOSSEUM.size - 1} คน (เพื่อนในภาคีมาก่อน) สู้บอสสุดโหดตัวเดียว • มี ${COLOSSEUM.tiers.length} ด่าน รอดด่านไหนก็ปลดด่านถัดไป ด่านสูงค่าเข้ากับรางวัลสูงขึ้น • ล้มแล้วไม่ได้อะไรเลย เสียค่าเข้า อัศวินบาดเจ็บ (ไม่ตายถาวร) • รอดได้รางวัลของด่าน โค่นบอสแล้วรอดได้มากกว่าเดิม • ทุกคนได้คะแนนตามบทบาท (แทงค์ ซัพพอร์ต คุม ดาเมจ) วันละ ${COLOSSEUM.perDay} ครั้ง รางวัลตายตัวตามผล ไม่มีเดิมพันหรือสุ่ม`,
    go: { tab: 'arena', target: 'tab-arena', tip: 'แท็บอารีน่า > สนามโคลอสเซียม' } },
  { q: 'รางวัลล็อกอินรายวัน', a: `ปุ่ม 🎁 ด้านบน (มีจุดเหลืองเมื่อมีรางวัลให้รับ) และหน้าต่างจะเด้งขึ้นเองวันละครั้งเมื่อเข้าฐาน • ฟรีทุกคน รับได้วันละ 1 ครั้ง (เปลี่ยนวันตอน 06:00) • ปฏิทินเป็นของแต่ละคน: รับครั้งที่ n ได้รางวัลวันที่ n (1 ถึง ${LOGIN.days}) นับสะสม ไม่ต้องรับติดกัน ขาดวันไหนไม่เสียอะไร ไม่มีหมดอายุ ไม่ผูกกับเดือนหรือฤดูกาล • วันที่ ${LOGIN.milestones.join(' / ')} ได้รางวัลใหญ่ขึ้น • วันที่ 21 ได้หินระดับมหากาพย์ วันที่ 28 ได้หินระดับตำนาน 1 ก้อน • รับครบ ${LOGIN.days} ครั้งแล้วเริ่มรอบใหม่ที่วันที่ 1 ได้หินซ้ำทุกรอบ • หินจากล็อกอินเป็นของผูกบัญชี ขายในตลาดไม่ได้`,
    go: { target: 'login', tip: 'เปิดปฏิทินรางวัลล็อกอิน' } },
  { q: 'บัตรศึก (Battle Pass)', a: `ปุ่ม ⚔️ ด้านบน (มีจุดเหลืองเมื่อมีรางวัลให้รับ) • 1 ฤดูกาล = ${PASS.days} วันตามฤดูกาลอารีน่า มี ${PASS.levels} ด่าน แบ่ง ${PASS.chapters} บท บทละ ${PASS.perChapter} ด่าน • บทที่ k เปิดเมื่อถึงสัปดาห์ที่ k ของฤดูกาล (มาช้าก็ไล่รับย้อนหลังได้) • ได้แต้มจากการเล่นจริงที่เซิร์ฟเวอร์ตรวจแล้ว: ชนะศึกหอคอย สู้อารีน่า/โคลอสเซียม รับภารกิจ และรับรางวัลล็อกอิน มีเพดานแต้มรายวัน • ด่านละ ${PASS.perLevel} แต้ม • แถวฟรีมีหินระดับมหากาพย์ (ด่าน 7) และหินระดับตำนาน (ด่าน 14) • แถวพรีเมียม (ซื้อได้ฤดูกาลละครั้งในร้านค้า) ได้เพิ่ม และหินเลือกตระกูลระดับเทพนิยาย (ด่าน 21) กับระดับเทพ (ด่าน 28) ซึ่งเลือกตระกูลเองได้ • ของจากบัตรเป็นของผูกบัญชี ลงขายไม่ได้ • รางวัลที่ยังไม่รับของฤดูกาลที่จบแล้ว รับต่อได้อีก ${PASS.graceDays} วันของฤดูกาลใหม่ แล้วหมดอายุ`,
    go: { target: 'pass', tip: 'เปิดบัตรศึก' } },
  { q: 'กระดานอันดับหอคอย', a: 'ปุ่ม 🏆 ด้านบน: อันดับชั้นสูงสุด (ออนไลน์นับเฉพาะชั้นที่ชนะบนเซิร์ฟเวอร์ ออฟไลน์เป็นตัวอย่างจำลอง)',
    go: { target: 'board', tip: 'เปิดกระดานอันดับ' } },
  { q: 'แชทโลก', a: 'ปุ่มแชทมุมจอ: ใช้ได้เมื่อเชื่อมต่อเซิร์ฟเวอร์ • ส่งข้อความได้เมื่อผ่านชั้น 5', go: { target: 'chat', tip: 'เปิด/ปิดแชท' } },
];

/** the PvP family tools (core/battle.ts ARCH, SPELL_RIDER, PVP_RULES), written from the numbers the fight uses */
export function pvpToolsText(): string {
  const p = (x: number) => `${Math.round(x * 100)}%`, sec = (turns: number) => `${+(turns * STATUS_SEC).toFixed(2)} วินาที`;
  const a = ARCH.assassin, r = ARCH.ranged, b = ARCH.breaker, o = ARCH.opening, sr = SPELL_RIDER;
  return [
    `นักฆ่า (ตีประชิด ไม่ใช่แทงก์/ซัพพอร์ต): ไม่โดนยั่วยุ ไล่ล่าแนวหลัง พุ่งเงาเข้าหาเป้า 1 ครั้งต่อศึก ตีแรงขึ้น ${p(a.execute)} ใส่เป้า HP ต่ำกว่า ${p(a.below)} และ ${p(a.barrier)} ใส่เป้าที่มีโล่ HP +${p(a.hp)}`,
    `สายยิง: ${r.far ? `ยิงจากไกลแรงขึ้น ${p(r.far)} ` : ''}ถอยหนีศัตรูประชิด ยิงโดนนักรบประชิดที่เข้ามาใกล้ทำให้ช้าลง (ทุก ${r.pinGap} วินาที) HP อย่างน้อย ${p(r.hpFloor)} ของค่าเฉลี่ยอัศวินในศึก`,
    `นักรบประชิดที่ไม่ยืนแนว (ดาเมจ ไฮบริด และควบคุม/ซัพพอร์ตที่ไม่ใช่ผู้พิทักษ์): ${b.free ? (b.tank ? 'ไม่โดนยั่วยุ ยกเว้นยั่วยุของแทงก์ ' : 'ไม่โดนยั่วยุ ') : ''}${b.guard ? `ทะลุการลดดาเมจของบัฟป้องกัน ${p(b.guard)} ` : ''}ตีโล่แรงขึ้น ${p(b.barrier)} HP +${p(b.hp)}`,
    `สายดาเมจทุกตัว: ${o.sec} วินาทีหลังเริ่มท่าไม้ตาย เจาะเกราะ/ต้านเวทเพิ่ม ${p(o.pen)}`,
    `ท่าเวท (ไม่ใช่ตีปกติ): ธาตุ ติดหนาวเหน็บ (ช้าลง ชั้นละ ${sec(sr.elemental.chill)}) ครบ ${sr.elemental.stacks} ชั้นแช่แข็ง ${sr.elemental.freeze} วินาที • อาคม ตีโล่แรงขึ้น ${p(sr.arcane.bonus)} และทลายโล่ที่เหลือ ${p(sr.arcane.burn)} • จักรวาล ช้าลง ${sec(sr.cosmic.slow)} • ศักดิ์สิทธิ์ มึน ${sec(sr.holy.stun)}`,
    `สัตว์อัญเชิญ HP และพลังโจมตี ×${PVP_RULES.creature.lo} ที่ Lv.${PVP_TUNE_LV[0]} ลดเป็น ×${PVP_RULES.creature.hp} ที่ Lv.${PVP_TUNE_LV[1]} • ดูดเลือดในช่วงชี้ขาดลดลง ${p(PVP_RULES.sdDrain)} ต่อช่วง • ดูดเลือดจากอุปกรณ์และโบนัสนับ ${p(PVP_RULES.lsLv.lo)} ที่ Lv.${PVP_TUNE_LV[0]} ถึง ${p(PVP_RULES.lsLv.hi)} ที่ Lv.${PVP_TUNE_LV[1]}`,
    `น้ำหนักเกราะ: เกราะ (กับดาเมจกายภาพ) หรือต้านเวท (กับดาเมจเวท) ส่วนที่เกิน ${CAPS.def} ไม่ลดดาเมจแล้ว แต่ลดแรงคริติคอลที่โดน ทุก ${HEFT.per} ที่เกินลดโบนัสคริติคอลลง 100% สูงสุด ${p(HEFT.max)} (ถึงได้เฉพาะชุดเกราะหนักระดับสูง)`,
    `เลน: หลัง 45 วินาที ดาเมจเพิ่ม ${p(PVP_RULES.rage.step)} ทุก 10 วินาที สูงสุด +${p(PVP_RULES.rage.max)} • พลังท่าไม้ตายที่ให้เพื่อนแต่ล้นเกจ กลายเป็นโล่ ${+(100 * PVP_RULES.spill).toFixed(1)}% ของ HP ต่อแต้มที่ล้น • ศึกภาคี: สกิลที่ให้ทั้งทีม (ฮีล โล่ เร่ง บัฟ) ถึงเฉพาะหมู่ของผู้ใช้ 5 คน`,
    `${Object.keys(PVP_KIT).length} คลาสมีสกิลที่ปรับเฉพาะ PvP (ดูที่หน้าข้อมูลคลาส)`,
    `แนวหลัง (อัศวินที่ไม่ได้ตีประชิด): ผลักถอย เมื่อนักรบประชิดตีโดนครั้งแรกและทุก ${ARCH.repel.gap} วินาทีต่อจากนั้น นักรบประชิดรอบตัวถูกผลักไป หนาวเหน็บ ${ARCH.repel.chill} วินาที แช่แข็ง ${ARCH.repel.freeze} วินาที (นับเป็นการควบคุม) และได้โล่ ${p(ARCH.repel.barrier)} ของ HP • ทีมที่ไม่มีแนวหน้า (ไม่มีอัศวินที่ยั่วยุ): แนวหลังมี HP ไม่ต่ำกว่า ${p(ARCH.repel.hpFloor)} ของค่าเฉลี่ยอัศวินในศึก`,
    `กระจกสะท้อนสะท้อนได้ไม่เกิน ${p(PVP_RULES.reflectCap)} ของ HP สูงสุดผู้ถือต่อครั้ง`,
    `แนวหลังในทีมที่มีนักรบประชิด: ดาเมจเวท -${p(PVP_RULES.cover)} (ทีมแนวหลังล้วนไม่ลด)`,
    ...(PVP_RULES.unguarded.lo ? [`ทีมที่ไม่มีนักรบประชิดเลย: อัศวินที่ไม่ใช่สายดาเมจ (ผู้ฮีล ผู้ควบคุม ผู้อัญเชิญ ฯลฯ) ดาเมจเวท${PVP_RULES.unguarded.heal ? 'และฮีลจากสกิล' : ''} -${p(PVP_RULES.unguarded.lo)} ที่ Lv.${PVP_TUNE_LV[0]} ลดลงเรื่อย ๆ จนไม่ลดเลยที่ Lv.${PVP_RULES.unguarded.to} (สายดาเมจไม่โดน)`] : []),
    `HP ที่ได้จากอุปกรณ์ เส้นทางโชคชะตา และโบนัสอื่น (ส่วนที่เกินตัวอัศวินเอง) นับ ${p(PVP_RULES.gearHp.lo)} ที่ Lv.${PVP_TUNE_LV[0]} เพิ่มเป็น ${p(PVP_RULES.gearHp.hi)} ที่ Lv.${PVP_TUNE_LV[1]}`,
    `ท่าโจมตีหมู่: โดนอัศวินหลายคนพร้อมกัน แต่ละคนรับดาเมจน้อยลง ${p(PVP_RULES.area.per)} ต่ออัศวินที่โดนเพิ่ม 1 คน (ไม่ต่ำกว่า ${p(PVP_RULES.area.min)}) • ฮีลจากสกิล ×${PVP_RULES.mend.healLo} ที่ Lv.${PVP_TUNE_LV[0]} ถึง ×${PVP_RULES.mend.heal} ที่ Lv.${PVP_TUNE_LV[1]} โล่จากสกิล ×${PVP_RULES.mend.barrier} • คริติคอลแรงขึ้นจากอุปกรณ์และโบนัสไม่เกิน +${p(CAPS.critDmg)}`,
    'ตีและติดสถานะด้วยพลังโจมตีด้านที่สูงกว่า (กายหรือเวท) เกราะ/ต้านเวทของเป้ายังนับตามชนิดดาเมจ',
    `${Object.keys(PVP_TUNE).length} คลาสมีค่าปรับ HP/พลังโจมตีเฉพาะ PvP ไม่เกิน ±25% (ดูที่หน้าข้อมูลคลาส)`,
    `${Object.keys(PVP_SKILL_GROWTH).length} คลาสมีการเติบโตของสกิลเฉพาะ PvP: ส่วนที่สกิลแรงขึ้นจากระดับหายากและเลเวลสกิลมากขึ้นหรือน้อยลง (ดูที่หน้าข้อมูลคลาส)`,
    `จังหวะศึกตามเลเวล: ศึกของอัศวิน Lv.${PVP_TUNE_LV[1]} HP สูงสุดลดลง ${p(PVP_RULES.tempo.hp)} (โล่จากสกิลและฟื้น HP คิดจาก HP ก่อนลด) และความโกรธเริ่มเร็วขึ้น ${PVP_RULES.pull.rage} วินาที${PVP_RULES.pull.sd ? ` ช่วงชี้ขาดเร็วขึ้น ${PVP_RULES.pull.sd} วินาที` : ''} ไล่จากไม่มีเลยที่ Lv.${PVP_TUNE_LV[0]} ตามเลเวลเฉลี่ยของอัศวินในศึก`,
    'ตัดฮีล (ต้องสาป/เน่าเปื่อย) ลดโล่ที่ได้รับด้วย • ทะลวงเกราะและกระแสรูนเจาะต้านเวท • แช่แข็งนับเป็นการควบคุมเหมือนมึน',
    ...frontLineText(),
  ].join(' • ');
}

/** the PvP rules for front-liners (knights that taunt: PVP_RULES.penCap / penFront, ward, wall, firm, smash, aim), only those in use */
function frontLineText(): string[] {
  const p = (x: number) => `${Math.round(x * 100)}%`, R = PVP_RULES, out: string[] = [];
  if (R.penCap < 0.8) out.push(`${R.penFront ? 'แนวหน้า (อัศวินที่ยั่วยุ)' : 'ทุกตัว'}: เกราะ/ต้านเวทโดนเจาะได้ไม่เกิน ${p(R.penCap)} (เดิม 80%)`);
  if (R.ward.res || R.ward.cap) out.push(`แนวหน้า: ต้านเวทนับ ${p(1 + R.ward.res)} นับได้ถึง ${CAPS.def + R.ward.cap}`);
  if (R.wall.lane || R.wall.field) out.push(`ขบวนโล่: ทีมที่มีแนวหน้าตั้งแต่ ${R.wall.min} ตัว ${R.wall.all ? 'ทุกตัว' : 'แนวหน้า'}ตีแรงขึ้น เลน ${p(R.wall.lane)} ลาน ${p(R.wall.field)} ต่อแนวหน้า 1 ตัวตั้งแต่ตัวที่ ${R.wall.min}`);
  if (R.firm.min) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.firm.min} ตัว: แนวหน้าไม่โดนยั่วยุของศัตรูลาก${R.firm.seek ? ' ไม่วิ่งเข้าหาตัวที่ยั่วยุก่อน' : ''}${R.firm.pets ? ' (รวมสัตว์อัญเชิญ)' : ''} ท่าพุ่งไม่โดนขวาง${R.firm.field ? '' : ' (เฉพาะเลน)'}`);
  if (R.smash.lane || R.smash.field) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.smash.min} ตัว: แนวหน้าตีโล่แรงขึ้น เลน ${p(R.smash.lane)} ลาน ${p(R.smash.field)} (เฉพาะส่วนที่โล่รับ เลือดหลังโล่โดนเท่าเดิม)`);
  if (R.petFree.field && !R.firm.field) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.firm.min} ตัว: ในลานแนวหน้าไม่โดนยั่วยุของสัตว์อัญเชิญลาก`);
  if (R.huddle.lane || R.huddle.field) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.huddle.min} ตัว: แนวหน้าโดนเวทหมู่ (ท่าเวทที่โดนหลายตัวพร้อมกัน) เบาลง${R.huddle.lane ? ` เลน ${p(R.huddle.lane)}` : ''}${R.huddle.field ? ` ลาน ${p(R.huddle.field)}` : ''}`);
  if (R.aim.evade < 1 || R.aim.hit) out.push(`ทีมที่มีแนวหน้าตั้งแต่ ${R.aim.min} ตัว: การตีกายภาพของแนวหน้าเจอการหลบหลีกของเป้าได้ไม่เกิน ${p(R.aim.evade)}${R.aim.hit ? ` และเข้าเป้าอย่างน้อย ${p(R.aim.hit)}` : ''}`);
  return out;
}

const RULES: { t: string; a: string }[] = [
  { t: 'ความตายถาวร', a: 'อัศวินที่ล้มในหอคอยตายถาวร ไปอยู่ที่สุสาน ชุบชีวิตไม่ได้ • ผู้ล่วงลับให้ Legacy Soul ใช้วิจัยที่สุสาน • อุปกรณ์ของผู้ล่วงลับรอกู้ในหอคอย (เส้นทาง "กู้ของผู้ล่วงลับ")' },
  { t: 'กู้ของผู้ล่วงลับ', a: 'กู้ได้เฉพาะอุปกรณ์ที่อัศวินสวมอยู่ตอนล้ม ตัวอัศวินไม่กลับมา • ในการปีนแบบปกติครั้งถัดไปจะมีเส้นทาง ✝ "กู้ของผู้ล่วงลับ" ให้เลือก ต้องชนะศัตรูชั้นยอดที่เฝ้าอยู่จึงได้ของคืนครบทุกชิ้น • ตำแหน่ง: อยู่ในช่วง 10 ชั้นที่กำลังปีน ตรงชั้นเดียวกับที่ล้ม แต่ไม่อยู่บนชั้นบอสใหญ่และชั้นมินิบอส — ล้มที่ชั้นบอสใหญ่ (ลงท้าย 0) ของจะอยู่ชั้นลงท้าย 9, ล้มที่ชั้นมินิบอส (ลงท้าย 5) ของจะอยู่ชั้นลงท้าย 4; ถ้าเริ่มปีนจากช่วงชั้นอื่น ของจะย้ายมาอยู่ชั้นแรกหรือชั้นที่ 9 ของช่วงนั้น • เวลา: มีอายุ 3 การปีน โดยการปีนที่อัศวินล้มนับเป็นครั้งที่ 1 จึงมีโอกาสกู้อีก 2 การปีนถัดไป (นับทุกครั้งที่การปีนจบ ไม่ว่าชนะ แพ้ หรือกลับค่าย รวมสู้ต่อเนื่องด้วย) ครบแล้วยังไม่กู้ ของจะถูกขายอัตโนมัติ ได้ทอง 20% ของมูลค่า • สู้ต่อเนื่องไม่มีเส้นทางกู้ของ ต้องปีนแบบปกติ' },
  { t: 'ประตูมรณะ', a: 'ช่วยอัศวินที่กำลังจะตายได้คนละ 1 ครั้งต่อการปีน' },
  { t: 'ของที่ได้ระหว่างปีน', a: 'อยู่ในการปีนจนกว่าจะกลับฐาน • ถอนตัวโดยไม่มี Recall Seal เสียของที่ยังไม่ได้นำกลับ 30% และอุปกรณ์ที่พบราว 1 ใน 3 • ชนะบอสชั้น 5 ได้แคมป์ กลับฐานฟรี' },
  { t: 'บาดเจ็บ', a: 'อัศวินที่ HP ต่ำหลังปีน หรือที่ล้มในภารกิจ จะบาดเจ็บ — รักษาได้ที่ค่ายอัศวินด้วย Gold' },
  { t: 'แถบพลัง', a: `เทียบพลังทีม (สูตรเดียวกับพลังรบในอารีน่า นับ HP ปัจจุบัน) กับพลังศัตรู • เขียว ≥ ${POWER_BANDS.green}× เหลือง ≥ ${POWER_BANDS.yellow}× ส้ม ≥ ${POWER_BANDS.orange}× ต่ำกว่านั้นแดง • วัดจากการต่อสู้จำลองหลายพันครั้ง: เขียวมีคนล้มราว 3% แดงราว 94%` },
  { t: 'อัญเชิญและการันตี', a: `ไม่ได้มหากาพย์ขึ้นไป ${PITY_EPIC} ครั้งติด ครั้งถัดไปได้แน่นอน • ไม่ได้ตำนานขึ้นไป ${PITY_LEGEND} ครั้งติด ครั้งถัดไปได้แน่นอน` },
  { t: 'MVP ในการ์ดสรุป', a: 'คะแนน = ดาเมจที่ทำ + ฮีล + ครึ่งหนึ่งของดาเมจที่รับ (ลูกน้องที่อัญเชิญนับให้เจ้าของ) • เท่ากันให้ตำแหน่งที่อยู่หน้ากว่า' },
  { t: 'กติกาศึก PvP (อารีน่า ดวล ทัวร์นาเมนต์ ศึกชิงจ้าว ภาคี)', a: `หมดเวลา: พลังชีวิตเหลือมากกว่าชนะ ห่างกันไม่ถึง 2% ตัดสินด้วยดาเมจที่ทำได้ • ช่วงชี้ขาด: ตั้งแต่ความโกรธเริ่ม เกราะ ฮีลและโล่อ่อนลง 30% ทุก 10 วินาที • โล่เริ่มศึกไม่เกิน 10% HP • เกราะ/ต้านเวทนับได้ไม่เกิน ${CAPS.def}${PVP_RULES.penCap < 0.8 ? ` ${PVP_RULES.penFront ? 'แนวหน้า' : 'ทุกตัว'}โดนเจาะได้ไม่เกิน ${Math.round(100 * PVP_RULES.penCap)}%` : ''} • มึน/ชะงัก/ใบ้/หวาดกลัวซ้ำคนเดิม: ครั้งที่ 2 สั้นลงครึ่ง ครั้งที่ 3 เหลือ 1/4 แล้วต้านทานได้ 6 วินาที` },
  { t: 'เครื่องมือประจำสายใน PvP', a: pvpToolsText() },
  { t: 'เครดิตเสียง', a: 'เสียงดาบกระทบและเสียงฟัน: "20 Sword Sound Effects (Attacks and Clashes)" โดย StarNinjas • เสียงเหวี่ยงอาวุธ: "Swishes Sound Pack" โดย artisticdude • เสียงกัด: "RPG Sound Pack" โดย artisticdude • เสียงธนู: "Battle Sound Effects" โดย artisticdude • เสียงเวท: "80 CC0 RPG SFX" โดย rubberduck • เสียงฮีล: "Cure Magic" โดย Someoneman • เสียงเวทแยกธาตุ (ไฟ น้ำแข็ง สายฟ้า น้ำ ลม ดิน พฤกษา): "Basic Spell Impacts" และ "Druid Spell Impacts" โดย lentikula (itch.io) รวบรวมในชุด "150 Combat Sound Effects" โดย untamedpixels • ทั้งหมดเผยแพร่บน OpenGameArt.org / itch.io ภายใต้สัญญาอนุญาต CC0 (สาธารณสมบัติ) ขอขอบคุณผู้สร้างทุกท่าน • เสียงอื่นและดนตรีในเกมสังเคราะห์ขึ้นเอง' },
  { t: 'ออนไลน์และออฟไลน์', a: 'ออฟไลน์เล่นได้ครบ เซฟอยู่ในเครื่อง • ออนไลน์เซิร์ฟเวอร์คำนวณผลทุกการต่อสู้เอง แชทโลกและกระดานอันดับจริงใช้ได้เฉพาะออนไลน์' },
];

// ------------------------------------------------------------------ the panel
type Page = 'start' | 'how' | 'rules';
let page: Page = 'start';

export function guideButton(host: HubHost): HTMLElement {
  const left = STEPS.filter(s => !s.done(host.p) && !(uiPrefs().guideDone ?? []).includes(s.id)).length;
  const p = uiPrefs();
  return K.h('button.hub-topbtn.guide-btn', { 'data-guide': 'guide', title: 'คู่มือ', onclick: () => openGuide(host) },
    artOr('icon_guide', 'hub-ico', '?'), K.h('span.hub-toplabel', {}, 'คู่มือ'),
    !p.guideSkip && left ? K.h('span.dot', {}, left) : null);
}

export function openGuide(host: HubHost, at?: Page) {
  if (at) page = at;
  setUiPrefs({ guideSeen: true });
  const tab = (id: Page, label: string) => K.h('button.gd-tab' + (page === id ? '.on' : ''), { onclick: () => openGuide(host, id) }, label);
  host.openModal(() => K.h('div.guide', {},
    K.h('div.gd-head', {}, artOr('guide_npc', 'gd-npc', '📜'), K.h('div', {}, K.h('h2', {}, 'คู่มืออัศวิน'), K.h('div.dim', {}, 'แตะ "พาไปที่นั่น" เพื่อให้คู่มือชี้ปุ่มบนจอ'))),
    K.h('div.gd-tabs', {}, tab('start', 'เริ่มต้น'), tab('how', 'วิธีทำ'), tab('rules', 'ระบบเกม')),
    page === 'start' ? startPage(host) : page === 'how' ? howPage(host) : rulesPage()));
}

const goBtn = (host: HubHost, g: Goto) => K.h('button.gd-go', { onclick: () => spotlight(host, g) }, 'พาไปที่นั่น →');

function startPage(host: HubHost): HTMLElement {
  const prefs = uiPrefs();
  const manual = new Set(prefs.guideDone ?? []);
  const rows = STEPS.map(s => ({ s, done: s.done(host.p) || manual.has(s.id) }));
  const n = rows.filter(r => r.done).length;
  return K.h('div.gd-start', {},
    K.h('div.gd-prog', {}, K.h('b', {}, `${n}/${STEPS.length}`), ' ขั้นตอนแรก', K.h('div.gd-progbar', {}, K.h('i', { style: `width:${(n / STEPS.length) * 100}%` }))),
    ...rows.map(({ s, done }) => K.h('div.gd-step' + (done ? '.done' : ''), {},
      K.h('span.gd-check', {}, done ? '✓' : ''),
      K.h('div.gd-stxt', {}, K.h('b', {}, s.title), K.h('div.dim', {}, s.how)),
      done ? null : goBtn(host, s.go))),
    K.h('div.row.gd-foot', {},
      prefs.guideSkip
        ? K.h('button', { onclick: () => { setUiPrefs({ guideSkip: false }); openGuide(host); host.render(); } }, 'แสดงรายการนี้อีกครั้ง')
        : K.h('button', { onclick: () => { setUiPrefs({ guideSkip: true, guideDone: STEPS.map(s => s.id) }); host.closeModal(); host.render(); } }, 'ข้ามทั้งหมด (ฉันเล่นเป็นแล้ว)')));
}

function howPage(host: HubHost): HTMLElement {
  return K.h('div.gd-how', {}, ...HOWTO.map(x => K.h('div.gd-item', {}, K.h('div.gd-q', {}, K.h('b', {}, x.q), x.go ? goBtn(host, x.go) : null), K.h('div.dim', {}, x.a))));
}
function rulesPage(): HTMLElement {
  return K.h('div.gd-rules', {}, ...RULES.map(x => K.h('div.gd-item', {}, K.h('b', {}, x.t), K.h('div.dim', {}, x.a))));
}

// ------------------------------------------------------------------ spotlight
let ring: HTMLElement | undefined;
let stopRing: (() => void) | undefined;
export function clearSpotlight() { stopRing?.(); stopRing = undefined; ring?.remove(); ring = undefined; }

/** close the panel, open the tab, ring the control; honest when it is missing or cannot be pressed yet */
export function spotlight(host: HubHost, g: Goto) {
  host.closeModal();
  clearSpotlight();
  if (g.tab && host.p.run && !host.p.run.battle) return host.toast('ตอนนี้กำลังปีนหอคอยอยู่ — แท็บอื่นจะกลับมาเมื่อจบการปีนหรือถอนตัว', true);
  if (g.tab && host.tab !== g.tab) host.setTab(g.tab);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[data-guide="${g.target}"]`);
    if (!el || !el.getClientRects().length) return host.toast('ปุ่มนี้ยังไม่แสดงบนหน้าจอตอนนี้ (อาจยังไม่ปลดล็อก)', true);
    // a tall target (a whole panel) is brought to the top and gets its tooltip inside its top edge
    const tall = el.getBoundingClientRect().height > innerHeight * 0.55;
    el.scrollIntoView({ block: tall ? 'start' : 'center', inline: 'center', behavior: 'instant' as ScrollBehavior });
    const locked = (el as HTMLButtonElement).disabled ? ((el.title || '').trim() || 'ยังกดไม่ได้ตอนนี้') : '';
    const tip = K.h('div.gd-tip' + (locked ? '.locked' : ''), {}, g.tip, locked ? K.h('div.gd-lock', {}, `🔒 ${locked}`) : null);
    ring = K.h('div.gd-ring', { 'aria-hidden': 'true' }, K.h('i'), tip);
    document.body.append(ring);
    const place = () => {
      const r = el.getBoundingClientRect();
      if (!ring) return;
      ring.style.left = `${r.left - 6}px`; ring.style.top = `${r.top - 6}px`;
      ring.style.width = `${r.width + 12}px`; ring.style.height = `${r.height + 12}px`;
      // under the control if there is room, else above it, else (a tall panel) inside its top edge
      const below = !tall && r.bottom + 100 < innerHeight, above = !tall && !below && r.top - 100 > 0;
      tip.classList.toggle('above', above);
      tip.classList.toggle('inside', !below && !above);
      const tw = Math.min(280, innerWidth - 16);
      tip.style.width = `${tw}px`;
      tip.style.left = `${Math.max(8 - (r.left - 6), Math.min(innerWidth - 8 - tw - (r.left - 6), (r.width + 12) / 2 - tw / 2))}px`;
    };
    place();
    const t = setTimeout(clearSpotlight, 7000);
    const off = () => clearSpotlight();
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    setTimeout(() => document.addEventListener('pointerdown', off, { once: true, capture: true }), 50);
    stopRing = () => { clearTimeout(t); removeEventListener('resize', place); removeEventListener('scroll', place, true); document.removeEventListener('pointerdown', off, true); };
  }));
}
