// The companion in the world: it walks beside its owner, helps in a fight, learns from every foe that falls, and wears what it is given.
// What a companion can do and what that is worth is in pets.js, its window in pen.js. Nobody fights the companion itself: a blow of it
// belongs to its owner (master), and it is on no list of fighters.
import { KINDS, worth } from './beasts.js';
import { PETS, petStats, petMight, petNeed, petPoints, raise } from './pets.js';
import { petGear, split } from './items.js';
import { waterAt, realm, heightAt } from './map.js';
import { near } from './player.js';
import { Sprite, PX } from './sprite.js';
import { AURA } from './vfx.js';
import { twinkle } from './matter.js';
import { TAU, angDiff, clamp, damp, lerp, FONT } from './util.js';

const R = Math.random, GEAR = 'petgear', SIZE = 0.8, ONE = TAU / 8, WAY = 14, HIGH = 3;   // SIZE = against a wild one; WAY, HIGH = how far off the owner may be before it stops walking and simply turns up
/** which of its pictures belong to a skill */
const ACT = { boar: 'paw', crab: 'snap', shroom: 'puff', cactus: 'burst', wolf: 'bite', frost: 'cast', salamander: 'spit', imp: 'cast', ghost: 'wail', steed: 'stomp', mare: 'stomp', elephant: 'stomp', dragon: 'breath' };
/** the great ones walk along as young ones: how large, in place of SIZE; and when in the picture of a skill it strikes, where that is not in the middle */
const YOUNG = { steed: 0.72, mare: 0.7, elephant: 0.56, dragon: 0.62 }, BEAT = { stomp: 0.67 };
/** how many blows a skill is made of, what its shield takes and for how long, and what share of all hearts it gives back: the window (pen.js) reads them too */
export const BLOWS = { bite: 3, fan: 5, rain: 6 }, shield = r => [r > 3 ? 2 : 1, 5 + r], cure = (dmg, r) => dmg * petMight(r) / 5;
/** what it hits with, and which picture it stands in at a moment when it has nothing to do */
export const punch = rec => (14 + rec.lv * 4) * (1 + rec.lv / 20) /* its owner grows with weapons and ranks as well: so it keeps up */ * petStats(rec, petGear(rec)).power, calm = (A, t) => A.idle ? A.idle.start + Math.floor(t * (A.idle.fps || 7)) % A.idle.frames : Math.floor(t * 4) % 3;

// ---- the head. HEAD = its top in the first picture, in pixels of the model: how high, how far in front of the middle, and how far it ever goes
// to a side and up or down where that is little. The sheets are drawn from
// models seen from 27 degrees above, so that gives the place in all eight directions. In every other picture the same patch is searched near by:
// what is worn goes along with each nod and each leap without a word about it in the sheet.
const HEAD = { slime: [14, -0.5, 0], boar: [22.5, 13], crab: [20, 1], shroom: [25.6, 0], cactus: [30.5, 0], wolf: [29.5, 12.5], frost: [31, 0], salamander: [13, 12], imp: [40, 0], ghost: [36.4, 0, 6, 6], steed: [50, 21], mare: [51, 19], elephant: [61, 18], dragon: [58.5, 37.5] };
/** a head that is thrown up looks like another one: where it is then, picture by picture (worked out from the bones in tools/bake_steeds.cpp and bake_giants.cpp) */
const NOD = {
  steed: { stomp: [[50, 21], [41, 28], [60.3, 10.4], [66.5, -0.6], [66.9, -2.7], [58.3, 12.4], [35.4, 30], [42.7, 27], [49, 22.3]], roar: [[50, 21], [46.9, 24.2], [52.1, 10.7], [52.1, 10.6], [52.1, 10.7], [51.5, 17.6]], hurt: [[55.1, 7.1], [53.2, 14.3], [49.8, 21.1]] },
  mare: { stomp: [[51, 19], [42.6, 25.4], [61.1, 8.6], [66.9, -1.9], [67.2, -3.4], [58.5, 11.7], [36.8, 27.7], [43.9, 24.8], [50, 20.3]], roar: [[51, 19], [48.3, 21.9], [52.6, 11.8], [52.6, 11.8], [52.6, 11.8], [51.9, 16.5]], hurt: [[55.2, 7.2], [53.5, 13.3], [50.7, 19.2]] },
  elephant: { stomp: [[61, 18], [60.1, 19.5], [66.7, 13.5], [74.8, 2.1], [77.2, -2.8], [76, -0.3], [56.2, 22.6], [58.6, 20.4], [60.9, 18.1]], roar: [[61, 18], [61.5, 14.9], [61.5, 11.9], [61.5, 11.9], [61.5, 11.9]] } };
