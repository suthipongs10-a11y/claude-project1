// The orders of the week. A scholar in town collects what the foes of every land leave behind: three things a week, chosen by the number of the week and by how
// strong one is, the same for everybody of that strength. They give what lies in every bag a use, week after week, and pay in ore. Rules only: the window is
// cargo_ui.js, the act (deliver) stands in acts_goods.js.
//
//   t.fair.cargo = { w: the week, b: the band its orders were taken from, d: which are delivered, one bit each }     it belongs to the account, as the store room does:
//   four travellers, or one made anew every day, have one set of orders between them
import { fairOf } from './trade.js';
import { dayOf } from './bond.js';
import { ITEMS, FULL, take } from './items.js';
import { pocket, kinds, roomOf } from './trade.js';
import { climb, TOP } from './jobs.js';
import { HOLD } from './gems.js';
import { mark } from './ledger.js';

export const SCHOLAR = 'ปราชญ์นักเดินทาง', FROM = 10 /* the level from which he has work for one */, ALL = 7;
/** [from this level, how many of each, what may be asked for (foes of that strength drop it), what the three pay, what comes on top with the last] */
export const BANDS = [
  [10, 15, ['jelly', 'tusk', 'claw', 'honey', 'fungus', 'shard', 'meat'], [['bronze', 2], ['bronze', 2], ['lunar', 1]], ['lunar', 2]],
  [20, 20, ['fungus', 'herb', 'meat', 'flake', 'chili'], [['bronze', 3], ['lunar', 1], ['lunar', 1]], ['aegis', 1]],
  [35, 25, ['meat', 'flake', 'chili', 'shard', 'jelly'], [['lunar', 1], ['lunar', 2], ['aegis', 1]], ['aegis', 2]],
  [50, 30, ['shard', 'honey', 'meat', 'claw', 'flake'], [['lunar', 2], ['aegis', 1], ['aegis', 1]], ['stellar', 1]],
  [65, 40, ['honey', 'meat', 'claw', 'flake', 'shard'], [['aegis', 1], ['aegis', 1], ['stellar', 1]], ['stellar', 2]],
  [80, 50, ['claw', 'shard', 'meat', 'honey'], [['aegis', 1], ['aegis', 2], ['stellar', 1]], ['dragonite', 1]],
  [100, 60, ['shard', 'meat', 'chili', 'honey'], [['aegis', 2], ['stellar', 1], ['stellar', 1]], ['dragonite', 1]],
];
/** crystals for each, and more with the last; this share of a level's bar for each */
export const GEMS = 3, GEMS_ALL = 6, SHARE = 0.01;
/** the number of the week: they begin on Monday, at midnight in Thailand */
export const weekNo = now => Math.floor((dayOf(now) - 4) / 7);
/** ms until the next one */
export const untilNext = now => ((weekNo(now) + 1) * 7 + 4) * 864e5 - 7 * 36e5 - now;
export const bandOf = lv => { let b = -1; for (let i = 0; i < BANDS.length; i++) if (lv >= BANDS[i][0]) b = i; return b; };
const dice = (a, b, c) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13 ^ b, 0xc2b2ae35); h = Math.imul(h ^ h >>> 16 ^ c, 0x27d4eb2f); h = Math.imul(h ^ h >>> 15, 0x2545f491); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
/** the three of a week for a band: [{ id, n, pay: [thing, how many] }] */
export function ordersOf(week, b) { const [, n, pool, pay] = BANDS[b], L = [...pool]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(dice(week, b + 1, i) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return pay.map((q, i) => ({ id: L[i], n, pay: q })); }
/** how it stands: { w, b, d, L }, or null = he has no work for one yet. The band stays what it was from the first delivery on, however one grows meanwhile */
export function cargo(t, lv, now) { const w = weekNo(now), c = t.fair?.cargo, on = c?.w === w && c.d > 0 && Number.isSafeInteger(c.b) && !!BANDS[c.b], b = on ? c.b : bandOf(lv); return b < 0 ? null : { w, b, d: on ? c.d : 0, L: ordersOf(w, b) }; }
/** what one learns from one of them. A great one who does the work of small ones learns as much as they do */
export const lore = (lv, b) => lv >= TOP ? 0 : Math.round(climb(Math.min(lv, (BANDS[b + 1]?.[0] ?? TOP) - 1)) * SHARE);
/** so many of a thing can be given away. keep = { id: so many are wanted for an errand } */
export const free = (t, id, keep = {}) => Math.max(0, (t.bag[id] || 0) - (keep[id] || 0));
/** number i of the week is handed over. w, b = the week and the band as the page sees them: around midnight, or a level later, it might be about something else.
 *  null = not possible, else { pay: [[thing, how many], ...], gems, xp, all: was it the last one, sent: something went to the store room } */
export function deliver(t, lv, now, i, w, b, keep = {}) {
  const c = cargo(t, lv, now), q = c?.L[i]; if (!q || c.w !== w || c.b !== b || c.d & 1 << i || free(t, q.id, keep) < q.n || !fits(t, c, i) || !take(t, q.id, q.n)) return null;
  const d = c.d | 1 << i, all = d === ALL, pay = [q.pay, ...(all ? [BANDS[b][4]] : [])], gems = t.gem ? GEMS + (all ? GEMS_ALL : 0) : 0; let sent = false; fairOf(t).cargo = { w, b, d };
  for (const [id, n] of pay) if (pocket(t, id, n)) sent = true; if (gems) t.gem.n = Math.min(HOLD, t.gem.n + gems); mark(t, 'cargo'); return { pay, gems, xp: lore(lv, b), all, sent }; }
/** is there room for all that he is paid: of each kind he can hold only so many, in the bag or, when that has no place for another kind, in the store room */
export function fits(t, c, i) { const L = {}; for (const [id, n] of [c.L[i].pay, ...((c.d | 1 << i) === ALL ? [BANDS[c.b][4]] : [])]) L[id] = (L[id] || 0) + n; const full = kinds(t.bag) >= roomOf(t); return Object.keys(L).every(id => ((full && !(id in t.bag) ? t.store?.[id] : t.bag[id]) || 0) + L[id] <= FULL); }
/** out of a save */
export const keepCargo = q => q && typeof q === 'object' && Number.isSafeInteger(q.w) && q.w > 0 && Number.isSafeInteger(q.b) && BANDS[q.b] && q.d > 0 && q.d <= ALL ? { w: q.w, b: q.b, d: Math.floor(q.d) } : null;
export const isAsked = id => !!ITEMS[id] && BANDS.some(q => q[2].includes(id));
