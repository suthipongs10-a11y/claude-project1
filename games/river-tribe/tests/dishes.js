/* อาหารแต่ละจานคุ้มไหม: ทุกด่าน ทุกระดับ 6 ทีม x 3 คู่หู  ช่อง = ชนะ/HP เฉลี่ยที่เหลือ   node tests/dishes.js
   ตกเมื่อมีจานที่ไม่ช่วยอะไรเลย หรือมีจานเดียวที่ดีสุดเกินครึ่งของทุกกรณี */
const R = require('../js/rules.js');
const comps = [['guard','spear','heal'],['guard','sling','heal'],['guard','spear','sling'],['guard','spear','spear'],['guard','guard','heal'],['spear','sling','heal']];
const mk = (js, lv) => js.map((j, i) => ({ id: i + 1, name: j, look: 0, job: j, lv: { [j]: lv } })), s0 = { b: [] };
function run(js, lv, st, pet, dish) { const T = mk(js, lv); let hp = {}, used = false, r = 0; const N = st.route ? R.routeOf(st) : [{ t: 'fight', foes: st.foes }];
  for (const n of N) { if (n.t !== 'fight') { const h = n.t === 'camp' ? .4 : 0; for (const p of T) if (hp[p.id] !== 0) hp[p.id] = Math.min(1, (hp[p.id] ?? 1) + h); continue; }
    const L = T.filter(p => hp[p.id] !== 0), b = R.newBattle(s0, L, n.foes, { pet, dish, used, hp, mul: st.mul || 1, hit: st.hit, mod: st.mod }); while (!b.over) R.round(b, R.auto(b)); r += b.r - 1; if (dish === 'custard' && !b.save) used = true; for (const u of b.u) if (!u.side) hp[u.pid] = u.hp / u.max; if (b.over !== 'win') return { w: 0, hp: 0, r }; }
  return { w: 1, hp: T.reduce((a, p) => a + (hp[p.id] ?? 1), 0) / 3, r }; }
const best = {}, helps = {}; let cases = 0;
const D = [null, 'soup', 'clam', 'curry', 'custard', 'treat'];
console.log('ด่าน'.padEnd(26), D.map(d => (d || '-').padStart(12)).join(''));
for (const st of R.STAGES) for (const rk of [0, 1, 2]) { const S = R.stageAt(st, rk); for (const lv of (rk ? [3, 4, 5, 6, 7, 8] : [1, 2, 3])) {
  const sc = []; const row = D.map(d => { const q = ['otter','deer','squirrel'].flatMap(p => comps.map(c => run(c, lv, S, p, d))); sc.push(q.reduce((a, x) => a + x.w * 2 + x.hp, 0)); return `${q.reduce((a, x) => a + x.w, 0)}/${(q.reduce((a, x) => a + x.hp, 0) / q.length * 100).toFixed(0)}`.padStart(12); }); if (row.every(x => /^\s*18\/(8|9|10)\d/.test(x)) || row.every(x => x.trim() === '0/0')) continue; cases++; const z = Math.max(...sc); D.forEach((d, i) => { if (!d) return; if (sc[i] === z) best[d] = (best[d] || 0) + 1; if (sc[i] > sc[0] + .5) helps[d] = (helps[d] || 0) + 1; }); console.log((st.name.slice(0, 14) + ' r' + rk + ' lv' + lv).padEnd(26), row.join('')); } }

console.log('ดีที่สุดกี่กรณีจาก', cases, best, '\nช่วยได้ชัดกี่กรณี', helps); const bad = D.slice(1).filter(d => !helps[d] || !best[d] || best[d] > cases / 2); console.log(bad.length ? 'ต้องปรับ: ' + bad.join(' ') : 'สมดุลผ่าน'); process.exit(bad.length ? 1 : 0);
