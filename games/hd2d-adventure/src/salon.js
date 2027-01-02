// The services of the shop for diamonds (premium.js, care): other hair, another name, more slots for travellers, more pages for the buttons, and the way to the crest of the guild. Here is only
// what is seen and chosen; the window around it is treasury.js, and what is done is done by the server (server/cash.mjs).
import { advert, NO_SIGN } from './ads.js';
import { look, tidy } from './items.js';
import { HAIRS, HUES, STYLES, hairOf, css as hex } from './hair.js';
import { SEATS, TOP } from './cast.js';
import { dye } from './look.js';
import { FREE, PAGES } from './jobs.js';
import { el, css, button } from './ui.js';

const HEAD = 30 /* px of a head in hairs.png: first the bare one, then the styles; a row for each sex */;
css('salon-css', `.cSign{display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:linear-gradient(160deg,#e8fbff,#b9e6f0);box-shadow:inset 0 0 0 1.5px #7cc6d6;color:#12607a}.cSign svg{width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.cSign.sm{width:36px;height:36px;border-radius:10px}.cSign.sm svg{width:24px;height:24px}.cSign.lg{width:84px;height:84px;margin-bottom:26px;border-radius:22px}.cSign.lg svg{width:56px;height:56px}
.cHair{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.cHues{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:8px 0 2px}#cash .cHair button{display:grid;place-items:center;height:50px;min-height:0;padding:0;border:1.5px solid #b5e2e4;border-radius:12px;background:rgba(255,255,255,.75)}.cHair canvas{height:44px;image-rendering:pixelated}#cash .cHues button{height:30px;min-height:0;padding:0;border:1.5px solid rgba(12,60,76,.4);border-radius:10px;background:var(--h)}#cash :is(.cHair,.cHues) button[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 3px #2f9fb8}
.cName{display:grid;gap:4px;margin-top:8px}#cash .cName input{height:46px;width:100%;box-sizing:border-box;padding:0 13px;border:1.5px solid var(--edge);border-radius:13px;background:rgba(255,255,255,.94);color:var(--ink);font:600 17px var(--ft)}.cName input:focus-visible{outline:2.5px solid #2f9fd0;outline-offset:1px}
@media (max-width:699px),(max-height:460px){.dmMid.care{grid-template-columns:auto minmax(0,1fr)}.dmMid.care .dmFig{grid-row:1/4;min-height:92px}.dmMid.care .dmFig canvas{zoom:.5}.dmMid.care>:is(h3,p){grid-column:2}.dmMid.care .cHair~p{display:none}.dmMid.care .dmFig{width:104px}.dmMid.care:not(:has(.cHair)) .dmFig{min-height:60px;width:76px}.dmMid.care:not(:has(.cHair)) .cSign.lg{width:56px;height:56px}.cHair,.cHues,.cName,.dmMid.care .cName~p{grid-column:1/3}.cHair{grid-template-columns:repeat(8,minmax(0,1fr))}.cHues{grid-template-columns:repeat(12,minmax(0,1fr))}#cash .cHair button{height:42px}.cHair canvas{height:34px}#cash .cHues button{height:32px;border-radius:8px}}`);

const SIGNS = { hair: 'M7 6.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM7 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM6.500 8L21 18M6.500 16L21 6', name: 'M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500M12 20h8', seat: 'M12.500 7.500a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0zM2.500 20c.300-4.500 3-6.500 6.500-6.500s6.200 2 6.500 6.500M19 7v7M15.500 10.500h7', page: 'M9 3.500h10a1.500 1.500 0 0 1 1.500 1.500v10M5 7.500h10a1.500 1.500 0 0 1 1.500 1.500v10a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 19V9A1.500 1.500 0 0 1 5 7.500zM10 11v6M7 14h6', crest: 'M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6zM12 7.500l1.400 2.900 3.100.400-2.300 2.200.600 3.100-2.800-1.500-2.800 1.500.600-3.100L7.500 10.800l3.100-.400z' };
/** its picture in the lists: a service is no thing and has none in the bag */
export const sign = (id, cls = '') => { const e = el('span', 'cSign ' + cls); e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGNS[id]}"/></svg>`; return e; };
const p = (t, c = '') => el('p', c, t);

let strip = null; const later = new Set();
/** the picture with all heads; f is called now or as soon as it is there */
function heads(f) { if (!strip) { strip = Object.assign(new Image(), { src: './assets/wear/hairs.png', onload: () => { for (const f of later) f(); later.clear(); }, onerror: () => { strip = null; later.clear(); } }); } if (strip.naturalWidth) f(); else later.add(f); }

/** what he has chosen so far; begins as he is now */
export const wish = T => ({ hair: 1, hue: 1, ...hairOf(T), name: '' });
/** what goes to the server with the purchase, or a word why there is nothing to buy yet */
export function order(q, T, v) {
  if (q.id === 'hair') return v.hair === T.hair && v.hue === T.hue ? 'เลือกทรงหรือสีใหม่ก่อน' : { hair: v.hair, hue: v.hue };
  if (q.id === 'name') { const s = tidy(v.name, ''); return !s || !/[\p{L}\p{N}]/u.test(s) ? 'ใส่ชื่อใหม่ก่อน' : s === T.name ? 'ใช้ชื่อนี้อยู่แล้ว' : advert(s) ? NO_SIGN : { name: s }; }
  return {}; }
