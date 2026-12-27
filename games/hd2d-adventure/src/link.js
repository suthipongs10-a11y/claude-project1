// The traveller of a page that came from the game's own server. The server has the real one (server/hero.mjs); here lives a copy that is ahead of it by as long
// as a word takes to get there. What needs no dice is done in the copy at once and said to the server; whatever comes back is put into the same objects.
// Without a server nobody loads this file.
import { Online } from './online.js';
import { act, done, ASKS, diff, patch, sum } from './acts.js';
import { rebase, mark } from './ledger.js';

const CUT = 5000 /* ms without a line until the world stands still */, HOLD = 2500 /* so long at most does news wait for the answers before it */, copy = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
export class Link {
  /** o: { world the world of the acts, h the host of the game, level(lv, exp), changed(Set of the parts that are different now, why), pull(land, x, z), halt(why), cut(true or false) } */
  constructor(o) {
    this.o = o; this.on = false; this.k = null; this.i = 0; this.ops = [] /* said, not yet answered: [i, name, args, then] */; this.box = [] /* heard, not yet used */; this.holds = 0; this.m = 0 /* changes used since the whole of it came */; this.healed = 0; this.subs = new Map(); this.early = []; this.going = null; this.wasUp = true; this.downT = 0; const net = this.net = new Online(); net.on('game', q => this.hear(q)); net.on('open', () => { if (this.on || this.going) this.go(); }); net.on('close', () => { this.downT = performance.now(); }); }
  /** fn(message) for the words of the fights and the trades between people, by their t */
  listen(t, fn) { this.subs.set(t, fn); /* it may have come while the land was still loading */ const L = this.early.filter(e => e.t === t); this.early = this.early.filter(e => e.t !== t); for (const e of L) fn(e); }
  get up() { return this.on && this.net.up; }

  // ---- beginning and end
  /** begins to play. neu = { name, sex, over: id of the one it replaces }. Resolves with the save of the server, or { none }, { has: another one is there }, null = no line */
  start(neu) { clearTimeout(this.goT); this.on = false; this.k = null; this.ops = []; this.box = []; this.early = []; this.holds = 0; this.neu = neu || null; return new Promise(ok => { this.going = ok; this.goT = setTimeout(() => this.finish(null), 12000); this.net.start(); this.go(); }); }
  finish(q) { const f = this.going; this.going = null; clearTimeout(this.goT); f?.(q); }
  go() { this.net.out({ t: 'go', ...(this.k ? { k: this.k, ops: this.ops.map(([i, n, v]) => [i, n, v]) } : {}), ...(!this.k && this.neu ? { new: this.neu } : {}) }); }
  stop() { if (!this.on) return; this.settle(true); this.on = false; this.net.out({ t: 'bye' }); this.k = null; this.ops = []; }

  // ---- doing
  /** at once here, and there a moment later */
  act(name, args) { if (this.stuck) return null; this.doing = true; /* half a deed is nothing to compare */ let r; try { r = act(this.o.world, name, args); } finally { this.doing = false; } if (done(r)) this.say(name, args); return r; }
  /** only there. then(answer) comes when it is known; null = it did not go through */
  ask(name, args, then) { if (this.stuck) return then(null); this.say(name, args, then); }
  say(name, args, then) { const i = ++this.i, op = [i, name, copy(args), then]; this.ops.push(op); this.net.out({ t: 'a', i, a: name, v: op[2] }); }
  /** the line is gone for longer than a moment */
  get stuck() { return !this.net.up && performance.now() - this.downT > CUT; }
  /** something is still under way whose outcome nobody knows */
  get waits() { return this.ops.some(o => o[3]); }
  /** the news waits while a scene is played (an orb that shakes, an egg that opens): what is asked meanwhile is answered at once, but T changes only when it is over. As often off as on */
  hold(on) { this.holds = Math.max(0, this.holds + (on ? 1 : -1)); if (!this.holds) this.settle(); }

