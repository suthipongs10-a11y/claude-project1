// The orders of the week: what the scholar in town would like to have, how much of it there is already, where to look for it, and what it is worth to him.
// The rules are in cargo.js; what is handed over is an act (acts_goods.js), so on the game's own server its word counts here as well.
import { ITEMS, words } from './items.js';
import { SCHOLAR, FROM, ALL, BANDS, GEMS, GEMS_ALL, cargo, fits, free, lore, untilNext, weekNo } from './cargo.js';
import { wanted } from './acts_goods.js';
import { climb, TOP } from './jobs.js';
import { BEASTS } from './bestiary.js';
import { KINDS } from './beasts.js';
import { REALMS } from './realms.js';
import { Desk, headOf, others } from './market.js';
import { gemi } from './gemshop.js';
import { el, css, num, pic, button } from './ui.js';

css('cargo-css', `.cargoPay{display:flex;flex-wrap:wrap;align-items:center;gap:5px 13px;margin:3px 0 2px}.cargoPay>span{display:inline-flex;align-items:center;gap:5px;font-weight:500;white-space:nowrap}.cargoPay .ic{--s:26px}.cargoRow.done{opacity:.72}.cargoRow .bar{height:6px;margin-top:4px}.cargoRow .bar i{background:linear-gradient(90deg,#6cc8f0,#8fe6c8)!important}.cargoAll{margin-top:9px}.cargoAll b{font-weight:600}`);
const p = (t, c = '') => el('p', c, t), nameOfLand = id => id === 'home' ? 'แดนผาสายน้ำ' : REALMS[id]?.name || '';
const span = ms => { const h = Math.max(1, Math.ceil(ms / 36e5)); return h < 24 ? `${h} ชั่วโมง` : h % 24 ? `${Math.floor(h / 24)} วัน ${h % 24} ชั่วโมง` : `${h / 24} วัน`; };
/** who drops it, for somebody of these levels: up to three ordinary foes, the likeliest first */
export function whose(id, b) { const lo = BANDS[b][0] - 9, hi = (BANDS[b + 1]?.[0] ?? TOP) + 2, L = []; for (const k in BEASTS) { const B = BEASTS[k], q = !B.boss && !B.mini && !KINDS[k]?.rare && B.drops.find(q => q[0] === id); if (q && q[1] >= 0.05) L.push([k, q[1] + (B.lv >= lo && B.lv <= hi ? 1 : 0) - Math.abs(B.lv - (lo + hi) / 2) / 1e3]); } return L.sort((a, b) => b[1] - a[1]).slice(0, 3).map(q => q[0]); }

