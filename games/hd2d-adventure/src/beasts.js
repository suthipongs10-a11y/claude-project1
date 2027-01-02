// Every monster and boss: what it is, how strong, and what it can do. The rules that move them are in mobs.js.
//
// A kind: name, lv, k (health, counted in plain blows of a hero of the same level, before TOUGH and STURDY at the end of this file), w (experience), size (radius), tall (half its
// height), scale, v (metres a second), stride (metres a cycle; lope = the same at a gallop), keep [nearest, farthest] it likes to stand, au (its colour).
// Those worth looking for: rare (seconds until another one comes), calm (harms nobody who does not harm it), shy (metres; runs off when somebody
// comes nearer, and only makes a stand when it is chased or hurt), heavy (no blow moves it), graze [animation, picture] = head down, mouth [ahead, up].
// A skill: n (name; a plain blow has none), a (animation), r [from, to] in metres, cd, w (seconds of warning), at (where in the
// animation it lands), act (seconds it goes on), loop (what it looks like then), rec (seconds to recover), armor (cannot be
// interrupted by light blows), hp [..] (once each time health falls below), p (how fond it is of it), shy (no attack: a calm one may do it too).
//   go(m, g) = it begins   hit(m, g) = it lands   run(m, dt, u, g) = it goes on; true = done early
// g = the target: { x, z, dx, dz, d, dy, P }. Danger is shown as red circles first: m.tell(x, z, r, t, fn); only the plain blows of the great ones (plain: whatever comes back within 2.4 s) are not.
import { LEAVES } from './ills.js';
import { AURA } from './kinds.js';
import { heightAt } from './map.js';
import { toil } from './jobs.js';
import { FAR } from './realms.js';
import { WHO, kinds as small } from './minis.js';
import { SWIFT, FORCE, GUARD, PULSE } from './bout.js';
import { HEART } from './god.js';
import { answers, throng, trample, waves } from './siege.js';
import { clamp, lerp, angDiff, TAU } from './util.js';

const R = Math.random, { fire, frost, foe, heal, shadow, venom, earth, silk, wind } = AURA, dir = (m, g) => Math.atan2(g.P.x - m.x, g.P.z - m.z);
const ahead = (m, d, a = 0) => [m.x + Math.sin(m.h + a) * d, m.z + Math.cos(m.h + a) * d];
/** where the target will be in t seconds */
const lead = (g, t = 0.5) => [g.P.x + (g.P.vx || 0) * t, g.P.z + (g.P.vz || 0) * t];
const around = (x, z, r, a = R() * TAU) => [x + Math.sin(a) * r, z + Math.cos(a) * r];

// ---- shared moves
/** a blow on a circle d metres ahead */
const blow = (d, r, t, au, o = {}) => ({ r: [0, d + r - 0.5], cd: 1.6, w: t, rec: 0.5, go: m => m.tell(...ahead(m, d), r, t / m.rate, p => m.burst(p, au || foe, o.big)), ...o });
/** a run straight ahead; a wall stops it and leaves it dizzy */
const charge = (len, v, o) => ({ act: len / v, loop: 'run', rec: 0.5, armor: true, go: m => m.lane(len, 1.0 + m.size * 0.5, o.w / m.rate), run: (m, dt) => { const s = m.slide(m.great ? v * m.rate : v, dt); m.touch(m.size + 0.45); m.dusty(dt, 26); if (s === 'wall') { const [x, z] = ahead(m, m.size); m.arena.vfx.crack(x, m.y, z, 1.6, earth, 0.9); m.arena.fx.dust(x, m.y, z, 14, 1.6); m.arena.sound.boom(0.6); m.daze(o.daze || 1.6); m.arena.quakeAt(m, 0.5); } return !!s; }, ...o });
/** where a jump would come down now */
const onto = (m, g, reach, T) => { const [x, z] = lead(g, m.great ? Math.max(0.25, 0.75 * T / m.rate) : 0.25) /* a great one jumps where he will be: running straight on does not help */, d = Math.hypot(x - m.x, z - m.z), k = Math.min(1, reach / (d || 1)); return m.footing(m.x + (x - m.x) * k, m.z + (z - m.z) * k); };
/** a jump onto the target; the circle shows where it comes down */
const pounce = (T, up, r, o) => ({ act: T, rec: 0.45, armor: true, reach: 5, go: (m, g) => { const [x, z] = onto(m, g, o.reach || 5, T); m.aim(x, z); m.leapTo = [x, z]; m.tell(x, z, r, (o.w + T) / m.rate, p => { m.burst(p, o.au || foe, o.big); o.land?.(m, p); }); }, run: (m, dt, u) => { m.arcTo(u, up); }, hunt: (m, g) => m.leapTo = onto(m, g, o.reach || 5, T), end: m => m.touchDown(), ...o });
/** n things flying apart, `fan` radians between them; all = the whole way round */
const volley = (n, fan, b, o) => ({ rec: 0.5, hit: (m, g) => { const a0 = o.all ? R() * TAU : g ? dir(m, g) : m.h; for (let i = 0; i < n; i++) m.bolt(a0 + (o.all ? i / n * TAU : (i - (n - 1) / 2) * fan), b); }, ...o });
/** circles one after another, away from the caster towards the target */
const line = (n, step, r, o) => ({ rec: 0.6, hit: (m, g) => { const a0 = g ? dir(m, g) : m.h, d0 = m.great && g ? Math.min(m.size + step, Math.hypot(g.P.x - m.x, g.P.z - m.z)) /* it begins at his feet, however near he is */ : m.size + step; for (const q of o.fan || [0]) for (let i = 1; i <= n; i++) { const d = d0 + (i - 1) * step, x = m.x + Math.sin(a0 + q) * d, z = m.z + Math.cos(a0 + q) * d; m.later(0.09 * i, () => m.tell(x, z, r, 0.62, p => { m.burst(p, o.au); o.land?.(m, p); }, { keep: true })); } }, ...o });
/** gone, and back somewhere else: behind the target, or away from it */
const blink = (where, o) => ({ w: 0.32, act: 0.36, rec: 0.12, r: [0, 10], during: (m, u) => m.solve(u), hit: (m, g) => { m.puff(); if (g) { const a = dir(m, g), s = where === 'behind' ? [g.P.x + Math.sin(a) * 1.5, g.P.z + Math.cos(a) * 1.5] : [m.x - Math.sin(a) * 4.6, m.z - Math.cos(a) * 4.6], [x, z] = m.footing(...s, g.P.y); m.put(x, z); m.h = dir(m, g); m.puff(); } }, run: (m, dt, u) => m.solve(1 - u), end: m => { m.solve(0); o.next >= 0 && m.queue(o.next); }, ...o });
const guard = o => ({ a: 'guard', act: 2.2, hold: true, w: 0.3, rec: 0.3, r: [0, 9], at: 0.9, armor: true, hit: m => { m.shell = true; }, end: m => { m.shell = false; }, ...o });
const summon = (kind, n, o) => ({ r: [0, 40], w: 0.8, rec: 0.7, armor: true, hit: m => { m.arena.sound.roar(); m.arena.vfx.ring(m.x, m.y, m.z, 4, o.au || foe, 0.6); m.arena.quakeAt(m, 0.6); m.arena.call(m, kind, n); o.then?.(m); }, ...o });
/** down into the ground, and out again under the target */
const burrow = (T, r, o) => ({ w: 0.55, act: T + 0.75, rec: 0.6, r: [3, 26], armor: true, during: (m, u, dt) => { m.dusty(dt, 60, 1.4); m.solve(clamp(u * 1.3 - 0.3)); }, hit: m => { m.under = true; m.solve(0); m.spot = null; },
  run: (m, dt, u, g) => { const t = u * (T + 0.75); m.dusty(dt, m.boss ? 55 : 30, m.boss ? 1.6 : 1); if (t < T) { if (g) { const d = Math.hypot(g.P.x - m.x, g.P.z - m.z), v = Math.min(d / dt, m.boss ? 7.5 : 6.5); m.h = dir(m, g); m.slide(d > 0.2 ? v : 0, dt); } } else if (!m.spot) { m.spot = true; m.tell(m.x, m.z, r, 0.72, p => { m.under = false; m.burst(p, earth, m.boss); m.arena.fx.dust(p.x, p.y, p.z, 26, 2.2); }); } },
  end: m => { m.under = false; m.solve(0); }, ...o });
