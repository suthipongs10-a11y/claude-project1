/**
 * The owner's 60 painted creatures (public/assets/sprites/b_new01..60.webp, HANDOFF 9.14): names, roles and the Thai /
 * English names of their moves. Pure data; core/roster.ts builds the enemies, skills, minions and encounters from it.
 *
 *   role  big   a big boss of the deep tower (30): its own floor from floor 90, 7 moves, two phases, a retinue
 *         mini  a mini boss (14): floors 85, 95, ... 3 moves + one phase move
 *         chief a floor chief (16): met on normal floors from floor 41, 1-2 moves
 *   k / p kind title and proper name (Thai / English); the full name reads "<kTh> <pTh>" and "<pEn>, the <kEn>"
 *   w     the painted figure's width in sprite px (sets body width and draw scale)
 *   arch  big: the kit template A-H (see roster.ts); mini: B bruiser / C caster / T trickster; chief: G guard / B bruiser / R ranged
 *   v     big: which of the template's alternative moves it takes (bit 0: the 4th move, bit 1: the 5th)
 *   ret   big: the two creatures that stand beside it (a guard, then a ranged one); mini: the creature(s) it calls
 *   sk    move names 'ไทย|English': big 7 (strike, special, signature, special, special, phase move, enrage move),
 *         mini 4 (3 moves + phase move), chief 1-2
 */
import type { Element } from './data';

export type BigArch = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
export type MiniArch = 'B' | 'C' | 'T';
export type ChiefArch = 'G' | 'B' | 'R';
export interface Creature {
  n: number;
  role: 'big' | 'mini' | 'chief';
  kTh: string; pTh: string; kEn: string; pEn: string;
  el: Element;
  w: number;
  arch: string;
  v?: number;
  ret?: number[];
  sk: string[];
}

const C = (n: number, role: Creature['role'], kTh: string, pTh: string, kEn: string, pEn: string, el: Element, w: number, arch: string,
  sk: string[], ret?: number[], v?: number): Creature => ({ n, role, kTh, pTh, kEn, pEn, el, w, arch, sk, ...(ret ? { ret } : {}), ...(v !== undefined ? { v } : {}) });

