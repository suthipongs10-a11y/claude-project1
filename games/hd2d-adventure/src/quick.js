// The quick slots: four places for what a traveller eats, drinks or rubs on his weapon, each under a key of its own (F1 to F4) or a tap. Things are
// dragged into them out of the bag (bag.js) or laid there from their card. What lies where is kept with the orders for the auto mode
// (orders.js, `k`), which takes from here first when it was told to eat by itself (kitchen.js).
import { $, el, css, pic, num } from './ui.js';
import { ITEMS, item, label } from './wares.js';
import { DISHES } from './food.js';
import { QUICK, handy, lay } from './orders.js';
import { MANA, GULP, BALM } from './bout.js';

export const QKEYS = ['F1', 'F2', 'F3', 'F4'];
const LOOK = `#quick{right:18px;bottom:172px;display:none;gap:7px}.me #quick{display:flex}@media (max-width:1196px){body:not(.touch) #quick{bottom:262px}}
#quick button{position:relative;width:46px;height:46px;padding:0;display:grid;place-items:center;border:1.5px solid var(--line);border-radius:12px;background:rgba(12,18,20,.62);touch-action:none}.play #quick button{pointer-events:auto}#quick .ic{--s:36px}#quick button.void{border-style:dashed;border-color:rgba(251,243,223,.42);background:rgba(12,18,20,.34)}#quick button.none .ic{filter:grayscale(1) brightness(.62);opacity:.7}
#quick kbd{position:absolute;left:-1px;top:-10px;min-width:23px;padding:0 4px;border-radius:9px;background:var(--ink);color:#1c241f;font:600 11.5px/17px var(--ft);text-align:center;text-shadow:none;z-index:1}#quick b{position:absolute;right:3px;bottom:0;font:600 13px/17px var(--ft);text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000;z-index:1}#quick button.none b{color:#ffb0a2}
#quick button::after{content:"";position:absolute;inset:0;border-radius:10px;background:conic-gradient(rgba(6,10,12,.62) calc(var(--cd,0)*1turn),transparent 0)}#quick button.on,#quick button:active{background:rgba(233,196,106,.5)}#quick button.void::before{content:"+";font:500 21px/1 var(--ft);color:rgba(251,243,223,.6)}
.touch #quick kbd{display:none}.touch.menu #quick,.play.lying #quick{visibility:hidden}.touch #quick{right:262px;bottom:8px;gap:5px}.touch #quick button{width:42px;height:42px}.touch #quick .ic{--s:32px}@media (max-height:330px){.touch #quick{right:228px;bottom:6px}.touch #quick button{width:38px;height:38px}.touch #quick .ic{--s:28px}}
@media (orientation:landscape){.touch.me:not(.lying) #hint{bottom:54px}.touch.me #uses{bottom:114px}}
@media (orientation:portrait){.touch.me #quick{right:auto;left:12px;bottom:194px;display:grid;grid-template-columns:42px 42px}}
/* a short phone: the party is only heads over the slots, and the seat stands beside the stick */
@media (orientation:portrait) and (max-height:720px){.touch.me #quick{bottom:187px}.touch.ways #act #bSit{--r:230px;--b:160px}.touch.ways #stick:not(.on){left:62px;top:calc(100% - 112px - var(--sb))}}
@media (orientation:portrait) and (max-height:760px){.touch.me #pty.on:not(.solo){display:grid;grid-template-columns:repeat(4,24px);gap:3px;left:12px;top:329px;width:max-content}.touch.me #pty button{display:block;width:24px;height:30px;padding:0;border-radius:12px 12px 4px 4px;background:none}.touch.me #pty :is(span,small){display:none}}
/* shorter still, as with the bars of the browser: smaller slots, and what would lie under them is found in the menu */
@media (orientation:portrait) and (max-height:651px){.touch.me #quick{grid-template-columns:36px 36px;gap:4px}.touch.me #quick button{width:36px;height:36px}.touch.me #quick .ic{--s:28px}}@media (orientation:portrait) and (max-height:638px){.touch.gifts #tools #bGift{display:none}.touch.gifts #tMenu::after{display:block}}@media (orientation:portrait) and (max-height:621px){.touch.me #pty.on:not(.solo){display:none}}@media (orientation:portrait) and (max-height:586px){.touch.me :is(#bSk,#bPal){display:none}}
@media (orientation:landscape) and (max-height:385px){.touch.play:has(#uses button) #errand{visibility:hidden}}
/* on a short phone the figure in the bag makes room for the things, but for those one wears */
@media (orientation:portrait) and (max-height:700px){#bag:has(#bTabs [aria-pressed=true]:not([data-t=wear])) #bFig{display:none}}
/* the window of skills stops above them */
body:not(.touch) #skill{max-height:calc(var(--vh) - 304px)}@media (max-width:1196px){body:not(.touch) #skill{max-height:calc(var(--vh) - 394px)}}@media (max-width:940px){body:not(.touch) #skill{max-height:calc(var(--vh) - 428px)}}
#bag{-webkit-user-select:none;user-select:none}#bAll{position:relative;z-index:0}
.qRow{position:sticky;top:-1px;z-index:2;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;margin:0 0 4px;padding:8px 9px 8px 11px;border:1.5px solid #9ad6da;border-radius:14px;background:#e6f6f6;box-shadow:0 3px 8px rgba(30,90,104,.16)}.qRow p{margin:0;font-size:13px;line-height:1.4;color:rgb(var(--ir)/.9)}.qRow p b{display:block;font-size:13.5px;font-weight:600;color:var(--gold)}.qRow>div,.qPick{display:flex;gap:6px}
.qs{position:relative;flex:none;width:44px;height:44px;padding:0;display:grid;place-items:center;border:1.5px solid #7bbcc6;border-radius:11px;background:radial-gradient(circle at 50% 34%,#4a8190,#2a5866 70%);color:#f4fbf6;touch-action:none}.qs .ic{--s:35px}.qs.void{border-style:dashed;background:rgba(255,255,255,.6);color:#1c4552}.qs.none .ic{filter:grayscale(1);opacity:.6}.qs kbd{position:absolute;left:-3px;top:-7px;min-width:21px;padding:0 3px;border-radius:8px;background:#1c4552;color:#fff;font:600 11px/16px var(--ft);text-align:center}.qs b{position:absolute;right:3px;bottom:0;font:600 12.5px/16px var(--ft);text-shadow:0 0 3px #000,0 0 3px #000}.qs.void b{display:none}.qs.over{outline:3px solid #ffb437;outline-offset:1px}.qs.sel{outline:2px solid #2f9fb0;outline-offset:1px}.qs:hover{filter:brightness(1.1)}
.qGhost{position:fixed;left:0;top:0;z-index:9;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}.qGhost .ic{--s:50px}#bAll .tile{-webkit-touch-callout:none}#bag .qPick{margin:9px 0 2px;align-items:center;flex-wrap:wrap}#bag .qPick span{flex:1 0 100%;font-size:14px}.qPick kbd{display:grid}.touch .qs kbd{background:#3b7280}`;