/** up on its wings, over the target, and down onto it: high = metres up, up = seconds up there, down = seconds of warning, r = the circle, v = how fast it follows */
const swoop = (high, up, down, r, v, o) => ({ a: 'fly', loop: 'fly', act: up + down, at: 0.99, armor: true, hit: m => { m.free = true; m.y0 = m.y; m.spot = null; m.arena.sound.dash(); m.arena.fx.dust(m.x, m.y, m.z, 24, 2.4); },
  run: (m, dt, u, g) => { const t = u * (up + down); if (t < up) { m.lift = Math.min(high, m.lift + dt * 5); if (g) { const d = Math.hypot(g.P.x - m.x, g.P.z - m.z), q = Math.min(v, d / dt); m.h = dir(m, g); if (d > 0.1) { m.x += Math.sin(m.h) * q * dt; m.z += Math.cos(m.h) * q * dt; } } m.y0 += (Math.max(m.standAt(m.x, m.z, m.y0), 0.3) - m.y0) * Math.min(1, dt * 8); }
    else { if (!m.spot) { const [x, z] = m.perch(g); m.spot = [m.x, m.z, x, z, m.y0, m.standAt(x, z, (g?.P.y ?? m.y0) + 0.3)]; m.tell(x, z, r, (up + down - t - 0.02) / m.rate /* just before it is down: with the end of the move the circle would be gone, and nothing would happen */, p => { m.lift = 0; m.burst(p, m.au, true); o.slam?.(m, p); }); } const k = clamp((t - up) / down), q = m.spot; m.x = lerp(q[0], q[2], clamp(k * 2)); m.z = lerp(q[1], q[3], clamp(k * 2)); m.y0 = lerp(q[4], q[5], clamp(k * 2)); m.lift = high * (1 - clamp((k - 0.62) / 0.36) ** 2); } m.y = m.y0 + m.lift; },
  ...o, end: m => { m.lift = 0; m.free = false; m.y = m.standAt(m.x, m.z, (m.y0 ?? m.y) + 0.3); o.end?.(m); } });
/** a wide gallop away from whoever comes too near, and round again towards the place where it lives. It hurts nobody */
const flee = (T, v, o) => ({ a: 'run', loop: 'run', act: T, w: 0.22, at: 0.1, rec: 0.2, gap: 0.1, armor: true, shy: true, go: m => { m.nerve++; m.bend = R() < 0.5 ? 1 : -1; m.arena.sound.neigh?.(); },
  run: (m, dt, u, g) => { const x = m.hx - m.x, z = m.hz - m.z, a = g ? dir(m, g) + Math.PI + m.bend * 0.9 : m.h; m.veer(a + angDiff(a, Math.atan2(x, z)) * clamp((Math.hypot(x, z) - 6) / 6), v * Math.min(1, u * 6 + 0.4), dt); m.dusty(dt, 22, 0.9); }, ...o });
const cloud = (m, p, r, t, au, o) => m.arena.pool(m, p.x, p.z, r, t, au, o);

