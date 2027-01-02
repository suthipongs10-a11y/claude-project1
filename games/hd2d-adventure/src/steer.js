// How the hero is steered from a keyboard and a mouse: the window where every deed gets the key one likes (the rules are in keys.js), and walking with the left button.
// A click on the ground leads him there, and as long as the button is down he runs after the pointer. He finds his way like the auto mode does (auto.js), and that is
// all he does by himself: he steps out of nothing and strikes nobody. A click on a foe or on a player means what it always means.
import * as THREE from 'three';
import { heightAt, waterAt } from './map.js';
import { groundAt } from './player.js';
import { DEEDS, keys, cap, sign, row } from './keys.js';
import { $, el, raw, css, button, Win } from './ui.js';
import { TAU } from './util.js';

const FAR = 130 /* metres the eye reaches */, STEP = 0.4, AGAIN = 0.13 /* s between two looks at where the pointer is */, LOST = 3 /* s on the same spot: he gives up */, LONG = 60 /* s for one way */;
css('steer-css', `#steer.win.wide{width:min(780px,calc(var(--vw) - 16px))}.touch #tKeys{display:none}#steer .stWays{display:grid;grid-template-columns:1fr 1fr;gap:8px}#steer .stWays button{display:grid;gap:3px;align-content:start;min-height:74px;padding:9px 13px;border:1.5px solid var(--line);border-radius:12px;background:rgba(251,243,223,.06);text-align:left}#steer .stRun{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;margin-top:8px;padding:8px 13px;border:1px solid var(--line);border-radius:12px;cursor:pointer}#steer .stRun span{display:grid;gap:2px}#steer .stRun b{font-size:16.5px;font-weight:600}#steer .stRun small{font-size:14.5px;line-height:1.45;color:rgba(251,243,223,.78)}#steer .stRun input{flex:none;width:26px;height:26px;margin:0;accent-color:var(--gold)}#steer .stWays b{font-size:16.5px;font-weight:600}#steer .stWays span{font-size:14.5px;line-height:1.45;color:rgba(251,243,223,.78)}#steer .stWays [aria-pressed=true]{border-color:var(--gold);background:rgba(127,214,196,.24)}
#steer .stKeys{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 18px}#steer .stKeys div{display:flex;align-items:center;gap:10px;min-height:42px;border-bottom:1px solid rgba(170,226,232,.16)}#steer .stKeys span{flex:1 1 auto;min-width:0;font-size:15.5px;line-height:1.35}#steer .stKeys button{flex:none;min-width:72px;height:34px;padding:0 12px;border:1.5px solid var(--line);border-bottom-width:3px;border-radius:9px;background:rgba(251,243,223,.1);font-weight:600;font-size:15px}#steer .stKeys button.own{border-color:#ffcf6b;color:#ffe2a0}#steer .stKeys button.ask{border-color:var(--gold);background:rgba(127,214,196,.3);color:#eafff8}#steer .stKeys button:hover{background:rgba(127,214,196,.2)}
#steer .stSay button{flex:none;min-height:38px;padding:0 15px;border:1px solid var(--line);border-radius:19px;background:rgba(251,243,223,.08)}#steer .stSay button:disabled{opacity:.42}#steer .stSay{display:flex;align-items:center;gap:12px;justify-content:space-between}#steer .stSay p{margin:0;min-width:0}@media (max-width:620px){#steer .stKeys,#steer .stWays{grid-template-columns:minmax(0,1fr)}#steer .stWays button{min-height:0}}`);

export class Steer {
  constructor(h) {
    this.h = h; this.t = this.lostT = 0; this.ask = null; this.note = ''; this.ray = new THREE.Vector3(); this.w = new Win('steer', 'ตั้งปุ่มและการเดิน', { wide: true, fill: w => this.fill(w), closed: () => this.hush() });
    /* Esc while a key is being chosen ends only that */ this.w.d.addEventListener('cancel', e => { if (this.ask) e.preventDefault(); }); $('tKeys').onclick = () => this.open(); this.w.d.addEventListener('pointerdown', e => { if (this.ask && !e.target.closest('.ask')) { this.hush(); this.w.fill(); } }, true);
    h.input.on.press = (x, y) => this.press(x, y); keys.on(() => this.relabel()); this.relabel(); }
  get safe() { return this.w.shown; }
  get mouse() { return keys.walk === 'mouse' && !this.h.input.touch; }
  open() { const h = this.h; h.alone('steer'); this.note = ''; this.w.show(); }
  leave() { this.hush(); this.w.close(); this.stop(); }

