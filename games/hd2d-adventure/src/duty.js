// The orders for the auto mode: a window where one picks the foes, the place on the map and how the skills are used. What is chosen here is
// kept with the save, foes and place for every land by itself. The rules stand in orders.js, the brain that obeys in auto.js.
import { WAYS, SIZES, SLOTS, SHARE, CURES, LASTS, usual, isUsual, clean, rule, holds, say, LAZY, RARE, PENNY } from './orders.js';
import { BEASTS } from './bestiary.js';
import { WAKE, dares } from './bout.js';
import { KINDS } from './beasts.js';
import { ITEMS, label } from './wares.js';
import { dishWords } from './food.js';
import { ELEMENTS, COATS, COAT_SECS } from './kinds.js';
import { left, span, free, meter, words, short } from './quota.js';
import { X0, Z0, CELL, heightAt, waterAt } from './map.js';
import { features } from './props.js';
import { reel } from './errand.js';
import { horns } from './hud.js';
import { $, el, css, button, pic, num, Win, Z, seen } from './ui.js';
import { clamp, TAU } from './util.js';

const NONE = { t: [], a: null }, name = k => BEASTS[k]?.name || KINDS[k].name, /** in a narrow tile these two must not be cut in the middle of a word: joined with U+2060 */ whole = s => s.replace('นิรันดร์', 'นิ\u2060รัน\u2060ดร์').replace('เดอร์', 'เด\u2060อร์'), cut = Intl.Segmenter && new Intl.Segmenter('th'), /** and these phrases not at all */ one = s => cut ? Array.from(cut.segment(s), g => g.segment).join('\u2060') : s, SLEEPS = 'โกเลมผู้พิทักษ์จะตื่นเมื่อจบภารกิจช่วงแรกและถึงเลเวล ' + WAKE, SHOW = 5; // seconds the ring lies on the ground after the button was pressed
const STYLE = `
#duty h3{display:flex;align-items:baseline;gap:9px}#duty h3 small{font-size:14px;font-weight:400;color:rgba(251,243,223,.78)}
.duty-foes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.duty-foes button{position:relative;display:grid;justify-items:center;align-content:start;gap:0;min-width:0;padding:3px 3px 6px;border:1.5px solid rgba(251,243,223,.24);border-radius:8px;background:rgba(251,243,223,.05);font-size:13.5px;font-weight:500;line-height:1.3;text-align:center}.duty-foes canvas{width:72px;height:56px;max-width:100%;image-rendering:pixelated}.duty-foes small{font-size:13px;font-weight:400;color:rgba(251,243,223,.8)}.duty-foes small.near{color:#ffc06a}.duty-foes small.far{color:#ff8a7e}
.duty-foes button:hover{border-color:var(--line)}.duty-foes [aria-pressed=true]{border-color:var(--gold);background:rgba(125,226,205,.2)}.duty-foes u{position:absolute;left:4px;top:4px;padding:0 6px;border-radius:8px;background:rgba(190,60,40,.8);font-size:12px;line-height:17px;font-weight:600;text-decoration:none}.duty-foes u.mini{background:rgba(200,110,20,.9)}.duty-foes .any{align-content:center;gap:2px;font-size:16px;font-weight:600}
.duty-foes [aria-pressed=true]:not(.any)::after{content:"";position:absolute;right:4px;top:4px;width:19px;height:19px;border-radius:50%;background:var(--gold) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231c1a10' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5.500 12.500l4.300 4.300 8.700-9.300'/%3E%3C/svg%3E") center/14px no-repeat}
.duty-row{display:flex;gap:6px}.duty-row button{flex:1 1 0;min-width:0;min-height:44px;padding:4px 8px;border:1.5px solid rgba(251,243,223,.3);border-radius:8px;background:rgba(251,243,223,.05);font-weight:500;line-height:1.3}.duty-row button:hover:not(:disabled){border-color:var(--line)}.duty-row [aria-pressed=true]{border-color:var(--gold);background:rgba(125,226,205,.24);color:#d3fbee;font-weight:600}.duty-row+.duty-row{margin-top:6px}.duty-size{align-items:center;margin-top:7px}.duty-size span{flex:none;font-size:15px}
.duty-map{position:relative;display:block;width:100%;margin-top:7px;padding:0;border:1.5px solid rgba(251,243,223,.3);border-radius:8px;overflow:hidden;background:none;cursor:crosshair;touch-action:manipulation}.duty-map canvas{display:block;width:100%;height:auto}#duty .duty-note{margin-top:5px;font-size:14.5px;line-height:1.45}
.duty-skills button{display:grid;justify-items:center;align-content:start;gap:1px;padding:6px 2px 5px;font-size:13.5px;line-height:1.25}.duty-skills{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr))}.duty-skills svg{width:26px;height:26px;fill:none;stroke:var(--au);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.duty-skills small{font-size:12.5px;font-weight:400}.duty-skills button:not([aria-pressed=true]) svg{stroke:rgba(251,243,223,.6)}.duty-skills button:disabled{opacity:.5;cursor:default}
#duty label[hidden]{display:none}.duty-eat{display:grid;grid-template-columns:1fr 1fr;gap:7px}.duty-eat>div{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:2px 11px 8px;border:1.5px solid rgba(251,243,223,.3);border-radius:8px;background:rgba(251,243,223,.05)}.duty-eat>div.on{border-color:var(--gold);background:rgba(125,226,205,.2)}.duty-eat b{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}.duty-eat div:not(.on) b{font-weight:400;opacity:.75}.duty-eat input[type=range]{grid-column:1/3;width:100%;height:30px;margin:0;accent-color:var(--gold);touch-action:none}.duty-eat input:disabled{opacity:.45}@media (max-width:460px){.duty-eat{grid-template-columns:minmax(0,1fr)}}
.duty-last{display:grid;grid-template-columns:1fr 1fr;gap:7px}.duty-last button,.duty-list button{display:flex;align-items:center;gap:9px;min-width:0;min-height:58px;padding:5px 10px 5px 7px;border:1.5px solid rgba(251,243,223,.3);border-radius:8px;background:rgba(251,243,223,.05);text-align:left;line-height:1.3}.duty-last button:hover,.duty-list button:hover{border-color:var(--line)}.duty-last [aria-pressed=true],.duty-list [aria-pressed=true]{border-color:var(--gold);background:rgba(125,226,205,.2)}.duty-last [aria-expanded=true]{border-style:dashed}.duty-last .ic,.duty-list .ic{--s:40px;flex:none}.duty-last i:not(.ic){flex:none;width:40px;font:500 24px/40px var(--ft);text-align:center;color:rgba(251,243,223,.6);border:1.5px dashed rgba(251,243,223,.35);border-radius:8px;box-sizing:border-box}.duty-last span,.duty-list span{display:grid;flex:1 1 auto;min-width:0}.duty-last b,.duty-list b{font-size:15px;font-weight:600}.duty-last small,.duty-list small{font-size:13px;font-weight:400;color:rgba(251,243,223,.8)}.duty-last small.bad{color:#ffb0a2}.duty-list{display:grid;gap:5px;margin-top:7px;padding:7px;border-radius:10px;background:rgba(8,20,24,.35)}.duty-list button{min-height:46px}.duty-list button:first-child{padding-left:14px}.duty-list em{flex:none;font-style:normal;font-variant-numeric:tabular-nums}
#duty label{display:flex;align-items:center;gap:10px;min-height:40px;font-size:16px;cursor:pointer}#duty label input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--gold)}#duty .wf p{margin:0 0 9px;font-size:15px;text-wrap:balance}#duty .acts{margin:0}#duty .acts .main{margin-left:auto;min-width:130px}
@media (max-width:380px){.duty-foes{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-height:460px){#duty{width:min(620px,calc(var(--vw) - 8px))}.duty-foes{grid-template-columns:repeat(6,minmax(0,1fr))}#duty .wf{display:flex;align-items:center;gap:12px;padding:6px 14px}#duty .wf p{flex:1 1 auto;margin:0;font-size:14px;line-height:1.35}#duty .acts{flex:none;flex-wrap:nowrap}#duty .acts .main{min-width:0}
/* the whole map in sight, its size and what is said about it beside it */ .duty-map{float:left;width:56%;margin-right:12px}.duty-size{flex-wrap:wrap}.duty-size span{flex:1 0 100%}.duty-size button{flex:1 0 28%}#duty h3{clear:left}}`;

