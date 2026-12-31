// Coins and things that change hands: the shops, a merchant's own stall, and a swap between two travellers. Rules only.
//
// Of a traveller t it uses  bag, gold, stall: null | { open, land, at: [x, z, heading], list: [[key, how many, price of one]], till: coins
//   waiting to be picked up, sold: [[key, how many, coins, the player who bought it]] the last few, when: the time (ms) it was last looked after,
//   rug: 1 = no stall of wood, but goods on a cloth before somebody who sits there himself,
//   want: [[key, how many more, what he pays for one], ...] what a merchant buys from other players; there is none = no such field }   vend: 1 = has learned to keep a shop   sign: what stands on it
import { keepCargo } from './cargo.js';
import { ITEMS, IDS, GRADES, FULL, RICH, SLOTS, valid, item, base, grade, plus, souls, split, join, hole, shut, graded, give, spare, price, prized, label } from './wares.js';
import { JOBS, JOB, TOP } from './jobs.js';
import { BEASTS, rollGrade } from './bestiary.js';
import { DISH, DISHES } from './food.js';
import { PET, PETS, lure, egg } from './pets.js';
import { mark, tellOf } from './ledger.js';
import { Fair, TAG, THING, feeOf } from './clan.js';

// ---- the storehouse: one for each traveller, the same at every keeper. What is in it is not in the bag: neither sold, nor used up, nor carried
export const ROOM = 120 /* kinds that the bag takes from the ground */, STORE = 500 /* kinds in the storehouse */, kinds = o => Object.keys(o).length;
/** puts away what is not worn; the number that went */
export function stash(t, key, n = 1) { n = Math.min(Math.floor(n), spare(t, key), FULL - (t.store[key] || 0)); if (!(n > 0) || !valid(key) || (!(key in t.store) && kinds(t.store) >= STORE)) return 0; if (!(t.bag[key] -= n)) delete t.bag[key]; t.store[key] = (t.store[key] || 0) + n; mark(t, 'stash'); return n; }
export function fetchBack(t, key, n = 1) { n = Math.min(Math.floor(n), t.store[key] || 0, FULL - (t.bag[key] || 0)); if (!(n > 0)) return 0; if (!(t.store[key] -= n)) delete t.store[key]; give(t, key, n); mark(t, 'fetch'); return n; }
/** something was picked up. A bag that is full of other things sends it home at once: nothing is ever left lying. true = it went into the storehouse */
export function pocket(t, key, n = 1) { const full = !(key in t.bag) && kinds(t.bag) >= ROOM && (key in t.store || kinds(t.store) < STORE) && !item(key)?.bound; if (!full) { give(t, key, n); return false; } t.store[key] = Math.min(FULL, (t.store[key] || 0) + Math.floor(n)); tellOf(t, { why: 'home', got: { [key]: Math.floor(n) } }); return true; }

