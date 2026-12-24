// บอทเล่นตามเควสตั้งแต่ต้นจนจบเดโม วัดเวลาแต่ละช่วง และจับทางตัน   node tests/play.js [help=1|0]
global.window = {}; require('../assets/map.js');
const R = require('../js/rules.js'), m = R.mapInfo(window.MAPDATA), HELP = process.argv[2] !== 'help=0';
let now = 1e12; const s = R.newGame(now, m), T0 = now, log = [];
const spot = type => { let best = null; for (let y = 1; y < 21; y++) for (let x = 2; x < 22; x++) { const c = R.canPlace(s, m, type, x, y); if (!c.ok) continue; const b = R.bonus(s, m, type, x, y), v = (type === 'tower' ? (b.high ? 9 : 0) : type === 'garden' ? b.list[0][1] * 9 : b.sum * 10) - Math.hypot(x - 11, y - 11) * .01; if (!best || v > best.v) best = { x, y, v, b }; } return best; };
const free = () => s.p.filter(p => !p.busy);
const tryBuild = t => { const q = spot(t); return R.build(s, m, t, q.x, q.y); };
function best3() { const W = { guard: 5, spear: 4, sling: 4, heal: 3, scout: 1 }, L = free().sort((a, b) => W[b.job] - W[a.job] || (b.lv[b.job]) - (a.lv[a.job])), out = [], seen = {}; for (const p of L) if (out.length < 3 && (!seen[p.job] || p.job === 'scout')) { out.push(p); seen[p.job] = 1; } for (const p of L) if (out.length < 3 && !out.includes(p)) out.push(p); return out.sort((a, b) => (b.job === 'guard') - (a.job === 'guard')).map(p => p.id); }
let fights = 0, lost = 0;
/** จัดทีมแบบคนที่อ่านแผงด่าน: มีเกล็ดแข็งพานักสำรวจ มีตัวปัดอาวุธไกลพาพรานสลิง ที่เหลือคนเก่งสุด ผู้พิทักษ์ยืนหน้า */
function readTeam(st, n = 0) {                                          // n = แพ้มากี่ครั้งแล้ว: เปลี่ยนคนที่สาม
  const tr = new Set(R.fights(st).flat().map(k => R.FOES[k].trait)); if (st.mod && st.mod.trait) tr.add(st.mod.trait); const need = [...(tr.has('shell') ? ['scout'] : []), ...(tr.has('dodge') ? ['sling'] : [])];
  const L = free().sort((a, b) => b.lv[b.job] - a.lv[a.job]), out = [], take = j => { const p = L.find(p => p.job === j && !out.includes(p)); if (p) out.push(p); return p; };
  for (const j of need) if (!take(j)) return best3(); for (const j of tr.has('shell') ? n % 2 ? ['guard', 'spear'] : ['spear', 'guard', 'spear'] : tr.has('dodge') ? ['guard', 'sling', 'guard'] : n % 2 ? ['guard', 'spear', 'heal'] : ['guard', 'spear', 'spear', 'heal']) if (out.length < 3) take(j);
  while (out.length < 3 && L.some(p => !out.includes(p))) out.push(L.find(p => !out.includes(p))); const O = ['guard', 'scout', 'spear', 'sling', 'heal']; return out.sort((a, b) => O.indexOf(a.job) - O.indexOf(b.job)).map(p => p.id);
}
const used3 = new Set(), lose = {}, DISHES = { heron: ['treat', 'custard'], pango: ['curry', 'treat'], shroom: ['custard', 'soup'], crab: ['curry', 'clam'], bat: ['custard', 'curry'], golem: ['curry', 'clam'] };
/** จานที่แก้ทางด่านนี้ ถ้ายังไม่มีก็ทำ */
const dishFor = st => { const f = st.foes ? st.foes[st.foes.length - 1] : 'crab', L = [...DISHES[f] || [], 'clam', 'curry', 'soup', 'custard', 'treat']; return L.find(d => s.res[d] > 0 || (R.cook(s, d).ok && s.res[d] > 0)) || null; };
function fight(st, foes, dish, bags) { const key = st.id + '.' + st.rank, ids = st.rank ? readTeam(st, lose[key]) : best3(); if (ids.length < 3 || R.team(s, ids).some(p => p.busy)) return false; if (!R.depart(s, st, ids, { dish }).ok) return false; ids.forEach(i => used3.add(i)); const k0 = st.rank || dish ? ` ${dish ? R.RES[dish] : ''}` : ''; let used = false; let hp = {}, win = true, beat = 0, got = [], rounds = 0, extra = {}, ko = [];
  const nodes = st.route ? R.routeOf(st) : [{ t: 'fight', foes: foes || st.foes }];
  for (const n of nodes) { if (n.t !== 'fight') { const o = n.t === 'camp' ? (s.res.meal ? n.opts[0] : n.opts[1]) : (n.opts.find(o => o.pet && s.pet === o.pet) || n.opts[1]); if (o.cost) R.pay(s, o.cost); if (o.gain) for (const k in o.gain) extra[k] = (extra[k] || 0) + o.gain[k]; for (const i of ids) hp[i] = Math.max(.05, Math.min(1, (hp[i] ?? 1) - (o.hurt || 0) + (o.heal || 0))); continue; }
    const live = ids.filter(i => !ko.includes(i)), b = R.newBattle(s, R.team(s, live), n.foes, { pet: s.pet, hp, dish, used, mul: st.mul, hit: st.hit, mod: st.mod, bags }); while (!b.over) R.round(b, R.auto(b)); now += b.r * 7000; rounds += b.r - 1; if (bags) { const L = b.u.filter(u => u.side && u.hp <= 0 && !u.gone); beat = L.length; got = L.flatMap(u => u.bag || []); b.over = beat ? 'win' : 'lose'; } if (dish === 'custard' && !b.save) used = true; b.u.filter(u => !u.side).forEach(u => { hp[u.pid] = u.hp / u.max; if (!u.hp) ko.push(u.pid); }); if (b.over !== 'win') { win = false; break; } }
  fights++; if (!win) { lost++; lose[key] = (lose[key] || 0) + 1; } const r = R.finish(s, st, ids, { win, ko, rounds, beat, bags: got }, win ? extra : {}); log.push(`      ${((now - T0) / 6e4).toFixed(1)} น. ${st.name}${k0} -> ${win ? 'ชนะ' : 'แพ้'} [${R.team(s, ids).map(p => p.job + p.lv[p.job])}] ${r.lvup}`); return win; }
