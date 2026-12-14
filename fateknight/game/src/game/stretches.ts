/**
 * The tower is climbed in 10-floor stretches (tower.ts SEGMENT). Each stretch has its own zone, floor names,
 * regular enemy mix, mini-boss (local floor 5) and big boss (local floor 10), boss previews and arenas.
 * Past the last stretch written here the content cycles from the first one again, deeper and stronger
 * (stats come from the absolute floor, core/battle.ts enemyStatFactor).
 */

import { DRAGON_KITS, ELEMENT_TH, ENEMIES, ROSTER_KITS, ROSTER_SKILL_TH, SKILLS } from '../core/data';
import { dragonEnc, FIRE_DRAGON, ICE_DRAGON } from '../core/dragons';
import { ARCH, BIG_ORDER, MINI_ORDER, bigEnc, bigId, creature, miniEnc } from '../core/roster';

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
    big: { name: 'Briar Warden — ผู้พิทักษ์พงหนาม', moves: ['Mirequake (ธรณีโคลนสะเทือน) ธาตุน้ำ ⚠1.5 วิ ทุบพื้นรอบตัว + มึน • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Briar Cleave: พุ่งฟันแนวหน้า + พิษ 2', 'Root Snare: รากรัดทั้งทีม + ช้าลง', 'Thorn Lance: หอกหนามเจาะแนวหลัง', 'Root Grasp (รากพันธนาการ): รากผุดรอบตัว ⚠1.3 วิ + มึน 1 วิ', 'HP 60%: Verdant Judgement (พิพากษาพงไพร) ⚠2 วิ ทั้งสนาม + พิษ + เรียกหมาป่าหนามพิษ 2 ตัว และท่าถี่ขึ้น', 'HP 30% คลั่ง: แรงขึ้น 20% ท่าถี่ขึ้น ดูดเลือด 5% + Wrath of the Thicket (พงไพรพิโรธ) ⚠1.7 วิ รากระเบิดรอบตัว + มึน + พิษ 2 ชั้น (วนกลับมาอีก)'], counter: 'พาลาดิน/ล้างพิษ ช่วยมาก • แนวหลังควร HP สูง • ใช้โล่/บาเรียตอนพิพากษา (⚠2 วิ) • เก็บท่าไม้ตายไว้ช่วงท้าย' },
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
    big: { name: 'Grayfang — จ่าฝูงเขี้ยวเทา', moves: ['Gale Slam (ลมกรดกระแทกพื้น) ธาตุลม ⚠1.5 วิ กระแทกรอบตัว + มึน • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Pounce: กระโจนใส่แนวหลัง + อ่อนแรง', 'Rending Bite: กัดฉีกแนวหน้า 2 ครั้ง + เกราะแตก', 'Pack Howl: หอนเรียกพลัง — ทั้งฝูงโจมตีแรงขึ้นตามจำนวนที่ยังยืนอยู่ (ทบได้)', 'Terror Howl (หอนสยอง): ⚠1.3 วิ ทั้งทีม อาจหวาดกลัว 1 วิ', 'HP 60%: เรียกลูกหมาป่า', 'HP 30% คลั่ง: แรงขึ้น 30% ท่าถี่ขึ้น ดูดเลือด 35% เรียกลูกหมาป่าอีก 2 ตัว + Alpha Rampage (จ่าฝูงอาละวาด) ⚠1.6 วิ กระทืบรอบตัว + มึน + เกราะแตก; Blood Moon Hunt (ล่าจันทร์เลือด) เข้ามาในวงท่า'], counter: 'ฆ่าลูกฝูงก่อนหอน • ขัดจังหวะท่าหอน (⚠) ด้วยสกิลควบคุม • ฮีล/บาเรียคนเลือดน้อยก่อนจันทร์เลือด' },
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
    big: { name: 'Imp Broodmother — แม่รังอิมป์', moves: ['Magma Slam (หมัดลาวาทุบดิน) ธาตุไฟ ⚠1.5 วิ ทุบรอบตัว + มึน • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Spawn Brood: ฟักลูกอิมป์ 2 ตัว', 'Hellfire Spit: ถ่มไฟนรกใส่แนวหลัง + ไฟลุก 2', 'Detonate: สั่งลูกอิมป์ทุกตัวระเบิด — โดนทุกคนรอบตัวมัน', 'Infernal Roar (คำรามเพลิงนรก): ⚠1.3 วิ วงไฟรอบตัว + มึน 1 วิ + ไฟลุก', 'HP 50%: Hellspawn Nest (รังอสูรนรก) ⚠2 วิ ฟักทีเดียว 3 ตัว ตามด้วยสั่งระเบิด และท่าถี่ขึ้น', 'HP 30% คลั่ง: แรงขึ้น 30% ดูดเลือด 30% + Hellstorm (ฝนอุกกาบาตนรก) ⚠2 วิ อุกกาบาตตกใส่ทั้งทีม + ไฟลุก (วนกลับมาอีก)'], counter: 'ฆ่าลูกอิมป์ก่อนคำสั่งระเบิด (⚠) • ท่าโจมตีหมู่/ตัวเร็วช่วยมาก • ล้างไฟลุก/ฮีลแนวหน้าหลังคำราม' },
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
    big: { name: 'Contract Fiend — ปีศาจพันธสัญญา', moves: ['Thunder Writ (ฟ้าผ่าตามสัญญา) ธาตุสายฟ้า ⚠1.8 วิ ทั้งทีม • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Soul Lash: ฟาดแนวหลัง + ใบ้', 'Sign Contract: เซ็นสัญญาเลือด ได้เกราะ 10% — ทุบเกราะให้แตกใน 10 วิ แล้วมันจะเซ; ทำไม่ทันมันฟื้น HP และใช้ Forfeit ทั้งทีม + คำสาป', 'Hellbrand: ตราประทับนรก (ระเบิดภายหลัง ล้างได้)', 'Debt Collection (ทวงหนี้): ⚠1.3 วิ วงอักขระรอบตัว + มึน 1 วิ + คำสาป', 'HP 40%: Final Clause ⚠2 วิ สัญญาเกราะหนากว่าเดิม + เรียกอิมป์พันธสัญญา 2 ตัว และท่าถี่ขึ้น', 'HP 30% คลั่ง: แรงขึ้น 30% ดูดเลือด 35% เรียกกูลทวงหนี้ 2 ตัว + Soul Foreclosure (ทวงวิญญาณ) ⚠2 วิ ทั้งทีม + คำสาป อาจหวาดกลัว (วนกลับมาอีก)'], counter: 'เก็บดาเมจระเบิดไว้ทุบเกราะสัญญา • มีผู้ล้างสถานะช่วยกับ Hellbrand และคำสาป • สายยิงยืนห่างตอนทวงหนี้' },
    bg: { early: 'battle_deep', late: 'battle_deep', mini: 'battle_top', big: 'battle_throne', tint: 0xb0b8ff, glow: 0x8ab0ff },
  },
];

