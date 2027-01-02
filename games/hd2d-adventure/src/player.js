// Hero controller: walk, run, jump, climb any cliff, ladders, mantle, fall, swim.
import { heightAt, gradAt, waterAt, flowAt, sample, world, bounds, realm } from './map.js';
import { colliders, features } from './props.js';
import { REPAIR } from './bout.js';
import { clamp, lerp, damp, smooth, angDiff, TAU } from './util.js';

const LIMP = { x: 0, y: 0, run: false, jumpPressed: false, jumpHeld: false, dropPressed: false };   // what somebody who lies there can do
const WALK = 3.1, RUN = 6.5, JUMP = 8.8, RADIUS = 0.36, STEP = 0.5; export const SAFE = 8.5;   // metres one may fall unhurt
const grid = new Map(), gk = (x, z) => Math.floor(x / 5) * 1000 + Math.floor(z / 5);
export function indexColliders() { grid.clear(); for (const c of colliders) { const r = c.r + 0.5; for (let i = Math.floor((c.x - r) / 5); i <= Math.floor((c.x + r) / 5); i++) for (let j = Math.floor((c.z - r) / 5); j <= Math.floor((c.z + r) / 5); j++) { const k = i * 1000 + j; (grid.get(k) || grid.set(k, []).get(k)).push(c); } } }
export const near = (x, z) => grid.get(gk(x, z)) || [];
const boxLocal = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.ux + dz * c.uz, -dx * c.uz + dz * c.ux]; };
const topOf = (c, d) => c.dome && !c.flat ? c.cy + c.sy * Math.sqrt(Math.max(0, 1 - (d / c.r) ** 2)) : c.top;

/** the land, or the bridge over it for whoever is up there: feet at the height y. Foes stand on it, too (mobs.js) */
export function deckAt(x, z, y) {
  const g = heightAt(x, z), b = features.bridge; if (!b) return g; const dx = x - b.ax, dz = z - b.az, l = dx * b.ux + dz * b.uz; if (l <= -0.1 || l >= b.L + 0.1 || Math.abs(-dx * b.uz + dz * b.ux) >= b.w + 0.1) return g;
  const h = b.y(clamp(l / b.L)) + 0.05; return y > h - STEP - 0.15 && h > g ? h : g; }
/** highest walkable surface under a point that the feet could reach */
export function groundAt(x, z, y) {
  let g = deckAt(x, z, y), kind = features.bridge && g > heightAt(x, z) ? 'wood' : 'land';
  for (const c of near(x, z)) { if (c.thin || c.tree) continue; if (c.box) { const [u, v] = boxLocal(c, x, z); if (Math.abs(u) < c.hx + 0.1 && Math.abs(v) < c.hz + 0.1 && y >= c.top - 0.32 && c.top > g) { g = c.top; kind = 'stone'; } } else { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) { const t = topOf(c, d); if (y >= t - 0.42 && t > g) { g = t; kind = 'stone'; } } } }
  return { h: g, kind };
}

export class Player {
  constructor(spawn) { this.spawn = spawn; this.ev = []; this.pace = 1; /* how fast on foot, times the usual */ this.ride = null; /* the mount under it: { v, jump, soft, water, fly, sink, full, acc, turn } (mount.js) */ this.wing = 0; /* strength left for flying, or for running on water, in seconds */ this.leap = 1; this.land = SAFE; this.fins = this.ease = this.boost = 0; this.spring = this.rescue = null; /* what a companion lends (pet.js): a higher jump, falling further, swimming and resting better, running faster, a second jump { up, wait }, and who pulls him back at the last moment */ this.reset(); this.hearts = this.max = 5; }
  reset() { this.x = this.spawn[0]; this.z = this.spawn[1]; this.y = heightAt(this.x, this.z); this.vx = this.vy = this.vz = 0; this.heading = 0; this.state = 'ground'; this.t = 0; this.phase = 0; this.peak = this.y; this.coyote = 0; this.buffer = 0; this.regrab = 0; this.push = 0; this.landT = 0; this.stun = 0; this.idleT = 0; this.surface = 'land'; this.groundY = this.y; this.regen = 0; this.hold = 0; this.lunge = { x: 0, z: 0, t: 0, dash: false }; this.safe = 0; this.mire = 0; this.slamFrom = 0; this.firm = [this.x, this.y, this.z]; this.firmT = 0; this.sit = false; this.sitT = this.sitU = 0; this.downT = 0; this.buoy = 0; this.fray = 0; /* s until it counts as peace again (bout.js) */ this.by = null; this.sprung = false; this.springT = 0; this.paddle = 0; }
  emit(k, d) { this.ev.push([k, d]); }
  get fast() { return this.pace * (this.ride ? this.ride.v : 1 + this.boost); }
  /** what the feet stand on; for a mount that runs on water that is the water */
  floor(x, z, y) { const g = groundAt(x, z, y); if (this.ride?.water && !realm()?.lava) { const w = waterAt(x, z) - 0.02; if (w > -90 && w > g.h) return { h: w, kind: 'water' }; } return g; }
  setState(s) { if (this.state !== s) { this.state = s; this.t = 0; } }

