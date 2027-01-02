// The powers of crystals, and of the hats of the bosses, in a fight (the rules: soulpowers.js). One for the page: only the traveller who plays here has them. combat.js asks
// at every blow he deals (more, pierced, landed), at every one he takes (way, steady, soften, struck) and when a foe falls (fell); update() is for what goes on by itself.
//
// What they do to a foe is a wound or a hold of its own kind and never the mark of an element (status() in combat.js), so that it sets no explosion off; nothing of it is critical,
// and nothing that comes of a power calls another one (dot).
import { AURA } from './vfx.js';
import { kindOf } from './kinds.js';
import { POWERS as Q, SOUL_TICK, SOUL_MOST, SOUL_LIVE, LOW, powersOn, priceOf, armourOf, softer } from './soulpowers.js';

const R = Math.random, NONE = new Set(), NEAR = { near: true }, BLOOD = { ...AURA.foe, id: 'blood', css: '#ff7a7a', dull: true };
const au = k => Q[k].el === 'blood' ? BLOOD : AURA[Q[k].el];

export class SoulFight {
  constructor(h) { this.h = h; this.on = NONE; this.cd = {} /* when it can happen again, by the clock of the field */; this.rollT = this.sweepT = -9; this.hitT = -99; this.saveT = -99; this.knit = 0; this.knitT = 0; h.arena.soul = this; }
  get A() { return this.h.arena; }
  get F() { return this.h.F; }
  /** what he wears has changed */
  wear(t) { this.on = t ? powersOn(t) : NONE; this.F.saving = priceOf(this.on); this.mended = armourOf(this.on, false); this.broken = armourOf(this.on, true); }
  has(k) { return this.on.has(k); }
  ready(k) { return this.on.has(k) && this.A.time >= (this.cd[k] ?? -1); }
  spend(k) { this.cd[k] = this.A.time + (Q[k].wait || 0); }
  say(k, css) { const P = this.h.P; this.A.overlay.text(P.x, P.y + 2.45, P.z, Q[k].name, css || au(k)?.css || '#ffe7b0', 0.8); }

  // ---- blows he deals
  /** how much of the armour of this one counts */
  pierced(m) { return m.great ? this.broken : this.mended; }
  /** times the usual damage */
  more(m) { const on = this.on; let k = 1; if (on.has('arachne') && this.hampered(m)) k += Q.arachne.k; if (on.has('headsman') && !m.great && m.hp < m.max * LOW) k += Q.headsman.k; if (on.has('fallen') && this.F.has('soulfallen')) k *= 1 + Q.fallen.k; if (on.has('warchief') && this.F.has('soulwarchief')) k *= 1 + Q.warchief.k; for (const s of on) if (Q[s].as === 'rouse' && this.F.has('soul' + s)) k *= 1 + Q[s].k; return k; }
  hampered(m) { const t = this.A.time; return m.chill > 0 || m.boundT > t || (m.burn > 0 && m.burnAu?.id === 'venom') || !!m.wounds?.some(w => w.t > 0 && (w.au?.id === 'venom' || w.au?.id === 'blood' || w.id === 'x22')); }
  /** one of his own blows has landed (not what goes on by itself, and not the second one of a double) */
  landed(m, o) {
    const t = this.A.time; this.hitT = t; if (!this.on.size) return; if ((o.plain || this.A.vfx.ctx?.n === 'atk' /* awake, a plain blow carries his light */) && this.on.has('oni') && t >= this.sweepT) { this.sweepT = t + 0.12; this.sweep(m, o); }
    if (t < this.rollT) return; this.rollT = t + SOUL_TICK; for (const k of this.on) { const q = Q[k]; if (q.on === 'hit' && this.ready(k) && R() < q.p && this[q.as || k](m, q, k) !== false) this.spend(k); } }
  sweep(m, o) { const q = Q.oni, k = q.k * (this.A.vfx.ctx?.m ?? 1); let n = 0; for (const e of this.around(m.x, m.y, m.z, q.r, m)) { if (n++ >= q.n) break; this.deal(e, o.dmg * k, null, { plain: true }); } if (n) this.A.vfx.ring(m.x, m.y, m.z, q.r, this.F.pale, 0.24, 0.6); }

