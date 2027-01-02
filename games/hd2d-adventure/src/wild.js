// The foes of the game's own server on this page: one and the same for everybody who looks. The server (server/wild.mjs, the words are listed there) knows who
// is alive, how much life is left and who gets what; how a foe walks and strikes is played by exactly one page, its owner. Here is what lies between the two:
// bodies come and go as he says, blows are felt at once and told in small bundles, and the foes of other pages glide and strike as their owners tell.
// Loaded together with link.js; without a server nobody loads this file, and the Director of mobs.js does all of it by himself.
import { KINDS } from './beasts.js';
import { heightAt } from './map.js';
import { groundAt } from './player.js';
import { AURA, T } from './vfx.js';
import { NEAR } from './minis.js';
import { FLIGHT, rested } from './mobs.js';
import { WILD } from './places.js';
import { MUD, MANA } from './bout.js';
import { roomOf } from './trade.js';
import { FOIL } from './poise.js';
import { gift } from './mvp.js';
import { clamp, TAU } from './util.js';

const R = Math.random, sec = () => performance.now() / 1000, r2 = v => Math.round(v * 100) / 100 || 0, r3 = v => Math.round(v * 1000) / 1000 || 0;
const IN = 52, OUT = 64 /* metres: from how near a foe has a body here, and up to where it keeps it */, FAR = 1.1 /* great ones are seen from a little further away; the server tells of a place up to 73 m */, SAY = 0.125, BLOWS = 0.1, WORD = 0.9 /* seconds: so often at least a foe of mine is told of */, REEL = 2.2 /* seconds a foe without life waits at most for the server's word */;
/** what lies on a foe for a while: [word on the wire, seconds left, set it] */
const MARKS = [['chill', m => m.chill, (m, k, s) => { m.chill = Math.max(m.chill, s); }], ['weak', (m, t) => m.weakT - t, (m, k, s, t) => { m.weakT = Math.max(m.weakT || 0, t + s); }], ['crack', (m, t) => m.crackT - t, (m, k, s, t) => { m.crackK = t < m.crackT ? Math.max(m.crackK, k) : k; m.crackT = Math.max(m.crackT, t + s); }, m => m.crackK],
  /* what the crystals of two great ones leave on a foe (soulfight.js): it takes more from everybody, it strikes softer */ ['judge', (m, t) => m.judgeT - t, (m, k, s, t) => { m.judgeK = Math.min(0.1, k); m.judgeT = Math.max(m.judgeT, t + Math.min(s, 4)); }, m => m.judgeK], ['frail', (m, t) => m.frailT - t, (m, k, s, t) => { const v = Math.min(0.15, k); if (m.frailT > t && v < m.frailK) return; /* the weaker one never takes the place of the stronger one */ m.frailT = m.frailT > t && v === m.frailK ? Math.max(m.frailT, t + Math.min(s, 4)) : t + Math.min(s, 4); m.frailK = v; }, m => m.frailK],
  ['bound', (m, t) => m.boundT - t, (m, k, s, t) => { m.boundT = Math.max(m.boundT, t + s); if (m.sk && m.mine) m.drop(); }], ['burn', m => m.burn, (m, k, s, t, far) => { if (m.burn > 0) return; m.burn = s; m.burnBy = far; m.burnAu = k === 2 ? AURA.venom : AURA.fire; }, m => m.burnAu?.id === 'venom' ? 2 : 1]];
