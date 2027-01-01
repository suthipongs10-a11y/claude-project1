// The great ones and whoever shoots at them from where they cannot come (src/siege.js). node test/siege.mjs
import { KINDS, CREW } from '../src/beasts.js';
import { SIEGE, beyond } from '../src/siege.js';
let n = 0, bad = 0; const ok = (c, s, v) => { n++; if (!c) { bad++; console.log('FAIL', s, v ?? ''); } };
const great = Object.keys(KINDS).filter(k => KINDS[k].boss || KINDS[k].mini); ok(great.length === 42, 'all of them', great.length);
for (const k in KINDS) { const K = KINDS[k], L = (K.skills || []).filter(s => s.siege); if (!great.includes(k)) { ok(!L.length, 'nothing for ordinary ones: ' + k); continue; } if (K.mild) { ok(!L.length, 'nor for the mild golem'); continue; }
  ok(L.length >= 1 && K.skills.length <= 31, 'an answer: ' + k, K.skills.length); ok(K.skills.slice(-L.length).every(s => s.siege), 'behind all others, or the numbers on the wire change: ' + k);
  const rain = L.find(s => s.r[1] === 26 && s.cd === 5), crew = L.find(s => s.cd === 30), hop = L.find(s => s.act); ok(rain, 'stones: ' + k); ok(!!crew === !!CREW[k], 'guards for those who have some: ' + k); ok(hop || !K.v, 'whoever walks can leap: ' + k);
  for (const s of L) ok(!s.plain && s.w >= 0.7 && s.p > 0 && s.a && typeof s.a === 'string', 'a great move, with time to get away: ' + k + ' ' + s.n); }
const m = { hx: 0, hz: 0, K: { den: 20 } }, out = () => false; ok(!beyond(m, { x: 20, z: 0 }, out) && beyond(m, { x: 22, z: 0 }, out), 'outside its ground'); ok(!beyond({ hx: 0, hz: 0, K: {} }, { x: 90, z: 0 }, out), 'those without a ground of their own'); ok(beyond({ hx: 0, hz: 0, K: {} }, { x: 1, z: 0 }, () => true), 'out of a camp'); ok(SIEGE.home < 60, 'never as far as the server allows');
console.log(bad ? bad + ' BAD' : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
