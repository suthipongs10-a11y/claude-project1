// Other people in the same world: they walk, fight and ride before our eyes. online.js carries it all when the game comes from its own server,
// commons.js when it is an artifact that several people have open. With nobody else there nothing in here does anything.
//
// Foes and what they drop are still counted by each page for itself, so somebody else's blows are only to be seen (`far`: see combat.js).
import { served, Online } from './online.js';
import { read } from './net.js';
import { Player } from './player.js';
import { Fighter } from './combat.js';
import { Sprite } from './sprite.js';
import { compose, ready, backOf, backsOf } from './look.js';
import { toneOf } from './voices.js';
import { guise } from './classes.js';
import { Rider, mountSheet } from './rider.js';
import { rides } from './riding.js';
import { AURA } from './vfx.js';
import { wrap } from './folk.js';
import { clamp, lerp, angDiff, FONT } from './util.js';
import { Commons } from './commons.js';
import { Chat } from './chat.js';
import { Herald } from './herald.js';
import { Halo, stageOf } from './aura.js';
import { heightAt } from './map.js';
import { isWay } from './ways.js';
import { honor } from './items.js';
import { JOBS } from './jobs.js';
import { nameOf } from './gems.js';

const STATE = ['ground', 'air', 'climb', 'swim', 'mantle', 'plunge', 'sit'], LATE = 0.16 /* seconds we look into the past, so that there is always a next place to walk to */, SEE = 46, SKILL = ['atk', 's1', 's2', 's3', 'ult', 'dash', 'ride'];
const NAME = '#bfe6ff', STRIDE = { boar: [1.5, 2.9], wolf: [1.9, 4.1], steed: [2.2, 4.9], mare: [2.2, 5.1], elephant: [2.3, 3.9], dragon: [2.1, 4.3] };

/** the dressed pictures, shared by all who look alike, and thrown away some time after the last one has left */
const suits = new Map();
function suit(look, ride) {
  const id = [look.sex, look.hair, look.hue, look.job, look.adv, look.god, look.hat, look.mask, look.mouth, look.arm, look.shield, look.dress, !!ride].join(); let q = suits.get(id); if (!q) { q = { n: 0, id, p: null, s: null, t: 0 }; q.p = ready({ ...look, wing: null, cape: null } /* wings and cloaks have a card of their own */, ride).then(() => q.s = compose(look, ride)).catch(e => { suits.delete(id); throw e; }); suits.set(id, q); } q.n++; clearTimeout(q.t); return q; }
const drop = q => { if (q && --q.n <= 0) q.t = setTimeout(() => { if (q.n > 0) return; suits.delete(q.id); q.s?.tex.dispose(); q.s?.arm?.tex.dispose(); }, 9000); };

/** the light of a weapon that was made better */
const shine = p => ({ edge: p >= 7 ? 0.9 : p >= 4 ? 0.55 : 0, halo: p >= 10 ? 0.5 : 0, whole: p >= 7 ? 0.6 : 0.3 });

