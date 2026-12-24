/* ต้นแบบแผนที่เปิด: วาดโลก เดินทีม ปูทาง และสู้บนแผนที่เดียวกัน  กติกาทั้งหมดอยู่ใน zone-rules.js กับ js/rules.js */
(function () {
'use strict';
const G = window.G, M = window.MAPDATA, Z = window.Zone, R = window.Rules, N = Z.N;
const $ = q => document.querySelector(q), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const wait = ms => new Promise(r => setTimeout(r, X.fast ? 0 : ms)), pic = k => `<img src="assets/ui/${k}.png" alt="">`, play = k => G.audio.play(k), rnd = (a, b) => a + Math.random() * (b - a);
const KEY = 'river-explore-1', X = window.Explore = { fast: false };
let s = null, t = 0, mode = 'load', heroes = [], packs = {}, fx = [], pv = null, walk = null, follow = true, shake = 0, bt = null, hold = null, wave = null, busy = false;
const face = j => `f_${j}${Z.TEAM[j].look}`;

/* ---------------------------------------------------------------- โหลด: ภาพหลักก่อน แล้วโหลดแผ่นดินทีละผืนเมื่อกล้องเข้าใกล้ */
const image = src => new Promise((ok, no) => { let left = 4; const go = () => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => --left ? setTimeout(go, (4 - left) * 700) : no(new Error('โหลดภาพไม่ได้: ' + src)); i.src = src; }; go(); });
const CH = M.ch, NX = Math.ceil(M.w / CH), NY = Math.ceil(M.h / CH), chunks = X.chunks = {};
function chunk(i, j) { const k = `${i}${j}`; if (i < 0 || j < 0 || i >= NX || j >= NY || chunks[k]) return chunks[k]; chunks[k] = { img: null }; return chunks[k].p = image(`explore/art/g${k}.webp`).then(im => { chunks[k].img = im; }, () => { delete chunks[k]; }); }
function near(pad) { const V = G.view, z = G.cam.z, w = V.dw / z / 2 + pad, h = V.dh / z / 2 + pad, L = []; for (let j = Math.max(0, (G.cam.y - h) / CH | 0); j <= Math.min(NY - 1, (G.cam.y + h) / CH | 0); j++) for (let i = Math.max(0, (G.cam.x - w) / CH | 0); i <= Math.min(NX - 1, (G.cam.x + w) / CH | 0); i++) L.push([i, j]); return L; }

/* ---------------------------------------------------------------- พื้นผิวโลก */
G.zAt = (x, y) => {
  const c = Z.cell(x | 0, y | 0); if (c === 'h') return 1; if (c === 'r') { const r = M.ramps.reduce((a, b) => Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b); return Math.max(0, Math.min(1, 1 - (y - r[1] + .1) / 2)); }
  if (c === 'w' && s && Z.road(s, x | 0, y | 0)) return .15; if (x > 15 && x < 16 && y > 4.2 && y < 8.6) return .1 + .26 * (1 - ((y - 6.4) / 2.1) ** 2); return 0;
};
/* ฝั่งหมู่บ้าน: เห็นบ้านเราอยู่ข้างหลังเสมอ */
const HOME = [['center2', 11.5, -1.5], ['house2', 16, -1], ['house', 8, .6], ['training', 17, 2.4], ['lantern', 14.4, 3.7], ['lantern', 16.6, 3.7], ['banner', 13.6, 2.6], ['flower', 9.6, 2.6], ['tree1', 19.4, .4], ['treep', 18.4, -1.6], ['tree2', 19.6, 3.9], ['tree3', 11.4, 3.4], ['palm', 10.2, 4], ['bush1', 13, 3.9], ['tree1', 7, -2]];
const PATH = [[15, 3], [15, 2], [15, 1], [14, 1], [14, 2]];

/* ---------------------------------------------------------------- หมอก: คำนวณที่ครึ่งความละเอียดของโลก ขอบเป็นเม็ดพิกเซล */
const FW = M.w >> 1, FH = M.h >> 1, rv = new Float32Array(N * N), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let fog, fgx, fim, clouds, cw, cwx, anim = [];
const hash = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = v => v * v * (3 - 2 * v), m = v => ((v % w) + w) % w, u = q(a), v = q(b); return (hash(m(i), m(j)) * (1 - u) + hash(m(i + 1), m(j)) * u) * (1 - v) + (hash(m(i), m(j + 1)) * (1 - u) + hash(m(i + 1), m(j + 1)) * u) * v; };
function makeFog() {
  [fog, fgx] = G.mk(FW, FH); fim = fgx.createImageData(FW, FH); for (let i = 0; i < fim.data.length; i += 4) { fim.data[i] = 118; fim.data[i + 1] = 141; fim.data[i + 2] = 168; }
  const [c, x] = G.mk(256, 128), im = x.createImageData(256, 128), P = [[104, 128, 158], [122, 146, 174], [146, 169, 191], [174, 194, 208], [203, 217, 224]];
  for (let v = 0; v < 128; v++) for (let u = 0; u < 256; u++) { const n = noise(u / 32, v / 16, 8) * .55 + noise(u / 16 + 3, v / 8, 16) * .3 + noise(u / 8, v / 4 + 5, 32) * .15, k = Math.max(0, Math.min(4, Math.floor((n - .22) * 8.4 + BAY[(v % 4) * 4 + u % 4] / 16 * .8))), o = (v * 256 + u) * 4; [im.data[o], im.data[o + 1], im.data[o + 2]] = P[k]; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); clouds = c; [cw, cwx] = G.mk(16, 16);
}
const val = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? 0 : rv[j * N + i];
function paintFog(x0, y0, x1, y1) {
  x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(FW, Math.ceil(x1)); y1 = Math.min(FH, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return;
  for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) {
    const p = (u * 2 - M.ox) / 32, q = (v * 2 - M.oy) / 16, a = (p + q) / 2 - .5, b = (q - p) / 2 - .5, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j;
    let k = (val(i, j) * (1 - f) + val(i + 1, j) * f) * (1 - g) + (val(i, j + 1) * (1 - f) + val(i + 1, j + 1) * f) * g; const d = Math.hypot(a - 12.5, b + .5); if (d < 12) k = Math.max(k, Math.min(1, (12 - d) / 4));
    k = (k - .5) * 1.7 + .5 + (noise(u / 13, v / 8, 997) - .5) * .5; const e = Math.max(0, Math.min(1, 1 - k)) * 3 + BAY[(v & 3) * 4 + (u & 3)] / 16 - .5; fim.data[(v * FW + u) * 4 + 3] = [0, 92, 190, 255][Math.max(0, Math.min(3, Math.round(e)))];
  }
  fgx.putImageData(fim, 0, 0, x0, y0, x1 - x0, y1 - y0);
}
const reveal = L => { for (const i of L) anim.push(i); };
function fogTick(dt) {
  if (!anim.length) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const [hx, hy] = wave || [0, 0];
  anim = anim.filter(i => { const x = i % N, y = i / N | 0; if (wave && Math.hypot(x - hx, y - hy) > wave[2]) return true; rv[i] = Math.min(1, rv[i] + dt * 2.6); const [px, py] = G.iso(x + .5, y + .5); a = Math.min(a, px); c = Math.max(c, px); b = Math.min(b, py); d = Math.max(d, py); return rv[i] < 1; });
  if (c >= a) paintFog((a - 70) / 2, (b - 36) / 2, (c + 70) / 2, (d + 36) / 2);
}
function drawFog(c, ox, oy) {
  const V = G.view, w = (V.w >> 1) + 2, h = (V.h >> 1) + 2, x = ox >> 1, y = oy >> 1; if (cw.width !== w || cw.height !== h) { cw.width = w; cw.height = h; cwx.imageSmoothingEnabled = false; }
  cwx.globalCompositeOperation = 'source-over'; cwx.clearRect(0, 0, w, h); cwx.drawImage(fog, x, y, w, h, 0, 0, w, h); cwx.globalCompositeOperation = 'source-atop';
  const dx = G.reduced ? 0 : Math.floor(t * 5), mx = (((x + dx) % 256) + 256) % 256, my = ((y % 128) + 128) % 128; for (let j = -my; j < h; j += 128) for (let i = -mx; i < w; i += 256) cwx.drawImage(clouds, i, j);
  c.drawImage(cw, x * 2, y * 2, w * 2, h * 2);
}

