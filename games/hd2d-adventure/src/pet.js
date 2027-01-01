// The companion in the world: it walks beside its owner, helps in a fight, learns from every foe that falls, and wears what it is given.
// What a companion can do and what that is worth is in pets.js, its window in pen.js. Nobody fights the companion itself: a blow of it
// belongs to its owner (master), and it is on no list of fighters. What its power does for him is asked for at the places where it matters:
// player.js (aid), combat.js (first, kindle, block, struck), mobs.js (veil) and main.js (pockets).
import { KINDS } from './beasts.js';
import { PETS, POWERS, GREAT, FINAL, BONDED, bondLv, canTeach, whyTeach, clock, greatWait, mood, powerOf, zeal, petStats, petMight, petPoints } from './pets.js';
import { able, cry, greatMight } from './powers.js';
import { BRINGS } from './care.js';
import { live1, pockets } from './acts_pets.js';
import { rides, steedOf } from './riding.js';
import { ITEMS, petGear, split } from './items.js';
import { waterAt, realm, heightAt } from './map.js';
import { near, SAFE } from './player.js';
import { Sprite, PX } from './sprite.js';
import { AURA } from './vfx.js';
import { crumb, sprout, twinkle } from './matter.js';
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
const COIN = { ...AURA.gold, dull: true } /* coins are no element */;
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
  // ---- the great ones
  *swell(p, m, s) { yield* p.reach(m, 4.5); p.turn(m); p.bigTo = 2.3; p.sound.boing(); yield* p.crouch(0.42, 0.8); const [x, z] = p.beside(m, 0.1), V = p.V, hit = new Set(); yield* p.arc(x, z, 0.6, 2.4, true); p.ring(3); p.ring(1.8); V.burst(p.x, p.y + 0.3, p.z, p.aura, 14, 5); p.dust(16); p.sound.boom(0.5); p.strike({ r: 2.7, dmg: s.dmg, knock: 5, up: 3, big: true, tall: 3, once: hit }); stun(hit, 1); yield* p.crouch(0.24, 0.62); p.bigTo = 1; yield* p.crouch(0.3, 1.06); },
  *gore(p, m, s) { yield* p.reach(m, 5); p.turn(m); yield* p.play('paw', 0, 1, 0.42); p.sound.neigh(0.42); const hit = new Set(); yield* p.charge(9, 15, { r: 1.1, dmg: s.dmg, knock: 9, up: 4, big: true, once: hit }); stun(hit, 0.8); p.dust(9); yield* p.crouch(0.18, 0.82); },
  *gallop(p, m, s) { yield* p.reach(m, 6); p.turn(m); p.sound.neigh(); yield* p.play('roar', 0, 0.7, 0.4); if (!p.h.P.hearts) return; yield* p.charge(11, 17, { r: 1.2, dmg: s.dmg, knock: 7, up: 3, big: true, once: new Set() }); p.ring(2); p.dust(9); p.o.gust = 5; p.h.overlay.text(p.h.P.x, p.h.P.y + 2.4, p.h.P.z, 'วิ่งเร็วขึ้น 20%', p.aura.css, 0.9); yield* p.crouch(0.16, 0.9); },
  *phase(p, m, s) { yield* p.reach(m, 6); p.turn(m); p.sound.wail(); for (let t = 0; t < 0.2; t += p.dt) { p.solve = t / 0.2 * 0.8; p.idle(); yield; } const hit = new Set(), go = p.charge(10, 21, { r: 1.25, dmg: s.dmg, knock: 3, once: hit }); while (!go.next().done) { p.solve = 0.8; yield; } p.ring(1.6); if (hit.size) p.h.arena.mend(p.h.F, 0.9 * p.might); yield* p.crouch(0.18, 0.9); },
  *fort(p, m, s) { const F = p.h.F; p.turn(F.P); yield* p.play('guard', 0, 0.8, 0.42, 0.85); const P = F.P, V = p.V; if (!P.hearts) return; F.guard(3, Math.max(10, F.shieldT)); p.ring(2.6, p.aura, P); V.crack(P.x, P.y, P.z, 1.5, p.aura, 0.9, 0.9); V.burst(P.x, P.y + 0.2, P.z, p.aura, 12, 5); p.sound.boom(0.35); p.strike({ x: P.x, y: P.y, z: P.z, r: 2.7, dmg: s.dmg, knock: 9, up: 2.5, big: true }); yield* p.play('guard', 0.8, 1, 0.45, 0.95); },
  *field(p, m, s) {
    p.turn(m); yield* p.play('puff', 0, 0.55, 0.42, 0.8); const { P, F, arena: A, cam } = p.h, V = p.V, u = Math.hypot(m.x - P.x, m.z - P.z) < 5 ? 0.5 : 1 /* he stands in it, too, if that is possible */, x = lerp(P.x, m.x, u), z = lerp(P.z, m.z, u), y = p.ground(x, z, m.y), r = 2.8, dmg = s.dmg / 10 * p.might, cure = 0.13 * p.might; V.circle(x, y, z, r, p.aura, 5.2, 0.85); p.ring(1.4); p.sound.chime(1);
    /* by day a pale ring is hard to see on grass: small growths say where to stand */ for (let i = 0; i < 6; i++) V.after(i * 0.85, () => { if (p.sprite.mesh.parent) for (let j = 0; j < 12; j++) { const a = (j + i / 2) / 12 * TAU; sprout(V, x + Math.sin(a) * r, z + Math.cos(a) * r, y, AURA.venom, { life: 0.9 }); } });
    for (let i = 0; i < 10; i++) V.after(0.25 + i * 0.5, () => { if (!p.sprite.mesh.parent) return; A.strike(p, { x, y, z, r, dmg, dot: true, soft: true, knock: 0, au: p.aura }); if (P.hearts && Math.hypot(P.x - x, P.z - z) < r && Math.abs(P.y - y) < 1.5) { P.heal(cure * P.max / 5); V.motes(P.x, P.y, P.z, 0.4, AURA.heal, 2, 1.6); } for (let j = 0; j < 9; j++) { const a = R() * TAU, d = Math.sqrt(R()) * r; twinkle(V, x + Math.sin(a) * d, y + 0.15, z + Math.cos(a) * d, p.aura, { life: 0.5 + R() * 0.3, vy: 0.8 }); } });
    yield* p.play('puff', 0.55, 1, 0.34); },
  *storm(p, m, s) { yield* p.reach(m, 1.1); for (let i = 0; i < 3; i++) { yield* p.play('burst', 0.15, 0.6, 0.2, 0.85); p.sound.bow(1); p.ring(2.5); for (let j = 0; j < 14; j++) { const a = (j + i / 3) / 14 * TAU; p.bit(Math.sin(a) * 0.4, 0.45, Math.cos(a) * 0.4, { vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: 0, life: 0.27 }); } p.strike({ r: 2.7, dmg: s.dmg / 3, knock: 3, up: 1 }); p.a += 2.1; yield* p.play('burst', 0.6, 0.8, 0.13); } yield* p.play('burst', 0.8, 1, 0.2); },
  *howl(p, m, s, r) { const { F, P, overlay } = p.h; p.turn(P); yield* p.play('howl', 0, 0.55, 0.5); if (!P.hearts) return; p.sound.howl(); F.cry = Math.max(F.cry || 0, cry(r)); p.ring(2.2); p.ring(1.6, p.aura, P); p.V.motes(P.x, P.y, P.z, 0.6, p.aura, 12, 2.6); overlay.text(P.x, P.y + 2.5, P.z, 'พลังโจมตี +15%', '#ffe2a0', 1); yield* p.play('howl', 0.55, 1, 0.6); },
  *glacier(p, m, s) { const { P } = p.h, V = p.V, hit = new Set(); p.turn(m); yield* p.play('cast', 0, 0.55, 0.45, 0.85); p.ring(3.5, p.aura, P); V.crack(P.x, P.y, P.z, 2.4, p.aura, 1.2, 0.9); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = 1.5 + (i % 3) * 0.8; sprout(V, P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, P.y, p.aura, { life: 0.5 }); } p.sound.boom(0.25); p.strike({ x: P.x, y: P.y, z: P.z, r: 3.7, dmg: s.dmg, knock: 0, big: true, once: hit }); for (const q of hit) q.chill = Math.max(q.chill || 0, q.great ? 1.5 : 2.4); stun(hit, 1.8, 'แช่แข็ง!'); yield* p.play('cast', 0.55, 1, 0.35); },
  *meteor(p, m, s) { p.turn(m); yield* p.play('spit', 0, 0.55, 0.42, 0.85); const x = m.x, z = m.z, y = p.ground(x, z, m.y), A = p.h.arena; A.meteor(p, x, y, z, { r: 2.2, dmg: s.dmg * p.might, au: AURA.fire, soft: true }); p.V.after(0.44, () => { p.sound.boom(0.5); for (const q of A.mobs) if (q.alive && Math.hypot(q.x - x, q.z - z) < 2.4 + q.size && Math.abs(q.y - y) < 2) { q.burn = Math.max(q.burn || 0, 2.6); q.burnBy = p.h.F; q.burnAu = AURA.fire; } }); yield* p.play('spit', 0.55, 1, 0.4); },
  *coins(p, m, s) { p.turn(m); yield* p.play('cast', 0, 0.5, 0.34, 0.85); const L = p.h.arena.mobs.filter(q => q.alive && !q.under && Math.hypot(q.x - m.x, q.z - m.z) < 5.5).slice(0, 8); for (let i = 0; i < 8; i++) { p.sound.orb(); p.shoot(m, (i - 3.5) * 0.42, { v: 11, t: 1.5, r: 0.28, orb: 0.2, dmg: s.dmg / 8, knock: 1, home: L[i % L.length] || m, turn: 7, au: COIN }); yield* p.play('cast', 0.5, 0.58, 0.07); } yield* p.play('cast', 0.58, 1, 0.3); },
  *reap(p, m, s) { p.sound.wail(); for (let t = 0; t < 0.24; t += p.dt) { p.solve = t / 0.24; p.idle(); yield; } if (!m.alive) return; const [x, z] = p.beside(m, 0.5); p.x = x; p.z = z; p.y = p.ground(x, z, m.y); p.turn(m); p.solve = 0.7; yield* p.play('wail', 0.2, 0.5, 0.2, 1.1); const A = p.h.arena, V = p.V; p.sound.slash(2, 0.6); V.slash(p.x + Math.sin(p.a) * 0.5, p.y + 0.8, p.z + Math.cos(p.a) * 0.5, p.a, p.aura, { tilt: 0.35, r: 2.1, life: 0.32, a: 1 }); let n = 0; for (const q of A.mobs.slice()) { const dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz); if (!q.alive || q.under || d > 1.5 + q.size || Math.abs(q.y - m.y) > 1.8) continue; n++; A.hurt(q, p, { dmg: s.dmg * p.might * (q.hp < q.max * 0.3 ? 2 : 1), knock: 3, big: true }, d > 0.05 ? [dx / d, dz / d] : [Math.sin(p.a), Math.cos(p.a)]); } if (n) A.mend(p.h.F, 0.7 * p.might); yield* p.play('wail', 0.5, 1, 0.4); },
  *stomp(p, m, s) { yield* p.reach(m, 1); p.turn(m); p.sound.trumpet(); yield* p.play('stomp', 0, BEAT.stomp, 0.55, 0.95); const x = p.x + Math.sin(p.a) * 0.7, z = p.z + Math.cos(p.a) * 0.7, V = p.V, hit = new Set(), { cam, P } = p.h; p.strike({ x, z, r: 3.2, dmg: s.dmg, knock: 5, up: 3, big: true, once: hit }); stun(hit, 1.4); p.ring(3.3); V.crack(x, p.y, z, 1.8, p.aura, 1.1); V.burst(x, p.y + 0.2, z, p.aura, 12, 5); p.dust(18); p.sound.boom(0.7); if (Math.hypot(P.x - p.x, P.z - p.z) < 9) cam.shake = Math.max(cam.shake, 0.5); yield* p.play('stomp', BEAT.stomp, 1, 0.4); },
  *breath(p, m, s) {
    yield* p.reach(m, 2.6); { /* beside him, not behind him: a leap to where the flames are seen and nobody stands in front of them */ const P = p.h.P, a0 = Math.atan2(P.x - m.x, P.z - m.z), b0 = Math.atan2(p.x - m.x, p.z - m.z), l = m.size + 2.5; if (Math.hypot(P.x - m.x, P.z - m.z) < l + 2 && Math.abs(angDiff(a0, b0)) < 0.7) for (const q of angDiff(a0, b0) < 0 ? [-1.05, 1.05] : [1.05, -1.05]) { const x = m.x + Math.sin(a0 + q) * l, z = m.z + Math.cos(a0 + q) * l; if (p.free(x, z, m.y) && p.straight(x, z)) { p.sound.flap?.(); yield* p.arc(x, z, 0.34, 0.8); break; } } } if (!m.alive) return; p.turn(m); p.sound.charge(0.4); yield* p.play('breath', 0, 0.42, 0.46, 0.92); p.sound.roar(); const V = p.V, once = new Set(), ahead = HEAD.dragon[1] / PX * p.size * 1.25, up = p.high * 0.62; let n = 0;
    for (let t = 0; t < 0.95; t += p.dt) { p.pose('breath', 0.5 + 0.12 * Math.sin(t * 15)); if (m.alive) p.a += angDiff(p.a, Math.atan2(m.x - p.x, m.z - p.z)) * (1 - Math.exp(-5 * p.dt)); for (let k = p.dt * 90; k > R(); k--) { const a = p.a + (R() - 0.5) * 1.0, sn = Math.sin(a), c = Math.cos(a), v = 9.5 * (0.75 + R() * 0.4); crumb(V, p.x + Math.sin(p.a) * ahead, p.y + up, p.z + Math.cos(p.a) * ahead, AURA.fire, [sn, 0, c], { vx: sn * v, vz: c * v, vy: -up * 1.7, life: 0.34 + R() * 0.16 }); }
      if (n < 4 && t > 0.1 + n * 0.2) { n++; once.clear(); p.strike({ r: 5.4, half: 0.56, h: p.a, dmg: s.dmg / 4, knock: 2, soft: true, big: n === 4, au: AURA.fire, once, tall: 3 }); p.sound.hit(0.4); } yield; }
    yield* p.play('breath', 0.68, 1, 0.3); },
  /** not a fight: under his feet for a moment, so that he can jump once more */
  *cushion(p) { const P = p.h.P; p.x = P.x; p.z = P.z; p.y = P.y - 0.42; p.solve = 0; p.sq = 0.6; p.fr = 10; for (let t = 0; t < 0.12; t += p.dt) yield; yield* p.arc(p.x, p.z, 0.5, 0, false, p.ground(p.x, p.z)); },
  *root(p) { yield* p.play(p.A.paw ? 'paw' : p.A.snap ? 'snap' : 'idle', 0, 1, 0.5); p.dust(8); },
  *stand(p, m) { const P = p.h.P, a = Math.atan2(m.x - P.x, m.z - P.z), x = P.x + Math.sin(a) * 1.1, z = P.z + Math.cos(a) * 1.1; if (p.free(x, z, P.y)) yield* p.arc(x, z, 0.16, 0.2); p.turn(m); yield* p.play('hurt', 0, 1, 0.34, 0.9); },
  *shell(p, m, s, r) { const F = p.h.F; p.turn(m || p.h.P); const n = p.A.guard ? 'guard' : p.shout(); yield* p.play(n, 0, 0.6, 0.34, 0.9); p.ring(1.4, p.aura, F.P); p.sound.chime(0); if (!F.shield) F.guard(...shield(r)); yield* p.play(n, 0.6, 1, 0.42, 0.95); },
};
/** from how near, and how much higher or lower than the companion */
const NEAR = { leap: [9, 2], bite: [9, 1.3], rush: [9, 1], nova: [9, 1.3], spit: [9, 3], fan: [8, 2], rain: [9, 3] };

