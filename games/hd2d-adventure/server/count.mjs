// What has happened on this server, in numbers, for the page of its owner (somsee.mjs): one row for each hour and one for each day, who has an account and
// how far he has come, how the machine is doing, and the last lines of the log. Numbers only: nothing in here decides anything, and if the file is lost the
// game goes on as before.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { BEASTS } from '../src/bestiary.js';
import { split, item, valid } from '../src/items.js';
import { rung } from '../src/clan.js';

const MIN = 60e3, HOUR = 36e5, DAY = 864e5, ZONE = 7 * HOUR /* the day of the players begins at midnight in Thailand, wherever the machine stands */;
const HOURS = 1440, DAYS = 800, MINS = 1440, LINES = 400, z = ms => new Promise(r => setTimeout(r, ms)), own = (o, k) => Object.hasOwn(o, k), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v);
export const dayOf = t => Math.floor((t + ZONE) / DAY) * DAY - ZONE, hourOf = t => Math.floor(t / HOUR) * HOUR;
/** coins that only go from one player to another, or from his till into his purse: no more and no fewer of them in the world */
export const MOVES = new Set(['swap', 'shopbuy', 'shopsold', 'fairbuy', 'fairsold', 'fairback', 'want', 'wantback', 'wantgot', 'wantsell', 'till']);
const KEYS = ['top', 'in', 'neu', 'neug', 'min', 'kill', 'boss', 'mini', 'dead', 'exp', 'gain', 'spent', 'say', 'deal', 'shop', 'fair', 'soul', 'plus10', 'god', 'box', 'bore', 'gift', 'cup', 'diain', 'diaout', 'err'];
const blank = t => ({ t, ...Object.fromEntries(KEYS.map(k => [k, 0])), os: 0, oc: 0, act: 0 }), stage = lv => lv >= 120 ? 120 : Math.floor((Math.max(1, lv) - 1) / 10) * 10 + 1 /* 1, 11, 21 ... 111; and 120 for itself */;
/** what a line of the log has to have in it to be a problem */
const BAD = /uncaught|unhandled|\b\w*Error\b|\n\s+at |ENOSPC|EACCES|EIO|EMFILE|damaged|cannot |could not|^(store|sweep|realm|warm|hall|game|deal|go|http|upgrade|press|who|greet|somsee|api|act)\b.*: /i;

export class Count {
  /** o: { dir, accounts, log, version, fast: 1 for tests (counts at once) } */
  constructor(o) {
    this.o = o; this.file = path.join(o.dir, 'stats.json'); this.hours = []; this.days = []; this.mins = []; this.best = { n: 0, at: 0 }; this.boots = []; this.bads = []; this.lines = []; this.who = new Map() /* account -> what is known of it without reading its file */; this.seenH = new Set(); this.seenD = new Set(); this.census = { busy: false, done: 0, of: 0, at: 0, G: null }; this.bytes = 0; this.t0 = Date.now(); this.cpuT = [Date.now(), process.cpuUsage()]; this.cpu = 0;
    this.lag = monitorEventLoopDelay({ resolution: 20 }); this.lag.enable(); this.late = null; this.five = []; this.net = { req: 0, no: 0, err: 0, out: 0 }; }
  async open() {
    let q = {}; try { q = JSON.parse(await fs.readFile(this.file, 'utf8')); if (!isObj(q)) q = {}; } catch (e) { if (e.code !== 'ENOENT') { this.o.log('stats.json could not be read, counting begins anew: ' + e.message); await fs.rename(this.file, `${this.file}.bad-${Date.now()}`).catch(() => { }); } }
    const now = Date.now(), rows = L => (Array.isArray(L) ? L : []).filter(r => isObj(r) && r.t > 0).map(r => ({ ...blank(r.t), ...r })); this.hours = rows(q.hours); this.days = rows(q.days); this.mins = (Array.isArray(q.mins) ? q.mins : []).filter(e => Array.isArray(e) && now - e[0] < DAY); if (q.best?.n > 0) this.best = q.best; this.bads = Array.isArray(q.bads) ? q.bads : []; this.lines = [...this.bads];
    if (this.hours.at(-1)?.t === hourOf(now)) this.seenH = new Set(q.seenH); if (this.days.at(-1)?.t === dayOf(now)) this.seenD = new Set(q.seenD); this.boots = [{ at: now, ver: this.o.version, clean: q.open !== true }, ...(Array.isArray(q.boots) ? q.boots : [])].slice(0, 20); this.roll(now); /* half a file from a machine that stopped */ for (const f of await fs.readdir(this.o.dir).catch(() => [])) if (/^(stats|somsee|somsee-key|guard|cash|diary)\.json\.\d+\.\d+\.tmp$/.test(f)) await fs.rm(path.join(this.o.dir, f), { force: true }).catch(() => { }); /* a full disk must not keep the game from starting: numbers are not worth that */ await this.save(true).catch(e => this.o.log('stats: ' + e.message));
    this.timer = setInterval(() => { try { this.minute(); } catch (e) { this.o.log('stats: ' + e.stack); } }, MIN); this.timer.unref(); this.saveT = setInterval(() => this.save().catch(e => this.o.log('stats: ' + e.message)), this.o.fast ? 1000 : MIN); this.saveT.unref();
    this.o.accounts.on = (id, q, from, neu) => this.account(id, q, from, neu); this.againT = setInterval(() => this.scan().catch(e => this.o.log('stats: ' + e.stack)), 6 * HOUR); this.againT.unref(); return this; }
  /** everything else is up and running now: the accounts are looked through for the first time */
  begin() { this.firstT = setTimeout(() => this.scan().catch(e => this.o.log('stats: ' + e.stack)), this.o.fast ? 0 : 10000); this.firstT.unref(); }
  /** one at a time: whoever asks while it is written waits for the next */
  save(open = true) { return this.saving = (this.saving || Promise.resolve()).catch(() => { }).then(() => this.o.accounts.put(this.file, JSON.stringify({ v: 1, open, best: this.best, boots: this.boots, bads: this.bads, seenH: [...this.seenH], seenD: [...this.seenD], mins: this.mins, hours: this.hours, days: this.days }))); }
  async close() { for (const t of [this.timer, this.saveT, this.againT]) clearInterval(t); clearTimeout(this.firstT); clearTimeout(this.badT); this.shut = true; this.lag.disable(); await this.save(false).catch(e => this.o.log('stats: ' + e.message)); }