  // ---- what is written on the keys of the screen
  relabel() { for (const e of document.querySelectorAll('kbd')) { e.dataset.k ??= e.textContent; const s = sign(e.dataset.k); if (e.textContent !== s) e.textContent = s; } for (const e of document.querySelectorAll('#menu button>b')) { const s = e.dataset.k ?? e.textContent; if (!/^[A-Z0-9]$/.test(s)) continue; e.dataset.k = s; e.textContent = sign(s); } for (const e of document.querySelectorAll('#keys .k b')) { e.dataset.k ??= e.textContent; e.textContent = row(e.dataset.k); } }

  // ---- the window
  hush() { this.ask = null; keys.wait(null); }
  choose(c) { if (this.ask === c) { this.hush(); return this.w.fill(); } this.ask = c; this.note = ''; this.bad = false; keys.wait(k => this.got(c, k)); this.w.fill(); this.w.body.querySelector('.ask')?.focus({ preventScroll: true }); }
  got(c, k) {
    this.hush(); this.at = c; if (k === 'Escape') return this.w.fill(); const was = keys.of(c), q = keys.give(c, k), name = c => DEEDS.flatMap(d => d[1]).find(a => a[0] === c)[1]; this.bad = q === false;
    this.note = q === false ? 'ปุ่มนี้ใช้ไม่ได้ ลองปุ่มอื่น' : q ? `สลับกับ "${name(q)}" ซึ่งย้ายไปที่ปุ่ม ${cap(was)}` : ''; this.w.fill(); this.w.body.querySelector(`[data-c="${c}"]`)?.focus({ preventScroll: true }); }
  fill(w) {
    const B = w.body, W = el('div', 'stWays'), way = (v, name, what) => { const b = button('', () => { keys.walk = v; this.stop(); w.fill(); }); b.setAttribute('aria-pressed', keys.walk === v); b.append(raw('b', '', name), el('span', '', what)); W.append(b); }; B.append(el('h3', '', 'เดินด้วย'));
    way('keys', row('W A S D'), 'คลิกซ้ายคือโจมตี ลากเมาส์เพื่อหมุนกล้อง'); way('mouse', 'เมาส์ซ้าย', 'คลิกพื้นแล้วเดินไป กดค้างเพื่อวิ่งตามเมาส์ ลากเมาส์ขวาเพื่อหมุนกล้อง'); const R = el('label', 'stRun'), on = document.createElement('input'), rt = el('span'); on.type = 'checkbox'; on.checked = keys.run; on.onchange = () => { keys.run = on.checked; }; rt.append(el('b', '', 'วิ่งเองตลอด'), el('small', '', 'กดเดินแล้ววิ่งเลย ถ้าปิด จะเดินช้า ๆ และกด Shift ค้างเพื่อวิ่ง')); R.append(rt, on); B.append(W, el('p', 'dim', 'เดินด้วยเมาส์แล้ว ปุ่ม W A S D ยังใช้ได้ คลิกที่มอนสเตอร์เพื่อเข้าไปตี'), R);
    for (const [name, L] of DEEDS) { const g = el('div', 'stKeys'); for (const [c, what] of L) { const d = el('div'), on = this.ask === c, k = keys.of(c), b = button('', () => this.choose(c), on ? 'ask' : k !== c ? 'own' : ''); b.textContent = on ? 'กดปุ่มที่ต้องการ' : cap(k); b.dataset.c = c; b.setAttribute('aria-label', on ? 'กดปุ่มที่ต้องการ' : `${what} ${cap(k)}`); d.append(el('span', '', what), b); g.append(d); } B.append(el('h3', '', name), g); }
    B.append(el('p', 'dim', 'Enter ลูกศร Esc และปุ่มเมาส์เปลี่ยนไม่ได้ ตั้งไว้ในเครื่องนี้ ใช้กับทุกตัวละคร')); const s = el('div', 'stSay'), t = raw('p', this.bad ? 'bad' : this.note ? 'good' : 'dim', this.note || 'คลิกปุ่มด้านขวาของแต่ละช่อง แล้วกดปุ่มใหม่'); s.append(t, button('คืนค่าปุ่มเดิม', () => { keys.reset(); this.hush(); this.bad = false; this.note = 'กลับเป็นปุ่มเดิมทั้งหมดแล้ว'; w.fill(); }, '', !keys.changed)); w.foot.append(s); w.foot.setAttribute('aria-live', 'polite'); }

