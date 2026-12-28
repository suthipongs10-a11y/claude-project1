// Choosing a class at level 10 and rising to its greater form at level 50. All of them are shown on your own figure, so that you see
// what you would become before you decide; the teachers round the fountain do it.
import { ITEMS } from './items.js';
import { JOBS, JOB, FIRST, SECOND, NEED, GIFT, ACTIVE, steps, ready, title } from './jobs.js';
import { paint, ready as looks } from './look.js';
import { hairOf } from './hair.js';
import { attrSpent } from './attr.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const BLOWS = { knight: ['slashA', 'slashB', 'slashC'], mage: ['castA', 'castB', 'castC'], archer: ['shoot'], priest: ['castA', 'castB', 'castC'], assassin: ['stabA', 'stabB', 'stabC'], merchant: ['slashA', 'slashB', 'slashC'] };
export class Guild {
  /** o: { T(), F, free() may the class be changed again and again, near() are the teachers close, act(what, job): 'choose' | 'rise' | 'go' } */
  constructor(o) { this.o = o; this.d = $('job'); this.t = 0; this.pick = 'knight'; this.adv = false; this.cards = {}; const box = $('jCards');
    for (const j of JOB) { const b = el('button'), c = el('canvas'); c.width = 150; c.height = 186; b.type = 'button'; b.dataset.j = j; b.style.setProperty('--jc', JOBS[j].css); b.append(c, el('span')); b.onclick = () => { this.pick = j; this.t = 0; this.fill(); }; box.append(b); this.cards[j] = c; }
    $('jAdv').onclick = () => { this.adv = !this.adv; this.t = 0; this.fill(); }; this.d.querySelector('.off').onclick = () => this.d.close(); this.d.onclick = e => { if (e.target === this.d) this.d.close(); }; }
  get open() { return this.d.open; }
  toggle() { if (this.d.open) return this.d.close(); const T = this.o.T(); this.adv = !!T.job && (T.adv || ready(T, this.o.F.level)); if (T.job) this.pick = T.job; this.t = 0; this.d.showModal(); this.fill(); }
  /** you, as one of them */
  look(j) { const T = this.o.T(), J = JOBS[j]; return { sex: T.sex, ...hairOf(T), job: j, adv: this.adv, god: this.adv && T.job === j && T.god, hat: this.adv ? null : J.hat, mask: null, mouth: null, arm: J.arms[this.adv ? 4 : 0], plus: 0 }; }
  fill() {
    const o = this.o, T = o.T(), lv = o.F.level, j = this.pick, J = JOBS[j], mine = T.job === j, free = o.free(), near = free || o.near(); $('jTitle').textContent = T.job && !free ? title(T) : 'เลือกอาชีพ'; $('jAdv').setAttribute('aria-pressed', this.adv); $('jAdv').textContent = this.adv ? `ดูตอนเลเวล ${FIRST}` : `ดูขั้นสูง เลเวล ${SECOND}`;
    for (const b of $('jCards').children) { const k = b.dataset.j; b.setAttribute('aria-pressed', k === j); b.lastChild.textContent = this.adv ? JOBS[k].up : JOBS[k].name; b.classList.toggle('now', T.job === k && !T.adv === !this.adv); }
    const S = J.skills, box = $('jInfo'), head = el('h3', '', this.adv ? J.up : J.name); head.style.color = J.css; const list = el('ul'); for (const n of ACTIVE) { const li = el('li', '', this.adv ? S[n].up : S[n].name); li.append(el('small', '', this.adv ? S[n].plus : S[n].say)); list.append(li); }
    const out = [head, el('p', '', this.adv && J.perk ? `${J.line} ${J.perk}` : J.line), list, el('p', 'arm', this.adv ? `อาวุธขั้นสูง ${ITEMS[J.arms[4]].name} ใส่ได้เฉพาะ${J.up}` : `ใช้${J.tool}เท่านั้น อาวุธของอาชีพอื่นใส่ไม่ได้`)], act = el('div', 'acts'), btn = (t, fn, cls = 'main', off) => { const b = el('button', cls, t); b.type = 'button'; b.disabled = !!off; b.onclick = fn; act.append(b); };
    if (this.adv && !mine) out.push(el('p', '', `เลื่อนเป็น${J.up}ได้ตอนเลเวล ${SECOND} เมื่อสกิลทั้งสี่ข้างบนถึงระดับ ${NEED.rank} และใช้แต้มสกิลรวม ${NEED.spent} แต้ม`)); const done = (what, k) => { if (o.act(what, k) !== false) this.d.close(); }, goal = () => { const ul = el('ul', 'todo'); for (const s of steps(T, lv)) ul.append(el('li', s.ok ? 'ok' : '', `${s.say} (${s.now}/${s.of})`)); return ul; };
    if (!T.job || (free && !mine)) { if (lv < FIRST) out.push(el('p', 'why', `เปลี่ยนอาชีพได้ตอนเลเวล ${FIRST} ตอนนี้เลเวล ${lv}`)); else if (!near) { out.push(el('p', 'why', 'เปลี่ยนอาชีพกับครูรอบลานน้ำพุในเมืองธารศิลา')); btn('ไปลานน้ำพุ', () => done('go')); } else { out.push(el('p', '', free ? 'ตัวทดลอง เปลี่ยนอาชีพไปมาได้ไม่จำกัด' : `เลือกแล้วเปลี่ยนสายไม่ได้ สกิลมือใหม่จะเปลี่ยนเป็นสกิลอาชีพ ครูให้สกิลแรก แต้มสกิล ${GIFT} แต้ม อาวุธ และหมวกประจำอาชีพ${attrSpent(T) ? ' แต้มสเตตัสที่อัพไว้คืนให้ทั้งหมด' : ''}`)); btn(`เป็น${J.name}`, () => done('choose', j)); } }
    else if (mine && T.adv) out.push(el('p', 'why', `คุณเป็น${J.up}แล้ว`));
    else if (mine) { const ok = ready(T, lv); out.push(el('p', 'why', ok ? `ครบทุกเงื่อนไข เลื่อนเป็น${J.up}ได้แล้ว` : `เลื่อนเป็น${J.up}เมื่อครบทุกข้อ`), goal()); if (ok && !near) btn('ไปลานน้ำพุ', () => done('go')); else if (ok) btn(`เลื่อนขั้นเป็น${J.up}`, () => done('rise', j)); }
    else out.push(el('p', 'why', `คุณเป็น${title(T)} เปลี่ยนสายไม่ได้`)); box.replaceChildren(...out, act); }
  /** all of them stand there, the chosen one shows its blows */
  tick(dt) { if (!this.d.open) return; this.t += dt; let miss = 0; for (const j of JOB) { const c = this.cards[j], g = c.getContext('2d'), q = this.look(j), on = j === this.pick, L = BLOWS[j], k = this.t % (L.length * 0.62 + 1.6), i = Math.floor(k / 0.62), n = L[i]; let a = 'idle', f = Math.floor(this.t * 9), d = 0; if (on && n) { a = n; f = Math.min(7, Math.floor((k - i * 0.62) * 16)); d = j === 'archer' ? 1 : 0; } g.clearRect(0, 0, c.width, c.height); if (!paint(g, q, a, f, d, 3, c.width / 2, c.height - 16)) { miss++; looks(q).catch(() => { $('jLost').hidden = false; }); } } if (!miss) $('jLost').hidden = true; }
}
