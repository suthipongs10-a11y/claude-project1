// The bag of a traveller. A click on a thing opens its card (card.js): a small picture, what it gives, its bonus attributes, what would
// change, and the buttons to put it on, eat it or have it refined; a double click puts it on at once. The figure beside the list (and
// the one in the world) changes with it. What you do not own yet can be tried on: it is seen, but gives nothing. What another class
// or a higher level needs says so. The colour of a tile is its grade.
import { ITEMS, SLOT, IDS, quote, stuffOf, look, mine, why, whose, item, base, plus, label, order, graded, GRADES, grade, join, sheet } from './items.js';
import { title } from './jobs.js';
import { attrPoints } from './attr.js';
import { paint, ready } from './look.js';
import { itemCard } from './card.js';
import { $, el, tile, coins, num, button } from './ui.js';

const SHOW = { knight: 'slashC', mage: 'castC', archer: 'shoot', priest: 'castC', assassin: 'stabC', merchant: 'slashC', novice: 'kick' };
/** what is not worn, in heaps: [heading, which things] */
const HEAPS = [['อาหารและของกิน', I => I.dish || I.eat], ['ของล่อมอนสเตอร์ ใช้จับคู่หู', I => I.lure], ['อุปกรณ์คู่หู', I => I.pslot], ['วัสดุและวัตถุดิบ', I => I.stuff || I.part || I.raw]], WEAR = ['arm', 'hat', 'mask', 'mouth'];
export class Bag {
  /** o: { T() the traveller, F the fighter, P, touch(), smith() is the smith near, act(what, key) does it and returns true when something changed } */
  constructor(o) { this.o = o; this.d = $('bag'); this.sel = this.peek = null; this.t = 0; this.move = null; this.all = false; this.c = this.d.querySelector('canvas'); this.g = this.c.getContext('2d'); this.box = $('bCard'); this.last = ['', 0];
    this.d.querySelector('.off').onclick = () => this.d.close(); this.d.onclick = e => { if (e.target === this.d) this.d.close(); }; this.d.addEventListener('close', () => this.hide()); $('bSt').onclick = () => o.act('status');
    this.d.addEventListener('cancel', e => { if (this.sel) { e.preventDefault(); const k = this.sel; this.hide(); this.fill(); this.find(k)?.focus({ preventScroll: true }); } }); /* Esc puts the card away first */ }
  get open() { return this.d.open; }
  toggle() { if (this.d.open) return this.d.close(); this.all = false; this.hide(); this.d.showModal(); $('bAll').scrollTop = 0; this.fill(); }
  find(key) { return key && this.d.querySelector(`#bAll [data-k="${CSS.escape(key)}"]`); }
  hide() { this.sel = this.peek = null; this.said = ''; this.box.hidden = true; }
  /** the card of a key; what was tapped twice in a row is put on (or taken off) */
  tap(key, e) { const now = performance.now(), twice = this.last[0] === key && now - this.last[1] < 380; this.last = twice ? ['', 0] : [key, now]; const T = this.o.T(), I = item(key); if (twice && I.slot && T.bag[key]) return this.wear(key); const fresh = this.sel !== key; this.sel = key; this.peek = null; if (fresh) { this.said = ''; this.born = now; this.box.scrollTop = 0; } this.fill(); if (e && !e.detail) this.box.querySelector('.acts button:not(:disabled)')?.focus(); }
  wear(key) { const T = this.o.T(), I = item(key); if ((T[I.slot] === key || !why(T, key, this.o.F.level)) && this.o.act('wear', key)) this.swing(I); this.sel = key; this.peek = null; this.fill(); }
  swing(I) { const j = this.o.T().job || 'novice'; this.move = I.slot === 'arm' ? [SHOW[j], 0] : ['land', 0]; }
  try(key, p = 0) { this.o.act('try', base(key), p); this.swing(item(key)); this.fill(); }
  fill() {
    const T = this.o.T(), F = this.o.F, lv = F.level, all = $('bAll'), y = all.scrollTop, focus = document.activeElement?.dataset?.k, S = sheet(T, lv), n0 = attrPoints(T, lv); $('bGold').replaceChildren(coins(T.gold)); $('bName').textContent = T.name; $('bStat').replaceChildren(...[[title(T), `เลเวล ${lv}`], ...S.slice(0, 5).map(r => [r.name.replace(' สูงสุด', ''), r.text])].map(([k, v]) => { const e = el('span', '', k + ' '); e.append(el('b', '', v)); return e; })); $('bSt').querySelector('b').textContent = n0 || '';
    if (this.sel && !T.bag[this.sel]) { if (!item(this.sel)?.slot) this.hide(); else if (plus(this.sel) + grade(this.sel)) this.sel = base(this.sel); }
    const keys = Object.keys(T.bag).sort(order), out = [], own = new Set(keys.map(base)), box = (name, small, tiles, cls = '') => { const h = el('h3', '', name); if (small) h.append(el('small', '', small)); const d = el('div', 'tiles ' + cls); d.append(...tiles); out.push(h, d); };
    const one = key => { const I = item(key), n = T.bag[key] || 0, my = !I.slot || mine(T, base(key)), on = !!I.slot && T[I.slot] === key, no = I.slot ? why(T, key, lv) : ''; const b = tile(key, { n, all: !graded(base(key)), dim: !n, note: !I.slot ? '' : !my ? whose(I.cls) : lv < I.lv ? `Lv ${I.lv}` : I.adv && !T.adv ? 'ขั้นสูง' : '', on: I.slot ? on : undefined, click: e => this.tap(key, e) }); b.classList.toggle('other', !my); b.classList.toggle('sel', key === this.sel); const g = n && graded(base(key)) ? ` ${GRADES[grade(key)].name}` : ''; b.setAttribute('aria-label', `${label(key)}${g} ${I.slot ? (on ? 'ใส่อยู่' : no || (n ? 'มีแล้ว' : 'ยังไม่มี')) : n + ' ชิ้น'}`); return b; };
    // what is worn, beside the figure: one place for each kind
    $('bOn').replaceChildren(...WEAR.map(s => { const k = T[s], b = k ? tile(k, { click: e => this.tap(k, e) }) : button('', () => { }, 'tile none'); if (!k) { b.append(el('i', 'gap'), el('span', '', 'ว่าง')); b.disabled = true; } b.prepend(el('small', '', SLOT[s])); b.classList.toggle('sel', !!k && k === this.sel); b.setAttribute('aria-label', `${SLOT[s]} ${k ? `${label(k)} ใส่อยู่` : 'ยังไม่ได้ใส่'}`); return b; }));
    for (const q of WEAR) { const have = keys.filter(k => item(k).slot === q).sort((a, b) => mine(T, base(b)) - mine(T, base(a)) || order(a, b)), none = IDS.filter(i => ITEMS[i].slot === q && !own.has(i) && (this.all || mine(T, i))); box(SLOT[q], '', [...have, ...none].map(one)); }
    const more = button(this.all ? 'ซ่อนของอาชีพอื่น' : 'ดูของอาชีพอื่น', () => { this.all = !this.all; this.fill(); }); more.id = 'bMore'; out.push(more);
    for (const [name, is] of HEAPS) { const have = keys.filter(k => is(item(k)) && !item(k).slot); if (have.length) box(name, '', have.map(one), 'small'); }
    out.unshift(el('p', 'tip', this.o.touch() ? 'แตะของเพื่อดูคุณสมบัติ แตะสองครั้งเพื่อใส่เลย' : 'คลิกของเพื่อดูคุณสมบัติ ดับเบิลคลิกเพื่อใส่เลย')); all.replaceChildren(...out); all.scrollTop = y; if (focus) this.find(focus)?.focus({ preventScroll: true }); this.card(T, lv); }
  card(T, lv) {
    const own = this.sel, box = this.box; this.d.classList.toggle('with', !!own); if (!own) { box.hidden = true; return; } const id = base(own), I = ITEMS[id], n = T.bag[own] || 0, p = plus(own), peek = this.peek, key = peek === null ? own : join(id, peek, p), S = T.show, no = I.slot ? why(T, own, lv) : '', fits = (!I.slot || mine(T, id)) && !(I.adv && !T.adv) /* another class holds its weapon in other hands */, seen = S && S[I.slot] === id;
    const y = box.scrollTop, acts = el('div', 'acts'), btn = (t, fn, cls, off) => { const b = button(t, () => { if (performance.now() - this.born > 260) fn(); /* the second tap of a finger must not land on what has just come up under it */ }, cls, off); acts.append(b); return b; }, out = itemCard(T, key, lv, { n: peek === null || key === own ? n : 0, peek: g => { this.peek = g === grade(own) ? null : g; this.fill(); } }), off = button('', () => { this.hide(); this.fill(); }, 'x'); off.setAttribute('aria-label', 'ปิดการ์ด'); out.append(off);
    if (this.said) { out.querySelector('.cd-top').after(el('p', 'cd-need no', this.said)); this.said = ''; }
    if (key !== own) btn('กลับไปดูชิ้นเดิม', () => { this.peek = null; this.fill(); }, 'main');
    else { if (I.slot && n) btn(T[I.slot] === own ? 'ถอดออก' : 'สวมใส่', () => this.wear(own), 'main', !!no && T[I.slot] !== own); if (I.slot && fits && T[I.slot] !== own && (!n || no) && !seen) btn(I.slot === 'arm' ? 'ลองถือดู' : 'ลองสวมดู', () => this.try(own));
      if (I.eat || I.dish) btn(I.dish ? 'กิน' : 'ใช้', () => { const r = this.o.act('eat', id); this.said = typeof r === 'string' ? r : ''; this.fill(); }, 'main', !n); if (I.pslot || I.lure) btn('เปิดหน้าต่างคู่หู', () => this.o.act('pets', own)); }
    if (I.slot === 'arm' && fits && key === own) { const g = el('div', 'glow'); g.append(el('span', '', 'ลองดูแสงตีบวก')); for (const p of [0, 4, 7, 10]) { const b = button('+' + p, () => this.try(own, p)); b.setAttribute('aria-pressed', !!seen && S.plus === p); g.append(b); } out.append(g);
      const q = n && quote(T, own); if (n) { const near = this.o.smith(), w = el('p', 'dim'); w.textContent = q ? `ตีบวก +${p} เป็น +${p + 1} ใช้วัสดุ ${q.cost} ชิ้น (มี ${stuffOf(T)})${q.gold ? ` และ ${num(q.gold)} เหรียญ` : ''} โอกาสสำเร็จ ${Math.round(q.luck * 100)}% พลาดแล้วไม่แตก` : 'ตีบวกเต็มแล้ว'; out.append(w); if (q && near) btn('ตีบวก', () => { const r = this.o.act('forge', own); if (r) { this.sel = r.key; this.swing(I); this.said = r.ok ? '' : 'ตีบวกพลาด แต่อาวุธไม่เป็นไร ครั้งหน้าโอกาสสูงขึ้น'; } this.fill(); }, 'main', stuffOf(T) < q.cost || T.gold < q.gold); else if (q) w.textContent += ' ตีได้ที่ช่างตีเหล็กในเมืองธารศิลา'; } }
    if (S) { out.append(el('p', 'trying', 'กำลังลองใส่ดู เห็นบนตัวละครได้เลย แต่ไม่เพิ่มพลัง')); btn('เลิกลอง', () => { this.o.act('try', null); this.fill(); }); } if (acts.childNodes.length) out.append(acts); const at = box.contains(document.activeElement) ? document.activeElement.textContent : null; box.replaceChildren(out); box.hidden = false; box.scrollTop = y; if (at) [...box.querySelectorAll('button')].find(b => b.textContent === at && !b.disabled)?.focus({ preventScroll: true }); }
  /** the figure: turns slowly, and swings what it was just given */
  tick(dt) { if (!this.d.open) return; this.t += dt; const g = this.g, c = this.c, q = look(this.o.T()); let a = 'idle', f = Math.floor(this.t * 9), d = 0; if (this.move) { const n = this.move[0] === 'land' ? 6 : 10; this.move[1] += dt * 17; a = this.move[0]; f = Math.min(n - 1, Math.floor(this.move[1])); d = a === 'land' ? 0 : 1; if (this.move[1] > n + 5) this.move = null; } g.clearRect(0, 0, c.width, c.height); if (!paint(g, q, a, f, d, 3, c.width / 2, c.height - 18)) ready(q).catch(() => { }); }
}
