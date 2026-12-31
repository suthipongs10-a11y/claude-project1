// Who plays how much, and how: for each account one row a day with the minutes he was here, at which hours, whether by hand or with the auto mode, what he felled and how
// far he came. For the page of the owner only (somsee.mjs, count.mjs has the numbers of everybody together). It decides nothing, and if the file is lost the game goes on.
import fs from 'node:fs/promises';
import path from 'node:path';
import { dayOf } from './count.mjs';

const MIN = 60e3, HOUR = 36e5, DAY = 864e5, KEEP = 14 /* days */, GAP = 10 * MIN /* a new start of the server, or a train in a tunnel, is no pause */, QUIET = 3 /* so many minutes without felling anything: then he does something else */, NAMES = 4, LANDS = 40;
const own = (o, k) => Object.hasOwn(o, k), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), fin = Number.isFinite;
/** m minutes: a with the auto mode, f fighting by hand, the rest is standing, trading, walking. k felled, x experience, g coins, n times he came, run: the longest stretch in minutes that he was in on this day, however early it began.
 *  h: minutes of each hour of the day in Thailand, w: minutes in each land, c: [[name, level first, level last, minutes]] of each of his travellers */
const blank = () => ({ m: 0, a: 0, f: 0, k: 0, x: 0, g: 0, n: 0, run: 0, h: Array(24).fill(0), w: {}, c: [] });

export class Diary {
  /** o: { dir, accounts, log, here() -> those who play (hero.mjs), known(id) -> is there such an account, now } */
  constructor(o) { this.o = o; this.now = o.now || Date.now; this.file = path.join(o.dir, 'diary.json'); this.who = new Map() /* account -> { at: last minute he was seen, run: minutes since he came, d: { day: row } } */; this.from = this.now(); this.dirty = false; this.new = new Map() /* what was felled and earned since the last minute */; }
  async open() {
    let q = {}; try { q = JSON.parse(await fs.readFile(this.file, 'utf8')); if (!isObj(q)) q = {}; } catch (e) { if (e.code !== 'ENOENT') { this.o.log('diary.json could not be read and was put aside: ' + e.message); await fs.rename(this.file, `${this.file}.bad-${Date.now()}`).catch(() => { }); } }
    if (fin(q.from) && q.from > 0) this.from = q.from; for (const e of Array.isArray(q.who) ? q.who : []) { if (typeof e?.[0] !== 'string' || !isObj(e[1]) || !isObj(e[1].d)) continue; const d = {}; for (const t in e[1].d) { const r = e[1].d[t]; if (!(+t > 0) || !isObj(r) || !Array.isArray(r.h) || r.h.length !== 24 || !isObj(r.w) || !Array.isArray(r.c)) continue; d[t] = { ...blank(), ...r }; } this.who.set(e[0], { at: +e[1].at || 0, run: +e[1].run || 0, d }); }
    this.timer = setInterval(() => { try { this.minute(); } catch (e) { this.o.log('diary: ' + e.stack); } }, MIN); this.timer.unref(); this.saveT = setInterval(() => { if (this.dirty) this.save().catch(e => this.o.log('diary: ' + e.message)); }, 5 * MIN); this.saveT.unref(); return this; }
  save() { return this.saving = (this.saving || Promise.resolve()).catch(() => { }).then(() => { this.dirty = false; return this.o.accounts.put(this.file, JSON.stringify({ v: 1, from: this.from, who: [...this.who] })).catch(e => { this.dirty = true; throw e; }); }); }
  async close() { clearInterval(this.timer); clearInterval(this.saveT); await this.save().catch(e => this.o.log('diary: ' + e.message)); }

