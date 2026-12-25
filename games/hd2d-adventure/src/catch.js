// Winning a companion: the hero holds up an orb with something the creature cannot resist, a ring closes in on it again and again,
// and whoever throws at the right moment has the better chance. The rules (who, what it takes, how likely) are in pets.js.
//
// aim -> fly -> pull (into the orb) -> fall -> rock (up to three times) -> won | lost. While `held` the creature is out of the fight:
// it is not `alive` for the others, so nobody hits it, no fire burns it, and its camp fills up again later as if it had been slain.
import * as THREE from 'three';
import { Sprite } from './sprite.js';
import { AURA } from './vfx.js';
import { PETS, HITS, YARD, tame, lure, wild, chance, toss, whyThrow } from './pets.js';
import { clamp, lerp, damp, smooth, angDiff, TAU } from './util.js';
import { css } from './ui.js';

const REACH = 8, FRESH = '#a5ec7c', LEAD = 0.34, TRIES = 3, FAR = 2.3, NEAR = 0.42, BORROW = 12, FLY = 0.45, PULL = 0.46, ROCK = 0.55;
/** how far the ring may be from the mark for the third, second and first quality, as a share of the mark */
const CLOSE = [0.08, 0.175, 0.34];
/** seconds for one closing: a slime waits patiently, a ghost does not */
const beat = lv => clamp(1.3 - (lv - 1) * 0.0114, 0.72, 1.3);
/** how each body holds something up, and how it lets go: [move, how far into it, where the hand is then (up, to its left, ahead), throwing move, from where in it]. The last one is there for everybody */
const POSES = [['throw', 0.3, [1.5, 0.3, -0.05], 'throw', 0.5], ['fling', 0.2, [1.3, 0.42, 0.2], 'fling', 0.42], ['skyward', 0.3, [1.4, 0.4, 0.4], 'shoot', 0.4], ['raise', 0.95, [1.42, 0.46, 0.2], 'castA', 0.4], ['raise', 0.95, [1.42, 0.46, 0.2], 'slashC', 0.5], ['raise', 0.95, [1.42, 0.46, 0.2], 'land', 0.2], ['jump', 0.5, [1.4, 0.4, 0.2], 'land', 0.2]];
const LOST = ['ยังไม่ยอมเลย', 'เกือบได้แล้ว', 'อีกนิดเดียวเอง'];

// ---- the orb: a small ball drawn pixel by pixel, cream above, violet below, a golden band and a core that shines in the colour of
// the creature (magenta is the key for that, see sprite.js). 24 turns of it, then three pictures of it coming open
const TURNS = 24, CELL = 26, SIZE = 6.6, BASE = CELL / 2 + 7;
const SHELL = [[0xb9a98c, 0xf0e4c8, 0xfffcf0], [0x3b3580, 0x5d58c2, 0x9c9bf2], [0xb87722, 0xf2bb3e, 0xffe58c]];
let ball = null;
function orbArt() {
  if (ball) return ball; const n = TURNS + 3, c = document.createElement('canvas'); c.width = CELL * n; c.height = CELL; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), cut = [];
  for (let f = 0; f < n; f++) { const a = f < TURNS ? f / TURNS * TAU : 0, gap = f < TURNS ? 0 : [2, 4, 6][f - TURNS], cs = Math.cos(a), sn = Math.sin(a); for (let d = 0; d < 8; d++) cut.push(f * CELL, 0, CELL, CELL, 0, 0);
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const dx = x + 0.5 - CELL / 2, dy = y + 0.5 - CELL / 2, u = dx * cs + dy * sn, v0 = dy * cs - dx * sn, open = gap && v0 < 0 && v0 > -gap, v = gap && v0 < 0 ? v0 + gap : v0, r = Math.hypot(u, v), lit = -(dx * 0.6 + (dy + (v - v0)) * 0.8) / SIZE; let q = null;
      if (open) { if (Math.abs(u) < 5.4 - Math.abs(v0 + gap / 2) * 0.5) q = Math.abs(u) < 3 ? 0xffc8ff : 0xe070e0; }
      else if (r < SIZE) { const k = lit > 0.3 ? 2 : lit < -0.42 ? 0 : 1; q = r > SIZE - 1.05 ? 0x2c2338 : Math.hypot(u, v) < 1.5 ? 0xf0a0f0 : Math.hypot(u, v) < 2.7 ? SHELL[2][0] : Math.abs(v) < 1.05 ? SHELL[2][k] : SHELL[v < 0 ? 0 : 1][k]; }
      if (q !== null) im.data.set([q >> 16, q >> 8 & 255, q & 255, 255], (y * c.width + f * CELL + x) * 4); } }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return ball = { c, tex: t, meta: { fw: CELL, fh: CELL, base: BASE, anims: {}, cut } }; }
