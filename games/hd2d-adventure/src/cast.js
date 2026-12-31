// The travellers of one account: up to four, or six with the slots of the shop for diamonds, of whom one is played at a time. Rules only, the same for the page and for the server.
//
//   saves.me    = the one who is played, or was played last; everything that asks for "the traveller" means him
//   saves.cast  = { at: the slot he stands in, 0 to 5, L: { slot: save } the others, box: what belongs to the account while there is nobody who could hold it }
//
// The storehouse, the letters and diamonds, the wishes to the market and the crystals taken of late belong to all of them together. They always lie with the one
// who is played (so everything that works with them finds them where it always did) and change hands when another one takes his place: they are never there twice.
import { fresh, revive, look, VERSION } from './items.js';
import { afresh, dawn, share } from './gems.js';

export const SEATS = 4, /** so many more can be bought (premium.js) */ MORE = 2, TOP = SEATS + MORE;
const isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), level = q => Math.min(120, Math.max(1, Math.floor(+q?.l?.[0]) || 1));
export const isSeat = n => Number.isInteger(n) && n >= 0 && n < TOP;
/** the book of the slots, whoever wrote it. A save from before there were slots has one traveller, and he stands in the first */
export function castOf(S) { const c = isObj(S.cast) ? S.cast : S.cast = {}; if (!isSeat(c.at)) c.at = 0; if (!isObj(c.L)) c.L = {}; if (!isObj(c.box)) delete c.box; for (const k of Object.keys(c.L)) if (!isSeat(+k) || !isObj(c.L[k]?.t)) delete c.L[k]; /* never two in one place */ if (S.me && c.L[c.at]) { const free = [0, 1, 2, 3, 4, 5].find(i => !c.L[i]); if (free !== undefined) c.at = free; } return c; }
/** how many slots this account has: what it has bought stands with its diamonds. Nobody who stands in one is ever left out */
export const seatsOf = S => { const { at, L } = castOf(S), have = postIn(S)?.have; return Math.max(SEATS + Math.min(MORE, Array.isArray(have) ? have.filter(i => i === 'seat').length : 0), 1 + Math.max(S.me?.t ? at : 0, ...Object.keys(L).map(Number))); };
/** who stands where: a save, or null for an empty slot */
export function seats(S) { const { at, L } = castOf(S); return Array.from({ length: seatsOf(S) }, (_, i) => i === at && S.me?.t ? S.me : L[i] || null); }
export const freeSeat = S => seats(S).findIndex(q => !q);
/** what the first page has to know of one of them, and no more */
export function brief(q) { if (!q?.t) return null; const lv = level(q), t = q.t.v === VERSION ? q.t : revive(q.t, lv); return t && { id: t.id, name: t.name, lv, job: t.job || null, adv: !!t.adv, god: !!t.god, sex: t.sex, land: typeof q.r === 'string' ? q.r : 'home', at: +q.d?.[1] || 0, look: look(t) }; }
/** the same of all of them: { at, L: [four of these or more, or null] } */
export const briefs = S => { const L = seats(S).map(q => { try { return brief(q); } catch { return null; } }); return { at: castOf(S).at, L }; };

/** a traveller of an older version is brought up to date before anything changes hands: the names of things may have changed in between */
const today = q => { if (q?.t && q.t.v !== VERSION) q.t = revive(q.t, level(q)) || q.t; return q; };
/** what belongs to all of them is taken off the one who was played */
function lift(S) {
  const c = castOf(S), q = S.me; if (!q?.t) { const b = c.box || {}; delete c.box; if (b.store && b.v !== VERSION) b.store = revive({ ...fresh('', 'm'), v: b.v || VERSION, store: b.store }, 1).store; return b; } const t = today(q).t, b = { v: VERSION, store: t.store || {}, fair: t.fair || null, gem: t.gem ? { got: t.gem.got, done: t.gem.done, paid: t.gem.paid } : null, ...(q.post ? { post: q.post } : {}) };
  t.store = {}; t.fair = null; /* and what only mattered while he was played */ for (const k of ['post', 'rs', 'dealt', 'k']) delete q[k]; return b; }
/** and given to the one who is now */
function lay(q, b) { const t = today(q).t; t.store = isObj(b.store) ? b.store : {}; t.fair = b.fair || null; if (b.post) q.post = b.post; else delete q.post; if (b.gem) { /* one from before there were books of crystals: what he found then counts */ if (isObj(q.g) || Array.isArray(q.g)) dawn(t, Array.isArray(q.g) ? { home: q.g } : q.g); share(t, b.gem); } return q; }

/** another one takes his place. false = nobody stands there */
export function turnTo(S, i) { const c = castOf(S); if (!isSeat(i) || !seats(S)[i]) return false; if (i === c.at && S.me?.t) return true; const b = lift(S); if (S.me?.t) c.L[c.at] = S.me; S.me = c.L[i]; delete c.L[i]; c.at = i; lay(S.me, b); return true; }
/** a new one in an empty slot, who is then the one that is played. d: { name, sex, hair, hue }, id: his own. Returns his save, or null */
export function settle(S, i, d, id) {
  const c = castOf(S); if (!isSeat(i) || seats(S)[i] !== null) return null; const b = lift(S), t = fresh(d.name, d.sex, d.hair, d.hue), q = { t, l: [1, 0] }; t.id = id; if (S.me?.t) c.L[c.at] = S.me; c.at = i; S.me = q; lay(q, { ...b, gem: null }); if (b.gem) afresh(t, b.gem); return q; }
/** an older save O of the account is taken back, and N is what there is now: whoever came to it since then is not lost, he gets a free slot there, without what belongs to the account
 *  (O has that already). Returns those for whom there is no slot; then nothing was changed */
export function rescue(O, N) { const old = seats(O).filter(Boolean), add = seats(N).filter(q => q && !old.some(p => p.t.id ? p.t.id === q.t.id : p.t.name === q.t.name)), free = Array.from({ length: Math.max(seatsOf(O), seatsOf(N)) }, (_, i) => i).filter(i => !seats(O)[i]); if (add.length > free.length) return add; const c = castOf(O); for (const q of add) { const o = today(structuredClone(q)); o.t.store = {}; o.t.fair = null; for (const k of ['post', 'rs', 'dealt', 'k']) delete o[k]; c.L[free.shift()] = o; } if (!O.me?.t && add.length) { const i = +Object.keys(c.L)[0]; turnTo(O, i); } return []; }
/** he is gone for good, with all he carries. What belongs to the account stays, with the next one who is there */
export function dismiss(S, i) { const c = castOf(S), q = seats(S)[i]; if (!q) return false; if (i !== c.at || !S.me?.t) { delete c.L[i]; return true; } const b = lift(S), n = Object.keys(c.L).map(Number).sort((a, b) => a - b)[0]; S.me = null; if (n === undefined) { c.box = b; return true; } S.me = c.L[n]; delete c.L[n]; c.at = n; lay(S.me, b); return true; }
/** what an account has had of the owner's letters, codes and diamonds, wherever it lies; and the same put back */
export const postIn = S => S?.me?.t ? S.me.post : S?.cast?.box?.post;
export function putPost(S, post) { const o = S.me?.t ? S.me : post || isObj(S.cast?.box) ? castOf(S).box ||= {} : null; if (!o) return; if (post) o.post = post; else delete o.post; }
