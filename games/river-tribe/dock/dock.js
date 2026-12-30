/* ต้นแบบท่าเรือ (ขั้นที่ 3): วาดทะเลสาบ เดินทีม ล่องแพและเรือใหญ่ เรือโจร และสู้กันบนเรือ  กติกาอยู่ใน dock/rules.js
   หน้าทดลองแยก เซฟแยก ไม่ถูกแพ็กขึ้นเว็บจริง */
(function () {
'use strict';
const G = window.G, M = window.LAKE, Z = window.Dock, R = window.Rules, N = Z.N;
const $ = q => document.querySelector(q), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const wait = ms => new Promise(r => setTimeout(r, X.fast ? 0 : ms)), pic = k => `<img src="assets/ui/${k}.png" alt="">`, play = k => G.audio.play(k), rnd = (a, b) => a + Math.random() * (b - a);
const KEY = 'river-dock-1', X = window.DockGame = { fast: false };
let s = null, t = 0, mode = 'load', heroes = [], packs = {}, fx = [], pv = null, walk = null, follow = true, shake = 0, bt = null, hold = null, wave = null, busy = false;
const face = j => `f_${j}${Z.TEAM[j].look}`;

/* ---------------------------------------------------------------- โหลด: ภาพหลักก่อน แล้วโหลดแผ่นพื้นทีละผืนเมื่อกล้องเข้าใกล้ */
const image = src => new Promise((ok, no) => { let left = 4; const go = () => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => --left ? setTimeout(go, (4 - left) * 700) : no(new Error('โหลดภาพไม่ได้: ' + src)); i.src = src; }; go(); });
const CH = M.ch, NX = Math.ceil(M.w / CH), NY = Math.ceil(M.h / CH), chunks = X.chunks = {};
function chunk(i, j) { const k = `${i}${j}`; if (i < 0 || j < 0 || i >= NX || j >= NY || chunks[k]) return chunks[k]; chunks[k] = { img: null }; return chunks[k].p = image(`world/art/lake/g${k}.webp`).then(im => { chunks[k].img = im; }, () => { delete chunks[k]; }); }
function near(pad) { const V = G.view, z = G.cam.z, w = V.dw / z / 2 + pad, h = V.dh / z / 2 + pad, L = []; for (let j = Math.max(0, (G.cam.y - h) / CH | 0); j <= Math.min(NY - 1, (G.cam.y + h) / CH | 0); j++) for (let i = Math.max(0, (G.cam.x - w) / CH | 0); i <= Math.min(NX - 1, (G.cam.x + w) / CH | 0); i++) L.push([i, j]); return L; }

const WL = -.14, PIER = .2;
G.zAt = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); return Z.cell(X, Y) === 'w' && s && Z.road(s, X, Y) ? Z.pierAt(s, X, Y) ? PIER : .15 : 0; };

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
    let k = (val(i, j) * (1 - f) + val(i + 1, j) * f) * (1 - g) + (val(i, j + 1) * (1 - f) + val(i + 1, j + 1) * f) * g;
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

/* ---------------------------------------------------------------- ตัวละครและเรือ  a.on = เรือที่ยืนอยู่ */
const actor = (key, x, y, o) => Object.assign({ key, x, y, z: 0, dir: 1, anim: 'idle', f: 0, ph: Math.random() * 6, a: 1, flash: 0, ox: 0, oy: 0, to: null, v: 4.4 }, o);
const turn = (a, dx, dy) => { if (Math.hypot(dx, dy) > .02) a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); };
function go(a, dt) { if (!a.to) return false; const dx = a.to[0] - a.x, dy = a.to[1] - a.y, d = Math.hypot(dx, dy), k = a.v * dt; if (d <= k) { a.x = a.to[0]; a.y = a.to[1]; a.to = null; return false; } turn(a, dx, dy); a.x += dx / d * k; a.y += dy / d * k; return true; }
const walkable = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), c = Z.cell(X, Y), e = Z.ent(s, X, Y); return c !== 'x' && (c !== 'w' || Z.road(s, X, Y)) && (!e || e.startsWith('bush')) && !Z.solid(X, Y); };
const boats = {}, DECK = { raft: .02, ship: .22, pir: .18 }, HERO = [[0, 0], [-.6, .2], [.2, -.6]];
/** ที่ยืนบนเรือตามแนวหัวเรือ: ยืนฝั่งหน้าจอของใบเรือเสมอ */
const STAND = { raft: [[.4, .05], [-.28, .42], [-.2, -.42]], ship: [[1.05, 0], [.62, .2], [.62, -.24]], pir: [[.55, 0], [.2, .2], [.75, -.2]] }, SEAT = [[-.55, .26], [-.55, -.26], [-.95, .22], [-.95, -.22], [-.2, .28], [-.2, -.28]];
const turnTo = (b, dx, dy) => { if (Math.abs(dx) + Math.abs(dy) > .02) b.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); };
const deck = (b, [u, v]) => { const f = b.dir > 1 ? -1 : 1, [a, c] = [[1, 0], [0, 1], [-1, 0], [0, -1]][b.dir]; return [b.x + a * u * f - c * v, b.y + c * u * f + a * v]; };
const vessel = (kind, x, y) => ({ kind, x: x + .5, y: y + .5, dir: 1, to: null, v: 4, ph: Math.random() * 6, wake: 0 });
/** ให้เรือบนจอตรงกับสภาพ: เรือของเราและเรือโจร */
function fleet(snap) {
  for (const k of ['raft', 'ship']) { const b = s[k]; if (!b) { delete boats[k]; continue; } if (!boats[k] || snap) { const d = boats[k] ? boats[k].dir : 1; boats[k] = vessel(k, b.x, b.y); boats[k].dir = d; } }
  for (const k of Z.SEA) { const p = s.sea[k]; if (!Z.alive(s, k) || s.beat[k] != null) { delete boats[k]; delete packs[k]; continue; } if (!boats[k] || snap) boats[k] = vessel('pir', p.x, p.y); if (!packs[k]) packs[k] = Z.FOES[k].foes.map((q, i) => actor(q, p.x, p.y, { foe: k, on: k, seat: STAND.pir[i] })); }
}
const steer = v => { for (const k of Z.SEA) { const b = boats[k], p = s.sea[k]; if (!b) continue; const q = [p.x + .5, p.y + .5]; if (Math.hypot(b.x - q[0], b.y - q[1]) > .05) { b.to = q; b.v = Math.max(v, Math.hypot(b.x - q[0], b.y - q[1]) * 2.2); } } };
function spawnFoes() {
  packs = {}; for (const [k, f] of Object.entries(Z.FOES)) if (!f.sea && Z.alive(s, k)) packs[k] = f.foes.map((q, i) => { const o = k === 'lair' ? [[1.9, 1.4], [2.7, 0], [.2, 2.4]][i] : [0, 0], a = actor(q, f.at[0] + .5 + o[0], f.at[1] + .5 + o[1], { foe: k, v: 1.1, nap: rnd(1, 4) }); a.post = [a.x, a.y]; return a; }); fleet(true);
}
function place(x, y) { heroes.forEach((h, i) => { h.on = s.on; h.seat = s.on && STAND[s.on][i]; if (!s.on) { h.x = x + .5 + HERO[i][0]; h.y = y + .5 + HERO[i][1]; } h.to = null; h.anim = 'idle'; }); trail = []; }
let trail = [];
function setup(d) {
  s = d; mode = 'map'; document.body.dataset.mode = 'map'; bt = null; pv = null; walk = null; busy = false; wave = null; fx = []; $('#tags').innerHTML = ''; for (const k in boats) delete boats[k]; heroes = s.team.map(j => actor(j + Z.TEAM[j].look, 0, 0, { job: j })); spawnFoes(); place(s.x, s.y);
  rv.fill(0); anim = []; for (let i = 0; i < N * N; i++) if (s.seen[i]) rv[i] = 1; paintFog(0, 0, FW, FH); centre(true); hud(); save();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Z.pack(s))); } catch (e) {} };
