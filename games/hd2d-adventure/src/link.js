// The traveller of a page that came from the game's own server. The server has the real one (server/hero.mjs); here lives a copy that is ahead of it by as long
// as a word takes to get there. What needs no dice is done in the copy at once and said to the server; whatever comes back is put into the same objects.
// Without a server nobody loads this file.
import { Online } from './online.js';
import { act, done, ASKS, diff, patch, sum } from './acts.js';
import { rebase, mark } from './ledger.js';

const CUT = 5000 /* ms without a line until the world stands still */, STILL = 5000 /* ms without a single word although an answer is due: then the line is dead, only nobody has said so */, HOLD = 2500 /* so long at most does news wait for the answers before it */, copy = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
export class Link {
  /** o: { world the world of the acts, h the host of the game, level(lv, exp), changed(Set of the parts that are different now, why), pull(land, x, z), halt(why), cut(true or false), back() the line is there again, undone() something done without a line did not count } */
  constructor(o) {
    this.o = o; this.on = false; this.k = null; this.i = 0; this.ops = [] /* said, not yet answered: [i, name, args, then, where I stood] */; this.box = [] /* heard, not yet used */; this.holds = 0; this.m = 0 /* changes used since the whole of it came */; this.healed = 0; this.subs = new Map(); this.early = []; this.going = null; this.told = false /* since the line is there: how things stand */; this.goAt = 0; this.downT = 0; this.still = 0 /* ms an answer is due */; this.quiet = 0 /* ms without a word */; this.asked = false; this.heardT = 0; this.frameT = 0; const net = this.net = new Online(); net.on('game', q => this.hear(q)); net.on('open', () => { if (this.on || this.going) this.go(); }); net.on('close', () => { this.told = false; this.downT = performance.now(); }); }
  /** fn(message) for the words of the fights and the trades between people, by their t */
  listen(t, fn) { this.subs.set(t, fn); /* it may have come while the land was still loading */ const L = this.early.filter(e => e.t === t); this.early = this.early.filter(e => e.t !== t); for (const e of L) fn(e); }
  get up() { return this.on && this.net.up; }
  get at() { const { land, x, z } = this.o.world; return [land, Math.round(x * 100) / 100, Math.round(z * 100) / 100]; }

  // ---- beginning and end
  /** begins to play. q = { slot, who: the id of the one in it } or { slot, new: { name, sex, hair, hue } }, nothing = whoever was played last. Resolves with the save of the server, or { none }, { cast: who really stands in the slots }, { shut: why nobody may play now }, null = no line */
  start(q) { clearTimeout(this.goT); this.on = false; this.forget(); this.k = null; this.box = []; this.early = []; this.holds = 0; this.neu = q || null; this.cast = null; this.goAt = Date.now(); return new Promise(ok => { this.going = ok; this.goT = setTimeout(() => this.finish(null), 12000); this.net.start(); if (!this.net.up && !this.net.ws) this.net.retry(0); /* it waits longer and longer between two tries: whoever presses play does not */ this.go(); }); }
  finish(q) { const f = this.going; this.going = null; clearTimeout(this.goT); f?.(q); }
  go() { if (!this.k && Date.now() - this.goAt > 15000) return this.finish(null); /* a computer that slept in between: nobody waits for this any more, and he may be played somewhere else by now */ this.net.out({ t: 'go', ...(this.k ? { k: this.k, ops: this.ops.map(([i, n, v, , at]) => [i, n, v, at]), m: this.at } : {}), ...(!this.k && this.neu ? this.neu : {}) }); }
  stop() { if (!this.on) return; this.settle(true); this.on = this.net.eager = false; this.net.out({ t: 'bye' }); this.k = null; this.forget(); }
  /** nobody will hear the answers any more. Whoever waits for one is told so, as soon as all is put away, or his button would stay off for ever */
  forget() { const L = [...this.box.filter(q => !q.said).map(q => q.op), ...this.ops].map(o => o?.[3]).filter(Boolean); this.ops = []; this.box = []; if (L.length) setTimeout(() => { for (const f of L) try { f(null); } catch (e) { console.warn(e); } }); }

  // ---- doing
  /** at once here, and there a moment later */
  act(name, args) { if (this.stuck) return null; this.doing = true; /* half a deed is nothing to compare */ let r; try { r = act(this.o.world, name, args); } finally { this.doing = false; } if (done(r)) this.say(name, args); return r; }
  /** only there. then(answer) comes when it is known; null = it did not go through */
  ask(name, args, then) { if (this.stuck) return then(null); this.say(name, args, then); }
  say(name, args, then) { const i = ++this.i, op = [i, name, copy(args), then, this.at]; this.ops.push(op); this.net.out({ t: 'a', i, a: name, v: op[2] }); }
  /** the line is gone for longer than a moment */
  get stuck() { return !this.net.up && performance.now() - this.downT > CUT; }
  /** something is still under way whose outcome nobody knows */
  get waits() { return this.ops.some(o => o[3]); }
  /** the news waits while a scene is played (an orb that shakes, an egg that opens): what is asked meanwhile is answered at once, but T changes only when it is over. As often off as on */
  hold(on) { this.holds = Math.max(0, this.holds + (on ? 1 : -1)); if (!this.holds) this.settle(); }

