// The fire of the Gods at the smith of the town: a page of his window (market.js). Whoever has the hat of a boss sees what it turns into, worn by his own figure, and what that takes;
// whoever has none yet sees all there are. The rules are hallow() in refine.js.
import { ITEMS, item, base, order, wornAt, look, tryOn, label, tint, facts, split, join, FLAME, quoteHallow, offerings, whyHallow } from './items.js';
import { LAIRS, LAIR, BECOMES, helmOf, piecesOf, TROPHY } from './trophies.js';
import { helmPower } from './soulpowers.js';
import { BEASTS } from './bestiary.js';
import { AURA } from './kinds.js';
import { headOf } from './market.js';
import { el, css, num, coins, pic, named, tile, button } from './ui.js';

const p = (text, cls = '') => el('p', cls, text), pc = v => `${+(v * 100).toFixed(2)}%`;
/** the hat as it will be, with everything that is in it */
const risen = key => { const [id, g, n, S, m, no] = split(key); return join(BECOMES[id], g, n, S, m, no); };

/** the list: his own hats first, and below them those of all bosses. M = the window, b = where it goes. What the smith says to it comes back */
export function flames(M, b, T) {
  css('fire-css', `.fireAll .tile:not([aria-pressed]){opacity:.72}.fireGift{display:flex;flex-wrap:wrap;gap:6px;margin:5px 0 2px}.fireGift .tile{width:72px}.fireGift .tile.sel{outline:2.5px solid #2f9f6f;outline-offset:-1px}.fireNeed{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:3px 12px;margin:4px 0}.fireNeed div{display:flex;align-items:center;gap:7px;font-size:14.5px}.fireNeed .ic{--s:26px}.fireNeed b{margin-left:auto;font-weight:600}.fireSee{display:flex;align-items:center;justify-content:center;gap:10px}.fireSee>canvas{margin:0}.fireNew{margin:6px 0;padding:6px 10px 8px;border:1.5px solid #b9a0ee;border-radius:12px;background:#efe7ff;color:#4b3a7c;font-size:14.5px;line-height:1.5}.fireNew b{font-weight:600}.fireNew p{margin:2px 0 0;color:inherit}`);
  const n = T.bag[FLAME] || 0, L = Object.keys(T.bag).filter(k => quoteHallow(k) || k === M.risen).sort((a, c) => !!wornAt(T, c) - !!wornAt(T, a) || order(a, c)), t = el('div', 'boreHave'), s = el('span'), at = M.at.fire; s.append(named(FLAME, 0, 'b'), el('small', '', n ? `มี ${num(n)} ดวง` : 'ยังไม่มี ได้จากร้านเพชรและหีบม่วงราชันย์')); t.append(pic(FLAME), s); b.append(t);
  if (!L.includes(at)) M.at.fire = L.find(k => base(k) === at) || (LAIRS.some(k => helmOf(k) === at) ? at : L[0] || helmOf(LAIRS[0]));
  const put = (box, k, o) => { const e = tile(k, { ...o, click: v => { if (M.at.fire !== k) { M.fresh(); M.at.fire = k; } M.w.pick(k, v); } }); if (k === M.at.fire) e.classList.add('sel'); box.append(e); };
  if (L.length) { const box = el('div', 'tiles'); for (const k of L) put(box, k, { n: T.bag[k], on: !!wornAt(T, k) }); b.append(el('h3', '', 'หมวกบอสของคุณ'), box); }
  const all = el('div', 'tiles fireAll'); for (const k of LAIRS) if (!L.some(q => base(q) === helmOf(k))) put(all, helmOf(k), { any: true }); if (all.childNodes.length) b.append(el('h3', '', 'หมวกบอสทั้งหมด'), all); return L.length ? 'ไฟนี่มาจากเทพ ใส่ผิดชิ้นไม่ได้ เลือกให้ดี' : 'เอาหมวกของบอสมาให้ข้าสิ แล้วจะรู้ว่าไฟเทวะทำอะไรได้'; }