/* ---------------------------------------------------------------- ตัวละคร */
const actor = (key, x, y, o) => Object.assign({ key, x, y, z: 0, dir: 1, anim: 'idle', f: 0, ph: Math.random() * 6, a: 1, flash: 0, ox: 0, oy: 0, to: null, v: 4.4 }, o);
const turn = (a, dx, dy) => { if (Math.hypot(dx, dy) > .02) a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); };
function go(a, dt) { if (!a.to) return false; const dx = a.to[0] - a.x, dy = a.to[1] - a.y, d = Math.hypot(dx, dy), k = a.v * dt; if (d <= k) { a.x = a.to[0]; a.y = a.to[1]; a.to = null; return false; } turn(a, dx, dy); a.x += dx / d * k; a.y += dy / d * k; return true; }
const walkable = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), c = Z.cell(X, Y), e = Z.ent(s, X, Y); return c !== 'x' && (c !== 'w' || Z.road(s, X, Y)) && (!e || e.startsWith('bush')) && !Z.solid(X, Y) && !(s.camp && s.camp[0] === X && s.camp[1] === Y); };
function spawnFoes() {
  packs = {}; for (const [k, f] of Object.entries(Z.FOES)) if (!s.beat[k]) packs[k] = f.foes.map((q, i) => { const o = [[0, 0], [1.2, .5], [-.7, 1.1]][i], a = actor(q, f.at[0] + .5 + o[0], f.at[1] + .5 + o[1], { foe: k, v: 1.1, nap: rnd(1, 4) }); a.post = [a.x, a.y]; return a; });
}
function place(x, y) { heroes.forEach((h, i) => { h.x = x + .5 + [0, -.6, .2][i]; h.y = y + .5 + [0, .2, -.6][i]; h.to = null; h.anim = 'idle'; }); trail = []; }
let trail = [];
function setup(d) {
  s = d; mode = 'map'; document.body.dataset.mode = 'map'; bt = null; pv = null; walk = null; busy = false; wave = null; fx = []; $('#tags').innerHTML = ''; heroes = s.team.map(j => actor(j + Z.TEAM[j].look, 0, 0, { job: j })); place(s.x, s.y); spawnFoes();
  rv.fill(0); anim = []; for (let i = 0; i < N * N; i++) if (s.seen[i]) rv[i] = 1; paintFog(0, 0, FW, FH); centre(true); hud(); save();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Z.pack(s))); } catch (e) {} };
