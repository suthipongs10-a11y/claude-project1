// The book: every errand with its steps, and every creature that has a page: how strong it is, how many you beat, what it drops and how
// often, and how likely it is to follow you home. What stands in it comes from tales.js, bestiary.js and pets.js.
import { TALES, TALE, DONE, stage, taleStep, giftOf, drop } from './tales.js';
import { BEASTS, BEAST, page, tame } from './bestiary.js';
import { PETS, chance } from './pets.js';
import { ITEMS, GRADES, JOBS, item, ownArm, mine, has, stats } from './items.js';
import { KINDS } from './beasts.js';
import { STEPS } from './quest.js';
import { LANDS } from './lands.js';
import { GREEN, PALE, landName, plan, reel, gifts, steps } from './errand.js';
import { $, el, css, num, pic, named, button, Win } from './ui.js';

/** 0.0825 -> 8.3%, 0.45 -> 45%, 0.0004 -> 0.04%, 0.00002 -> 0.002% */
export const pc = p => { const v = p * 100; return `${+v.toFixed(v >= 9.95 ? 0 : v >= 0.1 ? 1 : v >= 0.01 ? 2 : 3)}%`; };
const KINDRED = LANDS.map(l => [l, BEAST.filter(k => BEASTS[k].land === l.id).sort((a, b) => BEASTS[a].lv - BEASTS[b].lv)]).filter(q => q[1].length);
/** the colour of a level, as over the heads of the creatures */
const danger = d => d > 8 ? 'far' : d > 3 ? 'near' : '';
const line = (cls, ...e) => { const d = el('div', cls); d.append(...e.filter(Boolean)); return d; };

