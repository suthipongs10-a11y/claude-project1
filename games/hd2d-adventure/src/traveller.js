// The novice: what everybody is before choosing a class. Two fists and a foot, and three small skills once they are learned.
// What is wrapped around the hands decides the colour of every blow. No ultimate and no change of element: those come with a class.
import { AURA, rock, crumb, cross } from './vfx.js';
import { clamp } from './util.js';

const R = Math.random, fwd = h => [Math.sin(h), Math.cos(h)];
const from = (P, up, out, h) => ({ x: P.x + Math.sin(h) * out, y: P.y + up, z: P.z + Math.cos(h) * out });
const toward = (m, t, h) => { if (!t) return [Math.sin(h), 0, Math.cos(h)]; const x = t.x - m.x, y = t.y + t.tall - m.y, z = t.z - m.z, l = Math.hypot(x, y, z) || 1; return Math.hypot(x, z) < 0.3 ? [Math.sin(h), 0, Math.cos(h)] : [x / l, y / l, z / l]; };
const kit = {
  /** left, right, and a kick that sends them flying */
  atk(f, dir, { P, A, V, S, au, quick }) {
    const t = f.aim(dir, 6), i = f.chain(3, 0.75), h = P.heading, s = fwd(h), kick = i === 2, pa = f.pale, dur = [0.32, 0.32, 0.52][i] * quick, d = t ? Math.hypot(t.x - P.x, t.z - P.z) - t.size : 1.8, step = clamp(d - (kick ? 0.95 : 0.7), t ? 0 : 0.3, 3.2); if (step > 0.05) P.thrust(s[0], s[1], step / 0.12, 0.12);
    f.start('atk', ['punchA', 'punchB', 'kick'][i], dur, dur * [0.66, 0.66, 0.8][i], [[dur * (kick ? 0.42 : 0.34), () => { S.fist(i); const x = P.x + s[0] * (kick ? 1.15 : 1.0), y = P.y + (kick ? 0.85 : 0.95), z = P.z + s[1] * (kick ? 1.15 : 1.0), lit = f.shine > 0.3;
      V.star(x, y, z, kick ? 0.62 : 0.42, pa, 0.11, 0.9); if (kick) V.slash(P.x + s[0] * 0.3, y, P.z + s[1] * 0.3, h, pa, { tilt: -0.5, r: 1.75, life: 0.2, a: lit ? 0.8 : 0.5, still: true }); else if (lit) V.cut(x, y, z, 0.55, i ? 0.5 : -0.5, pa, 0.16, 0.05);
      A.strike(f, { x: P.x + s[0] * 0.5, y: P.y, z: P.z + s[1] * 0.5, r: kick ? 1.95 : 1.7, h, half: kick ? 1.3 : 1.1, dmg: [0.95, 1.0, 1.9][i], knock: [2.6, 2.6, 9.5][i], up: [0, 0, 4.0][i], big: kick, plain: true }); if (kick) A.quake(f, 0.12); }]], { ease: true }); },
  /** once around on one heel */
  s1(f, dir, { P, A, V, S, au }) { const t = f.aim(dir, 5), h = P.heading, s = fwd(h); S.charge(0.16); if (t) { const d = Math.hypot(t.x - P.x, t.z - P.z) - t.size; if (d > 1.2) P.thrust(s[0], s[1], clamp(d - 1.0, 0.4, 2.6) / 0.18, 0.18); }
    f.start('s1', 'spinkick', 0.62, 0.48, [[0.22, () => { S.slash(2); const y = P.y + 0.85; V.slash(P.x, y, P.z, h, au, { tilt: 0.12, r: 2.3, life: 0.28, a: 1.2 }); V.slash(P.x, y, P.z, h + Math.PI, au, { tilt: 0.12, r: 2.3, life: 0.28, a: 1.2 }); V.ring(P.x, P.y, P.z, 2.4, au, 0.36); S.boom(0.3); A.strike(f, { x: P.x, y: P.y, z: P.z, r: 2.6, dmg: 1.9, knock: 10, up: 4, big: true }); A.quake(f, 0.25); }]], {}); },
  /** a stone, thrown hard enough to stagger */
  s2(f, dir, { P, A, V, S }) { const t = f.aim(dir, 11), h = P.heading, au = AURA.earth;
    f.start('s2', 'throw', 0.5, 0.4, [[0.26, () => { const m = from(P, 1.3, 0.6, h); S.bow(2); let b, w = 0; A.shot(f, { ...m, d: toward(m, t, h), v: 19, t: 0.72, r: 0.36, home: t, turn: 5, dmg: 1.7, knock: 7.5, up: 2.4, big: true, bare: true, au, trail: (s, dt) => { b ||= rock(V, s.x, s.y, s.z, au, { life: 9, rot: 0.01, turn: 9 }); b.x = s.x; b.y = s.y; b.z = s.z; for (w -= dt; w <= 0; w += 0.05) crumb(V, s.x, s.y, s.z, au, s.d, { life: 0.18 }); }, end: s => { if (b) b.life = 0; V.star(s.x, s.y, s.z, 0.7, au, 0.14, 0.9); V.burst(s.x, s.y, s.z, au, 8, 4); S.hit(0.8); } }); }]]); },
  /** down on one knee: HP back */
  s3(f, dir, { P, A, V, S }) { const H = AURA.heal; S.chime(1); V.circle(P.x, P.y, P.z, 1.2, H, 1.2); f.start('s3', 'mend', 1.05, 0.9, [[0.42, () => { S.chime(0); A.mend(f, 1); V.motes(P.x, P.y, P.z, 0.5, H, 10, 1.8); }], [0.8, () => { S.chime(2); A.mend(f, 1); V.ring(P.x, P.y, P.z, 1.5, H, 0.4, 0.8); for (let i = 0; i < 2; i++) cross(V, P.x + (R() - 0.5) * 0.8, P.y + 0.9, P.z, H, { delay: i * 0.1 }); }]], {}); },
};