const stored = () => { try { return Z.unpack(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };

/* ---------------------------------------------------------------- เดินและปูทาง */
const WORK = { road: 0, ground: .14, water: .5, tree: .7, rock: .9 };
async function travel(path, after) {
  if (busy) return; busy = true; pv = null; bar(); follow = true; const me = walk = { stop: false }; let hit = null; const L = heroes[0];
  for (const [x, y] of path) {
    if (me.stop) break; const k = Z.kind(s, x, y), from = [s.x, s.y]; if (!k) { toast('ทางนี้ไปไม่ได้แล้ว'); break; }
    if (k !== 'road') { turn(L, x - s.x, y - s.y); L.anim = 'work'; if (k === 'tree' || k === 'rock') { play('hammer'); setTimeout(() => play('hammer'), 330); } await wait(WORK[k] * 1000); }
    const q = Z.step(s, x, y); L.anim = 'idle'; if (!q.ok) { toast(q.why, 'bad'); play('no'); break; }
    if (q.fresh) { play(k === 'water' ? 'hammer' : 'place'); dust(x + .5, y + .5, k === 'ground' ? 4 : 9); } if (q.got) float(x + .5, y + .5, '+' + q.got + ' ไม้', 'heal'); if (q.cut && Z.ROCK.includes(q.cut)) float(x + .5, y + .5, 'ทุบหินเปิดทาง', 'heal'); reveal(q.seen); if (!q.foe) s.safe = [x, y];
    L.v = k === 'road' ? 5 : 3.4; L.to = [x + .5, y + .5]; trail.push(from); if (trail.length > 6) trail.shift();
    heroes.forEach((h, i) => { if (!i) return; const p = trail[trail.length - i] || [s.x, s.y]; h.v = L.v * 1.08; h.to = [p[0] + .5 + (i - 1.5) * .5, p[1] + .5 - (i - 1.5) * .5]; }); hud();
    while (L.to && !X.fast) await wait(16); if (X.fast) heroes.forEach(h => { if (h.to) [h.x, h.y] = h.to; h.to = null; });
    if (q.item) found(q.item); if (q.rest && q.rest.ok) { toast('กลับถึงหมู่บ้าน ทุกคนหายดีแล้ว', 'gd'); play('heal'); hud(); } if (q.foe) { hit = q.foe; break; }
  }
  walk = null; busy = false; save(); hud(); if (hit) return battle(hit); if (Z.canLight(s)) return light(); if (after && s.x === path.at(-1)?.[0] && s.y === path.at(-1)?.[1]) after(); else if (after && !path.length) after();
}
function found(q) {
  const g = [q.wood && 'ไม้ +' + q.wood, q.food && 'อาหาร +' + q.food, q.charm && 'ยันต์เปิดเกราะ: ผู้เฝ้าศาลาเริ่มศึกโดย HP หายไป 18%'].filter(Boolean).join('  '); play(q.k === 'chest' ? 'win' : 'collect'); toast(({ logs: 'เจอกองไม้', berry: 'เจอพุ่มผลไม้', chest: 'เปิดหีบ' })[q.k] + '  ' + g, 'gd'); motes(q.at[0] + .5, q.at[1] + .5); hud();
}
function chop(x, y) { const L = heroes[0]; if (busy) return; busy = true; turn(L, x - s.x, y - s.y); L.anim = 'work'; play('hammer'); setTimeout(() => play('hammer'), 340); wait(720).then(() => { L.anim = 'idle'; busy = false; const n = Z.chop(s, x, y); if (n) { dust(x + .5, y + .5, 9); float(x + .5, y + .5, '+' + n + ' ไม้', 'heal'); play('collect'); } hud(); save(); }); }

/* ---------------------------------------------------------------- แตะแผนที่ */
function propose(x, y, near, after, name) {
  let p = Z.plan(s, x, y, near); if (!p && !Z.seen(s, x, y) && (p = Z.toward(s, x, y))) { x = p.x; y = p.y; after = null; name = name ? 'มุ่งไปทาง' + name.replace(/^(บุก|ไปที่)/, '') : 'มุ่งหน้าเข้าหมอก'; }
  if (!p) { play('no'); toast(Z.seen(s, x, y) ? (Z.kind(s, x, y) || near ? 'ไปถึงตรงนั้นไม่ได้ ลองเปิดหมอกรอบ ๆ ก่อน' : Z.ROCK.includes(Z.ent(s, x, y)) ? 'หินขวางอยู่ ต้องพาผู้พิทักษ์มาทุบ' : 'ตรงนั้นเดินไม่ได้') : 'ยังอยู่ในหมอก เดินเข้าไปใกล้ก่อน'); return; }
  if (!p.path.length) { if (after) after(); return; } play('click'); if (!p.fresh && !p.foe) return travel(p.path, after);
  pv = { ...p, x, y, after, name }; bar();
}
function bar() {
  const B = $('#placebar'); B.hidden = !pv; if (!pv) return; let h;
  if (pv.camp) { const q = pv.site, row = (on, a, b) => `<li class="${on ? 'on' : ''}">${a}<small>${b}</small></li>`; h = `<div class="d"><div class="big">ตั้งแคมป์ตรงนี้</div><ul class="site">${row(q.water, 'ติดน้ำ', 'พักหายดีฟรี ไม่ใช้อาหาร')}${row(q.hill, 'บนเนิน', 'หมอกเปิดกว้างมาก')}${row(q.forest, 'ชิดป่า', 'ตัดไม้ได้เพิ่มต้นละ 2')}${row(q.foe, 'ใกล้ศัตรู', 'ศึกแถวนี้เริ่มพร้อมเกราะ')}</ul></div>`; }
  else { const f = pv.foe && Z.FOES[pv.foe]; h = `<div class="d"><div class="big">${pv.name || (pv.fresh ? 'ปูทาง ' + pv.fresh + ' ช่อง' : 'เดินตามทางเดิม')}${pv.wood ? `<span>${pic('wood')}${pv.wood}</span>` : ''}</div><small>${[pv.water && 'มีสะพาน ' + pv.water + ' ช่อง', pv.get && 'ตัดไม้ระหว่างทางได้ ' + pv.get, pv.stop >= 0 && '<b class="bad">ไม้พอแค่ ' + pv.stop + ' ช่องแรก</b>', f && `<b class="bad">ผ่านเขต${f.name}</b>`].filter(Boolean).join(' · ') || 'แตะที่เดิมอีกครั้งเพื่อไปทันที'}</small></div>`; }
  B.innerHTML = `<div class="row">${h}<button class="btn sec" id="g-no">${pv.camp ? 'ดูที่อื่นก่อน' : 'ยกเลิก'}</button><button class="btn go" id="g-ok">${pv.camp ? pic('wood') + Z.COST.camp + ' ตั้งแคมป์' : 'ไปกัน'}</button></div>`;
  $('#g-no').onclick = () => { pv = null; bar(); play('click'); }; $('#g-ok').onclick = confirm;
}
function confirm() { const p = pv; if (!p) return; play('click'); if (p.camp) { const q = Z.camp(s); pv = null; bar(); if (!q.ok) return toast(q.why); play('done'); dust(q.at[0] + .5, q.at[1] + .5, 16); reveal(q.seen); hud(); save(); toast('แคมป์พร้อมแล้ว แพ้เมื่อไรจะกลับมาตั้งหลักที่นี่', 'gd'); return; } travel(p.path, p.after); }
const box = (px, py, x, y, w, h, z = 0) => { const [a, b] = G.iso(x, y, z); return Math.abs(px - a) < w && py < b + 8 && py > b - h; };
function tapFoe(k) {
  if (Z.reach(s, k)) return ask(`เปิดศึกจากที่สูง`, `${Z.FOES[k].name} จะวิ่งขึ้นมาหา และเริ่มศึกโดย HP หายไป 18%`, 'เปิดศึก', () => battle(k));
  const f = Z.FOES[k]; propose(...f.at, false, null, 'บุก' + f.name);
}
function tap(sx, sy) {
  if (mode === 'battle') return tapFight(sx, sy); if (mode !== 'map' || !$('#modal').hidden) return; if (walk) { walk.stop = true; return; } if (busy) return;
  const [px, py] = G.screenToWorld(sx, sy);
  for (const [k, L] of Object.entries(packs)) for (const a of L) if (Z.seen(s, a.x | 0, a.y | 0) && box(px, py, a.x, a.y, a.key === 'golem' ? 34 : 18, a.key === 'golem' ? 78 : 50)) return tapFoe(k);
  if (Z.seen(s, ...Z.SHRINE) && box(px, py, Z.SHRINE[0] + .5, Z.SHRINE[1] + .5, 60, 120)) return shrine();
  if (s.camp && box(px, py, s.camp[0] + .5, s.camp[1] + .5, 34, 50, G.zAt(s.camp[0] + .5, s.camp[1] + .5))) return toCamp();
  let [a, b] = G.tileAt(px, py, 1); if (Z.cell(a | 0, b | 0) !== 'h') [a, b] = G.tileAt(px, py); let x = Math.floor(a), y = Math.floor(b);
  if (pv && !pv.camp && pv.x === x && pv.y === y) return confirm();
  if (!(Z.seen(s, x, y) && Z.road(s, x, y))) { let best = null; for (const [i, k] of Z.ENT) { if (s.gone[i] || k.startsWith('bush')) continue; const [u, v] = Z.xy(i); if (Z.seen(s, u, v) && box(px, py, u + .5, v + .5, 15, Z.ROCK.includes(k) ? 24 : 58) && (!best || u + v > best[0] + best[1])) best = [u, v, k]; } if (best) [x, y] = best; }
  const e = Z.seen(s, x, y) && Z.ent(s, x, y); if (e && !Z.ROCK.includes(e) && !e.startsWith('bush')) { if (pv && pv.x === x && pv.y === y) return confirm(); if (Math.abs(s.x - x) + Math.abs(s.y - y) === 1) return chop(x, y); return propose(x, y, true, () => chop(x, y), 'ไปตัดต้นไม้'); }
  if (!Z.seen(s, x, y) && y < 8 && x > 6 && x < 20) [x, y] = Z.GATE; if (x === s.x && y === s.y) { pv = null; bar(); return; } propose(x, y);
}
function shrine() { if (Z.canLight(s)) return light(); if (s.lit) return toast('ศาลาส่องแสงอยู่ หมอกจางหมดแล้ว'); const [x, y] = Z.SHRINE; for (const q of [[x, y + 2], [x + 2, y], [x - 1, y + 2], [x + 2, y - 1], [x - 2, y], [x, y - 2], [x - 2, y - 1], [x - 1, y - 2]]) if (Z.kind(s, ...q) && Z.plan(s, ...q)) return propose(...q, false, () => Z.canLight(s) && light(), 'ไปที่ศาลา'); toast('ต้องหาทางเข้าไปใกล้กว่านี้'); }
const toCamp = () => Z.atCamp(s) ? rest() : propose(s.camp[0], s.camp[1], true, () => { if (Z.tired(s)) rest(); });
async function rest() { if (busy) return; if (!Z.tired(s)) return toast('ทุกคนแข็งแรงดีอยู่แล้ว'); const q = Z.rest(s); if (!q.ok) return toast(q.why); busy = true; $('#fade').classList.add('on'); await wait(700); $('#fade').classList.remove('on'); busy = false; play('heal'); heroes.forEach(h => motes(h.x, h.y)); toast(q.food ? 'พักหายดี ใช้อาหาร ' + q.food : 'จับปลากินริมน้ำ หายดีโดยไม่ใช้อาหาร', 'gd'); hud(); save(); }
async function light() {
  busy = true; pv = null; bar(); const t0 = s.seen.slice(); if (!Z.light(s)) { busy = false; return; } play('win'); shake = 6; const [x, y] = Z.SHRINE; for (let i = 0; i < 5; i++) motes(x + .5 + rnd(-1, 1), y + .5 + rnd(-1, 1)); wave = [x, y, 0]; reveal([...t0.keys()].filter(i => !t0[i])); hud(); save(); await wait(4200); wave = null; busy = false; finish();
}

/* ---------------------------------------------------------------- สู้บนแผนที่ */
const HP = { golem: 74, toad: 30, shroom: 34, monkey: 42 }, SIGN = { hit: 'rush', snipe: 'eye', poison: 'poison', wind: 'time', heavy: 'hammer', slam: 'hammer', open: 'hp', guard: 'guard' };
const unit = q => bt.U.get(q);
function slots(k) {
  const L = heroes[0], F = packs[k], high = bt.F.edge.high, f = Z.FOES[k].at, dx = f[0] + .5 - L.x, dy = f[1] + .5 - L.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, used = [];
  const mid = high ? [L.x + ux * .9, L.y + uy * .9] : [L.x + ux * Math.min(d * .5, 2), L.y + uy * Math.min(d * .5, 2)];
  const spot = (a, b, z) => { let best = null; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = mid[0] + i * .5, y = mid[1] + j * .5; if (!walkable(x, y) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < (z || 1.02))) continue; const v = Math.hypot(x - a, y - b) + Math.abs(G.zAt(x, y) - (high ? 1 : G.zAt(L.x, L.y))) * 1.6; if (!best || v < best[2]) best = [x, y, v]; } const q = best || [a, b]; used.push(q); return [q[0], q[1]]; };
  const at = (a, b) => [mid[0] + ux * a - uy * b, mid[1] + uy * a + ux * b], boss = F.some(a => a.key === 'golem');
  const order = R.alive(bt.F.b, 0); order.forEach((u, i) => { unit(u.id).slot = spot(...at([-1.15, -2.1, -2.1][i], [0, 1.45, -1.45][i])); }); R.alive(bt.F.b, 1).forEach((u, i) => { unit(u.id).slot = spot(...at(boss ? [1.5, 1.7][i] : [1.15, 2, 2][i], boss ? [-.3, 2][i] : [0, 1.45, -1.45][i]), u.boss ? 1.2 : 0); }); return mid;
}
async function battle(k) {
  if (mode === 'battle') return; mode = 'battle'; busy = true; pv = null; bar(); document.body.dataset.mode = 'battle'; G.audio.mood('battle'); play('warn'); const F = Z.fight(s, k), U = new Map(); bt = { F, U, cmd: {}, pin: null, auto: false, pause: false, left: 0, len: 1, on: true, quit: false, moving: true };
  $('#tags').innerHTML = ''; for (const u of F.b.u) { const a = u.side ? packs[k][+u.id.slice(1)] : heroes.find(h => h.job === u.job); a.u = u; a.to = null; a.v = 4.6; a.dead = false; a.a = 1; a.hpv = u.hp; a.shv = u.sh; a.tag = el('div', 'tag' + (u.side ? ' foe' : '') + (u.boss ? ' boss' : ''), '<b></b><i class="bar"><s></s><em></em></i><span class="stt"></span>'); $('#tags').append(a.tag); U.set(u.id, a); }
  const mid = slots(k), [cx, cy] = G.iso(...mid, G.zAt(...mid)); hold = [cx, cy]; zoomTo(true); $('#bt-name').textContent = Z.FOES[k].name; banner(F.edge.high ? 'เปิดศึกจากที่สูง' : 'ปะทะ'); let far = 0; for (const a of U.values()) { a.to = a.slot; const d = Math.hypot(a.x - a.slot[0], a.y - a.slot[1]); a.v = Math.max(4.6, d / 1.1); far = Math.max(far, d / a.v); } orders();
  await wait(Math.max(850, far * 1000 + 120)); for (const a of U.values()) { a.to = null; if (X.fast) [a.x, a.y] = a.slot; } const e = F.edge, say = [e.high && 'ยิงจากที่สูง HP ศัตรู −18%', e.charm && 'ยันต์เปิดเกราะ HP ศัตรู −18%', e.camp && 'ใกล้แคมป์ ทีมได้เกราะเริ่มศึก'].filter(Boolean); if (say.length) { toast(say.join(' · '), 'gd'); for (const a of U.values()) if (a.u.side && (e.high || e.charm)) sparks(a, 8); }
  facing(); bt.moving = false; const b = F.b; tip('fight', 'ทีมตีเองเป็นจังหวะ อ่านป้ายเหนือหัวศัตรู แล้วสั่งก่อนแถบเวลาหมด');
  while (!b.over && !bt.quit) {
    const it = R.alive(b, 1).map(u => u.intent), big = it.includes('slam') || it.includes('heavy'); if (big) { play('warn'); if (tip('big', 'ศัตรูจะทุบหนัก กด “ตั้งรับ” ก่อนแถบหมด')) { bt.pause = true; } }
    if (bt.auto) { const c = R.auto(b); bt.cmd = c.plan === 'skill' ? { who: c.who } : { plan: c.plan }; bt.pin = c.pin; } orders(); await countdown(bt.auto ? 700 : big ? 2600 : 1900); if (bt.quit) break;
    const c = bt.cmd; bt.cmd = {}; bt.acting = true; const st = Z.beat(b, { ...c, pin: bt.pin }); if (c.plan) banner(R.PLANS[c.plan].name); orders(); await act(st); bt.acting = false; if (!R.alive(b, 1).some(u => u.id === bt.pin)) bt.pin = null; for (const a of U.values()) { a.hpv = a.u.hp; a.shv = a.u.sh; if (a.u.hp > 0 && a.anim !== 'idle') a.anim = 'idle'; } facing();
  }
  await wait(500); await done(bt.quit ? 'flee' : b.over);
}
const countdown = ms => new Promise(r => { if (X.fast) return r(); bt.left = bt.len = ms; let p = performance.now(); const k = () => { const n = performance.now(); if (!bt) return r(); if (!bt.pause && !document.hidden) bt.left -= Math.min(100, n - p); p = n; $('#beat s').style.width = Math.max(0, bt.left / bt.len * 100) + '%'; bt.left <= 0 || bt.quit ? r() : requestAnimationFrame(k); }; k(); });
function facing() { const A = [...bt.U.values()].filter(a => a.u.hp > 0); for (const a of A) { let n = null; for (const q of A) if (q.u.side !== a.u.side) { const d = Math.hypot(q.x - a.x, q.y - a.y); if (!n || d < n[1]) n = [q, d]; } if (n) turn(a, n[0].x - a.x, n[0].y - a.y); } }
const tween = (ms, f) => new Promise(r => { if (X.fast) { f(1); return r(); } const t0 = performance.now(), k = () => { const q = Math.min(1, (performance.now() - t0) / ms); f(q); q < 1 ? requestAnimationFrame(k) : r(); }; k(); });
/** ทุกคนออกท่าซ้อนกัน ไม่รอคิวทีละคน */
async function act(L) { const J = []; for (const q of L) { J.push(one(q)); await wait(q.t === 'act' ? (q.sk === 'slam' || q.sk === 'heavy' ? 480 : 270) : 200); } await Promise.all(J); await wait(120); }
async function frames(a, z0, z1, ms) { for (let f = z0; f <= z1; f++) { a.anim = 'attack'; a.f = f; await wait(ms); } }
async function one(q) {
  if (q.t === 'plan') { play('guard'); for (const g of q.tg) unit(g.id).shv = g.sh; return; }
  if (q.t === 'psn') { for (const g of q.tg) { const a = unit(g.id); a.hpv = g.hp; num(a, g.d, 'psn'); if (g.ko) fall(a); } return; }
  if (q.t !== 'act') return; const a = unit(q.id), u = a.u, tg = q.tg.map(g => unit(g.id)); if (a.dead) return;
  if (!u.side && q.sk) { say(a, R.JOBS[u.job].skill.name, 'skill'); play('guard'); await wait(180); } if (q.self) a.shv = q.self.sh;
  if (u.side && ['wind', 'open', 'guard'].includes(q.sk)) { say(a, R.INTENT[q.sk][0], q.sk === 'open' ? 'good' : 'bad'); play(q.sk === 'wind' ? 'warn' : 'guard'); return; }
  if (q.heal) { const w = tg[0], g = q.tg[0]; turn(a, w.x - a.x, w.y - a.y); await frames(a, 0, 3, 60); w.hpv = g.hp; motes(w.x, w.y); num(w, '+' + g.heal, 'heal'); play('heal'); await frames(a, 4, 5, 60); if (!a.dead) a.anim = 'idle'; return; } if (!tg.length) return;
  const all = q.sk === 'slam', big = all || q.sk === 'heavy' || q.sk === 'pierce', w = tg[0], far = u.ranged || (u.key === 'golem' && q.sk === 'snipe'); if (big && u.side) say(a, R.INTENT[q.sk][0], 'bad'); turn(a, w.x - a.x, w.y - a.y);
  if (far) { await frames(a, 0, 2, big ? 85 : 60); a.f = 3; const p = shot(a, w, u.job === 'spear' ? 'spear' : u.key === 'shroom' ? 'spore' : u.job === 'heal' || u.key === 'golem' ? 'orb' : 'rock'); await wait(50); a.f = 4; await p; hurt(q.tg[0], big); a.f = 5; await wait(90); }
  else if (all) { await tween(300, z => { a.anim = 'attack'; a.f = 2; a.oy = -Math.sin(z * 3.14) * 30; }); a.oy = 0; a.f = 4; shake = 9; play('big'); dust(a.x, a.y, 24); for (const g of q.tg) hurt(g, true); await wait(260); }
  else {
    const x0 = a.x, y0 = a.y, d = Math.hypot(w.x - x0, w.y - y0) || 1, r = Math.max(0, d - (u.boss || w.u.boss ? 1.15 : .72)) / d, x1 = x0 + (w.x - x0) * r, y1 = y0 + (w.y - y0) * r; a.run = true; await tween(Math.min(320, 90 + d * 90), z => { a.x = G.lerp(x0, x1, z); a.y = G.lerp(y0, y1, z); }); a.run = false; if (a.dead) return;
    a.anim = 'attack'; a.f = 1; await wait(big ? 170 : 60); a.f = 3; await wait(50); a.f = 4; slash(a, w, big); if (big) dust(w.x, w.y, 9); hurt(q.tg[0], big); await wait(130); a.f = 5; await wait(60); if (a.dead) return;
    const s1 = [G.lerp(a.slot[0], x1, .35), G.lerp(a.slot[1], y1, .35)], ok = walkable(...s1); a.anim = 'idle'; const [x2, y2] = ok ? s1 : a.slot; await tween(180, z => { a.x = G.lerp(x1, x2, z); a.y = G.lerp(y1, y2, z); });
  }
  if (!a.dead) a.anim = 'idle';
}
function hurt(g, big) {
  const a = unit(g.id); a.hpv = g.hp; a.shv = g.sh || 0; play(big ? 'big' : 'hit'); a.flash = .09; sparks(a, big ? 14 : 8); num(a, (g.g >= g.d ? 'กัน ' : '') + g.d, (a.u.side ? '' : 'me') + (g.g >= g.d ? ' blk' : '')); if (g.mark) say(a, 'ถูกทำเครื่องหมาย', 'good'); if (g.psn) say(a, 'ติดพิษ', 'bad'); shake = Math.max(shake, big ? 6 : 2);
  if (g.ko) return fall(a); if (a.anim === 'idle') { a.anim = 'hurt'; a.f = 0; setTimeout(() => { if (a.anim === 'hurt') a.anim = 'idle'; }, 190); }
}
function fall(a) { a.dead = true; a.anim = 'ko'; a.f = 0; a.hpv = 0; play('big'); if (a.u.side) tween(700, z => { a.a = 1 - Math.max(0, z - .4) / .6; }); }
async function shot(a, w, k) { const h = a.key === 'golem' ? 40 : 22, p = { k, t: 0, d: 9, a: [a.x, a.y, h], b: [w.x, w.y, w.key === 'golem' ? 38 : 20], q: 0 }; fx.push(p); play('throw'); await tween(170 + Math.hypot(a.x - w.x, a.y - w.y) * 26, z => { p.q = z; }); p.d = 0; }
async function done(res) {
  const { F } = bt, k = F.k, o = Z.settle(s, F, res); play(res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'throw'); if (res === 'win') banner('ผ่านแล้ว'); await wait(700); $('#tags').innerHTML = '';
  if (res === 'win') delete packs[k]; else { spawnFoes(); }
  if (res !== 'win') { $('#fade').classList.add('on'); await wait(420); if (res === 'flee') { [s.x, s.y] = s.safe || Z.GATE; } place(s.x, s.y); $('#fade').classList.remove('on'); }
  for (const h of heroes) { h.u = null; h.dead = false; h.anim = 'idle'; h.a = 1; h.ox = h.oy = 0; h.to = null; } bt = null; hold = null; busy = false; mode = 'map'; document.body.dataset.mode = 'map'; G.audio.mood('home'); zoomTo(false); follow = true;
  if (res === 'win') { heroes.forEach((h, i) => { h.v = 3; h.to = [s.x + .5 + [0, -.6, .2][i], s.y + .5 + [0, .2, -.6][i]]; }); toast(Z.FOES[k].name + 'แตกแล้ว  ไม้ +' + o.gain.wood + '  อาหาร +' + o.gain.food, 'gd'); trail = []; if (F.b.u.some(u => !u.side && !u.hp)) toast('คนที่ล้มลุกขึ้นได้แล้ว แต่ยังเจ็บ พาไปพักก่อน'); }
  else if (res === 'lose') card(`<h2>ทีมหมดแรง</h2><p class="c">${o.back === 'camp' ? 'เพื่อนพยุงกันกลับมาตั้งหลักที่แคมป์ ทุกคนฟื้นมาอย่างน้อยครึ่งหนึ่ง' : 'ถอยกลับถึงหมู่บ้าน ทุกคนหายดีแล้ว'} ทางที่ปูไว้ยังอยู่ครบ</p><p class="c">${k === 'golem' ? 'ตั้งรับตอนมันจะทุบทั้งทีม เร่งบุกตอนเกราะเปิด และลองเปิดศึกจากเนินข้าง ๆ' : 'ตั้งรับตอนลิงจะทุบหนัก แตะเห็ดพิษเพื่อเล็งก่อน หรืออ้อมไปข้ามลำธารตรงอื่น'}</p>`, [['ลองใหม่', null, 'go']]); else toast('ถอยออกมาแล้ว บาดแผลยังอยู่');
  hud(); save();
}
function tapFight(sx, sy) { if (!bt || bt.moving) return; let best = null; for (const a of bt.U.values()) { if (a.u.hp <= 0) continue; const [x, y] = pos(a, (HP[a.key] || 48) * .5), d = Math.hypot(sx - x, sy - y) / (a.u.boss ? 1.7 : 1); if (d < 34 && (!best || d < best[1])) best = [a, d]; } if (!best) return; const a = best[0], u = a.u; if (u.side) { bt.pin = bt.pin === u.id ? null : u.id; play('click'); } else if (!bt.acting) { const f = R.alive(bt.F.b, 0)[0], r = R.swapFront(bt.F.b, u.id); if (r.ok) { const A = unit(f.id), q = A.slot; A.slot = a.slot; a.slot = q; A.to = A.slot; a.to = a.slot; play('throw'); orders(); } else if (r.why) toast(r.why); } }
/* แผงคำสั่ง */
function orders() {
  if (!bt) return; const b = bt.F.b, c = bt.cmd, off = bt.auto || bt.moving; $('#heroes').innerHTML = b.u.filter(u => !u.side).sort((x, y) => x.pos - y.pos).map(u => { const j = R.JOBS[u.job], no = u.hp <= 0 || u.cd || off; return `<button class="hero${u.hp <= 0 ? ' ko' : ''}${c.who === u.id ? ' on' : ''}" data-id="${u.id}" ${no ? 'disabled' : ''} title="${j.skill.desc}"><img src="assets/ui/${face(u.job)}.png" alt=""><span class="nm">${u.name}</span><span class="bar"><s style="width:${u.hp / u.max * 100}%"></s></span><span class="sk">${u.hp <= 0 ? 'หมดแรง' : u.cd ? 'อีก ' + u.cd + ' จังหวะ' : pic('skill') + j.skill.name}</span></button>`; }).join('');
  for (const e of document.querySelectorAll('#heroes .hero')) e.onclick = () => order({ who: e.dataset.id }); for (const k of ['rush', 'guard']) { $('#p-' + k).classList.toggle('on', c.plan === k); $('#p-' + k).disabled = off; }
  $('#beat span').textContent = bt.auto ? 'ทีมตัดสินใจเอง' : c.plan ? 'จังหวะหน้า: ' + R.PLANS[c.plan].name : c.who ? 'จังหวะหน้า: ' + R.JOBS[b.u.find(u => u.id === c.who).job].skill.name : 'จังหวะหน้า: ตีปกติ'; $('#b-pause').setAttribute('aria-pressed', bt.pause); $('#b-pause').textContent = bt.pause ? 'สู้ต่อ' : 'หยุดคิด'; $('#b-auto').setAttribute('aria-pressed', bt.auto);
  $('#bt-tip').innerHTML = R.alive(b, 1).map(u => `<span>${pic(SIGN[u.intent])}<b>${u.name}</b> ${R.INTENT[u.intent][1]}</span>`).join(''); document.body.style.setProperty('--cmd', $('#cmd').offsetHeight + 'px');
}
function order(c) { if (!bt || bt.auto) return; const same = c.plan && bt.cmd.plan === c.plan || c.who && bt.cmd.who === c.who; bt.cmd = same ? {} : c; play('click'); if (bt.pause && !same) bt.pause = false; orders(); }

