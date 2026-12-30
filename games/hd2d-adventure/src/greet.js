// The window of the welcome set (welcome.js): what a new traveller looks like in it, what it does for him, and one button that puts all of it on. Whoever plays
// without an account sees the same and is shown the way to one. It opens by itself once, when nothing else is going on; after that it waits in the box of presents.
import { ITEMS, JOBS, PRO, item, base, look, sheet, don, give, words, label, attire } from './items.js';
import { waits, setOf, better } from './welcome.js';
import { served, account } from './online.js';
import { paint, ready } from './look.js';
import { plate } from './shops.js';
import { el, css, $, button, Win } from './ui.js';
import { AURA } from './kinds.js';

css('greet-css', `#greet{width:min(620px,calc(var(--vw) - 16px));margin:auto}#greet .wb{padding:16px 16px 12px;outline:0}#greet p{margin:0;font-size:15px;line-height:1.5}.grTop{display:grid;grid-template-columns:156px minmax(0,1fr);gap:14px;align-items:stretch}.grFig{display:grid;place-items:end center;min-height:184px;border-radius:16px;background:radial-gradient(ellipse 44px 9px at 50% calc(100% - 17px),rgba(6,30,38,.5),transparent),radial-gradient(circle at 50% 42%,#fff3bf66,transparent 46%),radial-gradient(circle at 50% 40%,#5fb0b8,#246073 76%)}.grFig canvas{display:block;width:150px;height:171px;image-rendering:pixelated}
.grSay h3{margin:0 0 3px;color:#0f6f68;font-size:18.5px;line-height:1.35;font-weight:600}.grUp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0 0;padding:0;list-style:none}.grUp li{display:grid;padding:4px 11px 5px;border:1.5px solid #b5e2e4;border-radius:13px;background:rgba(255,255,255,.76);font-size:13.5px;line-height:1.4;color:rgb(var(--ir)/.9)}.grUp b{font-size:17px;font-weight:600;color:var(--good);white-space:nowrap}.grUp s{margin-right:5px;color:rgb(var(--ir)/.78);font-size:14px;font-weight:500;text-decoration:none}.grUp s::after{content:" →"}.grUp .xp{grid-column:1/3;border-color:#ecc55c;background:linear-gradient(90deg,#fff6d3,#fffdf2)}.grUp .xp b{color:#8a4b00;white-space:normal}
.grSet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:12px 0 0;padding:0;list-style:none}.grSet li{display:flex;align-items:center;gap:9px;min-width:0;padding:6px 9px;border:1.5px solid #b5e2e4;border-radius:14px;background:rgba(255,255,255,.72);font-size:15px;font-weight:600;line-height:1.35}.grSet li>span:last-child{min-width:0;display:grid}.grSet small{font-size:13.5px;font-weight:400;color:rgb(var(--ir)/.86)}
#greet .wf{max-height:none;border-color:#a9dbe0;background:linear-gradient(180deg,rgba(255,255,255,.66),rgba(214,240,243,.66));padding:10px 16px 13px}#greet .wf .acts{display:flex;gap:9px;margin:0}#greet .wf .main{flex:1 1 auto;min-height:48px;border-radius:24px;font-size:17px}#greet .wf .later{flex:none;min-height:48px;border-radius:24px}#greet .no{margin:0 0 8px;padding:5px 12px 6px;border-radius:12px;background:#fff0d2;color:#6b3b00}#greet .no:empty{display:none}
@media (max-width:560px){#greet .wb{padding:14px 12px 10px}.grTop{grid-template-columns:104px minmax(0,1fr);gap:10px}.grFig{min-height:128px;align-self:start}.grFig canvas{width:100px;height:114px}.grSay h3{font-size:17px}#greet .grSay p{font-size:14.5px}.grUp{grid-column:1/3;margin:0}.grSet{margin-top:9px;gap:6px}.grSet li{padding:5px 7px;gap:7px;font-size:14px;align-items:flex-start}#greet .wf{padding:9px 12px 11px}}
@media (max-width:560px) and (max-height:700px){.grSet small{display:none}.grSet li{align-items:center}}
@media (max-height:460px) and (min-width:561px){#greet{width:min(800px,calc(var(--vw) - 12px))}#greet .wb{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px;padding:12px 13px 8px;align-items:start}.grTop{grid-template-columns:104px minmax(0,1fr);gap:10px}.grFig{min-height:128px;align-self:start}.grFig canvas{width:100px;height:114px}.grSay h3{font-size:16.5px}#greet .grSay p{font-size:14px;line-height:1.4}.grUp{grid-column:1/3;margin:0;gap:5px}.grUp li{padding:2px 10px 3px}.grUp b{font-size:15.5px}.grSet{grid-template-columns:minmax(0,1fr);margin:0;gap:5px}.grSet li{padding:3px 9px;font-size:14.5px}.grSet small{font-size:13px}#greet .wf{padding:6px 13px 8px}#greet .wf :is(.main,.later){min-height:42px}}`);

