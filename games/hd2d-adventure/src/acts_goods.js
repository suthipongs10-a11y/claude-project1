// Money and things: shops, the smith, the bench, the kitchen, the store room, the stall, strangers who swap. One part of src/acts.js, which says how an act looks.
import { add, TICKS, own, int, key, holds, SMITH } from './acts.js';
import { ITEMS, FULL, RICH, base, spare, stats, valid } from './items.js';
import { SHOPS, STORE, buy, sell, stash, fetchBack, canStall, openStall, offer, recall, want, unwant, aside, serve, catchUp, collect, closeStall, signed, fromShop, isBasket, SIT, visitor, judge, fitOffer, covers, fitsIn, swap } from './trade.js';
import { SMELT, smelt, BLEND, blend } from './refine.js';
import { SCHOLAR, deliver } from './cargo.js';
import { MADE, isSmith, make, choices } from './craft.js';
import { DISHES, DISH, cook, cookLv, twice, BREWS, brew } from './food.js';
import { tree } from './jobs.js';
import { vals } from './ways.js';
import { TALE, stage, taleStep } from './tales.js';
import { hearths, warpsOf, SQUARE } from './places.js';
import { TOWN } from './map.js';
import { trade } from './bond.js';
import { isBox, unbox, grand, AT_ONCE } from './chest.js';

const list = (v, n) => Array.isArray(v) && v.length > 0 && v.length <= n, gap = (w, x, z) => Math.hypot(w.x - x, w.z - z), LATE = 4 /* m: the word where somebody is comes a moment later than he does */, STAFF = { test: n => n.includes('ผู้ดูแลคลัง') };
/** every shopkeeper buys what one has */
export const KEEPERS = new RegExp(`^(${Object.keys(SHOPS).join('|')})$`);

// ---- how fast somebody can go on
/** true as long as he keeps to it: one every `each` seconds, and `some` that may come at once */
const pace = (M, w, each, some) => { const now = w.now(), p = M.get(w) || { n: some, t: now }; p.n = Math.min(some, p.n + Math.max(0, now - p.t) / 1000 / each); p.t = now; M.set(w, p); if (p.n < 1) return false; p.n--; return true; };
const ANVIL = new WeakMap(), HIT = 0.3 /* s: whoever skips the hammering waits longer than that for his piece (bench.js) */;

