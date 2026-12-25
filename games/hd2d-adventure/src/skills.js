// The skill window: what can be learned at this stage, what the next rank brings, and the points to pay with. It opens by itself
// when a level brings a point, and the game goes on beside it.
import { ACTIVE, FIRST, SECOND, tree, title, nameOf, rank, points, bar, numbers, steps, ready } from './jobs.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const KEY = { s1: '1', s2: '2', s3: '3', ult: '4' }, svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, PASSIVE = { p1: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', p2: '<path d="M12 3l7.5 2.8v5.5c0 4.7-3.2 7.7-7.5 9.5-4.3-1.8-7.5-4.8-7.5-9.5V5.8z"/>', a1: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>', a2: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>' };
export class Skills {
  /** o: { T() the traveller, F the fighter, touch(), icons() the pictures of the actives, act(what, skill): 'learn' | 'spread' | 'forget' | 'job', back() gives the keys back to the game } */
  constructor(o) { this.o = o; this.d = $('skill'); this.sure = 0; const box = $('sAuto'); try { this.self = localStorage.getItem('hd2d-skill') !== '0'; } catch { this.self = true; } box.checked = this.self; box.onchange = () => { this.self = box.checked; try { localStorage.setItem('hd2d-skill', this.self ? '1' : '0'); } catch { /* private window */ } o.back(); };
    this.d.querySelector('.off').onclick = () => this.close(); addEventListener('keydown', e => { if (e.key === 'Escape' && this.open && !document.querySelector('dialog[open]')) this.close(); }); }
  get open() { return this.d.classList.contains('on'); }
  close() { this.d.classList.remove('on'); this.sure = 0; this.o.back(); }
  toggle() { if (this.open) return this.close(); this.show(); }
  show() { this.d.classList.add('on'); this.sure = 0; this.fill(); }
  /** a level more: shows itself where there is room for it */
  grown() { if (this.self && !this.o.touch() && points(this.o.T(), this.o.F.level) > 0) this.show(); else if (this.open) this.fill(); }
  /** one press; a mouse gives the keys back to the game at once, a keyboard stays where it is */
  press(e, what, n) { if (what === 'forget' && !this.sure) { this.sure = 1; this.fill(); return; } this.sure = 0; this.o.act(what, n); this.fill(); if (e.detail) this.o.back(); else if (n) this.d.querySelector(`[data-n=${n}] button:not(:disabled)`)?.focus(); }
  fill() {
    const T = this.o.T(), F = this.o.F; if (!T) return; const lv = F.level, S = tree(T), left = points(T, lv), I = this.o.icons(), K = F.cls.skills; $('sName').textContent = title(T); $('sLeft').textContent = left; this.d.classList.toggle('some', left > 0);
    const rows = Object.keys(S).map(n => { const s = S[n], r = rank(T, n), no = bar(T, n, lv), row = el('div', 'sk' + (r ? '' : ' none') + (s.passive ? ' pas' : '')), pic = el('i'); row.dataset.n = n; pic.innerHTML = svg(I[n] || PASSIVE[n]); if (KEY[n] && !this.o.touch()) pic.append(el('kbd', '', KEY[n]));
      const mid = el('div'), head = el('b', '', nameOf(T, n)); head.append(el('small', '', r ? `ระดับ ${r}/${s.max}` : s.passive ? 'ติดตัว ยังไม่ได้เรียน' : 'ยังไม่ได้เรียน')); mid.append(head, el('span', '', s.say)); const now = numbers(T, n, r, K[n]), next = r < s.max ? numbers(T, n, r + 1, K[n]) : ''; if (now) mid.append(el('em', '', now)); if (next && !s.adv || next && T.adv) mid.append(el('em', 'next', (now ? 'ระดับถัดไป ' : 'เรียนแล้วได้ ') + next)); if (T.adv && s.plus) mid.append(el('em', 'plus', 'ขั้นสูง ' + s.plus));
      const b = el('button', '', no && no !== 'แต้มไม่พอ' ? no : '+1'); b.type = 'button'; b.disabled = !!no; b.setAttribute('aria-label', no ? `${nameOf(T, n)} ${no}` : `อัพ ${nameOf(T, n)}`); b.classList.toggle('why', !!no && no !== 'แต้มไม่พอ'); b.onclick = e => this.press(e, 'learn', n); row.append(pic, mid, b); return row; });
    $('sList').replaceChildren(...rows); const act = $('sActs'), btn = (t, what, cls, off) => { const b = el('button', cls, t); b.type = 'button'; b.disabled = !!off; b.onclick = e => this.press(e, what); return b; };
    act.replaceChildren(btn('จัดแต้มให้', 'spread', left ? 'main' : '', !left), btn(this.sure ? 'กดอีกครั้งเพื่อคืนแต้ม' : 'คืนแต้มทั้งหมด', 'forget', this.sure ? 'sure' : '', !Object.keys(T.sk).length || (T.job && Object.values(T.sk).reduce((a, b) => a + b, 0) < 2)));
    const go = $('sNext'); go.replaceChildren(); if (!T.job) { go.append(el('p', '', lv < FIRST ? `เลเวล ${FIRST} เลือกเปลี่ยนอาชีพได้ 1 ใน 5 สาย (ตอนนี้เลเวล ${lv})` : 'เลเวลถึงแล้ว เลือกอาชีพได้เลย สกิลมือใหม่จะเปลี่ยนเป็นสกิลอาชีพ')); if (lv >= FIRST) go.append(btn('เลือกอาชีพ', 'job', 'main')); }
    else if (!T.adv) { const L = steps(T, lv), ok = ready(T, lv); go.append(el('p', '', ok ? 'เงื่อนไขครบแล้ว เลื่อนขั้นได้เลย' : `เลเวล ${SECOND} เลื่อนเป็นอาชีพขั้นสูงได้ เมื่อครบทุกข้อ`)); const ul = el('ul'); for (const s of L) ul.append(el('li', s.ok ? 'ok' : '', s.of > 5 ? `${s.say} (${s.now}/${s.of})` : `${s.say} (${s.now})`)); go.append(ul); if (ok) go.append(btn('เลื่อนขั้น', 'job', 'main')); } }
}
/** which of the four can be used at all */
export const known = f => ACTIVE.filter(n => f.rank(n) > 0);