const NAMES = { hat: 'หมวก', arm: 'อาวุธ', armor: 'ชุด', shoes: 'รองเท้า' }, SEEN = 'phasai-greet' /* whom this browser has shown it to by itself */, p = (t, c = '') => el('p', c, t);
const met = { L: [], has(id) { try { const L = JSON.parse(localStorage.getItem(SEEN)); if (Array.isArray(L)) this.L = L; } catch { /* then only as long as this page lives */ } return this.L.includes(id); }, add(id) { this.L = [...this.L.filter(k => k !== id), id].slice(-20); try { localStorage.setItem(SEEN, JSON.stringify(this.L)); } catch { /* see above */ } } };

export class Greet {
  constructor(h) {
    this.h = h; this.t = 0; this.idle = 0; this.shut = false; this.wait = false; this.why = ''; this.fig = null;
    const w = this.w = new Win('greet', 'ชุดต้อนรับนักเดินทาง', { fill: w => this.fill(w), closed: () => { this.fig = null; this.shut = true; } }); w.d.classList.add('pastel'); w.body.tabIndex = -1; }
  /** plays without an account, where there are accounts */
  get guest() { return served && !account.name; }
  /** is it still his to have? */
  get due() { const h = this.h; return h.who === 'me' && waits(h.T, h.F.level); }
  get safe() { return this.w.shown; }
  begin() { this.shut = false; this.idle = 0; this.why = ''; this.wait = false; }
  leave() { this.w.close(); }
  open() { const h = this.h; if (!this.due || !h.playing || h.moving) return; h.alone('greet'); this.why = ''; this.w.show(); }

