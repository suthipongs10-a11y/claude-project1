// The AUTO button: finds a way over the island (walk, climb, drop, swim), fights with every
// skill (each class says which one suits the moment), steps out of red circles, and dives off ledges whenever it can.
import { heightAt, waterAt, inTown, X0, Z0, SX, SZ, bounds, realm } from './map.js';
import { colliders, features } from './props.js';
import { groundAt } from './player.js';
import { wanted, CURES, SHARE } from './orders.js';
import { inTurn, fit } from './arts.js';
import { DODGE, ROLL, REST, dares } from './bout.js';
import { beyond } from './siege.js';
import { clamp, TAU } from './util.js';

const R = Math.random, M = SX, UP = SX * SZ /* a cell of the bridge = the one of the ground below it + UP */, at = (x, z) => clamp(Math.floor(x - X0), 0, M - 1) + clamp(Math.floor(z - Z0), 0, SZ - 1) * M, X = c => c % M + X0 + 0.5, Z = c => Math.floor(c % UP / M) + Z0 + 0.5;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** one-metre grid of the land; edges know whether they are a walk, a climb, a drop or a swim. f: 0 ground, 1 blocked, 2 water, 4 the bridge, which is a second floor above the first */
export class Nav {
  constructor() {
    const n = UP * 2, H = this.h = new Float32Array(n), F = this.f = new Uint8Array(n).fill(1, UP), b = features.bridge, lava = realm()?.lava, B = bounds; this.pen = new Float32Array(n);
    for (let c = 0; c < UP; c++) { const x = X(c), z = Z(c), h = heightAt(x, z), w = waterAt(x, z); H[c] = h; if (w > -99 && w - h > 1) { H[c] = w - 0.9; F[c] = 2; } if (x < B.x0 + 8 || x > B.x1 - 8 || z < B.z0 + 8 || z > B.z1 - 8 || (lava && h < 0.3)) F[c] = 1;
      if (!b) continue; const dx = x - b.ax, dz = z - b.az, l = dx * b.ux + dz * b.uz, s = Math.abs(-dx * b.uz + dz * b.ux); if (l > -0.3 && l < b.L + 0.3 && s < b.w * 0.75) { const y = b.y(clamp(l / b.L)); H[c + UP] = y; F[c + UP] = 4; if (y - h < 0.65) F[c] = 1; /* nobody fits in between: whoever is here is on the bridge */ } }
    for (const q of colliders) { if (q.thin && q.hz < 1) continue; /* rails; the open leaves of a gate do stand in the way */ const r = q.r + 0.45; for (let x = Math.floor(q.x - r) + 0.5; x <= q.x + r; x++) for (let z = Math.floor(q.z - r) + 0.5; z <= q.z + r; z++) { const c = at(x, z), dx = X(c) - q.x, dz = Z(c) - q.z; if (q.top < H[c] + 0.45 || q.base > H[c] + 1.4) continue; if (q.box ? Math.abs(dx * q.ux + dz * q.uz) < q.hx + 0.4 && Math.abs(-dx * q.uz + dz * q.ux) < q.hz + 0.4 : Math.hypot(dx, dz) < r) F[c] = 1; } }
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.gen = new Uint32Array(n); this.id = 0; this.heap = []; }
  /** the cell under a pair of feet. Without their height: up on the bridge, where there is one */
  cell(x, z, y) { const c = at(x, z), u = c + UP; return this.f[u] === 4 && (y === undefined || y > this.h[u] - 0.9) ? u : c; }
  /** cost of stepping from a to b, or Infinity */
  edge(a, b, d, diag) { const F = this.f, H = this.h; if (F[b] === 1) return Infinity; const dh = H[b] - H[a], deck = (F[a] === 4) !== (F[b] === 4); if (deck && Math.abs(dh) > 0.8) return Infinity; let k = d * (F[b] === 2 ? 2.4 : 1) + this.pen[b]; if (dh > 0.95 * d) { if (diag) return Infinity; k += 2.5 + dh * 1.5; } else if (dh < -0.95 * d) k += 0.6 + (dh < -7.5 ? 30 : 0); return k; }
  path(x0, z0, x1, z1, y0, y1) {
    const s = this.cell(x0, z0, y0), e = this.cell(x1, z1, y1), wall = c => F[c] === 1 && F[c + UP] !== 4, { g, from, gen, h: H, f: F } = this, id = ++this.id, q = this.heap; q.length = 0; const ex = X(e), ez = Z(e), est = c => (Math.hypot(X(c) - ex, Z(c) - ez) + Math.max(0, H[e] - H[c]) * 1.2) * 1.2;
    const put = (c, f) => { let i = q.length; q.push([f, c]); while (i) { const p = (i - 1) >> 1; if (q[p][0] <= q[i][0]) break; [q[p], q[i]] = [q[i], q[p]]; i = p; } }, pop = () => { const r = q[0], l = q.pop(); if (q.length) { q[0] = l; for (let i = 0; ;) { let m = i, a = i * 2 + 1; if (a < q.length && q[a][0] < q[m][0]) m = a; if (a + 1 < q.length && q[a + 1][0] < q[m][0]) m = a + 1; if (m === i) break; [q[m], q[i]] = [q[i], q[m]]; i = m; } } return r; };
    g[s] = 0; gen[s] = id; from[s] = -1; put(s, est(s)); let n = 0, best = s, bd = est(s);
    while (q.length && n++ < 7000) { const [f, c] = pop(); if (f > g[c] + est(c) + 1e-3) continue; const r = est(c); if (r < bd) { bd = r; best = c; } if (c === e) { best = c; break; } const cx = c % M, cz = Math.floor(c % UP / M); for (let i = 0; i < 8; i++) { const nx = cx + NB[i][0], nz = cz + NB[i][1]; if (nx < 0 || nz < 0 || nx >= M || nz >= SZ) continue; const diag = i > 3; if (diag && (wall(cx + nz * M) || wall(nx + cz * M))) continue; for (let b = nx + nz * M; b < UP * 2; b += UP) { const k = g[c] + this.edge(c, b, diag ? 1.414 : 1, diag); if (k === Infinity || (gen[b] === id && g[b] <= k)) continue; g[b] = k; gen[b] = id; from[b] = c; put(b, k + est(b)); } } }
    const p = []; for (let c = best; c >= 0 && p.length < 600; c = from[c]) p.push(c); p.reverse(); p.cost = g[best]; p.whole = best === e; return p; }
  /** the nearest place to stand, no farther away than r metres, or null */
  near(x, z, r = 10) { let b = null, bd = r; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const c = at(x + i, z + j), d = Math.hypot(X(c) - x, Z(c) - z); if (d < bd && (this.f[c] === 0 || this.f[c + UP] === 4)) { bd = d; b = c; } } return b === null ? null : [X(b), Z(b)]; }
  /** straight line with nothing in the way */
  clear(x0, z0, x1, z1, y0) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.5)); let c = this.cell(x0, z0, y0); for (let i = 1; i <= n; i++) { let b = at(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (b === c % UP) continue; if (this.f[b + UP] === 4 && Math.abs(this.h[b + UP] - this.h[c]) <= 0.7) b += UP; if (this.f[b] === 1 || this.f[b] === 2 || Math.abs(this.h[b] - this.h[c]) > 0.7 || this.pen[b] > 1) return false; c = b; } return true; }
}