export const KINDS = {
  // ---- the river land, 1 to 10
  slime: { name: 'สไลม์', lv: 1, k: 4.5, w: 0.75, size: 0.42, tall: 0.55 },
  boar: { name: 'หมูป่าเขี้ยวตัน', lv: 3, k: 10, w: 1, size: 0.5, tall: 0.55, v: 2.7, stride: 1.5, skills: [
    { n: 'พุ่งชน', a: 'paw', p: 3, r: [2.4, 8], cd: 5, ...charge(8, 10, { w: 0.85 }) }, { a: 'paw', ...blow(1.0, 1.0, 0.45) }] },
  wasp: { name: 'ต่อเหล็กไน', lv: 4, k: 7.5, w: 0.9, size: 0.38, tall: 0.8, fly: true, v: 3.4, keep: [1.6, 2.8], au: venom, skills: [
    { n: 'เหล็กไน', a: 'sting', r: [0.4, 3.6], cd: 2.6, w: 0.5, act: 0.32, rec: 0.35, go: m => m.lane(3.4, 0.75, 0.5 / m.rate), run: (m, dt) => { m.slide(9.5, dt); m.touch(0.75); } },
    { n: 'เข็มพิษสามดอก', a: 'sting', p: 2, cd: 6, w: 0.6, ...volley(3, 0.24, { au: venom, v: 8.5, look: 'dart' }, { r: [2.6, 8] }) }] },
  crab: { name: 'ปูหินชายฝั่ง', lv: 6, k: 14, w: 1.1, size: 0.55, tall: 0.5, v: 2.1, stride: 1.0, side: true, au: frost, skills: [
    { a: 'snap', ...blow(1.1, 1.1, 0.5) }, { n: 'กระดองหิน', cd: 11, p: 2, when: m => m.hp < m.max * 0.7, ...guard({}) },
    { n: 'พ่นฟอง', a: 'snap', cd: 6, w: 0.6, ...volley(5, 0.3, { au: frost, v: 5, t: 1.1, look: 'orb', w: 0.3, mire: 1.2 }, { r: [2, 7] }) }] },
  goblin: { name: 'ก๊อบลินปล้น', lv: 7, k: 14, w: 1.1, size: 0.42, tall: 0.62, v: 3.3, stride: 1.5, skills: [
    { a: 'slashA', ...blow(1.0, 1.15, 0.42, null, { arc: -0.2 }) }, { n: 'ทุบเต็มแรง', a: 'slashC', p: 2, ...blow(1.4, 1.7, 0.8, null, { cd: 5, armor: true, arc: -1.05 }) },
    { n: 'ปาระเบิด', a: 'lob', p: 2, r: [3, 9], cd: 5, w: 0.5, rec: 0.4, hit: (m, g) => g && m.lob(...lead(g, 0.4), { r: 1.6, t: 1.0, au: fire, look: 'rock', ball: shadow }) }] },
  shade: { name: 'อัศวินเงา', lv: 9, k: 11.5, w: 1.2, size: 0.42, tall: 0.95, scale: 1.06, strong: true },
  king: { name: 'ราชาสไลม์', lv: 5, k: 210, boss: true, size: 1.05, tall: 1.15, scale: 1.3, v: 0, au: frost, skills: [
    { n: 'เรียกบริวาร', a: 'roar', hp: [0.7, 0.35], ...summon('slime', 3, { au: frost }) }, { n: 'กระโดดทับ', a: 'hop', loop: 'hop', cd: 7, p: 3, r: [1, 13], w: 0.95, at: 0.3, ...pounce(1.05, 5.5, 3.3, { reach: 9, w: 0.95, au: frost, big: true, land: (m, p) => cloud(m, p, 2.4, 3.5, frost, { mire: true }) }) },
    { n: 'คลื่นเมือก', a: 'roar', cd: 9, w: 0.8, ...volley(10, 0, { au: frost, v: 6, t: 1.2, look: 'orb', w: 0.42 }, { r: [0, 9], all: true }) }, { a: 'hop', loop: 'hop', cd: 0.2, gap: 0.3, r: [0, 40], w: 0.42, at: 0.3, ...pounce(0.6, 1.9, 1.9, { reach: 4.4, w: 0.42, au: frost, rec: 0.3 }) }] },
  golem: { name: 'โกเลมผู้พิทักษ์', lv: 10, k: 125, mini: true, mild: true /* a great one somebody of its level can fell alone: none of what is laid upon the others below */, heavy: true, strong: true, size: 1.35, tall: 1.6, scale: 1.32 },
  // what the golem was before moss grew on it. It never leaves its ring of stones
  monolith: { name: 'โกเลมบรรพกาล', lv: 15, k: 380, boss: true, size: 1.6, tall: 2.1, scale: 1.3, v: 1.75, stride: 3.2, au: frost, den: 20, skills: [
    { a: 'punch', at: 0.6, ...blow(2.4, 2.3, 0.6, null, { cd: 1.7, big: true }) },
    { n: 'กระทืบแผ่นดิน', a: 'stomp', at: 0.64, p: 2, r: [0, 7], cd: 7, w: 0.95, rec: 0.7, armor: true, go: m => m.tell(m.x, m.z, 3.7, 0.95 / m.rate, p => { m.burst(p, earth, true); for (let j = 1; j < 3; j++) m.later(j * 0.3, () => { const n = 3 + j * 5, a = R() * TAU; for (let i = 0; i < n; i++) m.tell(...around(p.x, p.z, 3.2 + j * 2.3, a + i / n * TAU), 1.25, 0.62, q => m.burst(q, earth), { keep: true }); }); }) },
    { n: 'ผ่าปฐพี', a: 'slam', at: 0.6, p: 2, cd: 5.5, w: 0.9, ...line(6, 1.9, 1.35, { r: [2.5, 15], au: earth, fan: [-0.4, 0, 0.4] }) },
    { n: 'ศิลาถล่มฟ้า', a: 'slam', at: 0.4, p: 3, r: [6, 18], cd: 8, ...pounce(1.1, 6, 4.1, { reach: 14, w: 0.6, rec: 0.7, au: earth, big: true, land: (m, p) => cloud(m, p, 2.6, 3, frost, { mire: true }) }) },
    { n: 'ผลึกแตกกระจาย', a: 'roar', cd: 8, w: 0.8, ...volley(12, 0, { au: frost, v: 7, t: 1.7, look: 'dart', w: 0.26 }, { r: [0, 12], all: true }) },
    { n: 'แกนพลังบรรพกาล', a: 'roar', p: 2, r: [3, 17], cd: 9, w: 0.8, rec: 0.7, armor: true, hit: m => { for (let i = 0; i < 5; i++) m.later(i * 0.32, () => { const T = m.toTarget(); T && m.tell(...lead(T, i % 2 ? 0.5 : 0.1), i === 4 ? 2.2 : 1.5, 0.75, p => m.burst(p, frost, i === 4), { keep: true }); }); } }] },

  // ---- the elder forest, 11 to 18
  shroom: { name: 'เห็ดพิษเดินดิน', lv: 11, k: 15, w: 1, size: 0.42, tall: 0.45, v: 2.3, stride: 1.0, au: venom, skills: [
    { n: 'ม่านสปอร์', a: 'puff', r: [0, 2.3], cd: 4, w: 0.9, rec: 0.6, go: m => m.tell(m.x, m.z, 2.1, 0.9 / m.rate, p => { m.burst(p, venom); cloud(m, p, 1.8, 3, venom, { dmg: true }); }) },
    { n: 'สปอร์ลอย', a: 'puff', r: [2.6, 7.5], cd: 5, w: 0.6, hit: (m, g) => g && m.lob(...lead(g, 0.3), { r: 1.2, t: 1.0, au: venom, look: 'orb', fn: p => cloud(m, p, 1.3, 3, venom, { mire: true }) }) }] },
  spider: { name: 'แมงมุมใยมรณะ', lv: 13, k: 14, w: 1.05, size: 0.5, tall: 0.42, v: 3.7, stride: 1.1, au: venom, skills: [
    { a: 'spit', ...blow(0.95, 1.0, 0.4) }, { n: 'ใยพันธนาการ', a: 'spit', p: 2, r: [2.4, 9], cd: 5.5, w: 0.6, hit: (m, g) => m.bolt(g ? dir(m, g) : m.h, { au: silk, v: 9, t: 1, look: 'orb', w: 0.36, mire: 2.2, end: p => cloud(m, p, 1.4, 4, silk, { mire: true }) }) },
    { n: 'กระโจนกัด', a: 'spit', r: [2.6, 6], cd: 6, w: 0.42, ...pounce(0.45, 1.3, 1.15, { w: 0.42 }) }] },
  steed: { name: 'ม้านิลมังกร', lv: 14, k: 40, w: 2.4, size: 0.6, tall: 0.85, v: 4.4, stride: 2.2, lope: 4.6, gait: 'run', rare: 80, calm: true, shy: 6.5, graze: ['stomp', 1], au: wind, skills: [
    { p: 2, r: [0, 6.6], cd: 8, when: m => !m.cross || m.near < 3.4, ...flee(1.9, 9.2, { end: m => { if (m.cross) m.queue(1); else m.cds[0] = 0.8; } }) }, /* chased or hurt it turns round and comes back */
    { n: 'ควบทะลวงลม', a: 'roar', p: 3, r: [3, 13], cd: 5.5, ...charge(12, 12.5, { w: 0.85, daze: 1.8 }) },
    { n: 'คลื่นกีบมังกร', a: 'stomp', p: 2, at: 0.68, ...blow(1.3, 1.75, 0.9, frost, { r: [0, 5.5], cd: 4, big: true, hit: (m, g) => { const a = g ? dir(m, g) : m.h; m.arena.sound.splash(0.5); for (let i = -2; i < 3; i++) m.bolt(a + i * 0.36, { au: frost, v: 6.5, t: 0.95, look: 'orb', w: 0.32, mire: 1.1 }); } }) }] },
  stump: { name: 'ตอไม้เฝ้าป่า', lv: 15, k: 22, w: 1.3, size: 0.6, tall: 0.62, v: 1.9, stride: 1.0, strong: true, au: earth, skills: [
    { a: 'slam', ...blow(1.3, 1.6, 0.8, earth, { cd: 2.4, armor: true }) }, { n: 'รากเลื้อย', a: 'roots', p: 2, cd: 5, w: 0.7, ...line(5, 1.45, 0.95, { r: [2, 8.5], au: earth, land: (m, p) => cloud(m, p, 0.9, 1.4, earth, { mire: true }) }) }] },
  treant: { name: 'ผู้เฒ่าแห่งพงไพร', lv: 18, k: 430, boss: true, size: 1.3, tall: 1.9, scale: 1.35, v: 1.7, stride: 2.4, au: earth, skills: [
    { n: 'เสียงเรียกแห่งป่า', a: 'roots', hp: [0.7, 0.4], ...summon('shroom', 3, { au: heal }) }, { n: 'ฟาดกิ่ง', a: 'slam', ...blow(2.5, 2.9, 0.95, earth, { cd: 2, big: true, rec: 0.7 }) },
    { n: 'รากทะลวงดิน', a: 'roots', p: 2, cd: 5, w: 0.8, ...line(7, 1.7, 1.2, { r: [2.5, 15], au: earth, fan: [-0.42, 0, 0.42] }) }, { n: 'กรงราก', a: 'roots', p: 2, r: [0, 13], cd: 9, w: 0.7, rec: 0.7, hit: (m, g) => { if (!g) return; const x = g.P.x, z = g.P.z; m.tell(x, z, 1.5, 0.85, p => { m.burst(p, earth); cloud(m, p, 1.6, 2.5, earth, { mire: true }); }, { keep: true }); for (let i = 0; i < 6; i++) { const q = around(x, z, 3.1, i / 6 * TAU); m.later(0.35, () => m.tell(...q, 1.05, 0.85, p => m.burst(p, earth), { keep: true })); } } },
    { n: 'ฝนลูกไม้', a: 'slam', r: [4, 16], cd: 8, w: 0.7, rec: 0.6, hit: (m, g) => { for (let i = 0; i < 5; i++) m.later(i * 0.12, () => { const T = m.toTarget(); T && m.lob(...(i ? around(T.P.x, T.P.z, 1 + R() * 2.6) : lead(T, 0.4)), { r: 1.35, t: 1.05, au: heal, look: 'rock', ball: earth, up: 4 }); }); } }] },

  // ---- the red desert, 19 to 26
  scorpion: { name: 'แมงป่องทราย', lv: 19, k: 16, w: 1.05, size: 0.6, tall: 0.5, v: 3.1, stride: 1.1, au: venom, skills: [
    { n: 'หางพิษ', a: 'sting', ...blow(1.7, 1.15, 0.6, venom, { cd: 2.3 }) }, { n: 'มุดทรายโผล่แทง', a: 'sting', p: 2, cd: 9, ...burrow(0.9, 1.5, { r: [2.5, 11] }) }] },
  mummy: { name: 'มัมมี่ผ้าพัน', lv: 21, k: 20, w: 1.15, size: 0.42, tall: 0.72, scale: 1.08, v: 2.2, stride: 1.4, au: shadow, skills: [
    { n: 'ผ้าพันมรณะ', a: 'swing', r: [0, 3.9], cd: 2.4, w: 0.68, rec: 0.5, go: m => m.lane(4.2, 0.95, 0.68 / m.rate), hit: m => { m.lash(4.2, 0.95, silk); } },
    { n: 'คำสาปทราย', a: 'cast', p: 2, r: [2.4, 10], cd: 6, w: 0.6, rec: 0.5, hit: (m, g) => g && m.tell(...lead(g, 0.35), 1.6, 0.95, p => { m.burst(p, shadow); cloud(m, p, 1.7, 2.6, shadow, { mire: true }); }, { keep: true }) }] },
  cactus: { name: 'กระบองเพชรคลั่ง', lv: 23, k: 18, w: 1.1, size: 0.5, tall: 0.58, v: 1.9, stride: 0.9, au: heal, skills: [
    { a: 'burst', ...blow(0.7, 1.4, 0.55, null, { cd: 2.2 }) }, { n: 'หนามรอบทิศ', a: 'burst', p: 3, cd: 5, w: 0.85, armor: true, ...volley(12, 0, { au: heal, v: 8, t: 0.75, look: 'dart' }, { r: [0, 5.6], all: true }) }] },
  elephant: { name: 'ช้างศึกทะเลทราย', lv: 24, k: 82, w: 4, size: 0.95, tall: 1.15, scale: 1.15, v: 2.1, stride: 2.4, strong: true, heavy: true, rare: 110, calm: true, graze: ['stomp', 7], au: earth, skills: [
    { n: 'งวงกวาด', a: 'roar', at: 0.62, r: [0, 3.4], cd: 2.4, w: 0.85, rec: 0.55, armor: true, go: m => { const s = m.side; [-0.85, 0, 0.85].forEach((a, i) => m.tell(...ahead(m, 2.3, a * s), 1.3, (0.8 + i * 0.13) / m.rate, p => m.burst(p, foe))); }, hit: m => m.arena.sound.slash(2, 0.6) },
    { n: 'กระทืบธรณี', a: 'stomp', at: 0.68, p: 2, r: [0, 5], cd: 6.5, w: 1.05, rec: 0.9, armor: true, go: m => { m.arena.sound.trumpet?.(); m.tell(...ahead(m, 0.9), 2.7, 1.05 / m.rate, p => { m.burst(p, earth, true); for (let i = 0; i < 9; i++) { const q = around(p.x, p.z, 4.5, i / 9 * TAU + 0.3); m.later(0.16, () => m.tell(...q, 1.05, 0.62, p => m.burst(p, earth), { keep: true })); } }); } },
    { n: 'พุ่งทะลวงเนินทราย', a: 'roar', p: 3, r: [4.2, 16], cd: 8.5, ...charge(15, 10, { w: 1.1, rec: 0.8, daze: 2.6 }) }] },
  worm: { name: 'ราชันหนอนทราย', lv: 26, k: 450, boss: true, size: 1.2, tall: 1.6, scale: 1.3, v: 0, au: earth, skills: [
    { n: 'รังแมงป่อง', a: 'slam', hp: [0.6, 0.3], ...summon('scorpion', 2, { au: earth }) }, { n: 'ฟาดลำตัว', a: 'slam', r: [0, 5], cd: 1.8, w: 0.95, rec: 0.7, go: m => { for (const [d, r] of [[1.9, 1.5], [3.7, 1.6], [5.5, 1.5]]) m.tell(...ahead(m, d), r, 0.95 / m.rate, p => m.burst(p, earth, d > 3 && d < 4)); } },
    { n: 'พ่นทราย', a: 'spit', p: 2, r: [3, 16], cd: 4, w: 0.7, rec: 0.5, hit: (m, g) => { for (let i = 0; i < 4; i++) m.later(i * 0.15, () => { const T = m.toTarget(); T && m.lob(...(i ? around(T.P.x, T.P.z, 1 + R() * 2) : lead(T, 0.5)), { r: 1.5, t: 0.95, au: earth, look: 'rock', up: 3 }); }); } },
    { n: 'มุดดินกลืนเหยื่อ', a: 'rise', p: 3, cd: 6.5, ...burrow(1.5, 2.8, { r: [2.5, 40], frame: (m, ph, u, f) => f('rise', ph === 0 ? 1 - u : ph === 1 ? 0 : u) }) }, { n: 'ทรายดูด', a: 'spit', r: [2, 14], cd: 12, w: 0.6, rec: 0.5, hit: (m, g) => g && m.tell(g.P.x, g.P.z, 3, 0.9, p => cloud(m, p, 3, 5, earth, { mire: true, dmg: true }), { keep: true }) }] },

  // ---- the snow stairs, 27 to 34
  wolf: { name: 'หมาป่าหิมะ', lv: 27, k: 15, w: 1, size: 0.48, tall: 0.6, v: 4.7, stride: 2.0, gait: 'run', au: frost, skills: [
    { a: 'bite', ...blow(1.05, 1.0, 0.36, null, { cd: 1.3, rec: 0.35 }) }, { n: 'กระโจนขย้ำ', a: 'bite', p: 2, r: [2.4, 6.5], cd: 4, w: 0.45, ...pounce(0.42, 1.1, 1.2, { w: 0.45, reach: 6.5 }) },
    { n: 'หอนเรียกฝูง', a: 'howl', r: [1, 12], cd: 16, w: 0.9, rec: 0.5, hit: m => { m.arena.sound.howl(); for (const q of m.arena.mobs) if (q.alive && q.kind === 'wolf' && Math.hypot(q.x - m.x, q.z - m.z) < 13) { q.fury = 6; q.target ||= m.target; q.arena.vfx.ring(q.x, q.y, q.z, 1.3, frost, 0.4); } } }] },
  frost: { name: 'ภูตเหมันต์', lv: 29, k: 14.5, w: 1.1, size: 0.4, tall: 0.65, float: true, v: 2.5, keep: [3.4, 6.5], au: frost, skills: [
    { n: 'หนามน้ำแข็ง', a: 'cast', p: 2, cd: 3, w: 0.6, ...line(4, 1.6, 1.0, { r: [0, 8], au: frost }) }, { n: 'ลมหนาว', a: 'cast', cd: 5, w: 0.55, ...volley(3, 0.3, { au: frost, v: 7.5, look: 'orb', w: 0.34, mire: 1.6 }, { r: [2, 9] }) }, { n: 'วูบหาย', a: 'cast', cd: 7, p: 4, ...blink('away', { r: [0, 1.9], au: frost }) }] },
  yeti: { name: 'เยติ', lv: 31, k: 25, w: 1.35, size: 0.62, tall: 0.78, scale: 1.08, v: 2.8, stride: 1.7, strong: true, au: frost, skills: [
    { n: 'ทุบน้ำแข็ง', a: 'slam', ...blow(1.5, 1.95, 0.8, frost, { cd: 2.5, armor: true, big: true }) }, { n: 'ขว้างก้อนหิมะ', a: 'lob', p: 2, r: [3.4, 11], cd: 3.6, w: 0.6, rec: 0.5, hit: (m, g) => g && m.lob(...lead(g, 0.45), { r: 1.5, t: 0.95, au: frost, look: 'rock', fn: p => cloud(m, p, 1.4, 2.2, frost, { mire: true }) }) }] },
  mammoth: { name: 'แมมมอธศึก', lv: 34, k: 480, boss: true, size: 1.5, tall: 1.55, scale: 1.35, v: 2.1, stride: 2.6, au: frost, skills: [
    { n: 'แตรศึก', a: 'roar', hp: [0.66, 0.33], ...summon('wolf', 2, { au: frost, act: 0.4 }) }, { n: 'งาเสย', a: 'stomp', ...blow(2.7, 2.6, 0.85, frost, { cd: 2, big: true, rec: 0.6 }) },
    { n: 'พุ่งถล่มผา', a: 'roar', p: 3, r: [4.5, 18], cd: 8, ...charge(15, 11, { w: 1.05, daze: 2.4 }) }, { n: 'กระทืบแผ่นดิน', a: 'stomp', p: 2, r: [0, 9], cd: 7, w: 1.0, rec: 0.8, go: m => m.tell(m.x, m.z, 3.3, 1.0 / m.rate, p => { m.burst(p, frost, true); for (const [d, n, t] of [[5, 7, 0.1], [8, 10, 0.4]]) for (let i = 0; i < n; i++) { const q = around(m.x, m.z, d, i / n * TAU + d); m.later(t, () => m.tell(...q, 1.15, 0.6, p => m.burst(p, frost), { keep: true })); } }) }] },

  // ---- the fire mountain, 35 to 42
  salamander: { name: 'ซาลาแมนเดอร์', lv: 35, k: 18, w: 1.1, size: 0.62, tall: 0.5, v: 3.1, stride: 1.4, au: fire, skills: [
    { n: 'พ่นไฟ', a: 'spit', r: [0, 3.9], cd: 2.7, w: 0.7, act: 0.45, rec: 0.35, go: m => { for (const [d, r] of [[1.4, 0.95], [3.1, 1.4]]) m.tell(...ahead(m, d + 0.3), r, 0.75 / m.rate, p => m.burst(p, fire)); }, run: (m, dt) => m.breathe(dt, fire, 4.2, 0.5) },
    { n: 'ลูกไฟระเบิด', a: 'spit', p: 2, r: [3.4, 10], cd: 5, w: 0.6, rec: 0.5, hit: (m, g) => m.bolt(g ? dir(m, g) : m.h, { au: fire, v: 8.5, look: 'rock', w: 0.5, end: p => cloud(m, p, 1.3, 2.6, fire, { dmg: true }) }) }] },
  imp: { name: 'ภูตเพลิง', lv: 37, k: 15, w: 1.1, size: 0.4, tall: 0.78, fly: true, v: 3.5, keep: [3, 6.2], au: fire, skills: [
    { n: 'ลูกไฟสามสาย', a: 'cast', p: 2, cd: 3, w: 0.55, ...volley(3, 0.28, { au: fire, v: 8.5, look: 'orb', w: 0.36 }, { r: [1.5, 9] }) }, { n: 'ฝนเพลิง', a: 'cast', r: [0, 10], cd: 8, w: 0.7, rec: 0.5, hit: (m, g) => { if (g) for (let i = 0; i < 4; i++) { const q = i ? around(g.P.x, g.P.z, 1.2 + R() * 2) : lead(g, 0.4); m.later(i * 0.14, () => m.rain(...q, 1.1, 0.95, fire)); } } }, { n: 'วาร์ปเพลิง', a: 'cast', cd: 7, p: 4, ...blink('away', { r: [0, 1.7], au: fire }) }] },
  turtle: { name: 'เต่าภูเขาไฟ', lv: 39, k: 26, w: 1.45, size: 0.75, tall: 0.5, v: 1.4, stride: 0.9, strong: true, au: fire, skills: [
    { n: 'กระดองปะทุ', a: 'erupt', p: 2, r: [1.6, 10], cd: 5, w: 0.9, rec: 0.6, armor: true, hit: (m, g) => { for (let i = 0; i < 5; i++) m.later(i * 0.1, () => { const T = m.toTarget(); T && m.lob(...(i ? around(T.P.x, T.P.z, 1 + R() * 2.4) : lead(T, 0.4)), { r: 1.25, t: 1.0, au: fire, look: 'rock', up: 3.6 }); }); } },
    { a: 'erupt', r: [0, 1.8], cd: 3, w: 0.8, rec: 0.5, go: m => m.tell(m.x, m.z, 2.3, 0.8 / m.rate, p => m.burst(p, fire)) }, { n: 'หดกระดอง', cd: 12, when: m => m.hp < m.max * 0.75, ...guard({ act: 2.6 }) }] },
  dragon: { name: 'มังกรปีกเพลิง', lv: 40, k: 84, w: 4.4, size: 0.85, tall: 1.0, scale: 1.1, v: 3.0, stride: 2.1, strong: true, rare: 110, mouth: [1.5, 1.25], au: fire, skills: [
    { n: 'ลมหายใจเพลิง', a: 'breath', p: 2, r: [0, 7.4], cd: 4, w: 0.9, act: 0.8, rec: 0.5, armor: true, at: 0.56, go: m => { for (const [d, r, t] of [[2.2, 1.15, 0], [4.2, 1.6, 0.1], [6.6, 2.1, 0.2]]) m.tell(...ahead(m, d), r, (0.95 + t) / m.rate, p => m.burst(p, fire)); }, run: (m, dt) => m.breathe(dt, fire, 7.4, 0.85) },
    { n: 'ปีกปัดเปลว', a: 'roar', r: [0, 2.4], cd: 5, w: 0.75, rec: 0.5, armor: true, go: m => { m.tell(m.x, m.z, 2.75, 0.75 / m.rate, p => m.burst(p, fire)); m.arena.sound.flap?.(); } },
    { n: 'ทะยานโฉบ', p: 3, r: [2.4, 15], cd: 9.5, w: 0.45, rec: 0.3, ...swoop(3.6, 1.35, 1.0, 2.7, 9, { slam: m => m.arena.quakeAt(m, 0.7), end: m => m.daze(2.3, 'หมดแรงบิน!') }) }] },   // the time to hit it
  drake: { name: 'มังกรเพลิงนิรันดร์', lv: 42, k: 500, boss: true, size: 1.5, tall: 1.4, scale: 1.3, v: 2.5, stride: 2.4, au: fire, skills: [
    { n: 'ฝนอุกกาบาต', a: 'roar', hp: [0.7, 0.4, 0.15], r: [0, 40], w: 0.9, act: 0.5, rec: 0.6, armor: true, hit: (m, g) => { m.arena.sound.roar(); m.arena.quakeAt(m, 0.9); for (let i = 0; i < 11; i++) m.later(0.1 + i * 0.17, () => { const T = m.toTarget(); T && m.rain(...(i % 3 ? around(T.P.x, T.P.z, 1.5 + R() * 4) : lead(T, 0.5)), 1.5, 1.0, fire); }); } },
    { n: 'ลมหายใจมังกร', a: 'breath', p: 2, r: [0.5, 8.5], cd: 4, w: 1.0, act: 0.95, rec: 0.5, go: m => { for (const [d, r, t] of [[2.9, 1.3, 0], [5.2, 1.9, 0.12], [8.2, 2.5, 0.26]]) m.tell(...ahead(m, d), r, (1.05 + t) / m.rate, p => { m.burst(p, fire); if (d > 5) cloud(m, p, r * 0.8, 2.4, fire, { dmg: true }); }); }, run: (m, dt) => m.breathe(dt, fire, 9, 0.9) },
    { n: 'หางฟาด', a: 'roar', plain: true, r: [0, 2.6], cd: 4.5, w: 0.75, act: 0.4, rec: 0.5, go: m => m.tell(m.x, m.z, 3.9, 0.85 / m.rate, p => { m.burst(p, foe, true); }), run: (m, dt) => { m.h += dt * TAU / 0.4; m.dusty(dt, 40, 1.8); } },
    { n: 'ทะยานดิ่งฟ้า', p: 3, r: [3, 26], cd: 11, w: 0.5, rec: 0.55, ...swoop(4.4, 1.65, 1.05, 3.6, 9, { slam: (m, p) => { m.arena.vfx.blast(p.x, p.y, p.z, 4, fire, 1.1); m.arena.quakeAt(m, 1.1); } }) }] },

  // ---- the moonlit graves, 43 to 52
  skeleton: { name: 'โครงกระดูกนักรบ', lv: 43, k: 14, w: 1.05, size: 0.42, tall: 0.78, scale: 1.04, v: 3.3, stride: 1.6, rises: true, au: frost, skills: [
    { a: 'slashA', next: 1, ...blow(1.0, 1.15, 0.4, null, { cd: 1.3, rec: 0.18, arc: -0.2 }) }, { n: 'ฟันผ่าหลุม', a: 'slashC', p: 2, ...blow(1.35, 1.75, 0.72, null, { cd: 4, armor: true, arc: -1.05 }) }] },
  ghost: { name: 'วิญญาณโหยหวน', lv: 45, k: 15, w: 1.1, size: 0.42, tall: 0.62, float: true, v: 2.7, keep: [1.4, 2.6], au: frost, skills: [
    { n: 'โผล่ข้างหลัง', a: 'wail', p: 3, cd: 6, ...blink('behind', { r: [2.4, 11], next: 1 }) }, { n: 'กรีดร้อง', a: 'wail', r: [0, 2.8], cd: 3.2, w: 0.75, rec: 0.5, go: m => m.tell(m.x, m.z, 2.4, 0.75 / m.rate, p => { m.burst(p, frost); m.arena.sound.wail(); cloud(m, p, 1.9, 1.6, shadow, { mire: true }); }) }] },
  bat: { name: 'ค้างคาวโลหิต', lv: 46, k: 11, w: 0.9, size: 0.4, tall: 0.75, fly: true, v: 4.3, keep: [2.2, 3.6], au: foe, skills: [
    { n: 'โฉบดูดเลือด', a: 'dive', r: [0.8, 5.6], cd: 2.6, w: 0.42, act: 0.5, rec: 0.25, go: m => m.lane(5.4, 0.8, 0.42 / m.rate), run: (m, dt) => { m.slide(10.5, dt); if (m.touch(0.75) && !m.fed) { m.fed = true; m.mend(0.25); m.arena.overlay.text(m.x, m.y + 1.8, m.z, 'ดูดเลือด', heal.css, 0.8); } }, end: m => { m.fed = false; } }] },
  mare: { name: 'อาชาวิญญาณ', lv: 47, k: 66, w: 3.6, size: 0.58, tall: 0.85, v: 4.3, stride: 2.2, lope: 4.8, gait: 'run', rare: 110, graze: ['stomp', 1], au: shadow, skills: [
    { a: 'stomp', at: 0.68, ...blow(1.25, 1.45, 0.62, shadow, { cd: 2 }) },
    { n: 'เลือนหาย', a: 'roar', p: 3, cd: 7, ...blink('behind', { r: [2.6, 12], next: 0, over: true /* no ledge is in its way */ }) },
    { n: 'ควบผ่านเงา', a: 'roar', p: 3, r: [3, 12], cd: 6.5, ...charge(13, 15, { w: 0.85, during: (m, u) => m.solve(u * 0.38), hit: m => { m.kt = 0; m.arena.sound.wail(); }, run: (m, dt) => { m.solve(0.38); const s = m.slide(15, dt); m.touch(m.size + 0.5); if ((m.kt -= dt) < 0) { m.kt = 0.2; cloud(m, m, 0.95, 1.3, shadow, { mire: true }); } return !!s; }, /* no wall makes a ghost dizzy */
      end: m => { m.solve(0); if (m.hp < m.max * 0.5 && !m.again) { m.again = true; m.queue(2); } else m.again = false; } }) },   // badly hurt it comes back through the same place
    { n: 'กรีดร้องสะท้าน', a: 'roar', p: 2, r: [0, 4], cd: 6.5, w: 0.9, rec: 0.55, armor: true, go: m => m.tell(m.x, m.z, 3.3, 0.9 / m.rate, p => { m.burst(p, shadow); m.arena.sound.wail(); cloud(m, p, 2.9, 2, shadow, { mire: true }); }) }] },
  warlock: { name: 'นักเวทเงา', lv: 48, k: 18, w: 1.3, size: 0.42, tall: 0.78, scale: 1.05, v: 2.4, stride: 1.4, keep: [4, 7.5], au: shadow, skills: [
    { n: 'กระสุนเงา', a: 'cast', r: [0, 10], cd: 2.3, w: 0.55, rec: 0.4, hit: (m, g) => m.bolt(g ? dir(m, g) : m.h, { au: shadow, v: 6.5, t: 1.7, look: 'orb', w: 0.42, home: 1.4 }) }, { n: 'วงเวทมรณะ', a: 'cast', p: 2, r: [0, 11], cd: 6, w: 0.6, rec: 0.6, hit: (m, g) => { if (g) for (let i = 0; i < 3; i++) m.later(i * 0.35, () => { const T = m.toTarget(); T && m.tell(...lead(T, i ? 0.55 : 0), 1.7, 0.9, p => m.burst(p, shadow, true), { keep: true }); }); } },
    { n: 'ปลุกศพ', a: 'cast', cd: 15, ...summon('skeleton', 1, { r: [2, 12], au: shadow, w: 0.9 }) }] },
  lich: { name: 'ราชาลิชผู้ไร้กาล', lv: 52, k: 520, boss: true, size: 0.95, tall: 1.6, scale: 1.25, float: true, v: 2.0, keep: [3.2, 7.5], au: shadow, skills: [
    { n: 'กองทัพอมตะ', a: 'summon', hp: [0.75, 0.5, 0.25], ...summon('skeleton', 3, { au: shadow }) }, { n: 'หอกวิญญาณ', a: 'cast', p: 2, cd: 2.4, w: 0.6, ...volley(5, 0.2, { au: frost, v: 9.5, look: 'dart', w: 0.2 }, { r: [0, 13] }) },
    { n: 'สุสานกลืนวิญญาณ', a: 'cast', p: 2, r: [0, 13], cd: 6, w: 0.7, rec: 0.6, hit: (m, g) => { if (g) { const x = g.P.x, z = g.P.z, a = R() * TAU; m.tell(x, z, 1.5, 0.95, p => m.burst(p, shadow, true), { keep: true }); for (let j = 1; j < 3; j++) for (let i = 0; i < 4; i++) { const q = around(x, z, j * 2.6, a + i * TAU / 4 + (j - 1) * 0.78); m.later(j * 0.22, () => m.tell(...q, 1.25, 0.9, p => m.burst(p, shadow), { keep: true })); } } } },
    { n: 'วงแหวนมรณะ', a: 'summon', r: [0, 9], cd: 9, w: 0.9, act: 0.7, rec: 0.5, armor: true, hit: m => { m.k = 0; m.kt = 0; }, run: (m, dt) => { if ((m.kt -= dt) < 0 && m.k < 2) { m.kt = 0.45; for (let i = 0; i < 12; i++) m.bolt((i + m.k * 0.5) / 12 * TAU, { au: shadow, v: 6, t: 1.6, look: 'orb', w: 0.36 }); m.k++; } } }, { n: 'ก้าวข้ามมิติ', a: 'cast', p: 4, cd: 6, ...blink('away', { r: [0, 1.8] }) }] },
};
/** the creatures of the lands of the packs in realms.js, made with the moves above */
const kit = { R, AURA, fire, frost, foe, heal, shadow, venom, earth, silk, wind, storm: AURA.storm, holy: AURA.holy, gold: AURA.gold, dir, ahead, lead, around, blow, charge, pounce, volley, line, blink, guard, summon, burrow, swoop, flee, cloud, heightAt, clamp, lerp, angDiff, TAU };
for (const p of FAR) { const K = p.kinds(kit); for (const k in p.who) { const [lv, name, , boss] = p.who[k]; KINDS[k] = { name, lv, ...(boss ? { boss: true } : {}), ...K[k] }; } }
{ const K = small(kit); for (const k in WHO) { const [lv, name] = WHO[k]; KINDS[k] = { name, lv, ...K[k] }; } }
/** the great ones, bosses and mini-bosses alike (but for the mild golem, who walks among those still learning): half as much life again, half as much force in every blow, and a hide that turns aside a third of whatever comes, steel and spells alike
 *  (as if they had half as much life once more). CREW: the strongest of their land, who come when the fight begins, when it is hurt, and again and again for as long as it lasts (WAVE in bout.js). MAD: near the end these lose their temper: every boss but the God, and some of the mini-bosses (FRENZY in bout.js) */
