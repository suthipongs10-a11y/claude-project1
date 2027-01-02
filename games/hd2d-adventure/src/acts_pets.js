// Companions, eggs and mounts. One part of src/acts.js, which says how an act looks.
//
// A companion is named by its place in t.pets, an egg in a nest by its place and its key: what is said comes in order, so both sides count alike.
// What goes by the clock (hunger, warmth, presents, a stroke that counts again) and by the way that was gone together is in live1(): on the server it runs once
// a second with metres out of `mv`, in a game without a server the page calls it itself in every frame (Pets.tend).
import { advert } from './ads.js';
import { add, told, STORIES, TICKS, own, int, key, holds, lesson, asleep } from './acts.js';
import { item, give, dress, tidy, fall, lost } from './items.js';
import { pocket } from './trade.js';
import { mark } from './ledger.js';
import { SOUL_POWERS, REST, powersOn } from './soulpowers.js';
import { PETS, POWER, YARD, tame, whyThrow, toss, release, starUp, teach, teachAll, unteach, raise, petNeed, deed, toil as hungrier, mood, bondLv, powerOf, clock, egg } from './pets.js';
import { LAMPS, WARM, warm, ready, brood, unnest, hatch, lay, isEgg } from './eggs.js';
import { feed, pat, helpSelf, present, find, EACH, BRINGS } from './care.js';
import { steedOf, saddle, whyRide, rode, rideRank } from './riding.js';
import { GRADES, FULL, join, base, prized } from './wares.js';
import { KINDS, worth } from './beasts.js';
import { REALMS } from './realms.js';
import { toil, work } from './jobs.js';

/** how much higher a creature may be than somebody whose strength is only lent, how far an orb flies, metres */
export const BORROW = 12, REACH = 8;
const LATE = 5 /* m: both have walked on while the word was under way */, GAP = 1200 /* ms between two throws */, AIM = 14 /* s one may take aim: three rings and a slow line */, TROT = 18, BURST = 40; /* metres a second in the saddle, and how many may come at once */

/** what is remembered about somebody while he plays and never written down: way, ride = metres not counted yet, warm = points closer that foes may still bring this minute,
 *  meal = seconds until they look for something to eat, heat = warmth not given yet, wet = water is near, aim = the creature that is held for an orb, vain = how often he took aim without a throw */
const MEM = new WeakMap(), mem = t => { let m = MEM.get(t); if (!m) MEM.set(t, m = { way: 0, ride: 0, trot: BURST, warm: 5, meal: 5, heat: 0, wet: false, aim: null, threw: 0, vain: 0, vainT: 0 }); return m; };
/** is his strength only lent (the act lend) */
const lent = w => !!w.lent;
const pet = (t, i) => int(i, 0, YARD - 1) ? t.pets[i] || null : null, word = (w, p, up) => { if (up) w.tell({ do: 'bond', lv: up }); };

