/* กติกาของแผนที่เปิด: ทีมชาวบ้านจริงออกจากสะพาน ปูทาง ข้ามเหว เจอภัย และค้นพบสถานที่  ไม่แตะ DOM ให้บอตเล่นใน Node ได้
   ของทุกอย่างอยู่ในคลังของหมู่บ้าน (S.res)  สภาพโลกเก็บใน S.world แบบอัดเป็นบิต  การสู้ใช้ Rules ของเกมทั้งหมด
   make(M, D) สร้างกติกาให้แผนที่หนึ่งผืน  ป่าฝั่งใต้อยู่ท้ายไฟล์นี้  ลุ่มน้ำอยู่ใน basin/rules.js */
(function (root) {
'use strict';
const WORLD = root.WORLD || require('./art/world.js'), R = root.Rules || require('../js/rules.js');
const at = (d, s) => [((s + d) / 2 | 0) - 2, ((s - d) / 2 | 0) + 14];      // d ซ้ายขวาบนจอ  s บนลงล่างบนจอ (พิกัดเดียวกับ tools/art/world.py)
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]], MIN = 6e4;
R.FOES.tiger = { name: 'เสือลายเมฆ', hp: 250, atk: 36, def: 11, spd: 17, boss: true, ai: ['snipe', 'hit', 'wind', 'heavy', 'open'] };

/* อาชีพที่ฝึกในหมู่บ้านคือความสามารถนอกหมู่บ้าน */
const SKILL = {
  scout: 'มองเห็นไกล หมอกเปิดกว้างกว่า', guard: 'ทุบโขดหินเปิดทางลัดได้', spear: 'ตัดต้นไม้ได้ไม้เพิ่มเท่าตัว',
  sling: 'ได้กลิ่นศัตรูตั้งแต่อยู่ในหมอก', heal: 'ทีมค่อย ๆ หายเจ็บระหว่างเดิน',
};
const COST = { road: 0, ground: 1, tree: 1, rock: 1, water: 4, gorge: 10, camp: 12, rest: 8, go: 10 }, YIELD = 4, LOW = .2;
const ROCK = ['rock1', 'rock2', 'rock3', 'boulder'];

