/**
 * The tower is climbed in 10-floor stretches (tower.ts SEGMENT). Each stretch has its own zone, floor names,
 * regular enemy mix, mini-boss (local floor 5) and big boss (local floor 10), boss previews and arenas.
 * Past the last stretch written here the content cycles from the first one again, deeper and stronger
 * (stats come from the absolute floor, core/battle.ts enemyStatFactor).
 */

/** what the climb screen shows about the boss ahead */
export interface BossPreview { name: string; moves: string[]; counter: string }

export interface StretchDef {
  id: string;
  /** zone name on the tower gate (Thai) */
  zone: string;
  /** names of local floors 1-10 */
  floors: string[];
  /** encounter ids per local floor (1-4, 6-9); the boss floors use miniBoss / bigBoss */
  enc: Record<number, string[]>;
  miniBoss: string;
  bigBoss: string;
  mini: BossPreview;
  big: BossPreview;
  /** painted arena per kind of fight (presentation only), with an optional tint over the painting */
  bg: { early: string; late: string; mini: string; big: string; tint?: number };
}

export const STRETCHES: StretchDef[] = [
  {
    id: 'woods', zone: 'ป่ากระซิบ',
    floors: ['ป่ากระซิบ I', 'ป่ากระซิบ II', 'ป่ากระซิบ III', 'ป่ากระซิบ IV', 'ป่ากระซิบ V — Thorn Knight',
      'พงลึก VI', 'พงลึก VII', 'พงลึก VIII', 'พงลึก IX — ลานพักก่อนบอส', 'ยอดพงหนาม X — Briar Warden'],
    enc: { 1: ['F1_A', 'F1_B'], 2: ['F2_A', 'F2_B'], 3: ['F3_A', 'F3_B'], 4: ['F4_A', 'F4_B'],
      6: ['F6_A', 'F6_B'], 7: ['F7_A', 'F7_B'], 8: ['F8_A', 'F8_B'], 9: ['F9_A'] },
    miniBoss: 'F5_BOSS', bigBoss: 'F10_BOSS',
    mini: { name: 'Thorn Knight — อัศวินหนาม', moves: ['Thorn Charge: พุ่งชนแนวหน้า + พิษ 2'], counter: 'แทงก์แนวหน้ารับไว้ • สกิลควบคุมช่วงง้าง (⚠) ทำให้เซ' },
    big: { name: 'Briar Warden — ผู้พิทักษ์พงหนาม', moves: ['Briar Cleave: พุ่งฟันแนวหน้า + พิษ 2', 'Root Snare: รากรัดทั้งทีม + ช้าลง', 'Thorn Lance: หอกหนามเจาะแนวหลัง', 'HP 60% / 30%: Briar Bloom พิษทั้งทีม และท่าถี่ขึ้น'], counter: 'พาลาดิน/ล้างพิษ ช่วยมาก • แนวหลังควร HP สูง • เก็บท่าไม้ตายไว้ช่วงท้าย' },
    bg: { early: 'battle_hall', late: 'battle_deep', mini: 'battle_top', big: 'battle_throne' },
  },
  {
    id: 'wilds', zone: 'ป่าเขี้ยวเทา',
    floors: ['ป่าเขี้ยวเทา I', 'ป่าเขี้ยวเทา II', 'ป่าเขี้ยวเทา III', 'ป่าเขี้ยวเทา IV', 'ปลักหมูป่า V — มินิบอส Ironhide',
      'ทุ่งจันทร์หอน VI', 'ทุ่งจันทร์หอน VII', 'ทุ่งจันทร์หอน VIII', 'ทุ่งจันทร์หอน IX — ลานพักก่อนบอส', 'ผาจ่าฝูง X — บอสใหญ่ Grayfang'],
    enc: { 1: ['W1_A', 'W1_B'], 2: ['W2_A', 'W2_B'], 3: ['W3_A', 'W3_B'], 4: ['W4_A', 'W4_B'],
      6: ['W6_A', 'W6_B'], 7: ['W7_A', 'W7_B'], 8: ['W8_A', 'W8_B'], 9: ['W9_A'] },
    miniBoss: 'W5_BOSS', bigBoss: 'W10_BOSS',
    mini: { name: 'Ironhide — ราชาหมูป่าเกราะเหล็ก', moves: ['Lane Charge: พุ่งชนแนวหลัง + มึนงง — แทงก์ (โล่/ยั่วยุ) ขวางได้ แล้วมันจะเซเอง', 'Tusk Gore: ขวิดแนวหน้า + เกราะแตก', 'Mud Roll: กลิ้งโคลนทั้งทีม + ช้าลง ตาพร่า', 'HP 50%: Iron Fury เกราะหนา พลังโจมตีขึ้น ท่าถี่ขึ้น'], counter: 'พาแทงก์ไปด้วย = ท่าพุ่งชนกลายเป็นจังหวะเปิด • สกิลควบคุมช่วงง้าง (⚠) ทำให้เซ' },
    big: { name: 'Grayfang — จ่าฝูงเขี้ยวเทา', moves: ['Pounce: กระโจนใส่แนวหลัง + อ่อนแรง', 'Rending Bite: กัดฉีกแนวหน้า 2 ครั้ง + เกราะแตก', 'Pack Howl: หอนเรียกพลัง — ทั้งฝูงโจมตีแรงขึ้นตามจำนวนที่ยังยืนอยู่ (ทบได้)', 'HP 60% / 30%: เรียกลูกหมาป่า 2 ตัว และท่าถี่ขึ้น'], counter: 'ฆ่าลูกฝูงก่อนหอน • ขัดจังหวะท่าหอน (⚠) ด้วยสกิลควบคุม • ท่าโจมตีหมู่ช่วยมาก' },
    bg: { early: 'battle_top', late: 'battle_top', mini: 'battle_deep', big: 'battle_top', tint: 0xc8d0ff },
  },
];

export const stretchIndex = (f: number) => Math.floor((Math.max(1, f) - 1) / 10);
export const stretchOf = (f: number): StretchDef => STRETCHES[stretchIndex(f) % STRETCHES.length];
/** how many times the content has wrapped around at floor f (0 on the first pass) */
export const stretchCycle = (f: number) => Math.floor(stretchIndex(f) / STRETCHES.length);
