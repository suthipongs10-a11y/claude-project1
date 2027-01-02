// Everything a traveller can do that changes what he owns: money, things, levels, companions. Each act is one entry in ACTS and works only on
// numbers, so the same line runs in two places: in the page, at once, and on the game's own server (server/hero.mjs), whose word counts.
//
//   act(w, 'wear', ['iron'])       w = the world of one traveller:
//     w.t  the traveller (items.js)        w.lv, w.exp            its level
//     w.rnd()  dice                        w.now()                milliseconds
//     w.near(who, r)  is he close to a townsman of that name (or RegExp)? The page always says yes, it shows no button otherwise
//     w.grow(e)  experience                w.tell(ev)             something happened that an errand or a companion may be waiting for; what they make of it comes back
//     w.cry(kind, thing)  news for everybody                       w.server  true on the server
//     w.lent  his strength is only lent to him just now
//
// What comes back is what the window needs; null, false, undefined or words (why not) = nothing has changed. An act looks at each of its arguments
// itself: they may come from a stranger. The names in ASKS need dice, or something that belongs to several people: there the page waits for the answer.
import { ebb } from './tonic.js';
import { ITEMS, item, valid, wear, eat, coat, tonic, forge, quote, bore, hallow, setSoul, plus, wornAt } from './items.js';
import { PEAK, bigHole } from './deeds.js';
import { DISHES, dine, digest } from './food.js';
import { climb, TOP } from './jobs.js';

export const ACTS = Object.create(null), ASKS = new Set(), TICKS = [];
/** STORIES: (w, ev) => list of { id, step, now, of, over, end } or nothing: what an errand, a companion, an egg make of something that has happened. RISES: (w) => what a new level brings */
export const STORIES = [], RISES = [];
/** tells all of them; what the errands say about it comes back */
export const told = (w, ev) => STORIES.flatMap(f => f(w, ev) || []);
/** adds acts; asks = the names of those that only the server can decide */
export const add = (o, asks = []) => { for (const k in o) ACTS[k] = o[k]; for (const k of asks) ASKS.add(k); };
export const act = (w, name, args = []) => typeof name === 'string' && name in ACTS ? ACTS[name](w, ...args) : null;
/** did it change something */
export const done = r => !!r && typeof r !== 'string';

// ---- arguments
export const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, key = k => typeof k === 'string' && k.length < 80 && valid(k);
/** is it in the bag */
export const holds = (t, k, n = 1) => key(k) && Object.hasOwn(t.bag, k) && t.bag[k] >= n;

// ---- experience
/** how much of a foe's worth somebody of level lv learns from it */
export const lesson = (lv, foe, toil) => Math.min(1, toil(lv + 5) / toil(foe)) * Math.min(1, Math.max(0.12, 1.6 - (lv - foe) * 0.12));
/** o = { lv, exp } learns e. Returns how many levels it went up */
/** what it costs to lose the last HP: this share of the bar of the level, from this level on. No level is ever lost for it, and at the top there is nothing left to lose */
export const LAPSE = 0.01, FRAIL = 20;
export const lapse = (lv, exp) => lv < FRAIL || lv >= TOP ? 0 : Math.min(Math.max(0, exp), Math.round(climb(lv) * LAPSE));
export function grow(o, e) { if (!(e > 0)) return 0; if (o.lv >= TOP) { o.exp = 0; return 0; } let n = 0; o.exp += e; while (o.lv < TOP && o.exp >= climb(o.lv)) { o.exp -= climb(o.lv); o.lv++; n++; } if (o.lv >= TOP) o.exp = 0; return n; }