export class Brain {
  constructor(f, nav, { gems = null } = {}) { this.f = f; this.nav = nav; this.gems = gems; this.out = { x: 0, y: 0, run: true, jumpPressed: false, jumpHeld: true, dropPressed: false }; this.reset(); }
  reset() { this.vain = 0; this.mark = null; this.goal = this.lure = this.base = null; this.pickT = 0; this.path = null; this.pathT = 0; this.i = 0; this.stuckT = 0; this.stuck = 0; this.lx = this.lz = this.ly = 0; this.side = this.roundT = this.restT = 0; this.skip = new Map(); this.seenWarn = new WeakMap(); this.hopT = 1; this.leapT = 2; this.nearT = 0; this.weary = false; }
  go(dx, dz, run = true) { let l = Math.hypot(dx, dz) || 1; const m = this.goal, D = m?.K?.den; if (D && m.target === this.f) { /* a fight that counts only inside his arena: along its edge, not out of it */ const P = this.f.P, u = P.x - m.hx, v = P.z - m.hz, r = Math.hypot(u, v), k = (dx * u + dz * v) / (r * l || 1); if (r > D - 7 && k > -0.2) { dx = dx / l - u / r * (k + 0.35); dz = dz / l - v / r * (k + 0.35); l = Math.hypot(dx, dz) || 1; } } this.out.x = dx / l; this.out.y = -dz / l; this.out.run = run; }