/**
 * Legend bosses: the second time round the tower (floors 41-80, and every other pass after that: 121-160, ...)
 * the boss floors hold the legends instead of the old bosses met again, in rising menace from the Headless Knight
 * on floor 45 to the Black Dragon on floor 80. Each legend stands where an old boss was and is tuned to its odds
 * (core/battle.ts REPEAT). The zone, its foes and arenas stay; the boss floors' names, encounters and previews change.
 * Indexed like STRETCHES (legend i replaces the bosses of stretch i).
 */
export interface LegendDef {
  miniBoss: string; bigBoss: string; mini: BossPreview; big: BossPreview;
  /** names of local floors 5 and 10 */
  miniFloor: string; bigFloor: string;
}
export const LEGENDS: LegendDef[] = [
  {
    miniBoss: 'L45_BOSS', bigBoss: 'L50_BOSS',
    miniFloor: 'ลานประหารไร้เศียร V — มินิบอสตำนาน Gorvane', bigFloor: 'ศาลเจ้าศิลาจม X — บอสตำนาน เมดูซ่า Sythera',
    mini: { name: 'Gorvane the Headless — กอร์เวน อัศวินไร้เศียร', moves: ['Reaping Cleave (ฟันเกี่ยววิญญาณ): ⚠1.2 วิ ฟันกวาดแนวหน้า + พิษ', 'Wailing Head (ศีรษะกรีดร้อง): ขว้างศีรษะใส่แนวหลัง อาจหวาดกลัว 1 วิ', 'Spectral Charge (ห้อตะบึงวิญญาณ): พุ่งชนแนวหลัง — แทงก์ที่ยืนอยู่ขวางได้ แล้วมันจะเซ', 'Hellfire Ring (วงไฟนรก): ⚠1.3 วิ รอบตัว + มึน 1 วิ + ไฟลุก', 'HP 50%: Night of the Headless (คืนไร้เศียร) ⚠1.8 วิ ทั้งทีม อาจหวาดกลัว และมันแรงขึ้น'], counter: 'พาแทงก์ไปขวางการพุ่งชน • สายยิงถอยห่างตอนวงไฟ (⚠) • โจมตีศักดิ์สิทธิ์แรงขึ้นกับอันเดด' },
    big: { name: 'Sythera the Medusa — เมดูซ่าไซเธร่า', moves: ['Frost Coil (ขดน้ำแข็งรัดพสุธา) ธาตุน้ำแข็ง ⚠1.5 วิ รอบตัว + มึน • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Serpent Bite (งูผมฉก): ฉกแนวหน้า + พิษ 2 ชั้น', 'Venom Spit (พ่นพิษ): ⚠1.2 วิ แถวหลังทั้งแถว + พิษ 2 ชั้น', 'Petrifying Gaze (เนตรศิลา): ⚠1.8 วิ ดวงตาเรืองแสง — แนวหน้าทั้งแถวกลายเป็นหิน (มึน 1.2 วิ) + ช้าลง', 'Coil Lash (หางรัดฟาด): ⚠1.3 วิ รอบตัว + ช้าลง + กระเด็น', 'HP 60%: Gorgon\'s Glare (เนตรกอร์กอน) ⚠2 วิ ทั้งทีม + พิษ + เรียกอสูรหนามศิลา 2 ตัว และเริ่มดูดเลือด 15%', 'HP 30% คลั่ง: แรงขึ้น 30% ดูดเลือด 30% เรียกอสูรหนามศิลาอีก 2 ตัว + Petrifying Blizzard (พายุศิลาเยือกแข็ง) ⚠2 วิ ทั้งทีม + หนาวช้าลง บางคนแข็งเป็นน้ำแข็ง 1 วิ (วนกลับมาอีก)'], counter: 'ล้างพิษ/ฮีลหมู่ช่วยมาก • แนวหน้าควรทนพอรับเนตรศิลา • หลังโดนหินแล้วจะต้านทานชั่วครู่ ไม่มีการโดนหินซ้อน' },
  },
  {
    miniBoss: 'L55_BOSS', bigBoss: 'L60_BOSS',
    miniFloor: 'ทุ่งเคียวซีด V — มินิบอสตำนาน Thanareth', bigFloor: 'สุสานราชันกระดูก X — บอสตำนาน ราชากระดูก Osseus',
    mini: { name: 'Thanareth the Pale Reaper — ธานาเรธ ยมทูตเคียวซีด', moves: ['Scythe Sweep (เคียวกวาดวิญญาณ): ⚠1.1 วิ กวาดแนวหน้าแรงมาก + เน่าสลาย (รับฮีลลด)', 'Soul Harvest (เก็บเกี่ยววิญญาณ): ตราหายนะบนคน HP ต่ำสุด (ล้างได้)', 'Grave Grasp (มือจากหลุม): ⚠1.3 วิ รอบตัว + มึน 1 วิ', 'Death Knell (ระฆังมรณะ): ⚠1.3 วิ ทั้งทีม อาจหวาดกลัว', 'HP 50%: Final Reaping (เก็บเกี่ยวครั้งสุดท้าย) ⚠1.8 วิ วาร์ปไล่ฟันคน HP ต่ำสุด 3 คน ยิ่งเลือดน้อยยิ่งแรง'], counter: 'ล้างสถานะช่วยมาก (หายนะ/เน่าสลาย) • ดึง HP ทุกคนให้สูงก่อนเก็บเกี่ยวครั้งสุดท้าย • ท่าถี่มาก — ทีมต้องทน' },
    big: { name: 'Osseus the Bone King — ราชากระดูกออสเซียส', moves: ['Grave Tide (คลื่นหลุมศพ) ธาตุน้ำ ⚠1.8 วิ ทั้งทีม • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Bone Cleave (ดาบกระดูกผ่า): พุ่งฟันแนวหน้า + เกราะแตก', 'Raise the Dead (ปลุกทัพกระดูก): ⚠1.2 วิ เรียกโครงกระดูก 2 ตัว', 'Bone Spears (หอกกระดูกผุด): ⚠1.3 วิ แถวหลังทั้งแถว + อ่อนแรง', 'Grave Quake (แผ่นดินสุสานไหว): ⚠1.3 วิ รอบตัว + มึน 1 วิ + กระเด็น', 'Reassemble (ประกอบร่างใหม่): ⚠1.4 วิ ดูดโครงกระดูกที่เหลือกลับเข้าร่าง ฟื้น HP 6% ต่อตัว', 'HP 60%: Throne of Bones (บัลลังก์กระดูก) ⚠2 วิ เรียก 3 ตัว + เกราะกระดูก + ปลุกโครงกระดูกอีก 2 ตัว และเริ่มดูดเลือด 15%', 'HP 30% คลั่ง: แรงขึ้น 30% ดูดเลือด 30% ปลุกโครงกระดูกอีก 2 ตัว + Ossuary Eruption (สุสานกระดูกปะทุ) ⚠1.7 วิ หอกกระดูกผุดรอบตัว + มึน + อ่อนแรง (วนกลับมาอีก)'], counter: 'ฆ่าโครงกระดูกก่อนมันประกอบร่าง = มันไม่ได้ฟื้นเลย • ท่าโจมตีหมู่คุ้มมาก • โจมตีศักดิ์สิทธิ์แรงขึ้นกับอันเดด' },
  },
  {
    miniBoss: 'L65_BOSS', bigBoss: 'L70_BOSS',
    miniFloor: 'ปราสาทราตรีโลหิต V — มินิบอสตำนาน เคานต์ Valcarne', bigFloor: 'ซากสวรรค์ร่วง X — บอสตำนาน Nephariel',
    mini: { name: 'Count Valcarne — เคานต์วัลคาร์น', moves: ['Blood Fang (เขี้ยวสูบเลือด): โฉบกัดคน HP ต่ำสุด ดูดเลือดฟื้นตัวเอง', 'Bat Swarm (ฝูงค้างคาวโลหิต): ⚠1.3 วิ ทั้งทีม ดูดเลือด + อาจตาพร่า', 'Mist Form (ร่างหมอก): สลายเป็นหมอก หลบการโจมตี 2 ครั้งถัดไป — ท่าตีหลายครั้ง/โจมตีหมู่ล้างหมอกได้เร็ว', 'Crimson Nova (วงโลหิตกระชาก): ⚠1.3 วิ รอบตัว + มึน 1 วิ + ดูดเลือด', 'HP 50%: Blood Moon Feast (งานเลี้ยงจันทร์โลหิต) ⚠2 วิ เรียกหุ่นเชิดโลหิต 2 ตัว แล้วไล่ดูดเลือดคน HP ต่ำสุด 3 คน'], counter: 'ตาพร่า/อ่อนแรงลดการดูดเลือด • ฮีล/บาเรียคนเลือดน้อยก่อนงานเลี้ยง • ไล่ตีหลายครั้งล้างร่างหมอก' },
    big: { name: 'Nephariel the Fallen — เนฟาเรียล เทวทูตตกสวรรค์', moves: ['Thunder Pillar (เสาอสนีฟาดพื้น) ธาตุสายฟ้า ⚠1.5 วิ รอบตัว + มึน • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Blade of Ruin (ดาบล่มสลาย): พุ่งฟันแนวหน้า + ต้องสาป', 'Black Pillars (เสาแสงทมิฬ): ⚠1.4 วิ เสาแสงดำลงแถวหลัง + ผนึกเวท', 'Feather Storm (พายุขนนกดำ): ⚠1.3 วิ ทั้งทีม + อาจตาพร่า', 'Halo of Ruin (รัศมีมรณะ): ⚠1.3 วิ รอบตัว + มึน 1 วิ', 'HP 50%: Heaven Falls (สวรรค์ล่ม) ⚠2 วิ ทั้งทีม + ต้องสาป + เรียกหมานรกตกสวรรค์ 2 ตัว และเริ่มดูดเลือด 15%', 'HP 30% ปีกหักคลั่ง: แรงขึ้น 30% ดูดเลือด 30% เรียกหมานรกอีก 2 ตัว + Wrath of Heaven (อสนีพิพากษา) ⚠2 วิ สายฟ้ากระโดดไล่ผ่า 5 คน อาจชาจนขยับไม่ได้ (วนกลับมาอีก)'], counter: 'แถวหลังต้อง HP สูงหรือมีบาเรีย • ล้างคำสาปก่อนสวรรค์ล่ม • สายยิงยืนห่างตอนรัศมีมรณะ' },
  },
  {
    miniBoss: 'L75_BOSS', bigBoss: 'L80_BOSS',
    miniFloor: 'รังเพลิงอมตะ V — มินิบอสตำนาน ฟีนิกซ์ Solmara', bigFloor: 'บัลลังก์มังกรดำ X — บอสตำนาน มังกรดำ Vorthrax',
    mini: { name: 'Solmara the Phoenix — ฟีนิกซ์โซลมาร่า', moves: ['ออร่าเพลิง: ใครยืนชิดตัวมันจะติดไฟลุกเรื่อยๆ', 'Flame Dive (พุ่งเพลิง): โฉบลงแนวหลัง + ช้าลง', 'Fire Rain (ฝนไฟ): ⚠1.4 วิ แถวหลังทั้งแถว + ไฟลุก', 'Wing Blaze (ปีกเพลิงกวาด): ⚠1.2 วิ แนวหน้า + กระเด็น', 'Solar Flare (เปลวสุริยะ): ⚠1.3 วิ รอบตัว + มึน 1 วิ', 'HP 50%: Supernova (ซูเปอร์โนวา) ⚠2 วิ ทั้งทีม + ไฟลุก', 'ตายครั้งแรก: กลายเป็นไข่เพลิง (HP 20%) 8 วิ — ทุบไข่ให้แตกทันเวลา ไม่งั้นมันฟักออกมา ฟื้นอีก 15% HP และใช้ Ashen Rebirth ทั้งทีม (ฟื้นได้ครั้งเดียว)'], counter: 'เก็บท่าไม้ตาย/ดาเมจระเบิดไว้ทุบไข่ • ล้างไฟลุกช่วยมาก • แนวหน้าที่ทนไฟได้ยืนชิด สายยิงถอยห่าง' },
    big: { name: 'Vorthrax the Black Dragon — มังกรดำวอร์ธแรกซ์', moves: ['Blackfire Nova (ระเบิดเพลิงดำ) ธาตุไฟ ⚠1.6 วิ รอบตัว + มึน • ยิ่งชั้นลึกยิ่งมีบริวารและเกราะเวทมากขึ้น', 'Claw Rend (กรงเล็บฉีก): ตะปบแนวหน้า + เกราะแตก', 'Blackfire Breath (ลมหายใจเพลิงดำ): ⚠1.5 วิ พ่นไฟกวาดแนวหน้าทั้งแถว + ไฟลุก', 'Sweeping Breath (ลมหายใจกวาดแถวหลัง): ⚠1.5 วิ แถวหลังทั้งแถว + ไฟลุก', 'Tail Slam (หางฟาดพสุธา): ⚠1.3 วิ รอบตัว + มึน 1 วิ + กระเด็น', 'Wing Gale (ปีกพายุ): ⚠1.3 วิ ทั้งทีมกระเด็น + ช้าลง', 'HP 60%: Dragon Rage แรงขึ้น เกราะหนาขึ้น + เรียกหมาป่าเงามังกร 2 ตัว และเริ่มดูดเลือด 15%', 'HP 30% คลั่ง: แรงขึ้น 30% ดูดเลือด 35% เรียกหมาป่าเงาอีก 2 ตัว + Skyfall (มังกรถล่มฟ้า) ⚠1.8 วิ ทิ้งตัวลงรอบตัว + มึน + ไฟลุก; Blackfire Cataclysm (มหันตภัยเพลิงดำ) ทั้งสนามเข้ามาในวงท่า'], counter: 'ล้างไฟลุก/ฮีลหมู่สำคัญที่สุด • ดูวงบนพื้นว่าลมหายใจไปแถวไหน • เก็บบาเรียหมู่ไว้ตอนมหันตภัย' },
  },
];

