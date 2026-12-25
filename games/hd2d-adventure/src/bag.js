// The bag of a traveller: tap a hat or a weapon and it is on, tap again and it is off, and the figure beside it (and the one in
// the world) changes at once. What you do not own yet can be tried on: it is seen, but gives nothing. The smith's work is here too.
import { ITEMS, HATS, ARMS, IDS, icon, words, stats, quote, stuffOf, look } from './items.js';
import { paint, ready } from './look.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export class Bag {
  /** o: { T() the traveller, F the fighter, P, smith() is the smith near, act(what, id) does it and returns true when something changed } */
  constructor(o) { this.o = o; this.d = $('bag'); this.sel = null; this.t = 0; this.move = null; this.c = this.d.querySelector('canvas'); this.g = this.c.getContext('2d');
    for (const [box, ids] of [['bHat', HATS], ['bArm', ARMS], ['bStuff', IDS.filter(i => !ITEMS[i].slot)]]) for (const id of ids) { const b = el('button', 'tile'), i = el('i', 'ic'), n = el('b'); i.style.setProperty('--i', icon(id)); b.dataset.i = id; b.append(i, n, el('span', '', ITEMS[id].name)); b.type = 'button'; b.onclick = () => this.tap(id); $(box).append(b); }
    this.d.querySelector('.off').onclick = () => this.d.close(); this.d.onclick = e => { if (e.target === this.d) this.d.close(); }; }
  get open() { return this.d.open; }
  toggle() { if (this.d.open) return this.d.close(); const T = this.o.T(); this.sel = this.sel && (T.bag[this.sel] || ITEMS[this.sel].slot) ? this.sel : T.arm || T.hat || Object.keys(T.bag)[0] || 'straw'; this.d.showModal(); this.fill(); }
  tap(id) { const T = this.o.T(), I = ITEMS[id]; this.sel = id; if (I.slot && T.bag[id]) { if (this.o.act('wear', id)) this.swing(I); } this.fill(); }
  swing(I) { this.move = I.slot === 'arm' ? ['slashC', 0] : ['land', 0]; }
  try(id, plus = 0) { this.o.act('try', id, plus); this.swing(ITEMS[id]); this.fill(); }
  fill() { const T = this.o.T(), F = this.o.F, s = stats(T), S = T.show; $('bName').textContent = T.name; $('bStat').replaceChildren(...[['เลเวล', F.level], ['พลังโจมตี', Math.round(F.atk)], ['หัวใจ', 5 + s.hearts], ['SP', F.spMax]].map(([k, v]) => { const e = el('span', '', k + ' '); e.append(el('b', '', v)); return e; }));
    for (const b of this.d.querySelectorAll('.tile')) { const id = b.dataset.i, n = T.bag[id] || 0, I = ITEMS[id], on = T[I.slot] === id; b.classList.toggle('none', !n); b.classList.toggle('sel', id === this.sel); if (I.slot) b.setAttribute('aria-pressed', on); b.querySelector('b').textContent = I.slot ? (n && T.plus[id] ? '+' + T.plus[id] : '') : n || ''; b.setAttribute('aria-label', `${I.name} ${I.slot ? (on ? 'ใส่อยู่' : n ? 'มีแล้ว' : 'ยังไม่มี') : n + ' ชิ้น'}`); }
    const id = this.sel, I = ITEMS[id], n = T.bag[id] || 0, box = $('bInfo'), plus = T.plus[id] || 0, act = el('div', 'acts'), btn = (t, fn, cls = '', off) => { const b = el('button', cls, t); b.type = 'button'; b.onclick = fn; b.disabled = !!off; act.append(b); return b; };
    const out = [el('h3', '', I.name + (plus ? ` +${plus}` : '')), el('p', '', words(id, plus))]; if (!n) out.push(el('p', 'from', `ยังไม่มี ได้จาก${I.from}`)); const seen = S && S[I.slot] === id;
    if (I.slot && n) btn(T[I.slot] === id ? 'ถอดออก' : 'สวมใส่', () => this.tap(id), 'main'); if (I.slot && !n && !seen) btn(I.slot === 'arm' ? 'ลองถือดู' : 'ลองสวมดู', () => this.try(id)); if (I.eat) btn('ใช้', () => { this.o.act('eat', id); this.fill(); }, 'main', !n);
    if (I.slot === 'arm') { const row = el('div', 'glow'); row.append(el('span', '', 'ลองดูแสงตีบวก')); for (const p of [0, 4, 7, 10]) { const b = el('button', '', '+' + p); b.type = 'button'; b.setAttribute('aria-pressed', !!seen && S.plus === p); b.onclick = () => this.try(id, p); row.append(b); } out.push(row);
      const q = n && quote(T, id); if (n) { const near = this.o.smith(), w = el('p', 'forge'); w.textContent = q ? `ตีบวก +${plus} เป็น +${plus + 1} ใช้วัสดุ ${q.cost} ชิ้น (มี ${stuffOf(T)}) โอกาสสำเร็จ ${Math.round(q.luck * 100)}% พลาดแล้วไม่แตก` : 'ตีบวกเต็มแล้ว'; out.push(w); if (q && near) btn('ตีบวก', () => { const r = this.o.act('forge', id); if (r !== null) this.swing(I); this.fill(); }, 'main', stuffOf(T) < q.cost); else if (q) w.textContent += ' ตีได้ที่ช่างตีเหล็กในเมืองธารศิลา'; } }
    if (S) { out.push(el('p', 'trying', 'กำลังลองใส่ดู เห็นบนตัวละครได้เลย แต่ไม่เพิ่มพลัง')); btn('เลิกลอง', () => { this.o.act('try', null); this.fill(); }); } box.replaceChildren(...out, act); }
  /** the figure: turns slowly, and swings what it was just given */
  tick(dt) { if (!this.d.open) return; this.t += dt; const g = this.g, c = this.c, q = look(this.o.T()); let a = 'idle', f = Math.floor(this.t * 9), d = 0; if (this.move) { const n = this.move[0] === 'slashC' ? 10 : 6; this.move[1] += dt * 17; a = this.move[0]; f = Math.min(n - 1, Math.floor(this.move[1])); d = a === 'slashC' ? 1 : 0; if (this.move[1] > n + 5) this.move = null; } g.clearRect(0, 0, c.width, c.height); if (!paint(g, q, a, f, d, 3, c.width / 2, c.height - 18)) ready(q).catch(() => { }); }
}
