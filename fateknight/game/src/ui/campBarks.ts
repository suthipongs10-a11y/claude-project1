/**
 * Short lines knights say at camp (ค่ายอัศวิน), shown now and then in a speech bubble. Presentation only.
 * Picked by what the knight is doing, the time of day, whether they are hurt and their family; a line is
 * never repeated until the pool for that moment runs dry. Add lines freely: keep them short (they sit in a
 * small bubble on a phone) and in the camp's tone, friendly and a little proud, never crude.
 */
import type { StationId } from './campPlan';

export const BARKS: Record<StationId | 'any' | 'night' | 'hurt' | 'team', string[]> = {
  any: [
    'วันนี้อากาศดีนะ',
    'ดาบต้องคม ใจต้องนิ่ง',
    'ได้ข่าวว่าหอคอยชั้นบนมีของดี',
    'ใครเห็นสมุดจดของข้าบ้าง',
    'อีกเดี๋ยวก็ถึงเวลาอาหาร',
    'ค่ายเราคึกคักขึ้นทุกวัน',
  ],
  dummy: [
    'อีกร้อยครั้ง!',
    'หุ่นตัวนี้ทนกว่าที่คิด',
    'ท่านี้ยังช้าไปนิด',
    'ฟัน! ถอย! ฟันอีก!',
    'ไม่มีใครเก่งได้โดยไม่ซ้อม',
  ],
  spar: [
    'เอาจริงหน่อยสิ!',
    'การ์ดตกแล้วนะ',
    'ดีมาก อีกยก!',
    'ข้าไม่ออมมือให้หรอก',
    'ซ้อมแค่นี้ อย่าให้ใครเจ็บล่ะ',
  ],
  watch: [
    'ท่านั้นสวยมาก!',
    'ข้าพนันข้างซ้าย',
    'ระวังเท้าหน่อย!',
    'ยกต่อไปข้าขอลงบ้าง',
  ],
  sentry: [
    'ทุกอย่างปกติ',
    'ประตูนี้ไม่มีใครผ่านไปง่าย ๆ',
    'เปลี่ยนเวรอีกไม่นาน',
  ],
  range: [
    'ลมพัดจากซ้าย... ได้เลย',
    'กลางเป้า!',
    'เกือบไปแล้ว อีกนัด',
    'หายใจออก แล้วปล่อย',
    'เป้าตรงนั้นเริ่มพรุนแล้ว',
  ],
  fire: [
    'ไฟอุ่นดีจัง',
    'เล่าเรื่องหอคอยให้ฟังหน่อย',
    'ซุปหม้อนี้ใครทำ อร่อยนะ',
    'พักก่อน พรุ่งนี้ค่อยว่ากันใหม่',
    'ขอนั่งด้วยคนสิ',
  ],
  forge: [
    'ช่างบอกว่าดาบเล่มนี้ตีบวกต่อได้อีก',
    'เสียงค้อนนี่ฟังแล้วใจชื้น',
    'ขอเกราะที่เบากว่านี้สักชุด',
    'ระวังสะเก็ดไฟนะ',
  ],
  board: [
    'มีภารกิจใหม่ติดประกาศแล้ว',
    'ภารกิจนี้ค่าจ้างดีนะ',
    'ใครจะไปกับข้าบ้าง',
  ],
  tent: [
    'ขอพักสายตาแป๊บ',
    'เดี๋ยวกลับมานะ',
  ],
  wander: [
    'เดินยืดเส้นยืดสายหน่อย',
    'ธงค่ายปลิวสวยดี',
    'ประตูหอคอยเปิดรออยู่',
  ],
  night: [
    'ดาวเต็มฟ้าเลยคืนนี้',
    'ใครเข้าเวรยามก่อน',
    'คืนนี้เงียบดีนะ',
    'ดับไฟก่อนนอนด้วยล่ะ',
  ],
  hurt: [
    'แผลยังไม่หายดี ขอพักก่อน',
    'โอ๊ย... ค่อย ๆ เดิน',
    'หมอบอกให้นอนนิ่ง ๆ',
  ],
  team: [
    'ทัพพร้อมเมื่อไหร่ก็ไปได้',
    'ชั้นต่อไปของหอคอยรอเราอยู่',
    'ทีมนี้ข้าไว้ใจ',
  ],
};

/** a family's own flavour (optional, a few families) */
export const FAMILY_BARKS: Record<string, string[]> = {
  holy: ['ขอแสงนำทางพวกเรา'],
  dark: ['ความมืดก็มีวินัยของมัน'],
  dragon: ['มังกรไม่ก้มหัวให้ใคร'],
  eastern: ['จิตนิ่ง ดาบก็นิ่ง'],
  mechanical: ['เฟืองฝั่งซ้ายต้องหยอดน้ำมันแล้ว'],
  beast: ['ได้กลิ่นฝนมาแต่ไกล'],
  spirit: ['วิญญาณบรรพชนเฝ้าดูอยู่'],
  cosmic: ['ดวงดาวเรียงตัวดีคืนนี้'],
  mounted: ['ม้าของข้าอยากออกวิ่งแล้ว'],
  arcane: ['รูนบทนี้ยังท่องไม่คล่อง'],
};

export interface BarkCtx { st: StationId; night: boolean; hurt: boolean; team: boolean; family: string }

/** the candidate lines for a moment (the scene draws one, skipping the ones it said lately) */
export function barkPool(c: BarkCtx): string[] {
  if (c.hurt) return [...BARKS.hurt, ...BARKS.fire.slice(0, 1)];
  const out = [...BARKS[c.st], ...BARKS.any];
  if (c.night) out.push(...BARKS.night);
  if (c.team) out.push(...BARKS.team);
  if (FAMILY_BARKS[c.family]) out.push(...FAMILY_BARKS[c.family]);
  return out;
}

/** every line (for the count check) */
export const ALL_BARKS = [...new Set([...Object.values(BARKS).flat(), ...Object.values(FAMILY_BARKS).flat()])];
