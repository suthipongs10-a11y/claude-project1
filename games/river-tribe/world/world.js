/* แผนที่เปิดในเกมจริง: วาดโลกต่อจากหมู่บ้าน เดินทีม ปูทาง ข้ามเหว และสู้ตรงนั้นเลย
   กติกาอยู่ใน world/rules.js  ฉากหมู่บ้านยังเป็นของ js/village.js ที่นี่เติมส่วนนอกหมู่บ้านลงในเฟรมเดียวกัน */
(function () {
'use strict';
const G = window.G, Wild = window.Wild, R = window.Rules, V = G.village, U = G.ui, N = Wild.N, X = G.world = { fast: false }; window.Social.world = Wild.clean; if (window.Basin) window.Social.basin = window.Basin.clean; if (window.Lake) window.Social.lake = window.Lake.clean; R.away = (s, k) => s === S && Object.values(own).some(q => q && q.team && q.team.pet === k);      // เซฟที่มาจากเซิร์ฟเวอร์ผ่านตัวตรวจของแผนที่เปิดด้วย
const $ = q => document.querySelector(q), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const wait = ms => new Promise(r => setTimeout(r, X.fast ? 0 : ms)), src = k => k === 'f_tiger' ? 'world/art/f_tiger.png' : `assets/ui/${k}.png`, pic = k => `<img src="${src(k)}" alt="">`, play = k => G.audio.play(k), rnd = (a, b) => a + Math.random() * (b - a), toast = (m, c) => U.toast(m, c === 'gd');
/* แผนที่มีหลายผืน ใช้โค้ดเดิน สู้ และวาดชุดเดียวกัน  M ภาพ  Z กติกา  own สภาพของแต่ละผืนในเซฟเรา  w ผืนที่อยู่บนจอ (null = บ้านเพื่อน) */
const lands = X.lands = { home: { M: window.WORLD, Z: Wild, dir: 'world/art/', water: 'watermask', name: 'ป่าฝั่งใต้' } }, own = X.own = {}; let land = null, view = 'home', M = window.WORLD, Z = Wild;
let w = null, S = null, t = 0, heroes = [], pet = null, packs = {}, fx = [], pv = null, walk = null, follow = false, shake = 0, bt = null, hold = null, wave = null, busy = false, trail = [], cx = 0, cy = 0, zKeep = null;
const face = p => `f_${p.job}${p.look}`, out = () => !!(w && w.team), person = i => R.person(S, i);

/* ---------------------------------------------------------------- ผืนดิน: โหลดทีละผืนเมื่อกล้องเข้าใกล้ */
const image = u => new Promise((ok, no) => { let left = 4; const go = () => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => --left ? setTimeout(go, (4 - left) * 700) : no(new Error('โหลดภาพไม่ได้: ' + u)); i.src = u; }; go(); });
let CH, NX, NY; X.image = image;
function chunk(i, j) { const L = land.chunks, k = `${i}${j}`; if (L[k]) return L[k]; L[k] = { img: null }; image(`${land.dir}g${k}.webp`).then(im => { L[k].img = im; }, () => { delete L[k]; }); return L[k]; }
function near(ox, oy, pad, f) { const Q = G.view; for (let j = Math.max(0, (oy - pad) / CH | 0); j <= Math.min(NY - 1, (oy + Q.h + pad) / CH | 0); j++) for (let i = Math.max(0, (ox - pad) / CH | 0); i <= Math.min(NX - 1, (ox + Q.w + pad) / CH | 0); i++) f(i, j); }
X.ground = (c, ox, oy) => { if (shake && !G.reduced) { ox += Math.round(rnd(-.5, .5) * shake); oy += Math.round(rnd(-.5, .5) * shake); } c.fillStyle = '#5d9841'; c.fillRect(0, 0, G.view.w, G.view.h); near(ox, oy, 200, (i, j) => { const q = chunk(i, j); if (q.img) c.drawImage(q.img, i * CH - ox, j * CH - oy); }); };

const RIV = [[-1, 9.6], [1.2, 10.4], [2.7, 11.6], [3.4, 14], [4.6, 16.6], [7.4, 19], [10.4, 20.3], [13.4, 20.5], [16.4, 20.3], [19.6, 21.2], [23, 23.6], [28, 26], [36, 29], [50, 34], [66, 48.5], [81, 65], [100, 86]];
const bankY = x => { let i = 0; while (i < RIV.length - 2 && RIV[i + 1][0] < x) i++; const [a, b] = [RIV[i], RIV[i + 1]], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; }, south = (x, y) => y - bankY(x);
X.z = (x, y) => {
  if (land.z) return land.z(x, y); const c = Z.cell(x | 0, y | 0); if (c === 'h') return 1; if (c === 'r') { const r = M.ramps.reduce((a, b) => Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b); return Math.max(0, Math.min(1, 1 - (y - r[1] + .1) / 2)); }
  return Z.wet(c) && w && Z.road(w, x | 0, y | 0) ? .15 : 0;
};

/* ---------------------------------------------------------------- หมอก: ครึ่งความละเอียดของโลก ทาทีละแผ่นเมื่อถูกมองเห็น */
const FT = 120, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let FW, FH, rv, fog, fgx, clouds, cw, cwx, anim = [], done, age, base, grain;
const hash = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = v => v * v * (3 - 2 * v), m = v => ((v % p) + p) % p, u = q(a), v = q(b); return (hash(m(i), m(j)) * (1 - u) + hash(m(i + 1), m(j)) * u) * (1 - v) + (hash(m(i), m(j + 1)) * (1 - u) + hash(m(i + 1), m(j + 1)) * u) * v; };
function makeFog() {
  const [c, x] = G.mk(256, 128), im = x.createImageData(256, 128), P = [[104, 128, 158], [122, 146, 174], [146, 169, 191], [174, 194, 208], [203, 217, 224]];
  for (let v = 0; v < 128; v++) for (let u = 0; u < 256; u++) { const n = noise(u / 32, v / 16, 8) * .55 + noise(u / 16 + 3, v / 8, 16) * .3 + noise(u / 8, v / 4 + 5, 32) * .15, k = Math.max(0, Math.min(4, Math.floor((n - .22) * 8.4 + BAY[(v % 4) * 4 + u % 4] / 16 * .8))), o = (v * 256 + u) * 4; [im.data[o], im.data[o + 1], im.data[o + 2]] = P[k]; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); clouds = c; [cw, cwx] = G.mk(16, 16);
  grain = new Float32Array(208 * 128); for (let v = 0; v < 128; v++) for (let u = 0; u < 208; u++) grain[v * 208 + u] = noise(u / 13, v / 8, 16);
}
/** สลับผืน: ภาพ พิกัด และหมอกของผืนนั้น  หมอกใช้ผืนละแผ่น สร้างครั้งแรกที่เปิด */
function use(k) {
  const L = lands[k]; if (land === L) return; if (!clouds) makeFog(); land = L; ({ M, Z } = L); CH = M.ch; NX = M.w / CH; NY = M.h / CH; FW = M.w >> 1; FH = M.h >> 1; Object.assign(window.MAPDATA, { w: M.w, h: M.h, ox: M.ox, oy: M.oy }); L.chunks = L.chunks || {};
  if (!L.fog) { [L.fog, L.fgx] = G.mk(FW, FH); L.rv = new Float32Array(N * N); L.done = new Uint8Array((FW / FT) * (FH / FT)); L.age = new Float64Array(L.done.length); L.base = new Float32Array((N + 2) * (N + 2)); for (let j = 0; j < N + 2; j++) for (let i = 0; i < N + 2; i++) L.base[j * (N + 2) + i] = near0(i - .5, j - .5); }
  ({ fog, fgx, rv, done, age, base } = L); if (L.start) L.start();
}
/** บ้านเรากับชายน้ำฝั่งตรงข้ามเห็นเสมอ  แม่น้ำช่วงไกลยังอยู่ในหมอก */
const near0 = (a, b) => land.near ? land.near(a, b) : homeNear(a, b), homeNear = (a, b) => { const k = south(a, b); return Math.max(0, Math.min(1, (47 - (a + b)) / 7 + .5, k < 0 ? 1 : Math.max((4.2 - k) / 3, Math.min((a + 2.5) / 2.5, (24 - b) / 2, (24 - a) / 2)))); };      // ผืนหมู่บ้านเดิม 24 ช่อง (มีค่ายลิงบุก) ไม่อยู่ในหมอก
const open_ = (i, j) => i < -1 || j < -1 || i > N || j > N ? near0(i + .5, j + .5) : Math.max(base[(j + 1) * (N + 2) + i + 1], i < 0 || j < 0 || i >= N || j >= N ? 0 : rv[j * N + i]);
function paintFog(x0, y0, x1, y1) {
  x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(FW, Math.ceil(x1)); y1 = Math.min(FH, Math.ceil(y1)); const W = x1 - x0, H = y1 - y0; if (W <= 0 || H <= 0) return; const im = fgx.createImageData(W, H), D = im.data;
  for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) {
    const p = (u * 2 - M.ox) / 32, q = (v * 2 - M.oy) / 16, a = (p + q) / 2 - .5, b = (q - p) / 2 - .5, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j;
    let k = (open_(i, j) * (1 - f) + open_(i + 1, j) * f) * (1 - g) + (open_(i, j + 1) * (1 - f) + open_(i + 1, j + 1) * f) * g; if (k >= .999) continue;
    k = (k - .5) * 1.7 + .5 + (grain[(v % 128) * 208 + u % 208] - .5) * .5; const e = Math.max(0, Math.min(1, 1 - k)) * 3 + BAY[(v & 3) * 4 + (u & 3)] / 16 - .5, o = ((v - y0) * W + u - x0) * 4; D[o] = 118; D[o + 1] = 141; D[o + 2] = 168; D[o + 3] = [0, 92, 190, 255][Math.max(0, Math.min(3, Math.round(e)))];
  }
  fgx.putImageData(im, x0, y0);
}
/** เห็นเต็มตาเมื่อเคยไปถึง  ทางของเพื่อนในลุ่มน้ำมองทะลุหมอกได้ราง ๆ */
const goal = i => w && w.seen[i] ? 1 : land.hint && w ? land.hint(i) : 0, reveal = L => { for (const i of L) anim.push(i); };
function fogTick(dt) {
  if (!anim.length) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const [hx, hy] = wave || [0, 0];
  anim = anim.filter(i => { const x = i % N, y = i / N | 0; if (wave && Math.hypot(x - hx, y - hy) > wave[2]) return true; const top = goal(i); rv[i] = Math.min(top, rv[i] + dt * 2.6); const [px, py] = G.iso(x + .5, y + .5); a = Math.min(a, px); c = Math.max(c, px); b = Math.min(b, py); d = Math.max(d, py); return rv[i] < top; });
  if (c < a) return; const x0 = (a - 70) / 2 / FT | 0, y0 = (b - 36) / 2 / FT | 0, nx = FW / FT; for (let j = Math.max(0, y0); j <= Math.min(FH / FT - 1, (d + 36) / 2 / FT | 0); j++) for (let i = Math.max(0, x0); i <= Math.min(nx - 1, (c + 70) / 2 / FT | 0); i++) done[j * nx + i] = done[j * nx + i] ? 2 : 0;
}
const patch = (i, j) => { const n = j * (FW / FT) + i; paintFog(i * FT, j * FT, (i + 1) * FT, (j + 1) * FT); done[n] = 1; age[n] = t; };
function drawFog(c, ox, oy) {
  const Q = G.view, nx = FW / FT, late = []; for (let j = Math.max(0, oy / 2 / FT | 0); j <= Math.min(FH / FT - 1, (oy + Q.h) / 2 / FT | 0); j++) for (let i = Math.max(0, ox / 2 / FT | 0); i <= Math.min(nx - 1, (ox + Q.w) / 2 / FT | 0); i++) { const k = done[j * nx + i]; if (k === 1) continue; if (k === 2) { late.push([age[j * nx + i], i, j]); continue; } patch(i, j); }
  late.sort((a, b) => a[0] - b[0]).slice(0, 7).forEach(q => patch(q[1], q[2]));                // แผ่นที่รอนานสุดได้ทาก่อน ขอบหมอกจึงไม่ขาดเป็นสี่เหลี่ยม
  const W = (Q.w >> 1) + 2, H = (Q.h >> 1) + 2, x = ox >> 1, y = oy >> 1; if (cw.width !== W || cw.height !== H) { cw.width = W; cw.height = H; cwx.imageSmoothingEnabled = false; }
  cwx.globalCompositeOperation = 'source-over'; cwx.clearRect(0, 0, W, H); cwx.drawImage(fog, x, y, W, H, 0, 0, W, H); cwx.globalCompositeOperation = 'source-atop';
  const dx = G.reduced ? 0 : Math.floor(t * 5), mx = (((x + dx) % 256) + 256) % 256, my = ((y % 128) + 128) % 128; for (let j = -my; j < H; j += 128) for (let i = -mx; i < W; i += 256) cwx.drawImage(clouds, i, j); c.drawImage(cw, x * 2, y * 2, W * 2, H * 2);
}