  /** may one sit down here and now */
  get restful() { return this.hearts > 0 && this.state === 'ground' && !this.ride && this.stun <= 0 && this.hold <= 0 && this.lunge.t <= 0 && this.wade <= 0.25; }
  /** down to rest, or up again */
  rest(on = !this.sit) { if (on === this.sit || (on && !this.restful)) return false; this.sit = on; if (on) { this.vx = this.vz = 0; this.buffer = 0; } this.emit(on ? 'sit' : 'rise'); return true; }
  /** the clocks of whoever sits and of whoever fell. buoy = how far the body floats above the ground: nobody lies at the bottom of the river */
  posture(dt) {
    if (this.sit) { this.sitT += dt; this.sitU = Math.min(1, this.sitU + dt / 0.31); } else { this.sitT = 0; this.sitU = this.state === 'ground' && !this.moving ? Math.max(0, this.sitU - dt / 0.2) : 0; }
    if (this.hearts) { this.downT = this.buoy = 0; return; } if (this.state === 'ground' || this.state === 'swim') this.downT += dt; else if (this.t > 0.15 || this.state === 'climb') this.downT = 0;
    const w = this.downT > 0 && !realm()?.lava ? waterAt(this.x, this.z) - 0.12 - this.y : 0; this.buoy = damp(this.buoy, w > 0 && w < 9 ? w : 0, 5, dt); }

