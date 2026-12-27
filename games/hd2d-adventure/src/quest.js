// What to do next: small errands that show how to move, dress, fight, learn, visit the town and use the smith, and then the long
// road to a class at level 10 and its greater form at level 50.
// Each step: id, t (title), d (what to do; may be a function of the traveller), dt (the same for a finger), n (how often), at
// (where to go; a name = that townsman), say (what he says meanwhile), gift (what you get for it), exp.
import { AURA } from './vfx.js';
import { inTown } from './map.js';
import { FIRST, steps, ready, spent, JOBS } from './jobs.js';
import { ITEMS, mine } from './items.js';
import { clamp } from './util.js';

export const TEACHERS = ['ครูนักดาบ', 'ครูนักเวทย์', 'ครูนักธนู', 'ครูนักบวช', 'ครูนักฆ่า', 'ครูพ่อค้า'];
const miss = (T, lv) => { const s = steps(T, lv).find(s => !s.ok); return s ? `ต่อไป ${s.say} ตอนนี้ ${s.now}/${s.of}` : 'ครบแล้ว'; };
// items.js knows the order (ERRANDS): new ones go to the end, or that table has to change with them
export const STEPS = [
  { id: 'guard', t: 'คุยกับยามเดินตรวจ', d: 'เดินเข้าไปหายามที่ถนนหน้าประตูเมือง', at: 'ยามเดินตรวจ', n: 1, say: 'มาใหม่สินะ ลองขยับตัวให้คล่องก่อน แล้วไปหาลุงชาวไร่ทางใต้ ลุงมีของจะให้' },
  { id: 'move', t: 'ขยับตัวให้คล่อง', d: 'กด Shift ค้างเพื่อวิ่ง กด Space กระโดด กด K พุ่งหลบ', dt: 'ดันคันบังคับให้สุดเพื่อวิ่ง กดกระโดด กดพุ่ง', n: 3 },
  { id: 'farmer', t: 'ไปหาลุงชาวไร่', d: 'ตามจุดทองในแผนที่เล็กลงไปทางใต้', at: 'ลุงชาวไร่', n: 1, say: 'มือเปล่าก็สู้ได้ แต่พันผ้าไว้มือจะไม่เจ็บ เอาผ้าพันมือกับหมวกฟางของลุงไป หญ้าคาบปากนี่ก็เท่ดีนะ', gift: { wrap: 1, straw: 1, grass: 1 } },
  { id: 'dress', t: 'แต่งตัวให้พร้อม', d: T => T.job ? 'กด B เปิดกระเป๋า ใส่อาวุธ หมวก และหญ้าคาบปาก' : 'กด B เปิดกระเป๋า ดับเบิลคลิกผ้าพันมือ หมวกฟาง และหญ้าคาบปากเพื่อใส่', dt: T => T.job ? 'แตะรูปกระเป๋ามุมซ้ายบน ใส่อาวุธ หมวก และหญ้าคาบปาก' : 'แตะรูปกระเป๋ามุมซ้ายบน แตะของแล้วกดสวมใส่ให้ครบสามชิ้น', n: 3 },
  { id: 'slay', t: 'ปราบมอนสเตอร์', d: 'เริ่มจากสไลม์ คลิกหรือกด J เพื่อต่อยและเตะ กด G ให้สู้เอง', dt: 'เริ่มจากสไลม์ กดปุ่มใหญ่เพื่อต่อยและเตะ หรือกดออโต้', at: [[-97, -1], [-119, 5]], n: 4, gift: { berry: 2, jelly: 2 }, exp: 150 },
  { id: 'learn', t: 'อัพสกิลแรก', d: 'กด +1 ที่สกิลที่ชอบ ถ้าไม่เห็นหน้าต่างสกิล กด U', dt: 'แตะรูปดาวที่มีเลขสีแดง แล้วกด +1 ที่สกิลที่ชอบ', n: 1 },
  { id: 'town', t: 'เข้าเมืองธารศิลา', d: 'เดินผ่านประตูเมืองไปที่ลานน้ำพุ', at: [[-110, -36.4]], n: 1, exp: 40 },
  { id: 'teach', t: 'ดูครูอาชีพ', d: 'เดินเข้าไปหาครูรอบน้ำพุ ดูท่าให้ครบ 3 อาชีพ', at: TEACHERS, n: 3, gift: { shard: 2, bronze: 3 }, exp: 50 },
  { id: 'forge', t: 'ตีบวกอาวุธครั้งแรก', d: 'ไปหาช่างตีเหล็ก กดปุ่มร้านช่างตีเหล็ก ใช้แร่สัมฤทธิ์ 1 ก้อน แล้วกดตีเป็น +1', dt: 'ไปหาช่างตีเหล็ก แตะปุ่มร้าน ใช้แร่สัมฤทธิ์ 1 ก้อน แล้วแตะตีเป็น +1', at: 'ช่างตีเหล็ก', n: 1, say: 'เอาแร่สัมฤทธิ์มาสักก้อน ข้าตีบวกอาวุธให้ ไม่มีแร่ก็เอาวัสดุจากมอนสเตอร์มาหลอมได้', gift: { berry: 3, honey: 2 }, exp: 60 },
  { id: 'train', t: `ฝึกฝนให้ถึงเลเวล ${FIRST}`, d: 'ล่ามอนสเตอร์ที่เลขเลเวลใกล้กับเรา เลขสีแดงคือเก่งกว่ามาก กด L อ่านคู่มือได้', dt: 'ล่าตัวที่เลเวลใกล้เรา เลขแดงคือเก่งเกินไป มีคู่มือในรูปสมุด', n: FIRST },
  { id: 'job', t: 'เปลี่ยนอาชีพ', d: 'ไปหาครูรอบน้ำพุ แล้วกด C เลือก 1 ใน 6 อาชีพ', dt: 'ไปหาครูรอบน้ำพุ เปิดหน้าต่างสกิล แล้วกดเลือกอาชีพ', at: TEACHERS, n: 1 },
  { id: 'adept', t: T => `เส้นทางสู่${T.job ? JOBS[T.job].up : 'อาชีพขั้นสูง'}`, d: (T, lv) => T.job ? miss(T, lv) : '', n: 6 },
  { id: 'rise', t: T => `เลื่อนขั้นเป็น${T.job ? JOBS[T.job].up : 'อาชีพขั้นสูง'}`, d: 'กลับไปหาครูรอบน้ำพุ แล้วกด C เลื่อนขั้น', dt: 'กลับไปหาครูรอบน้ำพุ เปิดหน้าต่างสกิล แล้วกดเลื่อนขั้น', at: TEACHERS, n: 1 },
];
const AT = Object.fromEntries(STEPS.map((s, i) => [s.id, i]));
/** the first errands are over: companions may come along, and foes stop holding back */
export const PLAY = AT.train;
export class Quest {
  /** o: { P, F, T() the traveller, folk() the townsmen here, home() are we in the first land, give(id, n), done() the lessons are finished, hud, sound, vfx, overlay } */
  constructor(o) { this.o = o; this.e = document.getElementById('quest'); this.seen = new Set(); this.show = ''; this.pt = null; this.d = 0; this.wait = 0; }
  get step() { return STEPS[this.o.T()?.quest[0]] || null; }
  /** is it this one now */
  on(id) { return this.step?.id === id; }
  /** still learning how to play */
  get lesson() { const T = this.o.T(); return !!T && T.quest[0] < PLAY; }
  /** nobody starts a fight with somebody who has not won one yet */
  get peace() { const T = this.o.T(); return !!T && T.quest[0] + (T.quest[1] > 0) <= AT.slay; }
  reset() { const T = this.o.T(), s = T && this.step; this.wait = 0; if (s && T.quest[1] >= s.n) this.next(true); /* done and paid, only not turned over yet */ else this.clean(); }
  clean() { this.seen.clear(); this.show = ''; }
  next(quiet) { const q = this.o.T(); q.quest = [q.quest[0] + 1, 0]; this.clean(); if (q.quest[0] === PLAY) this.o.done(quiet); }
  /** something happened that a step may be waiting for; key = count each of these only once */
  tell(id, key) { const T = this.o.T(); if (!T || !this.on(id) || this.wait > 0) return; if (key !== undefined) { if (this.seen.has(key)) return; this.seen.add(key); } if (++T.quest[1] >= this.step.n) this.finish(); else { this.o.sound.orb(); this.show = ''; } }
  finish() { const o = this.o, T = o.T(), s = this.step, P = o.P; this.wait = 1.4; T.quest[1] = s.n; this.show = ''; o.sound.chest(); o.vfx.ring(P.x, P.y, P.z, 2, AURA.gold, 0.5); o.vfx.motes(P.x, P.y, P.z, 0.7, AURA.gold, 14, 2.6); o.overlay.text(P.x, P.y + 2.5, P.z, 'สำเร็จ', AURA.gold.css, 1.1); for (const id in s.gift || {}) if (!ITEMS[id].slot || mine(T, id)) o.give(id, s.gift[id]); if (s.exp) o.F.gain(s.exp); }
  /** where the step wants you, nearest first; null = nowhere in particular */
  goal() { const s = this.step, P = this.o.P; if (!s?.at || !this.o.home()) return null; let b = null, bd = 1e9; for (const a of Array.isArray(s.at) ? s.at : [s.at]) { let x, z, y; if (typeof a === 'string') { if (this.seen.has(a)) continue; const f = this.o.folk().find(f => f.name === a); if (!f) continue; ({ x, z, y } = f); } else [x, z] = a; const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; b = { x, z, y, d }; } } return b; }
  /** steps that simply look at how far you are: count, and done at the full number */
  count(T, lv) { switch (this.step.id) { case 'dress': return (T.arm ? 1 : 0) + (T.hat ? 1 : 0) + (T.mouth ? 1 : 0); case 'learn': return spent(T) > 0 || T.job ? 1 : 0; case 'train': return Math.min(FIRST, T.job ? FIRST : lv); case 'job': return T.job ? 1 : 0; case 'adept': return T.adv || ready(T, lv) ? 6 : T.job ? steps(T, lv).filter(s => s.ok).length : 0; case 'rise': return T.adv ? 1 : 0; } return -1; }
  update(dt) {
    const o = this.o, T = o.T(), P = o.P, s = T && this.step; this.pt = null; if (!s) { if (this.show !== null) { this.show = null; this.e.classList.remove('on'); } return; }
    if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); }
    else if (this.on('rise') && !T.adv && !ready(T, o.F.level)) { T.quest = [AT.adept, 0]; this.show = ''; /* the points were taken back */ }
    else { const g = this.pt = this.goal(), c = this.count(T, o.F.level); this.d = g ? g.d : 0; if (c >= 0) { T.quest[1] = c; if (c >= s.n) this.finish(); }
      for (const f of o.home() ? o.folk() : []) { const w = f.name === s.at && s.say || null; if ((f.q || null) !== w && (w || f.near < 0.05)) { /* the words for a step that is over stay until we walk away */ f.q = w; f.lines = null; } if (!f.s || f.d > 3 || f.near < 0.9) continue; if ((s.id === 'guard' || s.id === 'farmer') && f.name === s.at) { if ((this.near = (this.near || 0) + dt) > 1.1) { this.near = 0; this.tell(s.id); } } if (s.id === 'teach' && TEACHERS.includes(f.name)) this.tell('teach', f.name); }
      if (s.id === 'move') { if (P.running) this.tell('move', 'run'); if (P.state === 'air' && P.jumped) this.tell('move', 'jump'); if (o.F.act?.name === 'dash') this.tell('move', 'dash'); }
      if (s.id === 'town' && inTown(P.x, P.z) && P.z < -27) this.tell('town'); }
    const q = T.quest, S = this.step, say = v => typeof v === 'function' ? v(T, o.F.level) : v, d = S && say(o.touch() && S.dt || S.d), key = `${q[0]}/${q[1]}/${this.wait > 0}/${this.pt ? Math.round(this.pt.d) : ''}/${d}`; if (key !== this.show) { this.show = key; const e = this.e; e.classList.toggle('on', !!S); if (!S) return; e.classList.toggle('ok', this.wait > 0); e.querySelector('b').textContent = say(S.t); e.querySelector('span').textContent = this.wait > 0 ? 'สำเร็จ' : d;
      e.querySelector('small').textContent = `${S.id === 'train' ? `เลเวล ${q[1]}/${S.n} ` : S.id === 'adept' ? `ผ่านแล้ว ${q[1]} จาก ${S.n} ข้อ ` : S.n > 1 ? `ทำแล้ว ${Math.min(q[1], S.n)}/${S.n} ` : ''}${this.pt ? `ห่าง ${Math.round(this.pt.d)} เมตร ${o.touch() ? 'แตะ' : 'คลิก'}ตรงนี้เพื่อเดินไปเอง` : q[0] < PLAY ? `ภารกิจ ${q[0] + 1} จาก ${PLAY}` : ''}`; } }
  /** a marker over the place, while it is far enough away to need one */
  draw(o, cam, t) { const p = this.pt; if (!p || p.d < 3.2) return; const y = (p.y ?? this.o.floor(p.x, p.z)) + 2.75 + Math.sin(t * 4) * 0.1, q = o.at(cam, p.x, y, p.z); if (!q || q[0] < 0 || q[0] > o.w || q[1] < 0) return; const g = o.g, u = 8 * o.u; g.globalAlpha = clamp((p.d - 3) / 2); g.fillStyle = '#ffd76a'; g.strokeStyle = 'rgba(30,20,4,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(q[0] - u, q[1] - u * 1.2); g.lineTo(q[0] + u, q[1] - u * 1.2); g.lineTo(q[0], q[1]); g.closePath(); g.stroke(); g.fill(); g.globalAlpha = 1; o.dirty = true; }
}
