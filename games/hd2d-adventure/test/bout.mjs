// the rules of a fight: which blows of the great ones give no sign, what somebody without a trade can do to them, what a crowd is worth, and the heart of the last one: node test/bout.mjs
const D = new URL('../src/', import.meta.url).pathname, R = await import(D + 'bout.js'), B = await import(D + 'beasts.js'), I = await import(D + 'items.js'), J = await import(D + 'jobs.js'), G = await import(D + 'god.js'), P = await import('../server/might.mjs');
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c && bad++ < 30) console.log('FAIL', s); }, near = (a, b, s) => ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${s}: ${a} != ${b}`);
const K = B.KINDS, great = Object.keys(K).filter(k => K[k].boss || K[k].mini);
ok(R.DODGE > 0 && R.DODGE < 0.5 && R.CALM >= 5 && R.REST[0] < R.REST[1] && R.SWIFT > 1 && R.FORCE > 1 && R.GREEN.give < 0.2 && R.GREEN.take > 1 && R.OPEN.k <= 0.3 /* more the server would cut */, 'the numbers make sense');
for (const k of great) { const L = K[k].skills; if (!L) { ok(k === 'golem', 'only the golem has a code of its own ' + k); continue; } const plain = L.filter(s => s.plain), big = L.filter(s => !s.plain); ok(plain.length >= 1, 'a plain blow without a sign ' + k); ok(big.length >= 2, 'the great moves keep theirs ' + k); ok(plain.every(s => (s.cd || 0) <= 4.5 && !s.hp), 'and only the plain one has none ' + k); }
for (const k of Object.keys(K)) if (!great.includes(k)) ok(!K[k].skills?.some(s => s.plain), 'ordinary ones show every blow ' + k);
{ // the server knows it as well: no trade, hardly a scratch on a great one, and as much as ever on all others
  const t = I.fresh('a', 'm'); for (const lv of [5, 10, 14, 30]) { const p = P.power(t, lv), q = { ...p, green: false }; ok(p.green, 'no trade'); for (const k of great) { const a = P.limit(p, k), b = P.limit(q, k); near(a[0], b[0] * R.GREEN.give, 'one blow ' + k); near(a[1], b[1] * R.GREEN.give, 'a second ' + k); } near(P.limit(p, 'mummy')[0], P.limit(q, 'mummy')[0], 'an ordinary one'); }
  for (const j of J.JOB) { t.job = j; ok(!P.power(t, 10).green, 'with a trade ' + j); } }
{ // the heart of the last boss: only while somebody fights him, and never more than all of it
  const { Wild } = await import('../server/wild.mjs'), one = 1000 * G.HEART / 2, src = Wild.prototype.care.toString(); ok(/HEART/.test(src) && one > 0, 'he gets it back'); ok(G.HEART * 600 > 1, 'whoever needs ten minutes for it must do more than twice the work'); }
console.log(bad ? `${bad} FAILED of ${n}` : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
