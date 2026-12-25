/* หมู่บ้านตัวอย่างที่โตแล้ว สำหรับหน้าทดลอง: สร้างด้วยกติกาจริงทุกขั้น ไม่ได้เขียนเซฟขึ้นมาเอง */
(function (root) {
'use strict';
if (typeof document !== 'undefined') root.SAVE_PREFIX = 'open-';           // หน้าทดลองเก็บเซฟแยก ไม่แตะหมู่บ้านจริง
const R = root.Rules || require('../js/rules.js');
const PLAN = [['training', 15, 9], ['lumber', 17, 13], ['quarry', 10, 5], ['house', 12, 14], ['kitchen', 8, 8], ['garden', 7, 11], ['house', 18, 15], ['pavilion', 15, 16]];
function sample(now, m) {
  const s = R.newGame(now - 36e5, m), full = () => Object.assign(s.res, { wood: 400, stone: 300, food: 400, coin: 200, core: 1, meal: 2, herb: 4, spice: 3, shell: 4, egg: 2 }); let t = now - 36e5; const run = k => { for (let i = 0; i < k; i++) { t += 1000; R.advance(s, m, t); } };
  s.done = { 1: 2, 2: 1, 3: 1 }; s.wins = 4; s.eggs = 1;
  for (const [k, x, y] of PLAN) { full(); let best = null; for (let b = 1; b < 21; b++) for (let a = 2; a < 22; a++) if (R.canPlace(s, m, k, a, b).ok) { const d = Math.hypot(a - x, b - y); if (!best || d < best[2]) best = [a, b, d]; } if (best && R.build(s, m, k, best[0], best[1], 0).ok) run(50); }
  run(400); s.raid = null; s.thief = null; s.sneak = null; R.pickPet(s, 'otter');
  const J = ['guard', 'spear', 'heal', 'sling', 'scout', 'guard']; s.p.forEach((p, i) => { p.job = J[i] || 'scout'; p.lv = { scout: 1, [p.job]: 4 }; p.busy = null; }); s.trained = 5;
  const W = s.b.filter(b => R.BUILD[b.type].make); s.p.forEach((p, i) => { p.work = i >= 6 && W[i - 6] ? W[i - 6].id : 0; });
  Object.assign(s.res, { wood: 160, stone: 90, food: 180, coin: 90, core: 1, meal: 2 }); s.quest = 13; s.t = now; s.driftIn = 4000; s.thiefIn = 9e5; s.raidIn = 6e5; return s;
}
if (typeof module !== 'undefined') module.exports = sample; else root.sampleVillage = sample;
})(typeof window !== 'undefined' ? window : globalThis);
