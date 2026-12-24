/* ศัตรูด่านเข้มบังคับให้เปลี่ยนทีมจริงไหม: 8 ด่าน x 35 ชุดอาชีพ (ลำดับดีสุด คู่หูดีสุด) x 6 แบบอาหาร โหมดอัตโนมัติ   node tests/enemies.js
   ตกเมื่อทีมเดียวชนะเกือบทุกด่าน ด่านไหนแทบไม่มีใครชนะหรือชนะกันหมด หรือมือใหม่ที่แก้ทางถูกไม่ช่วยอะไร */
const R = require('../js/rules.js'), J = Object.keys(R.JOBS), D = [null, 'soup', 'clam', 'curry', 'custard', 'treat'], P = Object.keys(R.PETS), bad = [], ok = (c, t) => { console.log(c ? 'ผ่าน ' : 'พลาด', t); if (!c) bad.push(t); };
const sets = new Map(); for (const a of J) for (const b of J) for (const c of J) { const k = [a, b, c].sort((x, y) => J.indexOf(x) - J.indexOf(y)).join(' '); sets.set(k, [...(sets.get(k) || []), [a, b, c]]); }
/** คืน 0 = แพ้  1 ถึง 2 = ชนะพร้อมสัดส่วน HP ที่เหลือ */
function run(js, lv, st, pet, dish) {
  const T = js.map((j, i) => ({ id: i + 1, name: j, look: 0, job: j, lv: { [j]: lv[i] } })), W = R.fights(st), hp = {}; let used = false;
  for (let w = 0; w < W.length; w++) {
    const L = T.filter(p => hp[p.id] !== 0), b = R.newBattle({ b: [] }, L, W[w], { pet, dish, used, hp, mul: st.mul, hit: st.hit, mod: st.mod }); while (!b.over) R.round(b, R.auto(b));
    if (b.over !== 'win') return 0; if (dish === 'custard' && !b.save) used = true; for (const u of b.u) if (!u.side) hp[u.pid] = u.hp / u.max; if (w < W.length - 1) for (const p of T) if (hp[p.id]) hp[p.id] = Math.min(1, hp[p.id] + .4);
  }
  return 1 + T.reduce((a, p) => a + hp[p.id], 0) / 3;
}
const best = (orders, lv, st, dish) => Math.max(...orders.flatMap(js => P.map(p => run(js, [lv, lv, lv], st, p, dish))));
const LV = { 1: [6, 8], 2: [6, 8], 3: [7, 8], 4: [7, 9] }, top = [], G = 'guard spear spear', TH = { scout: 'สำรวจ', guard: 'พิทักษ์', spear: 'หอก', sling: 'สลิง', heal: 'หมอ' }, th = k => k.split(' ').map(j => TH[j]).join('+'); let same = 0;
for (const r of [1, 2]) for (const base of R.STAGES) {
  const st = R.stageAt(base, r), lv = LV[base.id][r - 1], row = [...sets].map(([k, o]) => [k, D.map(d => best(o, lv, st, d))]), bare = row.filter(q => q[1][0]).length, any = row.filter(q => q[1].some(Boolean)).length, z = [...row].sort((a, b) => b[1][0] - a[1][0] || Math.max(...b[1]) - Math.max(...a[1]))[0], g = row.find(q => q[0] === G)[1];
  if (g[0]) same++; top.push(z[0]); console.log(`      ${st.name} lv${lv}: ไม่พกอาหารชนะ ${bare}/35 พกอาหาร ${any}/35  ดีสุด ${th(z[0])}  ${th(G)} ${g[0] ? 'ชนะ' : g.some(Boolean) ? 'ต้องพก ' + D.filter((d, i) => d && g[i]).map(d => R.RES[d]).join(' ') : 'แพ้'}`);
  if (bare < 3 || bare > 27 || any < 8) bad.push(st.name + ' ยากหรือง่ายเกินไป');
}
ok(new Set(top).size >= 5, `ทีมที่ดีสุดต่างกัน ${new Set(top).size} ชุดใน 8 ด่าน`); ok(same <= 5, `ทีมเดิมที่เคยชนะทุกด่าน ชนะแบบไม่พกอาหารได้ ${same} จาก 8`); ok(J.every(j => top.some(k => k.includes(j))), 'ทุกอาชีพอยู่ในทีมที่ดีสุดอย่างน้อยหนึ่งด่าน');
const team = (js, lv, st) => Math.max(...[[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].flatMap(o => P.map(p => run(o.map(i => js[i]), o.map(i => lv[i]), st, p, null))));
const pg = R.stageAt(R.STAGES[1], 1), cr = R.stageAt(R.STAGES[2], 2), hr = R.stageAt(R.STAGES[0], 1);
ok(team(['guard', 'spear', 'scout'], [6, 6, 1], pg) && !team(['guard', 'spear', 'spear'], [6, 6, 6], pg), 'ลิ่น: นักสำรวจมือใหม่ระดับ 1 ชนะ แต่นักขว้างหอกระดับ 6 แพ้'); ok(team(['spear', 'spear', 'scout'], [8, 8, 1], cr) && !team(['guard', 'spear', 'heal'], [8, 8, 8], cr), 'ปูเกล็ดหนา: นักสำรวจมือใหม่ช่วยได้มากกว่าหมอยาระดับ 8'); ok(team(['spear', 'spear', 'sling'], [6, 6, 1], hr) > team(['spear', 'spear', 'guard'], [6, 6, 1], hr), 'นกกระสา: พรานสลิงมือใหม่ช่วยทีมหอกได้มากกว่าผู้พิทักษ์มือใหม่');
console.log(bad.length ? 'ต้องปรับ: ' + bad.join(', ') : 'ครบทุกข้อ'); process.exit(bad.length ? 1 : 0);