const HEART = ['0110110', '1121111', '1211111', '0111110', '0011100', '0001000'];

export class Catch {
  constructor(h) { this.h = h; this.g = null; this.ox = this.oz = 0; this.last = null; this.saidT = -9; this.keepT = -9; this.wish = null; this.tipT = 1; this.t = 0; css('snare-css', 'body.snare #tasks{opacity:0;pointer-events:none}body.snare #tasks *{pointer-events:none!important}'); /* the errands step aside while one is aiming */
    this.tap = e => { if (e.button === 0) this.press('atk'); }; /* on the way down: letting go comes too late for a ring */ this.esc = e => { if (e.code === 'Escape') this.press('use1'); }; }
  /** the keys belong to the throw, and nothing can hurt the hero meanwhile. Once the orb is on its way a step to the side is enough to be free again */
  get grab() { const G = this.g; return !!G && !G.free && G.ph !== 'won' && G.ph !== 'lost'; }
  get safe() { return this.grab; }
  enter() { this.last = this.wish = null; }
  leave() { const G = this.g; this.last = this.wish = null; this.ox = this.oz = 0; if (!G) return; if (G.res?.ok && !G.paid) this.settle(G); else if (G.held) this.free(G.m, G.camp); this.end(); }

  // ---- which one, and may it be done
  /** why it cannot be thrown at now, in words; '' = go ahead */
  why(m) { const { T, F } = this.h, name = PETS[m.kind].of; if (F.trial > F.level && m.lv > F.level + BORROW) return `กำลังยืมเลเวลอยู่ เลเวลจริงต้องถึง ${m.lv - BORROW} ก่อน จึงจะจับ${name}ได้`; if (T.pets.length >= YARD) return `คอกเต็มแล้ว (${YARD} ตัว) ปล่อยบางตัวในหน้าต่างคู่หูก่อน จึงจะจับเพิ่มได้`; return whyThrow(T, m.kind); }
  fits(m, r = REACH) { const P = this.h.P; return m.alive && !m.boss && !m.minion && !m.under && tame(m.kind) && Math.hypot(m.x - P.x, m.z - P.z) <= r && Math.abs(m.y - P.y) < 3.5; }
  /** the nearest one there is a lure for. The one that was offered a moment ago stays a little longer, so that the button does not jump between two */
  find() { const { T, P, arena } = this.h; let b = null, bd = 1e9; for (const m of arena.mobs) { if (!this.fits(m) || !T.bag[lure(m.kind)]) continue; const d = Math.hypot(m.x - P.x, m.z - P.z) - (m === this.last ? 1.4 : 0); if (d < bd) { bd = d; b = m; } } return b; }
  use() {
    const { T, P, F } = this.h, G = this.g; if (!T || !P.hearts) return null;
    if (G) { if (G.ph !== 'aim') return null; const off = { d: -1, label: 'เก็บไว้ก่อน', css: '#c9d2cc', go: () => this.press('use1') }; return this.h.touch() ? off /* there any spot throws, and the picture is small */ : [{ d: -2, label: 'ปาเลย', css: FRESH, go: () => this.press('use0') }, off]; }
    if (P.state !== 'ground' || F.act?.name === 'ult') return this.t < this.keepT && this.last?.alive ? this.offer : null; /* a hop is no reason to take the button away */
    const m = this.find(); if (!m) { this.last = null; return null; } const d = Math.hypot(m.x - P.x, m.z - P.z); this.keepT = this.t + 0.9;
    if (m !== this.last || this.t > this.saidT) { /* the number follows the fight, but not with every scratch */ this.saidT = this.t + 0.9; this.sub = this.why(m) ? T.pets.length >= YARD ? 'คอกเต็ม' : 'เลเวลไม่ถึง' : `${Math.round(chance(T, m.kind, m.lv, m.hp / m.max) * 100)}%`; }
    this.last = m; return this.offer = { d, label: 'จับ' + PETS[m.kind].of, sub: this.sub, css: FRESH, go: () => this.go(m) }; }