  // ---- hearing
  hear(q) {
    if (q.t === 'hero') return this.hero(q); if (q.t === 'none') return this.going ? this.finish({ none: true }) : this.on && this.o.halt('none'); if (q.t === 'has') return this.finish({ has: q.q }); if (q.t === 'moved') { if (this.on) { this.on = false; this.ops = []; this.o.halt('moved'); } return; } if (!this.on) return;
    if (q.t === 'pull') return this.o.pull(q.l, q.m[0], q.m[1]); if (q.t === 'r' || q.t === 'd') { this.box.push(q); q.at = performance.now(); if (q.t === 'r') { const j = this.ops.findIndex(o => o[0] === q.i); if (j >= 0) { q.op = this.ops[j]; this.ops.splice(j, 1); if (this.holds && q.op[3]) { /* a scene waits for the answer itself; what it changes is seen when the scene is over */ q.said = true; q.op[3](q.r); } } } return this.settle(); } this.subs.get(q.t)?.(q); }
  hero(q) {
    this.k = q.k; this.m = 0; const T = this.o.world.t; if (this.going) { this.i = q.i; this.ops = []; this.on = true; this.neu = null; this.holds = 1; /* until the page has built its traveller out of it: main.js lets it go */ return this.finish(q.q); }
    /* after a broken line, or because the two were not the same: the answers first, then all of it */ for (const [i, r] of q.rs || []) { const j = this.ops.findIndex(o => o[0] === i); if (j >= 0) { const [, , , then] = this.ops.splice(j, 1)[0]; if (then) this.box.push({ t: 'r', i, r, op: [i, '', [], then] }); } } for (const o of this.ops) if (o[0] <= q.i && o[3]) this.box.push({ t: 'r', i: o[0], r: null, op: o }); /* nobody knows the answer any more */ this.ops = this.ops.filter(o => o[0] > q.i); this.i = Math.max(this.i, q.i); if (!T) return; const late = this.box; this.box = []; const d = diff(T, { ...q.q.t, show: T.show }).filter(e => !(e[0].length === 1 && ['old', 'off', 'news', 'grew', 'hen', 'chic', 'paths', 'show'].includes(e[0][0])));
    if (q.heal) { this.healed++; this.why = d; console.warn('put right by the server', JSON.stringify(d).slice(0, 600)); } this.use({ d, l: q.q.l }); this.o.h.synced?.(q.q); for (const m of late) if (m.op?.[3] && !m.said) m.op[3](m.r); }
  /** uses what came, in its order. What was done here in advance must have been answered first, or an older word would undo it for a moment */
  settle(all) { while (this.box.length) { const q = this.box[0]; if (!all && (this.holds || (this.ops.some(o => !o[3]) && performance.now() - q.at < HOLD))) return; this.box.shift(); this.use(q); } }
  use(q) {
    const { world, level, changed } = this.o, T = world.t; if (q.t) this.m++; if (!T) return; let C = null; if (q.d) { C = new Set(); const L = q.d.filter(e => { const [p, v] = e; let o = T; for (const k of p) o = o?.[k]; const same = e.length === 1 ? o === undefined : e.length === 3 ? !(o?.length > e[2]) : o === v || (typeof v === 'object' && v !== null && JSON.stringify(o) === JSON.stringify(v)); if (!same) C.add(String(p[0])); return !same; }); if (L.length) patch(T, L); }
    /* what I did myself is written down already */ if (q.e) rebase(T, q.op && !q.op[3] ? [] : q.e); else if (C?.size) rebase(T); if (q.l) level(q.l[0], q.l[1]); if (C?.size) changed(C, q); /* what happened there, told to the eyes */ if (q.s) for (const [ev, L] of q.s) this.o.h.show(ev, L); if (q.ev) for (const e of q.ev) { const f = this.subs.get(e.t); if (f) f(e); else if (this.early.length < 60) this.early.push(e); } if (!q.said) q.op?.[3]?.(q.r); }
  /** a few times a second */
  update() { if (this.box.length) this.settle(); const s = this.on && this.stuck; if (s !== !!this.cut) { this.cut = s; this.o.cut(s); } }
  /** what only the page knows and may say as it likes, and what it believes to own. Said when nothing is under way */
  wish(q) { if (!this.up) return; const calm = !this.doing && !this.ops.length && !this.box.length && !this.holds; this.net.out({ t: 'w', q, ...(calm ? { i: this.i, m: this.m, h: sum(this.o.world.t, this.o.world.lv) } : {}) }); }
}
export { ASKS, mark };