const COS = Math.cos(27 / 180 * Math.PI), SIN = Math.sin(27 / 180 * Math.PI), SIDE = 9, OVER = 4, UNDER = 10, FAR = 12, PAD = 24;
class Look {
  constructor(k, tex, meta) { const i = tex.image, c = document.createElement('canvas'), w = this.w = c.width = i.width, n = w * (c.height = i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, w, c.height).data, a = this.grey = new Uint8Array(n); for (let q = 0; q < n; q++) if (d[q * 4 + 3] > 127) a[q] = 70 + (d[q * 4] * 0.3 + d[q * 4 + 1] * 0.5 + d[q * 4 + 2] * 0.2) * 0.72; this.nod = {}; for (const [n, q] of Object.entries(NOD[k] || {})) q.forEach((p, i) => { this.nod[meta.anims[n].start + i] = p; }); Object.assign(this, { top: HEAD[k], meta, memo: new Map(), ref: [], cell: new Uint8Array(meta.fw * meta.fh) }); }
  rest(d, [y, z] = this.top) { const m = this.meta; return [Math.round(m.fw / 2 + z * Math.sin(d * ONE)), Math.round(m.base - y * COS + z * Math.cos(d * ONE) * SIN)]; }
  /** one picture, laid out as if it had never been trimmed */
  open(f, d) { const { fw, fh, cut } = this.meta, k = (f * 8 + d) * 6, o = this.cell.fill(0); for (let y = 0; y < cut[k + 3]; y++) for (let x = 0; x < cut[k + 2]; x++) { const X = x + cut[k + 4], Y = y + cut[k + 5]; if (X >= 0 && Y >= 0 && X < fw && Y < fh) o[Y * fw + X] = this.grey[(cut[k + 1] + y) * this.w + cut[k] + x]; } return o; }
  /** where the top of the head is in picture f from side d */
  at(f, d) {
    const key = f * 8 + d, was = this.memo.get(key); if (was) return was; if (this.nod[f]) { const p = this.rest(d, this.nod[f]); this.memo.set(key, p); return p; } const { fw, fh } = this.meta, [rx, ry] = this.rest(d), [, , wide = FAR, deep = FAR] = this.top, W = SIDE * 2 + 1, H = OVER + UNDER + 1; let ref = this.ref[d];
    if (!ref) { const c = this.open(0, d); ref = this.ref[d] = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = rx + x - SIDE, Y = ry + y - OVER; if (X >= 0 && Y >= 0 && X < fw && Y < fh) ref[y * W + x] = c[Y * fw + X]; } }
    let best = [rx, ry]; if (f) { const c = this.open(f, d); let low = 1e9; for (let r = 0; r <= FAR; r++) for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox += Math.abs(oy) === r ? 1 : Math.max(1, r * 2)) { if (Math.abs(ox) > wide || Math.abs(oy) > deep) continue; let s = (Math.abs(ox) + Math.abs(oy)) * 40; for (let y = 0; y < H && s < low; y++) for (let x = 0; x < W; x++) { const X = rx + ox + x - SIDE, Y = ry + oy + y - OVER; s += Math.abs(ref[y * W + x] - (X >= 0 && Y >= 0 && X < fw && Y < fh ? c[Y * fw + X] : 0)); } if (s < low) { low = s; best = [rx + ox, ry + oy]; } } }
    this.memo.set(key, best); return best; }
}
const looks = {}, look = (h, k) => looks[k]?.meta === h.meta[k] ? looks[k] : looks[k] = new Look(k, h.tex[k], h.meta[k]);
/** what a thing to wear is called in the picture of all of them */
const cell = (h, key) => key && h.tex[GEAR] ? h.meta[GEAR][split(key)[0]] || null : null;
/** the place of a hat in the picture of its owner: x, y of its upper left corner */
const seat = (L, c, f, d) => { const [x, y] = L.at(f, d); return [x - c.at[0], y - c.at[1] + c.sink]; };