export class Duty {
  constructor(h) {
    this.h = h; css('duty-css', STYLE); this.o = usual(); this.r = null; this.pics = []; this.faces = {}; this.showT = this.t = this.idle = 0; this.told = false; this.pts = null; this.note = '';
    this.win = new Win('duty', 'ตั้งค่าออโต้', { fill: w => this.fill(w), closed: () => this.end() }); this.win.d.addEventListener('focusin', e => this.f = e.target.dataset.f);
    this.win.d.addEventListener('keydown', e => { if (e.code !== 'Digit0' && e.code !== 'KeyG') return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (e.code === 'KeyG') h.actions.auto(); this.win.close(); }); }
  /** the hero waits, and nothing hurts him, while one thinks about it */
  get safe() { return this.win.shown; }
  /** what was asked for in this land */
  get here() { return this.o.l[this.h.land?.id] || NONE; }
  /** which slots belong to whom: every class has its own list */
  get job() { return this.h.T ? this.h.T.job || 'novice' : this.h.F.cls.id; }

  // ---- what the brains ask
  get rule() { return this.h.auto ? this.r : null; }
  /** and against the one foe the player has clicked on */
  lets(n) { return !!this.o.tap[this.job]?.includes(n); }
  may(n) { return this.o.way !== 'hand' && !this.o.off[this.job]?.includes(n); }

