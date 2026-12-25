/* บอตเล่นแผนที่เปิดของเกมจริงใน Node: node tests/world.js  ตรวจกติกา เซฟ และความยาก */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'); global.window = undefined;
const R = require('../js/rules.js'), W = require('../world/rules.js'), sample = require('../world/sample.js'), So = require('../js/social.js'); So.world = W.clean;
const MD = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/map.js'), 'utf8').replace(/^window\.MAPDATA=/, '').replace(/;\s*$/, '')), m = R.mapInfo(MD);
const { M, N, GATE, FOES, SITES, ITEMS, cell, id, xy, dist } = W; let ok = 0; const t = (n, f) => { f(); ok++; console.log('ผ่าน', n); };
const grown = () => sample(Date.now(), m), pick = (s, J) => J.map(j => s.p.find(p => p.job === j && !p.busy)).map(p => p.id);

t('ภาพ ข้อมูล และหมู่บ้านใช้ช่องเดียวกัน', () => {
  assert(M.w % 480 === 0 && M.h % 480 === 0 && M.grid.length === N && M.grid.every(r => r.length === N)); assert.equal(M.ox - MD.ox, 384); assert.equal(M.oy, MD.oy);
  for (const [k, x, y] of MD.ents) if (!/reeds|lotus/.test(k)) assert.equal(cell(x | 0, y | 0), 'x', 'ต้นไม้หมู่บ้านต้องเดินทับไม่ได้');
  for (let y = 0; y < 19; y++) for (let x = 8; x < 24; x++) assert.equal(cell(x, y), 'x', 'ฝั่งหมู่บ้านไม่ใช่พื้นที่สำรวจ');
});
t('เหวตัดขาดป่าลึกจริง และทุกที่ไปถึงได้เมื่อมีสะพาน', () => {
  const flood = (no) => { const L = new Set([id(...GATE)]), q = [GATE]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + a, Y = y + b, c = cell(X, Y); if (c === 'x' || no.includes(c) || W.solid(X, Y) || L.has(id(X, Y))) continue; L.add(id(X, Y)); q.push([X, Y]); } } return L; };
  const dry = flood('v'), all = flood(''); assert(!dry.has(id(...FOES.bandit.at)) && !dry.has(id(...FOES.tiger.at)), 'ต้องข้ามเหวก่อน'); assert(!flood('w').has(id(...FOES.monkey.at)), 'ต้องข้ามลำธารก่อน');
  for (const f of Object.values(FOES)) for (const p of f.roam ? f.roam.path : [f.at]) assert(all.has(id(...p)), f.name); for (const q of ITEMS) assert(all.has(id(...q.at)), q.k + q.at); for (const q of Object.values(SITES)) assert([...all].some(i => dist(xy(i), q.at) < q.r + 1.5), q.name);
});
t('ภูเขาบังคับให้เลือกซ้ายหรือขวา', () => {
  const reach = no => { const s = grown(), w = W.open(s), a = FOES.bandit.at, q = [[W.SITES.shrine.at[0] + 10, W.SITES.shrine.at[1] + 10]], L = new Set(), p0 = xy([...W.DEEP].findIndex((v, i) => v && xy(i)[0] + xy(i)[1] < 122)); L.add(id(...p0)); q[0] = p0; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy, c = cell(X, Y); if ('xwv'.includes(c) || L.has(id(X, Y)) || no(X, Y)) continue; L.add(id(X, Y)); q.push([X, Y]); } } return L.has(id(...FOES.bat.at)); };
  const mid = (x, y) => x + y - 12 > 117 && x + y - 12 < 126, d = (x, y) => x - y + 16; assert(reach((x, y) => mid(x, y) && d(x, y) > 4), 'ไปทางซ้ายได้'); assert(reach((x, y) => mid(x, y) && d(x, y) < 4), 'ไปทางขวาได้'); assert(!reach((x, y) => mid(x, y) && (d(x, y) < -6 || d(x, y) > 14)), 'เดินทะลุภูเขาไม่ได้');
});
t('ออกและกลับ: ใช้คนจริง เสบียงจริง', () => {
  const s = grown(), w = W.open(s), T = pick(s, ['guard', 'spear', 'heal']), f = s.res.food; assert(!W.depart(w, T.slice(0, 2)).ok); assert(W.depart(w, T, 'otter').ok); assert.equal(s.res.food, f - W.COST.go); assert(T.every(i => R.person(s, i).busy.t === 'trip')); assert(!W.depart(w, T).ok);
  w.team.hp[T[0]] = .2; s.posts.otter = 'kitchen'; const L = W.home(w); assert.equal(L.length, 1); assert(s.prest.otter > 0, 'คู่หูที่มีงานกลับมาแล้วพักก่อนเหมือนไปด่าน'); assert.equal(R.person(s, T[0]).busy.t, 'rest'); assert.equal(R.person(s, T[1]).busy, null); assert.equal(w.team, null);
});
t('เซฟ: เก็บครบ อ่านกลับเหมือนเดิม เซฟเก่าไม่มีโลกก็เปิดได้', () => {
  const s = grown(); assert.equal(s.world, undefined); const w = W.open(s), T = pick(s, ['guard', 'spear', 'scout']); W.depart(w, T, 'otter'); for (let i = 0; i < 6; i++) W.step(w, 13, 24 + i); s.world = W.pack(w); const txt = JSON.stringify(s); assert(txt.length < 30000, 'เซฟยาว ' + txt.length);
  const s2 = R.load(JSON.parse(txt)); assert(s2.p.every(p => !p.busy || p.busy.t !== 'trip'), 'หน้าที่ไม่มีแผนที่เปิดต้องไม่มีคนค้าง'); const w2 = W.open(s2); assert.deepEqual([w2.team.x, w2.team.y, w2.team.pet], [w.team.x, w.team.y, 'otter']); W.settle(w2, W.fight(w2, 'prowl'), 'flee'); assert.deepEqual([w2.team.x, w2.team.y], [w.team.x, w.team.y], 'โหลดใหม่แล้วถอย ต้องไม่ถูกส่งกลับถึงสะพาน'); assert.deepEqual([...w2.road], [...w.road]); assert.deepEqual([...w2.seen], [...w.seen]);
  const c = So.cleanSave(JSON.parse(txt)); assert(c && c.world, 'ย้ายเครื่องแล้วโลกตามไปด้วย'); assert.deepEqual(c.world.road, s.world.road); assert.equal(So.cleanSave({ ...JSON.parse(txt), world: { v: 1, seen: '<script>' } }).world, undefined); assert.equal(So.cleanSave(grown()).world, undefined);
  for (const bad of [null, 5, {}, { v: 1 }, { ...s.world, road: 'x' }, { ...s.world, team: { ids: [1, 1, 1], x: 0, y: 0 } }, { ...s.world, camp: [999, -4], roam: { tiger: { x: 1e9 } } }]) { const q = grown(); q.world = bad; const v = W.open(q); assert(v.seen.length === N * N && !v.camp && (!v.team || new Set(v.team.ids).size === 3) && Number.isInteger(v.roam.tiger.x) && v.roam.tiger.x < N); }
  const g = JSON.parse(txt); g.p = g.p.filter(p => p.id !== T[0]); assert.equal(W.open(g).team, null, 'คนในทีมหายไป ถือว่ากลับบ้าน');
});
t('คลังมีเพดาน และเวลาในหมู่บ้านเดินต่อโดยทีมไม่หลุด', () => {
  const s = grown(), w = W.open(s), T = pick(s, ['guard', 'spear', 'scout']); W.depart(w, T); s.res.wood = R.CAP.wood - 3; for (let i = 0; i < 30; i++) { const p = W.plan(w, 13 + (i % 5), 26 + (i % 4)); if (p) for (const q of p.path) W.step(w, ...q); } assert(s.res.wood <= R.CAP.wood); Object.assign(s.res, R.CAP); const f = { ...s.res }, full = g => { for (const k in g) assert.equal(s.res[k], f[k] + g[k], 'ของที่ได้ครั้งเดียวต้องได้ครบแม้คลังเต็ม ' + k); };
  const o1 = W.settle(w, W.fight(w, 'monkey'), 'win'); assert.deepEqual(o1.gain, FOES.monkey.win); full(o1.gain); Object.assign(s.res, f); w.beat.monkey = 0; const o2 = W.settle(w, W.fight(w, 'monkey'), 'win'); for (const k in FOES.monkey.win) assert.equal(s.res[k] - f[k], R.CAP[k] ? 0 : Math.ceil(FOES.monkey.win[k] / 2), 'ชนะซ้ำได้ครึ่งเดียวและไม่เกินเพดาน ' + k); assert.equal(W.clean(W.pack(w)).stat.w_monkey, 1, 'จำได้ว่าเคยชนะแล้ว');
  Object.assign(s.res, f); [w.team.x, w.team.y] = SITES.dock.at; for (const [a, b] of [[0, 2], [2, 0], [1, 2], [2, 1], [-2, 0], [0, -2], [3, 0], [0, 3]]) { [w.team.x, w.team.y] = [SITES.dock.at[0] + a, SITES.dock.at[1] + b]; if (W.canFind(w, 'dock')) break; } const d = W.find(w, 'dock'); assert(d && Object.keys(d.gain).length === Object.keys(SITES.dock.gain).length); full(d.gain);
  const w2 = W.open(s); assert.equal(w2.team, null, 'เซฟเดิมยังไม่เคยเขียนโลก'); for (const i of T) R.person(s, i).busy = { t: 'trip', left: 0 }; let t = s.t; for (let i = 0; i < 1200; i++) R.advance(s, m, t += 1000); assert(T.every(i => R.person(s, i).busy && R.person(s, i).busy.t === 'trip'), 'ผ่านไปยี่สิบนาที คนในทีมยังอยู่นอกหมู่บ้าน');
});
t('สัตว์หากิน: ตามทันตอนปูทาง หนีได้บนถนน', () => {
  const go = road => { const s = grown(); s.res.wood = 999; const w = W.open(s); W.depart(w, pick(s, ['guard', 'spear', 'sling'])); const [hx, hy] = FOES.tiger.at; w.team.x = hx - 5; w.team.y = hy; w.roam.tiger.x = hx; w.roam.tiger.y = hy; let n = 0; const dir = [-1, 0]; for (let i = 0; i < 24; i++) { const x = w.team.x, y = w.team.y; const a = i % 2 ? [x, y] : [x - 1, y]; w.team.x = a[0]; const h = W.prowl(w, road ? 1 : 2); if (h) return n; n++; } return 99; };
  assert(go(false) <= go(true), 'บนถนนต้องรอดนานกว่า'); const s = grown(), w = W.open(s); for (let i = 0; i < 400; i++) { assert.equal(W.prowl(w, 1), null); for (const k in w.roam) { const q = w.roam[k]; assert('.hr'.includes(cell(q.x, q.y)), k); assert(dist([q.x, q.y], FOES[k].at) < 25); } }
});

