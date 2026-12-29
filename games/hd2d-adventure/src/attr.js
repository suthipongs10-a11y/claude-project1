// What a traveller is made of: six attributes. Every level brings points for them, good equipment adds some of its own, and each is
// worth something in a fight. Numbers and names only, like items.js.
//
// They are kept in t.st = { str, agi, vit, int, dex, luk }. Everybody starts with 1 of each, and that first one gives nothing: what
// counts is what comes on top of it.
import { TOP } from './jobs.js';
import { FULL_POINTS } from './gems.js';

export const ATTR = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
export const ATTRS = {
  str: { tag: 'STR', name: 'พละกำลัง', css: '#ff9d7a' }, agi: { tag: 'AGI', name: 'ความคล่องแคล่ว', css: '#9be88f' }, vit: { tag: 'VIT', name: 'ความอึด', css: '#ffd76a' },
  int: { tag: 'INT', name: 'สติปัญญา', css: '#9cc4ff' }, dex: { tag: 'DEX', name: 'ความแม่นยำ', css: '#8df0d8' }, luk: { tag: 'LUK', name: 'โชค', css: '#e2a8ff' },
};
/** what makes the blows of a class strong */
export const MAIN = { novice: 'str', knight: 'str', mage: 'int', archer: 'dex', priest: 'int', assassin: 'str', merchant: 'str' };
export const mainOf = t => MAIN[t.job || 'novice'];
/** what a class is by birth, after Ragnarok Online (README, "จุดเด่นจุดด้อยของแต่ละอาชีพ"): hp = its life against that of others of its level, def = how much of what it wears
 *  and learns against blows it can use, wall = no more than so much of it ever, flee = quick feet from the start, nimble = what a point of AGI is worth for them, slip = no more than so much of it ever, force = what its blows are worth, mind = SP for a level */
export const BODY = {
  novice: { hp: 1, def: 1, wall: 0.5, flee: 0, nimble: 1, slip: 0.35, force: 1, mind: 0.8 },
  knight: { hp: 1.3, def: 1.1, wall: 0.68, flee: 0, nimble: 0.8, slip: 0.25, force: 1, mind: 0.9 /* these in the proportions of Ragnarok: knight 3, hunter, assassin and smith 4, priest 8, wizard 9 */ },
  merchant: { hp: 1.05, def: 1, wall: 0.56, flee: 0, nimble: 1, slip: 0.3, force: 1.1, mind: 1.2 },
  priest: { hp: 0.95, def: 0.9, wall: 0.5, flee: 0, nimble: 0.8, slip: 0.25, force: 1.1, mind: 2.4 },
  assassin: { hp: 0.8, def: 0.65, wall: 0.4, flee: 0.12, nimble: 1.6, slip: 0.55, force: 1, mind: 1.2 },
  archer: { hp: 0.75, def: 0.65, wall: 0.4, flee: 0.08, nimble: 1.5, slip: 0.5, force: 1.12, mind: 1.2 },
  mage: { hp: 0.7, def: 0.55, wall: 0.35, flee: 0, nimble: 0.3, slip: 0.1, force: 1.08, mind: 2.7 },
};
export const bodyOf = job => BODY[job || 'novice'] || BODY.novice;
/** what one point gives, in the terms of stats() */
const PER = { str: { cdmg: 0.003 }, agi: { haste: 0.002, flee: 0.0025, speed: 0.001 }, vit: { hearts: 0.05, def: 0.002, vigor: 0.015, dose: 0.01 /* what heals does more for him: doseOf in bout.js */ }, int: { wit: 1 /* what it does for SP: manaOf and flowOf in bout.js */, heal: 0.005 }, dex: { cdr: 0.003, hit: 1 /* hitOf in bout.js */ }, luk: { crit: 0.002, luck: 0.006, grace: 0.001 /* a blow goes past by sheer luck: smash in combat.js */, hit: 1 / 3 } }, FORCE = 0.007, SIDE = 0.0015;
/** what n points of an attribute are worth for a class */
export function worth(job, k, n) { const o = {}; for (const q in PER[k]) o[q] = PER[k][q] * n; if (o.flee) o.flee *= bodyOf(job).nimble; if (k === MAIN[job || 'novice']) o.might = FORCE * n; else if (k === 'str' || k === 'int' || k === 'dex') o.might = SIDE * n; return o; }

