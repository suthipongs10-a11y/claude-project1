// The window of what a traveller has learned, with two leaves. Attributes: the six of them, what each is worth, and what they come to
// in a fight. Skills: what can be learned at this stage and what the next rank brings. It opens by itself when a level brings points,
// and the game goes on beside it.
import { ATTR, ATTRS, A_LEVEL, CAP, mainOf, cost, attrPoints, attrSpent, canRaise } from './attr.js';
import { sheet, total, attrWords } from './items.js';
import { keep } from './util.js';
import { ACTIVE, FIRST, SECOND, tree, title, nameOf, rank, points, bar, numbers, steps, ready } from './jobs.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const KEY = { s1: '1', s2: '2', s3: '3', ult: '4' }, svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, PASSIVE = { p1: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', p2: '<path d="M12 3l7.5 2.8v5.5c0 4.7-3.2 7.7-7.5 9.5-4.3-1.8-7.5-4.8-7.5-9.5V5.8z"/>', a1: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>', a2: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  m1: '<path d="M12 21V9M7.5 13.5L12 9l4.5 4.5M7.5 8.5L12 4l4.5 4.5M4 20.5h5M15 20.5h5"/>', m2: '<path d="M7 4h10l4 5.5L12 21 3 9.5zM3 9.5h18M9 9.5L12 21l3-11.5L12 4z"/>', m3: '<path d="M12 3c3.5 4.5 6 7.300 6 11a6 6 0 0 1-12 0c0-3.700 2.5-6.5 6-11zM9 14.5a3 3 0 0 0 3 3"/>', m4: '<path d="M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5L2.5 12l7.5-2zM18.5 3v4M16.5 5h4M5.5 17v4M3.5 19h4"/>' };
export class Skills {
  /** o: { T() the traveller, F the fighter, touch(), icons() the pictures of the actives, act(what, name): 'raise' | 'share' | 'reset' (attributes),
   *  'learn' | 'spread' | 'forget' (skills) | 'job', back() gives the keys back to the game } */
  constructor(o) { this.o = o; this.d = $('skill'); this.sure = 0; this.tab = 'sk'; const box = $('sAuto'); try { this.self = localStorage.getItem('hd2d-skill') !== '0'; } catch { this.self = true; } box.checked = this.self; box.onchange = () => { this.self = box.checked; try { localStorage.setItem('hd2d-skill', this.self ? '1' : '0'); } catch { /* private window */ } o.back(); };
    this.d.querySelector('.off').onclick = () => this.close(); addEventListener('keydown', e => { if (e.key === 'Escape' && this.open && !document.querySelector('dialog[open]')) this.close(); });
    for (const b of $('sTabs').children) b.onclick = e => { this.turn(b.dataset.t); if (e.detail) o.back(); };
    // a finger or a mouse button that stays down on + goes on adding; it works on the name, because the button itself is drawn anew every time
    const stop = () => { clearTimeout(this.run); this.run = 0; }; for (const q of ['pointerup', 'pointercancel', 'blur']) addEventListener(q, stop); this.stop = stop; }
  get open() { return this.d.classList.contains('on'); }
  close() { this.stop(); this.d.classList.remove('on'); this.sure = 0; this.o.back(); }
  /** opens at a leaf; the same leaf again closes it */
  toggle(tab = 'sk') { if (this.open && this.tab === tab) return this.close(); this.show(tab); }
  show(tab) { this.d.classList.add('on'); this.turn(tab || this.tab); }
  turn(tab) { this.stop(); this.tab = tab; this.sure = 0; $('sBody').scrollTop = 0; this.fill(); }
  /** a level more: shows itself where there is room for it, at the leaf that has something to give */
  /* a window over the world keeps it closed: the numbers on the buttons tell it as well */ grown() { const T = this.o.T(), lv = this.o.F.level, n = { sk: points(T, lv) > 0, st: canRaise(T, lv) }; if (this.self && this.o.F.P.hearts > 0 && !this.o.touch() && (n.sk || n.st) && (this.open || !document.querySelector('dialog[open]'))) { if (this.open) this.fill(); else this.show(n[this.tab] ? this.tab : n.sk ? 'sk' : 'st'); } else if (this.open) this.fill(); }
  hold(k, wait) { this.stop(); this.run = setTimeout(() => { if (this.open && this.tab === 'st' && this.o.act('raise', k)) { this.held = true; this.fill(); this.hold(k, 85); } }, wait); }
  /** one press; a mouse gives the keys back to the game at once, a keyboard stays where it is */
  press(e, what, n) { if ((what === 'forget' || what === 'reset') && !this.sure) { this.sure = 1; this.fill(); return; } this.sure = 0; this.o.act(what, n); this.fill(); if (e.detail) this.o.back(); else if (n) this.d.querySelector(`[data-n=${n}] button:not(:disabled)`)?.focus(); }
  fill() {
    const T = this.o.T(), F = this.o.F; if (!T) return; const lv = F.level, left = points(T, lv), more = attrPoints(T, lv), st = this.tab === 'st'; $('sName').replaceChildren(title(T), el('small', '', `เลเวล ${lv}${F.lv > lv ? ` (ยืมเลเวล ${F.lv})` : ''}`)); for (const b of $('sTabs').children) { b.setAttribute('aria-pressed', b.dataset.t === this.tab); b.lastChild.textContent = (b.dataset.t === 'st' ? more : left) || ''; }
    $('sNext').hidden = st; if (st) return this.attrs(T, lv, more); this.skills(T, F, lv, left); }
  btn(t, what, cls, off) { const b = el('button', cls, t); b.type = 'button'; b.disabled = !!off; b.onclick = e => this.press(e, what); return b; }
  /** the six attributes and what they come to */
  attrs(T, lv, left) {
    const sum = total(T), main = mainOf(T), box = $('sList'), was = document.activeElement?.closest?.('.at')?.dataset.k;
    const rows = ATTR.map(k => { const A = ATTRS[k], v = T.st[k], c = cost(v), row = el('div', 'at'), name = el('b', '', A.name), n = el('span', '', String(v)), n1 = sum[k] - 1, b = el('button', '', v >= CAP ? 'สูงสุด' : '+1'); row.dataset.k = k; row.style.setProperty('--ac', A.css); if (k === main) name.append(el('small', '', 'หลัก'));
      const say = el('p', '', `${n1 ? '' : 'แต้มละ '}${attrWords(T.job, k, n1 || 1).map(q => q.join(' ')).join('  ')}`); if (sum[k] > v) n.append(el('em', '', '+' + (sum[k] - v))); n.title = sum[k] > v ? `${v} จากแต้ม และ ${sum[k] - v} จากอุปกรณ์` : '';
      b.type = 'button'; b.disabled = v >= CAP || c > left; b.setAttribute('aria-label', `เพิ่ม ${A.tag} ใช้ ${c} แต้ม`); if (v < CAP) b.append(el('small', '', `${c} แต้ม`));
      b.onpointerdown = e => { this.held = false; this.finger = e.pointerType !== 'mouse'; if (e.button) return; if (this.finger) this.hold(k, 420); /* it may be the start of a scroll */ else { e.preventDefault(); this.sure = 0; if (this.o.act('raise', k)) { this.fill(); this.hold(k, 380); } } };
      b.onclick = e => { if (e.detail && !this.finger) return; this.stop(); if (this.held) { this.held = false; return; } this.sure = 0; if (this.o.act('raise', k)) this.fill(); };
      b.onpointerenter = e => { if (e.pointerType === 'mouse') this.values(T, lv, k); }; b.onpointerleave = () => this.values(T, lv); b.onfocus = () => { if (b.matches(':focus-visible')) this.values(T, lv, k); }; b.onblur = () => this.values(T, lv); row.append(el('i', '', A.tag), name, n, b, say); return row; });
    const note = el('p', '', left ? `มี ${left} แต้ม ได้เพิ่ม ${A_LEVEL} แต้มทุกเลเวล ยิ่งค่าสูงยิ่งใช้แต้มมาก` : `ได้ ${A_LEVEL} แต้มทุกเลเวล ของระดับดีขึ้นไปช่วยเพิ่มค่าได้อีก`); note.id = 'aNote'; const vals = el('div'); vals.id = 'aSheet'; box.replaceChildren(...rows, vals, note); const over = box.querySelector('.at button:hover:not(:disabled)'); this.values(T, lv, over?.closest('.at').dataset.k); if (was) box.querySelector(`[data-k=${was}] button:not(:disabled)`)?.focus({ preventScroll: true });
    $('sActs').replaceChildren(this.btn('จัดแต้มให้', 'share', left ? 'main' : '', !canRaise(T, lv)), this.btn(this.sure ? 'กดอีกครั้งเพื่อคืนแต้ม' : 'คืนแต้มทั้งหมด', 'reset', this.sure ? 'sure' : '', !attrSpent(T))); }
  /** what it comes to in a fight; with an attribute, what one more of it would change */
  values(T, lv, k) { const box = $('aSheet'); if (!box) return; lv = this.o.F.lv; /* a borrowed level counts in a fight */ const L = sheet(T, lv), N = k && T.st[k] < CAP ? sheet({ ...T, st: { ...T.st, [k]: T.st[k] + 1 } }, lv, true) : null; box.replaceChildren(...L.map(r => { const m = N?.find(q => q.k === r.k), up = m && m.text !== r.text, e = el('div', up ? 'up' : ''); e.append(el('span', '', r.name), el('b', '', up ? m.text : r.text)); return e; })); }
  skills(T, F, lv, left) {
    const S = tree(T), I = this.o.icons(), K = F.cls.skills, G = F.gear || {}, cut = (1 - (G.cdr || 0)) * (1 - (G.haste || 0)), heal = G.heal || 0;
    const rows = Object.keys(S).filter(n => n[0] !== 'm' || lv >= SECOND /* the last four are far away before that */).map(n => { const s = S[n], r = rank(T, n), no = bar(T, n, lv), row = el('div', 'sk' + (r ? '' : ' none') + (s.passive ? ' pas' : '')), pic = el('i'); row.dataset.n = n; pic.innerHTML = svg(I[n] || PASSIVE[n]); if (KEY[n] && !this.o.touch()) pic.append(el('kbd', '', KEY[n]));
      const mid = el('div'), head = el('b', '', nameOf(T, n)); head.append(el('small', '', r ? `ระดับ ${r}/${s.max}` : s.passive ? 'ติดตัว ยังไม่ได้เรียน' : 'ยังไม่ได้เรียน')); mid.append(head, el('span', '', keep(s.say))); const now = keep(numbers(T, n, r, K[n], cut, heal)), next = r < s.max ? keep(numbers(T, n, r + 1, K[n], cut, heal)) : ''; if (now) mid.append(el('em', '', now)); if (next && !s.adv || next && T.adv) mid.append(el('em', 'next', (now ? 'ระดับถัดไป ' : 'เรียนแล้วได้ ') + next)); if (T.adv && s.plus) mid.append(el('em', 'plus', 'ขั้นสูง ' + keep(s.plus)));
      const b = el('button', '', no && no !== 'แต้มไม่พอ' ? no : '+1'); b.type = 'button'; b.disabled = !!no; b.setAttribute('aria-label', no ? `${nameOf(T, n)} ${no}` : `อัพ ${nameOf(T, n)}`); b.classList.toggle('why', !!no && no !== 'แต้มไม่พอ'); b.onclick = e => this.press(e, 'learn', n); row.append(pic, mid, b); return row; });
    $('sList').replaceChildren(...rows); const act = $('sActs'), btn = (...q) => this.btn(...q);
    act.replaceChildren(btn('จัดแต้มให้', 'spread', left ? 'main' : '', !left), btn(this.sure ? 'กดอีกครั้งเพื่อคืนแต้ม' : 'คืนแต้มทั้งหมด', 'forget', this.sure ? 'sure' : '', !Object.keys(T.sk).length || (T.job && Object.values(T.sk).reduce((a, b) => a + b, 0) < 2)));
    const go = $('sNext'); go.replaceChildren(); if (!T.job) { go.append(el('p', '', lv < FIRST ? `เลเวล ${FIRST} เลือกเปลี่ยนอาชีพได้ 1 ใน 6 สาย (ตอนนี้เลเวล ${lv})` : 'เลเวลถึงแล้ว เลือกอาชีพได้เลย สกิลมือใหม่จะเปลี่ยนเป็นสกิลอาชีพ')); if (lv >= FIRST) go.append(btn('เลือกอาชีพ', 'job', 'main')); }
    else if (!T.adv) { const L = steps(T, lv), ok = ready(T, lv); go.append(el('p', '', ok ? 'เงื่อนไขครบแล้ว เลื่อนขั้นได้เลย' : `เลเวล ${SECOND} เลื่อนเป็นอาชีพขั้นสูงได้ เมื่อครบทุกข้อ`)); const ul = el('ul'); for (const s of L) ul.append(el('li', s.ok ? 'ok' : '', s.of > 5 ? `${s.say} (${s.now}/${s.of})` : `${s.say} (${s.now})`)); go.append(ul); if (ok) go.append(btn('เลื่อนขั้น', 'job', 'main')); } }
}
/** which of the four can be used at all */
export const known = f => ACTIVE.filter(n => f.rank(n) > 0);
