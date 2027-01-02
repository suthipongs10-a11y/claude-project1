// The shop for diamonds: what it has and what that costs. Diamonds are bought with real money and are kept by the server alone (server/cash.mjs); a page only asks.
// Rules only; the window is treasury.js.
//
// What is sold here helps a little and never decides: no level, no refinement, no ore, no soul crystal, nothing of the Gods. The ticket for boring a hole
// (bore in refine.js) opens a way to a crystal, no more: the best box has it as well, and the thing and the crystal still have to be found. So it is with the fire for the hat of a boss (hallow): the hat, another piece of that dress and the ore cannot be bought here. Whoever hunts has better wings from the
// great bosses than anybody can buy here. All of it belongs to who bought it (bound): nothing out of this shop may ever be sold, swapped or given on, so nothing
// that lies about in the game as well is in a pack (test/premium.mjs, server/test_care.mjs).
import { ITEMS, base } from './wares.js';
import { MORE } from './cast.js';
import { PAID } from './jobs.js';

/** heaps of the window: [id, name, what is said about them] */
export const SHELVES = [['set', 'ชุดสวย', 'ปีกกับของที่ใส่บนหน้าสีเข้ากัน ซื้อทั้งชุดถูกกว่าซื้อแยก'], ['tonic', 'บัฟ', 'ใช้จากกระเป๋าเมื่อไรก็ได้ เวลาเดินเฉพาะตอนอยู่ในเกม'], ['hat', 'หมวก', 'ใส่ได้ทุกอาชีพ แต่ละใบมีความสามารถของตัวเอง'], ['wing', 'ปีก', 'มีขายที่นี่ที่เดียว มอนสเตอร์ไม่ทำตก'], ['mask', 'หน้ากาก', 'หน้ากากและของที่ปาก มีขายที่นี่ที่เดียว มอนสเตอร์ไม่ทำตก'], ['bore', 'งานช่าง', 'ตั๋วเจาะรูให้ของที่ไม่มีรู และไฟหลอมหมวกบอสเป็นขั้นเทวะ ใช้ที่ช่างตีเหล็กในเมืองธารศิลา'], ['care', 'บริการ', 'เปลี่ยนโฉม เปลี่ยนชื่อ เพิ่มช่องตัวละครและหน้าสกิล']];
/** can diamonds be bought with money already? Not while the game is being tried out, and the window says so. The cards and codes of the team work all the same */
export const SELLING = false;
/** what everybody with an account may take once while the game is being tried out, so that the shop can be tried as well: n diamonds, from that moment on (midnight in Bangkok). The owner can begin sooner or stop it (server/cash.mjs). They and all that was bought with them go when the trial ends, and the window says so */
export const TRIAL = { n: 1000, from: Date.parse('2027-01-05T00:00:00+07:00') };
/** the grade in which hats, wings and masks are sold */
export const FINE = 3;
const one = (shelf, id, price) => ({ id, shelf, price, once: true, items: [[`${id}.${FINE}`, 1]] }), some = (id, name, price, items, was) => ({ id, shelf: 'tonic', name, price, items, ...(was ? { was } : {}) });
/** a pair of wings and what goes on the face with it, for less than both cost by themselves */
const pair = (id, name, ids, price) => ({ id, shelf: 'set', name, price, was: 580, once: true, items: ids.map(i => [`${i}.${FINE}`, 1]) });
/** what is said when there is no more to buy of something that is sold only so often */
export const FULL = { seat: 'มีช่องตัวละครครบแล้ว', page: 'มีหน้าสกิลครบแล้ว' };
/** not a thing but something that is done for him (server/cash.mjs, care): items stays empty. most = so often, and never again */
const care = (id, name, price, o) => ({ id, shelf: 'care', name, price, items: [], care: true, ...o });
export const GOODS = [
  pair('moonset', 'ชุดซากุระจันทรา', ['moonwing', 'kitsune'], 490), pair('dawnset', 'ชุดเทวทูตรุ่งอรุณ', ['dawnwing', 'whiterose'], 490), pair('duskset', 'ชุดเซราฟรัตติกาล', ['duskwing', 'kage'], 490),
  /* for whoever has only begun: once for an account, and never again (sole) */ { ...some('starter', 'แพ็กเริ่มต้น', 39, [['tomea', 3], ['clovera', 2]], 75), sole: true },
  some('tomea', '', 15, [['tomea', 1]]), some('tomeb', '', 25, [['tomeb', 1]]), some('tomec', '', 65, [['tomec', 1]]), some('clovera', '', 15, [['clovera', 1]]), some('cloverb', '', 25, [['cloverb', 1]]), some('cloverc', '', 65, [['cloverc', 1]]),
  some('weekend', 'ชุดนักล่าวันหยุด', 240, [['tomec', 2], ['cloverc', 2]], 260), some('month', 'ชุดนักล่าประจำเดือน', 1090, [['tomec', 10], ['cloverc', 10]], 1300),
  ...['cobra', 'owl', 'neko', 'wyrmling', 'turtle', 'chick'].map(id => one('hat', id, 290)), ...['drakewing', 'solarwing', 'moonwing', 'dawnwing', 'duskwing'].map(id => one('wing', id, 390)), ...['kitsune', 'whiterose', 'kage'].map(id => one('mask', id, 190)), ...[['prismwing', 390], ['rosewing', 390], ['neonwing', 390], ['royalwing', 390], ['aurorawing', 320]].map(([id, c]) => one('wing', id, c)),
  { ...some('borer', '', 79, [['borer', 1]]), shelf: 'bore' }, { ...some('borers', 'ตั๋วเจาะรู 5 ใบ', 350, [['borer', 5]], 395), shelf: 'bore' },
  { ...some('godflame', '', 129, [['godflame', 1]]), shelf: 'bore' }, { ...some('godflames', 'ไฟหลอมเทวะ 3 ดวง', 349, [['godflame', 3]], 387), shelf: 'bore' },
  care('hair', 'เปลี่ยนทรงผมและสีผม', 59), care('name', 'เปลี่ยนชื่อตัวละคร', 99), care('seat', 'ช่องตัวละครเพิ่ม 1 ช่อง', 149, { most: MORE }), care('page', 'หน้าสกิลเพิ่ม 1 หน้า', 99, { most: PAID }), /* paid in the window of the guild (server/deal.mjs); the first change is free */ care('crest', 'เปลี่ยนตรากิลด์', 59)];
