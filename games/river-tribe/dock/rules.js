/* กติกาของต้นแบบท่าเรือ (ขั้นที่ 3): ท่า แพ เรือใหญ่ น้ำเชี่ยว เรือโจร และการเลือกทางบกหรือทางน้ำ
   ไม่แตะ DOM บอตจึงเล่นทดสอบใน Node ได้  การสู้ใช้ Rules ของเกมจริง  โลกขยับเฉพาะตอนทีมขยับ ไม่มีการรอเวลาจริง */
(function (root) {
'use strict';
const M = root.LAKE || require('../world/art/lake/map.js'), R = root.Rules || require('../js/rules.js'), N = M.n, NN = N * N;
const at = (d, t) => [Math.floor((t + 42 + d) / 2), Math.floor((t + 42 - d) / 2)], id = (x, y) => y * N + x, xy = i => [i % N, i / N | 0], in_ = (x, y) => x >= 0 && y >= 0 && x < N && y < N, D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), SITES = M.sites, HOME = SITES.yard, GATE = M.gate;

const TEAM = {
  scout: { name: 'ใบบัว', look: 0, out: 'มองเห็นไกลขึ้นทั้งบนบกและในน้ำ' },
  guard: { name: 'ต้นกล้า', look: 1, out: 'คุมแพเก่ง แพทนแก่งได้อีกหนึ่งครั้ง' },
  spear: { name: 'มะลิ', look: 2, out: 'ตัดต้นไม้ได้ไม้เพิ่มเท่าตัว' },
  sling: { name: 'ข้าวหอม', look: 0, out: 'ยิงเรือโจรก่อนประชิด โจรเริ่มศึกโดย HP −15%' },
  heal: { name: 'บัวตอง', look: 1, out: 'ทีมค่อย ๆ หายเจ็บระหว่างเดินทาง' },
};
const FOES = {
  skiffA: { name: 'เรือโจรอีเห็น', sea: 1, foes: ['civet', 'monkey'], mul: 1.7, hit: 1.7, win: { wood: 6, food: 5 }, way: [at(-10, 36), at(8, 32), at(7, 42), at(3, 56), at(-8, 57), at(6, 44)] },
  skiffB: { name: 'เรือโจรอีเห็น', sea: 1, foes: ['civet', 'monkey', 'civet'], mul: 1.7, hit: 1.7, win: { wood: 8, food: 7 }, way: [at(-3, 72), at(4, 67), at(17, 57), at(24, 58), at(14, 68), at(-2, 79), at(-22, 78), at(-26, 68)] },
  heron: { name: 'นกกระสาหมอก', at: [SITES.rudder[0] - 2, SITES.rudder[1] + 2], r: 2.6, foes: ['heron'], mul: 2.4, hit: 1.8, win: { food: 8 }, text: 'ทำรังทับหางเสือเรือเก่า' },
  lair: { name: 'รังโจรน้ำ', at: SITES.lair, r: 3.2, foes: ['civet', 'toad', 'civet'], mul: 1.6, hit: 1.6, win: { wood: 14, food: 10 }, text: 'ลังที่ถูกปล้นอยู่ที่นี่ ล้มรังได้ เรือโจรจะหายไปจากทะเลสาบ' },
};
const SEA = ['skiffA', 'skiffB'];
const FLOAT = [at(-14, 29), at(5, 34), at(-1, 54), at(20, 66), at(-22, 73), at(34, 28), at(4, 75), at(30, 56)];
const COST = { road: 0, ground: 1, tree: 1, water: 4, dock: 16, raft: 12, ship: 40, rest: 6 }, YIELD = 4, LOW = .2, ROOM = { raft: 2, ship: 6 }, NEED = 3, DOCKS = 4, SPANMAX = 4, SENSE = 5, CRATE = { wood: 10, food: 6 };
const ROW = { 2: { eat: .14, slow: 1, name: 'กินน้อย แต่โจรตามทัน' }, 4: { eat: .27, slow: .67, name: 'พอดี ๆ โจรตามได้ช้ากว่า' }, 6: { eat: .42, slow: .5, name: 'หนีโจรสบาย แต่กินเสบียงมาก' } };

/* ---- แผนที่ตั้งต้น */
const cell = (x, y) => in_(x, y) ? M.grid[y][x] : 'x', flow = (x, y) => in_(x, y) ? M.flow[y][x] : '.', FLOW = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] }, dirOf = c => FLOW[c.toLowerCase()] || null;
const rapid = (x, y) => 'rldu'.includes(flow(x, y)), main = (x, y) => 'RLDU'.includes(flow(x, y)), calm = (x, y) => cell(x, y) === 'w' && flow(x, y) === '.';
const REED = new Set(M.reed.map(q => id(...q))), STONE = new Set(M.rock.map(q => id(...q))), ENT = new Map(); for (const [k, x, y] of M.ent) ENT.set(id(x, y), k);
const ITEMS = [
  { k: 'sail', at: [SITES.sail[0] + 1, SITES.sail[1]], part: 1 }, { k: 'rudder', at: [SITES.rudder[0], SITES.rudder[1]], part: 1 },
  { k: 'logs', at: at(-20, 15), wood: 12 }, { k: 'logs', at: at(-29, 46), wood: 12 }, { k: 'logs', at: at(-4, 48), wood: 12 }, { k: 'logs', at: at(24, 32), wood: 12 }, { k: 'logs', at: at(8, 58), wood: 14 },
  { k: 'berry', at: at(-12, 45), food: 7 }, { k: 'berry', at: at(-36, 33), food: 6 }, { k: 'berry', at: at(29, 37), food: 7 }, { k: 'berry', at: at(10, 95), food: 7 },
  { k: 'chest', at: [SITES.lair[0] - 2, SITES.lair[1] - 2], wood: 16, food: 12, guard: 'lair' },
];
/** ท่าของเพื่อนบ้านฝั่งไกล มีมาตั้งแต่แรก */
const pierFrom = (x, y, ok = calm) => { let best = null; for (const [dx, dy] of D4) { const T = [1, 2, 3].map(k => [x + dx * k, y + dy * k]); if (!T.every(q => ok(...q))) continue; let open = 0; for (let k = 4; k < 9 && ok(x + dx * k, y + dy * k); k++) open++; const v = open + (dx + dy) * .2; if (!best || v > best.v) best = { v, foot: [x, y], tiles: T.slice(0, 2), berth: T[2], dir: [dx, dy] }; } return best; };
const PORT = (() => { let b = null; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (cell(x, y) === '.' && far([x, y], SITES.port) < 22) { const p = pierFrom(x, y); if (p && p.v > 3 && (!b || far([x, y], SITES.port) < far(b.foot, SITES.port))) b = p; } return { foot: b.foot, tiles: b.tiles, berth: b.berth, dir: b.dir, port: 1 }; })();
const clear = (x, y, r) => { for (const i of [...ENT.keys()]) { const [a, b] = xy(i); if (Math.hypot(a - x, b - y) < r) ENT.delete(i); } };
for (const p of Object.values(SITES)) clear(...p, 3.6); for (const i of ITEMS) clear(...i.at, .5); clear(...PORT.foot, 1.5); clear(...FOES.heron.at, 1.6);
const HULK = [HOME[0] - 3, HOME[1] + 1], HUT = [SITES.port[0] - 2, SITES.port[1] - 2];
const SOLID = new Set(); const fill = (x, y, w, h) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) SOLID.add(id(x + a, y + b)); };
fill(HULK[0] - 1, HULK[1], 3, 1); fill(HUT[0] - 1, HUT[1] - 1, 3, 2); fill(SITES.lamp[0], SITES.lamp[1], 1, 1); fill(SITES.lair[0], SITES.lair[1], 1, 1);
const solid = (x, y) => SOLID.has(id(x, y));
/** น้ำนิ่งช่วงแคบที่ปูสะพานถึง: แนวตรงจากฝั่งถึงฝั่งไม่เกินสี่ช่อง */
const SPAN = (() => { const S = new Set(); for (const f of [(a, b) => [a, b], (a, b) => [b, a]]) for (let b = 0; b < N; b++) { let run = []; for (let a = 0; a <= N; a++) { const p = f(a, b); if (a < N && calm(...p)) { run.push(id(...p)); continue; } if (run.length && run.length <= SPANMAX && cell(...p) === '.' && cell(...f(a - run.length - 1, b)) === '.') run.forEach(i => S.add(i)); run = []; } } return S; })();
/** ถนนเดิมจากหมู่บ้านถึงลานอู่ */
const OLD = (() => { const from = { [id(...GATE)]: -1 }, q = [GATE]; while (q.length) { const [x, y] = q.shift(); if (x === HOME[0] && y === HOME[1]) break; for (const [a, b] of [D4[0], D4[3], D4[1], D4[2]]) { const p = [x + a, y + b], i = id(...p); if (cell(...p) !== '.' || solid(...p) || i in from) continue; from[i] = id(x, y); q.push(p); } } const L = []; for (let i = id(...HOME); i >= 0; i = from[i]) L.push(i); L.forEach(i => ENT.delete(i)); return L; })();
/** ผืนดินที่ติดกันโดยไม่ข้ามน้ำ */
const LANDS = (() => { const L = new Int16Array(NN); let n = 0; for (let i = 0; i < NN; i++) { if (L[i] || cell(...xy(i)) !== '.') continue; const q = [i]; L[i] = ++n; while (q.length) { const [x, y] = xy(q.pop()); for (const [a, b] of D4) { const j = id(x + a, y + b); if (cell(x + a, y + b) === '.' && !L[j]) { L[j] = n; q.push(j); } } } } return L; })(), landOf = (x, y) => LANDS[id(x, y)];
/** เส้นลาดตระเวนของเรือโจร เดินวนบนน้ำนิ่ง */
const seaBfs = (a, b, ok) => { const from = new Map([[id(...a), -1]]), q = [a]; while (q.length) { const [x, y] = q.shift(); if (x === b[0] && y === b[1]) { const L = []; for (let i = id(x, y); i >= 0; i = from.get(i)) L.push(xy(i)); return L.reverse(); } for (const [dx, dy] of D4) { const p = [x + dx, y + dy], i = id(...p); if (!from.has(i) && ok(...p)) { from.set(i, id(x, y)); q.push(p); } } } return null; };
for (const k of SEA) { const f = FOES[k], W = f.way.map(p => { let b = null; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const q = [p[0] + i, p[1] + j]; if (calm(...q) && !SPAN.has(id(...q)) && (!b || far(q, p) < far(b, p))) b = q; } return b; }); f.loop = []; W.forEach((p, i) => { const L = seaBfs(p, W[(i + 1) % W.length], (x, y) => calm(x, y) && !SPAN.has(id(x, y))); f.loop.push(...L.slice(0, -1)); }); }

