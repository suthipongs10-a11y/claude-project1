// What the player does with his own hands against a great one (the rules are in poise.js): the button that breaks into a big move, the great blow when it lies there, and the bar
// that says how firmly it still stands. The first half belongs to the Arena, so that whoever fights can do it; the second half is the button on the screen.
import { FOIL, Poise, shaky, grace } from './poise.js';
import { groundAt } from './player.js';
import { AURA, T, crumb } from './vfx.js';
import { clamp, TAU } from './util.js';

const R = Math.random, SHOTS = new Set(['mage', 'archer', 'priest']), GOLD = '#ffe27a';
/** what the last blow of each class looks like: small and quick, so that nobody is hidden by it. (x, y, z) = the middle of the foe, g = the ground under it */
const LOOKS = {
  knight(V, S, au, x, y, z, g, h) { S.slash(2); for (const t of [0.75, -0.75]) V.slash(x - Math.sin(h) * 0.9, y, z - Math.cos(h) * 0.9, h, au, { tilt: t, r: 2.1, life: 0.3, a: 1.1 }); const s = V.shape({ type: T.SWORD, x, y: g + 7, z, w: 0.75, h: 2.2, face: 'up', aura: au, life: 0.7, a: 1.1, bias: 1.1 }); s.tick = (s, dt) => { s.y = Math.max(g + 2, s.y - 60 * dt); }; V.crack(x, g, z, 1.6, au, 1); },
  assassin(V, S, au, x, y, z) { for (let k = 0; k < 6; k++) V.after(k * 0.035, () => { V.cut(x + (R() - 0.5) * 0.5, y + (R() - 0.5) * 0.5, z, 1.1, (k % 2 ? -1 : 1) * (0.5 + R() * 0.7), au, 0.24, 0.05); S.stab(k % 3); }); },
  archer(V, S, au, x, y, z) { S.lance(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6, d = 2.4, c = V.dart(x + Math.sin(a) * d, y + 1.2, z + Math.cos(a) * d, [-Math.sin(a), -0.45, -Math.cos(a)], au, 0.13, 0.5, 0.2); c.tick = (s, dt) => { s.x -= Math.sin(a) * 14 * dt; s.z -= Math.cos(a) * 14 * dt; s.y -= 6 * dt; }; } V.ring(x, y, z, 1.3, au, 0.3); },
  mage(V, S, au, x, y, z, g) { S.fuse(); V.beam(x, g, z, 0.8, 4, au, 0.5); V.ring(x, g, z, 2.4, au, 0.4); V.crack(x, g, z, 1.6, au, 1); if (au.id === 'storm') V.bolt(x, g, z, 6, au, 0.2); },
  priest(V, S, au, x, y, z, g) { S.lance(); V.beam(x, g, z, 0.7, 5, AURA.holy, 0.6); V.ring(x, g, z, 2.2, AURA.holy, 0.4); for (let k = 0; k < 6; k++) crumb(V, x + (R() - 0.5) * 1.6, y + R(), z + (R() - 0.5) * 1.6, AURA.holy); },
  merchant(V, S, au, x, y, z, g) { S.boom(0.6); V.crack(x, g, z, 2.2, au, 1.2); V.ring(x, g, z, 2, AURA.gold, 0.35); V.burst(x, y, z, AURA.gold, 12, 5); },
  fists(V, S, au, x, y, z, g) { S.boom(0.4); V.star(x, y, z, 1, au, 0.18); V.ring(x, g, z, 1.6, au, 0.3); } };

