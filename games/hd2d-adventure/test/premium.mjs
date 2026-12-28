// The shop for diamonds: what it has, the books and clovers whose time runs, and the blow that lands twice: node test/premium.mjs
import * as I from '../src/items.js';
import * as P from '../src/premium.js';
import * as K from '../src/tonic.js';
import { BEASTS, BEAST } from '../src/bestiary.js';
import { SHOPS } from '../src/trade.js';
import { MADE } from '../src/craft.js';

let n = 0, bad = 0; const ok = (c, s, v) => { n++; if (!c) { bad++; console.log('FAIL', s, v === undefined ? '' : JSON.stringify(v)); } }, eq = (a, b, s) => ok(JSON.stringify(a) === JSON.stringify(b), s, [a, b]);

// ---- what is on the shelves
const CASH = I.IDS.filter(i => I.ITEMS[i].cash), sold = new Set(P.GOODS.flatMap(q => q.items.map(e => I.base(e[0])))); eq([...sold].sort(), [...CASH].sort(), 'all of it is sold, and nothing else');
for (const id of CASH) { const q = I.ITEMS[id]; ok(q.bound && q.from === 'ร้านเพชร', 'his alone: ' + id); ok(!BEAST.some(k => BEASTS[k].drops.some(d => d[0] === id)), 'nothing drops it: ' + id); ok(!Object.values(SHOPS).some(s => s.goods.includes(id)) && !MADE.includes(id), 'no other shop, no smith: ' + id); ok(I.words(id).length > 5 && I.icon(id) >= 0, 'words and picture: ' + id); }
for (const q of P.GOODS) { ok(P.good(q.id) === q && P.SHELVES.some(s => s[0] === q.shelf) && P.titleOf(q).length > 3, 'on a shelf: ' + q.id); ok(Number.isSafeInteger(q.price) && q.price > 0 && (!q.was || q.was > q.price), 'its price: ' + q.id); ok(q.items.every(([k, m]) => I.valid(k) && m > 0), 'what is in it: ' + q.id); const each = q.items.reduce((s, [k, m]) => s + (P.good(I.base(k))?.price || 0) * m, 0); if (q.was) eq(q.was, each, 'the price beside it is a true one: ' + q.id); for (const [k] of q.items) { const T = I.ITEMS[I.base(k)]; ok(!T.ore && !T.boost && !T.soul && !T.god && !T.legend, 'nothing that decides: ' + k); } }
ok(P.good('nothing') === null && P.good('__proto__') === null, 'no such thing');
{ const t = I.fresh('ก', 'm'), q = P.good('cobra'); ok(!P.owned(t, q) && P.costOf(q) === q.price, 'not his yet'); t.store['cobra.3'] = 1; ok(P.owned(t, q), 'in the store counts'); eq([P.costOf(q, ['cobra']), P.costOf(P.good('tomea'), ['tomea'])], [0, 15], 'comes back for nothing, a book does not'); }
/* a small help and no more. Each has one thing of its own (cdr, twin, luck...); in what every hat can have none is better than the best of those that are found */ { const best = k => Math.max(...I.IDS.filter(i => I.ITEMS[i].slot === 'hat' && !I.ITEMS[i].cash && !I.ITEMS[i].god).map(i => I.ITEMS[i][k] || 0)); for (const id of CASH.filter(i => I.ITEMS[i].slot === 'hat')) for (const k of ['crit', 'might', 'def', 'hearts', 'sp']) ok((I.ITEMS[id][k] || 0) <= best(k) + 1e-9, `${id}: not the best in ${k}`, [I.ITEMS[id][k], best(k)]); }

// ---- the clocks
{ const t = I.fresh('ก', 'm'); I.give(t, 'tomea', 3); I.give(t, 'cloverc', 9); eq([K.lift(t, 'exp'), K.lift(t, 'drop')], [0, 0], 'nothing at work'); ok(I.tonic(t, 'tomea') === true && t.tonic.exp === 1800 && t.bag.tomea === 2, 'thirty minutes'); I.tonic(t, 'tomea'); eq(t.tonic.exp, 3600, 'time comes on top'); eq([K.lift(t, 'exp'), K.lift(t, 'drop')], [0.5, 0], 'only the one'); ok(I.tonic(t, 'tomeb') === false, 'what is not there cannot be used');
  for (let i = 0; i < 8; i++) ok(I.tonic(t, 'cloverc') === true, 'eight times three hours'); eq(t.tonic.drop, 86400, 'a whole day'); const no = I.tonic(t, 'cloverc'); ok(typeof no === 'string' && t.bag.cloverc === 1, 'no more than that, and it is not lost', no); ok(K.ebb(t, 3599) === false && K.ebb(t, 2) === true && !('exp' in t.tonic) && t.tonic.drop > 0, 'one ends, the other goes on');
  const back = I.revive(JSON.parse(JSON.stringify(t)), 30); ok(Math.abs(back.tonic.drop - t.tonic.drop) < 1, 'kept in the save'); eq(I.revive({ ...JSON.parse(JSON.stringify(t)), tonic: { exp: 1e9, drop: -5, x: 9 } }, 30).tonic, { exp: K.HOLD }, 'nothing made up'); const old = JSON.parse(JSON.stringify(t)); delete old.tonic; eq(I.revive(old, 30).tonic, {}, 'an old save'); }
eq([K.span(38), K.span(60), K.span(61), K.span(2700), K.span(3600), K.span(8100), K.span(86400)], ['38 วิ', '1 นาที', '2 นาที', '45 นาที', '1 ชม.', '2 ชม. 15 น.', '24 ชม.'], 'how long, in words');

// ---- what a clover does: half as much again of everything, the crystals as ever, and no better grades
{ const roll = on => { const t = I.fresh('ก', 'm'); if (on) t.tonic = { drop: 9999 }; const o = {}; for (let i = 0; i < 60000; i++) for (const [k, m] of I.fall(t, 'boar', false)) { const b = I.base(k); o[b] = (o[b] || 0) + m; } return o; }; const a = roll(false), b = roll(true), all = o => Object.entries(o).filter(([k]) => !I.ITEMS[k].soul).reduce((s, e) => s + e[1], 0); ok(all(a) > 500, 'something falls', a); const r = all(b) / all(a); ok(r > 1.2 && r < 1.6, 'more with a clover', r); }

// ---- the blow that lands twice
{ const t = I.fresh('ก', 'm'); I.give(t, 'cobra.3', 1); eq(I.stats(t).twin, 0, 'in the bag it does nothing'); t.hat = 'cobra.3'; eq(I.stats(t).twin, 0.15, 'fifteen of a hundred'); ok(I.facts('cobra.3').some(f => /ดับเบิล/.test(f[0]) && f[1] === '15%') && I.facts('cobra.3+10').some(f => /ดับเบิล/.test(f[0]) && f[1] === '15%'), 'no grade and no refinement changes it', I.facts('cobra.3+10')); }
console.log(bad ? `${bad} FAILED of ${n}` : `ALL ${n} OK`); if (bad) process.exitCode = 1;
