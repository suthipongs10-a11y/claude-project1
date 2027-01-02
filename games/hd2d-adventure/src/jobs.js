// The three stages of a traveller's life and what may be learned in each: novice, a class from level 10, its greater form from
// level 50. Numbers and words only, like items.js, so that a server can run the same file one day and have the last word.
//
// Of a traveller t it uses  job: null | 'knight' | ...   adv: is it the greater form   sk: { skill: rank }   keys: the skills on the six buttons
// The greater form also learns the skills of its ways, see ways.js: they stand in the same tree as x11 ... x56.
import { priceAt } from './bout.js';
import { WAYS, ENDS, DEEP, isWay, wayNo, partNo, ids, branch, vals } from './ways.js';

export const FIRST = 10, SECOND = 50, TOP = 120;   // the level for a class, for its greater form, and the last one there is
/** at these levels a light goes round whoever got that far, see aura.js */
export const LEGEND = 100;
// ---- experience, after the Ragnarok Online of old (before its renewal). ROAD: what each of its 98 steps from level 1 to 99 asks for, as
// https://irowiki.org/classic/Base_EXP_Chart lists it. PAY: [its level, what an ordinary creature of that level gives], drawn smoothly through the
// middle of its creatures (https://ratemyserver.net, monsters by base experience). Our 119 steps are laid over its 98, first on first and last on last
export const ROAD = [9, 16, 25, 36, 77, 112, 153, 200, 253, 320, 385, 490, 585, 700, 830, 970, 1120, 1260, 1420, 1620, 1860, 1990, 2240, 2504, 2950, 3426, 3934, 4474, 6889, 7995, 9174, 10425, 11748, 13967, 15775, 17678, 19677, 21773, 30543, 34212, 38065, 42102, 46323, 53026, 58419, 64041, 69892, 75973, 102468, 115254, 128692, 142784, 157528, 178184, 196300, 215198, 234879, 255341, 330188, 365914, 403224, 442116, 482590, 536948, 585191, 635278, 687211, 740988, 925400, 1473746, 1594058, 1718928, 1848355, 1982340, 2230113, 2386162, 2547417, 2713878, 3206160, 3681024, 4022472, 4377024, 4744680, 5125440, 5767272, 6204000, 6655464, 7121664, 7602600, 9738720, 11649960, 13643520, 18339300, 23836800, 35658000, 48687000, 58135000, 99999998];
export const PAY = [[1, 2.5], [5, 9], [10, 32], [15, 85], [20, 165], [25, 290], [30, 500], [40, 1250], [50, 2400], [60, 4000], [70, 7000], [80, 12000], [90, 18000], [98, 25000]];
/** hunting never tires on auto, so the bars are longer than they were there, and more so with every twenty levels: whoever starts late is soon near the others.
 *  From LEGEND on, every bar asks for as much as the whole road from level 1 to there did (and for more by as much as creatures pay more, so that each takes equally long) */
export const RATES = [1, 2, 4, 7, 10], rate = lv => RATES[Math.min(RATES.length - 1, Math.floor((Math.max(1, lv) - 1) / 20))];
const there = lv => 1 + (Math.max(1, lv) - 1) * (ROAD.length - 1) / (TOP - 2), mix = (a, b, k) => a * (b / a) ** k;
/** hunting here goes several times as fast as it did there (15 to 25 creatures a minute on auto). Up to level 20 that is welcome; from there to 40 creatures come down bit by bit to a half of what they gave there */
const thin = lv => 1 + Math.max(0, Math.min(1, (lv - 20) / 20));
/** what an ordinary creature of a level gives */
export const pay = lv => { const l = there(lv); let i = 1; while (i < PAY.length - 1 && PAY[i][0] < l) i++; const [a, x] = PAY[i - 1], [b, y] = PAY[i]; return mix(x, y, (l - a) / (b - a)) / thin(lv); };
/** what foes are worth is measured with this: fifteen ordinary ones. The five classes to try out climb by it */
export const toil = lv => pay(lv) * 15;
const LAID = Array.from({ length: TOP }, (_, i) => { const l = Math.min(there(i + 1), ROAD.length), n = Math.floor(l) - 1; return Math.round(mix(ROAD[n], ROAD[Math.min(n + 1, ROAD.length - 1)], l - 1 - n)); });
const BARS = LAID.map((n, i) => n * rate(i + 1));
/** all the bars from level 1 up to LEGEND together */
export const WAY = BARS.slice(0, LEGEND - 1).reduce((a, n) => a + n, 0);
for (let l = LEGEND; l <= TOP; l++) BARS[l - 1] = Math.round(WAY * pay(l) / pay(LEGEND));
/** the bar of a level */
export const climb = lv => BARS[Math.max(1, Math.min(TOP, Math.floor(lv))) - 1];
/** the measure of before. Companions still learn by it: their own road did not change */
export const work = lv => 90 + lv * 70;
/** the bar of a save. One of before was filled against another width: whoever plays keeps the share he had, nobody loses any of it. No `bar` in it: the first width, 2: the second, 3: the table of Ragnarok as it stands */
const wide = l => l <= 20 ? 0.45 + 0.8 * ((l - 1) / 19) ** 1.3 : 1.25 * (1 + 12 * ((l - 20) / 100) ** 1.5);
export const BAR = 4, was = (lv, bar) => bar === 3 ? LAID[lv - 1] : Math.round(work(lv) * (bar === 2 ? wide(lv) : 1.25 * (1 + 4 * (Math.max(0, lv - 60) / 60) ** 1.3)));
export const filled = q => { const lv = Math.max(1, Math.min(TOP, Math.floor(+q?.l?.[0]) || 1)), e = Math.max(0, +q?.l?.[1] || 0); return q?.bar === BAR || (q?.bar === 3 && !q.t) ? e : q?.t ? Math.min(0.999, e / was(lv, q.bar)) * climb(lv) : Math.min(0.999, e / work(lv)) * toil(lv); };
/** whoever has no class yet and has only just set out hits softly, and is as strong as ever when the class is near */
export const GREEN = 0.6, green = (lv, job) => job ? 1 : GREEN + (1 - GREEN) * Math.max(0, Math.min(1, (lv - 1) / (FIRST - 1)));
/** power of a skill by its rank: at five it is what the trainers show, at ten nearly a third more. A little less waiting, too */
export const might = r => r ? 0.7 + 0.06 * r : 0, haste = r => 1.1 - 0.02 * r;

