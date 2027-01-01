// The bad states a traveller can be in, on the page: when they take hold, what one sees of them, and how they go. The rules and the words are in ills.js; who leaves them stands
// in the moves of the foes (ill: [which, how often, seconds]). Only for one's own hero: everybody's page decides about its own, like every other blow (combat.js).
import { AURA } from './kinds.js';
import { freeOf } from './soulpowers.js';
import { ILLS, WARDED, SHAKE, LOOSE, LAST, catches } from './ills.js';
import { total } from './items.js';

const SHINE = { freeze: AURA.frost, stone: AURA.earth, stun: AURA.gold, venom: AURA.venom, burn: AURA.fire, bleed: AURA.fire, curse: AURA.shadow, hush: AURA.storm, blind: AURA.shadow };
/** how his picture is coloured while it lasts: [r, g, b, how much] */
const SKIN = { freeze: [0.62, 1.15, 1.75, 0.78], stone: [1.06, 1.0, 0.9, 0.92] }, BARE = [1, 1, 1, 0];

export class Plight {
  constructor(h) { this.h = h; this.A = h.arena; this.A.plight = this; this.on = new Map() /* which -> { k, t left, full, n: ticks } */; this.wardT = -9; this.wait = null; this.skin = BARE;
    const shake = e => { if (!e.repeat) this.shake(); }; addEventListener('keydown', shake); addEventListener('pointerdown', shake, true); }
  has(k) { return this.on.has(k); }
  /** the one that holds him still, if any */
  get held() { for (const q of this.on.values()) if (ILLS[q.k].hard && !(q.stiff > 0)) return q; return null; }
  get hushed() { return this.on.has('hush'); }

  /** a blow of this foe has really hurt him: what its move may leave */
  blow(m) { const s = m && (m.org || m.sk), L = s?.ill; if (!L) return; if (this.A.via?.how === 'pool') { /* ground that burns asks again and again: not more often than this */ if (this.A.time < (this.poolT || 0)) return; this.poolT = this.A.time + 1.5; } this.take(L, m); }
  take(ill, m) {
    const { F, P, T } = this.h, k = ill[0], I = ILLS[k]; if (!T || !P.hearts || !I) return false; const hard = !!I.hard; if (hard && (this.A.time < this.wardT || this.wait || this.held || this.on.has('stone') || P.ride)) return false;
    if (freeOf(this.h.soul?.on || [], k)) return false; const t = catches(ill, total(T), F.gear, (m?.lv || F.lv) - F.lv); if (!t) return false; if (hard && F.act && F.act.name !== 'atk') { this.wait = { k, t, by: this.A.time + 1.2 }; return true; } /* a skill that has begun is still finished */ this.set(k, t); return true; }
  set(k, t) {
    const { F, P } = this.h, I = ILLS[k], a = SHINE[k], V = this.A.vfx, old = this.on.get(k); if (old) { old.t = Math.max(old.t, t); if (I.per) this.boon(k, old.t); return; } const q = { k, t, full: t, n: 0, tick: 1, stiff: I.stiff || 0 }; this.on.set(k, q); if (I.hard && !q.stiff) this.hold(q); if (I.per) this.boon(k, t);
    this.A.overlay.text(P.x, P.y + 2.5, P.z, I.name, I.css, 1.1); V.ring(P.x, P.y, P.z, 1, a, 0.35, 0.8); if (k === 'freeze') this.A.sound.chime(2); this.h.hud?.hint?.(`${I.name}: ${I.text}`, 4, 'ill-' + k); if (I.hard) F.want = null; }
  boon(k, t) { const I = ILLS[k]; this.h.F.boon({ id: 'ill' + k, name: I.name, css: I.css, t, per: I.per, ill: true }); }
  hold(q) { const { F, P } = this.h; if (P.sit) P.rest(false); if (F.act?.name === 'atk') F.act = null; F.want = null; P.lunge.t = 0; P.stun = Math.max(P.stun, q.t); q.held = q.t; if (q.k !== 'stun') { const V = this.A.vfx, a = SHINE[q.k]; V.burst(P.x, P.y + 0.9, P.z, a, 9, 3); } }
  /** keys pressed while he is held: he works himself loose */
  shake() { const q = this.held; if (!q || q.full - q.t > q.full * LOOSE || q.shook >= q.full * (1 - LOOSE)) return; q.shook = (q.shook || 0) + SHAKE; q.t -= SHAKE; this.h.P.stun = Math.max(0, this.h.P.stun - SHAKE); }
  /** what is left of a blow: ice makes it worse and breaks, stone takes some of it */
  weigh(n) { const ice = this.on.get('freeze'), rock = this.on.get('stone'); if (ice) { n *= 1 + ILLS.freeze.crack; this.end(ice); const { P } = this.h; this.A.vfx.burst(P.x, P.y + 0.9, P.z, AURA.frost, 14, 5); } if (rock && !(rock.stiff > 0)) n *= 1 - ILLS.stone.shell; return n; }
  end(q) { const { F, P } = this.h; if (this.on.get(q.k) !== q) return; this.on.delete(q.k); const I = ILLS[q.k]; if (I.hard) { this.wardT = this.A.time + WARDED; if (q.held) P.stun = Math.min(P.stun, 0); } if (I.per) F.unboon('ill' + q.k); }
  /** somebody has healed him by a skill, or he has come to the fountain: everything soft is washed off */
  wash(all = false) { for (const q of [...this.on.values()]) if (all || !ILLS[q.k].hard) this.end(q); if (all) { this.wait = null; this.dye(this.h.hero); /* on the first page nobody calls update() */ } }