  /** the player clicked on one foe (mark.js) and the auto mode is off: the hero goes there and strikes until it lies, and that is all. He steps out of nothing, rests, drinks and looks for nobody else: that is still for the player to do */
  get semi() { return !!this.mark && !this.f.arena.auto; }
  /** is there still something to strike? Whoever cannot be reached is given up */
  marked() { const m = this.mark, P = this.f.P; return !!m && m.alive && !m.gone && !((this.skip.get(m) || 0) > this.f.arena.time) && Math.hypot(m.x - P.x, m.z - P.z) < 55; }
  /** what the player allows (duty.js); companions use their skills as they like */
  may(n) { return (!this.f.keys || this.f.keys.includes(n)) /* a traveller's auto mode uses what is on the buttons */ && (this.semi ? !!this.duty?.lets(n) : !this.duty || this.duty.may(n)); }
  /** the skills of a way, for whoever has some on the buttons. True = one of them has begun */
  /** a normal blow. Nobody asks for the next one while this one lasts: else it would always come before the skills have their turn */
  hit(dir) { const f = this.f; if (!f.busy) f.press('atk', dir); }
  ways(q, dir) {
    const f = this.f, K = f.keys; if (!K || f.bare || f.busy || !f.cls.arts) return false; if (K !== this.keysWas) { this.keysWas = K; this.turnOf = null; } const L = this.turnOf && this.turnOf.sig === K.join() ? this.turnOf : Object.assign(this.turnOf = inTurn(K), { sig: K.join() });
    for (const n of L) { const s = f.skills[n]; if (n === 'x15' && f.cls.id === 'priest' && this.helper && !this.semi && this.duty?.o.heal === 0) continue; /* a healing skill too: kept for his own hand */ if (s && this.may(n) && f.ready(n) && fit(f, n, s, q) && f.press(n, dir)) return true; } return false; }
  /** it plays for a traveller, not for one of the made-up friends or a class to try out */
  get helper() { return this.f.cls.own; }
  /** badly hurt, and nobody after him: he sits down until it is better. Nothing mends in a fight any more */
  rest(P, A) { if (!this.helper || !this.duty || this.lure || this.semi) return false; const k = P.hearts / P.max; if (k >= REST[1] || A.mobs.some(m => m.alive && m.target === this.f)) return this.weary = false; if (k >= REST[0] && !this.weary || !P.sit && !P.restful) return false; this.weary = true; if (!P.sit && P.rest(true)) A.hud?.hint?.('ออโต้นั่งพัก รอให้ HP ฟื้นก่อน', 4, 'weary'); return true; }
  /** the player leads him with the mouse (steer.js), and the auto mode is off: he only walks */
  get led() { return !!this.lure?.hand && !this.f.arena.auto; }
  /** he keeps his feet where they are: nobody steps aside or back for him */
  get stay() { return this.semi || this.led || this.duty?.o.dodge === false; }
  /** below this share of life a healing skill is worth its while. Whoever has none asks for other reasons: that stays as it is */
  get low() { return this.helper && !this.semi && CURES[this.f.cls.novice ? 'novice' : this.f.cls.id] && this.duty ? this.duty.o.heal / 100 : SHARE.heal / 100; }
  /** is somebody near enough hurt: he himself, one of his team, or a friend of the party on another page */
  hurt(r = 4) { const { P, arena: A } = this.f, k = this.low; return A.fighters.some(q => q.P.hearts && q.P.hearts < q.P.max * k && Math.hypot(q.P.x - P.x, q.P.z - P.z) < r) || !!this.friend(r, k); }
  friend(r, k = this.low) { return this.helper && !this.semi && this.f.cls.id === 'priest' && this.duty?.o.team ? this.ailing?.(r, k) || null : null; }
  /** Healing goes before striking: for himself while somebody is after him, for a friend always. One who stands too far away for the circle is gone to. True = the next step is taken */
  aid(dt) {
    const f = this.f, P = f.P; if (!this.helper || this.semi || this.lure && !f.arena.auto /* on his way, and nobody asked for more */ || f.cls.id !== 'priest' || f.busy) return false; if (this.going && P.state === 'air' && this.sick && P.y - groundAt(P.x, P.z, P.y).h < 2.4) { /* over a fence, and on */ this.go(this.sick.P.x - P.x, this.sick.P.z - P.z); return true; } if (P.state !== 'ground') return false; this.going = false; if ((this.cureT = (this.cureT || 0) - dt) < 0) { this.cureT = 0.25; const k = this.low; this.sick = f.arena.time < (this.letT || 0) ? null : this.friend(13, k); if (!this.sick) this.wayT = 0; this.sore = P.hearts < P.max * k && f.arena.mobs.some(m => m.alive && m.target === f); } const w = this.sick; if (!w && !this.sore) return false;
    const done = () => { this.cureT = 0.8; this.sick = null; this.sore = false; this.wayT = 0; /* looked at afresh before the next one */ return true; }, can = n => f.skills[n] && this.may(n) && f.ready(n), near = !w || this.sore /* he first: whoever lies there helps nobody */ || Math.hypot(w.P.x - P.x, w.P.z - P.z) < 3.6; if (can('x12') && f.press('x12')) return done(); if (!can('s2')) return false; if (near) return !!f.press('s2') && done();
    if (!this.nav.clear(P.x, P.z, w.P.x, w.P.z, P.y)) return false; if ((this.wayT = (this.wayT || 0) + dt) > 6) { this.letT = f.arena.time + 6; this.wayT = this.stuck = 0; this.sick = null; return false; } /* no way through: back to work for a while */ this.go(w.P.x - P.x, w.P.z - P.z); this.watch(dt, true); return this.going = true; }
  get eager() { return this.semi || this.duty?.o.way === 'full'; }