  update(dt, inp, yaw) {
    if (!this.hearts) inp = LIMP;
    const mag = Math.min(1, Math.hypot(inp.x, inp.y)), sy = Math.sin(yaw), cy = Math.cos(yaw), mx = inp.x * cy - inp.y * sy, mz = -inp.x * sy - inp.y * cy;
    if (inp.jumpPressed) this.buffer = 0.13; if (inp.dropPressed) this.drop = true;
    const n = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / n; for (let i = 0; i < n; i++) this.tick(h, mx, mz, mag, inp); this.drop = false; this.posture(dt);
    if (this.fray > 0 && !this.classic) { this.fray -= dt; this.regen = Math.min(this.regen, 0); } else if (this.hearts && this.hearts < this.max) { this.regen += dt * (1 + (this.vigor || 0)) * (this.sit ? 2.5 * (1 + this.ease) : 1 + this.ease / 3); if (this.regen > (this.classic ? 14 : 3.5)) { this.regen = 0; this.heal(this.classic ? 1 : this.max * REPAIR); } }
  }
  tick(dt, mx, mz, mag, inp) {
    this.t += dt; this.buffer -= dt; this.regrab -= dt; this.landT -= dt; this.stun -= dt; this.safe -= dt; this.mire -= dt; this.springT -= dt; const L0 = this.lunge; if (L0.t > 0 && (L0.t -= dt) <= 0) { const v = Math.hypot(this.vx, this.vz), k = L0.dash ? RUN * (this.ride ? this.fast : 1) : 0.8; if (v > k) { this.vx *= k / v; this.vz *= k / v; } } if (this.hold > 0) { this.hold -= dt; mx = mz = mag = 0; if (this.buffer > 0) this.buffer += dt * 0.6; } if (this.stun > 0) { mx = mz = mag = 0; this.buffer = 0; }
    if (!this.hearts) { this.buffer = 0; if (this.state === 'climb') this.release(0.4, 0); else if (this.state === 'plunge') { this.setState('air'); this.jumped = false; } } else if (this.sit && (mag > 0.1 || this.buffer > 0 || !this.restful)) this.rest(false);
    this.wall = null; this[this.state](dt, mx, mz, mag, inp);
    const ex = clamp(this.x, bounds.x0 + 6, bounds.x1 - 6), ez = clamp(this.z, bounds.z0 + 6, bounds.z1 - 6); if (ex !== this.x) this.x = damp(this.x, ex, 3, dt); if (ez !== this.z) this.z = damp(this.z, ez, 3, dt);
  }
  steer(dt, mx, mz, speed, acc) { if (this.lunge.t > 0) { this.vx = this.lunge.x; this.vz = this.lunge.z; return; } const tx = mx * speed, tz = mz * speed, dx = tx - this.vx, dz = tz - this.vz, d = Math.hypot(dx, dz), m = acc * dt; if (d <= m) { this.vx = tx; this.vz = tz; } else { this.vx += dx / d * m; this.vz += dz / d * m; } }
  /** short burst of speed: the step inside a strike, or a dash */
  thrust(dx, dz, speed, t, dash = false) { this.lunge = { x: dx * speed, z: dz * speed, t, dash }; }
  /** leave whatever we were doing in the air and drive the blade into the ground */
  dive(tx, tz) { this.slamFrom = this.y; this.peak = this.y; this.lunge.t = 0; const d = Math.hypot(tx, tz) || 1, k = Math.min(13, d * 3) / d; this.vx = tx * k; this.vz = tz * k; this.vy = 3.5; this.setState('plunge'); }
  plunge(dt) {
    if (this.t > 0.15) this.vy = Math.max(-34, this.vy - 170 * dt); else this.vy -= 18 * dt; this.move(this.vx * dt, this.vz * dt); this.y += this.vy * dt; this.slamFrom = Math.max(this.slamFrom, this.y);
    const g = groundAt(this.x, this.z, this.y - Math.min(0, this.vy * dt)), w = waterAt(this.x, this.z); if (w > -99 && this.y < w - 0.4 && w - g.h > 1.0) return this.enterWater(w, this.vy);
    if (this.y <= g.h && this.vy <= 0) { this.y = this.groundY = g.h; this.surface = g.kind; this.vx = this.vz = this.vy = 0; this.setState('ground'); this.landT = 0; this.hold = 0.36; this.emit('slam', { fell: this.slamFrom - g.h }); } }
  turn(dt, mx, mz, rate) { if (Math.hypot(mx, mz) > 0.12) this.heading += angDiff(this.heading, Math.atan2(mx, mz)) * (1 - Math.exp(-rate * dt)); }

  /** horizontal move with wall sliding; remembers the cliff it pushed against */
  move(dx, dz) {
    for (let pass = 0; pass < 3; pass++) {
      const l = Math.hypot(dx, dz); if (l < 1e-6) break; const ux = dx / l, uz = dz / l; let hit = null;
      for (const a of [0, 0.7, -0.7]) { const c = Math.cos(a), s = Math.sin(a), px = this.x + dx + (ux * c - uz * s) * RADIUS, pz = this.z + dz + (ux * s + uz * c) * RADIUS; if (heightAt(px, pz) > this.y + STEP) { const [gx, gz] = gradAt(px, pz, 0.35), g = Math.hypot(gx, gz); if (g > 0.9) { hit = { nx: -gx / g, nz: -gz / g }; break; } } }
      if (!hit) { this.x += dx; this.z += dz; break; }
      this.wall = hit; const into = dx * hit.nx + dz * hit.nz; if (into >= -1e-5) { if (pass) break; dx = dz = 0; break; } dx -= hit.nx * into * 1.001; dz -= hit.nz * into * 1.001; const v = this.vx * hit.nx + this.vz * hit.nz; if (v < 0) { this.vx -= hit.nx * v; this.vz -= hit.nz * v; }
      if (pass === 2) break;
    }
    for (const c of near(this.x, this.z)) { // props push back unless the feet are above them
      if (this.y > c.top - 0.34 || this.y + 1.4 < c.base) continue; const ddx = this.x - c.x, ddz = this.z - c.z;
      if (c.box) { const [u, v] = boxLocal(c, this.x, this.z), ox = c.hx + RADIUS * 0.8 - Math.abs(u), oz = c.hz + RADIUS * 0.8 - Math.abs(v); if (ox > 0 && oz > 0) { if (ox < oz) { const k = Math.sign(u) * ox; this.x += c.ux * k; this.z += c.uz * k; } else { const k = Math.sign(v) * oz; this.x -= c.uz * k; this.z += c.ux * k; } } }
      else { const d = Math.hypot(ddx, ddz), lim = c.dome ? c.r * Math.sqrt(clamp(1 - ((this.y - c.cy + 0.35) / c.sy) ** 2, 0.15, 1)) : c.r, o = lim + RADIUS * 0.75 - d; if (o > 0 && d > 1e-4) { this.x += ddx / d * o; this.z += ddz / d * o; } }
    }
  }
  tryClimb(mx, mz, mag) { // pushing into a cliff that is taller than a step
    const w = this.wall; if (!w || this.regrab > 0 || mag < 0.3) return false; const into = -(mx * w.nx + mz * w.nz) / (mag || 1); if (into < 0.55) return false; const lad = this.ladder(0.75); const top = this.topOver(w.nx, w.nz); if (top - this.y < 0.55) return false; if (this.ride) { /* a mount does not climb: its rider gets off first */ if (this.state === 'ground') this.emit('balk'); return false; }
    this.climbN = lad ? { nx: lad.nx, nz: lad.nz } : { ...w }; this.lad = lad; if (lad) { this.x = lad.x + lad.nx * 0.9; this.z = lad.z + lad.nz * 0.9; } this.vx = this.vy = this.vz = 0; this.hop = 0; this.setState('climb'); this.emit('grab'); return true; }
  ladder(r) { return features.ladders.find(l => { const dx = this.x - l.x, dz = this.z - l.z; return Math.abs(-dx * l.nz + dz * l.nx) < r && Math.abs(dx * l.nx + dz * l.nz) < 2.2 && this.y > l.bot - 1.2 && this.y < l.top + 0.6; }); }
  topOver(nx, nz, x = this.x, z = this.z) { let t = -1e9; for (let d = 0.2; d < 2.3; d += 0.3) t = Math.max(t, heightAt(x - nx * d, z - nz * d)); return t; }

