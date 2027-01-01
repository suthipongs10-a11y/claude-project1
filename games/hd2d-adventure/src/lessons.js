// The first errands in numbers: what is asked, how often, and what one gets for it. The page (quest.js) has the words for it, the game's own server checks and
// pays with the same table. A traveller has them in t.quest = [which one, how far, which of its parts]; a step that is over is paid and turned over in one go.
import { FIRST, steps, ready, spent } from './jobs.js';
import { ITEMS, mine, give, item, why, plus } from './items.js';
import { fits } from './wares.js';
import { mark } from './ledger.js';

export const TEACHERS = ['ครูนักดาบ', 'ครูนักเวทย์', 'ครูนักธนู', 'ครูนักบวช', 'ครูนักฆ่า', 'ครูพ่อค้า'], MOVES = ['run', 'jump', 'dash'];
/** id, n = how often, at = where it is (a name = that townsman), parts = each of these counts once, gift, exp. items.js knows the order (ERRANDS): new ones go to the end, or that table has to change with them */
export const LESSONS = [
  { id: 'guard', at: 'ยามเดินตรวจ', n: 1 }, { id: 'move', n: 3, parts: MOVES }, { id: 'farmer', at: 'ลุงชาวไร่', n: 1, gift: { wrap: 1, straw: 1, grass: 1 } }, { id: 'dress', n: 3 },
  { id: 'slay', at: [[-97, -1], [-119, 5]], n: 4, gift: { berry: 2, jelly: 2 }, exp: 150 }, { id: 'learn', n: 1 }, { id: 'town', at: [[-110, -36.4]], n: 1, exp: 40 }, { id: 'teach', at: TEACHERS, n: 3, parts: TEACHERS, gift: { shard: 2, bronze: 3 }, exp: 50 },
  { id: 'forge', at: 'ช่างตีเหล็ก', n: 1, gift: { berry: 3, honey: 2 }, exp: 60 }, { id: 'train', n: FIRST }, { id: 'job', at: TEACHERS, n: 1 }, { id: 'adept', n: 6 }, { id: 'rise', at: TEACHERS, n: 1 }];
/** m from which a townsman is heard: his words show up from there, so being there counts */
export const HEAR = 3.4;
export const AT = Object.fromEntries(LESSONS.map((s, i) => [s.id, i]));
/** the first errands are over: companions may come along, and foes stop holding back */
export const PLAY = AT.train;
/** steps that simply look at how far somebody is: the number, done at the full one. -1 = this step has to be told */
const bare = (t, s, lv) => !Object.keys(t.bag).some(k => fits(k, s) && !why(t, k, lv)); /* nothing (left) he could put on there: sold, or put away. Nobody has to wait for that */
export function reached(t, lv, id = LESSONS[t.quest[0]]?.id) { switch (id) { case 'dress': return t.poor ? 3 /* he got nothing to put on */ : ['arm', 'hat', 'mouth'].reduce((n, s) => n + (t[s] || s === 'hat' && t.overhat || bare(t, s, lv) ? 1 : 0), 0); /* whoever has a class has chosen already */ case 'teach': return t.job ? 3 : -1; /* and whoever holds something refined has been at the smith's. What came with the welcome set does not count */ case 'forge': return Object.keys(t.bag).some(k => plus(k) > 0 && !item(k)?.pro) ? 1 : -1; case 'learn': return spent(t) > 0 || t.job ? 1 : 0; case 'train': return Math.min(FIRST, t.job ? FIRST : lv); case 'job': return t.job ? 1 : 0; case 'adept': return t.adv || ready(t, lv) ? 6 : t.job ? steps(t, lv).filter(s => s.ok).length : 0; case 'rise': return t.adv ? 1 : 0; } return -1; }
/** is this part of the step still to be done */
export const missing = (t, part) => { const P = LESSONS[t.quest[0]]?.parts, i = P ? P.indexOf(part) : -1; return i >= 0 && !((t.quest[2] || 0) >> i & 1); };

/** Whoever begins again and again within a short while, on the game's own server (hero.mjs, born), gets nothing from the farmer this time, or his things would be coins without end. Everything goes on without them */
export const POOR = 'ช่วงนี้เริ่มใหม่หลายรอบแล้ว รอบนี้ลุงไม่มีของให้ มือเปล่าก็สู้ได้ ไปต่อได้เลย';
/** the step is over: pays, turns over. What comes back is for the eyes: { lesson: id, i: which one, now, of, over, things, exp, say: words for him } */
function end(w, paid) { const { t } = w, i = t.quest[0], s = LESSONS[i], r = { lesson: s.id, i, now: s.n, of: s.n, over: true, things: [], exp: 0 }; t.quest = [i + 1, 0]; if (!paid) { const none = t.poor && s.id === 'farmer'; if (none) r.say = POOR; for (const id in !none && s.gift || {}) if (!ITEMS[id].slot || mine(t, id)) { give(t, id, s.gift[id]); r.things.push([id, s.gift[id]]); } mark(t, 'quest'); if (s.exp) { r.exp = s.exp; w.grow(s.exp); } } return r; }
/** one more of what the step asks for */
export function count(w, part) { const { t } = w, [i, n, had = 0] = t.quest, s = LESSONS[i]; if (n >= s.n) return { ...end(w, true), quiet: true }; if (n + 1 >= s.n) return end(w); t.quest = s.parts ? [i, n + 1, had | 1 << s.parts.indexOf(part)] : [i, n + 1]; return { lesson: s.id, i, now: n + 1, of: s.n, over: false, things: [], exp: 0 }; }
/** turns over whatever is over by itself. An old save may have a step that was paid already and only not turned over yet */
export function turn(w) { const { t, lv } = w, s = LESSONS[t.quest[0]]; if (!s) return null; if (t.quest[1] >= s.n) return { ...end(w, true), quiet: true }; if (s.id === 'rise' && !t.adv && !ready(t, lv)) { t.quest = [AT.adept, 0]; /* the points were taken back */ return { lesson: 'adept', back: true }; } return reached(t, lv, s.id) >= s.n ? end(w) : null; }
