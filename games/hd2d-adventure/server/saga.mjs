// How the great ones were fought: who, how many, how long, by hand or with the auto mode, from where, and with what on. For the owner only (somsee.mjs, page "สู้บอส"), so that he can see
// whether a boss falls as it should or through a hole in the game. It decides nothing: whatever goes wrong in here, the fight goes on, and if the file is lost so does the game.
import fs from 'node:fs/promises';
import path from 'node:path';
import { BEASTS } from '../src/bestiary.js';
import { SLOTS } from '../src/items.js';
import { points } from '../src/deeds.js';

const MIN = 60e3, DAY = 864e5, KEEP = 14 /* days */, MOST = { won: 100, lost: 50 } /* so many fights with each kind */, MEN = 12 /* of one fight */, BUILD = 3 /* of the best of them it is kept what they wore */, SPOTS = 24, NEAR = 3 /* m: that is the same place */, TICKLE = 0.05 /* of its life: less than that was no fight, unless somebody fell */, SEEN = 64 /* m: who lies there has fell in this fight */;
const own = (o, k) => Object.hasOwn(o, k), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;

/** one fight while it goes on: hangs on the foe */
export class Tale {
  constructor(now) { this.t0 = now; this.men = new Map() /* key of his line in the deeds -> what he does */; this.low = 1; this.top = 1; this.shut = 0 /* so many times it could not get at anybody and did what it does then (siege.js) */; this.cut = false /* the server went down in the middle of it */; this.home = 0 /* times it was led so far off that it went home */; }
  man(s, now) { let m = this.men.get(s.key); if (!m) { s.dip = s.hp ?? 1; this.men.set(s.key, m = { s, t0: now, t: now, d: 0, a: 0, far: 0, hp: 1, up0: s.rise || 0, down: 0, shut: 0, L: [] }); } return m; }
  /** d: shares of its life as one fighter meets it. What he hit it with from one place is added up there */
  blow(s, f, d, now) {
    const m = this.man(s, now), p = s.h.p?.m, x = s.h.x, z = s.h.z; m.t = now; m.d += d; if (s.h.auto) m.a += d; m.far += d * Math.hypot(x - f.x, z - f.z); m.hp = Math.min(m.hp, s.dip ?? 1); s.dip = s.hp ?? 1; /* the least he had since his last blow, whatever he has drunk since (wild.mjs, pulse) */ m.up = (s.rise || 0) - m.up0;
    let q = m.L.find(q => Math.hypot(q.x - x, q.z - z) < NEAR); if (!q) { if (m.L.length >= SPOTS) m.L.splice(m.L.reduce((a, e, i) => e.d < m.L[a].d ? i : a, 0), 1); m.L.push(q = { x, y: p?.[1] ?? 0, z, d: 0 }); } q.d += d; this.low = Math.min(this.low, Math.max(0, f.hp / f.max)); this.top = Math.max(this.top, f.max / f.base); }
  fell(s, now) { const m = this.men.get(s.key); if (m) { m.down++; m.hp = 0; m.t = now; } }
}

/** what he wears and has learned: enough to fight the same fight again in a trial, and nothing that is only his own business */
const build = t => ({ wear: Object.fromEntries(SLOTS.filter(k => typeof t[k] === 'string' && t[k]).map(k => [k, t[k]])), st: isObj(t.st) ? { ...t.st } : null, sk: isObj(t.sk) ? { ...t.sk } : null, pet: t.pets?.[t.pet] ? [t.pets[t.pet].k, t.pets[t.pet].lv] : null, ride: t.pets?.[t.mount] ? [t.pets[t.mount].k, t.pets[t.mount].lv] : null });
/** the way he has put most into: 1... , 0 = none */
const wayOf = t => { const n = {}; for (const k in t.sk || {}) { const m = /^x([1-5])\d$/.exec(k); if (m) n[m[1]] = (n[m[1]] || 0) + t.sk[k]; } return +Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 0; };

/** what makes a victory worth a look. None of it is a proof: a good player with good things may have earned every one of them.
 *  low: alone, and no higher than the foe.  shut: it could not get at them again and again.  still: alone, nearly all from one place.  safe: alone, and hardly ever hurt.
 *  quick: gone in no time although he was not far above it.  home: it was led off and went home.  auto: alone with the auto mode, hardly above it.  house: several of them, all from one address */
