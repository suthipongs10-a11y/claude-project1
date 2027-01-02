// The blacksmith's own work: every weapon and most things to wear can be made from ore, cores and coins. Rules only.
import { ITEMS, IDS, GRADES, join, give, price, prized, markOf, SPOILS } from './wares.js';
import { COATS, elementOf } from './kinds.js';
import { HOLE } from './souls.js';
import { mark } from './ledger.js';

const MATS = [null, { ore: 6, core: 1 }, { ore: 12, tusk: 6, core: 1 }, { ore: 20, flake: 6, core: 4 }, { ore: 30, shard: 10, core: 8 }, { ore: 45, shard: 20, core: 16 }, { ore: 70, shard: 35, core: 34 }, { ore: 110, shard: 60, core: 70 }], COIN = [0, 330, 420, 1300, 3400, 8500, 24000, 64000], SURE = [1, 1, 0.92, 0.84, 0.75, 0.66, 0.58, 0.5];
/* No recipe is made of what a shop sells alone: each asks for at least one core, and those only creatures leave behind. Else a purse full of coins would become a fuller
 * one at the anvil, for ever and as fast as somebody can ask (r28/t/econ.mjs counts all of them) */
/** what can be made: weapons of every class, hats, armour and the like, and things for companions. Never what is as rare as a crystal */
export const MADE = IDS.filter(id => { const I = ITEMS[id]; return !I.god && !I.pro && !I.cash && !I.event && !I.lair && !I.plain && !(I.own && !SPOILS[I.own]) /* only won or given, never made */ && (I.pslot || I.slot && !I.fashion && !I.wing && !prized(id) && I.cls !== 'novice' && !['straw', 'grass'].includes(id)); });
/** the weapons of the ways, by their step */
const WAY_MATS = [null, { ore: 45, shard: 20, core: 16 }, { ore: 62, shard: 30, core: 28 }, { ore: 82, shard: 42, core: 42 }, { ore: 104, shard: 54, core: 60 }, { ore: 130, shard: 70, core: 84 }], WAY_COIN = [0, 9500, 20000, 34000, 50000, 76000], WAY_SURE = [1, 0.66, 0.62, 0.58, 0.54, 0.5];
export const isSmith = t => t.job === 'merchant' && t.adv === true;
/** what may be forged into a weapon: each element there is an oil for, but not the one it has by itself. Nothing for whatever is no weapon */
const OILS = Object.fromEntries(Object.entries(COATS).map(([k, el]) => [el, k])), forges = Object.fromEntries(MADE.map(id => { const I = ITEMS[id]; return [id, I.slot === 'arm' ? Object.keys(OILS).filter(e => e !== elementOf(I.aura)) : []]; }));
export const choices = id => Object.hasOwn(forges, id) ? forges[id] : [];
/** the oil that goes into the fire for an element, and how many of them: it stays for ever, so a strong weapon drinks more */
export const oilFor = (id, el) => choices(id).includes(el) ? [OILS[el], 1 + Math.floor(ITEMS[id].lv / 15)] : null;
/** { gold, need: { what: how many }, sure: chance that it works } ; craft = stats(t).craft, el = the element that is to be forged in, '' = none. null = there is no such work */
export function recipe(id, craft = 0, el = '') { if (el) { const o = oilFor(id, el), r = o && recipe(id, craft); return r ? { ...r, need: { ...r.need, [o[0]]: o[1] } } : null; } const I = ITEMS[id]; if (!MADE.includes(id)) return null; if (I.step) return { gold: WAY_COIN[I.step], need: WAY_MATS[I.step], sure: Math.min(1, WAY_SURE[I.step] + craft * 0.6) }; if (I.tier) return { gold: COIN[I.tier], need: MATS[I.tier], sure: Math.min(1, SURE[I.tier] + craft * 0.6) };
  const n = I.lv, need = { ore: 4 + Math.floor(n / 2), core: Math.ceil(n / 9) }, of = SPOILS[I.own]?.[1]; if (of) need[of] = ITEMS[of].need / 5 * 2 /* the piece of one land: less than half of what the smith in town asks for */; else need[I.pslot ? 'jelly' : I.slot === 'hat' ? 'tusk' : 'herb'] = 4 + Math.floor(n / 6); return { gold: Math.round(price(id) * 0.45 / 10) * 10, need, sure: Math.min(1, 0.95 - n * 0.004 + craft * 0.6) }; }
/** how the grades of a finished piece are shared out. Adds up to 1 */
export function odds(craft = 0) { const k = 1 + craft * 2.5, o = [0, 0.28, 0.13 * k, 0.045 * k, 0.009 * k]; o[0] = Math.max(0, 1 - o[1] - o[2] - o[3] - o[4]); return o; }
/** why it cannot be made, in words; '' = it can */
export function whyMake(t, id, craft = 0, el = '') { if (!isSmith(t)) return 'ต้องเป็นแบล็กสมิธ'; const r = recipe(id, craft, el); if (!r) return 'สร้างไม่ได้'; for (const k in r.need) if ((t.bag[k] || 0) < r.need[k]) return `${ITEMS[k].name}ไม่พอ`; return t.gold < r.gold ? 'เหรียญไม่พอ' : ''; }
/** makes one, and puts the maker's mark on it: the only place where one is written. { ok, key, back } ; a piece that cracks gives half of the material back. null = not possible */
export function make(t, id, craft = 0, rnd = Math.random, el = '') { if (whyMake(t, id, craft, el)) return null; const r = recipe(id, craft, el); t.gold -= r.gold; for (const k in r.need) if (!(t.bag[k] -= r.need[k])) delete t.bag[k];
  if (rnd() >= r.sure) { const back = {}; for (const k in r.need) { const n = Math.floor(r.need[k] / 2); if (n) { give(t, k, n); back[k] = n; } } mark(t, 'crack'); return { ok: false, back }; }
  const o = odds(craft); let q = rnd(), g = 0; for (let i = GRADES.length - 1; i > 0; i--) if ((q -= o[i]) < 0) { g = i; break; } const key = join(id, g, 0, [], markOf(t.name, el), rnd() >= HOLE); give(t, key); mark(t, 'make'); return { ok: true, key }; }
