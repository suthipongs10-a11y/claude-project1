// What a traveller becomes: skills, attributes, classes, the first steps, errands, chests, the way from land to land. One part of src/acts.js, which says how an act looks.
//
//   learn(skill)  spread(way or 0)  forget()  raise(attribute)  share()  reset()  key(button, skill or null)  lay()  page(number)       points, buttons and their pages
//   choose(class)  rise()                                                      with a teacher at hand: a class, its greater form
//   step(part or null)                                                         the first errands (lessons.js): one of its parts was done, or the step is over by itself
//   accept(errand)  talk(errand)  refill(errand)  drop(errand)  track(errand)  the errands of tales.js
//   chest()  gem(number)  trade(number, how often)  self()  lend(on)  auto(on)                                     the chest of a land, its crystals, a priest who calls himself back, strength on loan
import { add, STORIES, RISES, TICKS, own, int } from './acts.js';
import { item, base, choose, rise, armed, winged, godly, best } from './items.js';
import { JOBS, KEYS, PAGES, FIRST, tree, rank, learn, spread, forget, setKey, layKeys, turnPage, ready } from './jobs.js';
import { WAYS } from './ways.js';
import { ATTR, raise, attrReset, attrSpread } from './attr.js';
import { TALES, DONE, REFILL, isTale, stage, taleStep, accept, drop, refill, hear, reward } from './tales.js';
import { LESSONS, TEACHERS, HEAR, count, turn, missing } from './lessons.js';
import { left, meter } from './quota.js';
import { chestOf, isLand } from './places.js';
import { pocket } from './trade.js';
import { mark } from './ledger.js';
import { gemsOf, pick, dawn, canSwap, WARES, LADY, NEAR, HOLD, IN_CHEST } from './gems.js';

export const GURU = { test: n => Object.values(JOBS).some(j => j.teacher === n) }, TALK = 3.6 /* m from which people talk */, SELF = 300 /* seconds between two times somebody calls himself back */;
/** what comes with a chest */
export const HOARD = [['berry', 2], ['ore', 4]];

// ---- a new level, or a new form
/** the wings of legend, once, to whoever should have them */
RISES.push(w => { const id = winged(w.t, w.lv); if (id) w.tell({ do: 'wings', id }); });
/** level 120: a God is born, and everybody hears of it */
RISES.push(w => { const L = godly(w.t, w.lv); if (L) { w.tell({ do: 'god', L }); w.cry('god', w.t.job); } });
const risen = w => { for (const f of RISES) f(w); };
/** the first weapon of every way that was begun: [keys] */
const arms = t => { const L = []; for (const n in t.sk) { const id = armed(t, n); if (id) L.push(id); } return L; };

// ---- errands
/** is he there himself: in that land, and close */
const at = (w, land, who) => (!land || w.land === land) && w.near(who, TALK);
STORIES.push((w, ev) => ev.do === 'talk' ? null : hear(w.t, ev) /* to talk is an act of its own, which looks who stands there */);
STORIES.push((w, ev) => { const id = LESSONS[w.t.quest[0]]?.id; return (id === 'slay' && (ev.do === 'slay' || ev.do === 'fell')) || (id === 'forge' && ev.do === 'forge') ? [count(w)] : null; });
/** may this part of the first errands count, from where he stands */
const told = (w, part) => { const s = LESSONS[w.t.quest[0]]; if (!s || w.land !== 'home') return false; switch (s.id) { case 'guard': case 'farmer': return part === s.id && w.near(s.at, HEAR); case 'move': return missing(w.t, part); case 'teach': return missing(w.t, part) && w.near(part, HEAR); case 'town': return part === 'town' && Math.abs(w.x + 110) < 37 && w.z < (w.server ? -23 : -27); } return false; };

/** whoever has no book of the crystals yet gets one */
TICKS.push(w => !!w.server && !!w.t && dawn(w.t, w.g));