// a skill: name, up (its name in the greater form), lv (needed to learn it), max, say (what it does), hit (share of the attack
// power) x times, plus (what the greater form adds), heal / guard. A passive has per: what one rank gives, in the terms of stats()
const act = (name, up, lv, say, hit, times, plus, o = {}) => ({ name, up, lv, max: 10, say, hit, times, plus, ...o });
const pas = (name, say, per, lv = FIRST) => ({ name, say, per, lv, max: 5, passive: true }), late = (name, say, per) => ({ ...pas(name, say, per, SECOND), adv: true });
const fury = name => late(name, 'เกจท่าไม้ตายเต็มเร็วขึ้น', { gauge: 0.08 }), wake = name => late(name, 'พลังที่ตื่นหลังใช้ท่าไม้ตายอยู่นานขึ้น', { wake: 1.2 });

export const NOVICE = { id: 'novice', name: 'นักผจญภัยมือใหม่', skills: {
  s1: { name: 'เตะหมุน', lv: 2, max: 3, say: 'หมุนตัวเตะกวาดศัตรูรอบตัว', hit: 1.9, times: 1 },
  s2: { name: 'ปาหิน', lv: 2, max: 3, say: 'ปาหินใส่ศัตรูที่อยู่ไกล โดนแล้วเซ', hit: 1.7, times: 1 },
  s3: { name: 'ปฐมพยาบาล', lv: 2, max: 3, say: 'คุกเข่าทำแผล ฟื้น HP ให้ตัวเอง', heal: 2 } } };