export function odd(r) {
  if (!r.won) return []; const o = [], m = r.L[0]; if (!m) return o; const solo = r.n === 1, up = m.lv - r.lv, mild = own(MILD, r.k); if (solo && up <= 0 && !mild && !(m.god && r.k !== 'zenith')) o.push('low'); if (r.shut >= 3) o.push('shut'); if (solo && m.st >= 0.9 && r.s >= 20 && up < 25) o.push('still'); if (solo && m.hp >= 0.85 && !m.dn && r.s >= 30 && up < 20) o.push('safe');
  if (r.s < 20 && Math.max(...r.L.map(m => m.lv)) < r.lv + 15 && !mild) o.push('quick'); if (r.home >= 2) o.push('home'); if (solo && m.a >= 0.9 && up < 5 && !mild) o.push('auto'); if (r.n > 1 && r.house === 1) o.push('house'); return o; }
const MILD = { golem: 1 } /* meant to be felled by one alone */;

export class Saga {
  /** o: { dir, accounts, log, now } */
  constructor(o) { this.o = o; this.now = o.now || Date.now; this.file = path.join(o.dir, 'saga.json'); this.L = []; this.from = this.now(); this.all = {} /* kind -> since the book was begun */; this.dirty = false; }
  async open() {
    let q = {}; try { q = JSON.parse(await fs.readFile(this.file, 'utf8')); if (!isObj(q)) q = {}; } catch (e) { if (e.code !== 'ENOENT') { this.o.log('saga.json could not be read and was put aside: ' + e.message); await fs.rename(this.file, `${this.file}.bad-${Date.now()}`).catch(() => { }); } }
    if (q.from > 0) this.from = q.from; this.L = (Array.isArray(q.L) ? q.L : []).filter(r => isObj(r) && r.at > 0 && typeof r.k === 'string' && own(BEASTS, r.k) && Array.isArray(r.L) && r.L.every(isObj)); if (isObj(q.all)) for (const k in q.all) if (own(BEASTS, k) && isObj(q.all[k])) this.all[k] = { won: 0, solo: 0, lost: 0, low: null, ...q.all[k] }; this.trim();
    this.saveT = setInterval(() => { if (this.dirty) this.save().catch(e => this.o.log('saga: ' + e.message)); }, 5 * MIN); this.saveT.unref(); return this; }
  save() { return this.saving = (this.saving || Promise.resolve()).catch(() => { }).then(() => { this.dirty = false; return this.o.accounts.put(this.file, JSON.stringify({ v: 1, from: this.from, all: this.all, L: this.L })).catch(e => { this.dirty = true; throw e; }); }); }
  async close() { clearInterval(this.saveT); await this.save().catch(e => this.o.log('saga: ' + e.message)); }
  sort(r) { return !r.won ? 'lost' : BEASTS[r.k].mini ? 'mini' : 'boss'; }
  /** the oldest go: each kind has its own room, so that one that falls every other minute pushes out no rare one */
  trim(now = this.now()) { const n = {}; this.L = this.L.filter(r => now - r.at < KEEP * DAY).reverse().filter(r => { const s = r.won ? 'won' : 'lost', k = s + r.k; return (n[k] = (n[k] || 0) + 1) <= MOST[s]; }).reverse(); }

