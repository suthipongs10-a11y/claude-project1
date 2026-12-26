// The card of a thing: a small picture, what it gives and how much, the bonus attributes of its grade, and what would change if it
// were put on now; for an egg, who sleeps in it. Every window that shows things can lay one out; what can be done with the thing is up to that window.
import { item, base, grade, plus, join, power, gives, graded, label, words, facts, adds, attrWords, needs, why, mine, change, price, GRADES, SLOT, ATTRS, wornAt, placeFor, don, souls, sockets, shade, gemFacts, gemPlace, plusWords } from './items.js';
import { PETS, POWERS, GREAT } from './pets.js';
import { greatSay } from './powers.js';
import { need, eggShares, LAMPS, PITY, young } from './eggs.js';
import { RIDES, rides, rideRank } from './riding.js';
import { span } from './nest.js';
import { el, pic, css, num, button } from './ui.js';

const STYLE = `
.cd-top{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center;padding-right:34px}.cd-pic{display:grid;place-items:center;width:74px;height:74px;border:1.5px solid color-mix(in srgb,var(--gc,#fbf3df) 62%,transparent);border-radius:9px;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--gc,#fbf3df) 30%,transparent),rgba(251,243,223,.05) 74%)}.cd-pic.g4{box-shadow:0 0 14px -2px var(--gc)}
.cd-name{display:block;font-size:18.5px;line-height:1.45;font-weight:600;color:var(--gc,var(--ink));overflow-wrap:anywhere}.cd-top small{display:block;font-size:14px;line-height:1.45;color:rgba(251,243,223,.82)}.cd-top small.on{color:var(--gold)}
.cd-need{margin:7px 0 0;font-size:14.5px;line-height:1.45;color:#b9f2c6}.cd-need.no{color:#ffb0a2}
.cd h4{display:flex;align-items:baseline;gap:8px;margin:9px 0 2px;padding-top:7px;border-top:1px solid rgba(251,243,223,.16);font-size:14.5px;font-weight:600;color:var(--gold)}
.cd h4 small{font-size:13px;font-weight:400;color:rgba(251,243,223,.72)}
.cd-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:15px;line-height:1.55}.cd-row b{font-weight:600;white-space:nowrap}.cd-row b.up{color:#8ff0a0}.cd-row b.down{color:#ffa595}.cd-row s{margin-right:20px;position:relative;text-decoration:none;font-weight:400;color:rgba(251,243,223,.6)}.cd-row s::after{content:"";position:absolute;right:-13px;top:50%;width:6px;height:6px;margin-top:-3px;border:solid rgba(251,243,223,.6);border-width:1.6px 1.6px 0 0;transform:rotate(45deg)}.cd-row.whole span{color:#bfe6ff}
.cd-add{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:0 9px;align-items:center;padding:3px 0}.cd-add i{border-radius:4px;background:color-mix(in srgb,var(--ac) 22%,transparent);color:var(--ac);font:600 12.5px/22px var(--ft);text-align:center;font-style:normal}.cd-add b{font-size:16px;font-weight:600;color:var(--ac)}.cd-add span{font-size:15px}.cd-add small{grid-column:2/4;font-size:13px;line-height:1.45;color:rgba(251,243,223,.76)}
.cd-gem{display:grid;grid-template-columns:34px minmax(0,1fr);gap:0 9px;align-items:center;padding:3px 0}.cd-gem b{font-size:15px;font-weight:600;line-height:1.4;color:var(--gc,var(--ink))}.cd-gem.g0{--gc:var(--ink)}.cd-gem:not([class*=" g"]) b{color:rgba(251,243,223,.8);font-weight:500}.cd-gem small{display:block;font-size:13.5px;line-height:1.45;color:rgba(251,243,223,.84)}.cd-gem u{width:20px;height:20px;margin:7px;border:1.5px dashed rgba(251,243,223,.45);transform:rotate(45deg) scale(.8)}
.cd-pick{display:grid;gap:6px;margin-top:8px}.cd-pick button{width:100%;min-height:46px;border:1.5px solid color-mix(in srgb,var(--gc,#fbf3df) 45%,transparent);border-radius:8px;background:rgba(251,243,223,.05);padding:3px 9px;text-align:left}
.cd p{margin:3px 0 0;font-size:14.5px;line-height:1.5}
.cd p b{font-weight:600;color:#ffe2a0}.cd p.dim{color:rgba(251,243,223,.76)}
.cd-grades .g0{--gc:#dcd8cc}.cd-grades{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}.cd-grades button{min-height:32px;padding:0 9px;border:1px solid color-mix(in srgb,var(--gc,#fbf3df) 60%,transparent);border-radius:16px;background:none;color:var(--gc,var(--ink));font-size:13.5px;line-height:1.45}.cd-grades [aria-pressed=true]{background:color-mix(in srgb,var(--gc,#fbf3df) 26%,transparent);box-shadow:inset 0 0 0 1px var(--gc,#fbf3df);font-weight:600}
`;
const row = (name, b) => { const e = el('div', 'cd-row' + (b === '' ? ' whole' : '')); e.append(el('span', '', name)); if (b !== '') e.append(typeof b === 'string' ? el('b', '', b) : b); return e; };
/** a crystal in a line: its picture, its name, what it gives. key = null: an empty place */
export const gemRow = (key, note, tag = 'div') => { css('cd-css', STYLE); const e = el(tag, 'cd-gem' + (key ? ' g' + shade(key) : '')), t = el('span'); t.append(el('b', '', key ? label(key) : 'ช่องว่าง'), el('small', '', note)); e.append(key ? pic(key, 'sm') : el('u'), t); return e; };
const head = (text, small) => { const h = el('h4', '', text); if (small) h.append(el('small', '', small)); return h; };
/** one line of what gets better or worse: old value, new value */
export const shift = r => { const b = el('b', r.up ? 'up' : 'down'); b.append(el('s', '', r.from), r.to); return row(r.name, b); };