export const JOBS = {
  knight: { id: 'knight', name: 'นักดาบ', up: 'จอมอัศวิน', god: 'เทพสงคราม', teacher: 'ครูนักดาบ', css: '#8fdcff', hat: 'helm', arms: ['iron', 'axe', 'ice', 'flame', 'sun', 'fang', 'tyrant'], hearts: 1, line: 'อึดที่สุด เลือดเยอะ กันดาเมจได้มาก ยืนรับแทนเพื่อนได้นาน ดาเมจกลาง ๆ', tool: 'ดาบ', skills: {
    s1: act('จันทร์เสี้ยว', 'จันทร์คู่', 10, 'ฟันคลื่นดาบพุ่งไปข้างหน้า ทะลุศัตรูทุกตัว', 2, 1, 'คลื่นดาบสองสาย', { more: { hit: 1.5, times: 2 } }),
    s2: act('วงวายุ', 'มหาวงวายุ', 12, 'หมุนดาบรอบตัว ดูดศัตรูเข้ามาแล้วระเบิดออก', 0.55, 6, 'ปล่อยคลื่นดาบหกทิศตอนจบ', { end: 1.8 }),
    s3: act('หอกแสง', 'ฝนหอกแสง', 15, 'เรียกหอกแสงตกใส่พื้นที่ตรงหน้า', 1, 11, 'หอกเพิ่มเป็น 18 เล่ม', { more: { times: 18 } }),
    ult: act('ดาบสวรรค์', 'ไตรดาบสวรรค์', 20, 'ดาบยักษ์ตกจากฟ้าใส่ทั้งลาน', 9, 1, 'ดาบสามเล่มตกต่อกัน'),
    p1: pas('ชำนาญดาบ', 'ดาเมจทุกอย่างแรงขึ้น', { might: 0.02 }), p2: pas('ผิวเหล็ก', 'รับดาเมจน้อยลง', { def: 0.025 }), a1: fury('ใจนักรบ'), a2: wake('เกียรติอัศวิน') } },
  mage: { id: 'mage', name: 'นักเวทย์', up: 'มหาจอมเวท', god: 'เทพมหาเวท', teacher: 'ครูนักเวทย์', css: '#ff8b3d', hat: 'witch', arms: ['oak', 'staff', 'rime', 'ember', 'star', 'weaver', 'sirocco'], hearts: 0, sp: 20, line: 'ตีแรงและตีหมู่เก่งที่สุด ทำให้ศัตรูหนืดได้ แต่เลือดน้อย กันได้น้อย และแทบหลบไม่ได้', tool: 'ไม้เท้า', skills: {
    s1: act('อุกกาบาต', 'อุกกาบาตแฝด', 10, 'เรียกหินธาตุตกใส่เป้าหมาย ระเบิดเป็นวง', 3.1, 1, 'ตกเพิ่มอีกสองลูก'),
    s2: act('วงเวทสะท้าน', 'วงเวทสะท้านฟ้า', 12, 'คลื่นเวทสามชั้นผลักศัตรูที่เข้ามาใกล้ ใครโดนจะหนืด ทั้งเดินและออกท่าช้าลง', 0.8, 2, 'มีคลื่นชั้นที่สี่ กว้างกว่าเดิม', { end: 1.6, grow: { t: [2.5, 5] }, tell: v => `ช้าลง ${Math.round(v.t * 10) / 10} วินาที` }),
    s3: act('พายุธาตุ', 'มหาพายุธาตุ', 15, 'พายุธาตุผ่าลงในวงเวทต่อเนื่อง', 0.85, 14, 'ผ่าเพิ่มเป็น 21 ครั้ง', { more: { times: 21 } }),
    ult: act('มหาเวทดาราถล่ม', 'จักรวาลถล่ม', 20, 'ดาวตกสามธาตุถล่มทั้งลาน', 1.9, 11, 'ดาวตกเพิ่มเป็น 17 ลูก', { end: 5, more: { times: 17 } }),
    p1: pas('ชำนาญเวท', 'ดาเมจทุกอย่างแรงขึ้น', { might: 0.02 }), p2: pas('สมาธิ', 'SP สูงสุดเพิ่มและฟื้นเร็วขึ้น', { sp: 10, regen: 0.08 }), a1: fury('ญาณมนตรา'), a2: wake('ร่างดารา') } },
  archer: { id: 'archer', name: 'นักธนู', up: 'จ้าวธนูวายุ', god: 'เทพศรนภา', teacher: 'ครูนักธนู', css: '#7df0b0', hat: 'ranger', arms: ['bow', 'vine', 'hail', 'blaze', 'storm', 'talon', 'stinger'], hearts: 0, line: 'ยิงไวและแรงจากระยะไกล เท้าไว หลบได้บ่อย แต่เลือดน้อย โดนตีทีเดียวก็หนัก', tool: 'ธนู', skills: {
    s1: act('ศรทะลวง', 'ศรพญาอินทรี', 10, 'ง้างยิงศรใหญ่ ทะลุศัตรูทุกตัวในแนว', 3.1, 1, 'ยิงศรเล็กประกบอีกสองดอก'),
    s2: act('ตีลังกายิงกระจาย', 'ตีลังกาพายุศร', 12, 'ตีลังกาถอยหลบแล้วยิงศรเป็นพัด', 0.85, 7, 'ศรเพิ่มเป็น 11 ดอก', { more: { times: 11 } }),
    s3: act('ห่าฝนธนู', 'มหาฝนธนู', 15, 'ยิงขึ้นฟ้า ให้ธนูตกใส่พื้นที่เป้าหมาย', 0.52, 24, 'ธนูเพิ่มเป็น 36 ดอก', { more: { times: 36 } }),
    ult: act('วิหคพายุ', 'ฝูงวิหคพายุ', 20, 'ศรกลายเป็นนกยักษ์พุ่งชนแล้วระเบิด', 5.6, 1, 'นกอีกสองตัวบินตาม'),
    p1: pas('ตาเหยี่ยว', 'โอกาสติดคริติคอลสูงขึ้น', { crit: 0.02 }), p2: pas('มือไว', 'โจมตีเร็วขึ้น', { haste: 0.015 }), a1: fury('ลมใต้ปีก'), a2: wake('จิตวิหค') } },
  priest: { id: 'priest', name: 'นักบวช', up: 'นักบุญแห่งแสง', god: 'เทพแห่งแสง', teacher: 'ครูนักบวช', css: '#ffd76a', hat: 'coif', arms: ['rod', 'bloom', 'aurora', 'lantern', 'dawn', 'lotus', 'seraph'], hearts: 0.5, sp: 10, line: 'กลาง ๆ ทุกด้าน เด่นที่ฟื้น HP และกางโล่ให้ทั้งทีม ปาร์ตี้ล้มบอสต้องมี', tool: 'คทา', skills: {
    s1: act('แสงชำระ', 'แสงชำระสามสาย', 10, 'เสาแสงไล่ลงเป็นแนวยาวตรงหน้า', 0.95, 8, 'แตกเป็นสามแนว'),
    s2: act('วงพรศักดิ์สิทธิ์', 'วงพรสวรรค์', 12, 'กางวงแสง ฟื้น HP ทีมทุกจังหวะ', 0.6, 4, 'วงกว้างขึ้นและฟื้นเพิ่มอีกสองจังหวะ', { heal: 4, more: { heal: 6, times: 6 } }),
    s3: act('โล่แสงเทพ', 'โล่เทวทูต', 15, 'ผลักศัตรูออก แล้วกางโล่กันดาเมจให้ทีม', 1.5, 1, 'โล่กันได้เพิ่มอีกหนึ่งครั้ง', { guard: 2, more: { guard: 3 } }),
    ult: act('ปีกแห่งรุ่งอรุณ', 'ปีกเทวทูตหกปีก', 20, 'กางปีกแสง ฟื้น HP ทีมเต็มแล้วพิพากษาทั้งลาน', 1.35, 16, 'เสาแสงเพิ่มเป็น 24 ต้น', { end: 5.5, more: { times: 24 } }),
    p1: pas('ศรัทธา', 'ฟื้น HP ได้มากขึ้น และดาเมจแรงขึ้นเล็กน้อย', { heal: 0.08, might: 0.01 }), p2: pas('พรคุ้มครอง', 'รับดาเมจน้อยลง', { def: 0.02 }), a1: fury('เสียงสวรรค์'), a2: wake('แสงนิรันดร์') } },
  assassin: { id: 'assassin', name: 'นักฆ่า', up: 'จ้าวเงา', god: 'เทพรัตติกาล', teacher: 'ครูนักฆ่า', css: '#ee84e4', hat: 'hood', arms: ['knife', 'thorn', 'icicle', 'magma', 'eclipse', 'silken', 'requiem'], hearts: 0, line: 'ตีเป้าเดียวแรงที่สุด คริติคอลแรง หลบเก่งที่สุด แต่ตัวบาง โดนเข้าจริงคือสาหัส', tool: 'มีดคู่', skills: {
    s1: act('ก้าวเงา', 'ก้าวเงาสังหาร', 10, 'วาร์ปไปหลังศัตรู แทงติดคริติคอลแน่นอน', 2.1, 1, 'แทงซ้ำอีกครั้ง'),
    s2: act('วงมีดสังหาร', 'พายุมีดสังหาร', 12, 'หมุนตัวฟันแล้วซัดมีดออกรอบทิศ', 1.05, 12, 'มีดเพิ่มเป็น 18 เล่ม', { more: { times: 18 } }),
    s3: act('แยกเงา', 'กองทัพเงา', 15, 'ร่างเงารุมแทงเป้าหมายต่อเนื่อง', 0.62, 12, 'เงาแทงเพิ่มเป็น 19 ครั้ง', { end: 1.8, more: { times: 19 } }),
    ult: act('ราตรีสังหาร', 'ราตรีนิรันดร์', 20, 'หายตัวไล่ฟันศัตรูทั้งลาน', 0.85, 15, 'ฟันเพิ่มเป็น 22 ครั้ง', { end: 6.4, more: { times: 22 } }),
    p1: pas('จุดตาย', 'คริติคอลแรงขึ้นและติดง่ายขึ้น', { cdmg: 0.08, crit: 0.01 }), p2: pas('เท้าไว', 'โจมตีเร็วขึ้น', { haste: 0.015 }), a1: fury('สัญชาตญาณนักล่า'), a2: wake('ม่านราตรี') } },
  merchant: { id: 'merchant', name: 'พ่อค้า', up: 'แบล็กสมิธ', god: 'เทพค้อนสวรรค์', teacher: 'ครูพ่อค้า', css: '#f2b066', hat: 'trader', arms: ['mallet', 'maul', 'glacier', 'anvil', 'titan', 'paw', 'colossus'], hearts: 0.5, line: 'เก่งรอบตัวแบบไม่เด่นด้านไหน ปลุกใจตัวเองให้แรง ไว และอึดขึ้นได้ ตั้งร้านขายของได้ พอเป็นแบล็กสมิธก็สร้างอาวุธและอุปกรณ์เองได้', perk: 'วางขายได้สูงสุด 12 ที่ รับซื้อของได้ 6 อย่าง ค่าวางขายในตลาดกลาง 1% หักตอนขายได้ 2% และจ่ายค่าตีบวกครึ่งเดียว', tool: 'ค้อน', skills: {
    s1: act('ทุบสะเทือน', 'ทุบแผ่นดินแยก', 10, 'ฟาดค้อนลงพื้น คลื่นดินพุ่งไปข้างหน้า ศัตรูเซ', 2.3, 1, 'คลื่นดินแยกเป็นสามแนว'),
    s2: act('เหรียญกระจาย', 'ห่าเหรียญทอง', 12, 'ซัดเหรียญทองเป็นพัดใส่ศัตรูตรงหน้า แล้วฮึดสู้ ตีแรงขึ้น ไวขึ้น และอึดขึ้นครู่หนึ่ง', 0.62, 9, 'เหรียญเพิ่มเป็น 15 เหรียญ', { more: { times: 15 }, grow: { might: [0.03, 0.15], haste: [0.03, 0.12], def: [0.03, 0.1], t: [15, 15] }, tell: v => `ฮึดสู้ ตีแรงขึ้น ${pc(v.might)} ตีเร็วขึ้น ${pc(v.haste)} รับดาเมจ -${pc(v.def)} นาน ${v.t} วินาที` }),
    s3: act('รถเข็นพุ่งชน', 'รถเข็นมหากาฬ', 15, 'เข็นรถสินค้าพุ่งชนทะลุศัตรูทั้งแนว แล้วของในรถระเบิด', 0.9, 4, 'ระเบิดซ้ำอีกสามจุดตามทาง', { end: 2.4 }),
    ult: act('ค้อนทลายฟ้า', 'ค้อนเทพทลายฟ้า', 20, 'ค้อนยักษ์ตกจากฟ้าทุบทั้งลาน', 9, 1, 'ค้อนยักษ์ทุบซ้ำอีกสองครั้ง'),
    p1: { ...pas('หัวการค้า', 'ขายของได้ราคาดีขึ้น วางของในร้านได้มากขึ้น และของตกบ่อยขึ้นเล็กน้อย', { gold: 0.05, luck: 0.02 }), shelf: 1 /* places in his shop for every rank (trade.js, PLACES) */ }, p2: pas('ร่างแกร่ง', 'HP มากขึ้นและรับดาเมจน้อยลง', { hearts: 0.2, def: 0.015 }), a1: late('มือช่างเทพ', 'สร้างของสำเร็จง่ายขึ้น และได้เกรดสูงบ่อยขึ้น', { craft: 0.08 }), a2: wake('แรงค้อนสวรรค์') } },
};
/** the arts of those who go on after 60: the same for every class, fifteen ranks each */
const art = (name, say, per, lv) => ({ ...pas(name, say, per, lv), max: 15, adv: true });
for (const j in JOBS) Object.assign(JOBS[j].skills, {
  m1: art('พลังเหนือขีดจำกัด', 'ดาเมจทุกอย่างแรงขึ้นอีกขั้น', { might: 0.012 }, 60), m2: art('กายาเพชร', 'HP มากขึ้นและรับดาเมจน้อยลง', { hearts: 0.12, def: 0.004 }, 70),
  m3: art('ธารพลังไม่สิ้นสุด', 'SP มากขึ้นและฟื้นเร็วขึ้น', { sp: 6, regen: 0.03 }, 80), m4: art('ประกายปลิดชีพ', 'คริติคอลติดบ่อยและแรงขึ้น', { crit: 0.005, cdmg: 0.02 }, 90) }, branch(j));
