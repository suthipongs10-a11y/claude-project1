// What the great ones do to somebody who shoots at them from where they cannot come: from a ledge, a roof, the far side of a chasm, behind a wall. They used to stand below as a
// target until they fell. Now they feel it (Mob.brood in mobs.js: baffled = the seconds this has been going on) and answer, in this order of liking: they leap to where he stands; they
// call down stones upon him, so that he cannot stay on a ledge that is too narrow for them; and they send their guards, who come out beside him.
// All of these are great moves: red circles, time enough to get away. On flat and open ground none of them is ever used, so the measured strength of the great ones (RANK) is not touched.
// Whoever shoots out of a camp, or from outside the ground of one that never leaves its own (K.den), does it no harm at all (beyond): nobody may hunt him there.
import { AURA } from './kinds.js';
import { inTown } from './map.js';
import { FRENZY, LONE, SWIFT, WAVE } from './bout.js';

/** home: m from its lair, no further will it leap (the server takes it home at 60); sore: s, so long it remembers a blow */
export const SIEGE = { home: 50, sore: 2.5 };
/** is P where the great one m may not go? */
export const beyond = (m, P, inTown) => inTown(P.x, P.z) || !!m.K.den && Math.hypot(P.x - m.hx, P.z - m.hz) > m.K.den;

/** the blow for a whole party: stones come down on everybody at once who stands near it, and again where he is going. Every page does this for whoever plays there and for whoever he sees, so nobody has to send anything.
 *  All of them show red and can be walked out of, and breaking into the move (poise.js) stops it. throng: m, so near; most: so many at the most */
export const THRONG = { r: 17, most: 8, cd: 11 };
const everybody = m => { const A = m.arena, men = A.wild?.h?.crowd?.men, L = [...A.fighters.filter(f => f.P.hearts && !f.unseen && !inTown(f.P.x, f.P.z)).map(f => f.P)]; if (men) for (const q of men.values()) if (q.steps?.length /* still in this land */ && q.f?.P.hearts && !inTown(q.f.P.x, q.f.P.z)) L.push(q.f.P); return L.map(P => [Math.hypot(P.x - m.x, P.z - m.z), P]).filter(q => q[0] < THRONG.r).sort((a, b) => a[0] - b[0]).slice(0, THRONG.most).map(q => q[1]); };
/** is there only one who fights the boss m? The page sees everybody around, so nobody has to send anything */
export const alone = m => { const A = m.arena, men = A.wild?.h?.crowd?.men; if (A.fighters.length > 1) return false; if (men) for (const q of men.values()) { const s = q.steps?.at(-1); if (s && Math.hypot(s[1] - m.x, s[3] - m.z) < LONE.near) return false; } return true; };
export function throng(K) { const L = K.skills, call = L.find(s => /^(cast|summon|roar|howl|throw|spit|roots|nova|gust)$/.test(s.a)) || L.find(s => !s.hp), au = K.au || AURA.foe;
  return { n: 'ถล่มทั้งกลุ่ม', mass: true, a: call.a, p: 3, r: [0, THRONG.r], cd: THRONG.cd, w: 0.8, rec: 0.6, armor: true, hit: m => { m.arena.sound.roar(); m.arena.vfx.ring(m.x, m.y, m.z, 4, au, 0.6); for (const t of [0, 0.7]) m.later(t, () => { for (const P of everybody(m)) m.rain(P.x + (P.vx || 0) * t * 0.7, P.z + (P.vz || 0) * t * 0.7, 1.7, 0.9, au, P.y); }); } }; }

/** s between two times its guards come, and how many then. n: how many it has (CREW), men: how many fight it. Page and server count alike */
export const wavesOf = (K, mad, soft) => WAVE[K.boss ? 'boss' : 'mini'] * (soft ? WAVE.ease : 1) / (mad ? FRENZY.cool : 1);
export const guardsOf = (n, mad, men) => n + (mad ? 1 : 0) + (men >= WAVE.crowd ? 1 : 0);
/** they come again and again. Breaking into the call (poise.js) keeps them away for that time */
export function waves(K, crew, soft) { const L = K.skills, call = L.find(s => /^(roar|howl|summon|cast)$/.test(s.a)) || L.find(s => !s.hp), au = K.au || AURA.foe;
  return { n: 'เรียกองครักษ์', wave: true, a: call.a, p: 60, r: [0, 26], cd: wavesOf(K, false, soft) * SWIFT * 0.4, w: 0.7, rec: 0.4, armor: true, when: m => { const A = m.arena; m.waveT ??= A.time; return A.time - m.waveT > wavesOf(K, m.mad, soft) && A.mobs.reduce((n, q) => n + (q.alive && q.minion && Math.hypot(q.x - m.x, q.z - m.z) < 45 ? 1 : 0), 0) < (m.mad ? WAVE.wild : WAVE.most); },
    hit: m => { const A = m.arena; m.waveT = A.time; A.sound.roar(); A.vfx.ring(m.x, m.y, m.z, 4, au, 0.6); A.quakeAt(m, 0.6); A.call(m, crew[0], guardsOf(crew[1], m.mad, A.fighters.length), 2); } }; }
