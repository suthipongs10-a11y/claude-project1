// Orbit camera: free 360-degree yaw, tilt, zoom, soft follow. Trees and cliffs in front of the hero simply hide them: turn the view.
// Only the big buildings of the city push the view a little higher, so that a street behind the wall can be walked at all.
import * as THREE from 'three';
import { heightAt } from './map.js';
import { clamp, damp, lerp, angDiff } from './util.js';

/** how far a heavy blow shakes the view, in metres. Little: more of it tires the eyes. The player can switch it off (power.js) */
export const QUIVER = 0.12;

const QUARTER = Math.PI / 2;

export class OrbitCam {
  constructor() { this.cam = new THREE.PerspectiveCamera(32, 1.6, 0.8, 900); this.yaw = this.ty = 0; this.pitch = this.tp = 0.76; this.dist = this.td = 23; this.t = new THREE.Vector3(); this.vyaw = 0; this.shake = 0; this.quiver = QUIVER; this.portrait = 1; this.close = 1; this.closeTo = 1; this.tall = []; this.lift = 0; this.tall0 = -60; this.fixed = false; this.held = 0; }
  resize(w, h) { this.cam.aspect = w / h; this.portrait = w < h ? clamp(1.25 * h / w * 0.72, 1.2, 1.7) : 1; this.cam.updateProjectionMatrix(); }
  /** the view stands still, as in games with a flat picture: a finger does not turn it, only the keys and buttons do, a quarter at a time */
  fix(on) { if (on === this.fixed) return; this.fixed = on; this.held = 0; if (on) { this.turn(0); this.tp = 0.76; } }
  /** k quarters further, and always straight */
  turn(k) { this.ty = (Math.round(this.ty / QUARTER) + k) * QUARTER; }
  /** a key or the stick of a pad is held: v, tilt = how fast, in radians a second */
  spin(v, dt, tilt = 0) { if (!this.fixed) return this.rotate(v * dt, tilt * dt); const k = Math.abs(v) > 1.2 ? Math.sign(v) : 0; if (k && k !== this.held) this.turn(k); this.held = k; }
  rotate(dx, dy) { if (this.fixed) return; this.ty += dx; this.tp = clamp(this.tp + dy, 0.16, 1.32); }
  zoom(k) { this.td = clamp(this.td * k, 11, 52); }
  reset() { this.ty = Math.round(this.ty / (Math.PI * 2)) * Math.PI * 2; this.tp = 0.76; this.td = 23; }
  snap(p) { this.t.set(p.x, p.y + 0.95, p.z); this.yaw = this.ty; this.pitch = this.tp; this.dist = this.td; this.lift = 0; this.lift = this.over(this.pitch, this.dist * this.portrait) - this.pitch; }
  /** the lowest tilt from which the hero is seen over the buildings */
  over(pitch, D) {
    const T = this.t, sx = Math.sin(this.yaw), sz = Math.cos(this.yaw); let need = pitch; if (T.x > this.tall0) return need;
    for (const b of this.tall) { const dx = b.x - T.x, dz = b.z - T.z; if (dx * dx + dz * dz > 1500) continue; let a = 0, e = D * Math.cos(pitch), miss = false; for (const [c, d, h] of [[dx * b.ux + dz * b.uz, sx * b.ux + sz * b.uz, b.hx], [-dx * b.uz + dz * b.ux, -sx * b.uz + sz * b.ux, b.hz]]) { if (Math.abs(d) < 1e-5) { if (Math.abs(c) > h) miss = true; continue; } const u = (c - h) / d, v = (c + h) / d; a = Math.max(a, Math.min(u, v)); e = Math.min(e, Math.max(u, v)); }
      if (miss || a >= e || a < 0.6 || b.top < T.y) continue; const k = Math.tan(pitch); if (T.y + k * a > b.top || (b.base && T.y + k * e < b.base)) continue; need = Math.max(need, Math.min(1.2, Math.atan((b.top + 0.1 - T.y) / a))); }
    return need; }
  update(dt, p) {
    this.yaw = damp(this.yaw, this.ty, 13, dt); this.pitch = damp(this.pitch, this.tp, 12, dt); this.dist = damp(this.dist, this.td, 8, dt); const air = p.state === 'air' && p.y > p.groundY - 0.4 && p.y < p.groundY + 2.2, gy = (air ? p.groundY : p.y) + 0.95; // small hops do not bob the view
    this.t.x = damp(this.t.x, p.x + p.vx * 0.10, 11, dt); this.t.z = damp(this.t.z, p.z + p.vz * 0.10, 11, dt); this.t.y = damp(this.t.y, gy, p.state === 'air' && p.vy < -9 ? 14 : 6.5, dt);
    this.close = damp(this.close, this.closeTo, 4, dt); const D = this.dist * this.portrait * this.close; this.lift = damp(this.lift, this.over(this.pitch, D) - this.pitch, 3.2, dt); const tilt = this.pitch + this.lift, c = Math.cos(tilt), s = Math.sin(tilt); this.shake = damp(this.shake, 0, 7, dt); const q = this.shake * this.quiver, jx = Math.sin(performance.now() * 0.071) * q, jy = Math.sin(performance.now() * 0.093) * q, C = this.cam;
    C.position.set(this.t.x + Math.sin(this.yaw) * c * D + jx, this.t.y + s * D + jy, this.t.z + Math.cos(this.yaw) * c * D); const lim = Math.max(heightAt(C.position.x, C.position.z), 0) + 1.0; if (C.position.y < lim) C.position.y = lim; C.lookAt(this.t.x + jx, this.t.y + jy, this.t.z); C.updateMatrixWorld(); this.D = D;
    return this.cam;
  }
}