/* ---------------------------------------------------------------- ตัวละคร */
const actor = (key, x, y, o) => Object.assign({ key, x, y, z: 0, dir: 1, anim: 'idle', f: 0, ph: Math.random() * 6, a: 1, flash: 0, ox: 0, oy: 0, to: null, v: 4.4 }, o), HERO = [[0, 0], [-.6, .2], [.2, -.6]], PACK = [[0, 0], [1.2, .5], [-.7, 1.1]];
const turn = (a, dx, dy) => { if (Math.hypot(dx, dy) > .02) a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); };
function go(a, dt) { if (!a.to) return false; const dx = a.to[0] - a.x, dy = a.to[1] - a.y, d = Math.hypot(dx, dy), k = a.v * dt; if (d <= k) { a.x = a.to[0]; a.y = a.to[1]; a.to = null; return false; } turn(a, dx, dy); a.x += dx / d * k; a.y += dy / d * k; return true; }
const walkable = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), c = Z.cell(X, Y), e = Z.ent(w, X, Y); return c !== 'x' && (!Z.wet(c) || Z.road(w, X, Y)) && !Z.isTree(e) && !Z.ROCK.includes(e) && !Z.solid(X, Y) && !(w.camp && w.camp[0] === X && w.camp[1] === Y); };
/** ฝูงที่ยังอยู่ให้มีตัวบนแผนที่ ฝูงที่ชนะไปแล้วเอาออก */
function herd() { if (land.herd) land.herd(packs); for (const [k, f] of Object.entries(Z.FOES)) { if (f.sea) continue; const on = Z.alive(w, k); if (!on) delete packs[k]; else if (!packs[k]) { const p = Z.posOf(w, k); packs[k] = f.foes.map((q, i) => { const o = f.spots ? f.spots[i] : f.foes.length > 1 ? PACK[i] : [0, 0], a = actor(q, p[0] + .5 + o[0], p[1] + .5 + o[1], { foe: k, v: 1.1, nap: rnd(1, 4) }); a.post = [a.x, a.y]; return a; }); } } }
function place(x, y) { heroes.forEach((h, i) => { h.x = x + .5 + HERO[i][0]; h.y = y + .5 + HERO[i][1]; h.to = null; h.anim = 'idle'; }); if (pet) { pet.x = x + 1.1; pet.y = y + 1.1; pet.to = null; } trail = []; if (land.riders) land.riders(heroes, pet); }
function crew() { heroes = out() ? w.team.ids.map(i => { const p = person(i); return actor(p.job + p.look, 0, 0, { id: i }); }) : []; pet = out() && w.team.pet ? actor(w.team.pet, 0, 0, { pet: 1 }) : null; if (out()) place(w.team.x, w.team.y); }

/** เรียกทุกครั้งที่ฉากหมู่บ้านเปลี่ยนเซฟ  ไปบ้านเพื่อน = ไม่มีโลกของเราบนจอ */
const reset = () => {
  if (bt) { document.body.dataset.mode = 'village'; G.audio.mood('home'); }      // ออกจากผืนนี้กลางศึก: ปุ่มของหมู่บ้านต้องกลับมาใช้ได้
  if (walk) walk.stop = true; $('#tags').innerHTML = ''; for (const k in mark) { mark[k].remove(); delete mark[k]; } point(null); packs = {}; fx = []; pv = null; walk = null; busy = false; bt = null; hold = null; wave = null; if (zKeep) { G.cam.z = zKeep; zKeep = null; } anim = []; follow = false; document.body.classList.remove('wild', 'clash');
};
/** ให้หมอกบนจอตรงกับที่เปิดไว้แล้วในสภาพโลก */
const fogSync = X.fogSync = () => { rv.fill(0); if (w) for (let i = 0; i < N * N; i++) rv[i] = goal(i); anim = []; done.fill(0); };
function show(k) { reset(); use(k); document.body.classList.toggle('far', k !== 'home'); document.body.dataset.land = k; w = own[k] || null; if (w) { crew(); herd(); } else { heroes = []; pet = null; } fogSync(); bar(); hud(); }
/** ออกไปได้ทีมเดียว  หน้ารุ่นเก่าที่ไม่รู้จักลุ่มน้ำอาจส่งทีมเข้าป่าซ้อน: ทีมที่อยู่ผืนอื่นกลับบ้าน */
const idle = (k, Z) => { if (lands[k] || !Z || !S[k]) return; const q = Z.open(S); if (q.team) { Z.home(q); Z.store(S, q); } };      // รุ่นที่ปิดผืนนั้นไว้: ทีมที่ค้างอยู่กลับบ้าน
const single = () => { const [a, ...T] = Object.keys(lands).filter(k => own[k].team); if (!T.length) return; const L = own[a].team.ids.map(i => S.p.find(p => p.id === i)), was = L.map(p => p.busy); for (const k of T) lands[k].Z.home(own[k]); L.forEach((p, i) => { p.busy = was[i] || { t: 'trip', left: 0 }; }); };
X.init = s => {
  view = 'home'; if (s.visit) { show('home'); w = null; packs = {}; heroes = []; pet = null; fogSync(); bar(); hud(); return; }
  if (s !== S || !own.home) { S = s; for (const k in lands) own[k] = lands[k].Z.open(s); single(); } show('home'); if (lands.basin) lands.basin.wake(); idle('basin', window.Basin); idle('lake', window.Lake);
};
/** สลับผืนที่อยู่บนจอ  ทีมที่ค้างอยู่อีกผืนหยุดรอ  กลับหมู่บ้านคือตั้งฉากหมู่บ้านใหม่ทั้งฉาก */
X.go = k => { if (view === k) return; if (V.place) { V.place = null; U.placeBar(); } U.close(); G.pan(); land.at = [G.cam.x, G.cam.y]; if (land !== lands.home) land.chunks = null; view = k; if (k === 'home') V.init(S, G.map()); else show(k); if (land.at) [G.cam.x, G.cam.y] = land.at; follow = wasFollow = false; G.fitZoom(); U.refresh(true); if (k === 'home' && G.told) setTimeout(G.told, 700); };
X.view = () => view; X.land = () => land; X.far = () => view !== 'home'; X.home = () => { if (view !== 'home') { X.go('home'); const [x, y] = G.iso(11.5, 13); G.cam.x = x; G.cam.y = y; G.clampCam(); } };
/** ทีมที่ออกไปแล้วอยู่ผืนไหน (มีได้ทีมเดียว) */
const away = () => { const k = abroad(); return k && k !== 'home' && k !== view ? k : null; }, abroad = X.abroad = () => S && Object.keys(own).find(k => own[k].team) || null;
X.flush = s => { if (s === S && own.home) for (const k in lands) lands[k].Z.store(S, own[k]); };
X.state = () => w; X.busy = () => busy; X.follow = () => { follow = true; cx = G.cam.x; cy = G.cam.y; }; X.out = out;
const save = () => G.save();

/* ---------------------------------------------------------------- ออกจากหมู่บ้านและกลับบ้าน */
let pick = null, take = true;
X.row = () => { const [a, b] = w ? Z.goal(w) : ['', '']; return `<div class="stage"><div class="th wildth"></div><div><h3>ป่าฝั่งใต้</h3><small>${out() ? 'ทีมกำลังอยู่ในป่า' : a + ' · ' + b}</small><div class="cost"><span>สถานที่ที่ค้นพบ ${w ? Object.keys(w.found).length : 0}/4</span></div></div><button class="btn go" data-wild${out() || !abroad() ? '' : ' disabled'}>${out() ? 'ไปที่ทีม' : 'พาทีมออกไป'}</button></div>` + (lands.basin ? lands.basin.row() : '') + (lands.lake ? lands.lake.row() : ''); };
X.key = k => { if (land.keyPress && !busy && !bt) land.keyPress(k); };
X.enter = k => { if (k === 'market') return lands.basin.market(); if (k && lands[k]) return lands[k].enter(); if (out()) { follow = true; return; } choose(); };
/** จัดทีมสามคน  dest = ผืนที่จะไป  เคยไปถึงลุ่มน้ำแล้วเลือกปลายทางได้ */
function choose(dest = 'home') {
  if (abroad()) return toast('มีทีมออกไปแล้ว พากลับมาก่อน'); const T = Object.keys(lands).filter(k => k === 'home' || own[k].cv && (k !== 'basin' || own[k].id)).map(k => [k, lands[k].name]), Z = lands[dest].Z;
  const mate = S.pet || S.pets[0] || null;
  const free = S.p.filter(p => !p.busy), W = { guard: 0, spear: 1, heal: 2, sling: 3, scout: 4 }; pick = (pick || []).filter(i => free.some(p => p.id === i));
  for (const p of [...free].sort((a, b) => !!a.work - !!b.work || W[a.job] - W[b.job] || b.lv[b.job] - a.lv[a.job])) if (pick.length < 3 && !pick.includes(p.id) && (!pick.some(i => person(i).job === p.job) || free.every(q => pick.includes(q.id) || pick.some(i => person(i).job === q.job)))) pick.push(p.id);
  const show = () => {
    const jobs = [...new Set(pick.map(i => person(i).job))], ok = pick.length === 3 && S.res.food >= Z.COST.go;
    U.modal(`<div class="dlg wood wide"><h2>พาใครออกไป${lands[dest].name}</h2>${T.length > 1 ? `<div class="tabs mid" role="tablist">${T.map(([k, n]) => `<button role="tab" aria-selected="${k === dest}" data-to="${k}">${n}</button>`).join('')}</div>` : ''}<p class="c">อาชีพที่ฝึกไว้คือความสามารถในป่า คนที่ออกไปจะไม่ได้ทำงานในหมู่บ้าน</p><div class="sc"><div class="crew">${free.map(p => `<button class="pp${pick.includes(p.id) ? ' on' : ''}" data-i="${p.id}" aria-pressed="${pick.includes(p.id)}">${pic(face(p))}<span><b>${p.name} <small>${R.JOBS[p.job].name} ระดับ ${p.lv[p.job]}</small></b><small>${Z.SKILL[p.job]}${p.work ? ' · <i>กำลังทำงานอยู่</i>' : ''}</small></span></button>`).join('')}</div>${free.length < 3 ? '<p class="c bad">คนว่างไม่ถึงสามคน รอคนกลับมาก่อน</p>' : ''}${mate ? `<button class="pp${take ? ' on' : ''}" id="w-pet" aria-pressed="${take}">${pic('f_' + S.pet)}<span><b>พา${R.PETS[mate].name}ไปด้วย</b><small>${R.PETS[mate].skill}</small></span></button>` : ''}</div><div class="act"><button class="btn sec" id="w-no">ยังก่อน</button><button class="btn go" id="w-go" ${ok ? '' : 'disabled'}>${pick.length < 3 ? 'เลือกอีก ' + (3 - pick.length) + ' คน' : pic('food') + 'ใช้ ' + Z.COST.go + ' ออกเดินทาง'}</button></div></div>`);
    for (const e of document.querySelectorAll('#modal [data-i]')) e.onclick = () => { const i = +e.dataset.i; play('click'); if (pick.includes(i)) pick = pick.filter(q => q !== i); else { if (pick.length > 2) pick.shift(); pick.push(i); } const y = $('#modal .sc').scrollTop; show(); $('#modal .sc').scrollTop = y; };
    for (const e of document.querySelectorAll('#modal [data-to]')) e.onclick = () => { play('click'); choose(e.dataset.to); };
    if ($('#w-pet')) $('#w-pet').onclick = () => { take = !take; play('click'); show(); }; $('#w-no').onclick = () => { play('click'); U.shut(); }; $('#w-go').onclick = () => { U.shut(); leave(dest); };
  }; show();
}
function leave(dest = 'home') {
  const q = own[dest], r = lands[dest].Z.depart(q, pick, take ? S.pet || S.pets[0] || null : null); if (!r.ok) { play('no'); return toast(r.why); } U.close(); if (dest !== 'home') return lands[dest].leave(); if (X.far()) X.go('home'); herd(); crew(); play('done'); follow = true; heroes.forEach((h, i) => { h.x = 13.5 + (i - 1) * .22; h.y = 17.4 - i * .7; h.v = 3; h.to = [13.5 + HERO[i][0], 23.5 + HERO[i][1]]; }); if (pet) { pet.x = 13.5; pet.y = 15.6; pet.v = 3; pet.to = [14.1, 22.9]; }
  U.refresh(true); hud(); save(); setTimeout(() => U.tipOnce('w-go', 'แตะพื้นที่มองเห็นตรงขอบหมอก แล้วกด “ไปกัน” ทีมจะปูทางไปให้'), 1400);
}
async function homeward() {
  if (!out() || busy) return; if (!Z.atGate(w)) { if (land.back) return land.back(); const p = Z.plan(w, ...Z.gateOf(w)); if (!p) return toast('หาทางกลับไม่เจอ'); return propose(...Z.gateOf(w), false, homeward, 'กลับบ้าน'); }
  busy = true; follow = true; const w0 = w, ids = [...w.team.ids]; if (land.walkOff) land.walkOff(heroes, pet); else { heroes.forEach((h, i) => { h.v = 3.2; h.to = [13.5 + HERO[i][0] * .3, 17.6 + i * .5]; }); if (pet) pet.to = [13.6, 18.8]; } await wait(1900); if (w !== w0) return; const L = Z.home(w); busy = false; heroes = []; pet = null; follow = false; if (X.far()) X.home(); V.returnTeam(ids); ids.forEach((i, n) => { const a = V.actors.get(i); if (a) { a.x = 13.5; a.y = 17.4 + n * .5; } });
  play('done'); toast(L.length ? L.map(p => p.name).join(' ') + 'บาดเจ็บ ขอพักก่อน' : 'ทีมกลับถึงหมู่บ้านแล้ว', 'gd'); U.refresh(true); hud(); save();
}