/** the chosen hat: who leaves it behind, what comes out, what goes in, and a second word before it is done */
export function toFire(M, m, a, key, T) {
  const h = M.h, id = base(key), I = item(key), have = !!T.bag[key], done = !quoteHallow(key) /* it is divine already: the tile stays in the list */, line = (t, v, cls = '') => { const l = el('div', 'line'), b = v instanceof Node ? v : el('b', cls, v); l.append(el('span', '', t), b); m.append(l); };
  m.append(headOf(key, [BEASTS[I.lair].name, have && wornAt(T, key) && 'กำลังใส่อยู่'].filter(Boolean).join(' '), !have)); if (M.note) { const e = p(M.note[1], M.note[0] ? 'good' : 'bad'); e.setAttribute('role', 'status'); m.append(e); }
  const see = k => { const t = { ...T, show: null }, q = { ...look(t), ...tryOn(t, k) }; q.key = k + JSON.stringify(q); if (M.on?.key !== q.key) { M.on = q; M.turn ||= 0; M.seen = ''; } const d = el('div', 'fireSee'); d.append(M.fit); m.append(d); };
  if (done) { see(id); m.append(p('ใส่แทนหมวกใบเดิมในชุดของบอสตัวนี้ได้เลย', 'dim')); return; }
  const q = quoteHallow(key), up = have ? risen(key) : q.to, P = helmPower(up), N = el('div', 'fireNew'); see(q.to);
  N.append(el('b', '', `กลายเป็น ${label(up)}`), p(facts(up).map(f => f.filter(Boolean).join(' ')).join('  ')), p(`${P.name} ${P.text}`)); m.append(N);
  const G = have ? offerings(T, key) : []; if (!G.includes(M.gift)) M.gift = G[0] || null;
  m.append(p('ใช้ของอีก 1 ชิ้นจากชุดเดียวกัน ชิ้นนี้จะหายไป')); if (G.length) { const box = el('div', 'fireGift'); for (const k of G) { const e = tile(k, { n: T.bag[k], click: () => { M.gift = k; M.sure = false; M.w.side(); M.w.foot.querySelector(`[data-f="g${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); } }); e.dataset.f = 'g' + k; if (k === M.gift) { e.classList.add('sel'); e.setAttribute('aria-current', 'true'); } box.append(e); } m.append(box); } else m.append(p(piecesOf(I.lair).slice(1).map(i => ITEMS[i].name).join(' '), have ? 'bad' : 'dim'));
  const need = el('div', 'fireNeed'); for (const k in q.need) { const d = el('div'), c = T.bag[k] || 0; d.append(pic(k), el('span', '', ITEMS[k].name), el('b', c < q.need[k] ? 'bad' : 'good', `${num(c)}/${num(q.need[k])}`)); need.append(d); } m.append(need); line('ค่าแรงช่าง', coins(q.gold, T.gold < q.gold ? 'no' : ''));
  m.append(p('สำเร็จทุกครั้ง ระดับ ค่าตีบวก และผลึกในหมวกอยู่ครบ ขายหรือแลกได้ตามปกติ', 'dim')); if (!have) m.append(p(`หมวกใบนี้ได้จาก${BEASTS[I.lair].name} เลเวล ${BEASTS[I.lair].lv} เท่านั้น โอกาส ${pc(TROPHY.hat)} ต่อตัว`, 'dim'));
  const acts = el('div', 'acts end'), why = have ? whyHallow(T, key, M.gift) : 'ยังไม่มีหมวกใบนี้'; if (why) a.append(p(why, 'bad')); const sure = M.sure === 'fire' + key + M.gift && !why; if (sure) a.append(p(`${label(M.gift)} กับไฟหลอมเทวะ 1 ดวงจะหมดไป`, 'bad marketSure'));
  if (!T.bag[FLAME]) { const c = button('ไปร้านเพชร', () => { M.w.close(); h.treasury.open('bore'); }); c.dataset.f = 'cash'; acts.append(c); }
  if (sure) { const c = button('ยกเลิก', () => { M.sure = false; M.w.side(); }); c.dataset.f = 'no'; acts.append(c); }
  const go = button(sure ? 'ยืนยันหลอม' : 'หลอมเป็นขั้นเทวะ', () => { if (performance.now() < M.rest || M.waits) return; if (!sure) { M.sure = 'fire' + key + M.gift; M.note = null; M.rest = performance.now() + 300 /* the second tap of a finger is not a yes */; M.w.side(); return M.w.foot.querySelector('[data-f="go"]')?.focus({ preventScroll: true }); }
    const was = T.gold; M.waits = true; go.setAttribute('aria-disabled', 'true'); h.bag.o.act('hallow', key, M.gift, r => { M.waits = false; M.rest = performance.now() + 500; const here = M.w.tab === 'fire' && M.at.fire === key; if (here) { M.sure = false; M.gift = null; if (r) { M.at.fire = M.risen = r.key; M.note = [true, `หลอมสำเร็จ ได้${label(r.key)}`]; M.word = 'งดงาม ข้าตีเหล็กมาทั้งชีวิต ยังไม่เคยเห็นไฟแบบนี้'; } else M.note = [false, 'ยังหลอมไม่ได้ ดูของที่ต้องใช้แล้วลองใหม่อีกครั้ง']; } if (was !== T.gold) M.w.fly(T.gold - was); h.note(); if (M.w.shown) M.w.fill(); }); }, sure ? 'sure' : 'main', !!why); go.dataset.f = 'go'; acts.append(go); a.append(acts); }
/** what is seen and heard when it came off */
export const flare = (h, key) => { const { P, vfx, sound, hud } = h; sound.anvil(true); sound.level(); hud.banner(`หลอมสำเร็จ ${label(key)}`, tint(key), 3.4); vfx.beam(P.x, P.y, P.z, 1.2, 8, AURA.gold, 1.3, 1); vfx.ring(P.x, P.y, P.z, 2.6, AURA.gold, 0.6); vfx.motes(P.x, P.y, P.z, 0.9, AURA.gold, 26, 3); };
