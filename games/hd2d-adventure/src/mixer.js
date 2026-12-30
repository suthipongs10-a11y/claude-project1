// The window for what one hears: on or off, a slider each for music, for blows and creatures, for what people shout, for wind and water, and the names of everybody whose
// sounds are played here.
import { CREDITS } from './sounds.js';
import { TRACKS, SONGS, pieceFor } from './music.js';
import { $, el, css, button, Win } from './ui.js';

css('mixer-css', `#mixer .volume{display:grid;grid-template-columns:auto 1fr 46px;align-items:center;gap:6px 12px;padding:6px 0}#mixer .volume input{grid-column:1/-1;width:100%;height:32px;margin:0;accent-color:var(--gold);touch-action:pan-y}#mixer .volume span{color:rgba(251,243,223,.72);font-size:15px}#mixer .volume b{grid-column:3;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
#mixer h3{margin:16px 0 6px}#mixer ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}#mixer li{display:grid;gap:1px;padding:8px 10px;border-radius:6px;background:rgba(251,243,223,.06)}#mixer li span{font-size:15px;color:rgba(251,243,223,.8)}#mixer li small{font-size:14px;color:rgba(251,243,223,.6)}#mixer li a{font-size:14px;color:#9fd8ff;overflow-wrap:anywhere}#mixer .off .volume{opacity:.5}`);
const ROWS = [['music', 'ดนตรี', 'เพลงประจำแผนที่'], ['fx', 'เสียงเอฟเฟกต์', 'อาวุธ สกิล มอนสเตอร์'], ['say', 'เสียงร้องตัวละคร', 'ตอนโจมตี โดนตี กระโดด'], ['air', 'ธรรมชาติ', 'ลม น้ำ นก']];

export class Mixer {
  constructor(h) {
    this.h = h; const S = h.sound, w = this.w = new Win('mixer', 'เสียง', { fill: () => this.fill() }), go = $('tSnd'); this.word = () => go.lastChild.textContent = S.on ? 'เปิด' : 'ปิด'; this.word(); go.onclick = () => { h.alone('mixer'); w.show(); };
    /* a window opens like a book, and every button answers softly; the blows have their own sounds */ const N = Win.prototype.show; if (!Win.heard) { Win.heard = true; Win.prototype.show = function (tab) { if (!this.d.open) S.page(); return N.call(this, tab); }; const C = Win.prototype.close; Win.prototype.close = function () { if (this.d.open) S.shut(); return C.call(this); }; }
    /* a page may make no sound before it is touched, and a phone takes the sound away when it rings */ for (const k of ['pointerup', 'keydown']) addEventListener(k, () => { if (S.c?.state !== 'running' || !S.music.awake) S.start(); }, true);
    document.addEventListener('click', e => { if (e.isTrusted && e.target.closest?.('button') && !e.target.closest('#act,#pad')) S.tick(); }, true); }
  get safe() { return this.w.shown; }
  leave() { this.w.close(); }
  fill() {
    const S = this.h.sound, b = this.w.body, box = el('div', S.on ? '' : 'off'); const a = el('div', 'acts'); a.append(button(S.on ? 'ปิดเสียงทั้งหมด' : 'เปิดเสียง', () => { S.toggle(); S.start(); this.word(); this.w.fill(); }, S.on ? '' : 'main')); b.append(a, box);
    for (const [k, name, what] of ROWS) { const r = el('label', 'volume'), i = document.createElement('input'), n = el('b', '', Math.round(S.vol[k] * 100)); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round(S.vol[k] * 100); i.setAttribute('aria-label', name); i.oninput = () => { S.mix(k, i.value / 100); n.textContent = i.value; }; i.onchange = () => { if (k === 'fx') S.of({ cls: { id: 'knight' } }).slash(0); if (k === 'say') S.shout('att'); }; r.append(el('strong', '', name), el('span', '', what), n, i); box.append(r); }
    const id = S.music.want, own = pieceFor(id); b.append(el('p', 'dim', own ? `กำลังเล่นเพลง ${SONGS[own] || TRACKS[own][0]}` : 'เพลงประจำแผนที่กำลังทำอยู่ ตอนนี้เป็นทำนองที่เกมแต่งเอง'));
    b.append(el('h3', '', 'อ้างอิงและขอบคุณเจ้าของเสียง'), el('p', 'dim', 'เสียงในเกมนำมาจากผลงานของผู้สร้างเหล่านี้ แล้วตัดต่อและผสมใหม่ให้เข้ากับเกม ขอบคุณทุกท่านมากครับ')); const L = el('ul'); for (const [who, what, where, terms] of CREDITS) { const l = el('li'), a = el('a', '', where); a.href = 'https://' + where; a.target = '_blank'; a.rel = 'noopener noreferrer'; l.append(el('b', '', who), el('span', '', what), a, el('small', '', terms)); L.append(l); } b.append(L); }
}
