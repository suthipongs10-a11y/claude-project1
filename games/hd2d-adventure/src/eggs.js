// Eggs: everything that can be won over comes as an egg. An egg is a thing in the bag like any other (it can be sold, put on a stall and
// swapped), its grade is in its key, and what is inside shows only when it is hatched. Rules only; the nests are shown by nest.js.
//
// A traveller's  nest: [[key of the egg, lamp (1 | 2), warmth], ...]   hatched: how many so far   dex: { kind: best grade hatched + 1 }
//   eggs: throws that held since the last egg of an epic grade
import { ITEMS, GRADES, FULL, split, join, item, give, take } from './wares.js';
import { PETS, PET, YARD, TRAIT, egg, tame, adopt } from './pets.js';
import { rides } from './riding.js';
import { mark } from './ledger.js';

/** what an egg takes, in points of warmth: the nests get one a second while one plays, and more for every foe and every step */
export const need = key => { const [, g] = split(key), k = item(key).egg; return 60 + PETS[k].lv * 9 + g * 60; }, WARM = { foe: 6, metre: 0.06 };
/** how many nests there are: the more you have hatched, the more you can look after */
export const NESTS = [0, 3, 10], nests = t => NESTS.filter(n => t.hatched >= n).length;
export const isEgg = key => !!item(key)?.egg, eggsOf = t => Object.keys(t.bag).filter(isEgg).sort((a, b) => split(b)[1] - split(a)[1] || PETS[item(b).egg].lv - PETS[item(a).egg].lv);
/** the lamps: how much warmth one saves, and how often the creature comes out a grade better than its egg */
export const LAMPS = { lamp: { n: 1, need: 1, up: 0 }, sunlamp: { n: 2, need: 0.5, up: 0.35 } }, LAMP = [null, 'lamp', 'sunlamp'];

// ---- the grade of an egg that was just won
/** chances of the five grades. hit = how well the throw was timed (0..3), lv = level of the creature */
export function eggShares(lv, hit = 1) { const k = [0.6, 1, 1.5, 2.2][hit] * (1 + lv / 90), o = [0, Math.min(0.45, 0.25 * k), Math.min(0.25, 0.09 * k), Math.min(0.1, 0.022 * k), Math.min(0.03, 0.005 * k)]; o[0] = 1 - o[1] - o[2] - o[3] - o[4]; return o; }
/** after so many eggs without an epic one the next is sure to be one */
export const PITY = 25;
/** what is inside the orb: the key of the egg, already in the bag. null = no room */
export function lay(t, k, lv, hit, rnd = Math.random) { if (!tame(k)) return null; const s = eggShares(lv, hit); let r = rnd(), g = 0; for (let i = 4; i > 0; i--) if ((r -= s[i]) < 0) { g = i; break; } if (g < 3 && t.eggs + 1 >= PITY) g = 3; const key = join(egg(k), g); if ((t.bag[key] || 0) >= FULL) return null; t.eggs = g >= 3 ? 0 : t.eggs + 1; give(t, key); mark(t, 'catch'); return key; }

