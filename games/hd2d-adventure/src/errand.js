// The special errands in the world: marks over the heads of those who have something to say, the talk itself, the line under the main
// errand that says what to do next and how far it is, and the way there. What an errand is and what it gives stands in tales.js.
import { TALES, TALE, DONE, REFILL, isTale, stage, taleStep, waiting, about, count, dry, canRefill, giftOf, fee } from './tales.js';
import { BEASTS } from './bestiary.js';
import { KINDS } from './beasts.js';
import { ITEMS, item, shade, why, wornAt } from './items.js';
import { DISH, whyCook } from './food.js';
import { ready, share } from './eggs.js';
import { BONDS } from './pets.js';
import { LANDS } from './lands.js';
import { features } from './props.js';
import { AURA } from './vfx.js';
import { clamp, FONT } from './util.js';
import { $, el, css, num, coins, pic, named, gradeName, button, Win } from './ui.js';
import { say as said } from './keys.js';

export const GREEN = '#9fe08a', PALE = '#cdf5bd', landName = id => LANDS.find(l => l.id === id)?.name || '';
const UNIT = { slay: 'ตัว', catch: 'ตัว', bring: 'ชิ้น', cook: 'จาน', hatch: 'ตัว', ride: 'เมตร', feed: 'มื้อ', bond: 'ขั้น', teach: 'ครั้ง', basket: 'ครั้ง', vend: 'ครั้ง' }, /** these are done in the window of the companions, wherever one is */ TEND = ['feed', 'bond', 'teach'], TALL = { kid: 1.6, girl: 1.6 };
/** a key, or what a finger does instead */
const WORD = { catch: ['T', 'แตะปุ่มจับ'], cook: ['T', 'แตะปุ่มทำอาหาร'], map: ['M', 'แตะแผนที่เล็ก'], pet: ['O', 'แตะปุ่มคู่หู'], ride: ['X', 'แตะปุ่มขี่'], shop: ['T', 'แตะปุ่มตั้งร้าน'] };
export const fill = (h, s) => s.replace(/\{(\w+)\}/g, (_, k) => h.key(...WORD[k]));
/** a step before it is begun: what to do and how many */
export const plan = s => s.n > 1 ? `${s.say} ${s.n} ${UNIT[s.do]}` : s.say;
const say = { gone: n => `จะกลับมาในอีก ${n} วินาที`, sleeps: (n, k) => `ยังหลับอยู่ จะตื่นในอีก ${n} วินาที หรือปราบอีก ${k} ตัว`, never: 'จะตื่นเมื่อทำภารกิจช่วงแรกจบแล้ว' };

// ---- small pictures out of the sheets, for windows
const reels = new Map();
/** a move of a sheet as small pictures: { f: [canvas], fps, box: [x, y, w, h] around all of them }, or null while the sheet is on its way.
 *  Pure magenta stands for the colour of its light (au) */
