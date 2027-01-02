// How much the game asks of the machine, and what it does while nobody looks at it. Three ways to draw; a dark screen for the auto mode, on which nothing is
// drawn at all; and a game that goes on in another tab. The loop itself is in main.js, the clock of a hidden page in clock.js.
import { TOP } from './jobs.js';
import { weigh } from './chat.js';
import { $, el, css, button, Win, named, num, Z, unit } from './ui.js';
import { KINDS } from './mobs.js';
import { heightAt } from './map.js';
import { clamp } from './util.js';
import { QUIVER } from './camera.js';
import { Tidy } from './tidy.js';
import './low.js';
import { sizes } from './phone.js';

const KEEP = 'hd2d-power', HOLD = 700 /* ms a finger lies on the dark screen until it is light again: a pocket does not do that */, LONG = 10 /* s one must have been away to be told what happened */;
/** ms from one picture to the next (0 = every picture the screen can show), share of the points, share of the grass */
export const VIEWS = { full: { ms: 0, fine: 1, grass: 1, name: 'ลื่นที่สุด', what: 'ลื่นเท่าที่หน้าจอทำได้' }, mid: { ms: 1000 / 60, fine: 1, grass: 1, name: 'สมดุล', what: 'ราว 60 ภาพต่อวินาที ภาพสวยเท่าเดิม' }, save: { ms: 1000 / 30, fine: 0.8, grass: 0.6, name: 'ประหยัดแบต', what: 'ราว 30 ภาพต่อวินาที ลดความละเอียดและหญ้า' } };
/** how much there is to be seen of skills and blows (Vfx.dim in vfx.js) */
export const EFFECTS = [['full', 'เต็มที่'], ['soft', 'เบา'], ['off', 'ปิด']];
/** how large the windows and what stands on the screen are drawn. The largest only where there is room for it */
export const SIZES = [[0.8, 'เล็กมาก'], [0.9, 'เล็ก'], [1, 'ปกติ'], [1.15, 'ใหญ่']];
const roomy = () => innerWidth >= 1100 && innerHeight >= 680 && !matchMedia('(pointer: coarse)').matches;
const DOZE = [[0, 'ไม่ต้อง'], [3, '3 นาที'], [5, '5 นาที'], [10, '10 นาที']];
/** what was stored, or as it comes: { view, blur: what is far or near is soft, lock: a finger does not turn the view, tidy: few buttons on a phone, fx: how much there is to be seen of skills and blows, kin: only those of the others are less, told: where the others went, back: goes on in another tab, hand: the auto mode takes over there, loud: with sound, lamp: the screen stays lit during auto, doze: minutes, win, hud: how large the windows and the buttons are, xp: what a foe was worth stands over it, xpl: and in the chat, v }.
 *  A silent tab looks like a game that has stopped, so the sound goes on. Not on a phone: that one stops the page but may leave the song running.
 *  The game simply goes on with whatever is happening: who stands still stays there, and may fall. Until v 4 the auto mode took over by itself; that was how it came, nobody's wish. The same with the silence until v 3 */
export function settle(q, phone, calm) { const o = { view: 'full', blur: true, lock: false, tidy: true, fx: 'full', kin: false, told: !phone, shake: !calm, back: true, hand: false, loud: !phone, lamp: true, doze: 0, win: 1, hud: 1, xp: true, xpl: true, v: 4 }; if (q && typeof q === 'object' && q.v !== 4) q = { ...q, hand: false, loud: q.v === 3 ? q.loud : !phone || q.loud }; if (q && typeof q === 'object') { if (Object.hasOwn(VIEWS, q.view)) o.view = q.view; if (EFFECTS.some(e => e[0] === q.fx)) o.fx = q.fx; for (const k of ['blur', 'lock', 'tidy', 'kin', 'told', 'shake', 'back', 'hand', 'loud', 'lamp', 'xp', 'xpl']) if (typeof q[k] === 'boolean') o[k] = q[k]; if (DOZE.some(d => d[0] === q.doze)) o.doze = q.doze; for (const k of ['win', 'hud']) if (SIZES.some(d => d[0] === q[k])) o[k] = q[k]; if (o.hud > 1) o.hud = 1; } return o; }
/** what came in between two looks at { lv, exp, need }. A level in between counts with what was missing */
export const gained = (a, b) => b.lv === a.lv ? Math.max(0, b.exp - a.exp) : b.lv > a.lv ? Math.max(0, a.need - a.exp) + b.exp : 0;
const span = s => s < 60 ? `${Math.floor(s)} วินาที` : s < 3600 ? `${Math.floor(s / 60)} นาที` : `${Math.floor(s / 3600)} ชั่วโมง ${Math.floor(s / 60) % 60} นาที`;