export const CREATURES: Creature[] = [
  // ---- big bosses (30)
  C(1, 'big', 'ตุลาการหมึกดำ', 'ซูมิซาเนะ', 'Ink Magistrate', 'Sumizane', 'dark', 111, 'F',
    ['พู่กันตัดสิน|Verdict Brush', 'หมึกกัดกร่อน|Corroding Ink', 'คำพิพากษาหมึกดำ|Black Ink Judgement', 'ตราประหาร|Execution Seal', 'ผนึกปิดวาจา|Gag Seal', 'ศาลหมึกเปิดสมัย|Court in Session', 'คำตัดสินสุดท้าย|Final Verdict'], [16, 18], 0),
  C(3, 'big', 'จักรพรรดินีกระจก', 'เซราฟีน', 'Mirror Empress', 'Seraphine', 'wind', 122, 'D',
    ['พัดตัดลม|Fan Cut', 'กระจกปราการ|Mirror Bulwark', 'ประกายแตกกระจก|Shattering Radiance', 'ลำแสงสะท้อน|Mirrored Beam', 'ปริซึมลมกรด|Prism Gale', 'ราชวังกระจก|Palace of Mirrors', 'มหาวิบัติกระจกร้าว|Great Fracture'], [49, 22], 0),
  C(4, 'big', 'ผู้เรียกกระแสน้ำ', 'มารูน', 'Tidecaller', 'Maruun', 'water', 148, 'H',
    ['ไม้เท้าสังข์|Conch Staff', 'กระแสอัสนีใต้น้ำ|Undersea Current', 'คลื่นซัดทั่วสนาม|Sweeping Tide', 'หอกน้ำวน|Whirlpool Lance', 'คลื่นปะทะแนวหน้า|Breaker Wave', 'เรียกน้ำขึ้น|Summon the Flood', 'สึนามิอัสนี|Thunder Tsunami'], [39, 60], 0),
  C(5, 'big', 'ยักษ์ระฆังเพลิง', 'ดงมาร์', 'Bellforge Colossus', 'Dongmar', 'fire', 141, 'E',
    ['ค้อนระฆังทุบ|Bell Hammer', 'ระฆังยามเช้า|Morning Toll', 'ระฆังเพลิงสะเทือนพื้น|Forge Bell Quake', 'เสียงก้องแผดเผา|Searing Resonance', 'ระฆังสะเทือนฟ้า|Skyshaking Peal', 'เตาหลอมลุกโชน|Forge Ablaze', 'ระฆังวันสิ้นโลก|Doomsday Bell'], [25, 52], 0),
  C(6, 'big', 'ราชันเขากวางกลวง', 'เคอร์นัค', 'Hollow Stag', 'Cernach', 'nature', 96, 'C',
    ['เขากวางพุ่งแทง|Antler Thrust', 'เรียกฝูงกวางกระดูก|Call the Bone Herd', 'พายุสปอร์ป่ากลวง|Hollow Wood Spores', 'เสียงเรียกแห่งพงไพร|Call of the Wild Wood', 'กวางระเบิดวิญญาณ|Soul Burst', 'ป่ากลวงตื่นขึ้น|The Hollow Wakes', 'ใบไม้ร่วงมหาวิบัติ|Great Autumn'], [35, 19], 0),
  C(7, 'big', 'แม่ทัพงาเพลิง', 'บรามุธ', 'Emberhide Warlord', 'Bramuth', 'earth', 143, 'A',
    ['งาแทงสวน|Tusk Gore', 'พุ่งชนทะลวงแนว|Trampling Charge', 'กระทืบเพลิงดิน|Cinder Stomp', 'ทลายโล่|Shield Breaker', 'บดขยี้แนวหน้า|Crush the Line', 'ขนยักษ์ลุกเป็นไฟ|Hide Aflame', 'ภูเขาไฟกระทืบ|Eruption Stampede'], [46, 31], 0),
  C(8, 'big', 'โหราจารย์ผลึก', 'เว็กซิลอน', 'Orrery Sage', 'Vexilon', 'lightning', 97, 'H',
    ['ลูกแก้วแสงดาว|Orrery Sphere', 'โซ่อสนีดาราจักร|Celestial Chain Lightning', 'สุริยะจำลองถล่ม|Orrery Cataclysm', 'หอกสุริยวิถี|Ecliptic Lance', 'วงโคจรกรีดแนวหน้า|Orbit Slash', 'ดาวเคราะห์เรียงแถว|Planetary Alignment', 'มหาสนธิดวงดาว|Grand Conjunction'], [30, 53], 0),
  C(9, 'big', 'ทรราชป่าชายเลน', 'คาร์คอธ', 'Mangrove Tyrant', 'Karkoth', 'water', 180, 'G',
    ['ก้ามหนีบแน่น|Pincer Grip', 'กระดองโคลนหนา|Mudshell Bulwark', 'โคลนชายเลนสะเทือน|Mangrove Quake', 'พันธะกระดองน้ำเค็ม|Brine Shell Pact', 'เสาค้ำรากโกงกาง|Root Stilts', 'ป่าโกงกางผงาด|Mangrove Rising', 'ก้ามพิพากษา|Claw of Judgement'], [12, 60], 0),
  C(11, 'big', 'กัปตันสมอผี', 'ฮาร์โวธ', 'Anchor Captain', 'Harvoth', 'wind', 124, 'B',
    ['ตะขอสมอฟาด|Anchor Hook Lash', 'ทิ้งสมอใส่แนวหลัง|Drop Anchor', 'พายุทะเลหอบ|Gale Squall', 'ตะขอลากแนวหลัง|Grapnel Haul', 'ระดมปืนใหญ่ข้างลำ|Broadside Barrage', 'ลมเปลี่ยนทิศ|Wind Shift', 'เรือผีถล่มฝั่ง|Ghost Ship Ram'], [46, 57], 0),
  C(13, 'big', 'นักบวชสุริยุปราคา', 'อัสตาเลีย', 'Eclipse Priest', 'Astalia', 'fire', 109, 'D',
    ['ฝ่ามือสุริยะ|Sun Palm', 'ม่านเงาสุริยุปราคา|Eclipse Veil', 'เปลวมงกุฎสุริยะ|Corona Burst', 'ลำแสงดำ|Black Sun Ray', 'รังสีหักเห|Refracted Rays', 'วงล้อสุริยะหมุน|Turning Sun Wheel', 'สุริยุปราคาเต็มดวง|Total Eclipse'], [25, 31], 1),
  C(14, 'big', 'เทวีบัวพาย', 'ลิลวาณี', 'Lotus Oarmaiden', 'Lilvani', 'nature', 126, 'G',
    ['ไม้พายกลีบบัว|Lotus Oar', 'กลีบบัวห่มกาย|Petal Mantle', 'วังน้ำบัวบาน|Lotus Pond Bloom', 'ท่าน้ำนิ่งสงบ|Still Waters', 'ใบบัวโอบฟื้น|Pad Embrace', 'บัวหลวงบานสะพรั่ง|Great Lotus Bloom', 'สระบัวพิโรธ|Wrath of the Pond'], [24, 19], 1),
  C(15, 'big', 'โกเลมกงล้อน้ำ', 'โมลเวน', 'Waterwheel Golem', 'Molven', 'water', 140, 'A',
    ['กำปั้นกงล้อ|Wheel Fist', 'ล้อน้ำบดทับ|Millwheel Crush', 'น้ำตกพังถล่ม|Cascade Collapse', 'กระแทกรางน้ำ|Sluice Break', 'ซัดแนวหน้าด้วยท่อน้ำ|Flume Gore', 'กังหันหมุนเร่ง|Wheel Overdrive', 'มหาอุทกภัย|Great Deluge'], [45, 60], 2),
  C(20, 'big', 'ไททันหอคอยอิฐ', 'บริคธาร', 'Brickspire Titan', 'Brikthar', 'fire', 124, 'A',
    ['หมัดอิฐ|Brick Fist', 'อิฐตกใส่แนวหน้า|Falling Bricks', 'เตาในหอปะทุ|Tower Kiln Eruption', 'ทลายโล่อิฐ|Masonry Breaker', 'บดด้วยเสาหิน|Pillar Crush', 'หอคอยลุกโชน|Tower Ablaze', 'หอคอยถล่ม|Tower Collapse'], [50, 52], 0),
  C(21, 'big', 'อัศวินวงดารา', 'แอสเตรียส', 'Star-Ring Knight', 'Astrias', 'lightning', 117, 'G',
    ['ดาบวงดารา|Star-Ring Blade', 'ดวงดาวคุ้มกาย|Starward Aegis', 'วงแหวนดารากระแทก|Star-Ring Slam', 'พันธะแห่งดาว|Star Pact', 'ฟาดด้วยโล่ดารา|Starshield Bash', 'จักรราศีหมุน|Zodiac Turn', 'ดาวตกแห่งตุลาการ|Judgement Meteor'], [16, 22], 2),
  C(23, 'big', 'พระโคมวิญญาณ', 'ลุมนาถ', 'Lantern Monk', 'Lumnath', 'lightning', 104, 'C',
    ['ไม้คทาตะเกียง|Lantern Staff', 'จุดโคมเรียกวิญญาณ|Light the Spirit Lamps', 'พิธีโคมอสนี|Rite of Thunder Lamps', 'ม่านโคมคุ้มฝูง|Lamp Ward', 'โคมระเบิด|Lantern Burst', 'โคมดวงสุดท้ายสว่าง|Final Lamp Lit', 'เทศกาลโคมไฟฟ้า|Festival of Storm Lights'], [24, 31], 1),
  C(26, 'big', 'อัศวินศิลาคู่', 'บาซาลดอร์', 'Basalt Twinblock', 'Basaldor', 'fire', 118, 'A',
    ['ศิลาบาซอลต์ทุบ|Basalt Smash', 'ผาลาวาแทรกแนว|Lava Ram', 'แผ่นหินคู่ประกบ|Twin Slab Clap', 'กระแทกพื้นหินร้อน|Hot Slab Pound', 'ขวิดด้วยแผ่นหิน|Slab Gore', 'รอยแตกลาวาเรืองแสง|Glowing Fault', 'ภูผาคู่ถล่ม|Twin Cliffs Fall'], [59, 10], 3),
  C(28, 'big', 'นางทอเงาแดง', 'ไซรัลลา', 'Crimson Weaver', 'Syralla', 'wind', 126, 'C',
    ['กระสวยทอฟาด|Shuttle Strike', 'ทอหุ่นเงาแดง|Weave Crimson Shades', 'ผืนผ้าลมพัด|Windswept Tapestry', 'ด้ายปลุกใจ|Thread of Rallying', 'ทอร่างบริวารใหม่|Weave Fresh Servants', 'ผ้าม่านแดงปิดฉาก|Crimson Curtain', 'ด้ายเส้นสุดท้ายขาด|The Last Thread Snaps'], [45, 37], 2),
  C(29, 'big', 'งูทะเลครีบเงิน', 'ออร์ลูน', 'Silverfin Sea Serpent', 'Orlun', 'ice', 124, 'B',
    ['เขี้ยวงูทะเล|Serpent Fang', 'พุ่งฟาดจากเกลียวคลื่น|Coil Strike', 'พายุลูกเห็บห้วงลึก|Abyssal Hail', 'กระโจนเงาน้ำ|Shadow Surge', 'กัดตามเหยื่อ|Relentless Bites', 'ครีบเงินพองตัว|Fins Flared', 'หายนะครีบเงิน|Silverfin Tempest'], [42, 53], 1),
  C(33, 'big', 'ผู้แบกศิลาจารึก', 'โทมาร์', 'Tablet Bearer', 'Tomar', 'earth', 120, 'E',
    ['ศิลาจารึกทุบ|Tablet Smash', 'ระฆังหินยามเที่ยง|Stone Noon Toll', 'จารึกถล่มพื้น|Tablets Fall', 'อักขระผนึกเสียง|Glyph of Silence', 'บทสวดโศกศิลา|Dirge of Stone', 'จารึกหนักอึ้ง|Heavy Inscription', 'จารึกฉบับสุดท้าย|The Final Edict'], [40, 51], 2),
  C(34, 'big', 'เต่าปะการังพันปี', 'คอรัลดัน', 'Coral Tortoise', 'Coraldan', 'water', 149, 'G',
    ['กัดเต่าพันปี|Ancient Bite', 'กระดองน้ำตกคุ้มกาย|Cascade Shell', 'ปะการังผุดรอบตัว|Coral Burst', 'ท่าตั้งมั่นพันปี|Millennial Stance', 'ชนด้วยกระดอง|Shell Bash', 'ปะการังเบ่งบาน|Coral Bloom', 'คลื่นยักษ์หลังเต่า|Tortoise Tidal Wave'], [49, 60], 3),
  C(36, 'big', 'อัศวินม่านผลึก', 'เวลิรา', 'Veiled Crystal Knight', 'Velira', 'dark', 104, 'F',
    ['ดาบใต้ม่าน|Blade Beneath the Veil', 'ม่านผลึกกัดฮีล|Rotting Veil', 'ม่านราตรีคลุมสนาม|Nightveil Fall', 'เหี่ยวเฉาจากเงา|Wither Shade', 'ดูดวิญญาณผ่านม่าน|Veil Siphon', 'ผ้าคลุมหนักอึ้ง|Shroud Descends', 'ม่านสุดท้ายปิด|Last Veil Drawn'], [46, 10], 3),
  C(38, 'big', 'จอมหุ่นเชิดสายแดง', 'ฟาร์เนต', 'Red-String Puppeteer', 'Pharnet', 'dark', 124, 'C',
    ['สายเชิดฟาด|String Lash', 'ชักหุ่นลุกขึ้น|Raise the Marionettes', 'มหาละครสายแดง|Grand Crimson Puppet Show', 'ม่านเวทีคุ้มหุ่น|Stage Curtain Ward', 'ตัดสายหุ่นตัวใหม่|Cut New Strings', 'ฉากสุดท้ายของละคร|Final Act', 'สายพันธนาการทั้งเวที|All Strings Drawn'], [45, 18], 3),
  C(41, 'big', 'เจ้าชายเครื่องเคลือบ', 'เซรามิส', 'Porcelain Prince', 'Ceramis', 'lightning', 92, 'B',
    ['แทงดาบเคลือบ|Glazed Rapier', 'พุ่งแทงแนวหลัง|Lunging Thrust', 'สายฟ้าบนเครื่องเคลือบ|Glaze Lightning', 'ตะขอดาบลากเหยื่อ|Rapier Hook', 'ซุ่มแทงจากเงา|Ambush Stab', 'ขัดเงาจนวาว|Polished Fury', 'ระบำดาบพันครั้ง|Thousand Thrusts Dance'], [16, 10], 2),
  C(43, 'big', 'แม่ชีระฆังคลุมผ้า', 'เบลลานา', 'Veiled Bell-Maiden', 'Bellana', 'ice', 106, 'E',
    ['ตีกระดิ่งเงียบ|Muted Chime', 'ระฆังน้ำแข็งยามอรุณ|Frost Toll', 'ระฆังใหญ่สะท้อนม่าน|Veiled Bell Crash', 'สั่นสะเทือนผ้าคลุม|Shroud Tremor', 'เสียงกระดิ่งหิมะ|Snowbell Peal', 'กระดิ่งทุกใบพร้อมกัน|All Bells Ring', 'บทสวดหิมะมรณะ|Requiem of Snow'], [42, 57], 1),
  C(44, 'big', 'ยักษ์สาหร่ายโซ่สมอ', 'แองกอร์โมส', 'Chainweed Colossus', 'Angormos', 'nature', 154, 'F',
    ['โซ่สาหร่ายฟาด|Chainweed Lash', 'สาหร่ายเน่าเปื่อย|Rotting Kelp', 'สมอโซ่ตกกระแทก|Anchor Drop', 'สาหร่ายเหี่ยวเฉา|Withering Weed', 'โซ่พันผนึกวาจา|Chain Gag', 'โซ่ทั้งผืนเหนี่ยวรั้ง|Chains Tighten', 'ก้นทะเลถล่ม|Seabed Collapse'], [12, 19], 1),
  C(48, 'big', 'จิตรกรปิดตา', 'วาเลโน', 'Blindfold Painter', 'Valeno', 'dark', 108, 'D',
    ['พู่กันป้ายสี|Smearing Brush', 'กรอบรูปสะท้อนภาพ|Reflecting Frame', 'ภาพวาดมรณะแตกออก|Shattered Portrait', 'ภาพลวงหอกสี|Pigment Lance', 'สีสาดหักเห|Refracting Splash', 'ผืนผ้าใบกลับด้าน|Canvas Inverted', 'ภาพวาดชิ้นเอก|Masterpiece'], [39, 22], 2),
  C(54, 'big', 'มังกรส้อมเสียง', 'เทเซลิส', 'Tuning-Fork Drake', 'Tezelis', 'lightning', 178, 'H',
    ['กรงเล็บส้อมเสียง|Tuning Claw', 'กระแสความถี่|Resonant Current', 'ฟ้าผ่าเสียงก้อง|Resonant Thunderclap', 'ประจุสถิตหนามหลัง|Static Spines', 'พายุส้อมเสียง|Tuning-Fork Tempest', 'สั่นพ้องถึงขีดสุด|Peak Resonance', 'ฟ้าคำรามมหาสนั่น|Roaring Heavens'], [32, 52], 3),
  C(55, 'big', 'โกเลมหยกจานหมุน', 'จาเดรก', 'Jade Disc Golem', 'Jadrek', 'earth', 158, 'E',
    ['หมัดหยกทุบ|Jade Fist', 'จานหยกหมุนเขย่า|Spinning Disc Toll', 'หยกบดพื้น|Jade Grind', 'แผ่นดินไหวเล็ก|Lesser Tremor', 'จานหยกครวญคราง|Groaning Discs', 'จานหมุนเร่งรอบ|Discs Overdrive', 'ภูผาหยกสะท้าน|Jade Mountain Shudder'], [47, 51], 1),
  C(56, 'big', 'มาดามร่มแดง', 'อุมบรีนา', 'Parasol Madam', 'Umbrine', 'wind', 100, 'B',
    ['ร่มแดงแทง|Crimson Parasol Thrust', 'กระโดดฟาดด้วยร่ม|Parasol Pounce', 'ลมพัดใต้ร่ม|Underparasol Gale', 'ก้าวเงาแห่งผ้าไหม|Silken Step', 'ซุ่มกางร่ม|Ambush Unfurl', 'ร่มบานพร้อมกันพัน|A Thousand Parasols', 'ปิดร่มสิ้นฤดู|Closing of the Parasol'], [17, 37], 3),
  C(58, 'big', 'จอมคลุมขนผลึก', 'ไครเทล', 'Rimecloak Warden', 'Krytel', 'ice', 133, 'D',
    ['ดาบน้ำแข็งใต้ขนสัตว์|Rime Blade', 'โล่ผลึกสะท้อนแสง|Crystal Mirror Shield', 'ผลึกน้ำแข็งแตกกระจาย|Shattering Rime', 'หอกแสงผลึก|Prism Lance', 'แสงเยือกแข็งกระจาย|Frostlight Prism', 'ขนผลึกสยายออก|Rimecloak Unfurled', 'ยุคน้ำแข็งกลับมา|Return of the Ice Age'], [42, 57], 0),
  // ---- mini bosses (14)
  C(10, 'mini', 'มัจจุราชกระเบื้อง', 'ลิซิธ', 'Porcelain Reaper', 'Lysith', 'wind', 98, 'T',
    ['ใบมีดกระเบื้องหมุน|Spinning Porcelain Blades', 'ร่อนคมตัดแนวหลัง|Gliding Cut', 'พายุเศษกระเบื้อง|Shard Storm', 'ระบำใบมีดร้อยเล่ม|Hundred-Blade Dance'], [32]),
  C(16, 'mini', 'นายกองถือธง', 'ทาเรียน', 'Banner Legate', 'Tarian', 'fire', 103, 'B',
    ['ตีด้วยด้ามธง|Standard Strike', 'ธงนำทัพกวาดรอบ|Standard Sweep', 'ชาร์จเป็นแถว|Rank Charge', 'ธงสุริยะชูสูง|Sunbanner Raised'], [47]),
  C(18, 'mini', 'พ่อมดเข็มด้าย', 'เนดริก', 'Thread Warlock', 'Nedrik', 'dark', 87, 'C',
    ['เข็มปักเงา|Shadow Stitch', 'ด้ายตรึงแนวหลัง|Pinning Thread', 'ปะผ้าเวทมนตร์|Patchwork Hex', 'ตะเข็บสุดท้าย|Final Seam'], [37]),
  C(24, 'mini', 'หุ่นฟางทานตะวัน', 'โซลาโก', 'Sunflower Scarecrow', 'Solago', 'nature', 110, 'T',
    ['ฟาดรวงทานตะวัน|Sunflower Flail', 'เมล็ดพิษกระจาย|Seed Venom Scatter', 'เถาปลาตรึงเท้า|Fish-Vine Snare', 'ทานตะวันบานเต็มที่|Full Bloom'], [60, 19]),
  C(30, 'mini', 'หม้อกดแรงดัน', 'พรีสโซ', 'Pressure Cauldron', 'Presso', 'lightning', 133, 'B',
    ['หมัดลูกสูบ|Piston Fist', 'ไอน้ำแรงดันสูง|Pressure Blast', 'พุ่งชนด้วยถัง|Cauldron Ram', 'วาล์วระเบิด|Valve Burst'], [25]),
  C(31, 'mini', 'ผู้ถือโคมไฟ', 'ลันตาร์', 'Lantern Bearer', 'Lantaar', 'fire', 108, 'C',
    ['ลูกไฟโคม|Lantern Flame', 'ฝนประกายตะเกียง|Ember Rain', 'คลื่นโคมแดง|Crimson Lamp Wave', 'โคมสองดวงลุกพรึ่บ|Twin Lamps Flare'], [53]),
  C(39, 'mini', 'เมือกแก้วไข่มุก', 'เจลลิกา', 'Pearl Slime', 'Jellika', 'water', 130, 'T',
    ['กระโจนเมือก|Gel Lunge', 'หมอกฟองสะกด|Bubble Haze', 'เมือกหน่วงเท้า|Sticky Snare', 'ไข่มุกส่องแสง|Pearl Glow'], [22]),
  C(40, 'mini', 'เสาคู่เชือกมัด', 'เทลลาร์', 'Bound Twin Pillars', 'Tellar', 'earth', 128, 'B',
    ['เสาคู่ทุบ|Twin Pillar Smash', 'เสาสะเทือนพื้น|Pillar Quake', 'เสาล้มทับแถวหน้า|Toppling Pillars', 'เชือกมัดตึง|Ropes Tighten'], [59]),
  C(45, 'mini', 'หุ่นไม้กรรไกร', 'เชียร์วูด', 'Shearwood Toy Golem', 'Shearwood', 'wind', 124, 'B',
    ['กรรไกรตัด|Shear Cut', 'ลูกข่างหมุนกวาด|Spinning Top Sweep', 'ฟันเฟืองบดแนว|Gear Grind', 'ไขลานจนสุด|Wound to the Limit'], [35]),
  C(46, 'mini', 'นักรบหมวกถัง', 'บัคเคอร์', 'Bucket-Helm Brute', 'Bucker', 'earth', 108, 'B',
    ['ค้อนถังทุบ|Bucket Hammer', 'ค้อนยักษ์ทุบพื้น|Giant Hammer Pound', 'ฟาดข้ามแถว|Overhead Row Smash', 'หมวกถังสั่นสะท้าน|Clanging Helm'], [50]),
  C(49, 'mini', 'อัศวินหอยสังข์', 'คอนชาร์', 'Conch Knight', 'Conchar', 'ice', 131, 'B',
    ['โล่หอยสังข์กระแทก|Conch Shield Bash', 'เสียงสังข์สะท้านรอบตัว|Conch Blast', 'ปะการังเสียบแถวหน้า|Coral Skewer', 'ฝาสังข์ปิดป้อง|Shell Shut'], [12]),
  C(51, 'mini', 'นางกลองจันทร์', 'มูนาริ', 'Moon-Drum Maiden', 'Munari', 'dark', 100, 'C',
    ['ตีกลองจันทร์|Moon Drum Beat', 'จังหวะกลองหน่วง|Dragging Rhythm', 'คลื่นเสียงจันทร์ดับ|Waning Moon Wave', 'จันทร์เต็มดวง|Full Moon'], [42]),
  C(52, 'mini', 'แมลงท่อออร์แกน', 'ออร์โกลา', 'Pipe-Organ Mantis', 'Orgola', 'lightning', 97, 'C',
    ['เป่าท่อออร์แกน|Pipe Blast', 'สายฟ้าท่อเสียง|Pipe Lightning', 'คอร์ดแห่งหายนะ|Chord of Ruin', 'ท่อทุกท่อพร้อมกัน|All Pipes Sound'], [27]),
  C(57, 'mini', 'เงาคลุมวงแหวน', 'ฮาโลวัน', 'Haloed Shroud', 'Halovan', 'ice', 106, 'C',
    ['วงแหวนเยือกเฉือน|Halo Slash', 'ผ้าคลุมหนาวเหน็บ|Chill Mantle', 'วงแหวนน้ำแข็งขยายตัว|Expanding Halo', 'วงแหวนสมบูรณ์|Complete Ring'], [2, 17]),
  // ---- floor chiefs (16)
  C(2, 'chief', 'พยัคฆ์ผลึก', 'คาร์ซูล', 'Ambershard', 'Kharzul', 'earth', 150, 'B', ['กรงเล็บผลึกอำพัน|Amber Claw', 'คำรามพยัคฆ์ผลึก|Ambershard Roar']),
  C(12, 'chief', 'จระเข้เกราะหางเคียว', 'ทาร์กรัส', 'Scytail Crocodile', 'Targrus', 'water', 168, 'G', ['ทุบด้วยหางเคียว|Scythe-Tail Smash', 'งับกรามเกราะ|Armoured Jaws']),
  C(17, 'chief', 'สิงห์แผงขนเหล็ก', 'เลโอธาร', 'Ironmane Lion', 'Leothar', 'wind', 150, 'B', ['กระโจนสิงห์แผงเหล็ก|Ironmane Pounce', 'คำรามสิงห์|Lion\'s Roar']),
  C(19, 'chief', 'ดอกกินคนพันโซ่', 'ซาร์เมีย', 'Chainbloom', 'Sarmia', 'nature', 127, 'R', ['สปอร์ดอกกินคน|Maneater Spores', 'เถาโซ่รัดเท้า|Chain Vine Snare']),
  C(22, 'chief', 'ผีเสื้อผลึกชาด', 'มอร์ริสา', 'Cinnabar Moth', 'Morrisa', 'fire', 128, 'R', ['ผงปีกผลึกชาด|Cinnabar Wing Dust', 'ลมปีกพรึ่บ|Wing Flurry']),
  C(25, 'chief', 'หม้อไอน้ำเดินเท้า', 'บอยลอส', 'Boilerstrider', 'Boylos', 'fire', 146, 'G', ['ไอน้ำกระแทก|Steam Slam', 'ค้อนหม้อต้ม|Boiler Bash']),
  C(27, 'chief', 'มังกรตะขาบโคม', 'เซนติสส์', 'Lantern Centipede', 'Centiss', 'fire', 121, 'B', ['งับตะขาบโคม|Lantern Bite', 'เสียงโคมคำราม|Lamp Roar']),
  C(32, 'chief', 'หมาป่าอเมทิสต์', 'ไวเซล', 'Amethyst Wolf', 'Vyzel', 'dark', 152, 'B', ['เขี้ยวอเมทิสต์|Amethyst Fang', 'หอนหมาป่าผลึก|Crystal Howl']),
  C(35, 'chief', 'อสูรกระดูกไม้', 'ออสวูด', 'Bonewood Stalker', 'Oswood', 'earth', 161, 'B', ['ฟาดกระดูกไม้|Bonewood Swipe', 'คำรามกระดูก|Bone Roar']),
  C(37, 'chief', 'แมงมุมกี่ทอ', 'ทารันทัน', 'Loom Spider', 'Tarantan', 'nature', 147, 'R', ['ใยกี่ทอพิษ|Loom Web Venom', 'ด้ายตรึงขา|Pinning Thread']),
  C(42, 'chief', 'หมีผลึกน้ำแข็ง', 'ไครโอบัค', 'Crystal Polar Bear', 'Cryobak', 'ice', 186, 'G', ['ตบหมีผลึกน้ำแข็ง|Rime Paw Slam', 'กระแทกด้วยไหล่ผลึก|Crystal Shoulder']),
  C(47, 'chief', 'ด้วงแรดมอสส์', 'รินโนเบล', 'Mossy Rhino Beetle', 'Rinnobel', 'nature', 146, 'G', ['ขวิดด้วงแรด|Rhino Beetle Gore', 'ปีกพัดใบไม้|Leaf Wing Gust']),
  C(50, 'chief', 'เตาเผาอิฐเดินได้', 'คิลเนอร์', 'Kiln Walker', 'Kilner', 'fire', 190, 'G', ['เตาเผากระแทก|Kiln Slam', 'เถ้าร้อนพ่น|Hot Ash Blast']),
  C(53, 'chief', 'นกกระสาไขลาน', 'คลอเกรน', 'Clockwork Heron', 'Clokren', 'lightning', 102, 'R', ['จะงอยกลไก|Clockwork Beak', 'เสียงเฟืองสะกดจิต|Hypnotic Gears']),
  C(59, 'chief', 'ตัวลิ่นเกราะศิลา', 'พังโกรัน', 'Stoneplate Pangolin', 'Pangoran', 'earth', 154, 'G', ['ม้วนตัวกลิ้งบด|Rolling Crush', 'เกล็ดหินกระแทก|Scale Slam']),
  C(60, 'chief', 'คางคกดอกไม้', 'บูฟลอรา', 'Blossom Toad', 'Buflora', 'nature', 154, 'R', ['ลิ้นคางคกพิษ|Venom Tongue', 'ละอองดอกไม้|Blossom Mist']),
];

/** big bosses by floor: floor 90 + 10 i; the grandest art last (core/roster.ts BIG_FLOORS) */
export const BIG_ORDER = [33, 11, 48, 38, 23, 13, 6, 44, 41, 56, 28, 43, 36, 21, 58, 1, 26, 20, 15, 14, 34, 9, 4, 8, 29, 5, 55, 54, 7, 3];
/** mini bosses by floor: floor 85 + 10 i */
export const MINI_ORDER = [24, 31, 18, 39, 45, 46, 16, 57, 52, 51, 49, 30, 40, 10];
/** chiefs in a ring: a band of floors holds 4 neighbours of it (core/roster.ts chiefBand) */
export const CHIEF_RING = [2, 19, 42, 22, 17, 60, 25, 37, 32, 12, 27, 50, 35, 47, 59, 53];
