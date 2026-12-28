// The merchant, later the blacksmith: a sturdy trader behind a hammer as big as himself. Slow, wide, heavy blows that shake the ground;
// money thrown by the handful; a cart that runs people over; and in the end the sky has a hammer of its own.
// Names and damage come from jobs.js, so that the skill page and the fight can never say two different things.
import { groundAt } from './player.js';
import { AURA, sprout, coin, cart, sledge } from './vfx.js';
import { JOBS } from './jobs.js';
import { vals } from './ways.js';
import { clamp, TAU } from './util.js';

const R = Math.random, rr = (a, b) => a + R() * (b - a), fwd = h => [Math.sin(h), Math.cos(h)], floor = (x, z, y) => groundAt(x, z, y + 1).h;
const J = JOBS.merchant.skills, of = (f, n) => f.adv && J[n].more ? { ...J[n], ...J[n].more } : J[n];
const drop = (b, dt) => { b.vy -= 15 * dt; };
/** chips of rock out of the ground, and a breath of dust */
const chips = (A, x, y, z, n, v = 2.6) => { for (let i = n; i--;) { const a = R() * TAU, s = v * rr(0.3, 1); A.vfx.matter.add({ x, y: y + 0.1, z, cell: [320 + Math.floor(R() * 4) * 16, 16, 16, 16], base: 8, row: AURA.earth.i, em: 0, rot: a + 0.01, turn: rr(-12, 12), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rr(2.2, 4.4), life: rr(0.38, 0.6), trail: drop }); } A.fx.dust(x, y, z, n, 1.2); };
/** the ground breaks open in a line ahead: teeth of rock, the element between them. Every foe is thrown over once, whoever shares `hit` */
function rift(f, h, { dmg, n = 8, hit = new Set(), stun = 0, big = false, wait = 0 }) {
  const A = f.arena, V = A.vfx, s = fwd(h), x0 = f.P.x, z0 = f.P.z, au = f.aura; let y = f.P.y, open = true;
  for (let k = 0; k < n; k++) V.after(wait + k * 0.042, () => { if (!open) return; const d = 1.5 + k * 0.86, w = k % 2 ? 0.2 : -0.2, x = x0 + s[0] * d + s[1] * w, z = z0 + s[1] * d - s[0] * w, g = floor(x, z, y), was = hit.size; if (Math.abs(g - y) > 1.6) { open = false; return; } y = g;
    sprout(V, x, z, g, AURA.earth, { life: rr(0.5, 0.7) }); if (k % 3 < 2) sprout(V, x + rr(-0.4, 0.4), z + rr(-0.4, 0.4), g, au, { delay: 0.04 }); if (k % 2 === 0) chips(A, x, g, z, 1);
    A.strike(f, { x, y: g, z, r: 1.3, dmg, knock: 5, up: 3, big, soft: true, once: hit }); if (stun) for (const m of [...hit].slice(was)) if (m.alive && !m.heavy && !m.armor && !(m.grit > A.time)) m.stun = Math.max(m.stun, stun); A.quake(f, 0.1); }); }
/** every ultimate: the light dims, the camera leans in, the name appears */
const wake = (f, A, V, S) => { const P = f.P; f.gauge = 0; P.safe = 3; if (!f.bot) { A.dim = 2.6; A.focus = 1.6; A.hud.banner(f.skills.ult.name, f.aura.css); } S.charge(1); V.light(P.x, P.y + 1.4, P.z, 9, f.aura.c, 2.2, 1.6, P); };

/** what a trader has instead of a strong point: he can always cheer himself on (after Loud Exclamation and Power Thrust of Ragnarok) */
const spur = (f, V) => { if (!f.cls.own || !f.sk?.s2) return; const { t, ...per } = vals(J.s2, f.sk.s2); f.boon({ id: 's2', name: 'ฮึดสู้', css: '#ffc27a', t, per }); V.ring(f.P.x, f.P.y, f.P.z, 1.4, AURA.gold, 0.4); };

