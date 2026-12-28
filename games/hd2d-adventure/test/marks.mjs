// The mark of a maker in the key of a thing: who may write it, what it gives, and that nothing on the way loses it.
//   node test/marks.mjs
import * as I from '../src/items.js';
import * as C from '../src/craft.js';
import * as T from '../src/trade.js';
import { act, ACTS } from '../src/acts.js';
import '../src/acts_goods.js';
import { watch } from '../src/ledger.js';
import { SOULS, SOUL } from '../src/souls.js';
import { COATS } from '../src/kinds.js';
let n = 0, bad = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL', s); } return c; }, eq = (a, b, s) => ok(JSON.stringify(a) === JSON.stringify(b), `${s}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`);
const smith = (name = 'สิงห์ดำ', more = {}) => { const t = I.revive({ ...I.fresh(name, 'm'), job: 'merchant', adv: true, gold: 5e6, ...more }, 100); t.bag ||= {}; return t; }, stock = (t, id, el = '') => { for (const [k, q] of Object.entries(C.recipe(id, 0, el).need)) I.give(t, k, q); }, best = () => 0;
const M = I.markOf('สิงห์ดำ'), F = I.markOf('สิงห์ดำ', 'fire');

{ // the key
  for (const k of ['iron-' + M, 'iron-' + F, 'iron.2-' + F, 'iron.4+10-' + F, 'straw-' + M]) { ok(I.valid(k), 'good ' + k); const [a, g, p, S, m] = I.split(k); eq(I.join(a, g, p, S, m), k, 'there and back'); eq([I.maker(k), I.base(k)], ['สิงห์ดำ', k.split(/[.+~-]/)[0]], 'whose'); }
  for (const k of ['berry-nYQ', 'ore-nYQ', 'iron-xYQ', 'iron-', 'iron-n', 'iron-YQ', 'iron-nPDw', 'iron-fYR', 'straw-fYQ', 'iron-nYQ-nYQ', 'iron-nYQ+3', 'iron-nYQ.2', 'iron-nYQ==', 'iron-nYQ ', 'iron-n<b>', 'iron-n' + 'YWFh'.repeat(9)]) ok(!I.valid(k), 'bad ' + k);
  for (const k of ['iron', 'iron.2+3', 'straw+10', 'berry']) eq([I.valid(k), I.maker(k), I.madeEl(k), I.bonus(k)], [true, '', null, 0], 'an old key is what it was: ' + k);
  for (const s of ['Smith_01', 'ก', 'ป้าช่างผู้ยิ่งใหญ่แห่งธารศิลา', '<img src=x>', '', '😀😀', null, 'a'.repeat(500), '__proto__', 'e\u0301']) { const k = 'iron-' + I.markOf(s, 'wind'); ok(I.valid(k) && I.maker(k) && [...I.maker(k)].length <= 14 && /^[A-Za-z0-9_-]+$/.test(I.markOf(s)) && I.madeEl(k) === 'wind', `any name gives a good key: ${s} ${k}`); }
  /* the longest there can be, and the lock of a trade full of them */ const long = I.IDS.filter(i => I.ITEMS[i].slot && !I.ITEMS[i].bound).map(i => I.join(i, 4, 10, SOUL.filter(k => SOULS[k].slot === I.ITEMS[i].slot).sort((a, b) => b.length - a.length).slice(0, I.sockets(i)), I.markOf('ช่างผู้ยิ่งใหญ่ทุกแคว้น', I.ITEMS[i].slot === 'arm' ? 'holy' : ''))).sort((a, b) => b.length - a.length);
  ok(long.every(I.valid), 'all of them are good'); ok(long[0].length < 60, 'the longest key ' + long[0].length); const lock = T.seal({ gold: I.RICH, items: Object.fromEntries(long.slice(0, T.WIDE).map(k => [k, 999])) }).length * 2; ok(lock < 1400, 'fits into a lock (net.js): ' + lock); }

