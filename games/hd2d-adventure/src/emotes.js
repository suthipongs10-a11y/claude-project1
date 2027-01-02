// Feelings over the head: a small slime laughs, cries or runs away for everybody who stands near. Chosen from a little board beside the chat,
// with the key / or by writing /lol and the like into the chat. Over the line goes only which one it is (the same word as a blow: 'do', see crowd.js).
import { el, css, $, button, Z, own } from './ui.js';
import { keys, sign } from './keys.js';
import { clamp } from './util.js';
import { EMOTES, rowOfEmote, rowOfWord } from './social.js';

const SIDE = 48, FRAMES = 6, FPS = 8, LAST = 3.4, WAIT = 1.2 /* seconds between two of my own */, LEAST = 0.7 /* nobody else's come faster than this */, KEEP = 'phasai-emotes';

const LOOK = `#emoB{display:grid;place-items:center;flex:none;position:relative;width:30px;height:27px;padding:0;border:1px solid var(--line);border-radius:14px;background:rgba(12,20,16,.6);pointer-events:none}.play #emoB{pointer-events:auto}#emoB svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}#emoB[aria-expanded=true]{background:rgba(233,196,106,.3);color:#ffe2a0}.touch #emoB{width:32px;height:26px;border-color:#a9e6ee;background:rgba(18,84,96,.82)}.touch #emoB::before{content:"";position:absolute;inset:-8px -3px -8px}
#emoP{position:fixed;z-index:8;display:none;box-sizing:border-box;padding:8px;border-radius:14px;background:linear-gradient(180deg,#f2fdfb,#d9f4f4);box-shadow:0 0 0 1.5px #7ccfd2,0 10px 26px rgba(4,30,36,.42);color:#12464f;text-shadow:none}.play #emoP.on{display:block}#emoP .g{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:4px}#emoP .g button{display:grid;justify-items:center;gap:0;min-width:0;padding:3px 1px 4px;border:0;border-radius:10px;background:rgba(255,255,255,.62);color:inherit;font-size:12.5px;line-height:1.35;white-space:nowrap}#emoP .g button:is(:hover,:focus-visible){background:#fff;box-shadow:0 0 0 2px #3fb4ba}
#emoP i{display:block;width:48px;height:48px;background:url(./assets/emotes.png) 0 calc(var(--r)*-48px)/288px 768px;image-rendering:pixelated}#emoP button:is(:hover,:focus-visible) i{animation:emo .75s steps(6) infinite}@keyframes emo{to{background-position-x:-288px}}@media (prefers-reduced-motion:reduce){#emoP i{animation:none!important}}
#emoP .f{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;font-size:13px}#emoP .f button{min-height:30px;padding:0 10px;border:1px solid #7ccfd2;border-radius:15px;background:rgba(255,255,255,.6);color:inherit;font-size:13px;white-space:nowrap}#emoP .f button[aria-pressed=true]{background:#bfeeed;font-weight:600}.menu #emoP{display:none}`;

