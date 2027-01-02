// A look at a thing without leaving the page one reads: the card of whatever the mouse points at, beside the pointer, as long as it is there. A click or a tap
// (or Enter on a row that was reached with the keys) opens the same card to stay, with everything on it that can be pressed.
import { el, css, button, pic, Z } from './ui.js';
import { itemCard } from './card.js';
import { ITEMS, JOBS, WAYS, base, grade, label, split, shade } from './items.js';

css('glance-css', `.glance{position:fixed;z-index:20;left:0;top:0;box-sizing:border-box;width:min(348px,calc(var(--vw) - 16px));max-height:calc(var(--vh) - 16px);overflow:hidden;padding:12px 14px 13px;border:2px solid #7fc6cf;border-radius:16px;background:rgb(15,44,55);box-shadow:0 10px 30px rgba(0,0,0,.5);color:var(--ink);pointer-events:none}.glance.stay{overflow:auto;overscroll-behavior:contain;pointer-events:auto;scrollbar-width:thin;scrollbar-color:#5f9aa6 transparent}
.glance:not(.stay) .cd-top{padding-right:0}.glance>.off{position:sticky;float:right;top:-4px;z-index:2;width:42px;height:42px;margin:-4px -6px 0 0;padding:0;border:1.5px solid var(--line);border-radius:50%;background:rgb(24,62,74);font-size:0}.glance>.off::before{content:"";display:block;width:16px;height:16px;margin:auto;background:linear-gradient(45deg,transparent 44%,currentColor 44% 56%,transparent 56%),linear-gradient(-45deg,transparent 44%,currentColor 44% 56%,transparent 56%)}
.glance .more{display:none;position:absolute;left:0;right:0;bottom:0;margin:0;padding:30px 14px 9px;background:linear-gradient(180deg,rgba(15,44,55,0),rgb(15,44,55) 62%);font-size:14px;text-align:center;color:var(--gold)}.glance.cut .more{display:block}.glance h4{margin:0 0 3px;padding-right:38px;font-size:17px;font-weight:600}.glance>p{margin:0 0 7px;font-size:14.5px;line-height:1.5;color:rgb(var(--ir)/.82)}
.glance .may{display:grid;gap:3px}.glance .may>div{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:0 9px;align-items:center;min-height:32px;font-size:15px}.glance .may small{font-size:13.5px;color:rgb(var(--ir)/.78)}
.see{cursor:pointer;border-radius:6px}.see:focus-visible{outline:2.5px solid #7fe2cd;outline-offset:1px}@media (hover:hover){.see:hover,.see.seen{background:rgba(125,226,205,.13)}}.see.seen{background:rgba(125,226,205,.17)}`);

/** whose weapon it is, in a word */
const owner = id => { const I = ITEMS[id]; return I.way ? WAYS[I.cls][I.way - 1].name : I.cls && JOBS[I.cls] ? JOBS[I.cls].name : ''; };