// ---- the nests
export const whyNest = (t, key, lamp = 'lamp') => !isEgg(key) || !t.bag[key] ? 'ไม่มีไข่ใบนี้ในกระเป๋า' : t.nest.length >= nests(t) ? `รังเต็มแล้ว${nests(t) < NESTS.length ? ` ฟักครบ ${NESTS[nests(t)]} ตัวจะได้รังเพิ่ม` : ''}` : !t.bag[lamp] ? `ต้องมี${ITEMS[lamp].name}` : '';
/** puts an egg into a free nest under a lamp; the lamp is used up */
export function brood(t, key, lamp = 'lamp') { if (!Object.hasOwn(LAMPS, lamp) || whyNest(t, key, lamp)) return false; take(t, key); take(t, lamp); t.nest.push([key, LAMPS[lamp].n, 0]); mark(t, 'nest'); return true; }
const lampOf = n => LAMPS[LAMP[n[1]]] || LAMPS.lamp;
export const needOf = n => Math.round(need(n[0]) * lampOf(n).need), share = n => Math.min(1, n[2] / needOf(n)), ready = n => n[2] >= needOf(n);
/** warmth for all nests: the indexes of those that got ready just now */
export function warm(t, v) { const out = []; if (v > 0) t.nest.forEach((n, i) => { if (ready(n)) return; n[2] = Math.min(needOf(n), n[2] + v); if (ready(n)) out.push(i); }); return out; }
/** the egg goes back into the bag; the lamp is gone */
export function unnest(t, i) { const n = t.nest[i]; if (!n || (t.bag[n[0]] || 0) >= FULL) return false; give(t, n[0]); t.nest.splice(i, 1); mark(t, 'unnest'); return true; }
export const whyHatch = (t, i) => !t.nest[i] ? 'รังนี้ว่างอยู่' : !ready(t.nest[i]) ? 'ไข่ยังอุ่นไม่พอ' : t.pets.length >= YARD ? `คอกเต็มแล้ว (${YARD} ตัว) ปล่อยบางตัวก่อน` : '';
/** the level it comes out of the egg with: what is great in the wild is a child in the nest, and has to be raised */
export const young = k => { const lv = PETS[k].lv; return lv < 10 ? lv : Math.ceil(lv / 2); };
/** opens it: { p: the companion, k, g, up: it came out better than its egg, first: the first of its kind, best: its best grade so far, room: a new nest } or null. mine = level of the owner */
export function hatch(t, i, mine = 1, rnd = Math.random) {
  if (whyHatch(t, i)) return null; const n = t.nest[i], [, g0] = split(n[0]), k = item(n[0]).egg, up = g0 < 4 && rnd() < lampOf(n).up, g = g0 + (up ? 1 : 0), was = t.dex[k] || 0, room0 = nests(t);
  t.nest.splice(i, 1); const p = adopt(t, k, Math.min(young(k), Math.max(1, mine)), g, TRAIT[Math.min(TRAIT.length - 1, Math.floor(rnd() * TRAIT.length))]); t.hatched++; t.dex[k] = Math.max(was, g + 1); if (rides(k) && t.mount < 0) t.mount = t.pets.length - 1; return { p, k, g, up, first: !was, best: g + 1 > was, room: nests(t) > room0 }; }

// ---- the egg book: everything ever hatched makes the collector a little stronger
export const dexCount = t => PET.filter(k => t.dex[k]).length, dexStars = t => PET.reduce((s, k) => s + Math.max(0, (t.dex[k] || 0) - 1), 0);
export const dexGives = t => { const n = dexCount(t), s = dexStars(t); return { ...(n ? { hearts: 0.04 * n } : {}), ...(s ? { luck: 0.004 * s, might: 0.001 * s } : {}) }; };

/** out of a save: t is the clean traveller (with its pets and its bag), q what was stored. Whoever had companions before there were eggs has them in the book, and finds two lamps to begin with */
export function keepEggs(t, q) {
  const n = v => Math.min(99999, Math.max(0, Math.floor(Number(v)) || 0)), d = q.dex && typeof q.dex === 'object' ? q.dex : {}; t.hatched = n(q.hatched); t.eggs = Math.min(PITY, n(q.eggs));
  for (const k of PET) { const v = Object.prototype.hasOwnProperty.call(d, k) ? Math.min(5, n(d[k])) : 0; if (v) t.dex[k] = v; } for (const p of t.pets) t.dex[p.k] = Math.max(t.dex[p.k] || 0, (p.g || 0) + 1);
  for (const e of (Array.isArray(q.nest) ? q.nest : []).slice(0, NESTS.length)) if (Array.isArray(e) && isEgg(e[0])) { const o = [e[0], e[1] === 2 ? 2 : 1, 0]; o[2] = Math.min(needOf(o), Math.max(0, Number(e[2]) || 0)); t.nest.push(o); }
  if (q.hatched === undefined && (t.pets.length || q.tales?.friend)) give(t, 'lamp', 2); }
export { GRADES };
