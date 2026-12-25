// Flat layer over the 3D view: damage numbers, call-outs, health bars and name tags.
import * as THREE from 'three';
import { clamp } from './util.js';
const v = new THREE.Vector3();
export class Overlay {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.list = []; this.dirty = false; }
  resize(w, h) { const d = this.d = Math.min(devicePixelRatio || 1, 1.75); this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); this.w = w; this.h = h; this.u = clamp(Math.min(w, h) / 620, 0.72, 1.25); }
  /** quick hits on one foe add up in a single number instead of stacking over it */
  num(x, y, z, n, css, s = 1, who) { const q = who && this.list.find(o => o.who === who && o.t < 0.32); if (q) { q.n += n; q.s = String(q.n); q.t = 0.03; q.k = Math.max(q.k, s); if (s > 1.2) q.css = css; return; } this.add({ who, n, x, y, z, s: String(n), css, k: s, life: 0.7, big: 19, dx: (Math.random() - 0.5) * 92, up: 40 + Math.random() * 40 }); }
  text(x, y, z, s, css, k = 1) { for (const q of this.list) if (q.call && q.t < 0.5 && Math.hypot(q.x - x, q.z - z) < 3) y += 0.55; this.add({ x, y, z, s, css, k, life: 1.15, big: 18, dx: 0, up: 26, call: true }); }
  add(o) { if (this.list.length > 46) this.list.shift(); o.t = 0; this.list.push(o); }
  at(cam, x, y, z) { v.set(x, y, z).project(cam); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * this.w, (0.5 - v.y * 0.5) * this.h]; }
  bar(g, x, y, w, k, css, mark) { const h = 5 * this.u; g.fillStyle = 'rgba(8,12,10,.72)'; g.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = css; g.fillRect(x - w / 2, y, w * clamp(k), h); if (mark) { g.fillStyle = mark.au.css; g.beginPath(); g.arc(x - w / 2 - 8, y + h / 2, 4 * this.u, 0, 7); g.fill(); } }
  draw(dt, cam, A, names) {
    const g = this.g, u = this.u; if (this.dirty) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); this.dirty = false; } g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const m of A.mobs) if (m.alive && m.seen > 0 && !m.heavy) { const p = this.at(cam, m.x, m.y + m.tall * 1.9 + 0.35, m.z); if (p) { this.bar(g, p[0], p[1], 46 * u, m.hp / m.max, '#ff5a6e', m.mark); this.dirty = true; } }
    // who is that, and is it too strong for me
    const H = A.hero.P, L = A.hero.lv; for (const m of A.mobs) { if (!m.alive || m.heavy || m.under || (m.sk?.n && m.ph < 2) || !(m.seen > 0 || m.target || Math.hypot(m.x - H.x, m.z - H.z) < 9)) continue; const p = this.at(cam, m.x, m.y + m.tall * 1.9 * m.scale + 0.35, m.z); if (!p) continue; const q = m.lv - L; g.font = `500 ${Math.round(12.5 * u)}px Pridi, serif`; g.lineWidth = 2.6; g.strokeStyle = 'rgba(8,12,10,.78)'; g.fillStyle = q > 8 ? '#ff6a5e' : q > 3 ? '#ffc06a' : q < -7 ? '#b9c2bd' : '#f3efe2'; const s = `${m.lv} ${m.name}`; g.strokeText(s, p[0], p[1] - 9 * u); g.fillText(s, p[0], p[1] - 9 * u); this.dirty = true; }
    for (const n of names) { const P = n.f.P, p = P.hearts && this.at(cam, P.x, P.y + (n.up || 2.15), P.z); if (!p) continue; g.font = `600 ${Math.round(15.5 * u)}px Pridi, serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(8,14,11,.8)'; g.fillStyle = n.css || n.f.aura.css; g.strokeText(n.f.name, p[0], p[1]); g.fillText(n.f.name, p[0], p[1]); this.dirty = true; }
    this.list = this.list.filter(o => (o.t += dt) < o.life); for (const o of this.list) { const p = this.at(cam, o.x, o.y, o.z); if (!p) continue; const t = o.t / o.life, pop = o.t < 0.09 ? 1.55 - o.t * 6 : 1, e = 1 - (1 - t) ** 2.4; g.globalAlpha = clamp((1 - t) * 2.6); g.font = `600 ${Math.round(o.big * u * o.k * pop)}px Pridi, serif`; g.lineWidth = 4.5 * u; g.strokeStyle = 'rgba(14,10,18,.82)'; g.fillStyle = o.css; const x = p[0] + o.dx * e * u, y = p[1] - o.up * e * u; g.strokeText(o.s, x, y); g.fillText(o.s, x, y); this.dirty = true; } g.globalAlpha = 1; }
}