// ---- shops. They never sell what tames a creature
export const SHOPS = {
  'ป้าขายผัก': { name: 'แผงผักของป้า', say: 'ของสดทุกเช้าจ้ะ ซื้อไปทำกับข้าวได้เลย', goods: ['berry', 'cureleaf', 'cureroot', 'curebloom', 'flour', 'egg', 'spice', 'herb', 'flask'] },
  'พ่อค้าคาราวาน': { name: 'คาราวานกลางทะเลทราย', say: 'ของหายากจากทุกทิศ ดูก่อนได้ ไม่ซื้อไม่ว่า', goods: ['cureleaf', 'cureroot', 'curebloom', 'spice', 'flour', 'egg', 'chili', 'fungus', 'flask', 'lamp', 'ribbon', 'bell', 'straw', 'coatfire', 'coatwater', 'coatwind', 'coatearth', 'coatholy'] },
  'ลุงชื่น': { name: 'คอกสัตว์ของลุงชื่น', say: 'ตะเกียงฟักไข่อยู่ทางนี้ วางไข่ใต้แสงอุ่น ๆ แล้วพาออกไปเดินเล่นด้วยกันนะ', goods: ['lamp', 'berry', 'ribbon', 'bell'] },
  'ช่างเสื้อแพรพลอย': { name: 'ห้องเสื้อแพรพลอย', say: 'เข้ามาลองได้ทุกชิ้นเลยค่ะ ชอบตัวไหนค่อยซื้อ', goods: IDS.filter(id => ITEMS[id].from.includes('ห้องเสื้อ')) },
  /* the lady who teaches how to keep a shop: hers looks and works like that of a player (shops.js) */ 'เจ๊ทองใบ': { name: 'แผงของเจ๊ทองใบ', basket: true, say: 'หยิบใส่ตะกร้าได้เลยจ้ะ ครบแล้วค่อยกดซื้อทีเดียว', goods: ['berry', 'cureleaf', 'flask', 'herb', 'flour', 'spice', 'lamp', 'ribbon', 'straw'] },
  'ช่างตีเหล็ก': { name: 'โรงตีเหล็ก', say: 'อาวุธพื้น ๆ กับแร่ มีให้ ของดีกว่านี้ต้องไปล่าเอง', goods: ['bronze', 'lunar', 'ore', '@1', 'wrap', 'tunic', 'buckler', 'sandals', 'coatfire', 'coatwater', 'coatwind', 'coatearth'] },
  /* at the end: pages name a shop by its number. In the camps of the lands between: what one needs to go on */ 'พ่อค้าเร่': { name: 'เกวียนพ่อค้าเร่', say: 'เก็บเลเวลอยู่ใช่ไหม ยากับขวดเปล่ามีให้ ของที่เก็บมาก็รับซื้อ', goods: ['cureleaf', 'cureroot', 'curebloom', 'flask', 'herb', 'berry', 'coatfire', 'coatwater', 'coatwind', 'coatearth'] },
};
export const goodsOf = (t, who) => (SHOPS[who]?.goods || []).map(id => id[0] === '@' ? (t.job ? JOBS[t.job].arms[+id[1] - 1] : null) : id).filter(Boolean).map(shut) /* what one can buy without end has no hole */;
/** what somebody means who names a thing of that shop only by its id, as pages from before there were two kinds do */
export const wareOf = (t, who, k) => goodsOf(t, who).find(g => g === k || base(g) === k) || null;
/** what a shop asks for one */
export const ask = id => Math.max(1, Math.round(price(id) * 1.3));
/** what a shop pays for one; gold = stats(t).gold: somebody with a head for business gets more */
export const bid = (key, gold = 0) => Math.max(1, Math.floor(price(key) * Math.min(0.75, 0.4 * (1 + gold))));
export function buy(t, who, id, n = 1) { n = Math.floor(n); id = wareOf(t, who, id); const c = id ? ask(id) * n : 0; if (!(n > 0) || !id || t.gold < c || (t.bag[id] || 0) + n > FULL) return 0; t.gold -= c; give(t, id, n); mark(t, 'buy'); return c; }
export function sell(t, key, n = 1, gold = 0) { n = Math.floor(n); if (!(n > 0) || !valid(key) || spare(t, key) < n) return 0; const c = bid(key, gold) * n; if (!(t.bag[key] -= n)) delete t.bag[key]; t.gold = Math.min(RICH, t.gold + c); mark(t, 'sell'); return c; }