export const STURDY = 1.5, HIDE = 1 - 1 / 1.5, CREW = { king: ['goblin', 1], monolith: ['shade', 2], treant: ['stump', 2], worm: ['mummy', 2], mammoth: ['yeti', 2], drake: ['turtle', 2], lich: ['ghost', 2], tiger: ['panda', 2], arachne: ['mantis', 2], boneking: ['reaper', 2], emperor: ['anubis', 2],
  darkboar: ['goblin', 1], roc: ['goblin', 1], bear: ['stump', 1], toad: ['stump', 1], antlion: ['mummy', 2], lizard: ['cactus', 2], alpha: ['yeti', 1], walrus: ['yeti', 2], cerberus: ['imp', 2], titan: ['turtle', 2], phoenix: ['salamander', 2], scarecrow: ['skeleton', 2], gargoyle: ['bat', 2], dullahan: ['ghost', 2],
  oni: ['panda', 2], ninetail: ['tigerling', 2], loong: ['crane', 2], centipede: ['beetle', 2], maneater: ['mantis', 1], wyrm: ['reaper', 2], headsman: ['dread', 2], minotaur: ['sphinx', 2], sobek: ['djinn', 2], fallen: ['anubis', 2], kraken: ['angler', 2], leviathan: ['tidelord', 2], arbiter: ['acolyte', 2], warchief: ['orcaxe', 2], demonking: ['helmace', 2] },
  MAD = new Set(['king', 'monolith', 'treant', 'worm', 'mammoth', 'drake', 'lich', 'warchief', 'tiger', 'demonking', 'arachne', 'leviathan', 'boneking', 'arbiter', 'emperor', 'darkboar', 'bear', 'alpha', 'cerberus', 'dullahan', 'oni', 'centipede', 'headsman', 'minotaur', 'kraken']), FURY = 1.4;