export const JOB = Object.keys(JOBS), ACTIVE = ['s1', 's2', 's3', 'ult'];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const isJob = j => typeof j === 'string' && has(JOBS, j);

/** the tree this traveller learns from */
export const tree = t => (t.job ? JOBS[t.job] : NOVICE).skills;
/** the rank of God: the greater form at the very last level. A traveller's own book says so (t.god, set once by godly() in items.js); of somebody else his card tells form and level */
export const isGod = t => !!t?.job && !!t.adv && (t.god === true || t.lv >= TOP);
/** what the rank gives by itself, on top of everything learned and worn */
export const WISE = new Set(['mage', 'priest']), RISE_SP = [15, 40], GOD_SP = [80, 200]; /* who lives from the mind gets the second one */
export const GOD = { hearts: 12, might: 0.6, crit: 0.05, cdmg: 0.3, def: 0.05 };
export const title = t => !t.job ? NOVICE.name : isGod(t) ? JOBS[t.job].god : t.adv ? JOBS[t.job].up : JOBS[t.job].name;
export const nameOf = (t, n) => { const s = tree(t)[n]; return t.adv && s.up || s.name; };
export const rank = (t, n) => t.sk[n] || 0;
export const spent = t => Object.values(t.sk).reduce((a, b) => a + b, 0);
/** novices get a point for every level up to ten. A class has its own purse: its first skill, GIFT points to begin with, and one for
 *  every level after the tenth, also when it was chosen later */