// ---- a shop of one's own. A merchant puts up a stall of wood that sells while he is somewhere else. Everybody else learns it from the lady with the sign in town (tales.js,
// vendor): he sits down behind a cloth with his goods on it, has less room, and the shop is there for as long as he is. Whoever only tries the classes out may do it at once
export const canStall = t => t.job === 'merchant' || !!t.vend || !!t.kit, wooden = t => t.job === 'merchant', SHELF = 12 /* places, and never more */, /** a merchant has one more for every rank of the skill for business (p1) */ PLACES = t => wooden(t) ? Math.min(SHELF, (t.adv ? 8 : 6) + (t.sk?.p1 || 0)) : 4, AWAY = 4 * 3600, SIT = 8 /* m: so near to his goods he has to be */, LAZY = 0.5 /* customers the game makes up come by the cloth half as often */;
/** the name of the shop as its owner has written it: one short line of things that can be seen; '' = the usual one */
export const SIGN = 24, signed = s => [...String(s ?? '').slice(0, 400).normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}\p{DI}\u2800<>]/gu, '').replace(/(\p{M}{3})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, SIGN).join('').trim(), signOf = t => t.sign || `ร้าน${t.name}`;
/** seconds until somebody buys one lot, when it is offered at `ask1` and is worth `worth`; gold = stats(t).gold */
export const patience = (ask1, worth, gold = 0) => (22 + 2.2 * Math.sqrt(worth)) * Math.exp(2.4 * (Math.max(0.3, ask1 / worth) - 1)) / (1 + gold);
/** what the fashion house has new for less, nobody buys at a stall: else a merchant could live on carrying it from there to here */
const HOUSE = new Set([...SHOPS['ช่างเสื้อแพรพลอย'].goods, 'fairywing', 'sakurawing', 'oceanwing', 'angelwing', 'seraphwing' /* it had these once: who bought a heap of them is not to grow rich on made-up customers */]); export const dear = (key, cost) => HOUSE.has(base(key)) && !grade(key) && cost >= ask(key);
/** cheap things go by the handful */
export const lot = worth => Math.min(10, Math.max(1, Math.floor(50 / worth)));
export function openStall(t, land, at, when = 0) { if (!canStall(t)) return false; t.stall ||= { open: false, land, at, list: [], till: 0, sold: [], when }; Object.assign(t.stall, { open: true, land, at, when }); if (wooden(t)) delete t.stall.rug; else t.stall.rug = 1; return true; }
/** puts something out; what is on the stall is not in the bag */
export function offer(t, key, n, cost) { const s = t.stall; n = Math.floor(n); cost = Math.round(cost); if (!s || !(n > 0) || !(cost > 0) || cost > RICH || !valid(key) || spare(t, key) < n) return false; const o = s.list.find(q => q[0] === key); if (o ? o[1] + n > FULL : s.list.length >= PLACES(t)) return false; if (!(t.bag[key] -= n)) delete t.bag[key]; if (o) { o[1] += n; o[2] = cost; } else s.list.push([key, n, cost]); mark(t, 'shelf'); return true; }
export function recall(t, i, most = FULL) { const o = t.stall?.list[i]; if (!o) return false; const room = FULL - (t.bag[o[0]] || 0), n = Math.min(room, o[1], most); if (n < 1) return false; give(t, o[0], n); if (!(o[1] -= n)) t.stall.list.splice(i, 1); mark(t, 'back'); return true; }
/** time goes by at the stall: [[key, n, coins], ...] of what was sold. dt in seconds; the nearer the price is to what a thing is worth, the sooner it goes */
export function serve(t, dt, gold = 0, rnd = Math.random) { const s = t.stall, out = []; if (!s?.open || !(dt > 0)) return out; if (s.rug) dt *= LAZY; for (const o of s.list) { const w = price(o[0]), x = dear(o[0], o[2]) ? 0 : dt / patience(o[2], w, gold), k = Math.floor(x) + (rnd() < x % 1 ? 1 : 0), n = Math.min(o[1], k * lot(w)); if (n) { o[1] -= n; const c = n * o[2]; earn(t, o[0], n, c); out.push([o[0], n, c]); } } s.list = s.list.filter(o => o[1] > 0); return out; }
/** the coins for something that was sold: into the box of the stall, or straight into the purse of whoever sits there. who = the player who bought it */
function earn(t, key, n, c, who = '') { const s = t.stall, e = { why: s.rug ? 'shopsold' : 'sold', who, lost: { [key]: n } }; if (s.rug) { mark(t); t.gold = Math.min(RICH, t.gold + c); tellOf(t, e); mark(t, e.why, who); } else { s.till = Math.min(RICH, s.till + c); tellOf(t, { ...e, gold: c }); } s.sold.unshift(who ? [key, n, c, who] : [key, n, c]); s.sold.length = Math.min(s.sold.length, 8); }
/** what was sold while nobody was here: at half the pace, and for four hours at most */
export const catchUp = (t, now, gold = 0, rnd = Math.random) => { const s = t.stall; if (!s) return []; if (s.rug) { s.when = now; return []; } const dt = Math.min(AWAY, Math.max(0, (now - s.when) / 1000)) / 2; s.when = now; return dt > 5 ? serve(t, dt, gold, rnd) : []; };
export const collect = t => { const n = Math.max(0, Math.min(t.stall?.till || 0, RICH - t.gold)); /* what the purse cannot hold waits */ if (n) { t.gold += n; t.stall.till -= n; mark(t, 'till'); } return n; };
/** packs up: everything goes back into the bag, and the coins, those that were put aside for wishes too, into the purse. false = the bag or the purse is too full for some of it, and that stays */
export function closeStall(t) { const s = t.stall; if (!s) return true; for (let i = s.list.length; i--;) recall(t, i); collect(t); for (const [k] of [...(s.want || [])]) unwant(t, k); if (s.list.length || s.till || s.want) return false; t.stall = null; return true; }