  /** foes within r, the nearest first */
  around(x, y, z, r, but = null) { const d = m => Math.hypot(m.x - x, m.z - z) - m.size; return this.A.mobs.filter(m => m !== but && m.alive && m.hp > 0 && !m.under && !m.tame && !Object.hasOwn(m, 'update') && Math.abs(m.y - y) < 2.4 && d(m) < r).sort((a, b) => d(a) - d(b)); }
  /** damage of a power: never critical, and it calls nothing else */
  deal(m, dmg, a, o = {}) { const V = this.A.vfx, c = V.ctx, P = this.h.P, dx = m.x - P.x, dz = m.z - P.z, l = Math.hypot(dx, dz) || 1; V.ctx = null; this.A.hurt(m, this.F, { dmg, dot: true, knock: 0, ...(a ? { au: a } : {}), ...o }, [dx / l, dz / l]); V.ctx = c; return m.alive && m.hp > 0; }
  /** everybody around a place, the one it was meant for first. then(foe) for whoever still stands */
  blast(m, x, y, z, k, then) { const q = Q[k], L = [...(m?.alive && m.hp > 0 ? [m] : []), ...this.around(x, y, z, q.r, m)].slice(0, SOUL_MOST); for (const e of L) if (this.deal(e, q.dmg, au(k), { sure: e === m })) then?.(e); }
  /** holds: whole for ordinary foes, the great and heavy ones are only slowed */
  slow(m, t) { this.A.numb(m, t); }
  stun(m, t, word) { if (!m.alive) return; if (m.heavy || m.great) this.slow(m, t); else this.A.stagger(m, t, { say: word }); }
  /** a wound of a power bleeds by what he is, not by the blow that opened it */
  cut(m, id, dot, t, a) { const V = this.A.vfx, c = V.ctx; V.ctx = null; this.A.wound(m, this.F, id, dot, t, a); V.ctx = c; }
  wound(m, k, id = 'soul' + k) { const q = Q[k], a = au(k), L = this.A.mobs; if (!m.alive || m.hp <= 0) return false; let n = 0; for (const e of L) if (e !== m && e.alive && e.hp > 0 && e.wounds?.some(w => w.id === id && w.t > 0)) n++; if (q.n && n >= q.n) return false; this.cut(m, id, q.dot, q.t, a); this.A.vfx.burst(m.x, m.y + m.tall, m.z, a, 6, 3); return true; }