  // ---- hearing
  hear(q) {
    if (q.t === 'hero') return this.hero(q); if (q.t === 'none') return this.going ? this.finish({ none: true }) : this.on && this.lose('none'); if (q.t === 'cast') return this.finish({ cast: q.cast }); if (q.t === 'moved') return this.on && this.lose('moved'); /* closed for a while: nobody may play now, and why */ if (q.t === 'shut') { const why = typeof q.why === 'string' && q.why || 'เซิร์ฟเวอร์ปิดปรับปรุงอยู่'; return this.going ? this.finish({ shut: why }) : this.on && this.lose(why); } if (!this.on) return;
    if (q.t === 'pull') return this.o.pull(q.l, q.m[0], q.m[1]); if (q.t === 'r' || q.t === 'd') { this.box.push(q); q.at = performance.now(); if (q.t === 'r') { const j = this.ops.findIndex(o => o[0] === q.i); if (j >= 0) { q.op = this.ops[j]; this.ops.splice(j, 1); if (this.holds && q.op[3]) { /* a scene waits for the answer itself; what it changes is seen when the scene is over */ q.said = true; q.op[3](q.r); } } } return this.settle(); } this.subs.get(q.t)?.(q); }
  lose(why) { this.on = this.net.eager = false; this.forget(); this.o.halt(why); }
  hero(q) {
    const same = q.k === this.k; this.k = q.k; this.m = 0; this.told = this.net.eager = true; this.net.tries = Math.min(this.net.tries, 2); const T = this.o.world.t; if (this.going) { this.cast = q.cast || null; this.i = q.i; this.ops = []; this.on = true; this.neu = null; this.holds = 1; /* until the page has built its traveller out of it: main.js lets it go */ return this.finish(q.q); }
    /* after a broken line, or because the two were not the same: the answers first, then all of it */ for (const [i, r] of same && q.rs || []) { const j = this.ops.findIndex(o => o[0] === i); if (j >= 0) { const [, , , then] = this.ops.splice(j, 1)[0]; if (then) this.box.push({ t: 'r', i, r, op: [i, '', [], then] }); else if (!done(r)) this.undone = true; } } for (const o of this.ops) if ((o[0] <= q.i || !same) && o[3]) this.box.push({ t: 'r', i: o[0], r: null, op: o }); /* nobody knows the answer any more */ this.ops = same ? this.ops.filter(o => o[0] > q.i) : []; this.i = Math.max(this.i, q.i); if (!T) return; const late = this.box; this.box = []; const d = diff(T, { ...q.q.t, show: T.show }).filter(e => !(e[0].length === 1 && ['old', 'off', 'news', 'grew', 'hen', 'chic', 'paths', 'show'].includes(e[0][0])));
    if (q.heal) { this.healed++; this.why = d; console.warn('put right by the server', JSON.stringify(d).slice(0, 600)); } this.use({ d, l: q.q.l }); this.o.h.synced?.(q.q); for (const m of late) { /* it is in there already, only nobody has seen it yet */ for (const [ev, L] of m.s || []) this.o.h.show(ev, L); for (const e of m.ev || []) this.subs.get(e.t)?.(e); if (m.op?.[3] && !m.said) m.op[3](m.r); } this.o.back?.(); }
  /** uses what came, in its order. What was done here in advance must have been answered first, or an older word would undo it for a moment */
  settle(all) { while (this.box.length) { const q = this.box[0]; if (!all && (this.holds || (this.ops.some(o => !o[3]) && performance.now() - q.at < HOLD))) return; this.box.shift(); this.use(q); } }
  use(q) {
    const { world, level, changed } = this.o, T = world.t; if (q.t) this.m++; if (!T) return; let C = null; if (q.d) { C = new Set(); const L = q.d.filter(e => { const [p, v] = e; let o = T; for (const k of p) o = o?.[k]; const same = e.length === 1 ? o === undefined : e.length === 3 ? !(o?.length > e[2]) : o === v || (typeof v === 'object' && v !== null && JSON.stringify(o) === JSON.stringify(v)); if (!same) C.add(String(p[0])); return !same; }); if (L.length) patch(T, L); }
    /* what I did myself is written down already */ if (q.e) rebase(T, q.op && !q.op[3] ? [] : q.e); else if (C?.size) rebase(T); if (q.l) level(q.l[0], q.l[1]); if (C?.size) changed(C, q); /* what happened there, told to the eyes */ if (q.s) for (const [ev, L] of q.s) this.o.h.show(ev, L); if (q.ev) for (const e of q.ev) { const f = this.subs.get(e.t); if (f) f(e); else if (this.early.length < 60) this.early.push(e); } if (!q.said) q.op?.[3]?.(q.r); }
  /** a few times a second */
  update() { if (this.box.length) this.settle(); this.listens(); const s = this.on && this.stuck; if (s !== !!this.cut) { this.cut = s; this.o.cut(s); } if (this.undone) { this.undone = false; this.o.undone?.(); } }
  /** is there still somebody at the other end? Only time in which this page has really run counts: after a sleep the words are there, just not read yet */
  listens() { const now = performance.now(), dt = Math.min(250, now - this.frameT), H = this.net.heard; this.frameT = now; if (this.on && !this.net.up) return this.net.look(); if (!this.on || H !== this.heardT) { this.heardT = H; this.still = this.quiet = 0; this.asked = false; return; } if ((this.quiet += dt) > STILL && !this.asked) this.asked = this.net.out({ t: 'ok' }); if (!(this.asked || this.ops.length || this.o.h.wild?.blows.length)) { this.still = 0; return; } if ((this.still += dt) < STILL) return; this.still = this.quiet = 0; this.asked = false; this.net.drop(4002); this.downT = now - CUT / 2; /* it has been dead for a while already */ }
  /** what only the page knows and may say as it likes, and what it believes to own. Said when nothing is under way */
  wish(q) { if (!this.up || !this.told) return; const calm = !this.doing && !this.ops.length && !this.box.length && !this.holds; this.net.out({ t: 'w', q, ...(calm ? { i: this.i, m: this.m, h: sum(this.o.world.t, this.o.world.lv) } : {}) }); }
}
export { ASKS, mark };