const STYLE = `
#journal{width:min(860px,calc(100vw - 16px));height:min(860px,calc(100dvh - 20px))}#journal .wb{position:relative;overflow-anchor:none;overscroll-behavior:contain}#journal h3{font-size:17px}#journal h3 small{margin-left:9px;font-size:14px;font-weight:400;color:rgba(251,243,223,.78)}#journal .acts button{height:42px;padding:0 15px}
.journal-card{display:grid;gap:8px;padding:11px 14px 12px;border:1px solid rgba(251,243,223,.2);border-radius:9px;background:rgba(251,243,223,.04)}.journal-card+.journal-card{margin-top:8px}.journal-card.main{border-color:rgba(233,196,106,.6);background:rgba(233,196,106,.07)}.journal-card.on{border-left:3px solid ${GREEN}}.journal-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 12px}.journal-top b{font-size:18px;font-weight:600}.journal-top span{font-size:14.5px;color:rgba(251,243,223,.8)}.journal-top .tag{margin-left:auto;color:${PALE};font-weight:500}.journal-card.main .tag{color:#ffe2a0}.journal-card .acts{margin:2px 0 0}
.journal-two{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:8px 24px}.journal-two h4{margin:0 0 5px;font-size:15px;font-weight:600;color:${PALE}}.journal-later{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;padding:8px 14px;border:1px solid rgba(251,243,223,.16);border-radius:9px}.journal-later+.journal-later{margin-top:6px}.journal-later b{font-weight:500;font-size:16px}.journal-later span{font-size:14.5px;color:rgba(251,243,223,.78)}.journal-later em{margin-left:auto;font-style:normal;font-size:15px;font-weight:600;color:#ffc06a}.journal-later em.ok{color:${GREEN}}
.journal-lands{position:sticky;top:-10px;z-index:3;display:flex;gap:6px;margin:-10px -16px 0;padding:9px 16px 8px;overflow-x:auto;scrollbar-width:none;background:rgb(12,20,16);border-bottom:1px solid rgba(251,243,223,.16)}.journal-lands button{flex:none;min-height:42px;padding:0 13px;border:1.5px solid color-mix(in srgb,var(--c) 45%,transparent);border-radius:21px;background:none;font-size:15px;line-height:1.2;white-space:nowrap}.journal-lands [aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 24%,transparent);font-weight:600}
.journal-key{display:flex;flex-wrap:wrap;gap:2px 15px;margin:10px 0 0;font-size:14.5px}.journal-key span,.journal-grades span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.journal-key i,.journal-grades i{flex:none;width:9px;height:9px;border-radius:2px;background:var(--c);transform:rotate(45deg)}#journal .journal-note{font-size:14.5px;line-height:1.45;color:rgba(251,243,223,.8)}
.journal-land{padding-top:2px}.journal-land>h3{margin:16px 0 7px;color:var(--c)}.journal-land>.wait{border:1px dashed rgba(251,243,223,.12);border-radius:9px}
.journal-beast{display:grid;grid-template-columns:148px minmax(0,1fr);gap:4px 18px;padding:12px 14px;border:1px solid rgba(251,243,223,.2);border-radius:9px;background:rgba(251,243,223,.035)}.journal-beast+.journal-beast{margin-top:8px}.journal-beast.boss{border-color:rgba(255,120,96,.5);background:rgba(190,60,40,.08)}.journal-who{display:grid;align-content:start;justify-items:center;gap:7px;text-align:center}.journal-who canvas{width:144px;height:112px;image-rendering:pixelated;border-radius:8px;background:radial-gradient(ellipse at 50% 82%,color-mix(in srgb,var(--c) 30%,transparent),rgba(251,243,223,.03) 62%)}.journal-who button{min-height:42px;padding:0 16px;border:1px solid var(--line);border-radius:4px;background:rgba(251,243,223,.08);font-weight:500}
.journal-name{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 11px;margin-bottom:5px}.journal-name b{font-size:19px;font-weight:600}.journal-name em{font-style:normal;font-weight:600;font-size:15.5px;color:#fff3b8}.journal-name em.near{color:#ffc06a}.journal-name em.far{color:#ff8a7e}.journal-name span{font-size:14.5px;color:rgba(251,243,223,.8)}.journal-name u{padding:0 8px;border-radius:9px;background:rgba(255,120,96,.22);color:#ffb9a8;font-size:13.5px;line-height:19px;font-weight:600;text-decoration:none}
.journal-drops{display:grid;gap:1px}.journal-drop{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:1px 10px;align-items:center;min-height:32px;padding:1px 0;border-top:1px solid rgba(251,243,223,.09)}.journal-drop:first-child{border-top:0}.journal-drop>span{font-size:15.5px;line-height:1.3}.journal-drop>span small{margin-left:7px;font-size:13.5px;color:rgba(251,243,223,.72)}.journal-drop>b{font-size:15.5px;font-weight:600}.journal-drop .have{color:${PALE}}.journal-grades{grid-column:2/4;display:flex;flex-wrap:wrap;gap:0 13px;padding-bottom:3px;font-size:14px;color:rgba(251,243,223,.92)}
.journal-pet{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:0 10px;align-items:center;margin-top:6px;padding:6px 10px;border:1px solid rgba(159,224,138,.4);border-radius:7px;background:rgba(159,224,138,.08)}.journal-pet>span{font-size:15.5px}.journal-pet>b{font-size:15.5px;font-weight:600}.journal-pet small{grid-column:2/4;font-size:14px;line-height:1.4;color:rgba(251,243,223,.86)}
@media (max-width:620px){#journal .wb{padding:10px 11px 14px}.journal-lands{margin:-10px -11px 0;padding:9px 11px 8px}.journal-two{grid-template-columns:minmax(0,1fr)}.journal-card{padding:10px 11px 11px}.journal-beast{grid-template-columns:minmax(0,1fr);padding:10px 11px}.journal-who{grid-template-columns:auto minmax(0,1fr);justify-items:start;align-items:center;gap:12px;text-align:left}.journal-who canvas{width:120px;height:94px}}
@media (max-height:460px){#journal{height:calc(100dvh - 8px)}.journal-beast{grid-template-columns:132px minmax(0,1fr)}.journal-who canvas{width:128px;height:100px}.journal-lands{padding-top:6px;padding-bottom:6px}}`;

