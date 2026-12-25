// What moves in a land besides monsters: townsfolk and their animals, fires, the windmill, the fountain, and which place you are in.
import * as THREE from 'three';
import { Builder, features, mat, SOLID } from './props.js';
import { withShadow } from './shading.js';
import { Sprite } from './sprite.js';
import { AURA, plain } from './vfx.js';
import { heightAt, zoneAt } from './map.js';
import { angDiff, clamp, FONT } from './util.js';

const TALL = { kid: 1.6, girl: 1.6, hen: 0.95, dog: 1.25 };
const PACE = { guard: ['walk', 1.25, 1.5], dog: ['walk', 1.7, 1.0], kid: ['run', 2.5, 1.7], girl: ['run', 2.4, 1.7], hen: ['walk', 0.7, 0.4] };   // which legs, metres a second, metres a cycle
export class Folk {
  /** need(sheet) loads a sheet once; tex and meta hold what has arrived */
  constructor(scene, dyn, tex, meta, need, vfx) {
    this.vfx = vfx; this.fires = features.fires; this.fountain = features.fountain; this.make = (o, i = 0) => { const f = { ...o, y: heightAt(o.x, o.z), home: o.h, t: i * 1.7, near: 0, s: null, leg: 0, step: 0, rest: 1 + i, turn: 1 + i * 1.3, x0: o.x, z0: o.z }; need(o.sheet).then(() => { const s = f.s = new Sprite(tex[o.sheet], meta[o.sheet], scene, dyn); if (o.dress) s.dress(o.dress); s.pos.set(f.x, f.y, f.z); s.aura(AURA[o.au || 'gold'], 0); if (f.out) { s.remove(); f.s = null; } }).catch(() => { }); return f; }; this.list = features.folk.map(this.make);
    this.drip = this.puff = 0; this.zone = null; this.zoneT = 0; this.lamp = null; const m = features.mill; if (!m) return;
    // four sails of lattice and cloth
    const b = new Builder(); b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 8), mat(0, 0, 0, Math.PI / 2), '#6f5a48', 0);
    for (let i = 0; i < 4; i++) { const q = mat(0, 0, 0.1, 0, 0, i * Math.PI / 2 + 0.3), k = (x, y, z, sx, sy, sz, c, kind = 0) => b.box(q.clone().multiply(mat(x, y, z)), sx, sy, sz, c, kind); k(0, 2.2, 0, 0.13, 4.4, 0.13, '#6f5a48'); k(0.50, 2.65, 0.02, 0.86, 3.1, 0.03, '#efe6d2', 2); k(0.95, 2.65, 0, 0.07, 3.2, 0.07, '#a08a74'); for (let r = 0; r < 6; r++) k(0.47, 1.1 + r * 0.62, 0.05, 0.98, 0.06, 0.05, '#a08a74'); }
    this.sails = withShadow(new THREE.Mesh(b.geometry()), SOLID); this.sails.position.set(m.x, m.y, m.z); this.sails.rotation.order = 'YXZ'; this.sails.rotation.y = m.a; scene.add(this.sails);
  }
  /** somebody more comes by, somebody goes */
  add(o) { const f = this.make(o, this.list.length); this.list.push(f); return f; }
  drop(f) { const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1); f.out = true; f.s?.remove(); f.s = null; }
  sleep() { if (this.lamp) { this.lamp.life = 0; this.lamp = null; } this.zone = null; }
  /** which picture: idling, blinking, at work, or on the way somewhere */
  pose(f, dt, P) {
    const A = f.s.meta.anims, w = f.who, n = k => A[w ? w + '_' + k : k], at = (a, i) => a.start + i % a.frames, idle = n('idle'), i = Math.floor(f.t * idle.fps), stop = f.d < 3.0; let h = stop ? Math.atan2(P.x - f.x, P.z - f.z) : f.home;
    if (f.route && !stop) { const [leg, v, stride] = PACE[w], q = f.route[f.leg], dx = q[0] - f.x, dz = q[1] - f.z, d = Math.hypot(dx, dz); if (f.rest > 0) { f.rest -= dt; h = f.h; const pk = n('peck'); if (pk && f.rest > 0.3) return [at(pk, Math.floor(f.t * pk.fps)), h]; } else if (d < 0.15) { f.leg = (f.leg + 1) % f.route.length; f.rest = w === 'kid' || w === 'girl' ? Math.random() * 1.2 : 1.2 + Math.random() * 3; h = f.h; } else { const k = Math.min(d, v * dt) / d; f.x += dx * k; f.z += dz * k; f.y = heightAt(f.x, f.z); f.step = (f.step + v * dt / stride) % 1; const a = n(leg); f.s.pos.set(f.x, f.y, f.z); return [a.start + Math.floor(f.step * a.frames), Math.atan2(dx, dz)]; } }
    if (f.show) { /* a teacher: now and then, and at once when you come close, the class shows what it can do */ const m = f.show[f.k || 0], a = A[m]; if (f.demo > 0) { const u = 1 - (f.demo -= dt) / 0.62; if (u > 0.4 && !f.hit) { f.hit = true; this.perform(f, h); } if (f.demo > 0) return [a.start + Math.min(a.frames - 1, Math.floor(u * a.frames)), h]; f.k = ((f.k || 0) + 1) % f.show.length; f.turn = f.k ? 0.12 : 2.6 + Math.random() * 2.5; } else if (f.d < 16 && (f.turn -= dt * (stop ? 1.6 : 1)) < 0) { f.demo = 0.62; f.hit = false; } }
    if (f.act && !stop) { const a = n(f.act); return [at(a, Math.floor(f.t * a.fps)), h]; }
    const bl = n('blink'), c = i % (w ? idle.frames : 12); if (!bl) return [at(idle, i), h]; if (w) return [Math.floor(i / idle.frames) % 3 === 1 && c > 2 && c < 5 ? bl.start + c - 3 : idle.start + c, h]; const wink = Math.floor(i / 12) % 3 === 1 && (c === 4 || c === 5); return [wink ? bl.start + (bl.frames > 2 ? c : c - 4) : idle.start + c, h]; }
  /** the stroke of a teacher: light only, it hits nobody */
  perform(f, h) { const V = this.vfx, au = plain(AURA[f.au]), s = Math.sin(h), c = Math.cos(h), y = f.y + 0.95; if (f.far) { const x = f.x + s * 0.9, z = f.z + c * 0.9; V.star(x, y + 0.2, z, 0.36, au, 0.12); if (f.far === 'dart') { const q = V.dart(x, y, z, [s, 0.35, c], au, 0.1, 0.46, 0.4); q.tick = (o, dt) => { o.x += s * 15 * dt; o.y += 5 * dt; o.z += c * 15 * dt; }; } else if (f.far === 'beam') V.beam(f.x + s * 1.7, f.y, f.z + c * 1.7, 0.45, 2, au, 0.4); else V.motes(x, y, z, 0.35, au, 8, 2.4); } else V.slash(f.x + s * 0.3, y, f.z + c * 0.3, h, au, { tilt: [-0.28, 0.5, -1.05][f.k || 0], flip: f.k === 1, r: f.au === 'shadow' ? 1.4 : 1.85, life: 0.2, a: 0.7, still: true }); }
  update(dt, P, yaw, fx, hud) {
    if (this.sails) this.sails.rotation.z -= dt * 0.55; const V = this.vfx, r = Math.random;
    const F = this.fountain; if (F && Math.hypot(P.x - F.x, P.z - F.z) < 30 && (this.drip -= dt) < 0) { this.drip = 0.035; const a = Math.random() * 6.283, k = Math.random() < 0.4; fx.add({ x: F.x + Math.sin(a) * (k ? 0.1 : 0.98), y: F.y + (k ? 0.5 : 0), z: F.z + Math.cos(a) * (k ? 0.1 : 0.98), vx: Math.sin(a) * (k ? 1 : 0.5), vz: Math.cos(a) * (k ? 1 : 0.5), vy: k ? 2.2 : 0.4, g: 9, drag: 0.4, life: k ? 0.5 : 0.62, s0: 0.055, s1: 0.04, c: [0.9, 1.15, 1.3], a: 0.85 }); }
    // fires: tongues of flame, sparks now and then, and a warm light on whoever sits there
    let best = null, bd = 26; for (const q of this.fires) { const d = Math.hypot(P.x - q.x, P.z - q.z); if (d > 40) continue; if (q.kind === 'smoke') { if (r() < dt * 3) fx.add({ x: q.x, y: q.y, z: q.z, vx: 0.25, vy: 0.9, g: -0.2, drag: 0.4, life: 2.2, s0: 0.12, s1: 0.42, c: [0.34, 0.31, 0.31], a: 0.45 }); continue; } if (d < bd) { bd = d; best = q; } const au = q.kind === 'fire' ? AURA.fire : AURA.heal; for (let n = r() < dt * 34 ? 1 : 0; n > 0; n--) V.spark(q.x + (r() - 0.5) * 0.34, q.y + r() * 0.1, q.z + (r() - 0.5) * 0.34, (r() - 0.5) * 0.3, 1.1 + r() * 0.9, (r() - 0.5) * 0.3, r() < 0.35 ? au.hot : au.c, 0.05 + r() * 0.05, 0.35 + r() * 0.35, { drag: 0.6 }); if (r() < dt * 1.5) V.spark(q.x, q.y + 0.4, q.z, (r() - 0.5) * 0.8, 2.2, (r() - 0.5) * 0.8, au.hot, 0.03, 1.1, { drag: 0.4 }); }
    if (best) { const c = (best.kind === 'fire' ? AURA.fire : AURA.heal).c; this.lamp ||= V.light(0, 0, 0, 6.5, c, 0.6, 1e9); Object.assign(this.lamp, { x: best.x, y: best.y + 0.7, z: best.z, c, k: 0.42 + 0.08 * Math.sin(performance.now() * 0.011) }); } else if (this.lamp) { this.lamp.life = 0; this.lamp = null; }
    for (const f of this.list) { const s = f.s; if (!s) continue; const d = f.d = Math.hypot(P.x - f.x, P.z - f.z); s.visible = d < 46; if (d > 46) continue; f.t += dt; f.near = clamp(f.near + (d < 3.4 ? dt : -dt) * 4); const [fr, h] = this.pose(f, dt, P); f.h += angDiff(f.h, h) * (1 - Math.exp(-7 * dt)); s.show(fr, f.h, yaw); if (f.show) s.aura(AURA[f.au], 0.10 + (f.demo > 0 ? 0.32 : 0)); }
    const z = zoneAt(P.x, P.z); if (z !== this.zone && (this.zoneT += dt) > 0.6) { const first = !this.zone; this.zone = z; this.zoneT = 0; if (!first) { hud.banner(z.name, z.css, 2.4); hud.hint(z.note, 4.5, 'z' + z.id + z.name); } } else if (z === this.zone) this.zoneT = 0;
  }
  /** name tags, and what they say when you stand close */
  draw(o, cam) {
    const g = o.g, u = o.u; let talk = null; o.said = null; for (const f of this.list) if (f.s?.visible && f.near > 0.02 && (!talk || f.d < talk.d)) talk = f; for (const f of this.list) { const tag = clamp((9 - f.d) / 2); if (!f.s?.visible || tag <= 0) continue; const p = o.at(cam, f.x, f.y + (TALL[f.who] || 2.12), f.z); if (!p || p[0] < -200 || p[0] > o.w + 200) continue; o.dirty = true; g.globalAlpha = tag; g.font = `600 ${Math.round(15 * u)}px ${FONT}`; g.lineWidth = 3; g.strokeStyle = 'rgba(8,14,11,.8)'; g.fillStyle = '#ffe2a0'; g.strokeText(f.name, p[0], p[1]); g.fillText(f.name, p[0], p[1]);
      if (f === talk) { const fs = Math.max(15, Math.round(16 * u)), side = f.side = o.w < 621 && o.h > o.w ? 122 : 8, max = Math.min(300, o.w - side - 34); /* upright phone: right of the round buttons */ g.font = `400 ${fs}px ${FONT}`; f.lines = f.max === max && f.lines || wrap(g, f.q || f.say, max); f.max = max; const w = Math.max(...f.lines.map(l => g.measureText(l).width)) + 26, lh = fs * 1.5, h = f.lines.length * lh + 14; if (o.h < 460 && p[1] - 18 * u - h > 106) p[0] = Math.max(p[0], w / 2 + 372); /* phone held sideways: beside the errands, not over them */ const x = clamp(p[0], w / 2 + side, o.w - w / 2 - 8), lo = side > 8 ? under() : -1e9, y0 = p[1] - 18 * u - h, y = f.by = lo - y0 > 24 ? null /* no room for it: the errands say what to do */ : Math.max(y0, lo); if (y === null) continue; o.said = [x - w / 2, x + w / 2, y, y + h]; /* a companion's name keeps out of it */ g.globalAlpha = f.near; g.fillStyle = 'rgba(15,24,19,.88)'; g.strokeStyle = 'rgba(251,243,223,.45)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 5); g.fill(); g.stroke(); g.fillStyle = '#fbf3df'; f.lines.forEach((l, i) => g.fillText(l, x, y + 7 + lh * (i + 0.5))); g.globalAlpha = 1; } } }
}
/** phone held upright: what is said stays below the errands (looked up twice a second) */
let low = 0, lowT = -1e9; const under = () => { const n = performance.now(); if (n - lowT > 500) { lowT = n; const r = document.getElementById('tasks')?.getBoundingClientRect(); low = r?.height ? r.bottom + 6 : 0; } return low; };
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
/** Thai has no spaces between words, so lines are cut at word boundaries */
export function wrap(g, t, max) { const W = seg ? [...seg.segment(t)].map(q => q.segment) : t.split(/(?<= )/), out = ['']; for (const w of W) { const i = out.length - 1; if (g.measureText(out[i] + w).width > max && out[i]) out.push(w.trimStart()); else out[i] += w; } return out; }