// ---- customers who are players. L = what is in the basket: [[key, how many, the price that was seen], ...]
/** is that a basket: each thing once, whole numbers */
export const isBasket = L => Array.isArray(L) && L.length > 0 && L.length <= 8 && L.every(q => Array.isArray(q) && q.length === 3 && typeof q[0] === 'string' && valid(q[0]) && Number.isSafeInteger(q[1]) && q[1] > 0 && q[1] <= FULL && Number.isSafeInteger(q[2]) && q[2] > 0 && q[2] <= RICH) && new Set(L.map(q => q[0])).size === L.length;
export const total = L => L.reduce((s, q) => s + q[1] * q[2], 0);
/** why b cannot have it, for his side of it: '' = he can */
const payer = (b, L) => b.gold < total(L) ? 'เหรียญไม่พอ' : L.some(([k, n]) => (b.bag[k] || 0) + n > FULL) ? 'กระเป๋าใส่ของชิ้นนี้เพิ่มไม่ได้แล้ว' : '';
/** why b cannot buy that basket at the shop of s, '' = he can. All of it or nothing: a price that has changed meanwhile, or a thing that is gone, is said and not guessed */
export function whyBasket(b, s, L) { const S = s?.stall; if (!isBasket(L)) return 'ตะกร้านี้ซื้อไม่ได้'; if (!S?.open) return 'ร้านนี้ปิดไปแล้ว'; for (const [k, n, c] of L) { const o = S.list.find(o => o[0] === k); if (!o || o[1] < n) return `${label(k)}${o ? `เหลือแค่ ${o[1]} ชิ้น` : 'ขายหมดแล้ว'}`; if (o[2] !== c) return `${label(k)}เปลี่ยนราคาแล้ว`; } if ((S.rug ? s.gold : S.till) + total(L) > RICH) return 'ร้านนี้รับเงินเพิ่มไม่ได้แล้ว'; return payer(b, L); }
/** b buys that basket at the shop of s: both change, or neither. The coins, 0 = no */
export function fromStall(b, s, L) { if (b === s || whyBasket(b, s, L)) return 0; const c = total(L), S = s.stall; b.gold -= c; for (const [k, n, one] of L) { const o = S.list.find(o => o[0] === k); o[1] -= n; earn(s, k, n, n * one, b.name); give(b, k, n); } S.list = S.list.filter(o => o[1] > 0); mark(b, 'shopbuy', s.name); return c; }