  /** he in the set: how he looks, and his numbers before and after */
  after() { const T = this.h.T, n = { ...T, bag: { ...T.bag }, show: null }; for (const k of setOf(T)) { give(n, k); if (better(n, k, this.h.F.level)) don(n, k); } return n; }
  fill(w) {
    const h = this.h, T = h.T, B = w.body; if (!this.due) return void queueMicrotask(() => w.close()); const lv = h.F.level, n = this.after(), a = sheet(T, lv, true), b = sheet(n, lv, true), top = el('div', 'grTop'), fig = el('div', 'grFig'), c = el('canvas'), say = el('div', 'grSay'), up = el('ul', 'grUp'), set = el('ul', 'grSet');
    c.width = 100; c.height = 114; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'ภาพตัวละครของคุณตอนใส่ครบชุด'); fig.append(c); this.fig = { c, q: { ...look({ ...n, show: null }), dress: attire(n) }, was: -1 };
    say.append(el('h3', '', this.guest ? 'สมัครบัญชี รับชุดนี้ฟรี' : 'ชุดนักเดินทางมืออาชีพ'), p(this.guest ? 'สมัครใช้แค่ชื่อกับรหัสผ่าน ตัวละครนี้ย้ายเข้าบัญชีให้เลย และเล่นต่อได้จากทุกเครื่อง' : 'ของขวัญต้อนรับ ใส่แล้วแข็งแกร่งขึ้นและเก็บเลเวลไวขึ้น'));
    const row = (name, was, now, cls = '') => { const li = el('li', cls, name), v = el('b'); if (was) v.append(el('s', '', was)); v.append(now); li.append(v); up.append(li); }; for (const k of ['atk', 'hp']) { const i = a.findIndex(r => r.k === k); if (a[i].text !== b[i].text) row(a[i].name.replace(' สูงสุด', ''), a[i].text, b[i].text); } const some = setOf(T).filter(k => item(k).pro).length * Math.round(PRO.up * 100); if (lv < PRO.until) row(`EXP จากมอนสเตอร์ ก่อนถึงเลเวล ${PRO.until}`, '', `+${some}% เมื่อใส่ครบชุด`, 'xp');
    for (const k of setOf(T)) { const li = el('li'), t = el('span'); t.append(label(k), el('small', '', `${NAMES[item(k).slot]} ${words(k, T).replace(/ EXP จากมอนสเตอร์.*$/, '')}`)); li.append(plate(k, 'sm'), t); set.append(li); }
    top.append(fig, say); if (matchMedia('(max-width:560px),(max-height:460px)').matches) top.append(up); else say.append(up); B.append(top, set);
    const acts = el('div', 'acts'); w.foot.append(p(this.why, 'no')); acts.append(this.guest ? button('ไปสมัครบัญชี', () => this.join(), 'main') : button(this.wait ? 'กำลังรับ' : 'รับและสวมทั้งชุด', () => this.take(), 'main', this.wait), button('ไว้ก่อน', () => w.close(), 'later')); w.foot.append(acts); }
  take() {
    if (this.wait) return; const h = this.h; this.wait = true; this.why = ''; this.w.fill(); h.ask('welcome', [], r => {
      this.wait = false; if (!r || typeof r === 'string') { this.why = r || 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'; return this.w.fill(); } h.T.show = null; /* what was being tried on is known to this page only */ this.w.close(); const P = h.P, all = setOf(h.T).every(k => h.T[item(k).slot] === k); h.sound.chest(); h.sound.chime(2); h.vfx.ring(P.x, P.y, P.z, 1.6, AURA.gold, 0.5); h.vfx.motes(P.x, P.y, P.z, 0.7, AURA.gold, 20, 2.6); h.change(); h.note(); h.post.count(); h.hud.banner('ชุดนักเดินทางมืออาชีพ', AURA.gold.css, 2.6); h.hud.hint(!all ? 'ได้ครบชุดแล้ว ชิ้นไหนที่ของเดิมดีกว่ายังใส่ของเดิมให้ ดูชุดใหม่ได้ในกระเป๋า' : h.F.level < PRO.until ? `สวมครบชุดแล้ว ถอดหรือเปลี่ยนได้ในกระเป๋า ยิ่งใส่หลายชิ้น EXP ยิ่งเพิ่มจนถึงเลเวล ${PRO.until}` : 'สวมครบชุดแล้ว ถอดหรือเปลี่ยนได้ในกระเป๋า', 8); }); }
  /** the form is on the first page: what is played here is written down on the way there */
  join() { const h = this.h; this.w.close(); h.quit(); setTimeout(() => { if (!h.playing) h.door.win.show('new'); }, 500); }
  /** by itself only when he has stood in the world for a moment, with no window, no fight and nothing being said. Somebody without an account has found his feet first, and is asked once */
  update(g, dt) {
    if (this.fig) { this.t += dt; const F = this.fig, f = Math.floor(this.t * 8), d = Math.floor(this.t / 1.5) % 8, i = f * 8 + d; if (F.was !== i) { const G = F.c.getContext('2d'); G.clearRect(0, 0, 100, 114); if (paint(G, F.q, 'idle', f, d, 2, 50, 100)) F.was = i; else if (!F.ask) { F.ask = true; ready(F.q).catch(() => { }).then(() => { F.ask = false; }); } } }
    const h = this.h, now = this.due; if (now !== this.had) { this.had = now; h.post.count(); if (!now) this.w.close(); } if (this.shut || !now || h.quietly) return; const free = h.playing && !h.busy && !h.moving && h.P.hearts > 0 && h.P.state === 'ground' && !document.hidden && !h.crowd.chat?.on && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]') && !/\b(dark|menu|crowned|lying)\b/.test(document.body.className) && !h.arena.mobs.some(m => m.alive && m.target === h.F); this.idle = free ? this.idle + dt : 0; if (this.idle < (h.hud.hintT > 0.4 ? 5 : 1.6)) return; /* what is being said can be read first, but one hint after the other does not hold it up for ever */
    if (this.guest && h.F.level < 2) return; if (met.has(h.T.id)) { this.shut = true; return; } this.open(); if (!this.w.shown) return; met.add(h.T.id); this.w.body.focus({ preventScroll: true }); /* so that a key meant for the game presses nothing */ }
}