/* ---------------------------------------------------------------- เดินและปูทาง */
const WORK = { road: 0, ground: .13, water: .5, gorge: .85, tree: .7, rock: .9 };
const occupied = () => document.body.dataset.mode !== 'village' || !$('#modal').hidden || !!V.place;
/** คืนเฝ้ายาม ด่าน หรือหน้าต่างเปิดอยู่ ทีมในป่าหยุดรอ ศึกและการค้นพบจะได้ไม่แทรกกลางคัน  คืน false เมื่อเปลี่ยนหมู่บ้านไปแล้ว */
async function clear(w0) { while (w === w0 && occupied()) { for (const h of heroes) if (!h.to) h.anim = 'idle'; await new Promise(r => setTimeout(r, 120)); } return w === w0; }
async function travel(path, after, only) {
  if (busy) return; busy = true; pv = null; bar(); follow = true; const me = walk = { stop: false, only }, todo = [...path], w0 = w; let hit = null, seenFoe = null; const L = heroes[0];
  for (const [x, y] of path) {
    if (!await clear(w0)) return; if (me.stop) break; todo.shift(); const T = w.team, k = Z.kind(w, x, y), from = [T.x, T.y]; if (!k) { toast('ทางนี้ไปไม่ได้แล้ว'); break; }
    if (k !== 'road' && S.res.wood >= Z.price(w, k)) { turn(L, x - T.x, y - T.y); L.anim = 'work'; if (k !== 'ground') { play('hammer'); setTimeout(() => play('hammer'), 330); if (k === 'gorge') setTimeout(() => play('hammer'), 620); } await wait(WORK[k] * 1000); if (w !== w0) return; }
    const before = Object.keys(Z.FOES).filter(k => Z.spots(w, k)), q = Z.step(w, x, y); L.anim = 'idle'; if (!q.ok) { toast(q.why); play('no'); break; }
    if (q.fresh) { play(k === 'water' || k === 'gorge' ? 'hammer' : 'place'); dust(x + .5, y + .5, k === 'ground' ? 4 : 9); } if (q.got) float(x + .5, y + .5, '+' + q.got + ' ไม้', 'heal'); if (q.wood < -3) float(x + .5, y + .5, q.wood + ' ไม้', 'psn'); if (q.cut && Z.ROCK.includes(q.cut)) float(x + .5, y + .5, 'ทุบหินเปิดทาง', 'heal'); reveal(q.seen);
    const lay = land.pave && land.pave(x, y); if (lay && !lay.ok) { toast(lay.why); play('no'); } L.v = k !== 'road' ? 3.6 : lay && lay.n ? 4 : w.cart && w.cart[Z.id(x, y)] ? 8.6 : 6.4; L.to = [x + .5, y + .5]; trail.push(from); if (trail.length > 6) trail.shift(); const tail = (h, i) => { const p = trail[trail.length - i] || [T.x, T.y]; h.v = L.v * 1.08; h.to = [p[0] + .5 + (i - 1.5) * .5, p[1] + .5 - (i - 1.5) * .5]; }; heroes.forEach((h, i) => { if (i) tail(h, i); }); if (pet) { tail(pet, 3); pet.to[0] -= .75; pet.to[1] += .75; }
    roam(); hud(); while (L.to && !X.fast) { await wait(16); if (w !== w0) return; } if (X.fast) { for (const h of [...heroes, pet]) if (h && h.to) { [h.x, h.y] = h.to; h.to = null; } if (X.gap) await new Promise(r => setTimeout(r)); if (w !== w0) return; }
    if (q.item) found(q.item); if (q.foe) { hit = q; break; }
    const lurk = Object.keys(Z.FOES).find(k => !Z.FOES[k].roam && Z.spots(w, k) && !before.includes(k) && todo.some(p => Z.dist(p, Z.posOf(w, k)) <= Z.rOf(k))); if (lurk) { play('warn'); toast('เจอ' + Z.FOES[lurk].name + 'ขวางทาง ' + ODDS[Z.odds(w, lurk)][0]); U.tipOnce('w-lurk', 'ทีมหยุดก่อนเข้าเขตของมัน แตะที่หมายเดิมอีกครั้งถ้าจะไปต่อ หรือแตะที่อื่นเพื่ออ้อม'); break; }
    seenFoe = Object.keys(Z.FOES).find(k => Z.FOES[k].roam && Z.spots(w, k) && !before.includes(k)); if (seenFoe && !me.on) { const f = Z.FOES[seenFoe]; play('warn'); const o = Z.odds(w, seenFoe); toast('เจอ' + f.name + ' ' + ODDS[o][0]); U.tipOnce('w-roam', 'ทุกก้าวของทีม สัตว์ก็ขยับ ปูทางใหม่ช้ากว่าเดินบนถนน ถอยขึ้นถนนจะหนีทัน'); if (o < 2) { save(); break; } }
  }
  if (!await clear(w0)) return; walk = null; busy = false; hud(); save(); if (land.arrive) land.arrive(); if (hit) return battle(hit.foe, hit.jump); const k = Object.keys(Z.SITES).find(k => Z.canFind(w, k)); if (k && !(after && after !== discover)) return discover(k); const e = path.at(-1); if (after && (!e || w.team && w.team.x === e[0] && w.team.y === e[1])) after();
}
/** สัตว์ที่เดินหากินขยับตามกติกา ตัวบนจอเดินตามไป */
function roam() { herd(); for (const k in w.roam) if (packs[k] && !bt) packs[k].forEach((a, i) => { const p = Z.posOf(w, k), o = packs[k].length > 1 ? PACK[i] : [0, 0], q = [p[0] + .5 + o[0], p[1] + .5 + o[1]]; a.post = walkable(...q) ? q : [p[0] + .5, p[1] + .5]; const d = Math.hypot(a.post[0] - a.x, a.post[1] - a.y); if (d > .3) { a.v = Math.max(2.4, d * 2.6); a.to = [...a.post]; a.nap = rnd(1.5, 4); } }); }
const gains = g => Object.entries(g).map(([k, n]) => R.RES[k] + ' +' + n).join('  '), flyTo = (g, x, y) => { const p = G.worldToScreen(...G.iso(x + .5, y + .5, X.z(x, y) + .8)); Object.entries(g).forEach(([k, n], i) => U.fly(k, n, p[0] + i * 34 - 20, p[1] - i * 10)); };
function found(q) { play(q.k === 'chest' ? 'win' : 'collect'); toast(({ logs: 'เจอกองไม้', berry: 'เจอพุ่มผลไม้', chest: 'เปิดหีบ' })[q.k] + '  ' + gains(q.g) + (q.charm ? '  และยันต์เปิดเกราะ ผู้เฝ้าศาลาจะเริ่มศึกโดย HP หายไป 18%' : ''), 'gd'); flyTo(q.g, ...q.at); motes(q.at[0] + .5, q.at[1] + .5); U.refresh(true); hud(); }
function chop(x, y) { const L = heroes[0]; if (busy) return; busy = true; turn(L, x - w.team.x, y - w.team.y); L.anim = 'work'; play('hammer'); setTimeout(() => play('hammer'), 340); wait(720).then(() => { L.anim = 'idle'; busy = false; const n = Z.chop(w, x, y); if (n < 0) toast('คลังไม้เต็มแล้ว'); else if (n) { dust(x + .5, y + .5, 9); float(x + .5, y + .5, '+' + n + ' ไม้', 'heal'); play('collect'); } hud(); save(); }); }