class Other {
  constructor(c, peer) { Object.assign(this, { c, peer, steps: [], P: new Player([0, 0]), f: null, suit: null, saddle: null, rider: null, mount: '', id: '', who: null, seen: 0, ph: 0, words: null, wordsT: 0, dead: false, ridden: false, hp: 1, actT: 9 }); this.P.hearts = this.P.max; }
  /** what it says about itself: name, class, clothes, mount */
  know(q, more) {
    const L = q.look, id = JSON.stringify(L); this.who = q; if (this.lv && q.lv > this.lv && this.shown) this.c.h.ascend?.rise(this.P, this); this.lv = q.lv; if (this.f) { this.f.name = q.name; this.f.honor = honor(q.job, q.way, q.lv) || nameOf(q.ex); this.f.divine = L.god ? JOBS[q.job]?.god : null; } const au = typeof more?.au === 'string' && Object.hasOwn(AURA, more.au) ? more.au : null; if (au && this.f) { this.f.aura = AURA[au]; this.f.light.c = this.f.aura.c; } this.au = au;
    if (id !== this.id) { this.id = id; const s = suit(L); s.p.then(() => { if (this.dead || this.id !== id) return drop(s); this.dress(s, L); this.fledge(L, id); }).catch(() => { drop(s); this.id = ''; }); }
    const k = rides(more?.ride) ? more.ride : ''; if (k + id !== this.mount) { this.mount = k + id; if (k) { const s = suit(L, true); Promise.all([mountSheet(k), s.p]).then(([m]) => { if (this.dead || this.mount !== k + id) return drop(s); const { h } = this.c, r = this.rider ||= new Rider(h.scene, h.pipe.dynScene); r.set(m, s.s, shine(L.plus)); r.back(backOf(L), s.s.meta); r.visible = false; this.kind = k; drop(this.saddle); this.saddle = s; }).catch(() => { drop(s); this.mount = ''; }); } } }
  /** the wings come after the clothes, whenever they are there: nobody stays unseen for them. After a bad connection they are asked for again */
  fledge(L, id) { if (L.wing || L.cape) backsOf(L).then(w => { if (this.dead || this.id !== id) return; if (!w) { setTimeout(() => this.fledge(L, id), 5000); return; } this.body.back(w); if (this.rider && this.saddle) this.rider.back(w, this.saddle.s.meta); }); }
  dress(s, L) {
    const { h } = this.c, g = guise(L); drop(this.suit); this.suit = s; if (!this.f) { const sp = new Sprite(s.s.tex, s.s.meta, h.scene, h.pipe.dynScene); this.body = sp; this.f = new Fighter(h.arena, this.P, sp, { name: this.who.name, bot: true, cls: 'traveller' }); this.f.honor = honor(this.who.job, this.who.way, this.who.lv) || nameOf(this.who.ex); this.f.divine = L.god ? JOBS[this.who.job]?.god : null; this.f.far = true; this.f.held = true; sp.visible = false; } const f = this.f; f.tone = toneOf(L); f.act = null; f.setClass(g, this.au || undefined); f.held = !!L.arm; this.body.wear(s.s.tex, s.s.meta); this.body.arm(s.s.arm, shine(L.plus)); this.body.back(backOf(L)); }
  /** [x, y, z, heading, code, share of life], and when it came */
  step(m, t) { const L = this.steps, a = L.at(-1); if (a && Math.hypot(m[0] - a[1], m[2] - a[3]) > 14) L.length = 0; /* a crystal, not a walk */ L.push([t, ...m]); if (L.length > 12) L.shift(); this.seen = t; }
  act(k, h) { const { f, P } = this; if (!f || !this.shown) return; P.heading = h; if (k === 'ride') { this.actT = 0; return; } if (this.ridden || !(SKILL.includes(k) || isWay(k)) || (k !== 'atk' && k !== 'dash' && !f.skills[k])) return; f.act = null; f.want = null; for (const c in f.cd) f.cd[c] = 0; f.sp = f.spMax; f.comboT = Math.max(f.comboT, 0.2); const V = this.c.h.vfx; try { V.gain = f.soft; f.begin(k, [Math.sin(h), Math.cos(h)]); } catch (e) { console.warn(e); f.act = null; } V.gain = 1; P.lunge.t = 0; }
  /** g = game time, t = now, show = near enough and one of the nearest */
  update(g, t, show, frame, yaw) {
    const { P, f, steps: L } = this; if (!f || !L.length) return; const at = t - LATE; while (L.length > 2 && L[1][0] <= at) L.shift(); const a = L[0], b = L[1] || a, u = b === a ? 1 : clamp((at - a[0]) / Math.max(0.02, b[0] - a[0]), 0, 1), ox = P.x, oy = P.y, oz = P.z, first = !this.shown;
    P.x = lerp(a[1], b[1], u); P.y = lerp(a[2], b[2], u); P.z = lerp(a[3], b[3], u); const code = (u > 0.5 ? b : a)[5] | 0, how = STATE[code & 7] || 'ground', st = how === 'sit' ? 'ground' : how, ride = !!(code & 8) && !!this.rider && !!this.saddle; this.hp = clamp((u > 0.5 ? b : a)[6], 0, 1); P.hearts = this.hp * P.max; if (!f.act) P.heading = a[4] + angDiff(a[4], b[4]) * u;
    this.shown = show; if (!show) { this.hide(); return; } if (st !== P.state) { if (P.state === 'air' && st === 'ground') P.landT = 0.2; P.state = st; P.t = 0; P.jumped = st === 'air'; } P.t += g; P.landT -= g; P.stun = P.hearts > 0 ? 0 : 1; const d = first ? 0 : Math.hypot(P.x - ox, P.z - oz), v = g > 0 ? d / g : 0, vy = g > 0 && !first ? (P.y - oy) / g : 0; this.v = lerp(this.v || 0, v, 1 - Math.exp(-14 * g)); P.vy = lerp(P.vy, vy, 0.4); { const w = b === a ? 0 : 1 / Math.max(0.05, b[0] - a[0]); P.vx = (b[1] - a[1]) * w; P.vz = (b[3] - a[3]) * w; /* where a jump at him will land is worked out on every page */ } P.speed = this.v; P.groundY = P.y;
    P.sit = how === 'sit' && this.v < 0.8; P.moving = this.v > 0.35 && !P.sit; P.running = this.v > 4.3; if (st === 'climb') P.phase = (P.phase + (Math.abs(vy) * g + d) / 1.15) % 1; else if (st === 'swim') P.phase = (P.phase + g * (0.45 + clamp(this.v / 3))) % 1; else if (P.moving) P.phase = (P.phase + d / (P.running ? 2.75 : 1.5)) % 1; P.idleT = P.moving ? 0 : P.idleT + g; if (first) { P.sitU = +P.sit; P.downT = P.hearts ? 0 : 9; } P.posture(first ? 0 : g);
    if (ride && f.act) f.act = null; const V = this.c.h.vfx; V.gain = f.soft; f.update(g); V.gain = 1; P.lunge.t = 0; const S = this.body, N = ride ? this.rider : S; if (ride !== this.ridden) { this.ridden = ride; if (!first) { this.c.h.fx.dust(P.x, P.y, P.z, 8, 1.1); } } S.visible = !ride; if (this.rider) this.rider.visible = ride; N.pos.set(P.x, P.y + (ride ? 0 : f.lift + P.buoy), P.z); const s = stageOf(this.who?.lv); if (s || this.halo) (this.halo ||= new Halo(this.c.h.scene)).show(g, s, P.x, N.pos.y, P.z, !P.hearts || st === 'climb' || st === 'swim' || st === 'mantle' ? 0 : P.sit ? 0.55 : 0.75, ride ? 1.35 : 1, heightAt(P.x, P.z));
    if (N.wings && Math.hypot(P.x - this.c.h.P.x, P.z - this.c.h.P.z) < 16) N.wings.dust(g, yaw, V, 0.6);
    if (!ride) return S.show(frame(P, f), P.heading + f.spin, yaw); const A = N.mount.m.anims, w = STRIDE[this.kind]; this.actT += g; if (this.actT < 0.7) return N.show('act', this.actT / 0.7 * A.act.frames, P.heading, yaw); if (st === 'air') return N.show('air', P.t * 9 % A.air.frames, P.heading, yaw); if (this.v < 0.4) return N.show('idle', P.t * 6 % A.idle.frames, P.heading, yaw); const run = this.v > 5; this.ph = (this.ph + d / w[+run]) % 1; N.show(run ? 'run' : 'walk', this.ph * A[run ? 'run' : 'walk'].frames, P.heading, yaw); }
  hide() { this.shown = false; this.halo?.hide(); if (this.body?.visible) this.body.visible = false; if (this.rider?.visible) this.rider.visible = false; if (this.f) { this.f.light.k = 0; this.f.act = null; } }
  say(s) { this.words = s; this.wordsL = null; this.wordsT = clamp(2.5 + s.length * 0.09, 4, 10); }
  remove() { this.dead = true; drop(this.suit); drop(this.saddle); this.body?.remove(); this.rider?.remove(); this.halo?.remove(); if (this.f) { this.f.light.life = 0; if (this.f.bubble) this.f.bubble.dead = true; } }
}

