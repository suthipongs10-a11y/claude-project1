// Coins and things that change hands: the shops, a merchant's own stall, and a swap between two travellers. Rules only.
//
// Of a traveller t it uses  bag, gold, stall: null | { open, land, at: [x, z, heading], list: [[key, how many, price of one]], till: coins
//   waiting to be picked up, sold: [[key, how many, coins]] the last few, when: the time (ms) it was last looked after }
import { ITEMS, IDS, GRADES, FULL, RICH, SLOTS, valid, item, base, join, graded, give, spare, price, label } from './wares.js';
import { JOBS, JOB, TOP } from './jobs.js';
import { BEASTS, rollGrade } from './bestiary.js';
import { DISH, DISHES } from './food.js';
import { PET, PETS, lure, egg } from './pets.js';
import { mark, tellOf } from './ledger.js';

// ---- shops. They never sell what tames a creature
export const SHOPS = {
  'ป้าขายผัก': { name: 'แผงผักของป้า', say: 'ของสดทุกเช้าจ้ะ ซื้อไปทำกับข้าวได้เลย', goods: ['flour', 'egg', 'spice', 'herb', 'berry', 'honey'] },
  'พ่อค้าคาราวาน': { name: 'คาราวานกลางทะเลทราย', say: 'ของหายากจากทุกทิศ ดูก่อนได้ ไม่ซื้อไม่ว่า', goods: ['spice', 'flour', 'egg', 'chili', 'fungus', 'honey', 'lamp', 'ribbon', 'bell', 'straw', 'coatfire', 'coatwater', 'coatwind', 'coatearth', 'coatholy'] },
  'ลุงชื่น': { name: 'คอกสัตว์ของลุงชื่น', say: 'ตะเกียงฟักไข่อยู่ทางนี้ วางไข่ใต้แสงอุ่น ๆ แล้วพาออกไปเดินเล่นด้วยกันนะ', goods: ['lamp', 'berry', 'honey', 'ribbon', 'bell'] },
  'ช่างเสื้อแพรพลอย': { name: 'ห้องเสื้อแพรพลอย', say: 'เข้ามาลองได้ทุกชิ้นเลยค่ะ ชอบตัวไหนค่อยซื้อ', goods: IDS.filter(id => ITEMS[id].from.startsWith('ห้องเสื้อ')).sort((a, b) => !!ITEMS[b].wing - !!ITEMS[a].wing) },
  'ช่างตีเหล็ก': { name: 'โรงตีเหล็ก', say: 'อาวุธพื้น ๆ กับแร่ มีให้ ของดีกว่านี้ต้องไปล่าเอง', goods: ['bronze', 'lunar', 'ore', '@1', 'wrap', 'tunic', 'buckler', 'sandals', 'coatfire', 'coatwater', 'coatwind', 'coatearth'] },
};
export const goodsOf = (t, who) => (SHOPS[who]?.goods || []).map(id => id[0] === '@' ? (t.job ? JOBS[t.job].arms[+id[1] - 1] : null) : id).filter(Boolean);
/** what a shop asks for one */
export const ask = id => Math.max(1, Math.round(price(id) * 1.3));
/** what a shop pays for one; gold = stats(t).gold: somebody with a head for business gets more */
export const bid = (key, gold = 0) => Math.max(1, Math.floor(price(key) * Math.min(0.75, 0.4 * (1 + gold))));
export function buy(t, who, id, n = 1) { n = Math.floor(n); const c = ask(id) * n; if (!(n > 0) || !goodsOf(t, who).includes(id) || t.gold < c || (t.bag[id] || 0) + n > FULL) return 0; t.gold -= c; give(t, id, n); mark(t, 'buy'); return c; }
export function sell(t, key, n = 1, gold = 0) { n = Math.floor(n); if (!(n > 0) || !valid(key) || spare(t, key) < n) return 0; const c = bid(key, gold) * n; if (!(t.bag[key] -= n)) delete t.bag[key]; t.gold = Math.min(RICH, t.gold + c); mark(t, 'sell'); return c; }