  // ---- rows
  roll(now = Date.now()) {
    /* a clock that is put right by a moment does not make the same day twice */ const next = (L, t, most) => { const l = L.at(-1)?.t; if (l !== undefined && l - t > most) { while (L.length && L.at(-1).t > t) L.pop(); /* it ran ahead: those days have not been yet */ return L.at(-1)?.t !== t; } return l === undefined || t > l; }; if (next(this.hours, hourOf(now), 2 * HOUR)) { this.hours.push(blank(hourOf(now))); this.seenH.clear(); while (this.hours.length > HOURS) this.hours.shift(); } if (next(this.days, dayOf(now), 2 * DAY)) { this.days.push(blank(dayOf(now))); this.seenD.clear(); while (this.days.length > DAYS) this.days.shift(); /* why the coins came and went is kept for a month only */ for (const r of this.days.slice(0, -35)) delete r.why; } this.h = this.hours.at(-1); this.d = this.days.at(-1); }
  /** one more request, refusal, error of ours, or somebody who is shut out: per minute */
  hit(k) { this.net[k]++; }
  add(k, n = 1) { if (Date.now() >= this.h.t + HOUR) this.roll(); this.h[k] = (this.h[k] || 0) + n; this.d[k] = (this.d[k] || 0) + n; /* an older day knows less */ }
  /** somebody plays: counted once an hour and once a day */
  came(id) { this.roll(); const s = id.slice(0, 12); if (!this.seenH.has(s)) { this.seenH.add(s); this.h.act++; } if (!this.seenD.has(s)) { this.seenD.add(s); this.d.act++; } }
  /** once a minute: how many are here, how long they have been playing */
  minute(now = Date.now()) {
    const n = this.o.players?.() || 0, on = this.o.playing?.() || []; this.roll(now); const l = this.lags(), N = this.net, cpu = this.used(); this.lag.reset(); this.five.push(l); if (this.five.length > 5) this.five.shift(); this.late = { mid: this.five.reduce((a, e) => a + e.mid, 0) / this.five.length, high: Math.max(...this.five.map(e => e.high)), max: Math.max(...this.five.map(e => e.max)) }; this.late.mid = Math.round(this.late.mid * 10) / 10; this.net = { req: 0, no: 0, err: 0, out: 0 }; this.last = N; this.mins.push([now, n, l.high, cpu, Math.round(process.memoryUsage.rss() / 1048576), N.req, N.no + N.err, N.out]); while (this.mins.length > MINS || now - this.mins[0]?.[0] > DAY) this.mins.shift(); for (const r of [this.h, this.d]) { r.os += n; r.oc++; } for (const id of on) this.came(id); this.add('min', on.length); this.top(n); }
  /** % of one core since the last minute */
  used() { const now = Date.now(), [t, c] = this.minC || [this.t0, { user: 0, system: 0 }], u = process.cpuUsage(); this.minC = [now, u]; return now - t < 1000 ? 0 : Math.round((u.user + u.system - c.user - c.system) / 10 / (now - t) * 10) / 10; }
  top(n) { this.roll(); if (n > this.h.top) this.h.top = n; if (n > this.d.top) this.d.top = n; if (n > this.best.n) this.best = { n, at: Date.now() }; }
  row(r) { if (!r) return null; const { os, oc, why, ...o } = r; for (const k of ['exp', 'gain', 'spent', 'min']) o[k] = Math.round(o[k]); return { ...o, on: oc ? Math.round(os / oc * 10) / 10 : 0 }; }
  series(by) { this.roll(); return { by, L: by === 'min' ? this.mins : (by === 'hour' ? this.hours : this.days).map(r => this.row(r)) }; }
  /** the entries of a traveller's own book (src/ledger.js): where coins come from and where they go */
  book(L) { for (const e of L) { const g = e.gold; if (!g) continue; const w = e.why === 'sold' && e.who ? 'shopsold' /* by another player: his coins, not new ones */ : e.why === 'shopsold' && !e.who ? 'sold' /* and nobody stands behind a customer without a name */ : String(e.why || 'other').slice(0, 16), move = MOVES.has(w); if (!move) this.add(g > 0 ? 'gain' : 'spent', Math.abs(g)); else this.roll(); const M = this.d.why ||= {}, q = own(M, w) ? M[w] : M[w] = [0, 0, 0, 0], i = g > 0 ? 0 : 2; q[i] += Math.abs(g); q[i + 1]++; } }
  money(days) { this.roll(); const o = { into: {}, out: {}, moved: {} }, from = dayOf(Date.now()) - (days - 1) * DAY, put = (O, w, n, c) => { const q = O[w] ||= [0, 0]; q[0] += n; q[1] += c; }; for (const r of this.days) if (r.t >= from && r.why) for (const [w, [a, an, b, bn]] of Object.entries(r.why)) if (MOVES.has(w)) { if (a) put(o.moved, w, a, an); } else { if (a) put(o.into, w, a, an); if (b) put(o.out, w, b, bn); } return Object.fromEntries(Object.entries(o).map(([k, O]) => [k, Object.entries(O).map(([w, [n, c]]) => [w, Math.round(n), c]).sort((a, b) => b[1] - a[1])])); }
  /** something that everybody hears of (hall.cry), or that an errand may be waiting for (game.story) */
  cry(k, v) { if (k === 'soul') this.add('soul'); else if (k === 'plus') this.add('plus10'); else if (k === 'bore') this.add('bore'); else if (k === 'god') this.add('god'); else if (k === 'box') this.add('box'); else if (k === 'mvp') this.add(BEASTS[v]?.mini ? 'mini' : 'boss'); }
  story(ev) { if (ev.do === 'slay') this.add('kill'); }