/** about how many throws one such egg takes, for a throw that hit well and one that did not */
const oneIn = v => v > 0.45 ? 'เกือบทุกใบ' : `ราว 1 ใน ${Math.round(1 / v)} ใบ`;
/** who sleeps in an egg: what it will be able to do, whether it carries a rider, how rare this grade is. Only its nature stays a secret */
function inside(T, key, lv, out) {
  const k = item(key).egg, g = grade(key), K = PETS[k], R = RIDES[k], was = T.dex[k] || 0, best = eggShares(K.lv, 3)[g], poor = eggShares(K.lv, 1)[g], up = v => g ? `+${v * g}%` : 'ปกติ', two = (a, b) => { const q = el('p'); q.append(el('b', '', a), ' ' + b); return q; };
  out.append(head('ฟักแล้วได้', K.of), el('p', '', K.role), row('เลเวลตอนออกจากไข่', String(Math.min(young(k), Math.max(1, lv)))), row('พลังจากระดับไข่', up(7)), row('ผลสกิลติดตัว', up(8)), row('เวลาที่ต้องอุ่น', span(need(key))), row('ในสมุดไข่', !was ? 'ยังไม่เคยฟัก' : g + 1 > was ? `ดีกว่าที่เคยได้ (${GRADES[was - 1].name})` : 'เคยฟักแล้ว'));
  out.append(head('พลังพิเศษ', 'ต้องเลี้ยงและฝึกก่อน'), two(POWERS[k].name, POWERS[k].line), two(GREAT[k].name, `ท่าไม้ตาย ${greatSay(k, 1)}`)); out.append(head('ทำอะไรได้')); for (const s of K.sk) out.append(two(s.name, s.say)); if (rides(k)) out.append(head('ขี่ได้', `สกิลขี่ระดับ ${R.rank}${T.ride ? rideRank(T) >= R.rank ? ' ถึงแล้ว' : ` ตอนนี้ระดับ ${rideRank(T)}` : ' เรียนกับลุงชื่น'}`)); else out.append(row('ขี่ได้ไหม', 'ขี่ไม่ได้'));
  out.append(head('โอกาสได้ระดับนี้'), row('ขว้างสมบูรณ์แบบ', oneIn(best)), row('ขว้างได้ดี', oneIn(poor)), el('p', 'dim', `${g === 3 ? `จับ ${PITY} ใบได้มหากาพย์แน่นอนอย่างน้อยหนึ่งใบ ` : ''}${g < 4 ? `ฟักใต้ตะเกียงสุริยามีโอกาส ${Math.round(LAMPS.sunlamp.up * 100)}% ได้ระดับ${GRADES[g + 1].name} ` : ''}นิสัยรู้ได้ตอนฟักเท่านั้น`)); }

/** the card of a key for the traveller T at level lv.
 *  o: { n (how many there are), own (the key in the bag, when another grade of it is only looked at), peek(grade),
 *  at: the level that counts in a fight, when it is a borrowed one } */