/** seconds until it can be taken again, and of how many */
const waits = (F, id) => { const I = ITEMS[id], E = I.dish ? DISHES[id].eat : I.eat; if (!E) return [0, 1]; return [[E.sp || E.full ? F.sipped : 0, MANA.sip], [!I.dish && (E.hp || E.full) ? F.gulped : 0, GULP], [E.full ? F.balmed : 0, BALM]].reduce((a, b) => (b[0] || 0) > a[0] ? b : a, [0, 1]); };
/** one slot as it is seen inside the bag. id = '' is an empty one; mark = what stands on it: a key, or on a phone its number */
export function slotTile(i, id, n, touch) { const b = el('button', 'qs' + (id ? n ? '' : ' none' : ' void')); b.type = 'button'; b.dataset.q = i; if (id) b.append(pic(id), el('b', '', num(n))); b.append(el('kbd', '', touch ? String(i + 1) : QKEYS[i])); b.setAttribute('aria-label', `ช่องลัด ${i + 1} ${id ? `${label(id)} ${n} ชิ้น` : 'ว่าง'}`); return b; }

export class Quick {
  constructor(h) {
    this.h = h; this.t = 0; css('quick-css', LOOK); this.e = el('div', 'hud'); this.e.id = 'quick'; $('act').after(this.e); this.e.addEventListener('contextmenu', e => e.preventDefault()); this.memo = [];
    this.b = QKEYS.map((k, i) => { const b = el('button'); b.type = 'button'; b.append(el('kbd', '', k)); this.e.append(b);
      /* a finger that comes down while another one steers makes no click: what it means is done at once. Only an empty slot, which opens a window, waits until the finger is up again */ b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.button) return; b.classList.add('on'); if (this.has(i)) this.press(i); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); b.addEventListener('click', e => { if (!this.has(i) || e.detail === 0) this.press(i); }); return b; }); }
  get k() { return this.h.duty.o.k; }
  has(i) { return !!this.k[i]; }
  /** a key or a tap: what lies there is used; an empty one asks for something */
  press(i) {
    const { h } = this, id = this.k[i], T = h.T; if (!h.playing || !T) return; if (!id) { if (!h.bag.open) h.actions.bag(); if (h.bag.open) h.bag.turn('use'); h.hud.hint(`ช่องลัด ${i + 1} ยังว่าง ลากของจากกระเป๋ามาวางได้`, 4); return; }
    if (!(T.bag[id] > 0)) return h.hud.hint(`${label(id)}หมดแล้ว`, 2.5); h.kitchen.bite(id); this.t = 0; if (h.bag.open) h.bag.fill(); }
  /** i = the slot, id = what goes into it, '' = nothing */
  put(i, id) { const o = this.h.duty.o; if (i < 0 || i >= QUICK || (id && !handy(id))) return; o.k = lay(o.k, i, id); this.t = 0; this.h.note(); }
  update(g, dt) {
    const { h } = this, T = h.T; if (!T || (this.t -= dt) > 0) return; this.t = 0.1;
    this.b.forEach((b, i) => { const id = this.k[i], n = id ? T.bag[id] || 0 : 0, M = this.memo[i] ||= {}; if (M.id !== id) { M.id = id; M.n = -1; b.className = id ? '' : 'void'; b.querySelector('.ic')?.remove(); b.querySelector('b')?.remove(); if (id) b.append(pic(id), el('b')); }
      if (M.n !== n) { M.n = n; b.classList.toggle('none', !!id && !n); if (id) b.querySelector('b').textContent = num(n); b.setAttribute('aria-label', id ? `${item(id).dish ? 'กิน' : 'ใช้'}${label(id)} มี ${n}` : `ช่องลัด ${i + 1} ว่าง`); b.title = id ? label(id) : 'ช่องลัด ลากของจากกระเป๋ามาวาง'; }
      const [w, of] = id ? waits(h.F, id) : [0, 1], cd = Math.ceil(Math.max(0, w) / of * 40) / 40; if (M.cd !== cd) { M.cd = cd; b.style.setProperty('--cd', cd); } }); }
}
