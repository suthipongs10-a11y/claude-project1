// The special errands: who gives them, what has to be done step by step, how the traveller is told, and what one gets for it. Rules only.
//
// A traveller's  tales: { id: [step, count] } (step = DONE when it is over)   track: the id that is shown on the screen
// A step: do = talk (to `who`) | slay (n of `kind`) | bring (n of `id`, handed over) | cook (n dishes) | catch (one `kind`)
//   say = the short line on the screen, tip = where and how, land / who / kind = where the mark on the map points to
//   ok = what is said when the step is handed in
// An errand: open, close = what the giver says first and last, wait = meanwhile, young = to somebody whose level is too low, after = what
// to do with the reward. {catch}, {cook}, {map} and {pet} in a text become the key or the button for it (errand.js)
import { ITEMS, item, valid, give, take, join, ownArm } from './wares.js';
import { BEASTS } from './bestiary.js';
import { learnCook } from './food.js';

export const DONE = 99;
const slay = (kind, n, tip) => ({ do: 'slay', kind, n, land: BEASTS[kind].land, say: `ปราบ${BEASTS[kind].name}`, tip }), bring = (id, n, who, land, tip, ok) => ({ do: 'bring', id, n, who, land, say: `นำ${ITEMS[id].name}ไปให้${who}`, tip, ok }), talk = (who, land, say, tip) => ({ do: 'talk', who, land, n: 1, say, tip });
/** xp counts in shares of what the level needs at which it is given; gold in coins; things = [[key or '@tier.grade', how many]] */
export const TALES = {
  kitchen: { name: 'กลิ่นหอมจากครัวป้า', who: 'ป้าขายผัก', land: 'home', lv: 3, kind: 'เรียนทำอาหาร', open: 'อยากกินของอร่อยไหมจ๊ะ หาเนื้อสดมาให้ป้าสักหน่อย แล้วป้าจะสอนทำอาหารให้ ใครก็เรียนได้ ไม่ว่าอาชีพไหน', close: 'หอมไปทั้งลานเลย ทีนี้หนูก็ทำอาหารเป็นแล้ว เจอเตาที่ไหนก็ทำได้ กินก่อนออกไปสู้แล้วจะรู้ว่าดี',
    wait: 'ไม่ต้องรีบนะลูก ระวังตัวด้วย ป้ารออยู่ตรงนี้แหละ', young: 'นอกกำแพงหมูป่าดุมาก หนูฝึกฝีมืออีกนิด แล้วค่อยมาหาป้านะ', after: 'อาหารอยู่ในกระเป๋า กินแล้วได้พลังเพิ่มหลายนาที แต่ละจานให้ผลไม่เหมือนกัน',
    steps: [slay('boar', 5, 'หมูป่าอยู่แถวไร่ทางใต้ของเมือง เห็นมันขุดเท้าเมื่อไรให้หลบออกข้าง'), bring('meat', 2, 'ป้าขายผัก', 'home', 'หมูป่าสองตัวทำเนื้อสดตกราวหนึ่งชิ้น ยังขาดก็ล่าเพิ่มได้', 'เนื้อกำลังสวยเลย ป้าจดสูตรให้แล้ว วัตถุดิบก็แบ่งให้ด้วย ลองไปทำที่เตาใกล้แผงผักดูนะ'), { do: 'cook', n: 1, land: 'home', who: 'เตาทำอาหาร', say: 'ทำอาหารจานแรกที่เตา', tip: 'เดินไปที่เตาใกล้แผงผัก แล้ว{cook} ป้าแบ่งวัตถุดิบไว้ให้แล้ว' }, talk('ป้าขายผัก', 'home', 'เอาไปให้ป้าขายผักดู', 'ป้ายืนอยู่ที่แผงผักข้างลานน้ำพุ')],
    gift: { xp: 0.9, gold: 120, things: [['flour', 4], ['egg', 4], ['honey', 3], ['spice', 2]] } },
  friend: { name: 'เพื่อนตัวแรก', who: 'น้องใบบัว', land: 'home', lv: 4, kind: 'จับคู่หู', open: 'หนูเห็นสไลม์สีรุ้งด้วยแหละ ถ้ามีเยลลี่สีรุ้ง มันจะยอมเป็นเพื่อนกับเรานะ พี่ช่วยหนูหาหน่อยสิ', close: 'ว้าว มันเดินตามพี่จริงด้วย หนูให้โบว์ไปผูกให้มันนะ น่ารักจะตาย',
    wait: 'หนูวิ่งเล่นอยู่แถวนี้แหละ ไม่ไปไหนหรอก', young: 'พี่ไปฝึกอีกนิดก่อนนะ แล้วหนูจะเล่าความลับให้ฟัง', after: 'ใส่โบว์ให้คู่หูได้ในหน้าต่างคู่หู {pet} อัพสกิลและเพิ่มดาวให้มันได้ที่นั่นด้วย',
    steps: [slay('slime', 8, 'สไลม์เด้งอยู่ในทุ่งหน้าประตูเมือง ตัวอ่อนที่สุด ตีได้เรื่อย ๆ'), bring('jelly', 5, 'น้องใบบัว', 'home', 'สไลม์ทำเมือกตกบ่อยมาก เอาไปให้น้องใบบัวทำเยลลี่สีรุ้ง', 'เสร็จแล้ว เยลลี่สีรุ้ง 4 ชิ้น เข้าไปใกล้สไลม์แล้ว{catch} พอวงแหวนหดเท่าวงในก็ปล่อยเลย พลาดก็ลองใหม่ได้นะ'), { do: 'catch', kind: 'slime', n: 1, land: 'home', say: 'จับสไลม์มาเป็นคู่หู', tip: 'เข้าใกล้สไลม์แล้ว{catch} ปล่อยตอนวงแหวนหดเท่าวงใน ตีให้ HP เหลือน้อยก่อนจะจับง่ายขึ้น' }, talk('น้องใบบัว', 'home', 'พาคู่หูไปอวดน้องใบบัว', 'น้องใบบัววิ่งเล่นอยู่รอบลานน้ำพุ')],
    gift: { xp: 0.9, gold: 80, things: [['ribbon.1', 1], ['lslime', 2]] } },
  bandits: { name: 'โจรก๊อบลินปล้นคาราวาน', who: 'ยามเดินตรวจ', land: 'home', lv: 7, kind: 'เควสพิเศษ', open: 'เมื่อคืนก๊อบลินปล้นคาราวานกลางทาง มีอัศวินเงาคุมหลังอยู่ด้วย ใครมีฝีมือช่วยไปจัดการที', close: 'ถนนปลอดภัยแล้ว ของกลางชิ้นนี้ไม่มีเจ้าของ เจ้าเอาไปใช้เถอะ',
    wait: 'พวกมันมากันเป็นกลุ่ม อย่าให้โดนล้อมล่ะ', young: 'งานนี้อันตรายเกินไปสำหรับเจ้า ฝึกมาอีกหน่อยแล้วเราค่อยคุยกัน',
    steps: [slay('goblin', 8, 'ก๊อบลินตั้งค่ายอยู่ทุ่งตะวันตกหน้าเมือง ดูจุดสีเขียวบนแผนที่ได้เลย'), slay('shade', 3, 'อัศวินเงาอยู่ฝั่งแดนผาสายน้ำ {map} แล้วเลือกคริสตัลวาร์ปไปได้ รอให้มันฟันจบแล้วค่อยสวน'), slay('golem', 1, 'โกเลมหลับอยู่ ปราบมอนสเตอร์ไปเรื่อย ๆ แล้วมันจะตื่น เห็นวงแดงให้รีบหลบ'), talk('ยามเดินตรวจ', 'home', 'กลับไปรายงานยามเดินตรวจ', 'เขาเดินตรวจอยู่หน้าประตูเมือง')],
    gift: { xp: 1.1, gold: 400, things: [['bandit.2', 1], ['lboar', 2], ['ore', 8]] } },
  fever: { name: 'ไข้ป่าหมอก', who: 'พรานเฒ่า', land: 'forest', lv: 12, kind: 'เควสพิเศษ', open: 'คนในหมู่บ้านเป็นไข้เพราะสปอร์เห็ดพิษ ข้าต้มยาได้ แต่ป่าลึกตอนนี้ไม่ใช่ที่ของคนแก่แล้ว เจ้าช่วยไปแทนข้าได้ไหม', close: 'ไข้ลดแล้วทุกคน ข้าเก็บของชิ้นนี้ไว้นาน มันเลือกเจ้าแล้วล่ะ',
    wait: 'คนไข้ยังรอได้อีกหน่อย แต่อย่าประมาทป่านี้นะ', young: 'ป่านี้ไม่ใจดีกับมือใหม่ กลับมาตอนแกร่งกว่านี้เถอะ',
    steps: [slay('shroom', 10, 'เห็ดพิษเดินอยู่ทั่วป่าเห็ดพันปี เห็นควันพิษอย่ายืนแช่'), bring('herb', 6, 'พรานเฒ่า', 'forest', 'แมงมุมใยมรณะทำสมุนไพรตก หรือซื้อจากป้าขายผักในเมืองก็ได้', 'กลิ่นนี้แหละสมุนไพรแท้ ข้าจะต้มยาเดี๋ยวนี้ แต่ทางเข้าป่าลึกยังมีตอไม้ขวางอยู่ ช่วยเปิดทางให้ที'), slay('stump', 5, 'ตอไม้เฝ้าป่าช้าแต่ตีหนัก เดินอ้อมหลังแล้วค่อยตี'), slay('treant', 1, 'ผู้เฒ่าแห่งพงไพรอยู่ลานต้นไม้โบราณเหนือน้ำตก รากจะโผล่ตามวงแดง'), talk('พรานเฒ่า', 'forest', 'กลับไปบอกข่าวดีพรานเฒ่า', 'พรานเฒ่าอยู่ที่ค่ายชายป่า ข้างคริสตัลวาร์ป')],
    gift: { xp: 1.2, gold: 1200, things: [['@2.2', 1], ['lshroom', 2], ['core', 2]] } },
  howl: { name: 'เสียงหอนกลางหิมะ', who: 'ผู้ใหญ่บ้าน', land: 'snow', lv: 27, kind: 'เควสพิเศษ', open: 'ฝูงหมาป่าหนีอะไรบางอย่างลงมาจากยอดเขา พื้นสะเทือนทุกคืน ช่วยขึ้นไปดูทีเถอะ', close: 'แมมมอธเงียบไปแล้ว หมาป่าก็กลับขึ้นเขา ทั้งหมู่บ้านเป็นหนี้เจ้า',
    wait: 'เมื่อคืนพื้นสะเทือนอีกแล้ว เด็ก ๆ นอนไม่หลับกันเลย', young: 'บนเขาหนาวและโหดร้าย กลับมาตอนเจ้าแกร่งกว่านี้เถอะ',
    steps: [slay('wolf', 10, 'หมาป่ามาเป็นฝูง ล่อออกมาทีละสองสามตัว'), slay('frost', 6, 'ภูตเหมันต์ลอยและยิงจากไกล เข้าไปให้ถึงตัวเร็ว ๆ'), bring('flake', 6, 'ผู้ใหญ่บ้าน', 'snow', 'ภูตเหมันต์สองตัวทำเกล็ดน้ำแข็งตกราวหนึ่งชิ้น', 'เกล็ดพวกนี้เย็นผิดธรรมชาติ ต้นเหตุต้องอยู่บนยอดเขาแน่ ขึ้นไปดูแมมมอธให้ทีเถอะ'), slay('mammoth', 1, 'แมมมอธศึกอยู่ที่ราบบนยอดเขา ล่อให้มันพุ่งชนผาแล้วมันจะมึน'), talk('ผู้ใหญ่บ้าน', 'snow', 'กลับไปหาผู้ใหญ่บ้าน', 'ผู้ใหญ่บ้านอยู่ที่หมู่บ้านตีนเขา ข้างคริสตัลวาร์ป')],
    gift: { xp: 1.2, gold: 4200, things: [['@3.3', 1], ['lwolf', 2], ['plume.2', 1], ['core', 5]] } },
  embers: { name: 'เปลวไฟที่ไม่ยอมดับ', who: 'ช่างตีเหล็ก', land: 'volcano', lv: 37, kind: 'เควสพิเศษ', open: 'เตาของข้าต้องใช้ไฟจากมังกรถึงจะตีอาวุธชิ้นนี้ได้ ข้าตามหาคนกล้ามาสิบปีแล้ว เจ้าจะลองดูไหม', close: 'ไฟดวงนี้แหละที่ข้ารอมาสิบปี เอาล่ะ เสร็จแล้ว อาวุธชิ้นนี้ตีให้เจ้าคนเดียว',
    wait: 'เตายังร้อนไม่พอ ข้ารอได้ รอมาสิบปีแล้วนี่', young: 'แค่ไอร้อนตรงนี้เจ้าก็แทบยืนไม่ไหวแล้ว ไปฝึกมาอีกหน่อยเถอะ',
    steps: [slay('salamander', 10, 'ซาลาแมนเดอร์พุ่งไฟเป็นแนวตรง หลบออกข้างได้เลย'), bring('chili', 8, 'ช่างตีเหล็ก', 'volcano', 'ซาลาแมนเดอร์และภูตเพลิงทำพริกไฟตก ช่างเอาไปโรยเตา', 'พริกชุดนี้แรงดี เตาลุกขึ้นมาแล้ว เหลือแต่เต่าภูเขาไฟที่นอนขวางทางไปหามังกร'), slay('turtle', 6, 'ตีตอนเต่าโผล่หัวออกมา ตอนหดหัวแทบตีไม่เข้า'), slay('drake', 1, 'มังกรเพลิงอยู่บนบัลลังก์มังกรทางเหนือ กินแกงเผ็ดหรือหวานเย็นก่อนไปจะช่วยได้มาก'), talk('ช่างตีเหล็ก', 'volcano', 'นำไฟกลับไปให้ช่างตีเหล็ก', 'ช่างตีเหล็กอยู่ที่ค่าย ข้างคริสตัลวาร์ป')],
    gift: { xp: 1.2, gold: 9000, things: [['@4.3', 1], ['lsalamander', 2], ['heart.2', 1], ['core', 8]] } },
};
export const TALE = Object.keys(TALES);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const isTale = id => typeof id === 'string' && own(TALES, id);
/** 'far' (too young), 'new' (can be taken), 'on', 'done' */
export const stage = (t, id, lv) => { const q = t.tales[id]; return !q ? (lv >= TALES[id].lv ? 'new' : 'far') : q[0] === DONE ? 'done' : 'on'; };
export const taleStep = (t, id) => TALES[id].steps[t.tales[id]?.[0]] || null;
/** how far the step is: [now, of]. What has to be brought is counted in the bag */
export const count = (t, id) => { const s = taleStep(t, id); return !s ? [0, 0] : [Math.min(s.n, s.do === 'bring' ? t.bag[s.id] || 0 : t.tales[id][1]), s.n]; };
export function accept(t, id, lv) { if (stage(t, id, lv) !== 'new') return false; t.tales[id] = [0, 0]; t.track = id; return true; }
/** gives a running errand up; it can be taken again */
export function drop(t, id) { if (!t.tales[id] || t.tales[id][0] === DONE) return false; delete t.tales[id]; if (t.track === id) t.track = TALE.find(k => t.tales[k] && t.tales[k][0] !== DONE) || null; return true; }
/** what a step leaves in the bag when it is over */
const LEAVES = { kitchen: { 1: t => { learnCook(t); give(t, 'meat', 2); give(t, 'herb', 1); } }, friend: { 1: t => give(t, 'lslime', 4) } };
/** when the lures of the friend errand are used up, the girl makes two new ones out of five jellies, so that nobody gets stuck */
export const REFILL = 5, dry = t => taleStep(t, 'friend')?.do === 'catch' && !t.bag.lslime, refill = t => dry(t) && take(t, 'jelly', REFILL) && !!give(t, 'lslime', 2);
/** something happened: { do: 'slay', kind } | { do: 'talk', who, land } | { do: 'cook' } | { do: 'catch', kind }. Every running errand hears of it.
 *  Returns [{ id, now, of, over: the step is done, end: the errand is ready to be paid }] for those that moved */