/** the ones that were hit see stars; bosses never, giants half as long */
const stun = (L, t, say) => { for (const q of L) if (q.alive && !q.boss && !q.K.mild) q.daze(q.mini ? t / 3 : q.heavy ? t / 2 : t, say); };
const LINE = ['gore', 'gallop', 'phase', 'swell', 'stomp', 'storm', 'breath'];   // these need a free way to the foe, all others only have to see it

class Pal {
  constructor(o, rec) {
    const h = this.h = o.h, k = this.k = rec.k; Object.assign(this, { o, rec, K: KINDS[k], S: YOUNG[k] || (KINDS[k].scale || 1) * SIZE, A: h.meta[k].anims, V: h.vfx, sound: h.sound, aura: AURA[PETS[k].au], pale: AURA[PETS[k].au], master: h.F, bot: true, pet: true, soft: 0.5, cls: {}, gear: null, awake: 0, gauge: 0, sp: 0, lent: false });   // the first half of this is what arena.js asks of a fighter
    Object.assign(this, { x: h.P.x, y: h.P.y, z: h.P.z, a: h.P.heading, t: R() * 9, dt: 0, v: 0, phase: 0, side: R() < 0.5 ? 1 : -1, fr: 0, sq: 1, sqTo: 1, cds: [1.6, 3.2], gap: 1, act: null, way: null, wayT: 0, lost: 0, foe: null, mind: 4, trail: [], big: 1, bigTo: 1, solve: 1, away: false, still: false, tag: 0, news: 0 });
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
    const s = this.sprite, yaw = this.h.cam.yaw, k = this.size * this.big, w = k / Math.sqrt(this.sq), y = k * this.sq, all = [s, this.hat, this.charm]; for (const q of all) if (q) { q.visible = !this.away; q.u.uSolve.value = clamp(this.solve) * 0.98; } if (this.away) return;
    s.pos.set(this.x, this.y, this.z); s.u.uSquash.value.set(w, y); s.aura(this.aura, this.skill ? 0.4 : 0); s.show(this.fr, this.a, yaw);
    const H = this.hat; if (H) { const L = look(this.h, this.k), c = H.sits, cut = H.meta.cut; for (const d of [s.dir, s.sunDir]) { const i = (this.fr * 8 + d) * 6; if (cut[i] === undefined) { const [x, y] = seat(L, c, this.fr, d); [c.x + d * c.w, c.y, c.w, c.h, x + PAD, y + PAD].forEach((v, j) => cut[i + j] = v); } } H.pos.copy(s.pos); H.u.uSquash.value.set(w, y); H.dir = s.dir; H.sunDir = s.sunDir; H.show(this.fr, this.a, yaw); }
    const C = this.charm; if (C) { const a = this.t * 0.8, r = this.K.size * this.S + 0.34; C.pos.set(this.x + Math.sin(a) * r, this.y + this.K.tall * k * 1.1 + Math.sin(this.t * 2.1) * 0.05, this.z + Math.cos(a) * r); C.u.uSquash.value.set(k, k); C.show(Math.floor(this.t * (C.n.fps || 4)) % C.n.n, 0, yaw); } }