/** the great ones below this level meet people who are still learning: their guards come as before, and they have no blow for a whole party */
export const EASE = 20;
/** what each of them needs on top [life, force] to be what a great one has to be: nobody of its own level, whatever his trade, fells it alone, and a party does. Measured, not guessed: README, "ความเก่งของบอสและมินิบอส" */
export const RANK = {
  king: [2.65, 2.35], monolith: [1.3, 1.25], treant: [1.12, 1.95], worm: [3.44, 2.3], mammoth: [3.77, 3.49], drake: [3.94, 3.4], lich: [14.49, 2.86], tiger: [1.84, 2.18], arachne: [4.02, 3.14], boneking: [2.03, 2.56], emperor: [4.2, 3.07],
  roc: [7, 1.27], antlion: [5.06, 1.96], walrus: [6.4, 2.92], phoenix: [8.36, 2.83], cerberus: [10.25, 3.46], scarecrow: [6.21, 2.64], oni: [4.83, 1.72], centipede: [9.89, 2.11], headsman: [6.89, 3.33], bear: [3.6, 1.88], lizard: [6.44, 3.37], darkboar: [4.9, 1.74],
  toad: [3.3, 2.07], alpha: [3.99, 2.92], titan: [6.75, 3.35], gargoyle: [8.36, 2.38], ninetail: [6.48, 1.95], maneater: [9.18, 3.02], fallen: [7.2, 3.3], dullahan: [17.82, 3], wyrm: [5.4, 2.62], loong: [7.43, 2.59], minotaur: [4.37, 2.34], sobek: [3.9, 2.56], kraken: [4.73, 2.44], leviathan: [2.7, 2.21], arbiter: [2.46, 2.16], warchief: [3.22, 3.48], demonking: [4.6, 4.2] };