  // ---- kept with the save
  read(q) { this.o = clean(q); this.set(); }
  save() { return isUsual(this.o) ? {} : { a: this.o }; }
  /** after every change: the short form for the brains, the ring, and the mark on the button */
  set() { const { h } = this, id = h.land?.id, p = this.here; if (id && !p.t.length && !p.a) delete this.o.l[id]; this.r = id ? rule(this.o, id) : null; this.told = false; this.idle = 0; this.pts = null; h.brain.pickT = 0; this.mark(); if (this.win.shown) this.win.fill(); }
  /** the button is golden while something is chosen; another class has other skills */
  mark() { const j = this.was = this.job; $('bDuty').classList.toggle('set', !!this.r || this.o.way !== 'wise' || !!this.o.off[j]?.length || this.o.hp > 0 || this.o.sp > 0 || !!this.o.dish || !!this.o.oil); }
  /** another choice for this land */
  put(q) { const id = this.h.land.id; this.note = ''; this.o.l[id] = { ...NONE, ...this.o.l[id], ...q }; this.set(); }
  enter() { this.win.close(); this.set(); }
  leave() { this.win.close(); this.showT = 0; this.h.hud.ring = null; }
  end() { this.pics.length = 0; this.pick = ''; this.note = ''; if (this.here.a) this.showT = SHOW; this.h.note(); }
  open() { if (this.win.shown) return this.win.close(); this.h.alone('duty'); this.f = ''; this.win.show(); }

  // ---- the hours of a day (quota.js)
  get left() { const T = this.h.T; return T ? left(T, this.h.world.now()) : Infinity; }
  /** may it begin at all; and why not */
  may1() { if (this.left > 0) return true; this.h.hud.hint(this.over(), 7); return false; }
  over() { const m = span(this.h.T); return m ? `วันนี้ใช้ออโต้ครบ ${words(m * 60)}แล้ว เริ่มใหม่หลังเที่ยงคืน ระหว่างนี้คลิกที่มอนสเตอร์ให้ตีจนล้มได้ตลอด` : 'ตอนนี้ทีมงานปิดออโต้ไว้ คลิกที่มอนสเตอร์ให้ตีจนล้มได้ตลอด'; }
  /** the clock runs while it plays, not while he lies there; and what is left stands on the button */
  hours(dt) {
    const h = this.h, T = h.T, e = $('autoLeft'); if (!T) { if (e.textContent) e.textContent = ''; return; } this.sec = (this.sec || 0) + dt; if (this.sec < 1) return; const now = h.world.now(), was = this.left; dt = this.sec; this.sec = 0; if (h.led) { const a = T.fair?.autoT; if (a && h.auto && h.P.hearts && !free(T)) a.u = Math.min(a.m * 60, a.u + dt); } else meter(T, now, h.auto && h.P.hearts ? dt : 0);
    const l = this.left, s = l === Infinity ? '' : short(l); if (e.textContent !== s) e.textContent = s; if (!h.auto) return; if (l <= 0) { h.actions.auto(); h.hud.hint(this.over(), 9); } else if (was > 600 && l <= 600) h.hud.hint('ออโต้วันนี้เหลืออีก 10 นาที', 5); }