export class Journal {
  constructor(h) { this.h = h; css('journal-css', STYLE); this.jobs = []; this.pics = []; this.sure = null; this.t = 0;
    this.win = new Win('journal', 'สมุดบันทึก', { wide: true, tabs: [['tales', 'เควส'], ['beasts', 'มอนสเตอร์']], fill: w => this.fill(w), closed: () => this.end() });
    this.win.d.addEventListener('keydown', e => { if (e.code === 'KeyL') { e.preventDefault(); e.stopPropagation(); this.win.close(); } });
    this.eye = new IntersectionObserver(L => { for (const e of L) e.target.on = e.isIntersecting; }, { root: this.win.body, rootMargin: '160px 0px' }); $('bLog').onclick = () => { if (h.playing && h.T && !h.busy) this.open(); }; }
  get safe() { return this.win.shown; }
  enter() { this.win.close(); }
  leave() { this.win.close(); }
  open(tab) { const h = this.h; if (!h.T || h.busy) return; h.alone('journal'); this.sure = null; h.errands.seen(); this.win.show(tab); }
  end() { this.jobs.length = 0; this.pics.length = 0; this.eye.disconnect(); this.sure = null; }
  fill(w) { this.jobs.length = 0; this.pics.length = 0; this.eye.disconnect(); if (!this.h.T) return; if (w.tab === 'beasts') this.beasts(w); else this.tales(w); }

