// The great ones and whoever shoots at them from where they cannot come (src/siege.js). node test/siege.mjs
import { KINDS, CREW, EASE } from '../src/beasts.js';
import { SIEGE, beyond, throng, THRONG } from '../src/siege.js';
import { TOWN, inTown } from '../src/map.js';
let n = 0, bad = 0; const ok = (c, s, v) => { n++; if (!c) { bad++; console.log('FAIL', s, v ?? ''); } };
const great = Object.keys(KINDS).filter(k => KINDS[k].boss || KINDS[k].mini); ok(great.length === 42, 'all of them', great.length);
for (const k in KINDS) { const K = KINDS[k], L = (K.skills || []).filter(s => s.siege); if (!great.includes(k)) { ok(!L.length, 'nothing for ordinary ones: ' + k); continue; } if (K.mild) { ok(!L.length, 'nor for the mild golem'); continue; }
  ok(L.length >= 1 && K.skills.length <= 31, 'an answer: ' + k, K.skills.length); const M = K.skills.filter(s => s.mass); ok(M.length === +(K.lv >= EASE && !K.god) && M.every(s => !s.plain && s.w >= 0.7 && s.cd >= 10 && s === K.skills.at(-1) && typeof s.a === 'string'), 'a blow for a whole party, and it can be seen coming: ' + k); ok(K.skills.slice(-L.length - M.length, K.skills.length - M.length).every(s => s.siege), 'behind all others, or the numbers on the wire change: ' + k);
  const rain = L.find(s => s.r[1] === 26 && s.cd === 5), crew = L.find(s => s.cd === 30), hop = L.find(s => s.act); ok(rain, 'stones: ' + k); ok(!!crew === !!CREW[k], 'guards for those who have some: ' + k); ok(hop || !K.v, 'whoever walks can leap: ' + k);
  for (const s of L) ok(!s.plain && s.w >= 0.7 && s.p > 0 && s.a && typeof s.a === 'string', 'a great move, with time to get away: ' + k + ' ' + s.n); }
const m = { hx: 0, hz: 0, K: { den: 20 } }, out = () => false; ok(!beyond(m, { x: 20, z: 0 }, out) && beyond(m, { x: 22, z: 0 }, out), 'outside its ground'); ok(!beyond({ hx: 0, hz: 0, K: {} }, { x: 90, z: 0 }, out), 'those without a ground of their own'); ok(beyond({ hx: 0, hz: 0, K: {} }, { x: 1, z: 0 }, () => true), 'out of a camp'); ok(SIEGE.home < 60, 'never as far as the server allows');
{ /* whom the blow for a whole party looks for: never somebody resting in a town, nor who has left the land, is down or far off */
  const X = TOWN.x, Z = TOWN.z + 8, who = (x, z, o = {}) => ({ steps: [1], f: { P: { x, y: 0, z, hearts: 5, ...o } } }), men = new Map([['near', who(X + 2, Z)], ['town', who(X, TOWN.z - 2)], ['gone', { ...who(X + 3, Z), steps: [] }], ['down', who(X + 4, Z, { hearts: 0 })], ['far', who(X, Z + THRONG.r + 1)]]), hits = [];
  ok(inTown(X, TOWN.z - 2) && !inTown(X, Z), 'the town is where I think'); const b = { x: X, y: 0, z: Z, arena: { fighters: [{ P: { x: X + 1, y: 0, z: Z, hearts: 5 } }, { unseen: true, P: { x: X + 5, y: 0, z: Z, hearts: 5 } }], wild: { h: { crowd: { men } } }, sound: { roar() {} }, vfx: { ring() {} } }, later: (t, f) => f(), rain: x => hits.push(x - X) };
  throng(KINDS[great.find(k => KINDS[k].lv >= EASE)]).hit(b); ok(hits.length === 4 && hits.every(x => Math.abs(x - 1) < 1e-9 || Math.abs(x - 2) < 1e-9), 'two rounds on the two who fight', hits); }
console.log(bad ? bad + ' BAD' : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
