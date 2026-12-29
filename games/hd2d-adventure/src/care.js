// Looking after a companion: what it eats and what it loves, being stroked, helping itself out of the bag, and the small presents of a good
// friend. Rules only. How close the two are (bond) and how full it is (food) is written down with the companion (pets.js).
import { ITEMS, take } from './wares.js';
import { DISHES } from './food.js';
import { closer, bondLv, clock, powerOf, powerRank, FULL_UP } from './pets.js';
import { TALES, REFILL, taleStep } from './tales.js';
import { mark } from './ledger.js';

/** two raw things each of them likes, and the dish it cannot resist */
export const LIKES = {
  slime: ['berry', 'honey', 'pancake'], boar: ['berry', 'fungus', 'soup'], crab: ['egg', 'herb', 'crabrice'], shroom: ['herb', 'honey', 'tea'], cactus: ['spice', 'herb', 'curry'], wolf: ['meat', 'egg', 'skewer'], frost: ['flake', 'honey', 'sorbet'],
  salamander: ['chili', 'meat', 'curry'], imp: ['chili', 'honey', 'bento'], ghost: ['flake', 'berry', 'congee'], steed: ['herb', 'berry', 'bun'], elephant: ['berry', 'flour', 'pancake'], dragon: ['meat', 'chili', 'steak'], mare: ['flake', 'herb', 'sorbet'],
};
export const RAW = Object.keys(ITEMS).filter(id => ITEMS[id].raw || (ITEMS[id].eat && !ITEMS[id].dish && !ITEMS[id].cure && ITEMS[id].brew !== 2 /* bottles are for people */)), FOOD = [...RAW, ...Object.keys(DISHES)];
export const edible = id => FOOD.includes(id), likes = (p, id) => LIKES[p.k].includes(id);
/** what a meal does: { fill, bond, like } */
export const mealOf = (p, id) => { const d = !!DISHES[id], like = likes(p, id); return { fill: d ? 45 : 20, bond: d ? (like ? 25 : 15) : like ? 10 : 6, like }; };
/** how many of a thing the running errands still ask for: nobody eats those by himself */
export const promised = (t, id) => Object.keys(t.tales).reduce((n, q) => { const s = TALES[q] && taleStep(t, q); if (!s) return n; if (s.do === 'bring' && s.id === id) n += s.n; const r = REFILL[q]; if (r && r[0] === id && ['catch', 'hatch'].includes(s.do)) n += r[1]; return n; }, 0);
/** why it does not eat that now, in words; '' = it does */
export const whyFeed = (t, p, id) => !edible(id) ? 'กินไม่ได้' : p.food > FULL_UP ? 'อิ่มแล้ว' : !t.bag[id] ? 'ไม่มีในกระเป๋า' : '';
/** one meal out of your hand: { fill, bond, like, up: the new step of the bond or 0 } or null */
export function feed(t, p, id) { if (whyFeed(t, p, id) || !take(t, id)) return null; mark(t, 'feed', p.name); const m = mealOf(p, id), was = p.food; p.food = Math.min(100, was + m.fill); return { ...m, fill: Math.round(p.food - was), up: closer(p, m.bond) }; }
/** a stroke is always nice, but only now and then does it bring the two closer: { bond, up } */
export const PAT = 6, PATS = 360;
export function pat(p) { const c = clock(p); if (c.pat > 0) return { bond: 0, up: 0 }; p.pat = c.pat = PATS; return { bond: PAT, up: closer(p, PAT) }; }
/** a friend (from the third step on) helps itself when it gets hungry, if you let it: only raw things there are plenty of. It fills it, but is not the same as out of your hand. Returns what it took, or null */
export const HELP = 3, LEAVE = 10, WANTS = 40;
export function helpSelf(t, p) { if (!t.self || bondLv(p) < HELP || p.food >= WANTS) return null; const L = LIKES[p.k], id = [...L, ...RAW.filter(q => !L.includes(q)).sort((a, b) => (ITEMS[a].worth || 0) - (ITEMS[b].worth || 0))].find(q => RAW.includes(q) && (t.bag[q] || 0) > LEAVE + promised(t, q)); if (!id || !take(t, id)) return null; mark(t, 'feed', p.name); p.food = Math.min(100, p.food + 20); return { id, up: closer(p, 2) }; }
/** what a good friend (from the fourth step on) brings along now and then */
export const GIFTS = [['berry', 30], ['herb', 24], ['honey', 18], ['ore', 16], ['core', 3]], BRINGS = 4, EACH = 1200 /* seconds of play */;
export const present = (p, rnd = Math.random) => { const L = [...GIFTS, ['l' + p.k, 5]]; let n = rnd() * L.reduce((a, q) => a + q[1], 0); return (L.find(q => (n -= q[1]) < 0) || L[0])[0]; };
export { FULL_UP };

// ---- what a good nose, or eight feet under water, bring to light
export const FINDS = { boar: [['berry', 37], ['herb', 30], ['honey', 13], ['ore', 15], ['shard', 5]], crab: [['egg', 24], ['herb', 18], ['honey', 8], ['ore', 36], ['shard', 14]] };
/** one of them: the better it has learned to look, the more often it is something for the smith */
export function find(p, rnd = Math.random) { const k = powerOf(p)?.rich || (p.k === 'crab' ? 1 + 0.2 * powerRank(p) : 1), L = FINDS[p.k].map(([id, w]) => [id, id === 'ore' || id === 'shard' ? w * k : w]); if (powerRank(p) > 4) L.push(['core', 3]); let n = rnd() * L.reduce((a, q) => a + q[1], 0); return (L.find(q => (n -= q[1]) < 0) || L[0])[0]; }
