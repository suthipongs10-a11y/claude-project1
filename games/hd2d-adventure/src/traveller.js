// The traveller: what everybody is before choosing a class. The weapon in the hand decides the colour of every blow, and
// whether a normal attack cuts or throws light. No ultimate and no change of element: those come with a class.
import { heightAt } from './map.js';
import { groundAt } from './player.js';
import { AURA, plain, rock, crumb, cross } from './vfx.js';
import { clamp } from './util.js';

const R = Math.random, fwd = h => [Math.sin(h), Math.cos(h)];
const from = (P, up, out, h) => ({ x: P.x + Math.sin(h) * out, y: P.y + up, z: P.z + Math.cos(h) * out });
const toward = (m, t, h) => { if (!t) return [Math.sin(h), 0, Math.cos(h)]; const x = t.x - m.x, y = t.y + t.tall - m.y, z = t.z - m.z, l = Math.hypot(x, y, z) || 1; return Math.hypot(x, z) < 0.3 ? [Math.sin(h), 0, Math.cos(h)] : [x / l, y / l, z / l]; };
/** a ball of the staff's own light */
const orb = (f, A, V, t, h, au, o) => { const m = from(f.P, 1.0, 1.05, h); let w = 0; V.star(m.x, m.y, m.z, 0.32, au, 0.1); A.shot(f, { ...m, d: toward(m, t, h), v: 17, t: 0.72, r: 0.32, home: t, au, orb: 0.42, a: 1.2, glow: 2.4, trail: (s, dt) => { for (w -= dt; w <= 0; w += 0.03) V.spark(s.x, s.y, s.z, 0, 0.3, 0, au.c, 0.07, 0.24); }, end: s => { V.star(s.x, s.y, s.z, o.big ? 0.95 : 0.55, au, 0.14, 0.9); V.burst(s.x, s.y, s.z, au, o.big ? 12 : 5, o.big ? 5 : 3); }, ...o }); };

