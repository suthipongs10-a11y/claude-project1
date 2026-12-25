/* หน้าทดลอง: เริ่มจากหมู่บ้านใหม่ หมู่บ้านที่โตแล้ว หรือไปยืนที่ปากธารเลย  เพื่อนบ้านในลุ่มน้ำเป็นตัวจำลอง (world/basin/sim.js) */
(function () {
'use strict';
const G = window.G, U = G.ui, $ = q => document.querySelector(q), W = window.Wild; const title = U.title;
/** หมู่บ้านตัวอย่างที่ทีมเดินผ่านป่ามาถึงปากธารแล้ว ปูทางด้วยกติกาจริง */
const atMouth = () => {
  const s = window.sampleVillage(Date.now(), G.map()), w = W.open(s), all = new Uint8Array(w.seen.length).fill(1), pick = ['guard', 'heal', 'scout', 'spear', 'sling'].map(j => s.p.find(p => !p.busy && p.job === j)).filter(Boolean).slice(0, 3).map(p => p.id);
  for (const k in W.FOES) w.beat[k] = Date.now(); W.depart(w, pick, s.pet); for (let n = 0; n < 200 && !(w.team.x === 17 && w.team.y === 45); n++) { const r = W.plan({ ...w, seen: all }, 17, 45); if (!r) break; for (const q of r.path) { s.res.wood = 190; if (!W.step(w, ...q).ok) break; } } w.beat = {}; w.drops = {}; Object.assign(s.res, { wood: 190, stone: 140, food: 220 }); W.store(s, w); return s;
};
U.title = (has, go) => {
  title(has, go); const box = $('#modal .title'); if (!box) return; box.querySelector('p').textContent = 'หน้าทดลองขั้นที่ 2 ลุ่มน้ำที่แปดหมู่บ้านใช้ร่วมกัน ส้ม ต้นข้าว และใบบัวในหน้านี้เป็นเพื่อนบ้านจำลอง';
  const start = s => { document.body.dataset.mode = 'village'; U.shut(); G.adopt(s); go(); if (G.world.out()) { const w = G.world.state(); G.world.look(w.team.x, w.team.y); G.world.follow(); } }, wipe = () => window.BasinSim && window.BasinSim.wipe();
  const add = (id, cls, text, make) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.id = id; b.textContent = text; b.onclick = () => { const f = () => { wipe(); start(make()); }; if (!has) return f(); U.modal('<div class="dlg wood"><h2>เริ่มใหม่ในหน้าทดลอง</h2><p class="c">หมู่บ้านทดลองที่เล่นค้างไว้ในหน้านี้จะหายไป หมู่บ้านจริงบนเว็บไม่เกี่ยว</p><div class="act"><button class="btn sec" id="n-x">ยังก่อน</button><button class="btn go" id="n-ok">เริ่มเลย</button></div></div>'); $('#n-x').onclick = () => { U.shut(); U.title(has, go); }; $('#n-ok').onclick = f; }; box.append(b); };
  add('go-basin', has ? 'sec' : 'go', 'ไปลองลุ่มน้ำเลย', atMouth); add('go-sample', 'sec', 'เริ่มจากหมู่บ้านที่โตแล้ว', () => window.sampleVillage(Date.now(), G.map()));
};
})();
