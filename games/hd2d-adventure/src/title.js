// The first page: make a traveller, go on with yours, or try the five classes with a character kept apart from it.
import { look } from './items.js';
import { paint, ready } from './look.js';

const $ = id => document.getElementById(id), SEXES = ['m', 'f'];
export class Title {
  /** o: { mine() your traveller or null, lab() the saved tester or null, enter(mode, draft) makes the world show that character } */
  constructor(o) { this.o = o; this.mode = ''; this.t = 0; this.draft = { sex: 'm' }; this.fig = Object.fromEntries(SEXES.map(s => [s, $('sex').querySelector(`[value=${s}]`).parentNode.querySelector('canvas')])); this.me = $('mine').querySelector('canvas');
    for (const r of $('sex').querySelectorAll('input')) r.onchange = () => { this.draft.sex = r.value; this.t = 0; o.enter('new', this.draft, true); }; $('make').onsubmit = e => { e.preventDefault(); $('go').click(); };
    $('aLab').onclick = () => this.set(this.mode === 'lab' ? (o.mine() ? 'mine' : 'new') : 'lab'); $('aNew').onclick = () => this.set(this.mode === 'new' ? 'mine' : 'new'); }
  /** mode: 'new' | 'mine' | 'lab'. quiet = the world shows it already */
  async set(mode, quiet) { if (this.busy) return; this.busy = true; const o = this.o, T = o.mine(), lab = o.lab(), go = $('go'), was = go.disabled; this.mode = mode; document.body.dataset.title = mode;
    $('make').hidden = mode !== 'new'; $('mine').hidden = mode !== 'mine'; $('choose').hidden = mode !== 'lab';
    $('tag').textContent = mode === 'lab' ? 'ลองเล่น 5 อาชีพที่จะเปลี่ยนได้ในช่วงต่อไป ตัวละครชุดนี้เก็บแยกจากนักเดินทางของคุณ' : mode === 'mine' ? 'ยินดีต้อนรับกลับมา' : 'ทุกคนเริ่มจากนักเดินทางคนเดียวกัน แล้วค่อยแต่งตัวจากของที่หาได้เอง';
    if (T) { $('mName').textContent = T.name; $('mLine').textContent = `นักเดินทาง เลเวล ${T.lv}`; } $('warn').textContent = mode === 'new' && T ? `ถ้าเริ่มตัวใหม่ ${T.name} เลเวล ${T.lv} จะถูกแทนที่` : '';
    $('aLab').textContent = mode === 'lab' ? (T ? `กลับไปเล่น ${T.name}` : 'สร้างนักเดินทาง') : lab ? `เล่น 5 อาชีพต่อ เลเวล ${lab.l?.[0] || 1}` : 'ลองเล่น 5 อาชีพ'; $('aNew').hidden = mode === 'lab' || !T; $('aNew').textContent = mode === 'new' ? `กลับไปเล่น ${T?.name}` : 'สร้างตัวละครใหม่';
    this.label = mode === 'new' ? 'ออกเดินทาง' : mode === 'mine' ? 'เล่นต่อ' : 'เริ่มเล่น'; if (!was) go.querySelector('span').textContent = this.label;
    try { if (!quiet) { go.disabled = true; go.querySelector('span').textContent = 'กำลังเตรียมตัวละคร'; await o.enter(mode, this.draft); } } finally { this.busy = false; if (!quiet) { go.disabled = false; go.querySelector('span').textContent = this.label; } } }
  get name() { return $('nm').value; }
  tick(dt) { this.t += dt; const i = Math.floor(this.t * 9), draw = (c, q, a, f, d) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (!paint(g, q, a, f, d, 3, c.width / 2, c.height - 14)) ready(q).catch(() => { }); };
    if (this.mode === 'new') for (const s of SEXES) { const on = s === this.draft.sex, k = this.t % 7, turn = on && k > 3.4 && k < 6; draw(this.fig[s], { sex: s }, turn ? 'walk' : 'idle', turn ? Math.floor(this.t * 14) : i, turn ? Math.floor((k - 3.4) / 2.6 * 8) & 7 : 0); }
    else if (this.mode === 'mine') { const T = this.o.mine(); if (T) draw(this.me, look(T), 'idle', i, 0); /* tall enough for the horns of a dragon */ } }
}
