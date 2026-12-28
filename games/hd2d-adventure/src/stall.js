// The shop of the player. A merchant has a small stall that stands where he puts it up and sells by itself while he walks away, fights or sleeps. Everybody else who has
// learned it (tales.js, vendor) sits down behind a cloth with his goods and stays there until he closes. How both look is in booth.js, what others see of it in shops.js.
// What is sold, how fast and for how much is decided in trade.js. Here it can be seen: the stall with the first goods on its counter,
// travellers who come and look (made up by the game), coins that pile up, and the window with the places, the prices and the money.
import { served } from './online.js';
import { LAZY, canStall, wooden, PLACES, SIT, SIGN, signOf, serve, catchUp, closeStall, patience, dear, lot, bid } from './trade.js';
import { Booth, bake, TRAY } from './booth.js';
import { TALES, taleStep, stage } from './tales.js';
import { item, label, price, spare, order, stats, RICH, FULL } from './items.js';
import { FIRST } from './jobs.js';
import { isSmith } from './craft.js';
import { colliders, features } from './props.js';
import { U } from './shading.js';
import { heightAt, waterAt, inTown, REALMS, X0, Z0, SX } from './map.js';
import { WARPS } from './places.js';
import { groundAt } from './player.js';
import { Sprite } from './sprite.js';
import { others } from './market.js';
import { AURA } from './vfx.js';
import { angDiff, clamp, TAU, FONT } from './util.js';
import { $, el, css, num, coins, pic, named, gradeName, tile, button, stepper, Win } from './ui.js';

const R = Math.random, pick = a => a[Math.floor(R() * a.length)], CSS = '#f2b066', REACH = 4.6 /* as far as ROOM puts it, and a step more */, SIGHT = 30, WARPED = 14;

// ---- the place for it
/** where it may go, seen from the feet of the one who puts it up: beside him first, then behind him, then a step farther off */
const ROOM = [[2.95, 0], [-2.95, 0], [0, -2.3], [2.7, -1.6], [-2.7, -1.6], [2.6, 1.6], [-2.6, 1.6], [4, 0], [-4, 0], [0, -3.6], [3.4, -2.8], [-3.4, -2.8], [3.4, 2.4], [-3.4, 2.4]], HERE = [[0, 0]] /* a cloth lies before whoever sits */;
/** in town, a few steps from the fountain: here is always room */
const TOWNSPOT = [-107, -52];

// ---- words
/** how soon it goes, in words: from the seconds one waits for a buyer */
const SPEED = [[60, 'ขายไว', 'good'], [200, 'ปานกลาง', 'stall-mid'], [1500, 'ช้า', 'stall-slow'], [Infinity, 'แทบไม่มีคนซื้อ', 'bad']], speed = (key, cost, gold, wood) => { const t = dear(key, cost) ? Infinity : patience(cost, price(key), gold) / (wood ? 1 : LAZY); return [...(SPEED.find(q => t < q[0]) || SPEED.at(-1)).slice(1), t]; };
const span = t => t < 90 ? `${Math.max(10, Math.round(t / 10) * 10)} วินาที` : t < 5400 ? `${Math.round(t / 60)} นาที` : 'กว่าชั่วโมง';
const HEAPS = [['ผลึกวิญญาณ', I => I.soul], ['แร่ตีบวก', I => I.ore || I.boost], ['อาวุธและเครื่องแต่งตัว', I => I.slot], ['อาหารและของกิน', I => I.dish || I.eat], ['ไข่และตะเกียง', I => I.egg || I.lamp], ['ของล่อมอนสเตอร์', I => I.lure], ['อุปกรณ์คู่หู', I => I.pslot], ['วัสดุและวัตถุดิบ', I => I.stuff || I.part || I.raw]], PARTS = [80, 100, 120, 150];
const COME = ['มีอะไรขายบ้างนะ', 'ขอดูหน่อย', 'ร้านน่ารักดี'], TAKE = ['เอาอันนี้', 'กำลังหาอยู่พอดี', 'ถูกใจเลย'], DEAR = ['แพงไปหน่อย', 'ขอคิดดูก่อน'], PASS = ['ไว้แวะมาใหม่', 'ขอเดินดูก่อน'];
/** where a stall stands, said with the nearest crystal: the land need not be loaded for it */
const place = S => { const home = S.land === 'home', L = home ? WARPS : REALMS[S.land]?.warps || [], w = L.reduce((a, b) => !a || Math.hypot(b.x - S.at[0], b.z - S.at[1]) < Math.hypot(a.x - S.at[0], a.z - S.at[1]) ? b : a, null); return `${w ? w.name : ''} ${home ? 'แดนผาสายน้ำ' : REALMS[S.land]?.name || ''}`.trim(); };
// other people wear other colours: tunic, scarf, hair
const DRESS = [{ tunic: [1.25, 0.62, 0.30], scarf: [0.35, 0.75, 0.55], hair: [0.55, 0.36, 0.22] }, { tunic: [0.40, 0.95, 0.52], scarf: [0.95, 0.78, 0.30], hair: [0.34, 0.30, 0.30] }, { tunic: [1.15, 0.42, 0.62], scarf: [0.92, 0.90, 0.85], hair: [0.95, 0.72, 0.36] }, { tunic: [0.72, 0.55, 1.20], scarf: [0.95, 0.52, 0.28], hair: [0.42, 0.26, 0.20] }, { tunic: [1.10, 0.98, 0.62], scarf: [0.36, 0.48, 0.95], hair: [0.75, 0.42, 0.24] }], SHEETS = ['hero', 'hero', 'mage', 'archer', 'priest', 'assassin'];