const edge = (z, u) => `zoom:var(${z});--st:calc(env(safe-area-inset-top,0px)/var(${z}));--sr:calc(env(safe-area-inset-right,0px)/var(${z}));--sb:calc(max(0px,env(safe-area-inset-bottom,0px) - 17px)/var(${z}));--sl:calc(env(safe-area-inset-left,0px)/var(${z}));--vw:calc(100vw/var(${u}) - (env(safe-area-inset-left,0px) + env(safe-area-inset-right,0px))/var(${z}));--vh:calc(100dvh/var(${u}) - (env(safe-area-inset-top,0px) + max(0px,env(safe-area-inset-bottom,0px) - 17px))/var(${z}))`, beside = (top, off) => `{top:calc(${top}px*var(--zh)/var(--zw));max-height:calc(var(--vh) - ${off}px*var(--zh)/var(--zw))}`;
/* drawn smaller or larger: a window or a button counts in its own points then, so the screen and what the phone takes away at the edges are told to it in the same. The skills are a window although they stand on the screen: beside a mouse they keep off the buttons above and below */
css('size-css', `body.sized :is(dialog:not(#hatch),#skill){${edge('--zw', '--unw')}}body.sized>:is(.hud:not(#skill),#banner,#emoP,#btAsk),body.sized #pad>button{${edge('--zh', '--unh')}}
body.sized:not(.touch) #skill${beside(68, 304)}@media (max-width:1196px){body.sized:not(.touch) #skill${beside(68, 394)}}@media (max-width:940px){body.sized:not(.touch) #skill${beside(102, 428)}}`);
css('power-css', `#power .pwPick{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0 4px}#power .pwPick.four{grid-template-columns:repeat(4,1fr)}#power .pwPick+.pwName{margin-top:8px}#power .pwPick button{min-height:44px;padding:4px 6px;border:1.5px solid var(--line);border-radius:12px;background:rgba(251,243,223,.06);font-size:15px;line-height:1.25}#power .pwPick button[aria-pressed=true]{border-color:var(--gold);background:rgba(127,214,196,.26);font-weight:600}
#power .pwRow{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 12px;min-height:44px;padding:7px 0;border-top:1px solid rgba(170,226,232,.2);cursor:pointer}#power .pwRow span{grid-column:1;font-size:14.5px;line-height:1.4;color:rgba(251,243,223,.72)}#power .pwRow input{grid-column:2;grid-row:1/3;width:26px;height:26px;margin:0;accent-color:var(--gold)}#power .pwRow.dull{opacity:.5}
#dark{position:fixed;inset:0;z-index:2147483000;display:none;width:auto;height:auto;margin:0;padding:0;border:0;background:#000;color:#8fa3a0;font:400 16px/1.5 var(--ft);place-items:center;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:default;overflow:hidden}body.dark #dark{display:grid}body.dark>:not(#dark),body.dark>:not(#dark) *{visibility:hidden!important;animation-play-state:paused!important}
#dark .in{display:grid;gap:5px;width:min(320px,calc(var(--vw) - 48px));max-height:100dvh;transform:translate(var(--dx,0),var(--dy,0))}#dark .pw-at{font:300 46px/1.1 var(--ft);color:#b9cbc7;font-variant-numeric:tabular-nums}#dark b{font-weight:500;color:#b9cbc7}#dark .pw-st{color:#7fc4b0}#dark .pw-st.bad{color:#ff7d70;font-weight:600}#dark .hp{height:4px;border-radius:2px;background:#16211f;overflow:hidden;margin:3px 0}#dark .hp i{display:block;height:100%;background:#3f7f62}#dark .pw-got{min-height:24px;font-size:15px}#dark .pw-got .nm+.nm::before{content:' · ';color:#56706b}
#dark .pw-key{margin-top:16px;font-size:14.5px;color:#6d827e}#dark .run{height:3px;border-radius:2px;background:#16211f;overflow:hidden}#dark .run i{display:block;height:100%;width:0;background:#7fc4b0}#dark.on .run i{width:100%;transition:width ${HOLD}ms linear}@media (max-height:460px){#dark .pw-at{font-size:34px}#dark .pw-key{margin-top:6px}#dark .in{gap:2px}}`);