/** the same dice for all pages, from the number of a foe */
const dice = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class Wild {
  constructor(h, link) {
    Object.assign(this, { h, link, rows: new Map(), l: null, now: sec(), blows: [] /* told, not yet counted: [n, Map(foe -> life)] */, heap: new Map(), marks: [], deeds: new Map(), n: 0, blowT: 0, sayT: 0, askT: 0, next: {}, at: {}, crew: '', crewT: 0, falls: new Map() });
    /* somebody else as a target while his body is still being dressed */ this.stub = { far: true, P: { x: 0, y: 0, z: 0, vx: 0, vz: 0, hearts: 1, max: 1, state: 'ground' } }; for (const t of ['wl', 'wk', 'wb', 'wm', 'wh', 'ws', 'wp', 'wn', 'wf', 'wr', 'wx', 'wv', 'wz', 'wj', 'won']) link.listen(t, q => this[t](q)); }
  /** the foes of this land are those of the server */
  get on() { return !!(this.h.led && this.h.playing); }
  get me() { return this.link.net.peer; }
  /** the number of a body on the field; null = it belongs to nobody but this page */
  foe(m) { return m?.row?.i ?? null; }
  out(q) { return this.link.net.out(q); }

  /** the traveller has gone home, or plays without the server: nothing of his is left standing here */
  rest() { if (this.l === null) return; this.l = null; for (const r of this.rows.values()) if (r.m && r.m.row === r) { r.m.row = null; if (r.m.alive) r.m.vanish(); } this.rows.clear(); this.blows = []; this.heap.clear(); this.marks = []; this.deeds.clear(); this.askT = 0; }

  // ---- what the server says
  row(q, born = false) { const [i, kind, lv, hp, max, x, z, h, p, g, f, hx, hz, home] = q; return { i, kind, lv, hp, max, x, z, h, p, g, f, hx, hz, home, mine: p === this.me, born, m: null, told: { x, z, h, at: 0 }, did: {}, K: KINDS[kind], sent: 0, seen: {} }; }
  /** everything that is here. What already has a body keeps it: after a broken line nothing flickers */
  wl(q) {
    const old = this.rows; this.rows = new Map(); this.l = q.l; this.blows = []; this.heap.clear(); this.marks = []; this.next = {}; this.at = {}; this.wk(q);
    for (const e of q.m) { const r = this.row(e), o = old.get(r.i); if (!r.K) continue; this.rows.set(r.i, r); if (o?.m && o.m.row === o) { r.m = o.m; r.did = o.did; old.delete(r.i); r.m.row = r; this.life(r); this.owned(r); } else this.settle(r); }
    for (const r of old.values()) if (r.m?.row === r) this.lose(r); }
  wk(q) { const t = Date.now(); for (const k in q.n || {}) this.next[k] = t + q.n[k]; Object.assign(this.at, q.at); }
  wb(q) { for (const e of q.m) { const r = this.row(e, true); if (!r.K || this.rows.has(r.i)) continue; r.late = this.now + 3; this.rows.set(r.i, r); this.settle(r); if (r.K.boss || r.K.mini) this.next[r.kind] = 0; } }
  /** newly put down by the server, who knows no trees and no cliffs: good ground near by, on all pages the same */
  settle(r) { if (!(r.f & 16) || this.l !== this.h.land.id) return; const s = String(r.home)[0]; if (s !== 'L') { const [x, z] = this.h.director.spot(r.x, r.z, s === 'G' ? 2 : s === 'M' ? 2.6 : 3.2, dice(r.i)); r.x = r.told.x = x; r.z = r.told.z = z; r.hx = x; r.hz = z; } }
  wm(q) { const t = sec(); for (const [i, x, z, h] of q.m) { const r = this.rows.get(i); if (!r || r.mine) continue; r.x = x; r.z = z; r.f &= ~16; Object.assign(r.told, { x, z, h, at: t }); } }
  wh(q) {
    if (q.n !== undefined) this.blows = this.blows.filter(b => b[0] > q.n); for (const [i, hp, max] of q.m) { const r = this.rows.get(i); if (!r) continue; const less = r.hp - hp; r.hp = hp; r.max = max; const m = r.m; if (!m?.alive) continue; const was = m.hp; this.life(r); if (less > 0 && was - m.hp > 0.5) { /* that was somebody else */ m.seen = 4; m.flash = Math.max(m.flash, 0.1); m.kick = Math.min(m.kick, 0.86); } if (hp >= max && !m.target) { m.did = {}; r.did = {}; m.roars = 0; m.poise = null; m.waveT = undefined; } }
    if (q.n !== undefined) /* what was not worth so much there */ for (const r of this.rows.values()) if (r.m?.alive && r.m.hp < r.hp) this.life(r); }
  /** the life to show: the server's, less my own blows he has not counted yet */
  life(r) { const m = r.m; let v = this.heap.get(r.i)?.life || 0; for (const [, b] of this.blows) v += b.get(r.i) || 0; m.max = r.max; if (!(m.fallT > 0 && r.hp - v <= 0)) { m.hp = r.hp - v; if (m.hp > 0) { m.fallT = 0; m.wet = false; } else if (r.hp > 0 && !(m.fallT > 0)) m.hp = Math.min(r.hp, m.max * 0.01); } }
  /** its owner begins a move: here it begins, too, at the same foe */
  ws(q) {
    const r = this.rows.get(q.i); if (!r || r.mine) return; Object.assign(r.told, { x: q.x, z: q.z, h: q.h, at: sec() }); r.x = q.x; r.z = q.z; r.g = q.g; const m = r.m, s = q.s, d = Array.isArray(q.d) ? q.d : [], [a, b, c, e] = d, L = r.K.skills; if (L?.[s]?.hp) r.did[s] = (r.did[s] || 0) + 1; if (s === 38) r.did.roars = (r.did.roars || 0) + 1; if (!m?.alive) return; this.aim(r); m.wait = 0;
    if (s === 63) return m.sk || m.st === 'wind' ? L ? m.drop() : (m.stopWarn(), m.st = 'hunt') : undefined; m.stun = 0; m.h = q.h;
    if (s < 32) { if (!L?.[s] || !m.meta) return; if (m.sk) m.drop(); const t = m.target?.P; let g = m.toTarget(); if (d.length > 3) { const dx = a - m.x, dz = b - m.z, l = Math.hypot(dx, dz) || 1; g = { dx: dx / l, dz: dz / l, d: l, dy: t ? t.y - m.y : 0, P: { x: a, z: b, y: t?.y ?? m.y, vx: c, vz: e, hearts: 1, state: 'ground' } }; } if (s !== 0 && g === null && !L[s].hp) return; m.begin(s, g, m.chill > 0 ? MUD[+m.great] : 1); m.h = q.h; if (m.drawn && d.length > 3 && t && Math.hypot(a - t.x, b - t.z) > 3) m.drawn = null; /* it is after a companion nobody sees here: what it has drawn stays where it was said */ return; }
    if (r.kind === 'slime') { if (s === 39 && !m.air) { m.a = 0; m.vx = a || 0; m.vz = b || 0; m.vy = 5.2; m.air = true; m.from = m.y; m.bite = true; } return; }
    if (r.kind === 'shade') { m.stopWarn(); if (s === 34) { m.st = 'fade'; m.w = 0; m.moved = false; m.arena.vfx.motes(m.x, m.y, m.z, 0.5, AURA.foe, 14, 2); } else if (s === 35) { m.moved = true; m.put(a, b); m.arena.vfx.beam(m.x, m.y, m.z, 0.6, 2.6, AURA.foe, 0.4); m.arena.vfx.motes(m.x, m.y, m.z, 0.5, AURA.foe, 12, 2); } else if (s === 32 || s === 33) { m.big = s === 33; m.st = 'wind'; m.w = 0; m.wd = m.big ? 0.85 : 0.55; m.cx = a; m.cz = b; m.warn(a, b, m.big ? 2.0 : 1.55, m.wd / (m.chill > 0 ? 0.45 : 1)); m.sprite.u.uSolve.value = 0; } return; }
    if (r.kind !== 'golem') return; if (s === 36) { m.stopWarn(); m.st = 'wind'; m.hard = false; m.w = 0; m.wd = clamp(c || 1.25, 0.5, 2); m.cx = a; m.cz = b; m.warn(a, b, 4.0, m.wd); } else if (s === 37) { m.stopWarn(); m.st = 'leap'; m.hard = true; m.w = 0; m.lx = m.x; m.lz = m.z; m.ly = m.y; m.cx = a; m.cz = b; m.cy = groundAt(a, b, (m.target?.P.y ?? m.y) + 0.5).h; const y = m.y; m.y = m.cy; m.warn(a, b, 4.2, FLIGHT); m.y = y; } else if (s === 38) { m.stopWarn(); m.st = 'roar'; m.w = 0; m.called = false; m.roars = (m.roars || 0) + 1; } }
  /** somebody else's blow threw it, or left something on it */
  wp(q) {
    const r = this.rows.get(q.i), m = r?.m; if (!m?.alive) return; const A = this.h.arena, o = q.p === this.me ? A.hero /* mine since that very blow */ : this.h.crowd.men.get(q.p)?.f || this.stub; m.seen = 4; if (r.mine) { if (q.v && !m.heavy) { m.push(q.v[0], q.v[1], q.v[2], o); m.thrown = o; } if (q.u > 0) { if (m.heavy) m.daze(Math.min(q.u, 4)); else if (q.u > 0.7 && m.sk) m.daze(q.u); else m.stun = Math.max(m.stun, q.u); } }
    for (const [k, v, s] of q.f || []) { const M = MARKS.find(e => e[0] === k); if (!M || !(s > 0)) continue; M[2](m, v, Math.min(s, 20), A.time, this.stub); r.seen[k] = M[1](m, A.time); } }
  wn(q) { const r = this.rows.get(q.i); if (!r) return; r.p = q.p; r.g = q.g; this.owned(r); }
  /** who moves it from now on. It goes on from where it stands, in the middle of whatever it does */
  owned(r) {
    const was = r.mine, m = r.m, A = this.h.arena; r.mine = r.p === this.me; if (!m?.alive) return; if (r.mine) { r.sent = 0; if (r.g === this.me && (!m.target || m.target.far || !A.fighters.includes(m.target))) m.target = A.hero; else if (!r.g || m.target?.far) m.target = m.target && A.fighters.includes(m.target) ? m.target : r.g === this.me ? A.hero : null; if (!was) { m.cool = Math.max(m.cool, 0.35); m.nextSk = null; m.spree = 0; /* what it had queued while I only watched */ m.bored = 0; m.did = { ...r.did, ...m.did }; for (const i in r.did) if (r.did[i] > (m.did[i] || 0)) m.did[i] = r.did[i]; /* what it has done for the one before me is not done again */ m.roars = Math.max(m.roars || 0, r.did.roars || 0); m.lost = 0; } if (r.g === this.me) m.bored = 0; }
    else if (was) { Object.assign(r.told, { x: m.x, z: m.z, h: m.h, at: 0 }); m.gv = 0; Object.assign(r.did, m.did); } }
  wf(q) { const r = this.rows.get(q.i); if (r) r.f = q.f; }
  wr(q) { const r = this.rows.get(q.i); if (!r) return; r.hp = q.hp; r.max = q.max; r.f |= 2; for (const [, b] of this.blows) b.delete(r.i); this.heap.delete(r.i); const m = r.m; if (!m?.alive) return; m.risen = 1; m.max = q.max; m.hp = q.hp; m.fallT = 0; m.wet = false; m.drop(); m.rising = 1.3; m.stun = 0; m.air = false; m.arena.overlay.text(m.x, m.y + 1.9, m.z, 'ลุกขึ้นอีกครั้ง', '#c8e6ff', 0.95); m.arena.vfx.motes(m.x, m.y, m.z, 0.5, AURA.frost, 14, 2); }
  /** somebody has broken into its big move (k 1), rolled through its blow (2) or dealt the last one while it lay there (3); r: 0 = that did not count, 2 = it falls. v = how full the bar is, n = its falls so far */
  wj(q) {
    const m = this.rows.get(q.i)?.m, A = this.h.arena; if (!m?.alive) return; const S = A.steady(m), t = A.beat, own = q.p === this.me; if (!q.r) { if (q.w > 0) S.foilT = t - FOIL.wait * 1000 + q.w; return; } S.falls = q.n; if (q.r !== 2) S.v = q.v * S.need;
    const f = own ? A.hero : this.h.crowd.men.get(q.p)?.f; if (q.k === 1) { const late = t - S.foilT < 900 /* here it is broken already */; if (q.r !== 3) S.foilT = t; if (!own && !late) { if (f) A.broken(m, f); m.foiled(); } else if (m.mine && m.wound) m.foiled(); } else if (q.k === 3 && !own) { const y = m.y + m.tall * m.scale; A.vfx.star(m.x, y, m.z, 1.4, f?.aura || AURA.gold, 0.2); A.vfx.ring(m.x, m.y, m.z, 1.6 + m.size, f?.aura || AURA.gold, 0.35); }
    if (q.r === 2) { S.v = 0; S.end = t + FOIL.down * 1000; S.done.clear(); A.topple(m); } }
  duel(m, k) { this.out({ t: 'wj', i: m.row.i, k }); }
  /** it fell */
  wx(q) {
    const r = this.rows.get(q.i), K = KINDS[q.k]; if (!K) return; this.rows.delete(q.i); for (const [, b] of this.blows) b.delete(q.i); this.heap.delete(q.i); const h = this.h, A = h.arena, m = r?.m && r.m.row === r ? r.m : null, mine = q.p === this.me, great = !!(K.boss || K.mini), L = (q.r || []).map(e => ({ ...e, id: String(e.id), me: e.peer === this.me && !e.bot })), part = mine || L.some(e => e.peer === this.me);
    if (q.back !== undefined) this.next[q.k] = Date.now() + q.back; const c = typeof r?.home === 'number' ? h.director.camps[r.home] : null; if (c) c.back.push(h.arena.time + (K.rare || WILD.camp)); this.falls.set(q.i, this.now); if (this.falls.size > 60) this.falls.delete(this.falls.keys().next().value);
    const y = m ? m.y : heightAt(q.x, q.z), near = Math.hypot(h.P.x - q.x, h.P.z - q.z) < 40, f = mine ? m?.felledBy || A.hero : h.crowd.men.get(q.p)?.f || this.stub; if (part) { A.kills++; if (mine) { f.charge?.(7); f.refund?.((f.thrifty ? MANA.kill : 5) + (f.gear?.feast || 0)); A.soul?.fell(); } }
    if (m) { m.fallT = 0; m.felledBy = null; m.die(); if (near) { const V = h.vfx; V.motes(m.x, m.y, m.z, 0.6, AURA.foe, 16, 2.6); V.burst(m.x, y + 0.5, m.z, f.aura || AURA.foe, 16, 5); if (f.soft !== undefined) A.soundOf(f).pop(); } }
    if (!great) return; const l = h.director.lairs.find(l => l.kind === q.k); if (l) l.goal = null; if (part) { if (K.mini) { h.hud.banner(`ล้ม${K.name}ได้แล้ว`, '#ffb45a', 2.4); h.sound.chest(); A.slow = 0.4; } else { h.hud.banner(`ปราบ${K.name}สำเร็จ`, AURA.gold.css, 2.8); h.sound.win(); A.slow = 0.7; } } if (L.length && near) h.mvp?.over({ kind: q.k, name: K.name, boss: !!K.boss, mini: !!K.mini, great: true, x: q.x, y, z: q.z }, L); }
  /** gone without a fall */
  wv(q) { for (const i of q.m) { const r = this.rows.get(i); if (!r) continue; this.rows.delete(i); this.heap.delete(i); this.lose(r, String(r.home)[0] === 'M' && this.falls.has(+String(r.home).slice(1))); } }
  /** the body goes. fell = its master fell, and it falls with him */
  lose(r, fell) { const m = r.m; r.m = null; if (!m || m.row !== r) return; m.row = null; if (Object.hasOwn(m, 'update')) return; /* it hangs in an orb: catch.js puts it away when the scene is over */ if (!m.alive) return; const near = Math.hypot(m.x - this.h.P.x, m.z - this.h.P.z) < 40; if (fell && near) { const V = this.h.vfx; m.die(); V.motes(m.x, m.y, m.z, 0.6, AURA.foe, 16, 2.6); V.burst(m.x, m.y + 0.5, m.z, AURA.foe, 16, 5); } else { if (near && !m.under) m.puff(); m.vanish(); } }
  wz(q) { const r = this.rows.get(q.i); if (!r) return; r.x = q.x; r.z = q.z; Object.assign(r.told, { x: q.x, z: q.z, at: sec() }); const m = r.m; if (!m?.alive) return; if (m.sk) m.drop(); m.free = m.air = m.wet = false /* the water has given it back */; m.lp = null; m.vx = m.vz = 0; m.put(q.x, q.z); m.puff(); }

  /** what I got for a foe. It is in the bag already (acts); here is only what there is to see: lights that fly, things that lie there for a moment */
  won(q) {
    const h = this.h, A = h.arena, K = KINDS[q.kind], P = h.P; if (!K || !this.on) return; h.power?.earned({ v: q.exp, kind: q.kind, x: q.x, z: q.z, share: !!q.share }); if (q.share) { h.people.shared = (h.people.shared || 0) + q.exp; h.show?.({ do: 'slay', kind: q.kind, lv: q.lv, share: 1 }, q.L || []); return; }
    const { x, z } = q, y = heightAt(x, z) + 0.5, n = q.part || q.best ? K.boss ? 26 : K.mini ? 14 : 4 : 2; for (let i = 0; i < n; i++) { const a = R() * TAU, v = 1.5 + R() * 2.5; A.orbs.push({ x, y, z, vx: Math.cos(a) * v, vy: 3 + R() * 2.5, vz: Math.sin(a) * v, t: 0, heal: K.boss || K.mini ? i < (K.boss ? 3 : 2) : i === 0 && R() < 0.22, exp: 0 }); }
    if (q.present?.length && h.mvp) { const s = gift(q.lv, q.present).say; h.mvp.say = h.mvp.say ? `${h.mvp.say} และ ${s.replace(/^.*?: /, '')}` : s; } if (q.loot?.length) h.loot.drop(x, y - 0.5, z, q.loot); if (q.best) h.crowd?.herald?.mine('mvp', q.kind); h.foil?.thanks(q.play); if ((K.boss || K.mini) && h.F.trial > h.F.level && h.F.level + 8 < q.lv && q.part) h.hud.hint(`ใช้เลเวลยืมอยู่ จึงยังไม่ได้อุปกรณ์จาก${K.boss ? 'บอส' : 'มินิบอส'}ตัวนี้`, 5);
    if (q.pocket?.length) h.pets?.picked({ x, y: y - 0.5, z, tall: K.tall || 0.8 }); if (q.full?.length && !(h.fullT > performance.now())) { h.fullT = performance.now() + 90000; h.hud.hint(`กระเป๋าเต็ม ${roomOf(h.T)} ช่องแล้ว ของใหม่ที่เก็บได้ส่งเข้าคลังให้เอง`, 6); } h.show?.({ do: 'slay', kind: q.kind, lv: q.lv }, q.L || []); }

  // ---- what I do
  /** who struck: 0 me, 1 to 3 my made-up companions, 4 my animal */
  by(f) { if (f === this.h.F) return 0; return f.master || f.pet ? 4 : 0; }
  bundle(i) { let b = this.heap.get(i); if (!b) this.heap.set(i, b = { life: 0, m: new Map() }); return b; }
  /** v = life taken, or for how 2 the share of its whole life */
  hit(m, f, v, how) { const r = m.row; const far = !!f?.far; if (!r || !(v > 0) || (far && how !== 2 /* what the island does to a foe of mine is mine to tell, even if a friend threw it there: the server knows whose push it was */)) return; const by = f && !far ? this.by(f) : 0, b = this.bundle(r.i), k = by * 10 + how, e = b.m.get(k); b.life += how === 2 ? v * m.max : v; if (e) e[1] += v; else b.m.set(k, [r.i, v, by, how]); if (f && !far) m.felledBy = f; }
  /** thrown, or dizzy for u seconds. Only for foes that are moved somewhere else: mine are thrown right here */
  shove(m, x, y, z, u) { const r = m.row; if (!r || r.mine) return; if (m.shoveT < this.now) m.shove0 = this.now; m.shoveT = this.now + 0.12 + Math.min(u, 0.3); const b = this.bundle(r.i); b.v = [x, y, z, Math.max(u, b.v?.[3] || 0)]; }
  taunt(m, s) { if (m.row && !(m.tauntT > this.now)) { m.tauntT = this.now + 0.5; this.out({ t: 'wt', i: m.row.i, s: r2(s) }); } }
  /** is there a blow of mine at this one that the server has not counted yet */
  owes(i) { return this.heap.get(i)?.life > 0 || this.blows.some(b => b[1].has(i)); }
  /** no life left as far as I know. It reels until the server says that it fell, or has counted my last blow and it lives */
  down(m, f) { if (m.fallT > 0) return; m.fallT = 0.4; m.row.downT = sec(); m.felledBy = f; m.stun = Math.max(m.stun, 0.3); this.flush(); }
  mend(m, k) { const r = m.row; r.back = (r.back || 0) + k; }
  call(m, k, n, near) { this.out({ t: 'wc', i: m.row.i, k, n, ...(near ? { by: +near } : {}) }); }
  said(m, s, d) { const r = m.row, q = { t: 'ws', i: r.i, s, h: r3(m.h), x: r2(m.x), z: r2(m.z) }; if (d) q.d = d.map(r2); if (!(s === 39 && !this.h.crowd.men.size)) this.out(q); if (r.K.skills?.[s]?.hp) r.did[s] = (r.did[s] || 0) + 1; if (s === 38) r.did.roars = (r.did.roars || 0) + 1; }
  /** beside a great foe: whole lives given to others, or taken by me from it */
  deed(m, f, k, v) { if (!m.row || !(v > 0) || f?.far /* the drawn copy of another player: his own page tells it */ || this.by(f) !== 0) return; const D = this.deeds.get(m.row.i) || {}; D[k] = (D[k] || 0) + v; this.deeds.set(m.row.i, D); }
  cared(f, v) { for (const r of this.rows.values()) { const m = r.m; if (m?.alive && m.great && (r.f & 4 || m.target) && Math.hypot(m.x - f.P.x, m.z - f.P.z) < 34) this.deed(m, f, 'heal', v); } }
  /** my blows since the last time, in one word */
  flush() {
    this.blowT = BLOWS; const m = [], life = new Map(); for (const [i, b] of this.heap) { let v = b.v; const L = [...b.m.values()]; if (!L.length && v) L.push([i, 0, 0, 0]); for (const e of L) { m.push(v ? [i, e[3] === 2 ? r3(e[1]) : r2(e[1]), e[2], e[3], ...v.map(r2)] : [i, e[3] === 2 ? r3(e[1]) : r2(e[1]), e[2], e[3]]); v = null; } if (b.life) life.set(i, b.life); } this.heap.clear();
    const f = this.marks.splice(0, 24); if (!m.length && !f.length) return; for (let k = 0; k < Math.max(1, m.length); k += 80) { const q = { t: 'wd', n: ++this.n, m: m.slice(k, k + 80), ...(f.length && !k ? { f } : {}) }; if (this.out(q)) { if (k === 0 && life.size) this.blows.push([this.n, life]); else if (life.size) this.blows.at(-1)[0] = this.n; } } if (this.blows.length > 100) this.blows.shift(); }

  // ---- every frame, instead of the Director's own rules
  update(dt) {
    const h = this.h, D = h.director, A = h.arena, P = h.P, t = this.now = sec(); A.timid = !!D.quiet; if (this.l !== h.land.id) { /* the land of the page and that of the server are not yet the same */ if (t > this.askT) { if (this.askT) this.out({ t: 'wq' }); this.askT = t + 3; } this.places(dt); return; } this.askT = t + 3; let made = 0;
    for (const r of this.rows.values()) {
      let m = r.m; if (m && m.row !== r) m = r.m = null; const great = r.K.boss || r.K.mini; if (m) { if (m.alive) { r.x = m.x; r.z = m.z; } if (Math.hypot(P.x - r.x, P.z - r.z) > OUT * (great ? FAR : 1) && !(r.mine && m.target)) { m.vanish(); r.m = null; r.born = false; } else if (m.alive) { this.aim(r); if (m.fallT > 0 && m.fallT < 0.2 && t - r.downT < REEL && this.owes(r.i)) m.fallT = 0.2; /* a long line: it does not get up in between */ } continue; }
      if (made < 3 && Math.hypot(P.x - r.x, P.z - r.z) < IN * (great ? FAR : 1) && !(r.f & 8)) { if (this.body(r)) made++; } }
    /* nothing but the server's walks here */ if (t > (this.sweepT || 0)) { this.sweepT = t + 1; for (const m of A.mobs) if (m.alive && !m.row && !m.tame && !Object.hasOwn(m, 'update')) m.vanish(); } this.watch(); if (t > (this.sayT || 0)) { this.sayT = t + SAY; this.report(t); } if ((this.blowT -= dt) <= 0) this.flush(); this.places(dt); if (t > (this.bandT || 0)) { this.bandT = t + 0.5; if (t > this.crewT || this.crew !== this.band()) this.tellCrew(t); } }
  body(r) {
    const h = this.h, D = h.director, m = D.take(r.kind); if (!m) return null; if (r.born && this.now > r.late) r.born = false; const born = r.born; m.spawn(r.x, r.z, r.lv, !!(r.f & 1), r); r.m = m; r.born = false; r.seen = {}; m.h = r.h || m.h; m.hx = m.wx = r.hx; m.hz = m.wz = r.hz; m.risen = r.f & 2 ? 1 : 0; m.met = !!(r.f & 4); m.did = { ...r.did }; m.roars = r.did.roars || 0; r.sent = 0;
    /* one that is hurt already has done what it does only once */ (r.K.skills || []).forEach((s, i) => { if (s.hp) m.did[i] = Math.max(m.did[i] || 0, s.hp.filter(k => r.hp < r.max * k).length); }); if (r.kind === 'golem') m.roars = Math.max(m.roars, r.hp < r.max * 0.33 ? 2 : r.hp < r.max * 0.68 ? 1 : 0); this.life(r); this.aim(r); if (r.mine) this.owned(r); if (born && r.home === 'G') this.wakes(m); return m; }
  /** the world boss gets up, and everybody is told */
  wakes(m) { const h = this.h, A = h.arena, V = h.vfx, d = Math.hypot(h.P.x - m.x, h.P.z - m.z); m.st = 'roar'; m.w = 0.2; m.called = true; h.sound.roar(); V.blast(m.x, m.y, m.z, 7, AURA.foe, 1.6); V.shape({ type: T.CIRCLE, x: m.x, y: m.y + 0.08, z: m.z, w: 6, face: 'flat', aura: AURA.foe, life: 3, a: 1.3, bias: 0.6 }); if (d < 30) A.cam.shake = 1.2; h.hud.banner(`${m.name}ตื่นแล้ว`, AURA.foe.css, 2.6); }
  /** whom it is after. One of mine chooses by itself, only never somebody who fights on another page */
  aim(r) {
    const m = r.m, h = this.h, A = h.arena; if (r.mine) { if (m.target?.far) m.target = null; return; } if (!r.g) { m.target = null; return; } if (r.g === this.me) { m.target = A.hero; return; } const o = h.crowd.men.get(r.g); if (o?.f && o.steps.length) { m.target = o.f; return; }
    const s = h.crowd.net?.near.get(r.g); if (!s) { m.target = null; return; } const q = r.stub ||= { ...this.stub, P: { ...this.stub.P } }; q.P.x = s[0]; q.P.y = s[1]; q.P.z = s[2]; m.target = q; }
  /** whatever my blows have left on a foe: cold, weakness, chains. It is seen here, wherever it was done, and told */
  watch() { const t = this.h.arena.time, el = t - (this.seenT ?? t); this.seenT = t; for (const r of this.rows.values()) { const m = r.m; if (!m?.alive) continue; for (const [k, left, , how] of MARKS) { const s = left(m, t), was = r.seen[k] === undefined ? 0 : r.seen[k] - el; r.seen[k] = s || 0; if (s > 0 && s - Math.max(0, was) > (was > 0 ? 0.6 : 0.05) && !(k === 'burn' && m.burnBy?.far)) { if (this.marks.length < 60) this.marks.push([r.i, k, r2(how ? how(m) : 1), r2(Math.min(s, 20))]); } else if (s > was) r.seen[k] = Math.max(was, 0); } } }
  /** where mine are */
  report(t) {
    const L = []; for (const r of this.rows.values()) { const m = r.m; if (!r.mine || !m?.alive || Object.hasOwn(m, 'update')) continue; const g = m.target && !m.target.far ? 1 : 0, q = r.last; if (r.back > 0 && (r.back > 0.04 || !m.sk)) { this.out({ t: 'wu', i: r.i, k: r3(r.back) }); r.back = 0; } if (q && t - r.sent < WORD && Math.abs(q[1] - m.x) < 0.04 && Math.abs(q[2] - m.z) < 0.04 && q[4] === g && Math.abs(q[3] - m.h) < 0.12) continue; r.f &= ~16; r.sent = t; L.push(r.last = [r.i, r2(m.x), r2(m.z), r3(m.h), g]); if (L.length >= 60) break; }
    if (L.length) this.out({ t: 'wo', m: L }); if (this.deeds.size) { const m = []; for (const [i, D] of this.deeds) for (const k in D) m.push([i, k, r3(D[k])]); this.deeds.clear(); this.out({ t: 'wg', m }); } }
  /** the camps and lairs of the Director, for the auto mode, the maps, the errands */
  places(dt) {
    const h = this.h, D = h.director, A = h.arena, P = h.P, at = new Map(), now = Date.now(), same = this.l === h.land.id; D.boss = null; const den = new Map(); if (same) for (const r of this.rows.values()) { const k = r.home; if (typeof k === 'number') { const L = at.get(k) || []; L.push(r); at.set(k, L); } else if (k === 'G') { D.boss = r.m?.alive ? r.m : null; den.set('G', r); } else if (k[0] === 'L') den.set(r.kind, r); }
    D.camps.forEach((c, i) => { const L = at.get(i) || []; c.live = L.map(r => r.m).filter(m => m?.alive); rested(c, A.time); if (!L.length && c.t <= 0 && KINDS[c.kind].rare) c.t = 1; if (Math.hypot(P.x - c.x, P.z - c.z) < 9) c.seen = A.time; });
    for (const l of D.lairs) { const r = den.get(l.kind), q = same && this.at[l.kind]; if (q && (q[0] !== l.x || q[1] !== l.z)) { l.x = q[0]; l.z = q[1]; l.goal = null; } l.m = r?.m?.alive ? r.m : null; l.t = r ? 0 : Math.max(0.5, ((this.next[l.kind] || 0) - now) / 1000); if (l.mini) { if (r) D.away.delete(l.kind); else if (this.next[l.kind] > now) D.away.set(l.kind, this.next[l.kind]); if (l.m && l.m.birth <= 0 && Math.hypot(P.x - l.x, P.z - l.z) < NEAR) D.near?.(l); } }
    if (D.golemAt) { const w = den.get('G'); D.golemOn = w && this.at.golem || null; /* awake, though too far away for a body here */ D.bossT = w ? 0 : Math.max(1, ((this.next.golem || 0) - now) / 1000); D.bossK = A.kills + 999; } }
  /** who plays with me, for what friends learn from each other. Counts only when the others say so, too */
  band() { const h = this.h, S = h.people?.soc; return JSON.stringify([(S?.men || []).filter(m => !m.off && m.peer).map(m => m.peer).sort().slice(0, 8)]); }
  tellCrew(t) { this.crew = this.band(); this.crewT = t + 20; const [p] = JSON.parse(this.crew); this.out({ t: 'wy', p }); }
}
