// Orbit camera: free 360-degree yaw, tilt, zoom, soft follow, and a see-through test.
import * as THREE from 'three';
import { heightAt } from './map.js';
import { treeSpots } from './flora.js';
import { features } from './props.js';
import { clamp, damp, lerp, angDiff } from './util.js';

export class OrbitCam {
  constructor() { this.cam = new THREE.PerspectiveCamera(32, 1.6, 0.8, 900); this.yaw = this.ty = 0; this.pitch = this.tp = 0.76; this.dist = this.td = 23; this.t = new THREE.Vector3(); this.vyaw = 0; this.shake = 0; this.see = 0; this.portrait = 1; this.close = 1; this.closeTo = 1; }
  resize(w, h) { this.cam.aspect = w / h; this.portrait = w < h ? clamp(1.25 * h / w * 0.72, 1.2, 1.7) : 1; this.cam.updateProjectionMatrix(); }
  rotate(dx, dy) { this.ty += dx; this.tp = clamp(this.tp + dy, 0.16, 1.32); }
  zoom(k) { this.td = clamp(this.td * k, 11, 52); }
  reset() { this.ty = Math.round(this.ty / (Math.PI * 2)) * Math.PI * 2; this.tp = 0.76; this.td = 23; }
  snap(p) { this.t.set(p.x, p.y + 0.95, p.z); this.yaw = this.ty; this.pitch = this.tp; this.dist = this.td; }
  update(dt, p) {
    this.yaw = damp(this.yaw, this.ty, 13, dt); this.pitch = damp(this.pitch, this.tp, 12, dt); this.dist = damp(this.dist, this.td, 8, dt); const air = p.state === 'air' && p.y > p.groundY - 0.4 && p.y < p.groundY + 2.2, gy = (air ? p.groundY : p.y) + 0.95; // small hops do not bob the view
    this.t.x = damp(this.t.x, p.x + p.vx * 0.10, 11, dt); this.t.z = damp(this.t.z, p.z + p.vz * 0.10, 11, dt); this.t.y = damp(this.t.y, gy, p.state === 'air' && p.vy < -9 ? 14 : 6.5, dt);
    this.close = damp(this.close, this.closeTo, 4, dt); const D = this.dist * this.portrait * this.close, c = Math.cos(this.pitch), s = Math.sin(this.pitch); this.shake = damp(this.shake, 0, 7, dt); const q = this.shake * 0.35, jx = Math.sin(performance.now() * 0.071) * q, jy = Math.sin(performance.now() * 0.093) * q, C = this.cam;
    C.position.set(this.t.x + Math.sin(this.yaw) * c * D + jx, this.t.y + s * D + jy, this.t.z + Math.cos(this.yaw) * c * D); const lim = Math.max(heightAt(C.position.x, C.position.z), 0) + 1.0; if (C.position.y < lim) C.position.y = lim; C.lookAt(this.t.x + jx, this.t.y + jy, this.t.z); C.updateMatrixWorld(); this.D = D;
    // is anything between the lens and the hero?
    const hx = p.x, hy = p.y + 1.0, hz = p.z, dx = C.position.x - hx, dy = C.position.y - hy, dz = C.position.z - hz; const br = features.bridge, bl = (hx - br.ax) * br.ux + (hz - br.az) * br.uz; let hid = p.y < br.y(0.5) - 1.6 && bl > 0 && bl < br.L && Math.abs(-(hx - br.ax) * br.uz + (hz - br.az) * br.ux) < 4.5; for (let i = 1; i < 26 && !hid; i++) { const t = i / 26 * 0.9 + 0.02; if (heightAt(hx + dx * t, hz + dz * t) > hy + dy * t + 0.15) hid = true; }
    const L = Math.hypot(dx, dy, dz); for (const t of treeSpots) { if (hid) break; const ax = t.x - hx, ay = t.y + (t.pine ? 3.4 : 3.3) * t.s - hy, az = t.z - hz, k = (ax * dx + ay * dy + az * dz) / L; if (k < 0.6 || k > L) continue; const ex = ax - dx / L * k, ey = (ay - dy / L * k) * (t.pine ? 0.55 : 0.9), ez = az - dz / L * k; if (ex * ex + ey * ey + ez * ez < (t.pine ? 2.9 : 5.6) * t.s * t.s) hid = true; }
    this.see = damp(this.see, hid ? 1 : 0, 9, dt); return this.cam;
  }
}