// ---- the throw
/** why he may not have this one: { kind, lv }, '' = he may. weak = his strength is lent */
export const whyCatch = (t, f, lv, weak) => !tame(f.kind) || f.boss || f.minion || KINDS[f.kind]?.boss || KINDS[f.kind]?.mini ? 'ตัวนี้จับเป็นคู่หูไม่ได้' : weak && f.lv > lv + BORROW ? 'lent' : GRADES.some((_, g) => (t.bag[join(egg(f.kind), g)] || 0) >= FULL) ? 'full' : whyThrow(t, f.kind);
const prey = (w, id) => { const f = int(id, 1, Number.MAX_SAFE_INTEGER) ? w.game.wild?.get(w.hero, id) : null; return f && Math.hypot(f.x - w.x, f.z - w.z) <= REACH + LATE && !whyCatch(w.t, f, w.lv, lent(w)) ? f : null; };
/** the creature is its own master again; one that has fought its way out feels better for it */
const loose = w => { const m = mem(w.t), a = m.aim; m.aim = null; if (a) w.game.wild?.free(w.hero, a.id, a.heal || 0); return !!a; };
/** what comes with an egg: r = the answer to a throw. The experience of a victory, and everybody hears of it; what the errands say comes back */
export const prize = (w, r) => { w.grow(r.exp * (lent(w) ? 0.35 : 1) * lesson(w.lv, r.lv, toil)); return told(w, { do: 'catch', kind: r.kind }); };
add({
  /** takes aim at foe number id: from now on it stands still and nobody else can hurt it */
  aim: (w, id) => { if (!w.server) return true; const m = mem(w.t), f = prey(w, id); if (m.aim && m.aim.id !== id) loose(w); if (!f || w.now() - m.threw < GAP || (m.vain > 5 && w.now() - m.vainT < 30000) /* or it would stand there for ever and nobody could fight it */ || !w.game.wild.hold(w.hero, id, AIM)) return null; m.vain++; m.vainT = w.now(); m.aim = { id, until: w.now() + AIM * 1000 }; return true; },
  /** the orb flies. hit = how well the ring was met (0..3), that nobody can prove. { ok, shakes, kind, lv, exp, key: the egg, L: what the errands say } */
  throw: (w, id, hit) => {
    if (!int(hit, 0, 3)) return null; const { t } = w, m = mem(t), f = w.server ? m.aim && m.aim.id === id && !m.aim.heal ? prey(w, id) : null : w.prey?.(); if (!f || whyCatch(t, f, w.lv, lent(w))) { if (w.server) loose(w); return null; }
    const r = toss(t, f.kind, f.lv, f.hp / f.max, hit, w.rnd); if (!r) return null; m.threw = w.now(); m.vain = 0; const o = { ok: r.ok, shakes: r.shakes, kind: f.kind, lv: f.lv }; if (!r.ok) { if (w.server) { /* it stays in the orb until that has stopped shaking */ const s = 2.4 + r.shakes * 0.55; w.game.wild.hold(w.hero, id, s); m.aim = { id, heal: 0.08, until: w.now() + s * 1000 }; } return o; }
    o.key = lay(t, f.kind, f.lv, hit, w.rnd); o.exp = f.exp || 0; if (w.server) { m.aim = null; o.exp = w.game.wild.taken(w.hero, id)?.exp || 0; o.L = prize(w, o); } return o; },
  /** changed his mind, or it has fought its way out */
  letgo: w => w.server ? loose(w) || true : true,

  // ---- nests
  brood: ({ t }, k, lamp) => own(LAMPS, lamp) && key(k) && isEgg(k) && holds(t, k) && brood(t, k, lamp),
  unnest: ({ t }, i, k) => int(i, 0, 9) && !!t.nest[i] && t.nest[i][0] === k && unnest(t, i),
  /** { i: the new companion in t.pets, k, g, up, first, best, room, L } */
  hatch: (w, i, k) => { const { t } = w; if (!int(i, 0, 9) || !t.nest[i] || t.nest[i][0] !== k) return null; const r = hatch(t, i, w.lv, w.rnd); if (!r) return null; const { p, ...o } = r; o.i = t.pets.indexOf(p); if (w.server) o.L = told(w, { do: 'hatch', kind: o.k }); return o; },

  // ---- with whom one goes
  petWalk: ({ t }, i) => i === -1 || pet(t, i) ? (t.pet = i, true) : false,
  petRide: ({ t }, i) => int(i, -1, YARD) && saddle(t, i),
  /** back to the wild. k = its kind: said again, because nothing brings it back. { back: what it wore } */
  petFree: ({ t }, i, k) => { const p = pet(t, i); if (!p || p.k !== k) return null; const back = release(t, i); for (const q of back) give(t, q); mark(t, 'dress', p.name); if (t.mount < 0) /* somebody has to come when one whistles */ saddle(t, t.pets.findIndex(q => !whyRide(t, q))); return { back }; },
  petName: ({ t }, i, s) => { const p = pet(t, i); if (!p || typeof s !== 'string' || s.length > 400) return false; /* what would be written, not what was typed: some signs are left out of it */ const n = tidy(s, PETS[p.k].call); if (advert(n)) return false; p.name = n; return true; },
  petWear: ({ t }, i, slot, k) => { const p = pet(t, i); return !!p && (slot === 'hat' || slot === 'charm') && (k === null ? !!p[slot] : holds(t, k)) && dress(t, p, slot, k); },
  petStar: ({ t }, i) => { const p = pet(t, i); return !!p && starUp(t, p); },

  // ---- what it learns
  petTeach: (w, i, n) => { const p = pet(w.t, i); if (!p || !int(n, 0, 4) || !teach(p, n)) return false; w.tell({ do: 'teach', i: n }); return true; },
  petSpread: (w, i) => { const p = pet(w.t, i), n = p ? teachAll(p) : 0; if (!n) return null; w.tell({ do: 'teach', i: p.sk[POWER] ? POWER : 0 }); return { n }; },
  petUnlearn: ({ t }, i) => { const p = pet(t, i); if (!p) return false; unteach(p); return true; },

  // ---- looking after it
  petFeed: (w, i, id) => { const p = pet(w.t, i), r = p && holds(w.t, id) ? feed(w.t, p, id) : null; if (!r) return null; word(w, p, r.up); w.tell({ do: 'feed' }); return r; },
  /** a stroke. The clock of the page is never quite the same: a moment too early is still in time */
  petPat: (w, i) => { const p = pet(w.t, i); if (!p) return null; const c = clock(p); if (w.server && c.pat < 3) c.pat = 0; const r = pat(p); word(w, p, r.up); return r; },
  /** it may help itself out of the bag */
  petSelf: ({ t }, on) => typeof on === 'boolean' && (t.self = on ? 1 : 0, true),
  petSeen: ({ t }) => !!t.care && delete t.care,
  /** the ghost holds on to his soul: { wait, hp } */
  petSpare: ({ t, server }) => { const p = t.pets[t.pet], v = p?.k === 'ghost' ? powerOf(p) : null; if (!v || t.spared > (server ? 3 : 0)) return null; t.spared = v.wait; t.reborn = Math.max(t.reborn || 0, REST); return { wait: v.wait, hp: v.hp }; },
  /** the crystal of the phoenix does the same, much less often. Whoever was saved by one of the two waits a while for the other as well */
  soulSpare: ({ t, server }) => { if (!powersOn(t).has('phoenix') || t.reborn > (server ? 3 : 0)) return null; const q = SOUL_POWERS.phoenix; t.reborn = q.wait; t.spared = Math.max(t.spared || 0, REST); return { wait: q.wait, hp: q.back }; },
  /** water is near, says the page: worth nothing without a crab that walks there, and that finds no more there than a boar finds anywhere */
  petShore: ({ t }, on) => typeof on === 'boolean' && (mem(t).wet = on, true),
}, ['aim', 'throw', 'hatch']);