export const stretchIndex = (f: number) => Math.floor((Math.max(1, f) - 1) / 10);
/** how many times the content has wrapped around at floor f (0 on the first pass) */
export const stretchCycle = (f: number) => Math.floor(stretchIndex(f) / STRETCHES.length);
/** the legend set on floor f (every odd pass round the tower: floors 41-80, 121-160, ...), if any */
export const legendOf = (f: number): LegendDef | undefined => (stretchCycle(f) % 2 === 1 ? LEGENDS[stretchIndex(f) % STRETCHES.length] : undefined);
/**
 * Past floor 80 the boss floors hold the owner's painted creatures (core/roster.ts, HANDOFF 9.14): mini bosses on floors
 * 85, 95, ... (14 of them, then the 8 older mini bosses again), big bosses on floors 90, 100, ... (30 of them, the
 * grandest last on floor 380, then the 8 older big bosses again). A sequence is the 8 older bosses (the four
 * stretches, then the four legends) followed by the new ones, read by `stretchIndex % length`; floors 10-80 are
 * unchanged. The zone, its regular foes and its arenas stay those of the stretch.
 */
export interface BossSlot { enc: string; preview: BossPreview; floor: string }
const OLD_BIG: BossSlot[] = [...STRETCHES.map(s => ({ enc: s.bigBoss, preview: s.big, floor: s.floors[9] })),
  ...LEGENDS.map(l => ({ enc: l.bigBoss, preview: l.big, floor: l.bigFloor }))];
