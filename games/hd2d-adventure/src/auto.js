// The AUTO button: finds a way over the island (walk, climb, drop, swim), fights with every
// skill, steps out of red circles, and dives off ledges whenever it can. Party members use it too.
import { heightAt, waterAt, HALF, SIZE } from './map.js';
import { colliders, features } from './props.js';
import { groundAt } from './player.js';
import { clamp, TAU } from './util.js';

const R = Math.random, M = SIZE, at = (x, z) => clamp(Math.floor(x + HALF), 0, M - 1) + clamp(Math.floor(z + HALF), 0, M - 1) * M, X = c => c % M - HALF + 0.5, Z = c => Math.floor(c / M) - HALF + 0.5;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** one-metre grid of the island; edges know whether they are a walk, a climb, a drop or a swim */
export class Nav {
  constructor() {
    const n = M * M, H = this.h = new Float32Array(n), F = this.f = new Uint8Array(n), b = features.bridge; this.pen = new Float32Array(n);
    for (let c = 0; c < n; c++) { const x = X(c), z = Z(c), h = heightAt(x, z), w = waterAt(x, z); H[c] = h; if (w > -99 && w - h > 1) { H[c] = w - 0.9; F[c] = 2; } if (Math.abs(x) > HALF - 8 || Math.abs(z) > HALF - 8) F[c] = 1;
      const dx = x - b.ax, dz = z - b.az, l = dx * b.ux + dz * b.uz, s = Math.abs(-dx * b.uz + dz * b.ux); if (l > -0.3 && l < b.L + 0.3 && s < b.w * 0.75) { H[c] = b.y(clamp(l / b.L)); F[c] = 4; } }
    for (const q of colliders) { if (q.thin) continue; const r = q.r + 0.45; for (let x = Math.floor(q.x - r) + 0.5; x <= q.x + r; x++) for (let z = Math.floor(q.z - r) + 0.5; z <= q.z + r; z++) { const c = at(x, z), dx = X(c) - q.x, dz = Z(c) - q.z; if (F[c] === 4 || q.top < H[c] + 0.45 || q.base > H[c] + 1.4) continue; if (q.box ? Math.abs(dx * q.ux + dz * q.uz) < q.hx + 0.4 && Math.abs(-dx * q.uz + dz * q.ux) < q.hz + 0.4 : Math.hypot(dx, dz) < r) F[c] = 1; } }
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.gen = new Uint32Array(n); this.id = 0; this.heap = []; }
  /** cost of stepping from a to b, or Infinity */
  edge(a, b, d, diag) { const F = this.f, H = this.h; if (F[b] === 1) return Infinity; const dh = H[b] - H[a], deck = (F[a] === 4) !== (F[b] === 4); if (deck && Math.abs(dh) > 0.8) return Infinity; let k = d * (F[b] === 2 ? 2.4 : 1) + this.pen[b]; if (dh > 0.95 * d) { if (diag) return Infinity; k += 2.5 + dh * 1.5; } else if (dh < -0.95 * d) k += 0.6 + (dh < -7.5 ? 30 : 0); return k; }
  path(x0, z0, x1, z1) {
    const s = at(x0, z0), e = at(x1, z1), { g, from, gen, h: H, f: F } = this, id = ++this.id, q = this.heap; q.length = 0; const ex = X(e), ez = Z(e), est = c => (Math.hypot(X(c) - ex, Z(c) - ez) + Math.max(0, H[e] - H[c]) * 1.2) * 1.2;
    const put = (c, f) => { let i = q.length; q.push([f, c]); while (i) { const p = (i - 1) >> 1; if (q[p][0] <= q[i][0]) break; [q[p], q[i]] = [q[i], q[p]]; i = p; } }, pop = () => { const r = q[0], l = q.pop(); if (q.length) { q[0] = l; for (let i = 0; ;) { let m = i, a = i * 2 + 1; if (a < q.length && q[a][0] < q[m][0]) m = a; if (a + 1 < q.length && q[a + 1][0] < q[m][0]) m = a + 1; if (m === i) break; [q[m], q[i]] = [q[i], q[m]]; i = m; } } return r; };
    g[s] = 0; gen[s] = id; from[s] = -1; put(s, est(s)); let n = 0, best = s, bd = est(s);
    while (q.length && n++ < 7000) { const [f, c] = pop(); if (f > g[c] + est(c) + 1e-3) continue; const r = est(c); if (r < bd) { bd = r; best = c; } if (c === e) { best = c; break; } const cx = c % M, cz = Math.floor(c / M); for (let i = 0; i < 8; i++) { const nx = cx + NB[i][0], nz = cz + NB[i][1]; if (nx < 0 || nz < 0 || nx >= M || nz >= M) continue; const b = nx + nz * M, diag = i > 3; if (diag && (F[cx + nz * M] === 1 || F[nx + cz * M] === 1)) continue; const k = g[c] + this.edge(c, b, diag ? 1.414 : 1, diag); if (k === Infinity || (gen[b] === id && g[b] <= k)) continue; g[b] = k; gen[b] = id; from[b] = c; put(b, k + est(b)); } }
    const p = []; for (let c = best; c >= 0 && p.length < 600; c = from[c]) p.push(c); p.reverse(); p.cost = g[best]; p.whole = best === e; return p; }
  /** straight line with nothing in the way */
  clear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.5)); let c = at(x0, z0); for (let i = 1; i <= n; i++) { const b = at(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (b === c) continue; if (this.f[b] === 1 || this.f[b] === 2 || Math.abs(this.h[b] - this.h[c]) > 0.7 || this.pen[b] > 1) return false; c = b; } return true; }
}