// ---- shops and the smith
/** what the running errands still want to be brought: { id: how many }. The smith and the heap of materials leave it alone */
export const wanted = (t, lv) => { const o = {}; for (const id of TALE) { const s = stage(t, id, lv) === 'on' && taleStep(t, id); if (s && s.do === 'bring') o[s.id] = (o[s.id] || 0) + s.n; } return o; };
/** how good he is at the bench right now. hot = he says that the fire of the forge (a skill that lasts 30 seconds) is on him: only whoever has learned it may say so */
export const craftOf = (t, hot) => stats(t).craft + (hot === true && t.job === 'merchant' && t.sk.x13 > 0 ? vals(tree(t).x13, t.sk.x13).craft || 0 : 0);
/** who keeps the shop. He is called something else in every language, so a page says which one of SHOPS he is; an older page says his name */
export const keeper = name => Object.keys(SHOPS).indexOf(name); const shopOf = who => Number.isInteger(who) ? Object.keys(SHOPS)[who] : who;
add({
  /** opens n boxes of a kind: { id, L: [{ kind, key, n, home }, ...] }. What is in them only the server knows */
  unbox: (w, id, n = 1) => { if (!isBox(id) || !int(n, 1, AT_ONCE) || !holds(w.t, id, n)) return null; const L = unbox(w.t, id, n, w.lv, w.rnd); if (!L) return null; for (const q of L) { /* on a page the window tells it, when the lid is open */ if (w.server && grand(q.key)) w.cry('box', `${id}/${q.key}`); const I = ITEMS[base(q.key)]; if (I.boost || I.pslot || I.lure || I.egg || I.lamp === 2) w.tell({ do: 'get', id: q.key }); } return { id, L }; },
  /** the coins it took, 0 = no */
  buy: (w, who, id, n) => { who = shopOf(who); const c = own(SHOPS, who) && valid(id) && int(n, 1, FULL) && w.near(who, 4) ? buy(w.t, who, id, n) : 0; if (c) w.tell({ do: 'get', id: base(id) }); return c; },
  /** a whole basket at a shop of the town: L = [[key, how many, the price that was seen], ...]. The coins it took, 0 = no */
  basket: (w, who, L) => { who = shopOf(who); const c = own(SHOPS, who) && SHOPS[who].basket && isBasket(L) && w.near(who, 6) ? fromShop(w.t, who, L) : 0; if (c) { for (const [k] of L) w.tell({ do: 'get', id: base(k) }); w.tell({ do: 'basket' }); } return c; },
  /** the coins it brought */
  sell: (w, k, n) => holds(w.t, k) && int(n, 1, FULL) && w.near(KEEPERS, 4) ? sell(w.t, k, n, stats(w.t).gold) : 0,
  /** a whole heap: L = [[key, how many], ...]. { got: coins, n: pieces } */
  dump: (w, L) => { if (!list(L, 200) || !w.near(KEEPERS, 4)) return null; const g = stats(w.t).gold, o = { got: 0, n: 0 }; for (const q of L) if (Array.isArray(q) && holds(w.t, q[0]) && int(q[1], 1, FULL)) { const c = sell(w.t, q[0], q[1], g); if (c) { o.got += c; o.n += q[1]; } } return o.n ? o : null; },
  smelt: (w, id, n) => SMELT.some(q => q[0] === id) && int(n, 1, FULL) && w.near(SMITH, 4) && smelt(w.t, id, n, wanted(w.t, w.lv)),
  /** part exchange at the smith's: spoils and coins for ore */
  blend: (w, k, n) => own(BLEND, k) && int(n, 1, FULL) && w.near(SMITH, 4) && blend(w.t, k, n, wanted(w.t, w.lv)),
  /** number i of the orders of the week (cargo.js); week and band are what the page showed */
  deliver: (w, i, week, band) => { if (!int(i, 0, 2) || !int(week, 1, 99999) || !int(band, 0, 20) || !w.near(SCHOLAR, 4)) return null; const r = deliver(w.t, w.lv, w.now(), i, week, band, wanted(w.t, w.lv)); if (r?.xp) w.grow(r.xp); return r; },
  /** at the smith's, or at one's own stall. el = the element that is forged into a weapon, '' = none. Whose mark it bears is not asked: it is his own name, as his traveller has it here */
  make: (w, id, hot, el = '') => { const { t } = w, S = t.stall; return own(ITEMS, id) && MADE.includes(id) && (el === '' || choices(id).includes(el)) && isSmith(t) && (w.near(SMITH, 5.5) || (S?.open && S.land === w.land && gap(w, S.at[0], S.at[1]) < 4 + LATE)) && (!w.server || pace(ANVIL, w, HIT, 8)) ? make(t, id, craftOf(t, hot), w.rnd, el) : null; },
}, ['make', 'unbox']);