  // ---- errands
  tales(w) {
    const h = this.h, T = h.T, lv = h.F.level, b = w.body, of = st => TALE.filter(k => stage(T, k, lv) === st), head = (name, note) => { const e = el('h3', '', name); if (note) e.append(el('small', '', note)); b.append(e); };
    head('เส้นทางหลัก'); b.append(this.road()); const on = of('on').sort((p, q) => (q === T.track) - (p === T.track)), fresh = of('new').sort((p, q) => TALES[p].lv - TALES[q].lv), far = of('far'), done = of('done');
    if (on.length) { head('กำลังทำ'); for (const id of on) b.append(this.running(id)); } if (fresh.length) { head('รับได้ตอนนี้', 'มีคนรอให้คุณช่วยอยู่'); for (const id of fresh) b.append(this.offered(id)); }
    if (far.length) { head('ภายหลัง', 'ฝึกให้แกร่งขึ้นแล้วไปหาเขาได้เลย'); for (const id of far) { const Q = TALES[id]; b.append(line('journal-later', el('b', '', Q.name), el('span', '', `${Q.who}ที่${landName(Q.land)}`), el('em', '', `เลเวล ${Q.lv}`))); } }
    if (done.length) { head('ทำสำเร็จแล้ว', `${done.length} จาก ${TALE.length} เควส`); for (const id of done) { const Q = TALES[id]; b.append(line('journal-later', el('b', '', Q.name), el('span', '', `${Q.who}ที่${landName(Q.land)}`), el('em', 'ok', 'สำเร็จ'))); } } }
  /** the long road, step by step */
  road() {
    const h = this.h, T = h.T, lv = h.F.level, i = T.quest[0], s = STEPS[i], say = v => typeof v === 'function' ? v(T, lv) : v || '', c = el('div', 'journal-card main'); if (!s) { c.append(line('journal-top', el('b', '', 'เดินทางครบทุกบทแล้ว')), el('p', '', 'เส้นทางของคุณกลายเป็นตำนานไปแล้ว ยังมีเควสพิเศษ บอส และของระดับตำนานรออยู่')); return c; }
    const n = Math.min(s.n, T.quest[1]), bar = el('div', 'bar'), k = el('i'), next = STEPS[i + 1]; k.style.width = `${(i + n / s.n) / STEPS.length * 100}%`; bar.append(k);
    c.append(line('journal-top', el('b', '', say(s.t)), s.n > 1 ? el('span', '', `ทำแล้ว ${n}/${s.n}`) : '', el('span', 'tag', `บทที่ ${i + 1} จาก ${STEPS.length}`)), el('p', '', say(h.touch() && s.dt || s.d)), bar); if (next) c.append(el('p', 'dim', `บทถัดไป ${say(next.t)}`));
    const home = h.land.id === 'home', get = () => { if (h.land.id !== 'home') return { land: 'home' }; const g = h.quest.goal(); return g && { ...g, land: 'home', near: 2.2 }; }; if (s.at && (!home || h.quest.goal())) c.append(line('acts', button(home ? 'พาไป' : `กลับไป${landName('home')}`, () => this.go(() => h.errands.lead(get, true)), 'main'))); return c; }
  go(fn) { this.win.close(); fn(); }
  card(id, cls, ...top) { const Q = TALES[id], c = el('div', 'journal-card ' + cls); c.append(line('journal-top', el('b', '', Q.name), el('span', '', Q.kind), ...top)); return c; }
  half(name, e) { const d = el('div'); d.append(el('h4', '', name), e); return d; }
  prize(id) { const h = this.h, G = TALES[id].gift; return this.half('รางวัล', gifts(giftOf(h.T, id), `ประสบการณ์ +${num(h.F.need * G.xp)}`, G.gold, h.T, h.F.level)); }
  running(id) {
    const h = this.h, T = h.T, track = T.track === id, w = h.errands.now(id), s = taleStep(T, id), q = h.errands.spot(id), c = this.card(id, 'on', el('span', 'tag', track ? 'กำลังติดตาม' : '')), ask = this.sure === id;
    c.append(line('journal-two', this.half('ขั้นตอน', steps(h, id, T.tales[id][0], w.n, 'now')), this.prize(id))); if (s.land !== h.land.id) c.append(el('p', 'dim', `ขั้นนี้อยู่ที่${landName(s.land)}`)); else if (q?.note) c.append(el('p', 'dim', `${BEASTS[s.kind]?.name || ''}${q.note}`));
    c.append(line('acts', button('พาไป', () => this.go(() => h.errands.go(id, true)), 'main'), track ? '' : button('ติดตาม', () => { T.track = id; h.sound.chime(1); h.note(); h.errands.refresh(); this.win.fill(); }), button(ask ? 'กดอีกครั้งเพื่อยกเลิก' : 'ยกเลิกเควส', () => { if (!ask) { this.sure = id; this.win.fill(); return; } this.sure = null; drop(T, id); h.sound.cloth(); h.note(); h.errands.refresh(); h.errands.seen(); this.win.fill(); }, ask ? 'sure' : ''))); if (ask) c.append(el('p', 'dim', 'สิ่งที่ทำไปแล้วในเควสนี้จะเริ่มนับใหม่ แต่กลับไปรับได้อีกเสมอ')); return c; }
  offered(id) { const h = this.h, Q = TALES[id], c = this.card(id, '', el('span', 'tag', `เลเวล ${Q.lv}`)); c.append(el('p', '', Q.open), line('journal-two', this.half('ขั้นตอน', steps(h, id, -1)), this.prize(id)), line('acts', button('พาไป', () => this.go(() => h.errands.go(id, true)), 'main'), el('p', 'dim', `คุยกับ${Q.who}ที่${landName(Q.land)}เพื่อรับเควส`))); return c; }