// ---- what it does in a fight. Each move is written down as it happens, one yield per picture; p = the companion, m = the foe, s = the skill
const MOVES = {
  *leap(p, m, s) { yield* p.reach(m, 6); p.turn(m); yield* p.crouch(0.2, 0.72); const [x, z] = p.beside(m, 0.25), V = p.V; yield* p.arc(x, z, 0.42, 1.25, true); p.ring(1.7); V.burst(p.x, p.y + 0.2, p.z, p.aura, 10, 4); p.sound.hit(0.5); p.strike({ r: 1.5, dmg: s.dmg, knock: 5, up: 2.2, big: true }); yield* p.crouch(0.16, 0.7); },
  *bite(p, m, s) { yield* p.reach(m, 0.42); for (let i = 0; i < BLOWS.bite && m.alive; i++) { p.turn(m); yield* p.play(ACT[p.k], 0.2, 0.5, 0.09); if (Math.hypot(m.x - p.x, m.z - p.z) > m.size + 1.3) return; p.slip(Math.sin(p.a) * 0.12, Math.cos(p.a) * 0.12); p.V.slash(m.x - Math.sin(p.a) * m.size * 0.6, m.y + m.tall, m.z - Math.cos(p.a) * m.size * 0.6, p.a, p.aura, { tilt: [0.5, -0.45, -1.2][i], flip: i === 1, r: 0.95, life: 0.17, a: 1 }); p.sound.slash(1, 0.3); p.strike({ x: m.x, y: m.y, z: m.z, r: 0.15, dmg: s.dmg, knock: 1 }); yield* p.play(ACT[p.k], 0.5, 0.85, 0.13); } },
  *rush(p, m, s) { yield* p.reach(m, 5); p.turn(m); const n = ACT[p.k]; yield* p.play(p.shout(n), 0, n === 'paw' ? 1 : 0.4, 0.36); const a = p.a, once = new Set(); p.sound.dash(); let far = 0, bit = 0; for (const end = Math.min(7, Math.hypot(m.x - p.x, m.z - p.z) + 1.8); far < end;) { const v = 13 * p.dt; if (!p.slip(Math.sin(a) * v, Math.cos(a) * v)) break; far += v; if ((bit += v) > 0.45) { bit = 0; p.bit(-Math.sin(a) * 0.3, 0.1, -Math.cos(a) * 0.3); p.dust(1); } p.strike({ r: 0.8, dmg: s.dmg, knock: 5, up: 1.6, once }); p.run(v); yield; } p.dust(5); yield* p.crouch(0.14, 0.85); },
  *nova(p, m, s) { yield* p.reach(m, 0.7); const n = ACT[p.k], V = p.V; if (n === 'paw') { yield* p.crouch(0.18, 0.75); yield* p.arc(p.x, p.z, 0.34, 0.75); p.dust(8); } else yield* p.play(n, 0, BEAT[n] || 0.56, 0.36, 0.85); p.ring(2.4); V.burst(p.x, p.y + 0.3, p.z, p.aura, 8, 4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.bit(Math.sin(a) * 0.5, 0.25, Math.cos(a) * 0.5, { vx: Math.sin(a) * 4.4, vz: Math.cos(a) * 4.4, vy: 0.4, drag: 2 }); } p.sound.hit(0.6); p.strike({ r: 2.1, dmg: s.dmg, knock: 5, up: 1.8, big: true }); if (n === 'paw') yield* p.crouch(0.18, 0.75); else yield* p.play(n, BEAT[n] || 0.56, 1, 0.3); },
  *spit(p, m, s) { p.turn(m); yield* p.play(ACT[p.k], 0, 0.55, 0.3, 0.9); p.sound.cast(1); p.shoot(m, 0, { v: 13, t: 0.95, r: 0.28, orb: 0.26, dmg: s.dmg, home: m, turn: 9, glow: 1.8 }); yield* p.play(ACT[p.k], 0.55, 1, 0.28); },
  *fan(p, m, s) { p.turn(m); yield* p.play(ACT[p.k], 0, 0.55, 0.34, 0.85); p.sound.bow(1); for (let i = 0; i < BLOWS.fan; i++) p.shoot(m, (i - 2) * 0.13, { v: 15, t: 0.6, r: 0.24, w: 0.09, h: 0.42, dmg: s.dmg, knock: 1.5 }); yield* p.play(ACT[p.k], 0.55, 1, 0.28); },
  *rain(p, m, s) {
    p.turn(m); yield* p.play(ACT[p.k], 0, 0.55, 0.38, 0.85); const V = p.V, x = m.x, z = m.z, y = p.ground(x, z, m.y), dmg = s.dmg * p.might; V.circle(x, y, z, 1.5, p.aura, 0.95, 0.5); p.sound.chime(1);
    for (let i = 0; i < BLOWS.rain; i++) V.after(0.12 + i * 0.1, () => { if (!p.sprite.mesh.parent) return; const a = i * 2.4, r = i ? 0.95 : 0; p.h.arena.shot(p, { x: x + Math.sin(a) * r + 0.7, y: y + 4.6, z: z + Math.cos(a) * r, d: [-0.15, -0.99, 0], v: 15, t: 0.5, r: 0.1, w: 0.11, h: 0.5, dmg, knock: 1, splash: 0.85, end: q => { V.star(q.x, q.y + 0.1, q.z, 0.4, p.aura, 0.12, 0.8); V.burst(q.x, q.y + 0.1, q.z, p.aura, 5, 3); } }); });
    yield* p.play(ACT[p.k], 0.55, 1, 0.3); },
  *mend(p, m, s) { const H = p.h.P; if (p.k === 'slime') { const a = Math.atan2(p.x - H.x, p.z - H.z); for (let i = 1; i < 4; i++) { const x = H.x + Math.sin(a + i * 2.1) * 1.2, z = H.z + Math.cos(a + i * 2.1) * 1.2; if (p.free(x, z, H.y)) yield* p.arc(x, z, 0.27, 0.6, true); else yield* p.arc(p.x, p.z, 0.27, 0.6); } p.turn(H); } else { p.turn(H); yield* p.play(p.shout(), 0, 0.56, 0.4, 0.85); } p.ring(1.4, AURA.heal, H); p.V.motes(H.x, H.y + 0.1, H.z, 0.6, AURA.heal, 9, 1.8); p.sound.chime(2); p.h.arena.mend(p.h.F, s.dmg * p.might); if (p.k === 'slime') yield* p.crouch(0.2, 0.75); else yield* p.play(p.shout(), 0.56, 1, 0.3); },
  *shell(p, m, s, r) { const F = p.h.F; p.turn(m || p.h.P); const n = p.A.guard ? 'guard' : p.shout(); yield* p.play(n, 0, 0.6, 0.34, 0.9); p.ring(1.4, p.aura, F.P); p.sound.chime(0); if (!F.shield) F.guard(...shield(r)); yield* p.play(n, 0.6, 1, 0.42, 0.95); },
};
/** from how near, and how much higher or lower than the companion */
const NEAR = { leap: [9, 2], bite: [9, 1.3], rush: [9, 1], nova: [9, 1.3], spit: [9, 3], fan: [8, 2], rain: [9, 3] };

class Pal {
  constructor(o, rec) {
    const h = this.h = o.h, k = this.k = rec.k; Object.assign(this, { o, rec, K: KINDS[k], S: YOUNG[k] || (KINDS[k].scale || 1) * SIZE, A: h.meta[k].anims, V: h.vfx, sound: h.sound, aura: AURA[PETS[k].au], pale: AURA[PETS[k].au], master: h.F, bot: true, pet: true, soft: 0.5, cls: {}, gear: null, awake: 0, gauge: 0, sp: 0, lent: false });   // the first half of this is what arena.js asks of a fighter
    Object.assign(this, { x: h.P.x, y: h.P.y, z: h.P.z, a: h.P.heading, t: R() * 9, dt: 0, v: 0, phase: 0, side: R() < 0.5 ? 1 : -1, fr: 0, sq: 1, sqTo: 1, cds: [1.6, 3.2], gap: 1, act: null, way: null, wayT: 0, lost: 0, foe: null, mood: 4, trail: [], solve: 1, away: false, still: false, tag: 0, news: 0 });
    this.sprite = new Sprite(h.tex[k], h.meta[k], h.scene, h.pipe.dynScene); this.dress(); if (this.ridden) this.away = this.still = true; else this.come(); }
  get P() { return this; } get heading() { return this.a; } get lv() { return this.rec.lv; } get name() { return this.rec.name; }
  charge() { } refund() { }
  /** what it was given to wear, and what that is worth */
  dress() {
    const { h, rec, k } = this, st = petStats(rec, petGear(rec)), m = h.meta[k], L = look(h, k), hat = cell(h, rec.hat), charm = cell(h, rec.charm); this.atk = punch(rec); this.quick = 1 - st.quick; this.size = this.S * st.size;
    this.hat?.remove(); this.charm?.remove(); this.hat = this.charm = null; const put = meta => { const s = new Sprite(h.tex[GEAR], meta, h.scene, h.pipe.dynScene); s.u.uSolve.value = this.solve * 0.98; s.visible = this.sprite.visible; return s; };
    if (hat) { const s = this.hat = put({ fw: m.fw + PAD * 2, fh: m.fh + PAD, base: m.base + PAD, cut: [] }); s.sits = hat; for (const q of [s.mesh, s.over]) q.material.defines.LIFT = '.012'; /* a hair nearer than the head it sits on */ s.over.renderOrder = 12.5; }
    if (charm) { this.charm = put({ fw: 12, fh: 12, base: 9, cut: Array.from({ length: charm.n * 48 }, (_, i) => [charm.x + Math.floor(i / 48) * charm.w, charm.y, charm.w, charm.h, 0, 0][i % 6]) }); this.charm.n = charm; }
    const tops = [0, 1, 2, 3, 4, 5, 6, 7].map(d => Math.max(m.base - m.cut[d * 6 + 5], hat ? m.base - L.rest(d)[1] + 13 : 0)).sort((a, b) => a - b); this.high = tops[5] / PX * this.size + 0.1; this.paint(); }
  remove() { this.sprite.remove(); this.hat?.remove(); this.charm?.remove(); }
  /** onto the screen */
  paint() {
    const s = this.sprite, yaw = this.h.cam.yaw, k = this.size, w = k / Math.sqrt(this.sq), y = k * this.sq, all = [s, this.hat, this.charm]; for (const q of all) if (q) { q.visible = !this.away; q.u.uSolve.value = clamp(this.solve) * 0.98; } if (this.away) return;
    s.pos.set(this.x, this.y, this.z); s.u.uSquash.value.set(w, y); s.aura(this.aura, this.skill ? 0.4 : 0); s.show(this.fr, this.a, yaw);
    const H = this.hat; if (H) { const L = look(this.h, this.k), c = H.sits, cut = H.meta.cut; for (const d of [s.dir, s.sunDir]) { const i = (this.fr * 8 + d) * 6; if (cut[i] === undefined) { const [x, y] = seat(L, c, this.fr, d); [c.x + d * c.w, c.y, c.w, c.h, x + PAD, y + PAD].forEach((v, j) => cut[i + j] = v); } } H.pos.copy(s.pos); H.u.uSquash.value.set(w, y); H.dir = s.dir; H.sunDir = s.sunDir; H.show(this.fr, this.a, yaw); }
    const C = this.charm; if (C) { const a = this.t * 0.8, r = this.K.size * this.S + 0.34; C.pos.set(this.x + Math.sin(a) * r, this.y + this.K.tall * k * 1.1 + Math.sin(this.t * 2.1) * 0.05, this.z + Math.cos(a) * r); C.u.uSquash.value.set(k, k); C.show(Math.floor(this.t * (C.n.fps || 4)) % C.n.n, 0, yaw); } }