  go(m) {
    const { P, F, hud, sound, busy } = this.h; if (this.g || busy || !P.hearts || !this.fits(m, REACH + 1.5)) return; const no = this.why(m); if (no) { sound.dry(); hud.hint(no, 5.5); return; }
    if (P.state !== 'ground' || F.act?.name === 'ult') { this.wish = { m, t: 1.6 }; return; } this.start(m); }
  start(m) {
    const { P, F, scene, pipe, brain, director, arena, hud, sound } = this.h, A = this.h.hero.meta.anims, pose = POSES.find(p => A[p[0]] && A[p[3]]), art = orbArt(), au = AURA[PETS[m.kind].au], orb = new Sprite(art.tex, art.meta, scene, pipe.dynScene);
    const camp = director.camps.find(c => c.live.includes(m)); this.g = { m, camp, pose, au, orb, ph: 'aim', t: 0, n: 0, per: beat(m.lv), r: FAR, q: 0, held: true, trail: [], spin: 0, k: 0, hp: 1 }; this.wish = null; orb.aura(au, 0.3);
    if (m.sk || m.free || m.shell) m.drop?.(); m.stopWarn(); m.alive = false; m.burn = 0; m.birth = m.flash = 0; m.kick = 1; m.vx = m.vz = 0; m.stun = 0; m.update = dt => this.hold(m, dt);
    brain.lure = null; P.vx = P.vz = 0; P.lunge.t = 0; const dx = P.x - m.x, dz = P.z - m.z; if (Math.hypot(dx, dz) < 1.9) { /* a step back, to have room for a throw */ const q = arena.perch(m.x, m.y, m.z, 2.3, Math.atan2(dx, dz)), l = q ? Math.hypot(q.x - P.x, q.z - P.z) : 9; if (l < 2 && l > 0.1) P.thrust((q.x - P.x) / l, (q.z - P.z) / l, l / 0.18, 0.18); } F.want = null; F.spin = F.lift = 0; this.arm(this.g, 1); document.body.classList.add('snare'); const v = document.getElementById('view'); v.addEventListener('pointerdown', this.tap); addEventListener('keydown', this.esc);
    sound.cloth(); sound.tone(440, 660, 0.16, 0.05, 'triangle'); hud.hint(this.h.touch() ? 'แตะตรงไหนก็ได้ ตอนวงนอกทับวงใน' : 'คลิก หรือกด J ตอนที่วงนอกหดมาทับวงใน กด K ถ้าเปลี่ยนใจ', 4, 'snare'); }

  // ---- the creature while it is held
  /** stands and stares at the lure. Takes the place of Mob.update */
  hold(m, dt) {
    const G = this.g; if (G?.m !== m || !G.held) { this.free(m); return; } const P = this.h.P, S = m.sprite, A = m.meta.anims, y = m.floor(m.x, m.z); m.t += dt;
    if (m.fly) m.y = damp(m.y, y, 7, dt); else if (m.y > y + 0.02) { m.vy = Math.min(0, m.vy) - 22 * dt; m.y = Math.max(y, m.y + m.vy * dt); } else { m.y = damp(m.y, y, 24, dt); m.vy = 0; } m.air = false;
    m.h += angDiff(m.h, Math.atan2(P.x - m.x, P.z - m.z)) * (1 - Math.exp(-9 * dt)); const u = G.k, s = m.scale * (1 - u * 0.9), sway = 1 + Math.sin(m.t * 5) * 0.025 * (1 - u); S.visible = u < 1; S.u.uSquash.value.set(s / sway, s * sway); S.u.uSolve.value = smooth(0.5, 1, u) * 0.7; const c = G.au.hot; S.u.uFlash.value.set(c[0] * 4, c[1] * 4, c[2] * 4, u > 0 ? Math.min(1, u * 3) * 0.9 : 0); S.aura(m.au, 0.2 + u);
    S.pos.set(lerp(m.x, G.orb.pos.x, u), lerp(m.y, G.y0 ?? m.y, u), lerp(m.z, G.orb.pos.z, u)); S.show(A.idle ? A.idle.start + Math.floor(m.t * (A.idle.fps || 7)) % A.idle.frames : Math.floor(m.t * 4) % 3, m.h, this.h.cam.yaw); }
  /** back into the fight. camp = where it belongs */
  free(m, camp) { delete m.update; m.alive = true; m.sprite.visible = true; m.sprite.u.uSolve.value = 0; m.cool = Math.max(m.cool, 0.6); if (camp && this.h.director.camps.includes(camp) && !camp.live.includes(m)) camp.live.push(m); }

  // ---- the hero
  /** keeps the arm up. Called like a standing skill, so that the weapon in the other hand does not flare up */
  arm(G, dt) { const { F, P } = this.h, [anim, at] = G.pose; if (F.act !== G.act || !G.act) { F.act = null; F.start('s3', anim, 1, 1, [], { hold: 0.1 }); G.act = F.act; } G.act.t = anim === 'raise' ? 0.28 * at * smooth(0, 0.22, G.t) : at * smooth(0, 0.18, G.t); P.heading += angDiff(P.heading, Math.atan2(G.m.x - P.x, G.m.z - P.z)) * (1 - Math.exp(-14 * dt)); F.want = null; }
  /** where the raised hand is, moved towards the eye, so that no hat and no staff hides the orb */
  hand(G) { const P = this.h.P, [up, side, out] = G.pose[2], h = P.heading, s = Math.sin(h), c = Math.cos(h), E = this.h.cam.cam.position, x = P.x + c * side + s * out, y = P.y + up + Math.sin(this.t * 4) * 0.025, z = P.z - s * side + c * out, k = 0.5 / Math.max(1, Math.hypot(E.x - x, E.y - y, E.z - z)); return [lerp(x, E.x, k), lerp(y, E.y, k), lerp(z, E.z, k)]; }