  // ---- what a blow calls
  darkboar(m, q) { if (!(m.hp > 0)) return false; this.stun(m, q.t, 'มึน!'); this.A.vfx.star(m.x, m.y + m.tall * 1.6, m.z, 0.9, AURA.gold, 0.18); }
  toad(m) { return this.wound(m, 'toad'); }
  /** the same for whoever has no more to show */
  gash(m, q, k) { return this.wound(m, k); }
  dullahan(m) { return this.wound(m, 'dullahan'); }
  emperor(m) { return this.wound(m, 'emperor'); }
  antlion(m, q, k) { const t = this.A.time; if (!(m.hp > 0) || m.great && t < (m.sandT || 0)) return false; m.sandT = t + q.great; this.slow(m, q.t); this.A.vfx.ring(m.x, m.y, m.z, m.size + 0.7, au(k) || AURA.earth, 0.35, 0.7); }
  alpha(m, q) { this.F.boon({ id: 'soulalpha', name: q.name, css: '#cfe6ff', t: q.t, per: { haste: q.haste } }); this.say('alpha', '#cfe6ff'); }
  warchief(m, q) { this.F.boon({ id: 'soulwarchief', name: q.name, css: '#ffb38a', t: q.t }); this.A.vfx.ring(this.h.P.x, this.h.P.y, this.h.P.z, 1.5, AURA.foe || AURA.fire, 0.4, 0.8); this.say('warchief', '#ffb38a'); }
  /** the same out of the hat of a chief */
  rouse(m, q, k) { const P = this.h.P; this.F.boon({ id: 'soul' + k, name: q.name, css: '#ffc08a', t: q.t }); this.A.vfx.ring(P.x, P.y, P.z, 1.5, AURA.foe || AURA.fire, 0.4, 0.8); this.say(k, '#ffc08a'); }
  maneater(m, q) { const f = this.F; if (f.sp >= f.spMax) return false; f.refund(q.sp); this.A.vfx.motes(this.h.P.x, this.h.P.y + 0.6, this.h.P.z, 0.3, AURA.shadow, 4, 1.6); }
  /** out of the same purse as what weapons drain: an eighth of his life in a second at most */
  sobek(m, q) { const f = this.F, P = f.P, t = this.A.time; if (!P.hearts || P.hearts >= P.max) return false; f.sip = Math.min(0.12, (f.sip ?? 0.12) + (t - (f.sipT ?? t)) * 0.12); f.sipT = t; const n = Math.min(q.heal, f.sip); if (n <= 0) return false; f.sip -= n; P.heal(n * P.max); this.A.vfx.motes(P.x, P.y + 0.4, P.z, 0.4, AURA.shadow, 8, 2); }
  arbiter(m, q) { const t = this.A.time; if (!(m.hp > 0) || t < (m.judgedT || 0)) return false; m.judgedT = t + q.again; m.judgeK = q.k; m.judgeT = t + q.t; this.A.vfx.beam(m.x, m.y, m.z, 0.5, 3, AURA.holy, 0.4); this.A.overlay.text(m.x, m.y + m.tall * 2.3, m.z, Q.arbiter.name, AURA.holy.css, 0.8); }
  cerberus(m, q, k) { const V = this.A.vfx, a = AURA.fire, y = m.y + m.tall; V.star(m.x, y, m.z, 1.1, a, 0.18, 1); V.ring(m.x, m.y, m.z, q.r, a, 0.32, 0.9); V.burst(m.x, y, m.z, a, 10, 5); this.A.sound.hit(0.7, a); this.blast(m, m.x, m.y, m.z, k); }
  spear(m, q, k) { const V = this.A.vfx, a = au(k); V.beam(m.x, m.y, m.z, 0.4, 5, a, 0.36); V.ring(m.x, m.y, m.z, q.r, a, 0.3, 0.9); this.A.sound.lance(); this.blast(m, m.x, m.y, m.z, k); }
  drake(m) { const A = this.A, V = A.vfx, a = AURA.fire, { x, y, z } = m, q = Q.drake; A.fallRock({ x, y, z }, 0.42, a); V.after(0.42, () => { V.ring(x, y, z, q.r, a, 0.36, 1); V.crack(x, y, z, q.r * 0.8, a, 0.9, 0.8); V.burst(x, y + 0.3, z, a, 12, 6); A.sound.boom(0.35); this.blast(m.alive && Math.hypot(m.x - x, m.z - z) < q.r + m.size ? m : null, x, y, z, 'drake'); }); }
  tiger(m, q) { const A = this.A, V = A.vfx, a = AURA.storm; for (const e of [...(m.alive && m.hp > 0 ? [m] : []), ...this.around(m.x, m.y, m.z, q.r, m)].slice(0, q.n)) { V.bolt(e.x, e.y, e.z, 5.5, a, 0.24); V.star(e.x, e.y + e.tall, e.z, 0.8, a, 0.16); this.deal(e, q.dmg, a, { sure: e === m }); } A.sound.lance(); }
  leviathan(m, q, k) { const V = this.A.vfx, a = AURA.frost; V.ring(m.x, m.y, m.z, q.r, a, 0.5, 1); V.ring(m.x, m.y, m.z, q.r * 0.6, a, 0.36, 0.8); this.A.fx.splash(m.x, m.y + 0.1, m.z, 16, 1.2); this.A.sound.splash(0.5); this.blast(m, m.x, m.y, m.z, k, e => this.slow(e, q.slow)); }
  minotaur(m) { const V = this.A.vfx, a = AURA.earth, q = Q.minotaur; V.crack(m.x, m.y, m.z, q.r, a, 0.9, 1); V.ring(m.x, m.y, m.z, q.r, a, 0.36, 0.9); this.A.fx.dust(m.x, m.y, m.z, 10, 1.4); this.A.sound.boom(0.35); this.blast(m, m.x, m.y, m.z, 'minotaur', e => this.stun(e, q.t, 'มึน!')); }
  zenith(m, q) { const A = this.A, V = A.vfx, a = AURA.holy, i = Math.floor(R() * 4); for (const e of [...(m.alive && m.hp > 0 ? [m] : []), ...this.around(m.x, m.y, m.z, q.r, m)].slice(0, q.n)) { V.beam(e.x, e.y, e.z, 0.55, 7, a, 0.42); V.ring(e.x, e.y, e.z, 1.2, a, 0.3, 0.9); if (!this.deal(e, q.dmg, a, { sure: e === m }) || !q.dot) continue; if (i === 0) this.slow(e, q.t); else this.cut(e, 'soulzenith' + i, q.dot, q.t, [null, AURA.fire, AURA.venom, BLOOD][i]); } A.sound.lance(); }

