// Every thing there is, its grade, its name in the bag and what it is worth. Tables and small sums only: a server can run the same file.
//
// In a bag a thing is written as a key:  id[.grade][+plus][~crystals]   'iron' = an ordinary sword, 'iron.2' = a rare one, 'iron.2+3' = refined
// three times, 'iron.2+3~slime' = with the soul crystal of a slime in it (souls.js). Food, herbs and stones have no grade, so their key is their id.
import { JOBS, FIRST, LEGEND, TOP, lead } from './jobs.js';
import { DISHES } from './food.js';
import { PETS, lure, egg } from './pets.js';
import { rides } from './riding.js';
import { WAYS, ARMORY, STEP_LV, STEP_ATK, STEPS, suits, armOf } from './ways.js';
import { lines, ofArm } from './attr.js';
import { SOULS, SOUL, SOCKETS, TWO, ONCE, soul, isSoul } from './souls.js';
import { GEAR } from './gear.js';
import { HELMS, HELM_FOUR } from './trophies.js';
import { COATS, ELEMENTS } from './kinds.js';
import { TONICS, FORCE } from './tonic.js';

/** five grades; css is the same in the bag (index.html .g1-.g4), on the ground and in the chat (chat.js .r1-.r4). k = strength of everything it gives, worth = times the price, share = how often a thing that falls is of this grade */
export const GRADES = [
  { name: 'ธรรมดา', css: '#dcd8cc', k: 1, worth: 1 },
  { name: 'ดี', css: '#7fe08a', k: 1.08, worth: 1.8, share: 0.24, from: 1 },
  { name: 'หายาก', css: '#74bbff', k: 1.17, worth: 3.6, share: 0.07, from: 10 },
  { name: 'มหากาพย์', css: '#ffa552', k: 1.28, worth: 8, share: 0.016, from: 20 },
  { name: 'ตำนาน', css: '#ff7f73', k: 1.42, worth: 20, share: 0.003, from: 35 },
];

const hat = (name, lv, from, o) => ({ slot: 'hat', name, lv, from, ...o }), mask = (name, lv, from, o) => ({ slot: 'mask', name, lv, from, ...o }), mouth = (name, lv, from, o) => ({ slot: 'mouth', name, lv, from, ...o });
// a weapon: aura = the colour of its strikes (none = the class chooses), glow = how brightly it shines by itself, tier 1..7
const TIER = [0, 18, 30, 52, 74, 100, 142, 204], AT = [0, 10, 18, 30, 40, 50, 70, 100], FROM = ['', 'ครูอาชีพให้ตอนเปลี่ยนอาชีพ ช่างตีเหล็กในเมืองธารศิลา และอัศวินเงา เลเวล 9', 'ตอไม้เฝ้าป่า เลเวล 15 และผู้เฒ่าแห่งพงไพร เลเวล 18', 'เยติ เลเวล 31 และแมมมอธศึก เลเวล 34', 'เต่าภูเขาไฟ เลเวล 39 และมังกรเพลิงนิรันดร์ เลเวล 42', 'นักเวทเงา เลเวล 48 และราชาลิชผู้ไร้กาล เลเวล 52', 'พยัคฆ์ลายเมฆ เลเวล 65 พยัคฆ์อัสนีเก้าฟ้า เลเวล 70 และราชินีแมงมุมพันตา เลเวล 87', 'อัศวินมรณะ เลเวล 99 ราชากระดูกอมตะ เลเวล 104 และจักรพรรดิแมงป่องโลหิต เลเวล 120'];
const arm = (cls, tier, name, aura, glow, css) => ({ slot: 'arm', cls, tier, name, lv: AT[tier], atk: TIER[tier], from: FROM[tier], aura, glow, css, ...(tier >= 5 ? { adv: true } : {}) });
/** the weapons of the ways (ways.js): five for each, only for the greater form */
const STEP_FROM = ['', 'ครูอาชีพให้หนึ่งชิ้นเมื่อเริ่มเรียนสายนี้ ราชาลิชผู้ไร้กาล เลเวล 52 และแบล็กสมิธสร้างได้', 'พยัคฆ์อัสนีเก้าฟ้า เลเวล 70 มังกรเมฆาสายฝน เลเวล 68 และแบล็กสมิธสร้างได้', 'ราชินีแมงมุมพันตา เลเวล 87 บุปผากลืนวิญญาณ เลเวล 84 และแบล็กสมิธสร้างได้', 'ราชากระดูกอมตะ เลเวล 104 เพชฌฆาตหน้ากากเหล็ก เลเวล 101 และแบล็กสมิธสร้างได้', 'จักรพรรดิแมงป่องโลหิต เลเวล 120 เทวทูตปีกดำ เลเวล 120 และแบล็กสมิธสร้างได้'], STEP_WORTH = [0, 20000, 44000, 76000, 110000, 170000];
const armory = () => Object.fromEntries(ARMORY.map(([id, cls, way, step, name, aura, glow, css]) => [id, { slot: 'arm', cls, way, step, name, lv: STEP_LV[step], atk: STEP_ATK[step], from: STEP_FROM[step], worth: STEP_WORTH[step], aura, glow, css, adv: true }]));
const fist = (name, lv, atk, from, aura, glow, css) => ({ slot: 'arm', cls: 'novice', tier: 0, name, lv, atk, from, aura, glow, css }), cap = (cls, name, o) => ({ slot: 'hat', cls, name, lv: FIRST, from: 'ครูอาชีพให้ตอนเปลี่ยนอาชีพ', ...o });

/** clothes for the eye: a hat of the fashion house, for everybody and early on. It gives a little; worth = what it is worth */
const chic = (name, lv, from, worth, o) => ({ slot: 'hat', name, lv, from, worth, fashion: true, ...o });
/** wings: something for the mouth that may be worn in the place of the mask as well, and spreads on the back (wings.js). Only one pair at a time */
const wing = (name, lv, from, worth, css, o) => ({ slot: 'mouth', wing: true, name, lv, from, worth, css, ...o });
/** the pair of a class for those who have come to level 100. bound = it cannot be sold, lent or traded */
const legend = (cls, name, css, o) => ({ ...wing(name, LEGEND, 'ของขวัญเมื่ออาชีพขั้นสูงถึงเลเวล 100 สีเปลี่ยนตามสายที่เรียน', 100, css, { speed: 0.07, might: 0.09, ...o }), legend: true, bound: true, cls, adv: true });
/** the rank of God, level 120 in the greater form: hat, wings and the first weapon come with it, once; better weapons and the rest only Zenith has (far_pantheon.js) */
const RANK = 'ได้เมื่อขึ้นเป็นระดับ God ที่เลเวล 120', GAIN = { god: true, adv: true, lv: TOP };
const crownOf = (cls, name, css, o) => ({ slot: 'hat', cls, name, from: RANK, worth: 100, css, bound: true, ...GAIN, hearts: 5, might: 0.12, ...o }), pinion = (cls, name, css, o) => ({ ...wing(name, TOP, RANK, 100, css, { speed: 0.1, might: 0.14, ...o }), cls, bound: true, ...GAIN });
const relic = (cls, name, aura, css, o) => ({ slot: 'arm', cls, name, atk: 340, from: RANK + ' และเซนิธ เทพผู้ล้างสวรรค์ เลเวล 120 ซึ่งให้ระดับหายากขึ้นไปเสมอ', worth: 400000, aura, glow: 1, css, ...GAIN, might: 0.12, ...o });
const SHOP = 'ห้องเสื้อแพรพลอยในเมืองธารศิลา', GEMS = 'ร้านเพชร';
/** what only the shop for diamonds has (premium.js): it belongs to who bought it. twin = the chance that an ordinary blow lands twice; no grade changes that one */
const dear = (o) => ({ ...o, cash: true, bound: true });
/** one of the sets that are sold for diamonds: a pair of wings and what goes on the face with it */
const rare = o => dear({ ...o, edition: true });
/** a present of the owner to those who were there: his alone, and there is no other way to it */
const CBT = 'ของขวัญจากทีมงานช่วง CBT ไม่มีขาย ไม่มีดรอป', event = o => ({ ...o, event: true, bound: true });
/** only in the boxes that nobody can look into (chest.js): no foe drops it, nobody makes or sells it. It is an ordinary thing otherwise, to be sold and swapped */
const boxed = o => ({ ...o, from: 'กล่องสุ่มทั้ง 3 แบบเท่านั้น หายากมาก', boxed: true });
const raw = (name, worth, from) => ({ name, from, worth, raw: true });
/** a spoil of one land only; need = how many of them the smith wants for the piece of that land */
const spoil = (name, worth, own, need) => ({ name, from: '', worth, own, spoil: true, need });
/** things a companion wears: atk, quick (less waiting) and perk (how much of what it does for you) */
const tiny = (pslot, name, lv, from, worth, o) => ({ pslot, name, lv, from, worth, ...o });
/** what the creatures number a to b cannot resist: only they themselves drop it, or a quest gives it. Never for sale in a shop */
function lures(a, b) { return Object.fromEntries(Object.entries(PETS).slice(a, b).map(([k, p]) => [lure(k), { name: p.lure, from: `${p.of} ทำตกเอง หรือได้จากเควส`, worth: 90 + p.lv * 14, lure: k }])); }
/** an egg for everything that can be won over */
function eggs() { const N = { slime: 'สไลม์', boar: 'หมูป่า', crab: 'ปูหิน', shroom: 'เห็ดพิษ', cactus: 'กระบองเพชร', wolf: 'หมาป่าหิมะ', frost: 'ภูตเหมันต์', salamander: 'ซาลาแมนเดอร์', imp: 'ภูตเพลิง', ghost: 'วิญญาณ', steed: 'ม้านิลมังกร', elephant: 'ช้างศึก', dragon: 'มังกรปีกเพลิง', mare: 'อาชาวิญญาณ' }; return Object.fromEntries(Object.entries(PETS).map(([k, p]) => [egg(k), { name: 'ไข่' + N[k], from: `จับ${p.of}ด้วย${p.lure} แลกกับผู้เล่นอื่น หรือได้จากบอส`, worth: Math.round((150 + p.lv * 30) * (rides(k) ? 1.6 : 1)), egg: k }])); }

