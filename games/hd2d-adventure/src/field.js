// What lasts longer than a blow: blessings on a fighter, wounds and bonds on a foe, and whatever stands on the field for a while and works
// by itself (towers, traps, storms, walls, a golem). combat.js lays these over Fighter and Arena; the skills of the ways (arts_*.js) use them.
//
// All of it does nothing for somebody else's fighter (`far`): what his skill does is counted on his own page, here it is only to be seen.
import { groundAt } from './player.js';
import { AURA } from './vfx.js';
import { MOST } from './items.js';
import { blessing, isWay } from './ways.js';
import { clamp } from './util.js';

const R = Math.random, near = (m, x, z, r) => Math.hypot(m.x - x, m.z - z) < r + (m.size || 0.4);

/** for a Fighter. A blessing (boon): { id, name, css, t = seconds, per = { might, def, haste, crit, ... as in stats(); def may be below 0 }, and if wanted:
 *  leech = share of the damage that comes back as HP, next = { n: blows, k: how much more each does }, echo = a shadow strikes after every blow for
 *  this share, stone = hearts it takes instead of the body, firm = nothing makes him reel, vow = the last bit of life cannot be taken (what it held
 *  off is counted in `took`), unseen = foes lose sight of him until he strikes, first = how much more that blow does, burn = share a second his blows
 *  set on fire, au = the element of his normal blows, end(f, boon, broken) = when it is over } */
export const fighter = {
  boon(b) { if (this.far || !this.P.hearts) return null; const o = this.boons.find(q => q.id === b.id), q = { ...b, left: b.t, took: 0 }; if (q.next) q.next = { ...q.next }; if (o) o.end = null; this.boons = this.boons.filter(p => p !== o); this.boons.push(q); this.tune(); return q; },
  /** a blessing from somebody: a stronger one of the same kind stays */
  favour(b) { const o = this.has(b.id); return o && o.left > 3 && Object.keys(b.per || {}).some(k => o.per?.[k] > b.per[k]) ? null : this.boon(b); },
  has(id) { return this.boons.find(b => b.id === id) || null; },
  unboon(b, broken = false) { if (typeof b === 'string') b = this.has(b); if (!b || !this.boons.includes(b)) return; this.boons = this.boons.filter(q => q !== b); this.tune(); b.end?.(this, b, broken); },
  /** what he has on and has learned (base), and what is on him just now */
  tune() {
    const L = this.boons, B = this.base || null; let g = B; if (L.some(b => b.per)) { g = { ...(B || {}) }; let quick = 0; for (const b of L) for (const k in b.per) if (k === 'haste') quick += b.per[k]; else g[k] = (g[k] || 0) + b.per[k]; for (const k in MOST) if (g[k] > MOST[k]) g[k] = MOST[k]; if (quick) g.haste = Math.min(0.6, 1 - (1 - (g.haste || 0)) / (1 + quick)); /* so many blows more than without it, however quick he is by himself */ }
    this.gear = g; const any = k => L.find(b => b[k]); this.P.vow = any('vow') || null; this.firm = !!any('firm'); this.unseen = !!any('unseen'); this.echo = any('echo')?.echo || 0; this.leech = L.reduce((s, b) => s + (b.leech || 0), 0); this.sear = L.reduce((s, b) => Math.max(s, b.burn || 0), 0); this.tint = AURA[any('au')?.au] || null; this.tuned?.(); },
  /** every frame */
  fade(dt) { if (!this.boons.length) return; if (!this.P.hearts) { const L = this.boons; this.boons = []; this.tune(); for (const b of L) b.end?.(this, b, true); return; } for (const b of [...this.boons]) if ((b.left -= dt) <= 0) this.unboon(b); },
  /** a blow is about to begin: what waits for it goes into it. Returns how much stronger it is */
  spend(n) { if (n === 'dash' || this.skills[n]?.calm) return 1; let k = 1; for (const b of [...this.boons]) { if (b.next) { k *= 1 + b.next.k; if (--b.next.n <= 0) this.unboon(b); } if (b.unseen) { k *= 1 + (b.first || 0); this.unboon(b); } } return k; },
  /** a blow has landed on him: a skin of stone takes what it can. Returns what is left of it */
  absorb(n) { for (const b of [...this.boons]) if (b.stone > 0 && n > 0) { const v = Math.min(b.stone, n); b.stone -= v; n -= v; if (b.stone <= 1e-3) { if (b.off) b.stone = 0; /* the shield of a God holds on without its stone */ else this.unboon(b, true); } } return n; },
};

