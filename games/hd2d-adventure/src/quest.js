// What to do next: small errands that show how to move, dress, fight, learn, visit the town and use the smith, and then the long
// road to a class at level 10 and its greater form at level 50.
// Each step: id, t (title), d (what to do; may be a function of the traveller), dt (the same for a finger), n (how often), at
// (where to go; a name = that townsman), say (what he says meanwhile), gift (what you get for it), exp. The numbers and the rules stand in lessons.js.
import { AURA } from './vfx.js';
import { inTown } from './map.js';
import { FIRST, steps, JOBS } from './jobs.js';
import { LESSONS, TEACHERS, AT, PLAY, HEAR, reached, missing } from './lessons.js';
import { clamp } from './util.js';

export { TEACHERS, PLAY };
const miss = (T, lv) => { const s = steps(T, lv).find(s => !s.ok); return s ? `ต่อไป ${s.say} ตอนนี้ ${s.now}/${s.of}` : 'ครบแล้ว'; };
const WORDS = [
  { id: 'guard', t: 'คุยกับยามเดินตรวจ', d: 'เดินเข้าไปหายามที่ถนนหน้าประตูเมือง', say: 'มาใหม่สินะ ลองขยับตัวให้คล่องก่อน แล้วไปหาลุงชาวไร่ทางใต้ ลุงมีของจะให้' },
  { id: 'move', t: 'ขยับตัวให้คล่อง', d: 'กด Shift ค้างเพื่อวิ่ง กด Space กระโดด กด K พุ่งหลบ', dt: 'ดันคันบังคับให้สุดเพื่อวิ่ง กดกระโดด กดพุ่ง' },
  { id: 'farmer', t: 'ไปหาลุงชาวไร่', d: 'ตามจุดทองในแผนที่เล็กลงไปทางใต้', say: 'มือเปล่าก็สู้ได้ แต่พันผ้าไว้มือจะไม่เจ็บ เอาผ้าพันมือกับหมวกฟางของลุงไป หญ้าคาบปากนี่ก็เท่ดีนะ' },
  { id: 'dress', t: 'แต่งตัวให้พร้อม', d: T => T.job ? 'กด B เปิดกระเป๋า ใส่อาวุธ หมวก และหญ้าคาบปาก' : 'กด B เปิดกระเป๋า ดับเบิลคลิกผ้าพันมือ หมวกฟาง และหญ้าคาบปากเพื่อใส่', dt: T => T.job ? 'แตะรูปกระเป๋ามุมซ้ายบน ใส่อาวุธ หมวก และหญ้าคาบปาก' : 'แตะรูปกระเป๋ามุมซ้ายบน แตะของแล้วกดสวมใส่ให้ครบสามชิ้น' },
  { id: 'slay', t: 'ปราบมอนสเตอร์', d: 'เริ่มจากสไลม์ คลิกหรือกด J เพื่อต่อยและเตะ กด G ให้สู้เอง', dt: 'เริ่มจากสไลม์ กดปุ่มใหญ่เพื่อต่อยและเตะ หรือกดออโต้' },
  { id: 'learn', t: 'อัพสกิลแรก', d: 'กด +1 ที่สกิลที่ชอบ ถ้าไม่เห็นหน้าต่างสกิล กด U', dt: 'เปิดเมนูสามขีด แล้วแตะ "สกิล" แล้วกด +1 ที่สกิลที่ชอบ' },
  { id: 'town', t: 'เข้าเมืองธารศิลา', d: 'เดินผ่านประตูเมืองไปที่ลานน้ำพุ' },
  { id: 'teach', t: 'ดูครูอาชีพ', d: 'เดินไปยืนใกล้ครูรอบน้ำพุทีละคน ให้ครบ 3 คน' },
  { id: 'forge', t: 'ตีบวกอาวุธครั้งแรก', d: 'ไปหาช่างตีเหล็ก กดปุ่มร้านช่างตีเหล็ก ใช้แร่สัมฤทธิ์ 1 ก้อน แล้วกดตีบวกของชิ้นไหนก็ได้ให้สำเร็จ 1 ครั้ง', dt: 'ไปหาช่างตีเหล็ก แตะปุ่มร้าน ใช้แร่สัมฤทธิ์ 1 ก้อน แล้วแตะตีบวกของชิ้นไหนก็ได้ให้สำเร็จ 1 ครั้ง', say: 'เอาแร่สัมฤทธิ์มาสักก้อน ข้าตีบวกอาวุธให้ ไม่มีแร่ก็เอาวัสดุจากมอนสเตอร์มาหลอมได้' },
  { id: 'train', t: `ฝึกฝนให้ถึงเลเวล ${FIRST}`, d: 'ล่ามอนสเตอร์ที่เลขเลเวลใกล้กับเรา เลขสีแดงคือเก่งกว่ามาก กด L อ่านคู่มือได้', dt: 'ล่าตัวที่เลเวลใกล้เรา เลขแดงคือเก่งเกินไป มีคู่มือในเมนูสามขีด' },
  { id: 'job', t: 'เปลี่ยนอาชีพ', d: 'ไปหาครูรอบน้ำพุ แล้วกด C เลือก 1 ใน 6 อาชีพ', dt: 'ไปหาครูรอบน้ำพุ เปิดหน้าต่างสกิล แล้วกดเลือกอาชีพ' },
  { id: 'adept', t: T => `เส้นทางสู่${T.job ? JOBS[T.job].up : 'อาชีพขั้นสูง'}`, d: (T, lv) => T.job ? miss(T, lv) : '' },
  { id: 'rise', t: T => `เลื่อนขั้นเป็น${T.job ? JOBS[T.job].up : 'อาชีพขั้นสูง'}`, d: 'กลับไปหาครูรอบน้ำพุ แล้วกด C เลื่อนขั้น', dt: 'กลับไปหาครูรอบน้ำพุ เปิดหน้าต่างสกิล แล้วกดเลื่อนขั้น' },
];
export const STEPS = LESSONS.map((s, i) => ({ ...s, ...WORDS[i] }));
const SHOW = 1.4; /* seconds a step that is over stays on the screen. The traveller is a step ahead by then */
export class Quest {
  /** o: { P, F, T() the traveller, folk() the townsmen here, home() are we in the first land, act(name, ...) does it (acts_grow.js), got(id, n) shows a gift, done() the lessons are finished, hud, sound, vfx, overlay } */
  constructor(o) { this.o = o; this.e = document.getElementById('quest'); this.show = ''; this.pt = null; this.d = 0; this.wait = 0; this.old = null; }
  /** the step on the screen, by its number: the one that was just done stays there for a moment */
  get at() { return this.wait > 0 ? this.old : this.o.T()?.quest[0]; }
  get step() { return STEPS[this.at] || null; }
  /** is it this one now */
  on(id) { return this.step?.id === id; }
  /** still learning how to play */
  get lesson() { const T = this.o.T(); return !!T && this.at < PLAY; }
  /** nobody starts a fight with somebody who has not won one yet */
  get peace() { const T = this.o.T(); return !!T && (this.wait > 0 ? this.old + 1 : T.quest[0] + (T.quest[1] > 0)) <= AT.slay; }
  /** the last of the first errands is done, and the companions are about to come */
  get due() { return this.wait > 0 && this.old === PLAY - 1; }
  /** another land, or another traveller */
  reset() { if (this.due) this.o.done(true); this.wait = 0; this.show = ''; }
  next() { this.show = ''; if (this.old === PLAY - 1) this.o.done(); }
  /** something was done that the step may be waiting for: part = which of its parts */
  tell(part) { const r = this.wait > 0 ? null : this.o.act('step', part); if (r) this.heard([r]); }
  /** what became of it: the answers of lessons.js among all those of the errands */
  heard(L) { for (const r of L) { if (!r.lesson) continue; if (r.back || r.quiet) { this.show = ''; if (r.quiet && r.i === PLAY - 1) this.o.done(true); } else if (r.over) this.finish(r); else { this.o.sound.orb(); this.show = ''; } } }
  finish(r) { const o = this.o, P = o.P; if (this.due) this.o.done(true); this.old = r.i; this.wait = SHOW; this.show = ''; o.sound.chest(); o.vfx.ring(P.x, P.y, P.z, 2, AURA.gold, 0.5); o.vfx.motes(P.x, P.y, P.z, 0.7, AURA.gold, 14, 2.6); o.overlay.text(P.x, P.y + 2.5, P.z, 'สำเร็จ', AURA.gold.css, 1.1); for (const [id, n] of r.things) o.got(id, n); if (r.say) o.hud.hint(r.say, 8); }
  /** where the step wants you, nearest first; null = nowhere in particular */
  goal() { const s = this.step, P = this.o.P; if (!s?.at || !this.o.home()) return null; let b = null, bd = 1e9; for (const a of Array.isArray(s.at) ? s.at : [s.at]) { let x, z, y; if (typeof a === 'string') { if (s.parts && !missing(this.o.T(), a)) continue; const f = this.o.folk().find(f => f.name === a); if (!f) continue; ({ x, z, y } = f); } else [x, z] = a; const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; b = { x, z, y, d }; } } return b; }
  update(dt) {
    const o = this.o, T = o.T(), P = o.P, s = T && this.step; this.pt = null; if (!s) { if (this.show !== null) { this.show = null; this.e.classList.remove('on'); } return; }
    if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); }
    else { const g = this.pt = this.goal(), c = reached(T, o.F.level), r = c >= s.n || T.quest[1] >= s.n || s.id === 'rise' ? o.act('step', null) : null; this.d = g ? g.d : 0; if (r) this.heard([r]);
      for (const f of o.home() ? o.folk() : []) { const w = f.name === s.at && s.say || null; if ((f.q || null) !== w && (w || f.near < 0.05)) { /* the words for a step that is over stay until we walk away */ f.q = w; f.lines = null; } if (!f.s || f.d > HEAR || f.near < 0.9) continue; if ((s.id === 'guard' || s.id === 'farmer') && f.name === s.at) { if ((this.near = (this.near || 0) + dt) > 1.1) { this.near = 0; this.tell(s.id); } } if (s.id === 'teach' && missing(T, f.name)) this.tell(TEACHERS.indexOf(f.name)); /* by his number: his name is another one in every language, and the server knows only the Thai one */ }
      if (s.id === 'move') { for (const [k, on] of [['run', P.running], ['jump', P.state === 'air' && P.jumped], ['dash', o.F.act?.name === 'dash']]) if (on && missing(T, k)) this.tell(k); }
      if (s.id === 'town' && inTown(P.x, P.z) && P.z < -27) this.tell('town'); }
    const S = this.step, i = this.at, n = this.wait > 0 ? S.n : S ? Math.max(T.quest[1], reached(T, o.F.level)) : 0, say = v => typeof v === 'function' ? v(T, o.F.level) : v, d = S && say(o.touch() && S.dt || S.d), key = `${i}/${n}/${this.wait > 0}/${this.pt ? Math.round(this.pt.d) : ''}/${d}`; if (key !== this.show) { this.show = key; const e = this.e; e.classList.toggle('on', !!S); if (!S) return; e.classList.toggle('ok', this.wait > 0); e.querySelector('b').textContent = say(S.t); e.querySelector('span').textContent = this.wait > 0 ? 'สำเร็จ' : d;
      e.querySelector('small').textContent = `${S.id === 'train' ? `เลเวล ${n}/${S.n} ` : S.id === 'adept' ? `ผ่านแล้ว ${n} จาก ${S.n} ข้อ ` : S.n > 1 ? `ทำแล้ว ${Math.min(n, S.n)}/${S.n} ` : ''}${this.pt ? `ห่าง ${Math.round(this.pt.d)} เมตร ${o.touch() ? 'แตะ' : 'คลิก'}ตรงนี้เพื่อเดินไปเอง` : i < PLAY ? `ภารกิจ ${i + 1} จาก ${PLAY}` : ''}`; } }
  /** a marker over the place, while it is far enough away to need one */
  draw(o, cam, t) { const p = this.pt; if (!p || p.d < 3.2) return; const y = (p.y ?? this.o.floor(p.x, p.z)) + 2.75 + Math.sin(t * 4) * 0.1, q = o.at(cam, p.x, y, p.z); if (!q || q[0] < 0 || q[0] > o.w || q[1] < 0) return; const g = o.g, u = 8 * o.u; g.globalAlpha = clamp((p.d - 3) / 2); g.fillStyle = '#ffd76a'; g.strokeStyle = 'rgba(30,20,4,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(q[0] - u, q[1] - u * 1.2); g.lineTo(q[0] + u, q[1] - u * 1.2); g.lineTo(q[0], q[1]); g.closePath(); g.stroke(); g.fill(); g.globalAlpha = 1; o.dirty = true; }
}
