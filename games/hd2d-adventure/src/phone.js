// The game on a phone: the whole screen, lying on its side, and the icon on the home screen. The server puts the icon and the manifest into the page
// (META in server/files.mjs). An iPhone gives the whole screen only to a page that was opened from the home screen, and no page may turn it: there the way is shown.
import { served, account } from './online.js';
import { $, el, css, button, Win } from './ui.js';

const A = navigator.userAgent, D = document, IPHONE = /iPhone|iPod/.test(A), IOS = IPHONE || /iPad/.test(A) || (/Macintosh/.test(A) && navigator.maxTouchPoints > 1);
/** browsers inside other apps: Google lets nobody in there, and they can put nothing on the home screen */ export const INSIDE = /FBAN|FBAV|FB_IAB|Instagram|\bLine\/|TikTok|musical_ly|BytedanceWebview|MicroMessenger/i;
/** opened from its icon */ export const HOME = !!navigator.standalone || ['standalone', 'fullscreen'].some(k => matchMedia(`(display-mode:${k})`).matches);
/** how high the picture is. An iPhone that opened the page from its icon lays it out without the strip of the clock, though the page begins behind it: a dark band stayed at the bottom.
 *  What it says of its own height is not to be trusted (it may even name the whole screen while everything on the page ends above): held upright, the picture is as high as the screen */
export const tall = (home = HOME && IPHONE, h = innerHeight, w = innerWidth, s = screen) => { const all = Math.max(s.width, s.height), gap = all - h; return home && h > w && gap >= 0 && gap <= 70 ? all : h; };
/** the page itself is made that long, and the picture lies on it instead of hanging in the window, which ends too early */
export const lay = () => { const H = tall(), S = D.documentElement.style, up = HOME && IPHONE && H > innerWidth && H === Math.max(screen.width, screen.height); if (up) { S.setProperty('--all', H + 'px'); S.setProperty('--laid', 'absolute'); } else { S.removeProperty('--all'); S.removeProperty('--laid'); } return H; };
/** what this telephone says of itself: to be read out when something does not fit */
export const sizes = () => HOME && IPHONE ? `จอ ${screen.width}×${screen.height} หน้าเกม ${innerWidth}×${innerHeight} พื้นที่ ${D.documentElement.clientHeight} ภาพ ${Math.round($('view').getBoundingClientRect().height)}` : '';
const TOUCH = matchMedia('(any-pointer:coarse)').matches, CAN = !IPHONE && !!(D.fullscreenEnabled || D.webkitFullscreenEnabled), whole = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
/** the browser's own offer to put the icon there (Android) */ let offer = null;

css('phone-css', `.fullB{display:flex;align-items:center;gap:7px;height:36px;padding:0 14px 0 11px;border:1px solid rgba(255,255,255,.55);border-radius:20px;background:rgba(12,30,34,.55);color:#fff;font:500 15px/1 var(--ft)}.fullB svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}#gate .fullB{position:absolute;left:calc(16px + var(--sl));top:calc(17px + var(--st));z-index:1}#gate .turn{display:none;margin:0 0 10px;font-size:15.5px;line-height:1.35;text-shadow:0 1px 5px rgba(0,10,24,.95)}@media (orientation:portrait){#gate .turn{display:block}}@media (max-height:460px){#gate:has(.fullB) h1{margin-top:52px}}
#phone .wb{display:grid;gap:10px;align-content:start;padding-bottom:16px}#phone .big{display:flex;align-items:center;gap:13px}#phone .big img{flex:none;width:64px;height:64px;border-radius:15px;box-shadow:0 2px 8px rgba(10,40,60,.35)}#phone .big p{margin:0}#phone ol{margin:0;padding:0;list-style:none;counter-reset:n;display:grid;gap:7px}#phone li{counter-increment:n;display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;font-size:16.5px;line-height:1.4}#phone li::before{content:counter(n);width:30px;height:30px;border-radius:50%;background:#0f6f68;color:#fff;font:600 16px/30px var(--ft);text-align:center}#phone li svg{display:inline-block;width:20px;height:20px;margin:0 3px;vertical-align:-4px;fill:none;stroke:#0b6fd0;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#phone .wb>button{min-height:48px;border:1.5px solid #2b9a8f;border-radius:24px;background:#fff;color:#0f5f5a;font-size:17px;font-weight:600}#phone .wb>button.main{border-color:transparent;background:linear-gradient(180deg,#3cc3a8,#1f9a90);color:#fff}#phone .note{padding:8px 13px;border-radius:12px;background:rgba(255,246,214,.9);color:#4d3608;font-size:15px;line-height:1.45}`);
const WIDE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>', SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6.500L12 3l4 3.500M7 10H5v11h14V10h-2"/></svg>';