export function reel(h, sheet, move = 'idle', dir = 0, au) {
  const key = `${sheet}/${move}/${dir}`, had = reels.get(key); if (had) return had; const m = h.meta[sheet], img = h.tex[sheet]?.image; if (!m || !img) { h.need(sheet).catch(() => { }); return null; }
  const a = m.anims[move] || m.anims.idle || { start: 0, frames: 3, fps: 4 }, f = []; let x0 = 999, y0 = 999, x1 = 0, y1 = 0;
  for (let i = 0; i < a.frames; i++) { const [sx, sy, w, hh, ox, oy] = m.cut.slice(((a.start + i) * 8 + dir) * 6), c = el('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = m.fw; c.height = m.fh; g.drawImage(img, sx, sy, w, hh, ox, oy, w, hh); x0 = Math.min(x0, ox); y0 = Math.min(y0, oy); x1 = Math.max(x1, ox + w); y1 = Math.max(y1, oy + hh);
    if (au) { const d = g.getImageData(ox, oy, w, hh), p = d.data; for (let j = 0; j < p.length; j += 4) if (p[j + 3] && Math.abs(p[j] - p[j + 2]) < 12 && p[j] > p[j + 1] + 40) { const l = p[j] / 255, k = p[j + 1] / 255; for (let q = 0; q < 3; q++) p[j + q] = Math.min(255, parseInt(au.slice(1 + q * 2, 3 + q * 2), 16) * l + 255 * k); } g.putImageData(d, ox, oy); } f.push(c); }
  const r = { f, fps: a.fps || 6, box: [x0, y0, x1 - x0, y1 - y0] }; reels.set(key, r); return r; }

// ---- the marks over the heads: small pixel pictures with a dark line around them
const GLYPH = { '!': ['.####.', '######', '######', '######', '.####.', '.####.', '.####.', '..##..', '......', '..##..', '.####.', '..##..'], '?': ['..#####..', '.#######.', '###...###', '###...###', '.....###.', '....###..', '...###...', '...###...', '.........', '...###...', '...###...'] };
const SHADE = { gold: ['#fff6c4', '#ffd75a', '#e59a22', '#4a2705'], grey: ['#f4f7f5', '#c4cfc9', '#8d9a94', '#1f2824'] }, marks = {};
function glyph(k, c) { return marks[k + c] ||= (() => { const R = GLYPH[k], S = SHADE[c], w = R[0].length, h = R.length, e = el('canvas'), g = e.getContext('2d'), on = (x, y) => R[y]?.[x] === '#'; e.width = w + 2; e.height = h + 2; for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { let q = null; if (on(x, y)) q = !on(x, y - 1) || !on(x - 1, y) ? S[0] : !on(x, y + 1) || !on(x + 1, y) ? S[2] : S[1]; else for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (on(x + i, y + j)) q = S[3]; if (q) { g.fillStyle = q; g.fillRect(x + 1, y + 1, 1, 1); } } return e; })(); }

/** the things of a reward as pictures with their names, then what one learns from it and the coins. xp = '' leaves it out. T, lv = for whom:
 *  says which weapon is made for him, and from which level on he can wear it */
export function gifts(things, xp, gold, T, lv) { const d = el('div', 'errand-gift'); things.forEach(([k, n], i) => { const b = el('span', 'errand-thing g' + shade(k)), I = item(k), g = gradeName(k), t = el('span'); t.append(named(k, n)); if (g) t.append(el('small', '', `${g}${T && I.slot === 'arm' ? ' อาวุธของอาชีพคุณ' : ''}${I.slot && lv < I.lv ? ` ใส่ได้ตอนเลเวล ${I.lv}` : ''}`)); b.style.setProperty('--d', i * 0.12 + 's'); b.append(pic(k), t); d.append(b); }); const p = el('p', 'errand-pay'); if (xp) p.append(el('b', '', xp)); if (gold) p.append(coins(gold)); d.append(p); return d; }
/** the steps of an errand with what is over ticked off. now = the running one (-1 = not begun), tips: 'all' | 'now' */
export function steps(h, id, now, num1, tips) { const L = el('ol', 'errand-steps'); TALES[id].steps.forEach((s, i) => { const li = el('li', i < now ? 'ok' : i === now ? 'now' : ''), d = el('div'); d.append(el('span', '', i === now && num1 ? `${s.say} ${num1}` : plan(s))); if (tips === 'all' || i === now) d.append(el('small', '', fill(h, s.tip))); li.append(el('i', '', i < now ? '' : String(i + 1)), d); L.append(li); }); return L; }

const STYLE = `
#errand{display:none;gap:3px;flex-direction:column}#errand.on{display:flex}.play #errand button{pointer-events:auto}#errand button{position:relative;display:block;width:100%;padding:5px 12px 6px 13px;border:0;border-left:3px solid ${GREEN};border-radius:0 8px 8px 0;background:linear-gradient(90deg,rgba(10,18,14,.72),rgba(10,18,14,.34));text-align:left;line-height:1.36;transition:background .25s}#errand button[hidden]{display:none}
#errand b{font-weight:600;font-size:16px;color:${PALE}}#errand em{margin-left:7px;font-style:normal;font-weight:600;font-size:16px;white-space:nowrap}#errand small{display:block;font-size:13.5px;color:rgba(251,243,223,.84)}#errand i{display:none;margin-left:7px;font-style:normal;font-size:13.5px;color:rgba(251,243,223,.84);white-space:nowrap}#errand .more{padding:2px 12px 3px 13px;border-left-color:rgba(159,224,138,.45);font-size:14px;color:${PALE}}
#errand.ok button:first-child{background:linear-gradient(90deg,rgba(38,92,44,.85),rgba(20,50,28,.4))}#errand.new b::before{content:"!";margin-right:7px;color:#ffd75a;font-weight:600}
.touch #errand b,.touch #errand em{font-size:15px}.touch #errand small{font-size:13px}.touch #errand button{padding:4px 10px 5px 11px}
@media (max-height:460px),(orientation:portrait) and (max-width:620px){.touch #errand.on{flex-direction:row;align-items:stretch;gap:4px}.touch #errand button{flex:0 1 auto;width:auto;padding:3px 9px 4px;min-height:30px}.touch #errand small,.touch #errand .more span{display:none}.touch #errand i{display:inline}.touch #errand b,.touch #errand em{font-size:14px}.touch #errand .more{flex:none;padding:3px 9px 4px}.touch #errand button::after{content:"";position:absolute;inset:-3px 0 -9px}}
@media (orientation:portrait){.touch.me:has(#errand.on){--bp:266px}}
#errandTalk{width:min(720px,calc(var(--vw) - 16px));margin:auto auto 16px;max-height:calc(var(--vh) - 76px)}#errandTalk .wb{padding:12px 18px 14px;display:grid;gap:12px}
.errand-top{display:grid;grid-template-columns:128px minmax(0,1fr);gap:18px;align-items:center;cursor:pointer}.errand-top canvas{width:128px;height:128px;image-rendering:pixelated;border:1.5px solid rgba(251,243,223,.3);border-radius:10px;background:radial-gradient(circle at 50% 74%,rgba(159,224,138,.3),rgba(251,243,223,.05) 66%)}#errandTalk .errand-say{margin:0;font-size:18.5px;line-height:1.62}.errand-say s{visibility:hidden;text-decoration:none}
#errandTalk .errand-name{margin:0 0 3px;font-size:15px;font-weight:600;color:${PALE}}.errand-plan{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:6px 24px;padding-top:11px;border-top:1px solid rgba(251,243,223,.2)}.errand-plan.one{grid-template-columns:minmax(0,1fr)}.errand-plan h3{color:${PALE}}
.errand-steps{display:grid;gap:7px;margin:0;padding:0;list-style:none}.errand-steps li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:9px;font-size:16px;line-height:1.42}.errand-steps i{display:grid;place-items:center;width:23px;height:23px;margin-top:1px;border:1.5px solid rgba(251,243,223,.45);border-radius:50%;font:600 13px/1 var(--ft)}.errand-steps small{display:block;font-size:14px;color:rgba(251,243,223,.78)}.errand-steps .now span{font-weight:600;color:${PALE}}.errand-steps .now i{border-color:${GREEN};background:${GREEN};color:#142016}.errand-steps .ok span{color:rgba(251,243,223,.7)}
.errand-steps .ok i{border-color:transparent;background:rgba(159,224,138,.26) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%239fe08a' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5.500 12.500l4.300 4.300 8.700-9.300'/%3E%3C/svg%3E") center/17px no-repeat}
.errand-gift{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}.errand-thing{display:flex;align-items:center;gap:8px;min-width:0}.errand-thing .ic{--s:39px;border:1.5px solid color-mix(in srgb,var(--gc,rgba(251,243,223,.5)) 60%,transparent);border-radius:7px;background-color:rgba(251,243,223,.05)}.errand-thing>span{font-size:15.5px;line-height:1.3}.errand-thing small{display:block;font-size:13.5px;color:rgba(251,243,223,.75)}.errand-pay{display:flex;flex-basis:100%;flex-wrap:wrap;gap:3px 18px;align-items:center}.errand-pay b{font-size:15.5px;font-weight:600;color:#bfe6ff}.errand-pay .coins b{color:#ffe2a0}
.errand-won .errand-thing{animation:errandIn .42s var(--d,0s) backwards cubic-bezier(.2,1.5,.4,1)}.errand-won .errand-thing:is(.g3,.g4) .ic{box-shadow:0 0 14px -1px var(--gc)}@keyframes errandIn{from{opacity:0;transform:scale(.55)}}#errandTalk .wf{padding-bottom:12px}#errandTalk .acts{margin:0;justify-content:flex-end}#errandTalk .acts button{min-width:112px}
#map #lands button.errand-here{outline:3px solid ${GREEN};outline-offset:1px}#map #lands button.errand-here::after{content:"เควสอยู่ที่นี่";display:block;color:${GREEN};font-size:13.5px;font-weight:600}
@media (max-height:640px){.errand-top{grid-template-columns:100px minmax(0,1fr)}.errand-top canvas{width:100px;height:100px}.errand-steps{gap:5px}}
@media (max-width:620px){#errandTalk{margin-bottom:8px}#errandTalk .wb{padding:10px 14px 12px}.errand-top{grid-template-columns:84px minmax(0,1fr);gap:13px;align-items:start}.errand-top canvas{width:84px;height:84px}#errandTalk .errand-say{font-size:17px;line-height:1.5}.errand-plan{grid-template-columns:minmax(0,1fr)}}
@media (max-height:460px){#errandTalk{margin:auto auto 4px;max-height:calc(var(--vh) - 8px)}#errandTalk .wb{padding:8px 14px 10px;gap:8px}.errand-top{grid-template-columns:76px minmax(0,1fr);gap:13px}.errand-top canvas{width:76px;height:76px}#errandTalk .errand-say{font-size:16.5px;line-height:1.45}.errand-steps{gap:4px}.errand-steps li{font-size:15px}#errandTalk .wf{padding:7px 14px 8px}}
@media (prefers-reduced-motion:reduce){.errand-won .errand-thing{animation:none}}`;
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null, letters = s => seg ? [...seg.segment(s)].map(q => q.segment) : [...s], still = matchMedia('(prefers-reduced-motion: reduce)');

export class Errands {
  constructor(h) {
    this.h = h; css('errand-css', STYLE); this.e = $('errand'); const row = button('', () => this.tap()), more = button('', () => h.journal.open('tales'), 'more'); row.append(el('b'), el('em'), el('i'), el('small')); more.append('', el('span', '', ' เควส')); more.hidden = true; this.e.append(row, more); this.row = row; this.more = more;
    this.win = new Win('errandTalk', 'คุย', { fill: w => this.fill(w), closed: () => { this.page = null; this.refresh(); if (this.later && h.playing && !h.busy) $('bSk').click(); this.later = false; } });
    this.win.d.addEventListener('keydown', e => { if (e.code !== 'KeyT' && e.code !== 'Space') return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (this.typing) this.typed(); else (document.activeElement?.closest?.('#errandTalk .acts button') || this.win.foot.querySelector('.main'))?.click(); }); this.wipe(); }
  /** nothing is remembered about the last land or person */
  wipe() { this.t = 0; this.at = null; this.new = null; this.signs = []; this.had = {}; this.line = null; this.ok = 0; this.queue = []; this.page = null; this.typing = null; }
  get safe() { return this.win.shown; }
  get mark() { const q = this.at; return q && q.x !== undefined ? { x: q.x, z: q.z, css: GREEN, name: 'เควส' } : null; }
  enter() { this.wipe(); if (this.T !== this.h.T) { this.T = this.h.T; this.read = new Set(); this.going = null; } if (this.going?.id || this.going?.kind) this.h.duty.mind(this.going.kind || this.prey(this.going.id)); /* arrived in the land of the errand */ this.refresh(); }
  leave(quit) { this.win.close(); this.wipe(); if (quit || this.going?.st !== 'land') this.going = null; }
  refresh() { this.t = 0; if (this.h.T && this.h.land?.folk) this.look(); else { this.h.brain.want = null; this.write(null); } }

  // ---- where things are
  /** a person of this land: { land, x, z, y, who, f }; one of another land has no x */
  person(who, land) { const h = this.h, f = land === h.land.id && h.land.folk.list.find(f => f.name === who); return f ? { land, x: f.x, z: f.z, y: f.y, near: 2.2, who, f } : { land, who }; }
  /** the nearest place in this land where one of a kind can be met. gone, sleeps: seconds until it is there. null = it does not live here */
  den(kind) {
    const h = this.h, D = h.director, P = h.P, A = h.arena, land = h.land.id; let b = null, bd = 1e9;
    if (kind === 'golem' && D.golemAt) { const m = D.boss, g = m || D.golemAt.map(([x, z]) => ({ x, z })).sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z))[0]; return { land, x: g.x, z: g.z, near: 8, note: m ? '' : D.quiet ? say.never : say.sleeps(Math.max(1, Math.ceil(D.bossT)), Math.max(1, D.bossK - A.kills)) }; }
    for (const l of D.lairs) if (l.kind === kind) return { land, x: l.m ? l.m.x : l.x, z: l.m ? l.m.z : l.z, near: 9, note: !l.m && l.t > 0.5 /* 0.5 = not known, wild.js */ ? say.gone(Math.ceil(l.t)) : '' };
    for (const c of D.camps) { if (c.kind !== kind) continue; const d = Math.hypot(c.x - P.x, c.z - P.z) - (c === this.camp ? 7 : 0) + (!c.live.length && c.t > 0 ? 45 : 0); if (d < bd) { bd = d; b = c; } } /* one that was just emptied can wait; the one we are on the way to is kept unless another is clearly nearer */
    this.camp = b; return b && { land, x: b.x, z: b.z, near: 6, camp: true }; }
  /** who in a land drops a thing most often, the rare ones and bosses last */
  source(id, land) { let b = null, bp = 0; for (const k in BEASTS) { const B = BEASTS[k], q = B.land === land && B.drops.find(q => q[0] === id), p = q ? q[1] - (B.boss || B.mini ? 2 : KINDS[k].rare ? 1 : 0) + 3 : 0; if (p > bp) { bp = p; b = k; } } return b; }
  /** where the running step of an errand, or the one who gives it, is to be found */
  spot(id) {
    const T = this.h.T, s = taleStep(T, id), Q = TALES[id]; if (!s) return this.person(Q.who, Q.land); if (TEND.includes(s.do)) return null; if (s.land !== this.h.land.id) return { land: s.land };
    if (s.do === 'talk' || (s.do === 'bring' && count(T, id)[0] >= s.n)) return this.person(s.who, s.land); if (s.do === 'bring') return this.den(this.source(s.id, s.land)) || this.person(s.who, s.land);
    if (s.do === 'cook') { const k = this.h.kitchen?.spot; return k && Number.isFinite(k.x) ? { land: s.land, x: k.x, z: k.z, y: k.y, near: 2 } : this.person(Q.who, Q.land); }
    if (canRefill(T, id)) return this.person(Q.who, Q.land); if (dry(T, id)) return this.den(this.source(REFILL[id][0], s.land)); if (s.do === 'hatch' || s.do === 'ride' || s.do === 'vend') return null; /* wherever one likes */ if (s.do === 'basket') return { ...this.person(s.who, s.land), near: 2.6, shop: 'folk ' + s.who }; return this.den(s.kind); }
  /** the running step in words: { say, n: how far, tip }, with what is missing said first */
  now(id) {
    const h = this.h, T = h.T, s = taleStep(T, id), [a, b] = count(T, id), full = s.do === 'bring' && a >= b, n = full || b < 2 ? '' : `${a}/${b}`, tip = fill(h, s.tip);
    if (dry(T, id)) { const [k, c, l] = REFILL[id], who = TALES[id].who, has = T.bag[k] || 0; return has >= c ? { say: `ขอ${ITEMS[l].name}เพิ่มจาก${who}`, n: '', tip: `ใช้${ITEMS[k].name} ${c} ชิ้นแลก${ITEMS[l].name}ได้ 2 ชิ้น` } : { say: `หา${ITEMS[k].name}ไปแลก${ITEMS[l].name}`, n: `${has}/${c}`, tip: `${ITEMS[l].name}หมดแล้ว เก็บ${ITEMS[k].name} ${c} ชิ้นไปให้${who}ทำให้ใหม่ได้` }; }
    if (s.do === 'hatch') { const N = T.nest.filter(n => !s.kind || item(n[0]).egg === s.kind); if (N.some(ready)) return { say: 'ไข่ฟักได้แล้ว', n: '', tip: fill(h, '{pet} แล้วกดฟักไข่ใบนี้ได้เลย') }; const e = N[0]; if (e) return { say: s.say, n: `${Math.floor(share(e) * 100)}%`, tip: 'ไข่กำลังอุ่นอยู่ในรัง เดินไปไหนมาไหนหรือปราบมอนสเตอร์ จะฟักเร็วขึ้น' }; }
    if (s.do === 'bond') { const p = T.pets.reduce((a, b) => !a || b.bond > a.bond ? b : a, null); return { say: s.say, n: p ? `${Math.floor(p.bond)}/${BONDS[1]}` : '', tip }; }
    if (s.do === 'cook' && !DISH.some(k => !whyCook(T, k))) return { say: s.say, n, tip: 'วัตถุดิบหมดแล้ว ล่าหมูป่าเอาเนื้อสด แล้วซื้อสมุนไพรป่าที่แผงผัก ใช้ทำเนื้อย่างเสียบไม้ได้' };
    return { say: s.do === 'bring' && !full ? `หา${ITEMS[s.id].name}ไปให้${s.who}` : s.say, n, tip }; }

  // ---- the way there
  /** leads the hero to what get() says: { land, x, z, near, who }. The world changes under way, so it is asked again and again.
   *  far = into another land as well; else the map opens and shows which one it is */
  lead(get, far) { const h = this.h, q = get(); if (!q || !h.T || !h.playing || h.busy || !h.P.hearts || h.stall.bound()) return false; if (q.land !== h.land.id && !far) { this.chart(q.land); return false; } h.alone(); this.going = { get, st: 'land' }; if (q.land !== h.land.id) h.travel(q.land); else this.march(); return true; }
  /** whom the running step of an errand wants hunted in this land, or null */
  prey(id) { const T = this.h.T, s = T && taleStep(T, id), here = this.h.land.id; return s?.land !== here ? null : s.do === 'slay' ? s.kind : s.do === 'bring' && count(T, id)[0] < s.n ? this.source(s.id, here) : null; }
  /** what is done with a companion or an egg needs no way, but its window */
  tend(id) { const T = this.h.T, s = T && taleStep(T, id); if (s?.do === 'vend' && T.tales[id]?.[0] >= 0) { this.h.stall.open(); return true; } if (!s || !(TEND.includes(s.do) || s.do === 'hatch') || this.spot(id)) return false; this.h.pen.open(); if (s.do === 'hatch') this.h.pen.win.show('nest'); return true; }
  go(id, far) { if (this.tend(id)) return true; this.h.duty.mind(this.prey(id)); const on = this.lead(() => this.h.T.tales[id]?.[0] === DONE ? null : this.spot(id), far); if (on && this.going) this.going.id = id; return on; }
  /** to a creature. far = into another land as well, unless it is much too strong: then the map only shows where it lives */
  hunt(kind, far) { const { land, lv } = BEASTS[kind]; this.h.duty.mind(kind); const on = this.lead(() => this.h.land.id === land ? this.den(kind) : { land }, far && lv <= this.h.F.level + 8); if (on && this.going) this.going.kind = kind; return on; }
  /** the map, with the land to choose marked on it */
  chart(land) { const h = this.h, b = $('lands').querySelector(`[data-l=${land}]`), d = $('map'); h.input.on.map(); if (!d.open || !b) return; b.classList.add('errand-here'); d.addEventListener('close', () => b.classList.remove('errand-here'), { once: true }); h.hud.hint(`เลือก${landName(land)}ในแผนที่`, 7); }
  march() {
    const h = this.h, g = this.going, P = h.P; if (g && !P.hearts) this.going = null; if (!this.going || h.busy) return; const q = h.playing ? g.get() : null; if (!q || q.land !== h.land.id || q.x === undefined) { this.going = null; return; } const d = Math.hypot(q.x - P.x, q.z - P.z);
    if (g.st === 'walk') { const L = h.brain.lure; if (L) { if (q.who) Object.assign(L, { x: q.x, z: q.z, y: q.y }); else if (!q.camp && Math.hypot(q.x - L.x, q.z - L.z) > 20) h.walk(q); /* a mini-boss has moved on */ return; } this.going = null; if (q.f && d < 3.4 && !document.querySelector('dialog[open]')) { if (q.shop) h.shops.open(q.shop); else this.talk(q.f); } return; }
    if (g.st === 'warp') { if (Math.hypot(P.x - g.to[0], P.z - g.to[1]) > 4) { if (performance.now() - g.since > 5000) this.going = null; return; } }
    else { /* a crystal much nearer to it than we are saves the walk */ const w = features.warps.map(w => [Math.hypot(w.to[0] - q.x, w.to[1] - q.z), w]).sort((a, b) => a[0] - b[0])[0]; if (w && d - w[0] > 45) { Object.assign(g, { st: 'warp', to: w[1].to, since: performance.now() }); h.warp(w[1]); return; } }
    g.st = 'walk'; if (d > q.near) h.walk(q); else this.march(); }
  /** the line on the screen was tapped */
  tap() { const h = this.h, T = h.T; if (!T || !h.playing || h.busy) return; const id = T.track; if (!id) { if (this.new) this.go(this.new); return; } const far = this.at && this.at.land !== h.land.id; if (!far) { this.queue.length = 0; h.hud.hint(this.now(id).tip, 6); } this.go(id); }

  // ---- every quarter of a second: what is where, and what the line on the screen says
  update(g, dt) {
    if (!this.h.T) return; if (this.ok > 0 && (this.ok -= dt) <= 0) this.e.classList.remove('ok'); if (this.win.shown) this.play(dt);
    if (this.queue.length && (this.queue[0].t -= dt) < 0 && !(this.h.hud.hintT > 0) && !document.querySelector('dialog[open]')) { const q = this.queue.shift(), s = q.say || this.h.duty.warn(q.duty); if (s) this.h.hud.hint(...s); }
    if ((this.t -= dt) < 0) { this.t = 0.25; this.look(); this.march(); } }
  look() {
    const h = this.h, T = h.T, lv = h.F.level, here = h.land.id; if (!T.track || !taleStep(T, T.track)) T.track = TALE.find(k => taleStep(T, k)) || null; this.at = T.track ? this.spot(T.track) : null; const L = this.signs = []; this.new = null; /* auto hunts what the errand asks for */ h.brain.want = T.track ? this.prey(T.track) : null;
    for (const id of TALE) { const Q = TALES[id], st = stage(T, id, lv), s = taleStep(T, id); if (st === 'new' && !this.new && Q.land === here) this.new = id;
      if (s?.do === 'bring') { const [a, b] = count(T, id), k = id + T.tales[id][0], was = this.had[k]; this.had[k] = a; if (was !== undefined && a > was) { this.float(`${ITEMS[s.id].name} ${a}/${b}`, a >= b); if (a >= b) this.next(id); } }
      const wait = waiting(T, id); if (wait && wait.land === here && (wait.who !== Q.who || Q.land !== here)) { /* somebody else than the one who asked waits for it */ const f = this.person(wait.who, here).f; if (f) L.push({ f, id, st, k: '?', gold: true, off: false }); }
      if (Q.land !== here || st === 'done' || st === 'none' || (st === 'far' && h.quest.lesson)) continue; /* whoever still learns to walk is not sent away for being too small */ const f = this.person(Q.who, here).f; if (!f) continue; const full = s && (wait ? wait.who === Q.who : canRefill(T, id)); L.push({ f, id, st, k: s ? '?' : '!', gold: st === 'new' || !!full, off: !!s && !full && s.do !== 'bring' }); }
    this.tracker(); this.badge(); }
  tracker() {
    const h = this.h, T = h.T, P = h.P, id = T.track, touch = h.touch(), tap = touch ? 'แตะ' : 'คลิก'; if (!id && (!this.new || h.quest.lesson)) return this.write(null); const q = id ? this.at : this.person(TALES[this.new].who, h.land.id), run = TALE.filter(k => taleStep(T, k)).length - 1, w = id ? this.now(id) : { say: `เควสใหม่จาก${q.who}`, n: '' }, d = q && q.x !== undefined ? Math.round(Math.hypot(q.x - P.x, q.z - P.z)) : -1; let s, i = '';
    if (!q) s = w.tip; else if (d < 0) { s = `อยู่ที่${landName(q.land)} ${tap}เพื่อเปิดแผนที่`; i = landName(q.land); } else { i = d < 4 ? '' : `${d} ม.`; s = q.note || (this.going ? `กำลังเดินไป เหลือ ${d} เมตร` : q.camp && d < 9 ? 'อยู่ตรงนี้แล้ว' : q.who && d < 3.4 ? touch ? 'แตะปุ่มคุยได้เลย' : `กด ${'TYH'[h.uses.now.findIndex(u => u.go.errand)] || 'T'} เพื่อคุย` : `ห่าง ${d} เมตร ${tap}เพื่อเดินไปเอง`); }
    this.write({ b: w.say, n: w.n, s, i, more: id ? Math.max(0, run) : 0, fresh: !id }); }
  /** touches the page only when something reads differently */
  write(q) { const key = q ? [q.b, q.n, q.s, q.i, q.more, q.fresh].join('/') : ''; if (key === this.line) return; this.line = key; this.e.classList.toggle('on', !!q); if (!q) return; const [b, em, i, s] = this.row.children; b.textContent = q.b; em.textContent = q.n; i.textContent = q.i; s.textContent = said(q.s); this.e.classList.toggle('new', q.fresh); this.more.hidden = !q.more; this.more.firstChild.data = `+${q.more}`; }
  /** the book glows when somebody waits for you; once it was opened, only for something newer */
  badge() { const T = this.h.T, lv = this.h.F.level, L = []; for (const id of TALE) { const s = taleStep(T, id); if (stage(T, id, lv) === 'new') L.push(id); else if (s && (s.do === 'talk' || (s.do === 'bring' && count(T, id)[0] >= s.n))) L.push(id + T.tales[id][0]); } this.calls = L; $('bLog').classList.toggle('new', L.some(k => !this.read.has(k))); }
  seen() { for (const k of this.calls || []) this.read.add(k); $('bLog').classList.remove('new'); }

  // ---- something happened, and L = what became of it: tales.js has counted already
  hear(ev, L = []) { const h = this.h, M = L.filter(r => isTale(r.id)); if (!h.T || !M.length) return; for (const r of M) this.moved(r, ev); h.note(); if (h.playing) this.refresh(); }
  moved(r, ev) { const s = TALES[r.id].steps[r.step]; if (s.do === 'ride' && !r.over) return; this.float(s.do === 'slay' ? `${BEASTS[s.kind].name} ${r.now}/${r.of}` : s.do === 'cook' ? 'ทำอาหารสำเร็จ' : s.do === 'ride' ? 'ขี่คล่องแล้ว' : ({ catch: 'ได้ไข่แล้ว', hatch: 'ฟักสำเร็จ', feed: 'ให้อาหารแล้ว', bond: 'คุ้นเคยกันแล้ว', teach: 'ฝึกพลังพิเศษแล้ว', basket: 'ซื้อด้วยตะกร้าแล้ว', vend: 'เปิดร้านแล้ว' })[s.do], r.over); if (r.over) this.next(r.id); }
  float(s, full) { const { P, overlay, sound } = this.h; overlay.text(P.x, P.y + 2.3, P.z, s, full ? '#fff2b0' : PALE, full ? 1 : 0.86); if (full) sound.gem(3); else sound.chime(0); if (full) { this.ok = 1.6; this.e.classList.add('ok'); } }
  /** a step is over: what comes now, and then where and how */
  next(id) { const h = this.h, w = this.now(id), s = taleStep(h.T, id); this.queue = [{ t: 0.7, say: [`ครบแล้ว ต่อไป${s.do === 'slay' ? plan(s) : w.say} ${h.touch() ? 'แตะ' : 'คลิก'}แถบเควสสีเขียวเพื่อเดินไปเอง`, 5.5] }, { t: 5.7, say: [w.tip, 7] }]; }

  // ---- talking
  use() { const P = this.h.P, L = []; for (const q of this.signs) { const d = Math.hypot(q.f.x - P.x, q.f.z - P.z); if (d < 3.4 && Math.abs(q.f.y - P.y) < 2) L.push({ d: q.gold ? d - 0.5 : d, label: 'คุยกับ' + q.f.name, sub: q.st === 'new' ? 'เควสใหม่' : q.st === 'far' ? `เลเวล ${TALES[q.id].lv}` : q.gold ? 'ส่งเควส' : 'เควส', css: GREEN, go: Object.assign(() => this.talk(q.f), { errand: true }) }); } return L.length ? L : null; }
  talk(f) { const h = this.h, T = h.T, id = about(T, f.name, h.land.id, h.F.level); if (!T || !id || h.busy || !h.P.hearts) return; const st = stage(T, id, h.F.level), s = waiting(T, id), here = s?.who === f.name, P = h.P; h.alone('errandTalk'); this.going = null; h.brain.lure = null; if (P.state === 'ground') P.heading = Math.atan2(f.x - P.x, f.z - P.z); h.sound.chime(1);
    if (st === 'far') this.show('young', f, id, TALES[id].young); else if (st === 'new') this.show('offer', f, id, TALES[id].open); else if (here && s.do === 'talk') this.hand(f, id); else if (here) this.show('hand', f, id, `ได้${ITEMS[s.id].name}มาครบแล้วใช่ไหม`); else if (canRefill(T, id)) { const [k, c, l] = REFILL[id]; this.show('refill', f, id, `${ITEMS[l].name}หมดแล้วเหรอ เอา${ITEMS[k].name}มา ${c} ชิ้น เดี๋ยว${id === 'friend' ? 'หนู' : 'ลุง'}ทำให้ใหม่ 2 ชิ้นเลย`); } else this.show('wait', f, id, TALES[id].wait); }
  show(mode, f, id, text) { this.page = { mode, f, id, text }; this.queue.length = 0; this.typing = null; this.clock = 0; if (this.win.shown) this.win.body.scrollTop = 0; this.win.show(); this.typing = { L: letters(text), i: 0 }; if (still.matches) this.typed(); else this.letter(); this.win.foot.querySelector('.main')?.focus({ preventScroll: true }); }
  /** hands over what was asked for, or simply reports; the last step pays at once */
  hand(f, id) { const h = this.h, T = h.T, s = taleStep(T, id), lv = h.F.level, xp0 = h.F.exp, r = s?.who === f.name ? h.act('talk', id) : null; if (!r?.over) return this.show('wait', f, id, TALES[id].wait); if (!r.end) { h.sound.gem(2); return this.show('step', f, id, fill(h, s.ok || TALES[id].wait)); } this.pay(f, id, r.won, lv, xp0); }
  /** r = what the errand has paid, lv and xp0 = how it was before */
  pay(f, id, r, lv, xp0) {
    const h = this.h, { F, P, vfx: V } = h; h.gold(); this.later = $('skill').classList.contains('on'); /* a new level opens the skills: they wait until we have said goodbye */ h.alone('errandTalk'); $('bBag').classList.add('new');
    this.won = { ...r, up: F.level > lv ? F.level : 0, xp: F.level > lv || F.exp !== xp0 ? r.xp : 0 }; h.hud.banner('ทำเควสสำเร็จ', GREEN, 3.2); h.sound.chest(); V.ring(P.x, P.y, P.z, 2, AURA.gold, 0.5); V.motes(P.x, P.y, P.z, 0.7, AURA.gold, 14, 2.6); h.note(); this.show('done', f, id, TALES[id].close); }
  take(id) { const h = this.h; if (!h.act('accept', id)) return; h.sound.orb(); h.note(); this.win.close(); const w = this.now(id); this.queue = [{ t: 0.3, say: [`รับเควสแล้ว ${h.touch() ? 'แตะ' : 'คลิก'}แถบเควสสีเขียวเพื่อเดินไปเอง`, 4.5] }, { t: 4.6, say: [w.tip, 7] }]; h.overlay.text(h.P.x, h.P.y + 2.4, h.P.z, 'รับเควส', PALE, 1); this.refresh(); }
  equip(key) { const h = this.h; if (!h.act('wear', key, true)) return; h.sound.cloth(); h.change(); h.note(); this.win.fill(); }

  fill(w) {
    const h = this.h, T = h.T, p = this.page; if (!T || !p) return; const { mode, id } = p, Q = TALES[id], act = el('div', 'acts'), s = taleStep(T, id), close = () => w.close(), way = () => act.append(button('พาไป', () => this.go(id, true), 'main'), button('ไว้ก่อน', close)); w.title(p.f.name);
    const top = el('div', 'errand-top'), c = this.pic = el('canvas'), t = el('div'), q = el('p', 'errand-say'); c.width = c.height = 32; t.append(el('p', 'errand-name', mode === 'done' ? `สำเร็จ ${Q.name}` : `${Q.name} (${Q.kind})`), q); this.said = q; q.setAttribute('aria-label', p.text); top.append(c, t); top.onclick = () => this.typed(); w.body.append(top); const plan2 = (cls, ...boxes) => { const d = el('div', 'errand-plan ' + cls); d.append(...boxes); w.body.append(d); }, box = (name, ...e) => { const d = el('div'); if (name) d.append(el('h3', '', name)); d.append(...e); return d; };
    if (mode === 'offer') { const arms = !T.job && Q.gift.things.some(([k]) => k[0] === '@'), r = box('รางวัล', gifts(giftOf(T, id), `ประสบการณ์ +${num(fee(id, h.F.level))}`, Q.gift.gold, T, h.F.level)); if (arms) r.append(el('p', 'dim', 'ถ้าเลือกอาชีพก่อนส่งเควส จะได้อาวุธประจำอาชีพแทนหมวก')); plan2('', box('สิ่งที่ต้องทำ', steps(h, id, -1, '', 'all')), r); act.append(button('รับเควส', () => this.take(id), 'main'), button('ไว้ก่อน', close)); }
    else if (mode === 'young') { plan2('one', box('', el('p', '', `รับเควสนี้ได้ตอนเลเวล ${Q.lv} ตอนนี้คุณเลเวล ${h.F.level}`))); act.append(button('เข้าใจแล้ว', close, 'main')); }
    else if (mode === 'hand' || mode === 'refill') { const k = mode === 'hand' ? s.id : REFILL[id][0], n = mode === 'hand' ? s.n : REFILL[id][1], r = el('div', 'errand-thing'), b = el('span'); b.append(el('span', '', ITEMS[k].name), el('small', '', `มี ${num(T.bag[k] || 0)} ชิ้น ใช้ ${n} ชิ้น`)); r.append(pic(k), b); plan2('one', box('', r)); act.append(button(mode === 'hand' ? `ส่ง${ITEMS[k].name} ${n} ชิ้น` : `แลก${ITEMS[REFILL[id][2]].name} 2 ชิ้น`, () => { if (mode === 'hand') this.hand(p.f, id); else if (h.act('refill', id)) { h.sound.gem(2); h.note(); this.show('step', p.f, id, fill(h, 'นี่ 2 ชิ้น คราวนี้ตีให้มันอ่อนแรงก่อนนะ แล้วค่อย{catch}')); } }, 'main'), button('ไว้ก่อน', close)); }
    else if (mode === 'done') { const r = this.won, g = gifts(r.things, r.xp ? `ประสบการณ์ +${num(r.xp)}` : '', r.gold, T, h.F.level), b = box('ได้รับ', g); if (r.up) g.lastChild.append(el('b', '', `เลเวลขึ้นเป็น ${r.up}`)); if (Q.after) b.append(el('p', 'dim', fill(h, Q.after))); plan2('one errand-won', b); const on = r.things.map(q => q[0]).find(k => item(k).slot && !why(T, k, h.F.level) && !wornAt(T, k)); if (on) act.append(button('สวมใส่เลย', () => this.equip(on))); act.append(button('ขอบคุณ', close, 'main')); }
    else { plan2('one', box(mode === 'step' ? 'ต่อไป' : 'ตอนนี้ต้องทำ', steps(h, id, T.tales[id][0], this.now(id).n, 'now'))); way(); }
    w.foot.append(act); if (this.typing) this.letter(); this.portrait(); }
  /** the words come one after another; a tap shows all of them */
  letter() { const { L, i } = this.typing; this.said.replaceChildren(L.slice(0, i).join(''), el('s', '', L.slice(i).join(''))); }
  typed() { if (!this.typing) return; this.typing.i = this.typing.L.length; this.letter(); this.typing = null; }
  play(dt) { this.clock += dt; const q = this.typing; if (q) { const n = Math.min(q.L.length, Math.floor(this.clock * 52)); if (n >= q.L.length) this.typed(); else if (n > q.i) { q.i = n; this.letter(); } } this.portrait(); }
  /** head and shoulders of whoever speaks, breathing and blinking */
  portrait() { const p = this.page, c = this.pic; if (!p || !c) return; const w = p.f.who, idle = reel(this.h, p.f.sheet, w ? w + '_idle' : 'idle'), bl = reel(this.h, p.f.sheet, w ? w + '_blink' : 'blink'); if (!idle || !bl) return; const i = Math.floor((this.clock || 0) * idle.fps), k = i % idle.f.length, shut = Math.floor(i / idle.f.length) % 3 === 1 && (k === 3 || k === 4), key = shut ? 'b' + k : 'i' + k; if (c.key === key) return; c.key = key; const g = c.getContext('2d'), [x, y, bw] = idle.box; g.clearRect(0, 0, 32, 32); g.drawImage(shut ? bl.f[(k - 3) % bl.f.length] : idle.f[k], Math.round(x + bw / 2) - 16, y - 3, 32, 32, 0, 0, 32, 32); }

  /** the marks over their heads. They make room for a name, for what is being said and for the triangle of the main errand */
  draw(o, cam, t) {
    const h = this.h, L = this.signs, g = o.g, u = o.u; if (!L.length) return; let talk = null, box = null; for (const f of h.land.folk.list) if (f.s?.visible && f.near > 0.02 && (!talk || f.d < talk.d)) talk = f;
    for (const q of L) { const f = q.f, d = f.d; if (!f.s?.visible || q.off || f === talk || d > 45 || (!q.gold && d > 16)) continue; const p = o.at(cam, f.x, f.y + (TALL[f.who] || 2.12), f.z); if (!p || p[0] < -40 || p[0] > o.w + 40 || p[1] < -40) continue; const m = h.quest.pt, up = m && Math.hypot(m.x - f.x, m.z - f.z) < 0.3 && m.d > 3 ? 34 : 0, e = glyph(q.k, q.gold ? 'gold' : 'grey'), k = Math.max(1, Math.round((q.gold ? 2.4 : 1.9) * u * o.d)) / o.d, w = e.width * k, H = e.height * k, y = p[1] - (13 + up) * u - H + Math.sin(t * 2.6 + f.home) * 2.4 * u;
      if (talk?.lines) { box ||= this.bubble(o, cam, talk); if (box && p[0] + w > box[0] && p[0] - w < box[1] && y + H > box[2] && y < box[3]) continue; }
      g.globalAlpha = Math.min(1 - f.near, clamp(((q.gold ? 45 : 16) - d) / 2), 1); g.imageSmoothingEnabled = false; g.drawImage(e, Math.round((p[0] - w / 2) * o.d) / o.d, Math.round(y * o.d) / o.d, w, H); g.globalAlpha = 1; o.dirty = true; } }
  /** the room that is taken by what somebody says, as folk.js draws it: [left, right, top, bottom] */
  bubble(o, cam, f) { const p = o.at(cam, f.x, f.y + (TALL[f.who] || 2.12), f.z); if (!p) return null; const fs = Math.max(15, Math.round(16 * o.u)); o.g.font = `400 ${fs}px ${FONT}`; const w = Math.max(...f.lines.map(l => o.g.measureText(l).width)) + 26, H = f.lines.length * fs * 1.5 + 14; if (o.h < 460 && p[1] - 18 * o.u - H > 106) p[0] = Math.max(p[0], w / 2 + 372); const x = clamp(p[0], w / 2 + (f.side || 8), o.w - w / 2 - 8), y = f.side > 8 ? f.by : p[1] - 18 * o.u - H; return y === null || y === undefined ? null : [x - w / 2, x + w / 2, y, Math.max(p[1] + 12, y + H)]; }
}