  // ---- blows he takes
  /** what sort of blow this is. near = with the body, far = thrown or shot, magic = a great move, a spell in the air, ground that burns. via = where it comes from (foes() of combat.js) */
  way(m, x, z) {
    if (!m) return NEAR; const P = this.h.P, s = m.org || m.sk, v = this.A.via, body = Math.hypot(m.x - P.x, m.z - P.z) - m.size, big = m.great && (s ? !s.plain : m.hard); if (v?.how === 'bolt') return { far: true, magic: v.spell || big /* a dart of a great move is still that great move */ }; if (v?.how === 'pool') return { magic: true }; if (v?.how === 'lob') return { far: true, magic: true };
    if (big) return { magic: true, far: body > 5 }; if (v && !s?.plain && (body > 2.8 || Math.hypot(m.x - x, m.z - z) > m.size + 3)) return { magic: true, far: true }; return body > 5 ? { far: true } : NEAR; }
  /** he does not reel under it */
  steady(way) { return this.on.has('golem') && !way.magic; }
  /** what is left of it, n = hearts */
  soften(m, way, n) {
    if (!m || !this.on.size || m.K.god && way.magic /* nothing holds the moves of a God back */) return n; n *= softer(this.on, way, kindOf(m.kind).el, this.on.has('boneking') && !!this.F.has('soulboneking')); if (!way.magic || !(n > 0)) return n; const { P, vfx: V } = this.h;
    if (this.ready('gargoyle')) { this.spend('gargoyle'); V.star(P.x, P.y + 0.9, P.z, 1.1, AURA.earth, 0.2); this.A.sound.ward(); this.say('gargoyle', AURA.earth.css); return n / 2; }
    if (this.ready('ninetail') && R() < Q.ninetail.p) { this.spend('ninetail'); const back = Math.min(Q.ninetail.dmg, n / 2 * this.F.unit / this.F.atk); V.star(P.x, P.y + 0.9, P.z, 1.1, AURA.fire, 0.2); this.A.sound.ward(); this.say('ninetail'); m.later(0.05, () => { if (!m.alive) return; V.arc({ x: P.x, y: P.y + 1, z: P.z }, { x: m.x, y: m.y + m.tall, z: m.z }, AURA.fire, 0.24); this.deal(m, back, AURA.fire, { sure: true }); }); return n / 2; } return n; }
  /** it has landed */
  struck(m, way) {
    const t = this.A.time; if (!this.on.size || !m?.alive || t - this.hitT > SOUL_LIVE || this.A.via?.how === 'pool' || !this.h.P.hearts) return; for (const k of this.on) { const q = Q[k]; if ((q.on === 'struck' || q.on === 'near' && way.near) && this.ready(k) && R() < q.p) { this.spend(k); this.A.vfx.after(0.05, () => { if (this.h.P.hearts && (m.alive || q.on === 'struck')) this[q.as || k](m, q, k); }); } } }
  bear(m, q, k) { this.stun(m, q.t, 'มึน!'); this.A.vfx.star(m.x, m.y + m.tall * 1.6, m.z, 0.9, AURA.gold, 0.18); this.say(k, AURA.gold.css); }
  monolith(m, q, k) { const V = this.A.vfx, a = au(k); V.star(m.x, m.y + m.tall, m.z, 0.9, a, 0.16); V.burst(m.x, m.y + m.tall, m.z, a, 7, 4); this.deal(m, q.dmg, a, { sure: true }); }
  treant(m, q, k) { if (!(m.hp > 0)) return false; const V = this.A.vfx; this.A.bind(m, q.t); V.ring(m.x, m.y, m.z, m.size + 0.8, AURA.wind, 0.4, 0.8); V.crack(m.x, m.y, m.z, m.size + 0.6, AURA.wind, q.t, 0.7); this.say(k, AURA.wind.css); }
  mammoth(m, q, k) { const V = this.A.vfx, a = AURA.frost; m.chill = Math.max(m.chill || 0, m.great ? 2 : q.t + 0.4); this.stun(m, q.t, 'แช่แข็ง!'); V.ring(m.x, m.y, m.z, m.size + 0.9, a, 0.4, 0.9); V.burst(m.x, m.y + m.tall, m.z, a, 9, 3.5); this.A.sound.chime(2); this.say(k, a.css); }
  petrify(m, q, k) { const V = this.A.vfx, a = AURA.earth; this.stun(m, q.t, 'กลายเป็นหิน'); V.star(m.x, m.y + m.tall, m.z, 0.9, a, 0.18); V.crack(m.x, m.y, m.z, m.size + 0.6, a, q.t, 0.7); this.say(k, a.css); }
  scarecrow(m, q) { const t = this.A.time, v = q.k[+!!m.great]; /* the weaker one never takes the place of the stronger one */ if (!(m.frailT > t && v < m.frailK)) { m.frailK = v; m.frailT = t + q.t; } this.A.vfx.motes(m.x, m.y + m.tall, m.z, m.size, AURA.shadow, 9, 1.6); this.A.overlay.text(m.x, m.y + m.tall * 2.3, m.z, 'โจมตีเบาลง', AURA.shadow.css, 0.8); }
  centipede(m, q, k) { this.wound(m, k); this.say(k); }
  vent(m, q, k) { const { P, vfx: V } = this.h, a = au(k); V.ring(P.x, P.y, P.z, q.r, a, 0.36, 0.9); V.burst(P.x, P.y + 0.6, P.z, a, 8, 4); this.say(k); this.blast(null, P.x, P.y, P.z, k); }
  titan(m, q) { const { P, vfx: V } = this.h, a = AURA.fire; V.ring(P.x, P.y, P.z, q.r, a, 0.4, 1); V.crack(P.x, P.y, P.z, q.r * 0.8, a, 0.8, 0.8); this.A.sound.boom(0.3); this.say('titan'); this.blast(null, P.x, P.y, P.z, 'titan', e => { if (e.burn > 0) return; e.burn = 1.6; e.burnBy = this.F; e.burnAu = a; }); }
  kraken(m, q) { const { P, vfx: V } = this.h, a = AURA.shadow; V.ring(P.x, P.y, P.z, q.r, a, 0.5, 0.9); V.crack(P.x, P.y, P.z, q.r, a, 1, 0.7); for (const e of this.around(P.x, P.y, P.z, q.r).slice(0, SOUL_MOST)) this.slow(e, q.t); this.say('kraken', a.css); }
  boneking(m, q) { this.F.boon({ id: 'soulboneking', name: q.name, css: '#efe6cf', t: q.t }); this.A.sound.ward(); this.say('boneking', '#efe6cf'); }