/** the whole screen, and on its side where the machine lets itself be turned */
export const wide = async () => {
  if (whole()) return (D.exitFullscreen || D.webkitExitFullscreen).call(D); const e = D.documentElement; try { await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); if (TOUCH) await screen.orientation?.lock?.('landscape'); } catch { /* it stays as it is held */ } };

export class Phone {
  constructor() {
    const go = $('tFull'); go.hidden = HOME || !(CAN || (served && TOUCH)); go.onclick = () => { if (served && TOUCH && !whole()) this.show(); else wide()?.catch?.(() => { }); }; if (!served) return;
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; if (this.win?.shown) this.win.fill(); }); addEventListener('appinstalled', () => { offer = null; this.win?.close(); });
    if (TOUCH && !HOME) go.firstChild.textContent = 'เต็มจอ / ไอคอนเกม '; const g = $('gate'); if (!g || !TOUCH) return; if (HOME) { /* nobody but the player can turn an iPhone */ if (IPHONE) g.querySelector('.in').before(el('p', 'turn', 'หมุนเครื่องเป็นแนวนอนเพื่อเล่นเต็มจอ')); return; }
    const b = button('', () => this.show(), 'fullB'); b.innerHTML = WIDE; b.append(el('span', '', 'เต็มจอ')); g.append(b); }
  show() { (this.win ||= this.make()).show(); }
  make() { const w = new Win('phone', 'เล่นเต็มจอ', { fill: w => this.fill(w) }); w.d.classList.add('pastel'); return w; }
  fill(w) {
    const B = w.body, top = el('div', 'big'), i = el('img'); i.src = '/web/img/app-192.png'; i.alt = ''; top.append(i, el('p', '', IPHONE ? 'บน iPhone เล่นเต็มจอได้เมื่อเปิดเกมจากไอคอนบนหน้าจอโฮม เพิ่มไอคอนครั้งเดียวใช้ได้ตลอด' : 'เล่นเต็มจอแนวนอนได้เลย หรือเพิ่มไอคอนเกมไว้บนหน้าจอ แล้วเปิดจากไอคอนครั้งต่อไป')); B.append(top);
    if (INSIDE.test(A)) B.append(el('p', 'note', 'เบราว์เซอร์ในแอปนี้เพิ่มไอคอนไม่ได้ เปิดหน้านี้ใน Safari หรือ Chrome ก่อน'));
    if (CAN) B.append(button('เล่นเต็มจอแนวนอน', () => { w.close(); wide(); }, 'main')); if (offer) { B.append(button('เพิ่มไอคอนเกมบนหน้าจอ', async () => { const o = offer; offer = null; await o.prompt(); w.fill(); })); return; }
    const L = el('ol'), li = (s, pic, t = '') => { const q = el('li'), p = el('span', '', s); if (pic) p.insertAdjacentHTML('beforeend', pic); p.append(t); q.append(p); L.append(q); };
    if (IOS) { li('แตะปุ่มแชร์', SHARE, 'ของ Safari ถ้าไม่เห็น ให้แตะปุ่มจุดสามจุดก่อน'); li('เลื่อนลงแล้วเลือก "เพิ่มไปยังหน้าจอโฮม" แล้วแตะ "เพิ่ม"'); li('เปิดเกมจากไอคอน God Class'); if (IPHONE) li('ปิดล็อกการหมุนของเครื่อง แล้วหมุนเป็นแนวนอน'); }
    else { li('แตะปุ่มเมนูจุดสามจุดของเบราว์เซอร์'); li('เลือก "เพิ่มลงในหน้าจอหลัก" หรือ "ติดตั้งแอป"'); li('เปิดเกมจากไอคอน God Class เกมจะเต็มจอแนวนอนเอง'); }
    B.append(L); /* what is opened from the home screen of an iPhone has a memory of its own */ if (IOS) B.append(el('p', 'note', account.name ? 'เปิดจากไอคอนครั้งแรก ให้เข้าสู่ระบบด้วยบัญชีเดิมหนึ่งครั้ง' : 'ตัวละครแบบเกสต์อยู่ในเบราว์เซอร์นี้เท่านั้น สมัครบัญชีก่อน แล้วเข้าสู่ระบบด้วยบัญชีเดิมหลังเปิดจากไอคอน')); }
}