export function itemCard(T, key, lv, o = {}) {
  css('cd-css', STYLE); const I = item(key), id = base(key), g = shade(key), p = plus(key), at = wornAt(T, key), worn = !!at, no = I.slot ? why(T, key, lv) : '', out = el('div', 'cd g' + g);
  const top = el('div', 'cd-top'), frame = el('div', 'cd-pic g' + g), txt = el('div'); frame.append(pic(key, 'lg')); txt.append(el('b', 'cd-name', label(key)), el('small', '', [I.soul && `ใส่ใน${gemPlace(I.soul)}`, I.soul && ['มอนสเตอร์', 'มินิบอส', 'บอส'][I.great], I.boost && 'แร่พิเศษ', I.ore && 'แร่ตีบวก', graded(id) && `ระดับ${GRADES[g].name}`, I.wing ? 'ปีก ใส่ช่องปากหรือหน้ากาก' : I.fashion ? 'หมวกแฟชั่น' : I.slot ? SLOT[I.slot] : I.pslot ? 'อุปกรณ์คู่หู' : I.dish ? 'อาหาร' : I.eat ? 'ของกิน' : I.lure ? 'ของล่อมอนสเตอร์' : I.egg ? '' : I.lamp ? 'ใช้ฟักไข่' : I.soul || I.ore || I.boost ? '' : 'วัสดุ', o.n > 1 && `มี ${num(o.n)} ${I.egg ? 'ใบ' : I.lamp ? 'ดวง' : 'ชิ้น'}`].filter(Boolean).join('  '))); if (worn) txt.append(el('small', 'on', 'กำลังใส่อยู่')); else if (o.peek && !o.n) txt.append(el('small', '', 'ยังไม่มีชิ้นนี้')); top.append(frame, txt); out.append(top);
  if (I.slot || I.pslot) out.append(el('p', 'cd-need' + (no ? ' no' : ''), `ใส่ได้ตั้งแต่${needs(key).join(' ')}${no ? ` ตอนนี้ใส่ไม่ได้ ${no}` : ''}`));
  if (I.egg) inside(T, key, lv, out); else if (I.soul) { out.append(head('คุณสมบัติ')); for (const [k, v] of gemFacts(I.soul)) out.append(row(k, v)); out.append(el('p', 'dim', `ใส่ลง${gemPlace(I.soul)}ที่มีช่องว่าง ได้ผลตลอดเวลาที่สวมใส่ ถอดคืนได้ที่ช่างตีเหล็ก`)); } else if (!I.slot && !I.pslot) { out.append(head('ใช้ทำอะไร'), el('p', '', words(key, T))); }
  else { out.append(head('คุณสมบัติ')); for (const [k, v] of facts(key)) out.append(row(k, v)); if (p && I.slot !== 'arm') out.append(el('p', 'dim', plusWords(key))); else if (p) { const a = gives(key, 'atk'), b = power(key), same = Math.round(a) === Math.round(b), t = v => same ? v.toFixed(1) : Math.round(v); out.append(el('p', 'dim', `ตีบวก +${p} เพิ่มพลังโจมตีจาก ${t(a)} เป็น ${t(b)}`)); } }
  if (I.slot) { const L = adds(key); out.append(head('สถานะเสริม', L.length ? `${L.length} อย่าง` : '')); if (!L.length) out.append(el('p', 'dim', 'ไม่มี ของระดับดีขึ้นไปจะมีสถานะเสริม ยิ่งระดับสูงยิ่งมีมาก'));
    for (const [k, n] of L) { const A = ATTRS[k], e = el('div', 'cd-add'); e.style.setProperty('--ac', A.css); e.append(el('i', '', A.tag), el('span', '', A.name), el('b', '', '+' + n), el('small', '', attrWords(T.job, k, n).map(q => q.join(' ')).join('  '))); out.append(e); }
    if (sockets(key)) { const S = souls(key); out.append(head('ช่องผลึกวิญญาณ', `ใส่แล้ว ${S.length} จาก ${sockets(key)}`), ...S.map(k => gemRow('soul' + k, gemFacts(k).map(q => q.join(' ')).join('  ')))); for (let i = S.length; i < sockets(key); i++) out.append(gemRow(null, `รับผลึกสำหรับ${SLOT[I.slot]}`)); }
    if (mine(T, id)) { const place = at || placeFor(T, key), after = { ...T }, now = !worn && T[place] && don(after, key) !== false && wornAt(after, T[place]) ? null /* wings only step aside */ : T[place], D = worn ? change({ ...T, [at]: null }, at, key, o.at || lv) : change(T, place, key, o.at || lv); if (D.length) out.append(head(worn ? 'ตอนนี้เพิ่มให้คุณ' : 'ถ้าสวมใส่', worn ? 'เทียบกับไม่ใส่' : now ? `แทน${label(now)}` : ''), ...D.map(shift)); else if (!worn) out.append(head('ถ้าสวมใส่'), el('p', 'dim', `ได้เท่ากับ${now ? label(now) : 'ตอนนี้'}`)); } }
  if (o.peek && (I.slot || I.egg)) { out.append(head('ดูระดับอื่น')); const box = el('div', 'cd-grades'); GRADES.forEach((G, i) => { const b = button(G.name, () => o.peek(i), 'g' + i); b.setAttribute('aria-pressed', i === g); box.append(b); }); out.append(box); }
  const from = el('p', 'dim', I.bound ? `ได้จาก${I.from} เป็นของประจำตัว ขายหรือแลกไม่ได้` : `ได้จาก${I.from} ราคากลาง ${num(price(key))} เหรียญ`); from.style.marginTop = '10px'; out.append(from); return out; }