css('stall-css', `#stall{--sg:${CSS}}#stall .stall-top{display:flex;flex-wrap:wrap;align-items:center;gap:3px 14px;margin-bottom:9px;font-size:15.5px}#stall .stall-top b{margin-right:auto;font-weight:600;color:#ffe2a0}
#stall .stall-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,318px),1fr));gap:8px}#stall .stall-grid .card{display:grid;align-content:space-between;gap:6px;margin:0}#stall .stall-grid .row{gap:10px;line-height:1.45}#stall .stall-grid small{display:block;font-size:14.5px;color:rgba(251,243,223,.78)}#stall .stall-cost{text-align:right}
#stall .stall-pace{margin-right:auto;font-size:15px;font-weight:500}#stall .stall-mid{color:#ffe2a0}#stall .stall-slow{color:#ffc58a}#stall .acts{align-items:center;margin-top:0}#stall .stall-grid .acts button{padding:0 14px}
#stall .stall-add{display:grid;place-content:center;justify-items:center;min-height:96px;border:1.5px dashed rgba(242,176,102,.65);border-radius:8px;background:rgba(242,176,102,.07);font-weight:600;font-size:17px;color:#ffd9a6}#stall .stall-add small{font-weight:400}#stall .stall-add:hover:not(:disabled){background:rgba(242,176,102,.16)}#stall .stall-add:disabled{opacity:.6;cursor:default}
#stall .stall-sold{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:2px 18px}#stall .stall-sold .row{min-height:34px;border-bottom:1px solid rgba(251,243,223,.12)}
#stall .stall-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-top:4px}#stall .stall-line button:not(.step button){height:42px;padding:0 14px;border:1px solid var(--line);border-radius:4px;background:rgba(251,243,223,.08);font-weight:500}#stall .stall-line button[aria-pressed=true]:not(.step button){background:var(--gold);color:#1c1a10;border-color:transparent}#stall .step input{width:122px;text-align:center;appearance:textfield;-moz-appearance:textfield}#stall .step input::-webkit-inner-spin-button{display:none}
#stall .stall-board{display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:15.5px;font-weight:500;color:#ffd9a6}#stall .stall-board input{flex:1 1 auto;min-width:0;max-width:340px;height:40px}#stall .stall-sold small{display:block;font-size:13.5px;line-height:1.3;color:rgba(251,243,223,.78)}#stall .stall-head{margin-bottom:4px}#stall .stall-head h3{margin:0;font-size:19px}#stall .stall-head h3 small{margin-left:9px;font-size:14.5px;font-weight:400;color:rgba(251,243,223,.8)}#stall .stall-say{min-height:48px;margin-top:9px}#stall ul{margin:6px 0 0;padding-left:20px;font-size:15.5px;line-height:1.55}#stall .tile{min-width:0;font-size:14px;line-height:1.45}#stall .tile b{font-size:14px}#stall .tile u{left:3px;top:3px;transform:none;background:rgba(242,176,102,.94);color:#2a1606;font-size:12.5px}@media (max-width:560px){#stall .tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (min-width:640px){#stall .stall-two{display:grid;grid-template-columns:1fr 1.35fr;gap:0 26px;align-items:start}#stall .stall-two h3{margin-top:8px}}@media (max-height:460px){#stall .stall-say{min-height:0;margin-top:5px}#stall .stall-add{min-height:72px}#stall .stall-head .ic{--s:45px}#stall .stall-two h3{margin-top:2px}}`);

export class Stall {
  constructor(h) { this.h = h; this.view = 'home'; this.guests = []; this.rain = []; this.booth = null; this.acc = 0; this.next = 3; this.hush = 0; this.T = null; this.sales = [] /* what the server says was sold and nobody has been seen buying yet */; this.salesT = 0; this.quiet(); this.w = new Win('stall', 'ร้านของฉัน', { wide: true, purse: () => h.T ? h.T.gold : null, fill: w => this.fill(w), closed: () => { this.view = 'home'; this.sure = false; } }); }
  get safe() { return this.w.shown || this.grab; }
  /** whoever sits behind his goods stays there: every key comes here */
  get grab() { const S = this.h.T?.stall; return !!S?.open && !!S.rug && !!this.booth && this.h.playing && this.h.P.hearts > 0 && this.by; }
  /** is he where his cloth is */
  get by() { const S = this.h.T.stall, P = this.h.P; return this.here && Math.hypot(P.x - S.at[0], P.z - S.at[1]) < SIT - 2; }
  press(a) {
    const h = this.h; if (a === 'jump') return this.bound(); if (document.querySelector('dialog[open]:not(#bag)')) return others(a); if (['use0', 'use1', 'use2', 'bag', 'skill', 'attr', 'log', 'pet', 'cls', 'duty', 'party', 'guild', 'night'].includes(a)) return h.actions[a](); if (a === 'sit') return this.open(); this.bound(); }
  /** no way leads anywhere while the shop is open: says so, and true */
  bound() { if (!this.grab) return false; if (!(this.nagT > 0)) { this.nagT = 2.5; this.h.hud.hint(this.h.key('F', 'แตะปุ่มนั่ง') + ' แล้วเลือกปิดร้านก่อน จึงจะลุกไปที่อื่นได้', 4); } return true; }
  get g() { return this.booth?.g || null; }
  get here() { const S = this.h.T?.stall; return !!S?.open && S.land === this.h.land.id; }
  get mark() { return this.g && this.here ? this.spotted : null; }
  get gain() { return stats(this.h.T).gold; }
  quiet() { this.fresh = { n: 0, coins: 0, key: null, many: false, out: false, slept: false }; }

  // ---- time. T.stall.when is the moment up to which everything has been sold, and it only moves together with a sale: no second counts twice.
  // With a server it is the server that sells, all the time (acts_goods.js); what it sold comes as news, and the next visitor at the counter shows it
  heard({ L, slept, by }) { if (by) return this.paid(L, by); if (!this.h.T?.stall) return; if (slept) return this.news(L, true); this.sales.push(...L); }
  /** another player has bought something: the server has told both at once */
  paid(L, by) {
    const h = this.h, S = h.T?.stall, c = L.reduce((s, q) => s + q[2], 0), n = L.reduce((s, q) => s + q[1], 0); h.sound.coin(); h.hud.hint(`${by} ซื้อ${L.length > 1 ? `ของ ${L.length} อย่าง` : `${label(L[0][0])}${n > 1 ? ` ${num(n)} ชิ้น` : ''}`} ได้ ${num(c)} เหรียญ${S?.rug ? '' : ' เงินรออยู่ที่ร้าน'}`, 6);
    if (this.booth) { const [x, y, z] = this.to(0, 0.6, this.booth.rug ? 1.9 : 3.55); h.overlay.text(x, y, z, `+${num(c)} เหรียญ`, '#ffd457', 0.86); } }
  /** somebody is just writing the name of his shop: the window must not be drawn anew under his hands */
  get writing() { return this.w.shown && document.activeElement?.classList.contains('stall-name'); }
  synced(C) { if (!C.has('stall')) { if (C.has('bag') && this.w.shown && this.view === 'pick') this.w.fill(); return; } const S = this.h.T?.stall; if (this.g ? !this.here : this.here) { this.up(); this.shade(); } this.look(); if (this.w.shown && this.view === 'home' && !this.sure && !this.writing) this.w.fill(); if (!S) this.quiet(); }
  /** the land or the character is a new one */
  enter() { const h = this.h, T = h.T; this.down(); if (this.T !== T) { this.T = T; this.quiet(); } if (!T) { this.shade(); return; } this.nap(); this.up(); this.shade(); this.acc = 0; this.next = 2.5; this.far = true; }
  begin() { const h = this.h; this.sales.length = 0; if (h.led) h.link.listen('sold', q => this.heard(q)); if (h.T) { if (h.T.stall?.rug && !this.led) this.fold(); this.nap(); if (this.g ? !this.here : this.here) { /* the first page showed him with a shop that has been packed up since */ this.up(); this.shade(); } this.look(); } }
  /** the cloth is rolled up: its owner has gone, or the game was closed meanwhile. With a server that one does it by itself (hero.mjs) */
  fold() { const T = this.h.T; if (!closeStall(T) && T.stall) T.stall.open = false; this.down(); this.h.note(); }
  leave(quit) { this.down(); this.w.close(); if (quit) this.shade(); }
  /** nobody was here for a while */
  /** the server does the selling (or will do it in a moment: the line is only being made) */
  get led() { const h = this.h; return h.led || (served && h.who === 'me'); }
  nap() { const S = this.h.T.stall; if (this.led || !S?.open || !canStall(this.h.T)) return; this.news(catchUp(this.h.T, Date.now(), this.gain), true); }
  /** sells for the time since the last look at it. In another land it goes at the pace of an absent owner */
  trade() { if (this.led) return this.sales.splice(0); const T = this.h.T, S = T.stall, now = Date.now(), till = Math.max(now, S.when + this.acc * 1000) /* a slow machine cuts its frames short */, out = this.here ? serve(T, (till - S.when) / 1000, this.gain) : catchUp(T, till, this.gain); S.when = now; this.acc = 0; if (out.length && this.w.shown && this.view === 'home' && !this.writing) this.w.fill(); return out; }
  news(L, slept) { const f = this.fresh; for (const [k, n, c] of L) { f.many ||= !!f.key && f.key !== k; f.key = k; f.n += n; f.coins += c; } if (L.length) { f.slept ||= !!slept; f.out = !this.h.T.stall.list.length; if (slept) this.hush = 0; } }
  say() { const f = this.fresh, S = this.h.T.stall; this.hush = 100; this.h.hud.hint(`${f.slept ? 'ตอนคุณไม่อยู่ ร้านขาย' : 'ร้านของคุณขาย'}${f.many ? 'ได้' : label(f.key)} ${num(f.n)} ชิ้น ${f.many ? 'รวม' : 'ได้'} ${num(f.coins)} เหรียญ${f.out ? ' ของหมดร้านแล้ว' : S.till ? ' เงินรออยู่ที่ร้าน' : ''}`, 6); this.quiet(); }
  /** he sits, and looks at whoever comes. If something has carried him off, the shop closes behind him */
  mind(dt) {
    const h = this.h, { P, T } = h, S = T.stall; this.nagT -= dt; if (h.busy || !h.playing) return; if (!this.grab) { if ((this.lostT = (this.lostT || 0) + dt) > 1.5) { this.lostT = -4; if (h.act('stallDown')?.all) h.hud.hint('ปิดร้านแล้ว ของกลับเข้ากระเป๋าครบ', 4); } return; }
    this.lostT = 0; if (!P.sit) P.rest(true); if (P.sit) P.heading = S.at[2]; if (Math.hypot(h.input.x, h.input.y) > 0.6 && !document.querySelector('dialog[open]')) this.bound(); if (h.brain.lure) h.brain.lure = null; }