// ---- the kitchen
const PANS = new WeakMap(), POT = 1.3 /* s that one pot over the fire takes at the very least */;
/** the fire was minded by hand: is that possible so soon after the last one */
const minded = w => pace(PANS, w, POT, 3);
export const EASY = 0.4 /* how well the fire is minded when nobody looks */;
add({
  /** n pots of a dish; care = how well the fire was minded (0..1, only for a single pot). { n: plates, pots, care, luck, xp, was: the level before, up: the new one or 0 } */
  cook: (w, id, n = 1, care = EASY) => { const { t } = w; if (!own(DISHES, id) || !int(n, 1, FULL) || typeof care !== 'number' || !(care >= 0 && care <= 1) || !hearths(w.land).some(h => gap(w, h[0], h[1]) <= h[2] + LATE)) return null; if (n > 1 || (care > EASY && !minded(w))) care = EASY;
    const was = cookLv(t), x0 = t.cook, luck = twice(t, care); let got = 0, pots = 0; for (; pots < n; pots++) { const k = cook(t, id, care, w.rnd); if (!k) break; got += k; } if (!got) return null; for (let i = 0; i < pots; i++) w.tell({ do: 'cook', id }); const lv = cookLv(t); return { id, n: got, pots, care, luck, xp: t.cook - x0, was, up: lv > was ? lv : 0 }; },
}, ['cook']);
add({
  /** n bottles of SP at a stove. true = done */
  brew: (w, id, n = 1) => own(BREWS, id) && int(n, 1, FULL) && hearths(w.land).some(h => gap(w, h[0], h[1]) <= h[2] + LATE) && brew(w.t, id, n),
});
add({
  /** n portions of something in the shop of the guild; c = the guild coins it was said to cost. The coins it took, 0 = no */
  guildbuy: (w, id, n, c) => typeof id === 'string' && int(n, 1, 20) && int(c, 1, 1e7) ? trade(w.t, id, n, c) : 0,
});
/** what a new level in the kitchen opens */
export const opens = (lv, was = lv - 1) => DISH.filter(k => DISHES[k].lv > was && DISHES[k].lv <= lv);

// ---- the store room. k = one key and n of it, or a list of keys and all there is of them: then the answer is how many kinds went
const move = (f, from) => (w, k, n) => { const { t } = w; if (!w.near(STAFF, 4)) return 0; const go = (q, m) => key(q) && Object.hasOwn(from(t), q) ? f(t, q, m) : 0; return Array.isArray(k) ? list(k, STORE) ? k.reduce((s, q) => s + (go(q, FULL) ? 1 : 0), 0) : 0 : int(n, 1, FULL) ? go(k, n) : 0; };
add({ stash: move(stash, t => t.bag), fetch: move(fetchBack, t => t.store) });

// ---- the shop of a player. Things on it are named by their key: one may have been sold since the window was drawn
const BEAT = 8, IDLE = 12 /* s between two looks at what was sold: with the owner in the same land, and without */;
const mayStand = (w, [x, z]) => (w.land === 'home' && Math.abs(x - TOWN.x) < TOWN.w + LATE && Math.abs(z - (TOWN.z + TOWN.n) / 2) < (TOWN.z - TOWN.n) / 2 + 8) || warpsOf(w.land).some(q => Math.hypot(q.x - x, q.z - z) < 20);
add({
  stallUp: (w, at) => list(at, 3) && at.length === 3 && at.every(v => Number.isFinite(v) && Math.abs(v) < 1e3) && !w.t.stall?.open && gap(w, at[0], at[1]) < 5 + LATE && mayStand(w, at) && openStall(w.t, w.land, [...at], w.now()),
  /** out it goes. What lies there already stays where it is: only the price is another one, and some more or fewer are there. So nothing is taken off the shelf that finds no place on it again (somebody
   *  may have forgotten the skill that gave him the places). { ok } or null = it could not be */
  stallPut: (w, k, n, cost) => { const { t } = w, S = t.stall; if (!S?.open || !canStall(t) || !key(k) || !int(n, 1, FULL) || !int(cost, 1, RICH)) return null; const i = S.list.findIndex(o => o[0] === k), o = S.list[i], m = Math.min(n - (o?.[1] || 0), spare(t, k));
    if (o) { o[2] = cost; if (n < o[1]) recall(t, i, o[1] - n); } if (m > 0 ? !offer(t, k, m, cost) : !o) return null; w.tell({ do: 'vend' }); return { ok: true }; },
  /** what stands on the sign; '' = the usual */
  stallName: ({ t }, s) => { if (typeof s !== 'string' || s.length > 400) return false; const q = signed(s); if (q) t.sign = q; else delete t.sign; return true; },
  stallBack: ({ t }, k) => { const i = key(k) && t.stall ? t.stall.list.findIndex(o => o[0] === k) : -1; return i >= 0 && recall(t, i); },
  /** a merchant buys: n of it, c coins for one. The same word again changes the wish for that thing. What it costs is put aside at once (trade.js); who sells to him is the affair of server/deal.mjs */
  wantPut: ({ t }, k, n, c) => key(k) && int(n, 1, FULL) && int(c, 1, RICH) && want(t, k, n, c),
  wantBack: ({ t }, k) => key(k) && unwant(t, k),
  /** the coins that lay there */
  till: ({ t }) => collect(t),
  /** packs up. { all: false = the bag was too full, some of it stays, coins, n: how many lots there were, back: the coins that were put aside for wishes } */
  stallDown: ({ t }) => { const S = t.stall; if (!S) return null; const m = S.till, n = S.list.length, a = aside(S), all = closeStall(t); return { coins: m - (t.stall?.till || 0), n, all, back: a - aside(t.stall) }; },
});
/** does somebody who has to sit behind his goods do so */
export const minds = w => { const S = w.t.stall; return !!S?.open && S.land === w.land && gap(w, S.at[0], S.at[1]) < SIT; };
/** Customers come whether the owner looks or not. On the server only: a page without one does it by itself (stall.js) */
TICKS.push(w => { const { t } = w, S = t.stall; if (!S?.open || !canStall(t)) return false; const now = w.now(), dt = (now - S.when) / 1000; if (!(dt >= 0)) { S.when = now; /* written down by a clock that was wrong */ return false; } const here = S.land === w.land && dt < 60; if (dt < (here ? BEAT : IDLE)) return false; if (S.rug && !(minds(w) && here)) { /* nobody sells for him while he is away from his cloth */ S.when = now; return false; }
  const g = stats(t).gold, L = here ? serve(t, dt, g, w.rnd) : catchUp(t, now, g, w.rnd); S.when = now; if (L.length) w.hero?.push({ ev: [{ t: 'sold', L, slept: dt >= 60 }] }); return false; });

