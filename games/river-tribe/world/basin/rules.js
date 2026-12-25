/* กติกาของลุ่มน้ำ: แผนที่ผืนเดียวที่หมู่บ้านแปดหลังใช้ร่วมกัน  เดิน ปูทาง และสู้ด้วยกติกาเดียวกับป่า (make ใน world/rules.js)
   ของร่วม (ทาง สะพานใหญ่ ตลาด แคมป์ ทีม) มาจาก commons.js  ของส่วนตัว (หมอก สมบัติ ฝูงที่ชนะ) อยู่ใน S.basin */
(function (root) {
'use strict';
const M = root.BASIN || require('../art/basin/map.js'), Wild = root.Wild || require('../rules.js'), R = root.Rules || require('../../js/rules.js');
const at = (d, t) => [(t + 42 + d) / 2 | 0, (t + 42 - d) / 2 | 0], S_ = M.sites, NN = M.n * M.n;      // d ซ้ายขวาบนจอ  t บนลงล่างบนจอ (พิกัดเดียวกับ tools/art/basin.py)
/* ของขึ้นชื่อประจำประตู: ประตูที่มีถนนเกวียนถึงตลาดเอาของชนิดนั้นมาขาย */
const SPEC = ['herb', 'shell', 'spice', 'egg', 'spice', 'egg', 'herb', 'shell'], GATES = ['ประตูไผ่', 'ประตูหอย', 'ประตูพริก', 'ประตูเป็ด', 'ประตูแดง', 'ประตูรังนก', 'ประตูดอกหญ้า', 'ประตูปลา'];
/* งานร่วม: ไม้ BONUS.wood แรกและหินแรกของแต่ละหมู่บ้านนับสามเท่า ช่วยกันหลายบ้านจึงถูกกว่าทำคนเดียว  เสร็จแล้วยังเติมแผ่นชื่อ (PLANK) ได้เสมอ */
const WORKS = {
  market: { name: 'ตลาดเกาะกลาง', need: { wood: 100, stone: 60 }, bonus: { wood: 0, stone: 0 }, text: 'ซ่อมแล้วแลกของกันได้ ยิ่งมีประตูที่ต่อถนนเกวียนถึงตลาดมาก ยิ่งแลกคุ้ม' },
  east: { name: 'สะพานใหญ่ดงเสือ', need: { wood: 540, stone: 225 }, bonus: { wood: 60, stone: 25 }, text: 'ทางเดียวเข้าดงเสือ ในถ้ำมีกระดิ่งที่ทำให้สัตว์รู้ตัวช้าลง' },
  west: { name: 'สะพานใหญ่ซากวัดธาร', need: { wood: 540, stone: 225 }, bonus: { wood: 60, stone: 25 }, text: 'ทางเดียวเข้าซากวัดธาร ในซากมีตราช่างที่ทำให้สะพานกับถนนเกวียนใช้ของครึ่งเดียว' },
};
const PLANK = { wood: 40, stone: 20 }, LOT = 10, CART = 2, POINT = { food: 3, wood: 4, stone: 5, herb: 36, spice: 36, shell: 36, egg: 36 }, BASE = ['food', 'wood', 'stone'], HURT = 60 * 6e4;
const BIG = Object.fromEntries(M.big.map(b => [b.id, b.tiles.map(([x, y]) => y * M.n + x)])), GATE_ID = M.gates.map(([x, y]) => y * M.n + x);

const Z = Wild.make(M, {
  key: 'basin', known: 1, nocamp: 6, nogorge: 1, GATE: [...M.gates[0]], gates: [...M.gates, ...M.big.flatMap(b => b.ends)],
  FOES: {
    apeN:  { name: 'ลิงทุ่งเหนือ', at: at(-16, 38), foes: ['monkey', 'toad'], mul: 1.05, hit: 1, xp: 18, back: 12, win: { wood: 16, coin: 8 }, roam: { path: [at(-16, 38), at(-24, 32), at(-14, 18), at(-28, 42)], pace: .5, sense: 4.5 }, text: 'เดินหากินกลางทุ่งเหนือ ฝึกมาบ้างแล้วสู้ได้' },
    birdS: { name: 'นกกระสาทุ่งใต้', at: at(16, 74), foes: ['heron', 'monkey'], mul: 1.05, hit: 1, xp: 18, back: 12, win: { food: 24, coin: 8 }, roam: { path: [at(16, 74), at(26, 78), at(20, 96), at(28, 68)], pace: .55, sense: 4.5 }, text: 'บินต่ำหากินตามทุ่งใต้ หลบเก่ง ให้มือสลิงทำเครื่องหมายก่อน' },
    camN:  { name: 'ค่ายโจรช่องเขาเหนือ', at: at(13, 32), r: 3, foes: ['civet', 'toad', 'monkey'], ai: { civet: ['hit', 'snipe', 'wind', 'heavy'] }, mul: 2, hit: 1.45, xp: 34, back: 40, rob: 1, calm: 20, lair: 1, win: { coin: 35, wood: 20 }, text: 'คุมช่องแคบระหว่างภูเขากับลำธาร อ้อมซ้ายก็ได้ แพ้แล้วโดนปล้น' },
    camS:  { name: 'ค่ายโจรช่องเขาใต้', at: at(-13, 80), r: 3, foes: ['civet', 'shroom', 'monkey'], ai: { civet: ['hit', 'snipe', 'wind', 'heavy'] }, mul: 2.3, hit: 1.65, xp: 34, back: 40, rob: 1, calm: 20, lair: 1, win: { coin: 35, stone: 16 }, text: 'คุมช่องแคบระหว่างภูเขากับลำธาร อ้อมขวาก็ได้ แพ้แล้วโดนปล้น' },
    gaN:   { name: 'คางคกเฝ้าศาลาเหนือ', at: at(-19, 27), r: 2.4, foes: ['toad', 'shroom', 'toad'], mul: 2, hit: 1.5, xp: 30, win: { stone: 24, coin: 20 }, text: 'ตั้งเกราะเก่งแต่ช้า เล็งเห็ดพิษก่อน' },
    gaS:   { name: 'ฝูงเฝ้าศาลาใต้', at: at(19, 85), r: 2.4, foes: ['shroom', 'heron', 'toad'], mul: 2, hit: 1.5, xp: 30, win: { stone: 24, coin: 20 }, text: 'พิษกับการหลบมาพร้อมกัน พาหมอหรือมือสลิงไปด้วย' },
    golem: { name: 'ผู้เฝ้าซากวัด', at: at(-31, 78), r: 3.3, foes: ['golem', 'toad'], mul: 1.25, hit: 1.25, xp: 60, win: { stone: 40, coin: 40 }, text: 'ตัวใหญ่กว่าผู้เฝ้าศาลาในป่า ตั้งรับตอนมันจะทุบทั้งทีม' },
    tiger: { name: 'เสือดงตะวันออก', at: at(31, 33), foes: ['tiger', 'bat'], mul: 1.7, hit: 1.5, xp: 60, back: 20, win: { food: 60, coin: 30 }, roam: { path: [at(31, 33), at(36, 38), at(28, 36), at(34, 30)], pace: .75, sense: 6 }, text: 'มากับค้างคาว ถอยขึ้นถนนเกวียนแล้วมันตามไม่ทัน' },
    batE:  { name: 'ค้างคาวปากถ้ำ', at: at(34, 38), r: 2.4, foes: ['bat', 'bat', 'bat'], mul: 1.6, hit: 1.3, xp: 50, win: { spice: 2, coin: 30 }, text: 'กัดคนที่เจ็บที่สุดแล้วฟื้นตัว รักษาทีมให้เต็มก่อนเข้าใกล้' },
  },
  SITES: {
    market:  { name: 'ตลาดเกาะกลาง', at: [...S_.market], r: 1, work: 1, act: 'ดูตลาด', gain: {}, text: '' },
    shrineN: { name: 'ศาลาทุ่งเหนือ', at: [...S_.shrineN], r: 1, guard: 'gaN', bed: 1, act: 'จุดไฟศาลา', gain: { core: 1, herb: 2 }, sight: 14, text: 'แวะพักได้ฟรีทุกครั้ง' },
    shrineS: { name: 'ศาลาทุ่งใต้', at: [...S_.shrineS], r: 1, guard: 'gaS', bed: 1, act: 'จุดไฟศาลา', gain: { core: 1, spice: 2 }, sight: 14, text: 'แวะพักได้ฟรีทุกครั้ง' },
    towerN:  { name: 'หอเก่าฝั่งเหนือ', at: [...S_.towerN], r: 1, act: 'ปีนขึ้นหอ', gain: { stone: 25, coin: 20 }, sight: 19, text: 'มองเห็นฝั่งเหนือเกือบทั้งแถบ' },
    towerS:  { name: 'หอเก่าฝั่งใต้', at: [...S_.towerS], r: 1, act: 'ปีนขึ้นหอ', gain: { stone: 25, coin: 20 }, sight: 19, text: 'มองเห็นฝั่งใต้เกือบทั้งแถบ' },
    temple:  { name: 'ซากวัดธาร', at: [...S_.temple], r: 1, guard: 'golem', act: 'สำรวจซากวัด', gain: { core: 2, coin: 60 }, sight: 10, text: 'พบตราช่างโบราณ ต่อไปนี้สะพานไม้ในลุ่มน้ำใช้ไม้ช่องละ 2 และถนนเกวียนใช้หินช่องละ 1' },
    cave:    { name: 'ถ้ำดงเสือ', at: [...S_.cave], r: 1, guard: 'batE', act: 'เข้าถ้ำ', gain: { core: 1, coin: 60, herb: 2, spice: 2 }, sight: 10, text: 'พบกระดิ่งธาร ต่อไปนี้สัตว์และโจรในลุ่มน้ำรู้ตัวช้าลง' },
  },
  ITEMS: [
    ...[[-31, 28], [-6, 15], [27, 18], [-6, 44], [-24, 44]].map((q, i) => ({ k: i % 2 ? 'berry' : 'logs', at: at(...q), g: i % 2 ? { food: 18, herb: 1 } : { wood: 16 } })),
    ...[[31, 84], [6, 99], [-27, 95], [8, 70], [24, 68]].map((q, i) => ({ k: i % 2 ? 'berry' : 'logs', at: at(...q), g: i % 2 ? { food: 18, spice: 1 } : { wood: 16 } })),
    { k: 'chest', at: at(-20, 16), g: { coin: 30, shell: 2 } }, { k: 'chest', at: at(21, 26), g: { coin: 30, stone: 20 } }, { k: 'chest', at: at(20, 100), g: { coin: 30, shell: 2 } }, { k: 'chest', at: at(-20, 86), g: { coin: 30, stone: 20 } },
    { k: 'chest', at: at(38, 32), g: { core: 1, coin: 30 } }, { k: 'chest', at: at(-38, 80), g: { core: 1, coin: 30 } }, { k: 'chest', at: at(-28, 72), g: { coin: 40, spice: 2 } }, { k: 'chest', at: at(28, 40), g: { coin: 40, herb: 2 } },
  ],
  /* ---- ตะขอที่ต่างจากป่า */
  price: (w, k) => k === 'water' && w.found.temple ? 2 : Wild.COST[k], beats: (w, x, y) => w.cart[y * M.n + x] ? .5 : 1,
  camps: w => [...(w.camp ? [w.camp] : []), ...w.pals.filter(p => p.camp).map(p => p.camp)],
  /** เริ่มศึกพร้อมเกราะ: แคมป์ตัวเองในเก้าช่อง แคมป์เพื่อนในสี่ช่อง หรือทีมเพื่อนอยู่ใกล้ */
  guard: (w, k) => { const p = Z.posOf(w, k), T = [w.team.x, w.team.y], d = Z.dist; return !!w.camp && d(w.camp, p) <= 9 || w.pals.some(q => q.camp && d(q.camp, p) <= 4 || q.f && q.team && d([q.team.x, q.team.y], T) <= 6); },
  hurt: (w, k) => w.hurt[k] > Date.now(),
  keep: ['id', 'm', 'g', 'paid', 'use', 'log', 'thx', 'q', 'qs', 'h', 'cv', 'own'],
  clean(q, o) {
    const n = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : a, obj = v => v && typeof v === 'object' ? v : {}, ids = v => [...new Set((Array.isArray(v) ? v : []).filter(i => Number.isInteger(i) && i >= 0 && i < NN))].slice(0, QMAX);
    o.id = typeof q.id === 'string' && ID.test(q.id) ? q.id : ''; o.m = o.id ? n(q.m, 0, 127) : 0; o.g = n(q.g, 0, 7); o.paid = {}; for (const k in WORKS) if (Array.isArray(obj(q.paid)[k])) o.paid[k] = [n(q.paid[k][0], 0, 1e5), n(q.paid[k][1], 0, 1e5)];
    o.use = {}; for (const k of Object.keys(obj(q.use)).slice(0, 40)) if (/^\d{1,3}$/.test(k)) o.use[k] = n(q.use[k], 0, 1e9); o.thx = {}; for (const k of [...Object.keys(WORKS), 'link']) if (obj(q.thx)[k]) o.thx[k] = 1; o.log = n(q.log, 0, 1e9); o.q = ids(q.q); o.qs = ids(q.qs); o.h = Object.keys(Z.FOES).filter(k => Array.isArray(q.h) && q.h.includes(k)); o.cv = q.cv ? 1 : 0;
    const t = q.safe; if (Array.isArray(t) && t.length === 2 && t.every(v => Number.isInteger(v) && v >= 0 && v < M.n)) o.safe = [...t];
  },
  open(w) { Object.assign(w, { id: '', m: 0, g: 0, paid: {}, use: {}, thx: {}, log: 0, q: [], qs: [], h: [], cv: 0, ...Object.fromEntries(Object.entries(w).filter(([, v]) => v !== undefined)) }); Object.assign(w, { net: null, cart: new Uint8Array(NN), pals: [], hurt: {}, works: {}, path: '', from: null, lim: 0, bell: w.found.cave ? 2 : 0 }); seat(w); },
});
const ID = /^[a-z2-9]{10}$/, QMAX = 400, { id, xy, in_ } = Z, step0 = Z.step, find0 = Z.find, settle0 = Z.settle, clean0 = Z.clean, store0 = Z.store;
/** ประตูของเราคือบ้าน  ประตูทุกบานเดินถึงได้เสมอ */
function seat(w) { w.gate = M.gates[w.g]; for (const i of GATE_ID) w.road[i] = 1; }

/* ---- เดินและปูถนน: จดสิ่งที่ยังไม่ได้ส่งขึ้นลุ่มน้ำ */
const DIR = 'RDLU', full = w => w.q.length >= QMAX || w.qs.length >= QMAX;
Z.step = (w, x, y) => {
  const T = w.team, a = [T.x, T.y], fresh = Z.kind(w, x, y) !== 'road'; if (fresh && full(w)) return { ok: false, why: 'รอสัญญาณเน็ตก่อน ทางที่ปูไว้ยังส่งไม่ถึงลุ่มน้ำ' }; if (fresh && !w.id) return { ok: false, why: 'ยังไม่มีที่ในลุ่มน้ำ' }; if (fresh && w.lim) return { ok: false, why: LIM };
  const o = step0(w, x, y); if (!o.ok) return o; if (o.fresh) w.q.push(id(x, y));
  const k = DIR[Z.D4.findIndex(([p, q]) => a[0] + p === x && a[1] + q === y)]; if (k) { if (!w.path) w.from = a; w.path += k; if (w.path.length > 400) { w.path = ''; w.from = null; } } return o;
};
const LIM = 'วันนี้ปูทางในลุ่มน้ำนี้ครบ 600 ช่องแล้ว พรุ่งนี้ปูต่อได้', cartCost = w => w.found.temple ? 1 : CART, canPave = (w, i) => !!w.road[i] && !w.cart[i] && !GATE_ID.includes(i);
/** ปูหินทับทางที่ยืนอยู่ให้เป็นถนนเกวียน */
function pave(w) { const T = w.team, i = T && id(T.x, T.y), r = w.S.res; if (!T || !canPave(w, i)) return { ok: true, n: 0 }; const c = cartCost(w); if (!w.net || full(w)) return { ok: false, why: 'รอสัญญาณเน็ตก่อน' }; if (w.lim) return { ok: false, why: LIM }; if (r.stone < c) return { ok: false, why: 'หินหมด กลับมาปูต่อเมื่อไรก็ได้' }; r.stone -= c; w.cart[i] = 1; w.qs.push(i); return { ok: true, n: c }; }
Z.find = (w, k) => { const o = find0(w, k); if (o && k === 'cave') w.bell = 2; return o; };
Z.settle = (w, F, res) => { const o = settle0(w, F, res); if (res === 'win' && w.id && !w.h.includes(F.k)) w.h.push(F.k); if (o.back === 'home') { w.path = ''; w.from = null; } return o; };

/* ---- ถนนเกวียนถึงตลาด */
const nearMarket = i => { const [x, y] = xy(i), q = Z.SITES.market; return Math.max(Math.abs(x - q.at[0]), Math.abs(y - q.at[1])) === q.r + 1; };
/** ประตูไหนมีถนนเกวียนต่อถึงตลาดบ้าง */
function links(cart) { const L = new Uint8Array(NN), Q = [], ok = i => cart[i] || GATE_ID.includes(i); for (let i = 0; i < NN; i++) if (cart[i] && nearMarket(i)) { L[i] = 1; Q.push(i); } while (Q.length) { const [x, y] = xy(Q.pop()); for (const [a, b] of Z.D4) { const j = id(x + a, y + b); if (in_(x + a, y + b) && !L[j] && ok(j)) { L[j] = 1; Q.push(j); } } } return GATE_ID.map((i, g) => L[i] ? g : -1).filter(g => g >= 0); }
/** เส้นที่ใช้หินน้อยที่สุดจากประตูเราถึงตลาดบนทางที่มีอยู่แล้ว  null = ทางยังไปไม่ถึง */
function trunk(w) {
  const a = GATE_ID[w.g], D = new Map([[a, 0]]), from = {}, B = [[a], []]; let end = -1;                   // 0-1 BFS
  for (let c = 0; B[c] && end < 0; c++) { const Q = B[c]; B[c + 1] = B[c + 1] || []; for (let h = 0; h < Q.length; h++) { const i = Q[h]; if (D.get(i) !== c) continue; if (nearMarket(i)) { end = i; break; } const [x, y] = xy(i); for (const [p, q] of Z.D4) { const j = id(x + p, y + q); if (!in_(x + p, y + q) || !w.road[j]) continue; const v = c + (canPave(w, j) ? 1 : 0); if (v < (D.get(j) ?? 1e9)) { D.set(j, v); from[j] = i; (v === c ? Q : B[c + 1]).push(j); } } } if (!B[c + 1].length && end < 0 && Q.length === 0) break; }
  if (end < 0) return null; const L = [xy(end)]; for (let i = end; from[i] != null; i = from[i]) L.push(xy(from[i])); return { path: L.reverse(), left: D.get(end) };
}

/* ---- งานร่วม */
const pts = (k, r, n) => n + 2 * Math.min(n, WORKS[k].bonus[r]), RES2 = ['wood', 'stone'];
const sum = (k, by) => RES2.map((r, j) => Object.values(by).reduce((a, q) => a + pts(k, r, q[j]), 0));
/** ให้ได้อีกไม่เกินเท่าไรจึงพอดีกับที่ขาด  งานเสร็จแล้วให้ได้ถึงขนาดแผ่นชื่อ */
function room(k, by, m, done) { const mine = by[m] || [0, 0]; return RES2.map((r, j) => { if (done) return Math.max(0, PLANK[r] - mine[j]); const need = WORKS[k].need[r] - sum(k, by)[j]; if (need <= 0) return 0; const b = Math.max(0, WORKS[k].bonus[r] - mine[j]); return need <= b * 3 ? Math.ceil(need / 3) : b + need - b * 3; }); }
/** ความคืบหน้า 0 ถึง 1 */
const part = (k, by) => { const s = sum(k, by); return RES2.reduce((a, r, j) => a + Math.min(1, s[j] / WORKS[k].need[r]), 0) / 2; };
const workOf = (w, k) => w.works[k] || { by: {}, done: 0 };
/** ยืนอยู่ตรงไหนจึงส่งของให้งานนี้ได้ */
const atWork = w => { const T = w.team; if (!T) return null; if (Z.siteAt(T.x, T.y, 1) === 'market') return 'market'; const b = M.big.find(b => b.ends.some(e => Math.abs(e[0] - T.x) + Math.abs(e[1] - T.y) <= 1) || BIG[b.id].includes(id(T.x, T.y))); return b ? b.id : null; };
/** ส่งของ: หักจากคลังเลย ลุ่มน้ำตอบมาว่ารับเท่าไร ส่วนที่เกินคืน */
function donate(w, k, give) {
  if (atWork(w) !== k) return { ok: false, why: 'ต้องพาทีมไปถึงที่ก่อน' }; const q = workOf(w, k), o = room(k, { ...q.by, [w.m]: w.paid[k] || [0, 0] }, w.m, q.done), n = RES2.map((r, j) => Math.max(0, Math.min(o[j], w.S.res[r], give[r] || 0)));
  if (n.every((v, j) => v < Math.min(LOT, o[j] || LOT))) return { ok: false, why: o.some(v => v) ? 'ส่งครั้งละอย่างน้อย ' + LOT : 'รับครบแล้ว' };
  RES2.forEach((r, j) => { if (n[j] < Math.min(LOT, o[j])) n[j] = 0; w.S.res[r] -= n[j]; }); const p = w.paid[k] || [0, 0]; w.paid[k] = [p[0] + n[0], p[1] + n[1]]; return { ok: true, wood: n[0], stone: n[1] };
}

/* ---- ตลาด */
const linksOf = w => links(w.cart), rate = (L, g) => (50 + 5 * L.filter(q => q !== g).length) / 100;
/** ค้าขายได้ไหม: ทีมอยู่ที่ตลาด หรือมีถนนเกวียนจากประตูเราถึงตลาด */
function shop(w) { const L = linksOf(w), open = !!workOf(w, 'market').done, there = atWork(w) === 'market', on = L.includes(w.g); return { open, there, on, ok: open && (there || on), links: L, rate: rate(L, w.g), goods: [...BASE, ...new Set(L.map(g => SPEC[g]))] }; }
const quote = (q, a, n, b) => Math.floor(n * POINT[a] * q.rate / POINT[b] + 1e-6);
function trade(w, a, n, b) {
  const q = shop(w), r = w.S.res; if (!q.ok) return { ok: false, why: q.open ? 'ต้องมีถนนเกวียนถึงตลาด หรือพาทีมไปที่ตลาด' : 'ตลาดยังซ่อมไม่เสร็จ' }; if (a === b || !POINT[a] || !q.goods.includes(b)) return { ok: false, why: 'ตลาดไม่มีของนั้น' }; if (!Number.isInteger(n) || n < (BASE.includes(a) ? LOT : 1)) return { ok: false, why: 'ขายครั้งละอย่างน้อย ' + LOT }; if (r[a] < n) return { ok: false, why: R.RES[a] + 'ไม่พอ' };
  const v = quote(q, a, n, b); if (v < 1) return { ok: false, why: 'น้อยไป แลกไม่ได้สักชิ้น' }; if ((r[b] || 0) + v > R.CAP[b]) return { ok: false, why: 'คลัง' + R.RES[b] + 'รับไม่พอ' }; r[a] -= n; r[b] = (r[b] || 0) + v; return { ok: true, got: v };
}

/* ---- รับสภาพของร่วมจากลุ่มน้ำ */
/** ทางที่เห็น = ทางของลุ่มน้ำ + ทางของเราที่ยังส่งไม่ถึง */
function weave(w) {
  const o = w.net.own; for (let i = 0; i < NN; i++) { w.road[i] = o[i] ? 1 : 0; w.cart[i] = o[i] >> 7; } for (const i of w.q) w.road[i] = 1; for (const i of w.qs) { w.road[i] = 1; w.cart[i] = 1; } for (const i of GATE_ID) w.road[i] = 1; for (const k in BIG) if (workOf(w, k).done) for (const i of BIG[k]) { w.road[i] = 1; w.cart[i] = 1; }
  if (w.team && !w.road[id(w.team.x, w.team.y)]) { const T = w.team; let b = null; for (let i = 0; i < NN; i++) if (w.road[i]) { const q = xy(i), d = Z.dist(q, [T.x, T.y]); if (!b || d < b[1]) b = [q, d]; } [T.x, T.y] = b[0]; w.safe = [T.x, T.y]; w.path = ''; w.from = null; return true; } return false;
}
/** คำตอบจากลุ่มน้ำ  sent = สิ่งที่ส่งไป  คืนรายการที่ต้องบอกผู้เล่น */
function merge(w, r, sent) {
  const out = { back: {}, news: [], use: [], moved: false }, S = w.S, pay = g => { for (const k in g) if (g[k]) { S.res[k] += g[k]; out.back[k] = (out.back[k] || 0) + g[k]; } };
  if (w.id !== r.id) { w.id = r.id; w.q = []; w.qs = []; w.paid = {}; w.use = {}; w.h = []; w.log = 0; w.net = null; sent = null; } w.m = r.m; w.lim = r.lim || w.lim === r.day ? r.day : 0; out.lim = !!r.lim; if (w.g !== r.g) w.g = r.g; seat(w);
  if (!w.net) w.net = { own: new Uint8Array(NN), n: -1 }; if (r.all) w.net.own = C().unzip(r.all); else for (const [i, v] of r.chg || []) w.net.own[i] = v; w.net.n = r.n;
  if (sent) { const a = new Set(sent.t), b = new Set(sent.s), no = new Set([...(r.no || []), ...(r.dup || [])]), nos = new Set([...(r.nos || []), ...(r.dups || [])]); const mine = new Set(w.q), laid = new Set(w.qs);      // คืนเฉพาะช่องที่ยังค้างอยู่ คำตอบเดิมมาสองครั้งจึงคืนครั้งเดียว
    for (const i of sent.t) if (no.has(i) && mine.has(i)) { const c = Z.cell(...xy(i)); pay({ wood: c === 'w' ? Z.price(w, 'water') : 1 }); } for (const i of sent.s) if (nos.has(i) && laid.has(i)) pay({ stone: cartCost(w) }); w.q = w.q.filter(i => !a.has(i)); w.qs = w.qs.filter(i => !b.has(i) && !no.has(i)); w.h = w.h.filter(k => !sent.h.includes(k)); if (sent.path && w.path.startsWith(sent.path)) { w.path = w.path.slice(sent.path.length); w.from = w.path ? walkEnd(sent.from, sent.path) : null; } }
  w.works = r.works; w.mem = r.mem; w.pals = r.mem.filter(q => q.m !== w.m); w.hurt = {}; for (const k in r.hurt || {}) if (r.hurt[k][0] !== w.m) w.hurt[k] = Date.now() + r.hurt[k][1];
  if (sent) for (const k in WORKS) { const got = (workOf(w, k).by || {})[w.m] || [0, 0], p = w.paid[k] || [0, 0], s = sent.w[k] || [0, 0]; w.paid[k] = [0, 1].map(j => { if (got[j] >= p[j]) return got[j]; const over = s[j] - got[j]; if (over > 0) { pay({ [RES2[j]]: over }); return p[j] - over; } return p[j]; }); if (!w.paid[k][0] && !w.paid[k][1]) delete w.paid[k]; }
  for (const k in WORKS) { const q = workOf(w, k), g = (q.by || {})[w.m]; if (q.done && g && (g[0] || g[1]) && !w.thx[k]) { w.thx[k] = 1; const gain = { meal: 1, coin: 30 }; R.gain(S, gain); out.thx = [...(out.thx || []), { k, gain }]; } }
  for (const m in r.use || {}) { const was = w.use[m] || 0, v = r.use[m] - (r.use[m] < was ? 0 : was); if (v > 0) out.use.push([+m, v]); } w.use = { ...r.use }; out.news = (r.log || []).filter(e => e.i > w.log && e.m !== w.m); if (r.log && r.log.length) w.log = Math.max(w.log, r.log.at(-1).i);
  out.moved = weave(w); return out;
}
const C = () => root.Commons || require('./commons.js'), walkEnd = (p, s) => { let [x, y] = p; for (const c of s) { const [a, b] = Z.D4[DIR.indexOf(c)]; x += a; y += b; } return [x, y]; };
/** สิ่งที่จะส่งขึ้นลุ่มน้ำรอบนี้ ส่งซ้ำได้ผลเดิม */
const outbox = w => ({ id: w.id, n: w.net ? w.net.n : -1, t: w.q.slice(), s: w.qs.slice(), h: [...w.h], w: JSON.parse(JSON.stringify(w.paid)), c: w.camp, path: w.path, from: w.from, team: w.team ? { x: w.team.x, y: w.team.y, l: Z.team(w).map(p => p.job + p.look), p: w.team.pet } : null });

/* ---- เข้าออกลุ่มน้ำ */
/** ทีมเดินผ่านปากธารจากป่าเข้ามา: คนชุดเดิม แผลเดิม */
function cross(h, w) { if (!h.team || w.team || !w.id) return false; const T = h.team; h.team = null; w.team = { ...T, x: w.gate[0], y: w.gate[1], hp: { ...T.hp } }; w.safe = [...w.gate]; w.cv = 1; w.path = ''; w.from = null; w.stat.trips++; Z.look(w, ...w.gate, 1); return true; }
/** หมู่บ้านนี้ไม่มีที่ในลุ่มน้ำแล้ว: คืนของที่ส่งแล้วแต่ลุ่มน้ำยังไม่ได้รับ ทีมกลับบ้าน สมบัติที่เจอแล้วยังจำไว้ */
/** by = ส่วนที่ลุ่มน้ำยืนยันตอนย้ายออกว่ารับไว้แล้ว ไม่มีก็ใช้ที่รู้ล่าสุด */
function evict(w, by) { const n = w.q.reduce((a, i) => a + (Z.cell(...xy(i)) === 'w' ? Z.price(w, 'water') : 1), 0), s = w.qs.length * cartCost(w), back = { wood: n, stone: s }; if (w.net) for (const k in w.paid) { const got = (by ? by[k] : (workOf(w, k).by || {})[w.m]) || [0, 0]; RES2.forEach((r, j) => { back[r] += Math.max(0, w.paid[k][j] - got[j]); }); } if (back.wood || back.stone) R.gain(w.S, back); Object.assign(w, { id: '', m: 0, q: [], qs: [], h: [], paid: {}, use: {}, log: 0, lim: 0, camp: null, net: null, pals: [], works: {}, hurt: {}, path: '', from: null }); w.road.fill(0); w.cart.fill(0); seat(w); return { ...back, team: w.team ? Z.home(w) : null }; }
/** ยังไม่เคยมีที่ในลุ่มน้ำและไม่มีอะไรต้องจำ ก็ไม่ต้องเก็บ  เซฟจึงยังอ่านได้ด้วยเกมรุ่นก่อน */
Z.store = (S, w) => { if (w.id || w.cv) store0(S, w); else delete S.basin; };

/** สะพานใหญ่ที่ควรช่วยก่อน: แห่งที่คืบหน้ากว่า เท่ากันเอาแห่งใกล้ประตูเรา  null = เสร็จหมดแล้ว */
const nextBig = w => M.big.filter(b => !workOf(w, b.id).done).map(b => [b, part(b.id, workOf(w, b.id).by || {}), Z.dist(b.ends[0], w.gate)]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(q => q[0])[0] || null;
/** ที่หมายของเป้าหมายตอนนี้  null = ไม่มีจุดเดียวที่ต้องไป */
Z.aim = w => {
  if (!workOf(w, 'market').done) return { at: Z.SITES.market.at, name: WORKS.market.name }; if (!linksOf(w).includes(w.g)) { const t = trunk(w), L = t && w.team ? t.path.filter(q => canPave(w, id(...q))).sort((a, b) => Z.dist(a, [w.team.x, w.team.y]) - Z.dist(b, [w.team.x, w.team.y])) : []; return t ? L.length ? { at: L[0], name: 'ช่องที่ยังไม่ได้ปูหิน' } : null : { at: Z.SITES.market.at, name: WORKS.market.name }; }
  const b = nextBig(w); return b ? { at: b.ends[0], name: WORKS[b.id].name } : null;
};
/** สิ่งที่ควรทำต่อ */
Z.goal = w => {
  const mk = workOf(w, 'market'), L = linksOf(w), n = Object.keys(w.found).length, near = [...Array(NN).keys()].some(i => w.road[i] && nearMarket(i));
  if (!mk.done) return near ? ['ช่วยซ่อมตลาดเกาะกลาง', atWork(w) === 'market' ? 'กดช่วยสร้าง แล้วเลือกไม้กับหินที่จะส่ง' : 'พาทีมไปที่ตลาด แล้วส่งไม้กับหิน'] : ['ปูทางไปเกาะกลางแม่น้ำ', 'ช่องน้ำแคบสุดกว้างสามช่อง'];
  if (!L.includes(w.g)) { const t = trunk(w); return ['ต่อถนนเกวียนถึงตลาด', t ? 'ปูหินทับทางเดิมอีก ' + t.left + ' ช่อง แล้วค้าขายได้จากหมู่บ้าน' : 'ยังไม่มีทางจากประตูเราไปถึงตลาด']; }
  const big = nextBig(w); if (big) return ['ช่วยกันสร้าง' + WORKS[big.id].name, 'ของชุดแรกของแต่ละหมู่บ้านนับสามเท่า'];
  if (n < 6) { const L = Object.keys(Z.SITES).filter(k => !Z.SITES[k].work && !w.found[k]); return ['ค้นลุ่มน้ำ ' + n + '/6 แห่ง', 'เหลือ' + L.slice(0, 2).map(k => Z.SITES[k].name).join('กับ') + (L.length > 2 ? ' และอีก ' + (L.length - 2) + ' แห่ง' : L.every(k => k === 'temple' || k === 'cave') ? ' อยู่หลังสะพานใหญ่' : '')]; } if (L.length < 8) return ['ต่อถนนให้ครบแปดประตู ' + L.length + '/8', 'ยิ่งต่อมาก ตลาดยิ่งมีของและแลกคุ้มขึ้น']; return ['ลุ่มน้ำต่อถึงกันหมดแล้ว', 'แวะช่วยเพื่อน หรือสำรวจหาของที่เหลือ'];
};
Object.assign(Z, { MAP: M, WORKS, PLANK, LOT, CART, POINT, SPEC, GATES, GATE_ID, BIG, BASE, HURT, ID, QMAX, DIR, RES2, pts, sum, room, part, workOf, atWork, donate, links, linksOf, trunk, pave, canPave, cartCost, nearMarket, shop, quote, trade, rate, weave, merge, outbox, cross, evict, walkEnd, seat });
if (typeof module !== 'undefined') module.exports = Z; else root.Basin = Z;
})(typeof window !== 'undefined' ? window : globalThis);
