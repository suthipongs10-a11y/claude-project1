// One picture of a mount and whoever sits on it. The traveller's layers are laid over each other as always (look.js, sitting this time), put
// into the saddle, and what of the mount is nearer to us than its rider goes on top: a neck, a wing, the near side of a broad back.
// Only the two pictures that are needed right now are made, one as we see it and one as the sun sees it, for the shadow.
import * as THREE from 'three';
import { Sprite, PX } from './sprite.js';
import { picture } from './look.js';
import { SUN } from './shading.js';
import { sheet } from './sheet.js';

const DIR = './assets/mount/', sheets = {}, SX = 40, SY = 56, CELL = 80;   // SX, SY = the seat in the picture of a rider
const pull = n => sheet(`${DIR}${n}.png`);
/** the sheet of a mount in its saddle: { m: cut list, i: picture } */
export const mountSheet = k => sheets[k]?.i ? Promise.resolve(sheets[k]) : (sheets[k] ||= { p: pull(k).catch(() => new Promise(r => setTimeout(r, 800)).then(() => pull(k))).then(([m, i]) => Object.assign(sheets[k], { m, i })).catch(e => { delete sheets[k]; throw Object.assign(e, { net: true }); }) }).p;
/** which picture of the rider goes with picture f of n of the mount */
const pose = (A, anim, f, n) => { const [a, i] = anim === 'run' ? ['gallop', Math.floor(f * A.gallop.frames / n)] : anim === 'air' ? ['gallop', 1 + Math.floor(f * 2 / n)] : anim === 'act' ? ['cheer', Math.min(A.cheer.frames - 1, Math.floor(f * A.cheer.frames / n))] : ['sit', Math.floor(f * A.sit.frames / n)]; return A[a].start + i; };
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = 4; return c; };

export class Rider extends Sprite {
  constructor(scene, dyn) { const c = canvas(), t = picture(c); super(t, { fw: 4, fh: 2, base: 2, cut: [0, 0, 4, 2, 0, 0] }, scene, dyn); this.g = c.getContext('2d'); this.bc = canvas(); this.bg = this.bc.getContext('2d'); this.was = ''; this.mount = this.suit = null; }
  /** who sits on what: mount = mountSheet(), suit = compose(look, true), shine = the light of the weapon on the back (see Sprite.arm) */
  set(mount, suit, shine) {
    const m = mount.m, S = m.seat, xs = S.filter((_, i) => i % 2 === 0), ys = S.filter((_, i) => i % 2), side = Math.max(0, SX - Math.min(...xs), CELL - SX - (m.fw - Math.max(...xs))), top = Math.max(0, SY - Math.min(...ys));
    Object.assign(this, { mount, suit, px: side, py: top, W: m.fw + side * 2, H: m.fh + top, was: '' }); const { W, H } = this, c = this.g.canvas; c.width = W; c.height = H * 2; this.u.tSheet.value.dispose(); this.wear(picture(c), { fw: W, fh: H, base: m.base + top, cut: [] }); this.a.uCut.value.set(0, 0, W, H); this.b.uCut.value.set(0, H, W, H); this.a.uOff.value.set(0, 0); this.b.uOff.value.set(0, 0);
    this.armed?.dispose(); this.armed = null; this.bc.width = W; this.bc.height = H; if (suit.arm && shine?.edge > 0) this.armed = picture(this.bc); this.arm(this.armed && { tex: this.armed, meta: this.meta }, shine); if (this.armed) { this.c.uCut.value.set(0, 0, W, H); this.c.uOff.value.set(0, 0); } }
  /** one picture: i = frame * 8 + direction of the mount, r = the same of the rider, y0 = where it goes on the canvas */
  lay(i, r, y0) {
    const { g, mount: { m, i: M }, suit: { meta, tex }, px, py } = this, N = m.half * 8, C = m.cut, R = meta.cut, sx = px + m.seat[i * 2] - SX, sy = py + m.seat[i * 2 + 1] - SY + y0; g.clearRect(0, y0, this.W, this.H);
    const put = j => { const k = j * 6; if (C[k + 2] > 0 && C[k + 3] > 0) g.drawImage(M, C[k], C[k + 1], C[k + 2], C[k + 3], px + C[k + 4], y0 + py + C[k + 5], C[k + 2], C[k + 3]); }; put(i); const k = r * 6; if (R[k + 2] > 0) g.drawImage(tex.image, R[k], R[k + 1], R[k + 2], R[k + 3], sx + R[k + 4], sy + R[k + 5], R[k + 2], R[k + 3]); put(N + i); return [sx, sy]; }
  /** where the middle and the feet of the rider's own picture are in this one, i as in lay: beside the middle, and above the feet */
  sits(i) { const { mount: { m }, suit: { meta: R }, px, py, W } = this; return [px + m.seat[i * 2] - SX + R.fw / 2 - W / 2, this.meta.base - (py + m.seat[i * 2 + 1] - SY + R.base)]; }
  /** anim and picture f of the mount, turned to heading, seen from yaw */
  show(anim, f, heading, yaw) {
    const m = this.mount.m, a = m.anims[anim]; f = Math.min(a.frames - 1, Math.max(0, Math.floor(f))); this.dir = Sprite.quant(heading - yaw, this.dir); this.sunDir = Sprite.quant(heading - Math.atan2(SUN.x, SUN.z), this.sunDir); this.flame.visible = this.on && this.u.uPower.value > 0.02;
    const F = a.start + f, r = pose(this.suit.meta.anims, anim, f, a.frames), key = F * 64 + this.dir * 8 + this.sunDir; for (const w of [this.cape, this.wings]) if (w?.id) w.show(r, this.dir, this.sunDir, this.sits(F * 8 + this.dir), this.sits(F * 8 + this.sunDir)); /* they beat on while the two of them stand still */ if (key === this.was) return; this.was = key; this.lay(F * 8 + this.sunDir, r * 8 + this.sunDir, this.H); const [sx, sy] = this.lay(F * 8 + this.dir, r * 8 + this.dir, 0); this.u.tSheet.value.needsUpdate = true;
    if (!this.armed) return; const { bg, W, H, suit: { arm } } = this, k = (r * 8 + this.dir) * 6, A = arm.meta.cut, w = A[k + 2], h = A[k + 3]; bg.globalCompositeOperation = 'source-over'; bg.clearRect(0, 0, W, H); this.at = null; if (w > 1 && h > 1) { bg.drawImage(arm.tex.image, A[k], A[k + 1], w, h, sx + A[k + 4], sy + A[k + 5], w, h); this.at = [sx + A[k + 4] + w / 2, sy + A[k + 5] + h / 2];
      /* the mount hides what is behind its neck */ const C = m.cut, j = (m.half * 8 + F * 8 + this.dir) * 6; if (C[j + 2] > 0 && C[j + 3] > 0) { bg.globalCompositeOperation = 'destination-out'; bg.drawImage(this.mount.i, C[j], C[j + 1], C[j + 2], C[j + 3], this.px + C[j + 4], this.py + C[j + 5], C[j + 2], C[j + 3]); } } this.armed.needsUpdate = true; }
  /** where the weapon on the back is right now */
  tip(yaw, out) { if (!this.lit || !this.at) return null; const x = (this.at[0] - this.W / 2) / PX, y = (this.meta.base - this.at[1]) / PX; return out.set(this.pos.x + Math.cos(yaw) * x, this.pos.y + y, this.pos.z - Math.sin(yaw) * x); }
  remove() { super.remove(); this.u.tSheet.value.dispose(); this.armed?.dispose(); }
}