/** [level, so many times its life] of a helper of the great one K of level lv: its guards are picked ones, the others it calls are as everywhere */
export const helper = (kind, K, lv, guard) => guard && K.lv >= EASE ? [Math.max(1, lv - GUARD.below), lv < GUARD.from ? GUARD.life : GUARD.more] : [Math.min(KINDS[kind].lv, lv), 1];
/** and everybody else in the wild: a quarter more life, a quarter more force in blows and skills, and a hide as if they had a quarter more life once again */
export const TOUGH = 1.25, PELT = 1 - 1 / TOUGH;
for (const k in KINDS) { const K = KINDS[k]; if (K.mild) { K.def = PELT; continue; } if (!K.boss && !K.mini) { K.k *= TOUGH; K.dmg = (K.dmg || 1) * TOUGH; K.def = PELT; continue; } K.k *= STURDY; { const [life, force] = RANK[k] || [1, 1]; K.k *= life; K.dmg = (K.dmg || 1) * STURDY * FORCE * force; } if (K.v) K.v *= SWIFT; K.heart = K.god ? HEART : K.boss ? PULSE.boss : PULSE.mini; K.def = HIDE; /* a plain blow gives no sign on the ground, only the great moves do: one has to watch its hands */ K.skills?.forEach(s => { if (!s.hp && (s.plain ?? (s.cd || 0) <= 2.4)) s.plain = true; }); K.mad = MAD.has(k); const C = CREW[k]; if (!C || !K.skills) continue; const has = K.skills.map(s => s.a);
  /* last of all, so that the numbers of the others stay: pages tell each other a skill by its number */ K.skills = [...K.skills, { n: 'เรียกองครักษ์', a: ['roar', 'howl', 'summon', 'cast'].find(a => has.includes(a)) || has.find(Boolean), hp: K.lv < EASE ? K.boss ? [0.93, 0.45] : [0.93] : K.boss ? [0.93, 0.6, 0.3] : [0.93, 0.45], ...summon(C[0], C[1], { au: K.au, w: 0.7, rec: 0.5, then: m => { m.waveT = m.arena.time; } }) }]; }