/** a second look into the pockets of somebody who has just fallen, by the imp that walks along: [[key, n], ...]. riding = he sits on it (never an imp) */
export function pockets(t, kind, lv, rnd = Math.random, ease = 1) { const p = t.pets[t.pet], v = p?.k === 'imp' ? powerOf(p) : null; if (!v || rnd() > v.p) return []; let d = []; for (let i = 0; i < 2 && !d.length; i++) d = fall({ ...t, pity: { ...t.pity } }, kind, false, rnd, lv); return d.filter(q => !item(q[0])?.soul && !prized(base(q[0])) /* those have one rate for everybody */ && !lost(q[2], ease, rnd)).map(([k, n]) => [k, n]); }

// ---- what the two go through together
/** n points closer, food points hungrier. What the errands say about a step closer */
const live = (w, p, n, food) => { const up = deed(p, n); hungrier(p, food); return up ? told(w, { do: 'bond', lv: up }) : []; };
const study = (w, p, xp) => raise(p, Math.min(petNeed(p.lv), xp), w.lv);
/** a victory: both learn from it, it brings them closer, and the eggs get warmer */
STORIES.push((w, ev) => {
  if (ev.do !== 'slay' || !own(KINDS, ev.kind)) return; const { t } = w, K = KINDS[ev.kind], m = mem(t), xp = worth(K, ev.lv, work) * 0.6, bond = K.boss ? 2.5 : K.mini ? 1.2 : Math.min(0.25, m.warm), p = t.pets[t.pet], s = steedOf(t), L = []; if (!K.boss && !K.mini) m.warm -= bond;
  if (p) { study(w, p, xp); L.push(...live(w, p, bond, K.boss ? 0.6 : K.mini ? 0.35 : 0.12)); } if (s && s !== p) { study(w, s, xp / 2); L.push(...live(w, s, bond / 2, 0)); } warm(t, WARM.foe); return L; });

/** dt seconds go by. o = { foot: metres walked on the ground, swim: metres swum, ride: metres in the saddle, dig: those of them on the ground, all: metres in any way, up: he stands on his feet and plays,
 *  calm: a good moment for a present }. What has happened: [{ do: 'ate' | 'gift' | 'dug', i: place of the companion, id: the thing } | { do: 'told', ev, L: what the errands say about it }] */