  /** its owner sits on it: there is no second one that walks beside them */
  get ridden() { const { mount, T } = this.h; return !!mount?.on && !!T && T.pet === T.mount; }
  /** he rides on water, where it cannot stand */
  get afloat() { return this.h.P.surface === 'water' && this.h.P.state === 'ground' && !this.flies && !this.swims; }
  /** the picture of a cry, for those that have one */
  shout(n = ACT[this.k]) { return this.A.roar ? 'roar' : n; }

  // ---- the ground under it
  get flies() { return this.K.fly || this.K.float; }
  /** the crab that has learned to come along into the water */
  get swims() { return this.k === 'crab' && !!powerOf(this.rec) && !realm()?.lava; }
  ground(x, z, y = this.y) { const g = this.h.floor(x, z, y + 0.9); return this.flies ? Math.max(g, waterAt(x, z)) : this.swims ? Math.max(g, waterAt(x, z) - 0.35) : g; }
  wet(x, z, g) { return !this.flies && !this.swims && waterAt(x, z) - g > (realm()?.lava ? 0.05 : 0.6); }
  /** may it stand there, coming from height y */
  free(x, z, y = this.y) { const g = this.ground(x, z, y); return Math.abs(g - y) < 1.1 && !this.wet(x, z, g) && !near(x, z).some(c => { if (c.thin || g > c.top - 0.3 || g + 1 < c.base) return false; const dx = x - c.x, dz = z - c.z; return c.box ? Math.abs(dx * c.ux + dz * c.uz) < c.hx + 0.25 && Math.abs(-dx * c.uz + dz * c.ux) < c.hz + 0.25 : Math.hypot(dx, dz) < c.r + 0.25; }); }
  /** one step; false = a wall, a cliff or deep water is there */
  slip(dx, dz) { const x = this.x + dx, z = this.z + dz; if (!this.free(x, z) && this.free(this.x, this.z)) return false; const g = this.ground(x, z); if (Math.abs(g - this.y) > 1.1 || this.wet(x, z, g)) return false; this.x = x; this.z = z; this.y = lerp(this.y, g, 1 - Math.exp(-18 * Math.max(this.dt, 0.001))); return true; }
  straight(x, z, x0 = this.x, z0 = this.z) { const n = this.h.land?.nav, deep = (x, z) => waterAt(x, z) - heightAt(x, z) > 0.6; if (!this.flies) { if (!n || n.clear(x0, z0, x, z, this.y)) return true; if (!this.swims || !(deep(x0, z0) || deep(x, z))) return false; } const l = Math.hypot(x - x0, z - z0); let y = this.y; for (let i = 1; i <= Math.ceil(l); i++) { const u = i / Math.ceil(l), g = Math.max(heightAt(lerp(x0, x, u), lerp(z0, z, u)), waterAt(lerp(x0, x, u), lerp(z0, z, u))); if (g > y + 0.9) return false; y = g; } return true; }