// ---- the stall of a merchant
export const canStall = t => t.job === 'merchant', PLACES = t => t.adv ? 8 : 6, AWAY = 4 * 3600;
/** seconds until somebody buys one lot, when it is offered at `ask1` and is worth `worth`; gold = stats(t).gold */
export const patience = (ask1, worth, gold = 0) => (22 + 2.2 * Math.sqrt(worth)) * Math.exp(2.4 * (Math.max(0.3, ask1 / worth) - 1)) / (1 + gold);
/** what the fashion house has new for less, nobody buys at a stall: else a merchant could live on carrying it from there to here */
const HOUSE = new Set(SHOPS['ช่างเสื้อแพรพลอย'].goods); export const dear = (key, cost) => HOUSE.has(key) && cost >= ask(key);
/** cheap things go by the handful */
export const lot = worth => Math.min(10, Math.max(1, Math.floor(50 / worth)));
export function openStall(t, land, at, when = 0) { if (!canStall(t)) return false; t.stall ||= { open: false, land, at, list: [], till: 0, sold: [], when }; Object.assign(t.stall, { open: true, land, at, when }); return true; }
/** puts something out; what is on the stall is not in the bag */
export function offer(t, key, n, cost) { const s = t.stall; n = Math.floor(n); cost = Math.round(cost); if (!s || !(n > 0) || !(cost > 0) || cost > RICH || !valid(key) || spare(t, key) < n) return false; const o = s.list.find(q => q[0] === key); if (o ? o[1] + n > FULL : s.list.length >= PLACES(t)) return false; if (!(t.bag[key] -= n)) delete t.bag[key]; if (o) { o[1] += n; o[2] = cost; } else s.list.push([key, n, cost]); mark(t, 'shelf'); return true; }
export function recall(t, i) { const o = t.stall?.list[i]; if (!o) return false; const room = FULL - (t.bag[o[0]] || 0), n = Math.min(room, o[1]); if (n < 1) return false; give(t, o[0], n); if (!(o[1] -= n)) t.stall.list.splice(i, 1); mark(t, 'back'); return true; }
/** time goes by at the stall: [[key, n, coins], ...] of what was sold. dt in seconds; the nearer the price is to what a thing is worth, the sooner it goes */
export function serve(t, dt, gold = 0, rnd = Math.random) { const s = t.stall, out = []; if (!s?.open || !(dt > 0)) return out; for (const o of s.list) { const w = price(o[0]), x = dear(o[0], o[2]) ? 0 : dt / patience(o[2], w, gold), k = Math.floor(x) + (rnd() < x % 1 ? 1 : 0), n = Math.min(o[1], k * lot(w)); if (n) { o[1] -= n; const c = n * o[2]; s.till = Math.min(RICH, s.till + c); s.sold.unshift([o[0], n, c]); out.push([o[0], n, c]); } } s.sold.length = Math.min(s.sold.length, 8); s.list = s.list.filter(o => o[1] > 0); for (const [k, n, c] of out) tellOf(t, { why: 'sold', lost: { [k]: n }, gold: c }); return out; }
/** what was sold while nobody was here: at half the pace, and for four hours at most */
export const catchUp = (t, now, gold = 0, rnd = Math.random) => { const s = t.stall; if (!s) return []; const dt = Math.min(AWAY, Math.max(0, (now - s.when) / 1000)) / 2; s.when = now; return dt > 5 ? serve(t, dt, gold, rnd) : []; };
export const collect = t => { const n = t.stall?.till || 0; if (n) { t.gold = Math.min(RICH, t.gold + n); t.stall.till = 0; mark(t, 'till'); } return n; };
/** packs up: everything goes back into the bag and the coins into the purse. false = the bag is too full for some of it, and that stays */
export function closeStall(t) { const s = t.stall; if (!s) return true; for (let i = s.list.length; i--;) recall(t, i); collect(t); if (s.list.length) return false; t.stall = null; return true; }
const whole = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0));
/** out of a save: t is the clean traveller, q what was stored */
export function keepStall(t, q) { const s = q.stall; if (!s || typeof s !== 'object') return; const list = []; for (const o of (Array.isArray(s.list) ? s.list : []).slice(0, 8)) if (Array.isArray(o) && valid(o[0]) && whole(o[1], 0, FULL) && whole(o[2], 0, RICH) && !list.some(p => p[0] === o[0])) list.push([o[0], whole(o[1], 1, FULL), whole(o[2], 1, RICH)]);
  if (!canStall(t)) { for (const o of list) give(t, o[0], o[1]); t.gold = Math.min(RICH, t.gold + whole(s.till, 0, RICH)); return; }
  const at = Array.isArray(s.at) && s.at.length === 3 && s.at.every(Number.isFinite) ? s.at.map(Number) : null; t.stall = { open: s.open === true && !!at, land: typeof s.land === 'string' ? s.land.slice(0, 20) : 'home', at: at || [0, 0, 0], list, till: whole(s.till, 0, RICH), sold: [], when: Number.isFinite(s.when) ? s.when : 0 }; }