/** what the smith needs: ore = [the rows of RATE (refine.js) it is good for]. A good word for the anvil: boost = so much is added to the chance */
const orb = (name, worth, from, o) => ({ name, worth, from, ...o });

/** the welcome set: his own for good, and hunting teaches him more while he wears it: so much for every piece, below this level */
export const PRO = { up: 0.1, until: 20 }, WELCOME = 'ชุดต้อนรับของคนที่มีบัญชี';
const pro = o => ({ lv: 1, ...o, from: WELCOME, bound: true, pro: true });
/** hearts, sp, haste, might, ward, crit, def, luck, regen and atk are what it gives */
export const ITEMS = {
  straw: hat('หมวกฟาง', 1, 'ลุงชาวไร่ตอนเริ่มเกม และพ่อค้าคาราวานกลางทะเลทราย', { hearts: 0.5 }),
  crown: hat('มงกุฎสไลม์', 5, 'ราชาสไลม์ เลเวล 5', { hearts: 1, sp: 10 }),
  cap: hat('หมวกเห็ดพิษ', 11, 'เห็ดพิษเดินดิน เลเวล 11', { hearts: 1.5, ward: 0.5 }),
  wolf: hat('หูหมาป่าหิมะ', 25, 'หมาป่าหิมะ เลเวล 27', { hearts: 2, haste: 0.04 }),
  dragon: hat('เขามังกรเพลิง', 40, 'มังกรเพลิงนิรันดร์ เลเวล 42', { hearts: 2.5, might: 0.08 }),
  stripes: hat('หูพยัคฆ์อัสนี', 65, 'พยัคฆ์ลายเมฆ เลเวล 65 และพยัคฆ์อัสนีเก้าฟ้า เลเวล 70', { hearts: 3, crit: 0.05, might: 0.05 }),
  regal: hat('มงกุฎราชันอัฐิ', 99, 'อัศวินมรณะ เลเวล 99 และราชากระดูกอมตะ เลเวล 104', { hearts: 4, might: 0.12 }),
  goggles: mask('แว่นนักสำรวจ', 3, 'ต่อเหล็กไน เลเวล 4', { crit: 0.03 }),
  bandit: mask('ผ้าคาดตาโจร', 8, 'ก๊อบลินปล้น เลเวล 7', { luck: 0.25 }),
  shades: mask('แว่นดำทะเลทราย', 19, 'แมงป่องทราย เลเวล 19 และราชันหนอนทราย เลเวล 26', { def: 0.05 }),
  fox: mask('หน้ากากจิ้งจอก', 28, '', { sp: 25, haste: 0.02 }),
  bone: mask('หน้ากากกระดูก', 43, 'โครงกระดูกนักรบ เลเวล 43', { might: 0.06 }),
  eyes: mask('หน้ากากพันตา', 83, 'ด้วงเขาเหล็ก เลเวล 83 และราชินีแมงมุมพันตา เลเวล 87', { sp: 45, crit: 0.05 }),
  grass: mouth('หญ้าคาบปาก', 1, 'ลุงชาวไร่ตอนเริ่มเกม', { regen: 0.1 }),
  lolly: mouth('อมยิ้มสไลม์', 5, 'ราชาสไลม์ เลเวล 5', { sp: 12 }),
  rose: mouth('กุหลาบคาบ', 13, '', { hearts: 0.5, regen: 0.1 }),
  ninja: mouth('ผ้าปิดปากนินจา', 21, '', { haste: 0.03 }),
  fangs: mouth('หน้ากากเขี้ยว', 35, 'ซาลาแมนเดอร์ เลเวล 35', { crit: 0.05 }),
  veil: mouth('ผ้าคลุมหน้าจักรพรรดิทราย', 117, 'เทวทูตตราชั่งทอง เลเวล 112 องครักษ์อนูบิส เลเวล 117 เสราฟผู้พิพากษา เลเวล 118 และจักรพรรดิแมงป่องโลหิต เลเวล 120', { haste: 0.05, cdmg: 0.12 }),
  wrap: fist('ผ้าพันมือ', 1, 3, 'ลุงชาวไร่ตอนเริ่มเกม และช่างตีเหล็กในเมืองธารศิลา', 'wood', 0, '#ffd9a0'),
  knuckle: fist('สนับมือก๊อบลิน', 5, 7, 'ก๊อบลินปล้น เลเวล 7', 'earth', 0, '#ffb27a'),
  crystal: fist('สนับมือคริสตัล', 8, 12, 'อัศวินเงา เลเวล 9 โกเลมผู้พิทักษ์ เลเวล 10 และโกเลมบรรพกาล เลเวล 15', 'frost', 1, '#8fdcff'),
  helm: cap('knight', 'หมวกเหล็กนักดาบ', { hearts: 1, def: 0.04 }),
  iron: arm('knight', 1, 'ดาบเหล็กกล้า', null, 0, '#e6f0ff'),
  axe: arm('knight', 2, 'ขวานศึกก๊อบลิน', 'earth', 0, '#ffb27a'),
  ice: arm('knight', 3, 'ดาบเหมันต์', 'frost', 1, '#8fdcff'),
  flame: arm('knight', 4, 'ดาบเพลิงลาวา', 'fire', 1, '#ff8b3d'),
  sun: arm('knight', 5, 'มหาดาบสุริยะ', 'holy', 1, '#ffd76a'),
  fang: arm('knight', 6, 'ดาบเขี้ยวพยัคฆ์', 'storm', 1, '#b78cff'),
  tyrant: arm('knight', 7, 'มหาดาบราชันอัฐิ', 'shadow', 1, '#ee84e4'),
  witch: cap('mage', 'หมวกแม่มด', { hearts: 0.5, sp: 25 }),
  oak: arm('mage', 1, 'คทาไม้โอ๊ก', null, 0, '#ffd9a0'),
  staff: arm('mage', 2, 'ไม้เท้ารากไม้', 'wind', 0.8, '#8df0d8'),
  rime: arm('mage', 3, 'ไม้เท้าเกล็ดหิมะ', 'frost', 1, '#8fdcff'),
  ember: arm('mage', 4, 'ไม้เท้าถ่านเพลิง', 'fire', 1, '#ff8b3d'),
  star: arm('mage', 5, 'คทาดาราจรัส', 'storm', 1, '#b78cff'),
  weaver: arm('mage', 6, 'คทาใยราตรี', 'shadow', 1, '#ee84e4'),
  sirocco: arm('mage', 7, 'คทาสุริยะโลหิต', 'fire', 1, '#ff8b3d'),
  ranger: cap('archer', 'หมวกพรานป่า', { hearts: 0.5, crit: 0.04 }),
  bow: arm('archer', 1, 'ธนูไม้ยิว', null, 0, '#ffd9a0'),
  vine: arm('archer', 2, 'ธนูเถาวัลย์', 'wind', 0.8, '#7df0b0'),
  hail: arm('archer', 3, 'ธนูผลึกน้ำแข็ง', 'frost', 1, '#8fdcff'),
  blaze: arm('archer', 4, 'ธนูเปลวเพลิง', 'fire', 1, '#ff8b3d'),
  storm: arm('archer', 5, 'ธนูอัสนีบาต', 'storm', 1, '#b78cff'),
  talon: arm('archer', 6, 'ธนูกรงเล็บพยัคฆ์', 'wind', 1, '#7df0b0'),
  stinger: arm('archer', 7, 'ธนูหางแมงป่อง', 'venom', 1, '#cde84a'),
  coif: cap('priest', 'ผ้าคลุมนักบวช', { hearts: 1, sp: 15 }),
  rod: arm('priest', 1, 'คทาแสงจันทร์', null, 0, '#e6f0ff'),
  bloom: arm('priest', 2, 'คทาดอกไม้ป่า', 'wind', 0.8, '#7df0b0'),
  aurora: arm('priest', 3, 'คทาแสงเหนือ', 'frost', 1, '#8fdcff'),
  lantern: arm('priest', 4, 'คทาโคมเพลิง', 'fire', 1, '#ff8b3d'),
  dawn: arm('priest', 5, 'คทารุ่งอรุณ', 'holy', 1, '#ffd76a'),
  lotus: arm('priest', 6, 'คทาบัวไผ่สวรรค์', 'wind', 1, '#7df0b0'),
  seraph: arm('priest', 7, 'คทาปีกเทวทูต', 'holy', 1, '#ffd76a'),
  hood: cap('assassin', 'ฮู้ดนักฆ่า', { hearts: 0.5, haste: 0.03 }),
  knife: arm('assassin', 1, 'มีดคู่เหล็กกล้า', null, 0, '#e6f0ff'),
  thorn: arm('assassin', 2, 'มีดหนามพิษ', 'venom', 0.8, '#cde84a'),
  icicle: arm('assassin', 3, 'มีดแท่งน้ำแข็ง', 'frost', 1, '#8fdcff'),
  magma: arm('assassin', 4, 'มีดหินหนืด', 'fire', 1, '#ff8b3d'),
  eclipse: arm('assassin', 5, 'มีดสุริยคราส', 'shadow', 1, '#ee84e4'),
  silken: arm('assassin', 6, 'มีดเขี้ยวแมงมุม', 'venom', 1, '#cde84a'),
  requiem: arm('assassin', 7, 'เคียวคู่ยมทูต', 'frost', 1, '#8fdcff'),
  trader: cap('merchant', 'หมวกพ่อค้าเร่', { hearts: 1, gold: 0.05 }),
  mallet: arm('merchant', 1, 'ค้อนไม้พ่อค้า', null, 0, '#ffd9a0'),
  maul: arm('merchant', 2, 'ค้อนหินผา', 'earth', 0, '#ffb27a'),
  glacier: arm('merchant', 3, 'ค้อนธารน้ำแข็ง', 'frost', 1, '#8fdcff'),
  anvil: arm('merchant', 4, 'ค้อนทั่งเพลิง', 'fire', 1, '#ff8b3d'),
  titan: arm('merchant', 5, 'ค้อนไททันอัสนี', 'storm', 1, '#b78cff'),
  paw: arm('merchant', 6, 'ค้อนอุ้งพยัคฆ์ทอง', 'holy', 1, '#ffd76a'),
  colossus: arm('merchant', 7, 'ค้อนมหากาฬโลหิต', 'fire', 1, '#ff8b3d'),
  jelly: { name: 'เมือกสไลม์', from: 'สไลม์', stuff: true },
  berry: { name: 'ผลไม้ป่า', from: 'แผงผักของป้าในเมือง พ่อค้าเร่ สไลม์ หมูป่า และก๊อบลิน', eat: { hp: 90 } },
  honey: { name: 'น้ำผึ้งป่า', from: 'ต่อเหล็กไน และมอนสเตอร์อีกหลายชนิด', eat: { sp: 45 } },
  // SP: raw from ordinary foes, and more of it out of a bottle that one has brewed (BREWS in food.js). No shop sells it. brew: 1 = goes into a bottle, 2 = came out of the pot
  grape: { name: 'องุ่นป่า', from: 'มอนสเตอร์ทั่วไปเลเวลต่ำกว่า 60', worth: 10, eat: { sp: 20 }, brew: 1 },
  azure: { name: 'สมุนไพรสีคราม', from: 'มอนสเตอร์ทั่วไปเลเวล 25 ขึ้นไป', worth: 24, eat: { sp: 45 }, brew: 1 },
  flask: { ...raw('ขวดเปล่า', 14, 'มอนสเตอร์ทั่วไป ป้าขายผัก พ่อค้าคาราวาน และพ่อค้าเร่'), brew: 1 },
  vial: { name: 'ยา SP ขวดเล็ก', from: 'ปรุงเองที่เตาหรือกองไฟ', worth: 80, eat: { sp: 90 }, brew: 2 },
  elixir: { name: 'ยา SP ขวดใหญ่', from: 'ปรุงเองที่เตาหรือกองไฟ', worth: 210, eat: { sp: 160 }, brew: 2 },
  draught: { name: 'ยา SP เข้มข้น', from: 'ปรุงเองที่เตาหรือกองไฟ', worth: 480, eat: { sp: 300 }, brew: 2, cure: true },
  // what heals, as in Ragnarok: so much life and no more, for sale in town, a step for every stretch of levels, the stronger the dearer (hp in points, not in hearts). lv = from which level: at fifteen a strong one would be half of the bar, and a great foe would fall to one man. cure: 2 = came later, its picture stands at the very end (LATE below)
  curefruit: { name: 'ยาผลส้ม', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ เจ๊ทองใบ และมอนสเตอร์ทั่วไปเลเวล 10-24', worth: 19, eat: { hp: 170, lv: 10 }, cure: 2 },
  cureleaf: { name: 'ยาใบเขียว', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ เจ๊ทองใบ และมอนสเตอร์ทั่วไปเลเวล 25-39', worth: 35, eat: { hp: 300, lv: 25 }, cure: true },
  curelotus: { name: 'ยาบัวชมพู', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ และมอนสเตอร์ทั่วไปเลเวล 40-59', worth: 69, eat: { hp: 480, lv: 40 }, cure: 2 },
  cureroot: { name: 'ยารากทอง', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ และมอนสเตอร์ทั่วไปเลเวล 60-74', worth: 123, eat: { hp: 720, lv: 60 }, cure: true },
  curelily: { name: 'ยาดอกขาว', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ และมอนสเตอร์ทั่วไปเลเวล 75-89', worth: 204, eat: { hp: 980, lv: 75 }, cure: 2 },
  curebloom: { name: 'ยาเกสรแดง', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ และมอนสเตอร์ทั่วไปเลเวล 90-104', worth: 319, eat: { hp: 1280, lv: 90 }, cure: true },
  cureorchid: { name: 'ยากล้วยไม้ม่วง', from: 'ป้าขายผัก คาราวาน พ่อค้าเร่ และมอนสเตอร์ทั่วไปเลเวล 105 ขึ้นไป', worth: 477, eat: { hp: 1600, lv: 105 }, cure: 2 },
  // and what only hunting brings: a little of both, half of both, all of both
  nectar: { name: 'น้ำหวานเกสรป่า', from: 'มอนสเตอร์ทั่วไปเลเวล 60 ขึ้นไป', worth: 130, eat: { hp: 450, sp: 100, lv: 60 }, cure: true },
  dew: { name: 'หยาดน้ำค้างสวรรค์', from: 'บอสและมินิบอสเลเวล 40 ขึ้นไป นาน ๆ ทีจากมอนสเตอร์ทั่วไปเลเวล 60 ขึ้นไป', worth: 1500, eat: { full: 0.5, lv: 40 }, cure: true },
  moonfruit: { name: 'ผลจันทราศักดิ์สิทธิ์', from: 'บอสและมินิบอสเลเวล 60 ขึ้นไป', worth: 6000, eat: { full: 1, lv: 60 }, cure: true },
  tusk: { name: 'เขี้ยวหมูป่า', from: 'หมูป่าเขี้ยวตัน', stuff: true },
  claw: { name: 'ก้ามปูหิน', from: 'ปูหินชายฝั่ง', stuff: true },
  shard: { name: 'เศษเกราะเงา', from: 'อัศวินเงา', stuff: true },
  ore: { name: 'แร่ไฟ', from: 'โกเลมผู้พิทักษ์ โกเลมบรรพกาล และมอนสเตอร์ในแผนที่อื่น', stuff: true },
  // what the kitchen needs
  meat: raw('เนื้อสด', 9, 'หมูป่า หมาป่าหิมะ เยติ และสัตว์ใหญ่'),
  fungus: raw('เห็ดหอม', 9, 'เห็ดพิษเดินดิน และตอไม้เฝ้าป่า'),
  herb: raw('สมุนไพรป่า', 8, 'ก๊อบลินปล้น แมงมุมใยมรณะ ร้านป้าขายผัก และพ่อค้าเร่'),
  chili: raw('พริกไฟ', 14, 'แมงป่องทราย กระบองเพชร และซาลาแมนเดอร์'),
  flake: raw('เกล็ดน้ำแข็ง', 13, 'ภูตเหมันต์ และเยติ'),
  flour: raw('แป้งข้าว', 10, 'ร้านป้าขายผัก'),
  egg: raw('ไข่ไก่', 9, 'ร้านป้าขายผัก'),
  spice: raw('เครื่องเทศ', 15, 'ร้านป้าขายผัก และพ่อค้าคาราวาน'),
  // what only the creatures of one land between the lands leave behind (own = which; who: bestiary.js): so many of them, and coins, make the piece of that land at the smith's
  flowerwax: spoil('ขี้ผึ้งดอกไม้ป่า', 6, 'meadow', 20), spothide: spoil('หนังลายตะวันทอง', 9, 'savanna', 25), windwool: spoil('ปุยขนลมหนาว', 12, 'steppe', 30), warmsulfur: spoil('เกล็ดกำมะถันอุ่น', 15, 'hotspring', 35), liveash: spoil('เถ้าไม่มอดดับ', 18, 'cinder', 40),
  lotussilk: spoil('ใยบัวเรืองแสง', 21, 'lantern', 45), jadescale: spoil('เกล็ดหยกบริสุทธิ์', 26, 'jade', 50), dragonsilk: spoil('ไหมมังกรขาว', 32, 'remains', 55), sunshell: spoil('เปลือกทองสุริยะ', 38, 'bonedune', 60),
  core: { name: 'แก่นธาตุ', from: 'บอสทุกตัว และมอนสเตอร์เลเวล 20 ขึ้นไป (หายาก)', worth: 120, part: true },
  // what comes out of it (what it does is in food.js)
  ...Object.fromEntries(Object.entries(DISHES).map(([id, d]) => [id, { name: d.name, from: `ทำอาหาร ระดับ ${d.lv}`, worth: d.worth, dish: true }])),
  // what each creature cannot resist
  ...lures(0, 10),
  // for the companion: something for its head, and something that floats beside it
  ribbon: tiny('hat', 'โบว์แดงคู่ใจ', 1, 'เควสเพื่อนตัวแรก และร้านพ่อค้าคาราวาน', 160, { perk: 0.1 }),
  topper: tiny('hat', 'หมวกทรงสูงจิ๋ว', 18, 'มัมมี่ผ้าพัน เลเวล 21', 520, { quick: 0.08 }),
  viking: tiny('hat', 'หมวกไวกิ้งจิ๋ว', 28, 'เยติ เลเวล 31 และแมมมอธศึก เลเวล 34', 1100, { atk: 0.14 }),
  halo: tiny('hat', 'วงแหวนแสงจิ๋ว', 43, 'นักเวทเงา เลเวล 48 และราชาลิชผู้ไร้กาล เลเวล 52', 3200, { atk: 0.12, perk: 0.25 }),
  bell: tiny('charm', 'กระดิ่งทอง', 1, 'เควสสายใยคู่หู ก๊อบลินปล้น เลเวล 7 และร้านพ่อค้าคาราวาน', 180, { atk: 0.05 }),
  amulet: tiny('charm', 'เครื่องรางเขี้ยว', 9, 'อัศวินเงา เลเวล 9 โกเลมผู้พิทักษ์ เลเวล 10 และโกเลมบรรพกาล เลเวล 15', 380, { atk: 0.1 }),
  plume: tiny('charm', 'ขนนกสายลม', 26, 'หมาป่าหิมะ เลเวล 27 และค้างคาวโลหิต เลเวล 46', 900, { quick: 0.12 }),
  heart: tiny('charm', 'คริสตัลหัวใจ', 38, 'มังกรเพลิงนิรันดร์ เลเวล 42', 2600, { atk: 0.1, perk: 0.2 }),
  // what came with the eggs stands at the end, so that the older pictures keep their places in icons.png
  ...lures(10), ...eggs(),
  lamp: { name: 'ตะเกียงฟักไข่', from: 'ลุงชื่นในเมืองธารศิลา พ่อค้าคาราวาน และมอนสเตอร์หลายชนิด', worth: 90, lamp: 1 },
  sunlamp: { name: 'ตะเกียงสุริยา', from: 'บอสทุกตัว และมินิบอสบางตัว (หายาก)', worth: 1500, lamp: 2 },
  // hats of the fashion house
  beanie: chic('หมวกไหมพรมเหมียว', 1, SHOP, 500, { hearts: 0.3 }),
  snapback: chic('หมวกแก๊ปสตรีท', 1, SHOP, 700, { speed: 0.01 }),
  beret: chic('หมวกเบเรต์ศิลปิน', 1, SHOP, 1000, { sp: 6 }),
  propeller: chic('หมวกใบพัด', 1, SHOP, 1500, { speed: 0.015 }),
  fedora: chic('หมวกนักสืบ', 5, SHOP, 2000, { luck: 0.12 }),
  frog: chic('หมวกกบ', 5, SHOP + ' และเห็ดพิษเดินดิน เลเวล 11', 3000, { hearts: 0.8, ward: 0.6 }),
  headset: chic('หูฟังเกมเมอร์', 10, SHOP, 4000, { cdr: 0.02 }),
  bunny: chic('หูกระต่าย', 10, SHOP, 4000, { flee: 0.02 }),
  floral: chic('มงกุฎดอกไม้', 10, SHOP, 4000, { regen: 0.12 }),
  cowboy: chic('หมวกคาวบอย', 15, SHOP + ' และกระบองเพชรคลั่ง เลเวล 23', 6000, { crit: 0.03 }),
  jester: chic('หมวกตัวตลก', 15, SHOP, 6000, { luck: 0.2, flee: 0.01 }),
  tophat: chic('หมวกทรงสูงสุภาพบุรุษ', 20, SHOP, 8000, { gold: 0.04 }),
  pirate: chic('หมวกกัปตันโจรสลัด', 20, SHOP, 10000, { might: 0.03, gold: 0.02 }),
  astro: chic('หมวกนักบินอวกาศ', 30, SHOP, 15000, { def: 0.04, hearts: 1 }),
  kabuto: chic('หมวกซามูไร', 35, SHOP + ' และพยัคฆ์ลายเมฆ เลเวล 65', 20000, { might: 0.05, hearts: 1 }),
  pharaoh: chic('ผ้าคลุมฟาโรห์', 40, SHOP + ' และองครักษ์อนูบิส เลเวล 117', 25000, { sp: 30, cdr: 0.02 }),
  tiara: chic('เทียร่าเจ้าหญิง', 40, SHOP, 25000, { hearts: 1.5, heal: 0.06 }),
  devil: chic('เขาปีศาจน้อย', 40, SHOP + ' และภูตเพลิง เลเวล 37', 30000, { cdmg: 0.08, crit: 0.03 }),
  chada: chic('ชฎาทอง', 50, SHOP, 40000, { might: 0.05, hearts: 1.5 }),
  nimbus: chic('วงแหวนเทวทูต', 60, SHOP, 60000, { hearts: 2, regen: 0.15 }),
  // wings: some only for diamonds, the others are carried by bosses and mini-bosses, and hardly ever fall (bestiary.js, WINGED). Sakura, angel and seraph fall no more: their shapes are sold in new colours (editions), and whoever has an old pair keeps it
  fairywing: wing('ปีกแฟรี่แก้ว', 5, 'ราชาสไลม์ เลเวล 5', 15000, '#9fe8ff', { speed: 0.03, sp: 10 }),
  mechwing: wing('ปีกจักรกล', 10, 'โกเลมบรรพกาล เลเวล 15 และโกเลมผู้พิทักษ์ เลเวล 10', 8000, '#7fe0ff', { speed: 0.03, def: 0.03 }),
  leafwing: wing('ปีกใบไม้พงไพร', 15, 'ผู้เฒ่าแห่งพงไพร เลเวล 18', 10000, '#9be86a', { speed: 0.03, regen: 0.12 }),
  sakurawing: wing('ปีกซากุระ', 20, '', 30000, '#ffa8cc', { speed: 0.03, luck: 0.2 }),
  clockwing: wing('ปีกฟันเฟืองกาลเวลา', 22, 'ราชันหนอนทราย เลเวล 26', 14000, '#ffc864', { speed: 0.03, cdr: 0.04 }),
  frostwing: wing('ปีกผลึกเหมันต์', 30, 'แมมมอธศึก เลเวล 34', 20000, '#a8e8ff', { speed: 0.04, sp: 25 }),
  oceanwing: wing('ปีกครีบสมุทร', 30, 'บอสเลเวียธาน จ้าวสมุทร เลเวล 99', 50000, '#4fd8e0', { speed: 0.04, vigor: 0.25, regen: 0.1 }),
  dragonwing: wing('ปีกมังกรบรรพกาล', 40, 'มังกรเพลิงนิรันดร์ เลเวล 42', 32000, '#ff6a4a', { speed: 0.04, might: 0.06 }),
  phoenixwing: wing('ปีกหงส์เพลิง', 40, 'มังกรเพลิงนิรันดร์ เลเวล 42', 36000, '#ffa03c', { speed: 0.04, hearts: 1, vigor: 0.3 }),
  angelwing: wing('ปีกเทวทูตสวรรค์', 40, '', 100000, '#fff0c0', { speed: 0.04, hearts: 1.5, heal: 0.08 }),
  fallenwing: wing('ปีกเทวดาตกสวรรค์', 50, 'ราชาลิชผู้ไร้กาล เลเวล 52 และจอมอสูร บัลทาซาร์ เลเวล 82', 50000, '#b08cff', { speed: 0.04, crit: 0.05 }),
  aurorawing: dear(wing('ปีกแสงเหนือ', 60, GEMS, 150000, '#8af0c0', { speed: 0.05, sp: 40, regen: 0.15 })),
  stormwing: wing('ปีกอัสนี', 65, 'พยัคฆ์อัสนีเก้าฟ้า เลเวล 70', 70000, '#ffe45a', { speed: 0.05, haste: 0.04 }),
  bladewing: wing('ปีกพันดาบ', 65, 'จอมทัพออร์ค กรอมมาร์ เลเวล 62 และพยัคฆ์อัสนีเก้าฟ้า เลเวล 70', 70000, '#d8e4f4', { speed: 0.05, cdmg: 0.12 }),
  butterflywing: wing('ปีกผีเสื้อราชินี', 80, 'ราชินีแมงมุมพันตา เลเวล 87', 90000, '#6aa8ff', { speed: 0.05, flee: 0.05, luck: 0.2 }),
  seraphwing: wing('ปีกเซราฟหกปีก', 80, '', 500000, '#ffe08a', { speed: 0.05, hearts: 2.5, def: 0.04 }),
  bonewing: wing('ปีกกระดูกยมทูต', 95, 'ราชากระดูกอมตะ เลเวล 104', 110000, '#d8f0c8', { speed: 0.05, might: 0.07, def: 0.03 }),
  demonwing: wing('ปีกอสูรราตรี', 99, 'ราชากระดูกอมตะ เลเวล 104', 120000, '#ff5a6a', { speed: 0.05, might: 0.08, crit: 0.03 }),
  garudawing: wing('ปีกพญาครุฑ', 110, 'เทวทูตตราชั่งทอง เลเวล 112 และจักรพรรดิแมงป่องโลหิต เลเวล 120', 160000, '#ffb83c', { speed: 0.06, haste: 0.05, hearts: 2.5 }),
  galaxywing: wing('ปีกดาราจักร', 115, 'จักรพรรดิแมงป่องโลหิต เลเวล 120', 200000, '#a88cff', { speed: 0.06, might: 0.08, crit: 0.05 }),
  // the wings of legend: one pair for each class, theirs from level 100 on. Their colour is that of the way (look.js), and they belong to one person for good
  knightwing: legend('knight', 'ปีกเกราะขุนพลสวรรค์', '#ffd76a', { def: 0.05, hearts: 2.5 }),
  magewing: legend('mage', 'ปีกจารึกมหาเวท', '#b8a4ff', { cdr: 0.05, sp: 60 }),
  archerwing: legend('archer', 'ปีกพญาเหยี่ยวเวหา', '#a8f0a0', { crit: 0.06, cdmg: 0.12 }),
  priestwing: legend('priest', 'ปีกรัศมีเทวาลัย', '#fff0b8', { heal: 0.15, hearts: 2.5 }),
  assassinwing: legend('assassin', 'ปีกจันทร์เสี้ยวรัตติกาล', '#d08cff', { haste: 0.05, flee: 0.05 }),
  merchantwing: legend('merchant', 'ปีกเตาหลอมสุริยัน', '#ffa04c', { hearts: 2, craft: 0.1, luck: 0.2 }),
  ...armory(),
  warcrown: crownOf('knight', 'มงกุฎเทพสงคราม', '#ffd76a', { def: 0.04 }),
  starcrown: crownOf('mage', 'มงกุฎดาราเทพ', '#8fb0ff', { sp: 100, regen: 0.2 }),
  galecrown: crownOf('archer', 'มงกุฎเทพศรนภา', '#8af0b8', { crit: 0.05 }),
  suncrown: crownOf('priest', 'รัศมีเทพแห่งแสง', '#fff0b8', { cdr: 0.04, heal: 0.1 }),
  nightcrown: crownOf('assassin', 'มงกุฎเทพรัตติกาล', '#a88cff', { cdmg: 0.15 }),
  forgecrown: crownOf('merchant', 'มงกุฎเทพค้อนสวรรค์', '#ffa04c', { luck: 0.2, def: 0.02 }),
  godblade: relic('knight', 'มหาดาบเทพสงคราม', 'holy', '#ffe08a', { hearts: 3 }),
  godstaff: relic('mage', 'คทาจักรวาล', 'storm', '#9fc0ff', { sp: 80 }),
  godbow: relic('archer', 'คันศรทะลุนภา', 'wind', '#8af0b8', { crit: 0.06 }),
  godrod: relic('priest', 'คทาปฐมแสง', 'holy', '#fff0b8', { heal: 0.15 }),
  godfangs: relic('assassin', 'เขี้ยวเทพรัตติกาล', 'shadow', '#a88cff', { cdmg: 0.2 }),
  godhammer: relic('merchant', 'ค้อนหลอมสวรรค์', 'fire', '#ffa04c', { hearts: 3 }),
  godknightwing: pinion('knight', 'ปีกเทพสงคราม', '#ffd76a', { def: 0.05, hearts: 4 }),
  godmagewing: pinion('mage', 'ปีกจักรวาล', '#8fb0ff', { cdr: 0.06, sp: 120 }),
  godarcherwing: pinion('archer', 'ปีกเทพศรนภา', '#8af0b8', { crit: 0.08, cdmg: 0.2 }),
  godpriestwing: pinion('priest', 'ปีกปฐมแสง', '#fff0b8', { heal: 0.2, hearts: 4 }),
  godassassinwing: pinion('assassin', 'ปีกเทพรัตติกาล', '#a88cff', { haste: 0.06, flee: 0.06 }),
  godmerchantwing: pinion('merchant', 'ปีกเทพค้อนสวรรค์', '#ffa04c', { hearts: 4, craft: 0.12, luck: 0.25 }),
  // for the anvil, and the crystals of all creatures (their names come from bestiary.js). Pictures: assets/wear/souls.png
  oath: { name: 'ผลึกพันธสัญญา', from: 'มอนสเตอร์เลเวล 10 ขึ้นไป มินิบอส และบอส', worth: 1500, pact: true },
  bronze: orb('แร่สัมฤทธิ์', 60, 'มอนสเตอร์เลเวล 1 ถึง 17 ช่างตีเหล็ก และหลอมจากวัสดุ', { ore: ['1'] }),
  lunar: orb('แร่จันทรา', 350, 'มอนสเตอร์เลเวล 12 ถึง 39 ช่างตีเหล็ก และหลอมจากแร่สัมฤทธิ์', { ore: ['2'] }),
  stellar: orb('แร่ดารา', 1400, 'มอนสเตอร์เลเวล 36 ขึ้นไป บอส และแลกด้วยวัตถุดิบที่ช่างตีเหล็ก', { ore: ['3', '4'] }),
  aegis: orb('แร่เกราะแก้ว', 900, 'มอนสเตอร์เลเวล 5 ขึ้นไป บอส และแลกด้วยวัตถุดิบที่ช่างตีเหล็ก', { ore: ['a'] }),
  dragonite: orb('แร่มังกร', 9000, 'บอสและมินิบอส ส่วนเสราฟผู้พิพากษากับขุนพลผู้พิทักษ์บัลลังก์มีโอกาสน้อย', { boost: 0.1 }),
  divinite: orb('แร่เทวะ', 42000, 'บอสเลเวล 40 ขึ้นไป มินิบอสเลเวล 60 ขึ้นไป และขุนพลผู้พิทักษ์บัลลังก์ (หายากมาก)', { boost: 0.2 }),
  // what is worn on the body (gear.js; who carries it is written down in bestiary.js), and coats for a weapon
  ...Object.fromEntries(Object.entries(GEAR).map(([id, { four, drops, shop, ...I }]) => [id, { ...I, from: '' }])),
  // the hats of the bosses, and what they become in the fire of the Gods (trophies.js); the rest of their dress is in gear.js
  ...HELMS,
  ...Object.fromEntries(Object.entries(COATS).map(([id, el]) => [id, { name: `น้ำมันเคลือบธาตุ${ELEMENTS[el].name}`, from: el === 'holy' ? 'พ่อค้าคาราวาน และมอนสเตอร์ธาตุเดียวกัน' : 'พ่อค้าคาราวาน ช่างตีเหล็ก พ่อค้าเร่ และมอนสเตอร์ธาตุเดียวกัน', worth: el === 'holy' ? 900 : 420, coat: el, gear: true }])),
  ...Object.fromEntries(SOUL.map(k => [soul(k), { name: 'ผลึกวิญญาณ', from: '', soul: k }])),
  // the shop for diamonds: hats with something of their own, wings that nothing drops, and what makes hunting pay more for a while (tonic.js). Their pictures stand at the end of souls.png
  cobra: dear(chic('หมวกงูเห่ามรกต', 10, GEMS, 50000, { twin: 0.15, crit: 0.02 })),
  owl: dear(chic('หมวกนกฮูกจอมปราชญ์', 10, GEMS, 50000, { cdr: 0.05, sp: 30 })),
  neko: dear(chic('หมวกแมวกวักนำโชค', 10, GEMS, 50000, { luck: 0.25, gold: 0.04 })),
  wyrmling: dear(chic('มังกรน้อยเกาะหัว', 10, GEMS, 50000, { leech: 0.012, might: 0.03 })),
  turtle: dear(chic('หมวกเต่าบรรพกาล', 10, GEMS, 50000, { def: 0.04, hearts: 1.5 })),
  chick: dear(chic('ลูกหงส์เพลิงบนหัว', 10, GEMS, 50000, { heal: 0.1, regen: 0.2, hearts: 0.6 })),
  prismwing: dear(wing('ปีกปริซึมสายรุ้ง', 10, GEMS, 80000, '#b8f0ff', { speed: 0.05, cdr: 0.03, sp: 30 })),
  rosewing: dear(wing('ปีกกุหลาบราตรี', 10, GEMS, 80000, '#ff5a86', { speed: 0.05, crit: 0.04, cdmg: 0.06 })),
  neonwing: dear(wing('ปีกนีออนไซเบอร์', 10, GEMS, 80000, '#4ff0ff', { speed: 0.06, haste: 0.04 })),
  royalwing: dear(wing('ปีกราชันทองคำ', 10, GEMS, 80000, '#ffd257', { speed: 0.05, might: 0.05, hearts: 1.2 })),
  ...Object.fromEntries(Object.entries(TONICS).map(([id, [k, s]], i) => [id, dear({ name: `${k === 'exp' ? 'คัมภีร์เร่ง EXP' : 'โคลเวอร์นำโชค'} ${s < 3600 ? s / 60 + ' นาที' : s / 3600 + ' ชั่วโมง'}`, from: GEMS, worth: 100, tonic: k, css: FORCE[k][1], size: i % 3 + 1 })])),
  // the three sets of the shop for diamonds, a pair of wings and what goes on the face with it. Their pictures are the very last ones in souls.png
  moonwing: rare(wing('ปีกซากุระจันทรา', 10, GEMS, 80000, '#c8b4ff', { speed: 0.05, luck: 0.2, sp: 20 })), kitsune: rare(mask('หน้ากากจิ้งจอกจันทรา', 10, GEMS, { worth: 30000, sp: 25, haste: 0.02 })),
  dawnwing: rare(wing('ปีกเทวทูตรุ่งอรุณ', 10, GEMS, 80000, '#ffd08a', { speed: 0.05, heal: 0.06, hearts: 1 })), whiterose: rare(mouth('กุหลาบขาวรุ่งอรุณ', 10, GEMS, { worth: 30000, hearts: 0.5, regen: 0.1 })),
  duskwing: rare(wing('ปีกเซราฟรัตติกาล', 10, GEMS, 80000, '#b478ff', { speed: 0.05, might: 0.04, def: 0.03 })), kage: rare(mouth('ผ้าปิดปากเงารัตติกาล', 10, GEMS, { worth: 30000, haste: 0.03 })),
  // two pairs of dragon wings, without a set as yet (they were meant for the closed beta and turned out too good to be given away)
  drakewing: rare(wing('ปีกมังกรพายุทมิฬ', 10, GEMS, 80000, '#4fc8ff', { speed: 0.05, might: 0.03, hearts: 1 })),
  solarwing: rare(wing('ปีกมังกรสุริยันทอง', 10, GEMS, 80000, '#ffb02a', { speed: 0.05, might: 0.03, hearts: 1 })),
  // two pairs that come out of a box and from nowhere else
  riverwing: boxed(wing('ปีกสายธารศิลา', 10, '', 50000, '#7cd0ff', { speed: 0.04, sp: 20, regen: 0.1 })),
  crystalwing: boxed(wing('ปีกผลึกนักสำรวจ', 10, '', 50000, '#7ff0dd', { speed: 0.04, luck: 0.1, crit: 0.02 })),
  // for those who play in the closed beta: only the owner gives them (server/somsee.mjs), nothing sells, drops or makes them
  pioneer: event(chic('มงกุฎผู้บุกเบิก', 1, 'ของที่ระลึกเฉพาะคนที่เล่นช่วง CBT ไม่มีขาย ไม่มีดรอป', 50000, { might: 0.02, hearts: 1, luck: 0.1 })),
  wildwing: event(wing('ปีกเพื่อนพงไพร', 1, CBT, 50000, '#58e08c', { speed: 0.02, hearts: 0.3 })),
  moonhat: event(chic('งอบจันทร์พเนจร', 1, CBT, 30000, { exp: 0.01, speed: 0.02, solid: true })),
  plumehat: event(chic('หมวกขนนกดาราคราม', 1, CBT, 30000, { exp: 0.01, speed: 0.02, solid: true })),
  // what a new traveller with an account is welcomed with (welcome.js); their colours: pro.js
  // the three boxes that are opened to see what is in them (chest.js). box = how precious it is, 1 to 3
  // what the smith needs to bore a hole into a thing that has none (bore in refine.js). Out of the shop for diamonds or the best of the boxes, and his alone. 
  borer: dear({ name: 'ตั๋วเจาะรู', from: 'ร้านเพชร และหีบม่วงราชันย์จากบอส MVP', worth: 100, bore: true, css: '#c79bff' }),
  // and the fire that turns the hat of a boss into its divine form (hallow in refine.js)
  godflame: dear({ name: 'ไฟหลอมเทวะ', from: 'ร้านเพชร และหีบม่วงราชันย์จากบอส MVP', worth: 100, flame: true, css: '#ffe9a8' }),
  boxgift: { name: 'กล่องโบว์นำโชค', from: 'มอนสเตอร์ธรรมดาบางชนิด', worth: 1000, box: 1 }, boxblue: { name: 'หีบครามโบราณ', from: 'มินิบอสทุกตัว', worth: 5000, box: 2 }, boxviolet: { name: 'หีบม่วงราชันย์', from: 'บอส MVP ทุกตัว', worth: 10000, box: 3 },
  // the crate with nothing but lures in it, from every foe there is, but hardly ever. Its picture is the very last one
  boxlure: { name: 'ลังนักจับสัตว์', from: 'มอนสเตอร์ทุกตัว มินิบอส และบอส', worth: 3000, box: 2, only: 'lure' },
  prohat: pro({ slot: 'hat', name: 'หมวกนักเดินทางมืออาชีพ', hearts: 0.6, def: 0.01 }), profist: pro({ ...fist('สนับมือนักเดินทางมืออาชีพ', 1, 11, '', 'wood', 1, '#ffd76a') }),
  prosuit: pro({ slot: 'armor', name: 'ชุดนักเดินทางมืออาชีพ', hearts: 0.8, def: 0.02 }), proshoes: pro({ slot: 'shoes', name: 'รองเท้านักเดินทางมืออาชีพ', speed: 0.03, hearts: 0.3 }),
};
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const IDS = Object.keys(ITEMS), SLOTS = ['hat', 'mask', 'mouth', 'arm', 'armor', 'shield', 'cape', 'shoes', 'ring', 'ring2', 'overhat'], SLOT = { hat: 'หมวก', mask: 'หน้ากาก', mouth: 'ปาก', arm: 'อาวุธ', armor: 'เกราะ', shield: 'โล่', cape: 'ผ้าคลุม', shoes: 'รองเท้า', ring: 'เครื่องประดับ', ring2: 'เครื่องประดับ 2', overhat: 'หมวกแฟชั่น' }, nameOfPlace = I => SLOT[I.fashion ? 'overhat' : I.slot];
/** what sort of thing belongs there: two places for trinkets, and two for hats */
export const kindAt = s => s === 'ring2' ? 'ring' : s === 'overhat' ? 'hat' : s;
/** what can be worn, in heaps: wings and the hats of the fashion house have one of their own */
export const WARDROBE = [['arm', SLOT.arm], ['wing', 'ปีก', 'ใส่ช่องปากหรือช่องหน้ากากก็ได้'], ['hat', SLOT.hat], ['fashion', SLOT.overhat, 'มีช่องของตัวเอง ใส่พร้อมหมวกปกติได้'], ['mask', SLOT.mask], ['mouth', SLOT.mouth], ['armor', SLOT.armor], ['shield', SLOT.shield], ['cape', SLOT.cape], ['shoes', SLOT.shoes], ['ring', SLOT.ring, 'ใส่ได้สองชิ้น คนละแบบ']], pile = I => I.wing ? 'wing' : I.fashion ? 'fashion' : I.slot;
/** what can be seen on the figure when it is put on */
export const SEEN = { hat: 1, mask: 1, mouth: 1, arm: 1, shield: 1, cape: 1 };
/** how many crystals fit into a thing */
const places = (id, I) => I?.pro /* a crystal would be lost with it */ || I?.solid /* meant to have none */ ? 0 : TWO.includes(id) ? 2 : SOCKETS[I?.slot] || 0;
/** does it come in two kinds, with a hole for a crystal and without? What belongs to one person for good, and what only Gods wear, always has one, unless it is solid */
/** what is worn on the face or on the back, wings included, is as rare as a soul crystal: it falls that seldom (bestiary.js), and nobody sells or makes it. Not the blade of grass that everybody gets from the farmer */
export const prized = id => { const I = ITEMS[id]; return !!I && (I.slot === 'mask' || I.slot === 'mouth') && !I.bound && id !== 'grass'; };
export const twofold = id => { const I = ITEMS[id]; return !!I?.slot && places(id, I) > 0 && !I.bound && !I.god && !I.cash; };
export const wearable = slot => IDS.filter(i => ITEMS[i].slot === slot), ARMS = wearable('arm');

// ---- keys
// The mark of whoever made a thing at the bench stands at the end of its key: `iron.3+7-fqrSHq8w`, a letter for the element that was forged into it (n = none) and
// the name in letters that a key may have. So it goes wherever the thing goes, and two pieces of two makers never lie in one heap.
export const FORGED = { n: null, f: 'fire', w: 'water', i: 'wind', e: 'earth', h: 'holy' };
const MAKER = 14 /* letters of a name, as in items.js */, NOBODY = '?', thai = c => c >= '\u0e01' && c <= '\u0e3a' || c >= '\u0e3f' && c <= '\u0e5b';
/** what of a name can stand in a key: Thai and Latin letters, digits and signs, one byte each */
const signable = s => [...String(s ?? '')].filter(c => thai(c) || c >= ' ' && c <= '~' && c !== '<' && c !== '>').join('').replace(/(\p{M}{3})\p{M}+/gu, '$1').replace(/ +/g, ' ').trim().slice(0, MAKER).trim() || NOBODY;
const wrap = s => btoa([...s].map(c => c < '\x80' ? c : String.fromCharCode(c.charCodeAt(0) - 0xe00 + 0x80)).join('')).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const unwrap = s => { try { return [...atob(s.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c < '\x80' ? c : String.fromCharCode(c.charCodeAt(0) - 0x80 + 0xe00)).join(''); } catch { return ''; } };
/** the mark for a key: what element was forged in ('' = none) and who did it. Only make() in craft.js asks for one */
export const markOf = (name, el = '') => (Object.keys(FORGED).find(k => FORGED[k] === el) || 'n') + wrap(signable(name));
/** is that a mark as markOf would write it? One name has only one way to be written */
const isMark = (m, I) => { const s = unwrap(m.slice(1)); return !!(I.slot || I.pslot) && (m[0] === 'n' || I.slot === 'arm') && signable(s) === s && wrap(s) === m.slice(1); };
const seen = new Map(), NONE = [null, 0, 0, [], '', false];
/** a key taken apart: [id, grade, plus, [kinds whose crystals sit in it], the mark of its maker or '', true = it has no hole]; [null, 0, 0, [], '', false] if it means nothing */
export function split(key) { let q = seen.get(key); if (q) return q; const m = typeof key === 'string' && key.length < 64 ? /^([a-z]+)(?:\.([1-4]))?(?:\+(10|[1-9]))?(_)?((?:~[a-z]+)*)(?:-([nfwieh][A-Za-z0-9_-]{2,19}))?$/.exec(key) : null; if (!m || !own(ITEMS, m[1])) return NONE; const I = ITEMS[m[1]]; if ((m[2] && !graded(m[1])) || (m[3] && !I.slot)) return NONE; const S = m[5] ? m[5].slice(1).split('~') : []; if (m[4] && (S.length || !twofold(m[1]))) return NONE; if (S.length > Math.max(places(m[1], I), ONCE[I.slot] || 0) || !S.every(k => isSoul(k) && (SOULS[k].slot === I.slot || SOULS[k].was === I.slot))) return NONE; if (m[6] && !isMark(m[6], I)) return NONE; q = [m[1], +m[2] || 0, +m[3] || 0, S, m[6] || '', !!m[4]]; if (seen.size > 20000 /* every maker has keys of his own */) seen.clear(); seen.set(key, q); return q; }
/** shut = it has no hole; for whatever does not come in two kinds that is left out */
export const join = (id, grade = 0, plus = 0, souls = [], mark = '', shut = false) => id + (grade ? '.' + grade : '') + (plus ? '+' + plus : '') + (shut && !souls.length && twofold(id) ? '_' : '') + souls.map(k => '~' + k).join('') + (mark ? '-' + mark : '');
/** whose hands made it: the name, or ''. Names nobody can write in a key belong to a smith without a name */
export const maker = key => { const m = split(key)[4], s = m && unwrap(m.slice(1)); return s === NOBODY ? 'ช่างนิรนาม' : s; };
/** the element that was forged into a weapon, or null */
export const madeEl = key => FORGED[split(key)[4][0]] || null;
/** how much more a thing with a maker gives than the same one without: three to five in a hundred, by its grade */
export const CRAFTED = [0.03, 0.035, 0.04, 0.045, 0.05], bonus = key => { const [, g, , , m] = split(key); return m ? CRAFTED[g] : 0; };
export const base = key => split(key)[0], grade = key => split(key)[1], plus = key => split(key)[2], souls = key => split(key)[3], sockets = key => split(key)[5] ? 0 : places(split(key)[0], item(key)), valid = key => split(key)[0] !== null;
/** the same thing without a hole: what the shops sell, and whatever is made without dice */
export const shut = key => { const [id, g, p, S, m] = split(key); return id === null ? key : join(id, g, p, S, m, true); };
/** 'open' = there is a place for a crystal in it, 'set' = and one sits there, 'shut' = it has no hole, '' = it never has one (herbs, eggs, the welcome set) */
export const hole = key => { const [id, , , S, , no] = split(key); return !id || !ITEMS[id].slot ? '' : S.length ? 'set' : no || ITEMS[id].solid ? 'shut' : places(id, ITEMS[id]) ? 'open' : ''; };
/** things to wear and eggs come in grades; the rest does not */
export const graded = id => !!(ITEMS[id]?.slot || ITEMS[id]?.pslot || ITEMS[id]?.egg);
export const item = key => ITEMS[split(key)[0]];
/** of the shop for diamonds, and new with it */
const fresh = i => !!ITEMS[i].cash && !ITEMS[i].bore && !ITEMS[i].flame && i !== 'aurorawing' && !ITEMS[i].edition;
/** what heals out of a bottle, from the weakest to the strongest */
export const CURES = IDS.filter(id => ITEMS[id].cure && ITEMS[id].eat.hp && !ITEMS[id].eat.sp);
/** what came later stands at the end of assets/wear/icons.png, all others in the order of ITEMS */
export const LATE = ['fang', 'tyrant', 'weaver', 'sirocco', 'talon', 'stinger', 'lotus', 'seraph', 'silken', 'requiem', 'paw', 'colossus', 'stripes', 'regal', 'eyes', 'veil', ...IDS.filter(i => ITEMS[i].wing && !ITEMS[i].legend && !ITEMS[i].god && !ITEMS[i].edition && !ITEMS[i].event && !ITEMS[i].boxed && !fresh(i)), ...IDS.filter(i => ITEMS[i].fashion && !ITEMS[i].event && !fresh(i)), ...IDS.filter(i => ITEMS[i].way), ...IDS.filter(i => ITEMS[i].legend)], NEW = [...IDS.filter(i => ITEMS[i].ore || ITEMS[i].boost || ITEMS[i].soul), ...IDS.filter(i => ITEMS[i].gear && !ITEMS[i].god && !ITEMS[i].pact && !ITEMS[i].own && !ITEMS[i].plain && !ITEMS[i].lair), ...IDS.filter(i => ITEMS[i].god && !ITEMS[i].lair), ...IDS.filter(fresh), ...IDS.filter(i => ITEMS[i].pro), ...IDS.filter(i => ITEMS[i].brew && !ITEMS[i].cure), ...IDS.filter(i => ITEMS[i].cure === true), ...IDS.filter(i => ITEMS[i].gear && ITEMS[i].pact), 'oath', ...IDS.filter(i => ITEMS[i].gear && ITEMS[i].own).sort((a, b) => ITEMS[a].lv - ITEMS[b].lv), ...IDS.filter(i => ITEMS[i].spoil), ...IDS.filter(i => ITEMS[i].edition), ...IDS.filter(i => ITEMS[i].boxed), ...IDS.filter(i => ITEMS[i].event), ...IDS.filter(i => ITEMS[i].box && !ITEMS[i].only), 'borer', ...IDS.filter(i => ITEMS[i].cure === 2), 'boxlure', ...IDS.filter(i => ITEMS[i].plain), ...IDS.filter(i => ITEMS[i].lair), 'godflame'], ICONS = [...IDS.filter(i => !LATE.includes(i) && !NEW.includes(i)), ...LATE];
/** its place in assets/wear/icons.png, or, for whatever is in NEW (fresh), in assets/wear/souls.png */
export const recent = key => NEW.includes(split(key)[0]), icon = key => (recent(key) ? NEW : ICONS).indexOf(split(key)[0]);
export const bare = key => { const [id, , p, S] = split(key); return id ? ITEMS[id].name + (p ? ` +${p}` : '') + (S.length ? ` ผลึก${S.length > 1 ? ' ' + S.length : ''}` : '') : ''; };
/** the name with the word that there is a hole in it. Nobody can write that word into anything himself: it comes from the key alone */
export const label = key => bare(key) + (hole(key) === 'open' ? ' [มีรู]' : '');
export const tint = key => GRADES[shade(key)].css;
/** the number of the colour a thing is shown in: its grade; crystals and what is meant for the anvil have none, but some of them are rarer than any grade */
export const shade = key => { const [id, g] = split(key), I = ITEMS[id]; return !I ? 0 : I.soul ? 4 : I.bore || I.flame ? 3 : I.boost ? (I.boost > 0.15 ? 3 : 2) : I.ore ? Math.min(2, ['bronze', 'lunar', 'stellar'].indexOf(id) + (id === 'aegis' ? 2 : 0)) : I.tonic ? I.size : id === 'oath' ? 3 : I.box || g; };
/** a number of a thing with its grade in it, and what its maker adds (ward and the like stay what they are). The bonus attributes, a plus and crystals are the same for everybody's work */
export const gives = (key, k) => { const I = item(key); return I && I[k] ? I[k] * (k === 'ward' || k === 'twin' || k === 'exp' ? 1 : GRADES[grade(key)].k * (1 + bonus(key))) : 0; };

/** the attributes that hats, masks and the like bring along in the better grades (weapons: see ofArm) */
const FOUR = { straw: 'vit luk agi dex', prohat: 'vit luk agi dex', prosuit: 'vit agi luk int', proshoes: 'agi vit luk dex', crown: 'int vit luk str', cap: 'vit int str luk', wolf: 'agi vit str luk', dragon: 'vit str int dex', goggles: 'dex luk int agi', bandit: 'luk agi dex str', shades: 'vit dex luk int', fox: 'int agi dex luk', bone: 'str int dex vit', stripes: 'agi str dex vit', regal: 'vit str int dex', eyes: 'int dex luk vit', veil: 'dex agi luk str',
  grass: 'vit int luk agi', lolly: 'int luk vit dex', rose: 'luk int vit agi', ninja: 'agi dex luk str', fangs: 'luk str agi vit',
  beanie: 'vit luk int agi', snapback: 'agi luk dex str', beret: 'int dex luk vit', propeller: 'agi dex luk int', fedora: 'luk dex int agi', frog: 'vit agi luk int', headset: 'dex int agi luk', bunny: 'agi luk vit dex', floral: 'int vit luk agi', cowboy: 'dex str luk agi', jester: 'luk agi dex int', tophat: 'luk int dex vit', pirate: 'str luk vit dex', astro: 'vit int dex str', kabuto: 'str vit agi dex', pharaoh: 'int dex vit luk', tiara: 'vit int luk dex', chada: 'str vit luk int', devil: 'str luk agi int', nimbus: 'vit int luk dex',
  knightwing: 'str vit agi dex', magewing: 'int dex vit luk', archerwing: 'dex agi luk str', priestwing: 'int vit dex luk', assassinwing: 'agi luk str dex', merchantwing: 'str luk vit dex',
  fairywing: 'int agi luk vit', mechwing: 'vit dex str agi', leafwing: 'agi int vit luk', sakurawing: 'luk agi int vit', clockwing: 'dex int agi luk', frostwing: 'int vit dex agi', oceanwing: 'vit int agi luk', dragonwing: 'str vit agi dex', phoenixwing: 'vit str int agi', angelwing: 'vit int luk agi', fallenwing: 'luk str agi int', aurorawing: 'int dex vit agi', stormwing: 'agi dex str luk', bladewing: 'str agi dex vit', butterflywing: 'agi luk int dex', seraphwing: 'vit int str luk', bonewing: 'str vit luk dex', demonwing: 'str luk agi vit', garudawing: 'agi str vit luk', galaxywing: 'luk str int dex',
  warcrown: 'str vit agi dex', starcrown: 'int dex vit luk', galecrown: 'dex agi luk str', suncrown: 'int vit dex luk', nightcrown: 'agi luk str dex', forgecrown: 'str luk vit dex', godknightwing: 'str vit agi dex', godmagewing: 'int dex vit luk', godarcherwing: 'dex agi luk str', godpriestwing: 'int vit dex luk', godassassinwing: 'agi luk str dex', godmerchantwing: 'str luk vit dex',
  cobra: 'agi luk str dex', owl: 'int dex vit luk', neko: 'luk vit agi int', wyrmling: 'str vit agi luk', turtle: 'vit str int dex', chick: 'int vit luk agi', prismwing: 'int dex agi luk', rosewing: 'luk str agi dex', neonwing: 'agi dex luk int', royalwing: 'str vit luk agi',
  drakewing: 'str agi int vit', solarwing: 'str vit int agi', riverwing: 'int vit agi luk', crystalwing: 'dex luk int agi', wildwing: 'agi vit luk dex', moonhat: 'agi dex luk vit', plumehat: 'agi str luk dex', pioneer: 'vit luk str int', moonwing: 'luk agi int vit', kitsune: 'int agi dex luk', dawnwing: 'vit int luk agi', whiterose: 'luk int vit agi', duskwing: 'str vit int agi', kage: 'agi dex luk str',
  ...HELM_FOUR, helm: 'vit str agi luk', witch: 'int dex luk vit', ranger: 'dex agi luk vit', coif: 'int vit luk dex', hood: 'agi luk str dex', trader: 'luk vit str dex' };
/** the bonus attributes of a key: [[attribute, how much], ...], [] for an ordinary thing and for what is not worn */
export const adds = key => { const [id, g] = split(key), I = ITEMS[id]; return !g || !I.slot ? [] : I.gear ? lines(GEAR[id].four.split(' '), I.lv, g).map(([k, n]) => [k, Math.ceil(n / 2)]) /* there are many places on a body */ : lines(I.slot === 'arm' ? ofArm(I.cls, I.aura) : FOUR[id].split(' '), I.lv, g); };

/** what a class may own: things for everybody, and its own */
export const mine = (t, id) => { const c = item(id).cls; return !c || c === (t.job || 'novice'); };
export const whose = c => c === 'novice' ? 'มือใหม่' : JOBS[c]?.name || '';
/** the weapon of a tier for this traveller, or null */
export const ownArm = (t, tier) => t.job ? JOBS[t.job].arms[tier - 1] || null : null;
/** the weapon of a step (1..5) for the way this traveller goes: the one it has learned most of, else the one its weapon belongs to; null without either */
export const wayFor = t => lead(t) || (t.adv ? suits(item(t.arm)) : 0);
/** which way a weapon serves in the hands of this traveller: that of a God serves whichever its owner goes */
export const serves = (t, key = t.arm) => { const I = item(key); return I?.god ? lead(t) : suits(I); };
export const wayArm = (t, step) => { const W = t.job && t.adv && WAYS[t.job][wayFor(t) - 1]; return W && step >= 1 && step <= STEPS ? armOf(W, step) : null; };

// ---- the bag
export const FULL = 999, RICH = 999999999;
export const give = (t, key, n = 1) => { if (valid(key) && n > 0) t.bag[key] = Math.min(FULL, (t.bag[key] || 0) + Math.floor(n)); return t; };
export const take = (t, key, n = 1) => { if (!(n > 0) || (t.bag[key] || 0) < n) return false; if (!(t.bag[key] -= n)) delete t.bag[key]; return true; };
export const pay = (t, n) => { if (!(n >= 0) || t.gold < n) return false; t.gold -= Math.round(n); return true; };
export const earn = (t, n) => { t.gold = Math.min(RICH, Math.max(0, Math.round(t.gold + n))); return t; };
/** may it be worn in this place: wings fit where the mask is as well, and hats of the fashion house have a place of their own, over the other hat */
export const fits = (key, slot) => { const I = item(key); return !!I && !!slot && (I.fashion ? slot === 'overhat' : I.slot === slot || (!!I.wing && slot === 'mask') || (I.slot === 'ring' && slot === 'ring2')); };
/** One head, one crystal: with a crystal in the hat below, the one in the hat above it sleeps. Is this that place? */
export const mute = (t, slot) => slot === 'overhat' && !!t?.hat && !!t.overhat && souls(t.hat).length > 0;
/** the place where it is worn right now, or '' */
export const wornAt = (t, key) => key && SLOTS.find(s => t[s] === key) || '';
/** the wings on the back: their key, or null */
export const wings = t => [t.mouth, t.mask].find(k => item(k)?.wing) || null;
/** the place it goes to when it is put on. Wings take the place of other wings, else whichever of the two is free */
export const placeFor = (t, key) => { const I = item(key); return !I?.slot ? '' : I.slot === 'ring' ? trinket(t, key) : I.fashion ? 'overhat' : !I.wing ? I.slot : wornAt(t, wings(t)) || (!t.mouth || t.mask ? 'mouth' : 'mask'); };
/** two trinkets, but never two of the same kind: the new one takes the place of its like, else an empty one, else that of the cheaper */
const trinket = (t, key) => ['ring', 'ring2'].find(s => base(t[s]) === base(key)) || (!t.ring ? 'ring' : !t.ring2 ? 'ring2' : price(t.ring2) < price(t.ring) ? 'ring2' : 'ring');
/** puts a key on, whatever is allowed: wings that are in the way step aside when their other place is free */
export function don(t, key) { const s = placeFor(t, key), old = t[s], o = s === 'mouth' ? 'mask' : 'mouth'; t[s] = key; if (old && item(old).wing && !item(key).wing && !t[o]) t[o] = old; return s; }
/** how many of these are neither worn nor promised to a companion */
export const spare = (t, key) => item(key)?.bound ? 0 : (t.bag[key] || 0) - (wornAt(t, key) ? 1 : 0);
/** the wings of legend of a class, or null */
export const legendOf = job => job ? `${job}wing` : null;
/** the things of the rank of God: [hat, weapon, wings] of a class; all the weapons */
export const godsOf = job => job ? [...['hat', 'arm'].map(s => IDS.find(i => ITEMS[i].god && ITEMS[i].cls === job && ITEMS[i].slot === s)), `god${job}wing`] : [];
/** what only one land between the lands has: { land: [the piece, the spoil it is made of] } */
export const SPOILS = Object.fromEntries(IDS.filter(i => ITEMS[i].spoil).map(i => [ITEMS[i].own, [IDS.find(k => ITEMS[k].gear && ITEMS[k].own === ITEMS[i].own), i]]));
export const RELICS = IDS.filter(i => ITEMS[i].god && ITEMS[i].slot === 'arm');
/** every key of an id in the bag, best first */
export const all = (t, id) => Object.keys(t.bag).filter(k => base(k) === id).sort((a, b) => grade(b) - grade(a) || plus(b) - plus(a));
/** is there any, whatever its grade */
export const has = (t, id) => Object.keys(t.bag).some(k => base(k) === id);
/** the same with what lies in the storehouse */
export const owns = (t, id) => has(t, id) || Object.keys(t.store || {}).some(k => base(k) === id);
/** the order of a tidy bag */
export const order = (a, b) => { const [i, g, p, , , n] = split(a), [j, h, q, , , m] = split(b); return IDS.indexOf(i) - IDS.indexOf(j) || h - g || q - p || n - m || (a < b ? -1 : a > b ? 1 : 0); };

// ---- worth
const TAG = [0, 260, 900, 2800, 7200, 18000, 52000, 140000];
/** what it takes a blacksmith to bring something that is worn from +0 to +p: ore and coins for all the blows it needs (the row a of RATE in refine.js), a little less than that. Whatever the fashion
 *  house has can be bought new without end, so a plus on it is worth no more than this: wings for half a million would else be worth three times that after thirty blows */
const sweat = (lv, p) => { let s = 0; for (let i = 0; i < p; i++) s += (500 + (i < 3 ? 0 : (10 + lv * 2.5) * (i - 1))) / [1, 1, 1, 1, 0.6, 0.4, 0.4, 0.2, 0.2, 0.09][i]; return Math.round(s / 1.3); };
/** what a thing is worth among travellers */
export function price(key) { const [id, g, p, S] = split(key); if (!id) return 0; const I = ITEMS[id]; let v = I.worth || 0; if (!g && p && v && I.from.startsWith(SHOP)) return v + Math.min(Math.round(v * 0.1 * p ** 1.35), sweat(I.lv, p)) + S.reduce((s, k) => s + price(soul(k)), 0); if (!v) v = I.slot === 'arm' ? (I.tier ? TAG[I.tier] : 60 + I.atk * 26) : I.slot ? 90 + I.lv * (I.slot === 'hat' ? 34 : I.slot === 'ring' ? 60 : I.gear ? 38 : 28) : PLAIN[id] || 6; return Math.max(1, Math.round(v * GRADES[g].worth * (1 + 0.1 * p ** 1.35))) + S.reduce((s, k) => s + price(soul(k)), 0); }
const PLAIN = { jelly: 4, berry: 9, honey: 14, tusk: 7, claw: 9, shard: 13, ore: 11 };