  // ---- creatures. The land one stands in is written at once, all the others little by little while it is already being read
  beasts(w) {
    const h = this.h, T = h.T, luck = stats(T).luck, chips = this.chips = el('div', 'journal-lands'), key = el('div', 'journal-key'), here = KINDRED.some(q => q[0].id === h.land.id) ? h.land.id : 'home'; this.parts = {};
    for (const [l, K] of KINDRED) { const b = button(l.name, () => this.jump(l.id)), s = el('section', 'journal-land'), t = el('h3', '', l.name), room = el('div', 'wait'); b.dataset.l = l.id; b.style.setProperty('--c', l.css); s.style.setProperty('--c', l.css); t.append(el('small', '', `เลเวล ${BEASTS[K[0]].lv}-${BEASTS[K.at(-1)].lv}`)); room.style.height = K.length * 330 + 'px'; s.append(t, room); chips.append(b); this.parts[l.id] = { s, room, kinds: K.slice() }; }
    for (const g of GRADES) { const s = el('span', '', g.name); s.style.setProperty('--c', g.css); s.prepend(el('i')); key.append(s); }
    w.body.append(chips, key, el('p', 'journal-note', `อุปกรณ์ตกได้ 5 ระดับ สีบอกโอกาสของแต่ละระดับ มอนสเตอร์เลเวลสูงให้ระดับดีกว่า บอสให้ดีที่สุด ค่าโชคช่วยเพิ่มโอกาส${luck > 0 ? ` ตอนนี้คุณโชคดีขึ้นอีก ${pc(luck)} จากตัวเลขในสมุด` : ''}`), ...Object.values(this.parts).map(q => q.s));
    this.build(here); for (const [l] of KINDRED) if (l.id !== here) this.jobs.push(l.id); this.t = 0; this.light(); if (here !== KINDRED[0][0].id) queueMicrotask(() => { if (this.parts[here].s.isConnected) this.jump(here); }); /* the window puts its old place back first */ w.body.onscroll = () => { this.moved = true; }; }
  /** writes the next pages of a land; n = how many at most. What is above the eye must not push the text away */
  build(id, n = 99) { const q = this.parts[id], b = this.win.body; if (!q) return true; const above = q.s.offsetTop + q.s.offsetHeight < b.scrollTop + 60, h0 = q.s.offsetHeight; while (n-- > 0 && q.kinds.length) q.s.insertBefore(this.beast(q.kinds.shift()), q.room); q.room.style.height = q.kinds.length * 330 + 'px'; q.room.hidden = !q.kinds.length; if (above) b.scrollTop += q.s.offsetHeight - h0; return !q.kinds.length; }
  jump(id) { this.build(id); this.win.body.scrollTop = this.parts[id].s.offsetTop - this.chips.offsetHeight + 2; this.light(); }
  /** the chip of the land that is being read */
  light() { const b = this.win.body; let on = null; for (const id in this.parts) if (!on || this.parts[id].s.offsetTop - this.chips.offsetHeight - 40 <= b.scrollTop) on = id; if (on === this.lit && this.chips.querySelector('[aria-pressed=true]')) return; this.lit = on; for (const c of this.chips.children) { const y = c.dataset.l === on; c.setAttribute('aria-pressed', y); if (y) this.chips.scrollLeft = c.offsetLeft - (this.chips.clientWidth - c.offsetWidth) / 2; } }
  beast(kind) {
    const h = this.h, T = h.T, B = BEASTS[kind], c = el('div', 'journal-beast' + (B.boss ? ' boss' : '')), v = el('canvas'), n = T.book[kind] || 0, who = line('journal-who', v, button('พาไปล่า', () => this.go(() => h.errands.hunt(kind)))), L = el('div', 'journal-drops'), d = B.lv - h.F.level; v.width = 72; v.height = 56; v.setAttribute('aria-hidden', 'true'); v.kind = kind; c.style.setProperty('--c', KINDS[kind].au?.css || '#fbf3df'); this.pics.push(v); this.eye.observe(v);
    const right = line('', line('journal-name', el('b', '', B.name), el('em', danger(d), `เลเวล ${B.lv}`), B.boss ? el('u', '', 'บอส') : '', el('span', '', n ? `ปราบแล้ว ${num(n)} ตัว` : 'ยังไม่เคยปราบ')), L); for (const q of page(kind)) if (!ITEMS[q.id]?.lure) L.append(this.drops(kind, q));
    if (tame(kind)) { const lure = 'l' + kind, p = B.drops.find(q => q[0] === lure)[1], e = el('span', '', PETS[kind].lure); if (T.bag[lure]) e.append(el('small', 'have', ` มีอยู่ ${num(T.bag[lure])}`)); right.append(line('journal-pet', pic(lure, 'sm'), e, el('b', '', pc(p)), el('small', '', `ใช้จับเป็นคู่หู โอกาสจับได้ ${pc(chance(T, kind, B.lv, 1))} ถ้า HP เหลือน้อยเป็น ${pc(chance(T, kind, B.lv, 0.1))} ปล่อยตรงจังหวะพอดีจะสูงกว่านี้อีก`))); } c.append(who, right); return c; }
  /** one thing that falls: its picture, its name, how often, and for things to wear how often in which grade */
  drops(kind, q) {
    const T = this.h.T, own = q.what === 'own' ? ownArm(T, q.tier) : null, id = q.id || own || JOBS.knight.arms[q.tier - 1], t = el('span', '', q.what === 'any' ? `อาวุธขั้น ${q.tier} สุ่มอาชีพ` : q.what === 'own' && !own ? `อาวุธขั้น ${q.tier} ของอาชีพคุณ` : ITEMS[id].name + (q.n > 1 ? ` x${q.n}` : '')), note = s => t.append(el('small', '', s)); if (own) note('อาชีพคุณ'); else if (q.what === 'own') note('เลือกอาชีพก่อน');
    const sure = BEASTS[kind].drops.find(z => z[0] === (q.id || (q.what === 'own' ? '@' : '*') + q.tier))?.[2]; if (sure && ITEMS[id].slot && (q.id || own) && mine(T, id) && !has(T, id)) note(`ชิ้นแรกได้แน่ใน ${Math.max(1, sure - (T.pity[id] || 0))} ตัว`);
    const r = line('journal-drop', pic(id, 'sm'), t, el('b', '', pc(q.p))); if (q.grades) { const g = el('div', 'journal-grades'); q.grades.forEach((p, i) => { if (p <= 0) return; const s = el('span', '', pc(p)); s.style.setProperty('--c', GRADES[i].css); s.title = GRADES[i].name; s.prepend(el('i')); g.append(s); }); r.append(g); } return r; }