/** the last question before it is done */
export const sureOf = (q, v) => q.id === 'name' ? `เปลี่ยนชื่อเป็น ${tidy(v.name, '')} เปลี่ยนแล้วคืนไม่ได้` : `${q.name} ซื้อแล้วคืนไม่ได้`;

/** the middle of the window: w = Treasury, m = where it goes, f = the frame for a picture. locked = he is being asked whether he is sure */
export function salon(w, q, m, f, locked) {
  const T = w.h.T, v = w.pick ||= wish(T), touch = () => w.touch?.();
  if (q.id === 'hair') {
    const c = el('canvas'), see = () => { w.fig = { c, q: look({ ...T, hat: null, overhat: null, show: null, hair: v.hair, hue: v.hue }) }; }, H = el('div', 'cHair'), U = el('div', 'cHues'), names = HAIRS[T.sex] || HAIRS.m, now = p('', 'dim'); [c.width, c.height, w.feet] = [90, 92, 76]; c.style.width = c.width * 2.4 + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'ภาพตอนเปลี่ยนทรงผม'); f.append(c);
    const show = () => { now.textContent = `${names[v.hair - 1]} สี${HUES[v.hue - 1][0]}`; [...H.children].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === v.hair)); [...U.children].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === v.hue)); see(); heads(paint); touch(); };
    const paint = () => [...H.children].forEach((b, i) => { const g = b.firstChild.getContext('2d', { willReadFrequently: true }), y = T.sex === 'f' ? HEAD : 0; g.clearRect(0, 0, HEAD, HEAD); g.drawImage(strip, (i + 1) * HEAD, y, HEAD, HEAD, 0, 0, HEAD, HEAD); g.putImageData(dye(g.getImageData(0, 0, HEAD, HEAD), v.hue), 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(strip, 0, y, HEAD, HEAD, 0, 0, HEAD, HEAD); g.globalCompositeOperation = 'source-over'; });
    const one = (box, k, i, name) => { const b = button('', () => { v[k] = i; w.said = null; show(); }, '', locked); b.title = name; b.setAttribute('aria-label', name); box.append(b); return b; };
    for (let i = 1; i <= STYLES; i++) { const c = el('canvas'); c.width = c.height = HEAD; one(H, 'hair', i, names[i - 1]).append(c); } HUES.forEach(([n, L], i) => one(U, 'hue', i + 1, n).style.setProperty('--h', `linear-gradient(135deg,${hex(L[3])},${hex(L[2])} 55%,${hex(L[1])})`)); m.append(now, H, U, p('ภาพนี้ถอดหมวกให้ดูทรงผม เปลี่ยนได้ทุกเมื่อ ใช้ได้กับทุกอาชีพ', 'dim')); return show(); }
  f.classList.add('two'); f.append(sign(q.id, 'lg')); f.firstChild.style.margin = 0;
  if (q.id === 'name') { const l = el('label', 'cName', 'ชื่อใหม่ ยาวไม่เกิน 14 ตัว'), i = el('input'); i.type = 'text'; i.maxLength = 30; i.value = v.name; i.placeholder = T.name; i.autocomplete = 'off'; i.spellcheck = false; i.readOnly = locked; i.oninput = () => { v.name = i.value; touch(); }; for (const e of ['keydown', 'keyup']) i.addEventListener(e, e => { if (e.key !== 'Escape') e.stopPropagation(); }); l.append(i); m.append(p(`ชื่อตอนนี้ ${T.name}`), l, p('เพื่อน กิลด์ และของในตัวอยู่ครบ ชื่อบัญชีที่ใช้ล็อกอินไม่เปลี่ยน ของที่เคยตีไว้ยังเป็นชื่อเดิม', 'dim')); }
  if (q.id === 'seat') { const n = SEATS + w.have.filter(i => i === 'seat').length; m.append(p(`ตอนนี้บัญชีนี้มี ${n} ช่อง เพิ่มได้ถึง ${TOP} ช่อง`), p('ช่องใหม่อยู่ที่หน้าแรก ตัวใหม่ใช้คลังเก็บของและเพชรร่วมกับตัวอื่นในบัญชี', 'dim')); }
  if (q.id === 'page') { const n = FREE + w.have.filter(i => i === 'page').length; m.append(p(`ตอนนี้บัญชีนี้มี ${n} หน้า เพิ่มได้ถึง ${PAGES} หน้า`), p('หน้าละ 6 ปุ่ม สลับได้ทันทีแม้ตอนกำลังสู้ เวลารอสกิลและ SP นับต่อเนื่องทุกหน้า', 'dim'), p(`ใช้ได้ถาวรกับทุกตัวในบัญชีที่เลื่อนเป็นคลาส 2 แล้ว${T.adv ? '' : ' ตัวนี้ยังไม่ถึงคลาส 2'}`, 'dim')); }
  if (q.id === 'crest') m.append(p('หัวหน้ากิลด์แต่งตราใหม่ได้ในหน้าต่างกิลด์ ครั้งแรกหลังตั้งกิลด์เปลี่ยนฟรี ครั้งต่อไปใช้เพชรตามราคานี้')); }