  // ---- the log
  line(s) { const bad = BAD.test(s) && !/^(wrong password|join|login|new password|watch:|by the owner) ?/.test(s) /* names that players have chosen stand in these */, e = { at: Date.now(), s: String(s).slice(0, 1500), ...(bad ? { bad: true } : {}) }; this.lines.push(e); if (this.lines.length > LINES) this.lines.shift(); if (!bad) return; if (this.h) this.add('err'); this.bads.push(e); if (this.bads.length > 60) this.bads.shift(); /* the next thing may be the end of this process: what led to it is kept */ if (!this.shut && this.h) this.badT ||= setTimeout(() => { this.badT = 0; this.save().catch(() => { }); }, 3000).unref(); }

  // ---- everybody who has an account
  /** one account as it was just written; q = null: it is gone. from = the guest it was before; neu = it was made just now */
  account(id, q, from, neu) { if (from) { this.who.delete(from); /* he is still the same one */ for (const S of [this.seenH, this.seenD]) if (S.delete(from.slice(0, 12))) S.add(id.slice(0, 12)); } if (!q) return this.who.delete(id); const one = me => { const t = me?.t; let k = 0; if (isObj(t?.book)) for (const b in t.book) k += +t.book[b] || 0; return { tn: t?.name || null, lv: t ? +me.l?.[0] || 1 : 0, job: t?.job || null, adv: !!t?.adv, god: !!t?.god, sex: t?.sex || null, gold: (+t?.gold || 0) + (+t?.stall?.till || 0), k }; }, L = isObj(q.saves?.cast?.L) ? Object.values(q.saves.cast.L).filter(o => o?.t) : [], e = { name: q.guest ? null : q.name, made: q.made || 0, seen: q.seen || q.made || 0, ...one(q.saves?.me), /* the others of the same account, who rest (src/cast.js) */ more: L.map(one) }; this.who.set(id, e); if (neu) this.add(q.guest ? 'neug' : 'neu'); }
  /** reads every account once, slowly, so that nobody who plays feels it: what is in the bags and the stores of all of them, together */
  async scan() {
    const C = this.census; if (C.busy) return; C.busy = true; C.done = C.of = 0; const A = this.o.accounts, first = !this.scanned, t0 = Date.now(); try {
      const F = (await fs.readdir(A.dir)).filter(f => /^[0-9a-f]{40}\.json$/.test(f)), G = { store: 0, goods: {}, rare: {}, plus: {}, grades: {}, souls: {}, pets: {} }, inc = (O, k, n = 1) => O[k] = (own(O, k) ? O[k] : 0) + n; C.of = F.length; let bytes = 0;
      const things = (L, x = 1) => { for (const k in L) { const n = (+L[k] || 0) * x; if (!(n > 0) || !valid(k)) continue; const [b, g, p, s] = split(k), I = item(k); G.store += n; inc(G.goods, b, n); if (I.slot || I.pslot) { inc(G.grades, g, n); if (p) inc(G.plus, p, n); for (const c of s) inc(G.souls, c, n); if (p >= 7 || s.length || I.god) inc(G.rare, k, n); } else if (I.soul) inc(G.souls, k, n); } };
      for (const f of F) { if (this.shut) return; const id = f.slice(0, -5); try { const s = await fs.stat(path.join(A.dir, f)); bytes += s.size; const h = this.o.live?.(id), q = await A.read(id); if (q) { if (h) q.saves = { ...q.saves, me: h.save() }; if (first || !this.who.has(id)) this.account(id, q); for (const t of [q.saves?.me, ...Object.values(q.saves?.cast?.L || {})].map(o => o?.t)) if (t) { if (isObj(t.bag)) things(t.bag); if (isObj(t.store)) things(t.store); if (Array.isArray(t.stall?.list) && !t.stall.rug) for (const e of t.stall.list) if (typeof e?.[0] === 'string') things({ [e[0]]: e[1] }); for (const p of Array.isArray(t.pets) ? t.pets : []) { inc(G.pets, p.k); for (const s of ['hat', 'charm']) if (p[s]) things({ [p[s]]: 1 }); } } } } catch (e) { if (e.code !== 'ENOENT') this.o.log(`${f}: ${e.message}`); } C.done++; if (!this.o.fast && !(C.done % 10)) await z(Math.min(100, 5 + (Date.now() - t0) / C.done)); else await new Promise(r => setImmediate(r)); }
      this.bytes = bytes; const top = (O, n) => Object.entries(O).sort((a, b) => b[1] - a[1]).slice(0, n), nums = O => Object.entries(O).map(([k, n]) => [+k, n]).sort((a, b) => a[0] - b[0]); C.G = { store: G.store, goods: top(G.goods, 60), rare: Object.entries(G.rare).sort((a, b) => a[1] - b[1] || split(b[0])[2] - split(a[0])[2]).slice(0, 60), plus: nums(G.plus), grades: nums(G.grades), souls: top(G.souls, 100), pets: top(G.pets, 60) }; C.at = Date.now(); this.scanned = true;
    } finally { C.busy = false; } }
  /** e as a line of a list */
  one(id, e) { const h = e.rests ? null : this.o.live?.(id); return { id, name: e.name, tn: h?.t?.name || e.tn, lv: h?.lv || e.lv, job: h ? h.t.job || null : e.job, adv: h ? !!h.t.adv : !!e.adv, god: h ? !!h.t.god : e.god, gold: h ? h.t.gold + (h.t.stall?.till || 0) : e.gold, k: e.k }; }
  /** about all travellers: who they are is known at any moment, what they own was counted some time ago */
  all(realm) {
    const L = [...this.who].flatMap(([id, e]) => [[id, e], ...e.more.map(m => [id, { name: e.name, ...m, rests: true }])]).filter(([, e]) => e.tn), inc = (M, k) => M.set(k, (M.get(k) || 0) + 1), J = new Map(), V = new Map(), sex = { m: 0, f: 0 }; let gold = 0, adv = 0, god = 0; for (const [, e] of L) { inc(J, e.job || 'novice'); inc(V, stage(e.lv)); sex[e.sex === 'f' ? 'f' : 'm']++; gold += e.gold; if (e.adv) adv++; if (e.god) god++; } const best = f => [...L].sort((a, b) => f(b[1]) - f(a[1])).slice(0, 20).filter(([, e]) => f(e) > 0).map(([id, e]) => this.one(id, e));
    const guilds = [...realm.clans.all.values()].map(g => ({ n: g.n, l: rung(g.x), men: g.men.length, x: g.x })).sort((a, b) => b.x - a.x).slice(0, 20), rows = [...realm.fair.rows.values()].filter(r => !r.bot);
    return { n: L.length, sex, jobs: [...J].sort((a, b) => b[1] - a[1]), adv, god, lvs: [...V].sort((a, b) => a[0] - b[0]), gold, rich: best(e => e.gold), high: best(e => e.lv), fighters: best(e => e.k), guilds, fair: { rows: rows.length, worth: rows.reduce((s, r) => s + r.n * r.c, 0) }, ...(this.census.G || {}) }; }
  /** how many accounts, how many of them still come */
  people() { const now = Date.now(); if (this.pplT && now - this.pplT < (this.o.fast ? 0 : this.who.size > 2000 ? 20000 : 500)) return this.ppl; const o = { members: 0, guests: 0, new1: 0, new1g: 0, act1: 0, act7: 0, act30: 0 }, C = [[1, 2, 9], [7, 8, 30]].map(([d, a, b]) => ({ d, a, b, n: 0, y: 0 })); for (const e of this.who.values()) { const age = now - e.made, ago = now - e.seen; if (e.name) o.members++; else o.guests++; if (age < DAY) e.name ? o.new1++ : o.new1g++; if (!e.tn) continue; if (ago < DAY) o.act1++; if (ago < 7 * DAY) o.act7++; if (ago < 30 * DAY) o.act30++; for (const c of C) if (age >= c.a * DAY && age < c.b * DAY) { c.n++; if (e.seen - e.made >= c.d * DAY) c.y++; } } /* of only a few people a share says nothing */ [o.stay1, o.stay7] = C.map(c => c.n >= 5 ? c.y / c.n : null); this.pplT = now; return this.ppl = o; }

