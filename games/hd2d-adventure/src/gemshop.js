// The girl with the crystals in town: what she gives for them, and the album of the lands, what was found there and what a complete one is worth. The
// rules are in gems.js; picking up and swapping are acts (acts_grow.js), so on the game's own server its word counts here as well.
import { ITEMS, words, label } from './items.js';
import { WARES, LADY, NAMES, GEM_LANDS, FULL_GIFT, FULL_POINTS, gemsOf, canSwap, nameStep, upNow, took, dawn } from './gems.js';
import { REALMS } from './realms.js';
import { Desk, headOf, others } from './market.js';
import { el, css, num, pic, button, stepper } from './ui.js';

css('gemshop-css', `.gemi{display:inline-flex;align-items:center;gap:6px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}.gemi::before{content:"";flex:none;width:1.3em;height:1.3em;margin-right:-2px;background:url(./assets/crystal.png) center/contain no-repeat}
.gemLand{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:baseline}.gemLand b{font-weight:600}.gemLand small{grid-column:1/3;font-size:14px;line-height:1.5}.gemLand .bar{grid-column:1/3;margin:4px 0 3px}.gemLand .bar i{background:linear-gradient(90deg,#6cc8f0,#8fe6c8)!important}.gemLand.full{border-color:#8fe6c8!important}
.gemNames{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}.gemNames span{padding:2px 11px;border:1.5px solid color-mix(in srgb,var(--nc) 55%,transparent);border-radius:15px;font-size:14px;opacity:.62}.gemNames .on{background:color-mix(in srgb,var(--nc) 24%,transparent);font-weight:600;opacity:1}`);
/** how many crystals, with one beside it */
export const gemi = (n, cls = '') => { const e = el('span', 'gemi ' + cls, num(n)); e.setAttribute('aria-label', `${num(n)} คริสตัล`); return e; };
const nameOfLand = id => id === 'home' ? 'แดนผาสายน้ำ' : REALMS[id].name, p = (t, c = '') => el('p', c, t), span = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m} นาที` : `${Math.floor(m / 60)} ชั่วโมง`; };

export class GemShop {
  constructor(h) { this.h = h; this.at = 0; this.n = 1; this.t = 0; const w = this.w = new Desk('gemshop', 'แลกคริสตัล', { tabs: [['swap', 'แลกของ'], ['album', 'สมุดสะสม']], list: b => this.list(b), side: (m, a) => this.side(m, a) }); for (const b of w.nav.children) { const go = b.onclick; b.onclick = () => { this.n = 1; this.note = ''; go(); }; } }
  get safe() { return this.w.shown; }
  get grab() { return this.w.shown; }
  press(a) { others(a); }
  leave() { this.w.close(); }
  use() { const h = this.h, P = h.P, f = h.T && h.land.id === 'home' && h.land.folk.list.find(f => f.name === LADY), d = f ? Math.hypot(f.x - P.x, f.z - P.z) : 9; return d < 3.4 ? { d, label: 'แลกคริสตัล', sub: num(h.T.gem?.n || 0), css: '#8fe0ff', go: () => this.open() } : null; }
  open(tab = 'swap') { const h = this.h; if (!h.T || !h.playing || h.busy) return; h.alone('gemshop'); this.n = 1; this.note = ''; this.w.begin(tab); }
  synced(C) { if (C.has('gem')) this.h.gemsAnew(); if (this.w.shown && (C.has('gem') || C.has('bag'))) this.w.fill(); }
  /** they come and go: looked at every two seconds. A page without a server begins the book itself */
  update(g, dt) { if ((this.t -= dt) > 0) return; this.t = 2; const h = this.h, m = Math.floor(h.world.now() / 30000); if (h.busy) return; if (m !== this.m) { this.m = m; if (this.w.shown && this.w.tab === 'album') this.w.fill(); /* how long they stay */ } if (h.T && !h.led && h.playing && dawn(h.T, h.world.g)) { h.outfit(); h.badge(); if (this.w.shown) this.w.fill(); } h.gemsAnew(); }
  list(b) {
    const T = this.h.T; if (!T) return; const G = T.gem, box = el('div', 'list'); this.w.money.replaceChildren(gemi(G?.n || 0));
    if (this.w.tab === 'swap') { b.append(p('คริสตัลสุ่มเกิดทั้งวันทุกแดน อยู่จุดละ 1 ชั่วโมงแล้วย้ายที่', 'dim')); box.style.marginTop = '9px'; WARES.forEach(([id, n, cost], i) => { const r = el('button', 'marketRow' + (i === this.at ? ' sel' : '')), t = el('span'); r.type = 'button'; r.dataset.k = i; t.append(el('b', '', label(id) + (n > 1 ? ` x${n}` : '')), el('small', '', T.bag[id] ? `มีอยู่ ${num(T.bag[id])}` : ITEMS[id].lure ? 'ของล่อมอนสเตอร์' : 'ยังไม่มี')); const c = gemi(cost); if (cost > (G?.n || 0)) c.style.opacity = .5; r.append(pic(id), t, c); r.onclick = e => { if (this.at !== i) { this.at = i; this.n = 1; this.note = ''; } this.w.pick(i, e); }; box.append(r); }); }
    else { const done = G?.done.length || 0, names = el('div', 'gemNames'); b.append(p(`เก็บให้ครบทุกจุดที่คริสตัลเคยเกิดของแดนไหน สะสมข้ามวันได้ จะได้แต้มสเตตัส ${FULL_POINTS} แต้มถาวรและคริสตัล ${FULL_GIFT} เม็ด แดนละครั้ง`)); NAMES.forEach(([n, name, c], i) => { const e = el('span', nameStep(done) > i ? 'on' : '', `ครบ ${n} แดน “${name}”`); e.style.setProperty('--nc', c); names.append(e); }); b.append(names);
      const now = this.h.world.now(); for (const id of GEM_LANDS) { const all = gemsOf(id).length, a = G?.all[id]?.length || 0, U = upNow(id, now), L = U.filter(q => !T.gem || !took(T, id, q)), full = a === all, r = el('div', 'card gemLand' + (full ? ' full' : '')), bar = el('div', 'bar'), i = el('i'); i.style.width = a / all * 100 + '%'; bar.append(i); r.append(el('b', '', nameOfLand(id)), el('span', full ? 'good' : '', full ? 'ครบแล้ว' : `${a} / ${all} จุด`), bar, el('small', L.length ? 'good' : 'dim', L.length ? `ตอนนี้มีให้เก็บ ${L.length} เม็ด เม็ดแรกย้ายที่ในอีก ${span(Math.min(...L.map(q => q.z)) - now)}` : 'ตอนนี้ยังไม่มี รอเม็ดใหม่สักพัก')); box.append(r); } }
    b.append(box); }
  side(m, a) {
    if (this.w.tab !== 'swap' || !this.h.T) return; const T = this.h.T, q = WARES[this.at], [id, n, cost] = q, max = canSwap(T, q); this.n = Math.min(this.n, Math.max(1, max)); m.append(headOf(id, words(id, T)));
    if (this.note) m.append(p(this.note, 'good')); const row = el('div', 'marketSum'), left = el('span'), sum = gemi(cost * this.n), go = button(max ? 'แลกเลย' : 'คริสตัลไม่พอ', () => { const k = this.n, r = this.h.act('trade', this.at, k); if (!r) return; this.h.hud.count(); this.h.sound.chest(); this.note = r.sent ? 'กระเป๋าเต็ม ส่งเข้าคลังให้แล้ว' : `ได้${label(id)} ${num(n * k)} ชิ้น`; this.n = 1; this.w.fill(); }, 'main', !max); go.dataset.f = 'go';
    left.append('ใช้ ', sum); const st = stepper(() => this.n, v => { this.n = v; sum.textContent = num(cost * v); }, () => Math.min(99, Math.max(1, max)), 1, `gems ${this.at}`), acts = el('div', 'acts'); acts.append(go); row.append(left, st, acts); a.append(row); }
}