  // ---- what a key does
  quality(G) { const d = Math.abs(G.r - 1); return G.t < LEAD ? 0 : d <= CLOSE[0] ? 3 : d <= CLOSE[1] ? 2 : d <= CLOSE[2] ? 1 : 0; }
  press(a) { const G = this.g; if (!G) return; if (G.ph !== 'aim') { if (a === 'dash') G.free = true; return; } if (a === 'dash' || a === 'use1') this.quit('เก็บของล่อไว้แล้ว'); else if ((a === 'atk' || a === 'jump' || a === 'use0') && G.t > 0.26) this.cast(this.quality(G)); }
  /** nothing was thrown, nothing is lost */
  quit(say) { const G = this.g; if (!G) return; this.free(G.m, G.camp); if (this.h.F.act === G.act) this.h.F.act = null; if (say) this.h.hud.hint(say, 2.5); const [x, y, z] = G.orb.pos; this.h.vfx.motes(x, y, z, 0.15, G.au, 5, 1); this.end(); }
  end() { const G = this.g; this.g = null; document.body.classList.remove('snare'); if (!G) return; G.orb.remove(); document.getElementById('view').removeEventListener('pointerdown', this.tap); removeEventListener('keydown', this.esc); }
  cast(q) { document.body.classList.remove('snare'); const { F, sound, overlay } = this.h, G = this.g, m = G.m, H = HITS[q], [, , , anim, from] = G.pose, at = this.hand(G); G.ph = 'fly'; G.t = 0; G.q = q; G.hp = clamp(m.hp / m.max); G.p0 = at; G.y0 = m.y + m.tall * m.scale * 0.8; F.act = null; F.start('s3', anim, 0.42, 0.3, [], { from }); sound.bow(2); if (q) sound.chime(q - 1); overlay.text(m.x, m.y + m.tall * m.scale * 2 + 0.75, m.z, H.name, H.css, 1 + q * 0.1); }