// ---- wishes: what a merchant buys at his stall of wood while he is somewhere else in the game. Only players sell to him, never the customers the game makes up: they would make
// things out of nothing. The coins for all of it leave his purse when he writes the wish down; how many they are is counted each time and written nowhere, so that it cannot be another number
export const WANT = 6, WANTS = t => t.job === 'merchant' ? t.adv ? WANT : 4 : 0, aside = S => (S?.want || []).reduce((s, o) => s + o[1] * o[2], 0);
const kin = (a, b) => base(a) === base(b) && plus(a) === plus(b) && hole(a) === hole(b);
/** can one wish for that: an ordinary key without crystals and without a maker's name. Whatever belongs to one person alone nobody can sell */
export const wishable = key => { const [id, g, p, , , no] = split(key); return id !== null && !ITEMS[id].bound && join(id, g, p, [], '', no) === key; };
/** the wish this thing would answer: the same thing with the same plus, in that grade or a better one, whoever made it, and with a hole only for whoever asked for one with a hole. Never one with a crystal in it: that is worth far more */
export const wantFor = (S, key) => valid(key) && !souls(key).length && S?.want?.find(o => kin(o[0], key) && grade(key) >= grade(o[0])) || null;
/** writes a wish down, or changes the one for that thing. What it costs goes out of the purse now, and what it costs less comes back */
export function want(t, key, n, c) { const S = t.stall, ok = (v, m) => Number.isSafeInteger(v) && v > 0 && v <= m; if (!S?.open || S.rug || !WANTS(t) || !wishable(key) || !ok(n, FULL) || !ok(c, RICH)) return false; const L = S.want || [], i = L.findIndex(o => kin(o[0], key)), more = n * c - (i < 0 ? 0 : L[i][1] * L[i][2]); if ((i < 0 && L.length >= WANTS(t)) || t.gold < more || t.gold - more > RICH) return false; t.gold -= more; if (i < 0) (S.want ||= []).push([key, n, c]); else L[i] = [key, n, c]; mark(t, 'want'); return true; }
/** and takes it back, with its coins. false = there is no such wish, or the purse cannot hold them */
export function unwant(t, key) { const S = t.stall, i = S?.want ? S.want.findIndex(o => o[0] === key) : -1; if (i < 0) return false; const c = S.want[i][1] * S.want[i][2]; if (t.gold + c > RICH) return false; t.gold += c; if (S.want.length > 1) S.want.splice(i, 1); else delete S.want; mark(t, 'wantback'); return true; }
/** wishes for what an update has taken out of the game: their coins come back */
export function knownWants(t, gone = []) { const S = t.stall, back = []; if (!S?.want) return; const L = (Array.isArray(S.want) ? S.want : []).filter(o => wishable(o?.[0]) || (back.push(o), gone.push(String(o?.[0])), false)); if (L.length === S.want.length && L.length) return; if (L.length) S.want = L; else delete S.want; let c = back.reduce((s, o) => s + (o?.[1] * o?.[2] || 0), 0); const n = Math.min(c, RICH - t.gold); t.gold += n; c -= n; if (c) S.till = Math.min(RICH, (S.till || 0) + c); }
/** where the owner puts it all: into the bag, or into the storehouse when that is full: [[key, how many, 1 = storehouse], ...]; null = there is no room */
function stow(t, L) { const bag = { ...t.bag }, store = { ...t.store }, out = [], fits = (o, k, n, most) => (o[k] || 0) + n <= FULL && (k in o || kinds(o) < most); for (const [k, n] of L) { const b = fits(bag, k, n, ROOM); if (!b && !fits(store, k, n, STORE)) return null; const o = b ? bag : store; o[k] = (o[k] || 0) + n; out.push([k, n, b ? 0 : 1]); } return out; }
/** why b cannot sell all that to the shop of s; '' = he can. L is a basket: things of b, and what the shop said it pays for one. Two things may answer the same wish: they are counted together */
export function whyWant(b, s, L) { const S = s?.stall, sum = new Map(); if (!isBasket(L)) return 'ขายแบบนี้ไม่ได้'; if (!S?.open || S.rug) return 'ร้านนี้ปิดไปแล้ว'; for (const [k, n, c] of L) { const o = wantFor(S, k); if (!o) return `ร้านนี้ไม่รับซื้อ${label(k)}แล้ว`; if (o[2] !== c) return `ราคารับซื้อ${label(k)}เปลี่ยนไปแล้ว`; const m = (sum.get(o) || 0) + n; sum.set(o, m); if (m > o[1]) return `ร้านรับซื้อ${label(k)}อีกแค่ ${o[1]} ชิ้น`; if (spare(b, k) < n) return `คุณมี${label(k)}ไม่พอ ของที่ใส่อยู่ขายไม่ได้`; } return b.gold + total(L) > RICH ? 'กระเป๋าเงินของคุณรับเพิ่มไม่ได้แล้ว' : stow(s, L) ? '' : 'ที่เก็บของเจ้าของร้านเต็มแล้ว'; }
/** b sells it: both change, or neither. The coins, 0 = no */
export function toStall(b, s, L) { if (b === s || whyWant(b, s, L)) return 0; const c = total(L), S = s.stall, home = {}; mark(b); mark(s); s.store ||= {}; for (const [k, n, far] of stow(s, L)) { wantFor(S, k)[1] -= n; if (!(b.bag[k] -= n)) delete b.bag[k]; if (far) { s.store[k] = (s.store[k] || 0) + n; home[k] = n; } else give(s, k, n); } b.gold += c; S.want = S.want.filter(o => o[1] > 0); if (!S.want.length) delete S.want; mark(b, 'wantsell', s.name); mark(s, 'wantgot', b.name); if (Object.keys(home).length) tellOf(s, { why: 'wantgot', who: b.name, got: home }); return c; }

/** the same as fromStall at a shop of the town, which never runs out */
export function fromShop(t, who, L) { if (!isBasket(L)) return 0; L = L.map(([k, n, c]) => [wareOf(t, who, k) || k, n, c]); const G = goodsOf(t, who); if (L.some(([k, , c]) => !G.includes(k) || ask(k) !== c) || payer(t, L)) return 0; const c = total(L); t.gold -= c; for (const [k, n] of L) give(t, k, n); mark(t, 'buy'); return c; }
const HOUSE_AT = [-98.8, -48.6], MOVED = [-109.09, -53.72, 0.26] /* where the fashion house is now there was room for a stall once */, whole = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0));
/** out of a save: t is the clean traveller, q what was stored */
export function keepStall(t, q) { const s = q.stall; if (!s || typeof s !== 'object') return; const list = []; for (const o of (Array.isArray(s.list) ? s.list : []).slice(0, SHELF)) if (Array.isArray(o) && valid(o[0]) && whole(o[1], 0, FULL) && whole(o[2], 0, RICH) && !list.some(p => p[0] === o[0])) list.push([o[0], whole(o[1], 1, FULL), whole(o[2], 1, RICH)]);
  /* coins that were put aside belong to him, whatever has become of the wish */ const wish = []; for (const o of Array.isArray(s.want) ? s.want.slice(0, 20) : []) if (Array.isArray(o)) { const n = whole(o[1], 0, FULL), c = whole(o[2], 0, RICH); if (n && c && !s.rug && wish.length < WANTS(t) && wishable(o[0]) && !wish.some(p => kin(p[0], o[0]))) wish.push([o[0], n, c]); else t.gold = Math.min(RICH, t.gold + n * c); }
  if (!canStall(t)) { for (const o of list) give(t, o[0], o[1]); t.gold = Math.min(RICH, t.gold + whole(s.till, 0, RICH)); return; }
  const at = Array.isArray(s.at) && s.at.length === 3 && s.at.every(Number.isFinite) ? s.at.map(Number) : null; if (at && s.land === 'home' && Math.hypot(at[0] - HOUSE_AT[0], at[1] - HOUSE_AT[1]) < 5) at.splice(0, 3, ...MOVED); t.stall = { open: s.open === true && !!at, land: typeof s.land === 'string' ? s.land.slice(0, 20) : 'home', at: at || [0, 0, 0], list, till: whole(s.till, 0, RICH), sold: [], when: Number.isFinite(s.when) ? s.when : 0, ...(s.rug ? { rug: 1 } : {}), ...(wish.length ? { want: wish } : {}) }; }

