// What the players asked for: the auto mode costs things, not hours (unless the owner says so); how the ordinary monsters behave. node test/habits.mjs
import { KINDS, HABIT, habits } from '../src/beasts.js';
import { LAZY, RARE, ease, clean } from '../src/orders.js';
import { HOURS, OPEN, left, meter } from '../src/quota.js';
let n = 0, bad = 0; const ok = (c, s, v) => { n++; if (!c) { bad++; console.log('FAIL', s, v ?? ''); } };
ok(LAZY === 0.2 && RARE === 0.0005 && Math.abs(ease(1) - 0.2) < 1e-9 && ease(0) === 1 && Math.abs(ease(0.5) - 0.6) < 1e-9, 'a fifth of the things, half and half in between');
for (const w in HABIT) for (const k of HABIT[w].split(' ')) ok(KINDS[k][w] === true && !KINDS[k].boss && !KINDS[k].mini, w + ' ' + k);
for (const k in KINDS) if (KINDS[k].boss || KINDS[k].mini) ok(!KINDS[k].calm && !KINDS[k].kin && !KINDS[k].sense, 'the great ones as they were: ' + k); else ok(habits(k).length >= 1, 'words for ' + k);
const wild = Object.values(KINDS).filter(K => !K.boss && !K.mini), part = (a, b) => { const L = wild.filter(K => K.lv >= a && K.lv < b); return L.filter(K => K.calm).length / L.length; };
ok(part(1, 7) === 1 && part(1, 10) > part(40, 70) && part(70, 121) === 0, 'calm at the start, not at the end', [part(1, 7), part(1, 10), part(40, 70), part(70, 121)]);
{ const t = { fair: {} }, now = Date.UTC(2030, 0, 5, 3), day = 864e5; ok(HOURS === OPEN && left(t, now) === Infinity, 'no limit as it comes'); meter(t, now, 5000, HOURS); ok(left(t, now) === Infinity, 'and none after hours of it');
  meter(t, now, 0, 2); ok(left(t, now) <= 7200, 'two hours, if the owner says so', left(t, now)); for (let i = 0; i < 8000; i++) meter(t, now, 1, 2); ok(left(t, now) === 0, 'used up', left(t, now)); ok(left(t, now + day) === 7200, 'and full again the next day', left(t, now + day));
  const z = { fair: {} }; meter(z, now, 1, 0); ok(left(z, now) === 0, 'none for anybody'); }
ok(JSON.stringify(clean({ tap: { mage: ['s1', 's1', 'x', 5], nobody: ['s1'], __proto__: 1 } }).tap) === '{"mage":["s1"]}', 'only skills there are', JSON.stringify(clean({ tap: { mage: ['s1', 's1', 'x', 5], nobody: ['s1'] } }).tap));
console.log(bad ? `${bad} FAILED of ${n}` : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