  // ---- step by step
  update(_, dt) {
    this.t += dt; const G = this.g, h = this.h, { P, input } = h; this.lean(dt, G);
    if (!G) { if (this.wish) { if ((this.wish.t -= dt) < 0) this.wish = null; else this.go(this.wish.m); } else if ((this.tipT -= dt) < 0) { this.tipT = 0.5; this.tip(); } return; }
    G.t += dt; if (G.ph !== 'aim' && (Math.hypot(input.x, input.y) > 0.4 || Math.hypot(G.orb.pos.x - P.x, G.orb.pos.z - P.z) > REACH * 2 /* gone by crystal */)) G.free = true; for (const q of G.trail) q[3] += dt;
    if (this.grab) this.room(G, dt); this[G.ph](G, dt); if (this.g) this.g.orb.show(this.pic(G), 0, 0); }
  /** the others make room, so that nobody stands in front of it, and begin no new attack */
  room(G, dt) { const q = G.ph === 'aim' || G.ph === 'fly' ? G.m : G.orb.pos; for (const m of this.h.arena.mobs) { if (!m.alive || m.boss) continue; if (m.target === this.h.F) m.cool = Math.max(m.cool, 0.5); if (m.free || m.under) continue; const dx = m.x - q.x, dz = m.z - q.z, d = Math.hypot(dx, dz), far = 0.95 + m.size; if (d > far || d < 1e-3) continue; const k = (far - d) * Math.min(1, dt * 7) / d, x = m.x + dx * k, z = m.z + dz * k; if (m.fly || Math.abs(m.floor(x, z) - m.y) < 0.5 || m.air) { m.x = x; m.z = z; } } }
  pic(G) { return G.open ? TURNS + G.open - 1 : ((Math.round(G.spin / TAU * TURNS) % TURNS) + TURNS) % TURNS; }
  aim(G, dt) {
    const h = this.h, { P } = h; if (!P.hearts || h.busy || document.querySelector('dialog[open]') || (h.touch() && document.getElementById('skill').classList.contains('on'))) return this.quit(); G.off = P.state === 'ground' ? 0 : (G.off || 0) + dt; if (G.off > 0.25) return this.quit('เสียหลัก ของล่อยังอยู่');
    this.arm(G, dt); G.orb.pos.set(...this.hand(G)); G.orb.pos.y -= 0.1; const u = Math.max(0, G.t - LEAD) / G.per, n = Math.floor(u), r = lerp(FAR, NEAR, u - n); if (n > G.n) G.n = n; if (n >= TRIES) { G.r = NEAR; return this.cast(0); } if (G.r > 1 && r <= 1) h.sound.tone(880, 880, 0.07, 0.035, 'sine'); G.r = r; }
  fly(G, dt) {
    const m = G.m, u = clamp(G.t / FLY), [x, y, z] = G.p0, d = Math.hypot(m.x - x, m.z - z), O = G.orb.pos; O.set(lerp(x, m.x, u), lerp(y, G.y0, u) + (0.55 + d * 0.13) * 4 * u * (1 - u), lerp(z, m.z, u)); G.spin -= dt * 17; G.trail.push([O.x, O.y + 0.2, O.z, 0]); if (u < 1) return;
    const { T, F, sound, vfx } = this.h, was = T.pet; G.res = toss(T, m.kind, m.lv, G.hp, G.q, F.level); if (!G.res) return this.quit(whyThrow(T, m.kind)); if (G.res.ok) { G.pet = T.pets[T.pets.length - 1]; G.walk = T.pet !== was; T.pet = was; /* it shows itself when the orb has come to rest, not before */ } this.h.note();
    G.ph = 'pull'; G.t = 0; G.spin = 0; G.open = 2; sound.hit(0.3); sound.tone(520, 1300, 0.42, 0.05, 'triangle'); vfx.star(O.x, O.y + 0.2, O.z, 0.7, G.au, 0.16, 0.9); }
  pull(G) { const u = clamp(G.t / PULL); G.k = u * u * (3 - 2 * u); G.orb.pos.y = G.y0 + 0.25 * smooth(0, 0.6, u); G.orb.aura(G.au, 0.35 + u * 0.7); if (u < 1) return; const O = G.orb.pos; G.k = 1; G.open = 0; G.ph = 'fall'; G.t = 0; G.vy = 0.6; G.hops = 0; this.h.sound.tone(300, 180, 0.09, 0.09, 'triangle'); this.h.vfx.burst(O.x, O.y + 0.2, O.z, G.au, 6, 2.4); }
  fall(G, dt) {
    const O = G.orb.pos, y = G.m.floor(O.x, O.z); if (G.hops < 2) { G.vy -= 19 * dt; O.y += G.vy * dt; if (O.y <= y) { O.y = y; if (G.hops++) G.vy = 0; else G.vy = Math.min(3, -G.vy * 0.42); this.h.sound.tone(G.hops > 1 ? 190 : 240, 90, 0.07, 0.09, 'triangle'); this.h.sound.nz(700, 0.9, 0.06, 0.16); this.h.fx.dust(O.x, y, O.z, G.hops > 1 ? 2 : 4, 0.6); G.t = 0; } } G.orb.aura(G.au, damp(G.orb.u.uPower.value / 0.7, 0.3, 6, dt)); if (G.hops > 1 && G.t > 0.32) { G.ph = 'rock'; G.t = 0; G.i = 0; } }
  rock(G) {
    const n = G.res.shakes, O = G.orb.pos, S = this.h.sound; if (G.i >= n) { G.spin = 0; if (G.t > (n ? 0.12 : 0.05)) G.res.ok ? this.win(G) : this.lose(G); return; }
    if (!G.tick) { G.tick = true; const f = 420 + G.i * 90; S.tone(f, f * 0.7, 0.07, 0.11, 'triangle'); S.nz(1900, 3, 0.04, 0.16); O.rx = [O.x, O.z]; } const u = clamp(G.t / 0.36), a = Math.sin(u * TAU) * 0.62 * (G.i % 2 ? -1 : 1) * (1 - u * 0.25), w = this.h.cam.yaw; G.spin = a; O.x = O.rx[0] + Math.cos(w) * a * 0.2; O.z = O.rx[1] - Math.sin(w) * a * 0.2; if (G.t >= ROCK) { G.i++; G.t = 0; G.tick = false; O.x = O.rx[0]; O.z = O.rx[1]; } }