  // ---- in the game
  /** the auto mode was switched on */
  start() { const s = say(this.o, this.h.land.id, name, one), l = this.left, more = l === Infinity ? '' : ` วันนี้เหลือ ${words(l)}`; this.told = false; this.idle = 0; this.showT = SHOW; this.h.hud.hint(s ? `ออโต้ ${s} EXP และของดรอป ${LAZY * 100}%${more}` : `ออโต้ทำงาน EXP และของดรอป ${LAZY * 100}% ตั้งค่าที่${this.h.touch() ? 'ปุ่มเฟือง' : 'ปุ่ม 0'}${more}`, 5); }
  /** somebody is on the way to hunt a kind (none: to somebody else), and the auto mode, which was told otherwise, would carry him off again. Said after the tip of the errand, if it is still true by then */
  mind(kind) { const E = this.h.errands; E.queue = E.queue.filter(e => !e.duty); if (this.warn(kind)) E.queue.push({ t: 0.6, duty: kind }); }
  warn(kind) { const { h } = this, land = BEASTS[kind]?.land, p = this.o.l[land]; if (!h.auto || !p) return null; const s = p.t.length && !p.t.includes(kind) ? `ออโต้ตั้งไว้ให้ตีเฉพาะตัวอื่น ถ้าจะล่า${name(kind)}ด้วยออโต้ ให้เลือกเพิ่มในตั้งค่าออโต้` : p.a && land === h.land.id && !this.found().includes(kind) ? `ออโต้ตั้งไว้ให้อยู่ในบริเวณที่ปักไว้ ซึ่งไม่มี${name(kind)} ย้ายบริเวณได้ในตั้งค่าออโต้` : ''; return s ? [s, 7] : null; }
  /** the kinds of this land, weakest first: [[kind, 0 ordinary, 1 mini-boss, 2 boss], ...] */
  kinds() { const d = this.h.director; return [...new Set([...d.camps, ...d.lairs, ...d.posts].map(c => c.kind))].map(k => [k, KINDS[k].boss ? 2 : KINDS[k].mini ? 1 : 0]).sort((a, b) => a[1] - b[1] || KINDS[a[0]].lv - KINDS[b[0]].lv); }
  /** who lives where it is sent */
  found() { const d = this.h.director, r = { t: null, a: this.here.a }; return [...new Set([...d.camps.filter(c => holds(r, c)), ...[...d.lairs, ...d.posts].filter(c => holds({ ...r, t: new Set([c.kind]) }, c, true))].map(c => c.kind))]; }

  /** only the golem, and it does not wake for somebody so new */
  asleep(F) { return !!this.h.director.quiet && F.length > 0 && F.every(k => k === 'golem'); }

  update(g, dt) {
    this.hours(dt); const { hud, brain, P, auto } = this.h, on = this.win.shown, a = this.here.a; this.t += dt; if (this.job !== this.was) this.mark(); this.showT = on ? SHOW : Math.max(0, this.showT - dt); hud.ring = a && (auto || on) ? a : null; if (on) this.play();
    /* nothing to do: say why, once. Whoever talks, trades or is led by hand is not idle */ if (auto && this.r && P.wary && P.hearts && !brain.goal && !brain.lure) this.idle += dt; else this.idle = 0; if (this.idle > 3 && !this.told && hud.hintT <= 0) { this.told = true; const F = this.found().filter(k => !this.r.t || this.r.t.has(k)); hud.hint(this.asleep(F) ? `${SLEEPS} ระหว่างนี้เลือกตัวอื่นเพิ่มได้ในตั้งค่าออโต้` : F.length ? 'ออโต้กำลังรอมอนสเตอร์เกิดใหม่' : 'บริเวณที่ปักไว้ไม่มีตัวที่เลือก เปลี่ยนได้ในตั้งค่าออโต้', 6); } }
  /** a dotted ring on the ground, for a moment: here and no farther */
  draw(o, cam) {
    const a = this.here.a; if (!a || this.showT <= 0 || (!this.h.auto && !this.win.shown)) return; if (!this.pts) { const n = Math.round(a[2] * 5); this.pts = Array.from({ length: n }, (_, i) => { const w = i / n * TAU, x = a[0] + Math.sin(w) * a[2], z = a[1] + Math.cos(w) * a[2]; return [x, Math.max(heightAt(x, z), waterAt(x, z)) + 0.12, z]; }); }
    const g = o.g, r = 2.8 * o.u; g.globalAlpha = clamp(this.showT) * 0.85; g.fillStyle = '#ffd76a'; g.strokeStyle = 'rgba(30,20,4,.55)'; g.lineWidth = 1; for (const q of this.pts) { const p = o.at(cam, ...q); if (!p || p[0] < 0 || p[1] < 0 || p[0] > o.w || p[1] > o.h) continue; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.stroke(); o.dirty = true; } g.globalAlpha = 1; }