export class Crowd {
  constructor(h) {
    this.h = h; this.men = new Map(); this.folk = new Map(); this.t = 0; this.pick = 0; this.sig = ''; this.far = ''; document.body.classList.add('net'); const net = this.net = served ? new Online() : new Commons(), chat = this.chat = new Chat(h, this); this.herald = new Herald(h, this);
    net.on('peers', c => { for (const k of c.left) { this.folk.delete(k); this.gone(k); } for (const k of [...c.joined, ...c.updated]) this.meet(k); }); net.on('mv', L => { const now = performance.now() / 1000; for (const [k, ...m] of L) { const o = this.men.get(k) || this.meet(k); o?.step(m, now); } }); net.on('out', L => { for (const k of L) { const o = this.men.get(k); if (o) { o.steps.length = 0; o.hide(); } } });
    net.on('do', q => q.k === 'mvp' ? h.mvp?.crown(q.peer) : q.k === 'god' ? h.aegis?.heard(q.peer) : String(q.k).startsWith('em_') ? h.emotes?.heard(q.peer, q.k) : this.men.get(q.peer)?.act(q.k, q.h)); net.on('say', l => chat.heard(l)); net.on('n', () => chat.count()); net.on('open', () => { chat.count(); this.sig = ''; }); net.on('close', () => chat.count()); net.on('new', q => h.news?.came(q?.build)); net.start();
    /* what I do, for the others */ h.arena.acted = (f, n) => { if (f === h.F && h.T && h.playing) net.act(n, h.P.heading); }; }
  /** the others who are here, as net.js reads them */
  get here() { return [...this.folk.values()]; }
  /** what one page says about itself, cleaned; null = rubbish: nobody one could see, and no reason to lose those behind him */
  know(k) { const p = this.net.people.get(k); let q = null; try { q = p && read({ peer: k, by: p.by, presence: p.presence }); } catch { /* the same */ } if (q) this.folk.set(k, q); else this.folk.delete(k); return q || null; }