  /** does one of the team lie near by */
  down() { const { P, arena: A } = this.f; return A.fighters.some(q => q !== this.f && !q.P.hearts && Math.hypot(q.P.x - P.x, q.P.z - P.z) < 11) || !!this.fallen?.(); }
  /** can an arrow or a bolt get there */
  sight(P, m) { const y0 = P.y + 1.2, y1 = m.y + m.tall, d = Math.hypot(m.x - P.x, m.z - P.z), n = Math.ceil(d / 0.7); for (let i = 1; i < n; i++) { const u = i / n; if (heightAt(P.x + (m.x - P.x) * u, P.z + (m.z - P.z) * u) > y0 + (y1 - y0) * u - 0.1) return false; } return true; }
  /** fighting as anything but the swordsman; false = keep travelling */
  duel(dt, mob, e, dx, dz, dir, close, strong) {
    const o = this.out, f = this.f, P = f.P, A = f.arena, c = f.cls, reach = f.range, far = reach > 3, dy = Math.abs(mob.y - P.y); if (e > (far ? reach + 1.5 : 9) || dy > (far ? 5 : 1.7) || !(far ? this.sight(P, mob) : e < 2.6 || this.nav.clear(P.x, P.z, mob.x - dir[0] * mob.size, mob.z - dir[1] * mob.size, P.y))) return false; if (e < reach) this.free(P); this.path = null; if (far && mob.great && beyond(mob, P, inTown)) { /* from here nothing counts: in first */ this.go(dx, dz); this.watch(dt, true); return true; }
    const hurt = this.hurt(), pack = A.mobs.filter(m => m.alive && Math.hypot(m.x - mob.x, m.z - mob.z) < 4).length; if (f.busy) { if (far && e < 3 && !this.stay) this.go(-dx, -dz); return true; }
    const all = this.eager, q = { e, close, pack: all ? Math.max(2, pack) : pack, strong: strong || all, hurt, down: this.down() }; if (this.ways(q, dir)) return true; if (e < reach + 2 && (all || mob.heavy || pack > 1 || mob.strong) && this.may('ult') && f.ready('ult') && f.press('ult', dir)) return true; if (!f.bare) for (const n of c.auto(all ? { e, close: Math.max(2, close), strong: true, pack: Math.max(2, pack), hurt, far } : { e, close, strong, pack, hurt, far })) if (n && this.may(n) && f.ready(n) && f.press(n, dir)) return true;
    if (far && e < 2.6 && (this.backT = (this.backT ?? 0) - dt) < -0.5) this.backT = 0.55; if (this.stay) this.backT = 0; if (far && this.backT > 0) { this.backT -= dt; for (const a of [0, 0.7, -0.7, 1.4, -1.4]) { const b = Math.atan2(-dx, -dz) + a, x = P.x + Math.sin(b) * 2.4, z = P.z + Math.cos(b) * 2.4; if (this.nav.clear(P.x, P.z, x, z, P.y) && !(waterAt(x, z) > -9)) { this.go(Math.sin(b), Math.cos(b)); return true; } } this.backT = 0; }
    if (e < reach) this.hit(dir); else { this.go(dx, dz); this.watch(dt, true); /* a rail in between: over it */ } return true; }
  /** the player's own auto, near one of the great ones who hides him from the eye: between two blows he walks round to the side one looks from. view() = where the camera stands */
  round(m, dx, dz, d) {
    const f = this.f, P = f.P, now = f.arena.time, stop = () => { this.roundT = 0; this.restT = now + 4; return false; }; if (!this.view || this.stay || !f.cls.own || !m.great || m.size < 1.1 || f.busy || P.state !== 'ground' || f.steed?.on || d > m.size + 4 || d < 0.2 || (this.restT || 0) > now) return false;
    const y = this.view(), s = Math.sin(y), c = Math.cos(y), front = -(dx * s + dz * c) / d; if (!this.roundT) { if (front > -0.35) return false; this.roundT = now + 2.4; this.roundK = dx * c - dz * s < 0 ? -1 : 1; } if (front > 0.15 || now > this.roundT) return stop();
    const k = this.roundK, out = clamp(m.size + 1.7 - d, -1, 1) * 0.5, x = (-dz * k - dx * out) / d, z = (dx * k - dz * out) / d; if (!this.nav.clear(P.x, P.z, P.x + x * 1.6, P.z + z * 1.6, P.y)) return stop(); this.stuck = 0; this.path = null; this.go(x, z); return true; }
  pick() {
    if (this.lure) return this.lure; /* on an errand: nothing else counts */ if (this.mark) return this.mark; const f = this.f, P = f.P, A = f.arena, now = A.time, own = f.cls.own, O = this.duty?.rule || null; /* a traveller alone keeps to foes of its own size, unless the player says which ones or where */
    let b = null, bd = 1e9; const struck = (q, m) => now - (m.struck?.get(q) ?? -99) < (m.target ? 40 : 8) /* one who still hunts somebody is not forgotten half beaten */; for (const m of A.mobs) {
      if (!m.alive || (this.skip.get(m) || 0) > now) continue; const fresh = m.hp >= m.max && !m.target, over = m.great && !(m.mini && struck(f, m)) && (own ? f.cls.novice || !dares(m.lv, f.lv, this.mates?.(), m.K.mild) : fresh || m.lv > f.lv + 4) /* no match for it */; if (O && !wanted(O, m, { goal: m === this.goal, foe: struck(f, m), over })) continue;
      const must = O?.t ? O.t.has(m.kind) : m.kind === this.want /* what the errand asks for goes first */, prize = !m.great ? 0 : over && !(O?.t && must) ? -60 : this.want && !must ? 0 : 40, size = m.great || O || must ? 0 : Math.max(0, own ? (m.lv - f.lv - 2) * 3 : m.lv - f.lv - 4, must ? 0 : (f.lv - m.lv - 5) * 0.7) * 6; if (over && fresh && !must) continue;
      const d = Math.hypot(m.x - P.x, m.z - P.z) + Math.abs(m.y - P.y) * 2.2 - (m === this.goal ? 3 : 0) - prize + size - (must && !O?.t ? 60 : 0) + (m.under ? 6 : 0) - (m.target === this.f ? 2 : 0); if (d < bd) { bd = d; b = m; } }
    if (this.gems && !this.hunt && (!this.duty || this.duty.o.gems)) { for (const q of this.gems.items) { if (!q.on || (this.skip.get(q) || 0) > now) continue; const l = Math.hypot(q.x - P.x, q.z - P.z); if (O && (O.a ? Math.hypot(q.x - O.a[0], q.z - O.a[1]) > O.a[2] : l > 10)) continue; const d = (l + Math.abs(q.y - P.y) * 2) * (b ? 1.7 : 1); if (d < bd) { bd = d; b = q; } } }
    const place = c => c.goal ||= { x: c.x, z: c.z, y: heightAt(c.x, c.z), camp: true, on: true };
    if ((!b || bd > 30) && this.roam) { /* nobody near who is worth it: on to the next camp */ const [c, cost, wait] = this.roam(P, own ? f.lv - 1 : f.lv, O); if (c && (wait ? !b : cost < bd)) b = place(c); }
    if (!O && !this.hunt && this.want && this.roam && b?.target !== f && !A.mobs.some(m => m.alive && m.kind === this.want)) { /* none of the wanted kind is awake near by: to where they live */ const [c, , wait] = this.roam(P, f.lv, { t: new Set([this.want]), a: null }); if (c && !wait && c.live) b = place(c); }
    if (!b && O?.a) { /* pushed or led out of the place it was given: back into it */ const [x, z, r] = O.a, h = this.base; if (!h || h.x !== x || h.z !== z) this.base = { x, z }; if (Math.hypot(P.x - x, P.z - z) > (this.goal && this.goal === this.base.goal ? r * 0.5 : r)) b = place(this.base); }
    return b; }

