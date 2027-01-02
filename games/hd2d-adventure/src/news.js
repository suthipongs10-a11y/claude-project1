// Tells everybody what is new. Whoever is on when the server comes back with a newer game sees a banner and a line in the chat at once, and gets the list of the new game, though
// his page is still the old one; whoever comes later finds the window open by itself, once. After that it lies in the menu. The texts: news_list.js.
import { NEWS } from './news_list.js';
import { el, css, $, button, Win } from './ui.js';

css('news-css', `#news{width:min(560px,calc(var(--vw) - 16px));margin:auto}#news .wb{padding:14px 18px 12px;outline:0}#news h3{margin:0;color:#0f6f68;font-size:19px;line-height:1.4;font-weight:600}#news time{display:block;margin:0 0 7px;font-size:14px;color:rgb(var(--ir)/.86)}#news ul{display:grid;gap:7px;margin:0;padding:0;list-style:none}#news li{position:relative;padding:7px 12px 8px 30px;border:1.5px solid #b5e2e4;border-radius:14px;background:rgba(255,255,255,.76);font-size:15.5px;line-height:1.5}#news li::before{content:"";position:absolute;left:12px;top:16px;width:8px;height:8px;border-radius:50%;background:#35a99c}
#news section+section{margin-top:16px;padding-top:13px;border-top:1.5px solid #b5e2e4}#news section+section h3{font-size:17px}#news section+section li{border:0;background:none;padding:1px 0 1px 20px;font-size:15px}#news section+section li::before{left:4px;top:10px;width:6px;height:6px}#news .wf{padding:10px 18px 13px}#news .wf .acts{display:flex;gap:9px;margin:0}#news .wf button{min-height:46px;border-radius:23px}#news .wf .main{flex:1 1 auto;font-size:17px}#menu #tNews b{width:9px;height:9px;min-width:0;padding:0;border-radius:50%;background:var(--red);display:none}#menu #tNews.new b{display:inline-block}
@media (max-height:460px){#news .wb{padding:9px 14px 8px}#news li{padding-top:4px;padding-bottom:5px}#news li::before{top:13px}#news .wf{padding:6px 14px 8px}#news .wf button{min-height:42px}}`);

const SEEN = 'phasai-news', SHOWN = 4;
/** what came over the line, if it is a list of news at all */
export const whole = L => Array.isArray(L) && L.length > 0 && L.every(q => Number.isSafeInteger(q?.id) && typeof q.t === 'string' && Array.isArray(q.L));
export class News {
  constructor(h) {
    this.h = h; this.L = NEWS; this.idle = 0; this.newer = false; this.last = 0; try { this.last = +localStorage.getItem(SEEN) || 0; } catch { /* then it shows itself again next time */ }
    const w = this.w = new Win('news', 'มีอะไรใหม่', { fill: w => this.fill(w) }); w.d.classList.add('pastel'); w.body.tabIndex = -1; $('tNews').onclick = () => this.open(); this.dot(); }
  get fresh() { return this.L[0].id > this.last; }
  dot() { $('tNews').classList.toggle('new', this.fresh); }
  read() { this.idle = 0; this.last = Math.max(this.last, this.L[0].id); try { localStorage.setItem(SEEN, this.last); } catch { /* see above */ } this.dot(); }
  begin() { this.idle = 0; /* who is brand new has nothing to compare it with */ if (!this.last && this.h.who === 'me' && this.h.T && this.h.F.level < 2 && this.h.quest.lesson) this.read(); }
  leave() { this.w.close(); }
  open() { const h = this.h; if (!h.playing || h.moving) return; h.alone('news'); this.w.show(); this.read(); this.w.body.focus({ preventScroll: true }); /* so that a key meant for the game presses nothing */ }
  /** the server has a newer game than this page: what it brings is asked for from there. Whatever comes back, he hears that there is one */
  async came(build) {
    if (this.newer && (!build || this.newer === build)) return; this.newer = build || true; let L = null; try { L = (await import(`./news_list.js?b=${encodeURIComponent(build || Date.now())}`)).NEWS; } catch { /* only the bare word then */ }
    if (whole(L) && L[0].id > this.L[0].id) { this.L = L; this.dot(); this.idle = -9; /* the banner has the first word */ } const c = this.h.crowd; c.chat.line(null, 'เกมมีรุ่นใหม่แล้ว โหลดหน้านี้ใหม่เพื่ออัปเดต'); if (this.fresh) c.herald.tell({ n: '', k: 'say', v: `อัปเดตเกมแล้ว ${this.L[0].t}` }); if (this.w.shown) this.w.fill();
    /* whoever lets it run for days has not seen that line, and an old page goes wrong in small ways (a hat that changes back): said again every quarter of an hour */ clearInterval(this.nag); this.nag = setInterval(() => { if (this.h.playing) { c.chat.line(null, 'เกมมีรุ่นใหม่แล้ว โหลดหน้านี้ใหม่เพื่ออัปเดต'); c.herald.tell({ n: '', k: 'say', v: 'เกมมีรุ่นใหม่แล้ว โหลดหน้านี้ใหม่เพื่ออัปเดต' }); } }, 900000); }
  fill(w) {
    for (const q of this.L.slice(0, SHOWN)) { const s = el('section'), t = el('time', '', new Date(q.day + 'T12:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })), u = el('ul'); t.dateTime = q.day; for (const l of q.L) u.append(el('li', '', l)); s.append(el('h3', '', q.t), t, u); w.body.append(s); }
    const a = el('div', 'acts'); if (this.newer) a.append(button('โหลดเกมรุ่นใหม่', () => this.load(), 'main'), button('ไว้ก่อน', () => w.close())); else a.append(button('เข้าใจแล้ว', () => w.close(), 'main')); w.foot.append(a); }
  /** what was played is written down on the way out */
  load() { this.w.close(); this.h.quit(); setTimeout(() => location.reload(), 700); }
  /** by itself only when nothing else is going on: no window, no fight, no auto mode, nobody writing */
  update(g, dt) {
    const h = this.h; if (!this.fresh || h.quietly) return; const free = h.playing && !h.busy && !h.moving && !h.auto && h.P.hearts > 0 && h.P.state === 'ground' && !document.hidden && !h.crowd.chat?.on && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]') && !/\b(dark|menu|crowned|lying)\b/.test(document.body.className) && !h.arena.mobs.some(m => m.alive && m.target === h.F);
    this.idle = free ? this.idle + dt : Math.min(this.idle, 0); if (this.idle > 2.5) this.open(); }
}