// ---- points
export const CAP = 99, A_LEVEL = 3, plain = () => ({ str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 });
/** what the step from v to v + 1 costs: the higher, the dearer */
export const cost = v => v < 20 ? 1 : v < 40 ? 2 : v < 60 ? 3 : v < 80 ? 4 : 5;
export const paid = v => { let s = 0; for (let i = 1; i < v; i++) s += cost(i); return s; };
export const attrPurse = lv => A_LEVEL * (Math.max(1, Math.min(lv, TOP)) - 1);
export const attrSpent = t => ATTR.reduce((s, k) => s + paid(t.st[k]), 0);
/** on top of what the levels bring: two for every land whose crystals are complete (gems.js) */
export const attrMore = t => (t.gem?.done.length || 0) * FULL_POINTS;
export const attrPoints = (t, lv) => Math.max(0, attrPurse(lv) + attrMore(t) - attrSpent(t));
/** one more of k; false = the points do not reach, or it is as high as it goes */
export function raise(t, k, lv) { if (!ATTR.includes(k) || t.st[k] >= CAP || attrPoints(t, lv) < cost(t.st[k])) return false; t.st[k]++; return true; }
/** all points back, free of charge */
export function attrReset(t) { t.st = plain(); }
/** is there anything the points could buy */
export const canRaise = (t, lv) => { const n = attrPoints(t, lv); return n > 0 && ATTR.some(k => t.st[k] < CAP && cost(t.st[k]) <= n); };
/** how a class would share its points */
export const SHARE = { novice: { str: 4, vit: 3, agi: 2, luk: 1 }, knight: { str: 5, vit: 4, agi: 2, dex: 1 }, mage: { int: 6, dex: 3, vit: 2, luk: 1 }, archer: { dex: 6, agi: 3, luk: 2, vit: 1 }, priest: { int: 5, vit: 4, dex: 2, luk: 1 }, assassin: { str: 5, agi: 4, luk: 3, vit: 1 }, merchant: { str: 5, vit: 4, luk: 2, dex: 1 } };
/** spends everything there is the way the class would; returns how many steps that were */
export function attrSpread(t, lv) { const W = SHARE[t.job || 'novice']; let n = 0; const next = (L, by) => L.filter(k => t.st[k] < CAP && cost(t.st[k]) <= attrPoints(t, lv)).sort((a, b) => by(a) - by(b))[0]; for (let k; (k = next(Object.keys(W), k => (paid(t.st[k]) + 1) / W[k]) || next(ATTR, k => t.st[k])) && raise(t, k, lv);) n++; return n; }
/** out of a save: whole numbers, and never more than the level has paid for */
export function keepAttr(t, q, lv) { const s = q && typeof q === 'object' && !Array.isArray(q) ? q : {}; for (const k of ATTR) t.st[k] = Math.min(CAP, Math.max(1, Math.floor(Number(s[k])) || 1)); if (attrSpent(t) > attrPurse(lv) + attrMore(t)) attrReset(t); }

// ---- what good equipment adds: a line for every grade above the ordinary one. It is always the same for the same thing and grade, so
// that a thing in a bag, in a stall and in somebody else's hands is worth the same
const LINE = [1, 0.75, 0.6, 0.5], BOOST = [0, 1, 1.25, 1.6, 2.1], OF_AURA = { frost: 'int', fire: 'str', wind: 'agi', storm: 'dex', holy: 'vit', shadow: 'luk', venom: 'luk', earth: 'vit', wood: 'vit' };
/** the four attributes of a weapon: what its class lives from, what its element stands for, and what else the class likes */
export const ofArm = (cls, aura) => [...new Set([MAIN[cls], OF_AURA[aura], ...Object.keys(SHARE[cls]), ...ATTR])].filter(Boolean).slice(0, 4);
/** the lines of a thing of level lv: [[attribute, how much], ...] */
export const lines = (four, lv, grade) => four.slice(0, grade).map((k, i) => [k, Math.max(1, Math.round((1 + lv / 11) * LINE[i] * BOOST[grade]))]);
