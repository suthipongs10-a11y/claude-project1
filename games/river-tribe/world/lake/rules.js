/* กติกาของทะเลสาบ (ขั้นที่ 3): ท่า แพ เรือใหญ่ น้ำเชี่ยว เรือโจร และการค้าทางเรือ  คน คลัง และการสู้เป็นชุดเดียวกับป่า (make ใน world/rules.js)
   สภาพอยู่ใน S.lake  โลกขยับเฉพาะตอนทีมขยับ  w.team.x,y คือที่ยืนหรือช่องที่เรืออยู่  w.on = เรือที่ทีมอยู่ */
(function (root) {
'use strict';
const M = root.LAKE || require('../art/lake/map.js'), Wild = root.Wild || require('../rules.js'), R = root.Rules || require('../../js/rules.js'), N = M.n, NN = N * N, MIN = 6e4;
const at = (d, t) => [Math.floor((t + 42 + d) / 2), Math.floor((t + 42 - d) / 2)], id = (x, y) => y * N + x, xy = i => [i % N, i / N | 0], in_ = (x, y) => x >= 0 && y >= 0 && x < N && y < N, D4 = Wild.D4, dist = Wild.dist;      // พิกัดเดียวกับ tools/art/lake.py
const S_ = M.sites, HOME = [...S_.yard], HULK = [HOME[0] - 3, HOME[1] + 1], HUT = [81, 57];

/* ---- น้ำ: ตัวเล็กคือน้ำเชี่ยว ตัวใหญ่คือสายน้ำใหญ่ */
const cell = (x, y) => in_(x, y) ? M.grid[y][x] : 'x', flow = (x, y) => in_(x, y) ? M.flow[y][x] : '.', FLOW = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] }, dirOf = c => FLOW[c.toLowerCase()] || null;
const rapid = (x, y) => 'rldu'.includes(flow(x, y)), main = (x, y) => 'RLDU'.includes(flow(x, y)), calm = (x, y) => cell(x, y) === 'w' && flow(x, y) === '.';
const REED = new Set(M.reed.map(q => id(...q))), STONE = new Set(M.rock.map(q => id(...q)));
const COST = { ...Wild.COST, dock: 20, raft: 12, ship: 60, call: 12 }, LOW = .2, ROOM = { raft: 2, ship: 6 }, NEED = 3, DOCKS = 4, SPANMAX = 4, SENSE = 5, CRATE = { wood: 10, food: 6 }, BACK = 10, HOLD = 60;
/** ฝีพาย: ชาวบ้านที่อู่อาสามาพาย จ่ายเป็นเสบียงตามระยะ  slow = โจรขยับกี่ช่องต่อเราหนึ่งช่อง */
const ROW = { 2: { eat: .14, slow: 1, name: 'กินน้อย แต่โจรตามทัน' }, 4: { eat: .27, slow: .67, name: 'พอดี ๆ โจรตามได้ช้ากว่า' }, 6: { eat: .42, slow: .5, name: 'หนีโจรสบาย แต่กินเสบียงมาก' } };
/** ลังแรกที่ส่งถึงท่าเพื่อนบ้าน และราคาแลกหลังจากนั้น [จำนวนลัง ของที่ได้] */
const FIRST = { coin: 80, core: 2, spice: 2, shell: 2 }, DEAL = { coin: [1, 12], stone: [1, 12], spice: [1, 1], shell: [1, 1], herb: [1, 1], core: [4, 1] };
/** ลังลอยน้ำ เก็บแล้วกลับมาใหม่ในสิบนาที */
const FLOAT = [at(-14, 29), at(5, 34), at(-1, 54), at(20, 66), at(-22, 73), at(34, 28), at(4, 75), at(30, 56)];
const FOES = {
  skiffA: { name: 'เรือโจรอีเห็น', sea: 1, under: 'lair', back: 8, foes: ['civet', 'monkey'], mul: 2.3, hit: 2, xp: 24, win: { wood: 12, coin: 8 }, way: [at(-10, 36), at(8, 32), at(7, 42), at(3, 56), at(-8, 57), at(6, 44)], text: 'พักที่ท่าให้หายดี หรือจ้างฝีพายเพิ่มแล้วหนี' },
  skiffB: { name: 'เรือโจรอีเห็น', sea: 1, under: 'lair', back: 8, foes: ['civet', 'monkey', 'civet'], mul: 2.3, hit: 2, xp: 32, win: { wood: 12, coin: 12 }, way: [at(-3, 72), at(4, 67), at(17, 57), at(24, 58), at(14, 68), at(-2, 79), at(-22, 78), at(-26, 68)], text: 'พักที่ท่าให้หายดี หรือจ้างฝีพายเพิ่มแล้วหนี' },
  heron: { name: 'นกกระสาหมอก', at: [S_.rudder[0] - 2, S_.rudder[1] + 2], r: 2.6, foes: ['heron'], mul: 3.2, hit: 2.2, xp: 30, win: { food: 24, coin: 15 }, text: 'ทำรังเฝ้าหางเสือเรือเก่า หลบเก่ง ให้มือสลิงทำเครื่องหมายก่อน' },
  lair: { name: 'รังโจรน้ำ', at: [...S_.lair], r: 3.2, back: 45, foes: ['civet', 'toad', 'civet'], spots: [[1.9, 1.4], [2.7, 0], [.2, 2.4]], mul: 2.2, hit: 1.8, xp: 45, win: { wood: 20, coin: 40 }, text: 'ลังที่ถูกปล้นอยู่ที่นี่ ล้มรังได้ เรือโจรจะหายไปจากทะเลสาบพักใหญ่' },
}, SEA = ['skiffA', 'skiffB'];
const SITES = {
  lamp: { name: 'ประภาคารเก่า', at: [...S_.lamp], r: 0, act: 'จุดไฟ', gain: { core: 1, coin: 20 }, sight: 17, text: 'ต่อไปนี้เห็นเรือโจรทั้งทะเลสาบ และเส้นทางที่มันลาดตระเวน' },
  port: { name: 'ท่าเพื่อนบ้าน', at: HUT, r: 1, work: 1, bed: 1, act: 'ค้าขาย', gain: {}, text: '' },
};
const ITEMS = [
  { k: 'sail', at: [S_.sail[0] + 1, S_.sail[1]], part: 1, g: {} }, { k: 'rudder', at: [...S_.rudder], part: 1, g: {} },
  { k: 'logs', at: at(-20, 15), g: { wood: 14 } }, { k: 'logs', at: at(-29, 46), g: { wood: 14 } }, { k: 'logs', at: at(-4, 48), g: { wood: 14 } }, { k: 'logs', at: at(24, 32), g: { wood: 14 } }, { k: 'logs', at: at(8, 58), g: { wood: 16 } },
  { k: 'berry', at: at(-12, 45), g: { food: 15, shell: 1 } }, { k: 'berry', at: at(-36, 33), g: { food: 15, herb: 1 } }, { k: 'berry', at: at(29, 37), g: { food: 15, shell: 1 } }, { k: 'berry', at: at(10, 95), g: { food: 15, spice: 1 } },
  { k: 'chest', at: [S_.lair[0] + 2, S_.lair[1] - 1], g: { coin: 40, core: 1 } }, { k: 'chest', at: [90, 54], g: { coin: 40, shell: 2 } }, { k: 'chest', at: [69, 69], g: { coin: 40, spice: 2 } },
];