  /** its owner sits on it: there is no second one that walks beside them */
  get ridden() { const { mount, T } = this.h; return !!mount?.on && !!T && T.pet === T.mount; }
  /** he rides on water, where it cannot stand */
  get afloat() { return this.h.P.surface === 'water' && this.h.P.state === 'ground' && !this.flies; }
  /** the picture of a cry, for those that have one */
  shout(n = ACT[this.k]) { return this.A.roar ? 'roar' : n; }

  // ---- the ground under it
  get flies() { return this.K.fly || this.K.float; }
  ground(x, z, y = this.y) { const g = this.h.floor(x, z, y + 0.9); return this.flies ? Math.max(g, waterAt(x, z)) : g; }
  wet(x, z, g) { return !this.flies && waterAt(x, z) - g > (realm()?.lava ? 0.05 : 0.6); }
  /** may it stand there, coming from height y */
  free(x, z, y = this.y) { const g = this.ground(x, z, y); return Math.abs(g - y) < 1.1 && !this.wet(x, z, g) && !near(x, z).some(c => { if (c.thin || g > c.top - 0.3 || g + 1 < c.base) return false; const dx = x - c.x, dz = z - c.z; return c.box ? Math.abs(dx * c.ux + dz * c.uz) < c.hx + 0.25 && Math.abs(-dx * c.uz + dz * c.ux) < c.hz + 0.25 : Math.hypot(dx, dz) < c.r + 0.25; }); }
  /** one step; false = a wall, a cliff or deep water is there */
  slip(dx, dz) { const x = this.x + dx, z = this.z + dz; if (!this.free(x, z) && this.free(this.x, this.z)) return false; const g = this.ground(x, z); if (Math.abs(g - this.y) > 1.1 || this.wet(x, z, g)) return false; this.x = x; this.z = z; this.y = lerp(this.y, g, 1 - Math.exp(-18 * Math.max(this.dt, 0.001))); return true; }
  straight(x, z, x0 = this.x, z0 = this.z) { const n = this.h.land?.nav; if (!this.flies) return !n || n.clear(x0, z0, x, z); const l = Math.hypot(x - x0, z - z0); let y = this.y; for (let i = 1; i <= Math.ceil(l); i++) { const u = i / Math.ceil(l), g = Math.max(heightAt(lerp(x0, x, u), lerp(z0, z, u)), waterAt(lerp(x0, x, u), lerp(z0, z, u))); if (g > y + 0.9) return false; y = g; } return true; }