export const GIFT = 3;
export const purse = (t, lv) => t.job ? Math.max(0, Math.min(lv, TOP) - FIRST + 1) + GIFT + (t.adv ? GIFT : 0) : Math.max(0, Math.min(lv, FIRST) - 1);
export const points = (t, lv) => Math.max(0, purse(t, lv) - spent(t));
/** the level that rank r of a skill asks for */
export const lvOf = (s, r) => s.lv + (s.top ? ENDS * (r - 1) : 0);
/** the points in a way: all of them, or without its last skill */
export const inWay = (t, b) => ids(b).reduce((s, n) => s + rank(t, n), 0), under = (t, b) => ids(b).slice(0, 5).reduce((s, n) => s + rank(t, n), 0);
/** what else a skill of a way asks for before it may have rank r: [{ say, ok }, ...] */
export function wants(t, n, r = rank(t, n) + 1) { const s = tree(t)[n]; if (!s?.way) return []; const o = s.need.map(([q, k]) => ({ say: `${nameOf(t, q)} ระดับ ${k}`, ok: rank(t, q) >= k })); if (s.top) { o.push({ say: `ใช้แต้มในสายนี้ ${DEEP} แต้ม`, ok: under(t, s.way) >= DEEP }); const x = Object.keys(t.sk).find(q => q !== n && tree(t)[q]?.top && rank(t, q)); if (x) o.push({ say: 'สกิลสุดยอดเลือกได้สายเดียว', ok: false }); } return o; }
/** why this cannot be learned any further now, in words; '' = it can */
export function bar(t, n, lv) { const s = tree(t)[n], r = rank(t, n); if (!s) return 'ไม่มีสกิลนี้'; if (r >= s.max) return 'เต็มแล้ว'; if (s.adv && !t.adv) return 'ต้องเลื่อนขั้นก่อน'; if (lv < lvOf(s, r + 1)) return `ต้องเลเวล ${lvOf(s, r + 1)}`; const w = wants(t, n).find(q => !q.ok); if (w) return s.top && /สายเดียว/.test(w.say) ? w.say : `ต้องมี ${w.say}`.replace('ต้องมี ใช้', 'ต้องใช้'); return points(t, lv) > 0 ? '' : 'แต้มไม่พอ'; }
export function learn(t, n, lv) { if (bar(t, n, lv)) return false; t.sk[n] = rank(t, n) + 1; if (t.sk[n] === 1) seat(t, n); return true; }