export class Brain {
  constructor(f, nav, { gems = null, lead = null } = {}) { this.f = f; this.nav = nav; this.gems = gems; this.lead = lead; this.out = { x: 0, y: 0, run: true, jumpPressed: false, jumpHeld: true, dropPressed: false }; this.reset(); }
  reset() { this.goal = null; this.pickT = 0; this.path = null; this.pathT = 0; this.i = 0; this.stuckT = 0; this.stuck = 0; this.lx = this.lz = this.ly = 0; this.side = 0; this.skip = new Map(); this.seenWarn = new WeakMap(); this.hopT = 1; this.leapT = 2; }
  go(dx, dz, run = true) { const l = Math.hypot(dx, dz) || 1; this.out.x = dx / l; this.out.y = -dz / l; this.out.run = run; }

  pick() { const P = this.f.P, A = this.f.arena, L = this.lead?.P, now = A.time; let b = null, bd = 1e9; for (const m of A.mobs) { if (!m.alive || (this.skip.get(m) || 0) > now) continue; const d = Math.hypot(m.x - P.x, m.z - P.z) + Math.abs(m.y - P.y) * 2.2 - (m === this.goal ? 3 : 0) - (m.kind === 'golem' ? 40 : 0) - (m.target === this.f ? 2 : 0); if (L && Math.hypot(m.x - L.x, m.z - L.z) > 15) continue; if (d < bd) { bd = d; b = m; } }
    if (this.gems) { for (const q of this.gems.items) { if (!q.on || (this.skip.get(q) || 0) > now) continue; const d = (Math.hypot(q.x - P.x, q.z - P.z) + Math.abs(q.y - P.y) * 2) * (b ? 1.7 : 1); if (d < bd) { bd = d; b = q; } } } return b; }

  update(dt) {
    const o = this.out, f = this.f, P = f.P, A = f.arena, nav = this.nav; o.x = o.y = 0; o.run = true; o.jumpPressed = o.dropPressed = false; if (!P.hearts) return o;
    // --- red circles first
    let danger = null; for (const w of A.warns) { if (Math.hypot(P.x - w.x, P.z - w.z) > w.r + 0.45 || Math.abs(P.y - w.y) > 2) continue; if (!this.seenWarn.has(w)) this.seenWarn.set(w, R() < 0.72); if (this.seenWarn.get(w) && (!danger || w.t < danger.t)) danger = w; }
    if (danger && (P.state === 'ground' || P.state === 'air')) { let best = null, bs = -1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = P.x + Math.sin(a) * 3.6, z = P.z + Math.cos(a) * 3.6; let s = Math.hypot(x - danger.x, z - danger.z) - (nav.clear(P.x, P.z, x, z) ? 0 : 5); for (const w of A.warns) if (Math.hypot(x - w.x, z - w.z) < w.r + 0.4) s -= 2.5; if (s > bs) { bs = s; best = [Math.sin(a), Math.cos(a)]; } } this.go(...best); if (danger.t < 0.34) f.press('dash', best); return o; }
    // --- falling: always arrive as a meteor
    if (P.state === 'air' && P.vy < 0 && P.t > 0.12) { const g = groundAt(P.x, P.z, P.y).h; if (P.y - g > 2.4 && !(waterAt(P.x, P.z) - g > 1)) { f.press('atk'); return o; } }
    if (P.state === 'plunge' || P.state === 'mantle') return o;
    if ((this.pickT -= dt) < 0) { this.pickT = 0.35 + R() * 0.2; const g = this.pick(); if (g !== this.goal) { this.goal = g; this.path = null; this.stuck = 0; } }
    if (P.state === 'climb') { const c = P.climbN; this.go(-c.nx, -c.nz); if ((this.hopT -= dt) < 0) { this.hopT = 0.7 + R() * 0.7; o.jumpPressed = !P.lad; } this.watch(dt, true); return o; }