/* ---------------------------------------------------------------- แตะแผนที่ */
const ODDS = [['เสี่ยงมาก', 'bad'], ['สูสี', 'mid'], ['น่าจะชนะ', 'good']];
function propose(x, y, near, after, name) {
  if (land.propose) return land.propose(x, y, near, after, name);
  let p = !near && land.way && land.way(x, y) || Z.plan(w, x, y, near); if (!p && !Z.seen(w, x, y) && (p = Z.toward(w, x, y))) { x = p.x; y = p.y; after = null; name = name ? 'มุ่งไปทาง' + name.replace(/^(บุก|ไปที่)/, '') : 'มุ่งหน้าเข้าหมอก'; }
  if (!p) { play('no'); toast(Z.seen(w, x, y) ? (Z.kind(w, x, y) || near ? 'ไปถึงตรงนั้นไม่ได้ ลองเปิดหมอกรอบ ๆ ก่อน' : Z.ROCK.includes(Z.ent(w, x, y)) ? 'หินขวางอยู่ ต้องพาผู้พิทักษ์มาทุบ' : 'ตรงนั้นเดินไม่ได้') : 'ยังอยู่ในหมอก เดินเข้าไปใกล้ก่อน'); return; }
  if (!p.path.length) { if (after) after(); return; } if (name && pv && !pv.camp && !pv.foe && pv.name === name && pv.x === x && pv.y === y) return confirm();      // แตะของชิ้นเดิมซ้ำคือตกลง
  play('click'); const stone = land.stones ? land.stones(p.path, p.only) : 0; if (!p.fresh && !p.foe && !stone) return travel(p.path, after, p.only); pv = { ...p, x, y, after, name, stone }; if (p.foe) pv.odds = Z.odds(w, p.foe); bar();
}
function bar() {
  const B = $('#placebar'); if (!pv) { if (!V.place) B.hidden = true; document.body.classList.remove('plan'); return; } B.hidden = false; document.body.classList.add('plan'); if (land.bar) return land.bar(B); let h;
  if (pv.camp) { const q = pv.site, row = (on, a, b) => `<li class="${on ? 'on' : ''}">${a}<small>${b}</small></li>`; h = `<div class="d"><div class="big">${w.camp ? 'ย้ายแคมป์มาตรงนี้' : 'ตั้งแคมป์ตรงนี้'}</div><ul class="site">${row(q.water, 'ติดน้ำ', 'พักหายดีฟรี ไม่ใช้อาหาร')}${row(q.hill, 'บนเนิน', 'หมอกเปิดกว้างมาก')}${row(q.forest, 'ชิดป่า', 'ตัดไม้ได้เพิ่มต้นละ 2')}${row(q.foe, 'ใกล้ศัตรู', 'ศึกแถวนี้เริ่มพร้อมเกราะ')}</ul></div>`; }
  else { const f = pv.foe && Z.FOES[pv.foe]; h = `<div class="d"><div class="big">${pv.name || (pv.stone ? 'ปูถนนเกวียน ' + pv.stone / Z.cartCost(w) + ' ช่อง' : pv.gorge ? 'สร้างสะพานข้ามเหว' : pv.fresh ? 'ปูทาง ' + pv.fresh + ' ช่อง' : 'เดินตามทางเดิม')}${pv.wood ? `<span class="${pv.stop >= 0 ? 'bad' : ''}">${pic('wood')}${pv.wood}</span>` : ''}${pv.stone ? `<span class="${pv.stone > S.res.stone ? 'bad' : ''}">${pic('stone')}${pv.stone}</span>` : ''}${f ? `<span class="odds ${ODDS[pv.odds][1]}">${ODDS[pv.odds][0]}</span>` : ''}</div><small>${[pv.gorge && 'เหวกว้าง ' + pv.gorge + ' ช่อง ช่องละ ' + Z.COST.gorge, pv.water && 'มีสะพาน ' + pv.water + ' ช่อง', pv.stone > S.res.stone && '<b class="bad">หินพอแค่ ' + Math.floor(S.res.stone / Z.cartCost(w)) + ' ช่อง</b>', pv.get && 'ตัดไม้ระหว่างทางได้ ' + pv.get, pv.stop >= 0 && '<b class="bad">ไม้พอแค่ ' + pv.stop + ' ช่องแรก</b>', f && (pv.name && pv.name.startsWith('บุก') ? f.text : `<b class="bad">ผ่านเขต${f.name}</b>`)].filter(Boolean).join(' · ') || (pv.name === 'กลับบ้าน' ? 'กดไปกันเพื่อออกเดินทาง' : 'แตะที่เดิมอีกครั้งเพื่อไปทันที')}</small></div>`; }
  B.innerHTML = `<div class="row">${h}<button class="btn sec" id="g-no">${pv.camp ? 'ดูที่อื่นก่อน' : 'ยกเลิก'}</button><button class="btn go" id="g-ok">${pv.camp ? pic('wood') + Z.COST.camp + ' ตั้งแคมป์' : 'ไปกัน'}</button></div>`; $('#g-no').onclick = () => { pv = null; bar(); play('click'); }; $('#g-ok').onclick = confirm;
}
function confirm() { const p = pv; if (!p || busy) return; play('click'); if (p.go) return p.go(); if (p.camp) { const q = Z.camp(w); pv = null; bar(); if (!q.ok) return toast(q.why); play('done'); dust(q.at[0] + .5, q.at[1] + .5, 16); reveal(q.seen); hud(); save(); toast('แคมป์พร้อมแล้ว แพ้เมื่อไรจะกลับมาตั้งหลักที่นี่', 'gd'); return; } travel(p.path, p.after, p.only); }
const box = (px, py, x, y, W, h, z = 0) => { const [a, b] = G.iso(x, y, z); return Math.abs(px - a) < W && py < b + 8 && py > b - h; };
function tapFoe(k) {
  const f = Z.FOES[k]; if (Z.reach(w, k)) { const o = Z.odds(w, k); return ask('เปิดศึกจากที่สูง', `${f.name}จะวิ่งขึ้นมาหา และเริ่มศึกโดย HP หายไป 18%  ถ้าปล่อยให้สู้เอง: ${ODDS[o][0]}`, 'เปิดศึก', () => battle(k)); } propose(...Z.posOf(w, k), !!land.propose, null, 'บุก' + f.name);
}
/** แตะนอกหมู่บ้าน  คืน true เมื่อที่นี่จัดการแล้ว */
X.tap = (px, py) => {
  if (!w) return false; let [a, b] = G.tileAt(px, py, 1); if (Z.cell(a | 0, b | 0) !== 'h') [a, b] = G.tileAt(px, py); let x = Math.floor(a), y = Math.floor(b); const here = land === lands.home; if (here && south(a, b) < 1 && !(x === 13 && y > 20)) return false; if (U.isOpen()) { U.close(); U.refresh(); return true; }
  if (land.tap && !walk && !busy && land.tap(px, py, x, y)) return true;
  if (!out()) { if (!here) return true; play('click'); if (abroad()) toast('ทีมอยู่ใน' + lands[abroad()].name); else if (Z.seen(w, x, y) || south(a, b) < 6) choose(); else toast('อยู่ในหมอก จัดทีมออกไปสำรวจก่อน'); return true; } if (walk) { walk.stop = true; return true; } if (busy) return true; follow = true;
  for (const [k, L] of Object.entries(packs)) if (Z.spots(w, k)) for (const q of L) if (box(px, py, q.x, q.y, q.key === 'golem' ? 34 : q.key === 'tiger' ? 30 : 18, q.key === 'golem' ? 78 : 50)) return tapFoe(k), true;
  for (const [k, q] of Object.entries(Z.SITES)) if (Z.seen(w, ...q.at) && box(px, py, q.at[0] + .5, q.at[1] + .5, 56, 116)) return visit(k), true;
  if (w.camp && box(px, py, w.camp[0] + .5, w.camp[1] + .5, 34, 50, X.z(w.camp[0] + .5, w.camp[1] + .5))) return toCamp(), true; if (pv && !pv.camp && pv.x === x && pv.y === y) return confirm(), true;
  if (!(Z.seen(w, x, y) && Z.road(w, x, y))) { let best = null; for (const [i, k] of Z.ENT) { if (w.gone[i] || k.startsWith('bush')) continue; const [u, v] = Z.xy(i); if (Math.abs(u - x) < 5 && Math.abs(v - y) < 5 && Z.seen(w, u, v) && box(px, py, u + .5, v + .5, 15, Z.ROCK.includes(k) ? 24 : 58) && (!best || u + v > best[0] + best[1])) best = [u, v, k]; } if (best) [x, y] = best; }
  if (Z.seen(w, x, y) && Z.isTree(Z.ent(w, x, y))) { if (pv && pv.x === x && pv.y === y) return confirm(), true; if (Math.abs(w.team.x - x) + Math.abs(w.team.y - y) === 1) return chop(x, y), true; return propose(x, y, true, () => chop(x, y), 'ไปตัดต้นไม้'), true; }
  if (here && x === 13 && y > 20 && y < 24) return homeward(), true; if (x === w.team.x && y === w.team.y) { pv = null; bar(); return true; } propose(x, y); return true;
};
function visit(k) {
  const q = Z.SITES[k]; if (Z.canFind(w, k)) return discover(k); if (q.work) return land.visit(k); if (w.found[k] && land.via && land.via[k]) return land.via[k](); if (w.found[k] && !q.bed) return toast(q.name + ' ' + q.text); if (w.found[k] && Z.bed(w) === 'shrine') return rest(); if (q.guard && Z.alive(w, q.guard) && Z.spots(w, q.guard)) return tapFoe(q.guard); if (land.propose && !w.found[k]) return propose(...q.at, true, null, 'ไป' + q.name);
  let best = null; const r = q.r + 1; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && Z.seen(w, q.at[0] + a, q.at[1] + b) && Z.kind(w, q.at[0] + a, q.at[1] + b) && 'hr.'.includes(Z.cell(q.at[0] + a, q.at[1] + b))) { const d = Z.dist([q.at[0] + a, q.at[1] + b], [w.team.x, w.team.y]) - (a + b) * .4; if (!best || d < best[2]) best = [q.at[0] + a, q.at[1] + b, d]; }
  if (best && Z.plan(w, best[0], best[1])) return propose(best[0], best[1], false, w.found[k] ? () => Z.tired(w) && rest() : () => Z.canFind(w, k) && discover(k), 'ไปที่' + q.name); toast('ต้องหาทางเข้าไปใกล้กว่านี้');
}
const toCamp = () => Z.atCamp(w) ? rest() : propose(w.camp[0], w.camp[1], true, () => { if (Z.tired(w)) rest(); });
async function rest() { if (busy) return; const q = Z.rest(w); if (!q.ok) return toast(q.why); busy = true; $('#fade').classList.add('on'); await wait(700); $('#fade').classList.remove('on'); busy = false; play('heal'); heroes.forEach(h => motes(h.x, h.y)); toast(q.at === 'shrine' ? 'พักใต้แสงศาลา ทุกคนหายดี' : q.food ? 'พักหายดี ใช้อาหาร ' + q.food : 'จับปลากินริมน้ำ หายดีโดยไม่ใช้อาหาร', 'gd'); hud(); save(); }
/** เปิดสถานที่: หมอกถอยเป็นวงจากตรงนั้น แล้วบอกว่าได้อะไร */
async function discover(k) {
  const o = Z.find(w, k); if (!o) return; busy = true; pv = null; bar(); play('win'); shake = 5; const [x, y] = o.at; for (let i = 0; i < 5; i++) motes(x + .5 + rnd(-1, 1), y + .5 + rnd(-1, 1)); if (o.seen.length) { wave = [x, y, 0]; reveal(o.seen); } hud(); U.refresh(true); save(); const w0 = w; await wait(o.seen.length ? 3000 : 900); if (!await clear(w0)) return; busy = false; const n = Object.keys(w.found).length, all = Object.values(Z.SITES).filter(q => !q.work).length;
  card(`<h2>${o.name}</h2><p class="c">${o.text}</p><div class="loot">${Object.entries(o.gain).map(([r, v]) => `<span>${pic(r)}+${v}<small>${R.RES[r]}</small></span>`).join('')}</div>${all < 2 ? '' : `<p class="c">${n < all ? 'ค้นพบแล้ว ' + n + ' จาก ' + all + ' แห่ง' : 'ค้นพบครบทั้ง ' + all + ' แห่งแล้ว'}</p>`}`, [['ไปต่อ', () => { wave = null; }, 'go'], ...(land.next && land.next[k] ? [land.next[k]] : [])]);
}
function card(h, B) { U.modal(`<div class="dlg wood">${h}<div class="act"></div></div>`); B.forEach(([txt, f, c]) => { const e = el('button', 'btn ' + (c || 'sec'), txt); e.onclick = () => { play('click'); U.shut(); if (f) f(); }; $('#modal .act').append(e); }); $('#modal .act .btn').focus({ preventScroll: true }); }
const ask = (a, b, ok, f) => card(`<h2>${a}</h2><p class="c">${b}</p>`, [[ok, f, 'go'], ['ยังก่อน']]);

