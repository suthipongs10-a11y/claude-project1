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
  // the graphics context being dropped (low memory on a phone) also looks like a freeze
  window.addEventListener('webglcontextlost', () => show('webglcontextlost: หน่วยความจำกราฟิกถูกระบบดึงคืน'), true);
  window.addEventListener('unhandledrejection', e => { const r = e.reason; show(String(r?.message ?? r), r?.stack); });
}