/** M = ภาพและช่องของแผนที่  D = ของบนแผนที่: GATE FOES SITES ITEMS และตะขอที่ต่างกันไปในแต่ละผืน */
function make(M, D) {
const N = M.n, NN = N * N, { GATE, FOES, SITES, ITEMS } = D, KEY = D.key || 'world', price = D.price || ((w, k) => COST[k]);
const id = (x, y) => y * N + x, xy = i => [i % N, i / N | 0], in_ = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

/* ---- แผนที่ตั้งต้น */
const cell = (x, y) => in_(x, y) ? M.grid[y][x] : 'x', wet = c => c === 'w' || c === 'v';
const siteAt = (x, y, pad = 0) => Object.keys(SITES).find(k => Math.max(Math.abs(x - SITES[k].at[0]), Math.abs(y - SITES[k].at[1])) <= SITES[k].r + pad) || null, solid = (x, y) => !!siteAt(x, y) || !!D.solid && D.solid(x, y);
const ENT = new Map(); for (const [k, x, y] of M.ent) ENT.set(id(x, y), k);
for (const [x, y] of D.boulder || []) if ('rh.'.includes(cell(x, y))) ENT.set(id(x, y), 'boulder');
const clear = (p, r) => { for (const i of [...ENT.keys()]) if (ENT.get(i) !== 'boulder' && dist(xy(i), p) < r) ENT.delete(i); };
for (const p of D.gates || [GATE]) clear(p, D.gates ? 3.4 : 2.6); for (const f of Object.values(FOES)) for (const p of f.sea ? [] : f.roam ? f.roam.path : [f.at]) clear(p, f.roam ? 1.2 : 2.6); for (const q of Object.values(SITES)) clear(q.at, 3.2); for (const i of ITEMS) clear(i.at, .5);
/** ของที่ตกอยู่ในช่องเดินไม่ได้ เลื่อนไปช่องว่างที่ใกล้ที่สุด */
const settleAt = p => { let b = null; for (let i = 0; i < NN; i++) { const q = xy(i); if (!'.h'.includes(cell(...q)) || solid(...q) || ENT.get(i) === 'boulder') continue; const d = dist(q, p); if (!b || d < b[1]) b = [q, d]; } return b[0]; };
for (const q of ITEMS) { q.at = settleAt(q.at); ENT.delete(id(...q.at)); }
for (const f of Object.values(FOES)) if (!f.sea) { f.at = settleAt(f.at); if (f.roam) f.roam.path = f.roam.path.map(settleAt); }
const OLD = D.old ? D.old(cell) : [], STUMP = D.stump || [], gateOf = w => w.gate || GATE;

/* ---- เซฟ: แผนที่ 9,216 ช่อง ช่องละบิต เป็นข้อความ 1,536 ตัวอักษรต่อชั้น */
const bits = a => { let t = ''; for (let i = 0; i < NN; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (a[i + k]) b |= 1 << k; t += String.fromCharCode(b); } return typeof btoa === 'function' ? btoa(t) : Buffer.from(t, 'latin1').toString('base64'); };
const unbits = t => { const a = new Uint8Array(NN), b = typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('latin1'); for (let i = 0; i < b.length; i++) { const c = b.charCodeAt(i); for (let k = 0; k < 8; k++) if (c >> k & 1) a[i * 8 + k] = 1; } return a; };
const fresh = () => { const w = { v: 1, seen: new Uint8Array(NN), road: new Uint8Array(NN), gone: new Uint8Array(NN), took: {}, beat: {}, found: {}, camp: null, charm: 0, roam: {}, team: null, tick: 0, stat: { tiles: 0, fights: 0, falls: 0, trips: 0 } }; w.road[id(...GATE)] = 1; for (const [x, y] of OLD) w.road[id(x, y)] = 1; for (const k in FOES) if (FOES[k].roam) w.roam[k] = { x: FOES[k].at[0], y: FOES[k].at[1], i: 1, a: 0 }; return w; };
const B64 = new RegExp('^[A-Za-z0-9+/]{' + NN / 6 + '}$'), num = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
/** ตรวจโลกที่มากับเซฟ คืนรูปที่เขียนลงเซฟได้ หรือ null เมื่อใช้ไม่ได้ */
function clean(q) {
  if (!q || q.v !== 1 || !['seen', 'road', 'gone'].every(k => typeof q[k] === 'string' && B64.test(q[k]))) return null;
  const obj = o => o && typeof o === 'object' ? o : {}, o = { v: 1, seen: q.seen, road: q.road, gone: q.gone, took: {}, beat: {}, found: {}, camp: null, charm: q.charm ? 1 : 0, roam: {}, team: null, tick: num(q.tick, 0, 1e9), stat: {} };
  ITEMS.forEach((_, i) => { if (obj(q.took)[i]) o.took[i] = 1; }); for (const k in FOES) if (Number.isFinite(obj(q.beat)[k])) o.beat[k] = num(q.beat[k], 1, 1e14); for (const k in SITES) if (obj(q.found)[k]) o.found[k] = 1;
  for (const k of ['tiles', 'fights', 'falls', 'trips']) o.stat[k] = Math.round(num(obj(q.stat)[k], 0, 1e9)); for (const k in FOES) if (obj(q.stat)['w_' + k] || o.beat[k]) o.stat['w_' + k] = 1; const ok = (x, y) => Number.isInteger(x) && Number.isInteger(y) && cell(x, y) !== 'x';
  if (Array.isArray(q.camp) && ok(q.camp[0], q.camp[1])) o.camp = [q.camp[0], q.camp[1]];
  for (const k in FOES) if (FOES[k].roam) { const r = obj(obj(q.roam)[k]); o.roam[k] = ok(r.x, r.y) && !wet(cell(r.x, r.y)) ? { x: r.x, y: r.y, i: Math.round(num(r.i, 0, FOES[k].roam.path.length - 1)), a: num(r.a, 0, 1) } : { x: FOES[k].at[0], y: FOES[k].at[1], i: 1, a: 0 }; }
  const t = obj(q.team); if (Array.isArray(t.ids) && t.ids.length === 3 && t.ids.every(Number.isInteger) && new Set(t.ids).size === 3 && ok(t.x, t.y)) o.team = { ids: [...t.ids], x: t.x, y: t.y, pet: typeof t.pet === 'string' && Object.hasOwn(R.PETS, t.pet) ? t.pet : null, hp: Object.fromEntries(t.ids.map(i => [i, num(obj(t.hp)[i], .05, 1, 1)])) };
  if (D.clean) D.clean(q, o); return o;
}
/** เปิดโลกจากเซฟของหมู่บ้าน  คนในทีมต้องยังอยู่และว่าง ไม่งั้นถือว่ากลับบ้านแล้ว */
function open(S) {
  const q = clean(S[KEY]), w = q ? { ...q, seen: unbits(q.seen), road: unbits(q.road), gone: unbits(q.gone) } : fresh(); w.S = S; if (D.open) D.open(w);
  if (w.team) { const P = w.team.ids.map(i => R.person(S, i)); if (P.every(p => p && !p.busy)) P.forEach(p => { p.busy = { t: 'trip', left: 0 }; }); else w.team = null; }
  if (w.team && !w.on && kind(w, w.team.x, w.team.y) !== 'road') [w.team.x, w.team.y] = gateOf(w); if (w.team) w.safe = [w.team.x, w.team.y]; look(w, ...gateOf(w), 1); return w;
}
/** เก็บเฉพาะช่องที่รู้จัก ของที่ใช้แค่ตอนเปิดหน้าไม่ติดไปกับเซฟ */
const pack = w => { const o = { seen: bits(w.seen), road: bits(w.road), gone: bits(w.gone) }; for (const k of ['v', 'took', 'beat', 'found', 'camp', 'charm', 'roam', 'team', 'tick', 'stat', 'safe', ...(D.keep || [])]) if (w[k] !== undefined) o[k] = w[k]; return o; }, store = (S, w) => { S[KEY] = pack(w); };

/* ---- ทีม */
const team = w => w.team ? w.team.ids.map(i => R.person(w.S, i)) : [], has = (w, j) => team(w).some(p => p.job === j);
function depart(w, ids, pet) {
  const S = w.S, P = ids.map(i => R.person(S, i)); if (w.team) return { ok: false, why: 'มีทีมอยู่ในป่าแล้ว' }; if (ids.length !== 3 || new Set(ids).size !== 3 || P.some(p => !p)) return { ok: false, why: 'เลือกให้ครบ 3 คน' };
  if (P.some(p => p.busy)) return { ok: false, why: 'มีคนในทีมยังไม่ว่าง' }; if (S.res.food < COST.go) return { ok: false, why: 'ต้องใช้เสบียง อาหาร ' + COST.go };
  S.res.food -= COST.go; P.forEach(p => { p.busy = { t: 'trip', left: 0 }; }); w.team = { ids: [...ids], x: gateOf(w)[0], y: gateOf(w)[1], pet: pet && S.pets.includes(pet) ? pet : null, hp: Object.fromEntries(ids.map(i => [i, 1])) }; w.stat.trips++; w.safe = [...gateOf(w)]; look(w, ...gateOf(w), 1); return { ok: true };
}
/** กลับถึงหมู่บ้าน: ทุกคนว่าง คนที่เจ็บหนักพักก่อน */
function home(w, lost) { if (!w.team) return []; const L = [], k = w.team.pet; if (k && w.S.posts && w.S.posts[k]) w.S.prest[k] = R.PET_REST * R.S; for (const p of team(w)) { const hurt = lost || w.team.hp[p.id] < .4; p.busy = hurt ? { t: 'rest', left: 45 * R.S, total: 45 * R.S } : null; if (hurt) L.push(p); } w.team = null; return L; }
const atGate = w => !!w.team && w.team.x === gateOf(w)[0] && w.team.y === gateOf(w)[1];

/* ---- ช่องและหมอก */
const ent = (w, x, y) => { const i = id(x, y); return w.gone[i] ? null : ENT.get(i) || null; }, seen = (w, x, y) => in_(x, y) && !!w.seen[id(x, y)], road = (w, x, y) => in_(x, y) && !!w.road[id(x, y)];
const item = (w, x, y) => ITEMS.find((q, i) => !w.took[i] && q.at[0] === x && q.at[1] === y);
const isTree = e => !!e && !ROCK.includes(e) && !e.startsWith('bush');
/** ชนิดของช่องในสายตาคนปูทาง  null = เดินไม่ได้ */
function kind(w, x, y) {
  const c = cell(x, y); if (c === 'x' || solid(x, y)) return null; if (road(w, x, y)) return 'road'; if (!D.camps && w.camp && w.camp[0] === x && w.camp[1] === y) return null;
  const e = ent(w, x, y); if (e) return ROCK.includes(e) ? (has(w, 'guard') ? 'rock' : null) : isTree(e) ? 'tree' : 'ground';
  return c === 'w' ? D.water && !D.water(w, x, y) ? null : 'water' : c === 'v' ? D.nogorge ? null : 'gorge' : 'ground';
}
/** แคมป์ที่ทีมใช้ได้  ลุ่มน้ำนับแคมป์ของเพื่อนด้วย */
const campsOf = D.camps || (w => w.camp ? [w.camp] : []), lit = D.lit || ((w, k) => !!w.found[k]);
/** under = หายไปพร้อมรังที่สังกัด  sea = อยู่บนเรือ กติกาของทะเลสาบขยับให้ (lake/rules.js) */
const alive = (w, k, now = Date.now()) => (!w.beat[k] || !!FOES[k].back && now - w.beat[k] > FOES[k].back * MIN) && !(FOES[k].under && !alive(w, FOES[k].under, now)), LAND = Object.keys(FOES).filter(k => !FOES[k].sea);
const posOf = (w, k) => FOES[k].sea ? [w.sea[k].x, w.sea[k].y] : FOES[k].roam ? [w.roam[k].x, w.roam[k].y] : FOES[k].at, rOf = k => FOES[k].r || 1.3;
const foeAt = (w, x, y, pad = 0) => LAND.find(k => alive(w, k) && dist([x, y], posOf(w, k)) <= rOf(k) + pad);
const sight = w => has(w, 'scout') ? 6.6 : 5;
/** ศัตรูที่เดินได้เห็นเฉพาะตอนอยู่ในสายตาของทีมหรือแคมป์ */
const spots = (w, k) => alive(w, k) && (FOES[k].roam ? !!w.team && dist([w.team.x, w.team.y], posOf(w, k)) <= sight(w) + 2.5 || campsOf(w).some(c => dist(c, posOf(w, k)) <= 7) : FOES[k].sea && D.eyes && D.eyes(w) || seen(w, ...posOf(w, k)));
function look(w, x, y, extra = 0) {
  const r = sight(w) + extra + (cell(x, y) === 'h' ? 3.5 : 0) + (D.sight ? D.sight(x, y) : 0), out = [];
  for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (in_(a, b) && !w.seen[id(a, b)] && Math.hypot(a - x, b - y) <= r) { w.seen[id(a, b)] = 1; out.push(id(a, b)); }
  return out;
}

/* ---- หาทาง: ชอบทางเดิม เลี่ยงน้ำกับเหว และเลี่ยงเขตศัตรูถ้ามีทางอื่น */
const W = { road: .35, ground: 1, tree: 2.4, rock: 3, water: 4.5, gorge: 11 };
function route(w, tx, ty, near) {
  const T = w.team, a = id(T.x, T.y), goal = i => { const [x, y] = xy(i); return near ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty; };
  const G = new Map([[a, 0]]), from = {}, open = [[0, a]], done = new Set(), F = LAND.filter(k => spots(w, k)).map(k => [posOf(w, k), rOf(k) + (FOES[k].roam ? 2.2 : .3)]); let end = -1;
  while (open.length) {
    let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [g, i] = open[m]; open[m] = open[open.length - 1]; open.pop(); if (done.has(i)) continue; done.add(i);
    if (goal(i)) { end = i; break; }
    const [x, y] = xy(i), pd = from[i] == null ? -1 : i - from[i];
    for (const [dx, dy] of D4) {
      const X = x + dx, Y = y + dy, j = id(X, Y); if (!in_(X, Y) || done.has(j) || !(w.seen[j] || D.known && w.road[j])) continue; const k = kind(w, X, Y); if (!k) continue;
      const v = g + W[k] + (F.some(q => dist([X, Y], q[0]) <= q[1]) ? 7 : 0) + (pd !== -1 && pd !== j - i ? .04 : 0); if (v < (G.get(j) ?? 1e9)) { G.set(j, v); from[j] = i; open.push([v, j]); }
    }
  }
  if (end < 0) return null; const L = []; for (let i = end; i !== a; i = from[i]) L.push(xy(i)); return L.reverse();
}
const campNear = (w, k) => w.camp && site(w, ...w.camp)[k] ? 2 : 0, gainOf = w => YIELD * (has(w, 'spear') ? 2 : 1) + campNear(w, 'forest');
/** สรุปค่าใช้จ่ายของเส้นทางก่อนกดไป */
function plan(w, x, y, near) {
  const path = route(w, x, y, near); return path && tally(w, path);
}
function tally(w, path) {
  let wood = 0, get = 0, fresh = 0, left = w.S.res.wood, stop = -1, water = 0, gorge = 0; const g = gainOf(w);
  path.forEach(([a, b], i) => { const k = kind(w, a, b), c = price(w, k); if (k === 'road') return; fresh++; if (k === 'water') water++; if (k === 'gorge') gorge++; wood += c; if (stop < 0 && left < c) stop = i; left += (k === 'tree' ? g : 0) - c; if (k === 'tree') get += g; });
  return { path, wood, get, fresh, water, gorge, stop, foe: path.map(q => LAND.find(k => spots(w, k) && dist(q, posOf(w, k)) <= rOf(k))).find(Boolean) || null };
}
/** ปลายทางยังอยู่ในหมอก: ไปสุดขอบที่มองเห็นในทิศนั้น */
function toward(w, x, y) {
  const L = [], T = [w.team.x, w.team.y], ok = ['road', 'ground', 'tree']; for (let i = 0; i < NN; i++) if (w.seen[i]) { const q = xy(i); if (ok.includes(kind(w, ...q))) L.push([dist(q, [x, y]), ...q]); } L.sort((a, b) => a[0] - b[0]);
  const d0 = dist(T, [x, y]); for (const [d, a, b] of L.slice(0, 24)) { if (d > d0 - .5) break; const p = plan(w, a, b); if (p && p.path.length) return { ...p, x: a, y: b }; } return null;
}
/** ก้าวหนึ่งช่อง: ปูทางถ้ายังไม่มี แล้วสัตว์กับโจรขยับตาม  คืนสิ่งที่เกิดขึ้น */
function step(w, x, y) {
  const T = w.team, r = w.S.res, k = kind(w, x, y); if (!k) return { ok: false, why: 'ทางนี้ไปไม่ได้' }; const c = price(w, k);
  if (r.wood < c) return { ok: false, why: k === 'gorge' ? 'ข้ามเหวใช้ไม้ช่องละ ' + c + ' แตะต้นไม้เพื่อตัดก่อน' : k === 'water' ? 'ไม้ไม่พอสร้างสะพาน แตะต้นไม้เพื่อตัด' : 'ไม้หมด แตะต้นไม้เพื่อตัด' };
  const o = { ok: true, k, wood: -c, fresh: k !== 'road' }; r.wood -= c;
  if (k === 'tree') o.got = gain(w, { wood: gainOf(w) }).wood || 0; if (ent(w, x, y)) { o.cut = ENT.get(id(x, y)); w.gone[id(x, y)] = 1; }
  if (o.fresh) { w.road[id(x, y)] = 1; w.stat.tiles++; } T.x = x; T.y = y; o.seen = look(w, x, y);
  if (has(w, 'heal')) for (const i of T.ids) T.hp[i] = Math.min(1, T.hp[i] + .008);
  const q = item(w, x, y); if (q) o.item = take(w, q); o.foe = foeAt(w, x, y) || null; if (!o.foe) { const h = prowl(w, o.fresh ? 2 : D.beats ? D.beats(w, x, y) : 1); if (h) { o.foe = h; o.jump = true; } } if (!o.foe) w.safe = [x, y]; return o;
}
/** ของเข้าคลังได้ไม่เกินความจุ คืนจำนวนที่ได้จริง */
const gain = (w, g) => { const o = {}, r = w.S.res; for (const k in g) { const n = Math.min(g[k], Math.max(0, (R.CAP[k] || 1e9) - (r[k] || 0))); if (n > 0) { r[k] = (r[k] || 0) + n; o[k] = n; } } return o; };
/** ของที่ได้ครั้งเดียวต้องได้ครบ แม้คลังเต็ม (เหมือนรางวัลด่าน)  ของที่ได้ซ้ำได้ใช้ gain */
const give = (w, g) => { R.gain(w.S, g); return { ...g }; };
function take(w, q) { w.took[ITEMS.indexOf(q)] = 1; const g = give(w, q.g); if (q.charm) w.charm = 1; return { ...q, g }; }
/** ตัดต้นไม้ที่ยืนติดกัน */
function chop(w, x, y) { const e = ent(w, x, y), T = w.team; if (!isTree(e) || Math.abs(T.x - x) + Math.abs(T.y - y) !== 1) return 0; if (w.S.res.wood >= R.CAP.wood) return -1; w.gone[id(x, y)] = 1; return gain(w, { wood: gainOf(w) }).wood; }
/** ไม้เกือบหมด: เก็บกิ่งไม้ตามพื้นได้เสมอ จึงไม่มีวันติดอยู่กลางทาง */
function gather(w) { const r = w.S.res; if (r.wood >= COST.water) return 0; const n = COST.water + 2 - r.wood; r.wood += n; return n; }

/* ---- สัตว์และโจรที่เดินหากิน */
const pass = (w, x, y) => { const c = cell(x, y); return (c === '.' || c === 'h' || c === 'r') && !solid(x, y) && !ROCK.includes(ent(w, x, y)) && !(w.camp && w.camp[0] === x && w.camp[1] === y); };
/** ก้าวถัดไปบนทางสั้นที่สุด ภายในรัศมีหากิน */
function next(w, k, to) {
  const f = FOES[k], q = w.roam[k], a = id(q.x, q.y), T = id(...to), from = new Map([[T, -1]]), Q = [T];
  for (let h = 0; h < Q.length && Q.length < 1600; h++) { const i = Q[h]; if (i === a) break; const [x, y] = xy(i); for (const [dx, dy] of D4) { const X = x + dx, Y = y + dy, j = id(X, Y); if (!in_(X, Y) || from.has(j) || !(pass(w, X, Y) || j === a) || dist([X, Y], f.at) > 24) continue; from.set(j, i); Q.push(j); } }
  const j = from.get(a); return j == null || j < 0 ? null : xy(j);
}
/** โลกเดินไป n จังหวะ  คืนชื่อฝูงที่มาถึงตัวทีม */
function prowl(w, n) {
  const T = w.team, now = Date.now(); w.tick += n;
  for (const k in w.roam) {
    if (!alive(w, k, now)) continue; const f = FOES[k].roam, q = w.roam[k]; if (w.beat[k]) { delete w.beat[k]; [q.x, q.y] = FOES[k].at; q.a = 0; } q.shy = Math.max(0, (q.shy || 0) - n);
    q.hunt = !!T && !q.shy && pass(w, T.x, T.y) && dist([T.x, T.y], [q.x, q.y]) <= f.sense + (q.hunt ? 2 : 0) - (w.bell || 0) && dist([T.x, T.y], FOES[k].at) <= 20; q.a += n * f.pace * (q.hunt ? 1 : .6);
    while (q.a >= 1) { q.a--; if (!q.hunt && dist([q.x, q.y], f.path[q.i]) < 1) q.i = (q.i + 1) % f.path.length; const p = next(w, k, q.hunt ? [T.x, T.y] : f.path[q.i]); if (p) [q.x, q.y] = p; else if (!q.hunt) q.i = (q.i + 1) % f.path.length; if (T && !q.shy && dist([q.x, q.y], [T.x, T.y]) <= 1.05) return k; }
  } return null;
}

/* ---- แคมป์: ตั้งได้จุดเดียว ย้ายได้  ทำเลเปลี่ยนสิ่งที่ได้ */
const around = (x, y, r, f) => { for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (Math.hypot(a - x, b - y) <= r + .3 && f(a, b)) return true; return false; };
function site(w, x, y) { let n = 0; around(x, y, 3, (a, b) => { if (isTree(ent(w, a, b))) n++; return false; }); return { water: around(x, y, 2, (a, b) => cell(a, b) === 'w'), hill: cell(x, y) === 'h', forest: n >= 4, foe: LAND.find(k => alive(w, k) && dist([x, y], FOES[k].at) <= 9) || null }; }
function campSpot(w) { const T = w.team; for (const [dx, dy] of D4) { const x = T.x + dx, y = T.y + dy, c = cell(x, y); if ((c === '.' || c === 'h') && !ent(w, x, y) && !road(w, x, y) && !item(w, x, y) && !solid(x, y) && !foeAt(w, x, y)) return [x, y]; } return null; }
function canCamp(w) { if (w.S.res.wood < COST.camp) return 'ต้องใช้ไม้ ' + COST.camp; if (dist([w.team.x, w.team.y], gateOf(w)) < (D.nocamp || 8)) return 'ใกล้หมู่บ้านเกินไป'; if (!campSpot(w)) return 'ตรงนี้ไม่มีที่ว่าง'; return ''; }
function camp(w) { const why = canCamp(w); if (why) return { ok: false, why }; const [x, y] = campSpot(w), q = site(w, x, y); w.S.res.wood -= COST.camp; w.camp = [x, y]; return { ok: true, at: [x, y], site: q, seen: look(w, x, y, q.hill ? 5 : 1.5) }; }
const near1 = (w, p) => !!p && !!w.team && Math.abs(w.team.x - p[0]) + Math.abs(w.team.y - p[1]) <= 1, atCamp = w => campsOf(w).find(c => near1(w, c)) || null, tired = w => !!w.team && w.team.ids.some(i => w.team.hp[i] < .995);
/** พักได้ที่แคมป์ หรือที่ศาลาหลังจุดไฟแล้ว (ฟรี) */
const bed = w => { const k = w.team && siteAt(w.team.x, w.team.y, 1); return k && SITES[k].bed && lit(w, k) ? 'shrine' : atCamp(w) ? 'camp' : null; };
function rest(w) { const b = bed(w); if (!b || !tired(w)) return { ok: false, why: b ? 'ทุกคนแข็งแรงดีอยู่แล้ว' : 'ต้องพักที่แคมป์' }; const c = b === 'shrine' || site(w, ...atCamp(w)).water ? 0 : COST.rest; if (w.S.res.food < c) return { ok: false, why: 'อาหารไม่พอ ต้องใช้ ' + c }; w.S.res.food -= c; for (const i of w.team.ids) w.team.hp[i] = 1; return { ok: true, food: c, at: b }; }

/* ---- สถานที่ */
const canFind = (w, k) => !!w.team && !w.found[k] && !SITES[k].work && !(SITES[k].guard && alive(w, SITES[k].guard)) && Math.max(Math.abs(w.team.x - SITES[k].at[0]), Math.abs(w.team.y - SITES[k].at[1])) <= SITES[k].r + 1;
function find(w, k) {
  if (!canFind(w, k)) return null; const q = SITES[k], out = []; w.found[k] = 1; const got = give(w, q.gain), show = f => { for (let i = 0; i < NN; i++) if (!w.seen[i] && f(...xy(i))) { w.seen[i] = 1; out.push(i); } };
  if (q.clear) show((x, y) => x + y - 12 < q.clear); if (q.sight) show((x, y) => dist([x, y], q.at) <= q.sight); return { ...q, gain: got, k, seen: out };
}

/* ---- การปะทะ: ตำแหน่งบนแผนที่กลายเป็นเงื่อนไขของศึก */
const edge = (w, k) => ({ high: cell(w.team.x, w.team.y) === 'h', camp: D.guard ? D.guard(w, k) : campsOf(w).some(c => dist(c, posOf(w, k)) <= 9), hurt: !!D.hurt && D.hurt(w, k), charm: k === 'golem' && !!w.charm });
/** ยืนบนเนินแล้วมองเห็นศัตรูในระยะ: ยิงเปิดศึกจากที่สูงได้ */
const reach = (w, k) => alive(w, k) && cell(w.team.x, w.team.y) === 'h' && dist([w.team.x, w.team.y], posOf(w, k)) <= 9;
function fight(w, k) {
  const f = FOES[k], e = edge(w, k), hp = {}, P = team(w).slice(); for (const p of P) hp[p.id] = Math.max(.12, w.team.hp[p.id]);
  P.sort((a, b) => (b.job === 'guard') - (a.job === 'guard') || (b.job === 'scout') - (a.job === 'scout') || hp[b.id] - hp[a.id]);
  const b = R.newBattle(w.S, P, f.foes, { hp, mul: f.mul, hit: f.hit, pet: w.team.pet });
  for (const u of b.u) { if (u.side && f.ai && f.ai[u.key]) { u.ai = f.ai[u.key]; u.intent = u.ai[u.off % u.ai.length]; } if (u.side) u.hp = Math.round(u.max * (1 - (e.high ? .18 : 0) - (e.charm ? .18 : 0) - (e.hurt ? .18 : 0))); else if (e.camp) u.sh = Math.round(u.max * .2); }
  return { b, edge: e, k };
}
/** หนึ่งจังหวะ: ต่อเนื่องไม่จำกัดรอบ  ไม่สั่งอะไรก็ตีปกติ */
function beat(b, cmd = {}) { const o = R.round(b, { plan: cmd.who ? 'skill' : cmd.plan || 'skill', who: cmd.who, pin: cmd.pin, pet: cmd.pet }); if (b.over === 'time') b.over = null; return o; }
/** ลองสู้ในใจโดยปล่อยให้ทีมตัดสินใจเอง: 2 น่าจะชนะ  1 สูสี  0 เสี่ยงมาก */
function odds(w, k) { const { b } = fight(w, k); for (let i = 0; i < 40 && !b.over; i++) { const c = R.auto(b); beat(b, c.plan === 'skill' ? c : { plan: c.plan, pin: c.pin, pet: c.pet }); } const L = b.u.filter(u => !u.side); return b.over !== 'win' && b.over !== 'fled' ? 0 : L.every(u => u.hp > 0) && L.reduce((a, u) => a + u.hp / u.max, 0) > 1.3 ? 2 : 1; }
/** จบศึก: res = win / lose / flee */
function settle(w, F, res) {
  const { b, k } = F, f = FOES[k], T = w.team, o = { res, k, gain: {}, lvup: [], lost: {} }; w.stat.fights++;
  for (const u of b.u) if (!u.side) T.hp[u.pid] = u.hp > 0 ? u.hp / u.max : LOW;
  if (res !== 'flee') for (const p of team(w)) R.grow(p, Math.round(f.xp * (res === 'win' ? 1 : .35)), o);
  const q = w.roam[k]; if (q) { [q.x, q.y] = f.at; q.a = 0; q.i = 1; q.shy = 14; q.hunt = false; }
  if (res === 'win') { const again = w.stat['w_' + k]; w.stat['w_' + k] = 1; w.beat[k] = Date.now(); o.gain = again ? gain(w, Object.fromEntries(Object.entries(f.win).map(([r, n]) => [r, Math.ceil(n / 2)]))) : give(w, f.win); w.S.wins++; if (f.calm && !(R.QUEST[w.S.quest] || {}).bait) w.S.thiefIn = Math.max(w.S.thiefIn || 0, f.calm * MIN); }
  else if (res === 'lose') {
    w.stat.falls++; if (f.rob) for (const [r, n] of [['wood', 20], ['food', 15]]) { const v = Math.min(n, w.S.res[r]); if (v) { w.S.res[r] -= v; o.lost[r] = v; } }
    const c = campsOf(w).map(p => [...p]).sort((a, b) => dist(a, [T.x, T.y]) - dist(b, [T.x, T.y])).flatMap(p => D4.map(([a, q]) => [p[0] + a, p[1] + q])).find(q => road(w, ...q)); if (c) { [T.x, T.y] = c; for (const i of T.ids) T.hp[i] = Math.max(.5, T.hp[i]); o.back = 'camp'; } else { o.back = 'home'; home(w, true); }
  } else [T.x, T.y] = w.safe && road(w, ...w.safe) ? w.safe : gateOf(w);
  return o;
}
/** ผืนดินที่เดินถึงกันได้โดยไม่ข้ามน้ำหรือเหว  across = ทางไปถึงผืนนั้นแล้วหรือยัง */
const region = p => { const L = new Uint8Array(NN), q = [id(...p)]; L[q[0]] = 1; while (q.length) { const [x, y] = xy(q.pop()); for (const [a, b] of D4) { const X = x + a, Y = y + b, i = id(X, Y); if (in_(X, Y) && !L[i] && !'xwv'.includes(cell(X, Y))) { L[i] = 1; q.push(i); } } } return L; };
const across = (w, L) => { for (let i = 0; i < NN; i++) if (w.road[i] && L[i]) return true; return false; };
return { M, N, KEY, price, GATE, SKILL, FOES, SITES, ITEMS, COST, ENT, OLD, STUMP, ROCK, D4, id, xy, at, dist, in_, cell, wet, siteAt, solid, bits, unbits, fresh, clean, open, pack, store, team, has, gateOf, depart, home, atGate, ent, isTree, seen, road, item, kind, alive, posOf, rOf, foeAt, spots, sight, look, route, plan, tally, toward, step, gain, give, take, gainOf, chop, gather, prowl, pass, site, campsOf, campSpot, canCamp, camp, atCamp, bed, tired, rest, lit, canFind, find, edge, reach, fight, beat, odds, settle, region, across };
}