export class Glance {
  /** h: the host; win: the window it belongs to (ui.js). Nothing outside of an open dialog can be seen, so the card lives in it */
  constructor(h, win) {
    this.h = h; this.win = win; this.what = new WeakMap(); const d = win.d, row = e => { const r = e.target.closest?.('.see'); return r && this.what.has(r) ? r : null; };
    d.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !this.stay && this.at !== e.clientX + ',' + e.clientY /* a card that was just put away does not come back before the hand moves */) { const r = row(e); if (r) this.show(r, e); else this.close(); } });
    d.addEventListener('pointermove', e => { this.now = e.clientX + ',' + e.clientY; if (e.pointerType !== 'mouse' || this.stay) return; const r = !this.e && this.at !== this.now && row(e); if (r) this.show(r, e); else if (this.e) this.put(e.clientX, e.clientY); }); d.addEventListener('pointerleave', () => { if (!this.stay) this.close(); });
    d.addEventListener('click', e => { if (this.e?.contains(e.target)) return; const r = row(e), was = this.stay; if (was) { this.close(); e.stopPropagation(); e.preventDefault(); return; } if (r) this.open(r); }, true);
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && this.e) { e.preventDefault(); e.stopPropagation(); this.close(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('see')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.open(e.target); } }, true); d.addEventListener('cancel', e => { if (this.e) { e.preventDefault(); this.close(); } }); d.addEventListener('close', () => this.close(true));
    win.body.addEventListener('scroll', () => { if (!this.stay && this.e && !this.r?.matches(':hover')) this.close(); }, { passive: true }); }
  /** makes a row tell about q: the key of a thing, or { title, say, L: [ids] } for one that may be any of these */
  on(r, q) { this.what.set(r, q); r.classList.add('see'); r.tabIndex = 0; r.setAttribute('role', 'button'); r.setAttribute('aria-haspopup', 'dialog'); return r; }
  show(r, e) { if (this.r === r && this.e) return; this.draw(r, this.what.get(r)); this.put(e.clientX, e.clientY); }
  open(r) { this.draw(r, this.what.get(r), true); this.middle(); this.e.querySelector('.off').focus({ preventScroll: true }); }
  draw(r, q, stay = false) {
    const T = this.h.T, F = this.h.F, e = el('div', 'glance' + (stay ? ' stay' : '')); this.close(true); this.e = e; this.r = r; this.stay = stay; r.classList.add('seen'); if (stay) { e.setAttribute('role', 'dialog'); e.append(button('ปิด', () => this.close(), 'off')); } else e.setAttribute('aria-hidden', 'true');
    if (typeof q === 'string') { const id = base(q), g = grade(q), n = Object.entries(T.bag).reduce((n, [k, v]) => n + (base(k) === id && split(k)[1] === g ? v : 0), 0); e.setAttribute('aria-label', label(q)); e.append(itemCard(T, q, F.level, { any: true, at: F.lv, n, ...(stay ? { peek: g => { const y = this.e.scrollTop; this.draw(r, g ? `${id}.${g}` : id, true); this.middle(); this.e.scrollTop = y; (this.e.querySelector('.cd-grades [aria-pressed=true]') || this.e.querySelector('.off')).focus({ preventScroll: true }); } } : null) })); }
    else { const L = el('div', 'may'); e.setAttribute('aria-label', q.title); for (const id of q.L) { const w = el('div'); w.append(pic(id, 'sm'), el('span', shade(id) ? 'g' + shade(id) : '', ITEMS[id].name), el('small', '', owner(id))); L.append(w); } e.append(el('h4', '', q.title), el('p', '', q.say), L); }
    if (!stay) e.append(el('p', 'more', 'คลิกเพื่อดูทั้งหมด')); this.win.d.append(e); if (!stay) e.classList.toggle('cut', e.scrollHeight > e.clientHeight + 2); }
  /** beside the pointer, where there is more room, and never over the edge */
  put(x, y) { x /= Z.w; y /= Z.w; const e = this.e, w = e.offsetWidth, h = e.offsetHeight, W = innerWidth / Z.w, H = innerHeight / Z.w, l = x + 22 + w < W - 8 ? x + 22 : x - 22 - w > 8 ? x - 22 - w : Math.max(8, W - 8 - w); e.style.transform = `translate(${Math.round(l)}px,${Math.round(Math.max(8, Math.min(H - 8 - h, y - 60)))}px)`; }
  middle() { const e = this.e; e.style.transform = `translate(${Math.round((innerWidth / Z.w - e.offsetWidth) / 2)}px,${Math.round((innerHeight / Z.w - e.offsetHeight) / 2)}px)`; }
  /** quiet = the window itself is gone, or another card comes: the keys go nowhere */
  close(quiet) { if (!this.e) return; const r = this.r, back = this.stay && !quiet; if (!quiet) this.at = this.now; this.e.remove(); this.e = this.r = null; this.stay = false; r.classList.remove('seen'); if (back && r.isConnected) r.focus({ preventScroll: true }); }
  /** the page was written anew under it */
  update() { if (this.e && !this.r.isConnected) this.close(true); else if (this.stay && (this.W !== innerWidth || this.H !== innerHeight)) this.middle(); this.W = innerWidth; this.H = innerHeight; }
}