  // ---- how it moves
  turn(q) { this.a = Math.atan2(q.x - this.x, q.z - this.z); }
  /** its own legs, for v metres of way */
  run(v) {
    const A = this.A, sp = v / Math.max(this.dt, 0.001); if (this.k === 'slime') { this.fr = 4 + Math.floor(this.phase * 6) % 6; this.phase = (this.phase + this.dt * 2.2) % 1; return; } if (A.fly && sp > 5.5 && powerOf(this.rec)) { /* too fast for its legs */ this.fr = A.fly.start + Math.floor(this.t * A.fly.fps) % A.fly.frames; return; } const n = A.run && sp > 3.4 ? 'run' : A.walk ? 'walk' : 'idle', K = this.K;
    if (n === 'idle') return this.idle(); this.phase = (this.phase + Math.min(v / ((n === 'run' ? K.lope || K.stride * 1.5 : K.stride) * this.size), this.dt * (K.lope ? 3.2 : 2.7))) % 1; this.fr = A[n].start + Math.floor(this.phase * A[n].frames); }
  idle() { this.fr = calm(this.A, this.t); }
  pose(n, u) { const q = this.A[n]; if (q) this.fr = q.start + Math.min(q.frames - 1, Math.floor(u * q.frames)); else this.idle(); }
  *play(n, a, b, secs, sq = 1) { this.sqTo = sq; for (let t = 0; t < secs; t += this.dt) { this.pose(n, lerp(a, b, t / secs)); yield; } this.sqTo = 1; }
  *crouch(secs, sq) { this.sqTo = sq; for (let t = 0; t < secs; t += this.dt) { if (this.k === 'slime') this.fr = sq < 0.74 ? 10 : 3; else this.idle(); yield; } this.sqTo = 1; }
  /** through the air to x, z; bits = leaves a trail */
  *arc(x, z, secs, up, bits, y1 = this.ground(x, z, Math.max(this.y, this.h.P.y))) { const { x: x0, y: y0, z: z0 } = this; if (Math.hypot(x - x0, z - z0) > 0.2) this.a = Math.atan2(x - x0, z - z0); this.sq = 1.12; for (let t = 0, b = 0; t < secs; t += this.dt) { const u = t / secs; this.x = lerp(x0, x, u); this.z = lerp(z0, z, u); this.y = lerp(y0, y1, u) + up * 4 * u * (1 - u); if (this.k === 'slime') this.fr = 4 + Math.min(5, Math.floor(u * 6)); else if (this.A.fly) this.pose('fly', (0.12 + u) % 1); else if (this.A.run) this.pose('run', u * 0.6); else if (this.A.walk) this.pose('walk', u * 0.5); else this.idle(); if (bits && (b += this.dt) > 0.05) { b = 0; this.bit(0, 0.25, 0); } yield; } this.x = x; this.z = z; this.y = y1; this.sq = 0.8; this.dust(3); }
  *hops(n) { for (let i = 0; i < n; i++) { yield* this.crouch(0.09, 0.82); yield* this.arc(this.x, this.z, 0.32, 0.38); } }
  /** glad: up to him at a run, and two hops */
  *dashTo() { const P = this.h.P; for (let t = 0; t < 1.2; t += this.dt) { const l = Math.hypot(P.x - this.x, P.z - this.z); if (l < 1.3 + this.K.size * this.S) break; this.turn(P); const v = 5.5 * this.dt; if (!this.slip(Math.sin(this.a) * v, Math.cos(this.a) * v)) break; this.run(v); yield; } yield* this.hops(2); }
  /** up to a foe on its own feet */
  *reach(m, gap) { for (let t = 0; t < 1 && m.alive; t += this.dt) { const l = Math.hypot(m.x - this.x, m.z - this.z), far = l - m.size - gap; if (far < 0.04) return; this.turn(m); const v = Math.min(far, 9.5 * this.dt); if (!this.slip(Math.sin(this.a) * v, Math.cos(this.a) * v)) return; this.run(v); yield; } }
  /** the near edge of a foe, or itself when there is no room */
  beside(m, gap) { const a = Math.atan2(this.x - m.x, this.z - m.z), x = m.x + Math.sin(a) * (m.size + gap), z = m.z + Math.cos(a) * (m.size + gap); return this.free(x, z, m.y) ? [x, z] : [this.x, this.z]; }

  /** straight ahead through everything, for so many metres; o = what it does to those in the way */
  *charge(far, v0, o) { const a = this.a; this.sound.dash(); for (let l = 0, b = 0; l < far;) { const v = v0 * this.dt; if (!this.dt) { yield; continue; } if (!this.slip(Math.sin(a) * v, Math.cos(a) * v)) break; l += v; if ((b += v) > 0.4) { b = 0; this.bit(-Math.sin(a) * 0.3, 0.2, -Math.cos(a) * 0.3); this.dust(2); } this.strike(o); this.run(v); yield; } }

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
  spot() { const P = this.h.P, f = this.foe, b = f ? Math.atan2(f.x - P.x, f.z - P.z) : P.heading, r = (P.sit && bondLv(this.rec) > 2 ? 0.55 : 1.05) + this.K.size * this.S; /* a friend lies down close by */ for (const s of [this.side, -this.side]) for (const a of f ? [1.8, 2.4] : [2.3, 1.8, 2.8]) { const x = P.x + Math.sin(b + a * s) * r, z = P.z + Math.cos(b + a * s) * r; if (this.free(x, z, P.y) && this.straight(x, z, P.x, P.z)) { this.side = s; return { x, z }; } } return { x: P.x - Math.sin(P.heading) * 0.8, z: P.z - Math.cos(P.heading) * 0.8, poor: true }; }
  /** the way there: straight on, or where he has walked himself */
  route(q) { if (Math.hypot(q.x - this.x, q.z - this.z) < 0.6 || this.straight(q.x, q.z)) return q; for (let i = this.trail.length; i--;) { const c = this.trail[i]; if (!this.straight(c.x, c.z)) continue; /* at the last one it can see and still no way on: it has to jump */ return Math.hypot(c.x - this.x, c.z - this.z) > 0.6 ? c : null; } return null; }
  /** it turns up beside him */
  come(still) { const P = this.h.P, q = this.spot(), ok = !q.poor || this.free(q.x, q.z, P.y); this.x = ok ? q.x : P.x; this.z = ok ? q.z : P.z; this.y = this.ground(this.x, this.z, P.y); this.a = P.heading; this.away = false; this.solve = 1; this.way = this.act = this.foe = null; this.skill = ''; this.lost = this.v = this.tag = 0; this.trail.length = 0; if (still) this.solve = 0; else this.puff(); this.still = false; }
  go() { this.puff(); this.away = true; this.act = null; this.skill = ''; }
  stay() { const P = this.h.P, q = this.foe || P, d = Math.hypot(q.x - this.x, q.z - this.z); this.v = 0; if (this.look > 0) this.look -= this.dt; else if (d > 0.5) this.a += angDiff(this.a, Math.atan2(q.x - this.x, q.z - this.z)) * (1 - Math.exp(-6 * this.dt)); this.y = lerp(this.y, this.ground(this.x, this.z), 1 - Math.exp(-14 * this.dt)); this.idle(); this.phase = 0;
    if (this.foe || (this.mind -= this.dt) > 0) return; this.mind = 5 + R() * 8; const r = R(); if (r < 0.4) this.act = this.hops(r < 0.2 ? 2 : 1); else if (r < 0.85) { this.look = 1.2 + R() * 1.6; this.a += (R() - 0.5) * 3; } else this.o.heart(this); }
  follow() {
    const P = this.h.P, dt = this.dt, d = Math.hypot(P.x - this.x, P.z - this.z), dy = P.y - this.y, on = (P.state === 'ground' && !this.afloat) || ((this.flies || this.swims) && P.state === 'swim'), last = this.trail[this.trail.length - 1];
    if (on && (!last || Math.hypot(P.x - last.x, P.z - last.z) > 0.8)) { this.trail.push({ x: P.x, z: P.z }); if (this.trail.length > 30) this.trail.shift(); }
    if (d > WAY || Math.abs(dy) > (on ? HIGH : WAY)) return on ? (this.puff(), this.come()) : P.state === 'air' && d < WAY * 1.4 && Math.abs(dy) < WAY ? this.stay() : this.go(); if (!on && P.state !== 'air') { this.way = null; return this.stay(); }   // he climbs or swims: it waits at the foot
    const loose = this.foe ? 2.6 : 2.4, front = !!this.h.stall?.grab && (this.x - P.x) * Math.sin(P.heading) + (this.z - P.z) * Math.cos(P.heading) > 0.2; /* nobody stands on the goods */ if (!this.way && (d > loose || d < 0.62 || front)) { this.way = this.spot(); this.wayT = 0; this.lost = 0; } if (!this.way) return this.stay();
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
    this.foe = this.pick(); if ((this.gap -= this.dt) > 0) return false; const sk = PETS[this.k].sk, r = this.rec.sk, C = clock(this.rec), z = zeal(this.rec);
    if (r[FINAL] && C.great <= 0 && this.urge()) { const G = GREAT[this.k]; C.great = greatWait(this.rec) * (0.94 + R() * 0.12); if (rides(this.k)) this.h.mount.spent(this.rec); this.gap = 1; this.might = greatMight(r[FINAL]) * z; this.way = null; this.skill = G.name; this.proud = true; this.act = MOVES[G.move](this, this.foe, G, r[FINAL]); return true; }
    for (const i of [1, 0]) { const s = sk[i]; if (!r[i] || this.cds[i] > 0 || !this.fits(s)) continue; this.cds[i] = s.cd * this.quick * (0.94 + R() * 0.12); this.gap = 0.7 + R() * 0.4; this.might = petMight(r[i]) * z; this.way = null; this.skill = s.name; this.proud = false; this.act = MOVES[s.move](this, this.foe, s, r[i]); return true; } return false; }