  update(dt) {
    const o = this.out, f = this.f, P = f.P, A = f.arena, nav = this.nav; o.x = o.y = 0; o.run = true; o.jumpPressed = o.dropPressed = false; if (!P.hearts) return o;
    // --- red circles first; nobody dodges well in a saddle
    let danger = null; if (!this.stay) for (const w of A.warns) { if (w.quiet || !(Math.hypot(P.x - w.x, P.z - w.z) <= w.r + 0.45) /* also one that is nowhere */ || Math.abs(P.y - w.y) > 2 || w.safe?.some(q => Math.hypot(P.x - q[0], P.z - q[1]) < 2.2)) continue; if (!this.seenWarn.has(w)) this.seenWarn.set(w, R() < (this.helper ? DODGE : 0.72) ? !this.helper || R() < ROLL ? 2 : 1 : 0); if (this.seenWarn.get(w) && (!danger || w.t < danger.t)) danger = w; }
    if (danger && f.steed?.on) f.steed.off(); if (danger?.lane && (P.state === 'ground' || P.state === 'air')) { /* something is coming along a line: step off it, to the side we already lean to */ const [s, c] = danger.lane, k = ((P.x - danger.x) * c - (P.z - danger.z) * s) >= 0 ? 1 : -1, d = nav.clear(P.x, P.z, P.x + c * k * 2.4, P.z - s * k * 2.4, P.y) ? k : -k, best = [c * d, -s * d]; this.go(...best); if (danger.t < 0.34 && this.seenWarn.get(danger) > 1) f.press('dash', best); return o; }
    if (danger && (P.state === 'ground' || P.state === 'air')) { if (danger.safe) { /* everything burns but a few rings: into the nearest of them */ const q = [...danger.safe].sort((a, b) => Math.hypot(P.x - a[0], P.z - a[1]) - Math.hypot(P.x - b[0], P.z - b[1]))[0], d = Math.hypot(P.x - q[0], P.z - q[1]) || 1; this.go((q[0] - P.x) / d, (q[1] - P.z) / d); return o; } let best = null, bs = -1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = P.x + Math.sin(a) * 3.6, z = P.z + Math.cos(a) * 3.6; let s = Math.hypot(x - danger.x, z - danger.z) - (nav.clear(P.x, P.z, x, z, P.y) ? 0 : 5); for (const w of A.warns) if (Math.hypot(x - w.x, z - w.z) < w.r + 0.4) s -= 2.5; if (s > bs) { bs = s; best = [Math.sin(a), Math.cos(a)]; } } if (best) { this.go(...best); if (danger.t < 0.34 && !danger.pool && this.seenWarn.get(danger) > 1) f.press('dash', best); return o; } }
    if (this.aid(dt)) return o; if (this.rest(P, A)) return o;
    // --- falling: always arrive as a meteor
    if (!this.led && P.state === 'air' && P.vy < 0 && P.t > 0.12) { const g = groundAt(P.x, P.z, P.y).h; if (P.y - g > (f.steed?.on ? 8 : 2.4) && !(waterAt(P.x, P.z) - g > 1)) { f.press('atk'); return o; } }
    if (this.led && P.state === 'air' && P.vy < 0) P.peak = Math.min(P.peak, P.y + 1); /* the player chose where to, not the way: he lands on his feet */
    if (P.state === 'plunge' || P.state === 'mantle') return o; if (!this.semi && !this.led && f.keys?.includes('x12') && f.cls.id === 'priest' && (this.aidT = (this.aidT || 0) - dt) < 0) { /* nobody is left lying */ this.aidT = 0.4; if (this.down() && this.may('x12') && f.ready('x12') && f.press('x12')) return o; }
    if ((this.pickT -= dt) < 0) { this.pickT = 0.35 + R() * 0.2; const g = this.pick(); if (g !== this.goal) { this.goal = g; this.path = null; this.stuck = this.nearT = this.vain = 0; } }
    if (P.state === 'climb') { const c = P.climbN, l = this.lure; if (this.led && l.y < P.y - 1 && (l.x - P.x) * c.nx + (l.z - P.z) * c.nz > 0) { /* it lies at the foot of the wall: down */ this.go(c.nx, c.nz); this.watch(dt, true); return o; } this.go(-c.nx, -c.nz); if ((this.hopT -= dt) < 0) { this.hopT = 0.7 + R() * 0.7; o.jumpPressed = !P.lad; } this.watch(dt, true); return o; }