// ---- travellers made up by the game, who wait at the fountain with something to swap. Whoever plays has his own three: what is in their bags is not for the page to say
const MEN = new WeakMap(), CREW = ['มาลี', 'ภูผา'] /* the two who may walk along have names of the same kind */;
const menOf = w => { if (!w.game) { let L = MEN.get(w.t); if (!L) MEN.set(w.t, L = [null, null, null]); return L; } /* a page that is loaded again meets the same three */ const M = w.game.men ||= new Map(), id = `${w.hero.id} ${w.t.id}`; let e = M.get(id); if (!e) { if (M.size > 5000) for (const [k, q] of M) if (q.at < w.now() - 36e5) M.delete(k); M.set(id, e = { L: [null, null, null] }); } e.at = w.now(); return e.L; };
add({
  /** the one in place i (0..2). Somebody else is there when his time is up. { id, v: who he is and what he has, left: ms he still waits } */
  stranger: (w, i) => { if (!int(i, 0, 2)) return null; const L = menOf(w), now = w.now(); let m = L[i]; if (!m || m.until <= now) { const others = L.filter((q, j) => q && j !== i); let v; do v = visitor(w.lv, w.rnd); while (v.job === 'merchant' || CREW.includes(v.name) || others.some(q => q.v.name === v.name || q.v.job === v.job)); m = L[i] = { id: Math.floor(w.rnd() * 1e9), v, until: now + (200 + w.rnd() * 200) * 1000 }; } return { id: m.id, v: m.v, left: m.until - now }; },
  /** give against get with that very one. { v: what he has now }, or null */
  swapwith: (w, id, give, get) => { const m = Number.isSafeInteger(id) && w.land === 'home' && gap(w, ...SQUARE) < 30 && menOf(w).find(q => q?.id === id), a = m && fitOffer(give), b = m && fitOffer(get), { t } = w; if (!a || !b || (!a.gold && !b.gold && !Object.keys(a.items).length && !Object.keys(b.items).length)) return null;
    if (!judge(m.v, a, b).ok || !covers(t, a) || !fitsIn(t, b, a) || !covers(m.v, b) || !swap(m.v, b, a)) return null; swap(t, a, b, m.v.name); for (const k in b.items) w.tell({ do: 'get', id: base(k) }); return { v: m.v }; },
}, ['stranger', 'swapwith']);