  // ---- the rest
  /** a foe of his has fallen */
  fell() { for (const k of this.on) if (Q[k].on === 'kill') this.F.boon({ id: 'soul' + k, name: Q[k].name, css: '#c9f5d8', t: Q[k].t, per: { speed: Q[k].k } }); }
  /** at the last moment: true = he lives. The server keeps the clock of it (soulSpare in acts_pets.js) */
  reborn() {
    const { T, P, vfx: V, sound } = this.h, a = AURA.fire; if (!this.on.has('phoenix') || !T || T.reborn > 0 || !this.h.act('soulSpare')) return false; P.hearts = P.max * Q.phoenix.back; P.regen = 0; P.safe = Math.max(P.safe, 2.5); this.saved(); V.beam(P.x, P.y, P.z, 0.7, 4, a, 0.8); V.ring(P.x, P.y, P.z, 2.2, a, 0.6); V.motes(P.x, P.y, P.z, 0.7, a, 22, 3); sound.aura(1); this.say('phoenix');
    this.h.hud.hint(`ผลึกหงส์เพลิงช่วยชีวิตไว้ ช่วยได้อีกครั้งในอีก ${Q.phoenix.wait / 60} นาที`, 5); this.h.note(); return true; }
  /** something has just pulled him back: what only helps at little life waits for a moment */
  saved() { this.saveT = this.A.time; }
  update(dt) {
    const { P } = this.h, f = this.F, t = this.A.time; if (this.knit > 0) { if (!P.hearts) this.knit = 0; else if ((this.knitT -= dt) <= 0) { this.knitT += 1; this.knit--; P.heal(P.max * Q.king.heal / Q.king.t); this.A.vfx.motes(P.x, P.y + 0.2, P.z, 0.4, AURA.heal, 5, 1.8); } }
    if (!this.on.size || !P.hearts || P.hearts >= P.max * LOW) return; if (this.ready('king') && t - this.saveT > 10) { this.spend('king'); this.knit = Q.king.t; this.knitT = 0; this.say('king', AURA.heal.css); } if (P.fray > 0 && this.ready('fallen')) { this.spend('fallen'); f.boon({ id: 'soulfallen', name: Q.fallen.name, css: '#d6a8ff', t: Q.fallen.t }); this.say('fallen', '#d6a8ff'); } }
}