// ---- the central market, seen from one traveller. t.fair = { out: what was given away and is not yet confirmed, got: the letters that were already emptied,
// here: the books of the market itself, on a page that has no server, when: until when its made-up customers have been, day: when its made-up sellers last came }
export const OFFER = { bot: 'พ่อค้าจำลอง' }, word = () => Array.from(crypto.getRandomValues(new Uint8Array(14)), b => (b % 36).toString(36)).join('');
export const fairOf = t => t.fair ||= { out: [], got: [], here: null, when: 0, day: 0 };
/** takes it out of the bag, or out of the purse, and writes the wish down: { op, do, ... } to be sent, or null */
export function toSell(t, key, n, cost) { n = Math.floor(n); cost = Math.round(cost); if (!(n > 0) || !(cost > 0) || cost > RICH || !valid(key) || !THING.test(key) || spare(t, key) < n || fairOf(t).out.length > 30) return null; if (!(t.bag[key] -= n)) delete t.bag[key]; const q = { op: word(), do: 'sell', k: key, n, c: cost }; t.fair.out.push(q); mark(t, 'fair'); return q; }
export function toBuy(t, id, key, n, cost) { n = Math.floor(n); const sum = n * cost; if (!(n > 0) || !(cost > 0) || !valid(key) || t.gold < sum || fairOf(t).out.length > 30) return null; t.gold -= sum; const q = { op: word(), do: 'buy', id, k: key, n, c: cost }; t.fair.out.push(q); mark(t, 'fairbuy'); return q; }
/** the market has answered. ok = it has it now; else everything comes back */
export function settled(t, q, ok) { const F = fairOf(t); if (!F.out.some(o => o.op === q.op)) return; F.out = F.out.filter(o => o.op !== q.op); if (ok) return; if (q.do === 'sell') { const full = (t.bag[q.k] || 0) + q.n > FULL; if (full) t.store[q.k] = Math.min(FULL, (t.store[q.k] || 0) + q.n); else give(t, q.k, q.n); } else t.gold = Math.min(RICH, t.gold + q.n * q.c); mark(t, 'fairback'); }
/** empties letters out of the box: those that fit. Each only once, however often the market shows it. Returns the ones the market may forget */
export function collectAll(t, box) { const F = fairOf(t), out = []; for (const m of box) { if (F.got.includes(m.id)) { out.push(m.id); continue; } if (m.t === 'sold') { if (t.gold + m.g > RICH) continue; t.gold += m.g; tellOf(t, { why: 'fairsold', lost: { [m.k]: m.n } }); mark(t, 'fairsold'); } else { if (!valid(m.k)) continue; if ((t.bag[m.k] || 0) + m.n <= FULL) give(t, m.k, m.n); else if ((t.store[m.k] || 0) + m.n <= FULL) t.store[m.k] = (t.store[m.k] || 0) + m.n; else continue; mark(t, m.t === 'got' ? 'fairgot' : 'fairback'); } F.got.push(m.id); out.push(m.id); } if (F.got.length > 400) F.got.splice(0, F.got.length - 400); return out; }
/** out of a save */
export function keepFair(t, q) { const f = q.fair; if (!f || typeof f !== 'object') return; const F = fairOf(t); const all = (Array.isArray(f.out) ? f.out : []).slice(0, 40); F.out = all.filter(o => o && TAG.test(o.op) && (o.do === 'sell' || (o.do === 'buy' && TAG.test(o.id))) && valid(o.k) && whole(o.n, 0, FULL) && whole(o.c, 0, RICH)).map(o => ({ op: o.op, do: o.do, ...(o.id ? { id: o.id } : {}), k: o.k, n: whole(o.n, 1, FULL), c: whole(o.c, 1, RICH) })); /* what is on its way to a guild (bond.js) */ for (const o of all) if (o?.do === 'guild' && TAG.test(o.op)) F.out.push({ op: o.op, do: 'guild', c: whole(o.c, 0, RICH), L: (Array.isArray(o.L) ? o.L : []).slice(0, 9).filter(e => Array.isArray(e) && valid(e[0]) && whole(e[1], 0, FULL)).map(e => [e[0], whole(e[1], 1, FULL)]), u: whole(o.u, 0, 1000) }); if (f.coin && typeof f.coin === 'object') F.coin = { n: whole(f.coin.n, 0, 1e7), d: whole(f.coin.d, 0, 1e6), u: whole(f.coin.u, 0, 1000) }; F.got = (Array.isArray(f.got) ? f.got : []).filter(s => TAG.test(s)).slice(-400); if (f.here && typeof f.here === 'object') F.here = new Fair(f.here).dump(); F.when = whole(f.when, 0, 9e15); F.day = whole(f.day, 0, 9e15); /* what was delivered this week */ const c = keepCargo(f.cargo); if (c) F.cargo = c; }