  // ---- walking with the mouse
  /** is there anything that keeps him from going? */
  get free() { const h = this.h; return h.playing && !h.busy && h.T && h.P.hearts > 0 && !document.querySelector('dialog[open]:not(#bag)'); }
  /** the left button goes down: 'walk' = he is on his way, 'foe' = that is meant for somebody, as soon as it is let go; '' = this is no matter of walking */
  press(x, y) {
    const h = this.h; if (!this.mouse || !this.free || h.snare?.grab || h.barter?.safe) return ''; if (h.stall?.bound()) return 'foe'; if (h.mods.some(m => m.grab)) return ''; if (h.click.at(x, y) || h.people?.at(x, y)) return 'foe'; const q = this.ground(x, y); if (!q) return 'foe';
    this.anew(); h.rest.ask = 0; if (h.P.sit) h.P.rest(false); h.brain.reset(); h.brain.lure = { ...q, near: 0.45, on: true, hand: true }; h.free(); this.t = 0.25; this.begin(); return 'walk'; }
  begin() { this.lostT = this.age = 0; this.spot = null; }
  /** whatever he was on his way to is called off */
  anew() { const h = this.h; h.people?.stop(); if (h.errands) h.errands.going = null; if (h.shops) h.shops.to = null; if (h.barter) h.barter.wish = null; }
  /** the way is over, if it was one of these */
  stop() { const b = this.h.brain; this.h.input.pin = null; if (b.lure?.hand) { if (b.goal === b.lure) b.goal = b.path = null; b.lure = null; } }
  /** what of the ground lies under the pointer: water counts as well, he can swim */
  ground(x, y) {
    const h = this.h, C = h.cam.cam, r = $('view').getBoundingClientRect(), v = this.ray.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, 0.5).unproject(C).sub(C.position).normalize(), o = C.position; if (v.y > -0.02) return null; for (let t = 2; t < FAR; t += STEP) { const X = o.x + v.x * t, Y = o.y + v.y * t, Z = o.z + v.z * t, w = waterAt(X, Z), g = Math.max(groundAt(X, Z, Y).h, w); if (Y > g) continue;
      /* into a wall or a tree: beside it */ const n = w > heightAt(X, Z) ? null : h.brain.nav.near(X, Z, 5); return n && Math.hypot(n[0] - X, n[1] - Z) > 1 ? { x: n[0], z: n[1], y: heightAt(n[0], n[1]) } : { x: X, z: Z, y: g }; } return null; }
  update(g, dt) {
    const h = this.h, b = h.brain, P = h.P, pin = h.input.pin; if (!b.lure?.hand && !pin) return; if (!this.free || !this.mouse || h.mods.some(m => m.grab)) return this.stop();
    if (pin && (this.t -= dt) < 0) { this.t = AGAIN; const q = this.ground(pin.x, pin.y), l = b.lure; if (q && Math.hypot(q.x - P.x, q.z - P.z) > 0.8 && !(l?.hand && Math.hypot(q.x - l.x, q.z - l.z) < 0.3)) { if (l?.hand) Object.assign(l, q); else { this.anew(); b.lure = { ...q, near: 0.45, on: true, hand: true }; b.mark = null; b.pickT = 0; } b.path = null; this.begin(); } if (!h.F.busy) h.free(); }
    const l = b.lure; if (!l?.hand) return; const a = this.spot; /* up a cliff or a long way round he gets no nearer for a while: it only counts that he moves at all */ if (!a || Math.hypot(a[0] - P.x, a[1] - P.y, a[2] - P.z) > 1) { this.spot = [P.x, P.y, P.z]; this.lostT = 0; } else if (!h.F.busy) this.lostT += dt; if (this.lostT > LOST || (this.age += dt) > LONG) this.stop(); }
  /** a small ring where he is going. It stands still: nothing in the picture may flicker */
  draw(o, cam) {
    const l = this.h.brain.lure; if (!l?.hand) return; const y = Math.max(heightAt(l.x, l.z), waterAt(l.x, l.z), l.y) + 0.05, g = o.g, L = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, p = o.at(cam, l.x + Math.sin(a) * 0.4, y, l.z + Math.cos(a) * 0.4); if (!p) return; L.push(p); }
    g.save(); g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.globalAlpha = 0.9; g.strokeStyle = 'rgba(8,30,34,.65)'; g.lineWidth = 4 * o.u; g.stroke(); g.strokeStyle = '#8ff0dc'; g.lineWidth = 2 * o.u; g.stroke(); g.restore(); o.dirty = true; }
}
