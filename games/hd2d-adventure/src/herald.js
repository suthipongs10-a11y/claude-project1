// The herald: a soul crystal that fell, something refined to the last step, a boss brought down. Everybody who has the game open reads it, as a line
// in the chat and for some seconds as a narrow ribbon at the top, where nobody fights. One after the other, and never over a window, over the
// letters of a victory or, on a phone, over the bar of a boss. The line of crowd.js carries it; alone one reads one's own.
// What the people who run the game have to say ('say') comes the same way, but goes first, stays until it can be read, and nobody can mute it.
import { el, css, $, pic } from './ui.js';
import { label } from './items.js';
import { weigh } from './chat.js';
import { parts, words } from './deeds.js';

const STAY = 5.5, BRIEF = 3 /* seconds, and how long if others wait */, MOST = 5, OLD = 45 /* seconds after which it is no news any more */, WAITS = 300 /* the same for an announcement: a fight against a boss may last */;
/** how long an announcement stays: 7 seconds, up to 14 for a long one */
const reads = s => Math.min(14, Math.max(7, 4 + [...s].length / 15)), team = q => q.k === 'say';

css('cry-css', `#cry{align-self:center;max-width:100%;box-sizing:border-box;display:none;padding:3px 14px 4px;border-radius:12px;background:rgba(14,14,20,.8);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 62%,transparent),0 0 14px color-mix(in srgb,var(--c) 30%,transparent);font-size:15px;line-height:1.5;color:#fbf3df;text-wrap:balance;opacity:0;translate:0 -8px;transition:opacity .35s,translate .35s}#cry.on{display:block}#cry.in{opacity:1;translate:none}#cry b.n{font-weight:600;color:#ffe2a0}#cry em{display:inline-block;margin-right:6px;padding:0 7px;border-radius:8px;background:color-mix(in srgb,var(--c) 26%,transparent);color:var(--c);font:600 12.5px/19px var(--ft)}#cry b.foe,#chat li b.foe{font-weight:600;color:#ff9a8c}
.touch #cry{font-size:13.5px;padding:2px 9px 3px}.touch #cry em{display:none}#chat li.w-cry em{color:#ffd76a;box-shadow:inset 0 0 0 1px rgba(255,215,106,.45)}#chat li.w-cry b.n{font-weight:600;color:#ffe2a0}#chat:not(.on) li.w-cry{-webkit-line-clamp:3}.touch #chat:not(.on) li.w-cry em{display:none}.touch #chat:not(.on) li.w-cry .it{display:inline}
/* on a phone held upright it stands where the lines of the chat are, and they wait; on one held sideways between the purse and the buttons, if there is room */
.touch:has(#cry.on) #combo{visibility:hidden}@media (orientation:landscape){.touch #cry{position:absolute;top:-2px;left:calc(382px - 50vw);width:calc(var(--vw) - 404px);max-width:none;text-align:center}}@media (orientation:landscape) and (max-width:760px){.touch #cry{display:none}}
@media (orientation:portrait){.touch #cry{position:fixed;left:128px;top:calc(var(--tb,168px) + 4px);width:calc(var(--vw) - 144px);max-width:none;text-align:center;background:rgba(14,14,20,.9)}.touch:has(#cry.on) #chat:not(.on) ol{visibility:hidden}}@media (orientation:portrait) and (max-height:720px){.touch:has(#uses button) #cry{top:133px}.touch:has(#uses button):has(#cry.on) #tasks{visibility:hidden}}
/* an announcement: wider, brighter, on as many lines as it needs. On a small phone it takes the place of the errands for as long as it stays */
#cry.say{width:max-content;max-width:min(640px,max(300px,calc(var(--vw) - 640px)));padding:6px 18px 7px;border-radius:14px;background:rgba(18,24,14,.92);font-weight:500;overflow-wrap:anywhere}#cry.say span{color:#f6ffd2}#cry.say em,#chat li.say em{display:inline-block!important;background:#dcff5e!important;box-shadow:none!important;color:#1c2a05!important;text-shadow:none}#chat li.say span{color:#e9ff96;font-weight:500}
.touch #cry.say{max-width:none;padding:4px 10px 5px;line-height:1.42}.touch #cry.say.long{font-size:12.5px;line-height:1.35;padding:3px 8px 4px}.touch #cry.say em{margin-right:5px;padding:0 6px;font-size:11.5px;line-height:17px}.touch #chat:not(.on) li.say{display:-webkit-box;-webkit-line-clamp:3;height:auto;max-height:var(--rm,69px);box-sizing:border-box;white-space:normal;line-height:21px}
@media (orientation:landscape){.touch #cry.say{top:-6px;width:calc(var(--vw) - 404px)}.touch.gifts #cry,.touch.gifts #cry.say{width:calc(var(--vw) - 456px)}.touch.tight #chat:not(.on) li.say{display:block;height:25px;white-space:nowrap}}
@media (orientation:landscape) and (max-width:760px){.touch:has(#cry.say.on) #top{left:128px;top:112px;transform:none;width:min(300px,calc(var(--vw) - 394px))}.touch #cry.say.on{display:block;position:static;width:100%!important}.touch:has(#cry.say.on) :is(#tasks,#chat:not(.on) ol){visibility:hidden}}@media (orientation:landscape) and (max-width:620px){.touch:has(#cry.say.on) #top{width:calc(var(--vw) - 358px)!important}}
@media (orientation:portrait){.touch #cry.say{left:122px;width:calc(var(--vw) - 134px)}}@media (orientation:portrait) and (max-height:720px){.touch #cry.say{top:134px}.touch:has(#cry.say.on) #tasks{visibility:hidden}}`);