  /** he has felled something, or got something (the same call as in guard.mjs) */
  won(h, kill, gain, exp) { let t = this.new.get(h.id); if (!t) this.new.set(h.id, t = { k: 0, g: 0, x: 0, still: 0 }); t.k += kill; t.g += gain; t.x += exp; }
  /** once a minute, for everybody who plays */
  minute(now = this.now()) {
    const day = dayOf(now), hour = Math.min(23, Math.floor((now - day) / HOUR)), on = new Set(); for (const h of this.o.here()) {
      on.add(h.id); let e = this.who.get(h.id); if (!e) this.who.set(h.id, e = { at: 0, run: 0, d: {} }); const back = now - e.at > GAP || now < e.at, r = e.d[day] ||= blank(); if (back) { e.run = 0; r.n++; } e.at = now; e.run++; if (e.run > r.run) r.run = e.run;
      let t = this.new.get(h.id); if (!t) this.new.set(h.id, t = { k: 0, g: 0, x: 0, still: QUIET }); t.still = t.k ? 0 : t.still + 1; r.m++; r.h[hour]++; if (h.auto) r.a++; else if (t.still < QUIET) r.f++; r.k += t.k; r.g += Math.round(t.g); r.x += Math.round(t.x); t.k = t.g = t.x = 0;
      if (own(r.w, h.land) || Object.keys(r.w).length < LANDS) r.w[h.land] = (own(r.w, h.land) ? r.w[h.land] : 0) + 1; const n = h.t.name || '', c = r.c.find(c => c[0] === n); if (c) { c[2] = h.lv; c[3]++; } else if (r.c.length < NAMES) r.c.push([n, h.lv, h.lv, 1]); }
    for (const id of this.new.keys()) if (!on.has(id)) this.new.delete(id); if (on.size) this.dirty = true;
    if (day !== this.day) { this.day = day; for (const [id, e] of this.who) { for (const t in e.d) if (day - t >= KEEP * DAY) delete e.d[t]; if (!on.has(id) && (!Object.keys(e.d).length || this.o.known?.(id) === false)) this.who.delete(id); } this.dirty = true; } }
  /** a guest has an account now. If that one has played before, both have been him */
  moved(from, to) {
    const e = this.who.get(from); if (!e) return; this.who.delete(from); this.dirty = true; const o = this.who.get(to); if (!o) return void this.who.set(to, e); if (e.at > o.at) { o.at = e.at; o.run = e.run; }
    for (const t in e.d) { const a = o.d[t], b = e.d[t]; if (!a) { o.d[t] = b; continue; } for (const k of ['m', 'a', 'f', 'k', 'x', 'g', 'n']) a[k] += b[k]; a.run = Math.max(a.run, b.run); a.h = a.h.map((v, i) => Math.min(60, v + b.h[i])); for (const k in b.w) a.w[k] = (own(a.w, k) ? a.w[k] : 0) + b.w[k]; for (const c of b.c) if (a.c.length < NAMES && !a.c.some(q => q[0] === c[0])) a.c.push(c); } }

  /** the days of one of them, the last one first */
  of(id) { const e = this.who.get(id); return e ? Object.entries(e.d).map(([t, r]) => ({ t: +t, ...r })).sort((a, b) => b.t - a.t) : []; }
  /** several days as one: the hours are added up, the levels go from the first day to the last */
  sum(id, from, to) {
    const L = this.of(id).filter(r => r.t >= from && r.t <= to); if (!L.length) return null; const s = blank(); for (const r of L.reverse()) { for (const k of ['m', 'a', 'f', 'k', 'x', 'g', 'n']) s[k] += r[k]; s.run = Math.max(s.run, r.run); r.h.forEach((v, i) => { s.h[i] += v; }); for (const k in r.w) s.w[k] = (own(s.w, k) ? s.w[k] : 0) + r.w[k]; for (const [n, a, b, m] of r.c) { const c = s.c.find(c => c[0] === n); if (c) { c[2] = b; c[3] += m; } else s.c.push([n, a, b, m]); } }
    return { ...s, days: L.length, c: s.c.sort((a, b) => b[3] - a[3]), w: Object.entries(s.w).sort((a, b) => b[1] - a[1]).slice(0, 5) }; }
  /** who has played most: back 0 = today, 1 = yesterday; days = so many of them */
  most(back, days, n = 50) { const to = dayOf(this.now() - back * DAY), from = to - (days - 1) * DAY, L = []; for (const id of this.who.keys()) { const s = this.sum(id, from, to); if (s) L.push([id, s]); } return { from: Math.max(from, dayOf(this.from)), to, all: L.length, L: L.sort((a, b) => b[1].m - a[1].m).slice(0, n) }; }
}