/* ---------------------------------------------------------------- เอฟเฟกต์ */
const pos = (a, h = 0) => { const [x, y] = G.iso(a.x, a.y, a.z); return G.worldToScreen(x + a.ox, y + a.oy - h); };
const add = (cls, txt, p, ms) => { const e = el('div', cls, txt); e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; $('#tags').append(e); setTimeout(() => e.remove(), ms); };
const num = (a, txt, cls = '') => add('num ' + cls, txt, pos(a, (HP[a.key] || 48) * .75 + rnd(-6, 6)), 950), say = (a, txt, cls = '') => add('say ' + cls, txt, pos(a, (HP[a.key] || 48) + 18), 1100), float = (x, y, txt, cls) => add('num ' + cls, txt, G.worldToScreen(...G.iso(x, y, G.zAt(x, y) + .8)), 950);
const banner = txt => { const e = el('div', 'plan-banner', txt); $('#bt').append(e); setTimeout(() => e.remove(), 900); };
const dust = (x, y, n) => { const [px, py] = G.iso(x, y, G.zAt(x, y)); for (let i = 0; i < n; i++) fx.push({ k: 'puff', x: px + rnd(-22, 22), y: py + rnd(-8, 8), vx: rnd(-26, 26), t: 0, d: rnd(.35, .6) }); };
const sparks = (a, n) => { const [px, py] = G.iso(a.x, a.y, a.z), y = py - (HP[a.key] || 46) * .45; for (let i = 0; i < n; i++) { const q = rnd(0, 6.28), v = rnd(30, 95); fx.push({ k: 'bit', x: px, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, c: ['#fff', '#fff4a4', '#fdb23c'][i % 3], t: 0, d: .32 }); } };
const motes = (x, y) => { const [px, py] = G.iso(x, y, G.zAt(x, y)); for (let i = 0; i < 10; i++) fx.push({ k: 'mote', x: px + rnd(-16, 16), y: py - rnd(0, 24), t: -i * .04, d: .8 }); };
const slash = (a, w, big) => { const [px, py] = G.iso(w.x, w.y, w.z), [qx, qy] = G.iso(a.x, a.y, a.z); fx.push({ k: 'slash', x: px, y: py - 22, q: Math.atan2(py - qy, px - qx), big, t: 0, d: .18 }); };
function drawFx(c, f) {
  if (f.t < 0) return; const q = f.t / f.d;
  if (f.k === 'puff') { c.globalAlpha = .75 * (1 - q); c.fillStyle = '#e6d3ac'; const r = 3 + q * 6; c.beginPath(); c.ellipse(f.x + f.vx * f.t | 0, f.y - q * 8 | 0, r, r * .7, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (f.k === 'bit') { c.fillStyle = f.c; c.fillRect(f.x + f.vx * f.t | 0, f.y + f.vy * f.t + 120 * f.t * f.t | 0, 2, 2); }
  else if (f.k === 'mote') { c.fillStyle = q < .5 ? '#ccfce6' : '#62dcbe'; const y = f.y - q * 26 | 0, x = f.x | 0; c.fillRect(x, y - 2, 1, 5); c.fillRect(x - 2, y, 5, 1); }
  else if (f.k === 'slash') { c.strokeStyle = `rgba(255,255,255,${1 - q * .7})`; c.lineWidth = f.big ? 6 : 3; c.beginPath(); c.arc(f.x - Math.cos(f.q) * 10, f.y - Math.sin(f.q) * 10, f.big ? 28 : 20, f.q - 1.3, f.q - 1.3 + (.4 + q * 2.2)); c.stroke(); }
  else if (f.a) {
    const [x0, y0] = G.iso(f.a[0], f.a[1], G.zAt(f.a[0], f.a[1])), [x1, y1] = G.iso(f.b[0], f.b[1], G.zAt(f.b[0], f.b[1])), x = G.lerp(x0, x1, f.q), h = Math.sin(f.q * 3.14) * (f.k === 'spear' ? 7 : 16), y = G.lerp(y0 - f.a[2], y1 - f.b[2], f.q) - h;
    if (f.k === 'spear') { c.save(); c.translate(x | 0, y | 0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.fillStyle = '#3b2028'; c.fillRect(-17, -2, 32, 4); c.fillStyle = '#d3aa68'; c.fillRect(-16, -1, 26, 2); c.fillStyle = '#e8f0ee'; c.fillRect(10, -2, 7, 4); c.restore(); }
    else if (f.k === 'orb') { G.glow(c, x, y, 15, '110,255,210', 1); c.fillStyle = '#f4fff6'; c.fillRect((x | 0) - 2, (y | 0) - 2, 5, 5); } else { const [o, i] = f.k === 'spore' ? ['#6b4796', '#bd92d6'] : ['#2e3044', '#b3bab9']; c.fillStyle = o; c.beginPath(); c.arc(x | 0, y | 0, 4, 0, 7); c.fill(); c.fillStyle = i; c.fillRect((x | 0) - 2, (y | 0) - 2, 3, 3); }
  }
}

/* ---------------------------------------------------------------- วาด */
const sheet = k => ATLAS.fight[k] ? 'fight' : 'people';
function drawActor(c, a) {
  const [px, py] = G.iso(a.x, a.y, a.z), x = px + a.ox, y = py + a.oy, f = bt && a.u; let k = a.anim, n = a.f; if (k !== 'attack' && k !== 'hurt' && k !== 'ko' && (a.to || a.run)) { k = 'walk'; n = Math.floor(t * 11 + a.ph) % 6; } else if (k === 'work') n = Math.floor(t * 9) % 6; else if (k === 'idle') { n = Math.floor(t * 3.2 + a.ph) % 4; if (f && !a.u.side) k = 'bidle'; if (f && a.u.side && !a.dead && !bt.acting && a.u.intent === 'wind') { k = 'attack'; n = 2; } }
  let d = a.dir; if (k === 'work' && d > 1) d = d === 2 ? 1 : 0; let id = `${a.key}.${k}.${d}.${n}`; if (!ATLAS[sheet(id)][id]) id = `${a.key}.walk.${d}.0`; c.globalAlpha = a.a; if (f && a.u.side && a.u.intent === 'wind' && !bt.acting && !a.dead) G.glow(c, x, y - 26, 34, '255,90,50', .5 + .3 * Math.sin(t * 9)); c.globalAlpha = a.a; G.spr(c, sheet(id), id, x, y, a.flash > 0); c.globalAlpha = 1;
  if (f && a.shv > 0 && !a.dead) { const r = a.u.boss ? 44 : 22; c.strokeStyle = 'rgba(150,236,255,.85)'; c.fillStyle = 'rgba(110,210,255,.16)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x | 0, y - r | 0, r, r * 1.15, 0, 0, 7); c.fill(); c.stroke(); }
}
const PATHK = (x, y) => { const r = (a, b) => Z.road(s, a, b) || (a === 15 && b >= 4 && b < 9); return (r(x + 1, y) ? 1 : 0) | (r(x, y + 1) ? 2 : 0) | (r(x - 1, y) ? 4 : 0) | (r(x, y - 1) ? 8 : 0); };
function draw() {
  const V = G.view, z = G.cam.z, c = G.begin(z), sx = shake && !G.reduced ? Math.round(rnd(-.5, .5) * shake) : 0, ox = Math.round(G.cam.x - V.dw / z / 2) + sx, oy = Math.round(G.cam.y - V.dh / z / 2);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#7690ae'; c.fillRect(0, 0, V.w, V.h); c.setTransform(1, 0, 0, 1, -ox, -oy); for (const [i, j] of near(0)) { const q = chunks[`${i}${j}`]; if (q && q.img) c.drawImage(q.img, i * CH, j * CH); }
  c.setTransform(1, 0, 0, 1, 0, 0); G.water(c, ox, oy, t); c.setTransform(1, 0, 0, 1, -ox, -oy);
  const on = (x, y, m = 90) => x > ox - m && x < ox + V.w + m && y > oy - m && y < oy + V.h + m * 1.6, L = [], A = [...heroes, ...Object.values(packs).flat()], feet = A.filter(a => !a.dead).map(a => { const [x, y] = G.iso(a.x, a.y, a.z); return [x, y, a.key === 'golem' ? 44 : 20]; }), put = (sh, k, x, y, d = 0, shade = true, hide = 0) => { const [px, py] = G.iso(x, y, G.zAt(x, y)); if (!on(px, py, 130)) return; if (shade && ATLAS[sh][k + '_s']) G.spr(c, sh, k + '_s', px, py); const veil = hide && feet.some(([a, b, w]) => Math.abs(a - px) < hide + w && py > b - 2 && py < b + (hide > 40 ? 110 : 62)); L.push([x + y + d, () => { if (veil) c.globalAlpha = bt ? .3 : .45; G.spr(c, sh, k, px, py); c.globalAlpha = 1; }]); };
  for (const [x, y] of PATH) { const [px, py] = G.iso(x + .5, y + .5); G.spr(c, 'world', 'path' + (x === 15 ? 10 : y === 1 ? 1 : 8), px, py); }
  for (const i in s.road) { const [x, y] = Z.xy(+i), [px, py] = G.iso(x + .5, y + .5, G.zAt(x + .5, y + .5)); if (!on(px, py)) continue; const m = PATHK(x, y); if (Z.cell(x, y) === 'w') L.push([x + y + .2, () => G.spr(c, 'things', (m & 5) && !(m & 10) ? 'plank~' : 'plank', ...G.iso(x + .5, y + .5))]); else G.spr(c, 'world', 'path' + m, px, py); }
  if (mode === 'map') for (const k in packs) { const f = Z.FOES[k]; if (!Z.seen(s, ...f.at)) continue; const [px, py] = G.iso(f.at[0] + .5, f.at[1] + .5); c.strokeStyle = 'rgba(226,84,60,.8)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.lineDashOffset = -t * 7; c.beginPath(); c.ellipse(px, py, f.r * 45.2, f.r * 22.6, 0, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(226,84,60,.10)'; c.fill(); }
  if (pv && !pv.camp) pv.path.forEach(([x, y], i) => { const k = Z.kind(s, x, y), bad = pv.stop >= 0 && i >= pv.stop, h = G.zAt(x + .5, y + .5); G.diamond(c, x, y, h); c.fillStyle = bad ? 'rgba(210,60,50,.45)' : k === 'road' ? 'rgba(255,244,190,.28)' : k === 'water' ? 'rgba(255,190,80,.62)' : 'rgba(255,214,92,.5)'; c.fill(); if (i === pv.path.length - 1) { c.strokeStyle = '#fff4a4'; c.lineWidth = 2; c.stroke(); } });
  if (pv && pv.camp) { G.diamond(c, ...pv.at, G.zAt(pv.at[0] + .5, pv.at[1] + .5)); c.fillStyle = 'rgba(120,240,190,.5)'; c.fill(); }
  for (const [k, x, y] of HOME) put('world', k, x, y); { const [px, py] = G.iso(15.5, 6.4); L.push([18.4, () => G.spr(c, 'world', 'bridge', px, py)]); }
  for (const [i, k] of Z.ENT) { if (s.gone[i]) continue; const [x, y] = Z.xy(i); if (rv[i] > 0) put(k === 'boulder' ? 'things' : 'world', k, x + .5, y + .5, 0, true, Z.ROCK.includes(k) || k.startsWith('bush') ? 0 : 16); }
  Z.ITEMS.forEach((q, i) => { const [x, y] = q.at; if (!s.seen[Z.id(x, y)]) return; if (!s.took[i]) { put('things', q.k, x + .5, y + .5); const [px, py] = G.iso(x + .5, y + .5, G.zAt(x + .5, y + .5)); L.push([99, () => { const b = Math.sin(t * 3 + i) * 2 | 0; c.fillStyle = '#3b2028'; c.fillRect(px - 4, py - 48 + b, 8, 8); c.fillStyle = '#fad65c'; c.fillRect(px - 3, py - 47 + b, 6, 6); }]); } else if (q.k === 'chest') put('things', 'chest1', x + .5, y + .5); });
  put('things', 'sign', 16.5, 8.7); if (packs.monkey) put('world', 'camp', Z.FOES.monkey.at[0] + 2, Z.FOES.monkey.at[1] + 2.2);
  { const [x, y] = Z.SHRINE; put('things', s.lit ? 'shrine1' : 'shrine', x + .5, y + .5, 1.2, true, 46); if (s.lit) { const [px, py] = G.iso(x + .5, y + .5); L.push([199, () => G.glow(c, px, py - 38, 90, '120,255,210', .55 + .2 * Math.sin(t * 2))]); } }
  if (s.camp) { const [x, y] = s.camp; put('things', 'tent.' + (Math.floor(t * 8) % 4), x + .5, y + .5); const [px, py] = G.iso(x + .5, y + .5, G.zAt(x + .5, y + .5)); G.spr(c, 'things', 'tent_s', px, py); L.push([198, () => G.glow(c, px, py + 14, 46, '255,150,60', .35 + .08 * Math.sin(t * 9))]); }
  c.fillStyle = 'rgba(16,14,40,.34)'; for (const a of A) { const [px, py] = G.iso(a.x, a.y, a.z), w = a.key === 'golem' ? 30 : 13; c.globalAlpha = a.a; c.beginPath(); c.ellipse(px, py, w, w * .45, 0, 0, 7); c.fill(); L.push([a.x + a.y + (a.z > .5 ? 1 : 0), () => drawActor(c, a)]); } c.globalAlpha = 1;
  if (bt && bt.pin && unit(bt.pin)) { const a = unit(bt.pin), [px, py] = G.iso(a.x, a.y, a.z), w = (a.u.boss ? 36 : 18) + Math.sin(t * 6) * 2; c.strokeStyle = '#ffd24a'; c.lineWidth = 2; c.beginPath(); c.ellipse(px, py, w, w * .5, 0, 0, 7); c.stroke(); }
  for (const q of L.sort((a, b) => a[0] - b[0])) q[1](); for (const f of fx) drawFx(c, f); drawFog(c, ox, oy); G.end(z);
}
/** ป้ายที่ลอยเหนือหมอก: รังศัตรูที่ได้กลิ่น และป้ายศาลา */
const mark = {};
function marks() {
  const put = (k, show, x, y, h, txt, cls = '') => { let e = mark[k]; if (!show) { if (e) { e.remove(); delete mark[k]; } return; } if (!e || !e.isConnected) { e = mark[k] = el('div', 'mark ' + cls); $('#tags').append(e); } if (e.dataset.k !== txt) { e.dataset.k = txt; e.innerHTML = txt; } const [a, b] = G.worldToScreen(...G.iso(x + .5, y + .5, h)); e.style.transform = `translate(${a}px,${b}px) translate(-50%,-100%)`; };
  for (const k of Object.keys(Z.FOES)) { const f = Z.FOES[k], sn = Z.seen(s, ...f.at), smell = Z.has(s, 'sling') && Math.hypot(s.x - f.at[0], s.y - f.at[1]) < 17; put(k, mode === 'map' && packs[k] && (sn || smell), ...f.at, k === 'golem' ? 2.6 : 1.9, sn ? f.name : 'ได้กลิ่น' + f.name, sn ? '' : 'fogy'); }
  put('shrine', mode === 'map' && !s.lit && Z.seen(s, ...Z.SHRINE), ...Z.SHRINE, 3.3, 'ศาลาธารหมอก', 'good'); put('camp', mode === 'map' && s.camp, ...(s.camp || [0, 0]).slice(0, 2), 1.9, 'แคมป์', 'good');
}
function tags() {
  if (!bt) return; const dense = R.alive(bt.F.b, 1).length > 1; $('#tags').classList.toggle('dense', dense); const front = R.alive(bt.F.b, 0)[0];
  for (const a of bt.U.values()) {
    const u = a.u, e = a.tag, [x, y] = pos(a, (HP[a.key] || 48) + 4); e.hidden = a.dead || a.a < .5; e.style.transform = `translate(${Math.max(34, Math.min(innerWidth - 34, x))}px,${Math.max(100, y)}px) translate(-50%,-100%)`; const k = [a.hpv, u.intent, bt.acting, u.psn, u.mark, front === u, bt.pin === u.id].join(); if (a.tk === k) continue; a.tk = k;
    e.querySelector('s').style.width = a.hpv / u.max * 100 + '%'; e.querySelector('em').textContent = a.hpv; e.querySelector('b').innerHTML = u.side && !bt.acting ? `<span class="int ${u.intent}">${pic(SIGN[u.intent])}<span>${R.INTENT[u.intent][0]}</span></span>` : ''; e.querySelector('.stt').innerHTML = [u.psn > 0 && 'พิษ', u.mark > 0 && 'เครื่องหมาย', front === u && 'แนวหน้า'].filter(Boolean).join(' · ');
  }
}

/* ---------------------------------------------------------------- หน้าจอ */
function toast(m, c) { const e = el('div', c, m); $('#toasts').append(e); while ($('#toasts').children.length > (mode === 'battle' ? 1 : 2)) $('#toasts').firstChild.remove(); setTimeout(() => e.remove(), 2600 + m.length * 22); }
const seenTip = {}; function tip(k, m) { try { if (localStorage.getItem('rx-' + k)) return false; localStorage.setItem('rx-' + k, 1); } catch (e) { if (seenTip[k]) return false; } seenTip[k] = 1; toast(m, 'gd'); return true; }
let last = '';
function hud() {
  if (!s) return; const [a, b] = Z.goal(s), r = [['wood', s.wood], ['food', s.food]]; $('#res').innerHTML = r.map(([k, n]) => `<div class="r">${pic(k)}${n}</div>`).join('') + (s.charm && !s.beat.golem ? `<div class="r">${pic('charm')}<small>ยันต์</small></div>` : ''); if (last !== a) { last = a; const q = $('#quest'); q.classList.remove('new'); void q.offsetWidth; q.classList.add('new'); } $('#quest').innerHTML = `<div class="t">${a}</div><small>${b}</small>`;
  const at = s.camp && Z.atCamp(s), why = Z.canCamp(s); $('#party').innerHTML = `<div class="team">${s.team.map(j => `<span class="${s.hp[j] < .4 ? 'low' : ''}">${pic(face(j))}<i class="bar"><s style="width:${s.hp[j] * 100}%"></s></i></span>`).join('')}</div>` + (s.wood < Z.COST.water ? '<button class="btn sec" id="a-gather">เก็บกิ่งไม้</button>' : '') + (s.camp ? at ? `<button class="btn" id="a-rest" ${Z.tired(s) ? '' : 'disabled'}>${s.camp[2].water ? 'พัก' : pic('food') + Z.COST.rest + ' พัก'}</button>` : '<button class="btn sec" id="a-camp">กลับแคมป์</button>' : `<button class="btn ${why ? 'sec' : ''}" id="a-tent">${pic('wood')}${Z.COST.camp} ตั้งแคมป์</button>`);
  const on = (i, f) => { const e = $(i); if (e) e.onclick = () => { if (!busy && mode === 'map') f(); }; }; on('#a-rest', rest); on('#a-camp', toCamp); on('#a-gather', async () => { busy = true; heroes[0].anim = 'work'; await wait(1100); heroes[0].anim = 'idle'; busy = false; const n = Z.gather(s); play('collect'); float(s.x + .5, s.y + .5, '+' + n + ' ไม้', 'heal'); hud(); save(); });
  on('#a-tent', () => { const w = Z.canCamp(s); if (w) { play('no'); return toast(w); } play('click'); const p = Z.campSpot(s); pv = { camp: true, at: p, site: Z.site(s, ...p) }; bar(); });
}
function card(h, B) { const m = $('#modal'); m.hidden = false; m.innerHTML = `<div class="dlg wood">${h}<div class="act"></div></div>`; B.forEach(([txt, f, c]) => { const e = el('button', 'btn ' + (c || 'sec'), txt); e.onclick = () => { play('click'); m.hidden = true; if (f) f(); }; m.querySelector('.act').append(e); }); m.querySelector('.act .btn').focus({ preventScroll: true }); }
const ask = (a, b, ok, f) => card(`<h2>${a}</h2><p class="c">${b}</p>`, [[ok, f, 'go'], ['ยังก่อน']]);
let pick = ['guard', 'spear', 'heal'];
function choose() {
  mode = 'title'; document.body.dataset.mode = 'title'; const m = $('#modal'); m.hidden = false; const show = () => {
    m.innerHTML = `<div class="dlg wood wide"><h2>เลือกสามคนออกสำรวจ</h2><p class="c">แต่ละคนช่วยเรื่องเดินทางไม่เหมือนกัน</p><div class="sc"><div class="crew">${Object.entries(Z.TEAM).map(([j, q]) => `<button class="pp${pick.includes(j) ? ' on' : ''}" data-j="${j}" aria-pressed="${pick.includes(j)}">${pic(face(j))}<span><b>${q.name} <small>${R.JOBS[j].name}</small></b><small>${q.out}</small></span></button>`).join('')}</div></div><div class="act"><button class="btn go" id="go" ${pick.length === 3 ? '' : 'disabled'}>${pick.length === 3 ? 'ออกจากหมู่บ้าน' : 'เลือกอีก ' + (3 - pick.length) + ' คน'}</button></div></div>`;
    for (const e of m.querySelectorAll('.pp')) e.onclick = () => { const j = e.dataset.j; G.audio.start(); play('click'); if (pick.includes(j)) pick = pick.filter(q => q !== j); else { if (pick.length > 2) pick.shift(); pick.push(j); } show(); }; $('#go').onclick = () => { G.audio.start(); m.hidden = true; begin(); }; }; show();
}
function begin() { setup(Z.newTrip(pick)); heroes.forEach((h, i) => { h.x = 15.5 + (i - 1) * .2; h.y = 3.4 - i * .8; h.v = 2.6; h.to = [15.5 + [0, -.6, .2][i], 9.5 + [0, .2, -.6][i]]; }); play('done'); setTimeout(() => tip('go', 'แตะพื้นที่มองเห็นตรงขอบหมอก แล้วกด “ไปกัน”'), 900); }
function title() {
  const d = stored(); document.body.dataset.mode = mode = 'title'; if (d) s = d; else s = Z.newTrip(pick); const keep = s; setup(s); s = keep; document.body.dataset.mode = mode = 'title'; const m = $('#modal'); m.hidden = false; m.className = 'clear still';
  m.innerHTML = `<div class="title"><h1>เผ่าริมธาร</h1><p>ต้นแบบแผนที่เปิด: ปูทางออกจากหมู่บ้าน ฝ่าหมอก แล้วสู้กันตรงนั้นเลย</p><div class="act">${d ? '<button class="btn go" id="t-on">เล่นต่อ</button><button class="btn sec" id="t-new">เริ่มใหม่</button>' : '<button class="btn go" id="t-new">ออกสำรวจ</button>'}</div></div>`; const off = f => () => { G.audio.start(); play('click'); m.className = ''; m.hidden = true; f(); };
  if (d) $('#t-on').onclick = off(() => { mode = 'map'; document.body.dataset.mode = 'map'; hud(); }); else try { localStorage.removeItem(KEY); } catch (e) {} $('#t-new').onclick = off(choose);
}
function finish() {
  const q = s.stat, mm = Math.floor(q.t / 60), ss = String(Math.floor(q.t % 60)).padStart(2, '0'); card(`<h2>ศาลาธารหมอกสว่างแล้ว</h2><p class="c">หมอกทั้งโซนจางหาย ทางไกลออกไปยังมีแม่น้ำอีกสาย</p><div class="loot"><span>${mm}:${ss}<small>เวลา</small></span><span>${q.tiles}<small>ช่องทาง</small></span><span>${q.wood}<small>ไม้ที่ใช้</small></span><span>${q.fights}<small>ศึก</small></span></div><p class="c">${s.beat.monkey ? '' : 'รอบนี้คุณอ้อมรังลิงโคลนได้ '}ลองทีมอื่นหรือตั้งแคมป์คนละที่ จะได้เส้นทางต่างไป</p>`, [['เดินเล่นต่อ', null, 'go'], ['ลองทีมอื่น', choose]]);
}
const menu = () => card('<h2>เมนู</h2><p class="c">หน้านี้เป็นต้นแบบ แยกจากเกมจริง ไม่ยุ่งกับหมู่บ้านที่เล่นอยู่</p>', [['เล่นต่อ', null, 'go'], ['เริ่มใหม่ทั้งหมด', () => { if (walk) walk.stop = true; const f = () => busy ? setTimeout(f, 60) : choose(); f(); }]]);

/* ---------------------------------------------------------------- กล้องและลูป */
const baseZ = b => { const V = G.view, w = innerWidth; return Math.max(G.minZoom(), Math.round(V.dw / (b ? (w < 560 ? 300 : 600) : w < 560 ? 500 : 820))); };
let zu = 0; const zoomTo = b => { G.cam.z = Math.max(G.minZoom(), baseZ(b) + (b ? 0 : zu)); G.cam.set = true; G.clampCam(); };
function centre(snap, dt = 0) { let x, y; const L = heroes[0]; if (hold) { [x, y] = hold; y += Math.max(0, ($('#cmd').offsetHeight - 70) * G.view.dpr / G.cam.z / 2); } else { [x, y] = G.iso(L.x, L.y, L.z); y -= 10; if (pv && !pv.camp) { const [a, b] = G.iso(pv.path.at(-1)[0], pv.path.at(-1)[1]); x += (a - x) * .3; y += (b - y) * .3; } if (mode === 'title') y += 40; } const k = snap ? 1 : 1 - Math.pow(.004, dt); G.cam.x += (x - G.cam.x) * k; G.cam.y += (y - G.cam.y) * k; G.clampCam(); }
let prev = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; if (!s || document.hidden) return; t += dt; if ((mode === 'map' && $('#modal').hidden || mode === 'battle') && !s.lit) s.stat.t += dt; shake *= Math.pow(.002, dt); if (shake < .4) shake = 0; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d);
  for (const a of heroes) { go(a, dt); a.flash = Math.max(0, a.flash - dt); a.z += (G.zAt(a.x, a.y) - a.z) * Math.min(1, dt * 14); }
  for (const L of Object.values(packs)) for (const a of L) { a.flash = Math.max(0, a.flash - dt); a.z += (G.zAt(a.x, a.y) - a.z) * Math.min(1, dt * 14); if (go(a, dt) || bt) continue; a.nap -= dt; if (a.nap < 0) { a.nap = rnd(1.5, 5); a.v = 1.1; const q = [a.post[0] + rnd(-.7, .7), a.post[1] + rnd(-.7, .7)]; if (walkable(...q)) a.to = q; } }
  if (wave) wave[2] += dt * 16; fogTick(dt); if (follow || hold) centre(false, dt); for (const [i, j] of near(160)) chunk(i, j); draw(); marks(); tags(); $('#b-back').hidden = mode !== 'map' || follow || !!pv;
}
/* นิ้วและเมาส์: ลาก บีบ แตะ */
const P = new Map(); let drag = null, pinch = 0;
function pointers() {
  const c = $('#cv'); c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch (q) {} drag = P.size === 1 ? { x: e.clientX, y: e.clientY, cx: G.cam.x, cy: G.cam.y, far: false } : null; pinch = P.size === 2 ? gap() : 0; });
  c.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2 && pinch && mode === 'map') { const q = gap() / pinch; if (q > 1.3 || q < .77) { zoom(q > 1 ? 1 : -1); pinch = gap(); } return; } if (!drag || mode === 'battle') return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) < 9) return; drag.far = true; if (mode !== 'map') return; follow = false; const k = G.view.dpr / G.cam.z; G.cam.x = drag.cx - dx * k; G.cam.y = drag.cy - dy * k; G.clampCam(); });
  const up = e => { const d = drag; P.delete(e.pointerId); if (d && !d.far && e.type === 'pointerup') tap(e.clientX, e.clientY); drag = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'map') zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
}
const gap = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, zoom = d => { const z = G.cam.z; zu = Math.max(G.minZoom() - baseZ(), Math.min(3, zu + d)); zoomTo(false); if (z === G.cam.z) return; };