  // ---- how it moves
  turn(q) { this.a = Math.atan2(q.x - this.x, q.z - this.z); }
  /** its own legs, for v metres of way */
  run(v) {
    const A = this.A, sp = v / Math.max(this.dt, 0.001); if (this.k === 'slime') { this.fr = 4 + Math.floor(this.phase * 6) % 6; this.phase = (this.phase + this.dt * 2.2) % 1; return; } if (A.fly && sp > 5.5) { /* too fast for its legs */ this.fr = A.fly.start + Math.floor(this.t * A.fly.fps) % A.fly.frames; return; } const n = A.run && sp > 3.4 ? 'run' : A.walk ? 'walk' : 'idle', K = this.K;
    if (n === 'idle') return this.idle(); this.phase = (this.phase + Math.min(v / ((n === 'run' ? K.lope || K.stride * 1.5 : K.stride) * this.size), this.dt * (K.lope ? 3.2 : 2.7))) % 1; this.fr = A[n].start + Math.floor(this.phase * A[n].frames); }
  idle() { this.fr = calm(this.A, this.t); }
  pose(n, u) { const q = this.A[n]; if (q) this.fr = q.start + Math.min(q.frames - 1, Math.floor(u * q.frames)); else this.idle(); }
  *play(n, a, b, secs, sq = 1) { this.sqTo = sq; for (let t = 0; t < secs; t += this.dt) { this.pose(n, lerp(a, b, t / secs)); yield; } this.sqTo = 1; }
  *crouch(secs, sq) { this.sqTo = sq; for (let t = 0; t < secs; t += this.dt) { if (this.k === 'slime') this.fr = sq < 0.74 ? 10 : 3; else this.idle(); yield; } this.sqTo = 1; }
  /** through the air to x, z; bits = leaves a trail */
  *arc(x, z, secs, up, bits, y1 = this.ground(x, z, Math.max(this.y, this.h.P.y))) { const { x: x0, y: y0, z: z0 } = this; if (Math.hypot(x - x0, z - z0) > 0.2) this.a = Math.atan2(x - x0, z - z0); this.sq = 1.12; for (let t = 0, b = 0; t < secs; t += this.dt) { const u = t / secs; this.x = lerp(x0, x, u); this.z = lerp(z0, z, u); this.y = lerp(y0, y1, u) + up * 4 * u * (1 - u); if (this.k === 'slime') this.fr = 4 + Math.min(5, Math.floor(u * 6)); else if (this.A.fly) this.pose('fly', (0.12 + u) % 1); else if (this.A.run) this.pose('run', u * 0.6); else if (this.A.walk) this.pose('walk', u * 0.5); else this.idle(); if (bits && (b += this.dt) > 0.05) { b = 0; this.bit(0, 0.25, 0); } yield; } this.x = x; this.z = z; this.y = y1; this.sq = 0.8; this.dust(3); }
  *hops(n) { for (let i = 0; i < n; i++) { yield* this.crouch(0.09, 0.82); yield* this.arc(this.x, this.z, 0.32, 0.38); } }
  /** up to a foe on its own feet */
  *reach(m, gap) { for (let t = 0; t < 1 && m.alive; t += this.dt) { const l = Math.hypot(m.x - this.x, m.z - this.z), far = l - m.size - gap; if (far < 0.04) return; this.turn(m); const v = Math.min(far, 9.5 * this.dt); if (!this.slip(Math.sin(this.a) * v, Math.cos(this.a) * v)) return; this.run(v); yield; } }
  /** the near edge of a foe, or itself when there is no room */
  beside(m, gap) { const a = Math.atan2(this.x - m.x, this.z - m.z), x = m.x + Math.sin(a) * (m.size + gap), z = m.z + Math.cos(a) * (m.size + gap); return this.free(x, z, m.y) ? [x, z] : [this.x, this.z]; }

  // ---- small things to see
  bit(x, y, z, o = {}) { twinkle(this.V, this.x + x, this.y + y, this.z + z, this.aura, { life: 0.28 + R() * 0.14, ...o }); }
  /** a thin ring on the ground, without the pillars that the big skills raise around theirs */
  ring(r, au = this.aura, q = this) { const V = this.V, g = V.gain; V.gain = 0.08; V.ring(q.x, q.y, q.z, r, au, 0.36, 7); V.gain = g; }
  dust(n) { this.h.fx.dust(this.x, this.y, this.z, n, 0.9, realm()?.id === 'snow' ? [0.95, 1, 1.08] : undefined); }
  puff() { this.V.motes(this.x, this.y + 0.2, this.z, 0.35, this.aura, 8, 1.4); this.dust(6); }
  strike(o) { this.h.arena.strike(this, { x: this.x, y: this.y, z: this.z, knock: 2, ...o, dmg: o.dmg * this.might }); }
  shoot(m, side, o) { const a = this.a + side, x = this.x + Math.sin(a) * 0.4, z = this.z + Math.cos(a) * 0.4, y = this.y + this.K.tall * this.size, l = Math.hypot(m.x - x, m.z - z) || 1, up = clamp((m.y + m.tall - y) / l, -0.8, 0.8), q = Math.hypot(1, up); this.h.arena.shot(this, { x, y, z, d: [Math.sin(a) / q, up / q, Math.cos(a) / q], end: e => this.V.star(e.x, e.y, e.z, 0.4, this.aura, 0.12, 0.8), trail: o.orb ? (e, dt) => { if (R() < dt * 30) twinkle(this.V, e.x, e.y, e.z, this.aura, { life: 0.22, vy: 0 }); } : undefined, ...o, dmg: o.dmg * this.might }); }