export class Herald {
  constructor(h, c) { Object.assign(this, { h, c, L: [], q: null, t: 0, tick: 0, unsent: [] }); this.box = el('div'); this.box.id = 'cry'; this.box.setAttribute('role', 'status'); $('boss').after(this.box); c.net.on('news', q => this.hear(q)); }
  /** something of mine that is worth it: k and v as in deeds.js */
  cry(k, v) { const h = this.h; if (!h.T || h.who !== 'me' || k === 'say' || !parts(k, v)) return; this.tell({ n: h.T.name, k, v, mine: true }); if (this.c.net.state !== 'none' && !this.c.net.news(k, v)) { this.unsent.push({ k, v, at: performance.now() }); this.unsent = this.unsent.slice(-3); } }
  /** the server tells the others of it, and here it is said by the page */
  mine(k, v) { if (this.h.T && parts(k, v)) this.tell({ n: this.h.T.name, k, v, mine: true }); }
  /** what came over the line: { n: name, k, v, peer } */
  hear(q) { const chat = this.c.chat, s = this.h.sound; if (!parts(q.k, q.v)) return; if (team(q)) { if (q.peer) return; /* only the server speaks without a page of its own: from anybody else it is a lie */ this.tell(q); if (this.h.playing) { s.tone(1047, 1047, 0.16, 0.035, 'sine'); s.tone(1568, 1568, 0.4, 0.035, 'sine', 0.13); } return; } if (chat.muted.has(q.n) || chat.deaf.has(q.peer)) return; this.tell(q); if (this.h.playing) s.tone(1320, 1320, 0.12, 0.02, 'sine'); }
  tell(q) { q.at = performance.now(); this.c.chat.news(q, this.bits(q)); if (team(q)) this.L.splice(this.L.filter(team).length, 0, q); /* before all news, after what was said before it */ else this.L.push(q); if (this.L.length > MOST) { const i = this.L.findIndex(o => !team(o)); this.L.splice(Math.max(0, i), 1); } }
  bits(q) { return parts(q.k, q.v).map(([t, s]) => { if (t === 'it') { const e = el('b', `it r${weigh(s)}`); e.append(pic(s), label(s)); return e; } return t ? el('b', t, s) : el('span', '', s); }); }
  /** is there room for it, and does anybody look? */
  get free() { const h = this.h, B = document.body.classList, on = id => !!$(id)?.classList.contains('on'); return h.playing && !document.hidden && !B.contains('dark') /* somebody has to see it */ && !B.contains('crowned') && !B.contains('menu') && !document.querySelector('dialog[open]') && !(h.input.touch && (on('boss') || on('deeds') || on('chat') || B.contains('lying'))); }
  update(dt) {
    if ((this.tick += dt) < 0.1) return; const d = this.tick, b = this.box, now = performance.now(); this.tick = 0; if (this.unsent.length && this.c.net.up) for (const q of this.unsent.splice(0)) if (now - q.at < OLD * 1000) this.c.net.news(q.k, q.v);
    if (this.q) { this.t += d; const say = team(this.q), stay = say ? reads(this.q.v) : this.L.length ? BRIEF : STAY; if (this.t > stay || !this.free) b.classList.remove('in'); if (this.t > stay + 0.5 || !this.free) { b.classList.remove('on'); if (this.t < (say ? stay * 0.6 : 2) && !this.free) this.L.unshift(this.q); /* cut off before anybody could read it: once more later */ this.q = null; this.t = 0; } return; }
    if (!this.L.length || (this.t += d) < 0.3 || !this.free) return; let q = null; while (!q && this.L.length) { q = this.L.shift(); if (now - q.at > (team(q) ? WAITS : OLD) * 1000) q = null; } if (!q) return;
    this.q = q; this.t = 0; b.style.setProperty('--c', { soul: '#ffa552', plus: '#ff8f7f', mvp: '#ffd76a', box: '#c9a6ff', bore: '#8fe3ff', god: '#ffe9a8', woke: '#ff7f73', say: '#dcff5e' }[q.k]); b.classList.toggle('say', team(q)); b.classList.toggle('long', team(q) && [...q.v].length > 90); b.replaceChildren(el('em', '', 'ประกาศ'), ...team(q) ? [] : [el('b', 'n', q.n)], ...this.bits(q)); b.title = words(q.n, q.k, q.v); b.classList.add('on'); void b.offsetWidth; b.classList.add('in'); }
}