  /** is this the moment for its great move: a giant, a crowd, an owner in need, or simply nothing better for a while. Never at one that is to be caught */
  urge() {
    const { F, P, arena, brain } = this.h, m = this.foe, G = GREAT[this.k]; if (!m || m.K.rare || m.tired || !P.hearts) return false; const d = Math.hypot(m.x - this.x, m.z - this.z) - m.size; if (d > G.far || Math.abs(m.y - this.y) > G.high || (G.move === 'fort' && F.shield > 1) || (G.move === 'howl' && F.cry > 2)) return false;
    if (!m.heavy && P.hearts > P.max * 0.6 && clock(this.rec).great > -7 && arena.mobs.filter(q => q.alive && !q.under && (q.target || q.seen > 0) && Math.hypot(q.x - m.x, q.z - m.z) < 4).length < 2) return false; const u = 1 - (m.size + 0.3) / (d + m.size + 0.01); return LINE.includes(G.move) ? d < 0.8 || this.straight(lerp(this.x, m.x, u), lerp(this.z, m.z, u)) : brain.sight(this, m); }
  /** a scene of its own, if it has nothing else to do */
  play1(n, ...a) { if (this.away || (this.act && (n !== 'cushion' || this.skill /* what it does for us goes on: only play gives way to a cushion */))) return; this.way = null; this.skill = ''; this.bigTo = 1; this.act = n === 'hops' ? this.hops(...a) : MOVES[n](this, ...a); }

  step(dt) {
    const P = this.h.P; this.dt = dt; this.t += dt; for (let i = 0; i < 2; i++) this.cds[i] -= dt; if (this.ridden) { this.away = this.still = true; this.act = this.foe = null; this.skill = ''; return; } if (this.away) { if ((P.state === 'ground' || (P.state === 'swim' && this.swims)) && P.hearts > 0 && !this.afloat) this.come(this.still); return; } this.solve = Math.max(0, this.solve - dt * 3.4); this.news -= dt;
    if (this.act && Math.hypot(P.x - this.x, P.z - this.z) > WAY * 1.3) { this.act = null; this.skill = ''; }
    if (this.act) { if (this.act.next().done) { this.act = null; this.skill = ''; this.wayT = 0; } } else { this.hop = this.k === 'slime' && this.way ? this.hop : 0; if (P.hearts > 0 && this.help()) this.act.next(); else this.follow(); } if (!this.way && !this.act && this.hop) this.hop = 0;
    if (this.act) this.sq = damp(this.sq, this.sqTo, 22, dt); else { this.sq = damp(this.sq, 1, 14, dt); this.bigTo = 1; } this.big = damp(this.big, this.bigTo, 10, dt); }
}

const HEART = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
export const heart = (g, x, y, s, css) => { for (const [d, c] of [[1, 'rgba(8,14,11,.8)'], [0, css]]) { g.fillStyle = c; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (HEART[j][i] === 'x') g.fillRect(Math.round(x + (i - 2.5) * s) - d, y + j * s - d, s + d * 2, s + d * 2); } };

export class Pets {
  constructor(h) { this.h = h; h.arena.pets = this; this.pal = this.want = null; this.on = false; this.love = []; this.last = new WeakMap(); this.gust = this.shore = this.dry = this.t = this.miles = 0; this.wet = false; /* how each of them was at the last look, and what they bring and must still be seen */ this.seen = new WeakMap(); this.gifts = []; }
  /** the one that is out there now: { k, x, y, z, lv, name }, or null */
  get now() { return this.pal && !this.pal.away ? this.pal : null; }
  enter() { this.on = true; this.at = null; this.dry = 0; if (!this.ears && this.h.link) { this.ears = this.h.link; this.ears.listen('pet', e => this.happened([e])); } this.aid(); this.refresh(); }
  begin() { this.on = true; this.gust = this.dry = 0; this.gifts.length = 0; if (this.h.link && this.ears !== this.h.link) { this.ears = this.h.link; this.ears.listen('pet', e => this.happened([e])); } this.aid(); this.refresh(); this.greet(); this.learn = undefined; this.sign(); }
  leave() { this.on = false; this.want = null; this.love.length = 0; this.gust = this.h.P.boost = 0; this.drop(); this.aid(); }
  drop() { this.pal?.remove(); this.pal = null; }
  /** another one walks along, or it wears something else */
  refresh() {
    const h = this.h, T = h.T, rec = this.on && T ? T.pets?.[T.pet] : null; this.aid(); if (!rec) { this.want = null; if (this.pal && this.on) this.pal.puff(); return this.drop(); } if (this.pal?.rec === rec) return void this.pal.dress(); this.want = rec;
    return Promise.all([h.need(rec.k), h.need(GEAR).catch(() => { })]).then(() => { if (this.want !== rec || !this.on || this.pal?.rec === rec) return; if (this.pal && !this.pal.away) this.pal.puff(); this.drop(); this.pal = new Pal(this, rec); if (h.playing) this.greet(); }).catch(() => { setTimeout(() => { if (this.want === rec) this.refresh(); }, 4000); }); }
  /** glad to see you */
  greet() { const p = this.pal; if (!p || p.away || p.act) return; p.turn(this.h.P); p.act = p.hops(2); if (bondLv(p.rec) > 1) { /* it knows you: it runs up to you first */ const a = R() * TAU, x = this.h.P.x + Math.sin(a) * 3.4, z = this.h.P.z + Math.cos(a) * 3.4; if (p.free(x, z, this.h.P.y) && p.straight(x, z, this.h.P.x, this.h.P.z)) { p.x = x; p.z = z; p.y = p.ground(x, z, this.h.P.y); p.turn(this.h.P); p.act = p.dashTo(); } } for (let i = 0; i < 3; i++) this.heart(p, i * 0.22); }
  heart(p, wait = 0) { this.love.push({ p, t: -wait, dx: (R() - 0.5) * 26 }); }
  update(g, dt) {
    this.tend(g); const p = this.pal; for (const q of this.love) q.t += dt; if (this.love.length) this.love = this.love.filter(q => q.t < 1.1 && q.p === p); if (!p) return; const V = this.h.vfx; V.gain = 0.5; V.ctx = null; V.who = this.h.F; p.step(g); V.gain = 1; V.ctx = V.who = null; p.paint(); }