  // ---- with its owner
  /** a free place a little behind him, at the side it is on already if that will do. In a fight: beside him */
  spot() { const P = this.h.P, f = this.foe, b = f ? Math.atan2(f.x - P.x, f.z - P.z) : P.heading, r = 1.05 + this.K.size * this.S; for (const s of [this.side, -this.side]) for (const a of f ? [1.8, 2.4] : [2.3, 1.8, 2.8]) { const x = P.x + Math.sin(b + a * s) * r, z = P.z + Math.cos(b + a * s) * r; if (this.free(x, z, P.y) && this.straight(x, z, P.x, P.z)) { this.side = s; return { x, z }; } } return { x: P.x - Math.sin(P.heading) * 0.8, z: P.z - Math.cos(P.heading) * 0.8, poor: true }; }
  /** the way there: straight on, or where he has walked himself */
  route(q) { if (Math.hypot(q.x - this.x, q.z - this.z) < 0.6 || this.straight(q.x, q.z)) return q; for (let i = this.trail.length; i--;) { const c = this.trail[i]; if (!this.straight(c.x, c.z)) continue; /* at the last one it can see and still no way on: it has to jump */ return Math.hypot(c.x - this.x, c.z - this.z) > 0.6 ? c : null; } return null; }
  /** it turns up beside him */
  come(still) { const P = this.h.P, q = this.spot(), ok = !q.poor || this.free(q.x, q.z, P.y); this.x = ok ? q.x : P.x; this.z = ok ? q.z : P.z; this.y = this.ground(this.x, this.z, P.y); this.a = P.heading; this.away = false; this.solve = 1; this.way = this.act = this.foe = null; this.skill = ''; this.lost = this.v = this.tag = 0; this.trail.length = 0; if (still) this.solve = 0; else this.puff(); this.still = false; }
  go() { this.puff(); this.away = true; this.act = null; this.skill = ''; }
  stay() { const P = this.h.P, q = this.foe || P, d = Math.hypot(q.x - this.x, q.z - this.z); this.v = 0; if (this.look > 0) this.look -= this.dt; else if (d > 0.5) this.a += angDiff(this.a, Math.atan2(q.x - this.x, q.z - this.z)) * (1 - Math.exp(-6 * this.dt)); this.y = lerp(this.y, this.ground(this.x, this.z), 1 - Math.exp(-14 * this.dt)); this.idle(); this.phase = 0;
    if (this.foe || (this.mood -= this.dt) > 0) return; this.mood = 5 + R() * 8; const r = R(); if (r < 0.4) this.act = this.hops(r < 0.2 ? 2 : 1); else if (r < 0.85) { this.look = 1.2 + R() * 1.6; this.a += (R() - 0.5) * 3; } else this.o.heart(this); }
  follow() {
    const P = this.h.P, dt = this.dt, d = Math.hypot(P.x - this.x, P.z - this.z), dy = P.y - this.y, on = (P.state === 'ground' && !this.afloat) || (this.flies && P.state === 'swim'), last = this.trail[this.trail.length - 1];
    if (on && (!last || Math.hypot(P.x - last.x, P.z - last.z) > 0.8)) { this.trail.push({ x: P.x, z: P.z }); if (this.trail.length > 30) this.trail.shift(); }
    if (d > WAY || Math.abs(dy) > (on ? HIGH : WAY)) return on ? (this.puff(), this.come()) : P.state === 'air' && d < WAY * 1.4 && Math.abs(dy) < WAY ? this.stay() : this.go(); if (!on && P.state !== 'air') { this.way = null; return this.stay(); }   // he climbs or swims: it waits at the foot
    const loose = this.foe ? 2.6 : 2.4; if (!this.way && (d > loose || d < 0.62)) { this.way = this.spot(); this.wayT = 0; this.lost = 0; } if (!this.way) return this.stay();
    if ((this.wayT -= dt) <= 0) { this.wayT = 0.18; if (d > loose || d < 0.62) this.way = this.spot(); this.path = this.route(this.way); }
    const q = this.path, l = q ? Math.hypot(q.x - this.x, q.z - this.z) : 9, end = q === this.way; if (q && l < (end ? 0.14 : 0.4)) { if (end) { this.way = null; return this.stay(); } this.wayT = 0; }
    if (q && l < 1.1 && end && this.way.poor) { this.way = null; return this.stay(); }
    const pace = Math.hypot(P.vx || 0, P.vz || 0), top = Math.min(14, Math.max(2.6, pace * 1.08) + Math.max(0, d - 2.8) * 2); this.v = damp(this.v, Math.min(top, end ? l * 6 + 0.3 : 14), 9, dt); let ok = false;
    if (q) { this.a += angDiff(this.a, Math.atan2(q.x - this.x, q.z - this.z)) * (1 - Math.exp(-14 * dt)); const v = Math.min(l, this.v * dt); if (this.k === 'slime') { /* it only gets on while it is in the air */ this.phase = (this.phase + dt * 2.3) % 1; const u = clamp((this.phase - 0.18) / 0.82); this.y -= this.hop || 0; ok = u > 0 ? this.slip((q.x - this.x) / l * v * 1.22, (q.z - this.z) / l * v * 1.22) : true; this.hop = 0.34 * 4 * u * (1 - u); this.y += this.hop; this.fr = u > 0 ? 4 + Math.min(5, Math.floor(u * 6)) : 3; } else { ok = this.slip((q.x - this.x) / (l || 1) * v, (q.z - this.z) / (l || 1) * v); this.run(v); if (this.v > 6 && R() < dt * 5) this.dust(1); } }
    this.lost = ok ? Math.max(0, this.lost - dt) : this.lost + dt; if (ok) return; this.idle(); if (this.lost < 0.3) return; const s = this.way; if (P.state === 'ground' && !s.poor && d < 7.5) { this.way = null; this.lost = 0; this.act = this.arc(s.x, s.z, 0.36 + d * 0.035, 0.7 + Math.max(0, dy) * 0.7, false, this.ground(s.x, s.z, P.y)); } else if (this.lost > 1 && P.state === 'ground') { this.puff(); this.come(); } }

  // ---- in a fight
  /** whom it helps against: somebody who is after its owner, or who has just been hit, close to him */
  pick() { const { arena, F, P } = this.h; let b = null, bd = 1e9; for (const m of arena.mobs) { if (!m.alive || m.under || (m.target !== F && !(m.seen > 0))) continue; const d = Math.hypot(m.x - P.x, m.z - P.z) - m.size; if (d > 10 /* as far as an arrow goes */ || Math.abs(m.y - P.y) > 3) continue; const e = d + Math.hypot(m.x - this.x, m.z - this.z) * 0.6 - (m === this.foe ? 1.5 : 0); if (e < bd) { bd = e; b = m; } } return b; }
  /** may this skill be used now */
  fits(s) { const { F, P } = this.h, m = this.foe; if (s.move === 'mend') return P.hearts < P.max * (m ? 0.7 : 0.55) && Math.hypot(P.x - this.x, P.z - this.z) < 5; if (!m) return false; const d = Math.hypot(m.x - this.x, m.z - this.z) - m.size, [far, dy] = NEAR[s.move] || [6, 9]; if (d > far || Math.abs(m.y - this.y) > dy) return false; if (s.move === 'shell') return !F.shield && m.target === F; if (s.move === 'leap') return true; const u = 1 - (m.size + 0.3) / (d + m.size + 0.01); return s.move === 'bite' || s.move === 'rush' || s.move === 'nova' ? d < 0.8 || this.straight(lerp(this.x, m.x, u), lerp(this.z, m.z, u)) : this.h.brain.sight(this, m); }
  help() {
    this.foe = this.pick(); if ((this.gap -= this.dt) > 0) return false; const sk = PETS[this.k].sk, r = this.rec.sk; for (const i of [1, 0]) { const s = sk[i]; if (!r[i] || this.cds[i] > 0 || !this.fits(s)) continue; this.cds[i] = s.cd * this.quick * (0.94 + R() * 0.12); this.gap = 0.7 + R() * 0.4; this.might = petMight(r[i]); this.way = null; this.skill = s.name; this.act = MOVES[s.move](this, this.foe, s, r[i]); return true; } return false; }