  // ---- the machine
  lags() { const L = this.lag, ms = v => Math.max(0, Math.round(v / 1e5) / 10 - 20); return L.count ? { mid: Math.round(ms(L.percentile(50)) * 10) / 10, high: Math.round(ms(L.percentile(99)) * 10) / 10, max: Math.round(ms(L.max) * 10) / 10 } : { mid: 0, high: 0, max: 0 }; }
  async host() {
    const now = Date.now(); if (now - this.cpuT[0] > 3000) { const u = process.cpuUsage(this.cpuT[1]); this.cpu = Math.round((u.user + u.system) / 1000 / (now - this.cpuT[0]) * 1000) / 10; this.cpuT = [now, process.cpuUsage()]; } const m = process.memoryUsage(), d = await fs.statfs?.(this.o.dir).catch(() => null); if (this.limit === undefined) this.limit = await this.most();
    let backup = null; try { const [name, size, at] = (await fs.readFile(path.join(this.o.dir, 'last-backup'), 'utf8')).trim().split(/\s+/); if (/^[\w.-]{1,80}$/.test(name) && +at > 0) backup = { name, size: +size || 0, at: +at * 1000 }; } catch { /* none was made since the machine knows how to say so */ }
    return { version: this.o.version, node: process.version, up: Math.round((now - this.t0) / 1000), cpu: this.cpu, cores: os.cpus().length, load: os.loadavg().map(v => Math.round(v * 100) / 100), rss: m.rss, heap: m.heapUsed, limit: this.limit, mem: { total: os.totalmem(), free: this.o.free ? this.o.free() : await free() }, disk: d ? { total: d.blocks * d.bsize, free: d.bavail * d.bsize } : null, data: this.bytes, lag: this.late || this.lags(), net: this.last || this.net, backup, boots: this.boots }; }
  /** how much memory this service may use, if the machine has set a limit */
  async most() { try { const g = /^0::(\/.*)$/m.exec(await fs.readFile('/proc/self/cgroup', 'utf8'))?.[1]; if (!g || g.includes('..')) return null; for (const p of [g, '/']) { const s = await fs.readFile(path.join('/sys/fs/cgroup', p, 'memory.max'), 'utf8').catch(() => ''); if (+s > 0) return +s; } } catch { /* another kind of system */ } return null; }
}
/** what can still be used: memory that only holds files counts as free, as os.freemem() does not */
async function free() { try { const m = /^MemAvailable:\s+(\d+) kB/m.exec(await fs.readFile('/proc/meminfo', 'utf8')); if (m) return +m[1] * 1024; } catch { /* not Linux */ } return os.freemem(); }
export { stage };