  // ---- how it ends
  /** the companion is really yours: experience as for a victory, everybody is told */
  settle(G) { const h = this.h, { T, F } = h, m = G.m; G.paid = true; G.held = false; delete m.update; m.vanish(); if (G.walk && T.pet < 0) T.pet = T.pets.indexOf(G.pet); h.exp(m.exp * (F.trial > F.level ? 0.35 : 1) * Math.min(1, (90 + 70 * (F.level + 5)) / (90 + 70 * m.lv)) * clamp(1.6 - (F.level - m.lv) * 0.12, 0.12, 1)); /* the same sum as Arena.kill */ h.outfit(); h.pets.refresh?.(); h.note(); h.tell({ do: 'catch', kind: m.kind }); }
  win(G) {
    const { hud, sound, vfx, touch } = this.h, O = G.orb.pos, au = G.au, x = O.x, y = O.y, z = O.z, first = G.walk; G.ph = 'won'; G.t = 0; hud.banner(`ได้คู่หูใหม่ ${G.pet.name}`, au.css, 2.8); sound.tone(1200, 1200, 0.05, 0.1, 'square'); sound.chest(); vfx.star(x, y + 0.22, z, 0.8, au, 0.2, 1); vfx.burst(x, y + 0.25, z, au, 14, 3.4); vfx.motes(x, y, z, 0.35, au, 12, 2.2); vfx.ring(x, y, z, 1.5, au, 0.5); vfx.after(0.16, () => vfx.ring(x, y, z, 1.0, AURA.gold, 0.4, 0.8)); vfx.light(x, y + 0.5, z, 4, au.c, 1.4, 0.6);
    const own = touch() ? 'แตะรูปอุ้งเท้า' : 'กด O'; hud.hint(first ? `${G.pet.name}จะเดินไปกับเราแล้ว ${own} ดูสกิลและแต่งตัวให้คู่หู` : `${G.pet.name}รออยู่ในคอก ${own} เลือกตัวที่จะพาเดินไปด้วย`, 7); this.settle(G); }
  won(G, dt) { const u = clamp((G.t - 0.55) / 0.5), O = G.orb.pos; G.orb.aura(G.au, 0.5 + 0.5 * Math.sin(clamp(G.t / 0.5) * Math.PI)); G.orb.u.uSolve.value = u; if (u > 0) O.y += dt * 0.35; if (G.t > 1.5) this.end(); }
  lose(G) {
    const { T, F, hud, sound, vfx, overlay } = this.h, m = G.m, O = G.orb.pos, n = T.bag[lure(m.kind)] || 0, name = PETS[m.kind].lure, s = LOST[G.res.shakes]; G.ph = 'lost'; G.t = 0; G.open = 1; G.held = false; this.free(m, G.camp); m.x = O.x; m.z = O.z; m.birth = 0.45; m.flash = 0.16; m.hp = Math.min(m.max, m.hp + m.max * 0.08); m.seen = 4; m.target = F; m.bored = 0; m.fury = 3; m.cool = 0.5; m.wait = 0.3; m.push(0, 3.4, 0, null); m.stun = 0.25;
    sound.pop(); sound.tone(700, 240, 0.16, 0.06, 'square'); vfx.star(O.x, O.y + 0.3, O.z, 0.6, G.au, 0.14, 0.8); vfx.burst(O.x, O.y + 0.3, O.z, G.au, 10, 4); overlay.text(m.x, m.y + m.tall * m.scale * 2 + 0.7, m.z, s, '#ffd9a0', 1.05);
    hud.hint(`${(T.miss[m.kind] || 0) <= 5 ? 'ครั้งหน้าจะจับง่ายขึ้นอีกนิด' : 'ลองใหม่ได้เรื่อย ๆ'} ${n ? `เหลือ${name} ${n} ชิ้น` : `${name}หมดแล้ว ${PETS[m.kind].of}ทำตกเองเป็นบางครั้ง`}`, 6); }
  lost(G) { G.open = Math.min(3, 1 + Math.floor(G.t / 0.05)); G.orb.u.uSolve.value = clamp((G.t - 0.12) / 0.3); if (G.t > 0.45) this.end(); }

  /** weakened, close, and nothing to catch it with: once for every kind */
  tip() { const { T, P, hud, arena, quest, touch } = this.h; if (!T || quest.lesson || !P.hearts) return; for (const m of arena.mobs) if (m.hp < m.max * 0.5 && !T.bag[lure(m.kind)] && this.fits(m, 6)) { const p = PETS[m.kind], k = 'no-' + m.kind; if (hud.seen.has(k)) continue; hud.hint(`${p.of}จับเป็นคู่หูได้ถ้ามี${p.lure} มันทำตกเองเป็นบางครั้ง ${touch() ? 'แตะสมุดบันทึก' : 'กด L'} ดูสมุดมอนสเตอร์`, 7, k); return; } }