// ---- the bag
export const SMITH = 'ช่างตีเหล็ก';
add({
  /** on or off. on is said as well, so that the same word heard twice does no harm */
  wear: ({ t, lv }, k, on) => { if (!holds(t, k) || typeof on !== 'boolean' || !item(k)?.slot) return false; return !!wornAt(t, k) === on ? true : wear(t, k, lv); },
  eat: ({ t, lv }, id) => own(ITEMS, id) && ITEMS[id].eat && !(ITEMS[id].eat.lv > lv) && holds(t, id) ? eat(t, id) : null,
  dine: (w, id) => { const r = own(DISHES, id) && holds(w.t, id) ? dine(w.t, id) : null; if (r) w.tell({ do: 'eat', id }); return r; },
  coat: ({ t }, id) => !own(ITEMS, id) || !ITEMS[id].coat ? false : !t.arm ? 'ต้องถืออาวุธก่อน' : holds(t, id) && coat(t, id),
  tonic: ({ t }, id) => own(ITEMS, id) && ITEMS[id].tonic && holds(t, id) ? tonic(t, id) : false,
  /** { key: what the thing is called now }. Bare words would mean 'no' (done) */
  set: ({ t }, k, gem) => { const r = key(k) && key(gem) ? setSoul(t, k, gem) : null; return r ? { key: r } : null; },
  /* paid = the price his page has shown him: from +7 on it went up once, and nobody pays what he has not seen */ forge: (w, k, boost = null, paid) => { if (!holds(w.t, k) || (boost !== null && !(key(boost) && ITEMS[boost]?.boost)) || !w.near(SMITH, 5.5) || (plus(k) >= 6 && paid !== quote(w.t, k)?.gold)) return null; const r = forge(w.t, k, boost, w.rnd); if (r?.ok) { if (plus(r.key) === PEAK) w.cry('plus', r.key); w.tell({ do: 'forge' }); } return r; },
  /** bores a hole into a thing that has none. Everybody hears of it when it is something that few have */
  /** the hat of a boss in the fire of the Gods, and another piece of its dress with it. Everybody hears of that */
  hallow: (w, k, gift) => { const r = holds(w.t, k) && key(gift) && w.near(SMITH, 5.5) ? hallow(w.t, k, gift) : null; if (r) w.cry('hallow', r.key); return r; },
  bore: (w, k) => { const r = holds(w.t, k) && w.near(SMITH, 5.5) ? bore(w.t, k, w.rnd) : null; if (r?.ok && bigHole(r.key)) w.cry('bore', r.key); return r; },
}, ['forge', 'bore', 'hallow']);
/** the page has said nothing for a while: it is hidden, and there the world stands still. Everybody who looks at it says every two seconds where he is; what the browser answers by itself does not count */
export const asleep = w => { const l = w.hero?.p?.line?.wire; return !!l && Date.now() - l.said > 8000; };
TICKS.push((w, dt) => { if (asleep(w)) return false; const { t } = w; let on = digest(t, dt); if (t.coat && (t.coat[1] -= dt) <= 0) { t.coat = null; on = true; } return ebb(t, dt) || on; });

// ---- the same traveller in two places
const plain = v => typeof v === 'object' && v !== null && !Array.isArray(v);
/** what has to be told so that a becomes b: [[path, value], [path] = gone, [path, null, n] = a list that has only n left] */
export function diff(a, b, path = [], out = []) {
  if (plain(a) && plain(b)) { for (const k in a) if (b[k] === undefined && a[k] !== undefined) out.push([[...path, k]]); for (const k in b) if (b[k] !== undefined) if (a[k] === undefined) out.push([[...path, k], b[k]]); else diff(a[k], b[k], [...path, k], out); return out; }
  if (Array.isArray(a) && Array.isArray(b)) { if (b.length < a.length) out.push([path, null, b.length]); for (let i = 0; i < b.length; i++) if (i >= a.length) out.push([[...path, i], b[i]]); else diff(a[i], b[i], [...path, i], out); return out; }
  if (a !== b && !(a !== a && b !== b)) out.push([path, b]); return out; }
const copy = v => typeof v === 'object' && v !== null ? JSON.parse(JSON.stringify(v)) : v;
/** makes it so, inside the same objects: windows, books and companions go on holding what they hold. all = d is the whole traveller, not a list */
export function patch(t, d) { for (const q of d) { const [p, v] = q; let o = t; for (let i = 0; i < p.length - 1 && o; i++) o = o[p[i]]; if (!o) continue; const k = p.at(-1); if (q.length === 1) delete o[k]; else if (q.length === 3) { const L = p.length ? o[k] : o; if (Array.isArray(L)) L.length = q[2]; } else o[k] = copy(v); } return t; }
/** clocks run in both places and are never quite the same: they do not count when the two are compared */
export const LOOSE = new Set(['meal', 'coat', 'tonic', 'food', 'bond', 'pat', 'gift', 'dug', 'spared', 'reborn', 'show', 'old', 'off', 'news', 'grew', 'hen', 'chic', 'paths', 'track', 'woke', 'read', 'when', 'autoT']);
const text = v => Array.isArray(v) ? '[' + v.map(text).join() + ']' : plain(v) ? '{' + Object.keys(v).filter(k => v[k] !== undefined && !LOOSE.has(k)).sort().map(k => k + ':' + text(v[k])).join() + '}' : JSON.stringify(v) ?? 'null';
/** a short number for all of it */
export const sum = (t, lv) => { let h = 2166136261 ^ lv; const s = text(t); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