export function hear(t, ev) { const out = []; for (const id of TALE) { const q = t.tales[id], s = taleStep(t, id); if (!s) continue; let hit = false;
    if (ev.do === 'slay') hit = s.do === 'slay' && s.kind === ev.kind; else if (ev.do === 'catch') hit = s.do === 'catch' && (!s.kind || s.kind === ev.kind); else if (ev.do === 'cook') hit = s.do === 'cook'; else if (ev.do === 'talk' && s.who === ev.who && (!s.land || s.land === ev.land)) { if (s.do === 'talk') hit = true; else if (s.do === 'bring' && (t.bag[s.id] || 0) >= s.n) { if (!(t.bag[s.id] -= s.n)) delete t.bag[s.id]; q[1] = s.n - 1; hit = true; } }
    if (!hit) continue; q[1]++; const r = { id, step: q[0], now: q[1], of: s.n, over: q[1] >= s.n, end: false }; if (r.over) { LEAVES[id]?.[q[0]]?.(t); q[0]++; q[1] = 0; if (q[0] >= TALES[id].steps.length) { q[0] = DONE; r.end = true; if (t.track === id) t.track = TALE.find(k => t.tales[k] && t.tales[k][0] !== DONE) || null; } } out.push(r); } return out; }
/** the things of a reward for this traveller: [[key, n]]. '@2.3' = the second weapon of your class in the third grade; before you have a class
 *  it is a hat of that grade */