/* ---------------------------------------------------------------- สู้บนแผนที่ */
const HP = { golem: 74, tiger: 50, toad: 30, shroom: 34, monkey: 42, bat: 52, heron: 66 }, SIGN = { hit: 'rush', snipe: 'eye', poison: 'poison', wind: 'time', heavy: 'hammer', slam: 'hammer', open: 'hp', guard: 'guard', bite: 'hp', pack: 'sack', flee: 'rush' };
let cast = null; const unit = q => cast.get(q), big_ = a => a.key === 'golem' ? 1.15 : a.key === 'tiger' ? 1 : .72;
/** ของตั้งอยู่ในรัง ตัวละครไม่ยืนทับ */
const lair = k => { const [x, y] = Z.FOES[k].at; return Z.FOES[k].lair ? [[x + 1.6, y + 2, 1.2]] : k === 'monkey' ? [[x + 2, y + 2.2, 1.2]] : k === 'bandit' ? [[x - .8, y + 2.6, 1.7], [x + 3, y - .4, 1.2]] : []; };
function slots(k) {
  if (bt.sea) return land.slots(k, unit, pet);
  const L = heroes[0], F = packs[k], high = bt.F.edge.high, f = Z.posOf(w, k), used = []; let dx = f[0] + .5 - L.x, dy = f[1] + .5 - L.y, d = Math.hypot(dx, dy); if (d < .6) { dx = 1; dy = 1; d = 1.41; } const ux = dx / d, uy = dy / d, mid = high ? [L.x + ux * .9, L.y + uy * .9] : [L.x + ux * Math.min(d * .5, 2), L.y + uy * Math.min(d * .5, 2)];
  { const flat = X.z(...mid), score = (x, y) => { let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (walkable(x + i, y + j) && Math.abs(X.z(x + i, y + j) - flat) < .5 && !lair(k).some(q => Math.hypot(q[0] - x - i, q[1] - y - j) < q[2])) n++; return n; }; let b = null; if (!high) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = mid[0] + i, y = mid[1] + j; if (!walkable(x, y) || !Z.seen(w, x | 0, y | 0)) continue; const v = score(x, y) - Math.hypot(i, j) * 1.6; if (!b || v > b[2]) b = [x, y, v]; } if (b) { mid[0] = b[0]; mid[1] = b[1]; } used.push(...lair(k)); }
  const spot = (a, b, z) => { let best = null; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = mid[0] + i * .5, y = mid[1] + j * .5; if (!walkable(x, y) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < Math.max(z || 1.3, q[2] || 0))) continue; const v = Math.hypot(x - a, y - b) + Math.abs(X.z(x, y) - (high ? 1 : X.z(L.x, L.y))) * 1.6; if (!best || v < best[2]) best = [x, y, v]; } const q = best || [a, b]; used.push([q[0], q[1]]); return [q[0], q[1]]; };
  const at = (a, b) => [mid[0] + ux * a - uy * b, mid[1] + uy * a + ux * b], boss = F.some(a => a.key === 'golem' || a.key === 'tiger');
  R.alive(bt.F.b, 0).forEach((u, i) => { unit(u.id).slot = spot(...at([-1.2, -2.4, -2.4][i], [0, 1.7, -1.7][i])); }); R.alive(bt.F.b, 1).forEach((u, i) => { unit(u.id).slot = spot(...at(boss ? [1.5, 1.7][i] : [1.2, 2.2, 2.2][i], boss ? [-.3, 2][i] : [0, 1.7, -1.7][i]), u.boss ? 1.2 : 0); }); if (pet) pet.slot = spot(...at(-2.9, 0)); return mid;
}
async function battle(k, jump) {
  if (bt || !out()) return; busy = true; pv = null; bar(); U.close(); U.shut(); herd(); if (!packs[k]) { busy = false; return; } follow = true; G.pan(); $('#toasts').innerHTML = ''; zKeep = zKeep || G.cam.z; document.body.dataset.mode = 'battle'; document.body.classList.add('clash', 'wild'); G.audio.mood('battle'); play('warn'); const F = Z.fight(w, k), Us = new Map(); bt = { F, U: Us, cmd: {}, pin: null, auto: false, pause: false, left: 0, len: 1, quit: false, moving: true, sea: !!Z.FOES[k].sea && !!w.on }; const me = bt; cast = Us; if (bt.sea) land.rise([...heroes, ...packs[k], ...(pet ? [pet] : [])]);
  $('#tags').innerHTML = ''; for (const u of F.b.u) { const a = u.side ? packs[k][+u.id.slice(1)] : heroes.find(h => h.id === u.pid); a.u = u; a.to = null; a.dead = false; a.a = 1; a.hpv = u.hp; a.shv = u.sh; a.tag = el('div', 'tag' + (u.side ? ' foe' : '') + (u.boss ? ' boss' : ''), '<b></b><i class="bar"><s></s><em></em></i><span class="stt"></span>'); $('#tags').append(a.tag); Us.set(u.id, a); }
  const mid = slots(k); reveal(Z.look(w, mid[0] | 0, mid[1] | 0)); hold = G.iso(...mid, X.z(...mid)); zoomTo(true); $('#bt-name').textContent = Z.FOES[k].name; banner(bt.sea ? 'เรือโจรเข้าเทียบ' : jump ? 'ถูกดักซุ่ม' : F.edge.high ? 'เปิดศึกจากที่สูง' : 'ปะทะ'); let far = 0; for (const a of [...Us.values(), ...(pet ? [pet] : [])]) { a.to = a.slot; const d = Math.hypot(a.x - a.slot[0], a.y - a.slot[1]); a.v = Math.max(bt.sea ? 2.4 : 4.6, d / 1.1); far = Math.max(far, d / a.v); } orders();
  await wait(Math.max(850, far * 1000 + 120)); if (bt !== me) return; for (const a of Us.values()) { a.to = null; if (X.fast) [a.x, a.y] = a.slot; } if (bt.sea) land.moor(); const e = F.edge, tell = [e.high && 'ยิงจากที่สูง HP ศัตรู −18%', e.charm && 'ยันต์เปิดเกราะ HP ศัตรู −18%', e.hurt && 'สลิงยิงก่อนประชิด HP ศัตรู −18%', e.camp && 'ใกล้' + (land.rest || 'แคมป์') + ' ทีมได้เกราะเริ่มศึก'].filter(Boolean); if (tell.length) { toast(tell.join(' · '), 'gd'); for (const a of Us.values()) if (a.u.side && (e.high || e.charm || e.hurt)) sparks(a, 8); }
  facing(); bt.moving = false; const b = F.b; U.tipOnce('w-fight', 'ทีมตีเองเป็นจังหวะ อ่านป้ายเหนือหัวศัตรู แล้วสั่งก่อนแถบเวลาหมด');
  while (!b.over && !bt.quit) {
    const it = R.alive(b, 1).map(u => u.intent), big = it.includes('slam') || it.includes('heavy'); if (big) { play('warn'); if (U.tipOnce('w-big', 'ศัตรูจะทุบหนัก กด “ตั้งรับ” ก่อนแถบหมด')) bt.pause = !X.fast; }
    if (bt.auto) { const c = R.auto(b); bt.cmd = c.plan === 'skill' ? { who: c.who } : { plan: c.plan }; bt.cmd.pet = c.pet; bt.pin = c.pin; } orders(); await countdown(bt.auto ? 700 : big ? 2600 : 1900); if (bt !== me) return; if (bt.quit) break;
    const c = bt.cmd; bt.cmd = {}; bt.acting = true; const st = Z.beat(b, { ...c, pin: bt.pin }); if (c.plan) banner(R.PLANS[c.plan].name); orders(); await act(st); if (bt !== me) return; bt.acting = false; if (!R.alive(b, 1).some(u => u.id === bt.pin)) bt.pin = null; for (const a of Us.values()) { a.hpv = a.u.hp; a.shv = a.u.sh; if (a.u.hp > 0 && a.anim !== 'idle') a.anim = 'idle'; } facing();
  }
  await wait(500); if (bt === me) await over(bt.quit ? 'flee' : b.over === 'win' || b.over === 'fled' ? 'win' : 'lose');
}
const countdown = ms => new Promise(r => { if (X.fast) return r(); bt.left = bt.len = ms; let p = performance.now(); const k = () => { const n = performance.now(); if (!bt) return r(); if (!bt.pause && !document.hidden) bt.left -= Math.min(100, n - p); p = n; $('#beat s').style.width = Math.max(0, bt.left / bt.len * 100) + '%'; bt.left <= 0 || bt.quit ? r() : requestAnimationFrame(k); }; k(); });
function facing() { const A = [...bt.U.values()].filter(a => a.u.hp > 0); for (const a of A) { let n = null; for (const q of A) if (q.u.side !== a.u.side) { const d = Math.hypot(q.x - a.x, q.y - a.y); if (!n || d < n[1]) n = [q, d]; } if (n) turn(a, n[0].x - a.x, n[0].y - a.y); } }
const tween = (ms, f) => new Promise(r => { if (X.fast) { f(1); return r(); } const t0 = performance.now(), k = () => { const q = Math.min(1, (performance.now() - t0) / ms); f(q); q < 1 ? requestAnimationFrame(k) : r(); }; k(); });
/** ทุกคนออกท่าซ้อนกัน ไม่รอคิวทีละคน */
async function act(L) { const J = []; for (const q of L) { J.push(one(q)); await wait(q.t === 'act' ? (q.sk === 'slam' || q.sk === 'heavy' ? 480 : 270) : 200); } await Promise.all(J); await wait(120); }
async function frames(a, z0, z1, ms) { for (let f = z0; f <= z1; f++) { a.anim = 'attack'; a.f = f; await wait(ms); } }
async function one(q) {
  if (q.t === 'plan') { play('guard'); for (const g of q.tg) unit(g.id).shv = g.sh; return; }
  if (q.t === 'pet') { play('guard'); if (pet) { say(pet, R.PETS[w.team.pet].name, 'skill'); motes(pet.x, pet.y); } for (const g of q.tg) { const a = unit(g.id); if (g.heal != null) { a.hpv = g.hp; num(a, '+' + g.heal, 'heal'); motes(a.x, a.y); } else if (g.d) hurt(g, true); else a.shv = g.sh; } return; }
  if (q.t === 'psn') { for (const g of q.tg) { const a = unit(g.id); a.hpv = g.hp; num(a, g.d, 'psn'); if (g.ko) fall(a); } return; }
  if (q.t !== 'act') return; const a = unit(q.id), u = a.u, tg = q.tg.map(g => unit(g.id)); if (a.dead) return;
  if (!u.side && q.sk) { say(a, R.JOBS[u.job].skill.name, 'skill'); play('guard'); await wait(180); } if (q.self) a.shv = q.self.sh;
  if (u.side && ['wind', 'open', 'guard', 'pack'].includes(q.sk)) { say(a, R.INTENT[q.sk][0], q.sk === 'open' ? 'good' : 'bad'); play(q.sk === 'wind' ? 'warn' : 'guard'); return; }
  if (q.heal) { const o = tg[0], g = q.tg[0]; turn(a, o.x - a.x, o.y - a.y); await frames(a, 0, 3, 60); o.hpv = g.hp; motes(o.x, o.y); num(o, '+' + g.heal, 'heal'); play('heal'); await frames(a, 4, 5, 60); if (!a.dead) a.anim = 'idle'; return; } if (!tg.length) return;
  const all = q.sk === 'slam', big = all || q.sk === 'heavy' || q.sk === 'pierce', o = tg[0], far = u.ranged || ((u.key === 'golem' || u.key === 'civet') && q.sk === 'snipe'); if (u.side && (big || q.sk === 'bite' || u.key === 'tiger' && q.sk === 'snipe')) say(a, u.key === 'tiger' && q.sk === 'snipe' ? 'กระโจนใส่แนวหลัง' : R.INTENT[q.sk][0], 'bad'); turn(a, o.x - a.x, o.y - a.y);
  if (far) { await frames(a, 0, 2, big ? 85 : 60); a.f = 3; const p = shot(a, o, u.job === 'spear' ? 'spear' : u.key === 'shroom' ? 'spore' : u.job === 'heal' || u.key === 'golem' ? 'orb' : 'rock'); await wait(50); a.f = 4; await p; hurt(q.tg[0], big); a.f = 5; await wait(90); }
  else if (all) { await tween(300, z => { a.anim = 'attack'; a.f = 2; a.oy = -Math.sin(z * 3.14) * 30; }); a.oy = 0; a.f = 4; shake = 9; play('big'); dust(a.x, a.y, 24); for (const g of q.tg) hurt(g, true); await wait(260); }
  else {
    const x0 = a.x, y0 = a.y, d = Math.hypot(o.x - x0, o.y - y0) || 1, r = Math.max(0, d - Math.max(big_(a), big_(o))) / d, x1 = x0 + (o.x - x0) * r, y1 = y0 + (o.y - y0) * r, hop = bt.sea ? 24 : u.key === 'tiger' ? 26 : 0; a.run = true; await tween(Math.min(340, 90 + d * 90), z => { a.x = G.lerp(x0, x1, z); a.y = G.lerp(y0, y1, z); a.oy = -Math.sin(z * 3.14) * hop; }); a.oy = 0; a.run = false; if (a.dead) return;
    a.anim = 'attack'; a.f = 1; await wait(big ? 170 : 60); a.f = 3; await wait(50); a.f = 4; slash(a, o, big); if (big) dust(o.x, o.y, 9); hurt(q.tg[0], big); if (q.drain) { a.hpv = q.drain.hp; num(a, '+' + q.drain.heal, 'heal'); } await wait(130); a.f = 5; await wait(60); if (a.dead) return;
    const s1 = [G.lerp(a.slot[0], x1, .35), G.lerp(a.slot[1], y1, .35)], ok = !bt.sea && walkable(...s1), [x2, y2] = ok ? s1 : a.slot; a.anim = 'idle'; await tween(180, z => { a.x = G.lerp(x1, x2, z); a.y = G.lerp(y1, y2, z); if (bt && bt.sea) a.oy = -Math.sin(z * 3.14) * 20; }); a.oy = 0;
  }
  if (!a.dead) a.anim = 'idle';
}
function hurt(g, big) {
  const a = unit(g.id); a.hpv = g.hp; a.shv = g.sh || 0; play(big ? 'big' : 'hit'); a.flash = .09; sparks(a, big ? 14 : 8); num(a, (g.g >= g.d ? 'กัน ' : '') + g.d, (a.u.side ? '' : 'me') + (g.g >= g.d ? ' blk' : '')); if (g.half === 1) say(a, R.TRAIT[g.tr][0], 'bad'); else if (g.half === -1) say(a, 'แก้ทางได้แล้ว', 'good'); if (g.mark) say(a, 'ถูกทำเครื่องหมาย', 'good'); if (g.psn) say(a, 'ติดพิษ', 'bad'); shake = Math.max(shake, big ? 6 : 2);
  if (g.ko) return fall(a); if (a.anim === 'idle') { a.anim = 'hurt'; a.f = 0; setTimeout(() => { if (a.anim === 'hurt') a.anim = 'idle'; }, 190); }
}
function fall(a) { a.dead = true; a.anim = 'ko'; a.f = 0; a.hpv = 0; play('big'); if (a.u.side) tween(700, z => { a.a = 1 - Math.max(0, z - .4) / .6; }); }
async function shot(a, o, k) { const p = { k, t: 0, d: 9, a: [a.x, a.y, a.key === 'golem' ? 40 : 22], b: [o.x, o.y, o.key === 'golem' ? 38 : 20], q: 0 }; fx.push(p); play('throw'); await tween(170 + Math.hypot(a.x - o.x, a.y - o.y) * 26, z => { p.q = z; }); p.d = 0; }
const TIP = { golem: 'ตั้งรับตอนมันจะทุบทั้งทีม เร่งบุกตอนเกราะเปิด และลองเปิดศึกจากเนินข้าง ๆ', monkey: 'ตั้งรับตอนลิงจะทุบหนัก แตะเห็ดพิษเพื่อเล็งก่อน หรืออ้อมไปข้ามลำธารตรงอื่น', tiger: 'เสือกระโจนใส่คนหลังสุด สลับคนอึดไปไว้หลัง หรือถอยขึ้นถนนก่อนมันถึงตัว', bandit: 'คางคกตั้งเกราะบังให้ ลองเล็งโจรก่อน หรือพาทีมที่ฝึกสูงกว่านี้มา', bat: 'ค้างคาวกัดคนที่เจ็บที่สุดแล้วฟื้นตัว รักษาทีมให้เต็มและตั้งแคมป์ใกล้ ๆ ก่อนเข้าไป', prowl: 'ลองฝึกชาวบ้านเป็นนักรบที่ลานฝึกก่อน' };
const lostTxt = (L, j) => Object.entries(L).map(([r, n]) => (r === 'crate' ? 'ลัง' : R.RES[r]) + ' ' + n).join(j);
async function over(res) {
  const { F, sea } = bt, k = F.k, foe = Z.FOES[k], L0 = land, ids = [...w.team.ids], o = Z.settle(w, F, res); play(res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'throw'); if (res === 'win') banner('ผ่านแล้ว'); await wait(700); $('#tags').innerHTML = ''; if (res === 'win') { if (sea) land.sink(k); delete packs[k]; }
  if (res !== 'win') { delete packs[k]; $('#fade').classList.add('on'); await wait(420); if (land.refit) land.refit(); if (out()) place(w.team.x, w.team.y); else { heroes = []; pet = null; follow = false; } }
  for (const h of heroes) { h.u = null; h.dead = false; h.anim = 'idle'; h.a = 1; h.ox = h.oy = 0; h.to = null; } bt = null; hold = null; busy = false; document.body.dataset.mode = 'village'; document.body.classList.remove('clash'); herd(); G.audio.mood('home'); zoomTo(false); if (out()) follow = true; else { X.home(); V.returnTeam(ids); const [x, y] = G.iso(12, 15); G.cam.x = x; G.cam.y = y; G.clampCam(); } $('#fade').classList.remove('on'); hud(); U.refresh(true); save(); if (L0.arrive) L0.arrive();
  if (res === 'win') { if (sea) place(w.team.x, w.team.y); else { heroes.forEach((h, i) => { h.v = 3; h.to = [w.team.x + .5 + HERO[i][0], w.team.y + .5 + HERO[i][1]]; }); if (pet) { pet.v = 3; pet.to = [w.team.x + 1.1, w.team.y + 1.1]; } } toast(Z.FOES[k].name + 'แตกแล้ว  ' + gains(o.gain) + (o.crate ? '  ลัง +1' : ''), 'gd'); flyTo(o.gain, w.team.x, w.team.y); trail = []; if (o.lvup.length) toast(o.lvup.join('  '), 'gd'); if (k === 'bandit') toast('โจรเลิกมาป้วนเปี้ยนแถวสวนไปพักใหญ่', 'gd'); if (F.b.u.some(u => !u.side && !u.hp)) toast('คนที่ล้มลุกขึ้นได้แล้ว แต่ยังเจ็บ พาไปพักก่อน'); const s = Object.keys(Z.SITES).find(k => Z.canFind(w, k)); if (s) discover(s); else if (land.won) land.won(k, o); }
  else if (res === 'lose') card(`<h2>${sea ? 'ถูกปล้นกลางน้ำ' : 'ทีมหมดแรง'}</h2><p class="c">${o.back === 'camp' ? (sea ? 'เรือลอยกลับมาถึงท่า' : 'เพื่อนพยุงกันกลับมาตั้งหลักที่' + (land.rest || 'แคมป์')) + ' ทุกคนฟื้นมาอย่างน้อยครึ่งหนึ่ง' : 'ชาวบ้านออกไปรับทีมกลับมา ทั้งสามคนขอพัก 45 วินาที'}${Object.keys(o.lost).length ? ' โจรเอา' + lostTxt(o.lost, ' และ') + ' ไป' : ''} ทางที่ปูไว้ยังอยู่ครบ</p><p class="c">${o.lost.crate ? 'ลังถูกเอาไปไว้ที่รังโจรน้ำ บุกไปเอาคืนได้' : TIP[k] || foe.text}</p>`, [['เข้าใจแล้ว', null, 'go']]); else toast(sea ? Object.keys(o.lost).length ? 'โยน' + lostTxt(o.lost, ' ') + 'ให้โจร แล้วหนีออกมาได้' : 'หนีออกมาได้' : 'ถอยออกมาแล้ว บาดแผลยังอยู่');
}
X.tapFight = (sx, sy) => { if (!bt) return false; if (bt.moving) return true; let best = null; for (const a of bt.U.values()) { if (a.u.hp <= 0) continue; const [x, y] = pos(a, (HP[a.key] || 48) * .5), d = Math.hypot(sx - x, sy - y) / (a.u.boss ? 1.7 : 1); if (d < 34 && (!best || d < best[1])) best = [a, d]; } if (!best) return true; const a = best[0], u = a.u; if (u.side) { bt.pin = bt.pin === u.id ? null : u.id; play('click'); } else if (!bt.acting) { const f = R.alive(bt.F.b, 0)[0], r = R.swapFront(bt.F.b, u.id); if (r.ok) { const A = unit(f.id), q = A.slot; A.slot = a.slot; a.slot = q; A.to = A.slot; a.to = a.slot; play('throw'); orders(); } else if (r.why) toast(r.why); } return true; };
/* แผงคำสั่ง ใช้ปุ่มชุดเดียวกับการรบเดิม */
function orders() {
  if (!bt) return; const b = bt.F.b, c = bt.cmd, off = bt.auto || bt.moving; $('#heroes').innerHTML = b.u.filter(u => !u.side).sort((x, y) => x.pos - y.pos).map(u => { const j = R.JOBS[u.job], no = u.hp <= 0 || u.cd || off; return `<button class="hero${u.hp <= 0 ? ' ko' : ''}${c.who === u.id ? ' on' : ''}" data-id="${u.id}" ${no ? 'disabled' : ''} title="${j.skill.desc}"><img src="assets/ui/f_${u.key}.png" alt=""><span class="nm">${u.name}</span><span class="bar"><s style="width:${u.hp / u.max * 100}%"></s></span><span class="sk">${u.hp <= 0 ? 'หมดแรง' : u.cd ? 'อีก ' + u.cd + ' จังหวะ' : pic('skill') + j.skill.name}</span></button>`; }).join('');
  for (const e of document.querySelectorAll('#heroes .hero')) e.onclick = () => order({ who: e.dataset.id }); for (const k of ['rush', 'guard']) { $('#p-' + k).classList.toggle('on', c.plan === k); $('#p-' + k).disabled = off; } const P = $('#p-pet'); P.hidden = !b.pet; if (b.pet) { P.disabled = off || b.pw < 100; P.classList.toggle('on', !!c.pet); P.innerHTML = `${pic('f_' + b.pet)}<span><b>${b.pw >= 100 ? 'เรียก' + R.PETS[b.pet].name : 'พลัง ' + Math.min(100, b.pw) + '%'}</b><small>${R.PETS[b.pet].skill}</small></span>`; }
  $('#beat span').textContent = bt.auto ? 'ทีมตัดสินใจเอง' : 'จังหวะหน้า: ' + (c.plan ? R.PLANS[c.plan].name : c.who ? R.JOBS[b.u.find(u => u.id === c.who).job].skill.name : 'ตีปกติ') + (c.pet ? ' และคู่หู' : ''); $('#b-pause').setAttribute('aria-pressed', bt.pause); $('#b-pause').textContent = bt.pause ? 'สู้ต่อ' : 'หยุดคิด'; $('#b-auto').setAttribute('aria-pressed', bt.auto);
  $('#bt-tip').innerHTML = R.alive(b, 1).map(u => `<span>${pic(SIGN[u.intent])}<b>${u.name}</b> ${R.INTENT[u.intent][1]}${u.trait ? ' · ' + R.TRAIT[u.trait][3] : ''}</span>`).join(''); document.body.style.setProperty('--cmd', $('#cmd').offsetHeight + 'px');
}
function order(c) { if (!bt || bt.auto) return; if (c.pet) bt.cmd = { ...bt.cmd, pet: !bt.cmd.pet }; else { const same = c.plan && bt.cmd.plan === c.plan || c.who && bt.cmd.who === c.who, p = bt.cmd.pet; bt.cmd = same ? {} : { ...c }; if (p) bt.cmd.pet = p; if (bt.pause && !same) bt.pause = false; } play('click'); orders(); }