  // ---- who is there
  meet(k) { const q = this.know(k); if (!q) { this.gone(k); return null; } let o = this.men.get(k); if (!o) { if (this.men.size > 220) return null; /* no more bodies: he can still be talked to */ this.men.set(k, o = new Other(this, k)); const m = this.net.near.get(k); if (m) o.step(m, performance.now() / 1000); } o.q = q; o.more = this.net.people.get(k).presence.me; o.due = true; return o; }
  gone(k) { const o = this.men.get(k); if (!o) return; this.men.delete(k); o.remove(); }
  leave() { for (const o of this.men.values()) { o.steps.length = 0; o.hide(); } if (this.net) this.net.move(null); }
  /** for the names over their heads */
  names() { const L = []; for (const o of this.men.values()) if (o.shown && o.f && o.near < 27) L.push({ f: o.f, css: this.h.people?.hue(o.q) || NAME, up: o.ridden ? 2.95 : 0, guild: this.h.guild?.sign(o.q.guild) }); return L; }
  /** those who can be seen, for the little map */
  get dots() { const L = []; for (const o of this.men.values()) if (o.steps.length) L.push([o.P.x, o.P.z]); return L; }

  update(g, dt) {
    if (!this.net) return; const h = this.h, { P, F, T, mount } = h, now = performance.now() / 1000; this.t += dt;
    if (h.playing && T && h.who === 'me') { const st = Math.max(0, STATE.indexOf(P.sit ? 'sit' : P.state)); this.net.move(h.land.id, [P.x, P.y, P.z, P.heading, st + (mount.on ? 8 : 0), P.hearts / P.max]); const sig = `${mount.on ? mount.k : ''}|${F.aura.id}`; if (sig !== this.sig) { this.sig = sig; this.net.patch({ me: { ride: mount.on ? mount.k : null, au: F.aura.id } }); } } else if (this.sig) { this.sig = ''; this.net.move(null); }
    if ((this.pick -= dt) < 0) { this.pick = 0.3; const L = []; for (const o of this.men.values()) { if (!o.steps.length) { o.near = 1e9; if (o.f && now - o.seen > 30) { /* gone to another land: its pictures go, and it comes back as somebody new */ o.remove(); this.men.set(o.peer, Object.assign(new Other(this, o.peer), { q: o.q, more: o.more, near: 1e9 })); } continue; } const s = o.steps.at(-1); o.near = Math.hypot(s[1] - P.x, s[3] - P.z); if (o.near < SEE + 6 && now > (o.nextT || 0) && (o.due || (!o.f && !o.id))) { /* to dress somebody takes a while: nobody can make us do it ten times a second */ o.due = false; o.nextT = now + 2; o.know(o.q, o.more); } L.push(o); } L.sort((a, b) => a.near - b.near); const most = h.input.touch ? 9 : 18; L.forEach((o, i) => o.want = i < most && o.near < (o.shown ? SEE + 4 : SEE)); }
    const yaw = h.cam.yaw; for (const o of this.men.values()) if (o.f) { try { o.update(dt, now, !!o.want && o.steps.length > 0, h.frame, yaw); } catch (e) { /* whatever is wrong with somebody else, my own game goes on */ if (!o.odd) console.warn(e); o.odd = true; o.hide(); } if (o.wordsT > 0) o.wordsT -= dt; } if (this.mineT > 0) this.mineT -= dt; this.chat.update(dt); this.herald.update(dt); }