/* and what every great one does to whoever shoots at it from where it cannot come (siege.js); behind all others for the same reason */ for (const k in KINDS) { const K = KINDS[k]; if ((K.boss || K.mini) && !K.mild && K.skills) K.skills = [...K.skills, ...answers(K, CREW[k]), ...(K.god || K.lv < EASE ? [] : [throng(K)])]; }
/* behind those again: the guards that keep coming, and what it does out of its mind */ for (const k in KINDS) { const K = KINDS[k]; if (!(K.boss || K.mini) || K.mild || !K.skills || !CREW[k]) continue; const t = K.mad && K.lv >= EASE && trample(K); K.skills = [...K.skills, waves(K, CREW[k], K.lv < EASE), ...(t ? [t] : [])]; }
/** how the ordinary ones behave: calm = harms nobody who does not harm it, kin = comes to help when one of its own is beaten close by, sense = goes for whoever uses a skill
 *  near it. Whoever is not calm goes for everybody who comes near. In the first land nearly all are calm; the higher the land, the fewer. The great ones are left out */
export const HABIT = { calm: 'slime boar wasp crab shroom stump steed cactus elephant frost turtle medusa puffer hermit panda hare hedgehog ram otter armadillo jadelion', kin: 'wasp goblin wolf bat seahorse pirate monkey triton brood shark bonehound orcaxe orcbrute tidelord anubis meerkat hyena crow scarab', sense: 'mummy frost imp ghost warlock medusa eel siren moth angler reaper djinn lampghost charwood cocoon orcseer evileye' };
/** metres: so near one hears another of its kind, so near one feels a skill */
export const AID = 7, SENSE = 10;
for (const w in HABIT) for (const k of HABIT[w].split(' ')) { if (!KINDS[k] || KINDS[k].boss || KINDS[k].mini) throw new Error('habit: ' + k); KINDS[k][w] = true; }
for (const k in LEAVES) for (const i in LEAVES[k]) { const s = KINDS[k]?.skills?.[i]; if (s) s.ill ||= LEAVES[k][i]; }
/** in words, for the book */
export const habits = k => [KINDS[k].calm ? 'ไม่ตีก่อน' : 'ตีก่อนเมื่อเข้าใกล้', KINDS[k].kin && 'ช่วยพวกเดียวกัน', KINDS[k].sense && 'ไวต่อสกิล'].filter(Boolean);
/** health of a kind at a level, and what it is worth */
export const lifeOf = (k, lv) => k.k * (16 + 4 * lv);
export const worth = (k, lv, by = toil) => k.boss ? by(lv) * 1.2 : k.mini ? by(lv) * 0.54 : by(lv) / 15 * k.w;
