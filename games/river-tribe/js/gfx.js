/* ภาพ กล้อง และตัวช่วยวาด: ทุกอย่างวาดลงแคนวาสความละเอียดพิกเซลอาร์ต แล้วขยายเป็นจำนวนเต็มเท่า */
(function () {
'use strict';
const G = window.G = window.G || {}, M = window.MAPDATA;
const IMGS = ['ground', 'watermask', 'falls', 'world', 'river', 'farm', 'bandit', 'people', 'battle', 'wild', 'night', 'scene0', 'scene1', 'scene2', 'scene3', 'scene4', 'scene5', 'scene6', 'sky4', 'sky5', 'sky6'];
const SRC = window.WORLD ? { watermask: 'world/art/water', things: 'world/art/things', clash: 'world/art/clash' } : {};      // หน้าแผนที่เปิด: แผ่นดินโหลดเป็นผืนย่อยใน world/world.js
if (window.WORLD) IMGS.splice(0, 1, 'things', 'clash');
G.img = {};
G.load = onp => {
  let n = 0;
  return Promise.all(IMGS.map(k => new Promise((ok, no) => {
    let left = 4; const go = () => {                                     // เน็ตสะดุด หรือเพิ่งปล่อยรุ่นใหม่แล้วไฟล์ยังกระจายไม่ทั่ว: ลองใหม่เองก่อนยอมแพ้
      const i = new Image(); i.onload = () => { G.img[k] = i; onp(++n / IMGS.length); ok(); }; i.onerror = () => --left ? setTimeout(go, (4 - left) * 900) : no(new Error('โหลดภาพไม่ได้: ' + k)); i.src = (SRC[k] || 'assets/' + k) + '.webp' + (left < 4 && location.protocol !== 'file:' ? '?' + left : '');
    }; go();
  })));
};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
G.mk = mk;

/* พิกัด */
G.iso = (x, y, z = 0) => [M.ox + (x - y) * 32, M.oy + (x + y) * 16 - z * M.kz];
G.tileAt = (px, py, z = 0) => { const a = (px - M.ox) / 32, b = (py - M.oy + z * M.kz) / 16; return [(a + b) / 2, (b - a) / 2]; };
G.zAt = (x, y) => {
  const R = Rules.BRIDGE;
  if (x > R.x0 - .1 && x < R.x1 + 1.1 && y > 18.2 && y < 22.6) return .1 + .26 * (1 - ((y - 20.4) / 2.1) ** 2);
  const t = (M.grid[y | 0] || '')[x | 0]; if (t === undefined && G.world) return G.world.z(x, y);
  return t === 'h' ? 1 : t === 'r' ? Math.max(0, Math.min(1, 1 - (y - 6) / 2)) : 0;
};

/* กล้อง */
const cam = G.cam = { x: M.ox, y: M.oy + 24 * 16, z: 2, tx: null };
G.view = { w: 0, h: 0, dw: 0, dh: 0, dpr: 1 };
let cv, cx, art, ax;
G.initCanvas = c => { cv = c; cx = c.getContext('2d'); [art, ax] = mk(16, 16); G.resize(); };
G.resize = () => {
  const V = G.view; V.dpr = Math.min(4, window.devicePixelRatio || 1);
  V.dw = Math.max(64, Math.round(cv.clientWidth * V.dpr)); V.dh = Math.max(64, Math.round(cv.clientHeight * V.dpr));
  cv.width = V.dw; cv.height = V.dh; G.fitZoom();
};
const fill = ([w, h]) => Math.ceil(Math.max(G.view.dw / w, G.view.dh / h)), HOME = M.home || [M.w, M.h];      // HOME = กรอบรอบหมู่บ้าน ซูมแรกเปิดมาไม่กว้างกว่านี้
G.minZoom = () => Math.max(1, Math.round(G.view.dpr / 1.5), fill([M.w, M.h]));
G.fitZoom = () => { if (!cam.set) cam.z = Math.max(fill(HOME), Math.round(Math.min(G.view.dw / 860, Math.max(G.view.dh / 520, G.view.dw / 860 * .7)))); cam.z = Math.max(G.minZoom(), Math.min(6 * Math.ceil(G.view.dpr), cam.z)); G.clampCam(); };
G.zoomBy = (d, sx, sy) => {
  const V = G.view, z0 = cam.z, z1 = Math.max(G.minZoom(), Math.min(Math.max(4, Math.round(3.4 * V.dpr)), z0 + d)); if (z1 === z0) return;
  if (sx != null) { cam.x += (sx * V.dpr - V.dw / 2) * (1 / z0 - 1 / z1); cam.y += (sy * V.dpr - V.dh / 2) * (1 / z0 - 1 / z1); }
  cam.z = z1; cam.set = true; G.clampCam();
};
G.clampCam = () => { const V = G.view, w = V.dw / cam.z / 2, h = V.dh / cam.z / 2; cam.x = Math.max(w, Math.min(M.w - w, cam.x)); cam.y = Math.max(h, Math.min(M.h - h, cam.y)); };
G.screenToWorld = (sx, sy) => { const V = G.view; return [cam.x + (sx * V.dpr - V.dw / 2) / cam.z, cam.y + (sy * V.dpr - V.dh / 2) / cam.z]; };
G.worldToScreen = (px, py) => { const V = G.view; return [((px - cam.x) * cam.z + V.dw / 2) / V.dpr, ((py - cam.y) * cam.z + V.dh / 2) / V.dpr]; };

G.begin = z => {
  const V = G.view, w = Math.ceil(V.dw / z) + 1, h = Math.ceil(V.dh / z) + 1;
  if (art.width !== w || art.height !== h) { art.width = w; art.height = h; ax.imageSmoothingEnabled = false; }
  V.w = w; V.h = h; return ax;
};
G.end = z => { cx.imageSmoothingEnabled = false; cx.drawImage(art, 0, 0, art.width * z, art.height * z); return cx; };

/** วาดสไปรต์จาก atlas โดยจุดยึดอยู่ที่ (x,y) */
G.spr = (c, sheet, key, x, y, flash) => {
  const a = ATLAS[sheet][key]; if (!a) return;
  if (flash) { const f = whiteOf(sheet, key, a); c.drawImage(f, Math.round(x) - a[4], Math.round(y) - a[5]); return; }
  c.drawImage(G.img[sheet], a[0], a[1], a[2], a[3], Math.round(x) - a[4], Math.round(y) - a[5], a[2], a[3]);
};
const wc = {};
function whiteOf(s, k, a) {
  const id = s + k; if (wc[id]) return wc[id];      // เงาสีเดียวของภาพ ใช้ตอนโดนตี
  const [c, x] = mk(a[2], a[3]); x.drawImage(G.img[s], a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff6dc'; x.fillRect(0, 0, a[2], a[3]); return wc[id] = c;
}

/* ผิวน้ำเคลื่อนไหว: ลายคลื่นวนลูป 8 เฟรม ตัดด้วยหน้ากากแม่น้ำ */
let waves, wm, wx;
function makeWaves() {
  const W = 128, H = 64, N = 8; waves = [];
  const r = (i, j) => { const n = Math.sin(((i % 8 + 8) % 8) * 127.1 + ((j % 8 + 8) % 8) * 311.7) * 43758.5453; return n - Math.floor(n); };
  for (let f = 0; f < N; f++) {
    const [c, x] = mk(W, H), im = x.createImageData(W, H), ph = f / N * 6.283;
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
      let a = 9, b = 9;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
        const gx = Math.floor(u / 16) + i, gy = Math.floor(v / 8) + j, q = r(gx, gy), w = r(gx + 3, gy + 5);
        const dx = (gx + .5 + .36 * Math.sin(ph + q * 6.283)) * 16 - u, dy = (gy + .5 + .36 * Math.cos(ph + w * 6.283)) * 8 - v, d = Math.hypot(dx / 16, dy / 8);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      const e = b - a, o = (v * W + u) * 4;
      if (e < .055) { im.data[o] = 214; im.data[o + 1] = 246; im.data[o + 2] = 232; im.data[o + 3] = 105; }
      else if (e < .12) { im.data[o] = 120; im.data[o + 1] = 210; im.data[o + 2] = 200; im.data[o + 3] = 70; }
    }
    x.putImageData(im, 0, 0); waves.push(c);
  }
  [wm, wx] = mk(16, 16);
}
G.water = (c, ox, oy, t, mask) => {
  if (!waves) makeWaves();
  const V = G.view; if (wm.width !== V.w || wm.height !== V.h) { wm.width = V.w; wm.height = V.h; }
  wx.globalCompositeOperation = 'source-over'; wx.clearRect(0, 0, V.w, V.h);
  wx.drawImage(mask || G.img.watermask, ox, oy, V.w, V.h, 0, 0, V.w, V.h);
  wx.globalCompositeOperation = 'source-in';
  const p = wx.createPattern(waves[Math.floor(t * 5) % 8], 'repeat'), fx = Math.floor(t * 9), fy = Math.floor(t * 5);
  wx.save(); wx.translate(-(ox % 128) + fx % 128 - 128, -(oy % 64) + fy % 64 - 64); wx.fillStyle = p; wx.fillRect(0, 0, V.w + 384, V.h + 256); wx.restore();
  c.drawImage(wm, 0, 0);
};

/* แสงเรือง */
const glows = {};
/** ภาพเดิมที่จมอยู่ในความมืด ยังพอเห็นรูปร่าง */
const dk = {};
G.shade = (c, sheet, key, x, y) => { const a = ATLAS[sheet][key]; if (!a) return; const id = sheet + key; if (!dk[id]) { const [q, z] = mk(a[2], a[3]); z.drawImage(G.img[sheet], a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); z.globalCompositeOperation = 'source-atop'; z.fillStyle = 'rgba(14,18,48,.8)'; z.fillRect(0, 0, a[2], a[3]); dk[id] = q; } c.drawImage(dk[id], Math.round(x) - a[4], Math.round(y) - a[5]); };
G.glow = (c, x, y, r, rgb, a) => {
  const k = r + rgb; let g = glows[k];
  if (!g) { const [q, z] = mk(r * 2, r * 2); for (let i = 4; i > 0; i--) { z.fillStyle = `rgba(${rgb},${.16})`; z.beginPath(); z.ellipse(r, r, r * i / 4, r * i / 4 * .8, 0, 0, 7); z.fill(); } g = glows[k] = q; }
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(g, Math.round(x - r), Math.round(y - r)); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};
G.diamond = (c, x, y, z = 0, n = 1) => { const [a, b] = G.iso(x, y, z); c.beginPath(); c.moveTo(a, b); c.lineTo(a + 32 * n, b + 16 * n); c.lineTo(a, b + 32 * n); c.lineTo(a - 32 * n, b + 16 * n); c.closePath(); };
G.lerp = (a, b, t) => a + (b - a) * t;
G.reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
})();