  step(dt) {
    const P = this.h.P; this.dt = dt; this.t += dt; for (let i = 0; i < 2; i++) this.cds[i] -= dt; if (this.ridden) { this.away = this.still = true; this.act = this.foe = null; this.skill = ''; return; } if (this.away) { if (P.state === 'ground' && P.hearts > 0 && !this.afloat) this.come(this.still); return; } this.solve = Math.max(0, this.solve - dt * 3.4); this.news -= dt;
    if (this.act && Math.hypot(P.x - this.x, P.z - this.z) > WAY * 1.3) { this.act = null; this.skill = ''; }
    if (this.act) { if (this.act.next().done) { this.act = null; this.skill = ''; this.wayT = 0; } } else { this.hop = this.k === 'slime' && this.way ? this.hop : 0; if (P.hearts > 0 && this.help()) this.act.next(); else this.follow(); } if (!this.way && !this.act && this.hop) this.hop = 0;
    if (this.act) this.sq = damp(this.sq, this.sqTo, 22, dt); else this.sq = damp(this.sq, 1, 14, dt); }
}

const HEART = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
export const heart = (g, x, y, s, css) => { for (const [d, c] of [[1, 'rgba(8,14,11,.8)'], [0, css]]) { g.fillStyle = c; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (HEART[j][i] === 'x') g.fillRect(x + (i - 2.5) * s - d, y + j * s - d, s + d * 2, s + d * 2); } };

export class Pets {
  constructor(h) { this.h = h; this.pal = this.want = null; this.on = false; this.love = []; this.last = new WeakMap(); }
  /** the one that is out there now: { k, x, y, z, lv, name }, or null */
  get now() { return this.pal && !this.pal.away ? this.pal : null; }
  enter() { this.on = true; this.refresh(); }
  begin() { this.on = true; this.refresh(); this.greet(); }
  leave() { this.on = false; this.want = null; this.love.length = 0; this.drop(); }
  drop() { this.pal?.remove(); this.pal = null; }
  /** another one walks along, or it wears something else */
  refresh() {
    const h = this.h, T = h.T, rec = this.on && T ? T.pets?.[T.pet] : null; if (!rec) { this.want = null; if (this.pal && this.on) this.pal.puff(); return this.drop(); } if (this.pal?.rec === rec) return void this.pal.dress(); this.want = rec;
    return Promise.all([h.need(rec.k), h.need(GEAR).catch(() => { })]).then(() => { if (this.want !== rec || !this.on || this.pal?.rec === rec) return; if (this.pal && !this.pal.away) this.pal.puff(); this.drop(); this.pal = new Pal(this, rec); if (h.playing) this.greet(); }).catch(() => { setTimeout(() => { if (this.want === rec) this.refresh(); }, 4000); }); }
  /** glad to see you */
  greet() { const p = this.pal; if (!p || p.away || p.act) return; p.turn(this.h.P); p.act = p.hops(2); for (let i = 0; i < 3; i++) this.heart(p, i * 0.22); }
  heart(p, wait = 0) { this.love.push({ p, t: -wait, dx: (R() - 0.5) * 26 }); }
  update(g, dt) {
    const p = this.pal; for (const q of this.love) q.t += dt; if (this.love.length) this.love = this.love.filter(q => q.t < 1.1 && q.p === p); if (!p) return; const V = this.h.vfx; V.gain = 0.5; V.ctx = null; p.step(g); V.gain = 1; V.ctx = null; p.paint(); }
  /** its share of what a fallen foe teaches */
  hear(ev) {
    const h = this.h, p = h.T?.pets?.[h.T.pet]; if (ev.do !== 'slay' || !p || !KINDS[ev.kind]) return; const was = petPoints(p), n = raise(p, Math.min(petNeed(p.lv), worth(KINDS[ev.kind], ev.lv) * 0.6), h.F.level); if (!n) return; h.outfit(); const q = this.now, pts = petPoints(p);
    if (q?.rec === p) { q.dress(); h.vfx.ring(q.x, q.y, q.z, 1.5, AURA.gold, 0.6, 0.9); h.vfx.motes(q.x, q.y, q.z, 0.5, AURA.gold, 10, 2); q.news = 2; this.heart(q); h.sound.chime(1); }
    if (pts > was || (pts > 0 && !this.told)) { this.told = true; h.hud.hint(`${p.name}มีแต้มสกิล ${pts} แต้ม ${h.key('O', 'แตะปุ่มคู่หู')} เพื่อเพิ่มสกิล`, 5); document.getElementById('bPet')?.classList.add('new'); } }
  /** its name with a small heart, as long as that is in nobody's way, and hearts that rise */
  draw(o, cam) {
    const p = this.now, h = this.h, g = o.g, u = o.u; if (!p) return; if (!h.playing) { p.dt = 1 / 60; p.t = h.time || p.t + 1 / 60; p.solve = 0; p.idle(); p.paint(); return; }
    const e = cam.matrixWorld.elements, l = p.high, q = o.at(cam, p.x + e[4] * l, p.y + e[5] * l, p.z + e[6] * l), me = o.at(cam, h.P.x, h.P.y - 0.26, h.P.z), top = o.at(cam, h.P.x, h.P.y + 1.9, h.P.z); if (!q || q[0] < -100 || q[0] > o.w + 100) return; g.font = `600 ${(13 * u).toFixed(1)}px ${FONT}`; const up = p.news > 0 && !p.skill, say = p.skill || (up ? `${p.name} เลเวล ${p.lv}` : p.name), w = g.measureText(say).width / 2 + 4, mine = 48 * u;
    const S = o.said, clash = (S && q[0] + w > S[0] && q[0] - w < S[1] && q[1] > S[2] - 4 * u && q[1] < S[3] + 26 * u) || (me && Math.abs(q[0] - me[0]) < w + mine && Math.abs(q[1] - me[1] - 19 * u) < 22 * u) || (top && Math.abs(q[0] - top[0]) < w + 11 * u && q[1] > top[1] - 4 * u && q[1] < top[1] + 58 * u && p.z < h.P.z); p.tag = damp(p.tag, clash || p.solve > 0.3 ? 0 : p.foe && !p.skill && !up ? 0.7 : 0.95, 9, 1 / 60);
    if (p.tag > 0.03) { o.dirty = true; g.globalAlpha = p.tag; g.textAlign = 'center'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,14,11,.8)'; g.fillStyle = p.skill ? p.aura.css : up ? '#ffe2a0' : '#b9f29a'; const y = q[1] - 12 * u; g.strokeText(say, q[0], y); g.fillText(say, q[0], y); if (say === p.name) heart(g, Math.round(q[0]), Math.round(y + 9 * u), Math.max(1, Math.round(1.1 * u)), '#ff8fa8'); }
    for (const l of this.love) { if (l.t < 0) continue; o.dirty = true; g.globalAlpha = clamp((1.1 - l.t) * 3) * clamp(l.t * 8); heart(g, Math.round(q[0] + (l.dx + Math.sin(l.t * 5) * 5) * u), Math.round(q[1] - (26 + l.t * 34) * u), Math.max(2, Math.round(2 * u)), '#ff7f9c'); } g.globalAlpha = 1; }

