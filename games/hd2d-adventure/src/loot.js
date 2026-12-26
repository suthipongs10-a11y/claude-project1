// What a foe leaves behind: it pops out, lies there long enough to be recognised, then flies to you. Drawn on the flat layer,
// small and with its name, so that nobody has to look for it in the grass.
import { item, icon, recent, shade, label, GRADES } from './items.js';
import { AURA } from './vfx.js';
import { heightAt, waterAt } from './map.js';
import { clamp, TAU, FONT } from './util.js';

const R = Math.random, coin = (g, x, y, r) => { g.fillStyle = '#7d4e0c'; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill(); g.fillStyle = '#ffd457'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.34, 0, 7); g.fill(); };
export class Loot {
  constructor(vfx, sound) { this.vfx = vfx; this.sound = sound; this.list = []; this.haste = 1; /* below 1: things do not lie about for long */ this.pic = new Image(); this.pic.src = './assets/wear/icons.png'; this.pic2 = new Image(); this.pic2.src = './assets/wear/souls.png'; }
  /** drops: [[key, how many], ...]; the better the grade, the longer it lies there and the brighter the light over it. 'gold' = coins */
  drop(x, y, z, drops) { const a0 = R() * TAU; drops.forEach(([id, n], i) => { const a = a0 + i / drops.length * TAU, v = drops.length > 1 ? 2.1 : 1.2, I = item(id), rare = !!(I?.slot || I?.pslot || I?.lure || I?.egg || I?.lamp === 2 || I?.soul || I?.boost), g = shade(id); this.list.push({ id, n, rare, g, au: [AURA.gold, AURA.heal, AURA.frost, AURA.fire, AURA.foe][rare ? g : 0], css: id === 'gold' ? '#ffd457' : g ? GRADES[g].css : rare ? '#ffe9b0' : '#f3efe2', x, y: y + 0.5, z, vx: Math.cos(a) * v, vy: 4.6, vz: Math.sin(a) * v, t: 0, wait: rare ? 2.0 + g * 0.35 : 0.95 + i * 0.1 }); }); }
  /** hands over everything at once: you are leaving */
  sweep(got) { const L = this.list; this.list = []; for (const o of L) got(o.id, o.n); }
  update(dt, P, got) {
    const V = this.vfx; this.list = this.list.filter(o => { o.t += dt;
      if (o.t < o.wait * this.haste) { if (!o.down) { o.vy -= 15 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const g = Math.max(heightAt(o.x, o.z), waterAt(o.x, o.z)) + 0.28; if (o.y < g && o.vy < 0) { o.y = g; o.down = true; if (o.rare) { V.beam(o.x, g - 0.2, o.z, 0.5 + o.g * 0.12, 3.2 + o.g * 1.2, o.au, 1.3 + o.g * 0.3); V.ring(o.x, g - 0.2, o.z, 1.3 + o.g * 0.3, o.au, 0.5, 0.8); V.light(o.x, g + 0.6, o.z, 4 + o.g, o.au.c, 1.5, 1.8); this.sound.chime(2); if (o.g > 2) this.sound.level(); } } } else if (o.rare && R() < dt * 12) V.motes(o.x, o.y - 0.2, o.z, 0.3, o.au, 1, 1.6); return true; }
      if (!P.hearts) return true; const dx = P.x - o.x, dy = P.y + 0.9 - o.y, dz = P.z - o.z, l = Math.hypot(dx, dy, dz), v = Math.min(l / dt, 4 + (o.t - o.wait) * 34); if (l < 0.6) { got(o.id, o.n); return false; } o.x += dx / l * v * dt; o.y += dy / l * v * dt; o.z += dz / l * v * dt; return true; }); }
  draw(o, cam) {
    const g = o.g, S = Math.round(26 * o.u); if (!this.pic.width) return; for (const q of this.list) { const p = o.at(cam, q.x, q.y + (q.down && q.t < q.wait * this.haste ? Math.sin(q.t * 5) * 0.05 : 0), q.z); if (!p) continue; o.dirty = true; const pop = Math.min(1, q.t * 7), s = S * pop * (q.rare ? 1.3 : 1); g.imageSmoothingEnabled = true; g.globalAlpha = 1; if (q.id === 'gold') coin(g, p[0], p[1], s * 0.3); else if (!recent(q.id) || this.pic2.width) g.drawImage(recent(q.id) ? this.pic2 : this.pic, icon(q.id) * 30, 0, 30, 30, p[0] - s / 2, p[1] - s / 2, s, s);
      if (q.t < q.wait * this.haste) { g.globalAlpha = clamp(q.t * 4 - 0.4); g.font = `500 ${Math.round((q.rare ? 16 : 12.5) * o.u)}px ${FONT}`; g.lineWidth = 3; g.strokeStyle = 'rgba(8,14,11,.82)'; g.fillStyle = q.css; const s = q.id === 'gold' ? `${q.n} เหรียญ` : label(q.id) + (q.n > 1 ? ` ${q.n}` : ''); g.strokeText(s, p[0], p[1] + S * 0.95); g.fillText(s, p[0], p[1] + S * 0.95); g.globalAlpha = 1; } } }
}