export class Orders {
  constructor(h) { this.h = h; this.at = 0; this.t = 0; this.w = new Desk('cargo', 'ใบสั่งของประจำสัปดาห์', { list: b => this.list(b), side: (m, a) => this.side(m, a) }); }
  get safe() { return this.w.shown; }
  get grab() { return this.w.shown; }
  press(a) { others(a); }
  leave() { this.w.close(); }
  /** the orders as they stand, or null: there are none for him yet */
  get now() { const h = this.h; return h.T ? cargo(h.T, h.F.level, h.world.now()) : null; }
  get left() { const C = this.now; let n = 0; if (C) for (let i = 0; i < 3; i++) if (!(C.d & 1 << i)) n++; return n; }
  use() { const h = this.h, P = h.P, f = h.T && h.land.id === 'home' && h.land.folk.list.find(f => f.name === SCHOLAR), d = f ? Math.hypot(f.x - P.x, f.z - P.z) : 9; return d < 3.4 ? { d, label: 'ใบสั่งของประจำสัปดาห์', sub: !this.now ? `เลเวล ${FROM}` : this.left ? `เหลือ ${this.left}` : 'ส่งครบแล้ว', css: '#ffc58f', go: () => this.open() } : null; }
  open() { const h = this.h; if (!h.T || !h.playing || h.busy) return; h.alone('cargo'); this.note = ''; const C = this.now; if (C) for (let i = 0; i < 3; i++) if (!(C.d & 1 << i)) { this.at = i; break; } this.w.begin(); }
  synced(C) { if (this.w.shown && (C.has('fair') || C.has('bag'))) this.w.fill(); }
  /** a new week begins while one looks at the old one */
  update(g, dt) { if (!this.w.shown || (this.t -= dt) > 0) return; this.t = 5; const n = weekNo(this.h.world.now()); if (n !== this.week) { this.note = ''; this.w.fill(); } }
  pay(L, gems, xp) { const d = el('div', 'cargoPay'); for (const [id, n] of L) { const s = el('span'); s.append(pic(id), `${ITEMS[id].name} ${n}`); d.append(s); } if (gems) d.append(gemi(gems)); if (xp) d.append(el('span', '', xp)); return d; }
  list(b) {
    const h = this.h, T = h.T, C = this.now; this.week = weekNo(h.world.now()); if (!T) return; if (!C) return b.append(p(`ใบสั่งของเริ่มมีให้ตั้งแต่เลเวล ${FROM} เก็บของจากมอนสเตอร์ไว้ก่อนได้เลย`)); const keep = wanted(T, h.F.level), box = el('div', 'list');
    b.append(p(`เอาของที่เก็บได้จากมอนสเตอร์มาส่ง สัปดาห์ละ 3 ใบ ใบสั่งใหม่ในอีก ${span(untilNext(h.world.now()))}`, 'dim')); box.style.marginTop = '9px';
    C.L.forEach((q, i) => { const done = !!(C.d & 1 << i), have = Math.min(q.n, free(T, q.id, keep)), r = button('', e => { if (this.at !== i) { this.at = i; this.note = ''; } this.w.pick(i, e); }, 'marketRow cargoRow' + (i === this.at ? ' sel' : '') + (done ? ' done' : '')), t = el('span'), s = el('span'), bar = el('div', 'bar'), f = el('i'); r.dataset.k = i; f.style.width = (done ? 100 : have / q.n * 100) + '%'; bar.append(f); t.append(el('b', '', `${ITEMS[q.id].name} ${q.n} ชิ้น`), bar); s.append(el('b', done || have >= q.n ? 'good' : '', done ? 'ส่งแล้ว' : have >= q.n ? 'ครบแล้ว' : `${num(have)} / ${q.n}`)); r.append(pic(q.id), t, s); box.append(r); }); b.append(box);
    const a = el('div', 'card cargoAll'); a.append(el('b', C.d === ALL ? 'good' : '', C.d === ALL ? 'สัปดาห์นี้ส่งครบแล้ว' : 'ส่งครบ 3 ใบ ได้เพิ่มอีก'), this.pay([BANDS[C.b][4]], T.gem ? GEMS_ALL : 0)); b.append(a, p('ใบสั่งคิดเป็นบัญชี ทุกตัวละครใช้ชุดเดียวกัน ความยากดูจากเลเวลของตัวที่ส่งใบแรก', 'dim')); }
  side(m, a) {
    const h = this.h, T = h.T, C = this.now, q = C?.L[this.at]; if (!q) return; const keep = wanted(T, h.F.level), done = !!(C.d & 1 << this.at), have = free(T, q.id, keep), lv = h.F.level, xp = lore(lv, C.b), pc = xp ? Math.round(xp / climb(lv) * 100) : 0; m.append(headOf(q.id, words(q.id, T))); if (this.note) m.append(p(this.note, 'good'));
    m.append(p('ได้ตอบแทน', 'dim'), this.pay([q.pay], T.gem ? GEMS : 0, !xp ? '' : pc ? `EXP ${pc}%` : `EXP ${num(xp)}`)); if (keep[q.id] && !done) m.append(p(`เก็บ${ITEMS[q.id].name} ${keep[q.id]} ชิ้นไว้ให้เควสที่ทำอยู่`, 'dim'));
    const K = whose(q.id, C.b); if (K.length && !done) { m.append(p('หาได้จาก', 'dim')); for (const k of K) { const l = el('div', 'line'); l.append(el('span', '', BEASTS[k].name), el('span', 'dim', `${nameOfLand(BEASTS[k].land)} เลเวล ${BEASTS[k].lv}`)); m.append(l); } }
    const acts = el('div', 'acts'), tight = !done && have >= q.n && !fits(T, C, this.at), go = button(done ? 'ส่งแล้ว' : tight ? 'กระเป๋าเต็มแล้ว' : have >= q.n ? 'ส่งของ' : `ขาดอีก ${num(q.n - have)} ชิ้น`, () => { const i = this.at, r = h.act('deliver', i, C.w, C.b); if (!r) return this.w.fill(); h.hud.count(); h.sound.chest(); h.note(); h.errands.refresh?.(); this.note = r.all ? 'ครบทั้งสัปดาห์ ขอบใจมาก เจอกันวันจันทร์หน้า' : r.sent ? 'กระเป๋าเต็ม ส่งเข้าคลังให้แล้ว' : 'ขอบใจมาก ของดีทั้งนั้น'; const n = this.now; if (n && n.d !== ALL) for (let k = 0; k < 3; k++) if (!(n.d & 1 << k)) { this.at = k; break; } this.w.fill(); }, 'main', done || tight || have < q.n); go.dataset.f = 'go'; acts.append(go); a.append(acts); }
}