export function live1(w, dt, o) {
  const { t, rnd } = w, m = mem(t), out = [], tell = (ev, L) => { if (L.length) out.push({ do: 'told', ev, L }); }, bring = (p, id, how) => { pocket(t, id, 1); mark(t, 'loot'); out.push({ do: how, i: t.pets.indexOf(p), id }); };
  for (const q of t.pets) { const c = clock(q); if (c.pat > 0 || q.pat) { c.pat -= dt; q.pat = Math.max(0, Math.ceil(c.pat)); } } if (t.spared > 0) t.spared = Math.max(0, t.spared - dt); if (t.reborn > 0) t.reborn = Math.max(0, t.reborn - dt); m.warm = Math.min(5, m.warm + dt / 12);
  if (!t.nest.length) m.heat = 0; else if ((m.heat += dt + o.all * WARM.metre) > 0.5) { warm(t, m.heat); m.heat = 0; }
  if (!o.up) return out; const p = t.pets[t.pet] || null, s = steedOf(t);
  /** so many metres of way with one that has a nose for things */
  const dig = (q, d) => { const v = d > 0 && powerOf(q), far = v && (v.dig || v.find); if (!far) return; const c = clock(q); if ((c.dug -= d) <= 0) { c.dug = far * (0.8 + rnd() * 0.4); bring(q, find(q, rnd), 'dug'); } if (w.server) { /* or whoever comes back finds something at the first corner */ const n = Math.ceil(c.dug / 5) * 5; if (n !== q.dug) q.dug = n; } };
  const closer = (q, n, food) => { const a = bondLv(q), L = live(w, q, n, food); if (bondLv(q) > a) tell({ do: 'bond', lv: bondLv(q) }, L); };
  if (o.ride > 0 && s) { if ((m.ride += o.ride) >= 10) { const n = m.ride; m.ride = 0; rode(t, n); closer(s, n * 0.003, n * 0.002); study(w, s, worth({ w: 1 }, w.lv, work) * 0.0024 * n); tell({ do: 'ride', n }, told(w, { do: 'ride', n })); } if (s.k === 'boar') dig(s, o.dig); }
  if (!p) return out; const beside = o.foot + (p === s ? 0 : o.dig); /* beside him, too, while he rides another one */ if ((m.way += beside) > 10) { closer(p, m.way * 0.003, m.way * 0.002); m.way = 0; }
  if (p.k === 'boar') dig(p, beside); else if (p.k === 'crab') dig(p, o.swim + (m.wet && !REALMS[w.land]?.lava ? beside : 0));
  if ((m.meal -= dt) < 0) { m.meal = 5; for (const q of new Set([p, s])) { const r = q && helpSelf(t, q); if (!r) continue; out.push({ do: 'ate', i: t.pets.indexOf(q), id: r.id }); if (r.up) tell({ do: 'bond', lv: r.up }, told(w, { do: 'bond', lv: r.up })); } }
  if (bondLv(p) >= BRINGS) { const c = clock(p); c.gift -= dt; if (c.gift < 0 && o.calm) { c.gift = Math.round(EACH * (0.8 + rnd() * 0.4)); bring(p, present(p, rnd), 'gift'); } p.gift = Math.max(0, Math.ceil(c.gift)); } return out; }

const NONE = { foot: 0, swim: 0, ride: 0, dig: 0, all: 0 };
/** only the server has clocks like this: what the page said about where he is and how he gets on (h.way, server/hero.mjs) becomes metres here */
TICKS.push((w, dt) => {
  const h = w.hero, { t } = w, m = mem(t), W = h.way; if (m.aim && w.now() > m.aim.until) loose(w); const far = W.splice(0, 16, ...Array(16).fill(0)); if (asleep(w)) return false;
  const s = steedOf(t); m.trot = Math.min(BURST, m.trot + dt * TROT); let all = 0, ride = 0; for (let i = 0; i < 16; i++) { all += far[i]; if (i > 7) ride += far[i]; } const k = !ride || !s || whyRide(t, s) ? 0 : Math.min(1, m.trot / ride); m.trot -= ride * k;
  const L = [t.pets[t.pet], s].filter(Boolean), how = () => `${rideRank(t)} ${t.nest.filter(ready).length} ${L.map(p => `${p.lv} ${bondLv(p)} ${mood(p)}`)}`, was = how(), out = live1(w, dt, { ...NONE, foot: far[0], swim: far[3], ride: ride * k, dig: far[8] * k, all: Math.min(all, m.trot + BURST), up: !(h.p?.m?.[5] <= 0), calm: true });
  if (out.length) h.push({ ev: out.map(e => ({ t: 'pet', ...e })) }); return was !== how(); /* else it is told now and then, with the rest */ });
