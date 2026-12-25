/* ฉากหมู่บ้าน: ชาวบ้านเดินจริงตามสถานะ อาคาร ทางดิน เอฟเฟกต์ และโหมดจัดผัง */
(function () {
'use strict';
const G = window.G, R = window.Rules, M = window.MAPDATA;
const V = G.village = { actors: new Map(), fx: [], fly: [], paths: new Map(), place: null, sel: null, t: 0, day: .12 };
let s, m;
V.init = (state, map) => { s = state; m = map; V.actors.clear(); V.fx = []; V.fly = []; V.floats = []; V.marks = []; V.place = null; V.sel = null; V.sky = null; V.post = null; V.eyes = null; V.grid(); for (const p of s.p) spawn(p); if (G.world) G.world.init(s); };

/* ---- เดิน */
let walk = [];
V.grid = () => {
  walk = []; const B = R.BRIDGE;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const t = m.tile(x, y); let ok = '.hrs'.includes(t); const k = m.kind(x, y); if (k) ok = false;
    if (x === B.x0 && y >= 18) ok = true;
    walk[y * 24 + x] = ok ? 1 : 0;
  }
  for (const b of s.b) { const n = R.BUILD[b.type].size; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) walk[(b.y + j) * 24 + b.x + i] = 0; }
  // คบไฟปากทาง ทางละสองต้น หลบอาคารที่ตั้งขวางไว้
  V.torch = R.nightOpen(s) ? TORCH.flatMap((L, i) => L.filter(([x, y]) => !s.b.some(b => { const n = R.BUILD[b.type].size; return x > b.x - .1 && x < b.x + n + .1 && y > b.y - .1 && y < b.y + n + .1; })).slice(0, 2).map(q => [...q, i])) : [];
  // ขอบเนิน: ห้ามเดินข้ามผา
  V.makePaths();
};
const zc = (x, y) => m.tile(x, y) === 'h' ? 1 : m.tile(x, y) === 'r' ? (y === 6 ? .75 : .25) : 0;
const W = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 24 && walk[y * 24 + x];
function route(x0, y0, x1, y1, any) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  const S = y0 * 24 + x0, T = y1 * 24 + x1, g = new Map([[S, 0]]), from = new Map(), open = [[0, S]];
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, c] = open.splice(bi, 1)[0]; if (c === T) break;
    const cx = c % 24, cy = (c / 24) | 0;
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
      if (!dx && !dy) continue; const X = cx + dx, Y = cy + dy, n = Y * 24 + X;
      if (X < 0 || Y < 0 || X > 23 || Y > 23 || (n !== T && !W(X, Y)) || Math.abs(zc(X, Y) - zc(cx, cy)) > .6) continue;
      if (dx && dy && (any || !W(cx + dx, cy) || !W(cx, cy + dy))) continue;
      const q = g.get(c) + (dx && dy ? 1.42 : 1) + (any && !V.paths.has(n) ? .35 : 0); if (q < (g.has(n) ? g.get(n) : 1e9)) { g.set(n, q); from.set(n, c); open.push([q + Math.hypot(X - x1, Y - y1), n]); }
    }
    if (g.size > 560) break;
  }
  if (!from.has(T) && S !== T) return null;
  const out = []; for (let c = T; c !== S && c != null; c = from.get(c)) out.push([c % 24 + .5, ((c / 24) | 0) + .5]); return out.reverse();
}
/** ทางดินเกิดเองจากศูนย์เผ่าไปหน้าประตูทุกอาคาร */
V.makePaths = () => {
  V.paths = new Map(); const c = s.b.find(b => b.type === 'center'); if (!c) return;
  const x0 = c.x + 1, y0 = c.y + 3, add = (x, y) => V.paths.set(y * 24 + x, 1);
  const goals = s.b.filter(b => b !== c && !R.BUILD[b.type].decor && b.type !== 'fence').map(b => { const n = R.BUILD[b.type].size; const L = []; for (let i = 0; i < n; i++) { L.push([b.x + i, b.y + n], [b.x + n, b.y + i], [b.x - 1, b.y + i], [b.x + i, b.y - 1]); } return L.filter(([x, y]) => W(x, y)).sort((p, q) => Math.hypot(p[0] - x0, p[1] - y0) - Math.hypot(q[0] - x0, q[1] - y0))[0]; }).filter(Boolean);
  goals.push([13, 17]);
  add(x0, y0); goals.sort((a, b) => Math.hypot(a[0] - x0, a[1] - y0) - Math.hypot(b[0] - x0, b[1] - y0));
  for (const [x, y] of goals) for (const [a, b] of route(x0, y0, x, y, true) || []) add(a | 0, b | 0);
};
/* ---- ตัวละคร */
function spawn(p, x, y) {
  const c = s.b[0], a = { id: p.id, x: x ?? c.x + 1 + Math.random() * 3, y: y ?? c.y + 3.6 + Math.random() * 1.2, dir: Math.random() * 2 | 0, path: null, anim: 'idle', t: Math.random() * 4, wait: Math.random() * 2, goal: '' };
  V.actors.set(p.id, a); return a;
}
V.arrive = p => { const a = spawn(p, 13.5, 22.4); a.goal = 'new'; a.path = route(13, 22, s.b[0].x + 1, s.b[0].y + 3); V.fx.push({ k: 'emote', a, t: 0, d: 2.4, s: 'ใหม่!' }); };
V.returnTeam = ids => ids.forEach((i, n) => { const a = V.actors.get(i); if (a) { a.x = 13.3 + (n % 2) * .4; a.y = 21.6 + n * .5; a.goal = ''; a.path = null; } });
/* ---- คืนเฝ้ายาม: คบไฟ ที่ยืนของทีม และดวงตาในความมืด (ตามลำดับ R.ROADS) */
const TORCH = [[[12.55, 17.9], [14.45, 17.6], [12.5, 16.5], [14.6, 16.5], [12.4, 18.8], [14.6, 18.8]], [[6.4, 4.2], [4.9, 6.5], [7.4, 5.2], [5.9, 7.5], [6.5, 3.4], [4.2, 6.6]]];
const STAND = [[[13.5, 17.3], [12.9, 16.4], [14.2, 16.3], [13.6, 15.5]], [[5.6, 5.5], [6.5, 5.7], [5.7, 6.6], [6.9, 6.9]]], LAIR = [[[13.5, 25.4], [13.5, 20.4]], [[.2, .2], [3.7, 3.4]]], PACK = [[0, 0], [1.15, -.55], [-1.2, .2], [.55, 1.05], [-.5, -1.1], [1.6, .75]];
/** ค่ำลงทันทีแล้วค้างไว้ ทั้งสองทีมเดินไปประจำทาง  T = [{ids, pet}, {ids, pet}] */
V.dusk = T => {
  V.sky = V.night() > .95 ? V.day : .8; V.post = {}; V.eyes = [0, 0]; V.sel = null;
  T.forEach((t, i) => [...t.ids, t.pet].forEach((id, k) => { const a = id && V.actors.get(id); if (!a) return; const [x, y] = STAND[i][k], c = s.b[0]; V.post[id] = { x, y, anim: 'idle', dir: i ? 2 : 1 }; const q = nearest(x, y), r = q && route(c.x + 1, c.y + 3, q[0], q[1]); if (r && r.length) [a.x, a.y] = r[Math.max(0, r.length - 5)]; a.goal = ''; a.path = null; a.hide = false; }));
};
/** ทีมที่ยันได้วิ่งกลับมาขวางหน้าศูนย์เผ่า */
V.rally = (ids, i) => { const c = s.b[0]; ids.forEach((id, k) => { if (id && V.post[id]) V.post[id] = { x: c.x + .6 + k * .8, y: c.y + 3.5 + (k % 2) * .5, anim: 'idle', dir: i ? 0 : 1 }; const a = V.actors.get(id); if (a && a.pet) a.goal = ''; }); V.eyes = null; };
/** รุ่งเช้า: ทุกคนกลับไปใช้ชีวิตจากจุดที่ยืนอยู่ */
V.dawn = () => { V.sky = .04; V.freeSky = true; V.post = null; V.eyes = null; };
V.roadAt = i => G.iso(...R.ROADS[i].at);
const SPOT = { dock: [[1.55, 1.35], [1.35, 1.55]], lumber: [[.72, 1.6], [1.6, .72]], quarry: [[.98, 1.3], [1.3, .98]], training: [[1.25, 1.4], [1.4, 1.25]], coop: [[.6, 2.2], [2.2, .6]], garden: [[1, 1.2], [1.2, 1]] };
const DEN = V.DEN = [22.8, 18.8], BED = [[.52, .52], [1.48, .52], [.52, 1.48], [1.48, 1.48]], SOIL = .074;      // ที่ซ่อนโจร  กลางแปลงทั้งสี่  ความสูงผิวดิน
function fishDir(b) { const D = [[2, 0], [0, 2], [-1, 0], [0, -1]]; let best = 1, v = -1; D.forEach(([dx, dy], i) => { let q = 0; for (let k = 0; k < 2; k++) q += m.water(b.x + (dx || 0) + (dy && k), b.y + (dy || 0) + (dx && k)) || (dx === 0 && m.water(b.x + k, b.y + dy)) || (dy === 0 && m.water(b.x + dx, b.y + k)) ? 1 : 0; if (q > v) { v = q; best = i; } }); return best; }
const DOCKSPOT = [[1.6, 1.1], [1.1, 1.6], [.35, 1.3], [1.3, .35]];
function target(p) {
  const tr = p.busy;
  if (tr && tr.t === 'trip') return (V.post && V.post[p.id]) || null;
  if (tr && tr.t === 'train') { const b = s.b.find(q => q.type === 'training'); if (b) { const q = SPOT.training[b.f]; return { x: b.x + q[0], y: b.y + q[1], anim: 'work', dir: b.f ? 0 : 1, b }; } }
  if (tr && tr.t === 'rest') { const b = s.b.find(q => q.type === 'house' && q.st === 'ok'); if (b) return { x: b.x + .7 + (p.id % 3) * .5, y: b.y + 2.25, anim: 'idle', dir: 1, rest: true }; }
  if (p.work) {
    const b = R.find(s, p.work);
    if (b && b.type === 'dock') { const d = fishDir(b), q = DOCKSPOT[d]; return { x: b.x + q[0], y: b.y + q[1], anim: b.ready ? 'idle' : 'fish', dir: b.ready ? 1 : d, b }; }
    if (b) { const q = SPOT[b.type][b.f]; return { x: b.x + q[0], y: b.y + q[1], anim: b.ready || b.type === 'coop' || (b.beds && !b.beds.some(q => q.k)) ? 'idle' : 'work', dir: b.f ? 1 : 0, b }; }
  }
  return 'idle';
}
function moveActor(a, dt, speed = 1.7) {
  if (!a.path || !a.path.length) return false;
  let left = speed * dt;
  while (left > 0 && a.path.length) {
    const [x, y] = a.path[0], dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
    if (d > .02) a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    if (d <= left) { a.x = x; a.y = y; a.path.shift(); left -= d; } else { a.x += dx / d * left; a.y += dy / d * left; left = 0; }
  }
  a.anim = 'walk'; return true;
}
function wander(a) {
  const c = s.b[0], keys = [...V.paths.keys()];
  for (let i = 0; i < 6; i++) {
    let x, y; if (keys.length && Math.random() < .65) { const k = keys[Math.random() * keys.length | 0]; x = k % 24; y = (k / 24) | 0; } else { x = c.x - 3 + Math.random() * 9 | 0; y = c.y - 3 + Math.random() * 9 | 0; }
    if (W(x, y)) { a.path = route(a.x, a.y, x, y); if (a.path && a.path.length) { const l = a.path[a.path.length - 1]; l[0] += Math.random() * .5 - .25; l[1] += Math.random() * .5 - .25; return; } }
  }
}
/** far = อยู่ลุ่มน้ำ: เวลาของวันเดินต่อ แต่คนในหมู่บ้านไม่ต้องขยับ */
V.update = (dt, far) => {
  V.t += dt;
  if (V.sky == null) V.day = (V.day + dt / 420) % 1; else { const left = (V.sky - V.day + 1) % 1; if (left < dt * .32 || left > .99) { V.day = V.sky; if (V.freeSky) V.sky = V.freeSky = null; } else V.day = (V.day + dt * .32) % 1; }
  if (V.eyes) V.eyes = V.eyes.map(q => Math.min(1, q + dt * .28));
  if (far) return;
  for (const p of s.p) {
    const a = V.actors.get(p.id) || spawn(p); a.t += dt;
    const g = target(p); a.hide = g === null; if (a.hide) continue;
    if (g === 'idle') {
      if (a.goal !== 'idle' && a.goal !== 'new') { a.goal = 'idle'; a.path = null; a.wait = .4; if (!W(a.x | 0, a.y | 0)) { const c = s.b[0]; const r = nearest(a.x, a.y) || [c.x + 1, c.y + 3]; a.path = [[r[0] + .5, r[1] + .5]]; } }
      if (!moveActor(a, dt, 1.25)) { if (a.goal === 'new') a.goal = 'idle'; a.anim = 'idle'; if (a.dir > 1) a.dir = a.dir === 2 ? 1 : 0; a.wait -= dt; if (a.wait < 0) { wander(a); a.wait = 1.5 + Math.random() * 5; } }
    } else {
      const k = g.x.toFixed(1) + ',' + g.y.toFixed(1);
      if (a.goal !== k) { a.goal = k; const st = W(a.x | 0, a.y | 0) ? [a.x, a.y] : (nearest(a.x, a.y) || [a.x, a.y]); a.path = route(st[0], st[1], g.x, g.y) || []; if (a.path.length) a.path[a.path.length - 1] = [g.x, g.y]; else a.path = [[g.x, g.y]]; }
      if (!moveActor(a, dt)) { a.anim = g.anim; a.dir = g.dir; a.b = g.b;
        if (a.anim === 'work') { const f = Math.floor(a.t * 8) % 6; if (f === 4 && a.lf !== 4) V.spark(a, g.b); a.lf = f; } }
    }
  }
  for (const id of [...V.actors.keys()]) if (typeof id === 'number' && !s.p.some(p => p.id === id)) V.actors.delete(id);
  // คู่หูเดินเล่นในหมู่บ้าน
  for (const k of s.pets) { let a = V.actors.get(k); if (!a) { const b = s.b.find(q => q.type === 'pavilion') || s.b[0]; a = spawn({ id: k }, b.x + 1, b.y + 2.4); a.pet = k; } const P = V.post && V.post[k]; a.hide = !P && (R.petOut(s, k)); if (a.hide) continue; a.t += dt; if (P && a.goal !== 'post') { a.goal = 'post'; const q = nearest(a.x, a.y); a.path = route(q[0], q[1], P.x, P.y) || []; a.path.push([P.x, P.y]); } if (!P && a.goal === 'post') a.goal = ''; if (!moveActor(a, dt, 1.5)) { a.anim = 'idle'; if (a.dir > 1) a.dir = a.dir === 2 ? 1 : 0; if (P) { a.dir = P.dir > 1 ? 0 : 1; continue; } a.wait -= dt; if (a.wait < 0) { petGo(k, a); a.wait = 2 + Math.random() * 4; } } }
  ducks(dt); thief(dt);
  // ลิงที่ค่าย
  const need = s.raid ? s.raid.length + 1 : 0;
  for (let i = 0; i < 4; i++) { const k = 'm' + i; if (i < need) { let a = V.actors.get(k); if (!a) { a = spawn({ id: k }, 2.4 + i * .6, 19.9 + (i % 2) * .5); a.foe = 1; } a.t += dt; a.wait -= dt; if (!moveActor(a, dt, 1.1)) { a.anim = 'idle'; if (a.dir > 1) a.dir = a.dir === 2 ? 1 : 0; if (a.wait < 0) { a.wait = 1.4 + Math.random() * 3; a.path = [[2.2 + Math.random() * 2.2, 19.6 + Math.random() * 1.6]]; } } } else V.actors.delete(k); }
  for (const [k, a] of V.actors) if (a.guest) guest(k, a, dt);
  for (const f of V.floats) [f.cx, f.cy] = floatAt(f, dt); V.floats = V.floats.filter(f => !f.end);
  for (const f of V.fx) f.t += dt; V.fx = V.fx.filter(f => f.t < f.d);
  // บรรยากาศ
  if (Math.random() < dt * 2.2) { const b = s.b[Math.random() * s.b.length | 0]; if ((b.type === 'house' || b.type === 'kitchen') && b.st === 'ok') { const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2); V.fx.push(b.type === 'kitchen' ? { k: 'smoke', x: x + 38, y: y - 62, t: 0, d: 2.6 } : { k: 'smoke', x: x + 2, y: y - 66, t: 0, d: 2.2 }); } }
  if (Math.random() < dt * .3) { const L = [[4, 13], [4.6, 15.6], [8.5, 19.4], [11, 20.4], [16, 20.5], [18.5, 20.8]], q = L[Math.random() * L.length | 0], [x, y] = G.iso(q[0], q[1]); V.fx.push({ k: 'jump', x, y, t: 0, d: 1.1 }); }
};
/* ---- คู่หูอยู่ตามงาน: ครัว ของลอยน้ำ อาคารที่พร้อมเก็บ หรือบ้านที่มีคนพัก */
const beside = b => { const n = R.BUILD[b.type].size, L = []; for (let i = -1; i <= n; i++) L.push([b.x + i, b.y + n], [b.x + n, b.y + i]); const q = L.filter(([x, y]) => W(x, y)); return q[Math.random() * q.length | 0]; };
function petGo(k, a) {
  const j = (s.posts || {})[k], P = (s.prest || {})[k] > 0; let q = null;
  if (j && !P) { const f = t => s.b.find(b => b.type === t && b.st === 'ok'); if (j === 'kitchen' || j === 'guard') { const b = f(j === 'guard' ? 'garden' : 'kitchen'); if (b) q = beside(b); } else if (k === 'otter') { const d = s.drift[0]; if (d) q = nearest(d.x, d.y); } else if (k === 'squirrel') { const b = s.b.find(b => b.ready || R.ripe(b).length); if (b) q = beside(b); } else { const b = s.p.some(p => p.busy && p.busy.t === 'rest') ? f('house') : f('training'); if (b) q = beside(b); } }
  if (!q) return wander(a); a.path = route(a.x, a.y, q[0], q[1]) || [];
}
/** โจรอีเห็น: ย่องจากที่ซ่อนมาถึงสวนพอดีเวลา แล้ววิ่งกลับเมื่อได้ของหรือถูกไล่ */
function thief(dt) {
  const k = s.sneak; let a = V.actors.get('th');
  if (k && (!a || a.run || a.to !== k.b)) {
    const b = R.find(s, k.b), q = b && beside(b), r = q && route(DEN[0], DEN[1], q[0], q[1]) || b && [[b.x + 2.3, b.y + 1]]; if (!r) return;      // รั้วล้อมสวนไว้ โจรปีนข้าม
    const n = Math.max(0, r.length - Math.ceil(k.left / 1000 * .75)), p = r[n - 1] || DEN; a = spawn({ id: 'th' }, p[0], p[1]); a.thief = 1; a.to = k.b; a.path = r.slice(n);
  }
  if (!a) return; a.t += dt; if (!k && !a.run) { a.run = 1; a.sack = !!s.thief; a.path = route(a.x, a.y, DEN[0], DEN[1]) || []; }
  if (!moveActor(a, dt, a.run ? 3.4 : .75)) { a.anim = 'idle'; if (a.dir > 1) a.dir = a.dir === 2 ? 1 : 0; if (a.run) V.actors.delete('th'); }
}
/** เป็ดเดินเล่นใกล้ประตูเล้า */
function ducks(dt) {
  const c = s.b.find(b => b.type === 'coop' && b.st !== 'build' && !(V.place && V.place.id === b.id));
  for (let i = 0; i < 3; i++) {
    const k = 'd' + i; let a = V.actors.get(k); if (!c) { if (a) V.actors.delete(k); continue; }
    const at = () => { for (let t = 0; t < 12; t++) { const x = c.x - 1 + Math.random() * 4, y = c.y - 1 + Math.random() * 4; if (W(x | 0, y | 0)) return [x, y]; } return null; };
    if (a && a.c !== c.x * 24 + c.y) { V.actors.delete(k); a = null; } if (!a) { const q = at(); if (!q) continue; a = spawn({ id: k }, q[0], q[1]); a.duck = 1; a.c = c.x * 24 + c.y; }
    a.t += dt; if (moveActor(a, dt, .7)) continue; a.anim = 'idle'; if ((a.wait -= dt) < 0) { a.wait = 1 + Math.random() * 4; const q = at(), r = q && route(a.x, a.y, q[0], q[1]); if (r && r.length < 6) { a.path = r; if (r.length) r[r.length - 1] = q; } }
  }
}
/* ---- เพื่อนบ้าน: คนที่มาเยือนเดินข้ามสะพานมาทำงาน แล้วกลับ (หรือยืนรอเมื่อ stay) */
V.visitor = o => {
  const id = 'g' + (++V.gid || (V.gid = 1)), a = spawn({ id }, 13.5, 22.2); a.guest = 'scout' + (o.look || 0); a.name = o.name; a.stay = o.stay; a.jobs = []; a.wait = o.wait || 0; a.hide = a.wait > 0;
  a.path = route(13, 22, 13, 17); if (o.b) V.visitorJob(id, o.b, o.done); return id;
};
V.visitorJob = (id, b, done) => { const a = V.actors.get(id); if (a) a.jobs.push({ b, done, t: 1.5 }); };
function guest(id, a, dt) {
  a.t += dt; if (a.hide) { if ((a.wait -= dt) > 0) return; a.hide = false; }
  if (moveActor(a, dt, 2.6)) return; const j = a.jobs[0];
  if (j) {
    const n = R.BUILD[j.b.type].size;
    if (!j.at) { const L = []; for (let i = 0; i < n; i++) L.push([j.b.x + i, j.b.y + n], [j.b.x + n, j.b.y + i], [j.b.x - 1, j.b.y + i], [j.b.x + i, j.b.y - 1]); const g = L.filter(([x, y]) => W(x, y)).map(q => [q, route(a.x, a.y, q[0], q[1])]).filter(q => q[1]).sort((p, q) => p[1].length - q[1].length)[0]; j.at = 1; a.path = g ? g[1] : []; if (a.path.length) return; }
    const dx = j.b.x + n / 2 - a.x, dy = j.b.y + n / 2 - a.y; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); a.anim = ATLAS.people[`${a.guest}.work.${a.dir}.0`] ? 'work' : 'idle';
    if (Math.floor(a.t * 8) % 6 === 4 && a.lf !== 4) V.spark(a, j.b); a.lf = Math.floor(a.t * 8) % 6;
    if ((j.t -= dt) <= 0) { a.jobs.shift(); a.anim = 'idle'; a.hop = 1; if (j.done) j.done(); }
    return;
  }
  a.anim = 'idle'; if (a.dir > 1) a.dir = a.dir === 2 ? 1 : 0; if (a.stay) return;
  if (!a.bye) { a.bye = 1; a.path = route(a.x, a.y, 13, 22) || []; } else V.actors.delete(id);
}
/* ---- ของลอยน้ำ: กระทงจอดตามตลิ่ง ห่อของไหลมาจากต้นน้ำ */
const LAMPAT = [[7.7, 19.5], [9.4, 20.3], [11.2, 19.6], [4.3, 15.3], [3.2, 12.6], [15.7, 19.6], [17.4, 20.4], [19.2, 19.7]], GOODAT = [[5.4, 17.2], [4, 14.3], [6.6, 18.6], [3, 11.4], [8.6, 20.4], [10.4, 20.5], [12.2, 20.4], [16.6, 19.6]];
const STREAM = [[1.2, 9.4], [2.4, 10.8], [2.8, 12.6], [3.4, 14.4], [4.4, 16.2], [5.8, 17.8], [7.4, 19.2], [9.6, 20], [12, 20.2], [15, 20], [18, 20.4], [20.4, 21.6], [23, 22.6]];
const dry = (x, y) => s.b.some(b => { const n = R.BUILD[b.type].size; return x > b.x - .3 && x < b.x + n + .3 && y > b.y - .3 && y < b.y + n + .3; });
/** list: [{id, k:'krathong'|'float_food'.., ...ข้อมูลแตะ}] คงตำแหน่งเดิมของชิ้นที่มีอยู่ */
V.setFloats = (list, calm) => {
  const old = new Map(V.floats.map(f => [f.id, f])), keep = V.floats.filter(f => f.go), used = new Set(), out = [];
  for (const o of list) { const f = old.get(o.id); if (f && !f.go && !dry(f.x, f.y)) { used.add(f.x); out.push(Object.assign(f, o)); } }
  for (const o of list) { if (out.some(f => f.id === o.id)) continue; const q = (o.k === 'krathong' ? LAMPAT : GOODAT).find(([x, y]) => !used.has(x) && !dry(x, y)); if (!q) continue; used.add(q[0]); let i = STREAM.findIndex(w => w[1] > q[1] || (w[1] > 18.5 && w[0] > q[0])); if (i < 0) i = STREAM.length; out.push({ ...o, x: q[0], y: q[1], path: calm && o.k === 'krathong' ? null : [...STREAM.slice(Math.max(0, i - 4), i), q], p: 0 }); }
  V.floats = [...out, ...keep];
};
/** ปล่อยลอยตามน้ำออกไปนอกหมู่บ้าน */
V.sendFloat = k => V.floats.push({ id: 'out' + V.t, k, go: 1, x: 11, y: 19.6, path: [[11.2, 19.4], ...STREAM.slice(8)], p: 0 });
function floatAt(f, dt) {
  if (!f.path) return [f.x + Math.sin(V.t * .7 + f.x) * .05, f.y];
  f.p += dt * .75; const i = Math.floor(f.p), P = f.path; if (i >= P.length - 1) { f.path = null; if (f.go) f.end = 1; return [f.x, f.y]; }
  const t = f.p - i; return [G.lerp(P[i][0], P[i + 1][0], t), G.lerp(P[i][1], P[i + 1][1], t)];
}
function nearest(x, y) { let b = null; for (let Y = 0; Y < 24; Y++) for (let X = 0; X < 24; X++) if (W(X, Y)) { const d = Math.hypot(X + .5 - x, Y + .5 - y); if (!b || d < b[2]) b = [X, Y, d]; } return b; }
V.spark = (a, b) => { const [x, y] = G.iso(a.x, a.y), sd = a.dir === 0 ? 14 : -14, c = b && b.type === 'quarry' ? '#dcdfd2' : b && b.type === 'lumber' ? '#e8bd6c' : '#eed8a0'; for (let i = 0; i < 4; i++) V.fx.push({ k: 'bit', x: x + sd, y: y - 4, vx: (Math.random() - .5) * 50, vy: -30 - Math.random() * 40, c, t: 0, d: .4 }); };
V.burst = (b, c = ['#fff4a4', '#fad65c', '#ffffff']) => { const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2, G.zAt(b.x, b.y)); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 80; V.fx.push({ k: 'bit', x, y: y - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 50, c: c[i % c.length], t: 0, d: .7 + Math.random() * .4, big: 1 }); } };
/** หยดน้ำโปรยลงสี่แปลง */
V.sprinkle = b => { for (const [i, j] of BED) { const [x, y] = G.iso(b.x + i, b.y + j, G.zAt(b.x, b.y)); for (let n = 0; n < 7; n++) V.fx.push({ k: 'bit', x: x + (Math.random() - .5) * 34, y: y - 30 - Math.random() * 12, vx: (Math.random() - .5) * 24, vy: -10 - Math.random() * 24, c: ['#7ad2c2', '#c0f0dc', '#5596d2'][n % 3], t: 0, d: .45 + Math.random() * .2, big: 1 }); } };
V.dust = b => { const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2, G.zAt(b.x, b.y)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; V.fx.push({ k: 'puff', x: x + Math.cos(a) * n * 26, y: y + Math.sin(a) * n * 13, vx: Math.cos(a) * 18, vy: Math.sin(a) * 9, t: 0, d: .5 }); } };