const kit = {
  /** across, back again, and straight down: slower than a sword, but every blow counts */
  atk(f, dir, { P, A, V, S, au, quick }) {
    const t = f.aim(dir), i = f.chain(3, 0.95), crush = i === 2, h = P.heading, s = fwd(h), up = f.awake > 0, pa = up ? au : f.pale, dur = [0.46, 0.46, 0.66][i] * quick, d = t ? Math.hypot(t.x - P.x, t.z - P.z) - t.size : 2, step = clamp(d - 1.0, t ? 0 : 0.35, 3.2); if (step > 0.05) P.thrust(s[0], s[1], step / 0.15, 0.15); if (crush) P.safe = Math.max(P.safe, 0.32);
    f.start(crush ? 'crush' /* no blow can stop this one */ : 'atk', ['slashA', 'slashB', 'slashC'][i], dur, dur * [0.66, 0.66, 0.8][i], [[dur * (crush ? 0.45 : 0.35), () => { S.slash(2); const x = P.x + s[0] * 0.35, y = P.y + 0.85, z = P.z + s[1] * 0.35, gx = P.x + s[0] * 1.6, gz = P.z + s[1] * 1.6, g = floor(gx, gz, P.y);
      V.slash(x, y + (crush ? 0.15 : 0), z, h, pa, { tilt: [-0.12, 0.3, -1.3][i], flip: i === 1, r: (crush ? 2.2 : 2.05) + (up ? 0.35 : 0), life: 0.22, a: up ? 1.3 : crush ? 0.8 : 0.6, still: !up });
      const n = A.strike(f, { x: P.x + s[0] * 0.55, y: P.y, z: P.z + s[1] * 0.55, r: 2.35, h, half: 1.45, dmg: [1.3, 1.4, 2.45][i], knock: [4, 4, 11][i], up: [0, 0, 4.5][i], big: crush, plain: !up });
      if (crush) { S.boom(0.2); chips(A, gx, g, gz, 5); V.ring(gx, g, gz, up ? 2 : 1.35, up || f.shine > 0.3 ? au : AURA.earth, 0.3, 0.9); A.quake(f, up ? 0.3 : 0.2); } else if (n) chips(A, gx, g, gz, 2, 2); if (up) rift(f, h, { dmg: 0.7, n: crush ? 7 : 5 }); }]], { ease: true }); },
  /** both hands, straight into the ground */
  s1(f, dir, { P, A, V, S, au }) { const t = f.aim(dir, 9), h = P.heading, s = fwd(h), q = of(f, 's1'); S.charge(0.2); P.safe = Math.max(P.safe, 0.45); if (t) { const d = Math.hypot(t.x - P.x, t.z - P.z) - t.size; if (d > 2.4) P.thrust(s[0], s[1], clamp(d - 2, 0.3, 1.6) / 0.18, 0.18); }
    f.start('s1', 'slashC', 0.66, 0.5, [[0.29, () => { const x = P.x + s[0] * 1.4, z = P.z + s[1] * 1.4, y = floor(x, z, P.y), hit = new Set(); S.boom(0.5); V.ring(x, y, z, 1.8, au, 0.34); V.crack(x, y, z, 1.5, au, 1.0); V.star(x, y + 0.3, z, 0.9, au, 0.15); V.light(x, y + 0.8, z, 4, au.c, 1.4, 0.3); chips(A, x, y, z, 7, 3.4); A.quake(f, 0.45); A.freeze(f, 0.05);
      rift(f, h, { dmg: q.hit, n: 9, hit, stun: 1.2, big: true }); if (f.adv) { const side = new Set(); for (const o of [-0.44, 0.44]) rift(f, h + o, { dmg: 1.1, n: 7, hit: side, stun: 0.8, wait: 0.1 }); } }]], { ease: true }); },
  /** a handful of money: every coin looks for somebody, and jumps on to the next */
  s2(f, dir, { P, A, V, S }) { const t = f.aim(dir, 9), h = P.heading, s = fwd(h), q = of(f, 's2'), n = q.times, L = A.mobs.filter(m => { const x = m.x - P.x, z = m.z - P.z, l = Math.hypot(x, z); return m.alive && l < 9 + m.size && Math.abs(m.y - P.y) < 3 && (l < 1.4 || (x * s[0] + z * s[1]) / l > 0.4); }).sort((a, b) => (a === t ? -1 : 0) - (b === t ? -1 : 0) || Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 5);
    const toss = (x, y, z, d, home, dmg, left, once = new Set()) => { let c; A.shot(f, { x, y, z, d, v: left ? 15 : 12, t: left ? 0.62 : 0.55, r: 0.34, home, turn: left < 1 ? 9 : 5, dmg, knock: 2.4, up: 1, soft: true, bare: true, once, trail: s => { c ||= coin(V, s.x, s.y, s.z, AURA.gold, { life: 9, vy: 0 }); c.x = s.x; c.y = s.y; c.z = s.z; },
      end: (s, wall) => { if (c) c.life = 0; const to = !wall && left && s.once.size ? A.mobs.filter(m => m.alive && !s.once.has(m) && Math.hypot(m.x - s.x, m.z - s.z) < 5 && Math.abs(m.y - s.y) < 2.5).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0] : null; V.star(s.x, s.y, s.z, 0.42, AURA.gold, 0.12, 0.8);
        if (to) V.after(0, () => { const a = Math.atan2(to.x - s.x, to.z - s.z); toss(s.x, s.y + 0.1, s.z, [Math.sin(a) * 0.7, 0.71, Math.cos(a) * 0.7], to, dmg * 0.5, left - 1, s.once); }); /* the list of shots is being cleared up just now */ else { const a = R() * TAU; coin(V, s.x, s.y, s.z, AURA.gold, { life: 0.42, vx: Math.cos(a) * 1.6, vz: Math.sin(a) * 1.6, vy: 3, trail: drop }); } } }); };
    f.start('s2', 'throw', 0.54, 0.42, Array.from({ length: 3 }, (_, w) => [0.24 + w * 0.04, () => { S.orb(); if (!w) { S.fist(1); spur(f, V); } const x = P.x + s[0] * 0.6, y = P.y + 1.15, z = P.z + s[1] * 0.6; for (let k = w; k < n; k += 3) { const m = L.length ? L[((k - w) / 3 + w) % L.length] : null, o = (k / (n - 1) - 0.5) * 1.15, a = h + o; toss(x, y, z, [Math.sin(a), 0.12, Math.cos(a)], m, q.hit, f.adv ? 2 : 1); } }]), {}); },
  /** out of the way: the cart comes through, and what was on it goes everywhere */
  s3(f, dir, { P, A, V, S, au }) { f.aim(dir, 9); const h = P.heading, s = fwd(h), q = of(f, 's3'), at = d => { const x = P.x + s[0] * d, z = P.z + s[1] * d; return { x, z, y: Math.max(floor(x, z, P.y), P.y - 0.4) }; }; let c, x0 = P.x, z0 = P.z, gone = false;
    P.thrust(s[0], s[1], 11, 0.62); P.safe = Math.max(P.safe, 0.75); S.dash(); V.ring(P.x, P.y, P.z, 1.4, au, 0.3);
    const crash = () => { if (gone) return; gone = true; if (c) c.life = 0; P.thrust(-s[0], -s[1], 3, 0.08); f.start('s3', 'land', 0.24, 0.14, []); const e = at(1.6), blow = (d, r, dmg, k) => { const x = e.x - s[0] * d, z = e.z - s[1] * d, y = floor(x, z, e.y); S.boom(k); V.blast(x, y, z, r, au, 0.9); chips(A, x, y, z, 5, 3.4); for (let i = 0; i < 4; i++) { const a = R() * TAU; coin(V, x, y + 0.5, z, AURA.gold, { life: 0.6, vx: Math.cos(a) * 2.6, vz: Math.sin(a) * 2.6, vy: rr(4, 6), trail: drop }); } A.strike(f, { x, y, z, r: r + 0.3, dmg, knock: 9, up: 4.5, big: true }); A.quake(f, k); };
      blow(0, 2.5, q.end, 0.6); if (f.adv) for (let i = 1; i < 4; i++) V.after(0.13 + i * 0.13, () => blow(i * 1.9, 1.8, 1.1, 0.35)); };
    f.start('s3', 'dash', 0.86, 0.72, [...Array.from({ length: q.times }, (_, k) => [0.08 + k * 0.14, () => { if (gone) return; if (k && Math.hypot(P.x - x0, P.z - z0) < 0.5) return crash(); /* a wall */ x0 = P.x; z0 = P.z; S.hit(0.3); const p = at(1.4); A.fx.dust(p.x, p.y, p.z, 4, 1.1); sprout(V, p.x, p.z, p.y, au); A.strike(f, { x: P.x, y: P.y, z: P.z, r: 2.8, h, half: 1.15, dmg: q.hit, knock: 11, up: 1.6, soft: true }); A.quake(f, 0.12); }]), [0.64, crash]], {});
    const run = f.act, p = at(1.4), right = V.basis[0]; c = cart(V, p.x, p.y, p.z, au.dull ? AURA.gold : au, { life: 9, flip: s[0] * right[0] + s[1] * right[2] < 0 ? -1 : 1, trail: (b, dt) => { if (f.act !== run) { b.life = 0; return; } const p = at(1.4); b.x = p.x; b.y = p.y; b.z = p.z; } }); },
  /** he lifts his hammer, and a far greater one answers */
  ult(f, dir, { P, A, V, S, au }) { let t = f.aim(dir, 12); for (const m of A.mobs) if (m.alive && Math.hypot(m.x - P.x, m.z - P.z) < 12 && Math.abs(m.y - P.y) < 4 && (!t || m.hp > t.hp)) t = m; if (t) P.heading = Math.atan2(t.x - P.x, t.z - P.z); const h = P.heading, s = fwd(h), x = t ? t.x : P.x + s[0] * 4.5, z = t ? t.z : P.z + s[1] * 4.5, y = floor(x, z, t ? t.y : P.y); wake(f, A, V, S);
    V.circle(P.x, P.y, P.z, 2.2, au, 1.2); V.circle(x, y, z, 5.4, au, 2.2, 1.1); for (let k = 0; k < 6; k++) V.after(k * 0.12, () => V.motes(P.x, P.y, P.z, 1.4, au, 6, 4));
    const fall = (x, y, z, big, k) => { V.after(k, () => { S.wave(); sledge(V, x, y + 11, z, au, { life: big ? 0.85 : 0.66, vy: -50, trail: b => { if (b.y < y) { b.y = y; b.vy = 0; } b.a = clamp((b.life - b.t) * 5); } }); }); V.after(k + 0.22, () => { S.boom(big ? 1.4 : 0.9); V.blast(x, y, z, big ? 5.4 : 3.4, au, big ? 1.4 : 1); V.crack(x, y, z, big ? 5 : 3, au, big ? 2.6 : 1.6, 1.3); chips(A, x, y, z, big ? 14 : 8, big ? 6 : 4); if (big) V.ring(x, y, z, 7, AURA.gold, 0.7, 0.6); A.strike(f, { x, y, z, r: big ? 6.8 : 4, dmg: big ? J.ult.hit : 3, knock: big ? 15 : 9, up: big ? 8 : 5, big: true, tall: 5 }); A.quake(f, big ? 1.7 : 0.8); if (big) { A.freeze(f, 0.12); if (!f.bot) { V.flash = 0.2; V.flashCol = au.c.map(v => v * 0.4); } f.awake = 12 + (f.gear?.wake || 0); } }); };
    fall(x, y, z, true, 0.8); if (f.adv) for (const [i, q] of [-1, 1].entries()) { const u = x + Math.cos(h) * q * 3.2, w = z - Math.sin(h) * q * 3.2; fall(u, floor(u, w, y), w, false, 1.1 + i * 0.26); }
    f.start('ult', 'raise', 1.4, 1.2, [[0.74, () => { f.start('ult', 'slashC', 0.62, 0.5, [], { ease: true }); }]], {}); },
};
const icons = { atk: '<path d="M8.5 3.5l9 5.2-2.6 4.5-9-5.2zM11 10.5L5 21M17.5 15.5l3 1.5M19 12h3"/>', s1: '<path d="M7 2.5h9v5H7zM11.5 7.5V14M2 15.5h5l2.5 3 2-3 2.5 4 2-4H22M6 19l-2 2.5M18 19l2 2.5"/>', s2: '<circle cx="7" cy="16" r="4.5"/><circle cx="16.5" cy="13" r="3.5"/><circle cx="11.5" cy="5" r="2.5"/><path d="M7 14v4M16.5 11.5v3M18 5.5l2.5-2M20 8.5h2"/>', s3: '<path d="M2 4h3l2.5 11h11L21 7.5H6M11 7.5l.5 7.5M15.5 7.5V15"/><circle cx="9.5" cy="19" r="2"/><circle cx="16.5" cy="19" r="2"/>', ult: '<path d="M5 8h14v6H5zM12 8V1.5M3 9.5v3M21 9.5v3M7 18l-2.5 3.5M12 17.5V22M17 18l2.5 3.5"/>' };
export const merchant = { id: 'merchant', own: true, sheet: null, face: 0, name: 'พ่อค้า', line: '', atk: 'ทุบ', auras: ['fire', 'storm', 'frost'], range: 1.9, dive: 'ดิ่งทุบ', slam: ['slashC', 0.62], kit, icons,
  skills: { dash: { cd: 0.75 }, s1: { cd: 3.8, name: J.s1.name, sp: 18 }, s2: { cd: 6, name: J.s2.name, sp: 24 }, s3: { cd: 9, name: J.s3.name, sp: 34 }, ult: { name: J.ult.name } },
  dash(f, V, au) { const P = f.P; f.arena.fx.dust(P.x, P.y, P.z, 7, 1.5); V.ring(P.x, P.y, P.z, 1.3, au, 0.28, 0.6); },
  auto: q => [(q.strong || q.pack > 1) && q.e > 1.2 && q.e < 7 && 's3', (q.strong || q.pack > 1) && q.e < 7 && 's2', (q.strong || q.pack > 1) && q.e < 6 && 's1'] };