export const giftOf = (t, id) => TALES[id].gift.things.map(([k, n]) => { const m = /^@(\d)\.(\d)$/.exec(k); return m ? [join(ownArm(t, +m[1]) || ['', 'crown', 'cap', 'wolf', 'dragon', 'dragon'][+m[1]], +m[2]), n] : [k, n]; });
/** pays it out: { gold, things, xp }. xp = share of what the next level needs (need = that number) */
export function reward(t, id, need = 0) { const g = TALES[id].gift, things = giftOf(t, id); t.gold += g.gold; for (const [k, n] of things) give(t, k, n); return { gold: g.gold, things, xp: Math.round(need * g.xp) }; }
/** out of a save: t is the clean traveller, q what was stored */
export function keepTales(t, q) { const g = q.tales && typeof q.tales === 'object' ? q.tales : {}; for (const id of TALE) { const v = own(g, id) && Array.isArray(g[id]) ? g[id] : null; if (!v) continue; const s = Math.floor(Number(v[0])); if (s === DONE) t.tales[id] = [DONE, 0]; else if (s >= 0 && s < TALES[id].steps.length) t.tales[id] = [s, Math.min(TALES[id].steps[s].n - 1, Math.max(0, Math.floor(Number(v[1])) || 0))]; } t.track = isTale(q.track) && t.tales[q.track] && t.tales[q.track][0] !== DONE ? q.track : TALE.find(k => t.tales[k] && t.tales[k][0] !== DONE) || null; if (t.tales.kitchen && t.tales.kitchen[0] >= 2) learnCook(t); }
export { valid, item };