async function boot() {
  G.initCanvas($('#cv')); makeFog(); const L = { world: 'assets/world.webp', people: 'assets/people.webp', things: 'explore/art/things.webp', fight: 'explore/art/fight.webp', watermask: 'explore/art/water.webp' }; let n = 0; const all = Object.entries(L), step = () => { $('#load-b').style.width = 4 + ++n / (all.length + 1) * 96 + '%'; };
  await Promise.all(all.map(([k, u]) => image(u).then(i => { G.img[k] = i; step(); }))); pointers(); title(); zoomTo(false); centre(true); await Promise.all(near(0).map(([i, j]) => chunks[`${i}${j}`]?.p || chunk(i, j))); step(); $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 400); requestAnimationFrame(tick);
}
addEventListener('resize', () => { G.resize(); if (s) { zoomTo(mode === 'battle'); if (bt) orders(); centre(true); } });
$('#s-in').onclick = () => zoom(1); $('#s-out').onclick = () => zoom(-1); $('#s-snd').onclick = e => e.currentTarget.setAttribute('aria-pressed', G.audio.toggle()); $('#s-snd').setAttribute('aria-pressed', G.audio.on); $('#s-menu').onclick = () => { if (mode === 'map') menu(); }; $('#b-back').onclick = () => { follow = true; };
$('#p-rush').onclick = () => order({ plan: 'rush' }); $('#p-guard').onclick = () => order({ plan: 'guard' }); $('#b-pause').onclick = () => { if (bt) { bt.pause = !bt.pause; orders(); } }; $('#b-auto').onclick = () => { if (bt) { bt.auto = !bt.auto; bt.pause = false; bt.cmd = {}; orders(); } }; $('#b-quit').onclick = () => { if (bt && !bt.moving && !bt.acting) { bt.quit = true; } else if (bt) toast('รอให้จบจังหวะนี้ก่อน'); };
addEventListener('keydown', e => { if (e.key === ' ' && bt && !e.target.closest?.('button')) { bt.pause = !bt.pause; orders(); } else if (e.key === 'Enter' && pv && !e.target.closest?.('button')) confirm(); else if (e.key === 'Escape' && pv) { pv = null; bar(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) G.audio.stop(); else if (s && mode !== 'title') G.audio.start(); });
Object.assign(X, { state: () => s, mode: () => mode, bt: () => bt, busy: () => busy, pv: () => pv, setup, travel, propose, confirm, battle, order, light, toCamp, loaded: () => Object.values(chunks).filter(c => c.img).length, screen: (x, y) => G.worldToScreen(...G.iso(x + .5, y + .5, G.zAt(x + .5, y + .5))), look: (x, y) => { follow = false; [G.cam.x, G.cam.y] = G.iso(x, y); G.clampCam(); }, tapFoe });
boot().catch(e => { $('#load-t').textContent = e.message + ' ลองโหลดหน้าใหม่อีกครั้ง'; console.error(e); });
})();