  /** a likeness on a canvas of any size, standing near its lower edge, every pixel whole.
   *  o: heading8 (0 = looks at you, on clockwise seen from above), frame, gear = { hat, charm }, t = seconds (its charm turns), sq = squash,
   *  room = stays as large as it is with everything on */
  async face(kind, canvas, o = {}) {
    const h = this.h, no = (this.last.get(canvas) || 0) + 1; this.last.set(canvas, no); if (!h.tex[kind]) await h.need(kind); if ((o.gear?.hat || o.gear?.charm) && !h.tex[GEAR]) await h.need(GEAR).catch(() => { }); if (this.last.get(canvas) !== no) return;
    const L = look(h, kind), m = h.meta[kind], d = o.heading8 ?? 1, f = o.frame || 0, hat = cell(h, o.gear?.hat), charm = cell(h, o.gear?.charm), W = m.fw + PAD * 2, H = m.fh + PAD, c = this.sheet ||= document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), k = (f * 8 + d) * 6, q = m.cut;
    if (q[k + 2]) { const x = PAD + q[k + 4], y = PAD + q[k + 5]; g.drawImage(h.tex[kind].image, q[k], q[k + 1], q[k + 2], q[k + 3], x, y, q[k + 2], q[k + 3]); const D = g.getImageData(x, y, q[k + 2], q[k + 3]), a = D.data, C = AURA[PETS[kind]?.au || 'holy'].css.match(/\w\w/g).map(v => parseInt(v, 16)); for (let i = 0; i < a.length; i += 4) if (a[i + 3] && Math.abs(a[i] - a[i + 2]) < 12 && a[i] > a[i + 1] + 40) { const l = a[i] / 255, w = a[i + 1] * 0.55; for (let j = 0; j < 3; j++) a[i + j] = C[j] * l + w; } g.putImageData(D, x, y); }
    if (hat) { const [x, y] = seat(L, hat, f, d); g.drawImage(h.tex[GEAR].image, hat.x + d * hat.w, hat.y, hat.w, hat.h, x + PAD, y + PAD, hat.w, hat.h); }
    const [hw, tall] = L.box ||= [0, 1, 2, 3, 4, 5, 6, 7].reduce(([a, b], i) => { const k = i * 6; return [Math.max(a, m.fw / 2 - q[k + 4], q[k + 4] + q[k + 2] - m.fw / 2), Math.max(b, m.base - q[k + 5])]; }, [0, 0]), low = 5, side = charm || o.room, up = tall + (hat || o.room ? Math.max(0, 14 - (tall - m.base + L.rest(0)[1])) : 0), fit = Math.min(canvas.width / (hw * 2 + (side ? 14 : 2)), canvas.height / (up + low + 1)), fine = canvas.width > (parseFloat(canvas.style.width) || 1e9), s = o.scale || (fit < 1 ? fit : fine && fit < 3 ? Math.floor(fit * 4) / 4 /* a sharp screen: whole pixels would leave it half as large */ : Math.floor(fit));
    if (charm) { const t = o.t || 0; g.drawImage(h.tex[GEAR].image, charm.x + Math.floor(t * (charm.fps || 4)) % charm.n * charm.w, charm.y, charm.w, charm.h, PAD + Math.round(m.fw / 2 + Math.min(hw, m.fw / 2 + 8) - 2), PAD + Math.round(m.base - tall * 0.62 + Math.sin(t * 2.1) * 1.5), charm.w, charm.h); }
    const G = canvas.getContext('2d'), sq = o.sq || 1, w = W * s / Math.sqrt(sq), y = H * s * sq; G.clearRect(0, 0, canvas.width, canvas.height); G.imageSmoothingEnabled = false; const foot = canvas.height - Math.round(low * s + (o.lift || 0)), mid = Math.round(canvas.width / 2 - (side ? 3 * s : 0)); G.fillStyle = 'rgba(0,0,0,.28)'; if (o.shade !== false) { const r = Math.min(hw * 0.72, 18) * s; for (const [j, n] of [[-2, 0.7], [-1, 0.9], [0, 1], [1, 0.9], [2, 0.7]]) G.fillRect(mid - Math.round(r * n), foot + j * s - Math.round(s / 2), Math.round(r * n) * 2, Math.ceil(s)); }
    G.drawImage(c, 0, 0, W, H, Math.round(mid - w / 2), Math.round(foot - (m.base + PAD) * s * sq), Math.round(w), Math.round(y)); }
}