/* ---- แผนที่ตั้งต้น คิดครั้งเดียวตอนโหลด */
const SOLID = new Set([[-1, 0], [0, 0], [1, 0]].map(([a, b]) => id(HULK[0] + a, HULK[1] + b)).concat(id(...S_.lair))), solid = (x, y) => SOLID.has(id(x, y));
/** ท่าหนึ่งแห่ง: ยื่นจากช่องริมฝั่งออกไปสองช่อง เรือจอดช่องที่สาม */
const pierAlong = (x, y, dx, dy) => ({ foot: [x, y], tiles: [[x + dx, y + dy], [x + dx * 2, y + dy * 2]], berth: [x + dx * 3, y + dy * 3], dir: [dx, dy] });
const pierFrom = (x, y, ok = calm) => { let best = null, top = -1; for (const [dx, dy] of D4) { if (![1, 2, 3].every(k => ok(x + dx * k, y + dy * k))) continue; let open = 0; for (let k = 4; k < 9 && ok(x + dx * k, y + dy * k); k++) open++; const v = open + (dx + dy) * .2; if (!best || v > top) { top = v; best = pierAlong(x, y, dx, dy); } } return best && { ...best, v: top }; };
const PORT = { ...pierAlong(77, 56, -1, 0), port: 1 };
/** น้ำนิ่งช่วงแคบที่ปูสะพานถึง: แนวตรงจากฝั่งถึงฝั่งไม่เกินสี่ช่อง */
const SPAN = (() => { const S = new Set(); for (const f of [(a, b) => [a, b], (a, b) => [b, a]]) for (let b = 0; b < N; b++) { let run = []; for (let a = 0; a <= N; a++) { const p = f(a, b); if (a < N && calm(...p)) { run.push(id(...p)); continue; } if (run.length && run.length <= SPANMAX && cell(...p) === '.' && cell(...f(a - run.length - 1, b)) === '.') run.forEach(i => S.add(i)); run = []; } } return S; })();
/** ถนนเดิมจากป่าถึงลานอู่ */
const OLD = (() => { const a = id(...M.gate), from = { [a]: -1 }, q = [M.gate]; while (q.length) { const [x, y] = q.shift(); if (x === HOME[0] && y === HOME[1]) break; for (const [u, v] of [D4[0], D4[3], D4[1], D4[2]]) { const p = [x + u, y + v], i = id(...p); if (cell(...p) !== '.' || solid(...p) || i in from) continue; from[i] = id(x, y); q.push(p); } } const L = []; for (let i = id(...HOME); i >= 0; i = from[i]) L.push(xy(i)); return L; })();
/** ผืนดินที่ติดกันโดยไม่ข้ามน้ำ */
const LANDS = (() => { const L = new Int16Array(NN); let n = 0; for (let i = 0; i < NN; i++) { if (L[i] || cell(...xy(i)) !== '.') continue; const q = [i]; L[i] = ++n; while (q.length) { const [x, y] = xy(q.pop()); for (const [a, b] of D4) { const j = id(x + a, y + b); if (cell(x + a, y + b) === '.' && !L[j]) { L[j] = n; q.push(j); } } } } return L; })(), landOf = (x, y) => LANDS[id(x, y)], SOUTH = landOf(...PORT.foot);
/** น้ำที่แพไปถึงกันได้โดยไม่ข้ามสายน้ำใหญ่ และผืนน้ำฝั่งบ้าน */
const SEAS = (() => { const L = new Int16Array(NN), ok = (x, y) => cell(x, y) === 'w' && !main(x, y); let n = 0; for (let i = 0; i < NN; i++) { if (L[i] || !ok(...xy(i))) continue; const q = [i]; L[i] = ++n; while (q.length) { const [x, y] = xy(q.pop()); for (const [a, b] of D4) { const j = id(x + a, y + b); if (ok(x + a, y + b) && !L[j]) { L[j] = n; q.push(j); } } } } return L; })();
const HOMESEA = (() => { let b = null; for (let i = 0; i < NN; i++) if (SEAS[i]) { const d = dist(xy(i), HOME); if (!b || d < b[0]) b = [d, SEAS[i]]; } return b[1]; })(), north = d => SEAS[id(...d.berth)] === HOMESEA;
const seaBfs = (a, b, ok) => { const from = new Map([[id(...a), -1]]), q = [a]; for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; if (x === b[0] && y === b[1]) { const L = []; for (let i = id(x, y); i >= 0; i = from.get(i)) L.push(xy(i)); return L.reverse(); } for (const [dx, dy] of D4) { const p = [x + dx, y + dy], i = id(...p); if (!from.has(i) && ok(...p)) { from.set(i, id(x, y)); q.push(p); } } } return null; };
/** เส้นลาดตระเวนของเรือโจร เดินวนบนน้ำนิ่ง */
for (const k of SEA) { const f = FOES[k], open = (x, y) => calm(x, y) && !SPAN.has(id(x, y)), W = f.way.map(p => { let b = null; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const q = [p[0] + i, p[1] + j]; if (open(...q) && (!b || dist(q, p) < dist(b, p))) b = q; } return b; }); f.loop = []; W.forEach((p, i) => { f.loop.push(...seaBfs(p, W[(i + 1) % W.length], open).slice(0, -1)); }); }
const DANGER = {}; for (const k of SEA) { DANGER[k] = new Set(); for (const [x, y] of FOES[k].loop) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) <= 3.2) DANGER[k].add(id(x + a, y + b)); }

