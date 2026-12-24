/* กติกาของต้นแบบแผนที่เปิด: หมอก การปูทาง แคมป์ และการปะทะ  ไม่แตะ DOM จึงให้บอตเล่นทดสอบใน Node ได้
   การสู้ใช้ Rules ของเกมจริงทั้งหมด ไฟล์นี้แค่แปลงตำแหน่งบนแผนที่เป็นเงื่อนไขของศึก */
(function (root) {
'use strict';
const M = root.MAPDATA || require('./art/zone.js'), R = root.Rules || require('../js/rules.js'), N = M.n;
const at = (d, s) => [(s + d) / 2 | 0, (s - d) / 2 | 0], id = (x, y) => y * N + x, xy = i => [i % N, i / N | 0], in_ = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

const GATE = [15, 9], SHRINE = [45, 41], VILLAGE = 'village';
const TEAM = {                                                           // ความสามารถนอกหมู่บ้าน: เลือกได้สามจากห้าคน
  scout: { name: 'ใบบัว', look: 0, out: 'มองเห็นไกลขึ้น หมอกเปิดกว้างกว่า' },
  guard: { name: 'ต้นกล้า', look: 1, out: 'ทุบโขดหินเปิดทางลัดได้' },
  spear: { name: 'มะลิ', look: 2, out: 'ตัดต้นไม้ได้ไม้มากขึ้นเท่าตัว' },
  sling: { name: 'ข้าวหอม', look: 0, out: 'ได้กลิ่นรังศัตรูตั้งแต่ยังอยู่ในหมอก' },
  heal: { name: 'บัวตอง', look: 1, out: 'ทีมค่อย ๆ หายเจ็บระหว่างเดิน' },
};
const FOES = {
  monkey: { name: 'รังลิงโคลน', at: at(-5, 53), r: 3.3, foes: ['monkey', 'shroom', 'monkey'], mul: 1.5, hit: 1.1, win: { wood: 14, food: 8 }, text: 'ยึดสะพานเก่าไว้ ชนะแล้วได้ทางข้ามฟรี หรืออ้อมไปสร้างสะพานเอง' },
  golem: { name: 'ผู้เฝ้าศาลา', at: at(3, 82), r: 3.5, foes: ['golem', 'toad'], mul: .75, hit: 1, win: { wood: 10, food: 10 }, text: 'ยืนขวางหน้าศาลา ต้องผ่านให้ได้' },
};
const ITEMS = [
  { k: 'logs', at: at(9, 31), wood: 10 }, { k: 'logs', at: at(-13, 42), wood: 12 }, { k: 'logs', at: at(8, 58), wood: 12 }, { k: 'logs', at: at(-2, 79), wood: 12 },
  { k: 'berry', at: at(-8, 38), food: 6 }, { k: 'berry', at: at(2, 66), food: 6 }, { k: 'berry', at: [47, 29], food: 6 },
  { k: 'chest', at: at(15, 46), wood: 12, food: 10 }, { k: 'chest', at: at(-13, 82), charm: 1 },
];
const COST = { road: 0, ground: 1, tree: 1, rock: 1, water: 4, camp: 12, rest: 6 }, YIELD = 4, LOW = .2;
const BOULDER = [at(-13, 72), at(-13, 73), at(-12, 73), at(-14, 73), at(-13, 74), at(-12, 74), at(-14, 74), at(-12, 72), at(-14, 72), at(-11, 73), at(-15, 73), at(-13, 75), at(-13, 71), at(-14, 75), at(-12, 75), at(-14, 71), at(-12, 71)];

/* ---- แผนที่ตั้งต้น */
const cell = (x, y) => in_(x, y) ? M.grid[y][x] : 'x', ROCK = ['rock1', 'rock2', 'rock3', 'boulder'];
const ENT = new Map(); for (const [k, x, y] of M.ent) ENT.set(id(x, y), k);
{                                                                        // ช่องลับทางซ้ายถูกหินก้อนใหญ่ปิดเต็มความกว้าง: ปิดทุกช่องของแนวที่แคบที่สุด
  const L = BOULDER.filter(([x, y]) => 'rh.'.includes(cell(x, y)) && x + y >= 72 && x + y <= 74); for (const [x, y] of L) ENT.set(id(x, y), 'boulder');
}
const clear = (x, y, r) => { for (const i of [...ENT.keys()]) { const [a, b] = xy(i); if (ENT.get(i) !== 'boulder' && Math.hypot(a - x, b - y) < r) ENT.delete(i); } };
clear(...GATE, 2.2); for (const f of Object.values(FOES)) clear(...f.at, 2.6); clear(...SHRINE, 3.4); for (const i of ITEMS) clear(...i.at, .5);
const solid = (x, y) => Math.max(Math.abs(x - SHRINE[0]), Math.abs(y - SHRINE[1])) <= 1;          // ตัวศาลา
/** สะพานเก่าหน้ารังลิง: ช่องน้ำในแนวเดียวกันที่ปูไม้ไว้แล้ว */
const OLD = (() => { let best = null; for (let x = FOES.monkey.at[0] - 1; x <= FOES.monkey.at[0] + 1; x++) { const L = []; let y = FOES.monkey.at[1]; while (y > 0 && cell(x, y) !== 'w') y--; while (cell(x, y) === 'w') L.push([x, y--]); if (L.length && (!best || L.length < best.length)) best = L; } return best || []; })();

const newTrip = team => {
  const s = { v: 1, team: [...team], wood: 18, food: 8, road: { [id(...GATE)]: 1 }, seen: new Uint8Array(N * N), gone: {}, took: {}, beat: {}, camp: null, charm: 0, hp: {}, x: GATE[0], y: GATE[1], lit: false, stat: { t: 0, tiles: 0, wood: 0, fights: 0, falls: 0 } };
  for (const j of team) s.hp[j] = 1; for (const [x, y] of OLD) s.road[id(x, y)] = 1;
  look(s, ...GATE, 1); return s;
};
const pack = s => ({ ...s, seen: Array.from(s.seen, (v, i) => v ? i : -1).filter(i => i >= 0) });
const unpack = d => { if (!d || d.v !== 1 || !Array.isArray(d.team) || d.team.length !== 3 || !d.team.every(j => TEAM[j]) || cell(d.x, d.y) === 'x') return null; const seen = new Uint8Array(N * N); for (const i of d.seen) seen[i] = 1; return { ...d, seen }; };

const has = (s, j) => s.team.includes(j), ent = (s, x, y) => { const i = id(x, y); return s.gone[i] ? null : ENT.get(i) || null; };
const item = (s, x, y) => ITEMS.find((q, i) => !s.took[i] && q.at[0] === x && q.at[1] === y), seen = (s, x, y) => in_(x, y) && !!s.seen[id(x, y)], road = (s, x, y) => !!s.road[id(x, y)];
/** ชนิดของช่องในสายตาคนปูทาง  null = เดินไม่ได้ */
function kind(s, x, y) {
  const c = cell(x, y); if (c === 'x' || solid(x, y)) return null; if (road(s, x, y)) return 'road'; if (s.camp && s.camp[0] === x && s.camp[1] === y) return null;
  const e = ent(s, x, y); if (e) return ROCK.includes(e) ? (has(s, 'guard') ? 'rock' : null) : e.startsWith('bush') ? 'ground' : 'tree';
  return c === 'w' ? 'water' : 'ground';
}
const foeAt = (s, x, y, pad = 0) => Object.keys(FOES).find(k => !s.beat[k] && Math.hypot(x - FOES[k].at[0], y - FOES[k].at[1]) <= FOES[k].r + pad);

/* ---- หมอก */
const sight = s => has(s, 'scout') ? 6.6 : 5;
function look(s, x, y, extra = 0) {
  const r = sight(s) + extra + (cell(x, y) === 'h' ? 3.5 : 0), out = [];
  for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (in_(a, b) && !s.seen[id(a, b)] && Math.hypot(a - x, b - y) <= r) { s.seen[id(a, b)] = 1; out.push(id(a, b)); }
  return out;
}

/* ---- หาทาง: ชอบทางเดิม เลี่ยงน้ำ และเลี่ยงเขตศัตรูถ้ามีทางอื่น */
const W = { road: .35, ground: 1, tree: 2.4, rock: 3, water: 4.5 }, D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function route(s, tx, ty, near) {
  const a = id(s.x, s.y), goal = i => { const [x, y] = xy(i); return near ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty; };
  const G = new Map([[a, 0]]), from = {}, open = [[0, a]], done = new Set(); let end = -1;
  while (open.length) {
    let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [g, i] = open.splice(m, 1)[0]; if (done.has(i)) continue; done.add(i);
    if (goal(i)) { end = i; break; }
    const [x, y] = xy(i), pd = from[i] == null ? -1 : i - from[i];
    for (const [dx, dy] of D4) {
      const X = x + dx, Y = y + dy, j = id(X, Y); if (!in_(X, Y) || done.has(j) || !s.seen[j]) continue; const k = kind(s, X, Y); if (!k) continue;
      const v = g + W[k] + (foeAt(s, X, Y, .3) ? 7 : 0) + (pd !== -1 && pd !== j - i ? .04 : 0); if (v < (G.get(j) ?? 1e9)) { G.set(j, v); from[j] = i; open.push([v, j]); }
    }
  }
  if (end < 0) return null; const L = []; for (let i = end; i !== a; i = from[i]) L.push(xy(i)); return L.reverse();
}
const gainOf = s => YIELD * (has(s, 'spear') ? 2 : 1);
/** สรุปค่าใช้จ่ายของเส้นทางก่อนกดไป */
function plan(s, x, y, near) {
  const path = route(s, x, y, near); if (!path) return null; let wood = 0, get = 0, fresh = 0, left = s.wood, stop = -1, water = 0;
  path.forEach(([a, b], i) => { const k = kind(s, a, b), c = COST[k]; if (k === 'road') return; fresh++; if (k === 'water') water++; wood += c; if (stop < 0 && left < c) stop = i; left += (k === 'tree' ? gainOf(s) : 0) - c; if (k === 'tree') get += gainOf(s); });
  return { path, wood, get, fresh, water, stop, foe: path.map(q => foeAt(s, ...q)).find(Boolean) || null };
}
/** ปลายทางยังอยู่ในหมอก: ไปสุดขอบที่มองเห็นในทิศนั้น */
function toward(s, x, y) {
  const L = []; for (let i = 0; i < N * N; i++) if (s.seen[i]) { const [a, b] = xy(i), k = kind(s, a, b); if (k && k !== 'water' && k !== 'rock') L.push([Math.hypot(a - x, b - y), a, b]); } L.sort((a, b) => a[0] - b[0]);
  const d0 = Math.hypot(s.x - x, s.y - y); for (const [d, a, b] of L.slice(0, 24)) { if (d > d0 - .5) break; const p = plan(s, a, b); if (p && p.path.length) return { ...p, x: a, y: b }; } return null;
}
/** ก้าวหนึ่งช่อง: ปูทางถ้ายังไม่มี  คืนสิ่งที่เกิดขึ้น */
function step(s, x, y) {
  const k = kind(s, x, y); if (!k) return { ok: false, why: 'ทางนี้ไปไม่ได้' }; const c = COST[k]; if (s.wood < c) return { ok: false, why: k === 'water' ? 'ไม้ไม่พอสร้างสะพาน แตะต้นไม้เพื่อตัด' : 'ไม้หมด แตะต้นไม้เพื่อตัด' };
  const o = { ok: true, k, wood: -c, fresh: k !== 'road' }; s.wood -= c; s.stat.wood += c;
  if (k === 'tree') { o.got = gainOf(s); s.wood += o.got; } if (ent(s, x, y)) { o.cut = ENT.get(id(x, y)); s.gone[id(x, y)] = 1; }
  if (o.fresh) { s.road[id(x, y)] = 1; s.stat.tiles++; } s.x = x; s.y = y; o.seen = look(s, x, y);
  if (has(s, 'heal')) for (const j of s.team) s.hp[j] = Math.min(1, s.hp[j] + .008);
  const q = item(s, x, y); if (q) o.item = take(s, q); o.foe = foeAt(s, x, y) || null; if (x === GATE[0] && y === GATE[1]) o.rest = rest(s, true); return o;
}
function take(s, q) { s.took[ITEMS.indexOf(q)] = 1; s.wood += q.wood || 0; s.food += q.food || 0; if (q.charm) s.charm = 1; return q; }
/** ตัดต้นไม้ที่ยืนติดกัน */
function chop(s, x, y) { const e = ent(s, x, y); if (!e || Math.abs(s.x - x) + Math.abs(s.y - y) !== 1 || ROCK.includes(e) || e.startsWith('bush')) return 0; s.gone[id(x, y)] = 1; const n = gainOf(s) + campNear(s, 'forest'); s.wood += n; return n; }

/** ไม้เกือบหมด: เก็บกิ่งไม้ตามพื้นได้เสมอ จึงไม่มีวันติดอยู่กลางทาง */
function gather(s) { if (s.wood >= COST.water) return 0; const n = COST.water + 2 - s.wood; s.wood += n; return n; }

/* ---- แคมป์: ตั้งได้จุดเดียว ทำเลเปลี่ยนสิ่งที่ได้ */
const around = (x, y, r, f) => { for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (Math.hypot(a - x, b - y) <= r + .3 && f(a, b)) return true; return false; };
function site(s, x, y) {
  const trees = []; around(x, y, 3, (a, b) => { const e = ent(s, a, b); if (e && !ROCK.includes(e) && !e.startsWith('bush')) trees.push(1); return false; });
  return { water: around(x, y, 2, (a, b) => cell(a, b) === 'w'), hill: cell(x, y) === 'h', forest: trees.length >= 4, foe: Object.keys(FOES).find(k => !s.beat[k] && Math.hypot(x - FOES[k].at[0], y - FOES[k].at[1]) <= 9) || null };
}
const campNear = (s, k) => s.camp && s.camp[2][k] ? 2 : 0;
function campSpot(s) { for (const [dx, dy] of D4) { const x = s.x + dx, y = s.y + dy, c = cell(x, y); if ((c === '.' || c === 'h') && !ent(s, x, y) && !road(s, x, y) && !item(s, x, y) && !solid(x, y) && !foeAt(s, x, y)) return [x, y]; } return null; }
function canCamp(s) { if (s.camp) return 'ตั้งแคมป์ไว้แล้ว'; if (s.wood < COST.camp) return 'ต้องใช้ไม้ ' + COST.camp; if (Math.hypot(s.x - GATE[0], s.y - GATE[1]) < 8) return 'ใกล้หมู่บ้านเกินไป'; if (!campSpot(s)) return 'ตรงนี้ไม่มีที่ว่าง'; return ''; }
function camp(s) { const why = canCamp(s); if (why) return { ok: false, why }; const [x, y] = campSpot(s), q = site(s, x, y); s.wood -= COST.camp; s.stat.wood += COST.camp; s.camp = [x, y, q]; return { ok: true, at: [x, y], site: q, seen: look(s, x, y, q.hill ? 5 : 1.5) }; }
const atCamp = s => !!s.camp && Math.abs(s.x - s.camp[0]) + Math.abs(s.y - s.camp[1]) <= 1, tired = s => s.team.some(j => s.hp[j] < .995);
function rest(s, free) { if (!tired(s)) return { ok: false, why: '' }; const c = free || (s.camp && s.camp[2].water) ? 0 : COST.rest; if (s.food < c) return { ok: false, why: 'อาหารไม่พอ ต้องใช้ ' + c }; s.food -= c; for (const j of s.team) s.hp[j] = 1; return { ok: true, food: c }; }

/* ---- การปะทะ: ตำแหน่งบนแผนที่กลายเป็นเงื่อนไขของศึก */
const S0 = { b: [] };
function edge(s, k) {
  const f = FOES[k], c = s.camp; return { high: cell(s.x, s.y) === 'h', camp: !!c && Math.hypot(c[0] - f.at[0], c[1] - f.at[1]) <= 9, charm: k === 'golem' && !!s.charm };
}
/** ยืนบนเนินแล้วมองเห็นศัตรูในระยะ: ยิงเปิดศึกจากที่สูงได้ */
const reach = (s, k) => !s.beat[k] && cell(s.x, s.y) === 'h' && Math.hypot(s.x - FOES[k].at[0], s.y - FOES[k].at[1]) <= 9;
function fight(s, k) {
  const f = FOES[k], e = edge(s, k), P = s.team.map((j, i) => ({ id: i + 1, name: TEAM[j].name, look: TEAM[j].look, job: j, lv: { [j]: 3 } })), hp = {}; P.forEach(p => { hp[p.id] = Math.max(.12, s.hp[p.job]); });
  P.sort((a, b) => (b.job === 'guard') - (a.job === 'guard') || (b.job === 'scout') - (a.job === 'scout'));
  const b = R.newBattle(S0, P, f.foes, { hp, mul: f.mul, hit: f.hit }); s.stat.fights++;
  for (const u of b.u) { if (u.side) { u.hp = Math.round(u.max * (1 - (e.high ? .18 : 0) - (e.charm ? .18 : 0))); } else if (e.camp) u.sh = Math.round(u.max * .2); }
  return { b, edge: e, k };
}
/** หนึ่งจังหวะ: ต่อเนื่องไม่จำกัดรอบ  ไม่สั่งอะไรก็ตีปกติ */
function beat(b, cmd = {}) { const o = R.round(b, { plan: cmd.who ? 'skill' : cmd.plan || 'skill', who: cmd.who, pin: cmd.pin }); if (b.over === 'time') b.over = null; return o; }
/** จบศึก: res = win / lose / flee */
function settle(s, F, res) {
  const { b, k } = F, o = { res, k, gain: {} };
  for (const u of b.u) if (!u.side) s.hp[u.job] = u.hp > 0 ? u.hp / u.max : LOW;
  if (res === 'win') { s.beat[k] = 1; for (const [r, n] of Object.entries(FOES[k].win)) { s[r] += n; o.gain[r] = n; } }
  else if (res === 'lose') { s.stat.falls++; for (const j of s.team) s.hp[j] = Math.max(.5, s.hp[j]); const c = s.camp ? D4.map(([a, q]) => [s.camp[0] + a, s.camp[1] + q]).find(q => road(s, ...q)) : null; [s.x, s.y] = c || GATE; o.back = c ? 'camp' : VILLAGE; if (!c) for (const j of s.team) s.hp[j] = 1; }
  return o;
}
const canLight = s => !s.lit && !!s.beat.golem && Math.max(Math.abs(s.x - SHRINE[0]), Math.abs(s.y - SHRINE[1])) <= 2;
function light(s) { if (!canLight(s)) return false; s.lit = true; s.seen.fill(1); return true; }
/** เป้าหมายปัจจุบันบนจอ */
function goal(s) {
  if (s.lit) return ['จุดไฟศาลาธารหมอกแล้ว', 'หมอกทั้งโซนจางหาย'];
  if (s.beat.golem) return ['ไปที่ศาลาธารหมอก', 'แตะศาลาเพื่อจุดไฟ'];
  if (s.y + s.x > 70) return ['ผ่านผู้เฝ้าศาลา', 'ขึ้นเนินข้าง ๆ แล้วเปิดศึกจากที่สูงจะได้เปรียบ'];
  if (s.camp || s.beat.monkey || crossed(s)) return s.camp ? ['หาช่องผ่านสันหิน', 'ศาลาธารหมอกอยู่หลังสันหินทางใต้'] : ['ตั้งแคมป์', 'ทำเลติดน้ำ บนเนิน หรือชิดป่า ให้ผลต่างกัน'];
  if (s.stat.tiles >= 6) return ['ข้ามลำธาร', 'สะพานเก่ามีลิงเฝ้า หรือสร้างสะพานเองตรงที่น้ำแคบ'];
  return ['ปูทางเข้าไปในหมอก', 'แตะพื้นที่มองเห็น ทีมจะปูทางไปเอง'];
}
/** ข้ามลำธารแล้วหรือยัง ดูจากน้ำที่คั่นบนเส้นตรงกลับสะพานหมู่บ้าน */
const SOUTH = (() => { const seen = new Uint8Array(N * N), q = [id(...FOES.monkey.at)]; seen[q[0]] = 1; while (q.length) { const [x, y] = xy(q.pop()); for (const [a, b] of D4) { const X = x + a, Y = y + b, i = id(X, Y); if (in_(X, Y) && !seen[i] && !'xw'.includes(cell(X, Y))) { seen[i] = 1; q.push(i); } } } return seen; })();
const crossed = s => !!SOUTH[id(s.x, s.y)];

const api = { M, N, GATE, SHRINE, TEAM, FOES, ITEMS, COST, YIELD, ENT, OLD, id, xy, cell, newTrip, pack, unpack, has, ent, item, seen, road, kind, foeAt, look, route, plan, toward, step, chop, gather, site, campSpot, canCamp, camp, atCamp, tired, rest, edge, reach, fight, beat, settle, canLight, light, goal, crossed, SOUTH, gainOf, solid, ROCK };
if (typeof module !== 'undefined') module.exports = api; else root.Zone = api;
})(typeof window !== 'undefined' ? window : globalThis);