  /** the picture leans towards the creature, and in when it stands close. The lens follows the hero with a pull of 11 (camera.js):
   *  what is added here is just as much as that takes away again, so it arrives and goes without a jerk */
  lean(dt, G) {
    const { P, cam, arena } = this.h, on = this.grab || (G?.ph === 'won' && !G.free && G.t < 1.1), ox = this.ox, oz = this.oz; let x = 0, z = 0; if (on) { const q = G.ph === 'aim' || G.ph === 'fly' ? G.m : G.orb.pos, dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz), tall = innerHeight > innerWidth, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), side = (dx * c - dz * s) * (tall ? 0.5 : 0.66), deep = (dx * s + dz * c) * (tall ? 0.85 : 0.66) + (tall ? 2.6 : innerHeight < 700 ? 1.3 : 0.5); /* the buttons are below: the scene moves up a little */ x = side * c + deep * s; z = deep * c - side * s; if (d < 5.5) arena.focus = Math.max(arena.focus, 0.12); }
    if (!on && !ox && !oz) return; this.ox = damp(ox, x, 4.5, dt); this.oz = damp(oz, z, 4.5, dt); if (!on && Math.hypot(this.ox, this.oz) < 0.004) this.ox = this.oz = 0; const e = Math.exp(11 * dt); cam.t.x += this.ox * e - ox; cam.t.z += this.oz * e - oz; }

  // ---- on the flat layer: the rings, the chance, the thread behind the orb
  draw(o, cam, t) {
    const G = this.g, g = o.g, u = o.u; if (!G) { const m = this.last; if (m?.alive && this.h.P.hearts && this.t < this.keepT) { /* this is the one */ const p = o.at(cam, m.x, m.y + m.tall * 1.9 * m.scale + 0.35, m.z); if (p) { const s = CELL * Math.max(1, Math.round(1.2 * u * o.d)) / o.d; g.imageSmoothingEnabled = false; g.drawImage(orbArt().c, 0, 0, CELL, CELL, p[0] - s / 2, p[1] - 30 * u - s / 2 + Math.sin(t * 3.4) * 2 * u, s, s); o.dirty = true; } } return; }
    if (G.trail.length) { const L = G.trail; while (L.length && (L[0][3] > 0.16 || L.length > 16)) L.shift(); const p = L.map(q => o.at(cam, q[0], q[1], q[2])); g.lineCap = 'round'; g.strokeStyle = G.au.css; for (let i = 1; i < p.length; i++) { if (!p[i] || !p[i - 1]) continue; const k = i / p.length; g.globalAlpha = k * 0.85; g.lineWidth = (1 + 4 * k) * u; g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); } g.globalAlpha = 1; g.lineCap = 'butt'; o.dirty = true; }
    if (G.ph === 'won') return this.hearts(o, cam, G); if (G.ph !== 'aim' && !(G.ph === 'fly' && G.t < 0.22)) return;
    const m = G.m, cy = m.y + m.tall * m.scale, c = o.at(cam, m.x, cy, m.z); if (!c) return; o.dirty = true; const C = cam.position, dist = Math.hypot(C.x - m.x, C.y - cy, C.z - m.z), px = o.h / (2 * Math.tan(cam.fov * Math.PI / 360) * dist), R = Math.max(33, (0.36 + m.size * m.scale) * px), aim = G.ph === 'aim', gone = aim ? 1 : 1 - G.t / 0.22, q = aim ? this.quality(G) : G.q, H = HITS[q], r = G.r * R, T = this.h.T;
    const ring = (r, w, css, a) => { g.beginPath(); g.arc(c[0], c[1], r, 0, TAU); g.globalAlpha = a * 0.6; g.strokeStyle = 'rgba(12,16,14,1)'; g.lineWidth = w + 3; g.stroke(); g.globalAlpha = a; g.strokeStyle = css; g.lineWidth = w; g.stroke(); };
    // the mark: a quiet band as wide as a perfect throw, with four small notches
    g.globalAlpha = 0.3 * gone; g.strokeStyle = HITS[3].css; g.lineWidth = R * CLOSE[0] * 2; g.beginPath(); g.arc(c[0], c[1], R, 0, TAU); g.stroke(); ring(R, 2, '#fff6df', gone); g.strokeStyle = '#fff6df'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, s = Math.sin(a), k = Math.cos(a); g.beginPath(); g.moveTo(c[0] + s * R * 1.0, c[1] + k * R * 1.0); g.lineTo(c[0] + s * (R + 7 * u), c[1] + k * (R + 7 * u)); g.stroke(); }
    if (aim) { const f = Math.max(0, G.t - LEAD) / G.per % 1; ring(r, q ? 4 : 3, H.css, Math.min(smooth(0, G.n ? 0.1 : 0.02, f) * smooth(0, 0.2, G.t), 1 - smooth(0.9, 1, f))); } else ring(r * (1 + (1 - gone) * 0.15), 4, H.css, gone);
    // name, health and how to do it, over the head
    g.globalAlpha = gone; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const say = (s, x, y, css, px, w = 500) => { g.font = `${w} ${px}px Pridi, serif`; g.lineWidth = Math.max(3, px * 0.2); g.strokeStyle = 'rgba(8,12,10,.82)'; g.strokeText(s, x, y); g.fillStyle = css; g.fillText(s, x, y); }, f1 = Math.max(14, Math.round(15.5 * u)), touch = this.h.touch();
    const P = this.h.P, hero = o.at(cam, P.x, P.y + 0.8, P.z), low = o.h - (o.w < o.h ? 392 : touch ? 130 : 204) /* where the buttons begin */, under = hero && Math.abs(hero[0] - c[0]) < 90 * u && hero[1] < c[1] - R * 0.4 && c[1] + R + 26 * u < low ? -1 : 1, ty = c[1] - under * (R + 26 * u); /* not over the hero's head */
    if (aim) say(touch ? 'แตะเมื่อวงทับกัน' : 'คลิกเมื่อวงทับกัน', c[0], ty, '#fff6df', f1, 600); for (let i = 0; i < TRIES; i++) { g.beginPath(); g.arc(c[0] + (i - 1) * 11 * u, ty + under * 15 * u, 3 * u, 0, TAU); g.fillStyle = i < TRIES - G.n ? '#ffe2a0' : 'rgba(255,255,255,.28)'; g.strokeStyle = 'rgba(8,12,10,.8)'; g.lineWidth = 2; g.stroke(); g.fill(); }
    // the chance: always on the side where the hero is not
    const miss = Math.min(5, T.miss[m.kind] || 0), hp = clamp(aim ? m.hp / m.max : G.hp), base = wild(m.lv), rows = [[`เลเวล ${m.lv}`, Math.round(base * 100) + '%', '#fbf3df']], more = Math.round(base * 0.3 * (1 - hp) * 100); if (more) rows.push([`HP เหลือ ${Math.max(1, Math.round(hp * 100))}%`, `+${more}%`, '#ffb3a6']); if (miss) rows.push([`เคยพลาด ${T.miss[m.kind]} ครั้ง`, `+${miss * 2}%`, '#b9e6ff']);
    const p = chance(T, m.kind, m.lv, hp, q), f2 = Math.max(14, Math.round(14.5 * u)), lh = f2 * 1.42, big = Math.max(26, Math.round(31 * u)), wide = (s, px, k) => { g.font = `${k} ${px}px Pridi, serif`; return g.measureText(s).width; }, w = Math.max(wide('90%', big, 600) + wide(HITS[3].name, f2, 500), ...rows.map(q => wide(q[0] + q[1], f2, 500))) + 34, h = big * 1.25 + rows.length * lh + 14, left = hero && hero[0] > c[0] + 4, slim = o.w < o.h, x = slim ? 128 : clamp(left ? c[0] - R * 1.32 - 10 - w : c[0] + R * 1.32 + 10, touch ? 126 : 82, o.w - w - 8), y = slim ? 138 : clamp(c[1] - h / 2, x < 310 ? 98 : 8, o.h - h - 8); /* upright phone: where the errands were */
    g.fillStyle = 'rgba(12,20,16,.88)'; g.beginPath(); g.roundRect(x, y, w, h, 9); g.fill(); g.strokeStyle = H.css; g.lineWidth = 1.5; g.stroke(); g.textAlign = 'left'; g.font = `600 ${big}px Pridi, serif`; g.fillStyle = H.css; g.fillText(Math.round(p * 100) + '%', x + 11, y + 7 + big * 0.6); g.textAlign = 'right'; g.font = `500 ${f2}px Pridi, serif`; g.fillText(H.name, x + w - 11, y + 7 + big * 0.62);
    rows.forEach(([a, b, css], i) => { const yy = y + 9 + big * 1.2 + lh * (i + 0.5); g.fillStyle = css; g.textAlign = 'left'; g.fillText(a, x + 11, yy); g.textAlign = 'right'; g.fillText(b, x + w - 11, yy); }); g.textAlign = 'center'; g.globalAlpha = 1; }
  /** three small hearts rise from where the orb came to rest */
  hearts(o, cam, G) { const O = G.orb.pos, g = o.g, px = Math.max(1, Math.round(o.h / 1080 * 2.2 * o.d)) / o.d * (o.h < 500 ? 1 : 1.2); for (let i = 0; i < 3; i++) { const t = (G.t - i * 0.18) / 1.1; if (t <= 0 || t >= 1) continue; const p = o.at(cam, O.x, O.y + 0.5 + t * 1.1, O.z); if (!p) continue; const x = Math.round(p[0] + (i - 1) * 17 * o.u + Math.sin(t * 5 + i * 2) * 4 * o.u), y = Math.round(p[1]); g.globalAlpha = clamp((1 - t) * 2.4); for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const v = HEART[r][c]; if (v === '0') continue; g.fillStyle = v === '2' ? '#ffe3ea' : '#ff6f91'; g.fillRect(x + (c - 3.5) * px, y + (r - 3) * px, px + 0.3, px + 0.3); } o.dirty = true; } g.globalAlpha = 1; }
}
