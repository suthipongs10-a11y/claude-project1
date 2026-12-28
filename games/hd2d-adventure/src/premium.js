// The shop for diamonds: what it has and what that costs. Diamonds are bought with real money and are kept by the server alone (server/cash.mjs); a page only asks.
// Rules only; the window is treasury.js.
//
// What is sold here helps a little and never decides: no level, no refinement, no ore, no soul crystal, nothing of the Gods. Whoever hunts has better wings from the
// great bosses than anybody can buy here. All of it belongs to who bought it (bound).
import { ITEMS, base } from './wares.js';

/** heaps of the window: [id, name, what is said about them] */
export const SHELVES = [['tonic', 'บัฟ', 'ใช้จากกระเป๋าเมื่อไรก็ได้ เวลาเดินเฉพาะตอนอยู่ในเกม'], ['hat', 'หมวก', 'ใส่ได้ทุกอาชีพ แต่ละใบมีความสามารถของตัวเอง'], ['wing', 'ปีก', 'มีขายที่นี่ที่เดียว มอนสเตอร์ไม่ทำตก']];
/** the grade in which hats and wings are sold */
export const FINE = 3;
const one = (shelf, id, price) => ({ id, shelf, price, once: true, items: [[`${id}.${FINE}`, 1]] }), some = (id, name, price, items, was) => ({ id, shelf: 'tonic', name, price, items, ...(was ? { was } : {}) });
export const GOODS = [
  some('tomea', '', 15, [['tomea', 1]]), some('tomeb', '', 25, [['tomeb', 1]]), some('tomec', '', 65, [['tomec', 1]]), some('clovera', '', 15, [['clovera', 1]]), some('cloverb', '', 25, [['cloverb', 1]]), some('cloverc', '', 65, [['cloverc', 1]]),
  some('weekend', 'ชุดนักล่าวันหยุด', 240, [['tomec', 2], ['cloverc', 2]], 260), some('month', 'ชุดนักล่าประจำเดือน', 1090, [['tomec', 10], ['cloverc', 10]], 1300),
  ...['cobra', 'owl', 'neko', 'wyrmling', 'turtle', 'chick'].map(id => one('hat', id, 290)), ...[['prismwing', 390], ['rosewing', 390], ['neonwing', 390], ['royalwing', 390], ['aurorawing', 320]].map(([id, c]) => one('wing', id, c))];
export const good = id => GOODS.find(q => q.id === id) || null;
/** the thing whose picture and name stand for it */
export const face = q => q.items[0][0], titleOf = q => q.name || ITEMS[base(face(q))].name;
/** has he one of these already, worn, in the bag or in the store? */
export const owned = (t, q) => !!q.once && [t.bag, t.store || {}].some(o => Object.keys(o).some(k => base(k) === q.id));
/** what he pays: once bought, it comes back for nothing if he has it no more (he has begun anew) */
export const costOf = (q, have = []) => q.once && have.includes(q.id) ? 0 : q.price;
/** so much of what can be bought again and again goes into one purchase */
export const MANY = 20;