const OLD_MINI: BossSlot[] = [...STRETCHES.map(s => ({ enc: s.miniBoss, preview: s.mini, floor: s.floors[4] })),
  ...LEGENDS.map(l => ({ enc: l.miniBoss, preview: l.mini, floor: l.miniFloor }))];

const SHAPE_TH: Record<string, string> = { enemy_front: 'ตีแนวหน้า', enemy_back: 'โจมตีแนวหลัง', enemy_around: 'ทุบรอบตัว', enemy_all: 'โจมตีทั้งทีม',
  enemy_row_front: 'กวาดแนวหน้า', enemy_row_back: 'กวาดแนวหลัง', enemy_any_lowest: 'ตามล่าคนเลือดน้อย', enemy_line2: 'ตีสองแถว', self: 'ร่ายเสริมตัวเอง' };
const STATUS_PREVIEW: Record<string, string> = { stun: 'มึน', slow: 'ช้าลง', burn: 'ไหม้', poison: 'พิษ', chill: 'หนาวเหน็บ', freeze: 'แช่แข็ง', weaken: 'อ่อนแรง',
  curse: 'ถูกสาป', sunder: 'เกราะแตก', silence: 'ปิดปาก', doom: 'ตราประหาร' };
/** the line the climb screen shows for one of a roster boss's moves, built from the move itself so it never drifts */
function moveLine(id: string): string {
  const sk = SKILLS[id];
  const th = ROSTER_SKILL_TH[id];
  const fx = new Set<string>();
  let note = '';
  for (const e of sk.effects) {
    if (e.kind === 'status') fx.add(STATUS_PREVIEW[e.status] ?? e.status);
    else if (e.kind === 'summon') note = 'เรียกบริวาร';
    else if (e.kind === 'pledge') note = 'ผูกพันธะ ทุบโล่ให้แตกก่อนหมดเวลา';
    else if (e.kind === 'barrier' || (e.kind === 'buff' && e.buff === 'guard')) note = 'ยกโล่';
    else if (e.kind === 'buff' && e.buff === 'reflect') note = 'สะท้อนดาเมจ';
    else if (e.kind === 'rally') note = 'ปลุกใจพวก';
    else if (e.kind === 'pull') note = 'ลากเข้าหา';
    else if (e.kind === 'strip') note = 'ปัดโล่ทิ้ง';
    else if (e.kind === 'damage' && e.drain) note = 'ดูดเลือด';
  }
  const tele = sk.tele ? ` ⚠${sk.tele} วิ` : '';
  const chain = sk.chain ? ` ${sk.chain.n} ครั้ง` : '';
  return `${sk.name} (${th})${tele} ${SHAPE_TH[sk.target] ?? ''}${chain}${note ? ` • ${note}` : ''}${fx.size ? ` • ${[...fx].join(' / ')}` : ''}`;
}
function rosterPreview(n: number): BossPreview {
  const c = creature(n);
  const kit = ROSTER_KITS[n];
  const e = ENEMIES[bigId(n)];
  const el = e.element ? `ธาตุ${ELEMENT_TH[e.element]} ` : '';
  const moves = (c.role === 'big' ? kit.slice(1, 3).concat(kit.slice(3, 5)) : kit.slice(1, 3)).map(moveLine);
  if (c.role === 'big') moves.push(`${moveLine(kit[6])} • ท่าสุดท้าย ตอนเลือดต่ำกว่า 30%`);
  else moves.push(`${moveLine(kit[3])} • ตอนเลือดเหลือครึ่ง`);
  moves[0] = el + moves[0];
  return { name: `${c.pEn} — ${c.kTh} ${c.pTh}`, moves,
    counter: c.role === 'big' ? ARCH[c.arch].counter : 'มินิบอสตัวเดียว: เรียกบริวารตอนเลือดเหลือครึ่ง — เก็บบริวารแล้วรวมดาเมจใส่ตัวมัน' };
}
const bigSlot = (n: number, zone: string): BossSlot => ({ enc: bigEnc(n), preview: rosterPreview(n), floor: `${zone} X — บอส ${creature(n).pEn}` });
const miniSlot = (n: number, zone: string): BossSlot => ({ enc: miniEnc(n), preview: rosterPreview(n), floor: `${zone} V — มินิบอส ${creature(n).pEn}` });
/** the boss slots of stretch index i (>= 8) in the zone of stretch i % 4 */
export const bigSlotAt = (i: number): BossSlot => {
  const dr = DRAGON_STRETCH[i];
  if (dr) return dragonSlot(dr, STRETCHES[i % STRETCHES.length].zone);
  const k = i % (OLD_BIG.length + BIG_ORDER.length);
  return k < OLD_BIG.length ? OLD_BIG[k] : bigSlot(BIG_ORDER[k - OLD_BIG.length], STRETCHES[i % STRETCHES.length].zone);
};
export const miniSlotAt = (i: number): BossSlot => {
  const k = i % (OLD_MINI.length + MINI_ORDER.length);
  return k < OLD_MINI.length ? OLD_MINI[k] : miniSlot(MINI_ORDER[k - OLD_MINI.length], STRETCHES[i % STRETCHES.length].zone);
};