  update(dt) {
    const { F, P, hero } = this.h; if (!P.hearts || !this.h.T) { if (this.on.size || this.wait) { this.wash(true); this.wardT = this.A.time + 1; } this.dye(hero); return; }
    if (this.wait) { const w = this.wait; if (this.A.time > w.by) this.wait = null; else if (!F.act) { this.wait = null; if (!P.ride) this.set(w.k, w.t); } }
    for (const q of [...this.on.values()]) {
      const I = ILLS[q.k]; if (q.stiff > 0) { /* stone creeps up on him first */ P.mire = Math.max(P.mire, 0.15); if ((q.stiff -= dt) <= 0) { if ((P.state === 'ground' || P.state === 'air') && !P.ride) this.hold(q); else { this.end(q); continue; } } continue; }
      if ((q.t -= dt) <= 0) { this.end(q); continue; } if (q.held) P.stun = Math.max(P.stun, q.t); /* a fall or the lava writes its own short one */ if (q.k === 'burn' && (P.wade > 0.25 || P.state === 'swim')) { this.end(q); this.A.fx?.splash?.(P.x, P.y + 0.2, P.z, 6, 0.6); continue; }
      if (I.eat && (q.tick -= dt) <= 0) { q.tick += 1; this.gnaw(q, I); } if (I.hard && (q.glow = (q.glow || 0) - dt) <= 0 && q.k === 'stun') { q.glow = 0.5; this.A.vfx.star(P.x + 0.25 * Math.cos(this.A.time * 7), P.y + 2.0, P.z + 0.25 * Math.sin(this.A.time * 7), 0.4, AURA.gold, 0.3); } }
    this.dye(hero); }
  /** it eats at his life, but never takes the last of it */
  gnaw(q, I) { const { P, F } = this.h, fast = I.run && Math.hypot(P.vx, P.vz) > 3.4 ? I.run : 1, n = Math.min(P.max * I.eat * fast, P.hearts - P.max * LAST); if (!(n > 0)) return; P.hearts -= n; P.regen = Math.min(P.regen, 0); /* the pause after a blow stays */ this.A.overlay.text(P.x, P.y + 1.9, P.z, '-' + Math.max(1, Math.round(n * F.unit)), I.css, 0.75); this.A.vfx.motes(P.x, P.y + 0.7, P.z, 0.3, SHINE[q.k], 3, 1.2); }
  dye(hero) { const q = this.held, s = q && SKIN[q.k] || BARE, rock = this.on.get('stone'), u = hero?.u?.uIll; if (!u) return; if (rock?.stiff > 0) { this.skin = null; /* so that the first frame without it writes the colour anew, however it ended */ u.value.set(...SKIN.stone.slice(0, 3), 0.45 * (1 - rock.stiff / ILLS.stone.stiff)); } else if (s !== this.skin) { this.skin = s; u.value.set(...s); } }
  /** for the painter of names: what stands under the bar of life */
  get list() { return [...this.on.values()].map(q => ({ name: ILLS[q.k].name, css: ILLS[q.k].css, k: Math.max(0, q.t / q.full) })); }
}