// ---- a swap. An offer is { gold, items: { key: how many } }
export const none = () => ({ gold: 0, items: {} }), WIDE = 8;
/** an offer that came from somewhere else, cleaned; null if there is no sense in it */
export function fitOffer(q) { if (!q || typeof q !== 'object') return null; const o = none(); o.gold = whole(q.gold, 0, RICH); const g = q.items && typeof q.items === 'object' ? q.items : {}; for (const k of Object.keys(g).slice(0, WIDE)) if (valid(k) && !item(k).bound) { const n = whole(g[k], 0, FULL); if (n) o.items[k] = n; } return o; }
/** has this traveller got all of it to give */
export const covers = (t, o) => t.gold >= o.gold && Object.entries(o.items).every(([k, n]) => n > 0 && spare(t, k) >= n);
/** is there room for it */
export const fitsIn = (t, o, out = none()) => t.gold - out.gold + o.gold <= RICH && Object.entries(o.items).every(([k, n]) => (t.bag[k] || 0) - (out.items[k] || 0) + n <= FULL);
/** gives `out` away and takes `got`, all or nothing. who = the name of the other one */
export function swap(t, out, got, who = '') { if (!covers(t, out) || !fitsIn(t, got, out)) return false; t.gold += got.gold - out.gold; for (const [k, n] of Object.entries(out.items)) if (!(t.bag[k] -= n)) delete t.bag[k]; for (const [k, n] of Object.entries(got.items)) give(t, k, n); mark(t, 'swap', who); return true; }
export const worth = (o, k = () => 1) => o.gold + Object.entries(o.items).reduce((s, [key, n]) => s + price(key) * n * k(key), 0);
/** the same on both sides, whoever writes it down: for two people to compare that they agreed to the same thing */
export const seal = o => `${o.gold}|${Object.keys(o.items).sort().map(k => `${k}*${o.items[k]}`).join(',')}`;

// ---- travellers one meets in town. They are made up by the game, not people
const WHO = ['ภูผา', 'ใบชา', 'น้ำค้าง', 'ขุนเขา', 'ดาวเรือง', 'สายหมอก', 'ตะวัน', 'พิรุณ', 'กล้วยไม้', 'ศิลา'], pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
/** somebody with things to swap, about as far as you are */
export function visitor(lv, rnd = Math.random) {
  const job = pick(JOB, rnd), v = { name: pick(WHO, rnd), sex: rnd() < 0.5 ? 'f' : 'm', job, lv: Math.min(TOP, Math.max(10, lv + Math.floor(rnd() * 9) - 3)), gold: Math.round((60 + lv * 45) * (0.6 + rnd() * 1.6)), bag: {}, likes: [] }, near = IDS.filter(id => graded(id) && !ITEMS[id].egg && !ITEMS[id].wing && ITEMS[id].cls !== 'novice' && !ITEMS[id].adv && ITEMS[id].lv <= lv + 6 && ITEMS[id].lv >= Math.min(lv - 22, 10)), goods = IDS.filter(id => { const I = ITEMS[id]; return I.stuff || I.raw || (I.eat && !I.dish) || (I.part && lv > 15); }), pets = PET.filter(k => PETS[k].lv <= lv + 4);
  for (let i = 0; i < 3; i++) { const id = pick(near, rnd); if (id) give(v, join(id, rollGrade(lv, true, 1, rnd))); } for (let i = 0; i < 3; i++) give(v, pick(goods, rnd), 2 + Math.floor(rnd() * 9)); if (rnd() < 0.5) give(v, pick(DISH.filter(d => DISHES[d].lv <= 3), rnd), 1 + Math.floor(rnd() * 2)); if (pets.length && rnd() < 0.3) give(v, lure(pick(pets, rnd))); if (pets.length && rnd() < 0.4) give(v, join(egg(pick(pets, rnd)), rollGrade(lv, true, 1, rnd)));
  while (v.likes.length < 3) { const id = pick(goods, rnd); if (!v.bag[id] && !v.likes.includes(id)) v.likes.push(id); } return v; }
/** what the other one thinks: { ok, r: how good it is for them, say }. mine = what you give, theirs = what you want */
export function judge(v, mine, theirs) { const dear = k => v.likes.includes(base(k)) ? 1.4 : item(k).slot && item(k).cls === v.job ? 1.15 : 0.85, a = worth(mine, dear), b = worth(theirs, k => 1.05 * Math.max(1, dear(k))) /* what they like is not handed back for less than they gave */; if (!a && !b) return { ok: false, r: 0, say: 'อยากแลกอะไรดี เลือกดูได้เลย' }; if (!b) return { ok: true, r: 9, say: 'ให้เราเหรอ ใจดีจัง ขอบคุณนะ' }; const r = a / b; return { ok: r >= 1, r, say: !a ? 'ของเราไม่ได้แจกนะ ขออะไรแลกหน่อยสิ' : r >= 1.4 ? 'ตกลงเลย คุ้มมาก' : r >= 1 ? 'แบบนี้โอเค ตกลงแลกกัน' : r >= 0.8 ? 'เกือบได้แล้ว ขอเพิ่มอีกนิด' : r >= 0.45 ? 'ยังน้อยไปหน่อยนะ' : 'ไม่ไหวหรอก ของเราแพงกว่านั้นเยอะ' }; }
export { label, GRADES, BEASTS, SLOTS };