/**
 * The Fire Dragon and the Ice Dragon (core/dragons.ts) stand on floors 480 and 490: the first two floors past the tower's
 * third pass whose boss repeated an older one that no test pins (floors 390-470 keep their bosses). The tower has no top
 * floor, so every floor already holds some boss; these two are the only ones the dragons replace (stretch indexes 47, 48).
 */
export const DRAGON_FLOORS: Record<number, string> = { 480: FIRE_DRAGON, 490: ICE_DRAGON };
const DRAGON_STRETCH: Record<number, string> = Object.fromEntries(Object.entries(DRAGON_FLOORS).map(([f, id]) => [stretchIndex(Number(f)), id]));
const DRAGON_COUNTER: Record<string, string> = {
  [FIRE_DRAGON]: 'ใครยืนชิดตัวมังกรจะติดไฟเป็นช่วง ๆ — ใช้ทีมที่ตีไกลและมีฮีล/ถอนสถานะ แล้วเตรียมหนีวงกระทืบตอนมันง้างขา',
  [ICE_DRAGON]: 'ใครยืนชิดตัวมังกรจะหนาวจนช้าลง และท่าใหญ่ของมันอาจแช่แข็งทั้งทีม — ต้องมีตัวคุมสถานะ/โล่กันเวท และอย่ารวมกันเป็นก้อน',
};
function dragonPreview(id: string): BossPreview {
  const e = ENEMIES[id], kit = DRAGON_KITS[id];
  const moves = kit.slice(1, 5).map(moveLine);
  moves.push(`${moveLine(kit[6])} • ท่าสุดท้าย ตอนเลือดต่ำกว่า 30%`);
  moves[0] = `ธาตุ${ELEMENT_TH[e.element!]} • ออร่า${id === FIRE_DRAGON ? 'เพลิงรอบตัว ใครชิดติดไฟ' : 'น้ำแข็งรอบตัว ใครชิดช้าลง'} ${moves[0]}`;
  return { name: `${e.name} — ${e.nameTh}`, moves, counter: DRAGON_COUNTER[id] };
}
const dragonSlot = (id: string, zone: string): BossSlot => ({ enc: dragonEnc(id), preview: dragonPreview(id), floor: `${zone} X — บอส ${ENEMIES[id].name.split(',')[0]}` });