// ---- the six buttons. What is on them is up to the traveller; a class begins with its first four skills
export const KEYS = 6, usualKeys = () => [...ACTIVE, null, null];
/** can this be put on a button: a skill one does, not one that is always at work */
export const castable = (t, n) => typeof n === 'string' && has(tree(t), n) && !tree(t)[n].passive;
/** a skill that is new takes the first empty button */
export function seat(t, n) { if (!t.keys || !castable(t, n)) return; const L = pagesOf(t); if (L.some(k => k.includes(n))) return; for (const k of L) { let i = k.indexOf(null); if (i < 0) i = k.findIndex(q => !rank(t, q)); /* a button of something he does not know is free, too */ if (i >= 0) { k[i] = n; return; } } }
/** puts a skill on button i (null = leaves it empty). If it is on another one, the two change places */
export function setKey(t, i, n) { if (!(i >= 0 && i < KEYS) || (n !== null && (!castable(t, n) || (isWay(n) && !rank(t, n))))) return false; const j = n === null ? -1 : t.keys.indexOf(n); if (j >= 0) t.keys[j] = t.keys[i]; t.keys[i] = n; return true; }
/** the buttons as somebody would lay them who knows the way: its blows and its blessing first, then what the class brought along */
export function layKeys(t) { const b = lead(t), L = b ? laid(t, t.leaf ? pagesOf(t).slice(1) : []) : []; if (L.some(Boolean)) t.keys = L; }
/** the same as a list. On another page than the first comes first what lies on none of the others: that is what the page is for */
const laid = (t, others) => { const b = lead(t), on = n => others.some(k => k.includes(n)), L = [...(b ? [2, 3, 4, 5, 6].map(i => `x${b}${i}`) : []), 'ult', 's3', 's1', 's2'].filter(n => rank(t, n)), S = [...L.filter(n => !on(n)), ...L.filter(on)]; return Array.from({ length: KEYS }, (_, i) => S[i] || null); };

