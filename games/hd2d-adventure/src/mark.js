// One click (or a tap) on a foe: the hero walks up to it and strikes until it lies there, and then he stands still. It counts as playing by hand: everything falls as often
// as ever, and the hours of the auto mode do not run. He dodges nothing and drinks nothing by himself: that is what the player is for. Which skills he may use in it is
// chosen in the window of the auto mode (duty.js). Who walks and strikes is the brain in auto.js; here is only the click, the ring under the foe and what is said about it.
import { heightAt, waterAt } from './map.js';
import { TAU } from './util.js';

const FAR = 40, KEEP = 'hd2d-mark' /* how often it has been told where the skills are chosen */;
export class Mark {
  constructor(h) { this.h = h; this.t = 0; }
  get on() { return this.h.brain.mark; }
  /** which foe is under the pointer: the one whose picture is hit best */
  at(x, y) {
    const h = this.h, P = h.P, on = (q, up) => h.overlay.at(h.cam.cam, q.x, q.y + up, q.z); let m = null, best = 1; for (const q of h.arena.mobs) { if (!q.alive || q.gone || q.under || Math.hypot(q.x - P.x, q.z - P.z) > FAR) continue; const a = on(q, 0), b = on(q, q.tall * 1.9 * q.scale); if (!a || !b) continue;
      const H = Math.max(24, a[1] - b[1]), d = Math.max(Math.abs(x - (a[0] + b[0]) / 2) / Math.max(20, H * 0.6), Math.abs(y - (a[1] + b[1]) / 2) / (H * 0.5 + 8)); if (d < best) { best = d; m = q; } } return m; }
  tap(x, y) {
    const h = this.h, { P, brain, rest } = h; if (!h.playing || h.busy || !(P.hearts > 0) || h.snare?.grab || h.stall?.stays || h.barter?.safe || document.querySelector('dialog[open]:not(#bag)')) return false; const m = this.at(x, y); if (!m) return false; if (m === brain.mark) return true;
    h.people?.stop(); if (h.errands) h.errands.going = null; rest.ask = 0; if (P.sit) P.rest(false); brain.reset(); brain.mark = h.F.focus = m; h.free(); this.tell(); return true; }
  /** he does something else now */
  drop() { const b = this.h.brain; if (!b.mark) return; const goal = b.goal === b.mark; b.mark = this.h.F.focus = null; if (goal) { b.goal = b.path = null; b.pickT = 0; } }
  tell() { const h = this.h; if (h.auto || !h.T) return; let n = 0; try { n = +localStorage.getItem(KEEP) || 0; if (n < 3) localStorage.setItem(KEEP, n + 1); } catch { n = 3; } if (n < 3) h.hud.hint(`จะตีตัวนี้จนล้ม เดินเมื่อไรก็หยุด เลือกสกิลให้ใช้เองได้ที่${h.touch() ? 'ปุ่มเฟือง' : 'ปุ่ม 0'}`, 6); }
  enter() { this.drop(); }
  leave() { this.drop(); }
  update() {
    const h = this.h, b = h.brain, m = b.mark; if (!m) { if (h.F.focus) h.F.focus = null; return; } h.F.focus = m; if (b.marked() && h.P.hearts) return; /* not reached in all that time: say so, else it looks as if the click had not been heard */ if (m.alive && !m.gone && h.P.hearts && (b.skip.get(m) || 0) > h.arena.time) h.hud.hint('ไปไม่ถึงตัวนั้น ลองเดินเข้าไปใกล้อีกนิด', 3); this.drop(); }
  /** a thin ring on the ground, the half behind it fainter. It stands still: nothing in the picture may flicker */
  draw(o, cam) {
    const m = this.on; if (!m?.alive || m.under) return; const r = m.size * 1.15 + 0.28, y = Math.max(heightAt(m.x, m.z, m.y), waterAt(m.x, m.z)) + 0.06, N = 32, L = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU, p = o.at(cam, m.x + Math.sin(a) * r, y, m.z + Math.cos(a) * r); if (!p) return; L.push(p); }
    const g = o.g, c = o.at(cam, m.x, y, m.z), line = front => { g.beginPath(); let on = false; for (const p of L) { if ((p[1] >= c[1] - 0.5) !== front) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; } }; if (!c) return; g.save(); g.lineCap = 'round';
    for (const front of [false, true]) { line(front); g.globalAlpha = front ? 0.95 : 0.4; g.strokeStyle = 'rgba(20,14,4,.7)'; g.lineWidth = 4 * o.u; g.stroke(); g.strokeStyle = '#ffd76a'; g.lineWidth = 2 * o.u; g.stroke(); } g.restore(); o.dirty = true; }
}
