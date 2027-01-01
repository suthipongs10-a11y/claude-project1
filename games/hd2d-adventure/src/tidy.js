// A calm picture on a phone. Only what one plays with stays on it: the stick, the blows, the bag, the map, the errand. The round buttons for windows and for
// the camera are left out, and so are quick slots in which nothing lies: all of that stands in the menu, and what waits there is counted on its button.
// It can be switched off in the window of the picture (power.js); the class `tidy` on the page does the rest.
import { $, el, css } from './ui.js';
import './signs.js';

css('tidy-css', `#menu .far{display:none}.touch #menu .far{display:flex}
.touch.tidy.me :is(#bSk,#bLog,#bPet,#bPal),.touch.tidy.gifts #tools #bGift,.touch.tidy #tools :is(#tCam,#tNight),.touch.tidy:not(.still) #bL,.touch.tidy #bR,.touch.tidy #quick button.void{display:none}
#menu #tLock[aria-pressed=true]::after{content:'✓';margin-left:auto;color:var(--gold);font-weight:600}
.touch.tidy.me #tMenu::after{content:attr(data-m);display:none}.touch.tidy.me #tMenu[data-m]::after{display:block}.touch.tidy.me #tMenu.new{border-color:var(--gold);animation:puls2 1s ease-in-out infinite alternate}
.touch #menu [data-m]::after{content:attr(data-m);min-width:22px;box-sizing:border-box;padding:0 6px;border-radius:11px;background:var(--red);color:#fff;font:600 13.5px/22px var(--ft);text-align:center}.touch #menu [data-m='!']::after{background:var(--gold);color:#1c1a10}
@media (orientation:portrait) and (max-width:620px){.play.touch.tidy.me #pty{top:232px}}`);

/** round button -> its line in the menu */
const PAIRS = { bSk: 'tSk', bLog: 'tLog', bPet: 'tPet', bPal: 'tPal' };
export class Tidy {
  constructor(h) {
    this.h = h; const M = $('menu'), add = (id, t, f) => { const b = el('button', 'far', t); b.id = id; b.type = 'button'; b.onclick = f; M.insertBefore(b, $('tSnd')); }; add('tTurn', 'คืนมุมกล้อง', () => { $('tCam').click(); h.alone(); }); add('tLock', 'ล็อกมุมกล้อง', () => { const p = h.power; p.set('lock', !p.on.lock); h.hud.hint(p.on.lock ? 'ล็อกมุมกล้องแล้ว ปุ่มลูกศรวนหมุนทีละ 90 องศา' : 'ปลดล็อกแล้ว ลากนิ้วครึ่งจอขวาเพื่อหมุนกล้อง', 5); h.alone(); }); add('tDay', 'กลางวัน / กลางคืน', () => $('tNight').click());
    /* the round buttons know best what waits: they are still there, only not seen */ const o = new MutationObserver(() => this.count()); for (const id of [...Object.keys(PAIRS), 'bGift']) o.observe($(id), { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true }); this.count(); }
  /** what waits behind the button of the menu, and behind each of its lines */
  count() {
    let n = 0, hot = false; const put = (e, v) => { if ((e.dataset.m || '') !== v) { if (v) e.dataset.m = v; else delete e.dataset.m; } };
    for (const b in PAIRS) { const e = $(b), k = parseInt(e.querySelector('b')?.textContent) || 0, on = e.classList.contains('new') || e.classList.contains('hungry'); if (k) n += k; else if (on) n++; hot ||= e.classList.contains('new'); put($(PAIRS[b]), k ? String(k) : on ? '!' : ''); }
    n += parseInt($('bGift').querySelector('b').textContent) || 0; put($('tMenu'), n > 99 ? '99+' : n ? String(n) : ''); $('tMenu').classList.toggle('new', hot || $('bGift').classList.contains('new')); }
  /** the view stands still: one round button is left on the screen that turns it by a quarter */
  lock(on) { document.body.classList.toggle('still', on); $('tLock').setAttribute('aria-pressed', on); }
  set(on) { document.body.classList.toggle('tidy', on); }
}