const stored = () => { try { return Z.unpack(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };

/* ---------------------------------------------------------------- เดินทาง: ปูทาง ขึ้นเรือ ล่อง ขึ้นฝั่ง */
const WORK = { road: 0, ground: .14, water: .5, tree: .7 };
const settleBoat = async b => { while (b && b.to && !X.fast) await wait(16); if (X.fast) for (const k in boats) if (boats[k].to) { [boats[k].x, boats[k].y] = boats[k].to; boats[k].to = null; } };
async function travel(path, after) {
  if (busy) return; busy = true; pv = null; bar(); follow = true; const me = walk = { stop: false }, L = heroes[0]; let hit = null, end = null, count = 0;
  for (const m of path) {
    if (me.stop && !(s.on === 'raft' && Z.rapid(s.x, s.y) && count++ < 6)) break; const from = [s.x, s.y], [x, y] = m.to, k = m.m === 'step' ? Z.kind(s, x, y) : null; if (m.m === 'step') { if (!k) { toast('ทางนี้ไปไม่ได้แล้ว'); break; } if (k !== 'road') { turn(L, x - s.x, y - s.y); L.anim = 'work'; if (k === 'tree') { play('hammer'); setTimeout(() => play('hammer'), 330); } await wait(WORK[k] * 1000); } }
    const was = s.on, q = Z.move(s, m); L.anim = 'idle'; if (!q.ok) { toast(q.why, 'bad'); play('no'); break; } reveal(q.seen); steer(s.on === 'raft' ? 3.4 : 3.8);
    if (m.m === 'step') {
      if (q.fresh) { play(k === 'water' ? 'hammer' : 'place'); dust(x + .5, y + .5, k === 'ground' ? 4 : 9); } if (q.got) float(x + .5, y + .5, '+' + q.got + ' ไม้', 'heal');
      L.v = k === 'road' ? 5 : 3.4; L.to = [x + .5, y + .5]; trail.push(from); if (trail.length > 6) trail.shift(); heroes.forEach((h, i) => { if (!i) return; const p = trail[trail.length - i] || [s.x, s.y]; h.v = L.v * 1.08; h.to = [p[0] + .5 + (i - 1.5) * .5, p[1] + .5 - (i - 1.5) * .5]; }); hud(); while (L.to && !X.fast) await wait(16); if (X.fast) { heroes.forEach(h => { if (h.to) [h.x, h.y] = h.to; h.to = null; }); await settleBoat(); }
    } else if (m.m === 'board') {
      const b = boats[m.by]; play('place'); if (q.load) toast('ขนลังลงเรือ ' + q.load + ' ลัง', 'gd'); turnTo(b, x - from[0], y - from[1]); await Promise.all(heroes.map((h, i) => hop(h, deck(b, STAND[m.by][i]), i * 90))); heroes.forEach((h, i) => { h.on = m.by; h.seat = STAND[m.by][i]; h.to = null; }); hud(); tip('sail-' + m.by, m.by === 'raft' ? 'แพถูกน้ำเชี่ยวพัดไปตามลูกศรหนึ่งช่องทุกจังหวะ เล็งเผื่อไว้ด้วย' : 'เรือใหญ่ไม่กลัวน้ำเชี่ยว แต่ฝีพายกินเสบียงตามระยะทาง');
    } else if (m.m === 'sail') {
      const b = boats[m.by], v = m.by === 'raft' ? 3.4 : 3.8; b.wake = 1; if (q.via || q.hit) { b.v = v * 1.3; b.to = [m.step[0] + .5, m.step[1] + .5]; turnTo(b, m.step[0] - from[0], m.step[1] - from[1]); await settleBoat(b); if (q.via) { b.v = 5.5; b.to = [x + .5, y + .5]; splash(b.x, b.y, 3); } } else { b.v = v; b.to = [x + .5, y + .5]; turnTo(b, x - from[0], y - from[1]); } await settleBoat(b); if (X.fast) await settleBoat();
      if (q.hit) { shake = 8; play('big'); splash(b.x, b.y, 16); float(b.x, b.y, q.wreck ? 'แพแตก' : 'ชนแก่ง', ''); } if (q.crate) { play('collect'); float(b.x, b.y, 'ได้ลัง ' + Z.boat(s).load + '/' + Z.ROOM[s.on], 'heal'); splash(q.crate[0] + .5, q.crate[1] + .5, 5); } if (q.full) tip('full', 'เรือเต็มแล้ว เอาลังไปลงที่ท่าก่อน'); if (q.weak) { toast('เสบียงหมด ฝีพายพายได้ช้าลง โจรจะตามทัน', 'bad'); play('warn'); } hud(); if (q.wreck) { end = q.wreck; break; }
    } else {
      const b = boats[was]; b.wake = 0; heroes.forEach(h => { [h.x, h.y] = deck(b, h.seat); h.on = null; h.seat = null; }); play('place'); trail = []; await Promise.all(heroes.map((h, i) => hop(h, [x + .5 + HERO[i][0] * .7, y + .5 + HERO[i][1] * .7], i * 90))); if (q.fix) toast('ซ่อมแพที่ท่าแล้ว', 'gd'); if (q.bank) { play('win'); toast('ส่งลังเข้าคลัง ' + q.bank + ' ลัง', 'gd'); } hud(); if (q.goal) { save(); walk = null; busy = false; return finish(q.goal); }
    }
    if (q.item) found(q.item); if (q.home) { play('heal'); toast([q.home.heal && 'ทุกคนหายดี', q.home.food && 'เสบียง +' + q.home.food, q.home.wood && 'ไม้ +' + q.home.wood].filter(Boolean).join('  '), 'gd'); hud(); }
    if (q.foe) { hit = q.foe; break; } if (alarm(q.sea)) me.stop = true;
  }
  if (s.on) boats[s.on].wake = 0; walk = null; busy = false; save(); hud(); if (end) return sunk(end); if (hit) { await settleBoat(boats[hit]); return battle(hit); } if (Z.canLight(s)) return light(); const z = path.at(-1); if (after && (!z || s.x === z.to[0] && s.y === z.to[1])) after();
}
/** กระโดดขึ้นลงเรือ */
async function hop(h, [x, y], ms) { await wait(ms); const x0 = h.x, y0 = h.y; h.on = null; turn(h, x - x0, y - y0); h.run = true; await tween(300, z => { h.x = G.lerp(x0, x, z); h.y = G.lerp(y0, y, z); h.oy = -Math.sin(z * 3.14) * 20; }); h.oy = 0; h.run = false; }
function alarm(q) { if (!q) return false; if (q.spot) { play('warn'); const b = boats[q.spot]; if (b) add('say bad', 'เห็นแล้ว', G.worldToScreen(...G.iso(b.x, b.y, 2.2)), 1200); toast('เรือโจรเห็นเราแล้ว หลบเข้ากอกก ลงน้ำเชี่ยว ขึ้นฝั่ง หรือสู้', 'bad'); return true; } if (q.lost) toast('เรือโจรเลิกตามแล้ว', 'gd'); return false; }
async function sunk(o) { busy = true; $('#fade').classList.add('on'); await wait(520); fleet(true); place(s.x, s.y); follow = true; centre(true); $('#fade').classList.remove('on'); busy = false; play('lose'); hud(); save(); card(`<h2>แพแตกเพราะชนแก่ง</h2><p class="c">ทุกคนว่ายกลับมาถึงท่าได้ครบ ${o.lost ? 'เสียลังบนแพไป ' + o.lost + ' ลัง' : 'ไม่มีของเสียหาย'} ต่อแพใหม่ได้ที่ท่า</p><p class="c">ดูลูกศรในน้ำเชี่ยว แล้วเริ่มข้ามจากเหนือน้ำให้ห่างก้อนหิน</p>`, [['เข้าใจแล้ว', null, 'go']]); }
function found(q) {
  const g = [q.wood && 'ไม้ +' + q.wood, q.food && 'อาหาร +' + q.food].filter(Boolean).join('  '); play(q.k === 'chest' || q.part ? 'win' : 'collect'); motes(q.at[0] + .5, q.at[1] + .5); hud(); if (q.part) { const n = Z.parts(s); return card(`<h2>ได้${q.k === 'sail' ? 'ใบเรือ' : 'หางเสือ'}แล้ว</h2><p class="c">${n < 2 ? 'ชิ้นส่วนเรือใหญ่ 1 จาก 2 ' + (q.k === 'sail' ? 'หางเสืออยู่เกาะตะวันออก หลังน้ำเชี่ยว' : 'ใบเรืออยู่เกาะใกล้ฝั่งบ้าน') : 'ครบสองชิ้นแล้ว กลับไปซ่อมเรือใหญ่ที่ลานอู่ ใช้ไม้ ' + Z.COST.ship}</p>`, [['ไปต่อ', null, 'go']]); } toast(({ logs: 'เจอกองไม้', berry: 'เจอพุ่มผลไม้', chest: 'เปิดหีบโจร' })[q.k] + '  ' + g, 'gd');
}
function chop(x, y) { const L = heroes[0]; if (busy) return; busy = true; turn(L, x - s.x, y - s.y); L.anim = 'work'; play('hammer'); setTimeout(() => play('hammer'), 340); wait(720).then(() => { L.anim = 'idle'; busy = false; const n = Z.chop(s, x, y); if (n) { dust(x + .5, y + .5, 9); float(x + .5, y + .5, '+' + n + ' ไม้', 'heal'); play('collect'); } hud(); save(); }); }
/** จอดรอหนึ่งจังหวะ */
async function hang() { if (busy) return; const q = Z.idle(s); if (!q.ok) { play('no'); return toast(q.why); } busy = true; play('click'); reveal(q.seen); steer(3.4); await wait(320); if (X.fast) await settleBoat(); busy = false; hud(); save(); if (q.foe) { await settleBoat(boats[q.foe]); return battle(q.foe); } alarm(q.sea); }

/* ---------------------------------------------------------------- แตะแผนที่ */
const BY = { road: 'เดินบก', raft: 'ล่องแพ', ship: 'เรือใหญ่' };
function whyNot(x, y) {
  if (!Z.seen(s, x, y)) return 'ไปทางนั้นต่อไม่ได้ ลองเปิดหมอกรอบ ๆ ก่อน'; const wet = Z.cell(x, y) === 'w', apart = !wet && Z.landOf(x, y) !== Z.landOf(s.x, s.y); if (Z.cell(x, y) === 'x') return 'ตรงนั้นไปไม่ได้';
  if (!s.on && (wet || apart) && !s.raft && !s.ship) return s.docks.length ? 'ต้องข้ามน้ำ ต่อแพที่ท่าก่อน' : 'ต้องข้ามน้ำ สร้างท่าเรือแล้วต่อแพก่อน'; if (s.on === 'ship' && !wet) return 'เรือใหญ่จอดได้เฉพาะที่ท่า ใช้แพ หรือมาสร้างท่าที่ฝั่งนั้นก่อน'; if (Z.main(x, y) || !s.ship && Z.landOf(x, y) === Z.landOf(...Z.PORT.foot)) return 'สายน้ำใหญ่แรงเกินแพ ต้องใช้เรือใหญ่'; if (Z.solid(x, y) || !wet && !apart && !s.on && !Z.kind(s, x, y)) return 'ตรงนั้นไปไม่ได้'; return s.on ? 'น้ำพาไปไม่ถึงตรงนั้น ลองอ้อมจากเหนือน้ำ' : 'ไปไม่ถึง ลองเปิดหมอกรอบ ๆ ก่อน';
}
function propose(x, y, near, after, name) {
  $('#toasts').innerHTML = '';
  const L = Z.options(s, x, y, near); if (!L.length) { if (Math.abs(s.x - x) + Math.abs(s.y - y) <= (near ? 1 : 0)) { if (after) after(); return; } play('no'); return toast(whyNot(x, y)); }
  if (L[0].fog) { after = null; name = name ? 'มุ่งไปทาง' + name.replace(/^(บุก|ไปที่|ไป)/, '') : 'มุ่งหน้าเข้าหมอก'; } if (!L[0].path.length) { if (after) after(); return; } play('click'); const p = L[0]; if (L.length === 1 && !p.fresh && !p.foe && !p.pirate && !p.hit && !p.food) return travel(p.path, after);
  L.sort((a, b) => a.cost - b.cost); pv = { L, i: 0, x, y, near, after, name }; bar(); if (L.length > 1) tip('pick', 'ไปได้หลายทาง แตะแถบด้านบนเพื่อเทียบทางบกกับทางน้ำ');
}
const cur = () => pv && pv.L && pv.L[pv.i];
function bar() {
  const B = $('#placebar'); B.hidden = !pv; if (!pv) return; let h;
  if (pv.dock) h = '<div class="d"><div class="big">สร้างท่าเรือตรงนี้</div><small>ต่อแพ พักทีม และเก็บลังได้ที่ท่า เรือใหญ่จอดได้เฉพาะที่ท่า</small></div>';
  else {
    const p = cur(), f = p.foe && Z.FOES[p.foe], ship = p.by === 'ship' && !s.on && p.path.some(q => q.m === 'board'), tabs = pv.L.length > 1 ? `<div class="ways" role="tablist">${pv.L.map((q, i) => `<button role="tab" aria-selected="${i === pv.i}" data-w="${i}">${BY[q.by]}<small>${q.path.length} ช่อง${q.wood ? ' · ไม้ ' + q.wood : ''}${q.food ? ' · เสบียง ' + q.food : ''}</small></button>`).join('')}</div>` : '';
    const note = [p.water && 'ต่อสะพาน ' + p.water + ' ช่อง', p.get && 'ตัดไม้ระหว่างทางได้ ' + p.get, p.stop >= 0 && `<b class="bad">ไม้พอแค่ ${p.stop} ช่องแรก</b>`, p.rapid && p.by === 'raft' && 'ผ่านน้ำเชี่ยว ' + p.rapid + ' ช่อง', p.main && 'ข้ามสายน้ำใหญ่ กินเสบียงสองเท่า ' + p.main + ' ช่อง', p.hit && `<b class="bad">ชนแก่ง ${p.hit} ครั้ง</b>`, p.food > s.food && '<b class="bad">เสบียงไม่พอ ฝีพายจะช้าลง</b>', p.pirate && '<b class="bad">ผ่านเขตเรือโจร</b>', f && `<b class="bad">ผ่านเขต${f.name}</b>`].filter(Boolean).join(' · ');
    h = `<div class="d">${tabs}<div class="big">${pv.name || (p.by === 'road' ? p.fresh ? 'ปูทาง ' + p.fresh + ' ช่อง' : 'เดินตามทางเดิม' : (p.by === 'raft' ? 'ล่องแพ ' : 'แล่นเรือใหญ่ ') + p.sail + ' ช่อง')}${p.wood ? `<span>${pic('wood')}${p.wood}</span>` : ''}${p.food ? `<span>${pic('food')}${p.food}</span>` : ''}</div><small>${note || (p.by === 'road' ? 'ทางบกปลอดภัยจากเรือโจร' : 'น้ำนิ่งตลอดทาง')}</small>${ship ? `<div class="rows"><b>ฝีพาย</b>${[2, 4, 6].map(n => `<button data-r="${n}" aria-pressed="${s.rowers === n}">${n} คน</button>`).join('')}<small>${Z.ROW[s.rowers].name}</small></div>` : ''}</div>`;
  }
  B.innerHTML = `<div class="row">${h}<button class="btn sec" id="g-no">${pv.dock ? 'ดูที่อื่นก่อน' : 'ยกเลิก'}</button><button class="btn go" id="g-ok">${pv.dock ? pic('wood') + Z.COST.dock + ' สร้างท่า' : 'ไปกัน'}</button></div>`;
  for (const e of B.querySelectorAll('[data-w]')) e.onclick = () => { pv.i = +e.dataset.w; play('click'); bar(); }; for (const e of B.querySelectorAll('[data-r]')) e.onclick = () => { s.rowers = +e.dataset.r; play('click'); const by = cur().by, L = Z.options(s, pv.x, pv.y, pv.near); if (L.length) { L.sort((a, b) => a.cost - b.cost); pv.L = L; pv.i = Math.max(0, L.findIndex(q => q.by === by)); } bar(); };
  $('#g-no').onclick = () => { pv = null; bar(); play('click'); }; $('#g-ok').onclick = confirm;
}
function confirm() { const p = pv; if (!p) return; play('click'); if (p.dock) { const q = Z.dock(s); pv = null; bar(); if (!q.ok) return toast(q.why); play('done'); for (const c of q.at.tiles) dust(c[0] + .5, c[1] + .5, 10); reveal(q.seen); hud(); save(); toast('ท่าเรือพร้อมแล้ว ต่อแพได้เลย', 'gd'); return; } travel(p.L[p.i].path, p.after); }
const box = (px, py, x, y, w, h, z = 0) => { const [a, b] = G.iso(x, y, z); return Math.abs(px - a) < w && py < b + 8 && py > b - h; };
function tap(sx, sy) {
  if (mode === 'battle') return tapFight(sx, sy); if (mode !== 'map' || !$('#modal').hidden) return; if (walk) { walk.stop = true; return; } if (busy) return; const [px, py] = G.screenToWorld(sx, sy), at = p => [p[0] + .5, p[1] + .5];
  for (const k of ['heron', 'lair']) for (const a of packs[k] || []) if (Z.seen(s, a.x | 0, a.y | 0) && box(px, py, a.x, a.y, 18, a.key === 'heron' ? 66 : 48)) return propose(...Z.FOES[k].at, true, null, 'บุก' + Z.FOES[k].name);
  for (const k of Z.SEA) { const b = boats[k]; if (b && shown(k) && box(px, py, b.x, b.y, 34, 56)) { play('click'); return toast(`${Z.FOES[k].name} ${Z.FOES[k].foes.length} ตัว เห็นไกล ${Z.SENSE} ช่อง เข้าใกล้แล้วจะไล่ปล้นลัง`); } }
  if (box(px, py, ...at(Z.HULK), 70, 70)) return yard(); if (!s.lamp && Z.seen(s, ...Z.SITES.lamp) && box(px, py, ...at(Z.SITES.lamp), 22, 90)) return propose(...Z.SITES.lamp, true, null, 'ไปที่ประภาคารเก่า'); if (Z.seen(s, ...Z.HUT) && box(px, py, ...at(Z.HUT), 80, 110)) return propose(...Z.PORT.tiles[1], false, null, 'ไปท่าเพื่อนบ้าน'); if (Z.alive(s, 'lair') && Z.seen(s, ...Z.SITES.lair) && box(px, py, ...at(Z.SITES.lair), 40, 60)) return propose(...Z.SITES.lair, true, null, 'บุกรังโจรน้ำ');
  const [x, y] = G.tileAt(px, py).map(Math.floor); if (x < 0 || y < 0 || x >= N || y >= N) return; if (pv && pv.L && pv.x === x && pv.y === y) return confirm(); if (pv) { pv = null; bar(); }
  const e = Z.seen(s, x, y) && Z.ent(s, x, y); if (e && !Z.ROCKS.includes(e) && !e.startsWith('bush')) { if (!s.on && Math.abs(s.x - x) + Math.abs(s.y - y) === 1) return chop(x, y); return propose(x, y, true, () => chop(x, y), 'ไปตัดไม้'); } propose(x, y);
}
function yard() { if (s.ship) return propose(...Z.HOME, false, null, 'กลับลานอู่'); const go = () => { const why = Z.canFix(s), li = (on, a, b) => `<li class="${on ? 'on' : ''}">${a}<small>${b}</small></li>`; card(`<h2>เรือใหญ่เก่า</h2><p class="c">ซ่อมเสร็จแล้วข้ามสายน้ำใหญ่ไปถึงหมู่บ้านฝั่งใต้ได้ บรรทุกได้ ${Z.ROOM.ship} ลัง แต่ต้องมีฝีพายกับเสบียง</p><ul class="site">${li(s.parts.sail, 'ใบเรือ', 'เกาะใกล้ฝั่งบ้าน')}${li(s.parts.rudder, 'หางเสือ', 'เกาะตะวันออก')}${li(s.wood >= Z.COST.ship, 'ไม้ ' + Math.min(s.wood, Z.COST.ship) + '/' + Z.COST.ship, 'ตัดได้รอบ ๆ')}${li(s.docks.length, 'ท่าเรือ', 'ให้เรือจอด')}</ul>`, why ? [['เข้าใจแล้ว', null, 'go']] : [['ซ่อมเรือ', repair, 'go'], ['ยังก่อน']]); }; if (Z.atYard(s)) go(); else propose(...Z.HOME, false, go, 'ไปที่ลานอู่'); }
async function repair() { const q = Z.fix(s); if (!q.ok) { play('no'); return toast(q.why); } busy = true; for (let i = 0; i < 4; i++) { play('hammer'); dust(Z.HULK[0] + rnd(-1, 2), Z.HULK[1] + rnd(0, 1), 10); await wait(280); } fleet(); play('done'); const b = boats.ship; hold = G.iso(b.x, b.y); await wait(1500); splash(b.x, b.y, 18); busy = false; hold = null; hud(); save(); card(`<h2>เรือใหญ่ลงน้ำแล้ว</h2><p class="c">จอดรออยู่ที่ท่า ไม่ถูกน้ำพัด ข้ามสายน้ำใหญ่ได้ จอดได้เฉพาะที่ท่า เลือกจำนวนฝีพายได้ก่อนออกเรือ</p><p class="c">เก็บลังให้ครบ ${Z.NEED} ลัง แล้วพาไปแลกที่ท่าเพื่อนบ้านฝั่งใต้</p>`, [['ไปต่อ', null, 'go']]); }
async function light() { busy = true; pv = null; bar(); const L = Z.light(s); if (!L) { busy = false; return; } play('win'); const [x, y] = Z.SITES.lamp; motes(x + .5, y + .5); wave = [x, y, 0]; reveal(L); hud(); save(); await wait(1900); wave = null; busy = false; card('<h2>ประภาคารสว่างแล้ว</h2><p class="c">เห็นเรือโจรทั้งทะเลสาบ และเส้นทางที่มันลาดตระเวน</p>', [['ไปต่อ', null, 'go']]); }

/* ---------------------------------------------------------------- สู้: บนบกตรงที่เจอ ในน้ำบนดาดฟ้าเรือสองลำที่เทียบกัน */
const HP = { toad: 30, monkey: 42, heron: 66 }, SIGN = { hit: 'rush', snipe: 'eye', poison: 'poison', wind: 'time', heavy: 'hammer', slam: 'hammer', open: 'hp', guard: 'guard', bite: 'hp', pack: 'sack', flee: 'rush' }, FLEE = { win: 1, fled: 1 };
const unit = q => bt.U.get(q);
function slots(k) {
  const L = heroes[0], f = Z.FOES[k].at, used = []; if (bt.sea) return seaSlots(k); let dx = f[0] + .5 - L.x, dy = f[1] + .5 - L.y, d = Math.hypot(dx, dy); if (d < .6) { dx = dy = 1; d = 1.41; } const ux = dx / d, uy = dy / d, mid = [L.x + ux * Math.min(d * .5, 1.6), L.y + uy * Math.min(d * .5, 1.6)]; if (k === 'lair') used.push([f[0] + .5, f[1] + .5, 1.7]);
  { const score = (x, y) => { let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (walkable(x + i, y + j) && !used.some(q => Math.hypot(q[0] - x - i, q[1] - y - j) < q[2])) n++; return n; }; let b = null; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = mid[0] + i, y = mid[1] + j; if (!walkable(x, y) || !Z.seen(s, x | 0, y | 0)) continue; const v = score(x, y) - Math.hypot(i, j) * 1.6; if (!b || v > b[2]) b = [x, y, v]; } if (b) { mid[0] = b[0]; mid[1] = b[1]; } }
  const spot = (a, b) => { let best = null; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = mid[0] + i * .5, y = mid[1] + j * .5; if (!walkable(x, y) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] || 1.3))) continue; const v = Math.hypot(x - a, y - b); if (!best || v < best[2]) best = [x, y, v]; } const q = best || [a, b]; used.push([q[0], q[1]]); return [q[0], q[1]]; }, at = (a, b) => [mid[0] + ux * a - uy * b, mid[1] + uy * a + ux * b];
  R.alive(bt.F.b, 0).forEach((u, i) => { unit(u.id).slot = spot(...at([-1.2, -2.4, -2.4][i], [0, 1.7, -1.7][i])); }); R.alive(bt.F.b, 1).forEach((u, i) => { unit(u.id).slot = spot(...at([1.2, 2.2, 2.2][i], [0, 1.7, -1.7][i])); }); return mid;
}
/** เรือโจรมาเทียบข้าง เลือกด้านที่เป็นน้ำและใกล้มันที่สุด */
function seaSlots(k) {
  const b = boats[s.on], p = boats[k], g = s.on === 'raft' ? 2 : 2.1, X0 = b.x, Y0 = b.y, D = Z.D4.map(([a, c]) => ({ a, c, v: [1, 2].reduce((n, i) => n + (Z.cell(Math.floor(X0 + a * i), Math.floor(Y0 + c * i)) === 'w' ? 0 : 6), 0) + Math.hypot(X0 + a * g - p.x, Y0 + c * g - p.y) })).sort((x, y) => x.v - y.v)[0], { a, c } = D;
  b.to = null; b.dir = a ? 1 : 0; p.dir = b.dir; p.to = [X0 + a * g, Y0 + c * g]; p.v = Math.max(3, Math.hypot(p.x - p.to[0], p.y - p.to[1]) / .8); const [u, w] = [c ? 1 : 0, a ? 1 : 0], W = s.on === 'raft' ? [[.32, 0], [-.3, .5], [-.3, -.5]] : [[.2, .05], [.05, 1.15], [.05, -1.05]], F = R.alive(bt.F.b, 1).length === 1 ? [[-.1, .1]] : [[-.15, 0], [.05, -.85], [.05, .8]];
  R.alive(bt.F.b, 0).forEach((q, i) => { unit(q.id).slot = [X0 + a * W[i][0] + u * W[i][1], Y0 + c * W[i][0] + w * W[i][1]]; }); R.alive(bt.F.b, 1).forEach((q, i) => { unit(q.id).slot = [p.to[0] + a * F[i][0] + u * F[i][1], p.to[1] + c * F[i][0] + w * F[i][1]]; }); return [X0 + a * g / 2, Y0 + c * g / 2];
}
async function battle(k) {
  if (mode === 'battle' || !packs[k]) return; mode = 'battle'; busy = true; pv = null; bar(); document.body.dataset.mode = 'battle'; G.audio.mood('battle'); play('warn'); const F = Z.fight(s, k), U = new Map(); bt = { F, U, sea: !!Z.FOES[k].sea && !!s.on, cmd: {}, pin: null, auto: false, pause: false, left: 0, len: 1, quit: false, moving: true };
  $('#tags').innerHTML = ''; $('#toasts').innerHTML = ''; for (const u of F.b.u) { const a = u.side ? packs[k][+u.id.slice(1)] : heroes.find(h => h.job === u.job); if (a.on) { [a.x, a.y] = deck(boats[a.on], a.seat); a.on = null; } a.u = u; a.to = null; a.v = 4.6; a.dead = false; a.a = 1; a.hpv = u.hp; a.shv = u.sh; a.tag = el('div', 'tag' + (u.side ? ' foe' : ''), '<b></b><i class="bar"><s></s><em></em></i><span class="stt"></span>'); $('#tags').append(a.tag); U.set(u.id, a); }
  const mid = slots(k); hold = G.iso(...mid); zoomTo(true); $('#bt-name').textContent = Z.FOES[k].name; banner(bt.sea ? 'เรือโจรเข้าเทียบ' : 'ปะทะ'); let far = 0; for (const a of U.values()) { a.to = a.slot; const d = Math.hypot(a.x - a.slot[0], a.y - a.slot[1]); a.v = Math.max(bt.sea ? 2.4 : 4.6, d / 1.1); far = Math.max(far, d / a.v); } orders();
  await wait(Math.max(850, far * 1000 + 120)); for (const a of U.values()) { a.to = null; if (X.fast) [a.x, a.y] = a.slot; } if (X.fast) await settleBoat(); if (F.edge.shot) { toast('ข้าวหอมยิงก่อนประชิด HP โจร −15%', 'gd'); for (const a of U.values()) if (a.u.side) sparks(a, 8); }
  facing(); bt.moving = false; const b = F.b; tip('fight', 'ทีมตีเองเป็นจังหวะ อ่านป้ายเหนือหัวศัตรู แล้วสั่งก่อนแถบเวลาหมด');
  while (!b.over && !bt.quit) {
    const it = R.alive(b, 1).map(u => u.intent), big = it.includes('slam') || it.includes('heavy'); if (big) { play('warn'); if (tip('big', 'ศัตรูจะทุบหนัก กด “ตั้งรับ” ก่อนแถบหมด')) { bt.pause = !X.fast; } }
    if (bt.auto) { const c = R.auto(b); bt.cmd = c.plan === 'skill' ? { who: c.who } : { plan: c.plan }; bt.pin = c.pin; } orders(); await countdown(bt.auto ? 700 : big ? 2600 : 1900); if (bt.quit) break;
    const c = bt.cmd; bt.cmd = {}; bt.acting = true; const st = Z.beat(b, { ...c, pin: bt.pin }); if (c.plan) banner(R.PLANS[c.plan].name); orders(); await act(st); bt.acting = false; if (!R.alive(b, 1).some(u => u.id === bt.pin)) bt.pin = null; for (const a of U.values()) { a.hpv = a.u.hp; a.shv = a.u.sh; if (a.u.hp > 0 && a.anim !== 'idle') a.anim = 'idle'; } facing();
  }
  await wait(500); await done(bt.quit ? 'flee' : FLEE[b.over] ? 'win' : 'lose');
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
  if (q.t === 'flee') { for (const i of q.ids) { const a = unit(i); if (!a || a.dead) continue; say(a, 'หนีไปแล้ว', 'good'); a.dead = true; tween(600, z => { a.a = 1 - z; }); } return; } if (q.t !== 'act') return; const a = unit(q.id), u = a.u, tg = q.tg.map(g => unit(g.id)); if (a.dead) return;
  if (!u.side && q.sk) { say(a, R.JOBS[u.job].skill.name, 'skill'); play('guard'); await wait(180); } if (q.self) a.shv = q.self.sh;
  if (u.side && ['wind', 'open', 'guard', 'pack', 'flee'].includes(q.sk)) { say(a, R.INTENT[q.sk][0], q.sk === 'open' ? 'good' : 'bad'); play(q.sk === 'wind' ? 'warn' : 'guard'); return; }
  if (q.heal) { const w = tg[0], g = q.tg[0]; turn(a, w.x - a.x, w.y - a.y); await frames(a, 0, 3, 60); w.hpv = g.hp; motes(w.x, w.y); num(w, '+' + g.heal, 'heal'); play('heal'); await frames(a, 4, 5, 60); if (!a.dead) a.anim = 'idle'; return; } if (!tg.length) return;
  const all = q.sk === 'slam', big = all || q.sk === 'heavy' || q.sk === 'pierce', w = tg[0], far = u.ranged || (u.key === 'civet' && q.sk === 'snipe'); if (big && u.side) say(a, R.INTENT[q.sk][0], 'bad'); turn(a, w.x - a.x, w.y - a.y);
  if (far) { await frames(a, 0, 2, big ? 85 : 60); a.f = 3; const p = shot(a, w, u.job === 'spear' ? 'spear' : u.key === 'shroom' ? 'spore' : u.job === 'heal' || u.key === 'golem' ? 'orb' : 'rock'); await wait(50); a.f = 4; await p; hurt(q.tg[0], big); a.f = 5; await wait(90); }
  else if (all) { await tween(300, z => { a.anim = 'attack'; a.f = 2; a.oy = -Math.sin(z * 3.14) * 30; }); a.oy = 0; a.f = 4; shake = 9; play('big'); dust(a.x, a.y, 24); for (const g of q.tg) hurt(g, true); await wait(260); }
  else {
    const x0 = a.x, y0 = a.y, d = Math.hypot(w.x - x0, w.y - y0) || 1, r = Math.max(0, d - (u.boss || w.u.boss ? 1.15 : .72)) / d, x1 = x0 + (w.x - x0) * r, y1 = y0 + (w.y - y0) * r; a.run = true; await tween(Math.min(320, 90 + d * 90), z => { a.x = G.lerp(x0, x1, z); a.y = G.lerp(y0, y1, z); if (bt.sea) a.oy = -Math.sin(z * 3.14) * 24; }); a.oy = 0; a.run = false; if (a.dead) return;
    a.anim = 'attack'; a.f = 1; await wait(big ? 170 : 60); a.f = 3; await wait(50); a.f = 4; slash(a, w, big); if (big) dust(w.x, w.y, 9); hurt(q.tg[0], big); await wait(130); a.f = 5; await wait(60); if (a.dead) return;
    const s1 = [G.lerp(a.slot[0], x1, .35), G.lerp(a.slot[1], y1, .35)], ok = !bt.sea && walkable(...s1); a.anim = 'idle'; const [x2, y2] = ok ? s1 : a.slot; await tween(180, z => { a.x = G.lerp(x1, x2, z); a.y = G.lerp(y1, y2, z); if (bt.sea) a.oy = -Math.sin(z * 3.14) * 20; }); a.oy = 0;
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
  const { F, sea } = bt, k = F.k, at0 = [s.x, s.y], o = Z.settle(s, F, res); play(res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'throw'); if (res === 'win') banner('ผ่านแล้ว'); await wait(700); $('#tags').innerHTML = '';
  if (res === 'win') { if (sea) { const b = boats[k], z = { ...b }; sinks.push([z, 0]); delete boats[k]; } delete packs[k]; } if (res === 'lose' || res === 'flee' && !sea) { $('#fade').classList.add('on'); await wait(420); if (res === 'flee') retreat(k); }
  for (const h of heroes) { h.u = null; h.dead = false; h.anim = 'idle'; h.a = 1; h.ox = h.oy = 0; h.to = null; } bt = null; if (res !== 'win' && !sea) spawnFoes(); if (res !== 'win' && sea) delete packs[k]; if (res === 'lose') fleet(true); else fleet(); if (res !== 'win' && boats[k]) steer(3); if (sea || res !== 'win') place(s.x, s.y); $('#fade').classList.remove('on'); hold = null; busy = false; mode = 'map'; document.body.dataset.mode = 'map'; G.audio.mood('home'); zoomTo(false); follow = true;
  const name = Z.FOES[k].name, say = L => Object.entries(L).map(([r, n]) => (r === 'crate' ? 'ลัง' : R.RES[r]) + ' ' + n).join('  '); if (res === 'win') { if (!sea) heroes.forEach((h, i) => { h.v = 3; h.to = [s.x + .5 + HERO[i][0], s.y + .5 + HERO[i][1]]; }); trail = []; toast(name + 'แตกแล้ว  ได้ ' + say(o.gain), 'gd'); if (k === 'lair') card(`<h2>ล้มรังโจรน้ำแล้ว</h2><p class="c">${o.back ? 'ได้ลังที่ถูกปล้นคืน ' + o.back + ' ลัง กับของโจรอีกหนึ่ง' : 'ได้ลังของโจรหนึ่งลัง'} เรือโจรหายไปจากทะเลสาบ แล่นเรือได้สบายใจ</p>`, [['ไปต่อ', null, 'go']]); }
  else if (res === 'lose') card(`<h2>${sea ? 'ถูกปล้นกลางน้ำ' : 'ทีมหมดแรง'}</h2><p class="c">${sea ? 'เรือลอยกลับมาถึงท่า ทุกคนปลอดภัย' : 'ชาวบ้านไปรับทีมกลับมาที่ท่า ทุกคนปลอดภัย'} ${Object.keys(o.lost).length ? 'เสีย' + say(o.lost) : ''}</p><p class="c">${o.lost.crate ? 'ลังถูกเอาไปไว้ที่รังโจรน้ำ บุกไปเอาคืนได้' : k === 'lair' ? 'คางคกตั้งเกราะบังให้พวก ลองเล็งโจรก่อน และพักให้หายดีก่อนบุก' : 'พักที่ท่าให้หายดีก่อนออกไปอีกครั้ง'}</p>`, [['เข้าใจแล้ว', null, 'go']]); else toast(sea ? Object.keys(o.lost).length ? 'โยน' + say(o.lost) + 'ให้โจร แล้วหนีออกมาได้' : 'หนีออกมาได้' : 'ถอยออกมาแล้ว บาดแผลยังอยู่'); hud(); save();
}
/** ถอยบนบก: เดินกลับไปบนทางเดิมนอกเขตศัตรู */
function retreat(k) { const f = Z.FOES[k]; let b = null; for (const i in s.road) { const [x, y] = Z.xy(+i); if (Z.foeAt(s, x, y) || Z.landOf(x, y) !== Z.landOf(s.x, s.y)) continue; const d = Math.hypot(x - s.x, y - s.y); if (!b || d < b[0]) b = [d, x, y]; } if (b) { s.x = b[1]; s.y = b[2]; } else for (const [a, c] of Z.D4) for (let n = 1; n < 6; n++) if (!b && Z.kind(s, s.x + a * n, s.y + c * n) && !Z.foeAt(s, s.x + a * n, s.y + c * n)) { s.x += a * n; s.y += c * n; b = [n]; } }
let sinks = [];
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
const splash = (x, y, n) => { const [px, py] = G.iso(x, y, WL); for (let i = 0; i < n; i++) { const q = rnd(0, 6.28), v = rnd(16, 60); fx.push({ k: 'bit', x: px + rnd(-14, 14), y: py + rnd(-6, 6), vx: Math.cos(q) * v, vy: -rnd(30, 80), c: ['#f2fffb', '#bfeee6', '#7fd0cc'][i % 3], t: 0, d: rnd(.35, .6) }); } };

/* ---------------------------------------------------------------- วาด */
const sheet = k => ATLAS.clash[k] ? 'clash' : 'people', shown = k => boats[k] && (s.lamp || Z.seen(s, Math.floor(boats[k].x), Math.floor(boats[k].y)));
function drawActor(c, a) {
  const [px, py] = G.iso(a.x, a.y, a.z), x = px + a.ox, y = py + a.oy, f = bt && a.u; let k = a.anim, n = a.f; if (k !== 'attack' && k !== 'hurt' && k !== 'ko' && (a.to || a.run)) { k = 'walk'; n = Math.floor(t * 11 + a.ph) % 6; } else if (k === 'work') n = Math.floor(t * 9) % 6; else if (k === 'idle') { n = Math.floor(t * 3.2 + a.ph) % 4; if (f && !a.u.side) k = 'bidle'; if (f && a.u.side && !a.dead && !bt.acting && a.u.intent === 'wind') { k = 'attack'; n = 2; } }
  let d = a.dir; if (k === 'work' && d > 1) d = d === 2 ? 1 : 0; let id = `${a.key}.${k}.${d}.${n}`; if (!ATLAS[sheet(id)][id]) id = `${a.key}.walk.${d}.0`; c.globalAlpha = a.a; if (f && a.u.side && a.u.intent === 'wind' && !bt.acting && !a.dead) G.glow(c, x, y - 26, 34, '255,90,50', .5 + .3 * Math.sin(t * 9)); c.globalAlpha = a.a; G.spr(c, sheet(id), id, x, y, a.flash > 0); c.globalAlpha = 1;
  if (f && a.shv > 0 && !a.dead) { const r = 22; c.strokeStyle = 'rgba(150,236,255,.85)'; c.fillStyle = 'rgba(110,210,255,.16)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x | 0, y - r | 0, r, r * 1.15, 0, 0, 7); c.fill(); c.stroke(); }
}
const PATHK = (x, y) => { const r = (a, b) => Z.road(s, a, b); return (r(x + 1, y) ? 1 : 0) | (r(x, y + 1) ? 2 : 0) | (r(x - 1, y) ? 4 : 0) | (r(x, y - 1) ? 8 : 0); }, bob = b => Math.sin(t * 1.9 + b.ph) * .9;
/** เรือ: ส่วนใต้น้ำจางหาย มีฟองรอบตัวและคลื่นท้ายเรือ */
function drawBoat(c, b, al = 1) {
  const [px, py] = G.iso(b.x, b.y, WL), y = py + Math.round(bob(b)), moving = b.to || b.wake, f = moving ? Math.floor(t * 5) % 3 : 0, key = b.kind === 'raft' ? 'raft.' + b.dir : `${b.kind}.${b.dir}.${f}`, L = b.kind === 'ship' ? 58 : b.kind === 'pir' ? 44 : 34; c.globalAlpha = al;
  c.save(); c.translate(px, py + 3); c.transform(1, b.dir % 2 ? -.42 : .42, 0, 1, 0, 0); c.fillStyle = 'rgba(10,40,62,.35)'; c.beginPath(); c.ellipse(0, 3, L, L * .32, 0, 0, 7); c.fill(); c.strokeStyle = `rgba(226,250,246,${moving ? .8 : .45})`; c.lineWidth = 2; c.setLineDash([9, 5]); c.lineDashOffset = t * (moving ? 40 : 8); c.beginPath(); c.ellipse(0, 3, L + 3, L * .34 + 2, 0, 0, 7); c.stroke(); c.restore(); c.setLineDash([]);
  if (moving) { const [a, d] = [[1, 0], [0, 1], [-1, 0], [0, -1]][b.dir]; for (let i = 1; i < 4; i++) { const [wx, wy] = G.iso(b.x - a * (.7 + i * .5), b.y - d * (.7 + i * .5), WL); c.globalAlpha = al * (.5 - i * .12); c.strokeStyle = '#e6fbf6'; c.lineWidth = 1; c.beginPath(); c.ellipse(wx, wy, 9 + i * 6, 4 + i * 2.6, 0, 0, 7); c.stroke(); } } c.globalAlpha = al; G.spr(c, 'dock', key, px, y); c.globalAlpha = 1;
}
const FLOWV = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] };
/** น้ำเชี่ยว: เส้นฟองวิ่งตามทิศน้ำ  สายน้ำใหญ่ถี่และขาวกว่า */
function streams(c, on) {
  const S = G.reduced ? 0 : 1; for (let y = 0; y < N; y++) { const row = M.flow[y]; for (let x = 0; x < N; x++) { const q = row[x]; if (q === '.' || !s.seen[y * N + x]) continue; const [px, py] = G.iso(x + .5, y + .5, WL); if (!on(px, py, 40)) continue; const [a, b] = FLOWV[q.toLowerCase()], big = q < 'a', vx = (a - b) * 32, vy = (a + b) * 16, h = (x * 7 + y * 13) % 10 / 10;
    G.diamond(c, x, y, WL); c.fillStyle = big ? 'rgba(10,38,84,.34)' : 'rgba(190,240,236,.2)'; c.fill(); for (let i = 0; i < 3; i++) { const k = ((t * (big ? 1.5 : 1.05) * S + h + i * .37) % 1) - .5, o = ((x * 3 + y * 5 + i * 4) % 7 - 3) * .13, ex = px + vx * k + (a ? -32 : 32) * o * (a ? 1 : 1), ey = py + vy * k + 16 * o, l = (big ? .42 : .36); c.globalAlpha = (1 - Math.abs(k) * 1.7) * .95; c.strokeStyle = big ? '#f4fffd' : '#d2f4ee'; c.lineWidth = i ? 2 : 3; c.beginPath(); c.moveTo(ex | 0, ey | 0); c.lineTo(ex + vx * l | 0, ey + vy * l | 0); c.stroke(); } } } c.globalAlpha = 1;
}
const arrow = (c, x, y, [a, b], col) => { const [px, py] = G.iso(x + .5, y + .5, WL), vx = (a - b) * 11, vy = (a + b) * 5.5; c.fillStyle = col; c.beginPath(); c.moveTo(px + vx, py + vy); c.lineTo(px - vx * .5 - vy * 1.1, py - vy * .5 + vx * .4); c.lineTo(px - vx * .5 + vy * 1.1, py - vy * .5 - vx * .4); c.closePath(); c.fill(); };
function draw() {
  const V = G.view, z = G.cam.z, c = G.begin(z), sx = shake && !G.reduced ? Math.round(rnd(-.5, .5) * shake) : 0, ox = Math.round(G.cam.x - V.dw / z / 2) + sx, oy = Math.round(G.cam.y - V.dh / z / 2);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#7690ae'; c.fillRect(0, 0, V.w, V.h); c.setTransform(1, 0, 0, 1, -ox, -oy); for (const [i, j] of near(0)) { const q = chunks[`${i}${j}`]; if (q && q.img) c.drawImage(q.img, i * CH, j * CH); }
  c.setTransform(1, 0, 0, 1, 0, 0); G.water(c, ox, oy, t); c.setTransform(1, 0, 0, 1, -ox, -oy);
  const on = (x, y, m = 90) => x > ox - m && x < ox + V.w + m && y > oy - m && y < oy + V.h + m * 1.6, L = [], A = [...heroes, ...Object.values(packs).flat().filter(a => !a.on || shown(a.on))], feet = A.filter(a => !a.dead).map(a => { const [x, y] = G.iso(a.x, a.y, a.z); return [x, y, 20]; }), put = (sh, k, x, y, d = 0, shade = true, hide = 0, h = null) => { const [px, py] = G.iso(x, y, h == null ? G.zAt(x, y) : h); if (!on(px, py, 150)) return; if (shade && ATLAS[sh][k + '_s']) G.spr(c, sh, k + '_s', px, py); const veil = hide && feet.some(([a, b, w]) => Math.abs(a - px) < hide + w && py > b - 2 && py < b + (hide > 40 ? 110 : 62)); L.push([x + y + d, () => { if (veil) c.globalAlpha = bt ? .3 : .45; G.spr(c, sh, k, px, py); c.globalAlpha = 1; }]); };
  streams(c, on);
  for (const i in s.road) { const [x, y] = Z.xy(+i), [px, py] = G.iso(x + .5, y + .5); if (!on(px, py) || rv[i] <= 0) continue; const m = PATHK(x, y), ax = (m & 5) && !(m & 10) ? '~' : ''; if (Z.cell(x, y) === 'w') { const p = Z.pierAt(s, x, y); if (!p) L.push([x + y + .2, () => G.spr(c, 'things', 'plank' + ax, ...G.iso(x + .5, y + .5))]); } else G.spr(c, 'world', 'path' + m, px, py); }
  for (const p of [...s.docks, Z.PORT]) { if (!Z.seen(s, ...p.foot)) continue; const [dx, dy] = p.dir, q = dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3; p.tiles.forEach(([x, y], i) => { const [px, py] = G.iso(x + .5, y + .5); L.push([x + y + .2, () => G.spr(c, 'dock', i ? 'end.' + q : 'pier' + (dx ? '~' : ''), px, py)]); }); const [x, y] = p.tiles[1], [px, py] = G.iso(x + .5, y + .5, 1); L.push([398, () => G.glow(c, px, py, 30, '255,190,90', .28 + .05 * Math.sin(t * 4))]); }
  if (mode === 'map') { for (const k of ['heron', 'lair']) if (packs[k] && Z.seen(s, ...Z.FOES[k].at)) ring(c, ...Z.FOES[k].at.map(v => v + .5), Z.FOES[k].r, '226,84,60', 0); for (const k of Z.SEA) if (shown(k)) { const b = boats[k], p = s.sea[k]; if (s.lamp) { c.fillStyle = 'rgba(255,214,150,.75)'; Z.FOES[k].loop.forEach(([x, y], i) => { if ((i + Math.floor(t * 4)) % 4) return; const [a, d] = G.iso(x + .5, y + .5, WL); if (on(a, d, 0)) c.fillRect(a - 1, d - 1, 3, 2); }); } if (!p.cool) ring(c, b.x, b.y, Z.SENSE, p.mad ? '255,70,50' : '226,84,60', p.mad ? .16 : 0); } }
  const p = cur(); if (p) { let last = [s.x, s.y]; let wood = s.wood; p.path.forEach((m, i) => { const [x, y] = m.to, sail = m.m === 'sail' || m.m === 'board', bad = p.stop >= 0 && i >= p.stop && !sail, h = sail ? WL : G.zAt(x + .5, y + .5); if (m.via) { G.diamond(c, ...m.via, WL); c.fillStyle = 'rgba(120,226,240,.3)'; c.fill(); arrow(c, ...m.via, Z.dirOf(Z.flow(...m.via)), '#f4fffd'); } G.diamond(c, x, y, h); c.fillStyle = bad || m.hit ? 'rgba(220,60,50,.55)' : sail ? 'rgba(120,236,240,.46)' : m.k === 'road' ? 'rgba(255,244,190,.28)' : m.k === 'water' ? 'rgba(255,190,80,.62)' : 'rgba(255,214,92,.5)'; c.fill(); if (i === p.path.length - 1) { c.strokeStyle = '#fff4a4'; c.lineWidth = 2; c.stroke(); } last = [x, y]; }); }
  if (pv && pv.dock) for (const q of pv.at.tiles) { G.diamond(c, ...q, WL); c.fillStyle = 'rgba(120,240,190,.55)'; c.fill(); }
  for (const [i, k] of Z.ENT) { if (s.gone[i]) continue; const [x, y] = Z.xy(i); if (rv[i] > 0) put('world', k, x + .5, y + .5, 0, true, Z.ROCKS.includes(k) || k.startsWith('bush') ? 0 : 16); }
  for (const i of Z.STONE) if (rv[i] > 0) { const [x, y] = Z.xy(i), [px, py] = G.iso(x + .5, y + .5, WL); if (!on(px, py)) continue; const f = Math.sin(t * 5 + i); c.fillStyle = 'rgba(240,255,252,.75)'; c.beginPath(); c.ellipse(px, py + 2, 25 + f, 11 + f * .6, 0, 0, 7); c.fill(); put('world', i % 2 ? 'rock1' : 'rock2', x + .5, y + .5, .1, false, 0, WL); }
  for (const i of Z.REED) if (rv[i] > 0) { const [x, y] = Z.xy(i); for (let j = 0; j < 4; j++) { const a = ((i * 7 + j * 31) % 17) / 17, b = ((i * 13 + j * 19) % 23) / 23; put('world', 'reeds', x + (j % 2) * .5 + a * .4 + .05, y + (j >> 1) * .5 + b * .4 + .05, .15, false, 14, WL); } }
  Z.ITEMS.forEach((q, i) => { const [x, y] = q.at; if (!s.seen[Z.id(x, y)]) return; if (!s.took[i]) { put(q.part ? 'dock' : 'things', q.k, x + .5, y + .5); const [px, py] = G.iso(x + .5, y + .5); L.push([399, () => { const b = Math.sin(t * 3 + i) * 2 | 0; c.fillStyle = '#3b2028'; c.fillRect(px - 4, py - 52 + b, 8, 8); c.fillStyle = q.part ? '#7af0d0' : '#fad65c'; c.fillRect(px - 3, py - 51 + b, 6, 6); }]); } else if (q.k === 'chest') put('things', 'chest1', x + .5, y + .5); });
  for (const i of s.float) { const [x, y] = Z.FLOAT[i]; if (!Z.seen(s, x, y)) continue; const b = Math.sin(t * 2 + i) * .03, [px, py] = G.iso(x + .5, y + .5, WL + b); if (!on(px, py)) continue; c.strokeStyle = 'rgba(230,252,246,.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(px, py + 2, 21 + Math.sin(t * 2 + i) * 2, 9, 0, 0, 7); c.stroke(); L.push([x + y + 1, () => G.spr(c, 'dock', 'crate.' + (Math.sin(t * 2 + i) > 0 ? 1 : 0), px, py)]); }
  if (!s.ship) put('dock', 'hulk', Z.HULK[0] + .5, Z.HULK[1] + .5, .8, true, 50); else put('world', 'drift', Z.HULK[0] + .5, Z.HULK[1] + .5); put('world', 'house2', Z.HOME[0] + 2.6, Z.HOME[1] - 3.4, 0, true, 40); put('world', 'lantern', Z.HOME[0] + 1.8, Z.HOME[1] - .9); put('world', 'banner', Z.HOME[0] - 1.6, Z.HOME[1] - 1.6);
  if (Z.seen(s, ...Z.HUT)) { put('dock', 'hut', Z.HUT[0] + .5, Z.HUT[1] + .5, 1, true, 60); put('world', 'house', Z.HUT[0] - 3, Z.HUT[1] + 3, 0, true, 40); put('world', 'house2', Z.HUT[0] + 3.4, Z.HUT[1] - 3.2, 0, true, 40); put('world', 'banner', Z.PORT.foot[0] + .5, Z.PORT.foot[1] + 1.7); }
  if (Z.seen(s, ...Z.SITES.lamp)) { const [x, y] = Z.SITES.lamp; put('dock', s.lamp ? 'beacon1' : 'beacon0', x + .5, y + .5, .4, true, 20); if (s.lamp) { const [px, py] = G.iso(x + .5, y + .5); L.push([399, () => G.glow(c, px, py - 74, 90, '255,206,110', .5 + .15 * Math.sin(t * 3))]); } } if (Z.seen(s, ...Z.SITES.lair)) { const [x, y] = Z.SITES.lair; put('dock', 'den', x + .5, y + .5, .6, true, 40); if (packs.lair) put('world', 'camp', x + 1.4, y + 2.6); for (let i = 0; i < Math.min(4, s.stolen); i++) put('dock', 'crate.0', x - 1.2 + i * .55, y + 1.9 + (i % 2) * .4, 0, false); }
  for (const k in boats) { const b = boats[k]; if (b.kind === 'pir' && !shown(k)) continue; const [px, py] = G.iso(b.x, b.y); if (!on(px, py, 120)) continue; const D = b.x + b.y - (b.kind === 'raft' ? .4 : .2); L.push([D, () => drawBoat(c, b)]); const load = s[k] && s[k].load || 0; for (let i = 0; i < Math.min(load, 3); i++) { const [u, v] = deck(b, b.kind === 'raft' ? [[-.62, .1], [-.62, -.3], [0, 0]][i] : [[-1.25, .12], [-1.3, -.2], [-1.0, 0]][i]), [a, d] = G.iso(u, v, DECK[b.kind]); L.push([D + .1 + i * .01, () => G.spr(c, 'dock', 'crate.0', a, d + bob(b))]); }
    if (b.kind === 'ship' && s.on === 'ship') SEAT.slice(0, s.rowers).forEach((q, i) => { const [u, v] = deck(b, q), key = ['spear0', 'guard0', 'heal2', 'scout2', 'sling1', 'guard2'][i] + `.walk.${b.dir}.${b.to || b.wake ? Math.floor(t * 6) % 6 : 0}`, [a, d] = G.iso(u, v, DECK.ship - .1); L.push([D + .02 + (u + v - b.x - b.y) * .01, () => G.spr(c, 'people', key, a, d + bob(b))]); }); }
  for (const q of sinks) L.push([q[0].x + q[0].y, () => { c.save(); const [px, py] = G.iso(q[0].x, q[0].y, WL); c.beginPath(); c.rect(px - 100, py - 200, 200, 212); c.clip(); c.translate(0, q[1] * 60); drawBoat(c, q[0], Math.max(0, 1 - q[1])); c.restore(); }]);
  c.fillStyle = 'rgba(16,14,40,.34)'; for (const a of A) { const [px, py] = G.iso(a.x, a.y, a.z), w = 13, sea = a.on || bt && bt.sea && a.u, b = a.on ? boats[a.on] : null; if (!sea) { c.globalAlpha = a.a; c.beginPath(); c.ellipse(px, py, w, w * .45, 0, 0, 7); c.fill(); } L.push([b ? b.x + b.y + .15 + (a.x + a.y - b.x - b.y) * .1 : sea ? a.x + a.y + 1.2 : a.x + a.y + .3, () => { if (!b) return drawActor(c, a); const o = a.oy; a.oy += bob(b); drawActor(c, a); a.oy = o; }]); } c.globalAlpha = 1;
  if (bt && bt.pin && unit(bt.pin)) { const a = unit(bt.pin), [px, py] = G.iso(a.x, a.y, a.z), w = 18 + Math.sin(t * 6) * 2; L.push([a.x + a.y + 1.1, () => { c.strokeStyle = '#ffd24a'; c.lineWidth = 2; c.beginPath(); c.ellipse(px, py, w, w * .5, 0, 0, 7); c.stroke(); }]); }
  for (const q of L.sort((a, b) => a[0] - b[0])) q[1](); for (const f of fx) drawFx(c, f); drawFog(c, ox, oy); G.end(z);
}
function ring(c, x, y, r, col, fill) { const [px, py] = G.iso(x, y, WL); c.strokeStyle = `rgba(${col},.85)`; c.lineWidth = 2; c.setLineDash([7, 6]); c.lineDashOffset = -t * 7; c.beginPath(); c.ellipse(px, py, r * 45.2, r * 22.6, 0, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = `rgba(${col},${fill || .07})`; c.fill(); }
/** ป้ายที่ลอยเหนือหมอก */
const mark = {};
function marks() {
  const M_ = mode === 'map', put = (k, show, x, y, h, txt, cls = '') => { let e = mark[k]; if (!show) { if (e) { e.remove(); delete mark[k]; } return; } if (!e || !e.isConnected) { e = mark[k] = el('div', 'mark ' + cls); $('#tags').append(e); } if (e.dataset.k !== txt) { e.dataset.k = txt; e.innerHTML = txt; } const [a, b] = G.worldToScreen(...G.iso(x + .5, y + .5, h)); e.style.transform = `translate(${a}px,${b}px) translate(-50%,-100%)`; }, S = Z.SITES, sn = p => Z.seen(s, ...p);
  put('yard', M_, ...Z.HULK, 2.2, s.ship ? 'ลานอู่' : 'เรือใหญ่เก่า', 'good'); put('sail', M_ && !s.parts.sail, ...S.sail, 1.7, 'ใบเรือ', sn(S.sail) ? 'good' : 'fogy'); put('rudder', M_ && !s.parts.rudder, ...S.rudder, 1.7, 'หางเสือ', sn(S.rudder) ? 'good' : 'fogy'); put('port', M_, ...Z.HUT, 3.6, 'ท่าเพื่อนบ้าน', sn(Z.HUT) ? 'good' : 'fogy'); put('lamp', M_ && !s.lamp && sn(S.lamp), ...S.lamp, 3, 'ประภาคารเก่า', 'good'); put('lair', M_ && Z.alive(s, 'lair') && (sn(S.lair) || s.stolen), ...S.lair, 2.2, 'รังโจรน้ำ' + (s.stolen ? ' ลังของเรา ' + s.stolen : ''), sn(S.lair) ? '' : 'fogy'); put('heron', M_ && Z.alive(s, 'heron') && sn(Z.FOES.heron.at), ...Z.FOES.heron.at, 2.3, 'นกกระสาหมอก');
  for (const k of Z.SEA) { const b = boats[k]; put(k, M_ && shown(k), b ? b.x - .5 : 0, b ? b.y - .5 : 0, 2.1, b && s.sea[k].mad ? 'กำลังไล่เรา' : 'เรือโจร'); }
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
const seenTip = {}; function tip(k, m) { try { if (localStorage.getItem('rd-' + k)) return false; localStorage.setItem('rd-' + k, 1); } catch (e) { if (seenTip[k]) return false; } seenTip[k] = 1; toast(m, 'gd'); return true; }
let last = '';
function hud() {
  if (!s) return; const [a, b] = Z.goal(s), B = Z.boat(s), r = [['wood', s.wood], ['food', s.food]]; $('#res').innerHTML = r.map(([k, n]) => `<div class="r">${pic(k)}${n}</div>`).join('') + (s.store ? `<div class="r">${pic('sack')}${s.store}<small>ลังในคลัง</small></div>` : ''); if (last !== a) { last = a; const q = $('#quest'); q.classList.remove('new'); void q.offsetWidth; q.classList.add('new'); } $('#quest').innerHTML = `<div class="t">${a}</div><small>${b}</small>`;
  const d = Z.dockAt(s), own = d && !d.port, B_ = [], bt_ = (id, cls, h, dis) => B_.push(`<button class="btn ${cls}" id="${id}"${dis ? ' disabled' : ''}>${h}</button>`);
  if (B) { bt_('a-wait', 'sec', 'จอดรอ', s.on === 'raft' && Z.rapid(s.x, s.y)); if (s.docks.length) bt_('a-home', 'sec', 'กลับท่า'); }
  else { if (s.wood < Z.COST.water) bt_('a-gather', 'sec', 'เก็บกิ่งไม้'); if (Z.atYard(s) && !s.ship && !Z.canFix(s)) bt_('a-fix', '', 'ซ่อมเรือใหญ่'); if (own && !Z.canRaft(s)) bt_('a-raft', '', `${pic('wood')}${Z.COST.raft} ต่อแพ`); else if (own && !s.raft && s.wood < Z.COST.raft) bt_('a-raft', 'sec', `${pic('wood')}${Z.COST.raft} ต่อแพ`); if (d && Z.tired(s)) bt_('a-rest', '', d.port ? 'พัก' : `${pic('food')}${Z.COST.rest} พัก`); if (s.store && (own || Z.far([s.x, s.y], Z.HOME) < 4)) bt_('a-open', 'sec', 'เปิดลัง'); if (!d && s.docks.length < 4 && Z.dockSpot(s)) bt_('a-dock', s.docks.length ? 'sec' : '', `${pic('wood')}${Z.COST.dock} สร้างท่า`); if (!B_.length && s.docks.length && !d) bt_('a-home', 'sec', 'กลับท่า'); }
  const boatbar = B ? `<div class="boat"><b>${s.on === 'raft' ? 'แพ' : 'เรือใหญ่'}</b><span>${s.on === 'raft' ? Array.from({ length: Z.hullMax(s) }, (_, i) => `<i class="pip${i < B.hull ? ' on' : ''}"></i>`).join('') : 'ฝีพาย ' + s.rowers}</span><span>ลัง ${B.load}/${Z.ROOM[s.on]}</span>${Z.hidden(s) ? '<span class="hid">ซ่อนอยู่</span>' : ''}</div>` : '';
  $('#party').innerHTML = `<div class="team">${s.team.map(j => `<span class="${s.hp[j] < .4 ? 'low' : ''}">${pic(face(j))}<i class="bar"><s style="width:${s.hp[j] * 100}%"></s></i></span>`).join('')}</div>${boatbar}<div class="do">${B_.slice(0, 3).join('')}</div>`; $('#party').classList.toggle('sea', !!B);
  const on = (i, f) => { const e = $(i); if (e) e.onclick = () => { if (!busy && mode === 'map') f(); }; }; on('#a-wait', hang); on('#a-home', () => { const D = [...s.docks].sort((a, b) => Z.far(a.foot, [s.x, s.y]) - Z.far(b.foot, [s.x, s.y])); propose(...D[0].foot, false, null, 'กลับท่า'); }); on('#a-fix', yard);
  on('#a-raft', () => { const w = Z.canRaft(s); if (w) { play('no'); return toast(w); } const f = () => { const q = Z.raft(s); if (!q.ok) return toast(q.why); fleet(); if (boats.raft) { delete boats.raft; fleet(); } play('done'); splash(q.at[0] + .5, q.at[1] + .5, 12); hud(); save(); toast('แพพร้อมแล้ว แตะผืนน้ำหรือเกาะที่อยากไป', 'gd'); }; if (s.raft) ask('ต่อแพลำใหม่', 'แพลำเก่าที่จอดไว้ที่อื่นจะถูกปล่อยลอยไป' + (s.raft.load ? ' พร้อมลัง ' + s.raft.load + ' ลัง' : ''), 'ต่อแพใหม่', f); else f(); });
  on('#a-rest', () => { const q = Z.rest(s); if (!q.ok) { play('no'); return toast(q.why); } play('heal'); for (const h of heroes) motes(h.x, h.y); toast('ทุกคนหายดีแล้ว', 'gd'); hud(); save(); }); on('#a-open', () => { const q = Z.unpackCrate(s); if (!q) return; play('collect'); float(s.x + .5, s.y + .5, `+${q.wood} ไม้ +${q.food} อาหาร`, 'heal'); hud(); save(); }); on('#a-gather', async () => { busy = true; heroes[0].anim = 'work'; await wait(1100); heroes[0].anim = 'idle'; busy = false; const n = Z.gather(s); play('collect'); float(s.x + .5, s.y + .5, '+' + n + ' ไม้', 'heal'); hud(); save(); });
  on('#a-dock', () => { const w = Z.canDock(s); if (w) { play('no'); return toast(w); } play('click'); $('#toasts').innerHTML = ''; pv = { dock: true, at: Z.dockSpot(s) }; bar(); });
}
function card(h, B) { const m = $('#modal'); m.hidden = false; m.innerHTML = `<div class="dlg wood">${h}<div class="act"></div></div>`; B.forEach(([txt, f, c]) => { const e = el('button', 'btn ' + (c || 'sec'), txt); e.onclick = () => { play('click'); m.hidden = true; if (f) f(); }; m.querySelector('.act').append(e); }); m.querySelector('.act .btn').focus({ preventScroll: true }); }
const ask = (a, b, ok, f) => card(`<h2>${a}</h2><p class="c">${b}</p>`, [[ok, f, 'go'], ['ยังก่อน']]);
let pick = ['guard', 'spear', 'heal'];
function choose() {
  mode = 'title'; document.body.dataset.mode = 'title'; const m = $('#modal'); m.hidden = false; const show = () => {
    m.innerHTML = `<div class="dlg wood wide"><h2>เลือกสามคนลงเรือ</h2><p class="c">แต่ละคนช่วยเรื่องเดินทางไม่เหมือนกัน</p><div class="sc"><div class="crew">${Object.entries(Z.TEAM).map(([j, q]) => `<button class="pp${pick.includes(j) ? ' on' : ''}" data-j="${j}" aria-pressed="${pick.includes(j)}">${pic(face(j))}<span><b>${q.name} <small>${R.JOBS[j].name}</small></b><small>${q.out}</small></span></button>`).join('')}</div></div><div class="act"><button class="btn go" id="go" ${pick.length === 3 ? '' : 'disabled'}>${pick.length === 3 ? 'ไปที่ลานอู่' : 'เลือกอีก ' + (3 - pick.length) + ' คน'}</button></div></div>`;
    for (const e of m.querySelectorAll('.pp')) e.onclick = () => { const j = e.dataset.j; G.audio.start(); play('click'); if (pick.includes(j)) pick = pick.filter(q => q !== j); else { if (pick.length > 2) pick.shift(); pick.push(j); } show(); }; $('#go').onclick = () => { G.audio.start(); m.hidden = true; begin(); }; }; show();
}
function begin() { setup(Z.newTrip(pick)); play('done'); card('<h2>ลานอู่ริมทะเลสาบ</h2><p class="c">เรือใหญ่เก่าลำนี้เคยไปถึงหมู่บ้านฝั่งใต้ แต่ใบเรือกับหางเสือหายไปอยู่คนละเกาะ</p><p class="c">เดินไปยืนชิดน้ำแล้วสร้างท่า ต่อแพ แล้วออกไปหา ระวังเรือโจร</p>', [['เริ่มเลย', () => tip('go', 'แตะพื้นริมน้ำใกล้ ๆ เพื่อเดินไป แล้วกดปุ่มสร้างท่า'), 'go']]); }
function title() {
  const d = stored(); setup(d || Z.newTrip(pick)); document.body.dataset.mode = mode = 'title'; const m = $('#modal'); m.hidden = false; m.className = 'clear still';
  m.innerHTML = `<div class="title"><h1>เผ่าริมธาร</h1><p>ต้นแบบท่าเรือ: ต่อแพข้ามน้ำ ซ่อมเรือใหญ่ หลบโจรน้ำ แล้วไปให้ถึงหมู่บ้านอีกฝั่ง</p><div class="act">${d ? '<button class="btn go" id="t-on">เล่นต่อ</button><button class="btn sec" id="t-new">เริ่มใหม่</button>' : '<button class="btn go" id="t-new">ลงเรือ</button>'}</div></div>`; const off = f => () => { G.audio.start(); play('click'); m.className = ''; m.hidden = true; f(); };
  if (d) $('#t-on').onclick = off(() => { mode = 'map'; document.body.dataset.mode = 'map'; hud(); }); else try { localStorage.removeItem(KEY); } catch (e) {} $('#t-new').onclick = off(choose);
}
function finish(n) {
  const q = s.stat, mm = Math.floor(q.t / 60), ss = String(Math.floor(q.t % 60)).padStart(2, '0'); play('win'); for (let i = 0; i < 4; i++) motes(s.x + rnd(-1, 2), s.y + rnd(-1, 2)); card(`<h2>ถึงหมู่บ้านอีกฝั่งแล้ว</h2><p class="c">ส่งสินค้า ${n} ลังถึงมือเพื่อนบ้าน เส้นทางเรือเปิดแล้ว</p><div class="loot"><span>${mm}:${ss}<small>เวลา</small></span><span>${q.sail}<small>ช่องที่ล่อง</small></span><span>${q.food}<small>เสบียงฝีพาย</small></span><span>${q.fights}<small>ศึก</small></span></div><p class="c">${s.beat.lair == null ? 'รังโจรน้ำยังอยู่ที่เกาะทางใต้ ' : ''}${s.lamp ? '' : 'ประภาคารเก่ายังไม่มีใครจุด '}ลองทีมอื่นหรือไปทางบกบ้าง จะได้เส้นทางต่างไป</p>`, [['แล่นเรือเล่นต่อ', null, 'go'], ['ลองทีมอื่น', choose]]);
}
const menu = () => card('<h2>เมนู</h2><p class="c">หน้านี้เป็นต้นแบบ แยกจากเกมจริง ไม่ยุ่งกับหมู่บ้านที่เล่นอยู่</p>', [['เล่นต่อ', null, 'go'], ['เริ่มใหม่ทั้งหมด', () => { if (walk) walk.stop = true; const f = () => busy ? setTimeout(f, 60) : choose(); f(); }]]);

/* ---------------------------------------------------------------- กล้องและลูป */
const baseZ = b => { const V = G.view, w = innerWidth; return Math.max(G.minZoom(), Math.round(V.dw / (b ? (bt && bt.sea ? w < 560 ? 230 : 430 : w < 560 ? 300 : 600) : w < 560 ? 500 : 820))); };
let zu = 0; const zoomTo = b => { G.cam.z = Math.max(G.minZoom(), baseZ(b) + (b ? 0 : zu)); G.cam.set = true; G.clampCam(); };
function centre(snap, dt = 0) { let x, y; const L = heroes[0]; if (hold) { [x, y] = hold; y += Math.max(0, ($('#cmd').offsetHeight - 70) * G.view.dpr / G.cam.z / 2); } else { [x, y] = G.iso(L.x, L.y, L.z); y -= 10; if (cur()) { const [a, b] = G.iso(...cur().path.at(-1).to); x += (a - x) * .3; y += (b - y) * .3; } if (mode === 'title') y += 40; } const k = snap ? 1 : 1 - Math.pow(.004, dt); G.cam.x += (x - G.cam.x) * k; G.cam.y += (y - G.cam.y) * k; G.clampCam(); }
let prev = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; if (!s || document.hidden) return; t += dt; if ((mode === 'map' && $('#modal').hidden || mode === 'battle') && !s.done) s.stat.t += dt; shake *= Math.pow(.002, dt); if (shake < .4) shake = 0; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d); for (const q of sinks) q[1] += dt * .7; sinks = sinks.filter(q => q[1] < 1);
  for (const k in boats) { const b = boats[k]; if (b.to) { if (!bt) turnTo(b, b.to[0] - b.x, b.to[1] - b.y); const dx = b.to[0] - b.x, dy = b.to[1] - b.y, d = Math.hypot(dx, dy), m = b.v * dt; if (d <= m) { [b.x, b.y] = b.to; b.to = null; } else { b.x += dx / d * m; b.y += dy / d * m; } } }
  const ride = a => { const b = boats[a.on]; if (!b) return; [a.x, a.y] = deck(b, a.seat); a.z = DECK[b.kind]; a.dir = b.dir; }, zOf = a => bt && bt.sea && a.u ? DECK[a.u.side ? 'pir' : s.on] : G.zAt(a.x, a.y);
  for (const a of heroes) { a.flash = Math.max(0, a.flash - dt); if (a.on) { ride(a); continue; } go(a, dt); a.z += (zOf(a) - a.z) * Math.min(1, dt * 14); }
  for (const L of Object.values(packs)) for (const a of L) { a.flash = Math.max(0, a.flash - dt); if (a.on) { ride(a); continue; } a.z += (zOf(a) - a.z) * Math.min(1, dt * 14); if (go(a, dt) || bt) continue; a.nap -= dt; if (a.nap < 0) { a.nap = rnd(1.5, 5); a.v = 1.1; const q = [a.post[0] + rnd(-.7, .7), a.post[1] + rnd(-.7, .7)]; if (walkable(...q)) a.to = q; } }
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
  G.initCanvas($('#cv')); makeFog(); const L = { world: 'assets/world.webp', people: 'assets/people.webp', things: 'world/art/things.webp', clash: 'world/art/clash.webp', dock: 'world/art/lake/dock.webp', watermask: 'world/art/lake/water.webp' }; let n = 0; const all = Object.entries(L), step = () => { $('#load-b').style.width = 4 + ++n / (all.length + 1) * 96 + '%'; };
  await Promise.all(all.map(([k, u]) => image(u).then(i => { G.img[k] = i; step(); }))); pointers(); title(); zoomTo(false); centre(true); await Promise.all(near(0).map(([i, j]) => chunks[`${i}${j}`]?.p || chunk(i, j))); step(); $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 400); requestAnimationFrame(tick);
}
addEventListener('resize', () => { G.resize(); if (s) { zoomTo(mode === 'battle'); if (bt) orders(); centre(true); } });
$('#s-in').onclick = () => zoom(1); $('#s-out').onclick = () => zoom(-1); $('#s-snd').onclick = e => e.currentTarget.setAttribute('aria-pressed', G.audio.toggle()); $('#s-snd').setAttribute('aria-pressed', G.audio.on); $('#s-menu').onclick = () => { if (mode === 'map') menu(); }; $('#b-back').onclick = () => { follow = true; };
$('#p-rush').onclick = () => order({ plan: 'rush' }); $('#p-guard').onclick = () => order({ plan: 'guard' }); $('#b-pause').onclick = () => { if (bt) { bt.pause = !bt.pause; orders(); } }; $('#b-auto').onclick = () => { if (bt) { bt.auto = !bt.auto; bt.pause = false; bt.cmd = {}; orders(); } }; $('#b-quit').onclick = () => { if (bt && !bt.moving && !bt.acting) { bt.quit = true; } else if (bt) toast('รอให้จบจังหวะนี้ก่อน'); };
addEventListener('keydown', e => { if (e.key === ' ' && bt && !e.target.closest?.('button')) { bt.pause = !bt.pause; orders(); } else if (e.key === 'Enter' && pv && !e.target.closest?.('button')) confirm(); else if (e.key === 'Escape' && pv) { pv = null; bar(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) G.audio.stop(); else if (s && mode !== 'title') G.audio.start(); });
Object.assign(X, { state: () => s, mode: () => mode, bt: () => bt, busy: () => busy, pv: () => pv, boats, setup, travel, propose, confirm, battle, order, yard, hang, screen: (x, y) => G.worldToScreen(...G.iso(x + .5, y + .5, G.zAt(x + .5, y + .5))), look: (x, y) => { follow = false; [G.cam.x, G.cam.y] = G.iso(x, y); G.clampCam(); } });
boot().catch(e => { $('#load-t').textContent = e.message + ' ลองโหลดหน้าใหม่อีกครั้ง'; console.error(e); });
})();