/* ---------------------------------------------------------------- เอฟเฟกต์ */
const pos = (a, h = 0) => { const [x, y] = G.iso(a.x, a.y, a.z); return G.worldToScreen(x + a.ox, y + a.oy - h); };
const add = (cls, txt, p, ms) => { const e = el('div', cls, txt); e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; (bt ? $('#tags') : $('#wmarks')).append(e); setTimeout(() => e.remove(), ms); };
const num = (a, txt, cls = '') => add('num ' + cls, txt, pos(a, (HP[a.key] || 48) * .75 + rnd(-6, 6)), 950), say = (a, txt, cls = '') => add('say ' + cls, txt, pos(a, (HP[a.key] || 48) + 18), 1100), float = (x, y, txt, cls) => add('num ' + cls, txt, G.worldToScreen(...G.iso(x, y, X.z(x, y) + .8)), 950);
const banner = txt => { const e = el('div', 'plan-banner', txt); $('#bt').append(e); setTimeout(() => e.remove(), 900); };
const dust = (x, y, n) => { const [px, py] = G.iso(x, y, X.z(x, y)); for (let i = 0; i < n; i++) fx.push({ k: 'puff', x: px + rnd(-22, 22), y: py + rnd(-8, 8), vx: rnd(-26, 26), t: 0, d: rnd(.35, .6) }); };
const sparks = (a, n) => { const [px, py] = G.iso(a.x, a.y, a.z), y = py - (HP[a.key] || 46) * .45; for (let i = 0; i < n; i++) { const q = rnd(0, 6.28), v = rnd(30, 95); fx.push({ k: 'bit', x: px, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, c: ['#fff', '#fff4a4', '#fdb23c'][i % 3], t: 0, d: .32 }); } };
const motes = (x, y) => { const [px, py] = G.iso(x, y, X.z(x, y)); for (let i = 0; i < 10; i++) fx.push({ k: 'mote', x: px + rnd(-16, 16), y: py - rnd(0, 24), t: -i * .04, d: .8 }); };
const slash = (a, o, big) => { const [px, py] = G.iso(o.x, o.y, o.z), [qx, qy] = G.iso(a.x, a.y, a.z); fx.push({ k: 'slash', x: px, y: py - 22, q: Math.atan2(py - qy, px - qx), big, t: 0, d: .18 }); };
function drawFx(c, f) {
  if (f.t < 0) return; const q = f.t / f.d;
  if (f.k === 'puff') { c.globalAlpha = .75 * (1 - q); c.fillStyle = '#e6d3ac'; const r = 3 + q * 6; c.beginPath(); c.ellipse(f.x + f.vx * f.t | 0, f.y - q * 8 | 0, r, r * .7, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (f.k === 'bit') { c.fillStyle = f.c; c.fillRect(f.x + f.vx * f.t | 0, f.y + f.vy * f.t + 120 * f.t * f.t | 0, 2, 2); }
  else if (f.k === 'mote') { c.fillStyle = q < .5 ? '#ccfce6' : '#62dcbe'; const y = f.y - q * 26 | 0, x = f.x | 0; c.fillRect(x, y - 2, 1, 5); c.fillRect(x - 2, y, 5, 1); }
  else if (f.k === 'slash') { c.strokeStyle = `rgba(255,255,255,${1 - q * .7})`; c.lineWidth = f.big ? 6 : 3; c.beginPath(); c.arc(f.x - Math.cos(f.q) * 10, f.y - Math.sin(f.q) * 10, f.big ? 28 : 20, f.q - 1.3, f.q - 1.3 + (.4 + q * 2.2)); c.stroke(); }
  else if (f.a) {
    const [x0, y0] = G.iso(f.a[0], f.a[1], X.z(f.a[0], f.a[1])), [x1, y1] = G.iso(f.b[0], f.b[1], X.z(f.b[0], f.b[1])), x = G.lerp(x0, x1, f.q), h = Math.sin(f.q * 3.14) * (f.k === 'spear' ? 7 : 16), y = G.lerp(y0 - f.a[2], y1 - f.b[2], f.q) - h;
    if (f.k === 'spear') { c.save(); c.translate(x | 0, y | 0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.fillStyle = '#3b2028'; c.fillRect(-17, -2, 32, 4); c.fillStyle = '#d3aa68'; c.fillRect(-16, -1, 26, 2); c.fillStyle = '#e8f0ee'; c.fillRect(10, -2, 7, 4); c.restore(); }
    else if (f.k === 'orb') { G.glow(c, x, y, 15, '110,255,210', 1); c.fillStyle = '#f4fff6'; c.fillRect((x | 0) - 2, (y | 0) - 2, 5, 5); } else { const [o, i] = f.k === 'spore' ? ['#6b4796', '#bd92d6'] : ['#2e3044', '#b3bab9']; c.fillStyle = o; c.beginPath(); c.arc(x | 0, y | 0, 4, 0, 7); c.fill(); c.fillStyle = i; c.fillRect((x | 0) - 2, (y | 0) - 2, 3, 3); }
  }
}

/* ---------------------------------------------------------------- วาด */
const sheet = k => ATLAS.clash[k] ? 'clash' : 'people';
function drawActor(c, a) {
  const [px, py] = G.iso(a.x, a.y, a.z), fly = a.key === 'bat' ? 6 + Math.round(Math.sin(t * 5 + a.ph) * 3) : 0, x = px + a.ox, y = py + a.oy - fly, f = bt && a.u; let k = a.anim, n = a.f; if (k !== 'attack' && k !== 'hurt' && k !== 'ko' && (a.to || a.run)) { k = 'walk'; n = Math.floor(t * 11 + a.ph) % 6; } else if (k === 'work') n = Math.floor(t * 9) % 6; else if (k === 'idle') { n = Math.floor(t * 3.2 + a.ph) % 4; if (f && !a.u.side) k = 'bidle'; if (f && a.u.side && !a.dead && !bt.acting && a.u.intent === 'wind') { k = 'attack'; n = 2; } }
  let d = a.dir; if ((k === 'work' || a.pet && k === 'idle') && d > 1) d = d === 2 ? 1 : 0; let id = `${a.key}.${k}.${d}.${n}`; if (!ATLAS[sheet(id)][id]) id = `${a.key}.${k === 'walk' ? 'idle' : 'walk'}.${d}.${k === 'walk' ? n % 4 : 0}`; if (f && a.u.side && a.u.intent === 'wind' && !bt.acting && !a.dead) G.glow(c, x, y - 26, 34, '255,90,50', .5 + .3 * Math.sin(t * 9)); c.globalAlpha = a.a; G.spr(c, sheet(id), id, x, y, a.flash > 0); c.globalAlpha = 1;
  if (f && a.shv > 0 && !a.dead) { const r = a.u.boss ? 44 : 22; c.strokeStyle = 'rgba(150,236,255,.85)'; c.fillStyle = 'rgba(110,210,255,.16)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x | 0, y - r | 0, r, r * 1.15, 0, 0, 7); c.fill(); c.stroke(); }
}
const PATHK = (x, y) => { const r = (a, b) => Z.road(w, a, b) || (land === lands.home && a === 13 && b > 17 && b < 23); return (r(x + 1, y) ? 1 : 0) | (r(x, y + 1) ? 2 : 0) | (r(x - 1, y) ? 4 : 0) | (r(x, y - 1) ? 8 : 0); }, FAR = { shrine: 46, cave: 60, tower: 40, dock: 0 };
/** เติมของนอกหมู่บ้านลงในรายการวาดของเฟรม  ช่องที่อยู่นอกจอข้ามไปเลย */
X.draw = (c, L, ox, oy) => {
  if (!w) return; const Q = G.view, on = (x, y, m = 90) => x > ox - m && x < ox + Q.w + m && y > oy - m && y < oy + Q.h + m * 1.6; if (land.under) land.under(c, on); const A = [...heroes, ...(pet ? [pet] : [])]; for (const k in packs) if (Z.spots(w, k) || bt && bt.F.k === k) A.push(...packs[k]);
  const feet = A.filter(a => !a.dead).map(a => { const [x, y] = G.iso(a.x, a.y, a.z); return [x, y, a.key === 'golem' ? 44 : 20]; }), put = (sh, k, x, y, d = 0, shade = true, hide = 0) => { const [px, py] = G.iso(x, y, X.z(x, y)); if (!on(px, py, 130)) return; if (shade && ATLAS[sh][k + '_s']) G.spr(c, sh, k + '_s', px, py); const veil = hide && feet.some(([a, b, z]) => Math.abs(a - px) < hide + z + (bt ? 14 : 0) && py > b - 2 && py < b + (hide > 40 ? 110 : bt ? 84 : 62)); L.push([x + y + d, () => { if (veil) c.globalAlpha = bt ? .2 : .45; G.spr(c, sh, k, px, py); c.globalAlpha = 1; }]); };
  const [tx, ty] = [ox + Q.w / 2, oy + Q.h / 2], [mx, my] = G.tileAt(tx, ty), rr = Math.ceil(Q.w / 64 + Q.h / 32) + 4, y0 = Math.max(0, my - rr | 0), y1 = Math.min(N - 1, my + rr | 0), x0 = Math.max(0, mx - rr | 0), x1 = Math.min(N - 1, mx + rr | 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * N + x, e = !w.gone[i] && Z.ENT.get(i); if (!w.road[i] && !e) continue; const [px, py] = G.iso(x + .5, y + .5, X.z(x + .5, y + .5)); if (!on(px, py, 130)) continue;
    if (w.road[i]) { const m = PATHK(x, y), cl = Z.cell(x, y); if (land.path && land.path(c, L, x, y, m, cl, px, py)) ; else if (Z.wet(cl)) { const k = (cl === 'v' ? 'rope' : 'plank') + ((m & 5) && !(m & 10) ? '~' : ''), q = G.iso(x + .5, y + .5); L.push([x + y + .2, () => G.spr(c, 'things', k, ...q)]); } else G.spr(c, 'world', 'path' + m, px, py); }
    if (e && rv[i] > 0) put(e === 'boulder' ? 'things' : 'world', e, x + .5, y + .5, 0, true, Z.ROCK.includes(e) || e.startsWith('bush') ? 0 : 16);
  }
  if (!bt) for (const k in packs) { if (Z.FOES[k].sea || !Z.spots(w, k) || !out()) continue; const f = Z.FOES[k], q = f.roam ? [packs[k][0].x, packs[k][0].y] : [f.at[0] + .5, f.at[1] + .5], [px, py] = G.iso(...q), r = f.roam ? f.roam.sense : f.r, hunt = f.roam && w.roam[k].hunt; if (!on(px, py, 260)) continue; c.strokeStyle = hunt ? 'rgba(255,120,60,.95)' : f.roam ? 'rgba(240,170,70,.7)' : 'rgba(226,84,60,.8)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.lineDashOffset = -t * (hunt ? 22 : 7); c.beginPath(); c.ellipse(px, py, r * 45.2, r * 22.6, 0, 0, 7); c.stroke(); c.setLineDash([]); if (!f.roam || hunt) { c.fillStyle = 'rgba(226,84,60,.10)'; c.fill(); } }
  if (pv && pv.go) land.plan(c, pv); else if (pv && !pv.camp) pv.path.forEach(([x, y], i) => { const k = Z.kind(w, x, y), bad = pv.stop >= 0 && i >= pv.stop; G.diamond(c, x, y, X.z(x + .5, y + .5)); c.fillStyle = bad ? 'rgba(210,60,50,.45)' : k === 'road' ? 'rgba(255,244,190,.28)' : k === 'water' || k === 'gorge' ? 'rgba(255,190,80,.62)' : 'rgba(255,214,92,.5)'; c.fill(); if (i === pv.path.length - 1) { c.strokeStyle = '#fff4a4'; c.lineWidth = 2; c.stroke(); } });
  if (pv && pv.camp) { G.diamond(c, ...pv.at, X.z(pv.at[0] + .5, pv.at[1] + .5)); c.fillStyle = 'rgba(120,240,190,.5)'; c.fill(); }
  Z.ITEMS.forEach((q, i) => { const [x, y] = q.at; if (!w.seen[Z.id(x, y)]) return; if (!w.took[i]) { put(q.part ? 'dock' : 'things', q.k, x + .5, y + .5); const [px, py] = G.iso(x + .5, y + .5, X.z(x + .5, y + .5)); if (on(px, py)) L.push([x + y + 30, () => { const b = Math.sin(t * 3 + i) * 2 | 0; c.fillStyle = '#3b2028'; c.fillRect(px - 4, py - 48 + b, 8, 8); c.fillStyle = q.part ? '#7af0d0' : '#fad65c'; c.fillRect(px - 3, py - 47 + b, 6, 6); }]); } else if (q.k === 'chest') put('things', 'chest1', x + .5, y + .5); });
  if (land.draw) land.draw(c, L, { put, on, A }); else { put('things', 'sign', 14.6, 23.2); for (const d of doors()) d.mouth(c, L, { put, on }); }
  for (const [x, y] of Z.STUMP) if (Z.seen(w, x, y)) put('things', 'stump', x + .5, y + .5); if (packs.monkey) put('world', 'camp', Z.FOES.monkey.at[0] + 2, Z.FOES.monkey.at[1] + 2.2); if (packs.bandit) { const [x, y] = Z.FOES.bandit.at; put('things', 'den', x - .8, y + 2.6); put('world', 'camp', x + 3, y - .4); }
  for (const [k, q] of Object.entries(Z.SITES)) { const x = q.at[0] + .5, y = q.at[1] + .5; if (land.site) { land.site(k, x, y, { c, L, put, on }); continue; } put('things', k === 'shrine' && w.found.shrine ? 'shrine1' : k, x, y, 1.2, true, FAR[k]); if (k === 'shrine' && w.found.shrine) { const [px, py] = G.iso(x, y); if (on(px, py)) L.push([x + y + 99, () => G.glow(c, px, py - 38, 90, '120,255,210', .55 + .2 * Math.sin(t * 2))]); } }
  if (w.camp) { const [x, y] = w.camp, [px, py] = G.iso(x + .5, y + .5, X.z(x + .5, y + .5)); if (on(px, py)) { put('things', 'tent.' + (Math.floor(t * 8) % 4), x + .5, y + .5); G.spr(c, 'things', 'tent_s', px, py); L.push([x + y + 98, () => G.glow(c, px, py + 14, 46, '255,150,60', .35 + .08 * Math.sin(t * 9))]); } }
  c.fillStyle = 'rgba(16,14,40,.34)'; for (const a of A) { if (land.actor && land.actor(c, L, a)) continue; const [px, py] = G.iso(a.x, a.y, a.z), z = a.key === 'golem' ? 30 : a.key === 'tiger' ? 22 : a.pet ? 9 : 13; if (!on(px, py)) continue; c.globalAlpha = a.a; c.beginPath(); c.ellipse(px, py, z, z * .45, 0, 0, 7); c.fill(); L.push([a.x + a.y + (a.z > .5 ? 1 : 0) + (land === lands.home && a.x > 12.9 && a.x < 14.1 && a.y > 18 && a.y < 22.6 ? 1.2 : 0), () => drawActor(c, a)]); } c.globalAlpha = 1;
  if (bt && bt.pin && unit(bt.pin)) { const a = unit(bt.pin), [px, py] = G.iso(a.x, a.y, a.z), z = (a.u.boss ? 36 : 18) + Math.sin(t * 6) * 2; c.strokeStyle = '#ffd24a'; c.lineWidth = 2; c.beginPath(); c.ellipse(px, py, z, z * .5, 0, 0, 7); c.stroke(); }
};
X.over = (c, ox, oy) => { for (const f of fx) drawFx(c, f); if (land !== lands.home || oy + G.view.h > 700 || ox < 500) drawFog(c, ox, oy); };
/** เฟรมของผืนอื่นที่ไม่ใช่หมู่บ้าน: ลำดับวาดเดียวกับ V.draw แต่ไม่มีของในหมู่บ้าน */
X.frame = () => {
  const z = G.cam.z, c = G.begin(z), Q = G.view, ox = Math.floor(G.cam.x - Q.dw / z / 2), oy = Math.floor(G.cam.y - Q.dh / z / 2), L = []; c.setTransform(1, 0, 0, 1, 0, 0); X.ground(c, ox, oy); if (land.mask) G.water(c, ox, oy, V.t, land.mask); c.setTransform(1, 0, 0, 1, -ox, -oy);
  X.draw(c, L, ox, oy); L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1](); X.over(c, ox, oy); V.tint(c, ox, oy, Q); if (land.glow) land.glow(c, V.night()); c.setTransform(1, 0, 0, 1, 0, 0); G.end(z);
};

/** ป้ายที่ลอยเหนือหมอก */
const mark = {};
function marks() {
  const live = !!w && !bt && document.body.dataset.mode === 'village', put = (k, show, x, y, h, txt, cls = '') => { let e = mark[k]; const [a, b] = show ? G.worldToScreen(...G.iso(x, y, h)) : [0, 0]; if (!show || a < -60 || b < 40 || a > innerWidth + 60 || b > innerHeight + 20) { if (e) { e.remove(); delete mark[k]; } return; } if (!e) { e = mark[k] = el('div'); $('#wmarks').append(e); } if (e.dataset.t !== txt + cls) { e.dataset.t = txt + cls; e.className = 'mark ' + cls; e.innerHTML = txt; e.half = e.offsetWidth / 2 + 6; } e.style.transform = `translate(${Math.max(e.half, Math.min(innerWidth - e.half, a))}px,${b}px) translate(-50%,-100%)`; };
  for (const k of Object.keys(Z.FOES)) { const f = Z.FOES[k]; if (f.sea) continue; const sn = live && Z.spots(w, k), p = live && packs[k] ? f.roam ? [packs[k][0].x, packs[k][0].y] : [f.at[0] + .5, f.at[1] + .5] : [0, 0], smell = live && out() && Z.has(w, 'sling') && Z.dist([w.team.x, w.team.y], p) < 17; put(k, live && packs[k] && (sn || smell), ...p, k === 'golem' ? 2.6 : 1.9, sn ? f.name + (f.roam && w.roam[k].hunt ? ' กำลังตามมา' : '') : 'ได้กลิ่น' + f.name, sn ? '' : 'fogy'); }
  for (const [k, q] of Object.entries(Z.SITES)) if (!q.work) put('s_' + k, live && Z.seen(w, ...q.at), q.at[0] + .5, q.at[1] + .5, k === 'dock' ? 1.6 : 3.3, q.name + (w && w.found[k] ? '' : '<i></i>'), 'good'); put('camp', live && w.camp, ...(w && w.camp ? [w.camp[0] + .5, w.camp[1] + .5] : [0, 0]), 1.9, 'แคมป์', 'good'); put('gate', land === lands.home && live && !abroad() && !V.place && !U.isOpen(), 13.5, 23.5, 1.2, 'ออกสำรวจป่า', 'good'); if (land.marks) { land.marks(put, live); point(live && out() && !pv && land.aim ? land.aim() : null); } else for (const d of doors()) d.mouthMark(put, live && out());
  Z.STUMP.forEach(([x, y], i) => put('g' + i, live && Z.seen(w, x, y) && !Z.across(w, Z.DEEP), x + .5, y + .5, 1.5, 'เหวแคบตรงนี้', 'fogy'));
}
/** ที่หมายของเป้าหมายอยู่นอกจอ: ป้ายที่ขอบจอพร้อมลูกศรชี้ทาง */
let edge = null; const HUD = 104;
function point(q) {
  const P = $('#party'), J = $('#jump'), [a, b] = q ? G.worldToScreen(...G.iso(q.at[0] + .5, q.at[1] + .5, 1.5)) : [0, 0], bot = innerHeight - (P.offsetHeight || 90) - 22; const near = q && a > 0 && a < innerWidth && b > HUD && b < bot + 20;
  if (!q || near && (Z.seen(w, ...q.at) || Object.values(mark).some(e => e.dataset.t.startsWith(q.name)))) { if (edge) { edge.remove(); edge = null; } return; }      // ของในจอที่ยังอยู่ในหมอกและไม่มีป้ายของตัวเอง ป้ายนี้ลอยอยู่ตรงนั้นต่อ
  if (!edge) { edge = el('div'); edge.className = 'mark good aim'; $('#wmarks').append(edge); } if (edge.dataset.t !== q.name) { edge.dataset.t = q.name; edge.innerHTML = '<i class="to"></i>' + q.name; edge.half = edge.offsetWidth / 2 + 8; }
  const mx = innerWidth / 2, my = (HUD + bot) / 2, dx = a - mx, dy = b - my, k = Math.min(near ? 1 : 9, (mx - edge.half) / Math.max(1, Math.abs(dx)), (my - HUD - 26) / Math.max(1, Math.abs(dy))), x = mx + dx * k, j = J.getBoundingClientRect(); let y = my + dy * k + 13; if (j.height && x + edge.half > j.left && y > j.top - 8) y = j.top - 10;
  edge.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; edge.firstChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; edge.firstChild.hidden = near;
}
function tags() {
  if (!bt) return; const dense = R.alive(bt.F.b, 1).length > 1; $('#tags').classList.toggle('dense', dense); const front = R.alive(bt.F.b, 0)[0];
  for (const a of bt.U.values()) {
    const u = a.u, e = a.tag, [x, y] = pos(a, (HP[a.key] || 48) + 4); e.hidden = a.dead || a.a < .5; e.style.transform = `translate(${Math.max(34, Math.min(innerWidth - 34, x))}px,${Math.max(100, y)}px) translate(-50%,-100%)`; const k = [a.hpv, u.intent, bt.acting, u.psn, u.mark, front === u, bt.pin === u.id].join(); if (a.tk === k) continue; a.tk = k;
    e.querySelector('s').style.width = a.hpv / u.max * 100 + '%'; e.querySelector('em').textContent = a.hpv; e.querySelector('b').innerHTML = u.side && !bt.acting ? `<span class="int ${u.intent}">${pic(SIGN[u.intent])}<span>${R.INTENT[u.intent][0]}</span></span>` : ''; e.querySelector('.stt').innerHTML = [u.psn > 0 && 'พิษ', u.mark > 0 && 'เครื่องหมาย', front === u && 'แนวหน้า'].filter(Boolean).join(' · ');
  }
}

/* ---------------------------------------------------------------- แผงของทีม */
let hk = '';
function hud() {
  const P = $('#party'); if (!out()) { P.hidden = true; hk = ''; return; } P.hidden = false; tall(P); const T = w.team, [a, b] = Z.goal(w), bed = Z.bed(w), gate = Z.atGate(w), low = S.res.wood < Z.COST.water, key = [a, b, bed, gate, low, w.camp, Z.tired(w), busy, land.key ? land.key() : doors().map(d => d.atMouth()).join(), ...T.ids.map(i => T.hp[i].toFixed(2))].join(); if (key === hk) return; hk = key;
  const own_ = land.acts && land.acts(); P.innerHTML = `<div class="goal"><b>${a}</b><small>${b}</small></div><div class="team">${T.ids.map(i => `<span class="${T.hp[i] < .4 ? 'low' : ''}">${pic(face(person(i)))}<i class="bar"><s style="width:${T.hp[i] * 100}%"></s></i></span>`).join('')}</div>${land.badge ? land.badge() : ''}<div class="do">${own_ ? own_.map(q => `<button class="btn ${q[1]}" id="${q[0]}">${q[2]}</button>`).join('') : `${low ? '<button class="btn sec" id="a-gather">เก็บกิ่งไม้</button>' : ''}${bed && Z.tired(w) ? `<button class="btn" id="a-rest">${bed === 'shrine' || Z.site(w, ...Z.atCamp(w)).water ? 'พัก' : pic('food') + Z.COST.rest + ' พัก'}</button>` : `<button class="btn sec" id="a-tent">${w.camp ? 'ย้ายแคมป์' : 'ตั้งแคมป์'}</button>`}`}<button class="btn sec" id="a-home">${gate ? 'เข้าหมู่บ้าน' : 'กลับบ้าน'}</button></div>`;
  const on = (i, f) => { const e = $(i); if (e) e.onclick = () => { if (busy || bt) return; follow = true; f(); }; }; on('#a-rest', rest); if (own_) for (const q of own_) on('#' + q[0], q[3]); if (land.hud) land.hud(on, P); else if (land === lands.home) for (const d of doors()) d.mouthHud(on, P); tall(P); on('#a-home', () => { play('click'); homeward(); }); if (!own_) on('#a-gather', gather);
  on('#a-tent', () => { const q = Z.canCamp(w); if (q) { play('no'); return toast(q); } play('click'); const p = Z.campSpot(w); pv = { camp: true, at: p, site: Z.site(w, ...p) }; bar(); });
}

async function gather() { const w0 = w; busy = true; heroes[0].anim = 'work'; await wait(1100); if (w !== w0) return; if (heroes[0]) heroes[0].anim = 'idle'; busy = false; const n = Z.gather(w); play('collect'); float(w.team.x + .5, w.team.y + .5, '+' + n + ' ไม้', 'heal'); hud(); save(); }
/** ทางออกจากป่าไปผืนอื่น: ปากธารกับท่าเรือร้าง */
const doors = () => land === lands.home ? Object.values(lands).filter(q => q.mouth) : [];

/* ---------------------------------------------------------------- กล้องและลูป */
const baseZ = b => { const Q = G.view, W = innerWidth; return Math.max(G.minZoom(), Math.round(Q.dw / (b ? (bt && bt.sea ? (W < 560 ? 230 : 430) : W < 560 ? 300 : 600) : W < 560 ? 500 : 820))); }, zoomTo = b => { G.cam.z = b ? Math.max(zKeep || 0, baseZ(true)) : zKeep || G.cam.z; if (!b) zKeep = null; G.cam.set = true; G.clampCam(); cx = G.cam.x; cy = G.cam.y; };
function centre(dt) {
  if (Math.abs(G.cam.x - cx) + Math.abs(G.cam.y - cy) > .5 && !bt) { follow = false; return; }      // ผู้เล่นลากกล้องหรือเกมพาไปที่อื่น
  let x, y; const L = heroes[0]; if (hold) { [x, y] = hold; y += Math.max(0, ($('#cmd').offsetHeight - 70) * G.view.dpr / G.cam.z / 2); } else { [x, y] = G.iso(L.x, L.y, L.z); y += innerWidth < 560 ? 14 : -4; if (pv && !pv.camp) { const [a, b] = G.iso(...(pv.end || pv.path.at(-1))); x += (a - x) * .3; y += (b - y) * .3; } } const k = 1 - Math.pow(.004, dt); G.cam.x += (x - G.cam.x) * k; G.cam.y += (y - G.cam.y) * k; G.clampCam();
}
/** ปุ่มลัดลอยเหนือแถบทีมเสมอ แถบสูงไม่เท่ากันตามจำนวนปุ่มและขนาดจอ */
let ph = 0; const tall = P => { const n = P.offsetHeight; if (n && n !== ph) { ph = n; document.body.style.setProperty('--ph', n + 'px'); } };
X.update = dt => {
  t += dt; shake *= Math.pow(.002, dt); if (shake < .4) shake = 0; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d); if (follow && !wasFollow) { G.pan(); cx = G.cam.x; cy = G.cam.y; } wasFollow = follow;
  for (const a of [...heroes, ...(pet ? [pet] : [])]) { a.flash = Math.max(0, a.flash - dt); if (a.on) { land.ride(a); continue; } go(a, dt); const z = land === lands.home && a.y < 22.7 ? G.zAt(a.x, a.y) : bt && bt.sea ? land.deck(a) : X.z(a.x, a.y); a.z += (z - a.z) * Math.min(1, dt * 14); }
  for (const L of Object.values(packs)) for (const a of L) { a.flash = Math.max(0, a.flash - dt); if (a.on) { land.ride(a); continue; } a.z += ((bt && bt.sea && a.u ? land.deck(a) : X.z(a.x, a.y)) - a.z) * Math.min(1, dt * 14); if (go(a, dt) || bt) continue; a.nap -= dt; if (a.nap < 0) { a.nap = rnd(1.5, 5); a.v = 1.1; const q = [a.post[0] + rnd(-.7, .7), a.post[1] + rnd(-.7, .7)]; if (walkable(...q)) a.to = q; } }
  if (wave) wave[2] += dt * 16; fogTick(dt); if ((follow || hold) && heroes.length) centre(dt); cx = G.cam.x; cy = G.cam.y;
  const [a, b] = G.tileAt(G.cam.x, G.cam.y), off = X.far(), far = off ? 99 : south(a, b), wild = off || !!bt || out() && !V.place && (follow || far > 1.5), B = document.body.classList; if (B.contains('wild') !== wild) { B.toggle('wild', wild); if (wild && !bt) U.close(); if (!wild && pv) { pv = null; bar(); } U.refresh(true); } const live = document.body.dataset.mode === 'village';
  $('#j-team').hidden = !live || !(out() && !follow || away()) || !!pv || !!V.place; $('#j-home').hidden = !live || far < 6 || !!pv || !!V.place; $('#j-go').hidden = !live || !!abroad() || !w || far < 3 || !!V.place; if (lands.basin) lands.basin.tick(dt, live); if (land.step) land.step(dt); marks(); tags(); if ((ht += dt) > .5) { ht = 0; hud(); if (w) herd(); }
};
let wasFollow = false, ht = 0;
/* ปุ่มที่ใช้ร่วมกับการรบเดิม: ถ้ากำลังสู้บนแผนที่ให้มาทางนี้ */
X.wire = () => {
  const share = (q, f) => { const e = $(q), old = e.onclick; e.onclick = v => bt ? f() : old && old.call(e, v); }; share('#p-rush', () => order({ plan: 'rush' })); share('#p-guard', () => order({ plan: 'guard' })); share('#p-pet', () => order({ pet: 1 })); share('#b-auto', () => { bt.auto = !bt.auto; bt.pause = false; bt.cmd = {}; orders(); });
  share('#b-quit', () => { if (!bt.moving && !bt.acting) bt.quit = true; else toast('รอให้จบจังหวะนี้ก่อน'); }); $('#b-pause').onclick = () => { if (bt) { bt.pause = !bt.pause; orders(); } };
  $('#j-team').onclick = () => { play('click'); const k = away(); if (k) return lands[k].enter(); follow = true; }; $('#j-home').onclick = () => { play('click'); if (X.far()) return land.exit(); follow = false; G.pan(...G.iso(11.5, 13)); }; $('#j-go').onclick = () => { play('click'); choose(X.far() ? view : 'home'); }; if (lands.basin) lands.basin.wire();
  addEventListener('keydown', e => { const b = e.target.closest?.('button'); if (e.key === ' ' && bt && !b) { bt.pause = !bt.pause; orders(); } else if (e.key === 'Enter' && pv && !b) confirm(); else if (e.key === 'Escape' && pv) { pv = null; bar(); }
    const k = e.key.toLowerCase(), q = bt && !bt.moving && !bt.auto && !e.ctrlKey && !e.metaKey && !e.altKey && ({ q: '#p-rush', w: '#p-guard', e: '#p-pet' }[k] || '123'.includes(k) && `#heroes .hero:nth-child(${k})`), o = q && $(q); if (o && !o.disabled && !o.hidden) o.click(); });
  addEventListener('resize', () => { if (bt) { G.resize(); zoomTo(true); orders(); } });
};
/** ชุดเครื่องมือให้ผืนอื่นใช้ร่วม */
X.kit = { $, el, wait, pic, play, toast, save, card, ask, actor, go, turn, drawActor, dust, motes, float, reveal, fogSync, hud, bar, herd, crew, place, propose, travel, rest, gather, found, chop, clear, tween, add, homeward, ODDS, occupied, image, face, gains, esc: t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), w: () => w, S: () => S, t: () => t, heroes: () => heroes, pet: () => pet, busy: v => { if (v !== undefined) busy = v; return busy; }, follow: v => { follow = v; }, walking: () => walk, bt: () => bt, pv: () => pv, packs: () => packs, fx: q => { fx.push(q); },
  set: o => { if ('pv' in o) pv = o.pv; if ('walk' in o) walk = o.walk; if ('trail' in o) trail = o.trail; if ('shake' in o) shake = Math.max(shake, o.shake); if ('hold' in o) hold = o.hold; }, trail: () => trail };
Object.assign(X, { fogAt: (x, y) => 1 - open_(Math.floor(x), Math.floor(y)), choose, leave, travel, propose, confirm, battle, order, discover, homeward, tapFoe, bt: () => bt, pv: () => pv, busy: () => busy, following: () => follow, pick: L => { pick = L; }, look: (x, y) => { follow = false; [G.cam.x, G.cam.y] = G.iso(x, y); G.clampCam(); }, screen: (x, y) => G.worldToScreen(...G.iso(x + .5, y + .5, X.z(x + .5, y + .5))), loaded: () => Object.values(land.chunks || {}).filter(c => c.img).length });
})();
