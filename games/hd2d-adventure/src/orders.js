// What the auto mode is told: which foes, where, and how it may use the skills. Rules only: the window for it is duty.js, who obeys is auto.js.
import { BEASTS, BEAST } from './bestiary.js';
import { ids } from './ways.js';
import { ITEMS } from './wares.js';
import { REALMS } from './realms.js';

/** how it fights: the name and what that means */
export const WAYS = { full: ['จัดเต็ม', 'ใช้ทุกสกิลทันทีที่พร้อม ล้มไวที่สุด แต่ SP หมดเร็ว'], wise: ['ตามจังหวะ', 'เก็บสกิลไว้ใช้กับตัวแข็งแรงหรือตอนโดนรุม'], hand: ['ตีธรรมดา', 'ไม่ใช้สกิลและท่าไม้ตายเลย เก็บไว้ให้คุณกดเอง'] };
/** how far around the middle it goes, in metres */
export const SIZES = [['แคบ', 10], ['กลาง', 18], ['กว้าง', 30]];
/** what the auto mode costs: things fall only so often from a foe that it has beaten, and it teaches only so much. Whoever plays by hand gets on five times as fast, so what he finds is worth something. Of the coins it brings half, so that they stay worth something, too. Presents stay as they are */
export const LAZY = 0.2, PENNY = 0.5;
/** but what falls more seldom than this by hand (as the books show it: of a thing to wear every grade for itself) falls as often as ever */
export const RARE = 0.0005;
/** how often things fall, and how much one learns, when the share a (0..1) of one's own blows was dealt while the auto mode was on */
export const ease = a => 1 - (1 - LAZY) * Math.min(1, Math.max(0, a || 0));
/** and so much of the coins */
export const thrift = a => 1 - (1 - PENNY) * Math.min(1, Math.max(0, a || 0));
export const SLOTS = ['s1', 's2', 's3', 'ult', ...[1, 2, 3, 4, 5].flatMap(b => ids(b).slice(1))];
const JOBS = ['novice', 'knight', 'mage', 'archer', 'priest', 'assassin', 'merchant'], LAND = [...new Set(BEAST.map(k => BEASTS[k].land))], own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
/** who can be met there: those at home in that land, and whoever has come over from next door to live in one of its camps */
const MET = Object.fromEntries(LAND.map(id => { const guests = (REALMS[id]?.mobs || []).map(c => c[0]); return [id, BEAST.filter(k => BEASTS[k].land === id || guests.includes(k))]; }));

/** as it was before anybody asked for something: way, off = { job: [skills it leaves alone] }, back = hits back at others, gems = picks up crystals,
 *  hp, sp = below how many percent it takes something for them (0 = never), only = nothing but what lies in the quick slots, k = those slots, which are his own whether the auto mode is on or not,
 *  tap = { job: [skills] }: what he may use by himself against the one foe the player has clicked on (mark.js). Nothing unless the player says so,
 *  dish, oil = the meal and the oil for the weapon that it takes again whenever the last one has worn off ('' = none),
 *  heal = below how many percent a healing skill is used (0 = never by itself), team = also for friends of the party near by, dodge = steps aside and back by himself,
 *  l = { land: { t: [kinds, none = all], a: [x, z, metres] or null } } */