    let tx, tz, mob = null; const L = this.lead?.P, g = this.goal; if (L && (!g || Math.hypot(P.x - L.x, P.z - L.z) > 17)) { tx = L.x + (this.slot || 1.6); tz = L.z + 1.6; if (Math.hypot(tx - P.x, tz - P.z) < 2) return o; } else if (!g) return o; else { tx = g.x; tz = g.z; if (g.kind) mob = g; }
    const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), dir = [dx / (d || 1), dz / (d || 1)];
    if (mob) { const e = d - mob.size, level = Math.abs(mob.y - P.y) < 1.7, close = A.mobs.filter(m => m.alive && Math.hypot(m.x - P.x, m.z - P.z) < 3.4 && Math.abs(m.y - P.y) < 1.6).length, open = level && nav.clear(P.x, P.z, tx - dir[0] * mob.size, tz - dir[1] * mob.size);
      if ((level && e < 2.6) || (open && e < 9)) { this.stuck = 0; this.path = null; const strong = mob.heavy || mob.hp > f.atk * 3; if (f.act?.name === 's2') { this.go(dx, dz); return o; }
        if (f.gauge >= 100 && e < 8 && (mob.heavy || close > 1 || mob.kind === 'shade') && f.press('ult', dir)) return o;
        if (strong && e < 8 && f.ready('s3') && f.press('s3', dir)) return o; if (e < 2.4 && (close > 1 || strong) && f.ready('s2') && f.press('s2', dir)) return o; if (strong && e > 1.6 && e < 9 && f.ready('s1') && f.press('s1', dir)) return o;
        if ((this.leapT -= dt) < 0 && e > 1.5 && e < 5 && P.state === 'ground' && !f.busy) { this.leapT = 5 + R() * 5; this.go(dx, dz); o.jumpPressed = true; this.leap = true; return o; } if (this.leap && P.state === 'air') { this.go(dx, dz); if (P.vy < 1.5) { this.leap = false; f.press('atk', dir); } return o; } this.leap = false;
        if (e < 1.7) { f.press('atk', dir); return o; } if (!f.busy) this.go(dx, dz); return o; }
      if (!level && mob.y < P.y - 2 && d < 5 && P.state === 'ground') { this.go(dx, dz); this.watch(dt, true); return o; } }
    else if (d < 1.2 && g && !g.kind && !L) { this.skip.set(g, A.time + 3); this.goal = null; }
    // --- travel
    this.pathT -= dt; if (!this.path || this.pathT < 0) { if (P.state === 'ground' || P.state === 'swim') { this.path = nav.path(P.x, P.z, tx, tz); this.i = 1; this.pathT = 1.6 + R() * 0.8; } else if (!this.path) return this.go(dx, dz), o; }
    const p = this.path, here = at(P.x, P.z); let i = this.i; while (i < p.length - 1 && (p[i] === here || Math.hypot(X(p[i]) - P.x, Z(p[i]) - P.z) < 0.55)) i++; for (let k = Math.min(p.length - 1, i + 6); k > i; k--) if (nav.clear(P.x, P.z, X(p[k]), Z(p[k]))) { i = k; break; } this.i = i;
    if (p.length < 2 || i >= p.length) { this.go(dx, dz); } else this.go(X(p[i]) - P.x, Z(p[i]) - P.z); if (this.side > 0) { this.side -= dt; [o.x, o.y] = [-o.y * this.sideS, o.x * this.sideS]; } this.watch(dt, true); return o; }
  /** notice when we are getting nowhere, and try something else */
  watch(dt, moving) { const P = this.f.P; if ((this.stuckT += dt) < 0.9) return; this.stuckT = 0; const m = Math.hypot(P.x - this.lx, P.z - this.lz) + Math.abs(P.y - this.ly); this.lx = P.x; this.lz = P.z; this.ly = P.y; if (!moving || m > 0.7) { this.stuck = Math.max(0, this.stuck - 1); return; } this.stuck++; const p = this.path; if (p && p[this.i] !== undefined) this.nav.pen[p[this.i]] += 6; this.path = null; if (P.state === 'climb') { this.out.dropPressed = this.stuck > 2; return; } this.out.jumpPressed = true; if (this.stuck > 1) { this.side = 0.6; this.sideS = R() < 0.5 ? 1 : -1; } if (this.stuck > 4 && this.goal) { this.skip.set(this.goal, this.f.arena.time + 12); this.goal = null; this.stuck = 0; } }
}