{ // what it gives: three to five in a hundred by grade, the price stays
  eq(I.CRAFTED, [.03, .035, .04, .045, .05], 'the bonus'); for (const id of C.MADE) for (let g = 0; g < 5; g++) { if (!I.graded(id) && g) continue; const a = I.join(id, g), b = I.join(id, g, 0, [], M), x = {}, y = {}; for (const k in I.ITEMS[id]) if (typeof I.ITEMS[id][k] === 'number') { x[k] = I.gives(a, k); y[k] = I.gives(b, k); } ok(I.price(a) === I.price(b), 'the price ' + b); eq(I.adds(a), I.adds(b), 'the attributes ' + b); 
    for (const k in x) if (x[k]) ok(Math.abs(y[k] / x[k] - (k === 'ward' ? 1 : 1 + I.CRAFTED[g])) < 1e-9, `three to five in a hundred: ${b} ${k} ${y[k] / x[k]}`); if (I.ITEMS[id].atk && I.ITEMS[id].slot) ok(I.power(b) >= I.power(a), 'the attack ' + b); }
  ok(I.handOf('iron.2-' + F).join(' ') === 'ฝีมือของ สิงห์ดำ +4%', 'the words'); ok(I.facts('iron-' + F).some(q => /ธาตุ.*ช่างตีใส่ไว้/.test(q.join ? q.join(' ') : String(q))), 'the element is on the card'); }

{ // the making
  ok(!C.MADE.some(id => I.ITEMS[id].god), 'nothing of a god is made by hand'); ok(C.MADE.every(id => I.valid(I.join(id, 0, 0, [], M))), 'whatever is made can carry a mark');
  for (const id of C.MADE) { const L = C.choices(id), own = I.ITEMS[id].aura; ok(I.ITEMS[id].slot === 'arm' ? L.length >= 4 : !L.length, 'elements for weapons only ' + id); for (const el of L) { const [oil, q] = C.oilFor(id, el); ok(Object.values(COATS).includes(el) && COATS[oil] === el && q === 1 + Math.floor(I.ITEMS[id].lv / 15), `the oil of ${el} ${oil}`); ok(own !== el, `its own is not offered: ${id} ${el}`); } }
  const t = smith(); stock(t, 'iron', 'fire'); watch(t); const r = C.make(t, 'iron', 0, best, 'fire'); ok(r.ok && I.maker(r.key) === 'สิงห์ดำ' && I.madeEl(r.key) === 'fire' && t.bag[r.key] === 1 && !t.bag.coatfire, 'made ' + r.key);
  stock(t, 'iron'); ok(C.make(t, 'iron', 0, best, 'fire') === null && C.make(t, 'iron', 0, best, 'venom') === null, 'no oil, or no such oil: nothing happens'); const u = smith(), dearer = C.MADE.find(id => C.oilFor(id, 'water')?.[1] > 1 && C.recipe(id).sure < 0.95); stock(u, dearer, 'water'); const c = C.make(u, dearer, 0, () => 0.9999, 'water'); ok(c && !c.ok && c.back.coatwater === Math.floor(C.oilFor(dearer, 'water')[1] / 2) && Object.keys(u.bag).every(k => !I.maker(k)), 'a cracked one gives half of the oil back');
  const h = smith('<b>x</b>'); stock(h, 'straw' in Object.fromEntries(C.MADE.map(k => [k, 1])) ? 'straw' : C.MADE.find(i => I.ITEMS[i].slot === 'hat')); const id = C.MADE.find(i => I.ITEMS[i].slot === 'hat'); stock(h, id); const w = C.make(h, id, 0, best); ok(w.ok && I.valid(w.key) && !I.madeEl(w.key), 'a hat has no element'); }

{ // the act: the name is that of the traveller, whatever the page says
  const w = t => ({ server: true, t, lv: 100, exp: 0, land: 'home', near: () => true, now: () => 1.8e12, rnd: best, grow() { }, tell() { }, cry() { }, lent: 0, g: {}, o: {}, y: {} }), t = smith('ลมเหนือ'); stock(t, 'iron', 'fire'); stock(t, 'iron'); watch(t); const was = JSON.stringify(t.bag); ok(ACTS.make, 'there is such an act');
  for (const v of [['iron', 0, 'venom'], ['iron', 0, 'x'], ['iron', 0, F], ['iron', 0, 7], ['iron', 0, null], ['iron', 0, ['fire']], ['iron', 0, 'constructor'], ['iron-' + F, 0], ['iron-' + F, 0, 'fire'], ['godblade', 0], [C.MADE.find(i => I.ITEMS[i].slot === 'hat'), 0, 'fire']]) { const r = act(w(t), 'make', v); ok(!r?.ok && JSON.stringify(t.bag) === was, 'refused ' + JSON.stringify(v) + ' ' + JSON.stringify(r)); }
  const a = act(w(t), 'make', ['iron', 0, 'fire', 'ผู้อื่น']); eq([a.ok, I.maker(a.key), I.madeEl(a.key)], [true, 'ลมเหนือ', 'fire'], 'made and signed by himself'); const b = act(w(t), 'make', ['iron', 0]); eq([b.ok, I.madeEl(b.key)], [true, null], 'a page of before asks without an element'); }

