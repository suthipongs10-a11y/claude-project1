// The book: every chapter can be read by everybody, on a computer and on a phone, everything it names is there, and nothing that can be worn is missing.
import { readFileSync } from 'node:fs';
import { CHAPTERS, GROUPS } from '../src/manual.js';
import { ITEMS, IDS, WARDROBE, pile, fresh, tester, whose, words, label } from '../src/items.js';
import { BEASTS, BEAST, droppers, page } from '../src/bestiary.js';
import { JOB, JOBS } from '../src/jobs.js';

let n = 0, bad = 0; const ok = (c, ...m) => { n++; if (!c) { bad++; if (bad < 40) console.log('BAD', ...m); } };
const town = readFileSync(new URL('../src/town.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/places.js', import.meta.url), 'utf8') /* who lives there */, OPEN = ['room', 'bag', 'status', 'skill', 'job', 'tales', 'beasts', 'wear', 'pets', 'people', 'guild', 'auto', 'map', 'chat', 'stall', 'guide', 'cash'], KINDS = ['list', 'steps', 'rows', 'keys', 'table', 'tip', 'warn', 'go'];
const readers = []; for (const touch of [false, true]) for (const lv of [1, 10, 50, 100, 120]) for (const j of lv < 10 ? [null] : JOB) { const T = lv === 1 ? fresh('ผู้อ่าน', 'f') : tester('ผู้อ่าน', 'm', lv); T.job = j; T.adv = lv >= 50; readers.push({ T, lv, touch, key: (k, w) => touch ? `แตะ${w}` : `กด ${k}` }); }
const of = (v, c) => typeof v === 'function' ? v(c) : v, text = (s, at) => { ok(typeof s === 'string' && s.trim().length > 0, at, 'no text', s); s = String(s); ok(!/undefined|NaN|null|\[object|Infinity|\$\{/.test(s), at, s); ok(!/[—–]| - /.test(s), at, 'dash', s); ok(!/\*\*|`|\p{Extended_Pictographic}/u.test(s), at, 'marks', s); };

// ---- the table of contents
const ids = CHAPTERS.map(c => c.id), listed = GROUPS.flatMap(g => g[1]); ok(new Set(ids).size === ids.length, 'twice', ids); ok(ids.length === listed.length && listed.every(id => ids.includes(id)) && new Set(listed).size === listed.length, 'contents', ids, listed);
const names = CHAPTERS.map(c => c.name); ok(new Set(names).size === names.length, 'two of one name');
for (const C of CHAPTERS) { ok(ITEMS[C.icon], C.id, 'picture', C.icon); text(C.name, C.id); text(C.line, C.id); ok(C.line.length <= 72, C.id, 'long', C.line.length); ok(C.parts.length > 0 && new Set(C.parts.map(p => p.h)).size === C.parts.length, C.id, 'headings'); }

// ---- every block, for every reader
for (const c of readers) for (const C of CHAPTERS) for (const p of C.parts) {
  text(p.h, C.id); let shown = 0; for (const raw of p.b) {
    const at = `${C.id} / ${p.h}`, b = of(raw, c); if (!b) continue; shown++; if (typeof b === 'string') { text(b, at); continue; }
    const k = Object.keys(b)[0], v = of(b[k], c); ok(Object.keys(b).length === 1 && KINDS.includes(k), at, 'kind', Object.keys(b)); if (k === 'tip' || k === 'warn') text(v, at); else if (k === 'list' || k === 'steps') { ok(v.length > 0, at, 'empty'); v.forEach(t => text(t, at)); }
    else if (k === 'rows' || k === 'keys') { ok(v.length > 0, at, 'empty'); for (const r of v) { ok(r.length === 2, at, r); r.forEach(t => text(t, at)); } }
    else if (k === 'table') { ok(v.head.length <= 4 && v.rows.length > 0 && v.rows.every(r => r.length === v.head.length), at, 'table'); for (const t of v.rows.flat()) text(String(t), at); }
    else if (k === 'go') for (const [name, to] of v) { text(name, at); ok(to.npc ? town.includes(`'${to.npc}'`) : OPEN.includes(to.open), at, 'door', to); } }
  ok(shown > 0, C.id, p.h, 'nothing to read'); }
// a chapter that is named is there
{ const c = readers[0], all = JSON.stringify(CHAPTERS.map(C => C.parts.map(p => p.b.map(b => { b = of(b, c); return b && typeof b === 'object' ? Object.values(b).map(v => of(v, c)) : b; })))); for (const m of all.matchAll(/บท \\"([^"\\]+)\\"/g)) ok(names.includes(m[1]), 'names a chapter that is not there', m[1]); }

// ---- the catalogue
const heaps = WARDROBE.map(w => w[0]), wear = IDS.filter(id => ITEMS[id].slot); ok(wear.length > 230, 'few', wear.length); const T0 = fresh('ก', 'f');
for (const id of wear) { const I = ITEMS[id]; ok(heaps.includes(pile(I)), id, 'in no heap'); ok(I.from && I.lv >= 1 && label(id), id); text(words(id, T0), id); ok(!I.cls || whose(I.cls), id); }
// who drops it: the same as on the page of the creature, and never something else
for (const id of wear) for (const [k, p] of droppers(id)) { ok(p > 0 && p <= 1 && BEASTS[k], id, k, p); const I = ITEMS[id]; ok(page(k).some(q => q.id === id || (I.slot === 'arm' && I.cls !== 'novice' && q.what && (I.god ? /god/.test(q.what) : q.tier === (I.way ? I.step : JOBS[I.cls].arms.indexOf(id) + 1)))), id, k); }
for (const k of BEAST) for (const q of page(k)) if (q.id && ITEMS[q.id].slot) ok(droppers(q.id).some(r => r[0] === k), k, q.id); else if (q.what) { const L = droppers(/god/.test(q.what) ? 'godstaff' : q.what === 'own' || q.what === 'any' ? JOBS.mage.arms[q.tier - 1] : IDS.find(id => ITEMS[id].way && ITEMS[id].step === q.tier)); ok(L.some(r => r[0] === k), k, q.tag); }
// where it says it comes from is true: whoever is named there with a level drops it
for (const id of wear) for (const B of BEAST) { const { name, lv } = BEASTS[B], I = ITEMS[id]; if (I.from.includes(`${name} เลเวล ${lv}`)) ok(droppers(id).some(r => r[0] === B), id, I.name, 'says', name); }
// what is dropped by nobody says so with the place it does come from
const lone = wear.filter(id => !droppers(id).length); console.log('dropped by nobody:', lone.length, lone.map(id => `${ITEMS[id].name} (${ITEMS[id].from})`).join(' | ').slice(0, 1800));
console.log(`${CHAPTERS.length} chapters, ${wear.length} things to wear`); console.log(bad ? `${bad} of ${n} BAD` : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