/* ---- วาด */
const bc = b => { const n = R.BUILD[b.type].size; return [b.x + n / 2, b.y + n / 2]; };
const LAMP = { house: [[-22, -16], [3, -36]], center: [[-40, -36], [26, -40], [2, -92]], dock: [[-54, -22]], kitchen: [[-24, -12], [14, -26]], tower: [[-10, -76]], pavilion: [[0, -74], [0, -26]], lantern: [[0, -26]], coop: [[-42, -20]] };
V.draw = () => {
  const z = G.cam.z, c = G.begin(z), Q = G.view, ox = Math.floor(G.cam.x - Q.dw / z / 2), oy = Math.floor(G.cam.y - Q.dh / z / 2);
  V.ox = ox; V.oy = oy;
  c.setTransform(1, 0, 0, 1, 0, 0); if (G.world) G.world.ground(c, ox, oy); else c.drawImage(G.img.ground, ox, oy, Q.w, Q.h, 0, 0, Q.w, Q.h);
  G.water(c, ox, oy, V.t);
  c.setTransform(1, 0, 0, 1, -ox, -oy);
  const F = M.falls; c.drawImage(G.img.falls, (Math.floor(V.t * 9) % F[4]) * F[2], 0, F[2], F[3], F[0], F[1], F[2], F[3]);
  for (const k of V.paths.keys()) {
    const x = k % 24, y = (k / 24) | 0, t = m.tile(x, y); if (t !== '.' && t !== 'h') continue;
    const h = (a, b) => V.paths.has(b * 24 + a) || s.b.some(q => q.type === 'center' && a >= q.x && a < q.x + 3 && b >= q.y && b < q.y + 3) ? 1 : 0;
    const [px, py] = G.iso(x, y, t === 'h' ? 1 : 0); G.spr(c, 'world', 'path' + (h(x + 1, y) | h(x, y + 1) << 1 | h(x - 1, y) << 2 | h(x, y - 1) << 3), px, py + 16);
  }
  const L = [], add = (d, f, sh) => { L.push([d, f]); if (sh) sh(); };
  const shadow = (k, x, y) => G.spr(c, 'world', k + '_s', x, y);
  if (V.place) drawPlaceTiles(c); if (G.world) G.world.draw(c, L, ox, oy);
  for (const [k, x, y] of M.ents) { const w = k === 'reeds' || k === 'lotus', [px, py] = G.iso(x, y, w ? -.14 : x > 15 && x < 19 && y > 2 && y < 6 ? G.zAt(x, y) : 0); if (px < ox - 90 || px > ox + Q.w + 90 || py < oy - 40 || py > oy + Q.h + 130) continue; if (!w) shadow(k, px, py); L.push([x + y, () => G.spr(c, 'world', k, px + (k === 'reeds' ? Math.round(Math.sin(V.t * 1.4 + x) * .8) : 0), py)]); }
  { const [px, py] = G.iso(13.5, 20.4); L.push([32.4, () => G.spr(c, 'world', 'bridge', px, py)]); }
  { const q = V.t * .02 % 1, bx = 15.5 + q * 3, [px, py] = G.iso(bx, 20.6 + q * .9 - .5 + Math.sin(V.t) * .01, -.1); L.push([bx + 20, () => G.spr(c, 'world', 'boat', px, py + Math.round(Math.sin(V.t * 1.6)))]); }
  if (s.raid) { const [px, py] = G.iso(3.1, 18.9); shadow('camp', px, py); L.push([21.4, () => G.spr(c, 'world', 'camp', px, py)]); }
  if (s.thief) { const [px, py] = G.iso(DEN[0], DEN[1]); G.spr(c, 'bandit', 'den_s', px, py); L.push([DEN[0] + DEN[1], () => G.spr(c, 'bandit', 'den', px, py)]); }
  for (const [x, y] of V.torch) { const [px, py] = G.iso(x, y), on = V.sky != null || V.night() > .25; G.spr(c, 'night', 'torch_s', px, py); L.push([x + y, () => G.spr(c, 'night', on ? 'torch.' + Math.floor(V.t * 9 + x) % 4 : 'torch', px, py)]); }
  for (const b of s.b) {
    if (V.place && V.place.id === b.id) continue;
    const [x, y] = bc(b), h = G.zAt(b.x + .5, b.y + .5), [px, py] = G.iso(x, y, h), n = R.BUILD[b.type].size;
    if (b.st === 'build') { shadow('site' + n, px, py); L.push([x + y, () => G.spr(c, 'world', 'site' + n, px, py)]); continue; }
    if (b.beds) { garden(c, L, b, px, py, h); continue; }
    const k = b.type + ((b.lv > 1 && (b.type === 'center')) ? '2' : b.type === 'house' && b.lv > 1 ? '2' : '') + (b.f && ATLAS.world[b.type + '~'] ? '~' : '');
    shadow(k, px, py); const sq = b.pop ? Math.max(0, b.pop -= .03) : 0;
    L.push([x + y - (b.type === 'dock' ? .9 : b.type === 'training' ? .7 : 0), () => { G.spr(c, 'world', k, px, py - Math.round(Math.sin(sq * 3.14) * 5)); if (V.sel === b.id) { c.globalAlpha = .18 + .1 * Math.sin(V.t * 5); G.spr(c, 'world', k, px, py, true); c.globalAlpha = 1; } }]);
  }
  for (const d of s.drift) { const [px, py] = G.iso(d.x, d.y), k = d.k === 'wood' ? 'drift' : 'pebble'; shadow(k, px, py); L.push([d.x + d.y, () => { G.spr(c, 'world', k, px, py); const f = (V.t * .6 + d.id * .37) % 1; if (f < .3) star(c, px + 8, py - 12, f / .3); }]); }
  for (const f of V.floats) { if (f.cx == null) continue; const [px, py] = G.iso(f.cx, f.cy, -.12), bob = Math.round(Math.sin(V.t * 1.8 + f.x * 3)); f.px = px; f.py = py + bob; L.push([f.cx + f.cy + (f.cx > 12.4 && f.cx < 14.6 && f.cy > 18 ? -1.4 : 0), () => { c.fillStyle = 'rgba(20,60,84,.3)'; c.beginPath(); c.ellipse(Math.round(px), Math.round(py) + 5, 17, 6, 0, 0, 7); c.fill(); G.spr(c, 'river', f.k, px, py + bob); if (f.k !== 'krathong' && !f.path) { const q = (V.t * .6 + f.x) % 1; if (q < .3) star(c, px + 12, py - 16, q / .3); } }]); }
  c.fillStyle = 'rgba(18,28,52,.34)';
  for (const [id, a] of V.actors) {
    if (a.hide) continue; const h = a.b && a.anim !== 'walk' && a.b.type === 'dock' ? .24 : V.onDock(a) ? .24 : G.zAt(a.x, a.y), [px, py] = G.iso(a.x, a.y, h); if (a.thief) { a.px = px; a.py = py; }      // ป้ายขอบจอต้องรู้ที่อยู่โจรแม้มันอยู่นอกจอ
    if (px < ox - 40 || px > ox + Q.w + 40 || py < oy - 20 || py > oy + Q.h + 70) continue;
    a.px = px; a.py = py; c.beginPath(); c.ellipse(Math.round(px) + (a.duck ? 1 : 3), Math.round(py), a.duck ? 8 : 11, a.duck ? 4 : 5, 0, 0, 7); c.fill();
    if (a.duck) { const y1 = a.hop ? (a.hop = Math.max(0, a.hop - .05), Math.sin(a.hop * 3.14) * 6) : 0; L.push([a.x + a.y, () => G.spr(c, 'river', `duck.${a.anim === 'walk' ? 'walk' : 'idle'}${a.dir === 1 || a.dir === 2 ? '~' : ''}.${Math.floor(a.t * (a.anim === 'walk' ? 8 : 2)) % 4}`, px, py - y1)]); continue; }
    if (a.thief) { L.push([a.x + a.y, () => G.spr(c, 'bandit', `civet${a.sack ? '' : 0}.${a.anim === 'walk' ? 'walk' : 'idle'}.${a.dir}.${Math.floor(a.t * (a.anim === 'walk' ? a.run ? 14 : 8 : 3)) % (a.anim === 'walk' ? 6 : 4)}`, px, py)]); continue; }
    const p = typeof id === 'number' ? R.person(s, id) : null, nm = p ? p.job + p.look : a.guest || a.pet || 'monkey', N = a.anim === 'walk' || a.anim === 'work' ? 6 : 4, fps = a.anim === 'walk' ? 10 : a.anim === 'work' ? 8 : 3;
    const y1 = a.hop ? (a.hop = Math.max(0, a.hop - .05), Math.sin(a.hop * 3.14) * 8) : 0;
    L.push([a.x + a.y + (a.x > 12.9 && a.x < 14.1 && a.y > 18 ? (a.y > 20.4 ? .0 : 0) + 1.2 : 0), () => G.spr(c, 'people', `${nm}.${a.anim}.${a.dir}.${Math.floor(a.t * fps) % N}`, px, py - y1)]);
  }
  if (V.place) { const P = V.place, n = R.BUILD[P.type].size, h = m.tile(P.x, P.y) === 'h' ? 1 : 0, [px, py] = G.iso(P.x + n / 2, P.y + n / 2, h), k = P.type + (P.f && (ATLAS.world[P.type + '~'] || P.type === 'garden') ? '~' : ''), b = P.type === 'garden' && P.id && R.find(s, P.id); L.push([P.x + P.y + n, () => { const up = 3 + Math.round(Math.abs(Math.sin(V.t * 3)) * 3); c.globalAlpha = P.ok ? .88 : .5; G.spr(c, P.type === 'garden' ? 'farm' : 'world', k, px, py - up); if (b) b.beds.forEach((q, i) => { if (q.k) crop(c, q, ...G.iso(P.x + BED[i][0], P.y + BED[i][1], h + SOIL + up / 39)); }); c.globalAlpha = 1; }]); }
  L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();
  for (const f of V.fx) drawFx(c, f); if (G.world) G.world.over(c, ox, oy);
  sky(c, ox, oy, Q);
  c.setTransform(1, 0, 0, 1, 0, 0);
  return G.end(z);
};
/** สวน: พื้นแปลงอยู่ล่างสุด พืชแต่ละแปลงเรียงตามความลึกของตัวเอง คนสวนจึงยืนระหว่างแปลงได้ */
function garden(c, L, b, px, py, h) {
  const k = 'garden' + (b.f ? '~' : ''), lit = V.sel === b.id, wet = R.soil(s, m, b).moist; G.spr(c, 'farm', k + '_s', px, py); if (b.pop) b.pop = Math.max(0, b.pop - .03);
  L.push([b.x + b.y + .3, () => { G.spr(c, 'farm', k, px, py); if (wet) BED.forEach(([i, j]) => { const [x, y] = G.iso(b.x + i, b.y + j, h + SOIL); G.spr(c, 'farm', 'soil.wet', x, y); }); if (lit) { c.globalAlpha = .18 + .1 * Math.sin(V.t * 5); G.spr(c, 'farm', k, px, py, true); c.globalAlpha = 1; } }]);
  b.beds.forEach((q, n) => { if (!q.k) return; const [i, j] = BED[n], [x, y] = G.iso(b.x + i, b.y + j, h + SOIL); L.push([b.x + b.y + i + j, () => crop(c, q, x, y - Math.round(Math.sin((b.pop || 0) * 3.14) * 4))]); });
}
/** ระยะของต้น: เพิ่งหว่าน งอก โตครึ่งหนึ่ง สุก */
const crop = V.crop = (c, q, x, y) => { const p = q.g / (R.CROP[q.k].time * 1000), n = p >= 1 ? 3 : p > .5 ? 2 : p > .15 ? 1 : 0; G.spr(c, 'farm', n ? q.k + '.' + n : 'seed.0', x, y); if (n === 3) { const f = (V.t * .5 + x * .13) % 1; if (f < .25) star(c, x + 6, y - 20, f / .25); } };
V.onDock = a => s.b.some(b => b.type === 'dock' && b.st === 'ok' && a.x > b.x + .05 && a.x < b.x + 1.95 && a.y > b.y + .05 && a.y < b.y + 1.95);
function star(c, x, y, t) { const r = Math.round(Math.sin(t * 3.14) * 4); c.fillStyle = '#fffbe0'; c.fillRect(x - r, y, r * 2 + 1, 1); c.fillRect(x, y - r, 1, r * 2 + 1); }
function drawFx(c, f) {
  const q = f.t / f.d;
  if (f.k === 'smoke') { const r = 3 + q * 6; c.globalAlpha = .5 * (1 - q); c.fillStyle = '#f3ede0'; c.beginPath(); c.ellipse(Math.round(f.x + q * 10 + Math.sin(f.t * 3) * 2), Math.round(f.y - q * 34), r, r * .8, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (f.k === 'bit') { const x = f.x + f.vx * f.t, y = f.y + f.vy * f.t + 160 * f.t * f.t; c.fillStyle = f.c; c.fillRect(Math.round(x), Math.round(y), f.big ? 3 : 2, f.big ? 3 : 2); }
  else if (f.k === 'puff') { c.globalAlpha = .7 * (1 - q); c.fillStyle = '#eed8a0'; const r = 4 + q * 7; c.beginPath(); c.ellipse(Math.round(f.x + f.vx * f.t), Math.round(f.y + f.vy * f.t - q * 5), r, r * .7, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (f.k === 'jump') { const a = Math.sin(q * 3.14), x = Math.round(f.x + q * 14 - 7), y = Math.round(f.y - a * 16); if (q > .05 && q < .95) { c.fillStyle = '#c4e6f4'; c.fillRect(x - 3, y - 1, 6, 2); c.fillStyle = '#5596d2'; c.fillRect(x - 3, y - 2, 5, 1); c.fillRect(x - 5, y - 2, 2, 3); } c.strokeStyle = 'rgba(226,248,240,' + (1 - q) + ')'; c.beginPath(); c.ellipse(Math.round(f.x + (q > .5 ? 7 : -7)), f.y, 3 + q * 9, 1.5 + q * 4, 0, 0, 7); c.stroke(); }
}
/* แสงตามเวลา: เช้า กลางวัน เย็น ค่ำ */
const TINT = [[0, 255, 236, 214], [.08, 255, 255, 255], [.5, 255, 255, 255], [.62, 255, 208, 158], [.72, 150, 142, 206], [.9, 138, 146, 214], [.97, 236, 196, 190], [1, 255, 236, 214]];
V.night = () => { const d = V.day; return Math.max(0, Math.min(1, d < .6 ? 0 : d < .74 ? (d - .6) / .14 : d < .9 ? 1 : 1 - (d - .9) / .09)); };
const FLY = Array.from({ length: 34 }, (_, i) => [3 + (i * 7.31) % 18, 4 + (i * 5.17) % 17, i]);
/** เงาเมฆกับสีของเวลา */
V.tint = (c, ox, oy, Q) => {
  // เงาเมฆ
  c.fillStyle = 'rgba(20,40,70,.10)'; for (let i = 0; i < 4; i++) { const x = (i * 620 + V.t * 9) % 2500 - 300, y = 180 + i * 270; c.beginPath(); c.ellipse(x, y, 170, 62, .1, 0, 7); c.ellipse(x + 110, y + 26, 120, 46, 0, 0, 7); c.fill(); }
  const d = V.day; let i = 0; while (TINT[i + 1][0] < d) i++; const a = TINT[i], b = TINT[i + 1], t = (d - a[0]) / (b[0] - a[0]), q = [1, 2, 3].map(k => Math.round(G.lerp(a[k], b[k], t)));
  if (q[0] < 254 || q[1] < 254 || q[2] < 254) { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${q})`; c.fillRect(ox, oy, Q.w, Q.h); c.globalCompositeOperation = 'source-over'; }
};
function sky(c, ox, oy, Q) {
  V.tint(c, ox, oy, Q); const n = V.night(); if (n <= .02) return;
  for (const f of V.floats) if (f.k === 'krathong' && f.px != null) G.glow(c, f.px, f.py - 14, 26, '255,176,72', n * (.85 + .15 * Math.sin(V.t * 5 + f.x)));
  for (const b of s.b) { if (b.st === 'build' || !LAMP[b.type]) continue; const [x, y] = bc(b), [px, py] = G.iso(x, y, G.zAt(b.x + .5, b.y + .5)); for (const [dx, dy] of LAMP[b.type]) G.glow(c, px + (b.f ? -dx : dx), py + dy, b.type === 'pavilion' ? 34 : 30, b.type === 'pavilion' ? '90,230,190' : '255,176,72', n * (.8 + .12 * Math.sin(V.t * 3 + x))); }
  for (const [x, y] of V.torch) { const [px, py] = G.iso(x, y), f = .86 + .14 * Math.sin(V.t * 8 + x * 3); G.glow(c, px, py - 34, 26, '255,190,90', n * f); G.glow(c, px, py - 14, 74, '255,140,50', n * f * .62); }
  if (V.eyes) eyes(c, n);
  if (s.raid) { const [px, py] = G.iso(3.5, 19.2); G.glow(c, px, py - 6, 44, '255,140,50', n * (.9 + .15 * Math.sin(V.t * 9))); }
  if (s.thief) { const [px, py] = G.iso(DEN[0], DEN[1]); G.glow(c, px, py - 12, 34, '255,196,90', n * (.7 + .15 * Math.sin(V.t * 5))); }
  for (const [x, y, k] of FLY) { const [px, py] = G.iso(x + Math.sin(V.t * .35 + k) * .9, y + Math.cos(V.t * .28 + k * 2) * .9), f = Math.max(0, Math.sin(V.t * 1.7 + k * 1.3)); if (f < .1) continue; c.fillStyle = `rgba(222,255,150,${f * n})`; c.fillRect(px | 0, (py - 16) | 0, 2, 2); G.glow(c, px, py - 15, 7, '190,255,110', f * n * .8); }
}

/** ดวงตาคืบเข้ามาจากนอกหุบเขา กะพริบเป็นจังหวะ */
function eyes(c, n) {
  LAIR.forEach(([a, b], i) => { for (let k = 0; k < 6; k++) { const q = V.eyes[i] * (1 - k * .07), x = G.lerp(a[0], b[0], q) + PACK[k][0] * .9, y = G.lerp(a[1], b[1], q) + PACK[k][1] * .9, [px, py] = G.iso(x, y); if (Math.sin(V.t * 1.3 + k * 2.1 + i) < -.82) continue; const col = ['#ffe27a', '#ff9a5a', '#c8ff9a'][k % 3]; c.globalAlpha = n * Math.min(1, V.eyes[i] * 3); c.fillStyle = col; c.fillRect(Math.round(px) - 5, Math.round(py) - 12, 3, 3); c.fillRect(Math.round(px) + 3, Math.round(py) - 12, 3, 3); c.globalAlpha = 1; } });
}

/* ---- โหมดจัดผัง */
V.startPlace = (type, b) => {
  const n = R.BUILD[type].size, P = V.place = { type, id: b ? b.id : 0, f: b ? b.f : 0, x: b ? b.x : 0, y: b ? b.y : 0 };
  if (!b) { const [wx, wy] = G.tileAt(G.cam.x, G.cam.y); let best = null; for (let y = 1; y < 21; y++) for (let x = 2; x < 22; x++) if (R.canPlace(s, m, type, x, y).ok) { const d = Math.hypot(x + n / 2 - wx, y + n / 2 - wy); if (!best || d < best[2]) best = [x, y, d]; } if (best) { P.x = best[0]; P.y = best[1]; } else { P.x = wx | 0; P.y = wy | 0; } }
  V.checkPlace();
};
V.checkPlace = () => { const P = V.place, q = R.canPlace(s, m, P.type, P.x, P.y, P.id); P.ok = q.ok; P.why = q.why; P.bonus = R.bonus(s, m, P.type, P.x, P.y, P.id); if (R.BUILD[P.type].make) P.yield = R.yieldOf(s, m, { id: P.id, type: P.type, lv: P.id ? R.find(s, P.id).lv : 1, x: P.x, y: P.y }); };
V.placeAt = (px, py) => { const P = V.place, n = R.BUILD[P.type].size; let [x, y] = G.tileAt(px, py); const [hx, hy] = G.tileAt(px, py, 1); if (m.tile(hx | 0, hy | 0) === 'h') { x = hx; y = hy; } const X = Math.floor(x - n / 2 + .5), Y = Math.floor(y - n / 2 + .5); if (X === P.x && Y === P.y) return false; P.x = X; P.y = Y; V.checkPlace(); return true; };
function drawPlaceTiles(c) {
  const P = V.place, d = R.BUILD[P.type], n = d.size;
  for (let y = 1; y < 21; y++) for (let x = 2; x < 22; x++) {
    const t = m.tile(x, y); if (Math.hypot(x - P.x, y - P.y) > 7.5) continue; const h = t === 'h' ? 1 : 0;
    const src = P.type === 'garden' ? m.water(x, y) : d.near && (d.near === 'water' ? m.water(x, y) : m.kind(x, y) === d.near);
    if (src) { G.diamond(c, x, y, h); c.fillStyle = `rgba(120,255,214,${.26 + .12 * Math.sin(V.t * 4)})`; c.fill(); }
    if (P.type === 'tower' && t === 'h') { G.diamond(c, x, y, 1); c.fillStyle = `rgba(255,236,130,${.3 + .12 * Math.sin(V.t * 4)})`; c.fill(); }
    if (t === '.' || t === 'h' || (P.type === 'dock' && 'swb'.includes(t))) { G.diamond(c, x, y, h); c.strokeStyle = 'rgba(255,255,240,.22)'; c.lineWidth = 1; c.stroke(); }
  }
  if (P.type === 'kitchen') for (const b of s.b) if (R.BUILD[b.type].make && R.gap(b, P) <= R.KITCHEN_R) { G.diamond(c, b.x, b.y, 0, 2); c.fillStyle = 'rgba(255,214,90,.4)'; c.fill(); }
  if (R.WARD[P.type] && R.nightOpen(s)) R.ROADS.forEach(r => { const w = R.WARD[P.type].r; for (let y = Math.max(1, r.at[1] - w); y <= r.at[1] + w; y++) for (let x = Math.max(2, r.at[0] - w); x <= r.at[0] + w; x++) if (m.tile(x, y) === '.') { G.diamond(c, x, y, 0); c.fillStyle = `rgba(255,160,60,${.36 + .1 * Math.sin(V.t * 4)})`; c.fill(); } });
  if (P.type === 'tower') for (const b of s.b) if (b.beds && R.gap(b, P) <= R.THIEF.near) { G.diamond(c, b.x, b.y, 0, 2); c.fillStyle = 'rgba(255,214,90,.4)'; c.fill(); }
  const h = m.tile(P.x, P.y) === 'h' ? 1 : 0; G.diamond(c, P.x, P.y, h, n); c.fillStyle = P.ok ? 'rgba(140,255,150,.5)' : 'rgba(255,90,80,.5)'; c.fill(); c.strokeStyle = P.ok ? '#eaffd8' : '#ffd0c0'; c.stroke();
}

/* ---- แตะโดนอะไร */
V.hit = (px, py) => {
  // ไอคอนที่ลอยเด่นมาก่อนทุกอย่าง  ป้ายเวลาและป้ายขาดคนมาก่อนตัวอาคารเฉพาะเมื่อแตะในกรอบป้ายพอดี  ขอบรอบป้ายมาหลังสุด เพราะอาจทับหลังคาบ้านข้าง ๆ
  const label = (hot, up = 4, down) => { let o = null; for (const q of V.marks) if (q.hot === hot && Math.abs(px - q.x) < q.w && py > q.y - q.h - up && py < q.y + (down ?? q.u) && (!o || q.d >= o.d)) o = q; return o && { ...o.o, hot }; };
  const icon = label(true) || label(false, 0, 0); if (icon) return icon; let best = null;
  const test = (o, d, x, y, w, h0, h1) => { if (px > x - w && px < x + w && py > y - h0 && py < y + h1 && (!best || d > best.d)) best = { ...o, d }; };
  for (const b of s.b) { const n = R.BUILD[b.type].size, [x, y] = bc(b), [a, q] = G.iso(x, y, G.zAt(b.x + .5, b.y + .5)), H = { center: 100, house: 60, tower: 96, pavilion: 66, dock: 40, training: 30, quarry: 44, lumber: 44, kitchen: 56, coop: 50, garden: 26, totem: 48, banner: 50, lantern: 36 }[b.type] || 20; test({ b }, x + y, a, q, n * 26, H, n * 12); }
  for (const d of s.drift) { const [x, y] = G.iso(d.x, d.y); test({ drift: d }, 99, x, y, 20, 20, 12); }
  for (const f of V.floats) if (!f.go && f.px != null) test({ float: f }, 100, f.px, f.py - 6, 24, 24, 16);
  for (const [x, y, i] of V.torch) { const [a, q] = G.iso(x, y); test({ torch: i + 1 }, x + y - .4, a, q, 16, 50, 6); }
  if (s.raid) { const [x, y] = G.iso(3.1, 19.3); test({ raid: 1 }, 98, x, y, 72, 50, 44); }
  if (s.thief) { const [x, y] = G.iso(DEN[0], DEN[1]); test({ den: 1 }, 98, x, y, 46, 46, 18); }
  { const a = V.actors.get('th'); if (a && !a.run && a.px != null) test({ thief: a }, 120, a.px, a.py, 26, 46, 14); }
  for (const [id, a] of V.actors) if (!a.hide && a.px != null && !a.foe && !a.thief) test(a.duck ? { duck: a } : a.guest ? { guest: a } : a.pet ? { pet: id } : { p: id }, a.x + a.y + (a.anim === 'walk' || (a.anim === 'idle' && !(a.goal !== 'idle' && a.b && a.b.beds)) ? .6 : -50), a.px, a.py, 10, 34, 2);
  return best || label(false);
};
})();