const kit = {
  atk(f, dir, { P, A, V, S, au, quick }) {
    const far = f.range > 3, t = f.aim(dir, far ? f.range + 3 : 6.5), i = f.chain(3, 0.75), h = P.heading, s = fwd(h), lit = f.shine > 0.3, pa = lit ? au : plain(au) /* a weapon that shines leaves its own colour in the air */, dur = [0.36, 0.36, 0.52][i] * quick, big = i === 2;
    if (!far) { const d = t ? Math.hypot(t.x - P.x, t.z - P.z) - t.size : 2, step = clamp(d - 0.9, t ? 0 : 0.35, 3.2); if (step > 0.05) P.thrust(s[0], s[1], step / 0.13, 0.13); }
    f.start('atk', ['slashA', 'slashB', 'slashC'][i], dur, dur * [0.66, 0.66, 0.8][i], [[dur * (big ? 0.44 : 0.32), () => {
      if (far) { S.cast(i); return orb(f, A, V, t, h, pa, big ? { dmg: 1.7, splash: 1.8, knock: 7, up: 3, big: true, v: 15, orb: 0.58, plain: true } : { dmg: 0.95, knock: 2, plain: true }); }
      S.slash(i, f.arm ? 1 : 0.5); const x = P.x + s[0] * 0.35, y = P.y + 0.95, z = P.z + s[1] * 0.35;
      if (f.arm) V.slash(x, y, z, h, pa, { tilt: [-0.28, 0.5, -1.05][i], flip: i === 1, r: [1.9, 1.9, 2.25][i], life: 0.2, a: [0.62, 0.62, 0.85][i], still: true }); else V.star(P.x + s[0] * 0.95, y, P.z + s[1] * 0.95, 0.4, pa, 0.1, 0.7);
      A.strike(f, { x: P.x + s[0] * 0.5, y: P.y, z: P.z + s[1] * 0.5, r: f.arm ? 2.2 : 1.7, h, half: 1.35, dmg: [1, 1.1, 1.9][i], knock: [3, 3, 9.5][i], up: [0, 0, 4.2][i], big, plain: true }); if (big) A.quake(f, 0.12); }]], { ease: true }); },
  /** everything into one blow */
  s1(f, dir, { P, A, V, S, au }) { const far = f.range > 3, t = f.aim(dir, far ? 11 : 6.5), h = P.heading, s = fwd(h); S.charge(0.24);
    if (!far) { const d = t ? Math.hypot(t.x - P.x, t.z - P.z) - t.size : 2; P.thrust(s[0], s[1], clamp(d - 0.9, 0.5, 3.6) / 0.2, 0.2); }
    f.start('s1', 'slashC', 0.62, 0.48, [[0.27, () => { S.slash(2); if (far) return orb(f, A, V, t, h, au, { dmg: 2.6, splash: 2.3, knock: 11, up: 4.5, big: true, v: 14, orb: 0.8, glow: 4, end: q => { const y = Math.max(heightAt(q.x, q.z), q.y - 1); V.ring(q.x, y, q.z, 2.3, au, 0.4); V.crack(q.x, y, q.z, 1.5, au, 0.9); V.star(q.x, q.y, q.z, 1, au, 0.16); S.boom(0.4); A.quake(f, 0.25); } });
      const g = [P.x + s[0] * 1.7, P.z + s[1] * 1.7], y = groundAt(g[0], g[1], P.y + 0.5).h; V.slash(P.x + s[0] * 0.5, P.y + 1.05, P.z + s[1] * 0.5, h, au, { tilt: -1.05, r: 2.6, life: 0.3, a: 1.4 }); V.ring(g[0], y, g[1], 2.0, au, 0.38); V.crack(g[0], y, g[1], 1.4, au, 0.9); S.boom(0.35); A.strike(f, { x: P.x + s[0] * 0.6, y: P.y, z: P.z + s[1] * 0.6, r: 2.5, h, half: 1.5, dmg: 2.6, knock: 11, up: 4.5, big: true }); A.quake(f, 0.28); }]], { ease: true }); },
  /** a stone, thrown hard enough to stagger */
  s2(f, dir, { P, A, V, S }) { const t = f.aim(dir, 11), h = P.heading, au = AURA.earth;
    f.start('s2', 'throw', 0.5, 0.4, [[0.26, () => { const m = from(P, 1.3, 0.6, h); S.bow(2); let b, w = 0; A.shot(f, { ...m, d: toward(m, t, h), v: 19, t: 0.72, r: 0.36, home: t, turn: 5, dmg: 1.7, knock: 7.5, up: 2.4, big: true, bare: true, au, trail: (s, dt) => { b ||= rock(V, s.x, s.y, s.z, au, { life: 9, rot: 0.01, turn: 9 }); b.x = s.x; b.y = s.y; b.z = s.z; for (w -= dt; w <= 0; w += 0.05) crumb(V, s.x, s.y, s.z, au, s.d, { life: 0.18 }); }, end: s => { if (b) b.life = 0; V.star(s.x, s.y, s.z, 0.7, au, 0.14, 0.9); V.burst(s.x, s.y, s.z, au, 8, 4); S.hit(0.8); } }); }]]); },
  /** down on one knee: two hearts back */
  s3(f, dir, { P, A, V, S }) { const H = AURA.heal; S.chime(1); V.circle(P.x, P.y, P.z, 1.2, H, 1.2); f.start('s3', 'mend', 1.05, 0.9, [[0.42, () => { S.chime(0); A.mend(f, 1); V.motes(P.x, P.y, P.z, 0.5, H, 10, 1.8); }], [0.8, () => { S.chime(2); A.mend(f, 1); V.ring(P.x, P.y, P.z, 1.5, H, 0.4, 0.8); for (let i = 0; i < 2; i++) cross(V, P.x + (R() - 0.5) * 0.8, P.y + 0.9, P.z, H, { delay: i * 0.1 }); }]], {}); },
};

export const traveller = { id: 'traveller', own: true, sheet: null, face: 0, name: 'นักเดินทาง', line: '', atk: 'ฟัน', auras: ['wood'], range: 1.7, dive: 'ดิ่งฟัน', slam: ['slashC', 0.62], kit,
  skills: { dash: { cd: 0.75 }, s1: { cd: 4, name: 'ฟันเต็มแรง', sp: 16 }, s2: { cd: 4.5, name: 'ปาหิน', sp: 12 }, s3: { cd: 20, name: 'ปฐมพยาบาล', sp: 28 } },
  dash(f, V, au) { const P = f.P; V.ring(P.x, P.y, P.z, 1.2, au, 0.26, 0.6); },
  auto: q => [q.hurt && 's3', q.e > 2.3 && q.e < 8 && 's2', (q.strong || q.pack > 1) && (q.far || q.e < 2.3) && 's1'],
  icons: { atk: '<path d="M20 3l-1 5-9.5 9.5-3-3L16 5zM5 13l6 6M8 16l-4.5 4.5"/>', s1: '<path d="M5 3c7 2 11 7 12 15M9 3c6 2 9 6 10 12M12 21l2.5-4 4.5 1M4 14l3 2-1 4"/>', s2: '<path d="M14 4l5 2.5 1 5-3.5 4-5.5-1-2.5-5zM14 4l-.5 5 3 6.5M13.5 9L20 11.5M7 14l-4 4M9 17.5L6 21M5 10.5l-3 2"/>', s3: '<path d="M12 21C6 16.5 3 13 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 4-3 7.5-9 12zM12 9v6M9 12h6"/>' } };