/** for the Arena */
export const field = {
  // ---- foes. m = the foe, t = seconds. The heavy ones (bosses, mini-bosses, giants) only grow slow where others lose their footing
  /** everybody who can be hit within r */
  foesAt(x, z, r, y) { return this.mobs.filter(m => m.alive && near(m, x, z, r) && (y === undefined || Math.abs(m.y - y) < 3.5)); },
  numb(m, t) { m.chill = Math.max(m.chill || 0, t); },
  /** thrown off balance; force = even a great one, but never twice in a short while */
  stagger(m, t, { force = false, say } = {}) { if (!m.alive) return; if (m.heavy && !(force && this.time > (m.proudT || 0))) return this.numb(m, t); if (m.heavy) m.proudT = this.time + t + 14; if (say || m.sk) m.daze(t, say); else { m.stun = Math.max(m.stun, t); if (m.puppet) this.wild.shove(m, 0, 0, 0, t); } m.reel = 0; },
  /** held where it stands: it can still strike whoever comes close */
  bind(m, t) { if (!m.alive) return; if (m.heavy) return this.numb(m, t); m.boundT = Math.max(m.boundT || 0, this.time + t); if (m.sk) m.drop(); m.vx = m.vz = 0; },
  /** looks at f and nobody else for t seconds */
  taunt(m, f, t) { if (!m.alive || m.tame || f.far) return; if (m.row) { this.wild.taunt(m, t); if (m.puppet) { m.seen = 4; return; } } m.target = f; m.bored = 0; m.seen = 4; m.lureT = this.time + t; },
  /** its armour breaks: it takes k (0.2 = a fifth) more from everybody */
  crack(m, k, t) { if (!m.alive) return; m.crackK = this.time < (m.crackT || 0) ? Math.max(m.crackK, k) : k; m.crackT = this.time + t; },
  /** goes on hurting: k = share of the attack power a second. The same id twice = longer, not more; heap = up to that many at once */
  wound(m, f, id, k, t, au, heap = 1) { if (!m.alive || f.far) return 0; const L = m.wounds ||= [], c = this.vfx.ctx, w = L.find(w => w.id === id && w.f === f); if (w) { w.t = t; w.k = Math.max(w.k, k); w.n = Math.min(heap, w.n + 1); w.ctx = c; return w.n; } L.push({ id, f, k, t, au, n: 1, w: 0.5, ctx: c }); return 1; },
  /** drawn towards (x, z), v = metres a second. Every frame */
  pull(m, x, z, v, dt) { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d < 0.5 || !m.alive) return; if (m.heavy) { if (m.puppet) return; m.walk(dx / d, dz / d, v * 0.12, dt); return; } m.stun = Math.max(m.stun, 0.12); const k = Math.min(v, d / 0.12) / d; m.vx = dx * k; m.vz = dz * k; m.thrown = null; if (m.puppet) this.wild.shove(m, m.vx, 0, m.vz, 0.12); },
  /** at an end: a small one with no more than this share of its life falls at once */
  finish(m, f, share) { if (f.far || !m.alive || m.heavy || m.hp > m.max * share) return false; this.overlay.num(m.x, m.y + m.tall * 1.9, m.z, Math.round(m.hp), '#ffe27a', 1.45, m, !f.bot); if (m.row) this.wild.hit(m, f, m.hp, 3); m.hp = 0; this.kill(m, f, { big: true }); return true; },

  // ---- things that stand on the field for a while
  /** o: { f, t = seconds, x, y, z, every = seconds between two ticks, tick(a, i), update(a, dt), end(a) }. What it does belongs to the skill that called it */
  aide(o) { const V = this.vfx, a = { ctx: V.ctx, age: 0, i: 0, w: o.wait || 0, ...o }; this.aides.push(a); if (o.f.far) { const L = this.aides.filter(q => q.f.far && q.t > 0); if (L.length > 30) L[0].t = 0; /* its own end comes with the next frame */ } return a; },
  /** one of a kind: the older one goes when a new one comes */
  only(f, id) { for (const a of this.aides) if (a.f === f && a.id === id) a.t = 0; },
  /** a wall that no bolt goes through: half = half its length, h = the way it looks */
  wall(f, { x, y, z, h, half = 2, t = 5, tall = 2.4 }) { if (f.far) return null; const w = { x, y, z, ux: Math.cos(h), uz: -Math.sin(h), half, tall, t }; this.walls.push(w); return w; },
  /** somebody of stone or light who takes the blows of the foes: it stands on no list of fighters. hearts = how much it bears */
  decoy(f, { x, y, z, hearts, t, r = 0.6, end }) { if (f.far) return null; const d = { P: { x, y, z, vx: 0, vy: 0, vz: 0 /* it stands still: foes that aim ahead ask for it */, hearts, max: hearts, heading: f.P.heading, state: 'ground', safe: 0 }, master: f, bot: true, decoy: true, t, r, end, cls: f.cls, level: f.level, get lv() { return f.lv; } }; this.decoys.push(d); return d; },
  /** a blow of a foe reaches the decoys, too. Returns how many */
  smashDecoys(m, x, y, z, r, n, tall, once) { let c = 0; for (const d of this.decoys) { const P = d.P; if (P.hearts <= 0 || Math.hypot(P.x - x, P.z - z) > r + d.r || Math.abs(P.y - y) > tall || once?.has(d)) continue; once?.add(d); c++; if (this.time < (d.hurtT || 0)) continue; /* a whole pack at once cannot tear it down in a moment */ d.hurtT = this.time + 0.35; P.hearts = Math.max(0, P.hearts - n * (m?.K.dmg || 1) * clamp(1 + ((m?.lv ?? d.lv) - d.lv) * 0.06, 0.55, 2.2) * (0.86 + R() * 0.28)); this.vfx.hit(P.x, P.y + 1, P.z, AURA.earth, 0.5); this.soundOf(d.master).hit(0.5); } return c; },
  /** every frame, before the foes move */
  stand(dt) {
    const V = this.vfx, keep = c => { V.ctx = c.ctx; V.gain = c.f.soft; }; for (const a of [...this.aides]) { if (a.gone) continue; keep(a); a.age += dt; a.t -= dt; if (a.t > 0) { a.update?.(a, dt); if (a.every) for (a.w -= dt; a.w <= 0 && a.t > 0; a.w += a.every) a.tick(a, a.i++); } if (a.t <= 0) { a.gone = true; a.end?.(a); } } this.aides = this.aides.filter(a => !a.gone); V.ctx = null; V.gain = 1;
    this.walls = this.walls.filter(w => (w.t -= dt) > 0); this.decoys = this.decoys.filter(d => { d.t -= dt; if (d.t > 0 && d.P.hearts > 0) return true; const b = d.P.hearts <= 0; d.P.hearts = 0; d.end?.(d, b); return false; });
    for (const m of this.mobs) { const L = m.wounds; if (!L?.length) continue; if (!m.alive) { L.length = 0; continue; } for (const w of L) { w.t -= dt; if ((w.w -= dt) > 0 || !m.alive) continue; w.w += 0.5; V.ctx = w.ctx; this.hurt(m, w.f, { dmg: w.k * w.n * 0.5, dot: true, knock: 0, au: w.au }, [0, 1]); V.ctx = null; } m.wounds = L.filter(w => w.t > 0); } },
  /** another land, another class: all of it is gone, without a last word */
  sweep() { this.plight?.wash(true); for (const a of this.aides) a.gone = true; this.aides = []; this.walls = []; for (const d of this.decoys) d.P.hearts = 0; this.decoys = []; for (const f of this.fighters) if (f.boons.some(b => isWay(b.id))) { f.boons = f.boons.filter(b => !isWay(b.id)); f.tune(); } /* what shows them is gone, too */ for (const m of this.mobs) { m.wounds = null; m.crackT = m.judgeT = m.frailT = m.boundT = m.lureT = 0; } },
  /** does a bolt that goes from (x0, z0) to (x, z) at height y meet a wall */
  walled(x0, z0, x, z, y) { for (const w of this.walls) { const s = (px, pz) => (px - w.x) * -w.uz + (pz - w.z) * w.ux, a = s(x0, z0), b = s(x, z); if (a * b > 0 || y < w.y - 0.5 || y > w.y + w.tall) continue; const k = a === b ? 0 : a / (a - b), px = x0 + (x - x0) * k - w.x, pz = z0 + (z - z0) * k - w.z; if (Math.abs(px * w.ux + pz * w.uz) < w.half + 0.2) return w; } return null; },

  // ---- friends
  /** everybody of the team who stands within r of (x, z); down = those who lie there */
  mates(x, z, r, down = false) { return this.fighters.filter(q => !q.P.hearts === down && Math.hypot(q.P.x - x, q.P.z - z) < r); },
  /** a blessing for the whole party: f himself, his companions, and the friends on other pages */
  bless(f, id, rank, r = 16) { if (f.far) return; const b = blessing(id, rank), P = f.P; if (!b) return; for (const q of this.mates(P.x, P.z, r)) { q.favour(b); if (q !== f) this.vfx.motes(q.P.x, q.P.y, q.P.z, 0.5, AURA.gold, 10, 2.4); } this.reach?.(f, P.x, P.z, r, 0, 0, { b: [id, rank] }); },
  /** wakes whoever lies on the ground within r: one, or all. share = of their HP. Returns how many got up */
  raise(f, share, r = 13, all = false) { if (f.far) return 0; const P = f.P, L = this.mates(P.x, P.z, r, true).filter(q => q !== f).sort((a, b) => Math.hypot(a.P.x - P.x, a.P.z - P.z) - Math.hypot(b.P.x - P.x, b.P.z - P.z)); let n = 0; for (const q of L) { if (n && !all) break; this.wake(q, share, f); n++; } if (all || !n) n += this.hail?.(f, share, r, all) || 0; return n; },
  /** gets up again, here */
  wake(q, share, by = null) { const p = q.P; if (p.hearts) return; if (q === this.hero) { this.risen?.(share); return; } p.hearts = Math.max(0.5, p.max * share); p.safe = 2.5; q.act = null; q.hurtT = 0; this.dawn(p); if (by && by !== q) this.cared?.(by, share); },
  /** what it looks like when somebody gets up */
  dawn(p) { const V = this.vfx; V.beam(p.x, p.y, p.z, 0.9, 5, AURA.holy, 0.9); V.ring(p.x, p.y, p.z, 2.2, AURA.holy, 0.6); V.motes(p.x, p.y, p.z, 0.8, AURA.holy, 26, 3); V.light(p.x, p.y + 1, p.z, 6, AURA.holy.c, 2, 0.8); },
  /** where one can go from P in the direction h, at most d metres, without leaving the ground he is on or going through a wall */
  way(P, h, d) { const s = Math.sin(h), c = Math.cos(h); let x = P.x, z = P.z, y = P.y; for (let k = 0.4; k <= d; k += 0.4) { const px = P.x + s * k, pz = P.z + c * k, p = this.perch(px, y, pz, 0, h); if (!p || Math.abs(p.y - y) > 0.9) break; ({ x, y, z } = p); } return { x, y, z }; },
  /** to another place in no time. Somebody else's fighter stays where his own page says he is */
  blink(f, p) { if (f.far || !p) return; const P = f.P; P.x = p.x; P.z = p.z; P.y = p.y; P.groundY = P.peak = p.y; P.vx = P.vz = 0; },
  /** the height of the ground at a place near y */
  ground(x, z, y) { return groundAt(x, z, y + 1).h; },
  /** the great skills: the light goes down, the camera leans in, the name appears. No gauge is spent and nobody wakes up */
  grand(f, name, { t = 2, focus = 1.2, css } = {}) { const P = f.P; P.safe = Math.max(P.safe, 1.6); if (!f.bot) { this.dim = t; this.focus = focus; this.hud.banner(name, css || f.aura.css, 1.7, true); } this.soundOf(f).charge(1); },
};