/** the part of the Arena */
export const duel = {
  /** how firmly m stands: of one of the server's only what he has told (wild.js) */
  steady(m) { return m.poise ||= new Poise(); },
  get beat() { return this.time * 1000; },
  /** what f could do to a great one right now: { m, k: 1 break into its move, left, all, hot: now it counts } or { m, k: 3 the last blow, left, all } or null */
  chance(f) {
    const P = f.P, n = this.beat; let best = null; if (!P.hearts || P.stun > 0) return null; const free = (P.state === 'ground' || P.state === 'air') && !f.bound; for (const m of this.mobs) { if (!m.great || !m.alive || m.fallT > 0 || !shaky(m.K)) continue; const d = Math.hypot(m.x - P.x, m.z - P.z) - m.size; if (d > FOIL.reach || Math.abs(m.y - P.y) > 6) continue; const S = this.steady(m);
      if (m.lying) { if (free && !S.done.has(f) && S.down(n) && this.time > (f.endT || 0)) return { m, k: 3, left: (S.end - n) / 1000, all: FOIL.down }; continue; }
      const w = d <= FOIL.near && this.time > (f.tryT || 0) && S.open(n) && m.wound; if (w && w.left > 0 && !(best && best.left < w.left)) best = { m, k: 1, ...w, hot: w.left <= grace(w.all) }; } return best; },
  /** the press. true = it was good for something */
  duel(f) { const q = this.chance(f); return !q ? false : (q.k === 3 ? this.finale(f, q.m) : this.foil(f, q), true); },
  foil(f, { m, left, hot }) {
    const o = this.overlay, y = m.y + m.tall * 2 * m.scale + 0.7; if (!hot) { f.tryT = this.time + left + 0.05; /* one try for each move */ o.text(m.x, y, m.z, 'เร็วไป!', '#cfd8e6', 0.95); this.sound.dry?.(); return; }
    const S = this.steady(m); f.P.safe = Math.max(f.P.safe, 0.45); f.charge(8); if (m.row) { this.wild.duel(m, 1); S.foilT = this.beat; this.broken(m, f); m.foiled(); } else { const r = S.foil('me', this.beat); this.broken(m, f); m.foiled(); if (r === 2) this.topple(m); } },
  /** rolled out of a blow of it at the last moment, by hand */
  graze(m, f) { if (!shaky(m.K) || m.minion || f.bot || this.time - (f.handT ?? -9) > 0.6) return; if (m.row) this.wild.duel(m, 2); else if (this.steady(m).dodge('me', this.beat) === 2) this.topple(m); },
  /** its move comes to nothing */
  broken(m, f) { const V = this.vfx, y = m.y + m.tall * m.scale, d = Math.atan2(f.P.x - m.x, f.P.z - m.z), x = m.x + Math.sin(d) * m.size, z = m.z + Math.cos(d) * m.size; V.star(x, y, z, 1.5, AURA.gold, 0.22, 1.2); V.ring(m.x, m.y, m.z, 2.4 + m.size, AURA.gold, 0.4); V.burst(x, y, z, AURA.gold, 14, 6); this.overlay.text(m.x, m.y + m.tall * 2 * m.scale + 0.7, m.z, 'ขัดท่าได้!', GOLD, 1.3); if (f === this.hero) { this.slow = Math.max(this.slow || 0, 0.3); this.sound.ping?.(); this.quake(f, 0.3); } this.sound.boom(0.4); },
  /** that was too much for it */
  topple(m) { const V = this.vfx, y = m.y + m.tall * 2 * m.scale; m.topple(FOIL.down); V.ring(m.x, m.y, m.z, 3 + m.size, AURA.earth, 0.5); V.crack(m.x, m.y, m.z, 1.6 + m.size, AURA.earth, 1.2, 0.8); V.motes(m.x, m.y, m.z, 1 + m.size, AURA.gold, 14, 2.4); V.shape({ type: T.SWIRL, follow: m, dy: m.tall * 2 * m.scale + 0.25, x: m.x, y, z: m.z, w: 0.5 + m.size * 0.45, face: 'flat', aura: AURA.gold, life: FOIL.down - 0.2, a: 1, bias: 0.8, spin: 5 }); /* its head goes round */ this.overlay.text(m.x, y + 0.9, m.z, 'เสียหลักแล้ว!', GOLD, 1.45); this.sound.say(m, 'hurt'); this.sound.boom(0.8); if (Math.hypot(this.hero.P.x - m.x, this.hero.P.z - m.z) < 20) this.quake(this.hero, 0.5); },
  /** the last great blow: it never goes past, and it is always a critical one */
  finale(f, m) {
    const P = f.P, V = this.vfx, S = this.soundOf(f), dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz) || 1, s = [dx / d, dz / d], h = Math.atan2(dx, dz), look = f.bare || f.cls.novice ? 'fists' : LOOKS[f.cls.id] ? f.cls.id : 'knight', far = SHOTS.has(look), gap = d - m.size - 1.1, Q = this.steady(m); if (f.steed?.on) f.steed.off(); if (m.row) { this.wild.duel(m, 3); Q.done.add(f); } else { Q.finish('me', this.beat); Q.done.add(f); }
    f.spared(); f.endT = this.time + 0.9; P.heading = h; P.safe = Math.max(P.safe, 1.1); if (!far && gap > 0.2) P.thrust(s[0], s[1], Math.min(gap, FOIL.reach) / 0.2, 0.2); this.acted?.(f, 'end'); S.charge(0.5); if (f === this.hero) { this.focus = Math.max(this.focus, 0.8); this.hud.banner('ปิดฉาก!', f.aura.css, 1.1); } V.ring(P.x, P.y, P.z, 1.6, f.aura, 0.3); f.heat = 1; V.ctx = { f, n: 'end', m: 1, heal: 1, un: 0 };
    f.start('end', f.bare ? 'kick' : f.cls.slam[0], 0.62, 0.5, [[0.27, () => { if (!m.alive) return; V.gain = f.soft; const g = groundAt(m.x, m.z, m.y + 0.6).h, y = m.y + m.tall * m.scale; LOOKS[look](V, S, f.aura, m.x, y, m.z, g, h); this.hurt(m, f, { dmg: FOIL.blow, crit: true, sure: true, big: true, knock: 0, up: 0 }, s); if (look === 'priest') this.mend(f, 0.5, f); this.quake(f, 0.6); this.freeze(f, 0.07); V.gain = 1; }]], { ease: !far }); V.ctx = null; } };

