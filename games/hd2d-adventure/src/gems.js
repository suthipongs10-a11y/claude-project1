// The crystals of the lands. All day long they come up somewhere, stay for an hour and are gone again: where and when is drawn by lot, and is the same for
// everybody. Whoever is there takes one for himself. Each is a coin for the lady with the crystals in town, and whoever has found one at every place
// of a land, on however many days, has something of it for good: points for attributes, and a name before his own. Rules only.
//
//   t.gem = { n: how many there are to spend, got: { land: [numbers] } the ones he has taken of late (no more than are still up), all: { land: [places] } where he ever found one, done: [lands that are complete] }
import { REALMS } from './realms.js';

/** where they are, in the order the page puts them there (test/gems.mjs and the page compare both). The river land is built by props.js and town.js */
const HOME = [[5.64, -10.23], [2.67, -13.17], [6.5, -27.3], [-17.5, -26], [-1.4, 2.1], [-0.5, 3.2], [-7.6, -8], [5, 18.4], [-15, 20], [-33, 25.6], [15, 33], [12, 45], [-8, 36], [-23, -11], [-38, -2], [-46, 3], [-32, -27], [-44, -44], [-13.4, -45.5], [2, -50], [31, -52], [48, -50], [43, -8], [31, 4], [40, 24], [21, -38.5], [-46, 40], [30, 38], [13.67, -23.1], [-141, 19], [-133, 14], [-86.5, -8.4], [-91, 28], [-96, -21.6], [-134, -28], [-110, -58.6], [-122, -61.5], [-72, 36], [-146, 40], [-138, -41.6]];
export const gemsOf = id => id === 'home' ? HOME : Object.hasOwn(REALMS, id) ? REALMS[id].gems : [];
export const GEM_LANDS = ['home', ...Object.keys(REALMS).filter(id => REALMS[id].gems.length)]; // the fallen pantheon has none: one goes there for a fight

export const HOLD = 9999 /* as many as one can have */, IN_CHEST = 3, NEAR = 11 /* m: so near he has to be, says the server; a rider is fast and the line is slow */;
/** for a land that is complete: crystals at once, points for attributes for good */
export const FULL_GIFT = 20, FULL_POINTS = 2;
/** the names for whoever has completed so many lands */
export const NAMES = [[1, 'นักเก็บคริสตัล', '#9fe8ff'], [5, 'นักสำรวจแดนไกล', '#a8f0c8'], [GEM_LANDS.length, 'ผู้รู้ทุกแดน', '#d9c8ff']];
export const nameStep = n => NAMES.filter(q => n >= q[0]).length;
/** { name, css } or null */
export const nameOf = step => { const q = NAMES[step - 1]; return q ? { name: q[1], css: q[2] } : null; };

/** what the lady gives: [thing, how many at once, crystals]. What tames a creature is worth the more, the rarer it is */
export const WARES = [['berry', 5, 2], ['honey', 5, 3], ['lamp', 1, 5], ['bronze', 1, 4], ['lunar', 1, 20], ['aegis', 1, 50], ['stellar', 1, 75], ['lslime', 1, 12], ['lboar', 1, 15], ['lcrab', 1, 20], ['lshroom', 1, 26], ['lsteed', 1, 34], ['lcactus', 1, 42], ['lelephant', 1, 48], ['lwolf', 1, 50], ['lfrost', 1, 54], ['lsalamander', 1, 62], ['limp', 1, 68], ['ldragon', 1, 80], ['lghost', 1, 84], ['lmare', 1, 90], ['coatfire', 1, 24], ['coatwater', 1, 24], ['coatwind', 1, 24], ['coatearth', 1, 24], ['coatholy', 1, 50], ['sunlamp', 1, 90]];
export const LADY = 'น้องแก้วใส';