/** คืนเฝ้ายาม: ส่งคนแก้ทางไปก่อน ที่เหลือแบ่งผู้พิทักษ์กับตัวตีให้สองทางใกล้กัน  แพ้แล้วสลับคนและตั้งของช่วยเฝ้า */
let nLost = 0;
function night() {
  const st = R.nightStage(s), L = free().sort((a, b) => b.lv[b.job] - a.lv[a.job]); if (L.length < 6 || s.res.food < st.food) return false;
  if (nLost) st.roads.forEach((rd, i) => { for (const [k, w] of Object.entries(R.WARD)) for (let y = 1; y < 21 && rd.wards[k] < w.n; y++) for (let x = 2; x < 22 && rd.wards[k] < w.n; x++) if (k !== 'tower' && R.reach({ type: k, x, y }, rd.at) <= w.r && R.canPlace(s, m, k, x, y).ok && R.build(s, m, k, x, y).ok) rd.wards[k]++; });
  const T = [[], []], put = (i, j) => { const p = L.find(p => (!j || p.job === j) && !T.flat().includes(p)); if (p && T[i].length < 3) T[i].push(p); }, tr = st.roads.map(r => r.foes.map(f => R.FOES[f].trait).concat(r.mod && r.mod.trait));
  [0, 1].forEach(i => { if (tr[i].includes('shell')) put(i, 'scout'); if (tr[i].includes('dodge')) put(i, 'sling'); }); const o = nLost % 2 ? [1, 0] : [0, 1]; for (const j of ['guard', 'spear', nLost % 3 === 2 ? 'sling' : 'heal', 0, 0, 0]) for (const i of o) put(i, j);
  const O = ['guard', 'scout', 'spear', 'sling', 'heal'], pets = [s.pets[nLost % s.pets.length], s.pets[(nLost + 1) % s.pets.length]]; T.forEach(t => t.sort((a, b) => O.indexOf(a.job) - O.indexOf(b.job))); const W = T.map((t, i) => ({ ids: t.map(p => p.id), pet: i && pets[1] === pets[0] ? null : pets[i], dish: null })), stN = R.nightStage(s); const go = R.watch(s, stN, W); A(go.ok, go.why); check();
  const ko = [], bs = stN.roads.map((rd, i) => { const b = R.newBattle(s, R.team(s, W[i].ids), rd.foes, { pet: W[i].pet, mul: rd.mul, hit: rd.hit, mod: rd.mod, has: rd.has }); while (!b.over) R.round(b, R.auto(b)); return b; }), held = bs.map(b => b.over === 'win'); let rounds = bs[0].r + bs[1].r, saved = false; for (const b of bs) for (const u of b.u) if (!u.side && !u.hp) ko.push(u.pid);
  if (held[0] !== held[1]) { const w = held[0] ? 0 : 1, rd = stN.roads[1 - w], hp = {}; for (const u of bs[w].u) if (!u.side && u.hp) hp[u.pid] = Math.min(1, u.hp / u.max + R.NIGHT.rest); const up = W[w].ids.filter(i => hp[i]), left = bs[1 - w].u.filter(u => u.side && u.hp > 0); if (up.length) { const b = R.newBattle(s, R.team(s, up), left.map(u => u.key), { pet: W[w].pet, mul: rd.mul, hit: rd.hit, mod: rd.mod, hp, left: left.map(u => ({ hp: u.hp / u.max, trait: u.trait })) }); while (!b.over) R.round(b, R.auto(b)); saved = b.over === 'win'; rounds += b.r; for (const u of b.u) if (!u.side && !u.hp && !ko.includes(u.pid)) ko.push(u.pid); } }
  now += rounds * 7000 + 9000; W.flatMap(w => w.ids).forEach(i => used3.add(i)); const r = R.dawn(s, stN, { held, saved, ko, rounds }); fights++; if (!r.win) { lost++; nLost++; } log.push(`      ${((now - T0) / 6e4).toFixed(1)} น. ${stN.name} -> ${r.both ? 'ยันได้สองทาง' : r.win ? 'รักษาศูนย์เผ่าได้' : 'ถอยไปหลบ'} [${T.map(t => t.map(p => p.job + p.lv[p.job]).join(' ')).join(' | ')}] ของช่วยเฝ้า ${stN.roads.map(r => Object.values(r.has).filter(Boolean).length)}`); return r.win;
}
const want = ['guard', 'spear', 'heal', 'sling'], tries = {};
let step = 0;
const C = require('../js/social.js'), A = require('assert'); let same = 0;
const check = () => { const q = JSON.parse(JSON.stringify(s)); A.deepStrictEqual(C.cleanSave(q), q, 'เซฟเปลี่ยนไปหลังผ่านตัวตรวจ'); same++; };
while (s.quest < R.QUEST.length && now - T0 < 90 * 6e4) {
  check();
  now += 2000; R.advance(s, m, now); R.sync(s, m);
  for (const b of s.b) { if (b.ready) R.collect(s, m, b.id); if (HELP && step % 2) R.help(s, b.id); }
  // สวน: ผักใบไว้กินก่อน พอมีครัวแล้วปลูกเครื่องปรุงตามจานที่จะพกไปรบ  ช่วงเป้าหมายไล่โจรปล่อยผักสุกล่อไว้
  for (const b of s.b) if (b.beds && b.st === 'ok') { if (R.ripe(b).length && s.quest !== 19) R.collect(s, m, b.id); if (R.thirsty(s, m, b)) R.water(s, m, b.id); for (const q of b.beds) if (!q.k) { const k = s.quest === 19 || s.quest < 12 || s.res.food < 50 ? 'veg' : s.res.herb < 4 ? 'lemon' : s.res.spice < 3 ? 'chili' : s.res.food < 150 ? 'rice' : 'gold'; R.plant(s, b.id, k); } }
  if (s.sneak && step % 3 === 0) { const r = R.shoo(s); if (r.ok) log.push(`      ${((now - T0) / 6e4).toFixed(1)} น. ไล่โจรทัน`); } if (s.thief && step % 5 === 0 && s.quest > 3) { const st = R.denStage(s); fight(st, null, null, st.bags); }
  if (step % 6 === 0) for (const d of [...s.drift]) R.pickDrift(s, d.id);
  for (const b of s.b) if (R.BUILD[b.type].make && b.st === 'ok' && !R.worker(s, b)) { const p = free().find(p => !p.work); if (p) R.assign(s, m, p.id, b.id); }
  const k = s.quest, q = R.QUEST[k];
  if (process.env.SAVE_AT === String(k)) { require('fs').writeFileSync(process.env.SAVE_TO, JSON.stringify(s)); process.exit(0); }       // เซฟตั้งต้นให้ browser-play.js ส่วนครัว
  if (q.ok(s)) { log.push(`${((now - T0) / 6e4).toFixed(1).padStart(5)} นาที  ${k + 1}. ${q.text}   ${JSON.stringify(s.res)} คน ${s.p.length}/${R.cap(s)}`); R.claim(s); step++; continue; }
  if (R.count(s, 'training', true) && s.res.food >= 45) { const nx = want.find(j => !s.p.some(p => p.job === j || (p.busy && p.busy.job === j))) || (k > 19 ? ['spear', 'guard'].find(j => s.p.filter(p => p.job === j || (p.busy && p.busy.job === j)).length < 2) : null); const p = nx && free().find(p => p.job === 'scout' && !p.work); if (p) R.train(s, p.id, nx); }
  const b = { 1: 'training', 4: 'lumber', 5: 'house', 6: 'quarry', 8: 'garden', 12: 'pavilion', 13: 'tower' }[k]; if (b && R.count(s, b) < (b === 'house' ? 2 : 1)) tryBuild(b);
  if (k >= 7 && !R.count(s, 'kitchen')) tryBuild('kitchen'); if (k >= 10 && R.count(s, 'house') < 3 && s.res.wood > 95) tryBuild('house');
  if (k === 12 && R.count(s, 'pavilion', true)) R.pickPet(s, 'deer');
  if (R.count(s, 'kitchen', true) && s.res.food > 70 && s.res.meal < 1) R.cook(s);
  if (k === 2 && step % 5 === 0) fight(R.STAGES[0]);
  if (k === 7 && step % 5 === 0 && s.p.filter(p => p.job !== 'scout' && !p.busy).length >= 1) fight(R.STAGES[1]);
  if (k === 11 && step % 5 === 0 && s.p.filter(p => p.job !== 'scout' && !p.busy).length >= 3) { const w = R.team(s, best3()); if (Math.min(...w.map(p => p.lv[p.job])) < 2) fight(R.STAGES[1]); else fight(R.STAGES[2]); }
  if (k === 14 && step % 5 === 0 && s.p.filter(p => p.job !== 'scout' && !p.busy).length >= 3 && s.res.meal) fight(R.STAGES[3]);
  if (s.raid && k !== 2 && step % 7 === 0 && s.p.filter(p => p.job !== 'scout' && !p.busy).length >= 1) fight(R.raidStage(s));
  if (k === 15) R.upgrade(s, s.b[0].id);
  // บทครัว: คู่หูเข้าครัว เล้าเป็ด ทำอาหาร แล้วไปด่านเข้ม
  if (k >= 16) {
    if (s.eggs) { const p = Object.keys(R.PETS).find(p => !s.pets.includes(p)); if (p) R.pickPet(s, p); }
    s.pets.forEach((p, i) => { const j = i < R.slots(s) ? 'kitchen' : 'work'; if (s.posts[p] !== j) R.post(s, p, j); });
    if (k >= 17 && !R.count(s, 'coop')) tryBuild('coop');
    const war = ['clam', 'curry', 'soup', 'custard', 'treat'], dish = war.find(d => s.res[d] > 0); if (!dish && k >= 18) { const d = war.find(d => R.cook(s, d).ok); if (d) log.push(`      ${((now - T0) / 6e4).toFixed(1)} น. ทำ${R.RES[d]}`); }
    if (k === 22) R.upgrade(s, s.b.find(b => b.type === 'kitchen').id); if ((k === 20 || k === 24) && step % 5 === 0) night();
    const lv = Math.min(...R.team(s, best3()).map(p => p.lv[p.job]));
    if (step % 5 === 0 && dish) { if (k === 21) fight(R.stageAt(R.STAGES[0], 1), null, dish); else if (k === 22 && s.res.core < 1) fight(R.STAGES[3], null, dish); else if (k === 23) { const st = lv < 5 ? R.stageAt(R.STAGES[0], 1) : R.stageAt(R.STAGES[3], 1); fight(st, null, dishFor(st)); }
       else if (k > 24) { const r = k - 24, goal = R.STAGES.filter(q => (s.rank[q.id] || 0) < r).sort((a, b) => (tries[a.id + '.' + r] || 0) - (tries[b.id + '.' + r] || 0) || a.id - b.id)[0], id = goal.id + '.' + r, t = tries[id] || 0;
         if (t % 3 === 2) { tries[id]++; fight(R.stageAt(R.STAGES[2], (s.rank[3] || 0)), null, dish); } else if (R.rankOpen(s, goal, r)) { const st = R.stageAt(goal, r); if (!fight(st, null, dishFor(st))) tries[id] = t + 1; } } }
  }
  step++;
}
console.log(log.join('\n')); console.log(s.quest === R.QUEST.length ? 'จบทุกเป้าหมายที่' : 'ตันที่เป้าหมาย ' + (s.quest + 1), ((now - T0) / 6e4).toFixed(1), 'นาที  ต่อสู้', fights, 'แพ้', lost, ' คนที่เคยออกรบ', used3.size, 'จาก', s.p.length);
check(); console.log('เซฟผ่านตัวตรวจโดยไม่เปลี่ยน', same, 'ครั้ง');
// --after: เล่นต่อหลังจบเป้าหมาย สร้างและอัปทุกอย่างที่มีผลต่อการเล่น ดูว่าของให้ทำหมดเมื่อไร
if (process.argv.includes('--after')) {
  const t1 = now, say = t => console.log('  หลังจบ', ((now - t1) / 6e4).toFixed(1), 'นาที', t); let full = false;
  while (!full && now - t1 < 60 * 6e4) {
    now += 5000; R.advance(s, m, now); R.sync(s, m); s.raid = null;
    for (const b of s.b) { if (b.ready) R.collect(s, m, b.id); if (R.BUILD[b.type].make && b.st === 'ok' && !R.worker(s, b)) { const p = free().find(p => !p.work); if (p) R.assign(s, m, p.id, b.id); } if (R.BUILD[b.type].up && b.lv < 2 && R.upgrade(s, b.id).ok) say('อัป' + R.BUILD[b.type].name); }
    for (const k in R.BUILD) { const d = R.BUILD[k]; if (d.decor != null || d.fixed || R.count(s, k) >= d.max) continue; const q = spot(k); if (q && R.build(s, m, k, q.x, q.y).ok) say('สร้าง' + d.name); }
    if (['food', 'wood', 'stone'].every(k => s.res[k] >= R.CAP[k])) { full = true; say('คลังเต็มทั้งสามอย่าง ไม่มีอะไรให้ใช้แล้วนอกจากของแต่ง'); }
  }
}
process.exit(s.quest === R.QUEST.length ? 0 : 1);