  update(g, dt) {
    const h = this.h, T = h.T, S = T?.stall, P = h.P; if (this.rain.length) this.shower(dt); if (!S) return; if (S.open && S.rug) { this.mind(dt); if (!T.stall?.open) { if (this.booth) this.down(); return; } }
    if (!canStall(T) || (S.open && !S.rug && !wooden(T))) { /* a trial character took another trade: everything goes back into the bag */ if (S.open && !this.led) { closeStall(T); if (T.stall) T.stall.open = false; this.down(); this.shade(); h.gold(); } return; }
    if (!S.open) return; this.acc += dt; this.hush -= dt; if (this.guests.length) this.crowd(g);
    if (!this.led && Date.now() - S.when > 60000 + this.acc * 1000) { this.nap(); this.acc = 0; } /* the page was asleep */
    const d = this.g ? Math.hypot(P.x - S.at[0], P.z - S.at[1]) : 1e9, close = d < SIGHT;
    if (close && S.list.length && this.guests.length < 2 && !this.guests.some(q => q.do !== 'go') && (this.next -= dt) < 0) this.next = this.invite() ? 3 + R() * 5 : 2;
    if (this.led) { if (!this.sales.length) this.acc = 0; else if (this.acc > (close ? 28 : 2)) { this.acc = 0; this.news(this.trade()); } } else if (this.acc > (close ? 28 : 12)) this.news(this.trade()); if (this.fresh.n && this.hush < 0 && !(h.hud.hintT > 0) && !this.w.shown) this.say();
    if (!this.g) return; if (d > 6) this.far = true; else if (d < REACH && this.far && P.hearts > 0) { this.far = false; if (S.till) this.gather(); }
    if ((this.lookT = (this.lookT || 0) - dt) < 0) { this.lookT = 0.2; this.look(); }
    const n = U.uNight.value; if (n > 0.3 && d < 26) { this.lamp ||= h.vfx.light(...this.to(0, 1.1, 1.7), 5.2, [2.1, 1.05, 0.36], 0.4, 1e9); this.lamp.k = 0.42 * Math.min(1, (n - 0.3) * 3); } else if (this.lamp) { this.lamp.life = 0; this.lamp = null; } }

