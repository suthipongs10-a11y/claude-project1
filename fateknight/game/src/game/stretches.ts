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
  bg: { early: string; late: string; mini: string; big: string; tint?: number; glow?: number };
}

export const STRETCHES: StretchDef[] = [
  {
    id: 'woods', zone: 'ป่ากระซิบ',
    floors: ['ป่ากระซิบ I', 'ป่ากระซิบ II', 'ป่ากระซิบ III', 'ป่ากระซิบ IV', 'ป่ากระซิบ V — Thorn Knight',
      'พงลึก VI', 'พงลึก VII', 'พงลึก VIII', 'พงลึก IX — ลานพักก่อนบอส', 'ยอดพงหนาม X — Briar Warden'],
    enc: { 1: ['F1_A', 'F1_B'], 2: ['F2_A', 'F2_B'], 3: ['F3_A', 'F3_B'], 4: ['F4_A', 'F4_B'],
      6: ['F6_A', 'F6_B'], 7: ['F7_A', 'F7_B'], 8: ['F8_A', 'F8_B'], 9: ['F9_A'] },
    miniBoss: 'F5_BOSS', bigBoss: 'F10_BOSS',
    mini: { name: 'Thorn Knight — อัศวินหนาม', moves: ['Thorn Charge: พุ่งชนแนวหน้า + พิษ 2', 'Thorn Ring (วงหนามผุด): หนามผุดรอบตัว ⚠1.3 วิ — โดนทุกคนที่ประชิด + มึน 1 วิ + กระเด็น', 'Rusted Guard (การ์ดสนิม): ยกโล่ ลดดาเมจที่ได้รับ 30% ชั่วครู่', 'HP 50%: Briar Bleed (หนามโลหิต) แนวหน้าโดนพิษ และท่าถี่ขึ้น'], counter: 'แทงก์แนวหน้ารับไว้ • สายยิงถอยห่างตอนวงหนาม (⚠) • ล้างพิษ/ฮีลช่วยมาก • สกิลควบคุมช่วงง้างทำให้เซ' },
    big: { name: 'Briar Warden — ผู้พิทักษ์พงหนาม', moves: ['Briar Cleave: พุ่งฟันแนวหน้า + พิษ 2', 'Root Snare: รากรัดทั้งทีม + ช้าลง', 'Thorn Lance: หอกหนามเจาะแนวหลัง', 'Root Grasp (รากพันธนาการ): รากผุดรอบตัว ⚠1.3 วิ + มึน 1 วิ', 'HP 60% / 30%: Verdant Judgement (พิพากษาพงไพร) ⚠2 วิ ทั้งสนาม + พิษ และท่าถี่ขึ้น'], counter: 'พาลาดิน/ล้างพิษ ช่วยมาก • แนวหลังควร HP สูง • ใช้โล่/บาเรียตอนพิพากษา (⚠2 วิ) • เก็บท่าไม้ตายไว้ช่วงท้าย' },
    bg: { early: 'battle_hall', late: 'battle_deep', mini: 'battle_top', big: 'battle_throne' },
  },
  {
    id: 'wilds', zone: 'ป่าเขี้ยวเทา',
    floors: ['ป่าเขี้ยวเทา I', 'ป่าเขี้ยวเทา II', 'ป่าเขี้ยวเทา III', 'ป่าเขี้ยวเทา IV', 'ปลักหมูป่า V — มินิบอส Ironhide',
      'ทุ่งจันทร์หอน VI', 'ทุ่งจันทร์หอน VII', 'ทุ่งจันทร์หอน VIII', 'ทุ่งจันทร์หอน IX — ลานพักก่อนบอส', 'ผาจ่าฝูง X — บอสใหญ่ Grayfang'],
    enc: { 1: ['W1_A', 'W1_B'], 2: ['W2_A', 'W2_B'], 3: ['W3_A', 'W3_B'], 4: ['W4_A', 'W4_B'],
      6: ['W6_A', 'W6_B'], 7: ['W7_A', 'W7_B'], 8: ['W8_A', 'W8_B'], 9: ['W9_A'] },
    miniBoss: 'W5_BOSS', bigBoss: 'W10_BOSS',
    mini: { name: 'Ironhide — ราชาหมูป่าเกราะเหล็ก', moves: ['Lane Charge: พุ่งชนแนวหลังอย่างแรง + มึน — แทงก์ (โล่/ยั่วยุ) ที่ยังยืนอยู่ขวางได้ แล้วมันจะเซเอง', 'Tusk Gore: ขวิดแนวหน้า + เกราะแตก', 'Earthsplit Stomp (กระทืบแผ่นดินแยก): ⚠1.3 วิ รอบตัว + มึน 1 วิ + กระเด็น', 'Mud Roll: กลิ้งโคลนทั้งทีม + ช้าลง ตาพร่า', 'HP 50%: Iron Fury เกราะหนา + Double Charge (พุ่งชนสองระลอก) ไล่ชนแนวหลัง 2 คนติดกัน'], counter: 'พาแทงก์ไปด้วยและรักษาให้รอด = ท่าพุ่งชนกลายเป็นจังหวะเปิด • ไม่มีการโดนทีเดียวตายจาก HP เต็ม แต่ไม่มีแทงก์ แนวหลังจะโดนหนัก • สกิลควบคุมช่วงง้าง (⚠) ทำให้เซ' },
    big: { name: 'Grayfang — จ่าฝูงเขี้ยวเทา', moves: ['Pounce: กระโจนใส่แนวหลัง + อ่อนแรง', 'Rending Bite: กัดฉีกแนวหน้า 2 ครั้ง + เกราะแตก', 'Pack Howl: หอนเรียกพลัง — ทั้งฝูงโจมตีแรงขึ้นตามจำนวนที่ยังยืนอยู่ (ทบได้)', 'Terror Howl (หอนสยอง): ⚠1.3 วิ ทั้งทีม อาจหวาดกลัว 1 วิ', 'HP 60%: เรียกลูกหมาป่า • HP 30%: Blood Moon Hunt (ล่าจันทร์เลือด) ⚠1.8 วิ ไล่กัดคน HP ต่ำสุด 3 ครั้ง + เรียกฝูง'], counter: 'ฆ่าลูกฝูงก่อนหอน • ขัดจังหวะท่าหอน (⚠) ด้วยสกิลควบคุม • ฮีล/บาเรียคนเลือดน้อยก่อนจันทร์เลือด' },
    bg: { early: 'battle_top', late: 'battle_top', mini: 'battle_deep', big: 'battle_top', tint: 0xc8d0ff },
  },
  {
    id: 'hollows', zone: 'โพรงเพลิงอเวจี',
    floors: ['โพรงเพลิง I', 'โพรงเพลิง II', 'โพรงเพลิง III', 'โพรงเพลิง IV', 'หอระฆังศิลา V — มินิบอส Gargoyle',
      'รังเถ้าถ่าน VI', 'รังเถ้าถ่าน VII', 'รังเถ้าถ่าน VIII', 'รังเถ้าถ่าน IX — ลานพักก่อนบอส', 'ครรภ์อเวจี X — บอสใหญ่ Broodmother'],
    enc: { 1: ['H1_A', 'H1_B'], 2: ['H2_A', 'H2_B'], 3: ['H3_A', 'H3_B'], 4: ['H4_A', 'H4_B'],
      6: ['H6_A', 'H6_B'], 7: ['H7_A', 'H7_B'], 8: ['H8_A', 'H8_B'], 9: ['H9_A'] },
    miniBoss: 'H5_BOSS', bigBoss: 'H10_BOSS',
    mini: { name: 'Gargoyle — การ์กอยล์ศิลา', moves: ['Diving Claw: โฉบลงแนวหลัง + อ่อนแรง', 'Stone Form: กลายเป็นหิน 6 วิ — ดาเมจที่ได้รับ -70% และฟื้น HP เร็วมาก; ตีแรงๆ หรือใช้สกิลควบคุมจนเกจเบรกเต็มเพื่อทุบให้แตก (แตกแล้วเซ โดนแรงขึ้น)', 'Wing Buffet: ปีกตีทั้งทีม + ช้าลง + กระเด็น', 'Rock Fall (หินถล่ม): ⚠1.4 วิ เงาหินตกแนวหน้า + มึน 1 วิ', 'HP 50%: Petrifying Shriek ทั้งทีม + หวาดกลัว และท่าถี่ขึ้น'], counter: 'เก็บท่าไม้ตาย/สกิลควบคุมไว้ทุบตอนเป็นหิน • แทงก์ HP สูงรับหินถล่ม • ดาเมจหนักต่อครั้งทำให้หินร้าวเร็ว' },
    big: { name: 'Imp Broodmother — แม่รังอิมป์', moves: ['Spawn Brood: ฟักลูกอิมป์ 2 ตัว', 'Hellfire Spit: ถ่มไฟนรกใส่แนวหลัง + ไฟลุก 2', 'Detonate: สั่งลูกอิมป์ทุกตัวระเบิด — โดนทุกคนรอบตัวมัน', 'Infernal Roar (คำรามเพลิงนรก): ⚠1.3 วิ วงไฟรอบตัว + มึน 1 วิ + ไฟลุก', 'HP 50%: Hellspawn Nest (รังอสูรนรก) ⚠2 วิ ฟักทีเดียว 3 ตัว ตามด้วยสั่งระเบิด และท่าถี่ขึ้น'], counter: 'ฆ่าลูกอิมป์ก่อนคำสั่งระเบิด (⚠) • ท่าโจมตีหมู่/ตัวเร็วช่วยมาก • ล้างไฟลุก/ฮีลแนวหน้าหลังคำราม' },
    bg: { early: 'battle_hall', late: 'battle_hall', mini: 'battle_top', big: 'battle_hall', tint: 0xffa080, glow: 0xff7a2a },
  },
  {
    id: 'crypt', zone: 'สุสานจันทร์เงา',
    floors: ['สุสานจันทร์เงา I', 'สุสานจันทร์เงา II', 'สุสานจันทร์เงา III', 'สุสานจันทร์เงา IV', 'ลานจันทร์คู่ V — มินิบอส Moonshadow Twins',
      'ห้องเก็บศพ VI', 'ห้องเก็บศพ VII', 'ห้องเก็บศพ VIII', 'ห้องเก็บศพ IX — ลานพักก่อนบอส', 'บัลลังก์พันธสัญญา X — บอสใหญ่ Contract Fiend'],
    enc: { 1: ['C1_A', 'C1_B'], 2: ['C2_A', 'C2_B'], 3: ['C3_A', 'C3_B'], 4: ['C4_A', 'C4_B'],
      6: ['C6_A', 'C6_B'], 7: ['C7_A', 'C7_B'], 8: ['C8_A', 'C8_B'], 9: ['C9_A'] },
    miniBoss: 'C5_BOSS', bigBoss: 'C10_BOSS',
    mini: { name: 'Moonshadow Twins — เขี้ยวจันทรา & เขี้ยวเงาจันทร์', moves: ['Moon Fang: กัดแนวหน้า + อ่อนแรง', 'Shadow Lunge: กระโจนใส่แนวหลัง + ติดเป้า', 'Crescent Sweep / Moonlight Howl (เขี้ยวจันทรา): กวาดแนวหน้า • หอนรอบตัว + มึน 1 วิ', 'Shade Veil / Dread Howl (เขี้ยวเงา): ม่านเงาตาพร่าแนวหลัง • หอนหวาดผวาทั้งทีม', 'Eclipse (จันทรคราส): ⚠1.6 วิ สองตัวพร้อมกัน — ตัวหนึ่งกวาดแนวหน้า อีกตัวกระโจนแนวหลัง', 'สายใยแฝด: ล้มตัวหนึ่ง อีกตัวคลั่ง; HP 50%: หอนคู่ทันที'], counter: 'ไล่ดาเมจทั้งสองตัวให้ใกล้ตายพร้อมกัน แล้วปิดทีเดียว • ท่าโจมตีหมู่คุ้มมาก • บาเรียแนวหลังก่อนจันทรคราส' },
    big: { name: 'Contract Fiend — ปีศาจพันธสัญญา', moves: ['Soul Lash: ฟาดแนวหลัง + ใบ้', 'Sign Contract: เซ็นสัญญาเลือด ได้เกราะ 10% — ทุบเกราะให้แตกใน 10 วิ แล้วมันจะเซ; ทำไม่ทันมันฟื้น HP และใช้ Forfeit ทั้งทีม + คำสาป', 'Hellbrand: ตราประทับนรก (ระเบิดภายหลัง ล้างได้)', 'Debt Collection (ทวงหนี้): ⚠1.3 วิ วงอักขระรอบตัว + มึน 1 วิ + คำสาป', 'HP 40%: Final Clause ⚠2 วิ สัญญาเกราะหนากว่าเดิม + เรียกอิมป์พันธสัญญา 2 ตัว และท่าถี่ขึ้น'], counter: 'เก็บดาเมจระเบิดไว้ทุบเกราะสัญญา • มีผู้ล้างสถานะช่วยกับ Hellbrand และคำสาป • สายยิงยืนห่างตอนทวงหนี้' },
    bg: { early: 'battle_deep', late: 'battle_deep', mini: 'battle_top', big: 'battle_throne', tint: 0xb0b8ff, glow: 0x8ab0ff },
  },
];

export const stretchIndex = (f: number) => Math.floor((Math.max(1, f) - 1) / 10);
export const stretchOf = (f: number): StretchDef => STRETCHES[stretchIndex(f) % STRETCHES.length];
/** how many times the content has wrapped around at floor f (0 on the first pass) */
export const stretchCycle = (f: number) => Math.floor(stretchIndex(f) / STRETCHES.length);
