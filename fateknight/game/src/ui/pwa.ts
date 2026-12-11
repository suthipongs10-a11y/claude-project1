/**
 * Home-screen (installed web app) polish. Presentation only: no service worker, no caching, no gameplay.
 *
 * - `html.fk-app` when running installed (display-mode standalone/fullscreen, or iOS navigator.standalone);
 *   `html.fk-touch` on touch devices. compact.css keys a few rules on them.
 * - blocks pinch / double-tap zoom and the long-press callout on game UI (text inputs keep working).
 * - debug: `?safe=top,right,bottom,left` (CSS px) fakes notch / home-indicator insets on a desktop browser,
 *   e.g. `?safe=0,47,21,47` = iPhone landscape. compact.css takes max(env(safe-area-inset-*), these).
 * - installed + portrait: a small, dismissible hint (once, ever) to turn the phone sideways; portrait stays playable.
 */
import './compact.css';

const ROT_KEY = 'fk_rot_hint';
const root = document.documentElement;

function standalone(): boolean {
  return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function debugSafeArea() {
  const q = new URLSearchParams(location.search).get('safe');
  if (!q) return;
  const [t, r, b, l] = q.split(',').map(v => Math.max(0, Math.min(80, Number(v) || 0)));
  const set = (k: string, v = 0) => root.style.setProperty(k, `${v}px`);
  set('--dbg-sat', t); set('--dbg-sar', r); set('--dbg-sab', b); set('--dbg-sal', l);
}

const editable = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, textarea, select, [contenteditable="true"]');

function blockZoom() {
  // iOS Safari ignores user-scalable=no; these stop the pinch (two fingers) without touching single-finger scrolling
  for (const ev of ['gesturestart', 'gesturechange'] as const) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // long-press menu (save image / copy) on art and buttons
  document.addEventListener('contextmenu', e => { if (!editable(e.target)) e.preventDefault(); });
}

function rotateHint() {
  const portrait = matchMedia('(orientation: portrait)');
  let el: HTMLButtonElement | undefined;
  const dismiss = () => { el?.remove(); el = undefined; };
  let tries = 0;
  const show = () => {
    try { if (localStorage.getItem(ROT_KEY)) return; } catch { return; }
    if (el || !portrait.matches || !standalone()) return;
    // wait until the hub is on screen (not over the loading screen or a battle)
    if (!document.querySelector('#ui:not(.hidden)')) { if (++tries < 60) setTimeout(show, 1000); return; }
    el = document.createElement('button');
    el.className = 'fk-rot';
    el.type = 'button';
    el.innerHTML = '<span>⟳</span> หมุนจอเป็นแนวนอนเพื่อเล่นเต็มจอ <b aria-label="ปิด">✕</b>';
    el.addEventListener('click', dismiss);
    document.body.append(el);
    try { localStorage.setItem(ROT_KEY, '1'); } catch { /* private mode */ }
    setTimeout(() => el?.classList.add('out'), 9000);
    setTimeout(dismiss, 9600); // shown once, ever
  };
  portrait.addEventListener('change', () => { if (!portrait.matches && el) dismiss(); });
  setTimeout(show, 2000);
}

function init() {
  if (standalone()) root.classList.add('fk-app');
  if (matchMedia('(pointer: coarse)').matches) root.classList.add('fk-touch');
  if (__TESTER__) debugSafeArea(); // ?safe=t,r,b,l: tester builds only (docs/TESTER_TH.md)
  blockZoom();
  rotateHint();
}

init();
