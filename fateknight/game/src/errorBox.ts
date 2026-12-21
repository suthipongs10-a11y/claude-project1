/**
 * Shows a runtime error on screen (a small box at the bottom, tap to close) so a player can send a
 * screenshot of it. Without this a crash inside a scene just looks like "the game froze".
 */
const seen = new Set<string>();

function show(msg: string, stack?: string) {
  const key = msg.slice(0, 120);
  if (seen.has(key) || seen.size >= 3) return;
  seen.add(key);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:rgba(40,8,8,.94);color:#ffd9d0;' +
    'border:1px solid #c0503c;border-radius:8px;padding:8px 10px;font:12px/1.35 monospace;white-space:pre-wrap;word-break:break-all;max-height:40vh;overflow:auto';
  const lines = (stack ?? '').split('\n').slice(0, 6).join('\n');
  el.textContent = `เกิดข้อผิดพลาด (ถ่ายภาพหน้าจอนี้ส่งให้ผู้พัฒนา แตะเพื่อปิด)\n${msg}\n${lines}\n${new Date().toISOString()} ${navigator.userAgent}`;
  el.onclick = () => el.remove();
  document.body.appendChild(el);
}

export function installErrorBox() {
  window.addEventListener('error', e => { if (e.message) show(e.message, e.error?.stack); });
  watchGraphics();
  window.addEventListener('unhandledrejection', e => { const r = e.reason; show(String(r?.message ?? r), r?.stack); });
}

const GL_WAIT_MS = 4000;       // how long the browser gets to hand the graphics context back
const GL_RELOAD_GAP_MS = 120e3; // never reload by itself more often than this
const GL_KEY = 'fk-gl-reload';

/**
 * The browser can take the graphics context away (GPU memory pressure, a driver reset, a long stay in the
 * background). When it gives it back the engine redraws everything by itself and the player sees nothing. When
 * it does not, the scenes stay black: the page then reloads once (progress is saved; a fight resumes where its
 * saved state is), and only if that already happened a moment ago does the error box ask the player to do it.
 */
function watchGraphics() {
  let lost = false;
  let timer = 0;
  const giveUp = () => {
    if (!lost) return;
    if (document.hidden) return; // judged when the player is back (visibilitychange below)
    let last = 0;
    try { last = Number(sessionStorage.getItem(GL_KEY)) || 0; } catch { /* private mode */ }
    if (Date.now() - last > GL_RELOAD_GAP_MS) {
      try { sessionStorage.setItem(GL_KEY, String(Date.now())); } catch { /* reload anyway */ }
      location.reload();
    } else show('webglcontextlost: หน่วยความจำกราฟิกถูกระบบดึงคืนและไม่คืนกลับ — กดรีเฟรชหน้า (F5) ถ้ายังเป็นอีกให้ปิดแท็บอื่นที่ใช้กราฟิกหนัก');
  };
  const arm = () => { window.clearTimeout(timer); timer = window.setTimeout(giveUp, GL_WAIT_MS); };
  window.addEventListener('webglcontextlost', () => { lost = true; arm(); }, true);
  window.addEventListener('webglcontextrestored', () => { lost = false; window.clearTimeout(timer); }, true);
  document.addEventListener('visibilitychange', () => { if (lost && !document.hidden) arm(); if (lost2d && !document.hidden) arm2d(); });

  // The browser's whole graphics process can also restart (a driver reset, GPU memory running out): the screen
  // flickers once, the engine gets its context back, but every 2D canvas has lost what was painted on it. The
  // ones painted once (banners, backdrops, the textures the battle builds from a canvas) then stay empty until
  // the page is loaded again, so the page does that by itself, once, as above.
  let lost2d = false;
  let timer2d = 0;
  const reload2d = () => {
    if (!lost2d || document.hidden) return;
    let last = 0;
    try { last = Number(sessionStorage.getItem(GL_KEY)) || 0; } catch { /* private mode */ }
    if (Date.now() - last <= GL_RELOAD_GAP_MS) { lost2d = false; return; }
    try { sessionStorage.setItem(GL_KEY, String(Date.now())); } catch { /* reload anyway */ }
    location.reload();
  };
  const arm2d = () => { window.clearTimeout(timer2d); timer2d = window.setTimeout(reload2d, 1500); };
  window.addEventListener('contextlost', () => { lost2d = true; arm2d(); }, true);
}