/** the button, the ring round it, and what has to be said about it */
export class Foil {
  constructor(h) { Object.assign(this, { h, q: null, look: '', goneT: -9, rung: null, met: 0 }); this.b = document.getElementById('bFoil'); this.word = this.b.querySelector('b'); try { this.met = +localStorage.getItem('gco.foil') || 0; } catch { /* then he is told again */ } }
  /** true = the key was meant for this, even if he was a blink of an eye too late */
  press() { const { h } = this, A = h.arena; if (!this.q || h.rest.still && !h.P.hearts) return A.time - this.goneT < 0.7; return A.duel(h.F); }
  leave() { this.show(null); }
  update() {
    const { h } = this, A = h.arena, F = h.F; for (const m of A.mobs) if (m.poise && !m.target && m.hp >= m.max && !m.lying) m.poise = null; /* it has forgotten all about it, too */
    const q = A.chance(F); this.show(q); if (!q) return; this.b.style.setProperty('--ring', clamp(q.left / q.all).toFixed(3)); if (q.k === 1 && q.hot && this.rung !== q.m) { this.rung = q.m; const m = q.m; h.sound.tone(1175, 1568, 0.09, 0.07, 'triangle'); A.vfx.star(m.x, m.y + m.tall * 2 * m.scale, m.z, 0.8, AURA.gold, 0.2); } else if (!q.hot) this.rung = null;
    if (this.met < 3 && this.told !== q.m && q.k === 1) { this.told = q.m; this.met++; try { localStorage.setItem('gco.foil', this.met); } catch { /* as above */ } h.hud.hint(`${q.m.name}กำลังง้างท่าใหญ่ ${h.input.touch ? 'แตะปุ่มขัดท่า' : 'กด R'} ตอนวงเป็นสีทอง`, 5, 'foil'); } }
  show(q) { const look = !q ? '' : q.k === 3 ? 'on end' : q.hot ? 'on hot' : 'on'; if (this.q && !q) this.goneT = this.h.arena.time; this.q = q; if (look === this.look) return; const was = this.look; this.look = look; this.b.className = look; document.body.classList.toggle('foiling', !!q); if (!q || (was !== '' && (was === 'on end') === (q.k === 3))) return; this.word.textContent = q.k === 3 ? 'ปิดฉาก!' : 'ขัดท่า'; this.b.setAttribute('aria-label', this.word.textContent); }
  /** more for what his own hands have done */
  thanks(k) { if (k > 0) this.h.hud.hint(`สู้ด้วยมือเอง ได้ EXP และเหรียญเพิ่ม ${Math.round(k * 100)}%`, 6, 'play'); }
}