// the market of a page without a server: the same rules, with sellers and customers made up by the game, who say so
const SELLERS = ['ป้าสมพร', 'ลุงดำ', 'คาราวานเหนือ', 'เฒ่าตะวัน', 'แม่นางเหมย', 'กองเกวียนทราย', 'พรานบุญ', 'ยายเมี้ยน'], SHIFT = 4 * 36e5, LOT = 18, dice = s => () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
/** what gives SP, and what only hunting brings: nobody has it for sale, not even who is only made up. Players may trade it among themselves */
export const found = key => { const I = ITEMS[base(key)], E = I?.eat; return !!E && !I.dish && !!(E.sp || E.full); };
const COMMON = IDS.filter(k => { const I = ITEMS[k]; return !found(k) && !I.bound && !I.soul && !I.boost && !I.lure && !I.egg && I.lamp !== 2 && !I.part && !I.box && !I.own /* only its own land has it */ && price(k) > 0 && (!I.slot ? !I.pslot : !I.legend && !I.wing && !prized(k) && k !== 'grass' && !HOUSE.has(k) && I.lv <= 40); }), PLAIN = COMMON.filter(k => !ITEMS[k].slot), WORN = COMMON.filter(k => ITEMS[k].slot), neat = v => { const p = v < 100 ? 1 : v < 1000 ? 5 : v < 10000 ? 50 : 500; return Math.max(1, Math.ceil(v / p) * p); };
/** time goes by: new sellers every four hours, and customers for what this traveller has put out, whether he plays or not. gold = stats(t).gold. true = something changed */
export function bustle(t, now, gold = 0, rnd = Math.random) {
  const F = fairOf(t), M = new Fair(F.here || {}), day = Math.floor(now / SHIFT); let any = false; for (const q of [...M.rows.values()]) if (q.bot && prized(base(q.k))) { M.rows.delete(q.id); any = true; } /* put out before they became so rare */ if (F.day !== day) { const r = dice(day); for (const q of [...M.rows.values()]) if (q.bot) M.rows.delete(q.id); for (let i = 0; i < LOT; i++) { const gear = i % 6 === 5, L = gear ? WORN : PLAIN, k = shut(L[Math.floor(r() * L.length)]), c = neat(price(k) * (gear ? 1.8 + r() * 1.4 : 1.15 + r() * 0.75)); M.act({ id: 'bot' + i % SELLERS.length, name: SELLERS[Math.floor(r() * SELLERS.length)], bot: true }, { do: 'sell', op: `day${day}x${i}`.padEnd(8, '0'), k, n: gear ? 1 : Math.max(1, Math.min(60, Math.round((8 + r() * 40) * Math.min(1, 60 / price(k))))), c }, now); } M.done.clear(); F.day = day; any = true; }
  const dt = Math.min(864e5, Math.max(0, now - (F.when || now))) / 1000; F.when = now; for (const q of [...M.rows.values()]) if (!q.bot && dt > 0) { const w = price(q.k), x = dear(q.k, q.c) ? 0 : dt / (patience(q.c, w, gold) * 3) /* people come by less often than at a stall of one's own */, n = Math.min(q.n, (Math.floor(x) + (rnd() < x % 1 ? 1 : 0)) * lot(w)); if (n > 0 && M.act({ id: 'guest', name: SELLERS[Math.floor(rnd() * SELLERS.length)], bot: true }, { do: 'buy', op: word(), id: q.id, n, c: q.c }, now).ok) any = true; }
  if (M.sweep(now)) any = true; if (any || !F.here) F.here = M.dump(); return any; }