add({
  learn: ({ t, lv }, n) => own(tree(t), n) && learn(t, n, lv) ? { gift: arms(t) } : null,
  spread: ({ t, lv }, b) => { const n = int(b ?? 0, 0, t.job ? WAYS[t.job].length : 0) ? spread(t, lv, b || 0) : 0; return n ? { n, gift: arms(t) } : null; },
  forget: ({ t }) => { forget(t); return true; },
  raise: ({ t, lv }, k) => ATTR.includes(k) && raise(t, k, lv),
  share: ({ t, lv }) => attrSpread(t, lv),
  reset: ({ t }) => { attrReset(t); return true; },
  key: ({ t }, i, n) => int(i, 0, KEYS - 1) && (n === null || typeof n === 'string') && setKey(t, i, n),
  lay: ({ t }) => { layKeys(t); return true; },
  page: ({ t }, i) => int(i, 0, PAGES - 1) && turnPage(t, i),

  choose: (w, job) => { const { t, lv } = w; if (t.job || lv < FIRST || !own(JOBS, job) || !w.near(GURU, 15)) return null; const got = choose(t, job, lv); if (got) risen(w); return got; },
  rise: w => { const { t, lv } = w; if (!ready(t, lv) || !w.near(GURU, 15) || !rise(t, lv, true)) return false; if (base(t.hat) === JOBS[t.job].hat) t.hat = null; /* let the new hair be seen */ const top = best(t, lv); if (top && item(top).adv) t.arm = top; risen(w); return true; },

  /** part = a word, or the number of a teacher (pages before that said his name) */
  step: (w, part = null) => { if (Number.isInteger(part)) part = TEACHERS[part]; return part === null ? turn(w) : typeof part === 'string' && w.t.quest[1] < LESSONS[w.t.quest[0]]?.n && told(w, part) ? count(w, part) : null; },
  accept: (w, id) => stage(w.t, id, w.lv) === 'new' && at(w, TALES[id].land, TALES[id].who) && accept(w.t, id, w.lv),
  /** says that a step is done, or hands over what was asked for. The last word pays */
  talk: (w, id) => {
    const { t } = w, s = isTale(id) && taleStep(t, id); if (!s || !(s.do === 'talk' || s.do === 'bring') || !at(w, s.land, s.who)) return null; const [r] = hear(t, { do: 'talk', who: s.who, land: w.land }, id); if (!r?.end) return r || null;
    const won = reward(t, id, w.lv); w.grow(won.xp); return { ...r, won }; },
  refill: (w, id) => isTale(id) && own(REFILL, id) && at(w, TALES[id].land, TALES[id].who) && refill(w.t, id),
  drop: ({ t }, id) => isTale(id) && drop(t, id),
  track: ({ t }, id) => isTale(id) && !!t.tales[id] && t.tales[id][0] !== DONE && (t.track = id, true),

  chest: w => { const { t, o, land } = w; if (!isLand(land) || o[land]) return null; const [x, z] = chestOf(land); if (Math.hypot(w.x - x, w.z - z) > 7) return null; o[land] = 1; let sent = false; for (const [id, n] of HOARD) if (pocket(t, id, n)) sent = true; if (t.gem) t.gem.n = Math.min(HOLD, t.gem.n + IN_CHEST); mark(t, 'loot'); return { sent }; },
  /** one of the crystals (gems.js). Whoever only tries a class out has no purse for them: there it is the number that counts */
  gem: (w, i) => { const { t, g, land } = w; if (t) { const p = isLand(land) && int(i, 0, 63) && gemsOf(land)[i]; return p && !(w.server && Math.hypot(w.x - p[0], w.z - p[1]) > NEAR) ? pick(t, land, i, w.now(), w.server ? 15000 : 3000 /* the page looks every two seconds */) : null; } if (!isLand(land) || !int(i, 0, 63)) return false; if (!Array.isArray(g[land])) g[land] = []; return !g[land].includes(i) && !!g[land].push(i); },
  /** crystals for a thing: number i of the list, n times */
  trade: (w, i, n = 1) => { const { t } = w, q = int(i, 0, WARES.length - 1) && WARES[i]; if (!q || !int(n, 1, 99) || canSwap(t, q) < n || !w.near(LADY, TALK)) return null; t.gem.n -= q[2] * n; const sent = pocket(t, q[0], q[1] * n); mark(t, 'gem'); return { sent }; },
  self: w => { const { t } = w, now = w.now(); if (t.job !== 'priest' || !t.arm || !(rank(t, 'x12') > 0) || now < (t.woke || 0) + SELF * 1000 - (w.server ? 5000 : 0) /* two clocks */) return false; t.woke = now; return true; },
  /** strength on loan, to look at a land one is too weak for (game.lent says what that costs) */
  lend: (w, on) => { if (typeof on !== 'boolean' || (on && !w.t.kit)) return false; /* only for trying the classes out */ if (w.hero) w.hero.lend = on; return true; },
  /** the auto mode was switched on or off: what falls from the foes it beats, falls less often (orders.js, ease) */
  auto: (w, on) => { if (typeof on !== 'boolean') return false; if (w.hero) w.hero.auto = on && left(w.t, w.now()) > 0; return true; },
});
/** the server counts the hours of the auto mode (quota.js). Whoever lies on the ground is not played for */
TICKS.push((w, dt) => { const h = w.hero; if (!w.server || !h || !w.t) return false; const on = meter(w.t, w.now(), h.auto && !h.fell ? dt : 0, w.game?.guard?.rules.hours); if (h.auto && left(w.t, w.now()) <= 0) h.auto = false; return on; });