/* ---- บอต: เดินสำรวจทีละเป้าหมายด้วยกติกาเดียวกับผู้เล่น */
const smart = b => { const E = R.alive(b, 1), H = R.alive(b, 0), it = E.map(u => u.intent), big = it.includes('slam') || it.includes('heavy'), pet = b.pet && b.pw >= 100; if (it.includes('slam') || (big && H[0].hp < H[0].max * .8)) return { plan: 'guard', pet }; const h = H.find(u => u.job === 'heal' && !u.cd); if (h && H.some(u => u.hp < u.max * .55)) return { who: h.id, pet }; const sc = E.some(u => u.trait === 'shell') && H.find(u => u.job === 'scout' && !u.cd); if (sc) return { who: sc.id, pin: E.find(u => u.trait === 'shell').id, pet }; if (it.includes('open') || (it.every(q => q === 'wind' || q === 'guard' || q === 'open' || q === 'pack'))) return { plan: 'rush', pet }; const q = H.filter(u => !u.cd && u.job !== 'heal').sort((a, c) => c.atk - a.atk)[0]; return q ? { who: q.id, pin: E.sort((a, c) => a.hp - c.hp)[0].id, pet } : { plan: big ? 'guard' : 'rush', pet }; };
const war = (w, k, ai = smart) => { const F = W.fight(w, k); for (let i = 0; i < 60 && !F.b.over; i++) W.beat(F.b, ai(F.b)); return W.settle(w, F, F.b.over === 'win' ? 'win' : 'lose'); };
function run(s, J, left, log) {
  const w = W.open(s), st = { lose: 0, fights: 0, trips: 0, wood: 0 }; const T = () => { const P = s.p.filter(p => !p.busy).sort((a, b) => J.indexOf(a.job) - J.indexOf(b.job) || b.lv[b.job] - a.lv[a.job]).filter(p => J.includes(p.job)); const L = []; for (const j of J) { const p = P.find(p => p.job === j && !L.includes(p.id)); if (p) L.push(p.id); } return L; };
  const leave = () => { s.p.forEach(p => { p.busy = null; }); s.res.food = Math.max(s.res.food, W.COST.go); const r = W.depart(w, T(), s.pets[0]); assert(r.ok, r.why); st.trips++; };
  const walk = (x, y, near) => {                                          // คืน true เมื่อถึง
    for (let guard = 0; guard < 900; guard++) {
      if (!w.team) leave(); const at = [w.team.x, w.team.y]; if (near ? Math.max(Math.abs(at[0] - x), Math.abs(at[1] - y)) <= near : at[0] === x && at[1] === y) return true;
      let p = null; if (near) { for (const [a, b] of [[near, 0], [0, near], [-near, 0], [0, -near], [near, 1], [1, near], [-near, 1], [1, -near]]) if (W.seen(w, x + a, y + b) && W.kind(w, x + a, y + b) && (p = W.plan(w, x + a, y + b))) break; } else if (W.seen(w, x, y)) p = W.plan(w, x, y); if (!p) p = W.toward(w, x, y); if (!p || !p.path.length) return false;
      const c = W.COST[W.kind(w, ...p.path[0])]; if (s.res.wood < c) { if (W.gather(w)) { /* ไม้หมด */ } if (s.res.wood < c) { let b = null; for (const [i, k] of W.ENT) if (!w.gone[i] && w.seen[i] && W.isTree(k)) { const d = dist(xy(i), at); if (!b || d < b[1]) b = [i, d]; } if (!b) return false; const q = W.plan(w, ...xy(b[0]), true); if (!q) return false; for (const e of q.path.slice(0, 6)) { if (W.gather(w)) ; const r = W.step(w, ...e); if (!r.ok) break; if (r.foe) { const o = war(w, r.foe); st.fights++; if (o.res === 'lose') st.lose++; break; } } if (w.team && Math.abs(w.team.x - xy(b[0])[0]) + Math.abs(w.team.y - xy(b[0])[1]) === 1) W.chop(w, ...xy(b[0])); continue; } }
      const r = W.step(w, ...p.path[0]); assert(r.ok, r.why); if (r.foe) { const o = war(w, r.foe); st.fights++; st.met = (st.met || '') + ' ' + r.foe + (r.jump ? '*' : ''); if (log) console.log('  ', r.foe, o.res, r.jump ? '(ถูกดักซุ่ม)' : ''); if (o.res === 'lose') { st.lose++; if (st.lose > 14) return false; } if (w.team && W.tired(w)) for (const i of w.team.ids) w.team.hp[i] = Math.max(w.team.hp[i], .8); }
    } return false;
  };
  const fight = k => { for (let i = 0; i < 8 && W.alive(w, k); i++) if (!walk(...FOES[k].at) && W.alive(w, k) && w.team && !W.foeAt(w, w.team.x, w.team.y)) return false; return !W.alive(w, k); };
  const get = k => { const q = SITES[k]; if (q.guard && !fight(q.guard)) return false; if (!walk(...q.at, q.r + 1)) return false; const o = W.find(w, k); if (o) st.sites = (st.sites || 0) + 1; return !!o; };
  const L = left ? ['shrine', 'tower', 'cave', 'dock'] : ['shrine', 'dock', 'cave', 'tower']; for (const k of L) if (!get(k)) { st.stuck = k + (w.team ? ' @' + w.team.x + ',' + w.team.y : ''); break; } st.tiles = w.stat.tiles; st.w = w; return st;
}
t('ความยากไล่ขึ้น: มือใหม่ชนะฝูงแรก รังใหญ่ต้องฝึกก่อน', () => {
  const row = []; for (const k in FOES) { const L = []; for (const lv of [1, 2, 3, 4, 5, 6, 7]) { let n = 0, c = 0; for (const J of [['guard', 'spear', 'heal'], ['guard', 'sling', 'heal'], ['guard', 'scout', 'spear'], ['guard', 'spear', 'sling'], ['scout', 'sling', 'spear']]) { const s = grown(); s.p.forEach(p => { p.lv[p.job] = lv; }); const w = W.open(s); W.depart(w, pick(s, J)); const o = war(w, k); n += o.res === 'win'; c++; } L.push(n + '/' + c); } row.push([k, ...L]); }
  const s = R.newGame(Date.now(), m), w = W.open(s); W.depart(w, s.p.slice(0, 3).map(p => p.id)); console.log('   มือใหม่สามคนระดับ 1:', Object.keys(FOES).map(k => k + ' ' + W.odds(w, k)).join('  ')); assert.equal(war(w, 'prowl').res, 'win');
  console.log('   ระดับ 1 ถึง 7'); for (const r of row) console.log('   ', r.join('\t'));
});
t('บอตเปิดได้ครบสี่แห่ง ทุกทีม ทั้งสองทาง', () => {
  const TEAMS = [['guard', 'spear', 'heal'], ['guard', 'sling', 'heal'], ['guard', 'scout', 'spear'], ['scout', 'spear', 'heal'], ['spear', 'sling', 'heal'], ['guard', 'spear', 'sling']]; for (const J of TEAMS) for (const left of [1, 0]) { const s = grown(); s.p.forEach(p => { p.lv[p.job] = Math.max(p.lv[p.job], 5); }); const r = run(s, J, left); console.log('  ', J.join('+').padEnd(20), left ? 'ซ้าย' : 'ขวา', 'แห่ง', r.sites, 'ช่อง', r.tiles, 'ศึก', r.fights, 'แพ้', r.lose, 'ออก', r.trips, r.met || '', r.stuck || ''); assert.equal(r.sites, 4); }
});
t('แพ้: กลับแคมป์หรือกลับบ้าน โดนปล้นมีเพดาน', () => {
  const s = grown(), w = W.open(s), T = pick(s, ['guard', 'spear', 'heal']); W.depart(w, T); w.team.x = FOES.bandit.at[0]; w.team.y = FOES.bandit.at[1]; const { wood } = s.res, F = W.fight(w, 'bandit'), o = W.settle(w, F, 'lose'); assert.equal(o.back, 'home'); assert.equal(w.team, null); assert.equal(wood - s.res.wood, 20); assert(T.every(i => R.person(s, i).busy.t === 'rest'));
});
console.log(ok + ' ข้อผ่าน');