/** all who play in this browser are one seller there, as with a server: also what they put out when each still had a number of his own, and what one had who is gone now */
const HOME = 'thishome', ours = id => id !== HOME && id !== 'guest' && !/^bot\d+$/.test(id), stand = F => { const M = new Fair(F.here || {}); for (const r of M.rows.values()) if (!r.bot && ours(r.by)) r.by = HOME; for (const [k, L] of [...M.box]) if (ours(k)) { M.box.delete(k); M.box.set(HOME, [...(M.box.get(HOME) || []), ...L]); } for (const [k, L] of [...M.done]) if (ours(k)) { M.done.delete(k); M.done.set(HOME, [...(M.done.get(HOME) || []), ...L].slice(-80)); } return M; };
/** one word to the market of this page; the answer is the same as that of a server */
export function atHome(t, q, now) { const F = fairOf(t), M = stand(F), who = { id: HOME, name: t.name, fee: feeOf(t) }, r = q.do === 'look' ? null : M.act(who, q, now); if (r) F.here = M.dump(); return { ...M.look(who), ...(r || {}) }; }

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
  const job = pick(JOB, rnd), v = { name: pick(WHO, rnd), sex: rnd() < 0.5 ? 'f' : 'm', job, lv: Math.min(TOP, Math.max(10, lv + Math.floor(rnd() * 9) - 3)), gold: Math.round((60 + lv * 45) * (0.6 + rnd() * 1.6)), bag: {}, likes: [] }, near = IDS.filter(id => graded(id) && !ITEMS[id].egg && !ITEMS[id].wing && !prized(id) && !ITEMS[id].bound && ITEMS[id].cls !== 'novice' && !ITEMS[id].adv && ITEMS[id].lv <= lv + 6 && ITEMS[id].lv >= Math.min(lv - 22, 10)), goods = IDS.filter(id => { const I = ITEMS[id]; return I.stuff || I.raw || (I.eat && !I.dish) || (I.part && lv > 15); }), own = goods.filter(id => !found(id)), pets = PET.filter(k => PETS[k].lv <= lv + 4);
  for (let i = 0; i < 3; i++) { const id = pick(near, rnd); if (id) give(v, join(id, rollGrade(lv, true, 1, rnd), 0, [], '', true)); } for (let i = 0; i < 3; i++) give(v, pick(own, rnd), 2 + Math.floor(rnd() * 9)); if (rnd() < 0.5) give(v, pick(DISH.filter(d => DISHES[d].lv <= 3), rnd), 1 + Math.floor(rnd() * 2)); if (pets.length && rnd() < 0.3) give(v, lure(pick(pets, rnd))); if (pets.length && rnd() < 0.4) give(v, join(egg(pick(pets, rnd)), rollGrade(lv, true, 1, rnd)));
  while (v.likes.length < 3) { const id = pick(goods, rnd); if (!v.bag[id] && !v.likes.includes(id)) v.likes.push(id); } return v; }
/** what the other one thinks: { ok, r: how good it is for them, say }. mine = what you give, theirs = what you want */
export function judge(v, mine, theirs) { const dear = k => v.likes.includes(base(k)) ? 1.4 : item(k).slot && item(k).cls === v.job ? 1.15 : 0.85, a = worth(mine, dear), b = worth(theirs, k => 1.05 * Math.max(1, dear(k))) /* what they like is not handed back for less than they gave */; if (!a && !b) return { ok: false, r: 0, say: 'อยากแลกอะไรดี เลือกดูได้เลย' }; if (!b) return { ok: true, r: 9, say: 'ให้เราเหรอ ใจดีจัง ขอบคุณนะ' }; const r = a / b; return { ok: r >= 1, r, say: !a ? 'ของเราไม่ได้แจกนะ ขออะไรแลกหน่อยสิ' : r >= 1.4 ? 'ตกลงเลย คุ้มมาก' : r >= 1 ? 'แบบนี้โอเค ตกลงแลกกัน' : r >= 0.8 ? 'เกือบได้แล้ว ขอเพิ่มอีกนิด' : r >= 0.45 ? 'ยังน้อยไปหน่อยนะ' : 'ไม่ไหวหรอก ของเราแพงกว่านั้นเยอะ' }; }
export { label, GRADES, BEASTS, SLOTS };