  // ---- where it may stand
  /** from the stall's own directions into the world: u to its right, v to the customers */
  to(u, v, y = 0) { return this.booth.to(u, v, y); }
  /** the same for a cloth before somebody who sits at x, z */
  lay(x, z, a) {
    const s = Math.sin(a), c = Math.cos(a), y = heightAt(x, z), on = (u, v) => [x + c * u + s * v, z - s * u + c * v]; for (const u of [-1.05, 0, 1.05]) for (const v of [0, 0.6, 1.5]) { const [X, Z] = on(u, v); if (Math.abs(heightAt(X, Z) - y) > 0.12) return 'พื้นไม่เรียบ'; if (waterAt(X, Z) > heightAt(X, Z)) return 'ใกล้น้ำเกินไป'; }
    if (this.taken(x, z, 2.6)) return 'ใกล้ร้านอื่นเกินไป'; const [X, Z] = on(0, 1); for (const f of this.h.land.folk.list) if (Math.hypot(f.x - X, f.z - Z) < 1.9) return 'ใกล้ผู้คนเกินไป'; for (const w of features.warps) if (Math.hypot(w.to[0] - X, w.to[1] - Z) < 2 || Math.hypot(w.x - X, w.z - Z) < 2) return 'ขวางหน้าคริสตัล';
    for (const q of colliders) { if (q.top < y + 0.15 || q.base > y + 2) continue; const dx = q.x - X, dz = q.z - Z, r = q.box ? Math.max(q.hx, q.hz) : q.r, u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(dx) > q.r + 3 || Math.abs(dz) > q.r + 3) continue; if (Math.max(0, Math.abs(u) - 1.05) ** 2 + Math.max(0, Math.abs(v) - 0.5) ** 2 < r * r) return 'มีของขวางอยู่'; } return ''; }
  /** does the shop of somebody else stand there */
  taken(x, z, r) { return (this.h.shops?.places || []).some(q => Math.hypot(q[0] - x, q[1] - z) < r); }
  /** '' = it can stand at x, z looking along a, else why not */
  check(x, z, a) {
    if (!wooden(this.h.T)) return this.lay(x, z, a); if (this.taken(x, z, 4)) return 'ใกล้ร้านอื่นเกินไป';
    const s = Math.sin(a), c = Math.cos(a), y = heightAt(x, z); for (const u of [-2.3, -1.1, 0, 1.1, 2.3]) for (const v of [-1.1, 0, 1.1, 2.4]) if (Math.abs(heightAt(x + c * u + s * v, z - s * u + c * v) - y) > 0.26) return 'พื้นไม่เรียบ';
    for (let i = 0; i < 12; i++) { const X = x + Math.sin(i / 12 * TAU) * 3, Z = z + Math.cos(i / 12 * TAU) * 3; if (waterAt(X, Z) > heightAt(X, Z)) return 'ใกล้น้ำเกินไป'; }
    for (const f of this.h.land.folk.list) { if (Math.hypot(f.x - x, f.z - z) < 3) return 'ใกล้ผู้คนเกินไป'; const L = f.route; if (L) for (let i = 0; i < L.length; i++) { const [p, q] = L[i], [m, n] = L[(i + 1) % L.length], dx = m - p, dz = n - q, t = clamp(((x - p) * dx + (z - q) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(p + dx * t - x, q + dz * t - z) < 2.4) return 'มีคนเดินผ่านประจำ'; } }
    for (const w of features.warps) if (Math.hypot(w.to[0] - x, w.to[1] - z) < 2.8) return 'ขวางหน้าคริสตัล';
    for (const q of colliders) { const dx = q.x - x, dz = q.z - z; if (Math.abs(dx) > q.r + 5 || Math.abs(dz) > q.r + 5 || q.top < y + 0.2 || q.base > y + 3) continue; if (q.top > y + 1.8 && q.r > 1.2) { const e = q.box ? Math.hypot(Math.max(0, Math.abs(dx * q.ux + dz * q.uz) - q.hx), Math.max(0, Math.abs(dx * q.uz - dz * q.ux) - q.hz)) : Math.hypot(dx, dz) - q.r; if (e < 3) return 'ใกล้กำแพงเกินไป'; } const r = (q.box ? Math.max(q.hx, q.hz) : q.r) + (q.tree ? 0.8 : 0), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < 2.4 + r && v > -1.1 - r && v < 1.9 + r) return 'มีของขวางอยู่'; }
    return ''; }
  /** does nothing tall stand between it and the lens: a tree or a house would hide the counter */
  seen(x, z, a) { const s = Math.sin(a), c = Math.cos(a), y = heightAt(x, z); return !colliders.some(q => { if (q.top < y + 2.2) return false; const dx = q.x - x, dz = q.z - z, v = dx * s + dz * c, r = q.tree ? 2.8 : q.r; return v > 0 && v - r < (q.tree ? 5.5 : q.top - y - 1) && Math.abs(dx * c - dz * s) < 1.6 + r; }); }
  /** beside you, on the side where there is room, or behind you: { at } or { why } */
  spot() {
    const h = this.h, P = h.P, a = Math.round(h.cam.yaw % TAU * 100) / 100, k = [Math.round(P.x * 4), Math.round(P.z * 4), a, h.land.id].join(); if (this.memo?.k === k && h.time - this.memo.t < 1.5) return this.memo.r; const s = Math.sin(a), c = Math.cos(a), room = wooden(h.T) ? ROOM : HERE; let why = '';
    if (P.state !== 'ground' || Math.abs(P.y - heightAt(P.x, P.z)) > 0.3) why = 'ยืนบนพื้นราบก่อน'; else if (!(h.land.id === 'home' && inTown(P.x, P.z)) && !features.warps.some(w => Math.hypot(w.x - P.x, w.z - P.z) < WARPED)) why = 'ตั้งร้านได้ในเมืองธารศิลา หรือใกล้คริสตัลวาร์ปของทุกแดน';
    let at = null, seen = false; if (!why) for (const [u, v] of room) { if (seen) break; const x = P.x + c * u + s * v, z = P.z - s * u + c * v, no = this.check(x, z, a); if (no) { why ||= no; continue; } seen = this.seen(x, z, a); if (!at || seen) at = [x, z, a].map(q => Math.round(q * 100) / 100); }
    this.memo = { k, t: h.time, r: at ? { at } : { why } }; return this.memo.r; }
  /** the nearest place around the next crystal where there is room, and where to stand beside it; null = none */
  free() {
    const h = this.h, P = h.P, a = Math.round(h.cam.yaw % TAU * 100) / 100, s = Math.sin(a), c = Math.cos(a), W = features.warps, w = h.land.id === 'home' && inTown(P.x, P.z) ? W.find(k => k.id === 'square') : W.reduce((a, b) => !a || Math.hypot(b.x - P.x, b.z - P.z) < Math.hypot(a.x - P.x, a.z - P.z) ? b : a, null), N = h.land.nav, fits = (x, z) => (wooden(h.T) ? ROOM : HERE).map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]).filter(q => !this.check(...q, a)); let some = null; if (!w) return null; if (w.id === 'square' && fits(...TOWNSPOT).length) return TOWNSPOT;
    for (let d = 2; d < 13; d++) for (let i = 0; i < 4 * d; i++) { const x = w.x + Math.sin(i / d * TAU / 4) * d, z = w.z + Math.cos(i / d * TAU / 4) * d, k = Math.floor(x - X0) + Math.floor(z - Z0) * SX; if (N.f[k]) continue; const L = fits(x, z); if (L.some(q => this.seen(...q, a))) return [x, z]; if (L.length) some ||= [x, z]; } return some; }
  use() {
    const h = this.h, T = h.T, S = T?.stall; if (!T || !canStall(T)) return null; if (!S?.open && !wooden(T) && !h.P.sit && !this.due) return null; /* whoever sells now and then finds it in the menu, or where he sits down */ if (!S?.open) { const q = this.spot(); return q.at ? { d: this.due ? 0.05 : 6, label: 'ตั้งร้าน', css: CSS, go: () => this.set() } : h.land.id === 'home' && inTown(h.P.x, h.P.z) ? { d: this.due ? 0.05 : 6, label: 'ตั้งร้าน', sub: 'หาที่ว่าง', css: CSS, go: () => this.open() } : null; }
    if (!this.g) return null; const d = Math.hypot(h.P.x - S.at[0], h.P.z - S.at[1]); if (S.rug) return [{ d: 0.1, label: 'ร้านของฉัน', sub: S.list.length ? `วาง ${S.list.length} อย่าง` : 'ยังไม่มีของ', css: CSS, go: () => this.open() }, { d: 0.2, label: 'ปิดร้าน', css: CSS, go: () => this.pack() }]; return d < REACH ? { d: Math.max(0.2, d - 1.4), label: 'ร้านของฉัน', sub: S.till ? `${num(S.till)} เหรียญ` : S.list.length ? '' : 'ยังไม่มีของ', css: CSS, go: () => this.open() } : null; }
  /** the errand of the lady with the sign waits for this */
  get due() { const T = this.h.T; return taleStep(T, 'vendor')?.do === 'vend'; }
  /** puts it up right here */
  set() { const h = this.h, T = h.T, q = this.spot(), rug = !wooden(T); if (!q.at) { h.hud.hint(q.why, 3.5); return false; } if (rug) { h.mount.off(); if (h.arena.auto) h.actions.auto(); h.brain.lure = h.errands.going = null; h.people?.stop(); if (!h.P.sit && !h.P.rest(true)) { h.hud.hint('หยุดนิ่งบนพื้นราบก่อน แล้วค่อยตั้งร้าน', 3); return false; } } if (!h.act('stallUp', q.at)) return false; this.memo = null; this.lostT = this.nagT = 0; this.acc = 0; this.next = 3; this.far = false; this.up(); this.shade(); const [x, , z] = this.to(0, rug ? 1 : 0); h.sound.cloth(); if (!rug) h.sound.anvil(false); h.vfx.ring(x, this.y, z, 2.6, AURA.gold, 0.4, 0.8); h.fx.dust(x, this.y, z, 14, 1.6); h.note(); h.vfx.after(0.75, () => { if (this.here && !document.querySelector('dialog[open]')) this.open(); }); return true; }

  // ---- in the world
  up() { const h = this.h, T = h.T, S = T?.stall; this.down(); if (!S?.open || S.land !== h.land.id || !canStall(T)) return; const [x, z] = S.at; this.booth = new Booth(h, { at: S.at, name: signOf(T), rug: S.rug }); this.y = this.booth.y; this.spotted = { x, z, css: CSS, name: 'ร้านของฉัน' }; this.look(); }
  /** out of the world, without a trace */
  down() { for (const q of this.guests) q.s?.remove(); this.guests.length = this.rain.length = 0; if (this.lamp) { this.lamp.life = 0; this.lamp = null; } if (!this.booth) return; if (!this.booth.rug) this.cast = this.drawn; this.booth.remove(); this.booth = null; }
  /** a stall of wood that was put up or taken down throws its shadow on the land */
  shade() { const h = this.h, on = !!this.booth && !this.booth.rug; if (!on && this.cast !== h.land) return; this.cast = null; if (on) this.drawn = h.land; bake(h); }
  /** what lies on the counter and in the tray */
  look() { const S = this.h.T?.stall; if (!this.booth || !S) return; this.booth.till(S.till); this.booth.stock(S.list.map(q => q[0])); }

  // ---- the travellers who come to look
  /** a way on foot that a stranger would take, as few straight lines as will do; null = there is none */
  way(x0, z0, x1, z1) { const N = this.h.land.nav, p = N.path(x0, z0, x1, z1); if (!p.whole || p.length < 3 || p.cost > 30 || p.some((c, i) => N.f[c] === 2 || (i && Math.abs(N.h[c] - N.h[p[i - 1]]) > 0.8))) return null; const q = p.map(c => [c % SX + X0 + 0.5, Math.floor(c / SX) + Z0 + 0.5]), out = []; q[0] = [x0, z0]; for (let i = 0; i < q.length - 1;) { let j = q.length - 1; while (j > i + 1 && !N.clear(...q[i], ...q[j])) j--; out.push(q[i = j]); } out[out.length - 1] = [x1, z1]; return out; }
  invite() {
    const h = this.h, S = h.T.stall, [x, z, a] = S.at, u = this.guests.some(q => q.u < 0) ? 0.5 + R() * 0.5 : -1 + R() * 1.6, [X, , Z] = this.to(u, 2.15), i = Math.min(S.list.length - 1, Math.floor(R() * S.list.length)); for (let k = 0; k < 6; k++) { const b = a + (R() - 0.5) * 3, d = 9 + R() * 4, x0 = x + Math.sin(b) * d, z0 = z + Math.cos(b) * d, w = this.way(x0, z0, X, Z); if (!w) continue;
      const sheet = pick(SHEETS), q = { do: 'come', x: x0, z: z0, y: heightAt(x0, z0), h: Math.atan2(w[0][0] - x0, w[0][1] - z0), way: w, back: [[x0, z0], ...w.slice(0, -1)].reverse(), leg: 0, step: 0, t: 0, in: 0, u, v: 1.9 + R() * 0.5, key: S.list[i][0], s: null, words: '', wt: 0 }; this.guests.push(q); h.need(sheet).then(() => { if (!this.guests.includes(q)) return; q.s = new Sprite(h.tex[sheet], h.meta[sheet], h.scene, h.pipe.dynScene); if (sheet === 'hero') q.s.dress(pick(DRESS)); q.s.aura(pick([AURA.frost, AURA.wind, AURA.holy, AURA.fire]), 0); q.s.u.uSolve.value = 1; }).catch(() => { q.in = -1; }); return true; } return false; }
  tell(q, s, t = 2) { q.words = s; q.wt = t; }
  crowd(dt) {
    const h = this.h, T = h.T, S = T.stall, yaw = h.cam.yaw; for (const q of this.guests) { q.t += dt; q.wt -= dt; let moving = false; if (!q.s) continue; q.in = q.do === 'go' && q.leg >= q.way.length ? q.in - dt * 2.4 : Math.min(1, q.in + dt * 2.4);
      if (q.do === 'look') { const to = Math.atan2(S.at[0] - q.x, S.at[1] - q.z); q.h += angDiff(q.h, to) * (1 - Math.exp(-8 * dt)); if (q.t > q.wait && !q.done) { q.done = true; this.decide(q); } if (q.done && q.t > q.wait + (q.got ? 1.5 : 0.9)) { q.do = 'go'; q.way = q.back; q.leg = 0; } }
      else if (q.leg < q.way.length) { const [x, z] = q.way[q.leg], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), m = q.v * dt; moving = true; q.h += angDiff(q.h, Math.atan2(dx, dz)) * (1 - Math.exp(-9 * dt)); if (d <= m) { q.x = x; q.z = z; q.leg++; if (q.leg === q.way.length && q.do === 'come') { q.do = 'look'; q.t = 0; q.wait = 1.7 + R() * 1.6; this.tell(q, pick(COME)); } } else { q.x += dx / d * m; q.z += dz / d * m; } q.step = (q.step + m / 1.5) % 1; q.y = groundAt(q.x, q.z, q.y + 0.5).h; }
      const A = q.s.meta.anims, b = A.blink, i = Math.floor(q.t * A.idle.fps), c = i % A.idle.frames, wink = Math.floor(i / 12) % 3 === 1 && (c === 4 || c === 5), hop = q.got && q.t - q.wait < 0.42 ? Math.sin((q.t - q.wait) / 0.42 * Math.PI) * 0.34 : 0; q.s.pos.set(q.x, q.y + hop, q.z); q.s.u.uSolve.value = 1 - clamp(q.in); q.s.show(hop ? A.jump.start + 2 : moving ? A.walk.start + Math.floor(q.step * A.walk.frames) : wink ? b.start + (b.frames > 2 ? c : c - 4) : A.idle.start + c, q.h, yaw); }
    this.guests = this.guests.filter(q => { const gone = q.in < 0 || (q.do === 'go' && !q.s); if (gone) q.s?.remove(); return !gone; }); }
  /** the one at the counter makes up his mind: what was sold since the last one looked goes with him */
  decide(q) {
    const h = this.h, T = h.T, S = T.stall, P = h.P, L = this.trade(); if (!L.length) { const o = S.list.find(o => o[0] === q.key); this.tell(q, pick(o && o[2] > price(o[0]) * 1.25 ? DEAR : PASS), 1.7); return; }
    q.got = true; const sum = L.reduce((s, o) => s + o[2], 0), d = Math.hypot(P.x - S.at[0], P.z - S.at[1]), [x, y, z] = this.to(0, 0.4, S.rug ? 1.9 : 3.55); this.tell(q, pick(TAKE), 1.7); if (d < SIGHT) h.overlay.text(x, y, z, `+${num(sum)} เหรียญ`, '#ffd457', 0.86); if (d < 14) h.sound.coin(); const [cx, cy, cz] = this.to(q.u, 0.95, S.rug ? 0.7 : 1.35); h.vfx.star(cx, cy, cz, 0.34, AURA.gold, 0.16, 0.8); h.vfx.motes(cx, cy - 0.2, cz, 0.18, AURA.gold, 5, 1.3); this.look(); if (!S.list.length) { this.news(L); this.hush = Math.min(this.hush, 1); } }

  // ---- coins
  gather() { const h = this.h, n = h.act('till'), P = h.P; if (!n) return 0; h.gold(); h.note(); this.look(); if (this.g) { const [x, y, z] = this.to(TRAY[0], TRAY[2], TRAY[1] + 0.1); for (let i = 0; i < Math.min(9, 3 + Math.floor(Math.log2(1 + n / 20))); i++) this.rain.push({ t: -i * 0.07, x: x + (R() - 0.5) * 0.3, y, z: z + (R() - 0.5) * 0.2, up: 0.7 + R() * 0.5 }); } h.sound.orb(); h.overlay.text(P.x, P.y + 2.3, P.z, `+${num(n)} เหรียญ`, '#ffd457', 0.86); return n; }
  shower(dt) { this.rain = this.rain.filter(q => { const was = q.t; q.t += dt; if (was < 0.5 && q.t >= 0.5) this.h.sound.orb(); return q.t < 0.5; }); }
  draw(o, cam) {
    const g = o.g, P = this.h.P; for (const q of this.rain) { if (q.t < 0) continue; const k = q.t / 0.5, e = k * k * (3 - 2 * k), p = o.at(cam, q.x + (P.x - q.x) * e, q.y + (P.y + 1 - q.y) * e + Math.sin(k * Math.PI) * q.up, q.z + (P.z - q.z) * e); if (!p) continue; o.dirty = true; const r = 4.6 * o.u; g.globalAlpha = 1; for (const [c, s, d] of [['#7d4e0c', r + 1.4, 0], ['#ffd457', r, 0], ['#fff3b8', r * 0.34, r * 0.3]]) { g.fillStyle = c; g.beginPath(); g.arc(p[0] - d, p[1] - d, s, 0, 7); g.fill(); } }
    for (const q of this.guests) { if (!q.s || q.wt <= 0 || !q.words) continue; const p = o.at(cam, q.x, q.y + 2.25, q.z); if (!p) continue; o.dirty = true; g.globalAlpha = clamp(q.wt * 4); g.font = `500 ${Math.round(Math.max(13, 14.5 * o.u))}px ${FONT}`; g.lineWidth = 3.4; g.strokeStyle = 'rgba(8,14,11,.85)'; g.fillStyle = '#fff6e2'; g.strokeText(q.words, p[0], p[1]); g.fillText(q.words, p[0], p[1]); g.globalAlpha = 1; } }

  // ---- the window
  open() { const h = this.h; if (!h.T || !h.playing || h.busy) return; h.alone('stall'); this.view = 'home'; this.sure = false; this.w.show(); this.w.body.scrollTop = 0; }
  go(view, y = 0) { this.view = view; this.sure = false; this.w.fill(); this.w.body.scrollTop = y; }
  fill(w) { const T = this.h.T; if (!T) return; const S = T.stall; w.foot.className = 'wf'; if (!canStall(T)) return this.howto(w); if (!S?.open) return this.ground(w); if (this.view === 'pick') return this.shelf(w); if (this.view === 'edit' && this.e) return this.tag(w); this.counter(w); }
  acts(w, ...L) { const d = el('div', 'acts'); d.append(...L.filter(Boolean)); w.foot.append(d); }
  /** somebody who has not learned it yet: what it is, and where he learns it */
  howto(w) {
    const h = this.h, T = h.T, lv = h.F.level, B = w.body, at = stage(T, 'vendor', lv), list = L => { const ul = el('ul'); for (const t of L) ul.append(el('li', '', t)); return ul; }; w.title('เปิดร้านของตัวเอง'); B.append(el('p', '', 'ทุกอาชีพเปิดร้านขายของในกระเป๋าได้ เรียนครั้งเดียวจากเจ๊ทองใบในเมืองธารศิลา'), list(['นั่งลงแล้วปูผ้าวางของขาย ป้ายร้านเด้งขึ้นบนหัว', 'วางได้ 4 อย่าง ตั้งราคาเองได้ เงินเข้ากระเป๋าทันที', 'คนที่ผ่านมากดป้าย หยิบของใส่ตะกร้า แล้วกดซื้อ']), el('h3', '', 'วิธีเรียน'));
    B.append(el('p', '', at === 'far' ? `เควสร้านแรกของฉัน รับได้ตั้งแต่เลเวล ${TALES.vendor.lv} ตอนนี้เลเวล ${lv}` : at === 'on' ? 'กำลังทำเควสร้านแรกของฉันอยู่ ดูขั้นต่อไปได้ในสมุดผจญภัย' : 'รับเควสร้านแรกของฉันจากเจ๊ทองใบ ทำครบทุกขั้นแล้วเปิดร้านได้เลย'), el('p', 'dim', T.job ? 'อาชีพพ่อค้าไม่ต้องเรียน และมีร้านไม้ที่ขายต่อได้แม้เดินไปที่อื่นหรือปิดเกม' : `เลือกอาชีพพ่อค้าตอนเลเวล ${FIRST} ก็ได้ ไม่ต้องเรียน ร้านไม้ของพ่อค้าขายต่อได้แม้เดินไปที่อื่นหรือปิดเกม`));
    this.acts(w, button(at === 'on' ? 'ไปทำขั้นต่อไป' : 'พาไปหาเจ๊ทองใบ', () => { w.close(); if (at === 'on') h.errands.go('vendor', true); else h.errands.lead(() => h.errands.person('เจ๊ทองใบ', 'home'), true); }, 'main'), !T.job && button('ดูอาชีพพ่อค้า', () => { w.close(); $('tCls').click(); })); }
  /** whoever could have a shop and has none */
  ground(w) {
    const h = this.h, S = h.T.stall, q = this.spot(), B = w.body, wood = wooden(h.T); w.title('ตั้งร้าน'); B.append(el('p', '', wood ? 'เลือกที่โล่งพื้นเรียบ แล้วตั้งร้านได้เลย ร้านขายของให้เองตลอดเวลา แม้คุณจะเดินไปที่อื่น' : 'นั่งลงตรงไหนที่คนผ่าน แล้วปูผ้าวางของขายได้เลย ป้ายร้านจะเด้งขึ้นบนหัวให้ทุกคนเห็น')); const ul = el('ul'); for (const t of wood ? ['ในเมืองธารศิลา หรือใกล้คริสตัลวาร์ปของทุกแดน', 'ห่างผู้คน กำแพง และน้ำราว 3 เมตร'] : ['ในเมืองธารศิลา หรือใกล้คริสตัลวาร์ปของทุกแดน', `วางของได้ ${PLACES(h.T)} อย่าง ตั้งราคาเอง ได้เงินเข้ากระเป๋าทันที`, 'ระหว่างเปิดร้านจะลุกเดินไม่ได้ ปิดร้านหรือออกจากเกมแล้วของที่เหลือกลับเข้ากระเป๋า']) ul.append(el('li', '', t)); B.append(ul); if (S?.list.length) B.append(el('p', 'dim', `มีของค้างอยู่ในร้าน ${S.list.length} อย่าง ตั้งร้านแล้วจะกลับมาวางให้เหมือนเดิม`));
    B.append(el('p', q.at ? 'good' : 'bad', q.at ? 'ตรงนี้ตั้งร้านได้' : `ตรงนี้ตั้งไม่ได้ ${q.why}`)); this.acts(w, q.at ? button('ตั้งร้านตรงนี้', () => { w.close(); this.set(); }, 'main') : button('พาไปที่ว่าง', () => { const to = this.free(); w.close(); if (to) h.warp({ to }); else h.hud.hint('แถวนี้ไม่มีที่ว่างพอ ลองไปที่คริสตัลอื่น', 4); }, 'main'), h.land.id !== 'home' && button('ไปเมืองธารศิลา', () => { w.close(); h.travel('home', TOWNSPOT); })); }
  /** is the owner close enough to touch the goods */
  near(S) { return this.here && Math.hypot(this.h.P.x - S.at[0], this.h.P.z - S.at[1]) < 9; }
  counter(w) {
    const h = this.h, T = h.T, S = T.stall, B = w.body, close = this.near(S), max = PLACES(T), gold = this.gain; w.title('ร้านของฉัน'); B.append(this.board()); const top = el('div', 'stall-top'); top.append(el('b', '', `ที่ ${place(S)}`), el('span', 'dim', `วางของ ${S.list.length} จาก ${max} ที่`)); B.append(top);
    const grid = el('div', 'stall-grid'); for (const [key, n, cost] of S.list) { const [t, c] = speed(key, cost, gold, !S.rug), I = item(key), d = el('div', 'card'), r = el('div', 'row'), f = el('div', 'fill'), p = el('div', 'stall-cost'), a = el('div', 'acts'), nm = named(key), gr = gradeName(key); f.append(nm, el('small', '', `เหลือ ${num(n)} ชิ้น${gr ? ` ระดับ${gr}` : ''}`)); p.append(coins(cost), el('small', '', 'ต่อชิ้น')); r.append(pic(key), f, p); a.append(el('span', 'stall-pace ' + c, t)); if (close) a.append(button('แก้ราคา', () => this.edit(key)), button('เก็บคืน', () => this.back(key))); a.querySelectorAll('button').forEach(b => b.setAttribute('aria-label', `${b.textContent} ${I.name}`)); d.append(r, a); grid.append(d); }
    if (close) { const left = max - S.list.length, b = button('', () => this.go('pick'), 'stall-add', !left); b.append(el('span', '', left ? '+ วางของ' : 'วางเต็มทุกที่แล้ว'), el('small', '', left ? `ว่างอีก ${left} ที่` : max > 7 ? 'เก็บของบางอย่างคืนก่อน' : S.rug ? 'อาชีพพ่อค้าวางได้ 6 ที่' : 'เป็นแบล็กสมิธแล้ววางได้ 8 ที่')); grid.append(b); } else if (!S.list.length) grid.append(el('p', 'dim', 'ไม่มีของวางขายอยู่')); B.append(grid);
    B.append(el('h3', '', 'ขายไปแล้ว')); if (S.sold.length) { const L = el('div', 'stall-sold'); for (const [key, n, c, by] of S.sold) { const r = el('div', 'row'), f = el('span', 'fill'); f.append(named(key, n)); if (by) f.append(el('small', '', `${by} ซื้อไป`)); r.append(pic(key, 'sm'), f, coins(c)); L.append(r); } B.append(L); } else B.append(el('p', 'dim', 'ยังไม่มีรายการ'));
    B.append(el('p', 'dim', `${h.led ? 'ผู้เล่นคนอื่นกดป้ายร้านเพื่อเลือกซื้อได้ และมีลูกค้าจำลองของเกมแวะมาด้วย' : 'คนที่มาซื้อเป็นลูกค้าจำลองของเกม ไม่ใช่ผู้เล่นจริง'} ยิ่งตั้งราคาใกล้ราคากลางยิ่งขายไว ${S.rug ? 'ร้านขายเฉพาะตอนคุณนั่งอยู่ ปิดร้านหรือออกจากเกมแล้วของที่เหลือกลับเข้ากระเป๋า' : 'ตอนคุณอยู่แดนอื่นหรือปิดเกม ร้านขายช้าลงครึ่งหนึ่ง และปิดเกมนับให้ไม่เกิน 4 ชั่วโมง'}`));
    const m = S.till, away = S.rug ? button('ปิดร้าน', () => this.pack()) : button(this.sure ? 'กดอีกครั้งเพื่อเก็บร้าน' : 'เก็บร้าน', () => { if (!this.sure) { this.sure = true; w.fill(); return; } this.pack(); }, this.sure ? 'sure' : '');
    if (close) this.acts(w, m ? button(`เก็บเงิน ${num(m)} เหรียญ`, () => { this.gather(); w.fill(); }, 'main') : button('วางของ', () => this.go('pick'), 'main', S.list.length >= max), isSmith(T) && button('โต๊ะตีเหล็ก', () => { w.close(); h.bench.open(); }), away); else { if (m) w.foot.append(el('p', '', `มีเงินรอเก็บ ${num(m)} เหรียญ`)); this.acts(w, button('ไปที่ร้าน', () => this.visit(), 'main'), isSmith(T) && button('โต๊ะตีเหล็ก', () => { w.close(); h.bench.open(); }), away); } }
  /** the line in which its owner writes what stands on the sign */
  board() { const h = this.h, T = h.T, r = el('label', 'stall-board'), i = el('input', 'stall-name'); i.type = 'text'; i.maxLength = SIGN; i.value = T.sign || ''; i.placeholder = signOf({ name: T.name }); i.enterKeyHint = 'done'; const set = () => { if (i.value.trim() === (T.sign || '')) return; if (h.act('stallName', i.value)) { this.booth?.call(signOf(T)); h.note(); h.sound.cloth(); } i.value = T.sign || ''; }; i.onchange = set; i.onkeydown = k => { if (k.key === 'Enter') { k.preventDefault(); i.blur(); } }; r.append(el('span', '', 'ป้ายร้าน'), i); return r; }
  /** brings you to the front of it, wherever it stands */
  visit() { const h = this.h, S = h.T.stall, [x, z, a] = S.at, to = [x + Math.sin(a) * 2.5, z + Math.cos(a) * 2.5]; this.w.close(); if (S.land === h.land.id) h.warp({ to }); else h.travel(S.land, to); }
  /** takes one thing off the counter. By its key: something may have been sold since the window was drawn */
  back(key) { const h = this.h, T = h.T, i = T.stall.list.findIndex(o => o[0] === key); if (i < 0) return this.w.fill(); if (!h.act('stallBack', key)) h.hud.hint(`กระเป๋าใส่${label(key)}ได้ไม่เกิน ${FULL} ชิ้น`, 4); else { h.sound.cloth(); h.note(); } this.look(); this.w.fill(); }
  pack() { const h = this.h, T = h.T, r = h.act('stallDown'), m = r?.coins || 0, n = r?.n || 0, ok = r?.all; if (!r) return this.w.fill(); h.gold(); this.sure = false; h.note(); if (!ok) { const L = T.stall.list.map(o => label(o[0])); this.look(); h.sound.cloth(); this.w.fill(); this.w.foot.prepend(el('p', 'bad', !L.length ? 'กระเป๋าเงินเต็ม เงินที่เหลือยังรออยู่ที่ร้าน ใช้เงินบ้างแล้วค่อยเก็บร้านอีกครั้ง' : `กระเป๋าเต็ม ยังเหลือ${L.join(' ')}อยู่ในร้าน ขายหรือใช้ของในกระเป๋าก่อน แล้วค่อยเก็บร้านอีกครั้ง`)); return; }
    if (this.booth) { const [x, , z] = this.to(0, this.booth.rug ? 1 : 0); h.fx.dust(x, this.y, z, 16, 1.7); } this.w.close(); this.down(); this.shade(); this.quiet(); h.sound.cloth(); h.hud.hint(`${wooden(T) ? 'เก็บ' : 'ปิด'}ร้านแล้ว${n ? ' ของกลับเข้ากระเป๋าครบ' : ''}${m ? ` ได้เงิน ${num(m)} เหรียญ` : ''}`, 5); }
  /** what of the bag could be sold */
  shelf(w) {
    const T = this.h.T, S = T.stall, B = w.body, keys = Object.keys(T.bag).filter(k => spare(T, k) > 0).sort(order), on = new Set(S.list.map(o => o[0])), full = S.list.length >= PLACES(T); w.title('เลือกของที่จะขาย'); this.acts(w, button(on.size ? `ดูร้าน วางแล้ว ${S.list.length} จาก ${PLACES(T)} ที่` : 'กลับ', () => this.go('home'), on.size ? 'main' : '')); if (!keys.length) { B.append(el('p', 'dim', 'ไม่มีของว่างในกระเป๋า ของที่ใส่อยู่ขายไม่ได้ ไปล่ามอนสเตอร์หรือซื้อของจากร้านในเมืองก่อน')); return; }
    for (const [name, is] of HEAPS) { const L = keys.filter(k => is(item(k))); if (!L.length) continue; const d = el('div', 'tiles'); d.append(...L.map(k => { const b = tile(k, { n: spare(T, k), all: true, note: on.has(k) ? 'ขายอยู่' : '', dim: full && !on.has(k), click: () => this.edit(k) }); b.disabled = full && !on.has(k); return b; })); B.append(el('h3', '', name), d); } }
  /** the amount and the price of one thing: e = { key, n, cost } */
  edit(key) { const T = this.h.T, o = T.stall.list.find(o => o[0] === key), had = o ? o[1] : 0; if (!o && spare(T, key) < 1) return this.go('home'); this.e = { key, n: o ? had : Math.min(FULL, spare(T, key)), cost: o ? o[2] : price(key), from: this.view, y: this.w.body.scrollTop, had: !!o }; this.go('edit'); }
  tag(w) {
    const h = this.h, T = h.T, S = T.stall, e = this.e, B = w.body, usual = price(e.key), gold = this.gain, max = () => Math.min(FULL, spare(T, e.key) + (S.list.find(o => o[0] === e.key)?.[1] || 0)), gr = gradeName(e.key); w.title(e.had ? 'แก้ราคาและจำนวน' : 'ตั้งราคา'); const head = el('div', 'row stall-head'), f = el('div', 'fill'), nm = named(e.key, 0, 'h3'); if (gr) nm.append(el('small', '', `ระดับ${gr}`)); f.append(nm, el('p', 'dim', `ราคากลาง ${num(usual)} เหรียญ ร้านค้ารับซื้อแค่ ${num(bid(e.key, gold))} เหรียญ`)); head.append(pic(e.key, 'lg'), f); B.append(head);
    const say = el('div', 'card stall-say'), quick = PARTS.map(p => { const c = Math.min(RICH, Math.max(1, Math.round(usual * p / 100))), b = button(`${p}%`, () => { e.cost = c; show(); }); b.dataset.c = c; b.setAttribute('aria-label', `ตั้งราคา ${p}% เท่ากับ ${num(c)} เหรียญ`); return b; }), inp = el('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = RICH; inp.setAttribute('aria-label', 'ราคาต่อชิ้น เหรียญ');
    const many = stepper(() => e.n, n => { e.n = n; show(); }, max), cost = stepper(() => e.cost, n => { e.cost = n; show(); }, () => RICH, Math.max(1, Math.round(usual * 0.05))), put = button(e.had ? 'บันทึก' : 'วางขาย', () => this.put(), 'main'), show = typed => { if (!typed) inp.value = e.cost; many.show(); const ok = e.cost >= 1; for (const b of quick) b.setAttribute('aria-pressed', +b.dataset.c === e.cost); put.disabled = !ok; if (!ok) { say.replaceChildren(el('p', 'bad', 'ใส่ราคาตั้งแต่ 1 เหรียญขึ้นไป')); return; } const [t, c, sec] = speed(e.key, e.cost, gold, wooden(h.T)), k = lot(usual), p = el('p'); p.append(el('b', c, t)); if (sec < 1500) p.append(` ราว ${span(sec)}ต่อลูกค้าหนึ่งคน${k > 1 ? ` คนละไม่เกิน ${k} ชิ้น` : ''}`); say.replaceChildren(p, el('p', 'dim', `ขายหมดได้ ${num(e.cost * e.n)} เหรียญ`)); };
    cost.querySelector('b').replaceWith(inp); inp.oninput = () => { const v = Math.floor(+inp.value); e.cost = inp.value && v >= 1 ? Math.min(RICH, v) : 0; show(true); }; inp.onchange = () => { e.cost ||= 1; show(); }; inp.onkeydown = k => { if (k.key === 'Enter') { k.preventDefault(); inp.blur(); } };
    const two = el('div', 'stall-two'), l = el('div'), r = el('div'), a = el('div', 'stall-line'), b = el('div', 'stall-line'), c = el('div', 'stall-line'), all = button('ทั้งหมด', () => { e.n = max(); show(); }); all.disabled = max() < 2; a.append(many, all); b.append(...quick); c.append(cost, el('span', 'dim', 'เหรียญต่อชิ้น')); l.append(el('h3', '', `จำนวน (มี ${num(max())} ชิ้น)`), a); r.append(el('h3', '', 'ราคาต่อชิ้น'), b, c); two.append(l, r); B.append(two, say); this.acts(w, put, button('กลับ', () => e.from === 'pick' ? this.go('pick', e.y) : this.go('home'))); show(); }
  /** out it goes. What lies there already comes back first, so that the whole heap has one price and keeps its place */
  put() { const h = this.h, T = h.T, S = T.stall, e = this.e, r = h.act('stallPut', e.key, e.n, e.cost); if (!r?.ok) h.hud.hint(e.had ? 'ของชิ้นนี้ขายไปแล้ว' : 'วางเพิ่มไม่ได้แล้ว', 3); else { h.sound.cloth(); this.next = Math.min(this.next, 3); } h.note(); this.look(); if (e.from === 'pick' && S.list.length < PLACES(T)) this.go('pick', e.y); /* the next one */ else this.go('home'); }
}