  // ---- its power, as long as the two are together. The one he rides has other gifts (mount.js)
  /** the one that is with him, on the screen or not */
  get rec() { const T = this.h.T; return this.on && T ? T.pets[T.pet] || null : null; }
  /** the numbers of its power if it is a k and walks along, else null */
  foot(k) { const p = this.rec, { mount, T, P } = this.h; return p && p.k === k && P.hearts && !(mount?.on && T.pet === T.mount) ? powerOf(p) : null; }
  /** what it lends to his body */
  aid() { const { P, T } = this.h, p = T ? T.pets[T.pet] : null, v = p && powerOf(p) || {}, k = p?.k; P.leap = v.leap || 1; P.land = v.land || SAFE; P.fins = v.fins || 0; P.ease = v.ease || 0; P.spring = k === 'slime' && v.up ? v : null; const gem = this.h.soul, ghost = k === 'ghost' && v.hp; P.rescue = ghost || gem?.has('phoenix') ? () => (ghost && this.save()) || !!gem?.reborn() : null; }
  /** a word about what it has just done, but not every time */
  say(p, text, css, every = 6) { const C = clock(p); if (C.told > 0) return; C.told = every; const { P, overlay } = this.h, q = this.now, at = q?.rec === p ? q : P; overlay.text(at.x, at.y + (at === P ? 2.3 : q.high + 0.35), at.z, text, css || AURA[PETS[p.k].au].css, 0.85); }
  /** at the last moment: true = he lives */
  save() {
    const h = this.h, { T, P, vfx: V } = h, v = this.foot('ghost'), p = this.rec, au = AURA[PETS.ghost.au]; if (!v || T.spared > 0 || !h.act('petSpare')) return false; P.hearts = P.max * v.hp; P.regen = 0; P.safe = Math.max(P.safe, 2.5); h.soul?.saved(); this.now?.puff(); V.beam(P.x, P.y, P.z, 0.7, 3.4, au, 0.8); V.ring(P.x, P.y, P.z, 2.2, au, 0.6); V.motes(P.x, P.y, P.z, 0.7, au, 22, 3); h.sound.wail(); h.sound.aura(1); h.overlay.text(P.x, P.y + 2.4, P.z, `${p.name}ดึงวิญญาณกลับมา`, au.css, 1.1); h.hud.hint(`${p.name}ช่วยชีวิตไว้ ช่วยได้อีกครั้งในอีก ${Math.ceil(v.wait / 60)} นาที`, 5); h.note(); return true; }
  /** how near one must come to be noticed */
  get veil() { const v = this.foot('mare'); return v ? (1 + v.veil) / 2 : 1; }
  /** the first blow at somebody who has not seen him yet */
  first(m) { const v = this.foot('mare'); if (!v?.first || m.target || m.seen > 0 || m.hp < m.max) return 1; this.say(this.rec, 'ลอบโจมตี', null, 1); return 1 + v.first; }
  /** fire on his weapon: the next blow bursts */
  kindle(m) {
    const v = this.foot('salamander'); if (!v) return; const C = clock(this.rec); if (C.power > 0) return; C.power = v.wait; const { arena: A, F, vfx: V, sound } = this.h, au = AURA.fire, ctx = V.ctx, y = m.y + m.tall; V.ctx = null; A.strike(F, { x: m.x, y: m.y, z: m.z, r: 1.5, dmg: v.dmg, dot: true, soft: true, knock: 0, au }); V.ctx = ctx; V.star(m.x, y, m.z, 1.1, au, 0.2, 1); V.burst(m.x, y, m.z, au, 12, 5); V.ring(m.x, m.y, m.z, 1.5, au, 0.35, 0.8); sound.hit(0.8);
    for (const q of A.mobs) if (q.alive && Math.hypot(q.x - m.x, q.z - m.z) < 1.5 + q.size && Math.abs(q.y - m.y) < 2) { q.burn = Math.max(q.burn || 0, 1.6); q.burnBy = F; q.burnAu = au; } }
  /** a blow that it takes instead of him */
  block(m) { const v = this.foot('elephant'), q = this.now, { P, vfx: V, sound } = this.h; if (!v || !q || !m || Math.hypot(q.x - P.x, q.z - P.z) > 8) return false; const C = clock(this.rec); if (C.power > 0) return false; C.power = v.block; C.told = 0; q.play1('stand', m); V.star(P.x, P.y + 0.8, P.z, 1.1, q.aura, 0.2); sound.ward(); this.say(this.rec, `${q.name}รับแทน`, null, 1); return true; }
  /** somebody has hit him */
  struck(m) {
    if (!m?.alive) return; this.thorns(m); if (Math.hypot(m.x - this.h.P.x, m.z - this.h.P.z) - m.size < 5) this.chill(m); }
  /** somebody has struck at him, whether it hurt or went past: the thorns answer him and whoever stands close to him */
  thorns(m) {
    const v = this.foot('cactus'); if (!v || !m?.alive) return; const { arena: A, F, P, vfx: V } = this.h, C = clock(this.rec), au = AURA[PETS.cactus.au]; if (C.power > 0 || Math.hypot(m.x - P.x, m.z - P.z) - m.size > 4) return; C.power = v.wait;
    m.later(0.05, () => { V.ring(m.x, m.y, m.z, m.size + 1.2, au, 0.3, 0.7); for (const q of A.mobs.slice()) { if (!q.alive || q.under || Math.hypot(q.x - m.x, q.z - m.z) > 1.5 + q.size || Math.abs(q.y - m.y) > 1.8) continue; const dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz) || 1; V.star(q.x, q.y + q.tall, q.z, 0.9, au, 0.16, 1); V.burst(q.x, q.y + q.tall, q.z, au, 9, 4); A.hurt(q, F, { dmg: q === m ? v.dmg : v.dmg / 3, dot: true, knock: 0, au }, [dx / l, dz / l]); } }); this.say(this.rec, 'หนามสวนกลับ'); }
  /** its hat keeps bad ground from him */
  eased() { const v = this.foot('shroom'), P = this.h.P; if (!v) return; this.h.vfx.motes(P.x, P.y, P.z, 0.5, AURA[PETS.shroom.au], 5, 1.4); this.say(this.rec, `${this.rec.name}กันพิษให้`, null, 4); }
  /** its cold keeps somebody off him */
  chill(m) { const v = this.foot('frost'); if (!v) return; const C = clock(this.rec), V = this.h.vfx, au = AURA.frost; if (C.power > 0) return; C.power = v.wait; m.chill = Math.max(m.chill || 0, m.great ? 1.2 : v.secs + 0.5); stun([m], v.secs, 'แช่แข็ง!'); V.ring(m.x, m.y, m.z, m.size + 0.9, au, 0.4, 0.9); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sprout(V, m.x + Math.sin(a) * (m.size + 0.3), m.z + Math.cos(a) * (m.size + 0.3), m.y, au, { life: 0.5 }); } this.h.sound.chime(2); }
  /** a second look into the pockets of whoever has just fallen: [[id, n]] */
  pockets(m, ease) { const d = this.foot('imp') ? pockets(this.h.T, m.kind, m.lv, Math.random, ease) : []; if (d.length) this.picked(m); return d; }
  picked(m) { if (!this.rec) return; this.h.overlay.text(m.x, m.y + m.tall * 2 + 0.7, m.z, `${this.rec.name}ล้วงเพิ่ม`, AURA.gold.css, 0.85); this.h.sound.orb(); }
  /** off its back: the second jump */
  spring() { const { P, vfx: V, sound } = this.h, q = this.now, au = AURA[PETS.slime.au]; sound.boing(); const g = V.gain; V.gain = 0.1; V.ring(P.x, P.y - 0.1, P.z, 1.1, au, 0.3, 6); V.gain = g; V.burst(P.x, P.y, P.z, au, 7, 3); q?.play1('cushion'); }
  /** he came down from high up and it did not hurt */
  caught(fell) { const { P } = this.h, p = this.rec; if (!p || P.ride || fell <= SAFE || fell > P.land) return; this.now?.play1('hops', 1); this.say(p, p.k === 'dragon' ? `${p.name}กางปีกรับไว้` : p.k === 'slime' ? `${p.name}รองรับไว้` : 'ลงนุ่มเหมือนหมาป่า', null, 3); }
  /** what came of the time and of the way they went (live1 in acts_pets.js, here or on the server). It is in the bag already: this only shows it */
  happened(L) {
    const h = this.h, T = h.T; if (!T) return; for (const e of L) { if (e.do === 'told') { if (e.ev.do === 'ride') this.miles += e.ev.n; h.show(e.ev, e.L); continue; } const p = T.pets[e.i], I = ITEMS[e.id]; if (!p || !I) continue; const q = this.now?.rec === p ? this.now : null; h.note();
      if (e.do === 'ate') { clock(p).told = 0; this.say(p, `${p.name}กิน${I.name}`, '#b9f29a', 2); if (q) this.heart(q, 0.3); } else if (e.do === 'dug') this.dug(p, q, e.id); else this.gifts.push({ p, id: e.id, t: 0 }); } if (this.miles > 80) { this.miles = 0; h.note(); } this.look(); }
  got(id) { const { P, overlay, sound } = this.h; sound.orb(); overlay.got(P, ITEMS[id].name, 1, '#ffe7b0'); }
  dug(p, q, id) { const h = this.h, { P } = h; if (q) q.play1('root'); if (P.state === 'swim') h.fx.splash(P.x, P.level, P.z, 12, 1); else h.fx.dust((q || P).x, (q || P).y, (q || P).z, 14, 1.6); h.sound.hoof(0.6, P.state === 'swim' ? 'water' : 'grass'); this.got(id); h.hud.hint(`${p.name}${p.k === 'crab' ? 'งม' : 'ขุด'}เจอ${ITEMS[id].name}`, 3, 'find-' + p.k); }
  /** a present is handed over in a quiet moment, or at least told of after a while */
  give(g) { const e = this.gifts[0], q = this.now?.rec === e.p ? this.now : null; if (!q && (e.t += g) < 20) return; this.gifts.shift(); clock(e.p).told = 0; if (q) { q.play1('hops', 2); this.heart(q); this.heart(q, 0.3); } this.say(e.p, `คาบ${ITEMS[e.id].name}มาฝาก`, '#ffe2a0', 3); this.got(e.id); }

  // ---- living together
  /** something about it has changed: what it lends, how it looks, what can be learned */
  renew(p) { const h = this.h; h.outfit(); if (this.pal?.rec === p) this.pal.dress(); h.mount.tune(); this.sign(); }
  /** whoever has learned something since the last look, has come closer, is hungry or full again: whatever did it (a stroke, a victory, the server), it shows here */
  look() {
    const h = this.h, T = h.T; if (!T) return; for (const p of T.pets) { const a = this.seen.get(p), b = bondLv(p), m = mood(p), with1 = p === this.rec || p === steedOf(T); this.seen.set(p, { k: p.k, name: p.name, lv: p.lv, b, m }); if (!a || a.k !== p.k || !h.playing || (b < a.b || p.lv < a.lv) /* another one stands in its place now */) continue;
      if (p.lv > a.lv) this.grown(p); if (b > a.b) this.nearer(p, b); else if (m !== a.m) this.renew(p); if (m < a.m && !m && with1) h.hud.hint(`${p.name}หิวแล้ว พลังจะอ่อนลง และออกไปด้วยกันก็ไม่ผูกพันเพิ่ม ${h.key('O', 'แตะปุ่มคู่หู')} แล้วให้อาหาร`, 6); } }
  /** the server has changed something */
  synced(C) { const T = this.h.T; if (!T) return; if (C.has('pets')) { for (const p of T.pets) { const c = clock(p), n = p.pat || 0; if (Math.abs(c.pat - n) > 3) c.pat = n; } this.look(); } if (C.has('pet') || C.has('pets')) this.refresh(); }
  /** a step closer */
  nearer(p, up) { const h = this.h, q = this.now?.rec === p ? this.now : null; if (q) { for (let i = 0; i < 5; i++) this.heart(q, i * 0.16); q.play1('hops', 2); } h.sound.chest(); this.renew(p); /* first: this one says it all */ h.hud.hint(`${p.name}ผูกพันถึงขั้น “${BONDED[up - 1]}” แล้ว ได้ 2 แต้มสกิล${up === 3 ? ' หิวแล้วหาของกินเองได้' : up === BRINGS ? ' บางทีจะคาบของมาฝาก' : ''}${canTeach(p) && h.key('O', '') ? ` ${h.key('O', '')} เพื่อฝึก` : ''}`, 7); h.note(); }
  /** a stroke: its hearts, and closer if the last one is long enough ago */
  stroke(p) { const r = (clock(p).pat > 0 ? null : this.h.act('petPat', this.h.T.pets.indexOf(p))) || { bond: 0, up: 0 }, q = this.now?.rec === p ? this.now : null; if (q) for (let i = 0; i < (r.bond ? 3 : 1); i++) this.heart(q, i * 0.18); this.look(); return r; }
  /** it has learned with him */
  grown(p) { const h = this.h, q = this.now?.rec === p ? this.now : null, at = q || h.P; h.vfx.ring(at.x, at.y, at.z, 1.5, AURA.gold, 0.6, 0.9); h.vfx.motes(at.x, at.y, at.z, 0.5, AURA.gold, 10, 2); if (q) { q.news = 2; this.heart(q); } else h.overlay.text(at.x, at.y + 2.5, at.z, `${p.name} เลเวล ${p.lv}`, '#ffe2a0', 0.95); h.sound.chime(1); this.renew(p); }
  /** is there something new that one of the two could learn? The paw glows once for it. Hungry ones show, too */
  sign() {
    const h = this.h, T = h.T, b = document.getElementById('bPet'); if (!T || !b) return; const L = [T.pets[T.pet], steedOf(T)].filter((p, i, A) => p && A.indexOf(p) === i), can = L.filter(canTeach), n = can.reduce((a, p) => a + petPoints(p) * 8 + p.sk.filter((_, i) => !whyTeach(p, i)).length, 0), more = n > (this.learn || 0); this.learn = n; b.classList.toggle('hungry', L.some(p => !mood(p)));
    if (!more || !h.playing || document.getElementById('penWin')?.open) return; b.classList.add('new'); h.hud.hint(`${can[0].name}มีแต้มสกิล ${petPoints(can[0])} แต้ม ${h.key('O', 'แตะปุ่มคู่หู')} เพื่อฝึกให้มัน`, 5); }
  /** once, for whoever had companions before they had to be taught what makes them special */
  news() { const h = this.h, T = h.T, p = T.pets.find(q => q.k === 'dragon') || steedOf(T) || T.pets[T.pet] || T.pets[0], W = POWERS[p.k]; return `ของใหม่: พลังพิเศษของสัตว์ต้องฝึกเองแล้ว ${p.name}จะ${able(p.k)}${rides(p.k) ? 'อีกครั้ง' : ''}เมื่อฝึก “${W.name}” คู่หูเดิมได้แต้มเพิ่มให้แล้ว ${h.key('O', 'แตะปุ่มคู่หู')}`; }
  /** clocks, the way they go together, and what it does by itself. In a game of its own all of that is counted here, on a line the server does it and these clocks are only to look at */
  tend(g) {
    const h = this.h, { T, P, F, vfx: V } = h, p = this.rec; if (!T) { P.boost = 0; return; } for (const q of T.pets) { const C = clock(q); C.great -= g; C.act = Math.max(0, C.act - g); } this.gust = Math.max(0, this.gust - g);
    const fight = !!this.pal?.foe || F.calm < 3, tail = !fight && this.foot('steed')?.tail || 0; P.boost = tail + (this.gust > 0 ? 0.2 : 0); const at = this.at; this.at = [P.x, P.z]; const up = h.playing && !h.busy && P.hearts > 0, ride = h.mount.on, q = this.now, d = at ? Math.hypot(P.x - at[0], P.z - at[1]) : 9, near = d < 3 ? d : 0, land = P.state === 'ground';
    const calm = !fight && land && !document.querySelector('dialog[open]'); if (h.led) { for (const q of T.pets) { const C = clock(q); if (C.pat > 0) q.pat = Math.max(0, Math.ceil(C.pat -= g)); } if (T.spared > 0) T.spared = Math.max(0, T.spared - g); if (T.reborn > 0) T.reborn = Math.max(0, T.reborn - g); }
    else { const L = live1(h.world, g, { foot: !ride && land ? near : 0, swim: !ride && P.state === 'swim' && P.paddle > 0.1 ? near : 0, ride: ride ? near : 0, dig: ride && land ? near : 0, all: d < 4 ? d : 0, up, calm: calm && !!q }); if (L.length) this.happened(L); }
    if (up && this.gifts.length && calm) this.give(g); if (up && (this.t -= g) <= 0) { this.t = 0.2; this.look(); this.now5 = true; } else this.now5 = false; if (!p || !up) return; const C = clock(p); C.power -= g; C.told -= g;
    if (p.k === 'crab' && (this.shore -= g) < 0) { this.shore = 0.5; const wet = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([x, z]) => waterAt(P.x + x, P.z + z) > heightAt(P.x + x, P.z + z) + 0.1); if (wet !== this.wet || (this.dry -= 0.5) <= 0) { this.wet = wet; this.dry = 20; h.act('petShore', wet); } }
    if (this.foot('salamander') && C.power <= 0 && fight && R() < g * 7) V.motes(P.x + Math.sin(P.heading) * 0.3, P.y + 0.6, P.z + Math.cos(P.heading) * 0.3, 0.3, AURA.fire, 1, 1.3);   // embers on his weapon: it is ready
    if (!this.now5) return; if (C.power <= 0 && this.foot('frost')) { let b = null, bd = 1.5; for (const m of h.arena.mobs) { if (!m.alive || m.under || m.target !== F || m.stun > 0.3 || Math.abs(m.y - P.y) > 1.6) continue; const l = Math.hypot(m.x - P.x, m.z - P.z) - m.size; if (l < bd) { bd = l; b = m; } } if (b) this.chill(b); }
    if (P.sit && P.sitT > 4 && C.pat <= 0 && q && Math.hypot(q.x - P.x, q.z - P.z) < 3.5) this.stroke(p); }
  /** its name with a small heart, as long as that is in nobody's way, and hearts that rise */
  draw(o, cam) {
    const p = this.now, h = this.h, g = o.g, u = o.u; if (!p) return; const lv = bondLv(p.rec), starve = !mood(p.rec), proud = p.skill && p.proud; if (!h.playing) { p.dt = 1 / 60; p.t = h.time || p.t + 1 / 60; p.solve = 0; p.idle(); p.paint(); return; }
    const e = cam.matrixWorld.elements, l = p.high * p.big, q = o.at(cam, p.x + e[4] * l, p.y + e[5] * l, p.z + e[6] * l), me = o.at(cam, h.P.x, h.P.y - 0.26, h.P.z), top = o.at(cam, h.P.x, h.P.y + 1.9, h.P.z); if (!q || q[0] < -100 || q[0] > o.w + 100) return; g.font = `600 ${((proud ? 16.5 : 13) * u).toFixed(1)}px ${FONT}`; const up = p.news > 0 && !p.skill, say = p.skill || (up ? `${p.name} เลเวล ${p.lv}` : starve ? `${p.name} หิว` : p.name), w = g.measureText(say).width / 2 + 4, mine = 48 * u;
    const S = o.said, clash = (S && q[0] + w > S[0] && q[0] - w < S[1] && q[1] > S[2] - 4 * u && q[1] < S[3] + 26 * u) || (me && Math.abs(q[0] - me[0]) < w + mine && Math.abs(q[1] - me[1] - (h.P.ride?.full ? 23 : 19) * u) < 22 * u) || (top && Math.abs(q[0] - top[0]) < w + 11 * u && q[1] > top[1] - 4 * u && q[1] < top[1] + 58 * u && p.z < h.P.z); p.tag = damp(p.tag, clash || p.solve > 0.3 ? 0 : p.foe && !p.skill && !up ? 0.7 : 0.95, 9, 1 / 60);
    if (p.tag > 0.03) { o.dirty = true; g.globalAlpha = p.tag; g.textAlign = 'center'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,14,11,.8)'; g.fillStyle = p.skill ? p.aura.css : up ? '#ffe2a0' : starve ? '#ffb45a' : lv > 4 ? '#ffd457' : '#b9f29a'; const y = q[1] - 16 * u; g.strokeText(say, q[0], y); g.fillText(say, q[0], y); if (say === p.name || starve && !p.skill && !up) heart(g, Math.round(q[0]), Math.round(y + 9 * u), Math.max(2, Math.round(1.6 * u)), starve ? '#c9b8a0' : lv > 4 ? '#ffd457' : '#ff8fa8'); }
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