/** so long one stays; between it and the next of its lot it is quiet for as long as REST on average, and never twice as long */
export const STAY = 3600e3, REST = 1800e3; const BEAT = STAY + REST;
/* Every land has so many lots that are drawn at the same time. A lot has places of its own, so no two ever want the same one, and goes through all of them in a new order each time before one comes again: nobody waits for ever for the last of his book */
const lotsOf = id => id === 'home' ? 10 : 4;
const dice = (a, b, c) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13 ^ b, 0xc2b2ae35); h = Math.imul(h ^ h >>> 16 ^ c, 0x27d4eb2f); h = Math.imul(h ^ h >>> 15, 0x2545f491); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const seedOf = id => { let h = 7; for (const c of id) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
function shuffled(seed, n, lots, lot, round) { const L = []; for (let i = lot; i < n; i += lots) L.push(i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(dice(seed + lot * 101, round, i) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
/** what is up in a land at a moment: [{ i: place, k: the number of this one, a: since, z: until }], ms by the clock of the server */
export function upNow(id, ms) {
  const n = gemsOf(id).length, lots = lotsOf(id), S = seedOf(id), out = []; if (!n || !(ms > 0)) return out;
  for (let s = 0; s < lots; s++) { const shift = Math.floor(dice(S, s, 1) * BEAT), b = Math.floor((ms + shift) / BEAT), a = b * BEAT - shift + Math.floor(dice(S + s, b, 2) * REST); if (ms < a || ms >= a + STAY) continue; const len = Math.ceil((n - s) / lots), round = Math.floor(b / len), at = b % len, L = shuffled(S, n, lots, s, round); if (at < 2 && L[0] === shuffled(S, n, lots, s, round - 1)[len - 1]) [L[0], L[1]] = [L[1], L[0]]; /* never twice running at one place */ out.push({ i: L[at], k: b * lots + s, a, z: a + STAY }); }
  return out; }
/** has he taken this one already? */
export const took = (t, id, q) => !!t.gem?.got[id]?.includes(q.k);
const list = (v, n) => [...new Set((Array.isArray(v) ? v : []).filter(i => Number.isSafeInteger(i) && i >= 0 && i < n))], isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const lists = q => { const o = {}; if (isObj(q)) for (const id of GEM_LANDS) { const L = list(q[id], gemsOf(id).length); if (L.length) o[id] = L; } return o; };
const lately = q => { const o = {}; if (isObj(q)) for (const id of GEM_LANDS) { const L = list(q[id], Number.MAX_SAFE_INTEGER).slice(-40); if (L.length) o[id] = L; } return o; };
const complete = all => GEM_LANDS.filter(id => all[id]?.length === gemsOf(id).length);
/** a book that is begun: what was found before there was one (found = { land: [numbers] }) counts for the lands, not for the purse */
export function begin(found) { const all = lists(found); return { n: 0, got: {}, all, done: complete(all) }; }
/** out of a save */
export function keepGems(t, q) { if (!isObj(q)) return; const all = lists(q.all), paid = GEM_LANDS.filter(id => Array.isArray(q.paid) && q.paid.includes(id)); t.gem = { n: Math.min(HOLD, Math.max(0, Math.floor(Number(q.n)) || 0)), got: lately(q.got), all, done: complete(all), ...(paid.length && { paid }) }; }
/** whoever begins anew in the same account does not get the ones the traveller before him has just taken, and what was given for a complete land is not given again:
    else one could harvest, trade and begin anew all day. The points and the name are earned as ever. G = the book of the one before */
export function afresh(t, G) { if (!isObj(G)) return; const paid = GEM_LANDS.filter(id => G.done?.includes(id) || G.paid?.includes(id)); t.gem = { n: 0, got: lately(G.got), all: {}, done: [], ...(paid.length && { paid }) }; }
/** another traveller of the same account takes his place: what has been taken lately is taken for him too, and a land pays for its last crystal only one of them */
export function share(t, G) { if (!isObj(G)) return; if (!t.gem) return afresh(t, G); const paid = GEM_LANDS.filter(id => G.done?.includes(id) || G.paid?.includes(id) || t.gem.paid?.includes(id)), a = lately(t.gem.got), b = lately(G.got); t.gem.got = lately(Object.fromEntries(GEM_LANDS.map(id => [id, [...new Set([...(a[id] || []), ...(b[id] || [])])].sort((x, y) => x - y)]))); if (paid.length) t.gem.paid = paid; }
/** the very first time a book is begun. The one who keeps the books says when: the server, or the page where there is none */
export function dawn(t, found) { if (t.gem) return false; t.gem = begin(found); return true; }
/** he picks up the one at place i of a land. slack: so many ms it may have gone or be about to come (the word of a page is a moment old). null = there is none, or not for him any more;
    { n: crystals he got, fresh: never one here before, full: the land is complete now, step: his new name, 0 = none } */
export function pick(t, land, i, ms, slack = 0) {
  const G = t.gem, n = gemsOf(land).length; if (!G || !Number.isSafeInteger(i) || i < 0 || i >= n) return null; const at = m => upNow(land, m).find(q => q.i === i && !took(t, land, q)), q = at(ms) || (slack ? at(ms - slack) || at(ms + slack) : null); if (!q) return null;
  /* those long gone are forgotten: counted from the one he takes, not from a clock, so that the page and the server forget the same */ const lots = lotsOf(land), b = Math.floor(q.k / lots); G.got[land] = [...(G.got[land] || []).filter(k => Math.floor(k / lots) >= b - 1), q.k]; const A = G.all[land] ||= [], fresh = !A.includes(i); if (fresh) A.push(i); let won = 1, full = false, step = 0;
  if (fresh && A.length === n) { const was = nameStep(G.done.length); G.done.push(land); full = true; if (!G.paid?.includes(land)) won += FULL_GIFT; const now = nameStep(G.done.length); if (now > was) step = now; } G.n = Math.min(HOLD, G.n + won); return { n: won, fresh, full, step }; }
/** how often this can be had for what is in the purse */
export const canSwap = (t, w) => Math.floor((t.gem?.n || 0) / w[2]);