// ---- the pages: whoever has the greater form lays the six buttons several times and turns from one to the other, also in the middle of a fight. The open page is
// t.keys itself, so nobody else has to know that there are others: t.leaf says which one it is (nothing = the first), t.leaves holds the others, each at its
// number. t.wide = how many more the account has bought (premium.js); only the server says so, and it writes it anew whenever he comes (server/hero.mjs)
export const PAGES = 4, FREE = 2, PAID = PAGES - FREE;
export const pages = t => t.adv && t.job ? FREE + Math.min(PAID, t.wide || 0) : 1;
/** the pages that there are: the open one first */
const pagesOf = t => [t.keys, ...(t.leaves || []).filter(Boolean)];
/** opens page i. One that was never opened lays itself */
export function turnPage(t, i) { const at = t.leaf || 0; if (!Number.isInteger(i) || i < 0 || i >= pages(t) || i === at) return false; flip(t, i); return true; }
function flip(t, i) { const at = t.leaf || 0, L = Array.from({ length: PAGES }, (_, j) => j === at ? t.keys : t.leaves?.[j] || null); let k = L[i]; if (!k) { k = laid(t, L.filter(Boolean)); if (!k.some(Boolean)) k = usualKeys(); } L[i] = null; t.keys = k; t.leaves = L; t.leaf = i; }
/** so many pages were bought. Who stands on one that is no longer his goes back to the first; what lay on it is kept */
export function widen(t, n) { n = Math.max(0, Math.min(PAID, Math.floor(n) || 0)); if (n) t.wide = n; else delete t.wide; if ((t.leaf || 0) >= pages(t)) flip(t, 0); }
/** out of a save: nothing twice, nothing that is not known */
export function keepKeys(t, q) { t.keys = Array.isArray(q) ? kept(t, q) : usualKeys(); if (!t.keys.some(Boolean)) t.keys = usualKeys(); }
const kept = (t, q) => { const seen = new Set(); return Array.from({ length: KEYS }, (_, i) => { const n = q[i]; if (!castable(t, n) || (isWay(n) && !rank(t, n)) || seen.has(n)) return null; seen.add(n); return n; }); };
/** the same for the other pages. A save from before there were any has none, and its buttons are the first page */
export function keepPages(t, leaf, L) { delete t.leaf; delete t.leaves; if (!t.adv || !t.job) return; const at = Number.isInteger(leaf) && leaf > 0 && leaf < PAGES ? leaf : 0, K = Array.from({ length: PAGES }, (_, i) => { if (i === at || !Array.isArray(L?.[i])) return null; const k = kept(t, L[i]); return k.some(Boolean) ? k : null; }); if (at) t.leaf = at; if (at || K.some(Boolean)) t.leaves = K; }

// ---- the ways
/** the way with the most points in it: 1..5, 0 = none yet */
export function lead(t) { let b = 0, m = 0; if (t.job && t.adv) WAYS[t.job].forEach((_, i) => { const n = inWay(t, i + 1); if (n > m) { m = n; b = i + 1; } }); return b; }
/** takes out of a save what could not have been learned like this */
export function keepWays(t, lv) { const T = tree(t); for (let again = true; again;) { again = false; for (const n of Object.keys(t.sk)) { const s = T[n]; if (!s?.way) continue; let r = t.sk[n]; while (r && lv < lvOf(s, r)) r--; if (r && wants(t, n, r).some(q => !q.ok)) r = 0; if (r !== t.sk[n]) { again = true; if (r) t.sk[n] = r; else delete t.sk[n]; } } } }
/** all points back; the first skill of a class stays, or there would be nothing to fight with */
export function forget(t) { t.sk = t.job ? { s1: 1 } : {}; if (t.keys) { /* the first page is the open one again, and the others lay themselves anew when they are opened */ if (t.leaf) flip(t, 0); delete t.leaf; delete t.leaves; t.keys = t.keys.map(n => isWay(n) ? null : n); for (const n of ACTIVE) seat(t, n); } }
/** spends everything there is in a sensible order: first what the next stage asks for, then one way (the one that was begun, or b, or the first), then the rest */
export function spread(t, lv, b = 0) { const W = t.job && t.adv ? lead(t) || b || 1 : 0, T = tree(t), order = Object.keys(T).filter(k => !T[k].way || T[k].way === W); let n = 0; const go = cap => { for (let on = true; on;) { on = false; for (const k of order.slice().sort((a, b) => rank(t, a) / T[a].max - rank(t, b) / T[b].max)) if (rank(t, k) < Math.min(cap(k), T[k].max) && learn(t, k, lv)) { n++; on = true; break; } } }; go(k => T[k].way ? 0 : ACTIVE.includes(k) ? NEED.rank : 1); if (W) { go(k => T[k].way ? 99 : rank(t, k)); go(k => T[k].way || T[k].lv >= 60 || T[k].passive ? 99 : rank(t, k)); } go(() => 99); return n; }