  /** pages that are not written yet, and the pictures: they breathe while they can be seen */
  update(g, dt) {
    if (!this.win.shown) return; if (this.jobs.length) { if (this.build(this.jobs[0], 1)) this.jobs.shift(); } if (this.moved) { this.moved = false; if (this.win.tab === 'beasts') this.light(); } this.t += dt; let fresh = 1;
    for (const c of this.pics) { if (!c.on) continue; const K = KINDS[c.kind], ready = c.r; if (!ready && fresh-- <= 0) continue; const r = c.r ||= reel(this.h, c.kind, 'idle', 0, K.au?.css); if (!r) continue; const i = Math.floor(this.t * Math.min(9, r.fps)) % r.f.length; if (c.i === i) continue; c.i = i; const [x, y, w, hh] = r.box, cx = c.getContext('2d'), k = Math.min(1, 70 / w, 54 / hh); if (!ready && k < 1) { c.width = 144; c.height = 112; } const m = c.width / 72, W = Math.round(w * (m > 1 ? Math.min(2 * k, 1) : 1)), H = Math.round(hh * (m > 1 ? Math.min(2 * k, 1) : 1)); cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, c.width, c.height); cx.drawImage(r.f[i], x, y, w, hh, (c.width - W) >> 1, c.height - H - 3, W, H); } }
}