/* ================================================================ */
const boat = (w, k = w.on) => k ? w[k] : null, taken = (w, x, y) => ['raft', 'ship'].some(k => w[k] && w[k].x === x && w[k].y === y);
const Z = Wild.make(M, {
  key: 'lake', GATE: HOME, gates: [HOME, S_.sail, S_.rudder, S_.lair, PORT.foot, HUT], FOES, SITES, ITEMS, solid, nocamp: 1e9, old: () => [...OLD, ...PORT.tiles],
  water: (w, x, y) => SPAN.has(id(x, y)) && !taken(w, x, y), sight: (x, y) => cell(x, y) === 'w' ? 2 : .6, eyes: w => !!w.found.lamp,
  camps: w => w.docks.map(d => d.foot), lit: (w, k) => k === 'port' || !!w.found[k], hurt: (w, k) => !!FOES[k].sea && !!w.on && Z.has(w, 'sling'),
  keep: ['cv', 'on', 'docks', 'raft', 'ship', 'rowers', 'eat', 'crates', 'stolen', 'float', 'parts', 'sea', 'done', 'last'],
  /** สร้างใหม่ทุกช่องจากค่าที่รู้จัก  ท่าและเรือต้องอยู่ในที่ที่อยู่ได้จริง */
  clean(q, o) {
    const n = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d, obj = v => v && typeof v === 'object' ? v : {}, p2 = v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) ? v : null;
    o.camp = null; o.cv = q.cv ? 1 : 0; o.done = q.done ? 1 : 0; o.rowers = ROW[q.rowers] ? +q.rowers : 4; o.eat = Number.isFinite(q.eat) ? Math.max(0, Math.min(1, q.eat)) : 0; o.crates = n(q.crates, 0, HOLD); o.stolen = n(q.stolen, 0, HOLD); o.parts = {}; for (const k of ['sail', 'rudder']) if (o.took[ITEMS.findIndex(i => i.k === k)]) o.parts[k] = 1;
    o.docks = []; for (const d of (Array.isArray(q.docks) ? q.docks : []).slice(0, DOCKS)) { const f = p2(obj(d).foot), v = p2(obj(d).dir); if (!f || !v || cell(...f) !== '.' || !D4.some(e => e[0] === v[0] && e[1] === v[1]) || o.docks.some(e => e.foot[0] === f[0] && e.foot[1] === f[1])) continue; const p = pierAlong(...f, ...v); if ([...p.tiles, p.berth].every(c => calm(...c))) o.docks.push(p); }
    for (const k of ['raft', 'ship']) { const b = obj(q[k]), ok = Number.isInteger(b.x) && Number.isInteger(b.y) && cell(b.x, b.y) === 'w' && !(k === 'raft' && main(b.x, b.y)); o[k] = ok ? { x: b.x, y: b.y, load: n(b.load, 0, ROOM[k]), ...(k === 'raft' ? { hull: n(b.hull, 1, 5) } : {}) } : null; } if (o.ship && !(o.parts.sail && o.parts.rudder)) o.ship = null;
    o.float = {}; for (let i = 0; i < FLOAT.length; i++) if (Number.isFinite(obj(q.float)[i])) o.float[i] = n(q.float[i], 0, 1e14); o.last = Number.isInteger(q.last) && o.docks[q.last] ? q.last : 0;
    o.sea = {}; for (const k of SEA) { const s = obj(obj(q.sea)[k]), L = FOES[k].loop, i = n(s.i, 0, L.length - 1), ok = Number.isInteger(s.x) && Number.isInteger(s.y) && calm(s.x, s.y); o.sea[k] = { i, x: ok ? s.x : L[i][0], y: ok ? s.y : L[i][1], mad: 0, cool: n(s.cool, 0, 60), part: 0 }; }
    o.on = (q.on === 'raft' || q.on === 'ship') && o.team && o[q.on] && o[q.on].x === o.team.x && o[q.on].y === o.team.y ? q.on : null; for (const k of ['sail', 'crate', 'trade']) o.stat[k] = n(obj(q.stat)[k], 0, 1e9);
    const t = p2(q.safe); if (t && in_(...t)) o.safe = [...t];
  },
  open(w) {
    for (const [k, v] of Object.entries({ cv: 0, on: null, docks: [], raft: null, ship: null, rowers: 4, eat: 0, crates: 0, stolen: 0, float: {}, parts: {}, done: 0, last: 0 })) if (w[k] === undefined) w[k] = v;
    if (!w.sea) { w.sea = {}; for (const k of SEA) { const L = FOES[k].loop, i = (k === 'skiffA' ? 14 : 30) % L.length; w.sea[k] = { i, x: L[i][0], y: L[i][1], mad: 0, cool: 0, part: 0 }; } } for (const k of ['sail', 'crate', 'trade']) w.stat[k] = w.stat[k] || 0; for (const d of [...w.docks, PORT]) for (const q of d.tiles) w.road[id(...q)] = 1;
  },
}), step0 = Z.step, home0 = Z.home, open0 = Z.open, store0 = Z.store, settle0 = Z.settle, { kind, seen, road, ent, has, foeAt, alive, spots, look, gain, isTree, gainOf, tired } = Z;
for (const [x, y] of OLD) Z.ENT.delete(id(x, y));
Z.SKILL = { scout: 'มองเห็นไกลขึ้นทั้งบนบกและในน้ำ', guard: 'คุมแพเก่ง แพทนแก่งได้อีกครั้ง และทุบโขดหินได้', spear: 'ตัดต้นไม้ได้ไม้เพิ่มเท่าตัว', sling: 'ยิงเรือโจรก่อนประชิด โจรเริ่มศึกโดย HP −18%', heal: 'ทีมค่อย ๆ หายเจ็บระหว่างเดินทาง' };
Z.open = S => { const w = open0(S); if (!w.team) { w.on = null; fetchBoats(w, ['ship'], DOCKS); } if (!w.cv) for (const [x, y] of OLD) look(w, x, y, -1.5); return w; };
/** ยังไม่เคยมาถึงก็ไม่ต้องเก็บ  เซฟจึงยังอ่านได้ด้วยเกมรุ่นก่อน */
Z.store = (S, w) => { if (w.cv) store0(S, w); else delete S.lake; };
Z.home = (w, lost) => { if (w.team && (w.on || landOf(w.team.x, w.team.y) !== landOf(...HOME))) fetchBoats(w); w.on = null; for (const k of SEA) w.sea[k].mad = 0; return home0(w, lost); };
Z.canCamp = () => 'ที่นี่พักได้ที่ท่าเรือ';
const pos = w => [w.team.x, w.team.y], hullMax = w => 3 + (has(w, 'guard') ? 1 : 0) + (w.team && w.team.pet === 'otter' ? 1 : 0), piers = w => [...w.docks, PORT];
const pierAt = (w, x, y) => piers(w).find(d => d.tiles.some(q => q[0] === x && q[1] === y)) || null, dockAt = w => !w.team || w.on ? null : piers(w).find(d => d.foot[0] === w.team.x && d.foot[1] === w.team.y) || pierAt(w, w.team.x, w.team.y);
/** น้ำที่เรือชนิดนั้นลอยไปได้ */
const swim = (w, k, x, y) => cell(x, y) === 'w' && !road(w, x, y) && !(k === 'raft' && main(x, y));
/** แพเข้าน้ำเชี่ยวแล้วถูกพัดไปอีกหนึ่งช่องเสมอ คาดเดาได้ก่อนกดไป */
function drift(w, k, x, y) { const o = { x, y, hit: 0, via: null }; if (k !== 'raft' || !rapid(x, y)) return o; const [a, b] = dirOf(flow(x, y)), X = x + a, Y = y + b; if (STONE.has(id(X, Y))) { o.hit = 1; return o; } if (swim(w, k, X, Y)) { o.via = [x, y]; o.x = X; o.y = Y; } return o; }
/** ขึ้นฝั่งจากเรือตรงช่องนี้ได้ไหม: แพเกยหาดไหนก็ได้ เรือใหญ่ต้องมีท่า */
const beach = (w, k, x, y) => { if (cell(x, y) === 'w') return !!pierAt(w, x, y); if (k === 'ship') return false; const q = kind(w, x, y); return q === 'ground' || q === 'road'; };
const other = (w, k, x, y) => { const q = w[k === 'raft' ? 'ship' : 'raft']; return !!q && q.x === x && q.y === y; }, boardFrom = (w, k, x, y) => k === 'raft' || !!pierAt(w, x, y);