/* ---- สภาพ */
const newTrip = team => {
  const s = { v: 1, team: [...team], wood: 34, food: 14, x: HOME[0], y: HOME[1], on: null, road: {}, seen: new Uint8Array(NN), gone: {}, took: {}, beat: {}, docks: [], raft: null, ship: null, rowers: 4, eat: 0, store: 0, stolen: 0, float: FLOAT.map((_, i) => i), parts: {}, sea: {}, hp: {}, lamp: false, done: false, tick: 0, last: null, stat: { t: 0, tiles: 0, wood: 0, fights: 0, falls: 0, sail: 0, crate: 0, wreck: 0, food: 0 } };
  for (const j of team) s.hp[j] = 1; for (const i of OLD) s.road[i] = 1; for (const [x, y] of PORT.tiles) s.road[id(x, y)] = 1; for (const k of SEA) s.sea[k] = { i: k === 'skiffA' ? 14 : 30, x: 0, y: 0, mad: 0, cool: 0, part: 0 }; for (const k of SEA) { const p = FOES[k].loop[s.sea[k].i % FOES[k].loop.length]; [s.sea[k].x, s.sea[k].y] = p; }
  for (const i of OLD) look(s, ...xy(i), -1.5); look(s, ...HOME, 3); return s;
};
const pack = s => ({ ...s, seen: Array.from(s.seen, (v, i) => v ? i : -1).filter(i => i >= 0) });
const unpack = d => { if (!d || d.v !== 1 || !Array.isArray(d.team) || d.team.length !== 3 || !d.team.every(j => TEAM[j]) || !in_(d.x, d.y) || cell(d.x, d.y) === 'x' || !d.sea || !d.docks) return null; const seen = new Uint8Array(NN); for (const i of d.seen) seen[i] = 1; return { ...d, seen }; };

