/* กติกาเกมล้วน ไม่แตะ DOM: ใช้ได้ทั้งในเบราว์เซอร์ ใน Node (ทดสอบ) และย้ายไปฝั่งเซิร์ฟเวอร์ได้
   ค่าที่มาจากเอกสารออกแบบ v0.1 หมายเหตุว่า [GDD]  ค่าที่ปรับ/เติมเพื่อเดโม หมายเหตุว่า [เดโม] */
(function (root) {
'use strict';
const S = 1000;

const RES = { food: 'อาหาร', wood: 'ไม้', stone: 'หิน', coin: 'เหรียญ', core: 'แก่นธาร', meal: 'ชุดอาหาร',
  egg: 'ไข่เป็ด', herb: 'สมุนไพร', spice: 'เครื่องเทศ', shell: 'หอย', soup: 'ต้มสมุนไพร', clam: 'หอยอบใบตอง', curry: 'แกงเผ็ด', custard: 'ไข่ตุ๋น', treat: 'ขนมคู่หู' };
const CAP = { food: 250, wood: 200, stone: 150, egg: 9, herb: 9, spice: 9, shell: 9 };   // [GDD] สามอย่างแรก
const ING = ['shell', 'herb', 'spice', 'egg'];
/* อาหาร: ชุดอาหารใช้ฟื้นตัว อีกห้าจานพกออกรบได้เที่ยวละจาน แต่ละจานแก้ทางศัตรูคนละแบบ */
const DISH = {
  meal:    { cost: { food: 25 }, time: 30, fx: 'ฟื้นทีมที่จุดพักในซาก หรือให้คนพักฟื้นหายทันที' },
  soup:    { cost: { food: 15, herb: 2 }, time: 40, war: 1, fx: 'ทีมไม่ติดพิษ และฟื้น HP 4% ทุกจบรอบ' },
  clam:    { cost: { food: 15, shell: 2 }, time: 40, war: 1, fx: 'การทุบสองครั้งแรกของศัตรูเบาลง 40%' },
  curry:   { cost: { food: 15, spice: 2 }, time: 40, war: 1, fx: 'ตีศัตรูที่กำลังง้างหรือเกราะเปิดแรงขึ้น 20%' },
  custard: { cost: { food: 10, egg: 2 }, time: 40, war: 1, fx: 'คนแรกที่ล้มจะลุกขึ้นมาพร้อม HP 35% หนึ่งครั้งต่อเที่ยว' },
  treat:   { cost: { food: 10, egg: 1, spice: 1 }, time: 40, war: 1, fx: 'คู่หูพลังเต็มตั้งแต่เริ่ม และสะสมพลังเร็วขึ้นเท่าตัว' },
};

const BUILD = {
  center:   { name: 'ศูนย์เผ่า', size: 3, max: 1, cost: {}, time: 0, fixed: true, desc: 'หัวใจของเผ่า อัปเป็นระดับ 2 ด้วยแก่นธารจากซากโบราณ' },
  house:    { name: 'เรือนพัก', size: 2, max: 4, cost: { wood: 40, stone: 10 }, time: 45, desc: 'รับชาวบ้านเพิ่มได้ 3 คนต่อหลัง' },       // [GDD]
  dock:     { name: 'ท่าน้ำ', size: 2, max: 2, cost: { wood: 30, stone: 5 }, time: 25, desc: 'จับปลา วางแตะน้ำได้ผลผลิต +15%', make: ['food', 20, 60], near: 'water', up: { wood: 40, stone: 25 } },   // [GDD] 20/60วิ
  lumber:   { name: 'โรงไม้', size: 2, max: 2, cost: { wood: 25, stone: 5 }, time: 20, desc: 'ตัดไม้ วางชิดแนวป่าได้ผลผลิต +15%', make: ['wood', 16, 60], near: 'forest', up: { wood: 40, stone: 25 } },
  quarry:   { name: 'ลานหิน', size: 2, max: 2, cost: { wood: 35 }, time: 20, desc: 'ขุดหิน วางชิดโขดหินได้ผลผลิต +15%', make: ['stone', 12, 60], near: 'rock', up: { wood: 40, stone: 25 } },
  training: { name: 'ลานฝึก', size: 2, max: 1, cost: { wood: 35, stone: 15 }, time: 30, desc: 'ฝึกชาวบ้านเป็นนักรบสายต่าง ๆ' },          // [GDD]
  kitchen:  { name: 'โรงครัว', size: 2, max: 1, cost: { wood: 45, stone: 20 }, time: 30, desc: 'ทำอาหารแก้ทางศัตรู และอาคารผลิตในระยะ 3 ช่องได้ +10%', after: 2, up: { wood: 80, stone: 60, coin: 60, core: 1 } },
  coop:     { name: 'เล้าเป็ด', size: 2, max: 1, cost: { wood: 45, stone: 15 }, time: 30, desc: 'เป็ดออกไข่ไว้ทำอาหาร วางติดน้ำได้ไข่เพิ่ม', make: ['egg', 2, 100], near: 'water', add: .5, after: 3, up: { wood: 50, stone: 30 } },
  tower:    { name: 'หอสังเกตการณ์', size: 1, max: 2, cost: { wood: 50, stone: 30 }, time: 40, desc: 'บนเนินมองเห็นทางไปซากโบราณ ใกล้สวนช่วยเฝ้าโจร', after: 3 },
  garden:   { name: 'สวนริมน้ำ', size: 2, max: 2, cost: { wood: 30, stone: 5 }, time: 25, desc: 'ปลูกผักได้ 4 แปลง ติดน้ำดินชื้นเอง ผักโตเร็ว', after: 2, crew: 1 },
  pavilion: { name: 'ศาลาคู่หู', size: 2, max: 1, cost: { wood: 50, stone: 25 }, time: 30, desc: 'ฟักไข่และเลือกสัตว์คู่หูร่วมทีม', after: 3 },
  lantern:  { name: 'โคมหิน', size: 1, max: 12, cost: { stone: 8 }, time: 0, decor: 1, desc: 'ของแต่ง ขวัญเผ่า +1' },
  flower:   { name: 'กระบะดอกไม้', size: 1, max: 12, cost: { wood: 8 }, time: 0, decor: 1, desc: 'ของแต่ง ขวัญเผ่า +1' },
  banner:   { name: 'ธงเผ่า', size: 1, max: 12, cost: { coin: 15 }, time: 0, decor: 1, desc: 'ของแต่ง ขวัญเผ่า +1' },
  fence:    { name: 'รั้วไม้', size: 1, max: 20, cost: { wood: 3 }, time: 0, decor: 0, desc: 'ของแต่ง จัดแนวเขตหมู่บ้าน' },
  totem:    { name: 'เสาวิญญาณธาร', size: 1, max: 4, cost: { coin: 40, stone: 10 }, time: 0, decor: 3, desc: 'ของแต่ง ขวัญเผ่า +3' },
};
/* สวน: หนึ่งสวนมี 4 แปลง ปลูกคนละชนิดได้  น้ำ ดิน และคนสวนมีผลกับเวลาโตเท่านั้น ผลผลิตเท่าเดิมเสมอ
   ผักสุกรอได้ไม่เน่า แต่ค้างแปลงไว้นานโจรจะมา  like: wet ชอบติดน้ำ  dry ชอบดินแห้ง */
const CROP = {
  veg:   { name: 'ผักบุ้ง', make: ['food', 5], time: 60, like: 'wet' },
  rice:  { name: 'ข้าว', make: ['food', 20], time: 300, like: 'wet' },
  lemon: { name: 'ตะไคร้', make: ['herb', 1], time: 150 },
  chili: { name: 'พริก', make: ['spice', 1], time: 150, like: 'dry' },
  gold:  { name: 'ดาวเรือง', make: ['coin', 4], time: 240 },
};
const BEDS = 4, WET = 120;                                               // วินาทีที่ดินชื้นหลังรดน้ำหนึ่งครั้ง
/* โจรอีเห็น: ผักสุกค้างแปลงครบ wait วินาทีจึงย่องมา  ใช้เวลา sneak ก่อนถึงแปลง  ได้ของแล้วซ่อนตัวอยู่ stay  เว้นช่วง rest ก่อนมาใหม่ */
const THIEF = { wait: 90, sneak: 22, stay: 300, rest: 240, near: 5, coin: 3 };
const NEAR = { water: ['ติดน้ำ', .15], forest: ['ชิดป่า', .15], rock: ['ชิดโขดหิน', .15] };
const KITCHEN = .10, BONUS_MAX = .25, KITCHEN_R = 3;                     // [GDD]
const MORALE_MAX = 10;

const JOBS = {
  scout: { name: 'นักสำรวจ', role: 'เริ่มต้น เก่งเรื่องหาเบาะแส', hp: 88, atk: 17, def: 9, spd: 12, ranged: false,
           skill: { id: 'weak', name: 'หาจุดอ่อน', desc: 'โจมตี 1.2 เท่า และลดเกราะพลังของเป้าหมายจนหมด' } },
  guard: { name: 'ผู้พิทักษ์ค้อนหิน', role: 'แนวหน้า รับการโจมตี', hp: 125, atk: 19, def: 16, spd: 8, ranged: false,
           skill: { id: 'wall', name: 'ตั้งรับ', desc: 'รับเกราะ 20% ของ HP สูงสุด 1 รอบ แล้วโจมตี' } },
  spear: { name: 'นักขว้างหอก', role: 'โจมตีเป้าหมายเดี่ยว', hp: 82, atk: 30, def: 8, spd: 11, ranged: true,
           skill: { id: 'pierce', name: 'หอกเจาะเกราะ', desc: 'โจมตี 1.5 เท่า มองข้าม DEF ครึ่งหนึ่ง' } },
  sling: { name: 'พรานสลิง', role: 'โจมตีเร็ว เปิดทางให้ทีม', hp: 78, atk: 23, def: 7, spd: 17, ranged: true,
           skill: { id: 'mark', name: 'ทำเครื่องหมาย', desc: 'โจมตี และให้เป้าหมายรับดาเมจเพิ่ม 30% ในการโดนตี 2 ครั้งถัดไป' } },
  heal:  { name: 'หมอยาสมุนไพร', role: 'ฟื้นฟูและล้างพิษ', hp: 84, atk: 14, def: 9, spd: 10, ranged: true,
           skill: { id: 'balm', name: 'ประคบ', desc: 'ฟื้น HP 25% ให้คนที่เจ็บสุด และล้างพิษ' } },
};
const TRAIN = { cost: { food: 25 }, time: 60 };                          // [GDD]
const CD = 3;                                                            // [GDD]

const PETS = {
  otter:    { name: 'นากหิน', skill: 'กางเกราะแนวหน้า 25% ของ HP สูงสุด', trait: 'พาทีมข้ามน้ำเชี่ยวได้', find: 'shell', help: 'เก็บของลอยน้ำให้เอง', every: 8 },
  deer:     { name: 'กวางตะเกียง', skill: 'รักษาคนที่บาดเจ็บที่สุด 20%', trait: 'ส่องทางลับในความมืด', find: 'herb', help: 'คนพักและคนฝึกเสร็จเร็วขึ้นเท่าตัว' },
  squirrel: { name: 'กระรอกเมฆ', skill: 'โจมตีศัตรูสองตัว', trait: 'ปีนเก็บหีบบนที่สูง', find: 'spice', help: 'เก็บผลผลิตที่พร้อมแล้วให้เอง', every: 20 },
};
const GATHER = 60, PET_REST = 60;                                        // วินาที: หาวัตถุดิบหนึ่งชิ้น / พักหลังกลับจากเดินทาง

const FOES = {
  monkey: { name: 'ลิงโคลน', hp: 66, atk: 22, def: 6, spd: 13, ai: ['hit', 'wind', 'heavy'] },
  shroom: { name: 'เห็ดพิษ', hp: 58, atk: 19, def: 5, spd: 9, ranged: true, ai: ['poison', 'snipe', 'snipe'] },
  toad:   { name: 'คางคกหิน', hp: 96, atk: 25, def: 16, spd: 7, ai: ['guard', 'hit', 'hit'] },
  civet:  { name: 'โจรอีเห็น', hp: 70, atk: 19, def: 6, spd: 16, ai: ['hit', 'snipe', 'pack', 'flee'] },
  heron:  { name: 'นกกระสาหมอก', hp: 76, atk: 23, def: 6, spd: 15, trait: 'dodge', ai: ['snipe', 'hit', 'wind', 'heavy'] },
  pango:  { name: 'ลิ่นเกล็ดหิน', hp: 90, atk: 22, def: 10, spd: 6, trait: 'shell', ai: ['guard', 'hit', 'wind', 'heavy', 'open'] },
  bat:    { name: 'ค้างคาวถ้ำ', hp: 72, atk: 21, def: 5, spd: 18, ai: ['bite', 'bite', 'snipe'] },
  crab:   { name: 'ปูหินเฝ้าสะพาน', hp: 330, atk: 36, def: 18, spd: 10, boss: true, ai: ['hit', 'wind', 'slam', 'open'] },
  golem:  { name: 'ผู้เฝ้าซาก', hp: 400, atk: 42, def: 20, spd: 6, boss: true, ai: ['snipe', 'wind', 'slam', 'open'] },
};
const INTENT = {
  hit:    ['ตีแนวหน้า', 'ตีคนที่ยืนหน้าสุด'],
  snipe:  ['เล็งแนวหลัง', 'โจมตีคนที่ยืนหลังสุด'],
  poison: ['พ่นพิษ', 'โจมตีคนกลาง พิษทำงานตอนจบรอบ 3 รอบ'],
  wind:   ['กำลังง้าง', 'ไม่ตีรอบนี้ รอบหน้าจะตีหนัก'],
  heavy:  ['ทุบหนัก', 'โจมตีแนวหน้า 2 เท่า ควรตั้งรับ'],
  slam:   ['ทุบทั้งทีม', 'โจมตีทุกคน 1.6 เท่า ควรตั้งรับ'],
  open:   ['เกราะเปิด', 'ไม่ตีรอบนี้ และรับดาเมจเพิ่ม 40% ควรเร่งบุก'],
  bite:   ['ดูดเลือด', 'กัดคนที่ HP เหลือน้อยสุด แล้วฟื้น HP เท่าที่กัดเข้า เกราะกันได้'],
  pack:   ['มัดถุง', 'ไม่ตีรอบนี้ รอบหน้าจะหนี'],
  flee:   ['กำลังหนี', 'หนีตอนจบรอบนี้ รีบจัดการ'],
  guard:  ['ตั้งเกราะ', 'รับเกราะ 15% ของ HP สูงสุด'],
};
/* ลักษณะพิเศษของศัตรู: เห็นตั้งแต่หน้าจัดทีม และมีคนในทีมที่แก้ได้เสมอ */
const TRAIT = {
  dodge: ['ปัดอาวุธไกล', 'หอก ลูกหิน และยาโดนแค่ 1 ใน 4 จนกว่าพรานสลิงจะทำเครื่องหมาย', .25, 'อาวุธไกลโดน 1 ใน 4 แก้ด้วยพรานสลิง'],
  shell: ['เกล็ดแข็ง', 'โดนตีแค่ 1 ใน 3 จนกว่านักสำรวจจะหาจุดอ่อน หรือตอนเกราะเปิด', 1 / 3, 'โดนตีแค่ 1 ใน 3 แก้ด้วยนักสำรวจ'],
};
const PLANS = {                                                          // [เดโม] GDD ให้ ±10%
  rush:  { name: 'เร่งบุก', out: 1.25, inn: 1.2, desc: 'ดาเมจ +25% แต่โดนแรงขึ้น 20%' },
  guard: { name: 'ตั้งรับ', out: .8, inn: .6, shield: .1, desc: 'รับดาเมจลดลง 40% และได้เกราะ 10% ของ HP แต่ตีเบาลง 20%' },
  skill: { name: 'ใช้สกิล', out: 1, inn: 1, desc: 'ให้คนที่เลือกใช้สกิล' },
};
const MAXR = 8;                                                          // [GDD]
const PET_START = 50, PET_GAIN = 25;                                     // [เดโม] GDD เริ่ม 0 ใช้ได้รอบ 5

const STAGES = [
  { id: 1, name: 'ชายน้ำธารแรก', scene: 0, food: 20, foes: ['monkey', 'monkey'], first: { wood: 15, stone: 10, coin: 20 }, again: { wood: 8, stone: 4, coin: 10, shell: 1 }, xp: 18, ing: { shell: 3 },   // [GDD] 15/10
    text: 'ลิงโคลนยึดชายน้ำไว้ จังหวะที่มันง้างไม้ รอบถัดไปจะตีหนัก' },
  { id: 2, name: 'ป่าไผ่เสียงลม', scene: 1, food: 20, foes: ['toad', 'monkey', 'shroom'], first: { wood: 25, stone: 20, coin: 30 }, again: { wood: 10, stone: 8, coin: 14, herb: 1 }, xp: 26, ing: { herb: 3 },
    text: 'คางคกหินหนังหนากันทางไว้ ส่วนเห็ดพิษพ่นพิษอยู่ด้านหลัง' },
  { id: 3, name: 'สะพานเก่าของปูหิน', scene: 2, food: 20, foes: ['crab'], first: { core: 1, coin: 60, stone: 30, wood: 20 }, again: { stone: 14, coin: 20, spice: 1 }, xp: 45, boss: true, ing: { spice: 3 },
    text: 'ปูหินทุบทั้งทีมในรอบที่ 3 แล้วเกราะจะเปิดในรอบที่ 4' },
  { id: 4, name: 'ซากโบราณใต้สายน้ำ', scene: 3, food: 30, route: true, first: { core: 2, coin: 80 }, again: { core: 1, coin: 30, wood: 20, herb: 1, spice: 1 }, xp: 60, boss: true, ing: { shell: 2, herb: 2, spice: 2 },
    text: 'เส้นทาง 5 จุด บาดแผลติดตัวไปทุกจุด ลงมาพร้อมคู่หูจะมีทางเลือกเพิ่ม' },
];
/* ระดับความเข้มของด่านเดิม: เปลี่ยนกลุ่มศัตรูและโจทย์ ไม่ใช่แค่ตัวเลข  เปิดทีละขั้นเมื่อชนะขั้นก่อนหน้า
   foes = กลุ่มศัตรู (ซากโบราณคือกลุ่มในโถง)  mod = สิ่งที่บอสทำต่างจากเดิม */
const RANK = [{ name: 'ปกติ', xp: 1, more: 1 }, { name: 'เข้ม', xp: 1.5, more: 1.5 }, { name: 'เข้มมาก', xp: 2, more: 2 }];
const HARD = {
  1: [{ mul: 2.1, hit: 2.1, foes: ['heron', 'heron'], text: 'ฝูงนกกระสาหมอกลงมาจับปลา ปีกมันปัดหอกและลูกหินได้' },
      { mul: 2, hit: 2, foes: ['heron', 'heron', 'heron'], text: 'นกกระสาหมอกทั้งฝูง แนวหน้าที่แข็งแรงสำคัญกว่าอาวุธไกล' }],
  2: [{ mul: 1.9, hit: 1.9, foes: ['pango', 'pango'], text: 'ลิ่นเกล็ดหินขดตัวขวางทาง ต้องมีคนหาจุดอ่อนของเกล็ด' },
      { mul: 3.6, hit: 2.8, foes: ['shroom', 'shroom', 'shroom'], text: 'ดงเห็ดพิษทึบทั้งป่า พิษจะค่อย ๆ กินทั้งทีม เตรียมอาหารไปให้ดี' }],
  3: [{ mul: 1.45, hit: 1.45, mod: { ai: ['hit', 'wind', 'slam', 'wind', 'slam', 'open'] }, text: 'ปูหินทุบซ้อนสองครั้ง รอบที่ 3 และ 5 แล้วเกราะจึงเปิดในรอบที่ 6' },
      { mul: 1.75, hit: 1.75, mod: { trait: 'shell' }, text: 'กระดองปูหินพอกหินหนาขึ้น นักสำรวจหาจุดอ่อนได้ หรือรอตอนเกราะเปิด' }],
  4: [{ mul: 1.15, hit: 1.2, foes: ['toad', 'bat', 'bat'], text: 'ค้างคาวถ้ำยึดโถงเสา มันกัดคนที่เจ็บที่สุดแล้วฟื้นตัวเอง' },
      { mul: 1.4, hit: 1.4, foes: ['heron', 'heron', 'bat'], mod: { trait: 'shell' }, text: 'ในโถงมีฝูงบิน ส่วนผู้เฝ้าซากหุ้มเกล็ดหินแข็ง ทีมเดียวต้องรับได้ทั้งสองแบบ' }],
};
const stageAt = (st, r) => { if (!r) return st; const k = RANK[r], z = HARD[st.id][r - 1], again = {}; for (const q in st.again) again[q] = q === 'core' ? st.again[q] : Math.round(st.again[q] * k.more); return { ...st, ...z, rank: r, name: st.name + ' ระดับ' + k.name, xp: Math.round(st.xp * k.xp), first: { coin: 40 * r, ...st.ing, ...(st.boss ? { core: r } : {}) }, again }; };
const rankOpen = (s, st, r) => !r || (st.id !== 'raid' && !!s.done[st.id] && (s.rank[st.id] || 0) >= r - 1);
/** การต่อสู้ทุกครั้งของด่าน ตามลำดับ */
const fights = st => st.route ? routeOf(st).filter(n => n.t === 'fight').map(n => n.foes) : [st.foes];
const routeOf = st => st.foes ? ROUTE.map(n => n.t === 'fight' && n.foes[0] !== 'golem' ? { ...n, foes: st.foes } : n) : ROUTE;
const RAID = { id: 'raid', name: 'ค่ายลิงโคลน', scene: 0, food: 0, xp: 16, again: { wood: 14, coin: 18 }, text: 'ลิงโคลนตั้งค่ายฝั่งตรงข้าม ชาวบ้านใหม่ไม่กล้าเข้าเผ่าจนกว่าจะไล่ไป' };
const ranks = s => Object.values(s.rank).reduce((a, r) => a + r, 0);
/** พรรคพวกในค่ายเปลี่ยนไปตามที่เผ่าเคยผ่านมา  จบซากโบราณแล้วเริ่มเจอศัตรูที่มีลักษณะพิเศษ */
const CAMPS = [['monkey', 'heron', 'monkey'], ['pango', 'monkey', 'shroom'], ['monkey', 'bat', 'bat'], ['toad', 'monkey', 'shroom']];
const raidStage = s => ({ ...RAID, foes: s.raid, mul: 1 + (s.done[4] ? .1 + .08 * ranks(s) : 0) });

const DEN = { id: 'thief', name: 'ที่ซ่อนโจรอีเห็น', scene: 1, food: 0, xp: 18, again: {}, text: 'จัดการตัวที่แบกถุงให้ทันก่อนมันหนี แต่ละถุงที่ชิงได้คือผักที่ได้คืน' };
/** ด่านไล่โจรตามของที่หายไปตอนนี้: ยิ่งเผ่าโต แก๊งยิ่งใหญ่ */
const denStage = s => ({ ...DEN, foes: Array(s.done[4] ? 3 : 2).fill('civet'), bags: s.thief.bag, mul: 1 + .12 * ranks(s) });

/* คืนเฝ้ายาม: ผู้เล่นจุดคบไฟเริ่มเอง ศัตรูมาสองทางพร้อมกัน แบ่งหกคนเป็นสองทีม  ผ่านแล้วได้คืนถัดไปที่ยากขึ้นเรื่อย ๆ ไม่มีวันจบ
   at = ปากทาง  ของที่ตั้งใกล้ปากทางช่วยทีมที่เฝ้าทางนั้น  แพ้แล้วไม่เสียบ้าน คน หรือของ */
const ROADS = [{ id: 'bridge', name: 'ทางสะพาน', at: [13, 16], scene: 4 }, { id: 'pass', name: 'ทางช่องเขา', at: [5, 5], scene: 5 }];
const WARD = {
  tower:   { n: 1, r: 5, v: .15, tag: 'หอ', name: 'หอยิงช่วย', fx: 'ศัตรูเสีย HP 15% ก่อนเริ่ม', how: 'หอในระยะ 5 ช่อง' },
  lantern: { n: 2, r: 4, tag: 'โคมหิน', name: 'มีแสงไฟ', fx: 'เห็นท่าของศัตรูทุกตัว', how: 'โคมหิน 2 ต้นในระยะ 4 ช่อง' },
  fence:   { n: 3, r: 4, v: .15, tag: 'รั้วไม้', name: 'มีแนวรั้ว', fx: 'รอบแรกทั้งทีมมีเกราะ 15%', how: 'รั้วไม้ 3 ช่องในระยะ 4 ช่อง' },
};
/* ศัตรูของแต่ละคืน [ทางสะพาน, ทางช่องเขา] k = แรงของแต่ละทาง ปรับจากการจำลอง ให้แบ่งทีมมั่ว ๆ ยันได้ราวเก้าในสิบที่คืนแรก เหลือหกในสิบที่คืนเก้า (tests/night.js)
   ครบเก้าคืนแล้ววนใหม่ คู่ที่มาสองตัวกลายเป็นสาม ที่เหลือแรงขึ้น */
const NIGHTS = [
  { a: ['monkey', 'monkey'], b: ['shroom', 'monkey'], k: [1.85, 2.2], text: 'ฝูงเล็กมาหยั่งเชิงทั้งสองทาง' },
  { a: ['toad', 'monkey'], b: ['bat', 'bat'], k: [1.75, 1.5], text: 'ค้างคาวบินลงช่องเขา คางคกกระโดดข้ามสะพาน' },
  { a: ['crab'], b: ['monkey', 'shroom', 'monkey'], k: [1.25, 1.45], text: 'ปูหินตัวเก่ากลับมาที่สะพาน ลูกน้องอ้อมไปทางช่องเขา' },
  { a: ['pango', 'monkey'], b: ['heron', 'heron'], k: [1.9, 1.6], text: 'ลิ่นมาทางสะพาน นกกระสามาทางช่องเขา คนแก้ทางต้องไปให้ถูกทาง' },
  { a: ['monkey', 'toad', 'monkey'], b: ['bat', 'shroom', 'bat'], k: [1.45, 1.3], text: 'มาเต็มทั้งสองทาง ฝั่งช่องเขากัดคนเจ็บ' },
  { a: ['heron', 'pango'], b: ['golem'], k: [1.75, 1.05], text: 'ผู้เฝ้าซากเดินลงช่องเขา ส่วนสะพานต้องใช้คนแก้ทางสองแบบ' },
  { a: ['pango', 'pango'], b: ['heron', 'bat', 'heron'], k: [1.12, 1.45], text: 'เกล็ดแข็งทางหนึ่ง ปีกปัดหอกอีกทางหนึ่ง' },
  { a: ['toad', 'pango', 'shroom'], b: ['bat', 'bat', 'bat'], k: [1.5, 1.4], text: 'ค้างคาวทั้งฝูง กับแนวหน้าหนาที่สะพาน' },
  { a: ['crab'], b: ['golem'], k: [1.25, 1.4], mod: [{ trait: 'shell' }, null], text: 'หัวโจกมาพร้อมกันทั้งสองทาง' },
];
const NIGHT = { food: 20, lap: .22, rest: .3, both: 20 };
const nightOpen = s => !!s.done[4];
/** ระยะเป็นช่องจากอาคารถึงปากทาง */
const reach = (b, [x, y]) => { const n = BUILD[b.type].size - 1; return Math.max(b.x - x, x - b.x - n, b.y - y, y - b.y - n, 0); };
/** ของช่วยเฝ้าที่ทาง i: นับจำนวนที่ตั้งไว้แล้วในระยะ */
const wards = (s, i) => Object.fromEntries(Object.keys(WARD).map(k => [k, s.b.filter(b => b.type === k && b.st === 'ok' && reach(b, ROADS[i].at) <= WARD[k].r).length]));
function nightStage(s, n = (s.night || 0) + 1) {
  const z = NIGHTS[(n - 1) % NIGHTS.length], lap = Math.floor((n - 1) / NIGHTS.length), ing = ING[n % ING.length];
  return { id: 'night', n, name: 'คืนเฝ้ายาม คืนที่ ' + n, food: NIGHT.food, xp: 16 + Math.min(16, 2 * n), text: z.text, first: { coin: 30 + 10 * Math.min(n, 12), [ing]: 2, ...(n % 3 ? {} : { core: 1 }) },
    roads: ROADS.map((r, i) => { const w = wards(s, i), f = i ? z.b : z.a, two = lap && f.length === 2, mul = z.k[i] * (1 + NIGHT.lap * (lap - (two ? 1 : 0))) * (two ? .95 : 1); return { ...r, foes: two ? [...f, f[0]] : f, mul: +mul.toFixed(3), hit: +(1 + (mul - 1) * .9).toFixed(3), mod: z.mod ? z.mod[i] : null, wards: w, has: Object.fromEntries(Object.keys(WARD).map(q => [q, w[q] >= WARD[q].n])) }; }) };
}

/* เส้นทางซากโบราณ: จุดเลือก 2 จุด ต่อสู้ 2 จุด ตั้งแคมป์ 1 จุด */
const ROUTE = [
  { t: 'event', name: 'ประตูหินจมน้ำ', text: 'น้ำเชี่ยวขวางประตูซาก ต้องเลือกวิธีข้าม', opts: [
    { id: 'wade', text: 'ลุยน้ำข้ามไป', note: 'ทุกคนเสีย HP 12%', hurt: .12 },
    { id: 'raft', text: 'ต่อแพข้าม', note: 'ใช้ไม้ 10', cost: { wood: 10 } },
    { id: 'otter', text: 'ให้นากหินนำทาง', note: 'ข้ามปลอดภัย เจอแก่นธาร 1', pet: 'otter', gain: { core: 1 } },
    { id: 'read', text: 'ให้นักสำรวจอ่านรอยบนหิน', note: 'พบทางแห้ง ได้ 15 เหรียญ', job: 'scout', gain: { coin: 15 } }] },
  { t: 'fight', name: 'โถงเสาเรืองแสง', foes: ['toad', 'shroom', 'monkey'] },
  { t: 'event', name: 'ทางแยกในเงามืด', text: 'มีเสียงหยดน้ำจากทางซ้าย และแสงริบหรี่จากปล่องด้านบน', opts: [
    { id: 'safe', text: 'เดินทางตรง', note: 'ไม่มีอะไรเกิดขึ้น' },
    { id: 'dark', text: 'คลำทางในความมืด', note: 'ทุกคนเสีย HP 8% ได้ 25 เหรียญ', hurt: .08, gain: { coin: 25 } },
    { id: 'deer', text: 'ให้กวางตะเกียงส่องทาง', note: 'พบห้องลับ ได้แก่นธาร 1', pet: 'deer', gain: { core: 1 } },
    { id: 'squirrel', text: 'ให้กระรอกเมฆปีนปล่อง', note: 'เก็บหีบ ได้หิน 25 และ 20 เหรียญ', pet: 'squirrel', gain: { stone: 25, coin: 20 } }] },
  { t: 'camp', name: 'ลานพักริมธารใต้ดิน', text: 'ที่นี่ปลอดภัยพอให้พักหายใจก่อนเจอผู้เฝ้าซาก', opts: [
    { id: 'eat', text: 'กินชุดอาหาร', note: 'ฟื้น HP 40% ทั้งทีม ใช้ชุดอาหาร 1', cost: { meal: 1 }, heal: .4 },
    { id: 'rest', text: 'พักสั้น ๆ', note: 'ฟื้น HP 12% ทั้งทีม', heal: .12 },
    { id: 'gather', text: 'เก็บของแทนการพัก', note: 'ได้หิน 15', gain: { stone: 15 } }] },
  { t: 'fight', name: 'ห้องผู้เฝ้าซาก', foes: ['golem'] },
];

const NAMES = ['ก้อน', 'ใบบัว', 'ทิว', 'มะลิ', 'คราม', 'ข้าวหอม', 'ดิน', 'ปลายฟ้า', 'ตะวัน', 'น้ำผึ้ง', 'ไผ่', 'บุหงา', 'ศิลา', 'จันทร์', 'ลำธาร', 'ขวัญ', 'เมฆ', 'พลอย'];

/* ------------------------------------------------ สถานะ */
const zero = () => Object.fromEntries(Object.keys(RES).map(k => [k, 0]));
/** เซฟจากเกมรุ่นก่อน: เติมช่องของระบบที่เพิ่มทีหลัง แล้วคืนทีมที่ค้างระหว่างเดินทาง */
function load(s) { s.res = { ...zero(), ...s.res }; for (const k of ['posts', 'prest', 'pgo', 'rank']) s[k] = s[k] || {}; s.cooked = s.cooked || 0;
  for (const k of ['farmed', 'caught']) s[k] = s[k] || 0; s.thief = s.thief || null; s.sneak = s.sneak || null; s.thiefIn = s.thiefIn || THIEF.wait * S;
  s.night = s.night || 0; s.quest = goal(s); s.ver = 3;              // เป้าหมายที่แทรกเข้ามาทีหลัง หมู่บ้านที่ผ่านช่วงนั้นมาแล้วข้ามไป
  abortTrip(s); for (const p of s.p) if (p.busy && p.busy.t === 'trip') p.busy = null; return s; }      // ทีมบนแผนที่เปิด: world/rules.js จองคนใหม่เองตอนเปิดโลก
function newGame(now, map) {
  const s = { v: 1, ver: 3, t: now, res: { ...zero(), food: 100, wood: 100, stone: 35 }, nid: 1, b: [], p: [], pets: [], pet: null, eggs: 0,   // [GDD]
    posts: {}, prest: {}, pgo: {}, rank: {}, night: 0, cooked: 0, farmed: 0, caught: 0, thief: null, sneak: null, thiefIn: THIEF.wait * S,
    done: {}, wins: 0, quest: 0, recruit: 75 * S, raid: null, raidIn: 0, drift: [], driftIn: 4 * S, seed: 7, built: 0, trained: 0, collected: 0, seenEnd: false };
  put(s, 'center', 11, 10); put(s, 'house', 15, 13); const d = put(s, 'dock', 6, 14);
  for (let i = 0; i < 5; i++) addPerson(s);
  s.p[0].work = d.id;
  startRound(s, d, map); d.left = 6 * S;                                 // ให้มีของเก็บตั้งแต่ต้น
  return s;
}
const nextId = s => s.nid++;
function put(s, type, x, y, flip) { const b = { id: nextId(s), type, x, y, f: flip ? 1 : 0, lv: 1, st: 'ok', left: 0, ready: 0, helped: 0, y0: 0 }; if (type === 'garden') { b.beds = Array.from({ length: BEDS }, () => ({ k: null, g: 0, l: null })); b.wet = 0; } s.b.push(b); return b; }
function addPerson(s) {
  const n = s.p.length, p = { id: nextId(s), name: NAMES[(s.pn = (s.pn || 0) + 1, s.pn - 1) % NAMES.length], look: n % 3, job: 'scout', lv: { scout: 1 }, xp: {}, work: 0, busy: null };
  s.p.push(p); return p;
}
const cap = s => s.b.reduce((a, b) => a + (b.st === 'build' ? 0 : b.type === 'house' ? 3 : b.type === 'center' ? (b.lv > 1 ? 8 : 5) : 0), 0);      // เริ่ม 5+3 = 8 [GDD]
const count = (s, t, ok) => s.b.filter(b => b.type === t && (!ok || b.st !== 'build')).length;
const find = (s, id) => s.b.find(b => b.id === id);
const person = (s, id) => s.p.find(p => p.id === id);
const has = (s, c) => Object.entries(c || {}).every(([k, v]) => s.res[k] >= v);
const pay = (s, c) => { for (const k in c) s.res[k] -= c[k]; };
const gain = (s, c) => { for (const k in c) s.res[k] = (s.res[k] || 0) + c[k]; };   // รางวัลเกินเพดานได้ เฉพาะผลผลิตที่ติดเพดาน
const morale = s => Math.min(MORALE_MAX, s.b.reduce((a, b) => a + (BUILD[b.type].decor || 0), 0));
const worker = (s, b) => s.p.find(p => p.work === b.id);
const unlocked = (s, t) => !BUILD[t].after || !!s.done[BUILD[t].after];

/* ------------------------------------------------ แผนที่ */
function mapInfo(M) {
  const N = M.grid.length, tile = (x, y) => (M.grid[y] && M.grid[y][x]) || 'x';
  const solid = new Map();
  for (const [k, x, y] of M.ents) if (k !== 'reeds' && k !== 'lotus') solid.set((x | 0) + ',' + (y | 0), k);
  const kind = (x, y) => { const k = solid.get(x + ',' + y) || ''; return /^(tree|bamboo|palm)/.test(k) ? 'forest' : /^rock/.test(k) ? 'rock' : k ? 'bush' : ''; };
  return { N, tile, kind, water: (x, y) => 'wsb'.includes(tile(x, y)) };
}
const BRIDGE = { x0: 13, x1: 13, y0: 17, y1: 23 };
function canPlace(s, m, type, x, y, ignore) {
  const n = BUILD[type].size; let wet = 0, hill = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const X = x + i, Y = y + j, t = m.tile(X, Y);
    if (X < 2 || Y < 1 || X > 21 || Y > 20) return { ok: false, why: 'อยู่นอกเขตหมู่บ้าน' };
    if (t === 'w' || t === 's' || t === 'b') wet++; else if (t === 'h') hill++; else if (t !== '.') return { ok: false, why: 'พื้นลาดชันเกินไป' };
    if (m.kind(X, Y)) return { ok: false, why: 'มีต้นไม้หรือโขดหินขวาง' };
    if (X >= BRIDGE.x0 && X <= BRIDGE.x1 && Y >= BRIDGE.y0 && Y <= BRIDGE.y1) return { ok: false, why: 'กันทางขึ้นสะพานไว้' };
    for (const b of s.b) { const k = BUILD[b.type].size; if (b.id !== ignore && X >= b.x && X < b.x + k && Y >= b.y && Y < b.y + k) return { ok: false, why: 'ทับกับ' + BUILD[b.type].name }; }
  }
  if (hill && hill < n * n) return { ok: false, why: 'พื้นไม่เสมอกัน' };
  if (type === 'dock') { if (wet > 2) return { ok: false, why: 'ต้องมีฐานบนฝั่งอย่างน้อยครึ่งหนึ่ง' }; }
  else if (wet) return { ok: false, why: 'วางบนน้ำไม่ได้' };
  return { ok: true, hill: hill > 0 };
}
/** โบนัสตำแหน่ง: คืนรายการเหตุผลและผลรวม (เพดาน +25%) */
function bonus(s, m, type, x, y, ignore) {
  const d = BUILD[type], n = d.size, list = []; let sum = 0;
  if (type === 'tower') {
    const h = m.tile(x, y) === 'h', g = s.b.filter(b => b.type === 'garden'); list.push([h ? 'บนเนิน: เห็นทางไปซากโบราณ' : 'พื้นราบ: ยอดไม้บัง มองไม่เห็นซากโบราณ', h ? 1 : 0]);
    if (g.length) { const k = g.some(b => gap(b, { x, y, type }) <= THIEF.near); list.push([k ? 'ใกล้สวน: เฝ้าโจรให้' : 'ไกลสวน: มองไม่เห็นโจร', k ? 1 : 0]); } return { list: [...list, ...guards(s, type, x, y)], sum, high: h };
  }
  if (type === 'garden') { const k = wetAt(m, x, y); return { list: [[k ? 'ติดน้ำ: ดินชื้นเอง ผักโตเร็ว' : 'ไม่ติดน้ำ: ต้องรดน้ำเอง แต่พริกชอบ', k ? 1 : 0]], sum }; }
  if (WARD[type]) return { list: guards(s, type, x, y), sum };
  if (!d.make) {
    if (type === 'kitchen') { const k = s.b.filter(b => b.id !== ignore && BUILD[b.type].make && !BUILD[b.type].add && gap(b, { x, y, type }) <= KITCHEN_R).length; return { list: [['อาคารผลิตในระยะ: ' + k + ' หลัง', k ? 1 : 0]], sum: 0 }; }
    return { list, sum };
  }
  let hit = 0;
  for (let X = x - 1; X <= x + n; X++) for (let Y = y - 1; Y <= y + n; Y++) {
    if ((X === x - 1 || X === x + n) && (Y === y - 1 || Y === y + n)) continue;
    if (d.near === 'water' ? m.water(X, Y) : m.kind(X, Y) === d.near) hit++;
  }
  const [nm] = NEAR[d.near], v = d.add || NEAR[d.near][1];
  list.push([nm, hit ? v : 0]); if (hit) sum += v;
  const kit = s.b.some(b => b.type === 'kitchen' && b.st !== 'build' && gap(b, { x, y, type }) <= KITCHEN_R);
  if (d.add) return { list, sum };                                       // จำนวนไข่เป็นเลขเล็ก โบนัสครัว +10% จึงไม่มีผล
  if (kit) { list.push(['ใกล้โรงครัว', KITCHEN]); sum += KITCHEN; }
  return { list, sum: Math.min(BONUS_MAX, sum) };
}
/** ของชิ้นนี้ช่วยเฝ้าทางไหนตอนกลางคืน */
const guards = (s, type, x, y) => nightOpen(s) ? ROADS.filter(r => reach({ type, x, y }, r.at) <= WARD[type].r).map(r => [`ใกล้${r.name}: ${WARD[type].fx}`, 1]) : [];
/** สวนที่มุม (x,y) มีด้านใดแตะน้ำไหม */
const wetAt = (m, x, y) => { for (let i = 0; i < 2; i++) if (m.water(x + i, y - 1) || m.water(x + i, y + 2) || m.water(x - 1, y + i) || m.water(x + 2, y + i)) return true; return false; };
function gap(a, b) {
  const p = BUILD[a.type].size, q = BUILD[b.type].size;
  return Math.max(Math.max(a.x - (b.x + q), b.x - (a.x + p)), Math.max(a.y - (b.y + q), b.y - (a.y + p)), 0);
}
const yieldOf = (s, m, b, x = b.x, y = b.y) => { const d = BUILD[b.type], n = d.make[1] * (b.lv > 1 ? 1.5 : 1) * (1 + bonus(s, m, b.type, x, y, b.id).sum); return d.add ? Math.round(n) : Math.floor(n + 1e-9); };

/* ------------------------------------------------ คำสั่งในหมู่บ้าน (คืน {ok, why}) */
const no = why => ({ ok: false, why });
const yes = o => ({ ok: true, ...o });
const lack = (s, c) => 'ขาด' + Object.entries(c).filter(([k, v]) => s.res[k] < v).map(([k, v]) => RES[k] + ' ' + (v - s.res[k])).join(' ');
function build(s, m, type, x, y, flip) {
  const d = BUILD[type];
  if (!unlocked(s, type)) return no('ยังไม่ปลดล็อก');
  if (count(s, type) >= d.max) return no('สร้างครบจำนวนแล้ว');
  if (!d.decor && d.time && s.b.some(b => b.st === 'build')) return no('ช่างกำลังสร้างอาคารอื่นอยู่');          // 1 งานก่อสร้าง [GDD]
  if (!has(s, d.cost)) return no(lack(s, d.cost));
  const c = canPlace(s, m, type, x, y); if (!c.ok) return c;
  pay(s, d.cost); const b = put(s, type, x, y, flip);
  if (d.time) { b.st = 'build'; b.left = b.total = d.time * S; }
  return yes({ b });
}
function move(s, m, id, x, y, flip) {
  const b = find(s, id), c = canPlace(s, m, b.type, x, y, id); if (!c.ok) return c;
  b.x = x; b.y = y; b.f = flip ? 1 : 0; return yes();                    // ฟรี ผลผลิตรอบใหม่คิดจากตำแหน่งใหม่
}
function remove(s, id) { const b = find(s, id); if (!BUILD[b.type].decor && b.type !== 'fence') return no('รื้อได้เฉพาะของแต่ง'); s.b = s.b.filter(q => q !== b); return yes(); }
function startRound(s, b, m) { b.y0 = yieldOf(s, m, b); b.left = b.total = BUILD[b.type].make[2] * S; b.helped = 0; }
function collect(s, m, id) {
  const b = find(s, id); if (b && b.beds) return harvest(s, b); if (!b || !b.ready) return no('ยังไม่มีของพร้อมเก็บ');
  const k = BUILD[b.type].make[0], room = Math.max(0, CAP[k] - s.res[k]), n = Math.min(room, b.ready);
  if (!n) return no('คลัง' + RES[k] + 'เต็ม');
  s.res[k] += n; b.ready -= n; s.collected++;
  if (!b.ready && worker(s, b)) startRound(s, b, m);
  return yes({ k, n });
}
function help(s, id) {                                                   // [เดโม] แตะช่วยงาน ลดได้สูงสุดครึ่งรอบ
  const b = find(s, id); if (!b) return no('');
  const T = 2 * S, tr = b.type === 'training' && b.st === 'ok' ? s.p.find(p => p.busy && p.busy.t === 'train') : null;
  const o = tr ? tr.busy : b.left > 0 && (b.st === 'build' || b.st === 'up' || (worker(s, b) && !worker(s, b).busy) || b.type === 'kitchen') ? b : null;
  if (!o || !(o.left > 0)) return no('');
  if ((o.helped || 0) + T > o.total * .5) return no('ช่วยเต็มที่แล้ว');
  o.helped = (o.helped || 0) + T; o.left = Math.max(1, o.left - T); return yes();
}
/** เพื่อนบ้านมาช่วย: งานที่กำลังก่อสร้าง ฝึก ทำครัว หรือผักที่กำลังโต เสร็จเร็วขึ้น 30%  นอกนั้นได้ของเพิ่ม 3 */
function friendHelp(s, id) {
  const b = find(s, id); if (b && b.beds && b.st === 'ok') { let n = 0; for (const q of b.beds) if (q.k) { const T = CROP[q.k].time * S, c = Math.min(T - 1 - q.g, Math.round(T * .3)); if (c > 0) { q.g += c; n = Math.max(n, c); } } b.wet = WET * S; if (n) return { k: 'time', n, b }; }
  const tr = b && b.type === 'training' && b.st === 'ok' ? s.p.find(p => p.busy && p.busy.t === 'train') : null;
  const o = tr ? tr.busy : b && b.left > 0 && (b.st !== 'ok' || b.type === 'kitchen') ? b : null;
  if (o) { const c = Math.min(o.left - 1, Math.round(o.total * .3)); if (c > 0) { o.left -= c; return { k: 'time', n: c, b }; } }
  const k = b && BUILD[b.type].make ? BUILD[b.type].make[0] : 'food', n = ING.includes(k) ? 1 : 3; s.res[k] += n; return { k, n, b };
}
function assign(s, m, pid, bid) {
  const p = person(s, pid); if (p.busy) return no(p.name + 'ยังไม่ว่าง');
  const b = bid && find(s, bid);
  if (b) { if (b.st === 'build') return no('ยังสร้างไม่เสร็จ'); const w = worker(s, b); if (w) w.work = 0; }
  p.work = bid || 0; if (b && BUILD[b.type].make && !b.ready && !(b.left > 0)) startRound(s, b, m); return yes();
}
function train(s, pid, job) {
  const p = person(s, pid);
  if (!count(s, 'training', true)) return no('ต้องมีลานฝึกก่อน');
  if (s.p.some(q => q.busy && q.busy.t === 'train')) return no('ลานฝึกไม่ว่าง');
  if (p.busy) return no(p.name + 'ยังไม่ว่าง');
  if (p.job === job) return no('เป็นอาชีพนี้อยู่แล้ว');
  const known = !!p.lv[job], c = known ? {} : TRAIN.cost, T = (known ? 15 : TRAIN.time) * S;     // สลับกลับอาชีพเดิม เก็บระดับไว้
  if (!has(s, c)) return no(lack(s, c));
  pay(s, c); p.work = 0; p.busy = { t: 'train', job, left: T, total: T, helped: 0 }; return yes();
}
/* ---- สวน */
const ripe = b => b.beds ? b.beds.filter(q => q.k && q.g >= CROP[q.k].time * S) : [];
/** ดินของสวนตอนนี้: ติดน้ำชื้นเอง มีคนสวนก็ชื้น  ไม่มีทั้งสองอย่างต้องรดเอง */
function soil(s, m, b) { const river = wetAt(m, b.x, b.y), w = worker(s, b), man = !!w && !w.busy; return { river, man, moist: river || man || b.wet > 0 }; }
/** ความเร็วโตของพืช k ในแปลงที่รอบก่อนปลูก last พร้อมเหตุผลให้ผู้เล่นอ่าน */
function growth(s, m, b, k, last, q = soil(s, m, b)) {
  const like = CROP[k].like, why = []; let v = 1; const by = (n, t) => { v *= n; why.push([t, n > 1 ? 1 : 0]); };
  if (q.river) { if (like === 'wet') by(1.25, 'ชอบติดน้ำ'); else if (like === 'dry') by(.5, 'รากแฉะ'); } else if (like === 'dry') by(1.25, 'ชอบดินแห้ง'); else if (!q.moist) by(.5, 'ดินแห้ง');
  if (q.man) by(1.25, 'มีคนสวน'); if (last === k) by(.75, 'ปลูกซ้ำ ดินจืด'); if (k !== 'gold' && b.beds && b.beds.some(o => o.k === 'gold')) by(1.25, 'ดาวเรืองไล่แมลง');
  return { v, why, time: Math.ceil(CROP[k].time / v) };
}
/** เวลาที่เหลือจริงของแปลง q: ถ้าชื้นเพราะรดน้ำ พอดินแห้งก็ช้าลง */
function bedLeft(s, m, b, q, d = soil(s, m, b)) {
  const need = CROP[q.k].time * S - q.g, v = growth(s, m, b, q.k, q.l, d).v; if (d.river || d.man || !(b.wet > 0) || need <= b.wet * v) return need / v;
  return b.wet + (need - b.wet * v) / growth(s, m, b, q.k, q.l, { ...d, moist: false }).v;
}
/** แปลงว่างที่เหมาะกับพืชนี้ที่สุด: แปลงที่รอบก่อนไม่ได้ปลูกชนิดเดียวกัน */
const bedFor = (b, k) => { const L = b.beds.map((q, i) => [q, i]).filter(([q]) => !q.k), f = L.find(([q]) => q.l !== k) || L[0]; return f ? f[1] : -1; };
function plant(s, id, k, i) {                                            // i = แปลงที่เจาะจง ปลูกทับของที่ยังไม่สุกได้
  const b = find(s, id); if (!b || b.st !== 'ok' || !CROP[k]) return no('สวนยังสร้างไม่เสร็จ'); if (i == null) i = bedFor(b, k); const q = b.beds[i];
  if (!q) return no('แปลงเต็มแล้ว แตะแปลงที่อยากปลูกใหม่'); if (q.k && q.g >= CROP[q.k].time * S) return no('เก็บผักแปลงนี้ก่อน'); if (q.k === k) return no('แปลงนี้ปลูก' + CROP[k].name + 'อยู่แล้ว');
  q.k = k; q.g = 0; return yes({ i });
}
/** ปลูกชุดเดิมอีกรอบ สลับแปลงให้ดินไม่จืดเท่าที่สลับได้ */
function replant(s, id) {
  const b = find(s, id), L = b.beds.filter(q => !q.k), W = L.map(q => q.l).filter(Boolean); if (!W.length) return no('ยังไม่เคยปลูกอะไรในแปลงที่ว่าง');
  let best = null; for (let r = 0; r < W.length; r++) { const T = [...W.slice(r), ...W.slice(0, r)], n = T.filter((k, i) => k === L[i].l).length; if (!best || n < best.n) best = { T, n }; }
  best.T.forEach((k, i) => { L[i].k = k; L[i].g = 0; }); return yes({ n: best.T.length });
}
function water(s, m, id) { const b = find(s, id), q = soil(s, m, b); if (q.river || q.man) return no('ดินชื้นอยู่แล้ว ไม่ต้องรดน้ำ'); if (b.wet > WET * S * .5) return no('ดินยังชื้นอยู่'); b.wet = WET * S; return yes(); }
/** ผักที่กำลังโตช้าเพราะดินแห้ง */
const thirsty = (s, m, b) => !!b.beds && b.st === 'ok' && !soil(s, m, b).moist && b.beds.some(q => q.k && CROP[q.k].like !== 'dry' && q.g < CROP[q.k].time * S);
function harvest(s, b) {                                                 // เก็บทุกแปลงที่สุกและคลังรับไหวทั้งแปลง
  const L = ripe(b), got = {}; let n = 0, full = ''; if (!L.length) return no('ผักยังไม่สุก');
  for (const q of L) { const [k, a] = CROP[q.k].make; if (CAP[k] && s.res[k] + a > CAP[k]) { full = k; continue; } s.res[k] += a; got[k] = (got[k] || 0) + a; q.l = q.k; q.k = null; q.g = 0; n++; }
  if (!n) { const [k, a] = CROP[L[0].k].make, left = CAP[k] - s.res[k]; return no(left <= 0 ? `คลัง${RES[k]}เต็ม` : `คลัง${RES[k]}รับได้อีก ${left} แต่${CROP[L[0].k].name}หนึ่งแปลงให้ ${a}`); } s.farmed += n; const k = Object.keys(got)[0]; return yes({ k, n: got[k], got, beds: n, full });
}
/** ใครเฝ้าสวนนี้อยู่: ชื่อคู่หู 'tower' หรือ null */
const guardOf = (s, b) => s.pets.find(k => onJob(s, k, 'guard')) || (s.b.some(t => t.type === 'tower' && t.st === 'ok' && gap(t, b) <= THIEF.near) ? 'tower' : null);
function shoo(s) { if (!s.sneak) return no(''); s.sneak = null; s.thiefIn = THIEF.rest * S; s.caught++; s.res.coin += THIEF.coin; return yes({ k: 'coin', n: THIEF.coin }); }
/** เพื่อนบ้านไล่โจรให้: ได้ของที่ถูกขโมยคืนทั้งหมด  โจรไปแล้วก็ได้ค่าขนมเล็กน้อย */
function friendChase(s) {
  const got = {}; let b = null; if (s.thief) { b = find(s, s.thief.b) || null; for (const q of s.thief.bag) got[q.k] = (got[q.k] || 0) + q.n; s.thief = null; s.thiefIn = THIEF.rest * S; } else got.coin = THIEF.coin;
  gain(s, got); return { got, b };
}
/** โจรมาเฉพาะเมื่อมีผักสุกค้างตั้งแต่ 2 แปลงในสวนเดียวกัน และเอาไปได้ไม่เกินครึ่ง  ตอนผู้เล่นไม่อยู่ (away) มาได้ครั้งเดียวและรอให้ตามไปชิงคืน */
function thiefStep(s, dt, ev, away) {
  if (!s.done[3]) return;
  if (s.thief) { if (!away && !s.trip && (s.thief.left -= dt) <= 0) { ev.push({ t: 'gone', bag: s.thief.bag }); s.thief = null; s.thiefIn = THIEF.rest * S; } return; }
  if (s.sneak) {
    if ((s.sneak.left -= dt) > 0) return; const b = find(s, s.sneak.b), L = b ? ripe(b) : []; s.sneak = null; if (L.length < 2) { s.thiefIn = THIEF.wait * S; if (b) { s.caught++; ev.push({ t: 'empty', b }); } return; }
    const bag = L.sort((p, q) => CROP[q.k].time - CROP[p.k].time).slice(0, L.length >> 1).map(q => { const [k, n] = CROP[q.k].make; q.l = q.k; q.k = null; q.g = 0; return { k, n }; });
    s.thief = { i: nextId(s), b: b.id, bag, left: THIEF.stay * S }; ev.push({ t: 'steal', b, bag }); return;
  }
  const b = s.b.filter(b => b.st === 'ok' && ripe(b).length > 1).sort((p, q) => ripe(q).length - ripe(p).length)[0]; const bait = (QUEST[s.quest] || {}).bait;
  if (!b) { if (!bait) s.thiefIn = Math.max(s.thiefIn, THIEF.wait * S); return; }   // เก็บทันแล้วเริ่มนับใหม่ ยกเว้นตอนเป้าหมายให้ล่อโจร
  if ((s.thiefIn -= dt * (bait ? 3 : 1)) > 0) return;
  const g = guardOf(s, b); if (g) { s.thiefIn = THIEF.rest * S; s.caught++; ev.push({ t: 'shoo', b, by: g }); return; }
  s.sneak = { b: b.id, left: THIEF.sneak * S }; ev.push({ t: 'sneak', b });
}
function cook(s, k = 'meal') {
  const b = s.b.find(q => q.type === 'kitchen' && q.st === 'ok'); if (!b) return no('ต้องมีโรงครัวก่อน');
  const d = DISH[k]; if (b.left > 0) return no('ครัวกำลังทำ' + RES[b.dish || 'meal'] + 'อยู่'); if (!has(s, d.cost)) return no(lack(s, d.cost));
  pay(s, d.cost); b.dish = k; b.left = b.total = d.time * S; b.helped = 0; return yes();
}
/* คู่หูมีงาน: ตัวหนึ่งอยู่ได้ที่เดียว  ครัวรับได้ 1 ตัว (ระดับ 2 รับ 2)  ตัวที่ไปกับทีมหยุดงานไว้ก่อน กลับมาแล้วพักหนึ่งนาที */
const slots = s => { const b = s.b.find(q => q.type === 'kitchen' && q.st === 'ok'); return b ? (b.lv > 1 ? 2 : 1) : 0; };
const petOut = (s, k) => !!s.trip && (s.trip.pet === k || s.trip.pet2 === k) || !!api.away && api.away(s, k);      // api.away: world/world.js บอกว่าตัวไหนอยู่ในป่า
const onJob = (s, k, j) => !!s.posts && s.posts[k] === j && !petOut(s, k) && !(s.prest[k] > 0);
const petTime = (k, j) => (j === 'kitchen' ? GATHER : j === 'guard' ? 0 : PETS[k].every || 0) * S;
function post(s, k, j) {
  if (!s.pets.includes(k)) return no('ยังไม่มีคู่หูตัวนี้'); if (!j || s.posts[k] === j) { delete s.posts[k]; delete s.pgo[k]; return yes(); }
  if (j === 'guard' && !count(s, 'garden', true)) return no('ต้องมีสวนก่อน');
  let out = null; if (j === 'kitchen') { const n = slots(s); if (!n) return no('ต้องมีโรงครัวก่อน'); const L = s.pets.filter(q => q !== k && s.posts[q] === 'kitchen'); if (L.length >= n) { out = L[0]; delete s.posts[out]; delete s.pgo[out]; } }
  s.posts[k] = j; s.pgo[k] = petTime(k, j); return yes({ out });
}
/** งานของคู่หูตามเวลา: ครบรอบแล้วแต่คลังเต็มหรือยังไม่มีอะไรให้ทำ ก็รอจนทำได้ */
function petStep(s, m, dt, ev) {
  for (const k of s.pets) {
    if (petOut(s, k)) continue; if (s.prest[k] > 0) { s.prest[k] = Math.max(0, s.prest[k] - dt); continue; } const j = s.posts[k]; if (!j) continue;      // พักให้ครบแม้ยังไม่มีงาน
    const T = petTime(k, j); if (!T) continue; s.pgo[k] = Math.max(0, Math.min(s.pgo[k] ?? T, T) - dt); if (s.pgo[k] > 0) continue;
    if (j === 'kitchen') { const f = PETS[k].find; if (s.res[f] >= CAP[f]) continue; s.res[f]++; ev.push({ t: 'pet', k, r: f, n: 1, b: s.b.find(b => b.type === 'kitchen') }); }
    else if (k === 'otter') { const d = s.drift.find(d => s.res[d.k] < CAP[d.k]); if (!d) continue; const n = Math.min(d.n, CAP[d.k] - s.res[d.k]); s.res[d.k] += n; s.drift = s.drift.filter(q => q !== d); ev.push({ t: 'pet', k, r: d.k, n, x: d.x, y: d.y }); }
    else { let r = null, b; for (b of s.b) if ((b.ready || ripe(b).length) && (r = collect(s, m, b.id)).ok) break; if (!r || !r.ok) continue; for (const q in r.got || { [r.k]: 1 }) ev.push({ t: 'pet', k, r: q, n: r.got ? r.got[q] : r.n, b }); }
    s.pgo[k] = T;
  }
}
/** วัตถุดิบนี้หาได้จากไหน ตามสภาพหมู่บ้านตอนนี้ */
const WHERE = { shell: 'ชายน้ำธารแรก', herb: 'ป่าไผ่เสียงลม', spice: 'สะพานเก่าของปูหิน' };
function from(s, k) {
  if (k === 'egg') { const b = s.b.find(b => b.type === 'coop'), w = b && worker(s, b); return !b ? 'สร้างเล้าเป็ดก่อน' : b.st === 'build' ? 'เล้าเป็ดกำลังสร้างอยู่' : b.ready ? 'มีไข่รอเก็บที่เล้าเป็ด' : !w ? 'ให้ชาวบ้านไปทำงานที่เล้าเป็ด' : 'เป็ดกำลังออกไข่'; }
  const p = Object.keys(PETS).find(q => PETS[q].find === k), n = PETS[p].name; const c = Object.values(CROP).find(c => c.make[0] === k); return (c ? 'ปลูก' + c.name + 'ในสวน หรือ' : '') + (s.posts[p] === 'kitchen' ? n + 'กำลังหาอยู่' : s.pets.includes(p) ? 'ให้' + n + 'เข้าครัว' : 'ฟัก' + n + 'แล้วให้เข้าครัว') + ' หรือไป' + WHERE[k];
}
function feed(s, pid) { const p = person(s, pid); if (!p.busy || p.busy.t !== 'rest') return no(''); if (s.res.meal < 1) return no('ไม่มีชุดอาหาร'); s.res.meal--; p.busy = null; return yes(); }
const CENTER2 = { wood: 120, stone: 80, core: 3 };
function upgrade(s, id) {
  const b = find(s, id), d = BUILD[b.type], c = b.type === 'center' ? CENTER2 : d.up;
  if (!c || b.lv > 1) return no('อัปเกรดไม่ได้แล้ว'); if (b.st !== 'ok') return no('ยังไม่ว่าง'); if (!has(s, c)) return no(lack(s, c));
  if (s.b.some(q => q.st === 'build' || q.st === 'up')) return no('ช่างกำลังทำงานอื่นอยู่');
  pay(s, c);
  if (b.type === 'center') { b.st = 'up'; b.left = b.total = 30 * S; b.helped = 0; } else b.lv = 2;
  return yes();
}
function pickPet(s, k) {
  if (!count(s, 'pavilion', true)) return no('ต้องมีศาลาคู่หูก่อน'); if (s.eggs < 1) return no('ยังไม่มีไข่'); if (s.pets.includes(k)) return no('มีคู่หูตัวนี้แล้ว');
  s.eggs--; s.pets.push(k); s.pet = k; return yes();
}
function pickDrift(s, id) { const d = s.drift.find(q => q.id === id); if (!d) return no(''); s.drift = s.drift.filter(q => q !== d); s.res[d.k] += d.n; return yes({ k: d.k, n: d.n }); }

/* ------------------------------------------------ เวลา */
const DRIFT = [[5.6, 14.6], [7.4, 12.4], [10.6, 17.4], [6.3, 10.6], [9.4, 7.6], [14.6, 9.4], [17.4, 15.4], [11.4, 16.4], [8.6, 9.4], [15.4, 16.6], [18.4, 12.4], [12.6, 6.4]];
function advance(s, m, now) {
  const ev = []; let dt = Math.max(0, Math.min(now - s.t, 12 * 3600 * S)); s.t = now;                 // สะสมออฟไลน์สูงสุด 12 ชม. [GDD]
  const away = dt > 120 * S; while (dt > 0) { const q = Math.min(dt, dt > 600 * S ? 5 * S : 1 * S); step(s, m, q, ev, away); dt -= q; }
  if (away && s.thief) s.thief.left = THIEF.stay * S; return ev;
}
function rnd(s) { s.seed = (s.seed * 1103515245 + 12345) & 0x7fffffff; return s.seed / 0x7fffffff; }
function step(s, m, dt, ev, away) {
  for (const b of s.b) {
    const d = BUILD[b.type];
    if (b.st === 'build' || b.st === 'up') {
      b.left -= dt; if (b.left > 0) continue;
      if (b.st === 'up') { b.lv = 2; ev.push({ t: 'up', b }); } else { s.built++; ev.push({ t: 'built', b }); if (b.type === 'house' && s.p.length < cap(s) + 3) s.recruit = Math.min(s.recruit, 6 * S); }
      b.st = 'ok'; b.left = 0;
    } else if (d.make) {
      const w = worker(s, b);
      if (!w || w.busy || b.ready) continue;
      if (!(b.left > 0)) startRound(s, b, m);
      b.left -= dt; if (b.left <= 0) { b.left = 0; b.ready = b.y0; ev.push({ t: 'ready', b }); }
    } else if (b.beds) {
      const o = soil(s, m, b); for (const q of b.beds) { if (!q.k) continue; const T = CROP[q.k].time * S; if (q.g >= T) continue; q.g = Math.min(T, q.g + Math.max(1, Math.round(dt * growth(s, m, b, q.k, q.l, o).v))); if (q.g >= T) ev.push({ t: 'ripe', b, k: q.k }); }
      b.wet = Math.max(0, b.wet - dt);
    } else if (b.type === 'kitchen' && b.left > 0) { b.left -= dt; if (b.left <= 0) { const k = b.dish || 'meal', n = b.lv > 1 ? 2 : 1; b.left = 0; s.res[k] = (s.res[k] || 0) + n; if (k !== 'meal') s.cooked = (s.cooked || 0) + 1; ev.push({ t: 'meal', b, k, n }); } }
  }
  const q2 = onJob(s, 'deer', 'work') ? 2 : 1;
  for (const p of s.p) {
    if (!p.busy || p.busy.t === 'trip') continue;
    p.busy.left -= dt * q2; if (p.busy.left > 0) continue;
    if (p.busy.t === 'train') { p.job = p.busy.job; p.lv[p.job] = p.lv[p.job] || 1; s.trained++; ev.push({ t: 'trained', p }); } else ev.push({ t: 'rested', p });
    p.busy = null;
  }
  if (s.visit) return;                                                   // หมู่บ้านเพื่อนที่เรากำลังดู: ไม่มีเหตุการณ์สุ่ม
  petStep(s, m, dt, ev); thiefStep(s, dt, ev, away);
  if (s.p.length < cap(s) && !s.raid) { s.recruit -= dt; if (s.recruit <= 0) { s.recruit = 75 * S; ev.push({ t: 'recruit', p: addPerson(s) }); } }
  if (s.done[1] && !s.raid) { s.raidIn = (s.raidIn || 150 * S) - dt; if (s.raidIn <= 0) { s.raidIn = 300 * S; s.raid = s.done[4] ? [...CAMPS[Math.floor(rnd(s) * CAMPS.length) % CAMPS.length]] : s.done[3] ? ['toad', 'monkey', 'shroom'] : s.done[2] ? ['monkey', 'monkey', 'shroom'] : ['monkey', 'shroom']; ev.push({ t: 'raid' }); } }
  s.driftIn -= dt;
  if (s.driftIn <= 0) {
    s.driftIn = 24 * S;
    const free = DRIFT.filter(([x, y]) => !s.drift.some(d => d.x === x && d.y === y) && !s.b.some(b => { const n = BUILD[b.type].size; return x >= b.x - .2 && x <= b.x + n + .2 && y >= b.y - .2 && y <= b.y + n + .2; }));
    if (s.drift.length < 4 && free.length) { const [x, y] = free[Math.floor(rnd(s) * free.length) % free.length], st = rnd(s) < .35; s.drift.push({ id: nextId(s), x, y, k: st ? 'stone' : 'wood', n: st ? 3 : 5 }); }
  }
}

/* ------------------------------------------------ การต่อสู้ (กำหนดผลได้ ไม่มีสุ่ม) */
const lvMul = l => 1 + (l - 1) * .07;
function heroUnit(s, p, pos, hpFrac) {
  const j = JOBS[p.job], l = p.lv[p.job] || 1, k = lvMul(l), hp = Math.round(j.hp * k * (1 + morale(s) * .01));
  return { id: 'h' + p.id, pid: p.id, side: 0, key: p.job + p.look, job: p.job, name: p.name, lv: l, max: hp, hp: Math.max(1, Math.round(hp * (hpFrac == null ? 1 : hpFrac))), atk: j.atk * k, def: j.def * k, spd: j.spd, ranged: j.ranged, sh: 0, mark: 0, psn: 0, cd: 0, pos };
}
function foeUnit(k, i, mul, hit = 1 + (mul - 1) * .6) { const f = FOES[k]; return { id: 'e' + i, side: 1, key: k, name: f.name, max: Math.round(f.hp * mul), hp: Math.round(f.hp * mul), atk: f.atk * hit, def: f.def, spd: f.spd, ranged: !!f.ranged, sh: 0, mark: 0, psn: 0, cd: 0, pos: i, boss: !!f.boss, trait: f.trait || null, ai: f.ai, off: f.boss ? 0 : k === 'civet' ? Math.min(1, i) : i }; }
function newBattle(s, team, foes, opt = {}) {
  const b = { r: 1, u: [...team.map((p, i) => heroUnit(s, p, i, opt.hp && opt.hp[p.id])), ...foes.map((k, i) => foeUnit(k, i, opt.mul || 1, opt.hit))], pet: opt.pet || null, dish: opt.dish || null, save: opt.dish === 'custard' && !opt.used ? 1 : 0, soft: opt.dish === 'clam' ? 2 : 0, pw: opt.dish === 'treat' ? 100 : PET_START, dark: false, over: null, log: [], swapped: false };
  for (const u of b.u) if (u.boss && opt.mod) { if (opt.mod.trait) u.trait = opt.mod.trait; if (opt.mod.ai) u.ai = opt.mod.ai; }
  if (opt.has) {                                                         // คืนเฝ้ายาม: ของที่ตั้งไว้ใกล้ปากทาง
    if (opt.has.tower) for (const u of b.u) if (u.side) u.hp = Math.round(u.max * (1 - WARD.tower.v));
    if (opt.has.fence) for (const u of b.u) if (!u.side) u.sh = Math.round(u.max * WARD.fence.v);
    b.dark = !opt.has.lantern && b.pet !== 'deer';
  }
  if (opt.left) b.u.filter(u => u.side).forEach((u, i) => { u.hp = Math.max(1, Math.round(u.max * opt.left[i].hp)); u.trait = opt.left[i].trait; });
  (opt.bags || []).forEach((q, i) => { const e = b.u[team.length + i % foes.length]; (e.bag = e.bag || []).push(q); }); plan(b); return b;
}
const alive = (b, side) => b.u.filter(u => u.side === side && u.hp > 0).sort((a, c) => a.pos - c.pos);
function plan(b) { for (const u of b.u) if (u.side && u.hp > 0) u.intent = u.ai[(b.r - 1 + u.off) % u.ai.length]; }
/** มืดแล้วไม่มีไฟ: มองออกแค่ท่าของตัวที่อยู่หน้าสุด */
const seen = (b, u) => !b.dark || !u.side || u === alive(b, 1)[0];
function swapFront(b, id) {                                              // [เดโม] สลับแนวได้รอบละครั้ง
  if (b.swapped || b.over) return no('สลับตำแหน่งได้รอบละครั้ง');
  const L = alive(b, 0), u = L.find(q => q.id === id); if (!u || u === L[0]) return no('');
  const t = L[0].pos; L[0].pos = u.pos; u.pos = t; b.swapped = true; return yes();
}
const dmg = (a, t, mult, k = 1, pierce) => Math.max(1, Math.floor((a.atk * mult - t.def * .5 * (pierce ? .5 : 1)) * k + 1e-9));   // [GDD]
function strike(b, a, t, mult, k, o = {}) {
  let K = k, half = 0; const tr = t.trait; if (o.strip && tr === 'shell' || o.aim && tr === 'dodge') { t.trait = null; half = -1; }     // half: 1 กันไว้ได้  -1 เพิ่งแก้ทางสำเร็จ
  if (t.trait === 'shell' && t.intent !== 'open' || t.trait === 'dodge' && a.ranged) { K *= TRAIT[t.trait][2]; half = 1; }
  if (t.mark > 0) { K *= 1.3; t.mark--; }
  if (t.intent === 'open') K *= 1.4;
  if (b.dish === 'curry' && (t.intent === 'open' || t.intent === 'wind' || t.intent === 'pack')) K *= 1.2;
  if (o.strip) t.sh = 0;
  const d = dmg(a, t, mult, K, o.pierce), g = Math.min(t.sh, d); t.sh -= g; t.hp = Math.max(0, t.hp - (d - g));
  const q = { id: t.id, d, g, sh: t.sh }; if (half) { q.half = half; q.tr = tr; } return fall(b, t, q);
}
/** สรุปผลหลังเสีย HP: ไข่ตุ๋นพยุงคนแรกที่ล้มให้ลุกขึ้นมา */
function fall(b, t, q) { if (t.hp <= 0 && !t.side && b.save) { b.save = 0; t.hp = Math.round(t.max * .35); t.psn = 0; q.up = 1; } q.hp = t.hp; q.ko = t.hp <= 0; return q; }
function round(b, cmd) {
  if (b.over) return [];
  const P = PLANS[cmd.plan], out = [], push = q => { out.push(q); return q; };
  if (cmd.pet && b.pet && b.pw >= 100) {
    b.pw = 0; const H = alive(b, 0), E = alive(b, 1);
    if (b.pet === 'otter') { const t = H[0], v = Math.round(t.max * .25); t.sh = Math.max(t.sh, v); push({ t: 'pet', tg: [{ id: t.id, sh: t.sh }] }); }
    else if (b.pet === 'deer') { const t = [...H].sort((x, y) => x.hp / x.max - y.hp / y.max)[0], v = Math.min(t.max - t.hp, Math.round(t.max * .2)); t.hp += v; push({ t: 'pet', tg: [{ id: t.id, heal: v, hp: t.hp }] }); }
    else { const a = { atk: Math.max(...H.map(h => h.atk)) }; push({ t: 'pet', tg: E.slice(0, 2).map(e => strike(b, a, e, .8, 1)) }); }
  }
  if (P.shield) push({ t: 'plan', tg: alive(b, 0).map(u => { u.sh = Math.max(u.sh, Math.round(u.max * P.shield)); return { id: u.id, sh: u.sh }; }) });
  const order = b.u.filter(u => u.hp > 0).sort((x, y) => y.spd - x.spd || x.side - y.side || x.pos - y.pos);
  for (const u of order) {
    if (u.hp <= 0) continue;
    const H = alive(b, 0), E = alive(b, 1); if (!H.length || !E.length) break;
    if (!u.side) {
      const sk = cmd.plan === 'skill' && cmd.who === u.id && !u.cd ? JOBS[u.job].skill.id : null;
      const pin = E.find(e => e.id === cmd.pin), t = u.ranged && pin ? pin : E[0], k = P.out;
      if (sk) u.cd = CD + 1;
      const o = { t: 'act', id: u.id, sk, tg: [] };
      if (sk === 'wall') { u.sh = Math.max(u.sh, Math.round(u.max * .2)); o.self = { id: u.id, sh: u.sh }; o.tg.push(strike(b, u, t, 1, k)); }
      else if (sk === 'pierce') o.tg.push(strike(b, u, t, 1.5, k, { pierce: true }));
      else if (sk === 'mark') { o.tg.push(strike(b, u, t, 1, k, { aim: true })); if (t.hp > 0) { t.mark = 2; o.tg[0].mark = 1; } }
      else if (sk === 'weak') o.tg.push(strike(b, u, t, 1.2, k, { strip: true }));
      else if (u.job === 'heal') {
        const w = [...H].sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
        if (sk || w.hp / w.max < .75) { const v = Math.min(w.max - w.hp, Math.round(w.max * (sk ? .25 : .09))); w.hp += v; if (sk) w.psn = 0; o.heal = true; o.tg.push({ id: w.id, heal: v, hp: w.hp, cure: !!sk }); }
        else o.tg.push(strike(b, u, t, 1, k));
      } else o.tg.push(strike(b, u, t, 1, k));
      push(o);
    } else {
      const i = u.intent, big = b.soft && (i === 'heavy' || i === 'slam'), k = P.inn * (big ? .6 : 1), o = { t: 'act', id: u.id, sk: i, tg: [] }; if (big) { b.soft--; o.soft = 1; }
      if (i === 'hit') o.tg.push(strike(b, u, H[0], 1, k));
      else if (i === 'snipe') o.tg.push(strike(b, u, H[H.length - 1], 1, k));
      else if (i === 'poison') { const t = H[Math.min(1, H.length - 1)], q = strike(b, u, t, .7, k); if (b.dish === 'soup') q.np = 1; else if (t.hp > 0 && !q.up) { t.psn = 3; q.psn = 1; } o.tg.push(q); }
      else if (i === 'bite') { const t = [...H].sort((x, y) => x.hp / x.max - y.hp / y.max || y.pos - x.pos)[0], q = strike(b, u, t, 1, k), v = Math.min(u.max - u.hp, q.d - q.g); o.tg.push(q); if (v > 0) { u.hp += v; o.drain = { id: u.id, heal: v, hp: u.hp }; } }
      else if (i === 'heavy') o.tg.push(strike(b, u, H[0], 2, k));
      else if (i === 'slam') H.forEach(h => o.tg.push(strike(b, u, h, 1.6, k)));
      else if (i === 'guard') { u.sh = Math.max(u.sh, Math.round(u.max * .15)); o.self = { id: u.id, sh: u.sh }; }
      push(o);
    }
  }
  const run = alive(b, 1).filter(u => u.intent === 'flee'); for (const u of run) { u.gone = 1; u.hp = 0; } if (run.length) push({ t: 'flee', ids: run.map(u => u.id) });
  const px = b.u.filter(u => u.psn > 0 && u.hp > 0);
  if (px.length) push({ t: 'psn', tg: px.map(u => { const d = Math.max(1, Math.round(u.max * .06)); u.hp = Math.max(0, u.hp - d); u.psn--; return fall(b, u, { id: u.id, d, g: 0, sh: u.sh }); }) });
  if (b.dish === 'soup') { const L = b.u.filter(u => !u.side && u.hp > 0 && u.hp < u.max); if (L.length) push({ t: 'soup', tg: L.map(u => { const v = Math.min(u.max - u.hp, Math.round(u.max * .04)); u.hp += v; return { id: u.id, heal: v, hp: u.hp }; }) }); }
  for (const u of b.u) { if (u.cd) u.cd--; if (!u.side) u.sh = 0; else if (u.intent !== 'guard') u.sh = 0; }
  b.log.push({ r: b.r, plan: cmd.plan, steps: out });
  const h = alive(b, 0).length, e = alive(b, 1).length;
  if (!e) b.over = b.u.some(u => u.gone) ? 'fled' : 'win'; else if (!h) b.over = 'lose'; else if (b.r >= MAXR) b.over = 'time';
  b.pw = Math.min(100, b.pw + PET_GAIN * (b.dish === 'treat' ? 2 : 1)); b.r++; b.swapped = false; plan(b);
  return out;
}
/** โหมดอัตโนมัติ: อ่านเจตนาศัตรูเหมือนที่ผู้เล่นเห็น */
function auto(b) {
  const E = alive(b, 1), H = alive(b, 0), it = E.filter(e => seen(b, e)).map(e => e.intent), big = it.includes('slam') || it.includes('heavy');
  const pet = b.pet && b.pw >= 100 && (b.pet !== 'deer' || H.some(h => h.hp / h.max < .75));
  const soft = e => e.trait === 'dodge' ? 1 : 0;                                      // เล็งตัวที่อาวุธไกลเข้าเต็มก่อน
  const pin = [...E].sort((a, c) => soft(a) - soft(c) || (a.key === 'shroom' ? -1 : 0) - (c.key === 'shroom' ? -1 : 0) || !!c.bag - !!a.bag || a.hp - c.hp)[0].id;
  const rd = H.filter(h => !h.cd), pick = j => rd.find(h => h.job === j);
  const crack = E[0].trait === 'shell' && E[0].intent !== 'open' && pick('scout'); if (crack && !(big && it.includes('slam'))) return { plan: 'skill', who: crack.id, pin, pet };
  const wing = E.find(e => e.trait === 'dodge'), sl = pick('sling'); if (wing && sl && !big) return { plan: 'skill', who: sl.id, pin: wing.id, pet };
  if (big) { const f = H[0]; return it.includes('heavy') && f.job === 'guard' && !f.cd ? { plan: 'skill', who: f.id, pin, pet } : { plan: 'guard', pin, pet }; }
  if (it.every(i => ['open', 'wind', 'guard', 'pack', 'flee'].includes(i))) { const m = pick('sling') || pick('spear'); return it.includes('open') || !m ? { plan: 'rush', pin, pet } : { plan: 'skill', who: m.id, pin, pet }; }
  const hurt = H.some(h => h.hp / h.max < .6), u = (hurt && pick('heal')) || pick('sling') || pick('spear') || (E.some(e => e.sh > 0) && pick('scout'));
  return u ? { plan: 'skill', who: u.id, pin, pet } : { plan: 'rush', pin, pet };
}

/* ------------------------------------------------ เดินทาง */
const stageOpen = (s, id) => id === 1 || (id < 4 ? !!s.done[id - 1] : !!s.done[3] && seesRuin(s));
const seesRuin = s => s.b.some(b => b.type === 'tower' && b.st === 'ok' && b.hill);
const team = (s, ids) => ids.map(i => person(s, i));
function depart(s, stage, ids, o = {}) {                                // o: {pet, dish}  ไม่ระบุ pet = ตัวที่เลือกไว้ล่าสุด
  const pet = o.pet === undefined ? s.pet : o.pet, dish = o.dish || null;
  if (ids.length !== 3) return no('จัดทีมให้ครบ 3 คน');
  if (team(s, ids).some(p => !p || p.busy)) return no('มีคนในทีมยังไม่ว่าง');
  if (!has(s, { food: stage.food })) return no(lack(s, { food: stage.food }));
  if (pet && !s.pets.includes(pet)) return no('ยังไม่มีคู่หูตัวนี้'); if (pet && petOut(s, pet)) return no(PETS[pet].name + 'อยู่กับทีมในป่า'); if (dish && !(DISH[dish] && DISH[dish].war && s.res[dish] > 0)) return no('ไม่มีอาหารจานนี้แล้ว');
  if (dish === 'treat' && !pet) return no('ขนมคู่หูต้องพาคู่หูไปด้วย');
  if (!rankOpen(s, stage, stage.rank)) return no('ต้องชนะระดับก่อนหน้าก่อน'); if (stage.id === 'thief' && !s.thief) return no('โจรหนีไปแล้ว');
  s.res.food -= stage.food; if (dish) s.res[dish]--; s.pet = pet; team(s, ids).forEach(p => p.busy = { t: 'trip', left: 0 }); s.trip = { food: stage.food, ids, pet, dish }; if (stage.id === 'thief') s.trip.den = 1;
  return yes();
}
function finish(s, stage, ids, res, extra) {                             // res: {win, ko:[pid], rounds}  แพ้หรือถอยได้ประสบการณ์ตามรอบที่สู้จริง
  const r = { win: res.win, gain: {}, lvup: [], first: false };
  if (stage.id === 'thief') {                                            // ชิงคืนได้เฉพาะถุงของตัวที่จัดการทัน  ที่เหลือหนีไป  ถอยก่อนเริ่มสู้ยังตามใหม่ได้
    if (res.rounds && s.thief) { for (const q of res.bags || []) r.gain[q.k] = (r.gain[q.k] || 0) + q.n; r.lost = s.thief.bag.filter(q => !(res.bags || []).includes(q)); s.thief = null; s.thiefIn = THIEF.rest * S; if (res.beat) { r.gain.coin = (r.gain.coin || 0) + 4 * res.beat; s.caught++; } if (res.win) s.wins++; }
  } else if (res.win) {
    r.first = stage.id !== 'raid' && (stage.rank ? (s.rank[stage.id] || 0) < stage.rank : !s.done[stage.id]);
    r.gain = { ...(r.first ? stage.first : stage.again) };
    if (stage.id === 'raid') { s.raid = null; s.raidIn = 300 * S; } else s.done[stage.id] = (s.done[stage.id] || 0) + 1;
    if (r.first && stage.rank) s.rank[stage.id] = stage.rank;
    if (r.first && stage.id >= 3 && !stage.rank) { s.eggs++; r.egg = true; } else if (stage.id === 4 && s.pets.length + s.eggs < 3) { s.eggs++; r.egg = true; }
    s.wins++;
  }
  for (const k in extra || {}) r.gain[k] = (r.gain[k] || 0) + extra[k];
  gain(s, r.gain);
  back(s, stage.xp, ids, res, r);
  if (s.trip && s.trip.pet && s.posts[s.trip.pet]) s.prest[s.trip.pet] = PET_REST * S;
  s.trip = null; return r;
}
function grow(p, x, r) { const j = p.job; p.xp[j] = (p.xp[j] || 0) + x; p.lv[j] = p.lv[j] || 1; while (p.lv[j] < 10 && p.xp[j] >= 20 * p.lv[j]) { p.xp[j] -= 20 * p.lv[j]; p.lv[j]++; r.lvup.push(p.name + ' ระดับ ' + p.lv[j]); } }
/** กลับถึงบ้าน: ประสบการณ์ของทุกคน และคนที่ล้มไปพัก */
function back(s, xp, ids, res, r) {
  for (const p of team(s, ids)) {
    grow(p, Math.round(xp * (res.win ? 1 : .4 * Math.min(1, (res.rounds ?? 4) / 4))), r);
    p.busy = res.ko.includes(p.id) ? { t: 'rest', left: (res.win ? 45 : 60) * S, total: (res.win ? 45 : 60) * S } : null;       // [เดโม] GDD 3/10 นาที
  }
}
/* ---- คืนเฝ้ายาม */
/** ทีมตั้งต้น: ผู้พิทักษ์นำทีมละคนถ้ามี ที่เหลือแบ่งสลับกันตามระดับ  ไม่ดูศัตรูให้ ผู้เล่นต้องเลือกคนแก้ทางเอง */
function muster(s) {
  const L = s.p.filter(p => !p.busy).sort((a, b) => (a.job === 'scout') - (b.job === 'scout') || b.lv[b.job] - a.lv[a.job] || !!a.work - !!b.work), T = [[], []];
  const g = L.filter(p => p.job === 'guard').slice(0, 2); g.forEach((p, i) => T[i].push(p.id)); for (const p of L) if (!g.includes(p)) { const t = T[0].length < 3 && (T[0].length <= T[1].length || T[1].length > 2) ? T[0] : T[1]; if (t.length < 3) t.push(p.id); } return T;
}
function watch(s, st, T) {                                               // T = [{ids, pet, dish}, {ids, pet, dish}] ตามลำดับ ROADS
  const ids = T.flatMap(t => t.ids), pets = T.map(t => t.pet).filter(Boolean), dish = T.map(t => t.dish).filter(Boolean);
  if (!nightOpen(s)) return no('ต้องสำรวจซากโบราณให้ได้ก่อน'); if (st.n !== (s.night || 0) + 1) return no('คืนนี้ผ่านไปแล้ว');
  if (T.length !== 2 || T.some(t => t.ids.length !== 3) || new Set(ids).size !== 6) return no('จัดให้ครบสองทีม ทีมละ 3 คน');
  if (team(s, ids).some(p => !p || p.busy)) return no('มีคนในทีมยังไม่ว่าง'); if (!has(s, { food: st.food })) return no(lack(s, { food: st.food }));
  if (pets.some(k => !s.pets.includes(k)) || new Set(pets).size !== pets.length) return no('คู่หูหนึ่งตัวไปได้ทางเดียว'); const gone = pets.find(k => petOut(s, k)); if (gone) return no(PETS[gone].name + 'อยู่กับทีมในป่า');
  if (dish.some(k => !DISH[k] || !DISH[k].war || s.res[k] < dish.filter(q => q === k).length)) return no('อาหารจานนี้มีไม่พอ'); if (T.some(t => t.dish === 'treat' && !t.pet)) return no('ขนมคู่หูต้องพาคู่หูไปด้วย');
  s.res.food -= st.food; for (const k of dish) s.res[k]--; team(s, ids).forEach(p => p.busy = { t: 'trip', left: 0 });
  s.trip = { food: st.food, ids, pet: T[0].pet || null, dish: T[0].dish || null, pet2: T[1].pet || null, dish2: T[1].dish || null, night: st.n }; return yes();
}
/** รุ่งเช้า: held = ยันได้ทีละทาง  saved = ชนะศึกหน้าศูนย์เผ่า */
function dawn(s, st, res) {
  const both = res.held.every(Boolean), win = both || (res.held.some(Boolean) && !!res.saved), r = { win, both, gain: {}, lvup: [], first: win };
  if (win) { r.gain = { ...st.first }; if (both) r.gain.coin += NIGHT.both; s.night = st.n; s.wins++; }
  gain(s, r.gain); back(s, st.xp, s.trip.ids, { ...res, win }, r); for (const k of [s.trip.pet, s.trip.pet2]) if (k && s.posts[k]) s.prest[k] = PET_REST * S; s.trip = null; return r;
}
function abortTrip(s) { if (!s.trip) return; s.res.food += s.trip.food; for (const k of [s.trip.dish, s.trip.dish2]) if (k) s.res[k]++; team(s, s.trip.ids).forEach(p => p && (p.busy = null)); s.trip = null; }

/* ------------------------------------------------ เควส */
const QUEST = [
  { text: 'เก็บปลาที่ท่าน้ำ', hint: 'แตะไอคอนปลาเหนือท่าน้ำเมื่อพร้อม', ok: s => s.collected > 0, gain: { wood: 5 }, at: 'dock' },
  { text: 'สร้างลานฝึก', hint: 'กดปุ่มสร้าง เลือกลานฝึก แล้วแตะพื้นที่ว่าง', ok: s => count(s, 'training') > 0, gain: { food: 10 }, ui: 'build', make: 'training' },
  { text: 'พาทีม 3 คนผ่านชายน้ำธารแรก', hint: 'กดปุ่มสำรวจ แล้วจัดทีม', ok: s => !!s.done[1], gain: { food: 20 }, ui: 'map' },
  { text: 'ฝึกชาวบ้านเป็นนักรบคนแรก', hint: 'แตะลานฝึก เลือกคนและสายอาชีพ', ok: s => s.trained > 0 || s.p.some(p => p.busy && p.busy.t === 'train'), gain: { wood: 20 }, at: 'training' },
  { text: 'สร้างโรงไม้ชิดแนวป่า', hint: 'ลากโรงไม้ไปใกล้ต้นไม้ แล้วดูผลผลิตเปลี่ยน', ok: s => count(s, 'lumber') > 0, gain: { wood: 25 }, ui: 'build', make: 'lumber' },
  { text: 'สร้างเรือนพักหลังที่สอง', hint: 'บ้านเพิ่มทำให้รับชาวบ้านใหม่ได้', ok: s => count(s, 'house') > 1, gain: { food: 25 }, ui: 'build', make: 'house' },
  { text: 'สร้างลานหินชิดโขดหิน', hint: 'โขดหินอยู่ด้านบนของหมู่บ้าน', ok: s => count(s, 'quarry') > 0, gain: { stone: 15, wood: 15 }, ui: 'build', make: 'quarry' },
  { text: 'ผ่านป่าไผ่เสียงลม', hint: 'ปักหมุดเห็ดพิษให้หน่วยระยะไกลยิงก่อน', ok: s => !!s.done[2], gain: { food: 30, coin: 10 }, ui: 'map' },
  { text: 'สร้างสวนริมน้ำ', hint: 'วางให้แตะน้ำ ดินจะชื้นเอง ไม่ต้องรดน้ำ', ok: s => count(s, 'garden') > 0, gain: { food: 20 }, ui: 'build', make: 'garden' },
  { text: 'เก็บผักจากสวนครั้งแรก', hint: 'แตะสวน เลือกพืชลงแปลง แล้วรอให้โต', ok: s => s.farmed > 0, gain: { herb: 2, spice: 1 }, at: 'garden' },
  { text: 'มีนักรบที่ฝึกแล้ว 3 คน', hint: 'ลองผสมแนวหน้า ตัวทำดาเมจ และหมอยา', ok: s => s.p.filter(p => p.job !== 'scout').length >= 3, gain: { food: 30, wood: 20 }, at: 'training' },
  { text: 'ชนะปูหินเฝ้าสะพาน', hint: 'ตั้งรับตอนมันทุบทั้งทีม เร่งบุกตอนเกราะเปิด', ok: s => !!s.done[3], gain: { wood: 30, stone: 15 }, ui: 'map' },
  { text: 'สร้างศาลาคู่หูแล้วเลือกคู่หู', hint: 'ไข่ที่ได้จากปูหินรอฟักอยู่', ok: s => s.pets.length > 0, gain: { stone: 20, wood: 20 }, ui: 'build', make: 'pavilion' },
  { text: 'สร้างหอสังเกตการณ์บนเนิน', hint: 'เนินอยู่ด้านขวาบน บนพื้นราบจะมองไม่เห็นซาก', ok: s => seesRuin(s), gain: { food: 30 }, ui: 'build', make: 'tower' },
  { text: 'สำรวจซากโบราณใต้สายน้ำ', hint: 'สร้างโรงครัว แล้วพกชุดอาหารไปใช้ที่จุดพัก', ok: s => !!s.done[4], gain: { wood: 40, stone: 30 }, ui: 'map' },
  { text: 'อัปศูนย์เผ่าเป็นระดับ 2', hint: 'ใช้แก่นธาร 3 จากซากโบราณ', ok: s => s.b.some(b => b.type === 'center' && b.lv > 1), gain: { coin: 100 }, at: 'center' },
  { text: 'ให้คู่หูเข้าครัว', hint: 'กดปุ่มคู่หู แต่ละตัวหาวัตถุดิบได้คนละอย่าง', ok: s => Object.values(s.posts).includes('kitchen'), gain: { herb: 1, spice: 1, shell: 1 }, ui: 'pet', need: 'kitchen' },
  { text: 'สร้างเล้าเป็ดติดน้ำ', hint: 'ไข่เป็ดใช้ทำไข่ตุ๋นและขนมคู่หู', ok: s => count(s, 'coop') > 0, gain: { food: 30, egg: 2 }, ui: 'build', make: 'coop' },
  { text: 'ทำอาหารสำหรับพกออกรบ', hint: 'แตะโรงครัว เลือกจานที่แก้ทางศัตรูด่านต่อไป', ok: s => s.cooked > 0, gain: { food: 40, coin: 20 }, at: 'kitchen' },
  { text: 'ไล่โจรที่มาขโมยผัก', hint: 'ปล่อยผักสุกไว้ 2 แปลงเป็นเหยื่อล่อ แล้วแตะโจรที่ย่องมา', bait: 1, ok: s => s.caught > 0, gain: { food: 40, coin: 20 }, at: 'garden' },
  { text: 'เฝ้ายามผ่านคืนแรก', hint: 'กดสำรวจ แล้วแบ่งหกคนเป็นสองทีม เฝ้าสองทางในคืนเดียว', ok: s => s.night > 0, gain: { wood: 40, coin: 40 }, ui: 'map' },
  { text: 'ชนะด่านไหนก็ได้ในระดับเข้ม', hint: 'จัดทีมในด่านที่เคยผ่าน แล้วเลือกระดับเข้ม', ok: s => Object.values(s.rank).some(r => r > 0), gain: { wood: 40, stone: 30 }, ui: 'map' },
  { text: 'อัปโรงครัวเป็นระดับ 2', hint: 'ทำครั้งเดียวได้สองจาน และรับคู่หูได้สองตัว', ok: s => s.b.some(b => b.type === 'kitchen' && b.lv > 1), gain: { coin: 60 }, at: 'kitchen' },
  { text: 'ชนะซากโบราณระดับเข้ม', hint: 'เลือกทั้งทีม คู่หู และอาหารให้เข้ากัน', ok: s => (s.rank[4] || 0) > 0, gain: { coin: 200, core: 1 }, ui: 'map' },
  { text: 'เฝ้ายามผ่านคืนที่ 4', hint: 'ตั้งหอ โคมหิน หรือรั้วใกล้ปากทาง ช่วยทีมที่เฝ้าทางนั้น', ok: s => s.night > 3, gain: { coin: 100, core: 1 }, ui: 'map' },
  { text: 'ชนะครบทั้งสี่ด่านในระดับเข้ม', hint: 'แต่ละด่านมีโจทย์ต่างกัน อ่านลักษณะของศัตรูก่อนจัดทีม', ok: s => STAGES.every(st => (s.rank[st.id] || 0) > 0), gain: { coin: 150, core: 1 }, ui: 'map' },
  { text: 'ชนะครบทั้งสี่ด่านในระดับเข้มมาก', hint: 'คนเดิมสามคนไม่พอ ลองพามือใหม่ที่แก้ทางศัตรูได้ไปด้วย', ok: s => STAGES.every(st => (s.rank[st.id] || 0) > 1), gain: { coin: 300, core: 3 }, ui: 'map' },
];
/** ลำดับเป้าหมายในรุ่นนี้ ของเซฟจากรุ่นไหนก็ได้ */
function goal(s) {
  const q = s.ver || s.quest <= 8 ? s.quest : s.quest + (s.quest > 17 ? 3 : 2);              // รุ่น 1: ยังไม่มีสวนกับโจร
  return s.ver > 2 || q < 20 ? q : q + (q > 22 ? 2 : 1);                                    // รุ่น 2: ยังไม่มีคืนเฝ้ายาม
}
/** อาคารที่เป้าหมายนี้ต้องใช้แต่ยังไม่มี */
const lacks = (s, q = QUEST[s.quest]) => { const k = q && (q.need || q.at); return k && !count(s, k) ? k : ''; };
function claim(s) { const q = QUEST[s.quest]; if (!q || !q.ok(s)) return no('ยังไม่ครบเงื่อนไข'); gain(s, q.gain); s.quest++; return yes({ q }); }
/** ปรับธงเนินของหอให้ตรงกับตำแหน่ง (เรียกหลังวาง/ย้าย) */
function sync(s, m) { for (const b of s.b) if (b.type === 'tower') b.hill = m.tile(b.x, b.y) === 'h'; }

const api = { PET_REST, CROP, BEDS, WET, THIEF, DEN, denStage, ripe, soil, growth, bedLeft, bedFor, plant, replant, water, thirsty, guardOf, shoo, friendChase, wetAt, S, NAMES, RES, CAP, ING, from, DISH, RANK, GATHER, stageAt, rankOpen, load, slots, onJob, post, BUILD, JOBS, TRAIN, PETS, FOES, INTENT, TRAIT, PLANS, MAXR, STAGES, RAID, raidStage, ROADS, WARD, NIGHTS, NIGHT, nightOpen, nightStage, wards, reach, muster, watch, dawn, petOut, seen, HARD, ROUTE, routeOf, fights, QUEST, goal, lacks, CENTER2, KITCHEN_R, BRIDGE, newGame, cap, count, find, person, has, morale, worker, unlocked, mapInfo, canPlace, bonus, yieldOf, gap,
  build, move, remove, collect, help, friendHelp, assign, train, cook, feed, upgrade, pickPet, pickDrift, advance, newBattle, alive, swapFront, round, auto, stageOpen, seesRuin, team, depart, finish, grow, abortTrip, claim, sync, heroUnit, dmg, lack, pay, gain };
if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