export class Emotes {
  constructor(h) {
    this.h = h; this.live = new Map() /* whose -> { r: row, t: seconds } */; this.last = -9; this.clock = 0; this.all = true; try { this.all = localStorage.getItem(KEEP) !== 'off'; } catch { /* then all of them */ } css('emo-css', LOOK); this.img = new Image(); this.img.src = './assets/emotes.png';
    const b = this.b = button('', () => this.open(!this.on)); b.id = 'emoB'; const tip = () => { b.title = 'อีโมชัน (กด /)'.replace('/', () => sign('/')); }; tip(); keys.on(tip); b.setAttribute('aria-label', 'อีโมชัน'); b.setAttribute('aria-haspopup', 'true'); { const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M12 3.200a8.800 8.800 0 1 0 0 17.600a8.800 8.800 0 1 0 0-17.600M8.700 9v1.300M15.300 9v1.300M7.600 13.800c1.700 4 7.100 4 8.800 0z'); g.append(p); b.append(g); }
    const P = this.p = el('div'), g = el('div', 'g'), f = el('div', 'f'), o = this.sw = button('', () => { this.all = !this.all; try { localStorage.setItem(KEEP, this.all ? 'on' : 'off'); } catch { /* until the page is left */ } if (!this.all) for (const k of [...this.live.keys()]) if (typeof k === 'string' && k !== 'me') this.live.delete(k); this.name(); }); P.id = 'emoP'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'อีโมชัน');
    EMOTES.forEach(([id, name], r) => { const q = button('', () => { this.open(false); this.play(id); }), i = el('i'); i.style.setProperty('--r', r); q.title = `/${id}`; q.append(i, name); g.append(q); }); f.append(el('span', '', 'พิมพ์ในแชทก็ได้ เช่น /lol'), o); P.append(g, f); this.name(); document.body.append(P); $('chatH').append(b);
    P.addEventListener('keydown', e => { const L = [...g.children], i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: this.n, ArrowUp: -this.n }[e.code]; if (e.key === 'Escape' || e.code === 'Slash') { e.preventDefault(); this.open(false); } else if (d && i >= 0) { e.preventDefault(); L[clamp(i + d, 0, L.length - 1)].focus(); } e.stopPropagation(); });
    addEventListener('keydown', e => { if (this.on && (e.key === 'Escape' || e.code === 'Slash')) { e.preventDefault(); if (!e.repeat) this.open(false); return; } if (e.code !== 'Slash' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !this.may || e.target.closest?.('dialog,input,textarea,select') || document.querySelector('dialog[open]')) return; e.preventDefault(); this.open(true, true); });
    addEventListener('pointerdown', e => { if (this.on && !P.contains(e.target) && !b.contains(e.target)) this.open(false, false); }, true); addEventListener('resize', () => this.open(false, false)); }
  name() { this.sw.textContent = this.all ? 'เห็นของคนอื่น เปิด' : 'เห็นของคนอื่น ปิด'; this.sw.setAttribute('aria-pressed', this.all); }
  get may() { return !!this.h.T && this.h.playing; }
  get on() { return this.p.classList.contains('on'); }
  /** keys = it was opened by a key: the first one is ready to be taken. false = the keys are wanted elsewhere already */
  open(on, keys) {
    if (on && !this.may || on === this.on) return; const P = this.p; P.classList.toggle('on', on); this.b.setAttribute('aria-expanded', on); if (!on) { if (keys !== false) $('view').focus(); return; }
    this.h.crowd.chat.open(false); this.h.input.keys.clear(); const W = innerWidth / Z.h, H = innerHeight / Z.h, n = this.n = innerHeight < 480 ? 8 : 4, w = Math.min(W - 16, n * 74 + 28), r = own(this.b, Z.h); P.style.setProperty('--n', n); P.style.width = w + 'px'; const h = P.offsetHeight, up = r.top > H / 2; P.style.left = clamp(r.left - 8, 8, Math.max(8, W - w - 8)) + 'px'; P.style.top = clamp(up ? r.top - h - 8 : r.bottom + 8, 8, Math.max(8, H - h - 8)) + 'px'; if (keys) P.querySelector('.g button').focus({ preventScroll: true }); }
  /** mine: for everybody near. The companions that the game makes up answer with the same */
  play(id) {
    const r = rowOfEmote(id), h = this.h; if (r < 0 || !this.may || this.clock - this.last < WAIT) return false; this.last = this.clock; this.live.set('me', { r, t: 0 }); h.crowd.net.act('em_' + id, h.P.heading); h.sound.tone?.(740, 1180, 0.09, 0.035, 'sine'); return true; }
  /** somebody else's */
  heard(peer, k) { const r = rowOfWord(k), c = this.h.crowd, o = c.men.get(peer), was = this.live.get(peer); if (r < 0 || !this.all || !o?.shown || c.chat.muted.has(o.who?.name) || c.chat.deaf.has(peer) || (was && was.t < LEAST)) return; this.live.set(peer, { r, t: 0 }); }
  leave() { this.open(false, false); this.live.clear(); }
  update(g, dt) { this.clock += dt; for (const [k, e] of this.live) if ((e.t += dt) > LAST) this.live.delete(k); }
  draw(o, cam) {
    const I = this.img, { crowd: c, P: me, mount, shops } = this.h; if (!this.live.size || !I.naturalWidth) return; const g = o.g, k = Math.max(1, Math.round(1.5 * o.u * o.d)), z = SIDE * k / o.d, on = v => Math.round(v * o.d) / o.d;
    for (const [who, e] of this.live) {
      if (e.t < 0) continue; let P, up, y0; if (who === 'me') { P = me; up = Math.max(mount.on ? 3.1 : 2.3, (shops?.tall || 0) + 0.75 /* over the sign of a stall, as what he says */); y0 = c.mineT > 0 ? c.mineY : null; } else if (typeof who === 'string') { const q = c.men.get(who); if (!q?.shown || q.near > 24) continue; P = q.P; up = Math.max((q.ridden ? 3.5 : 2.6) + (q.q?.guild ? 0.35 : 0), (shops?.over(who) || 0) + 0.75); y0 = q.wordsT > 0 ? q.wordsY : null; } else { if (!who.here) continue; P = who.f.P; up = 2.6; }
      if (!P.hearts) up = 1.3; const p = o.at(cam, P.x, P.y + (P.buoy || 0) + up, P.z); if (!p) continue; const a = e.t < 0.2 ? 0.4 + 0.75 * Math.sin(e.t / 0.2 * 2.1) : 1, s = z * clamp(a, 0.4, 1.1), y = Math.max(s + 4, (y0 ?? p[1]) - (y0 ? 2 : 0)) /* over what he says, if he says something */; g.globalAlpha = clamp((LAST - e.t) / 0.3); g.imageSmoothingEnabled = false; g.drawImage(I, Math.floor(e.t * FPS) % FRAMES * SIDE, e.r * SIDE, SIDE, SIDE, on(p[0] - s / 2), on(y - s), s, s); o.dirty = true; }
    g.globalAlpha = 1; g.imageSmoothingEnabled = true; }
}