/** out of its mind it leaps from one to the next, three times running: whoever stands close together gets it together. Red circles that stay where they are, so there is always a way out.
 *  The one it leaps at is chosen by the page that leads it, and told to all the others like the place of any other move */
export const SPREE = 3;
const prey = (m, r) => { const L = everybody(m).filter(P => { const d = Math.hypot(P.x - m.x, P.z - m.z); return d < r && Math.abs(P.y - m.y) < 2.4 && !beyond(m, P, inTown) && (P === m.target?.P || Math.hypot(P.x - m.hx, P.z - m.hz) < 28 /* further from its lair it is after nobody who may have no part in this */); }), O = L.filter(P => P !== m.trod); return m.trod = O.length ? O[Math.floor(Math.random() * O.length)] : L[0] || null; };
export function trample(K) { const jump = leapIn(K.skills), au = K.au || AURA.foe, W = 0.5, T = 0.6, reach = 13, r = Math.min(3.2, 1.6 + K.size); if (!K.v && !/^(hop|leap)$/.test(jump.a)) return null; const s = { n: 'ไล่กระทืบ', mad: true, a: jump.a, ...(jump.run && jump.loop ? { loop: jump.loop } : {}), p: 5, r: [0, reach], cd: 9, w: W, act: T, at: 0.5, rec: 0.25, armor: true, whom: m => prey(m, reach),
    go: (m, g) => { const t = 0.75 * T / m.rate, x = g.P.x + (g.P.vx || 0) * t - m.x, z = g.P.z + (g.P.vz || 0) * t - m.z, k = Math.min(1, reach / (Math.hypot(x, z) || 1)), [X, Z] = m.footing(m.x + x * k, m.z + z * k); m.aim(X, Z); m.leapTo = [X, Z]; m.tell(X, Z, r, (W + T) / m.rate, p => m.burst(p, au, true)); },
    run: (m, dt, u) => { m.arcTo(u, 2.4); }, end: m => { m.touchDown(); if (m.puppet) return; /* whoever leads it leaps again, not those who watch */ m.spree = (m.spree || 0) + 1; if (m.mad && m.spree < SPREE) m.nextSk = K.skills.indexOf(s); else m.spree = 0; } }; return s; }
const leapIn = L => L.find(s => s.run && /^(hop|leap|pounce)$/.test(s.a)) || L.find(s => s.run && /^(smash|slam|fly|chop|slash|claw)$/.test(s.a)) || L.find(s => /^(slam|stomp|smash|chop|slash|claw|swipe)$/.test(s.a)) || L.find(s => !s.hp);

/** the skills themselves, for beasts.js. siege = so many seconds it has to be baffled first. K: its kind, crew: [who, how many] its guards */
export function answers(K, crew) {
  const L = K.skills, jump = leapIn(L), call = L.find(s => /^(cast|summon|roar|howl|throw|spit|roots|nova|gust)$/.test(s.a)) || L.find(s => !s.hp), au = K.au || AURA.foe, W = 0.85, T = 0.8, r = Math.min(3.4, 1.7 + K.size), out = [];
  /* what is rooted to the ground does not leap */ if (K.v || /^(hop|leap)$/.test(jump.a)) out.push({ n: 'กระโจนไปหา', a: jump.a, ...(jump.run && jump.loop ? { loop: jump.loop } : {}), siege: 1.4, p: 4, r: [0, 20], cd: 7, w: W, act: T, at: 0.5, rec: 0.7, armor: true, when: (m, g) => g.P.state === 'ground' && !!m.ledge(g.P),
    go: (m, g) => { const [x, z, y] = m.ledge(g.P) || [...m.footing(g.P.x, g.P.z, g.P.y), g.P.y]; m.top = y; m.aim(x, z); m.leapTo = [x, z]; m.tell(x, z, r, (W + T) / m.rate, p => m.burst(p, au, true), { y }); }, run: (m, dt, u) => { m.arcTo(u, 2.6, m.top); }, end: m => { m.touchDown(); m.baffled = 0; /* it is there now */ } });
  out.push({ n: 'ถล่มจากฟ้า', a: call.a, siege: 1.4, p: 2, r: [0, 26], cd: 5, w: 0.7, rec: 0.8, armor: true, hit: (m, g) => { const P = m.target?.P || g?.P; if (!P) return; /* onto him, then to where he is going, then to either side: whoever keeps moving gets away. The last one burns on where he stood */ [[0, 0], [0.55, 0.5], [1.1, 0]].forEach(([t, ahead], i) => m.later(t, () => { const x = P.x + (P.vx || 0) * ahead, z = P.z + (P.vz || 0) * ahead; m.rain(x, z, 1.7, 0.85, au, P.y, i === 2 ? p => m.arena.pool(m, p.x, p.z, 1.5, 3.5, au, { dmg: true, top: p.y }) : undefined); })); } });
  if (crew) out.push({ n: 'ส่งองครักษ์ไปล้อม', a: call.a, siege: 3.5, p: 5, r: [0, 26], cd: 30, w: 0.7, rec: 0.5, armor: true, hit: m => { m.arena.sound.roar(); m.arena.vfx.ring(m.x, m.y, m.z, 4, au, 0.6); m.arena.quakeAt(m, 0.6); m.arena.call(m, crew[0], crew[1], true); } });
  return out; }