  /** the fight is over. f: the foe with its tale, land, won, list: the deeds as they were counted (deeds.js), who(row) -> the one who did them, mates(s) -> how many of his party stand by */
  end(f, land, won, list, who, mates) {
    const T = f.tale, now = this.now(); f.tale = null; if (!T || !T.men.size) return null; const all = [...T.men.values()], sum = all.reduce((a, m) => a + m.d, 0), downs = all.reduce((a, m) => a + m.down, 0); if (!won && sum < TICKLE && !downs) return null;
    const rows = new Map(); for (const r of list) { const s = who(r); if (s) { rows.set(s.key, r); T.man(s, now).s = s; } } /* some only gave life, or stood in front; and a guest who made an account meanwhile is a new one here */
    for (const m of all) { m.hp = Math.min(m.hp, m.s.dip ?? 1); m.up = Math.max(m.up || 0, (m.s.rise || 0) - m.up0); }
    /* whoever loaded his page anew in the middle of it has two lines: one traveller is one */ const one = new Map(); for (const m of T.men.values()) { const r = rows.get(m.s.key), e = { m, pts: r ? points(r) : m.d, heal: r?.heal || 0, guard: r?.guard || 0, mvp: !!r?.mvp }, k = m.s.h.t?.id || m.s.key, w = one.get(k); if (!w) { one.set(k, e); continue; } const [a, b] = w.m.t <= m.t ? [w.m, m] : [m, w.m]; one.set(k, { pts: w.pts + e.pts, heal: w.heal + e.heal, guard: w.guard + e.guard, mvp: w.mvp || e.mvp, m: { ...b, d: a.d + b.d, a: a.a + b.a, far: a.far + b.far, hp: Math.min(a.hp, b.hp), up: (a.up || 0) + (b.up || 0), down: a.down + b.down, shut: a.shut + b.shut, L: [...a.L, ...b.L] } }); }
    const M = [...one.values()].map(e => ({ ...e, t: e.m.s.h.t || {}, best: e.m.L.reduce((a, q) => !a || q.d > a.d ? q : a, null) })).sort((a, b) => b.pts - a.pts), whole = M.reduce((a, q) => a + q.pts, 0) || 1, real = M.filter(q => q.pts / whole >= 0.03 || q.pts >= 0.1);
    const o = { at: now, k: f.kind, lv: f.lv, land, won: won ? 1 : 0, s: Math.round(((won ? now : Math.max(...all.map(m => m.t))) - T.t0) / 1000), low: r3(won ? 0 : T.low), top: r1(T.top), shut: T.shut, home: T.home, n: Math.max(1, real.length), all: M.length, house: new Set(real.map(q => q.m.s.h.p?.line?.home || q.m.s.h.id)).size, near: mates?.(M[0].m.s) || 0, ...(T.cut ? { cut: 1 } : {}),
      L: M.slice(0, MEN).map(({ m, heal, guard, mvp, t, best, pts }, i) => ({ id: m.s.h.id, tn: t.name || '', lv: m.s.h.lv, ln: m.s.might?.loan || 0, job: t.job || null, adv: !!t.adv, god: !!t.god, w: wayOf(t), part: r3(pts / whole), d: r3(m.d), a: m.d > 0 ? r3(m.a / m.d) : m.s.h.auto ? 1 : 0, h: r1(heal), g: r1(guard), up: r1(m.up || 0), dn: m.down, hp: r3(m.hp), far: m.d > 0 ? r1(m.far / m.d) : 0, sh: m.shut, st: m.d > 0 && best ? r3(best.d / m.d) : 0, at: best ? [r1(best.x), r1(best.y), r1(best.z)] : null, mvp: won && mvp ? 1 : 0, ...(i < BUILD ? { b: build(t) } : {}) })) };
    const A = this.all[f.kind] ||= { won: 0, solo: 0, lost: 0, low: null }, m = o.L[0]; if (won) { A.won++; if (o.n === 1) { A.solo++; if (!A.low || m.lv < A.low[0]) A.low = [m.lv, m.tn, now]; } } else if (!T.cut) A.lost++;
    this.L.push(o); this.dirty = true; if (!(this.L.length % 50)) this.trim(now); return o; }

  /** a guest has an account now */
  moved(from, to) { for (const r of this.L) for (const m of r.L) if (m.id === from) { m.id = to; this.dirty = true; } }
  /** what the page asks for. sort: boss, mini, lost or odd, k: one kind, q: a name; the last ones first */
  list({ sort = '', k = '', q = '', n = 50 } = {}) { const L = []; let all = 0; for (let i = this.L.length - 1; i >= 0; i--) { const r = this.L[i], o = odd(r); if (sort === 'odd' ? !o.length : sort && this.sort(r) !== sort) continue; if (k && r.k !== k) continue; if (q && !r.L.some(m => m.tn.toLowerCase().includes(q))) continue; all++; if (L.length < n) L.push({ ...r, odd: o }); } return { since: this.from, n: all, L }; }
  /** every kind that was ever fought: how often it won and lost, and the lowest who did it alone */
  sums() { return Object.entries(this.all).map(([k, a]) => ({ k, lv: BEASTS[k].lv, mini: !!BEASTS[k].mini, ...a })).sort((a, b) => b.lv - a.lv); }
}