/** what must be done before the greater form */
export const NEED = { rank: 5, spent: 35 };
export const steps = (t, lv) => { const T = JOBS[t.job].skills; return [{ say: `เลเวล ${SECOND}`, now: Math.min(lv, SECOND), of: SECOND }, ...ACTIVE.map(n => ({ say: `${T[n].name} ระดับ ${NEED.rank}`, now: Math.min(rank(t, n), NEED.rank), of: NEED.rank })), { say: `ใช้แต้มสกิลรวม ${NEED.spent} แต้ม`, now: Math.min(spent(t), NEED.spent), of: NEED.spent }].map(s => ({ ...s, ok: s.now >= s.of })); };
export const ready = (t, lv) => !!t.job && !t.adv && steps(t, lv).every(s => s.ok);

/** what class, form and passive skills give, in the terms of stats() */
export function perks(t) { const o = {}, add = (q, k = 1) => { for (const n in q) o[n] = (o[n] || 0) + q[n] * k; }; if (!t.job) return o; const J = JOBS[t.job]; add({ hearts: J.hearts, sp: J.sp || 0 }); const wise = +WISE.has(t.job); if (t.adv) add({ hearts: 1.5, sp: RISE_SP[wise], might: 0.15 }); if (t.adv && t.god) add({ ...GOD, sp: GOD_SP[wise] }); for (const n in J.skills) { const s = J.skills[n]; if (s.per && rank(t, n)) add(s.per, rank(t, n)); } return o; }
export { isWay, wayNo, partNo };

const pc = v => `${Math.round(v * 100)}%`, one = v => String(Math.round(v * 10) / 10);
const GIVES = { again: v => `ตีซ้ำ ${one(v * 100)}%`, reach: v => `ยิงไกลขึ้น ${one(v * 100)}%`, speed: v => `เดินเร็วขึ้น ${one(v * 100)}%`, cdr: v => `สกิลรอสั้นลง ${one(v * 100)}%`, gold: v => `ขายได้ราคาดีขึ้น ${pc(v)}`, luck: v => `ของตกบ่อยขึ้น ${pc(v)}`, hearts: v => `HP +${one(v * 20)}%`, craft: v => `ฝีมือช่าง +${pc(v)}`, might: v => `ดาเมจ +${one(v * 100)}%`, def: v => `รับดาเมจ -${one(v * 100)}%`, crit: v => `โอกาสคริติคอล +${one(v * 100)}%`, cdmg: v => `คริติคอลแรง +${pc(v)}`, haste: v => `ตีเร็วขึ้น ${one(v * 100)}%`, sp: v => `SP +${v}`, regen: v => `SP ฟื้นเร็ว +${pc(v)}`, heal: v => `ฟื้น HP +${pc(v)}`, gauge: v => `เกจเร็วขึ้น ${pc(v)}`, wake: v => `นานขึ้น ${one(v)} วินาที` };
/** the numbers of a skill at a rank, in words. cd and sp come from the class table; cut = what is left of the waiting for this traveller, heal = how much stronger it heals, edge = how much stronger its way is, save = what crystals make of its price */
export function numbers(t, n, r, K, cut = 1, heal = 0, edge = 1, save = 1) { const own = tree(t)[n], s = t.adv && own.more ? { ...own, ...own.more } : own; if (!r) return ''; if (s.deep) { const say = q => Object.keys(q || {}).map(k => GIVES[k](q[k] * r)).join(' '), tool = WAYS[t.job][s.way - 1].tool; return [`ท่าของสายนี้แรงขึ้น ${one(s.deep * r * 100)}%`, say(s.per), s.held && `ถือ${tool} ${say(s.held)}`].filter(Boolean).join(' '); } if (s.per) return Object.keys(s.per).map(k => GIVES[k](s.per[k] * r)).join(' ') + (s.shelf ? ` วางขายเพิ่ม ${s.shelf * r} ที่` : ''); const m = might(t.job ? r : 2 + r) /* a novice's three ranks are worth four, five and six */ * edge, o = [];
  if (s.hit) o.push(`ดาเมจ ${pc(s.hit * m)}${s.times > 1 ? ` x ${s.times}` : ''}${s.end ? ` และ ${pc(s.end * m)}` : ''}`); if (s.heal) o.push(`ฟื้น HP ${pc(s.heal * m / edge * (1 + heal) / 5)}`); if (s.tell) o.push(s.tell(vals(s, r))); if (s.guard) o.push(`โล่กันได้ ${s.guard + (r >= 8 ? 1 : 0)} ครั้ง`); if (K?.cd) o.push(`รอ ${one(K.cd * haste(t.job ? r : 2 + r) * cut)} วินาที`); if (K?.sp) o.push(`SP ${t.job ? Math.round(priceAt(K.sp, r, s.max) * save) : K.sp}`); return o.join(' '); }
