// The first page: make a traveller, go on with yours, try the five classes, or try what comes at level 10, 50, 100 and 120. Those who only
// try things out are kept apart from your own traveller.
import { look } from './items.js';
import { title as rankOf } from './jobs.js';
import { paint, ready } from './look.js';

const $ = id => document.getElementById(id), SEXES = ['m', 'f'];
const WORDS = { new: 'ทุกคนเริ่มจากนักผจญภัยมือใหม่ มีแค่หมัดกับเตะ แล้วค่อยเรียนสกิล เลือกอาชีพ และแต่งตัวจากของที่หาได้เอง', mine: 'ยินดีต้อนรับกลับมา', lab: 'ลองเล่น 5 อาชีพแรกแบบมีครบทุกสกิล ตัวละครชุดนี้เก็บแยกจากนักเดินทางของคุณ', try: 'ข้ามไปลองช่วงกลางเกมหรือปลายเกมได้เลย ตัวทดลองมีของครบและเปลี่ยนอาชีพได้ไม่จำกัด เก็บแยกจากนักเดินทางของคุณ' };
export class Title {
  /** o: { mine() your traveller or null, lab() and tried() the saved testers or null, enter(mode, draft) makes the world show that character } */
  constructor(o) { this.o = o; this.mode = ''; this.t = 0; this.draft = { sex: 'm', lv: 50 }; this.fig = Object.fromEntries(SEXES.map(s => [s, $('sex').querySelector(`[value=${s}]`).parentNode.querySelector('canvas')])); this.me = $('mine').querySelector('canvas');
    for (const r of $('sex').querySelectorAll('input')) r.onchange = () => { this.draft.sex = r.value; this.t = 0; if (this.mode === 'try') this.set('try'); else o.enter('new', this.draft, true); }; for (const r of $('trial').querySelectorAll('input')) r.onchange = () => { this.draft.lv = +r.value; this.set('try'); }; $('make').onsubmit = e => { e.preventDefault(); $('go').click(); };
    $('aLab').onclick = () => this.set('lab'); $('aTry').onclick = () => this.set('try'); $('aNew').onclick = () => this.set(this.mode === 'mine' ? 'new' : o.mine() ? 'mine' : 'new'); }
  /** mode: 'new' | 'mine' | 'lab' | 'try'. quiet = the world shows it already */
  async set(mode, quiet) { if (this.busy) { this.next = mode; return; } this.busy = true; this.bad = false; const o = this.o, T = o.mine(), lab = o.lab(), go = $('go'), was = go.disabled, sex = this.draft.sex, lv = this.draft.lv; this.mode = mode; document.body.dataset.title = mode;
    $('make').hidden = mode !== 'new' && mode !== 'try'; $('nameL').hidden = mode === 'try'; $('trial').hidden = mode !== 'try'; $('mine').hidden = mode !== 'mine'; $('choose').hidden = mode !== 'lab'; $('tag').textContent = WORDS[mode];
    if (T) { $('mName').textContent = T.name; $('mLine').textContent = `${rankOf(T)} เลเวล ${T.lv}`; } $('warn').textContent = mode === 'new' && T ? `ถ้าเริ่มตัวใหม่ ${T.name} เลเวล ${T.lv} จะถูกแทนที่` : mode === 'new' && o.left?.() || '';
    $('aLab').hidden = mode === 'lab'; $('aLab').textContent = lab ? `เล่น 5 อาชีพต่อ เลเวล ${lab.l?.[0] || 1}` : 'ลองเล่น 5 อาชีพ'; $('aTry').hidden = mode === 'try'; $('aNew').textContent = mode === 'mine' ? 'สร้างตัวละครใหม่' : T ? `กลับไปเล่น ${T.name}` : 'สร้างนักเดินทาง'; $('aNew').hidden = mode === 'new' && !T;
    this.label = mode === 'new' ? 'ออกเดินทาง' : mode === 'mine' ? 'เล่นต่อ' : 'เริ่มเล่น'; if (!was) go.querySelector('span').textContent = this.label;
    try { if (!quiet) { go.disabled = true; go.querySelector('span').textContent = 'กำลังเตรียมตัวละคร'; await o.enter(mode, { ...this.draft }); } } catch (e) { console.warn(e); this.bad = true; /* the button then tries again instead of starting */ this.label = 'ลองใหม่'; $('warn').textContent = 'โหลดตัวละครไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'; } finally { this.busy = false; const n = this.next; this.next = null; if (n || ((mode === 'try' || mode === 'new') && sex !== this.draft.sex) || (mode === 'try' && lv !== this.draft.lv)) return this.set(n || mode); if (!quiet) { go.disabled = false; go.querySelector('span').textContent = this.label; } } }
  get name() { return $('nm').value; }
  tick(dt) { this.t += dt; const i = Math.floor(this.t * 9), draw = (c, q, a, f, d) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (!paint(g, q, a, f, d, 3, c.width / 2, c.height - 14)) ready(q).catch(() => { }); };
    if (this.mode === 'new' || this.mode === 'try') for (const s of SEXES) { const on = s === this.draft.sex, k = this.t % 7, turn = on && k > 3.4 && k < 6; draw(this.fig[s], { sex: s }, turn ? 'walk' : 'idle', turn ? Math.floor(this.t * 14) : i, turn ? Math.floor((k - 3.4) / 2.6 * 8) & 7 : 0); }
    else if (this.mode === 'mine') { const T = this.o.mine(); if (T) { const q = look(T), c = this.me, w = q.wing ? 288 : 132; if (c.width !== w) { c.width = w; c.height = q.wing ? 228 : 180; c.classList.toggle('winged', w > 132); } draw(c, q, 'idle', i, 0); } /* tall enough for the horns of a dragon, and wide enough for wings */ } }
}