  ground(dt, mx, mz, mag, inp) {
    this.sprung = false; const run = inp.run && mag > 0.5, slow = (this.landT > 0 && !run ? 0.35 : 1) * (this.mire > 0 ? 0.5 : 1), sp = (run ? RUN : WALK * smooth(0.05, 0.55, mag) ) * slow * this.fast; const len = mag > 0.01 ? 1 / mag : 0; this.steer(dt, mx * len * (mag > 0.08), mz * len * (mag > 0.08), sp, this.ride ? this.ride.acc : run ? 30 : 26); this.turn(dt, mx, mz, this.ride ? this.ride.turn : 15);
    if (realm()?.lava && (this.lunge.t > 0 || this.wary)) { /* a dash, a blow or the auto mode never carries you over the edge into the lava: only your own feet do */ const v = Math.hypot(this.vx, this.vz), k = v > 0.01 ? (0.55 + v * dt) / v : 0, x = this.x + this.vx * k, z = this.z + this.vz * k, w = waterAt(x, z); if (w > -99 && w - groundAt(x, z, this.y).h > 0.02) { this.vx = this.vz = 0; this.lunge.t = 0; } }
    const ox = this.x, oz = this.z; this.move(this.vx * dt, this.vz * dt); const g = this.floor(this.x, this.z, this.y); this.surface = g.kind;
    this.speed = Math.hypot(this.x - ox, this.z - oz) / dt;
    const w = waterAt(this.x, this.z); if (w > -99 && w - g.h > 1.0 && this.y < w - 0.3) { this.enterWater(w, 0); return; } this.wade = w > -99 && w > g.h + 0.04 ? w - g.h : 0; if (realm()?.lava) { if (this.wade > 0.12) return this.scald(); if ((this.firmT -= dt) < 0) { this.firmT = 0.25; if (!this.wade && [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(([a, b]) => heightAt(this.x + a, this.z + b) > 0.25)) this.firm = [this.x, this.y, this.z]; } } if (this.wade > 0.25) { const k = 1 - 0.45 * clamp(this.wade); this.vx *= 1 - (1 - k) * dt * 8; this.vz *= 1 - (1 - k) * dt * 8; }
    if (this.y - g.h > STEP) { // walked over an edge
      const l = (!run || inp.easy) && this.ladder(0.85); if (l && this.vx * l.nx + this.vz * l.nz > 0.2 && l.top - l.bot > 1.2) { this.lad = l; this.climbN = { nx: l.nx, nz: l.nz }; this.y = l.top - 1.0; this.vx = this.vz = this.vy = 0; this.hop = 0; this.setState('climb'); this.emit('grab'); return; }
      this.peak = this.y; this.coyote = 0.11; this.vy = 0; this.setState('air'); this.jumped = false; return; }
    this.y = g.h > this.y ? Math.min(g.h, this.y + Math.max((g.h - this.y) * 22 * dt, 2.2 * dt)) : Math.max(g.h, this.y - Math.max((this.y - g.h) * 26 * dt, 3 * dt)); this.vy = 0; this.groundY = g.h;
    const v = Math.min(this.speed, Math.hypot(this.vx, this.vz) + 0.5), prev = this.phase; this.moving = v > 0.35; this.running = v > 4.3;
    if (this.moving) { this.phase = (this.phase + v * dt / (this.running ? 2.75 : 1.5)) % 1; if (Math.floor(prev * 2) !== Math.floor(this.phase * 2)) this.emit('step', { run: this.running, wet: this.wade > 0.05 }); this.idleT = 0; } else this.idleT += dt;
    if (this.buffer > 0) return this.jump();
    if (this.wall && mag > 0.3) { const into = -(mx * this.wall.nx + mz * this.wall.nz) / mag; this.push = into > 0.55 ? this.push + dt : 0; if (this.push > (this.ride ? 0.3 : this.ladder(0.75) ? 0.03 : 0.17)) { this.push = 0; this.tryClimb(mx, mz, mag); } } else this.push = 0;
  }
  jump(k = this.ride ? this.ride.jump : this.leap) { this.vy = JUMP * Math.sqrt(k); this.buffer = 0; this.coyote = 0; this.peak = this.y; this.jumped = true; this.setState('air'); this.emit('jump'); }

  air(dt, mx, mz, mag, inp) {
    this.coyote -= dt; if (this.coyote > 0 && this.buffer > 0 && !this.jumped) return this.jump(); if (this.buffer > 0 && this.spring && !this.sprung && this.springT <= 0 && !this.ride && !this.wary && this.lunge.t <= 0) { /* once more, off somebody's back */ this.jump(this.spring.up); this.sprung = true; this.springT = this.spring.wait; this.emit('spring'); }
    const F = this.fast, sp = F * (inp.run ? RUN : Math.max(WALK * 1.15, Math.min(RUN, Math.hypot(this.vx, this.vz) / F))); if (mag > 0.1) this.steer(dt, mx, mz, sp, 17); else this.steer(dt, 0, 0, 0, 4); this.turn(dt, mx, mz, 9);
    this.move(this.vx * dt, this.vz * dt); const gr = this.lunge.t > 0 && this.lunge.dash ? (this.vy = 0) : this.vy > 0 ? (inp.jumpHeld || !this.jumped ? 23 : 46) : 27; this.vy = Math.max(-27, this.vy - gr * dt); this.aloft = false; if (this.ride?.fly && (this.wary ? this.wings /* led by the mouse he flies as well */ : inp.jumpHeld) /* the autopilot holds every jump */ && this.vy < 3.2) { /* wings: up while there is strength in them, then a long glide */ this.aloft = true; if (this.wing > 0) { this.wing -= dt; this.vy = damp(this.vy + gr * dt /* the wings carry the weight */, 3, 7, dt); } else this.vy = Math.max(this.vy, -this.ride.sink); } this.y += this.vy * dt; this.peak = Math.max(this.peak, this.y);
    if (this.vy < 4.5 && this.tryClimb(mx, mz, mag)) return;
    const g = this.floor(this.x, this.z, this.y - Math.min(0, this.vy * dt)), w = waterAt(this.x, this.z);
    if (w > -99 && this.y < w - 0.55 && w - g.h > 1.0 && this.vy < 0) return this.enterWater(w, this.vy);
    if (this.y <= g.h && this.vy <= 0) { const fell = this.peak - g.h, v = this.vy; this.y = g.h; this.groundY = g.h; this.surface = g.kind; this.vy = 0; this.setState('ground'); this.emit('land', { fell, v });
      if (fell > (this.ride ? this.ride.soft ? 1e9 : SAFE : this.land)) { this.landT = 0.6; this.stun = 0.5; this.vx = this.vz = 0; this.hurt(fell > 14 ? 2 : 1, 'fall'); } else { this.landT = fell > 1.2 ? 0.26 : 0.14; if (mag < 0.1) { this.vx *= 0.4; this.vz *= 0.4; } } }
  }
  // life is counted in hearts, also in parts of one; the screen shows it as HP (Fighter.unit is what one heart is worth)
  hurt(n, by = null) { if (!this.hearts) return; if (this.vow) { /* a vow holds the last bit of life, field.js */ const v = Math.min(n, Math.max(0, this.hearts - 0.05)); this.vow.took += n; if (v <= 0) return; n = v; } if (this.hearts - n < 0.02 && this.rescue?.(n)) return; this.by = by; if (this.sit) this.rest(false); this.hearts = this.hearts - n < 0.02 ? 0 : this.hearts - n; this.regen = this.classic ? 0 : -3; this.emit('hurt', { n }); if (!this.hearts) this.emit('faint'); }
  /** what really came back */
  heal(n) { if (!this.hearts) return 0; /* whoever fell gets up at the crystal, or when a friend helps (Arena.mend) */ const h = Math.min(this.max, this.hearts + n) - this.hearts; if (h <= 0) return 0; this.hearts += h; this.emit('heal', { n: h }); return h; }

  climb(dt, mx, mz, mag, inp) {
    const c = this.climbN; let up = -(mx * c.nx + mz * c.nz), lat = -mx * c.nz + mz * c.nx; if (Math.abs(up) > Math.abs(lat) * 1.8) lat = 0; else if (Math.abs(lat) > Math.abs(up) * 1.8) up = 0;
    const sp = (this.lad ? 2.7 : 2.0) * (inp.run ? 1.55 : 1); this.hop = Math.max(0, this.hop - dt); let dy = (up * sp + (this.hop > 0 ? 7.5 * this.hop / 0.26 : 0)) * dt, dl = this.lad ? 0 : lat * sp * 0.85 * dt;
    if (this.drop) { this.release(0.6, 0); return; }
    if (this.buffer > 0) { this.buffer = 0; if (up > 0.35 && !this.lad) { if (this.hop <= 0) { this.hop = 0.26; this.emit('hop'); } } else { this.release(3.6, 5.4); this.heading = Math.atan2(c.nx, c.nz); this.emit('jump'); return; } }
    const top = this.topOver(c.nx, c.nz); if (this.y > top - 1.18 && (up > 0.15 || this.hop > 0)) { // over the lip
      let d = 0.3; while (d < 2.4 && heightAt(this.x - c.nx * d, this.z - c.nz * d) < top - 0.35) d += 0.1; d += 0.55; const x1 = this.x - c.nx * d, z1 = this.z - c.nz * d; this.m = { x0: this.x, y0: this.y, z0: this.z, x1, z1, y1: groundAt(x1, z1, top + 1).h }; this.setState('mantle'); this.emit('mantle'); return; }
    const oy = this.y, ox = this.x, oz = this.z; this.y = Math.min(this.y + dy, Math.max(this.y, top - 1.12));
    if (!this.lad) { const fit = (px, pz) => { for (let s = 1.5; s > -1.9; s -= 0.07) if (heightAt(px + c.nx * s, pz + c.nz * s) >= this.y + 0.35) return s; return null; }; const px = this.x - c.nz * dl, pz = this.z + c.nx * dl; let s = fit(px, pz), bx = px, bz = pz; if (s === null || this.topOver(c.nx, c.nz, px, pz) - this.y < 0.9) { bx = ox; bz = oz; s = fit(ox, oz); dl = 0; }
      if (s === null) return this.release(0.5, 0); const qx = bx + c.nx * (s + 0.66), qz = bz + c.nz * (s + 0.66), k = 1 - Math.exp(-18 * dt); this.x += (qx - this.x) * k + (bx - ox) * (1 - k); this.z += (qz - this.z) * k + (bz - oz) * (1 - k);
      const [gx, gz] = gradAt(bx + c.nx * s, bz + c.nz * s, 0.7), g = Math.hypot(gx, gz); if (g > 0.6) { const r = 1 - Math.exp(-7 * dt), nx = lerp(c.nx, -gx / g, r), nz = lerp(c.nz, -gz / g, r), l = Math.hypot(nx, nz) || 1; c.nx = nx / l; c.nz = nz / l; } }
    else { const l = this.lad, t = clamp((this.y - l.bot) / (l.top - l.bot)), off = lerp(1.62, 0.95, t); this.x = damp(this.x, l.x + l.nx * off, 16, dt); this.z = damp(this.z, l.z + l.nz * off, 16, dt); }
    this.heading += angDiff(this.heading, Math.atan2(-c.nx, -c.nz)) * (1 - Math.exp(-14 * dt)); const m = Math.abs(this.y - oy) + Math.abs(dl), prev = this.phase; this.phase = (this.phase + m / 1.15) % 1; this.moving = m > 1e-4; if (Math.floor(prev * 2) !== Math.floor(this.phase * 2)) this.emit('climbstep', { ladder: !!this.lad }); this.peak = this.y; this.vy = 0; this.speed = 0;
    const g = groundAt(this.x, this.z, this.y + 0.3), w = waterAt(this.x, this.z); if (up < -0.1 && this.y <= g.h + 0.04) { this.y = g.h; this.regrab = 0.25; this.setState('ground'); } else if (up < -0.1 && w > -99 && this.y < w - 0.7) this.enterWater(w, 0);
  }
  release(out, vy) { const c = this.climbN; this.vx = c.nx * out; this.vz = c.nz * out; this.vy = vy; this.regrab = 0.38; this.peak = this.y; this.jumped = true; this.sprung = false; this.setState('air'); }
  mantle(dt) { const m = this.m, D = 0.50, t = clamp(this.t / D), a = smooth(0, 0.68, t), b = smooth(0.38, 1, t); this.y = lerp(m.y0, m.y1, a); this.x = lerp(m.x0, m.x1, b); this.z = lerp(m.z0, m.z1, b); this.speed = 0; if (t >= 1) { this.y = m.y1; this.groundY = m.y1; this.vx = (m.x1 - m.x0) * 1.2; this.vz = (m.z1 - m.z0) * 1.2; this.peak = this.y; this.regrab = 0.2; this.setState('ground'); } }

  /** lava: it hurts, and you are back on the last firm ground */
  scald() { this.emit('scald', { x: this.x, z: this.z }); [this.x, this.y, this.z] = this.firm; this.vx = this.vy = this.vz = 0; this.peak = this.groundY = this.y; this.wade = 0; this.lunge.t = 0; this.regrab = 0.3; this.setState('ground'); this.stun = 0.35; if (this.safe < 0.3) this.hurt(1, realm().lava === 'cloud' ? 'cloud' : 'lava'); this.safe = Math.max(this.safe, 1.8); }
  enterWater(level, v) { if (realm()?.lava) return this.scald(); this.level = level; this.setState('swim'); this.emit('splash', { v }); this.sink = clamp(-v * 0.05, 0, 0.75); this.vy = 0; this.regrab = 0.15; }
  swim(dt, mx, mz, mag, inp) {
    const f = this.hearts ? flowAt(this.x, this.z) : [0, 0] /* the river does not carry off whoever waits for a crystal */, sp = (inp.run ? 3.7 : 2.5) * (1 + this.fins); this.paddle = mag; this.sprung = false; this.steer(dt, mx * sp + f[0] * 1.7, mz * sp + f[1] * 1.7, 1, 9); this.turn(dt, mx, mz, 7); this.move(this.vx * dt, this.vz * dt); const w = waterAt(this.x, this.z), gh = heightAt(this.x, this.z);
    if (w < this.level - 1) { this.y = this.level - 0.5; this.vy = 0.5; this.peak = this.y; this.vx = f[0] * 3 || this.vx; this.vz = f[1] * 3 || this.vz; this.jumped = true; this.regrab = 0.5; this.setState('air'); this.emit('over'); return; }
    if (w > -99) this.level = w; this.sink = damp(this.sink, 0, 4, dt); this.y = damp(this.y, this.level - 0.96 - this.sink + Math.sin(this.t * 2.6) * 0.035, 12, dt);
    const v = Math.hypot(this.vx, this.vz), prev = this.phase; this.speed = v; this.phase = (this.phase + dt * (0.45 + mag * (inp.run ? 1.15 : 0.75))) % 1; if (mag > 0.1 && Math.floor(prev * 2) !== Math.floor(this.phase * 2)) this.emit('stroke'); this.peak = this.y;
    if (gh > this.level - 0.86) { this.y = Math.max(this.y, gh); this.groundY = gh; this.setState('ground'); return; }
    if (this.buffer > 0) { this.vy = 6.6; this.buffer = 0; this.y += 0.3; this.jumped = true; this.peak = this.y; this.setState('air'); this.emit('leave'); return; } this.tryClimb(mx, mz, mag);
  }
}
