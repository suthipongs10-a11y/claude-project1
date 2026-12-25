// The first ten minutes: eight small errands that show how to move, dress, fight, visit the town and use the smith.
// Each step: t (title), d (what to do), dt (the same for a finger), n (how often), at (where to go; a name = that townsman),
// say (what he says meanwhile), gift (what you get for it), exp.
import { AURA } from './vfx.js';
import { inTown } from './map.js';
import { clamp } from './util.js';

export const TEACHERS = ['ครูนักดาบ', 'ครูนักเวทย์', 'ครูนักธนู', 'ครูนักบวช', 'ครูนักฆ่า'];
export const STEPS = [
  { t: 'คุยกับยามเดินตรวจ', d: 'เดินเข้าไปหายามที่ถนนหน้าประตูเมือง', at: 'ยามเดินตรวจ', n: 1, say: 'มาใหม่สินะ ลองขยับตัวให้คล่องก่อน แล้วไปหาลุงชาวไร่ทางใต้ ลุงมีของจะให้' },
  { t: 'ขยับตัวให้คล่อง', d: 'กด Shift ค้างเพื่อวิ่ง กด Space กระโดด กด K พุ่งหลบ', dt: 'ดันคันบังคับให้สุดเพื่อวิ่ง กดกระโดด กดพุ่ง', n: 3 },
  { t: 'ไปหาลุงชาวไร่', d: 'ตามจุดทองในแผนที่เล็กลงไปทางใต้', at: 'ลุงชาวไร่', n: 1, say: 'เดินทางมือเปล่าไม่ได้หรอก เอาดาบไม้กับหมวกฟางของลุงไปใช้เถอะ', gift: { wood: 1, straw: 1 } },
  { t: 'ใส่ดาบไม้กับหมวกฟาง', d: 'กด B เปิดกระเป๋า แล้วคลิกที่ดาบกับหมวก', dt: 'แตะรูปกระเป๋ามุมซ้ายบน แล้วแตะที่ดาบกับหมวก', n: 2 },
  { t: 'ปราบมอนสเตอร์', d: 'เริ่มจากสไลม์ คลิกหรือกด J เพื่อฟัน กด 1 2 3 ใช้สกิล กด G ให้สู้เอง', dt: 'เริ่มจากสไลม์ กดปุ่มใหญ่เพื่อฟัน ปุ่มรอบ ๆ คือสกิล หรือกดออโต้', at: [[-97, -1], [-119, 5]], n: 4, gift: { berry: 2, jelly: 2 }, exp: 60 },
  { t: 'เข้าเมืองธารศิลา', d: 'เดินผ่านประตูเมืองไปที่ลานน้ำพุ', at: [[-110, -36.4]], n: 1, exp: 40 },
  { t: 'ดูครูอาชีพ', d: 'เดินเข้าไปหาครูรอบน้ำพุ ดูท่าให้ครบ 3 อาชีพ', at: TEACHERS, n: 3, gift: { shard: 2 }, exp: 50 },
  { t: 'ตีบวกอาวุธครั้งแรก', d: 'ไปหาช่างตีเหล็ก กด B แล้วเลือกอาวุธ กดตีบวก', dt: 'ไปหาช่างตีเหล็ก เปิดกระเป๋า เลือกอาวุธ แล้วกดตีบวก', at: 'ช่างตีเหล็ก', n: 1, say: 'เอาวัสดุจากมอนสเตอร์มา ข้าตีบวกอาวุธให้ พลาดได้แต่ไม่มีวันแตก', gift: { berry: 3, honey: 2 }, exp: 60 },
];
export class Quest {
  /** o: { P, F, T() the traveller, folk() the townsmen here, home() are we in the first land, give(id, n), done() all finished, hud, sound, vfx, overlay } */
  constructor(o) { this.o = o; this.e = document.getElementById('quest'); this.seen = new Set(); this.show = ''; this.pt = null; this.d = 0; this.wait = 0; }
  get step() { return STEPS[this.o.T()?.quest[0]] || null; }
  reset() { this.seen.clear(); this.show = ''; this.wait = 0; for (const f of this.o.folk()) if (f.q) { f.q = null; f.lines = null; } }
  /** something happened that a step may be waiting for; key = count each of these only once */
  tell(i, key) { const T = this.o.T(); if (!T || T.quest[0] !== i || this.wait > 0) return; if (key !== undefined) { if (this.seen.has(key)) return; this.seen.add(key); } if (++T.quest[1] >= STEPS[i].n) this.finish(); else { this.o.sound.orb(); this.show = ''; } }
  finish() { const o = this.o, T = o.T(), s = this.step, P = o.P; this.wait = 1.4; T.quest[1] = s.n; this.show = ''; o.sound.chest(); o.vfx.ring(P.x, P.y, P.z, 2, AURA.gold, 0.5); o.vfx.motes(P.x, P.y, P.z, 0.7, AURA.gold, 14, 2.6); o.overlay.text(P.x, P.y + 2.5, P.z, 'สำเร็จ', AURA.gold.css, 1.1); for (const id in s.gift || {}) o.give(id, s.gift[id]); if (s.exp) o.F.gain(s.exp); }
  /** where the step wants you, nearest first; null = nowhere in particular */
  goal() { const s = this.step, P = this.o.P; if (!s?.at || !this.o.home()) return null; let b = null, bd = 1e9; for (const a of Array.isArray(s.at) ? s.at : [s.at]) { let x, z, y; if (typeof a === 'string') { if (this.seen.has(a)) continue; const f = this.o.folk().find(f => f.name === a); if (!f) continue; ({ x, z, y } = f); } else [x, z] = a; const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; b = { x, z, y, d }; } } return b; }
  update(dt) {
    const o = this.o, T = o.T(), P = o.P, s = T && this.step; this.pt = null; if (!s) { if (this.show !== null) { this.show = null; this.e.classList.remove('on'); } return; }
    if (this.wait > 0) { if ((this.wait -= dt) <= 0) { T.quest = [T.quest[0] + 1, 0]; this.seen.clear(); this.show = ''; for (const f of o.folk()) if (f.q) { f.q = null; f.lines = null; } if (!this.step) o.done(); } }
    else { const i = T.quest[0], g = this.pt = this.goal(); this.d = g ? g.d : 0;
      for (const f of o.home() ? o.folk() : []) { if (s.say && f.name === s.at && f.q !== s.say) { f.q = s.say; f.lines = null; } if (!f.s || f.d > 3 || f.near < 0.9) continue; if ((i === 0 || i === 2) && f.name === s.at) { if ((this.near = (this.near || 0) + dt) > 1.1) { this.near = 0; this.tell(i); } } if (i === 6 && TEACHERS.includes(f.name)) this.tell(6, f.name); }
      if (i === 1) { if (P.running) this.tell(1, 'run'); if (P.state === 'air' && P.jumped) this.tell(1, 'jump'); if (o.F.act?.name === 'dash') this.tell(1, 'dash'); }
      if (i === 3) { T.quest[1] = (T.arm ? 1 : 0) + (T.hat ? 1 : 0); if (T.quest[1] > 1) this.finish(); }
      if (i === 5 && inTown(P.x, P.z) && P.z < -27) this.tell(5); }
    const q = T.quest, key = `${q[0]}/${q[1]}/${this.wait > 0}/${this.pt ? Math.round(this.pt.d) : ''}/${o.touch()}`; if (key !== this.show) { this.show = key; const e = this.e, S = STEPS[q[0]]; e.classList.toggle('on', !!S); if (!S) return; e.classList.toggle('ok', this.wait > 0); e.querySelector('b').textContent = S.t; e.querySelector('span').textContent = this.wait > 0 ? 'สำเร็จ' : o.touch() && S.dt || S.d; e.querySelector('small').textContent = `${S.n > 1 ? `ทำแล้ว ${Math.min(q[1], S.n)}/${S.n} ` : ''}${this.pt ? `ห่าง ${Math.round(this.pt.d)} เมตร แตะตรงนี้เพื่อเดินไปเอง` : `ภารกิจ ${q[0] + 1} จาก ${STEPS.length}`}`; } }
  /** a marker over the place, while it is far enough away to need one */
  draw(o, cam, t) { const p = this.pt; if (!p || p.d < 3.2) return; const y = (p.y ?? this.o.floor(p.x, p.z)) + 2.75 + Math.sin(t * 4) * 0.1, q = o.at(cam, p.x, y, p.z); if (!q || q[0] < 0 || q[0] > o.w || q[1] < 0) return; const g = o.g, u = 8 * o.u; g.globalAlpha = clamp((p.d - 3) / 2); g.fillStyle = '#ffd76a'; g.strokeStyle = 'rgba(30,20,4,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(q[0] - u, q[1] - u * 1.2); g.lineTo(q[0] + u, q[1] - u * 1.2); g.lineTo(q[0], q[1]); g.closePath(); g.stroke(); g.fill(); g.globalAlpha = 1; o.dirty = true; }
}
