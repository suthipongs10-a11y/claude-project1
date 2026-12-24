// What moves in the west besides monsters: townsfolk, the windmill, the fountain, and which place you are in.
import * as THREE from 'three';
import { Builder, features, mat, SOLID } from './props.js';
import { withShadow } from './shading.js';
import { Sprite } from './sprite.js';
import { AURA } from './vfx.js';
import { heightAt, zoneAt } from './map.js';
import { angDiff, clamp } from './util.js';

export class Folk {
  /** need(sheet) loads a sheet once; tex and meta hold what has arrived */
  constructor(scene, dyn, tex, meta, need) {
    this.list = features.folk.map((o, i) => { const f = { ...o, y: heightAt(o.x, o.z), home: o.h, t: i * 1.7, near: 0, s: null }; need(o.sheet).then(() => { const s = f.s = new Sprite(tex[o.sheet], meta[o.sheet], scene, dyn); if (o.dress) s.dress(o.dress); s.pos.set(f.x, f.y, f.z); s.aura(AURA.gold, 0); }).catch(() => { }); return f; });
    // four sails of lattice and cloth
    const m = features.mill, b = new Builder(); b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 8), mat(0, 0, 0, Math.PI / 2), '#6f5a48', 0);
    for (let i = 0; i < 4; i++) { const q = mat(0, 0, 0.1, 0, 0, i * Math.PI / 2 + 0.3), k = (x, y, z, sx, sy, sz, c, kind = 0) => b.box(q.clone().multiply(mat(x, y, z)), sx, sy, sz, c, kind); k(0, 2.2, 0, 0.13, 4.4, 0.13, '#6f5a48'); k(0.50, 2.65, 0.02, 0.86, 3.1, 0.03, '#efe6d2', 2); k(0.95, 2.65, 0, 0.07, 3.2, 0.07, '#a08a74'); for (let r = 0; r < 6; r++) k(0.47, 1.1 + r * 0.62, 0.05, 0.98, 0.06, 0.05, '#a08a74'); }
    this.sails = withShadow(new THREE.Mesh(b.geometry()), SOLID); this.sails.position.set(m.x, m.y, m.z); this.sails.rotation.order = 'YXZ'; this.sails.rotation.y = m.a; scene.add(this.sails); this.drip = 0; this.zone = null; this.zoneT = 0;
  }
  update(dt, P, yaw, fx, hud) {
    this.sails.rotation.z -= dt * 0.55;
    const F = features.fountain; if (Math.hypot(P.x - F.x, P.z - F.z) < 30 && (this.drip -= dt) < 0) { this.drip = 0.035; const a = Math.random() * 6.283, k = Math.random() < 0.4; fx.add({ x: F.x + Math.sin(a) * (k ? 0.1 : 0.98), y: F.y + (k ? 0.5 : 0), z: F.z + Math.cos(a) * (k ? 0.1 : 0.98), vx: Math.sin(a) * (k ? 1 : 0.5), vz: Math.cos(a) * (k ? 1 : 0.5), vy: k ? 2.2 : 0.4, g: 9, drag: 0.4, life: k ? 0.5 : 0.62, s0: 0.055, s1: 0.04, c: [0.9, 1.15, 1.3], a: 0.85 }); }
    for (const f of this.list) { const s = f.s; if (!s) continue; const d = f.d = Math.hypot(P.x - f.x, P.z - f.z); s.visible = d < 46; if (d > 46) continue; f.t += dt; const h = d < 3.4 ? Math.atan2(P.x - f.x, P.z - f.z) : f.home; f.h += angDiff(f.h, h) * (1 - Math.exp(-5 * dt)); f.near = clamp(f.near + (d < 3.4 ? dt : -dt) * 4); const A = s.meta.anims, i = Math.floor(f.t * A.idle.fps), c = i % 12, wink = Math.floor(i / 12) % 3 === 1 && (c === 4 || c === 5); s.show(wink ? A.blink.start + (A.blink.frames > 2 ? c : c - 4) : A.idle.start + c, f.h, yaw); }
    const z = zoneAt(P.x, P.z); if (z !== this.zone && (this.zoneT += dt) > 0.6) { const first = !this.zone; this.zone = z; this.zoneT = 0; if (!first) { hud.banner(z.name, z.css, 2.4); hud.hint(z.note, 4.5, 'z' + z.id); } } else if (z === this.zone) this.zoneT = 0;
  }
  /** name tags, and what they say when you stand close */
  draw(o, cam) {
    const g = o.g, u = o.u; let talk = null; for (const f of this.list) if (f.s?.visible && f.near > 0.02 && (!talk || f.d < talk.d)) talk = f; for (const f of this.list) { const tag = clamp((9 - f.d) / 2); if (!f.s?.visible || tag <= 0) continue; const p = o.at(cam, f.x, f.y + 2.12, f.z); if (!p || p[0] < -200 || p[0] > o.w + 200) continue; o.dirty = true; g.globalAlpha = tag; g.font = `600 ${Math.round(15 * u)}px Pridi, serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(8,14,11,.8)'; g.fillStyle = '#ffe2a0'; g.strokeText(f.name, p[0], p[1]); g.fillText(f.name, p[0], p[1]);
      if (f === talk) { const fs = Math.max(15, Math.round(16 * u)), max = Math.min(300, o.w - 60); g.font = `400 ${fs}px Pridi, serif`; f.lines = f.max === max && f.lines || wrap(g, f.say, max); f.max = max; const w = Math.max(...f.lines.map(l => g.measureText(l).width)) + 26, lh = fs * 1.5, h = f.lines.length * lh + 14, x = clamp(p[0], w / 2 + 8, o.w - w / 2 - 8), y = p[1] - 18 * u - h; g.globalAlpha = f.near; g.fillStyle = 'rgba(15,24,19,.88)'; g.strokeStyle = 'rgba(251,243,223,.45)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 5); g.fill(); g.stroke(); g.fillStyle = '#fbf3df'; f.lines.forEach((l, i) => g.fillText(l, x, y + 7 + lh * (i + 0.5))); g.globalAlpha = 1; } } }
}
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
/** Thai has no spaces between words, so lines are cut at word boundaries */
function wrap(g, t, max) { const W = seg ? [...seg.segment(t)].map(q => q.segment) : t.split(/(?<= )/), out = ['']; for (const w of W) { const i = out.length - 1; if (g.measureText(out[i] + w).width > max && out[i]) out.push(w.trimStart()); else out[i] += w; } return out; }