export const QUICK = 4;
export const usual = () => ({ way: 'wise', off: {}, back: true, gems: true, hp: 0, sp: 0, heal: SHARE.heal, team: true, dodge: true, only: false, k: Array(QUICK).fill(''), tap: {}, l: {}, dish: '', oil: '' });
/** what can lie in a quick slot: whatever a traveller uses up by himself */
export const handy = id => { const I = typeof id === 'string' && own(ITEMS, id) ? ITEMS[id] : null; return !!I && !!(I.eat || I.dish || I.coat || I.tonic); };
/** what works for some minutes and can be taken again by itself: { the place for it: the mark of such a thing } */
export const LASTS = { dish: 'dish', oil: 'coat' }, lasting = (k, id) => typeof id === 'string' && own(ITEMS, id) && !!ITEMS[id][LASTS[k]];
/** the shares it may be told, in steps of five; and what is offered first */
export const SHARE = { min: 10, max: 90, step: 5, hp: 50, sp: 35, heal: 75 };
/** the skills that heal, of those who have any: { job: [skills] } */
export const CURES = { novice: ['s3'], priest: ['x12', 's2', 'x15'] };
const share = v => Number.isFinite(v) && v > 0 ? Math.min(SHARE.max, Math.max(SHARE.min, Math.round(v / SHARE.step) * SHARE.step)) : 0;
/** puts something into a slot, or nothing. What already lies in another one changes places with it */
export function lay(k, i, id) { const L = [...k], j = id ? L.indexOf(id) : -1; if (j >= 0) L[j] = L[i]; L[i] = id || ''; return L; }
export const isUsual = o => JSON.stringify(o) === JSON.stringify(usual());
export const zone = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) && Math.abs(a[0]) < 2000 && Math.abs(a[1]) < 2000 && a[2] >= 6 && a[2] <= 40 ? a.map(v => Math.round(v * 10) / 10) : null;
/** what a save says, or whatever else lies there, made into something that can be used */
export function clean(q) {
  const o = usual(); if (!q || typeof q !== 'object') return o; if (typeof q.way === 'string' && own(WAYS, q.way)) o.way = q.way; if (q.back === false) o.back = false; if (q.gems === false) o.gems = false; o.hp = share(q.hp); o.sp = share(q.sp === undefined && q.sip === true ? SHARE.sp /* that is how it was said before there was a choice */ : q.sp); if (q.heal !== undefined) o.heal = share(q.heal); if (q.team === false) o.team = false; if (q.dodge === false) o.dodge = false; if (q.only === true) o.only = true; for (const k in LASTS) if (lasting(k, q[k])) o[k] = q[k]; if (Array.isArray(q.k)) o.k = o.k.map((_, i) => handy(q.k[i]) && q.k.indexOf(q.k[i]) === i ? q.k[i] : '');
  for (const j of JOBS) { const L = own(q.off, j) && Array.isArray(q.off[j]) ? SLOTS.filter(s => q.off[j].includes(s)) : []; if (L.length) o.off[j] = L; const M = own(q.tap, j) && Array.isArray(q.tap[j]) ? SLOTS.filter(s => q.tap[j].includes(s)) : []; if (M.length) o.tap[j] = M; }
  for (const id of LAND) { const p = own(q.l, id) ? q.l[id] : null, t = Array.isArray(p?.t) ? MET[id].filter(k => p.t.includes(k)) : [], a = zone(p?.a); if (t.length || a) o.l[id] = { t, a }; } return o; }

/** the orders for one land in a form that is quick to ask, or null: do as you like */
export function rule(o, land) { const p = o.l[land]; return p && (p.t.length || p.a) ? { t: p.t.length ? new Set(p.t) : null, a: p.a, back: o.back } : null; }
const off = (r, x, z) => r.a ? Math.hypot(x - r.a[0], z - r.a[1]) - r.a[2] : -1;
/** may it go for this foe? goal = it is at it already, foe = that one has just struck (who it was does not matter then: better than to stand there and take it), over = a boss that is too strong */
export function wanted(r, m, { goal, foe, over } = {}) { if (foe && r.back) return true; return (r.t ? r.t.has(m.kind) : !over) && off(r, m.x, m.z) <= (goal ? 6 : 2); }
/** is this camp, or the lair of a boss, part of it? Lairs only for whoever names the boss */
export const holds = (r, c, lair) => (r.t ? r.t.has(c.kind) : !lair) && off(r, c.x, c.z) <= 0;
/** in words, for a hint. name(kind); one = makes a phrase that a new line must not cut in two */
export function say(o, land, name, one = s => s) { const p = o.l[land], t = p?.t || [], who = !t.length ? '' : t.length < 3 ? `ตีเฉพาะ${t.map(k => one(name(k))).join('กับ')}` : `ตีเฉพาะ ${t.length} ชนิดที่เลือก`, where = p?.a ? one('ในบริเวณที่ปักไว้') : ''; return [who || (where && 'ตีทุกตัว'), where, o.way === 'wise' ? '' : o.way === 'full' ? one('ใช้สกิลจัดเต็ม') : one('ตีธรรมดาอย่างเดียว')].filter(Boolean).join(' '); }
