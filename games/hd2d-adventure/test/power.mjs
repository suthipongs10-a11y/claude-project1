// the clock of a hidden page, and what is kept of the settings for the battery: node test/power.mjs
import { readFileSync } from 'node:fs';
const D = new URL('../src/', import.meta.url).pathname; let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL', s); } }, wait = ms => new Promise(r => setTimeout(r, ms));
const C = await import(D + 'clock.js');
{ // rung before its timer: once, and never again
  let a = 0, b = 0; const t0 = performance.now(); C.later(() => a++, 60); C.later(() => b++, 5000); C.chime(t0 + 200); ok(a === 1 && b === 0, 'what is due is rung, the rest waits'); await wait(90); ok(a === 1, 'not twice'); C.chime(t0 + 9000); ok(b === 1, 'the other one later'); }
{ let a = 0; const q = C.later(() => a++, 20); C.drop(q); C.drop(q); C.drop(0); C.drop(undefined); C.chime(performance.now() + 99); await wait(40); ok(a === 0, 'taken back'); }
{ let a = 0; const q = C.every(() => a++, 1000); let t = performance.now(); C.chime(t + 1100); ok(a === 1, 'once a round'); C.chime(t + 1100 + 5000); ok(a === 2, 'what was missed is not made up for'); C.drop(q); C.chime(t + 99999); ok(a === 2, 'ended'); }
{ let a = 0; const q = C.every(() => { a++; C.drop(q); }, 10); await wait(60); ok(a === 1, 'may end itself'); const e = console.error; console.error = () => { }; let b = 0; C.later(() => { throw new Error('x'); }, 0); C.later(() => b++, 0); C.chime(performance.now() + 5); console.error = e; ok(b === 1, 'one that fails does not stop the others'); }
{ // without a worker the timers of the page do it
  const W = globalThis.Worker; delete globalThis.Worker; let a = 0; const p = new C.Pulse(() => a++); p.rate(10); await wait(80); ok(a > 3, 'beats'); p.rate(0); const b = a; await wait(40); ok(a === b, 'stops'); if (W) globalThis.Worker = W; }
{ const src = readFileSync(D + 'power.js', 'utf8').replace(/^import .*$/gm, '').replace(/^css\([\s\S]*?`\);$/m, '').replace(/export class Power \{[\s\S]*$/, ''), P = await import('data:text/javascript,' + encodeURIComponent(src));
  const d = P.settle(null); ok(d.view === 'full' && d.back === true && !d.hand && !d.loud && d.lamp && d.doze === 0, 'as it comes: full picture, goes on in another tab'); for (const q of [5, 'x', [], { view: 'toString', back: 1, doze: 7 }, { view: '__proto__' }]) ok(JSON.stringify(P.settle(q)) === JSON.stringify(d), 'nonsense changes nothing');
  ok(JSON.stringify(P.settle({ ...d, view: 'save', back: false, doze: 5 })) === JSON.stringify({ ...d, view: 'save', back: false, doze: 5 }), 'what was chosen stays');
  const a = { lv: 10, exp: 40, need: 100 }; ok(P.gained(a, { lv: 10, exp: 55, need: 100 }) === 15 && P.gained(a, { lv: 11, exp: 5, need: 200 }) === 65 && P.gained(a, { lv: 10, exp: 10, need: 100 }) === 0 && P.gained(a, { lv: 9, exp: 90, need: 90 }) === 0, 'what came in');
  ok(P.VIEWS.full.ms === 0 && P.VIEWS.mid.ms < 1000 / 60 && P.VIEWS.save.ms < 1000 / 30, 'a screen of 60 pictures loses none by mid, and half of them by save'); }
{ // whatever has to keep its time on a hidden page is not left to its timers
  const M = readFileSync(D + 'main.js', 'utf8'), O = readFileSync(D + 'online.js', 'utf8'); ok(!/setInterval\(/.test(M + O), 'no bare setInterval'); ok(!/(moveT|patchT|again|gone|timer) (\|\|)?= setTimeout/.test(O), 'the line'); ok(/chime\(now\)/.test(M), 'the clock is rung'); }
console.log(bad ? bad + ' of ' + n + ' wrong' : n + ' ok'); process.exit(bad ? 1 : 0);