/* ================================================================ ป่าฝั่งใต้ ต่อจากหมู่บ้าน */
/* roam = เดินหากิน ทุกก้าวของทีมคือหนึ่งจังหวะของมัน  ปูทางใหม่กินสองจังหวะ เดินบนถนนกินจังหวะเดียว จึงหนีบนถนนได้
   back = นาทีจริงก่อนกลับมาใหม่  ไม่มี = ชนะครั้งเดียวจบ */
/* สถานที่ให้ค้นพบ: guard = ต้องล้มตัวเฝ้าก่อน  r = ครึ่งความกว้างที่เดินทับไม่ได้ */
const Wild = make(WORLD, {
  GATE: [13, 23],
  FOES: {
    prowl:  { name: 'ลิงหากิน', at: at(-2, 33), foes: ['monkey', 'monkey'], mul: 1, hit: .95, xp: 14, back: 8, win: { wood: 10, coin: 6 }, roam: { path: [at(-2, 33), at(9, 36), at(3, 42), at(-9, 40)], pace: .5, sense: 4.5 }, text: 'สองตัว เดินวนหาของกินแถวฝั่งแม่น้ำ' },
    monkey: { name: 'รังลิงโคลน', at: at(-5, 53), r: 3.3, foes: ['monkey', 'shroom', 'monkey'], mul: 1.5, hit: 1.15, xp: 26, win: { wood: 20, food: 20, coin: 15 }, text: 'ยึดสะพานเก่าไว้ ชนะแล้วได้ทางข้ามฟรี หรืออ้อมไปสร้างสะพานเอง' },
    golem:  { name: 'ผู้เฝ้าศาลา', at: at(3, 82), r: 3.5, foes: ['golem', 'toad'], mul: .85, hit: 1.05, xp: 45, win: { stone: 30, coin: 30 }, text: 'ยืนขวางหน้าศาลา ตั้งรับตอนมันจะทุบทั้งทีม' },
    bandit: { name: 'ค่ายโจรอีเห็น', at: at(-10, 119), r: 4.5, foes: ['civet', 'toad', 'civet'], ai: { civet: ['hit', 'snipe', 'wind', 'heavy'] }, mul: 1.8, hit: 1.4, xp: 40, back: 30, rob: 1, win: { coin: 45, wood: 20 }, calm: 20, text: 'เฝ้าทางซ้ายของภูเขา แพ้แล้วโดนปล้น ชนะแล้วโจรเลิกมาขโมยสวนไปพักใหญ่' },
    tiger:  { name: 'เสือลายเมฆ', at: at(18, 118), foes: ['tiger'], mul: 1.7, hit: 1.55, xp: 45, back: 15, win: { food: 60, coin: 20 }, roam: { path: [at(18, 118), at(22, 127), at(15, 135), at(23, 121), at(14, 110)], pace: .75, sense: 6.5 }, text: 'เดินล่าอยู่ทางขวาของภูเขา ถอยขึ้นถนนแล้วมันตามไม่ทัน' },
    bat:    { name: 'ฝูงค้างคาวหน้าถ้ำ', at: at(4, 139), r: 3, foes: ['bat', 'bat', 'heron'], mul: 1.6, hit: 1.3, xp: 45, win: { spice: 2, coin: 25 }, text: 'ดูดเลือดคนที่เจ็บที่สุด รักษาทีมให้เต็มก่อนเข้าใกล้' },
  },
  SITES: {
    shrine: { name: 'ศาลาธารหมอก', at: at(4, 87), r: 1, guard: 'golem', bed: 1, act: 'จุดไฟศาลา', gain: { core: 1 }, clear: 103, text: 'หมอกฝั่งนี้ของเหวจางหมด และทีมแวะพักที่นี่ได้ฟรี' },
    tower:  { name: 'ซากหอเฝ้าทาง', at: at(-13, 137), r: 1, act: 'ปีนขึ้นหอ', gain: { stone: 25, coin: 20 }, sight: 17, text: 'มองเห็นป่าลึกทั้งแถบจากบนหอ' },
    cave:   { name: 'ถ้ำใต้ภูเขา', at: at(3, 134), r: 1, guard: 'bat', act: 'เข้าถ้ำ', gain: { core: 2, stone: 40, spice: 2 }, text: 'แก่นธารฝังอยู่ในผนังถ้ำ' },
    dock:   { name: 'ท่าเรือร้าง', at: at(26, 130), r: 1, act: 'สำรวจท่าเรือ', gain: { wood: 30, shell: 3 }, text: 'เรือลำใหญ่ยังซ่อมได้ อีกฝั่งแม่น้ำยังไม่มีใครเคยไปถึง' },
  },
  ITEMS: [
    { k: 'logs', at: at(9, 31), g: { wood: 12 } }, { k: 'logs', at: at(-13, 42), g: { wood: 14 } }, { k: 'logs', at: at(8, 58), g: { wood: 14 } }, { k: 'logs', at: at(-2, 79), g: { wood: 14 } },
    { k: 'berry', at: at(-8, 38), g: { food: 15, herb: 1 } }, { k: 'berry', at: at(2, 66), g: { food: 15, herb: 1 } }, { k: 'berry', at: [45, 43], g: { food: 15, shell: 2 } },
    { k: 'chest', at: at(15, 46), g: { wood: 15, coin: 20 } }, { k: 'chest', at: at(-13, 82), charm: 1, g: { coin: 10 } },
    { k: 'logs', at: at(-6, 109), g: { wood: 18 } }, { k: 'logs', at: at(21, 108), g: { wood: 18 } }, { k: 'berry', at: at(-15, 113), g: { food: 20, herb: 2 } }, { k: 'berry', at: at(24, 120), g: { food: 20, spice: 1 } },
    { k: 'chest', at: at(-15, 131), g: { coin: 40, stone: 20 } }, { k: 'chest', at: at(19, 141), g: { coin: 40, spice: 2 } }, { k: 'chest', at: at(-1, 143), g: { core: 1, coin: 20 } },
  ],
  boulder: [[-13, 72], [-13, 73], [-12, 73], [-14, 73], [-13, 74], [-12, 74], [-14, 74], [-12, 72], [-14, 72], [-11, 73], [-15, 73], [-13, 75], [-13, 71], [-14, 75], [-12, 75], [-14, 71], [-12, 71]].map(q => at(...q)).filter(([x, y]) => x + y >= 84 && x + y <= 86),
  /** สะพานเก่าหน้ารังลิง: ช่องน้ำในแนวเดียวกันที่ปูไม้ไว้แล้ว */
  old(cell) { let best = null; const [a, b] = this.FOES.monkey.at; for (let x = a - 1; x <= a + 1; x++) { const L = []; let y = b; while (y > 0 && cell(x, y) !== 'w') y--; while (cell(x, y) === 'w') L.push([x, y--]); if (L.length && (!best || L.length < best.length)) best = L; } return best || []; },
  stump: [[53, 56], [41, 71]],                                            // จุดที่เหวแคบ หลักสะพานเก่าบอกไว้ให้เห็น
});
Wild.make = make; Wild.MID = Wild.region(Wild.FOES.monkey.at); Wild.DEEP = Wild.region(Wild.FOES.bandit.at);
/** สิ่งที่ควรทำต่อ */
Wild.goal = w => {
  const n = Object.keys(w.found).length, sea = Wild.lake && w.found.dock && !(w.S.lake && w.S.lake.cv); if (!Wild.across(w, Wild.MID)) return w.stat.tiles < 6 ? ['ปูทางเข้าไปในหมอก', 'แตะพื้นที่มองเห็น ทีมจะปูทางไปเอง'] : ['ข้ามลำธาร', 'สะพานเก่ามีลิงเฝ้า หรือสร้างเองตรงที่น้ำแคบ'];
  if (!w.found.shrine && !Wild.across(w, Wild.DEEP)) return Wild.alive(w, 'golem') ? ['หาช่องผ่านสันหิน', 'ศาลาธารหมอกอยู่หลังสันหินทางใต้'] : ['ไปที่ศาลาธารหมอก', 'แตะศาลาเพื่อจุดไฟ'];
  if (!Wild.across(w, Wild.DEEP)) return ['สร้างสะพานข้ามเหว', 'หลักไม้เก่าบอกจุดที่เหวแคบ ใช้ไม้ราว 30'];
  if (n < 4) return ['สำรวจป่าลึก ' + n + '/4 แห่ง', sea ? 'หรือเดินต่อจากท่าเรือร้างไปทะเลสาบ' : 'ภูเขาขวางอยู่ ซ้ายมีค่ายโจร ขวามีเสือ']; return ['เปิดแผนที่ครบแล้ว', sea ? 'ทางเก่าหลังท่าเรือร้างไปถึงทะเลสาบ' : 'อีกฝั่งแม่น้ำต้องใช้เรือ'];
};
if (typeof module !== 'undefined') module.exports = Wild; else root.Wild = Wild;
})(typeof window !== 'undefined' ? window : globalThis);