const has = (s, j) => s.team.includes(j), ent = (s, x, y) => { const i = id(x, y); return s.gone[i] ? null : ENT.get(i) || null; }, seen = (s, x, y) => in_(x, y) && !!s.seen[id(x, y)], road = (s, x, y) => !!s.road[id(x, y)], ROCKS = ['rock1', 'rock2', 'rock3'];
const item = (s, x, y) => ITEMS.find((q, i) => !s.took[i] && q.at[0] === x && q.at[1] === y && !(q.guard && !s.beat[q.guard])), hullMax = s => has(s, 'guard') ? 4 : 3, boat = (s, k = s.on) => k ? s[k] : null;
const piers = s => [...s.docks, PORT], pierAt = (s, x, y) => piers(s).find(d => d.tiles.some(q => q[0] === x && q[1] === y)) || null, dockAt = s => s.on ? null : piers(s).find(d => far(d.foot, [s.x, s.y]) < .5) || pierAt(s, s.x, s.y);
/** ชนิดของช่องบนบก  null = เดินไม่ได้ */
function kind(s, x, y) {
  const c = cell(x, y); if (c === 'x' || solid(x, y)) return null; if (road(s, x, y)) return 'road'; const e = ent(s, x, y);
  if (e) return ROCKS.includes(e) ? null : e.startsWith('bush') ? 'ground' : 'tree'; if (c === 'w') return SPAN.has(id(x, y)) && !taken(s, x, y) ? 'water' : null; return 'ground';
}
const taken = (s, x, y) => ['raft', 'ship'].some(k => s[k] && s[k].x === x && s[k].y === y);
/** น้ำที่เรือชนิดนั้นลอยไปได้ */
const swim = (s, k, x, y) => cell(x, y) === 'w' && !road(s, x, y) && !(k === 'raft' && main(x, y));
const alive = (s, k) => FOES[k].sea ? s.beat.lair == null && (s.beat[k] == null || s.tick - s.beat[k] > 160) : s.beat[k] == null;
const foeAt = (s, x, y, pad = 0) => Object.keys(FOES).find(k => !FOES[k].sea && alive(s, k) && Math.hypot(x - FOES[k].at[0], y - FOES[k].at[1]) <= FOES[k].r + pad) || null;

/* ---- หมอก */
function look(s, x, y, extra = 0) {
  const r = (cell(x, y) === 'w' ? 7 : 5.6) + (has(s, 'scout') ? 1.8 : 0) + extra, out = [];
  for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (in_(a, b) && !s.seen[id(a, b)] && Math.hypot(a - x, b - y) <= r) { s.seen[id(a, b)] = 1; out.push(id(a, b)); }
  return out;
}

/* ---- ล่องเรือ: แพเข้าน้ำเชี่ยวแล้วถูกพัดไปอีกหนึ่งช่องเสมอ คาดเดาได้ก่อนกดไป */
function drift(s, k, x, y) {
  const o = { x, y, hit: 0, via: null }; if (k !== 'raft' || !rapid(x, y)) return o; const [a, b] = dirOf(flow(x, y)), X = x + a, Y = y + b;
  if (STONE.has(id(X, Y))) { o.hit = 1; return o; } if (swim(s, k, X, Y)) { o.via = [x, y]; o.x = X; o.y = Y; } return o;
}
/** ขึ้นฝั่งจากเรือตรงช่องนี้ได้ไหม: แพเกยหาดไหนก็ได้ เรือใหญ่ต้องมีท่า */
const beach = (s, k, x, y) => { if (cell(x, y) === 'w') return !!pierAt(s, x, y); if (k === 'ship') return false; const q = kind(s, x, y); return q === 'ground' || q === 'road'; };

