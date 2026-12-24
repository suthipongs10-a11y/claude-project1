// Keyboard, mouse, gamepad and touch, merged into one state object.
import { clamp } from './util.js';
const $ = id => document.getElementById(id);
export class Input {
  constructor(el, cam) {
    this.keys = new Set(); this.stick = { x: 0, y: 0 }; this.x = this.y = 0; this.run = this.jumpHeld = this.jumpPressed = this.dropPressed = false; this.touch = matchMedia('(pointer: coarse)').matches; this.enabled = false; this.on = {}; this.cam = cam; this.runLock = false;
    addEventListener('keydown', e => { if (e.repeat || !this.enabled) { if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && this.enabled) e.preventDefault(); return; } this.keys.add(e.code); if (e.code === 'Space') { this.jumpPressed = true; e.preventDefault(); } if (e.code === 'KeyF' || e.code === 'KeyX') this.dropPressed = true; if (e.code === 'KeyR') cam.reset(); if (e.code === 'KeyM') this.on.map?.(); if (e.code.startsWith('Arrow')) e.preventDefault(); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    // drag anywhere = orbit; on touch the left side is the stick
    const ptr = new Map(); let pinch = 0; const base = $('stick'), nub = $('nub');
    el.addEventListener('pointerdown', e => { if (!this.enabled) return; try { el.setPointerCapture(e.pointerId); } catch { } const left = e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && ![...ptr.values()].some(p => p.kind === 'stick'); ptr.set(e.pointerId, { kind: left ? 'stick' : 'look', x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY }); if (left) { base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); } if (e.pointerType === 'touch') this.setTouch(true); });
    el.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (p.kind === 'stick') { let sx = (p.x - p.ox) / 52, sy = (p.y - p.oy) / 52; const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } this.stick.x = sx; this.stick.y = -sy; nub.style.transform = `translate(${sx * 36}px, ${sy * 36}px)`; }
      else { const looks = [...ptr.values()].filter(q => q.kind === 'look'); if (looks.length > 1) { const d = Math.hypot(looks[0].x - looks[1].x, looks[0].y - looks[1].y); if (pinch) cam.zoom(clamp(pinch / d, 0.9, 1.1)); pinch = d; cam.rotate(-dx * 0.0025, 0); } else cam.rotate(-dx * 0.0056, dy * 0.0042); } });
    const up = e => { const p = ptr.get(e.pointerId); if (p?.kind === 'stick') { this.stick.x = this.stick.y = 0; nub.style.transform = ''; base.classList.remove('on'); } ptr.delete(e.pointerId); pinch = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.enabled) cam.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0011)); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
    const hold = (id, dn, upf) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('on'); dn(); }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { b.classList.remove('on'); upf?.(); }); };
    hold('bJump', () => { this.jumpPressed = true; this.tJump = true; }, () => this.tJump = false); hold('bRun', () => { this.runLock = !this.runLock; $('bRun').setAttribute('aria-pressed', this.runLock); }); hold('bDrop', () => this.dropPressed = true); hold('bL', () => this.rot = 1, () => this.rot = 0); hold('bR', () => this.rot = -1, () => this.rot = 0); this.setTouch(this.touch);
  }
  setTouch(v) { this.touch = v; document.body.classList.toggle('touch', v); }
  poll(dt) {
    const k = this.keys, on = (...c) => c.some(q => k.has(q)); let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), run = on('ShiftLeft', 'ShiftRight') || this.runLock, held = on('Space') || this.tJump, rot = on('KeyQ') - on('KeyE') + (this.rot || 0); if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    if (this.stick.x || this.stick.y) { x = this.stick.x; y = this.stick.y; if (Math.hypot(x, y) > 0.93) run = true; }
    const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (g && this.enabled) { const dz = v => Math.abs(v) < 0.16 ? 0 : v; if (dz(g.axes[0]) || dz(g.axes[1])) { x = dz(g.axes[0]); y = -dz(g.axes[1]); } this.cam.rotate(-dz(g.axes[2] || 0) * 2.6 * dt, dz(g.axes[3] || 0) * 1.6 * dt); const b = i => g.buttons[i]?.pressed; if (b(0) && !this.gA) this.jumpPressed = true; this.gA = b(0); if (b(1) && !this.gB) this.dropPressed = true; this.gB = b(1); held ||= b(0); run ||= b(2) || b(7); rot += (b(4) ? 1 : 0) - (b(5) ? 1 : 0); }
    if (rot && this.enabled) this.cam.rotate(rot * 2.1 * dt, 0); if (!this.enabled) x = y = 0; this.x = x; this.y = y; this.run = run; this.jumpHeld = held; }
  clear() { this.jumpPressed = this.dropPressed = false; }
}