  /** somebody stands next to me: things can be traded at once. A trader of the town comes first */
  use() { const B = this.h.barter, n = B?.net; if (!this.net || !this.h.T || !n?.able || n.deal || n.mine || B.win.shown) return null; let m = null; for (const o of this.men.values()) if (o.shown && o.near < 2.8 && o.who && (!m || o.near < m.near) && n.list.some(q => q.peer === o.peer && !q.busy)) m = o; return m && { d: m.near + 1.5, label: 'ขอแลกของกับ ' + m.who.name, sub: `เลเวล ${m.who.lv}`, css: NAME, go: () => { B.open(); n.ask(m.peer); B.win.fill(); } }; }

  // ---- words
  open(on) { this.chat.open(on); }
  /** my own words, over my own head */
  spoke(s) { this.mine = s; this.mineT = clamp(2.5 + s.length * 0.09, 4, 10); this.mineL = null; }

  /** what they just said, over their heads */
  draw(o, cam) {
    if (!this.net || !this.h.playing) return; const P = this.h.P; this.put = o.said ? [[(o.said[0] + o.said[1]) / 2, o.said[2], o.said[1] - o.said[0], o.said[3] - o.said[2]]] : []; /* what a townsman says stays readable */ if (this.mineT > 0) this.bubble(o, cam, P, Math.max(this.h.mount.on ? 3.1 : 2.3, (this.h.shops?.signs.get('own')?.up || 0) + 0.75), this, 'mine', this.mineT); for (const q of this.men.values()) if (q.wordsT > 0 && q.shown && q.near < 24 && !this.chat.muted.has(q.who?.name)) this.bubble(o, cam, q.P, Math.max((q.ridden ? 3.5 : 2.7) + (q.q?.guild ? 0.35 : 0), (this.h.shops?.over(q.peer) || 0) + 0.75), q, 'words', q.wordsT); }
  bubble(o, cam, P, up, q, k, t) {
    q[k + 'Y'] = null /* how high it stands: a feeling stands over it (emotes.js) */; const p = o.at(cam, P.x, P.y + up, P.z); if (!p) return; const g = o.g, u = o.u, fs = Math.max(13, Math.round(14.5 * u)), c = k + 'L'; g.font = `500 ${fs}px ${FONT}`; const L = q[c] ||= wrap(g, q[k], Math.min(230, o.w * 0.5)).slice(0, 5), w = Math.max(...L.map(s => g.measureText(s).width)) + 20, lh = fs * 1.5, h = L.length * lh + 9, y0 = Math.max(6, p[1] - h), side = o.w < 621 && o.h > o.w && y0 < 330 ? 122 : 6 /* upright phone: right of the round buttons */, x = clamp(p[0], w / 2 + side, Math.max(w / 2 + side, o.w - w / 2 - 6)); let y = y0; for (const q of [...this.put].sort((a, b) => b[1] - a[1])) if (Math.abs(x - q[0]) < (w + q[2]) / 2 + 4 && y < q[1] + q[3] + 4 && y + h + 6 > q[1]) y = q[1] - h - 9; const c4 = this.chat.lines(); if (c4 && x + w / 2 > c4[0] && x - w / 2 < c4[2] && y + h > c4[1] && y < c4[3]) { if (this.chat.reads(q[k])) return; /* the same words can be read there already */ const up = c4[1] - h - 9 >= 6; y = up ? c4[1] - h - 9 : c4[3] + 9; for (const q of [...this.put].sort((a, b) => up ? b[1] - a[1] : a[1] - b[1])) if (Math.abs(x - q[0]) < (w + q[2]) / 2 + 4 && y < q[1] + q[3] + 9 && y + h + 6 > q[1]) y = up ? q[1] - h - 9 : q[1] + q[3] + 9; if (y < 6 || y + h > o.h - 6) return; } if (p[1] < -40 || p[1] > o.h + 60 || p[0] < -80 || p[0] > o.w + 80) return; o.dirty = true; this.put.push([x, y, w, h]); g.globalAlpha = clamp(t * 2);
    q[k + 'Y'] = y; g.fillStyle = 'rgba(252,248,236,.95)'; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 8); g.fill(); if (y === y0) { g.beginPath(); g.moveTo(p[0] - 6, y + h - 0.5); g.lineTo(p[0] + 6, y + h - 0.5); g.lineTo(p[0], y + h + 7); g.fill(); } g.fillStyle = '#1b2420'; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((s, i) => g.fillText(s, x, y + 6 + lh * (i + 0.5))); g.globalAlpha = 1; }
}