export class Power {
  constructor(h) {
    this.h = h; let q = null; try { q = JSON.parse(localStorage.getItem(KEEP) || 'null'); } catch { /* as it comes */ } this.tidy = new Tidy(h); this.on = settle(q, matchMedia('(pointer: coarse)').matches, matchMedia('(prefers-reduced-motion: reduce)').matches); this.still(); this.dark = false; this.lent = false; this.asked = false /* gone away, and the auto mode has not been looked after yet */; this.owes = false /* back, but not yet told what happened */; this.t = 0; this.touched = performance.now(); this.lock = null; this.lockT = 0; this.name = document.title; this.zero();
    const w = this.w = new Win('power', 'หน้าจอและประหยัดแบต', { fill: () => this.fill() }), go = $('tPow'); this.word = () => { go.lastChild.textContent = this.on.view === 'save' ? 'ประหยัด' : ''; }; this.word(); go.onclick = () => { h.alone('power'); w.show(); };
    const D = this.d = el('div'); D.id = 'dark'; D.setAttribute('role', 'dialog'); D.setAttribute('aria-label', 'พักหน้าจอ'); const box = el('div', 'in'), hp = el('div', 'hp'), run = el('div', 'run'); hp.append(el('i')); run.append(el('i')); this.p = Object.fromEntries(['at', 'who', 'st', 'sum', 'got', 'key'].map(k => [k, el('div', 'pw-' + k)])); box.append(this.p.at, this.p.who, hp, this.p.st, this.p.sum, this.p.got, this.p.key, run); this.hp = hp.firstChild; D.append(box); document.body.append(D);
    const off = () => { clearTimeout(this.holdT); D.classList.remove('on'); }; D.addEventListener('pointerdown', e => { e.preventDefault(); off(); void D.offsetWidth; D.classList.add('on'); this.holdT = setTimeout(() => this.light(), HOLD); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) D.addEventListener(k, off); D.addEventListener('contextmenu', e => e.preventDefault());
    /* the keys belong to the dark screen while it is there */ addEventListener('keydown', e => { if (!this.dark) return; e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return; e.preventDefault(); if (!e.repeat && ['Escape', 'Enter', ' '].includes(e.key)) this.light(); }, true);
    /* a pad tells nobody that it is used: input.js asks here. While it is dark a button brings the picture back, and nothing else gets through */ h.input.on.pad = any => { this.touched = performance.now(); if (!this.dark) return false; if (any) this.light(); return true; };
    addEventListener('resize', () => { if (this.on.win > 1) this.size(); });
    for (const k of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(k, () => { this.touched = performance.now(); }, { capture: true, passive: true }); }
  get safe() { return this.w.shown; }
  get view() { return VIEWS[this.on.view]; }
  /** the game goes on although nobody sees it */
  get goes() { return this.on.back; }
  /** nobody shall hear it now. The first page does not sing on in another tab */
  get mute() { return document.hidden && !(this.on.back && this.on.loud && this.h.playing); }
  keep() { try { localStorage.setItem(KEEP, JSON.stringify(this.on)); } catch { /* until the page is closed */ } }
  /** does the view shake, and is what lies far away soft? */
  still() { this.h.pipe.lens = this.on.blur; this.tidy.set(this.on.tidy); this.h.cam.fix(this.on.lock); this.tidy.lock(this.on.lock); this.h.cam.quiver = this.on.shake ? QUIVER : 0; const V = this.h.vfx; V.mode = EFFECTS.findIndex(e => e[0] === this.on.fx); V.others = this.on.kin; V.me = this.h.F; this.size(); }
  /** the size of the windows and of what stands on the screen */
  size() { const o = this.on, w = Z.w = o.win > 1 && !roomy() ? 1 : o.win, h = Z.h = o.hud, B = document.body; B.classList.toggle('sized', w !== 1 || h !== 1); for (const [k, v] of [['--zw', w], ['--zh', h], ['--unw', unit(w)], ['--unh', unit(h)]]) B.style.setProperty(k, v); this.h.crowd?.chat?.fit?.(); }
  /** a foe fell, and this is what was learnt: q = { v, kind, x, z, share, n: 0 = more for the same one } */
  earned(q) { const h = this.h, K = KINDS[q.kind]; if (!(q.v > 0) || !K || !h.T || h.F.level >= TOP) return; if (this.on.xp && !q.share /* that is told over his own head, all of it at once (people.js) */ && !document.hidden && !this.dark) h.overlay.exp(q.x, heightAt(q.x, q.z) + (K.tall || 0.8) + 0.5, q.z, q.v); if (this.on.xpl) h.crowd?.chat?.learnt({ v: q.v, name: K.name, n: q.n ?? 1, share: !!q.share }); }
  set(k, v) { this.on[k] = v; this.keep(); this.word(); this.still(); if (k === 'view') this.h.tune(); this.lamp(true); this.w.fill(); }
  /** all: back to the first page, not only into another land */
  leave(all) { this.w.close(); if (!all) return; if (document.hidden) this.h.sound.quiet(true); this.light(); this.lent = false; this.zero(); this.lock?.release?.().catch?.(() => { }); this.lock = null; if (document.hidden) document.title = 'หยุดเล่นแล้ว · ' + this.name; }
  begin() { this.zero(); if (document.hidden) this.turn(); /* pressed play and went away */ }

  // ---- what came in meanwhile
  zero() { this.owes = false; this.sum = { at: performance.now(), exp: 0, gold: 0, n: 0, best: [] }; this.was = null; }
  look() { const { F, T } = this.h; if (!T) { this.was = null; return; } const q = { T, lv: F.level, exp: F.exp, need: F.level >= TOP ? 0 : F.need }, w = this.was; if (w && w.T === T) this.sum.exp += gained(w, q); this.was = q; }
  /** an entry of the books (chat.js): what came and what went */
  deal(q) { const S = this.sum; if (q.gold > 0) S.gold += q.gold; for (const k in q.got) { S.n += q.got[k]; if (weigh(k) >= 2) S.best = [k, ...S.best.filter(o => o !== k)].slice(0, 3); } }
  words() { const S = this.sum; return [S.exp >= 1 && `EXP +${num(S.exp)}`, S.gold && `เหรียญ +${num(S.gold)}`, S.n && `ของ ${num(S.n)} ชิ้น`].filter(Boolean); }

  // ---- once a second, on whichever clock the game runs
  update() {
    const now = performance.now(); if (now < this.t) return; this.t = now + 1000; const h = this.h, F = h.F, P = h.P; this.look(); this.lamp(); if (this.owes) this.home(); if (!this.on.told && h.playing && h.T && h.touch() && !document.hidden && h.hud.hintT <= 0.4 && !document.querySelector('dialog[open]')) { this.on.told = true; this.keep(); if (this.on.tidy) h.hud.hint('ปุ่มสกิล สมุด คู่หู และเพื่อน อยู่ในเมนูสามขีดมุมขวาบน', 7); } this.lend();
    if (document.hidden) { const s = `${h.cut ? 'สายหลุด' : !P.hearts ? 'หมดสติ!' : h.auto ? 'ออโต้' : 'เล่นอยู่'} Lv ${F.level} HP ${Math.round(clamp(P.hearts / P.max) * 100)}% · ${this.name}`; if (document.title !== s) document.title = s; }
    if (this.dark) this.paint(); else if (this.on.doze && h.auto && !document.hidden && now - this.touched > this.on.doze * 60000 && !document.querySelector('dialog[open]')) this.dim(); }
  /** the screen of a phone stays lit while the auto mode plays: a phone that falls asleep stops the game */
  lamp(now) {
    const want = !document.hidden && this.h.playing && (this.dark || (this.on.lamp && this.h.auto && this.h.P.hearts)); if (!want) { this.lock?.release?.().catch?.(() => { }); this.lock = null; return; }
    if (this.lock || this.asks || !navigator.wakeLock || (!now && performance.now() < this.lockT)) return; this.asks = true; this.lockT = performance.now() + 20000; navigator.wakeLock.request('screen').then(l => { this.lock = l; l.addEventListener('release', () => { if (this.lock === l) this.lock = null; }); }, () => { /* the battery is nearly empty, or it is not allowed */ }).finally(() => { this.asks = false; }); }

  // ---- the dark screen
  dim() { const h = this.h; if (this.dark || !h.playing || h.moving) return; h.alone(); h.input.still(); this.zero(); this.dark = true; document.body.classList.add('dark'); /* over everything, also over a window that opens by itself */ this.p.key.textContent = h.input.touch ? 'แตะหน้าจอค้างไว้เพื่อกลับมาเล่น' : 'กด Esc หรือกดเมาส์ค้างไว้เพื่อกลับมาเล่น'; this.paint(); this.lamp(true); h.pace(); }
  light() { clearTimeout(this.holdT); this.d.classList.remove('on'); if (!this.dark) return; this.dark = false; this.touched = performance.now(); document.body.classList.remove('dark'); this.h.input.still(); this.h.pace(); this.lamp(true); this.owes = true; this.home(); $('view').focus(); }
  paint() {
    /* a window that opens by itself would take the finger away from the dark screen */ if (document.querySelector('dialog[open]')) this.h.alone();
    const h = this.h, F = h.F, P = h.P, S = this.sum, p = this.p, put = (e, s) => { if (e.textContent !== s) e.textContent = s; }, d = new Date(), m = d.getMinutes(); put(p.at, `${d.getHours()}:${String(m).padStart(2, '0')}`); const pc = F.level >= TOP ? '' : ` · EXP ${(Math.floor(F.exp / F.need * 1000) / 10).toFixed(1)}%`; put(p.who, `${h.T?.name || F.cls.name} เลเวล ${F.level}${pc}`); this.hp.style.width = Math.round(clamp(P.hearts / P.max) * 100) + '%';
    p.st.classList.toggle('bad', !P.hearts || !!h.cut); put(p.st, h.cut ? 'สายหลุด กำลังต่อเซิร์ฟเวอร์ใหม่' : !P.hearts ? 'หมดสติแล้ว กลับมากดปุ่มกลับจุดเซฟ' : h.stall.grab ? `กำลังเฝ้าร้านที่${h.land.name}` : h.rooms?.grab ? `นั่งอยู่ในห้องแชทที่${h.land.name}` : h.auto ? `ออโต้กำลังเล่นอยู่ที่${h.land.name}` : `ยืนอยู่ที่${h.land.name} ออโต้ปิดอยู่`); put(p.sum, [span((performance.now() - S.at) / 1000), ...this.words()].join(' · ')); const k = S.best.join(); if (k !== this.bestOf) { this.bestOf = k; p.got.replaceChildren(...S.best.map(q => named(q))); }
    /* the letters wander a little: nothing burns into the screen */ this.d.style.setProperty('--dx', Math.round(Math.sin(m * 2.1) * 14) + 'px'); this.d.style.setProperty('--dy', Math.round(Math.cos(m * 1.3) * 22) + 'px'); }

  // ---- another tab, another window, and back again
  turn() {
    const h = this.h, off = document.hidden; h.sound.quiet(this.mute, off && this.goes && h.playing); if (off) { h.input.still(); if (!this.dark && !this.owes) this.zero(); this.look(); if (this.goes && h.playing && (h.auto || this.on.hand) && !h.stall.stays && !h.snare.grab && !h.barter.safe) h.alone(); /* a window left open would hold the auto mode back */ this.asked = true; this.lend(); this.t = 0; }
    else { this.asked = false; document.title = this.name; this.touched = performance.now(); this.owes = true; this.home(); this.lamp(true); }
    h.pace(); }
  /** the auto mode takes over from somebody who went away. Not yet while another land is on its way, a trade is open or he lies on the ground: then a little later (update). Who sat down before he left wants to rest, and does */
  lend() { const h = this.h; if (!this.asked || !document.hidden) return; if (!this.goes || !this.on.hand || h.auto || this.lent) { this.asked = false; return; } if (!h.playing || !h.T || h.busy || h.cut || !h.P.hearts || h.P.sit || h.stall.stays || h.snare.grab || h.barter.safe || document.querySelector('dialog[open]')) return; this.asked = false; h.actions.auto(); this.lent = h.auto; }
  /** back in front of the picture: the auto mode that was lent goes, and what happened is told. Not while the line is down: then that is what there is to read */
  home() { const h = this.h; if (h.cut || this.dark || document.hidden) return; this.owes = false; if (this.lent && h.auto) h.actions.auto(); this.lent = false; this.tell(); }
  /** what happened while nobody looked */
  tell() { const h = this.h, S = this.sum, s = (performance.now() - S.at) / 1000; this.look(); const L = this.words(); if (h.playing && h.T && s > LONG && L.length) h.hud.hint(`ระหว่าง ${span(s)}ที่ไม่ได้ดู ได้ ${L.join(' ')}`, 7); this.zero(); }

  // ---- the window
  fill() {
    const h = this.h, o = this.on, b = this.w.body, pick = (L, k, four) => { const r = el('div', 'pwPick' + (four ? ' four' : '')); for (const [v, t] of L) { const c = button(t, () => this.set(k, v)); c.dataset.f = k + v; c.setAttribute('aria-pressed', o[k] === v); r.append(c); } return r; }, row = (k, name, what, off) => { const r = el('label', 'pwRow' + (off ? ' dull' : '')), i = document.createElement('input'); i.type = 'checkbox'; i.checked = o[k]; i.disabled = !!off; i.onchange = () => this.set(k, i.checked); r.append(el('b', '', name), el('span', '', what), i); return r; };
    if (h.touch()) b.append(el('h3', '', 'ปุ่มบนจอ'), row('tidy', 'หน้าจอโล่ง', 'เหลือแต่ปุ่มที่ใช้เล่น ปุ่มอื่นและช่องลัดที่ว่างอยู่ในเมนูสามขีดกับกระเป๋า'));
    b.append(el('h3', '', 'ขนาดหน้าต่างและปุ่ม'), el('p', 'pwName', 'หน้าต่าง เช่นกระเป๋า สกิล ตลาด'), pick(SIZES.filter(s => s[0] <= 1 || roomy()), 'win', roomy()), el('p', 'pwName', 'ปุ่ม แชท และข้อความบนจอ'), pick(SIZES.filter(s => s[0] <= 1), 'hud'));
    b.append(el('h3', '', 'EXP ที่ได้ต่อตัว'), row('xp', 'ตัวเลขบนจอ', 'ขึ้นเหนือมอนสเตอร์ตอนล้มได้'), row('xpl', 'บอกในแชท', 'อยู่ในแท็บของ ตัวชนิดเดียวกันรวมเป็นบรรทัดเดียว'));
    b.append(el('h3', '', 'ภาพ'), pick(Object.entries(VIEWS).map(([k, v]) => [k, v.name]), 'view'), el('p', 'dim', this.view.what), row('blur', 'เบลอฉากหลัง', 'ชัดเฉพาะรอบตัวละคร ถ้าดูนานแล้วเวียนหัวให้ปิด ฉากจะชัดทั้งจอ'), row('lock', 'ล็อกมุมกล้อง', 'มุมนิ่งแบบเกม 2.5D ลากแล้วกล้องไม่หมุน กดปุ่มหมุนกล้อง (บนคอมกด Q E) หมุนได้ทีละ 90 องศา'), row('shake', 'จอสั่นตอนสู้', 'สั่นเบา ๆ ตอนโดนท่าหนัก ถ้าตาลายให้ปิด จอจะนิ่งตลอด'));
    b.append(el('h3', '', 'เอฟเฟกต์สกิล'), pick(EFFECTS, 'fx'), el('p', 'dim', 'วงแดงเตือนท่าใหญ่ ท่าของมอนสเตอร์ และตัวเลขดาเมจยังเห็นเหมือนเดิมเสมอ'), row('kin', 'ลดเฉพาะของคนอื่น', 'สกิลของเรายังสวยเต็มเหมือนเดิม ลดเฉพาะของผู้เล่นอื่นและเพื่อนร่วมทาง', o.fx === 'full'));
    b.append(el('h3', '', 'พักหน้าจอ'), el('p', 'dim', 'จอมืดเหลือแค่สถานะ เกมไม่วาดภาพเลยจึงประหยัดแบตที่สุด ตัวละครยังเล่นต่อ')); const a = el('div', 'acts'), idle = !h.auto && h.playing && h.T && h.P.hearts && !h.stall.stays; if (idle) a.append(button('เปิดออโต้แล้วพักหน้าจอ', () => { h.actions.auto(); this.dim(); }, 'main')); a.append(button('พักหน้าจอ', () => this.dim(), idle ? '' : 'main', !h.playing)); b.append(a, el('p', '', 'พักให้เองเมื่อเปิดออโต้แล้วไม่ได้แตะจอนาน'), pick(DOZE, 'doze', true), row('lamp', 'กันจอดับระหว่างออโต้', 'ถ้าจอมือถือดับ เกมจะหยุดไปด้วย'));
    b.append(el('h3', '', 'ตอนดูแท็บหรือหน้าจออื่น'), row('back', 'เกมเล่นต่อ', 'ไม่วาดภาพระหว่างนั้น จึงกินเครื่องน้อยลงมาก รูปลำโพงบนแท็บบอกว่าเกมยังทำงานอยู่'), row('hand', 'เปิดออโต้ให้เอง', 'เปิดตอนสลับออก และปิดให้ตอนกลับมา ถ้านั่งพักอยู่จะนั่งต่อ', !o.back), row('loud', 'เปิดเสียงไว้', 'ได้ยินเพลงและเสียงสู้จากแท็บอื่น ถ้าปิดไว้ เกมยังเล่นต่อแบบเงียบ', !o.back)); const z = sizes(); if (z) b.append(el('p', 'dim', z)); }
}
