// The nests: eggs lie there under a lamp and get warm while their owner plays; when one is ready it is opened here. What an egg needs and
// what comes out of it is in eggs.js.
import { warm, WARM, ready } from './eggs.js';
import { $ } from './ui.js';

export class Nest {
  constructor(h) { this.h = h; this.far = null; this.sum = 0; }
  enter() { this.far = null; this.glow(); }
  /** warmth goes to all nests at once */
  heat(v) { const h = this.h, L = h.T ? warm(h.T, v) : []; if (!L.length) return; h.sound.chime(2); h.hud.hint(`ไข่พร้อมฟักแล้ว ${h.touch() ? 'แตะรูปอุ้งเท้า' : 'กด O'} แล้วกดฟักได้เลย`, 7); this.glow(); h.note(); }
  glow() { const T = this.h.T; $('bPet').classList.toggle('new', !!T?.nest.some(ready)); }
  hear(ev) { if (ev.do === 'slay') this.heat(WARM.foe); }
  update(g) { const { T, P } = this.h; if (!T?.nest.length) { this.far = null; return; } const at = this.far; this.far = [P.x, P.z]; this.sum += g; if (at) { const d = Math.hypot(P.x - at[0], P.z - at[1]); if (d < 4) this.sum += d * WARM.metre; } if (this.sum > 0.5) { this.heat(this.sum); this.sum = 0; } }
}