export const good = id => GOODS.find(q => q.id === id) || null;
/** the thing whose picture and name stand for it */
export const face = q => q.items[0]?.[0] || null, titleOf = q => q.name || ITEMS[base(face(q))].name;
const holds = (t, id) => [t.bag, t.store || {}].some(o => Object.keys(o).some(k => base(k) === id));
/** the things in it, without their grade: what his account remembers of a purchase */
export const parts = q => q.items.map(e => base(e[0]));
/** has he this already, worn, in the bag or in the store? have = what his account remembers: a pack that is sold once, and as many slots as there can be, are gone when they were bought */
export const owned = (t, q, have = []) => q.sole ? have.includes(q.id) : q.most ? have.filter(i => i === q.id).length >= q.most : !!q.once && parts(q).every(id => holds(t, id));
/** a set of which he has, or once bought, only a part: he would pay twice for that, so it is not sold to him; what is missing is sold by itself */
export const torn = (t, q, have = []) => { const L = q.once ? parts(q) : []; return L.length > 1 && !L.every(id => holds(t, id)) && (L.some(id => holds(t, id)) || L.some(id => have.includes(id)) && !L.every(id => have.includes(id))); };
/** what he pays: once bought, it comes back for nothing if he has it no more (he has begun anew) */
export const costOf = (q, have = []) => q.once && parts(q).every(id => have.includes(id)) ? 0 : q.price;
/** so much of what can be bought again and again goes into one purchase */
export const MANY = 20, upTo = q => q.once || q.sole || q.care ? 1 : MANY;