    let tx, tz, ty, mob = null; const g = this.goal; if (!g) return o; { tx = g.x; tz = g.z; ty = g.y; if (g.kind) mob = g; }
    const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), dir = [dx / (d || 1), dz / (d || 1)];
    if (mob && this.round(mob, dx, dz, d)) return o; if (mob) { const e = d - mob.size, level = Math.abs(mob.y - P.y) < 1.7, close = A.mobs.filter(m => m.alive && Math.hypot(m.x - P.x, m.z - P.z) < 3.4 && Math.abs(m.y - P.y) < 1.6).length, open = level && nav.clear(P.x, P.z, tx - dir[0] * mob.size, tz - dir[1] * mob.size, P.y); if (f.cls.kit || f.bare) { if (P.state === 'ground' && this.duel(dt, mob, e, dx, dz, dir, close, mob.heavy || mob.hp > f.atk * 3)) return o; } else
      if (P.state !== 'swim' /* out of the water first */ && ((level && e < 2.6) || (open && e < 9))) { this.stuck = this.vain = 0; this.path = null; const strong = mob.heavy || mob.hp > f.atk * 3; if (f.act?.name === 's2') { this.go(dx, dz); return o; }
        const all = this.eager; if (this.ways({ e, close, pack: all ? Math.max(2, close) : close, strong: strong || all, hurt: P.hearts < P.max * 0.75, down: false }, dir)) return o; const use = n => this.may(n) && f.ready(n) && f.press(n, dir); if (e < 8 && (all || mob.heavy || close > 1 || mob.strong) && use('ult')) return o;
        if ((all || strong) && e < 8 && use('s3')) return o; if (e < 2.4 && (all || close > 1 || strong) && use('s2')) return o; if ((all || strong && e > 1.6) && e < 9 && use('s1')) return o;
        if (!this.semi && (this.leapT -= dt) < 0 && e > 1.5 && e < 5 && P.state === 'ground' && !f.busy) { this.leapT = 5 + R() * 5; this.go(dx, dz); o.jumpPressed = true; this.leap = true; return o; } if (this.leap && P.state === 'air') { this.go(dx, dz); if (P.vy < 1.5) { this.leap = false; f.press('atk', dir); } return o; } this.leap = false;
        if (e < 1.7) { this.hit(dir); return o; } if (!f.busy) this.go(dx, dz); return o; }
      if (d < 8 && !f.busy && (this.vain += dt) > 14) { /* so near for so long, and no way to it: below the bridge in deep water, say. Something else first */ this.skip.set(mob, A.time + 25); this.goal = null; return o; }
      if (!level && mob.y < P.y - 2 && d < 5 && P.state === 'ground' && this.vain < 3 && nav.cell(P.x, P.z, P.y) < UP /* no jumping through the planks of a bridge: he walks round */) { this.go(dx, dz); this.watch(dt, true); return o; } }
    else if (g && g === this.lure) { if (d < (g.near || 1.2)) { this.lure = this.goal = null; return o; } }
    else if (g && !g.kind && (d < 1.2 || (d < 4 && g.y > P.y + 2 && (this.nearT += dt) > 8 /* walking to and fro under a roof it lies on */))) { this.skip.set(g, A.time + (g.y > P.y + 2 ? 300 /* on a wall far over my head: no way up from here */ : 3)); this.goal = null; }
    // --- travel
    this.pathT -= dt; if (!this.path || this.pathT < 0) { if (P.state === 'ground' || P.state === 'swim') { this.path = g.hand && nav.clear(P.x, P.z, tx, tz, P.y) ? [] : nav.path(P.x, P.z, tx, tz, P.y, ty); this.i = 1; this.pathT = 1.6 + R() * 0.8; } else if (!this.path) return this.go(dx, dz), o; }
    const p = this.path, here = nav.cell(P.x, P.z, P.y); let i = this.i; while (i < p.length - 1 && (p[i] === here || Math.hypot(X(p[i]) - P.x, Z(p[i]) - P.z) < 0.55)) i++; for (let k = Math.min(p.length - 1, i + 6); k > i; k--) if (nav.clear(P.x, P.z, X(p[k]), Z(p[k]), P.y)) { i = k; break; } this.i = i;
    if (p.length < 2 || i >= p.length) { this.go(dx, dz); } else this.go(X(p[i]) - P.x, Z(p[i]) - P.z); if (this.side > 0) { this.side -= dt; [o.x, o.y] = [-o.y * this.sideS, o.x * this.sideS]; } this.watch(dt, true); return o; }
  /** close enough to strike: whatever stood in the way is behind us, and standing still now means nothing */
  free(P) { this.stuck = this.stuckT = this.vain = 0; this.lx = P.x; this.lz = P.z; this.ly = P.y; }
  /** notice when we are getting nowhere, and try something else */
  watch(dt, moving) { const P = this.f.P; if ((this.stuckT += dt) < 0.9) return; this.stuckT = 0; const m = Math.hypot(P.x - this.lx, P.z - this.lz) + Math.abs(P.y - this.ly); this.lx = P.x; this.lz = P.z; this.ly = P.y; if (!moving || m > 0.7) { this.stuck = Math.max(0, this.stuck - 1); return; } this.stuck++; const p = this.path; if (p && p[this.i] !== undefined) this.nav.pen[p[this.i]] += 6; this.path = null; if (P.state === 'climb') { this.out.dropPressed = this.stuck > 2; return; } this.out.jumpPressed = true; if (this.stuck > 1) { this.side = 0.6; this.sideS = R() < 0.5 ? 1 : -1; } if (this.stuck > 4 && this.goal) { this.skip.set(this.goal, this.f.arena.time + 12); this.goal = null; this.stuck = 0; } }
}
