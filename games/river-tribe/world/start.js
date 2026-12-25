/* หน้าทดลอง: ลงทะเบียนตัวตรวจเซฟ ต่อปุ่ม และให้เลือกเริ่มจากหมู่บ้านใหม่หรือหมู่บ้านตัวอย่าง */
(function () {
'use strict';
const G = window.G, U = G.ui, $ = q => document.querySelector(q); window.Social.world = window.Wild.clean; G.world.wire(); const title = U.title;
U.title = (has, go) => {
  title(has, go); const box = $('#modal .title'); if (!box) return; box.querySelector('p').textContent = 'หมู่บ้านกับป่าเป็นผืนเดียวกันแล้ว พาสามคนข้ามสะพานออกไปเปิดหมอก ข้ามเหว และหาสี่สถานที่ที่ซ่อนอยู่';
  const start = s => { document.body.dataset.mode = 'village'; U.shut(); if (s) G.adopt(s); go(); }, b = document.createElement('button'); b.className = 'btn sec'; b.id = 'go-sample'; b.textContent = has ? 'เริ่มจากหมู่บ้านตัวอย่าง' : 'ลองกับหมู่บ้านที่โตแล้ว'; b.onclick = () => { const f = () => start(window.sampleVillage(Date.now(), G.map())); if (!has) return f(); U.modal('<div class="dlg wood"><h2>เริ่มจากหมู่บ้านตัวอย่าง</h2><p class="c">หมู่บ้านทดลองที่เล่นค้างไว้ในหน้านี้จะหายไป หมู่บ้านจริงบนเว็บไม่เกี่ยว</p><div class="act"><button class="btn sec" id="n-x">ยังก่อน</button><button class="btn go" id="n-ok">เริ่มเลย</button></div></div>'); $('#n-x').onclick = () => { U.shut(); U.title(has, go); }; $('#n-ok').onclick = f; }; box.append(b);
};
})();