{ // it stays on: the anvil, crystals, the store room, a stall, a trade, a save
  const t = smith('ขวัญ', { job: 'merchant' }), g = SOUL.find(k => SOULS[k].slot === 'arm'), k0 = 'iron.2-' + F; I.give(t, k0); I.give(t, I.oreFor(k0), 5); I.give(t, 'soul' + g); watch(t);
  const f = I.forge(t, k0, null, best); eq(f.key, I.join('iron', 2, 1, [], F), 'refined'); const s = I.setSoul(t, f.key, 'soul' + g); eq(s, I.join('iron', 2, 1, [g], F), 'with a crystal'); eq(I.pullSoul(t, s, 0, true), f.key, 'and out again (closed in the game)');
  T.stash(t, f.key); eq([t.store[f.key], t.bag[f.key]], [1, undefined], 'in the store room'); T.fetchBack(t, f.key); eq(t.bag[f.key], 1, 'and back');
  const r = I.revive(JSON.parse(JSON.stringify(t)), 100); eq(r.bag[f.key], 1, 'an older save read again'); eq(I.revive({ ...JSON.parse(JSON.stringify(t)), bag: { 'iron-xYQ': 1, 'iron-fYR': 1, berry: 1 } }, 100).bag, { berry: 1 }, 'a made-up mark is thrown away');
  const none = T.none, a = { ...none(), items: { [f.key]: 1 } }, u = smith('ผู้ซื้อ'); u.bag = { berry: 3 }; ok(T.fitOffer(a), 'may be offered'); const b = { ...none(), items: { berry: 1 } }; T.swap(t, a, b); T.swap(u, b, a); eq([t.bag[f.key], u.bag[f.key]], [undefined, 1], 'changed hands, the mark went with it');
  T.openStall(u, 'home', [0, 0]); T.offer(u, f.key, 1, 900); eq(u.stall.list[0][0], f.key, 'on a stall'); T.closeStall(u); eq(u.bag[f.key], 1, 'and home again'); ok(!T.wishable(f.key), 'nobody can wish for a signed one'); }
{ // whatever can be asked for lies in one of the heaps of the window in which it is chosen (src/stall.js, which needs a page: so its two lines are read here)
  const s = (await import('fs')).readFileSync(new URL('../src/stall.js', import.meta.url), 'utf8'), A = eval(s.match(/^const (HEAPS = \[.*?\]\]), PARTS/m)[1].replace('HEAPS =', 'const HEAPS =') + ';' + s.match(/^export const ASKED = (.*)$/m)[1]), all = Object.keys(I.ITEMS).filter(k => T.wishable(k)); ok(all.length > 300 && all.every(k => A.some(q => q[1](I.item(k)))), 'a heap for everything: ' + all.filter(k => !A.some(q => q[1](I.item(k)))).join(' ')); ok(A.every(q => all.some(k => q[1](I.item(k)))), 'no empty heap'); }

{ // the element: oil, then the smith, then the weapon itself
  const t = smith(); t.bag = { ['iron-' + F]: 1, iron: 1 }; t.arm = 'iron-' + F; eq(I.bladeOf(t), 'fire', 'forged in'); t.coat = ['coatwater', 60]; eq(I.bladeOf(t), 'water', 'an oil on top wins'); t.coat = null; t.arm = 'iron'; ok(!I.bladeOf(t), 'a plain one has none'); t.arm = 'iron-' + M; ok(!I.bladeOf(t), 'signed only: none'); }
console.log(bad ? `${bad} of ${n} FAILED` : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