const LEGEND_VIEW = new Map<number, StretchDef>();
const ROSTER_VIEW = new Map<number, StretchDef>();
/** the stretch holding floor f: its zone and foes, with the legend bosses in place on a legend pass and the painted bosses past floor 80 */
export const stretchOf = (f: number): StretchDef => {
  const idx = stretchIndex(f);
  const i = idx % STRETCHES.length;
  const st = STRETCHES[i];
  if (idx >= STRETCHES.length * 2) {
    let v = ROSTER_VIEW.get(idx);
    if (!v) {
      const b = bigSlotAt(idx), m = miniSlotAt(idx);
      const floors = st.floors.slice();
      floors[4] = m.floor; floors[9] = b.floor;
      v = { ...st, floors, miniBoss: m.enc, bigBoss: b.enc, mini: m.preview, big: b.preview };
      ROSTER_VIEW.set(idx, v);
    }
    return v;
  }
  const lg = legendOf(f);
  if (!lg) return st;
  let v = LEGEND_VIEW.get(i);
  if (!v) {
    const floors = st.floors.slice();
    floors[4] = lg.miniFloor; floors[9] = lg.bigFloor;
    v = { ...st, floors, miniBoss: lg.miniBoss, bigBoss: lg.bigBoss, mini: lg.mini, big: lg.big };
    LEGEND_VIEW.set(i, v);
  }
  return v;
};