  // ---- the window
  fill(w) {
    const { h, o } = this, b = w.body, p = this.here, F = h.F, keep = this.f, key = (e, f) => { e.dataset.f = f; return e; }, press = (text, on, f, go) => { const e = key(button(text, go), f); e.setAttribute('aria-pressed', on); return e; }, head = (t, s) => { const e = el('h3', '', t); if (s) e.append(el('small', '', s)); b.append(e); }; this.pics.length = 0;
    // which foes
    head('ตีตัวไหน', 'เลือกได้หลายตัว'); const foes = el('div', 'duty-foes'), any = press('ทุกตัว', !p.t.length, 'any', () => this.put({ t: [] })); any.className = 'any'; any.append(el('small', '', p.a ? 'ในบริเวณนี้' : 'ที่เหมาะกับเลเวล')); foes.append(any);
    for (const [k, boss] of this.kinds()) { const on = p.t.includes(k), e = press('', on, 'k-' + k, () => this.put({ t: on ? p.t.filter(q => q !== k) : [...p.t, k] })), c = this.face(k), d = KINDS[k].lv - F.lv; this.pics.push(c); e.append(c, el('span', '', whole(name(k))), el('small', d > 8 ? 'far' : d > 3 ? 'near' : '', `เลเวล ${KINDS[k].lv}`)); if (boss) e.append(el('u', boss > 1 ? '' : 'mini', boss > 1 ? 'บอส' : 'มินิบอส')); foes.append(e); } b.append(foes);
    const tick = (text, on, f, set) => { const l = el('label'), i = key(el('input'), f); i.type = 'checkbox'; i.checked = on; i.onchange = () => set(i.checked); l.append(i, text); return l; }; b.append(tick('สู้กลับเมื่อโดนตัวอื่นตี', o.back, 'back', v => { o.back = v; this.set(); }));
    // where
    head('ตีตรงไหน'); const where = el('div', 'duty-row'); where.append(press('ทั้งแผนที่', !p.a, 'all', () => this.put({ a: null })), press('เฉพาะบริเวณ', !!p.a, 'zone', () => { if (!p.a) this.middle(h.P.x, h.P.z); })); b.append(where);
    const m = key(button('', e => { if (!e.detail) return this.middle(h.P.x, h.P.z); const r = seen(m.firstChild, Z.w), V = h.hud.L.view; this.middle(V.x0 + (e.clientX - r.left) / r.width * V.w, V.z0 + (e.clientY - r.top) / r.height * V.h, true); }, 'duty-map'), 'map'); m.setAttribute('aria-label', 'แผนที่ แตะเพื่อปักบริเวณ'); m.append(this.map = el('canvas')); b.append(m);
    if (p.a) { const s = el('div', 'duty-row duty-size'); s.append(el('span', '', 'ขนาด')); for (const [t, r] of SIZES) s.append(press(t, p.a[2] === r, 'r' + r, () => this.put({ a: [p.a[0], p.a[1], r] }))); s.append(key(button('ที่ฉันยืน', () => this.middle(h.P.x, h.P.z)), 'me')); b.append(s); }
    const F0 = this.found(), gone = p.a ? p.t.filter(k => !F0.includes(k)) : [], miss = p.t.length ? !F0.some(k => p.t.includes(k)) : !F0.length, line = this.note || (this.asleep(F0.filter(k => !p.t.length || p.t.includes(k))) ? SLEEPS : !p.a ? 'แตะแผนที่เพื่อปักบริเวณที่อยากให้อยู่' : miss ? p.t.length ? 'บริเวณนี้ไม่มีตัวที่เลือกไว้ แตะแผนที่เพื่อย้าย' : 'บริเวณนี้ไม่มีมอนสเตอร์ แตะแผนที่เพื่อย้าย' : `บริเวณนี้มี${F0.map(name).join(' ')} ${gone.length ? `แต่ไม่มี${gone.map(name).join('กับ')} ` : ''}แตะแผนที่เพื่อย้าย`); b.append(el('p', 'duty-note ' + (this.note || (p.a && miss) || gone.length ? 'bad' : 'dim'), line)); this.chart();
    // how
    head('ใช้สกิลแบบไหน'); const ways = el('div', 'duty-row'); for (const k in WAYS) ways.append(press(WAYS[k][0], o.way === k, 'w-' + k, () => { o.way = k; this.set(); })); b.append(ways, el('p', 'duty-note dim', WAYS[o.way][1]));
    const S = F.keys ? F.keys.filter(n => n && F.cls.skills[n]) : SLOTS.slice(0, 4).filter(n => F.cls.skills[n]), J = this.job, no = o.off[J] || [], yes = o.tap[J] || [], keep1 = (m, q) => { if (q.length) m[J] = SLOTS.filter(s => q.includes(s)); else delete m[J]; this.set(); }, flip = (L, n) => L.includes(n) ? L.filter(s => s !== n) : [...L, n], tiles = (f, has, go) => { const L = el('div', 'duty-row duty-skills'); L.style.marginTop = '7px'; for (const n of S) { const known = F.rank(n) > 0, on = known && has(n), e = press('', on, f + n, () => go(n)), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.innerHTML = F.cls.icons[n]; /* our own drawings */ e.append(svg, el('span', '', whole(F.cls.skills[n].name)), el('small', '', !known ? 'ยังไม่ได้เรียน' : on ? 'ใช้' : 'ไม่ใช้')); e.disabled = !known; L.append(e); } b.append(L); }; if (S.length && o.way !== 'hand') tiles('s-', n => !no.includes(n), n => keep1(o.off, flip(no, n)));
    // what it eats
    head('กินยาเอง', 'ระหว่างต่อสู้'); const eats = el('div', 'duty-eat'); const slide = (eats, k, t, none, what) => { const on = o[k] > 0, w = el('div', on ? 'on' : ''), v = el('b', '', on ? `ต่ำกว่า ${o[k]}%` : none), r = key(el('input'), 'at-' + k); Object.assign(r, { type: 'range', min: SHARE.min, max: SHARE.max, step: SHARE.step, value: o[k] || SHARE[k], disabled: !on }); r.setAttribute('aria-label', what);
      r.oninput = () => { o[k] = +r.value; v.textContent = `ต่ำกว่า ${o[k]}%`; }; r.onchange = () => { this.f = 'at-' + k; this.set(); }; w.append(tick(t, on, 'eat-' + k, q => { o[k] = q ? +r.value : 0; this.set(); }), v, r); eats.append(w); return w; }; for (const [k, t] of [['hp', 'HP'], ['sp', 'SP']]) slide(eats, k, `กินยา ${t}`, 'ไม่กิน', `กินยา ${t} เมื่อ ${t} ต่ำกว่ากี่เปอร์เซ็นต์`); b.append(eats);
    const H = CURES[J] && S.some(n => CURES[J].includes(n)); /* who can heal */
    if (o.hp || o.sp) b.append(tick('กินเฉพาะของที่วางในช่องลัด', o.only, 'only', v => { o.only = v; this.set(); }), el('p', 'duty-note dim', o.only ? 'หยิบจากช่องลัด เรียงจากช่องแรก หมดแล้วหยุดกิน' : 'หยิบจากช่องลัดก่อน ถ้าไม่มี จะหยิบยาแบบขวดหรือผลไม้ป่าในกระเป๋าให้'));
    // what works for some minutes
    head('อาหารและน้ำมันเคลือบ', 'หมดเวลาแล้วใช้ให้ใหม่เอง'); { const T = h.T, two = el('div', 'duty-last'), NAMES = { dish: 'อาหาร', oil: 'น้ำมันเคลือบ' }, does = id => ITEMS[id].dish ? dishWords(T, id)[1] : `อาวุธเป็นธาตุ${ELEMENTS[COATS[id]].name} นาน ${COAT_SECS / 60} นาที`;
      for (const k in LASTS) { const id = o[k], e = press('', !!id, 'last-' + k, () => { this.pick = this.pick === k ? '' : k; this.win.fill(); }), t = el('span'); e.setAttribute('aria-expanded', this.pick === k); t.append(el('small', '', NAMES[k]), el('b', '', id ? label(id) : 'ไม่ใช้'), id ? el('small', T?.bag[id] ? '' : 'bad', T?.bag[id] ? `มี ${num(T.bag[id])}` : 'หมดแล้ว') : el('small', '', 'แตะเพื่อเลือก')); e.append(id ? pic(id) : el('i', '', '+'), t); two.append(e); } b.append(two);
      if (T && this.pick) { const k = this.pick, L = Object.keys(ITEMS).filter(id => ITEMS[id][LASTS[k]] && (T.bag[id] || id === o[k])), box = el('div', 'duty-list'), put = id => { o[k] = id; this.pick = ''; this.f = 'last-' + k; this.set(); }; box.append(press('ไม่ใช้', !o[k], 'it-', () => put(''))); for (const id of L) { const e = press('', o[k] === id, 'it-' + id, () => put(id)), t = el('span'); t.append(el('b', '', label(id)), el('small', '', does(id))); e.append(pic(id), t, el('em', '', num(T.bag[id] || 0))); box.append(e); } b.append(box); if (!L.length) b.append(el('p', 'duty-note dim', k === 'dish' ? 'ในกระเป๋ายังไม่มีอาหาร ทำเองได้ที่เตา' : 'ในกระเป๋ายังไม่มีน้ำมันเคลือบ ซื้อได้ที่ช่างตีเหล็ก')); }
      b.append(el('p', 'duty-note dim', o.dish || o.oil ? 'ใช้เฉพาะตอนสู้ ถ้าคุณใช้ของอย่างอื่นอยู่ จะรอให้หมดเวลาก่อน' : 'เลือกของที่อยากให้มีผลตลอดเวลาที่เปิดออโต้')); }
    // whom it heals, and when
    if (H && o.way !== 'hand') { head('ฮีลเอง', 'ใช้สกิลฮีลเมื่อ HP ต่ำ'); const L = el('div', 'duty-eat'), pr = J === 'priest'; slide(L, 'heal', 'ใช้สกิลฮีล', 'ไม่ฮีล', 'ใช้สกิลฮีลเมื่อ HP ต่ำกว่ากี่เปอร์เซ็นต์'); if (pr) { const w = el('div', o.heal && o.team ? 'on' : ''), t = tick('ฮีลเพื่อนด้วย', o.team, 'team', v => { o.team = v; this.set(); }); t.firstChild.disabled = !o.heal; w.append(t, el('b', '', !o.heal || !o.team ? 'ดูแค่ตัวเอง' : 'ในปาร์ตี้')); L.append(w); } b.append(L, el('p', 'duty-note dim', !o.heal ? 'เก็บสกิลฮีลไว้ให้คุณกดเอง' : pr && o.team ? 'ใครในปาร์ตี้ HP ต่ำกว่าที่ตั้งไว้ จะเดินเข้าไปฮีลให้ก่อน แล้วค่อยกลับไปตี' : 'HP ของคุณต่ำกว่าที่ตั้งไว้เมื่อไร จะฮีลก่อนแล้วค่อยตีต่อ')); }
    // its feet
    head('เดินหลบ'); b.append(tick('หลบและถอยให้เอง', o.dodge, 'dodge', v => { o.dodge = v; this.set(); }), el('p', 'duty-note dim', o.dodge ? 'ก้าวออกจากวงแดงและท่าใหญ่ สายยิงไกลจะถอยเมื่อโดนประชิด' : 'ยืนตีติดตัวมอนสเตอร์ตลอด ท่าใหญ่ของบอสต้องกดหลบเอง'));
    // the one he clicks on
    head('คลิกตีทีละตัว', 'ได้ EXP และของเต็ม'); b.append(el('p', 'duty-note dim', `${h.touch() ? 'แตะ' : 'คลิก'}ที่มอนสเตอร์ ตัวละครจะเดินไปตีจนมันล้มแล้วหยุด เดินเมื่อไรก็เลิกตี ไม่หลบ ไม่พัก และไม่กินยาให้ ${S.length ? 'แตะสกิลที่อยากให้ใช้เองเมื่อพร้อม ถ้าไม่เลือก จะตีธรรมดาอย่างเดียว' : ''}`)); if (S.length) tiles('t-', n => yes.includes(n), n => keep1(o.tap, flip(yes, n)));
    // the rest
    head('อื่นๆ'); b.append(tick('เก็บคริสตัลที่อยู่ใกล้ทาง', o.gems, 'gems', v => { o.gems = v; this.set(); }));
    const s = say(o, h.land.id, name, one), acts = el('div', 'acts'); acts.append(key(button('คืนค่าเริ่มต้น', () => { const { l, k } = this.o; /* what lies in the quick slots is not an order */ delete l[h.land.id]; this.o = { ...usual(), k, l }; this.note = ''; this.set(); }, '', !this.r && isUsual({ ...o, k: usual().k, l: {} })), 'reset'), key(button(h.auto ? 'เสร็จแล้ว' : 'เริ่มออโต้', () => { if (!h.auto) h.actions.auto(); w.close(); }, 'main', !h.auto && this.left <= 0), 'go')); if (h.auto) acts.append(key(button('พักหน้าจอ', () => { w.close(); h.power.dim(); }), 'dim')); const l = this.left; if (l < Infinity) w.foot.append(el('p', l > 0 ? '' : 'bad', l > 0 ? `วันนี้ใช้ออโต้ได้อีก ${words(l)} จาก ${words(span(h.T) * 60)} นับรวมทุกตัวละครในบัญชี เริ่มใหม่หลังเที่ยงคืน` : this.over())); w.foot.append(el('p', '', s ? `ออโต้จะ${s}` : 'ออโต้จะตีทุกตัวที่เหมาะกับเลเวล ทั่วทั้งแผนที่'), el('p', 'dim', `ระหว่างเปิดออโต้ EXP และโอกาสดรอปไอเท็มเหลือ ${LAZY * 100}% ของการเล่นมือ ยกเว้นของหายากที่โอกาสต่ำกว่า ${RARE * 100}% ซึ่งตกเท่าเดิม เหรียญเหลือ ${PENNY * 100}%`), acts);
    if (keep) { const e = w.d.querySelector(`[data-f="${keep}"]`); (e && !e.disabled ? e : any).focus({ preventScroll: true }); } this.play(); }
  /** here is the middle of the place. A finger that comes down near a camp means the camp */
  middle(x, z, near) {
    const d = this.h.director; if (near) { let c = null, cd = 6; for (const q of [...d.camps, ...d.lairs]) { const l = Math.hypot(q.x - x, q.z - z); if (l < cd) { cd = l; c = q; } } if (c) ({ x, z } = c); }
    const p = this.h.land.nav.near(x, z); if (!p) { this.note = 'ตรงนั้นเดินไปไม่ถึง ลองแตะจุดอื่น'; this.win.fill(); return; } this.put({ a: [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, this.here.a?.[2] || SIZES[1][1]] }); }
  /** the land with its camps: bright are those it will go to */
  chart() {
    const { hud, P, director: d } = this.h, { base, view: V, back } = hud.L, c = this.map, S = c.width = 820, H = c.height = Math.round(S * V.h / V.w), g = c.getContext('2d'), k = S / V.w, X = v => (v - V.x0) * k, Z = v => (v - V.z0) * k, a = this.here.a, r = this.r, F = this.h.F, top = F.lv + (F.cls.own ? 2 : 3); /* so far up it goes by itself */
    g.fillStyle = back; g.fillRect(0, 0, S, H); g.drawImage(base, (V.x0 - X0) / CELL, (V.z0 - Z0) / CELL, V.w / CELL, V.h / CELL, 0, 0, S, H); if (a) { g.fillStyle = 'rgba(8,14,11,.46)'; g.beginPath(); g.rect(0, 0, S, H); g.arc(X(a[0]), Z(a[1]), a[2] * k, 0, TAU, true); g.fill('evenodd'); }
    for (const w of features.warps) { const x = X(w.x), y = Z(w.z); g.fillStyle = '#8fdcff'; g.strokeStyle = '#15327a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 8, y); g.lineTo(x, y + 13); g.lineTo(x - 8, y); g.closePath(); g.stroke(); g.fill(); }
    for (const q of [...d.camps, ...d.lairs, ...d.posts]) { const boss = !!(KINDS[q.kind].boss || KINDS[q.kind].mini), on = r?.t ? holds(r, q, boss) : (!r || holds(r, q)) && (boss ? dares(KINDS[q.kind].lv, F.lv, this.h.people?.soc.beside.length, KINDS[q.kind].mild) : !!r || q.lv <= top), x = X(q.x), y = Z(q.z); if (q.mini) { horns(g, x, y, 14, on); continue; } g.fillStyle = on ? boss ? '#ff4a5e' : '#ff8a4a' : 'rgba(150,150,146,.85)'; g.strokeStyle = 'rgba(20,8,8,.9)'; g.lineWidth = 3; g.beginPath(); if (boss) { for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, l = i % 2 ? 7 : 16; g.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l); } g.closePath(); } else g.arc(x, y, on ? 9 : 7, 0, 7); g.stroke(); g.fill(); }
    if (a) { g.strokeStyle = '#ffd76a'; g.lineWidth = 4; g.setLineDash([13, 8]); g.beginPath(); g.arc(X(a[0]), Z(a[1]), a[2] * k, 0, 7); g.stroke(); g.setLineDash([]); } hud.arrow(g, X(P.x), Z(P.z), Math.PI - P.heading, 17); }
  /** the picture of a kind is made once and stays: a window that is filled anew after every tap must not blink */
  face(k) { return this.faces[k] ||= (() => { const c = el('canvas'); c.width = 72; c.height = 56; c.kind = k; c.setAttribute('aria-hidden', 'true'); return c; })(); }
  /** they move a little */
  play() { const t0 = performance.now(); for (const c of this.pics) { if (!c.r && performance.now() - t0 > 6) continue; /* cutting one out takes a while: the others in the next frame */ const r = c.r ||= reel(this.h, c.kind, 'idle', 0, KINDS[c.kind].au?.css); if (!r) continue; const i = Math.floor(this.t * Math.min(8, r.fps)) % r.f.length; if (c.i === i) continue; c.i = i; const [x, y, w, hh] = r.box, k = Math.min(1, 70 / w, 53 / hh), W = Math.round(w * k), H = Math.round(hh * k), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 72, 56); g.drawImage(r.f[i], x, y, w, hh, (72 - W) >> 1, 54 - H, W, H); } }
}
