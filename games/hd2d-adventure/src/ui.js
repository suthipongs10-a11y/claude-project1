// Small parts that every window shares: elements, item pictures, tiles with the colour of their grade, the window itself, and the
// buttons that appear beside the hero when something close by can be used.
import { ICONS, NEW, icon, recent, label, bare, hole, split, item, GRADES, plus, souls, shade, maker, madeEl, handOf } from './items.js';
import { ELEMENTS } from './kinds.js';
import { say, sign } from './keys.js';

export const $ = id => document.getElementById(id);
/** text goes in as text, never as markup: names may come from other people. Where the player has other keys (keys.js), it speaks of those */
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) { if (tag === 'kbd') { e.dataset.k = text; e.textContent = sign(String(text)); } else e.textContent = say(text); } return e; };
/** what a player wrote himself, or his name: letter for letter */
export const raw = (tag, cls, text) => { const e = el(tag, cls); e.textContent = text; return e; };
export const css = (id, text) => { if (!$(id)) { const s = el('style'); s.id = id; s.textContent = text; document.head.append(s); } };
document.documentElement.style.setProperty('--n', ICONS.length);
/** how large the windows (w) and what stands on the screen (h) are drawn: chosen in power.js. Lengths inside of them are in their own, smaller or larger, points */
export const Z = { w: 1, h: 1, old: null, unit: null };
/** older browsers tell where a part that is drawn smaller stands in its own points, newer ones in those of the page */
const old = () => Z.old ??= (() => { const e = el('div'); e.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:1px;zoom:.5;visibility:hidden'; document.body.append(e); const w = e.getBoundingClientRect().width; e.remove(); return w > 75; })();
/** whether 100vw inside of a part that is drawn smaller is smaller, too (Chrome), or still the whole screen (Safari): what a length in vw or dvh has to be divided by */
export const unit = z => z === 1 ? 1 : (Z.unit ??= (() => { const wide = s => { const e = el('div'); e.style.cssText = `position:fixed;left:0;top:0;height:1px;visibility:hidden;${s}`; document.body.append(e); const w = e.getBoundingClientRect().width; e.remove(); return w; }; return wide('width:100vw;zoom:.5') / wide('width:1000px;zoom:.5') < 1.5 * wide('width:100vw') / 1000; })()) ? z : 1;
const times = (e, k) => { const r = e.getBoundingClientRect(); return k === 1 ? r : { left: r.left * k, top: r.top * k, right: r.right * k, bottom: r.bottom * k, width: r.width * k, height: r.height * k }; };
/** where it stands on the page, as the pointer counts; and the same in the points of its own window (z = Z.w or Z.h) */
export const seen = (e, z) => times(e, z !== 1 && old() ? z : 1), own = (e, z) => times(e, z !== 1 && !old() ? 1 / z : 1);
/** 1234567 -> 1,234,567 */
export const num = n => Math.round(n).toLocaleString('en-US');
/** a count of coins with the coin beside it */
export const coins = (n, cls = '') => { const e = el('span', 'coins ' + cls), b = el('b', '', num(n)); e.append(el('i'), b); e.setAttribute('aria-label', `${num(n)} เหรียญ`); return e; };
export const pic = (key, cls = '') => { const i = el('i', 'ic ' + cls); i.style.setProperty('--i', icon(key)); if (recent(key)) { i.classList.add('nw'); i.style.setProperty('--n', NEW.length); } i.setAttribute('aria-hidden', 'true'); return i; };
css('mark-css', `.mk{display:inline-block;flex:none;width:13px;height:13px;margin:0 1px 0 5px;vertical-align:-2px;background:linear-gradient(rgba(255,255,255,.8) 0 0) 2px 1px/8px 1px no-repeat,linear-gradient(var(--mk,#ffd98a) 0 0) 1px 1px/9px 4px no-repeat,linear-gradient(var(--mk,#ffd98a) 0 0) 10px 2px/2px 2px no-repeat,linear-gradient(#d79a5c 0 0) 5px 5px/2px 7px no-repeat,linear-gradient(#0c2a34 0 0) 0 0/11px 6px no-repeat,linear-gradient(#0c2a34 0 0) 10px 1px/3px 4px no-repeat,linear-gradient(#0c2a34 0 0) 4px 5px/4px 8px no-repeat /* no turning and no shadow: such things shine through the end of a line that was cut */}.tile>.mk{position:absolute;right:4px;top:33px;margin:0}:is(#bAll,.bOn) .tile>.mk{right:3px;top:calc(50% - 6px)}
.madeBy{display:flex!important;flex-wrap:wrap;align-items:center;gap:1px 7px;font-size:14px;line-height:1.45}.madeBy .mk{margin:0 -1px 0 1px}.madeBy em{padding:0 8px;border-radius:9px;background:color-mix(in srgb,var(--mk) 24%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--mk) 60%,transparent);color:var(--mk);font-style:normal;font-size:13px;font-weight:600;line-height:18px}`);
css('hole-css', `.hole{display:inline-flex;align-items:center;gap:5px;width:max-content;max-width:100%;margin:0 0 0 6px;padding:0 8px 0 6px;border-radius:9px;background:linear-gradient(180deg,#ffe08a,#ffb938);box-shadow:inset 0 0 0 1px #b06f00;color:#3d2300;font-size:13px;font-weight:600;line-height:18px;white-space:nowrap;vertical-align:1px}.hole::before{content:"";flex:none;width:8px;height:8px;box-sizing:border-box;border:2px solid #7a3d00;border-radius:50%;background:#fff6d8}.hole.set{background:linear-gradient(180deg,#b9f2ff,#6fd6f2);box-shadow:inset 0 0 0 1px #1c7f9c;color:#06323f}.hole.set::before{border-color:#0c5a72;background:#12a4cc}.hole.shut{padding:0 7px;background:rgba(120,134,140,.24);box-shadow:inset 0 0 0 1px rgba(120,134,140,.6);color:inherit;font-weight:500}.hole.shut::before{display:none}
.tile>.hl{position:absolute;left:2px;top:32px;padding:0 4px;border-radius:7px;background:linear-gradient(180deg,#ffe08a,#ffb938);box-shadow:0 0 0 1.5px #3d2300;color:#3d2300;font-size:11px;font-weight:600;line-height:14px;text-decoration:none;white-space:nowrap;pointer-events:none}.tile>.hl.shut{background:#dfe6ea;box-shadow:0 0 0 1.5px #2b3a42;color:#2b3a42}
.tile:has(>u:not(:empty))>.hl{top:16px}:is(#bAll,.bOn,.bt-bags,.tiles.small) .tile>.hl{top:auto;bottom:2px}:is(#bAll,.bOn,.bt-bags,.tiles.small) .tile:has(>u:not(:empty))>.hl{bottom:17px}.bOn .tile>.hl{left:1px;bottom:1px;padding:0 3px;font-size:10px;line-height:12px}`);
const HOLES = { open: 'มีรู', set: 'ใส่ผลึกแล้ว', shut: 'ไม่มีรู' };
/** the label that says whether a crystal goes into it: it stands beside the name wherever a thing is looked at, sold or swapped, so that nobody can be told otherwise. null for all other things */
export const holeTag = key => { const h = hole(key); return h ? el('span', 'hole ' + h, HOLES[h]) : null; };
/** the small hammer on whatever somebody has made, in the colour of the element he forged in; null for all other things */
export const hammer = key => { if (!maker(key)) return null; const e = el('i', 'mk'), f = madeEl(key); if (f) e.style.setProperty('--mk', ELEMENTS[f].css); e.setAttribute('aria-hidden', 'true'); return e; };
/** the same with words: who made it, and which element is in it. null for all other things */
export const madeBy = key => { const h = handOf(key), f = madeEl(key); if (!h) return null; const e = el('small', 'madeBy'); e.append(hammer(key), el('span', '', h[0])); if (f) { const m = el('em', '', `ธาตุ${ELEMENTS[f].name}`); m.style.setProperty('--mk', ELEMENTS[f].css); e.append(m); } return e; };
/** the name of a thing in the colour of its grade */
export const named = (key, n = 0, tag = 'span') => { const e = el(tag, 'nm g' + shade(key), bare(key) + (n > 1 ? ` x${n}` : '')), m = hammer(key), h = holeTag(key); if (m) e.append(m); if (h) e.append(h); return e; };
/** the word for a grade, for things that have one: '' for herbs and food */
export const gradeName = key => { const I = item(key); return I && (I.slot || I.pslot || I.egg) ? GRADES[split(key)[1]].name : ''; };
/** a tile like those in the bag. o: n (how many, shown from 2 on unless `all`), name (false = picture only), note (a small red word), on (pressed), dim, click, any (it stands for all of its kind: no word about a hole) */
export function tile(key, o = {}) { const b = el('button', `tile g${shade(key)}${o.dim ? ' none' : ''}`), p = plus(key), I = item(key); b.type = 'button'; b.dataset.k = key; b.append(pic(key), el('b', p ? 'pl' : '', p ? '+' + p : o.n > 1 || (o.n && o.all) ? num(o.n) : '')); if (o.name !== false) b.append(el('span', '', I.tag || I.name)); const S = souls(key).length; if (S) { const e = el('s', 'gm'); for (let i = 0; i < S; i++) e.append(el('i')); b.append(e); } else if (!o.any && hole(key) === 'open') b.append(el('s', 'hl', HOLES.open)); else if (o.both && hole(key) === 'shut') b.append(el('s', 'hl shut', HOLES.shut)); const M = hammer(key); if (M) b.append(M); if (o.note) b.append(el('u', '', o.note)); if (p && o.n > 1) b.append(el('em', '', 'x' + o.n)); if (o.on !== undefined) b.setAttribute('aria-pressed', !!o.on); const g = gradeName(key); b.setAttribute('aria-label', `${o.any ? bare(key) : label(key)}${g ? ' ' + g : ''}${M ? ' ' + handOf(key)[0] : ''}${o.n > 1 ? ` ${o.n} ชิ้น` : ''}`); if (o.click) b.onclick = o.click; return b; }
export const button = (text, click, cls = '', off = false) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = click; b.disabled = !!off; return b; };
/** the field somebody is writing a number into, and for what: when its window is drawn anew meanwhile, the one for the SAME thing goes on. Whoever taps somewhere else has finished */
let typing = null; globalThis.document?.addEventListener?.('pointerdown', e => { if (typing && e.target !== typing.v) typing = null; }, true);
/** - 12 + with a hold that runs. get() and set(n) keep the number, max() is asked every time. step: so much at a time. id: for what it is (window and thing), and then the number can be written as well */
export function stepper(get, set, max, step = 1, id = '') { const w = el('span', 'step'), v = el(id ? 'input' : 'b'), here = () => document.activeElement === v, show = () => { if (!id) { v.textContent = num(get()); return; } v.readOnly = max() < 2; if (here() && !v.value && get() === 1) return; /* wiped, and not yet written */ const s = here() ? String(get()) : num(get()); if (v.value !== s) v.value = s; };
  if (id) { Object.assign(v, { type: 'text', inputMode: 'numeric', maxLength: 7, autocomplete: 'off', enterKeyHint: 'done' }); v.setAttribute('aria-label', 'จำนวน'); v.onfocus = () => { typing = { v, id }; show(); v.select(); }; v.onblur = () => { show(); setTimeout(() => { if (typing?.v === v) typing = null; }); };
    v.oninput = () => { const s = v.value.replace(/\D/g, ''), n = Math.min(Math.max(1, max()), Math.max(1, +s || 1)); v.value = s && String(n); typing = { v, id, no: !s }; if (n !== get()) set(n); }; v.onkeydown = e => { e.stopPropagation(); const d = { ArrowUp: 1, ArrowDown: -1 }[e.code]; if (d) { e.preventDefault(); go(d); } else if (e.key === 'Enter') { e.preventDefault(); v.blur(); } };
    if (typing?.id === id) queueMicrotask(() => { const q = typing; if (q?.id !== id || q.v.isConnected || !v.isConnected) return; v.focus({ preventScroll: true }); typing = { v, id, no: q.no }; v.value = q.no && get() === 1 ? '' : String(get()); v.setSelectionRange(9, 9); }); }
  const go = d => { const n = Math.min(max(), Math.max(1, get() + d)); if (n !== get()) { set(n); show(); } }, mk = (t, d, l) => { const b = button(t, () => { }, ''); b.setAttribute('aria-label', l); let h = 0, k = 0; const stop = () => { clearTimeout(h); h = 0; }, run = () => { if (!b.isConnected) return stop(); k++; go(d * step * (k > 24 ? 10 : 1)); h = setTimeout(run, k > 8 ? 45 : 130); }; b.onpointerdown = e => { e.preventDefault(); k = 0; go(d * step); h = setTimeout(run, 380); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = e => { if (!e.detail) go(d * step); }; return b; }; w.append(mk('-', -1, 'ลด'), v, mk('+', 1, 'เพิ่ม')); show(); w.show = show; return w; }

/** a window at the side (or in the middle, `wide`) with a title, the purse, tabs, a part that scrolls and a foot that stays.
 *  o: { wide, tabs: [[id, name], ...], purse: () => coins or null, fill(w), closed() } ; fill puts things into w.body and w.foot */
export class Win {
  constructor(id, name, o = {}) { this.id = id; this.o = o; const d = this.d = el('dialog', 'win' + (o.wide ? ' wide' : '')); d.id = id; d.setAttribute('aria-label', name); this.head = el('header'); this.h = el('h2', '', name); this.money = el('span'); const off = button('ปิด', () => this.close(), 'off'); this.head.append(this.h, this.money, off); this.nav = el('nav', 'tabs'); this.body = el('div', 'wb'); this.foot = el('div', 'wf'); d.append(this.head, this.nav, this.body, this.foot);
    this.tab = o.tabs?.[0][0] || ''; for (const [k, t] of o.tabs || []) { const b = button(t, () => { this.tab = k; this.body.scrollTop = 0; this.fill(); }); b.dataset.t = k; this.nav.append(b); } this.nav.hidden = !o.tabs; d.onclick = e => { if (e.target === d) this.close(); }; d.addEventListener('close', () => { o.closed?.(); /* unless somebody has begun to write meanwhile */ if (!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) $('view').focus(); }); document.body.append(d); }
  get shown() { return this.d.open; }
  show(tab) { if (tab) this.tab = tab; if (!this.d.open) { this.d.showModal(); this.body.scrollTop = 0; } this.fill(); }
  close() { if (this.d.open) this.d.close(); }
  toggle(tab) { if (this.d.open && (!tab || tab === this.tab)) this.close(); else this.show(tab); }
  title(t) { this.h.textContent = t; }
  /** draws everything anew and keeps the place where one was reading */
  fill() { if (!this.d.open) return; const y = this.body.scrollTop, g = this.o.purse?.(); this.money.replaceChildren(...(g === null || g === undefined ? [] : [coins(g)])); for (const b of this.nav.children) b.setAttribute('aria-pressed', b.dataset.t === this.tab); this.body.replaceChildren(); this.foot.replaceChildren(); this.o.fill?.(this); this.foot.hidden = !this.foot.childNodes.length; this.body.scrollTop = y; }
}

/** what can be done here: up to three buttons over the skill bar, the nearest first. A provider returns null or [{ d: how far, label, css,
 *  sub (a small word), go() }, ...] ; the keys are T, Y and H */
export class Uses {
  constructor(touch) { this.e = $('uses'); this.list = []; this.now = []; this.t = 0; this.key = ''; this.touch = touch; }
  add(fn) { this.list.push(fn); }
  press(i) { this.now[i]?.go(); }
  update(dt, on) { if ((this.t -= dt) > 0) return; this.t = 0.12; const L = []; if (on) for (const fn of this.list) { const q = fn(); if (q) L.push(...(Array.isArray(q) ? q : [q])); } L.sort((a, b) => a.d - b.d); L.length = Math.min(3, L.length); this.now = L; const key = L.map(q => q.label + '/' + (q.sub || '') + (q.css || '')).join('|') + this.touch(); if (key === this.key) return; const form = L.map(q => q.label + '/' + !!q.sub + (q.css || '')).join('|') + this.touch(); this.key = key; if (form === this.form) { /* only a number changed: no new button for that */ L.forEach((q, i) => { if (q.sub) this.e.children[i].lastChild.textContent = q.sub; }); return; } this.form = form; this.e.replaceChildren(...L.map((q, i) => { const b = button('', () => this.press(i)); if (q.css) b.style.setProperty('--uc', q.css); if (!this.touch()) b.append(el('kbd', '', 'TYH'[i])); b.append(el('span', '', q.label)); if (q.sub) b.append(el('small', '', q.sub)); return b; })); }
}
