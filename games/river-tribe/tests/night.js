/* คืนเฝ้ายามบังคับให้แบ่งคนจริงไหม: 18 คืน เล่นด้วยโหมดอัตโนมัติ   node tests/night.js
   ตกเมื่อทุ่มคนเก่งไปทางเดียวได้ผลเท่าการแบ่ง ของช่วยเฝ้าไม่มีผล ส่งคนแก้ทางผิดทางไม่ต่าง หรือคืนใดง่ายหรือยากจนทางเลือกไม่มีความหมาย */
const R = require('../js/rules.js'), bad = [], ok = (c, t) => { console.log(c ? 'ผ่าน ' : 'พลาด', t); if (!c) bad.push(t); }, pct = (a, b) => Math.round(100 * a / b);
const ORDER = ['guard', 'scout', 'spear', 'sling', 'heal'], sort = L => [...L].sort((a, b) => ORDER.indexOf(a.job) - ORDER.indexOf(b.job)), mk = (job, lv, id) => ({ id, name: job, look: 0, job, lv: { [job]: lv } });
const comb = (L, k) => k ? L.flatMap((x, i) => comb(L.slice(i + 1), k - 1).map(r => [x, ...r])) : [[]], PETS = [['otter', 'deer'], ['deer', 'otter'], ['squirrel', 'deer'], ['otter', 'squirrel']];
/** ระดับหกคนที่บอทมีจริงเมื่อถึงคืนนั้น */
const LV = [[5, 5, 3, 3, 2, 2], [5, 5, 4, 3, 3, 2], [6, 6, 4, 4, 3, 3], [6, 6, 5, 4, 4, 3], [7, 7, 5, 5, 4, 4], [7, 7, 6, 5, 5, 4], [8, 8, 6, 6, 5, 5], [8, 8, 7, 6, 6, 5], [9, 9, 7, 7, 6, 6], [9, 9, 8, 7, 7, 6], [9, 9, 8, 8, 7, 7], [10, 10, 8, 8, 7, 7], [10, 10, 9, 8, 8, 7], [10, 10, 9, 9, 8, 8], [10, 10, 9, 9, 8, 8], [10, 10, 10, 9, 9, 8], [10, 10, 10, 9, 9, 9], [10, 10, 10, 10, 9, 9]];
const war = (L, rd, o, foes = rd.foes) => { const b = R.newBattle({ b: [] }, sort(L), foes, { mul: rd.mul, hit: rd.hit, mod: rd.mod, has: rd.has, ...o }); while (!b.over) R.round(b, R.auto(b)); return b; };
/** 2 = ยันได้สองทาง  1 = รักษาศูนย์เผ่าได้  0 = แพ้ */
function play(T, st, pets) {
  const bs = T.map((t, i) => war(t, st.roads[i], { pet: pets[i] })), held = bs.map(b => b.over === 'win'); if (held[0] === held[1]) return held[0] ? 2 : 0;
  const w = held[0] ? 0 : 1, hp = {}; for (const u of bs[w].u) if (!u.side && u.hp) hp[u.pid] = Math.min(1, u.hp / u.max + R.NIGHT.rest); const up = T[w].filter(p => hp[p.id]), left = bs[1 - w].u.filter(u => u.side && u.hp > 0); if (!up.length) return 0;
  return war(up, { ...st.roads[1 - w], has: undefined }, { pet: pets[w], hp, left: left.map(u => ({ hp: u.hp / u.max, trait: u.trait })) }, left.map(u => u.key)).over === 'win' ? 1 : 0;
}
const tally = L => ({ two: pct(L.filter(r => r === 2).length, L.length), win: pct(L.filter(Boolean).length, L.length), best: Math.max(...L) }), rows = [], FULL = { tower: true, lantern: true, fence: true };
for (let n = 1; n <= 18; n++) {
  const st = R.nightStage({ b: [], done: { 4: 1 }, night: n - 1 }), X = ['guard', 'spear', 'heal', 'sling', 'spear', 'scout'].map((j, i) => mk(j, LV[n - 1][i], i + 1)), N = [7, 8, 9].map(i => mk('scout', 1, i)), S = comb(X, 3).map(a => [a, X.filter(p => !a.includes(p))]);
  const split = tally(S.flatMap(t => PETS.map(p => play(t, st, p)))), stack = tally(comb(X.slice(0, 5), 3).flatMap(a => PETS.flatMap(p => [play([a, N], st, p), play([N, a], st, [p[1], p[0]])]))), lit = tally(S.flatMap(t => PETS.map(p => play(t, { ...st, roads: st.roads.map(r => ({ ...r, has: FULL })) }, p))));
  const same = X.map(p => mk(p.job, 7, p.id)), sw = comb(same, 3).filter(a => a.some(p => p.id === 1)).map(a => [a, same.filter(p => !a.includes(p))]), turned = sw.filter(t => play(t, st, PETS[0]) !== play([t[1], t[0]], st, PETS[0])).length;
  rows.push({ n, split, stack, lit, turned: pct(turned, sw.length) }); console.log(`      คืนที่ ${String(n).padStart(2)}  แบ่งหกคน: สองทาง ${split.two}% ผ่าน ${split.win}%   ทุ่มทางเดียว: สองทาง ${stack.two}% ผ่าน ${stack.win}%   มีของช่วยเฝ้าครบ: สองทาง ${lit.two}% ผ่าน ${lit.win}%   สลับทางแล้วผลเปลี่ยน ${rows.at(-1).turned}%`);
}
const avg = f => Math.round(rows.reduce((a, r) => a + f(r), 0) / rows.length);
ok(rows.every(r => r.split.best === 2), 'ทุกคืนมีวิธีแบ่งที่ยันได้ทั้งสองทางโดยไม่ต้องมีของช่วย'); ok(rows.slice(4).every(r => r.split.two < 90), 'ตั้งแต่คืนที่ 5 แบ่งส่ง ๆ ไม่ได้ผลทุกแบบ'); ok(rows.every(r => r.split.win >= r.stack.win && r.split.two > r.stack.two), 'แบ่งหกคนที่ฝึกแล้วดีกว่าทุ่มสามคนทางเดียวทุกคืน'); ok(avg(r => r.split.two - r.stack.two) >= 40, `ยันได้สองทางต่างกันเฉลี่ย ${avg(r => r.split.two - r.stack.two)} จุด`);
ok(avg(r => r.lit.two - r.split.two) >= 8 && rows.filter(r => r.lit.two < r.split.two).length <= 2, `หอ โคม รั้ว ช่วยให้ยันได้สองทางเพิ่มเฉลี่ย ${avg(r => r.lit.two - r.split.two)} จุด`); ok(avg(r => r.turned) >= 25, `สลับทีมเดิมไปอีกทาง ผลเปลี่ยนเฉลี่ย ${avg(r => r.turned)}% ของทีม`);
console.log(bad.length ? 'ต้องปรับ: ' + bad.join(', ') : 'ครบทุกข้อ'); process.exit(bad.length ? 1 : 0);