const icons = { atk: '<path d="M7 11V7.5a1.7 1.7 0 0 1 3.3 0M10.3 10V6a1.7 1.7 0 0 1 3.4 0v4M13.7 10V6.8a1.7 1.7 0 0 1 3.3 0V11M17 11V9.5a1.6 1.6 0 0 1 3.2 0V14c0 4-2.6 7-6.7 7S6 18.5 5 15.5l-1.2-3a1.7 1.7 0 0 1 3.1-1.4L8.5 14"/>', s1: '<path d="M4 20c3.5 1.5 8 .5 10-3M14 17L20.5 8.5M20.5 8.5l-3.5-.5M12 5.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 8.5l1 5 3 3.5M10.5 11L6 12M3.5 16A9 9 0 0 1 4 7M20 14a9 9 0 0 1-2.5 4.5"/>', s2: '<path d="M14 4l5 2.5 1 5-3.5 4-5.5-1-2.5-5zM14 4l-.5 5 3 6.5M13.5 9L20 11.5M7 14l-4 4M9 17.5L6 21M5 10.5l-3 2"/>', s3: '<path d="M12 21C6 16.5 3 13 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 4-3 7.5-9 12zM12 9v6M9 12h6"/>' };
export const traveller = { id: 'traveller', own: true, novice: true, sheet: null, face: 0, name: 'นักผจญภัยมือใหม่', line: '', atk: 'ต่อยและเตะ', auras: ['wood'], range: 1.45, dive: 'ดิ่งเตะ', slam: ['kick', 0.6], kit,
  skills: { dash: { cd: 0.75 }, s1: { cd: 5, name: 'เตะหมุน', sp: 15 }, s2: { cd: 4.5, name: 'ปาหิน', sp: 12 }, s3: { cd: 20, name: 'ปฐมพยาบาล', sp: 28 } },
  dash(f, V, au) { const P = f.P; V.ring(P.x, P.y, P.z, 1.2, au, 0.26, 0.6); },
  auto: q => [q.hurt && 's3', q.e > 2.3 && q.e < 8 && 's2', (q.strong || q.pack > 1) && q.e < 2.2 && 's1'], icons };