/* ---- หาทาง: 0 บนบก  1 บนแพ  2 บนเรือใหญ่  3 บนบกหลังลงเรือ */
const W = { road: .35, ground: 1, tree: 2.4, rock: 3, water: 4.5 }, LAY = { raft: 1, ship: 2 }, BOAT = [null, 'raft', 'ship', null];
class Heap { constructor() { this.a = []; } push(v, x) { const a = this.a; let i = a.push([v, x]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r; } get size() { return this.a.length; } }
/** by = 'road' เดินอย่างเดียว  'raft' / 'ship' ใช้เรือลำนั้นหนึ่งเที่ยว  goal(x, y, ชั้น) คืน 0 = ถึงแล้ว  ตัวเลข = ยิ่งน้อยยิ่งใกล้  null = ไม่นับ */
function search(w, by, goal, ban, only) {
  const L0 = w.on ? LAY[w.on] : 0, a = L0 * NN + id(...pos(w)), G = new Map([[a, 0]]), from = new Map(), H = new Heap(), done = new Set(), b = by === 'road' ? null : w[by]; H.push(0, a); let best = null;
  const near = SEA.filter(k => alive(w, k) && !w.sea[k].cool && spots(w, k)).map(k => w.sea[k]), F = Object.keys(FOES).filter(k => !FOES[k].sea && spots(w, k)).map(k => [FOES[k].at, FOES[k].r + .3]);
  while (H.size) {
    const [g, n] = H.pop(); if (done.has(n)) continue; done.add(n); const l = n / NN | 0, [x, y] = xy(n % NN), v = goal(x, y, l); if (v === 0) { best = [0, n]; break; } if (v != null && (!best || v < best[0] - .01)) best = [v, n];
    const add = (l2, X, Y, c, mv) => { const m = l2 * NN + id(X, Y), q = g + c; if (done.has(m) || q >= (G.get(m) ?? 1e9)) return; G.set(m, q); from.set(m, [n, mv]); H.push(q, m); };
    for (const [dx, dy] of D4) {
      const X = x + dx, Y = y + dy; if (!in_(X, Y) || !w.seen[id(X, Y)]) continue;
      if (l === 0 || l === 3) {
        const k = kind(w, X, Y); if (k && !(k === 'water' && ban && ban.has(id(X, Y)))) add(l, X, Y, W[k] + (F.some(q => dist([X, Y], q[0]) <= q[1]) ? 7 : 0), { m: 'step', to: [X, Y], k });
        if (l === 0 && b && b.x === X && b.y === Y && boardFrom(w, by, x, y)) add(LAY[by], X, Y, 1, { m: 'board', to: [X, Y], by });
      } else {
        const k = BOAT[l]; if (swim(w, k, X, Y)) { const d = drift(w, k, X, Y); if (w.seen[id(d.x, d.y)]) { let c = .8 + d.hit * 14 + (k === 'raft' && rapid(X, Y) ? .5 : 0) + (k === 'ship' && main(X, Y) ? .4 : 0); for (const p of near) { const q = Math.hypot(p.x - d.x, p.y - d.y); if (q < SENSE + 1.5) c += (SENSE + 1.5 - q) * .8; } add(l, d.x, d.y, c, { m: 'sail', to: [d.x, d.y], via: d.via, hit: d.hit, by: k, step: [X, Y] }); } }
        if (beach(w, k, X, Y) && !other(w, k, x, y) && (!only || pierAt(w, X, Y) === only)) add(3, X, Y, 1, { m: 'land', to: [X, Y], k: kind(w, X, Y) });
      }
    }
  }
  if (!best) return null; const path = []; for (let n = best[1]; n !== a; n = from.get(n)[0]) path.push(from.get(n)[1]); path.reverse(); const e = best[1]; return { path, end: xy(e % NN), layer: e / NN | 0, off: best[0], cost: G.get(e) };
}
/** สรุปค่าใช้จ่ายและความเสี่ยงของเส้นทางก่อนกดไป */
function tally(w, r, by) {
  const o = { ...r, by, wood: 0, get: 0, fresh: 0, water: 0, food: 0, sail: 0, rapid: 0, main: 0, hit: 0, stop: -1, foe: null, pirate: null }, G = gainOf(w), F = Object.keys(FOES).filter(k => !FOES[k].sea && spots(w, k)); let left = w.S.res.wood, eat = w.eat;
  r.path.forEach((q, i) => {
    if (q.m === 'step' || q.m === 'land') { const k = q.k, c = q.m === 'land' && k !== 'road' ? 1 : COST[k]; o.foe = o.foe || F.find(k => dist(q.to, FOES[k].at) <= FOES[k].r) || null; if (k !== 'road') { o.fresh++; if (k === 'water') o.water++; o.wood += c; if (o.stop < 0 && left < c && q.m === 'step') o.stop = i; left += (k === 'tree' ? G : 0) - c; if (k === 'tree') o.get += G; } }
    if (q.m === 'sail') { o.sail++; if (rapid(...q.step)) o.rapid++; if (main(...q.step)) o.main++; o.hit += q.hit; if (q.by === 'ship') eat += ROW[w.rowers].eat * (main(...q.to) ? 2 : 1); for (const k of SEA) if (!o.pirate && alive(w, k) && DANGER[k].has(id(...q.to))) o.pirate = k; }
  });
  o.food = Math.floor(eat); return o;
}
/** ทางที่ไปถึงจุดนั้นได้ทุกแบบ  ยังอยู่ในหมอกจะพาไปใกล้สุดเท่าที่เห็น */
/** สะพานที่เพิ่งต่อในเส้นทางเดียวกันต้องไม่ขวางเรือของตัวเอง  ที่หมายเป็นท่าของเราให้เข้าเทียบที่หัวท่า */
function voyage(w, by, goal, dock) {
  const one = only => { const ban = new Set(); for (let n = 0; n < 8; n++) { const r = search(w, by, goal, ban, only); if (!r) return null; const laid = new Set(r.path.filter(q => q.m === 'step' && q.k === 'water').map(q => id(...q.to))), hit = r.path.filter(q => q.m === 'sail').flatMap(q => [q.step, q.via, q.to]).filter(q => q && laid.has(id(...q))); if (!hit.length) return r; hit.forEach(q => ban.add(id(...q))); } return null; };
  if (by === 'road') return search(w, by, goal); const r = dock && one(dock); return r && r.off === 0 ? r : one();
}
function options(w, tx, ty, near) {
  const [sx, sy] = pos(w), fog = !seen(w, tx, ty), wet = !fog && swim(w, 'ship', tx, ty) && !SPAN.has(id(tx, ty)), d0 = Math.hypot(sx - tx, sy - ty), out = [], modes = w.on ? [w.on] : ['road', 'raft', 'ship'].filter(k => k === 'road' || w[k]);
  for (const by of modes) {
    let goal; if (fog) goal = (x, y) => { const d = Math.hypot(x - tx, y - ty); return d < d0 - .8 ? d + .001 : null; }; else if (near) goal = (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1 ? 0 : null; else goal = (x, y, l) => x === tx && y === ty && (wet ? l === 1 || l === 2 : true) ? 0 : null;
    const r = voyage(w, by, goal, !fog && !near && w.docks.find(d => [d.foot, ...d.tiles].some(q => q[0] === tx && q[1] === ty))); if (!r || !r.path.length && !near) continue; if (by !== 'road' && !w.on && !wet && !r.path.some(q => q.m === 'sail')) continue; const o = tally(w, r, by); o.fog = fog; out.push(o);
  }
  if (fog && out.length > 1) { const m = Math.min(...out.map(o => o.off)); return out.filter(o => o.off < m + 3); }
  if (out.length > 1) { const q = out.find(o => o.by === 'road'); if (q && !q.fresh && !q.foe) { const c = Math.min(...out.filter(o => o !== q).map(o => o.cost)); if (q.cost < c * 1.5) return [q]; } }
  return out;
}

/* ---- เดินหนึ่งจังหวะ */
const no = why => ({ ok: false, why }), next1 = (w, x, y) => Math.abs(x - w.team.x) + Math.abs(y - w.team.y) === 1;
Z.step = (w, x, y) => { if (w.on || !next1(w, x, y)) return no('ทางนี้ไปไม่ได้'); const o = step0(w, x, y); return o.ok ? after(w, { ...o, m: 'step' }) : o; };
function board(w, k, rowers) {
  const b = w[k]; if (w.on || !b || !next1(w, b.x, b.y) || !boardFrom(w, k, ...pos(w))) return no('เรือไม่อยู่ตรงนี้'); if (rowers && ROW[rowers]) w.rowers = rowers;
  const o = { ok: true, m: 'board', by: k }, own = dockAt(w); if (own && !own.port) { o.load = 0; if (k === 'ship') { const v = n => { const g = Math.min(ROOM.ship - b.load, n); b.load += g; o.load += g; return g; }; if (w.raft && dist([w.raft.x, w.raft.y], own.berth) < 3.2) w.raft.load -= v(w.raft.load); w.crates -= v(w.crates); } } w.on = k; w.team.x = b.x; w.team.y = b.y; return after(w, o);
}
function sail(w, x, y) {
  const k = w.on, b = boat(w), r = w.S.res; if (!b || !next1(w, x, y) || !swim(w, k, x, y)) return no(k === 'raft' && main(x, y) ? 'สายน้ำใหญ่แรงเกินแพ ต้องใช้เรือใหญ่' : 'เรือไปทางนี้ไม่ได้');
  const d = drift(w, k, x, y), o = { ok: true, m: 'sail', by: k, via: d.via, hit: d.hit, ate: 0 }; w.stat.sail++;
  if (k === 'ship') { w.eat += ROW[w.rowers].eat * (main(x, y) ? 2 : 1); while (w.eat >= 1 && r.food > 0) { w.eat--; r.food--; o.ate++; } if (!r.food) { w.eat = 0; o.weak = 1; } }
  w.team.x = b.x = d.x; w.team.y = b.y = d.y; if (d.hit) { b.hull--; if (b.hull <= 0) { o.wreck = wreck(w); return after(w, o); } }
  const g = floats(w).find(i => Math.abs(FLOAT[i][0] - d.x) + Math.abs(FLOAT[i][1] - d.y) <= 1); if (g != null) { if (b.load < ROOM[k]) { b.load++; w.float[g] = Date.now(); w.stat.crate++; o.crate = FLOAT[g]; } else o.full = 1; } return after(w, o);
}
function land(w, x, y) {
  const k = w.on, b = boat(w), T = w.team; if (!b || !next1(w, x, y) || !beach(w, k, x, y) || other(w, k, T.x, T.y)) return no(k === 'ship' ? 'เรือใหญ่จอดได้เฉพาะที่ท่า' : 'ขึ้นฝั่งตรงนี้ไม่ได้');
  const o = { ok: true, m: 'land', by: k }, i = id(x, y); if (kind(w, x, y) !== 'road') { if (ent(w, x, y)) w.gone[i] = 1; w.road[i] = 1; w.S.res.wood = Math.max(0, w.S.res.wood - 1); w.stat.tiles++; o.fresh = true; } w.on = null; T.x = x; T.y = y; w.safe = [x, y]; const p = pierAt(w, x, y) || piers(w).find(d => d.foot[0] === x && d.foot[1] === y);
  if (p) { if (k === 'raft') { o.fix = b.hull < hullMax(w); b.hull = hullMax(w); } if (p.port) o.port = 1; else { w.last = w.docks.indexOf(p); if (b.load && !atPort(w)) { o.bank = Math.min(b.load, HOLD - w.crates); w.crates += o.bank; b.load -= o.bank; } } }
  const q = Z.item(w, x, y); if (q) o.item = Z.take(w, q); o.foe = foeAt(w, x, y) || null; return after(w, o);
}
const move = (w, q, rowers) => q.m === 'step' ? Z.step(w, ...q.to) : q.m === 'board' ? board(w, q.by, rowers) : q.m === 'sail' ? sail(w, ...q.step) : land(w, ...q.to);
/** จอดรอหนึ่งจังหวะ ให้เรือโจรผ่านไปก่อน  ในน้ำเชี่ยวจอดไม่ได้ */
const idle = w => w.on === 'raft' && rapid(...pos(w)) ? no('น้ำเชี่ยว จอดตรงนี้ไม่ได้') : after(w, { ok: true, m: 'wait' });
const hidden = w => !!w.on && !!w.team && REED.has(id(...pos(w))), floats = (w, now = Date.now()) => FLOAT.map((_, i) => i).filter(i => !w.float[i] || now - w.float[i] > BACK * MIN), chased = w => SEA.some(k => alive(w, k) && w.sea[k].mad > 0);
function after(w, o) {
  const T = w.team; if (o.item && o.item.part) w.parts[o.item.k] = 1; if (o.m !== 'step') { w.tick++; if (has(w, 'heal')) for (const i of T.ids) T.hp[i] = Math.min(1, T.hp[i] + .008); } o.seen = [...(o.seen || []), ...look(w, T.x, T.y)];
  if (!w.on && !o.foe && dist(pos(w), HOME) < 1.6 && tired(w)) { for (const i of T.ids) T.hp[i] = 1; o.healed = 1; }      // ชาวบ้านที่ลานอู่ทำแผลให้ฟรี
  if (!o.wreck) { o.sea = prowl(w); o.foe = o.foe || o.sea.hit || null; } return o;
}

/* ---- เรือโจร: ลาดตระเวน เห็นแล้วไล่ หลบเข้ากอกกหรือน้ำเชี่ยวได้ */
function prowl(w) {
  const o = { spot: null, lost: null, hit: null }, now = Date.now(), T = pos(w); for (const k of SEA) {
    const p = w.sea[k], f = FOES[k], L = f.loop; if (!alive(w, k, now)) continue; if (w.beat[k]) { delete w.beat[k]; p.i = L.reduce((b, q, i) => dist(q, S_.lair) < dist(L[b], S_.lair) ? i : b, 0); [p.x, p.y] = L[p.i]; p.mad = 0; p.cool = 0; }
    if (p.cool) p.cool--; const d = dist([p.x, p.y], T), hid = hidden(w) && (!p.mad || d > 1.6);
    if (p.mad) { p.mad--; if (!w.on || hid || d > SENSE + 4 || !p.mad) { p.mad = 0; p.cool = 6; o.lost = o.lost || k; } } else if (w.on && !p.cool && !hid && d <= SENSE) { p.mad = 16; o.spot = o.spot || k; if (d > 1.1) continue; }      // จังหวะแรกแค่หันหัวเรือ ผู้เล่นได้ตัดสินใจก่อน
    p.part += p.mad && w.on === 'ship' && w.S.res.food ? ROW[w.rowers].slow : 1; while (p.part >= .99) {
      p.part = Math.max(0, p.part - 1); if (p.mad) { if (dist([p.x, p.y], T) <= 1.1) break; const r = seaBfs([p.x, p.y], T, (x, y) => x === T[0] && y === T[1] || calm(x, y) && !road(w, x, y) && Math.hypot(x - T[0], y - T[1]) < 13); if (r && r.length > 2) [p.x, p.y] = r[1]; else if (!r) { p.mad = 0; p.cool = 6; o.lost = o.lost || k; } }
      else { const a = L[p.i % L.length], q = L[(p.i + 1) % L.length]; if (dist([p.x, p.y], a) > .1) { const r = seaBfs([p.x, p.y], a, (x, y) => calm(x, y) && !road(w, x, y)); if (r && r.length > 1) [p.x, p.y] = r[1]; else [p.x, p.y] = a; } else if (road(w, ...q)) p.i = (p.i + L.length - 6) % L.length; else { p.i = (p.i + 1) % L.length; [p.x, p.y] = q; } }
    }
    if (p.mad && w.on && dist([p.x, p.y], T) <= 1.1) o.hit = o.hit || k;
  } return o;
}

/* ---- ท่าและเรือ */
/** ท่าที่ลอยกลับไปได้: ใกล้สุดในผืนน้ำเดียวกัน  เรือใหญ่ไปได้ทุกท่า */
const refuge = w => { const T = pos(w), any = w.on === 'ship' || w.ship && landOf(...T) === SOUTH, sea = w.on === 'raft' ? SEAS[id(...T)] : 0, by = f => w.docks.filter(f).sort((a, b) => dist(a.foot, T) - dist(b.foot, T))[0]; return by(d => any || sea && SEAS[id(...d.berth)] === sea) || by(north) || null; };
/** ช่องน้ำว่างข้างหัวท่า */
function berth(w, d) { const [a, b] = d.tiles, [dx, dy] = d.dir; return [d.berth, [b[0] + dy, b[1] + dx], [b[0] - dy, b[1] - dx], [a[0] + dy, a[1] + dx], [a[0] - dy, a[1] - dx]].find(q => swim(w, 'raft', ...q) && calm(...q) && !taken(w, ...q)) || null; }
/** แพแตก: ว่ายกลับท่า เสียแค่ของที่บรรทุก */
function wreck(w) { const lost = w.raft.load, d = refuge(w); w.raft = null; w.on = null; [w.team.x, w.team.y] = d ? d.foot : HOME; w.safe = pos(w); return { lost }; }
function dockSpot(w) { if (!w.team || w.on || cell(...pos(w)) !== '.') return null; const p = pierFrom(...pos(w), (x, y) => calm(x, y) && !road(w, x, y) && !taken(w, x, y)); return p && p.tiles.every(q => !SPAN.has(id(...q))) && ![...p.tiles, p.berth].some(q => [...PORT.tiles, PORT.berth].some(e => dist(q, e) <= 1)) ? p : null; }
function canDock(w) { if (w.on) return 'ขึ้นฝั่งก่อน'; if (w.docks.length >= DOCKS) return 'มีท่าครบ ' + DOCKS + ' แห่งแล้ว'; if (dockAt(w)) return 'ตรงนี้มีท่าแล้ว'; if (!dockSpot(w)) return 'ยืนชิดน้ำที่ลึกพอจอดเรือก่อน'; if (w.S.res.wood < COST.dock) return 'ต้องใช้ไม้ ' + COST.dock; return ''; }
function dock(w) { const why = canDock(w); if (why) return no(why); const { v, ...p } = dockSpot(w); w.S.res.wood -= COST.dock; w.docks.push(p); for (const q of p.tiles) w.road[id(...q)] = 1; w.road[id(...p.foot)] = 1; w.last = w.docks.length - 1; return { ok: true, at: p, seen: look(w, ...p.berth, 1) }; }
function canRaft(w) { const d = dockAt(w); if (!d || d.port) return 'ต้องอยู่ที่ท่าของเรา'; if (w.raft && dist([w.raft.x, w.raft.y], d.berth) < 3) return 'มีแพอยู่ที่ท่านี้แล้ว'; if (!berth(w, d)) return 'หัวท่าไม่มีที่ว่าง'; if (w.S.res.wood < COST.raft) return 'ต้องใช้ไม้ ' + COST.raft; return ''; }
function raft(w) { const why = canRaft(w); if (why) return no(why); const [x, y] = berth(w, dockAt(w)); w.S.res.wood -= COST.raft; w.raft = { x, y, hull: hullMax(w), load: 0 }; if (!w.stat.sail) for (const k of SEA) w.sea[k].cool = Math.max(w.sea[k].cool || 0, 16); return { ok: true, at: [x, y] }; }
const parts = w => ['sail', 'rudder'].filter(k => w.parts[k]).length, atYard = w => !!w.team && !w.on && dist(pos(w), HULK) < 3.4;
function canFix(w) { if (w.ship) return 'ซ่อมเสร็จแล้ว'; if (parts(w) < 2) return 'ยังขาด' + [!w.parts.sail && 'ใบเรือ', !w.parts.rudder && 'หางเสือ'].filter(Boolean).join('กับ'); if (!w.docks.some(d => north(d) && berth(w, d))) return 'ต้องมีท่าให้เรือจอดก่อน'; if (w.S.res.wood < COST.ship) return 'ต้องใช้ไม้ ' + COST.ship; return ''; }
const yardDocks = w => w.docks.filter(north).sort((a, b) => dist(a.foot, HULK) - dist(b.foot, HULK));
function fix(w) { const why = canFix(w); if (why) return no(why); for (const d of yardDocks(w)) { const q = berth(w, d); if (q) { w.S.res.wood -= COST.ship; w.ship = { x: q[0], y: q[1], load: 0 }; return { ok: true, at: q }; } } return no('ท่าไม่มีที่ว่างให้เรือใหญ่'); }
/** พาเรือกลับมาจอดฝั่งบ้าน  ไม่มีท่าว่างก็ทิ้งไว้ที่เดิม */
function fetchBoats(w, L = ['ship', 'raft'], n = 1) { for (const k of L) { const b = w[k]; if (!b || yardDocks(w).slice(0, n).some(d => dist(d.berth, [b.x, b.y]) < 3)) continue; const at = [b.x, b.y]; b.x = b.y = -9; let q = null; for (const d of yardDocks(w)) if (q = berth(w, d)) break; [b.x, b.y] = q || at; } }
/** เรียกชาวบ้านพายเรือมารับ: ทีมกับเรือทุกลำกลับถึงฝั่งบ้าน  จึงไม่มีวันติดเกาะ  อาหารไม่พอก็มารับ เอาเท่าที่มี */
function call(w) { if (!w.team) return no(''); if (chased(w)) return no('เรือโจรไล่อยู่ หนีให้พ้นก่อน'); const r = w.S.res, n = Math.min(COST.call, r.food); r.food -= n; w.on = null; fetchBoats(w); [w.team.x, w.team.y] = HOME; w.safe = [...HOME]; return { ok: true, food: n }; }

/** เก็บกิ่งไม้ได้ถึงเท่าที่ต้องใช้กับก้าวถัดไป จึงไม่ติดค้างเพราะไม้หมด */
const need = w => !w.docks.length ? COST.dock : dockAt(w) && !dockAt(w).port && !w.raft && !w.ship ? COST.raft : 0, gather0 = Z.gather;
Z.gather = w => { const n = need(w) - w.S.res.wood; if (!need(w)) return gather0(w); if (n <= 0) return 0; w.S.res.wood += n; return n; };

/* ---- ลังสินค้า */
const atPort = w => !!w.team && !w.on && (Z.siteAt(...pos(w), 1) === 'port' || dist(pos(w), PORT.foot) < 3.2), aboard = w => ['ship', 'raft'].map(k => w[k]).find(b => b && b.load && dist([b.x, b.y], PORT.berth) < 3.2) || null, nearStore = w => !!w.team && !w.on && (!!(dockAt(w) && !dockAt(w).port) || dist(pos(w), HOME) < 4);
/** เปิดลังในคลังเอาของมาใช้ */
function unpack(w) { const r = w.S.res; if (w.crates < 1 || !nearStore(w)) return null; if (r.wood >= R.CAP.wood && r.food >= R.CAP.food) return { full: 1 }; w.crates--; return gain(w, CRATE); }
/** ส่งลังสามลังแรกถึงท่าเพื่อนบ้าน: เปิดเส้นทางเรือ */
function deliver(w) { const b = aboard(w); if (w.done || !atPort(w) || !b || b.load < NEED) return null; b.load -= NEED; w.done = 1; w.stat.trade += NEED; return { n: NEED, gain: Z.give(w, FIRST) }; }
function canSwap(w, k) { const b = aboard(w), q = DEAL[k], r = w.S.res; if (!w.done || !atPort(w) || !q) return 'ต้องพาทีมไปที่ท่าเพื่อนบ้าน'; if (!b || b.load < q[0]) return 'ลังบนเรือไม่พอ'; if (R.CAP[k] && (r[k] || 0) + q[1] > R.CAP[k]) return 'คลัง' + R.RES[k] + 'รับไม่พอ'; return ''; }
function swap(w, k) { const why = canSwap(w, k); if (why) return no(why); const [n, g] = DEAL[k]; aboard(w).load -= n; w.stat.trade += n; w.S.res[k] = (w.S.res[k] || 0) + g; return { ok: true, k, n: g }; }
/** ฝากลังไปบ้านเพื่อน: หักลังหนึ่งลัง ของไปทางคิวของขวัญเดิม */
function ship(w) { const b = aboard(w); if (!w.done || !atPort(w) || !b) return false; b.load--; w.stat.trade++; return true; }

/* ---- ศึก */
/** จบศึก: win ได้ของ  lose ในน้ำถูกปล้นแล้วลอยกลับท่า  flee ในน้ำโยนของทิ้งให้โจรเก็บ  คนกับเรือใหญ่ไม่หาย */
Z.settle = (w, F, res) => {
  const { b, k } = F, f = FOES[k], T = w.team, r = w.S.res, B = boat(w), sea = !!f.sea && !!B, here = pos(w), rob = n => { const v = Math.min(n, r.food); r.food -= v; return v; };
  if (res !== 'lose') {
    const o = settle0(w, F, res); if (sea) [T.x, T.y] = here; o.crate = 0;
    if (res === 'win') { if (sea && B.load < ROOM[w.on]) { B.load++; o.crate = 1; } if (k === 'lair') { o.back = Math.min(w.stolen, HOLD - w.crates); o.crate = 1; w.crates = Math.min(HOLD, w.crates + w.stolen + 1); w.stolen = 0; } }
    else if (sea) { const p = w.sea[k]; p.mad = 0; p.cool = 14; if (B.load) { B.load--; w.stolen = Math.min(HOLD, w.stolen + 1); o.lost.crate = 1; } else { const v = rob(6); if (v) o.lost.food = v; } }
    else if (res === 'flee' && foeAt(w, T.x, T.y)) { const k = ['raft', 'ship'].find(k => w[k] && next1(w, w[k].x, w[k].y)); if (k) { w.on = k; T.x = w[k].x; T.y = w[k].y; } else { let m = null; for (let i = 0; i < NN; i++) if (w.road[i] && LANDS[i] && LANDS[i] === landOf(...pos(w))) { const q = xy(i), d = dist(q, pos(w)); if ((!m || d < m[0]) && !foeAt(w, ...q)) m = [d, q]; } if (m) { [T.x, T.y] = m[1]; w.safe = [...m[1]]; } } }      // ขึ้นฝั่งกลางเขตของมันแล้วถอย: ถอยกลับลงเรือ
    return o;
  }
  const o = { res, k, gain: {}, lvup: [], lost: {} }; w.stat.fights++; w.stat.falls++; for (const u of b.u) if (!u.side) T.hp[u.pid] = Math.max(.5, u.hp > 0 ? u.hp / u.max : LOW); for (const p of Z.team(w)) R.grow(p, Math.round(f.xp * .35), o);
  if (f.sea) { const p = w.sea[k]; p.mad = 0; p.cool = 24; } if (k !== 'heron') { const v = rob(10); if (v) o.lost.food = v; } if (sea && B.load) { o.lost.crate = B.load; w.stolen = Math.min(HOLD, w.stolen + B.load); B.load = 0; }
  const d = refuge(w), was = w.on; w.on = null; if (B) { B.x = B.y = -9; const q = d && berth(w, d) || yardDocks(w).map(e => berth(w, e)).find(Boolean); if (q) [B.x, B.y] = q; else w[was] = null; }
  if (d) { [T.x, T.y] = d.foot; w.safe = pos(w); o.back = 'camp'; } else { o.back = 'home'; Z.home(w, true); } return o;
};

/* ---- เข้าออก */
/** เดินต่อจากท่าเรือร้างในป่า: คนชุดเดิม แผลเดิม */
function cross(h, w) { if (!h.team || w.team || !h.found.dock) return false; const T = h.team; h.team = null; w.team = { ...T, x: HOME[0], y: HOME[1], hp: { ...T.hp } }; w.on = null; w.safe = [...HOME]; w.cv = 1; w.stat.trips++; look(w, ...HOME, 3); return true; }
const depart0 = Z.depart; Z.depart = (w, ids, pet) => { if (!w.cv) return no('ยังไปไม่ถึงทะเลสาบ'); const o = depart0(w, ids, pet); if (o.ok) w.on = null; return o; };
/** ที่หมายของเป้าหมายตอนนี้ */
/** ลังที่พาไปส่งได้ในเที่ยวนี้: บนเรือใหญ่ กับในคลังและบนแพที่จอดท่าเดียวกันเมื่อยังอยู่ฝั่งบ้าน */
const away = w => w.on === 'ship' || atPort(w) || !!w.team && landOf(...pos(w)) === SOUTH, close = w => !!w.raft && w.docks.some(d => ['raft', 'ship'].every(k => dist([w[k].x, w[k].y], d.berth) < 3.2)), cargo = w => w.ship.load + (away(w) ? 0 : w.crates + (close(w) ? w.raft.load : 0));
Z.aim = w => {
  if (!w.docks.length) return null; if (parts(w) < 2) return !w.parts.sail ? { at: ITEMS[0].at, name: 'ใบเรือ' } : { at: ITEMS[1].at, name: 'หางเสือ' }; if (!w.ship) return { at: HULK, name: 'เรือใหญ่เก่า' };
  if (!w.done) {
    if (cargo(w) >= NEED) return { at: HUT, name: SITES.port.name }; const c = w.crates + w.ship.load + (w.raft ? w.raft.load : 0), D = w.team ? pos(w) : HOME;
    if (c >= NEED) { const d = [...yardDocks(w)].sort((a, b) => dist(a.foot, D) - dist(b.foot, D))[0]; return d ? { at: d.foot, name: 'ท่าของเรา' } : null; }
    const v = i => dist(FLOAT[i], D) + (seen(w, ...FLOAT[i]) ? 0 : 30), f = floats(w).sort((a, b) => v(a) - v(b))[0]; return f != null ? { at: FLOAT[f], name: 'ลังลอยน้ำ' } : w.stolen ? { at: S_.lair, name: FOES.lair.name } : null;
  } if (!w.found.lamp) return { at: SITES.lamp.at, name: SITES.lamp.name }; return !w.stat.w_lair ? { at: S_.lair, name: FOES.lair.name } : null;
};
/** สิ่งที่ควรทำต่อ */
Z.goal = w => {
  const n = parts(w), c = w.crates + (w.ship ? w.ship.load : 0) + (w.raft ? w.raft.load : 0), wood = w.S.res.wood;
  if (!w.docks.length) return ['สร้างท่าเรือ', wood < COST.dock ? `ไม้ ${wood}/${COST.dock} เก็บกิ่งไม้เพิ่มได้` : dockSpot(w) ? 'กดปุ่มสร้างท่าได้เลย' : 'เดินไปยืนชิดน้ำก่อน'];
  if (!w.raft && !w.ship && n < 2) return ['ต่อแพที่ท่า', wood < COST.raft ? `ไม้ ${wood}/${COST.raft} เก็บกิ่งไม้ที่ท่าได้` : 'แพข้ามน้ำนิ่งกับน้ำเชี่ยวได้ ขึ้นฝั่งไหนก็ได้'];
  if (n < 2) return ['หาชิ้นส่วนเรือใหญ่ ' + n + '/2', !w.parts.sail ? 'ใบเรืออยู่เกาะใกล้ แพไปได้ หรือปูทางแล้วต่อสะพาน' : 'หางเสืออยู่เกาะตะวันออก หลังน้ำเชี่ยว'];
  if (!w.ship) return ['ซ่อมเรือใหญ่ที่อู่', wood < COST.ship ? `ไม้ ${wood}/${COST.ship}` : 'แตะเรือเก่าที่ลานอู่'];
  if (!w.done) { if (atPort(w) && aboard(w) && aboard(w).load >= NEED) return ['ส่งลังให้ท่าเพื่อนบ้าน', 'กดค้าขายได้เลย']; if (c < NEED) return ['เก็บลังสินค้า ' + c + '/' + NEED, w.stolen ? 'ลังที่ถูกปล้นอยู่ที่รังโจรน้ำ' : 'ลังลอยอยู่ตามน้ำ แล่นผ่านก็เก็บได้']; if (cargo(w) < NEED) return away(w) ? ['กลับไปขนลังเพิ่ม', `บนเรือมี ${w.ship.load}/${NEED} ลัง ที่เหลืออยู่ฝั่งบ้าน`] : ['ส่งลังเข้าคลังก่อน', 'บนแพมี ' + w.raft.load + ' ลัง พาแพกลับไปเทียบท่า']; return ['พาเรือใหญ่ไปท่าเพื่อนบ้าน', w.ship.load < NEED && w.on !== 'ship' ? 'ขึ้นเรือใหญ่ที่ท่า ลังในคลังจะขนลงเรือเอง' : 'ข้ามสายน้ำใหญ่ไปฝั่งใต้']; }
  if (!w.found.lamp) return ['จุดไฟประภาคารเก่า', 'อยู่บนเกาะเล็กกลางทะเลสาบ จุดแล้วเห็นเรือโจรทั้งหมด']; if (!w.stat.w_lair) return ['ล้มรังโจรน้ำ', 'เกาะทางใต้ ชนะแล้วเรือโจรหายไปพักใหญ่'];
  return ['ค้าขายทางเรือ', c ? 'มีลัง ' + c + ' ลัง พาไปแลกที่ท่าเพื่อนบ้านได้' : 'ลังลอยน้ำกลับมาใหม่ทุกสิบนาที'];
};
Object.assign(Z, { COST, HOME, HULK, HUT, PORT, YARD: S_.yard, LAIR: S_.lair, ISLE: S_, SEA, FLOAT, ROOM, ROW, NEED, DOCKS, SENSE, REED, STONE, SPAN, CRATE, DEAL, FIRST, BACK, HOLD, SOUTH, flow, dirOf, rapid, main, calm, landOf, boat, hullMax, pierAt, dockAt, dockSpot, canDock, dock, berth, canRaft, raft, parts, atYard, canFix, fix, call, chased, swim, drift, beach, search, tallyBoat: tally, options, board, sail, land, move, idle, hidden, floats, atPort, aboard, nearStore, unpack, deliver, canSwap, swap, ship, cross, yardDocks, need, cargo, north, fetchBoats });
if (typeof module !== 'undefined') module.exports = Z; else root.Lake = Z;
})(typeof window !== 'undefined' ? window : globalThis);
