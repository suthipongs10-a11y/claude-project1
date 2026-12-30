// What the people of a guild give to it and what they get for that: the things that count, the guild coins, and the shop where these are worth something.
// Rules only, the same for the page and for the server. What the guild itself has of it (its pot, its skills) stands in clan.js; the window is banner.js.
//
// A thing that is given away is gone. It is worth so many points: the pot of the guild gets them, the guild gets them for its level, and the giver gets as many guild
// coins. They lie beside the wishes to the market in t.fair, which belongs to all travellers of an account together: t.fair.coin = { n: coins, d: the day he last gave,
// u: how much he has given on it }. Whoever leaves his guild keeps them, but only somebody in a guild finds the shop open.
import { ITEMS, base, spare, give, FULL, RICH } from './wares.js';
import { fairOf, word } from './trade.js';
import { DAILY } from './clan.js';
import { mark } from './ledger.js';

/** so many crystals of the oath it takes to found a guild, besides the coins and the level (clan.js) */
export const OATHS = 3, PURSE = 1e7;
/** what counts: thing -> [so many of it at a time, points for them]. About a point for what is worth 150 coins; the crystals of the oath are worth more here than anywhere else */
export const GIFTS = { oath: [1, 30], stellar: [1, 10], aegis: [1, 6], lunar: [1, 2], dragonite: [1, 50], divinite: [1, 200], bronze: [3, 1], core: [1, 1], meat: [10, 1], fungus: [10, 1], chili: [10, 1], flake: [10, 1], ore: [10, 1] }, GIFTED = Object.keys(GIFTS);
const good = (k, n, c, l = 1, once = false) => ({ id: base(k), k, n, c, l, ...(once ? { once } : {}) });
/** the shop: k = what one gets, n = how many of it, c = guild coins, l = from which level of the guild on, once = one is enough. Always dearer than what the same thing brings when it is given */
export const STALL = [good('guildcape.2', 1, 800, 1, true), good('guildring.2', 1, 600, 1, true), good('pactcape.3', 1, 3000, 3, true), good('pactring.3', 1, 2400, 3, true), good('lunar', 5, 30), good('aegis', 1, 18), good('stellar', 1, 30, 2), good('dragonite', 1, 140, 3), good('divinite', 1, 600, 5)];

const int = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
/** a day of the game ends at midnight in Bangkok */
export const dayOf = now => Math.floor((now + 7 * 36e5) / 864e5);
export const coinsOf = t => t?.fair?.coin?.n || 0;
const purse = t => fairOf(t).coin ||= { n: 0, d: 0, u: 0 };
/** how much more he can give today */
export const left = (t, now) => { const c = t?.fair?.coin; return c && c.d === dayOf(now) ? Math.max(0, DAILY - c.u) : DAILY; };
/** what n of a thing are worth; 0 = not one full portion */
export const pointsOf = (k, n) => Object.hasOwn(GIFTS, k) && int(n) && n % GIFTS[k][0] === 0 ? n / GIFTS[k][0] * GIFTS[k][1] : 0;
/** the most of a thing that can be given now: what he has, in full portions, and no more than the day allows */
export const mostOf = (t, k, now) => { const [per, p] = GIFTS[k]; return Math.min(Math.floor(spare(t, k) / per), Math.floor(left(t, now) / p)) * per; };

/** things and coins leave him and stand in a wish until it is known whether they count: { op, do: 'guild', c: coins, L: [[thing, how many], ...], u: points }. null = he has not got them */
export function toGuild(t, { c = 0, L = [], u = 0 }) {
  if (t.gold < c || L.some(([k, n]) => !int(n) || spare(t, k) < n) || fairOf(t).out.length > 30) return null; t.gold -= c; for (const [k, n] of L) if (!(t.bag[k] -= n)) delete t.bag[k];
  const o = { op: word(), do: 'guild', c, ...(L.length ? { L } : {}), ...(u ? { u } : {}) }; fairOf(t).out.push(o); mark(t, 'guild'); return o; }
/** the answer: ok = it counts, and he gets his guild coins; else all of it comes back. The same answer twice does nothing */
export function fromGuild(t, o, ok, now) {
  const F = fairOf(t), w = F.out.find(e => e.op === o.op); if (!w) return false; F.out = F.out.filter(e => e !== w); const u = int(w.u);
  if (ok) { if (u) { const c = purse(t), d = dayOf(now); if (c.d !== d) { c.d = d; c.u = 0; } c.u = Math.min(DAILY, c.u + u); c.n = Math.min(PURSE, c.n + u); } return true; }
  t.gold = Math.min(RICH, t.gold + (w.c || 0)); for (const [k, n] of w.L || []) { const m = Math.min(n, FULL - (t.bag[k] || 0)); if (m > 0) give(t, k, m); if (n > m) t.store[k] = Math.min(FULL, (t.store[k] || 0) + n - Math.max(0, m)); } mark(t, 'guild'); return true; }

/** has he one of these already */
export const got = (t, q) => !!q.once && [t.bag, t.store || {}].some(o => Object.keys(o).some(k => base(k) === q.id));
/** why he cannot have this; '' = he can. n = how many portions */
export const whyNot = (t, q, n = 1) => !t.guild ? 'ต้องอยู่ในกิลด์ก่อน' : t.guild.l < q.l ? `กิลด์ต้องเลเวล ${q.l}` : got(t, q) ? 'มีชิ้นนี้อยู่แล้ว' : coinsOf(t) < q.c * n ? 'เหรียญกิลด์ไม่พอ' : (t.bag[q.k] || 0) + q.n * n > FULL ? 'กระเป๋าเต็มแล้ว' : '';
/** buys n portions; c = what the page said they cost. Returns the coins it took, 0 = no */
export function trade(t, id, n, c) { const q = STALL.find(q => q.id === id); if (!q || !int(n) || n > (q.once ? 1 : 20) || c !== q.c * n || whyNot(t, q, n)) return 0; t.fair.coin.n -= c; give(t, q.k, q.n * n); mark(t, 'guildshop'); return c; }
for (const k of [...GIFTED, ...STALL.map(q => q.id)]) if (!ITEMS[k]) throw new Error('bond: ' + k);