/* ---- หาทาง: 0 บนบก  1 บนแพ  2 บนเรือใหญ่  3 บนบกหลังลงเรือ */
const W = { road: .35, ground: 1, tree: 2.4, water: 4.5 }, LAY = { raft: 1, ship: 2 }, BOAT = [null, 'raft', 'ship', null];
class Heap { constructor() { this.a = []; } push(v, x) { const a = this.a; let i = a.push([v, x]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r; } get size() { return this.a.length; } }
/** by = 'road' เดินอย่างเดียว  'raft' / 'ship' ใช้เรือลำนั้นหนึ่งเที่ยว  goal(x, y, ชั้น) */
function search(s, by, goal) {
  const L0 = s.on ? LAY[s.on] : 0, a = L0 * NN + id(s.x, s.y), G = new Map([[a, 0]]), from = new Map(), H = new Heap(), done = new Set(), b = by === 'road' ? null : s[by]; H.push(0, a); let best = null;
  const near = SEA.filter(k => alive(s, k) && !s.sea[k].cool && seen(s, s.sea[k].x, s.sea[k].y)).map(k => s.sea[k]);
  while (H.size) {
    const [g, n] = H.pop(); if (done.has(n)) continue; done.add(n); const l = n / NN | 0, [x, y] = xy(n % NN), v = goal(x, y, l); if (v === 0) { best = [0, n]; break; } if (v != null && (!best || v < best[0] - .01)) best = [v, n];
    const add = (l2, X, Y, c, mv) => { const m = l2 * NN + id(X, Y), q = g + c; if (done.has(m) || q >= (G.get(m) ?? 1e9)) return; G.set(m, q); from.set(m, [n, mv]); H.push(q, m); };
    for (const [dx, dy] of D4) {
      const X = x + dx, Y = y + dy; if (!in_(X, Y) || !s.seen[id(X, Y)]) continue;
      if (l === 0 || l === 3) {
        const k = kind(s, X, Y); if (k) add(l, X, Y, W[k] + (foeAt(s, X, Y, .3) ? 7 : 0), { m: 'step', to: [X, Y], k });
        if (l === 0 && b && b.x === X && b.y === Y && beachFrom(s, by, x, y)) add(LAY[by], X, Y, 1, { m: 'board', to: [X, Y], by });
      } else {
        const k = BOAT[l]; if (swim(s, k, X, Y)) { const d = drift(s, k, X, Y); if (s.seen[id(d.x, d.y)]) { let c = .8 + d.hit * 14 + (k === 'raft' && rapid(X, Y) ? .5 : 0) + (k === 'ship' && main(X, Y) ? .4 : 0); for (const p of near) { const q = Math.hypot(p.x - d.x, p.y - d.y); if (q < SENSE + 1.5) c += (SENSE + 1.5 - q) * .8; } add(l, d.x, d.y, c, { m: 'sail', to: [d.x, d.y], via: d.via, hit: d.hit, by: k, step: [X, Y] }); } }
        if (beach(s, k, X, Y) && !other(s, k, x, y)) add(3, X, Y, 1, { m: 'land', to: [X, Y], k: kind(s, X, Y) });
      }
    }
  }
  if (!best) return null; const path = []; for (let n = best[1]; n !== a; n = from.get(n)[0]) path.push(from.get(n)[1]); path.reverse(); const e = best[1]; return { path, end: xy(e % NN), layer: e / NN | 0, off: best[0], cost: G.get(e) };
}
const other = (s, k, x, y) => { const q = s[k === 'raft' ? 'ship' : 'raft']; return !!q && q.x === x && q.y === y; }, beachFrom = (s, k, x, y) => k === 'raft' ? true : !!pierAt(s, x, y);
const gainOf = s => YIELD * (has(s, 'spear') ? 2 : 1), DANGER = {}; for (const k of SEA) { DANGER[k] = new Set(); for (const [x, y] of FOES[k].loop) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) <= 3.2) DANGER[k].add(id(x + a, y + b)); }
/** สรุปค่าใช้จ่ายและความเสี่ยงของเส้นทางก่อนกดไป */
function tally(s, r, by) {
  const o = { ...r, by, wood: 0, get: 0, fresh: 0, water: 0, food: 0, sail: 0, rapid: 0, main: 0, hit: 0, stop: -1, foe: null, pirate: null, walk: 0 }; let left = s.wood, eat = s.eat;
  r.path.forEach((q, i) => {
    if (q.m === 'step' || q.m === 'land') { o.walk++; const k = q.k, c = COST[k]; o.foe = o.foe || foeAt(s, ...q.to); if (k !== 'road') { o.fresh++; if (k === 'water') o.water++; o.wood += c; if (o.stop < 0 && left < c) o.stop = i; left += (k === 'tree' ? gainOf(s) : 0) - c; if (k === 'tree') o.get += gainOf(s); } }
    if (q.m === 'sail') { o.sail++; if (rapid(...q.step)) o.rapid++; if (main(...q.step)) o.main++; o.hit += q.hit; if (q.by === 'ship') eat += ROW[s.rowers].eat * (main(...q.to) ? 2 : 1); for (const k of SEA) if (!o.pirate && alive(s, k) && DANGER[k].has(id(...q.to))) o.pirate = k; }
  });
  o.food = Math.floor(eat); return o;
}
/** ทางที่ไปถึงจุดนั้นได้ทุกแบบ  ยังอยู่ในหมอกจะพาไปใกล้สุดเท่าที่เห็น */
function options(s, tx, ty, near) {
  const fog = !seen(s, tx, ty), wet = !fog && swim(s, 'ship', tx, ty) && !SPAN.has(id(tx, ty)), d0 = Math.hypot(s.x - tx, s.y - ty), out = [], modes = s.on ? [s.on] : ['road', 'raft', 'ship'].filter(k => k === 'road' || s[k]);
  for (const by of modes) {
    let goal; if (fog) goal = (x, y, l) => { const d = Math.hypot(x - tx, y - ty); return d < d0 - .8 ? d + .001 : null; }; else if (near) goal = (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1 ? 0 : null; else goal = (x, y, l) => x === tx && y === ty && (wet ? l === 1 || l === 2 : true) ? 0 : null;
    const r = search(s, by, goal); if (!r || !r.path.length && !near) continue; if (by !== 'road' && !s.on && !r.path.some(q => q.m === 'sail')) continue; const o = tally(s, r, by); o.fog = fog; out.push(o);
  }
  if (fog && out.length > 1) { const m = Math.min(...out.map(o => o.off)); return out.filter(o => o.off < m + 3); }
  if (out.length > 1) { const w = out.find(o => o.by === 'road'); if (w && !w.fresh && !w.foe) { const c = Math.min(...out.filter(o => o !== w).map(o => o.cost)); if (w.cost < c * 1.5) return [w]; } }
  return out;
}

/* ---- เดินหนึ่งจังหวะ */
function step(s, x, y) {
  const k = kind(s, x, y); if (!k || s.on || Math.abs(x - s.x) + Math.abs(y - s.y) !== 1) return { ok: false, why: 'ทางนี้ไปไม่ได้' }; const c = COST[k]; if (s.wood < c) return { ok: false, why: k === 'water' ? 'ไม้ไม่พอต่อสะพาน แตะต้นไม้เพื่อตัด' : 'ไม้หมด แตะต้นไม้เพื่อตัด' };
  const o = { ok: true, m: 'step', k, fresh: k !== 'road' }; s.wood -= c; s.stat.wood += c; if (k === 'tree') { o.got = gainOf(s); s.wood += o.got; } if (ent(s, x, y)) { o.cut = ENT.get(id(x, y)); s.gone[id(x, y)] = 1; } if (o.fresh) { s.road[id(x, y)] = 1; s.stat.tiles++; }
  s.x = x; s.y = y; return after(s, o);
}
function board(s, k, rowers) {
  const b = s[k]; if (s.on || !b || Math.abs(b.x - s.x) + Math.abs(b.y - s.y) !== 1 || !beachFrom(s, k, s.x, s.y)) return { ok: false, why: 'เรือไม่อยู่ตรงนี้' }; if (rowers && ROW[rowers]) s.rowers = rowers;
  const o = { ok: true, m: 'board', by: k }; if (k === 'ship') { o.load = Math.min(ROOM.ship - b.load, s.store); b.load += o.load; s.store -= o.load; } s.on = k; s.x = b.x; s.y = b.y; return after(s, o);
}
function sail(s, x, y) {
  const k = s.on, b = boat(s); if (!b || Math.abs(x - s.x) + Math.abs(y - s.y) !== 1 || !swim(s, k, x, y)) return { ok: false, why: k === 'raft' && main(x, y) ? 'สายน้ำใหญ่แรงเกินแพ ต้องใช้เรือใหญ่' : 'เรือไปทางนี้ไม่ได้' };
  const d = drift(s, k, x, y), o = { ok: true, m: 'sail', by: k, via: d.via, hit: d.hit, ate: 0 }; s.stat.sail++;
  if (k === 'ship' && s.food > 0) { s.eat += ROW[s.rowers].eat * (main(x, y) ? 2 : 1); while (s.eat >= 1 && s.food > 0) { s.eat--; s.food--; s.stat.food++; o.ate++; } if (!s.food) { s.eat = 0; o.weak = 1; } }
  s.x = b.x = d.x; s.y = b.y = d.y; if (d.hit) { b.hull--; if (b.hull <= 0) { o.wreck = wreck(s); return after(s, o); } } const g = s.float.find(i => Math.abs(FLOAT[i][0] - s.x) + Math.abs(FLOAT[i][1] - s.y) <= 1); if (g != null) { if (b.load < ROOM[k]) { b.load++; s.float = s.float.filter(i => i !== g); s.stat.crate++; o.crate = FLOAT[g]; } else o.full = 1; } return after(s, o);
}
function land(s, x, y) {
  const k = s.on, b = boat(s); if (!b || Math.abs(x - s.x) + Math.abs(y - s.y) !== 1 || !beach(s, k, x, y) || other(s, k, s.x, s.y)) return { ok: false, why: k === 'ship' ? 'เรือใหญ่จอดได้เฉพาะที่ท่า' : 'ขึ้นฝั่งตรงนี้ไม่ได้' };
  const o = { ok: true, m: 'land', by: k }, r = kind(s, x, y); if (r !== 'road') { if (ent(s, x, y)) s.gone[id(x, y)] = 1; s.road[id(x, y)] = 1; s.wood = Math.max(0, s.wood - 1); s.stat.tiles++; } s.on = null; s.x = x; s.y = y; const p = pierAt(s, x, y);
  if (p) { if (k === 'raft') { o.fix = b.hull < hullMax(s); b.hull = hullMax(s); } if (p.port) { o.port = 1; if (b.load >= NEED && !s.done) { o.goal = b.load; s.done = true; b.load = 0; } } else { s.last = s.docks.indexOf(p); if (b.load) { o.bank = b.load; s.store += b.load; b.load = 0; } } } return after(s, o);
}
const move = (s, q, rowers) => q.m === 'step' ? step(s, ...q.to) : q.m === 'board' ? board(s, q.by, rowers) : q.m === 'sail' ? sail(s, ...q.step) : land(s, ...q.to);
/** จอดรอหนึ่งจังหวะ ให้เรือโจรผ่านไปก่อน  ในน้ำเชี่ยวจอดไม่ได้ */
function idle(s) { if (s.on === 'raft' && rapid(s.x, s.y)) return { ok: false, why: 'น้ำเชี่ยว จอดตรงนี้ไม่ได้' }; return after(s, { ok: true, m: 'wait' }); }
const hidden = s => !!s.on && REED.has(id(s.x, s.y));
function after(s, o) {
  s.tick++; o.seen = look(s, s.x, s.y); if (has(s, 'heal')) for (const j of s.team) s.hp[j] = Math.min(1, s.hp[j] + .008);
  if (!s.on) { const q = item(s, s.x, s.y); if (q && !foeAt(s, s.x, s.y)) o.item = take(s, q); if (far([s.x, s.y], HOME) < 1.6) o.home = supply(s); o.foe = foeAt(s, s.x, s.y); }
  if (!o.wreck) { o.sea = prowl(s); o.foe = o.foe || o.sea.hit || null; }
  if (s.tick % 50 === 0) { const all = s.float.length + s.store + s.stolen + (s.raft ? s.raft.load : 0) + (s.ship ? s.ship.load : 0); if (all < 6) { const L = FLOAT.map((_, i) => i).filter(i => !s.float.includes(i) && far(FLOAT[i], [s.x, s.y]) > 8); if (L.length) s.float.push(L[s.tick / 50 % L.length]); } } return o;
}
function take(s, q) { s.took[ITEMS.indexOf(q)] = 1; s.wood += q.wood || 0; s.food += q.food || 0; if (q.part) s.parts[q.k] = 1; return q; }
/** ลานอู่คือบ้าน: หายเจ็บฟรี และชาวบ้านเติมเสบียงกับไม้ให้ถึงอย่างละยี่สิบ */
function supply(s) { const o = { heal: tired(s), food: Math.max(0, 20 - s.food), wood: Math.max(0, 20 - s.wood) }; for (const j of s.team) s.hp[j] = 1; s.food += o.food; s.wood += o.wood; return o.heal || o.food || o.wood ? o : null; }

/* ---- เรือโจร: ลาดตระเวน เห็นแล้วไล่ หลบเข้ากอกกหรือน้ำเชี่ยวได้ */
function prowl(s) {
  const o = { spot: null, lost: null, hit: null }; for (const k of SEA) {
    const p = s.sea[k], f = FOES[k]; if (!alive(s, k)) continue; if (s.beat[k] != null) { delete s.beat[k]; p.i = f.loop.reduce((b, q, i) => far(q, SITES.lair) < far(f.loop[b], SITES.lair) ? i : b, 0); [p.x, p.y] = f.loop[p.i]; p.mad = 0; p.cool = 0; }
    if (p.cool) p.cool--; const d = far([p.x, p.y], [s.x, s.y]), hid = hidden(s) && (!p.mad || d > 1.6);
    if (p.mad) { p.mad--; if (!s.on || hid || d > SENSE + 4 || !p.mad) { p.mad = 0; p.cool = 6; o.lost = o.lost || k; } } else if (s.on && !p.cool && !hid && d <= SENSE) { p.mad = 16; o.spot = o.spot || k; if (d > 1.1) continue; }      // จังหวะแรกแค่หันหัวเรือ ผู้เล่นได้ตัดสินใจก่อน
    p.part += p.mad ? (s.on === 'ship' ? s.food ? ROW[s.rowers].slow : 1 : 1) : 1; while (p.part >= .99) {
      p.part = Math.max(0, p.part - 1); if (p.mad) { if (far([p.x, p.y], [s.x, s.y]) <= 1.1) break; const L = seaBfs([p.x, p.y], [s.x, s.y], (x, y) => x === s.x && y === s.y || calm(x, y) && !road(s, x, y) && Math.hypot(x - s.x, y - s.y) < 13); if (L && L.length > 2) [p.x, p.y] = L[1]; else if (!L) { p.mad = 0; p.cool = 6; o.lost = o.lost || k; } }
      else { const L = f.loop, q = L[(p.i + 1) % L.length]; if (far([p.x, p.y], L[p.i % L.length]) > .1) { const r = seaBfs([p.x, p.y], L[p.i % L.length], (x, y) => calm(x, y) && !road(s, x, y)); if (r && r.length > 1) [p.x, p.y] = r[1]; else [p.x, p.y] = L[p.i % L.length]; } else if (road(s, ...q)) p.i = (p.i + L.length - 6) % L.length; else { p.i = (p.i + 1) % L.length; [p.x, p.y] = q; } }
    }
    if (p.mad && s.on && far([p.x, p.y], [s.x, s.y]) <= 1.1) o.hit = o.hit || k;
  } return o;
}

/* ---- แพแตก: ว่ายกลับท่าล่าสุด เสียแค่ของที่บรรทุก */
const lastDock = s => s.docks[s.last ?? 0] || null;
function wreck(s) { const lost = s.raft.load; s.raft = null; s.on = null; s.stat.wreck++; const d = lastDock(s); [s.x, s.y] = d ? d.foot : HOME; return { lost }; }

/* ---- สร้าง */
function dockSpot(s) { if (s.on || cell(s.x, s.y) !== '.') return null; const p = pierFrom(s.x, s.y, (x, y) => calm(x, y) && !road(s, x, y) && !taken(s, x, y)); return p && p.tiles.every(q => !SPAN.has(id(...q))) ? p : null; }
function canDock(s) { if (s.on) return 'ขึ้นฝั่งก่อน'; if (s.docks.length >= DOCKS) return 'มีท่าครบ ' + DOCKS + ' แห่งแล้ว'; if (dockAt(s)) return 'ตรงนี้มีท่าแล้ว'; if (!dockSpot(s)) return 'ยืนชิดน้ำที่ลึกพอจอดเรือก่อน'; if (s.wood < COST.dock) return 'ต้องใช้ไม้ ' + COST.dock; return ''; }
function dock(s) { const why = canDock(s); if (why) return { ok: false, why }; const p = dockSpot(s); s.wood -= COST.dock; s.stat.wood += COST.dock; s.docks.push({ foot: p.foot, tiles: p.tiles, berth: p.berth, dir: p.dir }); for (const q of p.tiles) s.road[id(...q)] = 1; s.last = s.docks.length - 1; return { ok: true, at: p, seen: look(s, ...p.berth, 1) }; }
/** ช่องน้ำว่างข้างหัวท่า */
function berth(s, d) { const [a, b] = d.tiles, [dx, dy] = d.dir; return [d.berth, [b[0] + dy, b[1] + dx], [b[0] - dy, b[1] - dx], [a[0] + dy, a[1] + dx], [a[0] - dy, a[1] - dx]].find(q => swim(s, 'raft', ...q) && calm(...q) && !taken(s, ...q)) || null; }
function canRaft(s) { const d = dockAt(s); if (!d || d.port) return 'ต้องอยู่ที่ท่าของเรา'; if (s.raft && far([s.raft.x, s.raft.y], d.berth) < 3) return 'มีแพอยู่ที่ท่านี้แล้ว'; if (!berth(s, d)) return 'หัวท่าไม่มีที่ว่าง'; if (s.wood < COST.raft) return 'ต้องใช้ไม้ ' + COST.raft; return ''; }
function raft(s) { const why = canRaft(s); if (why) return { ok: false, why }; const [x, y] = berth(s, dockAt(s)); s.wood -= COST.raft; s.stat.wood += COST.raft; s.raft = { x, y, hull: hullMax(s), load: 0 }; if (!s.stat.sail) for (const k of SEA) s.sea[k].cool = Math.max(s.sea[k].cool || 0, 16); return { ok: true, at: [x, y] }; }
const parts = s => ['sail', 'rudder'].filter(k => s.parts[k]).length, atYard = s => !s.on && far([s.x, s.y], HULK) < 3.4;
function canFix(s) { if (s.ship) return 'ซ่อมเสร็จแล้ว'; if (parts(s) < 2) return 'ยังขาด' + [!s.parts.sail && 'ใบเรือ', !s.parts.rudder && 'หางเสือ'].filter(Boolean).join('กับ'); if (!s.docks.length) return 'ต้องมีท่าให้เรือจอดก่อน'; if (s.wood < COST.ship) return 'ต้องใช้ไม้ ' + COST.ship; return ''; }
function fix(s) { const why = canFix(s); if (why) return { ok: false, why }; const D = [...s.docks].sort((a, b) => far(a.foot, HULK) - far(b.foot, HULK)); for (const d of D) { const q = berth(s, d); if (q) { s.wood -= COST.ship; s.stat.wood += COST.ship; s.ship = { x: q[0], y: q[1], load: 0 }; return { ok: true, at: q }; } } return { ok: false, why: 'ท่าไม่มีที่ว่างให้เรือใหญ่' }; }
/** เปิดลังในคลังเอาของมาใช้ */
function unpackCrate(s) { if (s.store < 1 || !(dockAt(s) || far([s.x, s.y], HOME) < 4) || s.on) return null; s.store--; s.wood += CRATE.wood; s.food += CRATE.food; return CRATE; }
function chop(s, x, y) { const e = ent(s, x, y); if (s.on || !e || Math.abs(s.x - x) + Math.abs(s.y - y) !== 1 || ROCKS.includes(e) || e.startsWith('bush')) return 0; s.gone[id(x, y)] = 1; const n = gainOf(s); s.wood += n; return n; }
/** ไม้เกือบหมด: เก็บกิ่งไม้ตามพื้นได้เสมอ จึงไม่มีวันติดเกาะ */
function gather(s) { if (s.on || s.wood >= COST.water) return 0; const n = COST.water + 2 - s.wood; s.wood += n; return n; }
const tired = s => s.team.some(j => s.hp[j] < .995);
function rest(s) { if (!tired(s)) return { ok: false, why: 'ทุกคนแข็งแรงดี' }; const d = dockAt(s); if (!d) return { ok: false, why: 'พักได้ที่ท่า' }; if (!d.port && s.food < COST.rest) return { ok: false, why: 'อาหารไม่พอ ต้องใช้ ' + COST.rest }; if (!d.port) s.food -= COST.rest; for (const j of s.team) s.hp[j] = 1; return { ok: true }; }
const canLight = s => !s.lamp && !s.on && far([s.x, s.y], SITES.lamp) < 1.6;
function light(s) { if (!canLight(s)) return null; s.lamp = true; return look(s, ...SITES.lamp, 17); }

/* ---- ศึก */
function fight(s, k) {
  const f = FOES[k], P = s.team.map((j, i) => ({ id: i + 1, name: TEAM[j].name, look: TEAM[j].look, job: j, lv: { [j]: 3 } })), hp = {}; P.forEach(p => { hp[p.id] = Math.max(.12, s.hp[p.job]); }); P.sort((a, b) => (b.job === 'guard') - (a.job === 'guard') || (b.job === 'scout') - (a.job === 'scout'));
  const b = R.newBattle({ b: [] }, P, f.foes, { hp, mul: f.mul, hit: f.hit }), e = { shot: !!f.sea && has(s, 'sling') }; s.stat.fights++; if (e.shot) for (const u of b.u) if (u.side) u.hp = Math.round(u.max * .85); return { b, edge: e, k };
}
function beat(b, cmd = {}) { const o = R.round(b, { plan: cmd.who ? 'skill' : cmd.plan || 'skill', who: cmd.who, pin: cmd.pin }); if (b.over === 'time') b.over = null; return o; }
/** จบศึก: win ได้ของ  lose ในน้ำถูกปล้นแล้วลอยกลับท่า  flee ในน้ำโยนของทิ้งให้โจรเก็บ */
function settle(s, F, res) {
  const { b, k } = F, f = FOES[k], o = { res, k, gain: {}, lost: {} }, B = boat(s); for (const u of b.u) if (!u.side) s.hp[u.job] = u.hp > 0 ? u.hp / u.max : LOW;
  if (res === 'win') { s.beat[k] = s.tick; for (const [r, n] of Object.entries(f.win)) { s[r] += n; o.gain[r] = n; } if (f.sea && B && B.load < ROOM[s.on]) { B.load++; o.gain.crate = 1; } if (k === 'lair') { o.back = s.stolen; s.store += s.stolen + 1; s.stolen = 0; o.gain.crate = o.back + 1; } return o; }
  if (f.sea) { const p = s.sea[k]; p.mad = 0; p.cool = res === 'flee' ? 14 : 24; }
  if (res === 'flee') { if (f.sea && B) { if (B.load) { B.load--; s.stolen++; o.lost.crate = 1; } else { const n = Math.min(4, s.food); s.food -= n; if (n) o.lost.food = n; } } return o; }
  s.stat.falls++; for (const j of s.team) s.hp[j] = Math.max(.5, s.hp[j]); const n = Math.floor(s.food / 3); s.food -= n; if (n) o.lost.food = n; if (B && B.load) { o.lost.crate = B.load; s.stolen += B.load; B.load = 0; }
  const d = lastDock(s); if (s.on) { const w = s.on, q = d && berth(s, d); if (q) { B.x = q[0]; B.y = q[1]; } else if (w === 'raft') s.raft = null; } s.on = null; [s.x, s.y] = d ? d.foot : HOME; o.home = !d; if (!d) supply(s); return o;
}

/** เป้าหมายปัจจุบันบนจอ */
function goal(s) {
  const n = parts(s), c = s.store + (s.ship ? s.ship.load : 0) + (s.raft ? s.raft.load : 0);
  if (s.done) return ['เปิดเส้นทางเรือแล้ว', s.beat.lair == null ? 'รังโจรน้ำยังอยู่ที่เกาะทางใต้' : 'ทะเลสาบสงบแล้ว'];
  if (!s.docks.length) return ['สร้างท่าเรือ', dockSpot(s) ? 'กดปุ่มสร้างท่าได้เลย' : 'เดินไปยืนชิดน้ำก่อน'];
  if (!s.raft && !s.ship && n < 2) return ['ต่อแพที่ท่า', 'แพข้ามน้ำนิ่งกับน้ำเชี่ยวได้ ขึ้นฝั่งไหนก็ได้'];
  if (n < 2) return ['หาชิ้นส่วนเรือใหญ่ ' + n + '/2', !s.parts.sail ? 'ใบเรืออยู่เกาะใกล้ แพไปได้ หรือปูทางแล้วต่อสะพาน' : 'หางเสืออยู่เกาะตะวันออก หลังน้ำเชี่ยว'];
  if (!s.ship) return ['ซ่อมเรือใหญ่ที่อู่', s.wood < COST.ship ? `ไม้ ${s.wood}/${COST.ship}` : 'แตะเรือเก่าที่ลานอู่'];
  if (c < NEED) return ['เก็บลังสินค้า ' + c + '/' + NEED, s.stolen ? 'ลังที่ถูกปล้นอยู่ที่รังโจรน้ำ' : 'ลังลอยอยู่ตามน้ำ แล่นผ่านก็เก็บได้'];
  return ['พาเรือใหญ่ไปท่าเพื่อนบ้าน', s.ship.load < NEED && s.on !== 'ship' ? 'ขึ้นเรือใหญ่ที่ท่า ลังในคลังจะขนลงเรือเอง' : 'ข้ามสายน้ำใหญ่ไปฝั่งใต้'];
}

const api = { M, N, GATE, HOME, HULK, HUT, PORT, SITES, TEAM, FOES, SEA, FLOAT, ITEMS, COST, ROOM, ROW, NEED, SENSE, ENT, REED, STONE, SPAN, OLD, CRATE, D4, id, xy, at, far, cell, flow, dirOf, rapid, main, calm, newTrip, pack, unpack, has, ent, item, seen, road, kind, swim, beach, solid, alive, foeAt, look, drift, search, options, move, step, board, sail, land, idle, hidden, boat, pierAt, dockAt, dockSpot, canDock, dock, berth, canRaft, raft, canFix, fix, parts, atYard, unpackCrate, chop, gather, tired, rest, canLight, light, fight, beat, settle, goal, hullMax, landOf, gainOf, ROCKS };
if (typeof module !== 'undefined') module.exports = api; else root.Dock = api;
})(typeof window !== 'undefined' ? window : globalThis);
