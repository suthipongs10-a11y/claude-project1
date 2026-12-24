/* กติกาครัว งานของคู่หู และด่านเข้ม   node tests/rules.js */
global.window = {}; require('../assets/map.js');
const A = require('assert'), R = require('../js/rules.js'), C = require('../js/social.js'), m = R.mapInfo(window.MAPDATA); let n = 0;
const T = (t, f) => { f(); n++; console.log('ผ่าน ', t); };
const S = R.S, now0 = 1e12;
/** หมู่บ้านที่มีครัว ศาลา และคู่หูครบ */
function base(pets = ['otter', 'deer', 'squirrel']) {
  const s = R.newGame(now0, m); s.res = { ...s.res, food: 200, wood: 190, stone: 150, coin: 200, core: 5 }; s.done = { 1: 1, 2: 1, 3: 1, 4: 1 }; s.pets = [...pets]; s.pet = pets[0] || null; s.raidIn = 8e7; s.drift = []; s.driftIn = 8e7; s.recruit = 8e7;
  for (const t of ['kitchen', 'coop']) { let ok = false; for (let y = 1; y < 21 && !ok; y++) for (let x = 2; x < 22 && !ok; x++) ok = R.build(s, m, t, x, y).ok; A(ok, t); s.b.at(-1).st = 'ok'; s.b.at(-1).left = 0; }
  s.p[0].work = 0; return s;
}
const run = (s, sec) => R.advance(s, m, s.t + sec * S), kit = s => s.b.find(b => b.type === 'kitchen'), save = s => A.deepStrictEqual(C.cleanSave(JSON.parse(JSON.stringify(s))), JSON.parse(JSON.stringify(s)));
const hero = (id, job, lv = 5) => ({ id, name: job, look: 0, job, lv: { [job]: lv } }), trio = lv => [hero(1, 'guard', lv), hero(2, 'spear', lv), hero(3, 'heal', lv)];

T('ครัว: จ่ายของ ใช้เวลา ได้จานที่สั่ง ระดับ 2 ได้สองจาน', () => {
  const s = base(); A(!R.cook(s, 'soup').ok); A(/สมุนไพร 2/.test(R.cook(s, 'soup').why)); s.res.herb = 4; A(R.cook(s, 'soup').ok); A.strictEqual(s.res.herb, 2); A(!R.cook(s).ok, 'ทำทีละอย่าง'); run(s, 39); A.strictEqual(s.res.soup, 0); save(s); run(s, 2); A.strictEqual(s.res.soup, 1); A.strictEqual(s.cooked, 1);
  A(R.upgrade(s, kit(s).id).ok); A(R.cook(s, 'soup').ok); run(s, 41); A.strictEqual(s.res.soup, 3); A(R.cook(s).ok); run(s, 31); A.strictEqual(s.res.meal, 2); A.strictEqual(s.cooked, 2, 'ชุดอาหารไม่นับเป็นจานออกรบ'); save(s);
});
T('คู่หูในครัว: หาวัตถุดิบคนละอย่าง นาทีละชิ้น หยุดเมื่อเต็ม 9', () => {
  const s = base(); for (const [k, f] of [['otter', 'shell'], ['deer', 'herb'], ['squirrel', 'spice']]) { A(R.post(s, k, 'kitchen').ok); const v = s.res[f]; run(s, 61); A.strictEqual(s.res[f], v + 1, k); }
  A.strictEqual(Object.values(s.posts).filter(j => j === 'kitchen').length, 1, 'ครัวระดับ 1 รับตัวเดียว'); A.strictEqual(s.posts.squirrel, 'kitchen'); run(s, 3600 * 3); A.strictEqual(s.res.spice, 9); s.res.spice = 5; run(s, 1); A.strictEqual(s.res.spice, 6, 'รอไว้แล้ว มีที่ว่างก็ได้ทันที'); run(s, 30); A.strictEqual(s.res.spice, 6); save(s);
  R.upgrade(s, kit(s).id); A.strictEqual(R.post(s, 'otter', 'kitchen').out, null); A.strictEqual(R.post(s, 'deer', 'kitchen').out, 'otter', 'เต็มสองตัวแล้วแทนตัวแรก'); A(R.post(s, 'deer', 'kitchen').ok); A.strictEqual(s.posts.deer, undefined, 'กดซ้ำคือให้พัก');
});
T('คู่หูช่วยหมู่บ้าน: นากเก็บของลอยน้ำ กวางเร่งการพัก กระรอกเก็บผลผลิต ไม่เกินคลัง', () => {
  const s = base(); s.nid = 1000; R.post(s, 'otter', 'work'); s.drift = [{ id: 900, x: 5.6, y: 14.6, k: 'wood', n: 5 }]; s.res.wood = 198; run(s, 9); A.strictEqual(s.res.wood, 200); A.strictEqual(s.drift.length, 0); s.drift = [{ id: 901, x: 5.6, y: 14.6, k: 'wood', n: 5 }]; run(s, 60); A.strictEqual(s.drift.length, 1, 'คลังเต็มแล้วไม่เก็บทิ้ง');
  R.post(s, 'deer', 'work'); s.p[0].busy = { t: 'rest', left: 40 * S, total: 40 * S }; run(s, 21); A.strictEqual(s.p[0].busy, null);
  R.post(s, 'squirrel', 'work'); const d = s.b.find(b => b.type === 'dock'); s.res.food = 100; d.ready = 20; run(s, 21); A(s.res.food >= 120); A.strictEqual(d.ready, 0); s.res.food = 250; d.ready = 20; run(s, 60); A.strictEqual(s.res.food, 250); save(s);
  s.driftIn = 0; run(s, 12 * 3600); A(s.res.wood <= 200 && s.res.stone <= 150 && s.res.food <= 250, 'ออฟไลน์ 12 ชั่วโมงไม่ล้นคลัง'); save(s);
});
T('ไปกับทีม: หยุดงานระหว่างทาง กลับมาพักหนึ่งนาทีแล้วทำต่อเอง', () => {
  const s = base(), ids = s.p.slice(0, 3).map(p => p.id); R.post(s, 'deer', 'kitchen'); s.res.soup = 1; A(!R.depart(s, R.STAGES[0], ids, { pet: 'deer', dish: 'clam' }).ok); A.strictEqual(s.res.food, 200, 'ออกไม่ได้ต้องไม่เสียของ'); A(!R.depart(s, R.STAGES[0], ids, { dish: 'meal' }).ok);
  A(R.depart(s, R.STAGES[0], ids, { pet: 'deer', dish: 'soup' }).ok); A.strictEqual(s.res.soup, 0); A.strictEqual(s.pet, 'deer'); save(s); run(s, 200); A.strictEqual(s.res.herb, 0); R.finish(s, R.STAGES[0], ids, { win: true, ko: [] }); A.strictEqual(s.prest.deer, 60 * S); run(s, 60); A.strictEqual(s.res.herb, 0); run(s, 61); A.strictEqual(s.res.herb, 1);
  A(R.depart(s, R.STAGES[0], ids, { pet: null }).ok); A.strictEqual(s.trip.pet, null); R.finish(s, R.STAGES[0], ids, { win: false, ko: [] });
  s.res.curry = 1; const f = s.res.food; R.depart(s, R.STAGES[0], ids, { pet: 'otter', dish: 'curry' }); R.load(s); A.strictEqual(s.res.curry, 1, 'ปิดเกมกลางทางได้อาหารคืน'); A.strictEqual(s.res.food, f); A.strictEqual(s.trip, null);
});
T('ด่านเข้ม: เปิดทีละขั้น รางวัลครั้งแรกครั้งเดียว ไม่แจกไข่ซ้ำ', () => {
  const s = base(), ids = s.p.slice(0, 3).map(p => p.id), a = R.stageAt(R.STAGES[2], 1), b = R.stageAt(R.STAGES[2], 2), win = st => { s.res.food = 200; const d = R.depart(s, st, ids); return d.ok ? R.finish(s, st, ids, { win: true, ko: [] }) : d; };
  A(!win(b).ok || false); A.strictEqual(s.trip, undefined); const e = s.eggs, r = win(a); A(r.first); A.strictEqual(r.gain.spice, 3); A.strictEqual(r.gain.core, 1); A.strictEqual(s.eggs, e); A(!win(a).first); A(win(b).first); A.strictEqual(s.rank[3], 2); A(!win(a).first); A.strictEqual(s.rank[3], 2); save(s);
  A(!R.rankOpen(s, R.RAID, 1)); s.done = {}; A(!R.rankOpen(s, R.STAGES[0], 1));
  const x = R.newBattle(s, trio(5), ['crab']), y = R.newBattle(s, trio(5), ['crab'], { mul: a.mul, hit: a.hit }); A(y.u[3].max > x.u[3].max && y.u[3].atk > x.u[3].atk);
});
T('อาหารในสนาม: แต่ละจานทำงานตามที่เขียน', () => {
  const s0 = { b: [] }, go = (foes, o, plan = 'rush', k = 8) => { const b = R.newBattle(s0, trio(5), foes, o); const L = []; while (!b.over && b.r <= k) L.push(R.round(b, { plan })); return { b, L, f: L.flat() }; }, hit = (q, sk) => q.f.filter(x => x.sk === sk && x.id[0] === 'e');
  A(go(['shroom'], {}, 'guard', 1).f.some(q => q.t === 'psn')); const p = go(['shroom', 'toad'], { dish: 'soup', hit: 3 }, 'rush', 3); A(!p.f.some(q => q.t === 'psn')); A(p.f.some(q => q.t === 'soup')); A(p.b.u.every(u => u.hp <= u.max));
  const slam = d => hit(go(['crab'], { dish: d }, 'guard', 3), 'slam')[0]; A(slam('clam').soft); A(slam('clam').tg[0].d < slam(null).tg[0].d * .65);
  const open = d => go(['crab'], { dish: d }, 'guard', 4).L[3].filter(q => q.id === 'h2')[0].tg[0].d; A(open('curry') > open(null) * 1.15); const calm = d => go(['crab'], { dish: d }, 'guard', 1).L[0].filter(q => q.id === 'h2')[0].tg[0].d; A.strictEqual(calm('curry'), calm(null));
  const c = go(['golem'], { dish: 'custard', hit: 4 }), ups = c.f.flatMap(q => q.tg || []).filter(g => g.up); A.strictEqual(ups.length, 1); A.strictEqual(ups[0].hp > 0 && !ups[0].ko, true); A.strictEqual(go(['golem'], { dish: 'custard', used: true, hit: 4 }).f.flatMap(q => q.tg || []).filter(g => g.up).length, 0, 'เที่ยวเดียวใช้ครั้งเดียว');
  const pw = d => { const b = R.newBattle(s0, trio(5), ['golem'], { pet: 'otter', dish: d }); let k = 0; while (!b.over) { if (b.pw >= 100) k++; R.round(b, { plan: 'guard', pet: true }); } return k; }; A(pw('treat') > pw(null));
});
T('เซฟรุ่นก่อนเล่นต่อได้ และช่องแปลกปลอมถูกตัด', () => {
  const s = base(); for (const k of ['posts', 'prest', 'pgo', 'rank', 'cooked']) delete s[k]; s.res = { food: 1, wood: 2, stone: 3, coin: 4, core: 5, meal: 6 }; const c = C.cleanSave(JSON.parse(JSON.stringify(s))); R.load(s); run(s, 5); A.strictEqual(s.res.egg, 0); A.deepStrictEqual(c.posts, {}); A.strictEqual(c.res.meal, 6); save(s);
  const q = JSON.parse(JSON.stringify(s)); q.posts = { otter: '<b>', deer: 'work', dragon: 'kitchen' }; q.rank = { 1: 99, 7: 1 }; q.b.find(b => b.type === 'kitchen').dish = 'constructor'; q.trip = { food: 20, ids: [q.p[0].id], pet: 'toString', dish: 'meal' }; const o = C.cleanSave(q); A.deepStrictEqual(o.posts, { deer: 'work' }); A.deepStrictEqual(o.rank, { 1: 2 }); A.strictEqual(kit(o).dish, undefined); A.strictEqual(o.trip.pet, null); A.strictEqual(o.trip.dish, null);
});
T('เล้าเป็ด: ติดน้ำได้ไข่เพิ่ม และเพื่อนช่วยแล้วไม่ล้น', () => {
  const s = base(), at = w => { for (let y = 1; y < 21; y++) for (let x = 2; x < 22; x++) if (R.canPlace(s, m, 'coop', x, y).ok && !!R.bonus(s, m, 'coop', x, y).sum === w) return R.yieldOf(s, m, { id: 0, type: 'coop', lv: 1, x, y }); }; A.strictEqual(at(true), 3); A.strictEqual(at(false), 2);
  const c = s.b.find(b => b.type === 'coop'); s.res.egg = 8; c.ready = 3; const r = R.collect(s, m, c.id); A.strictEqual(r.n, 1); A.strictEqual(c.ready, 2); A(!R.collect(s, m, c.id).ok);
});
T('พักหลังเดินทางเดินต่อแม้ไม่มีงาน ถอยโดยไม่สู้ไม่ได้ประสบการณ์ ขนมคู่หูต้องมีคู่หู', () => {
  const s = base(), ids = s.p.slice(0, 3).map(p => p.id), xp = () => s.p.slice(0, 3).map(p => p.xp[p.job] || 0).join(); R.post(s, 'otter', 'kitchen'); R.depart(s, R.STAGES[0], ids, { pet: 'otter' }); const x = xp(); R.finish(s, R.STAGES[0], ids, { win: false, ko: [], rounds: 0 }); A.strictEqual(xp(), x);
  R.post(s, 'deer', 'kitchen'); run(s, 3600); A.strictEqual(s.prest.otter, 0); s.res.shell = 0; R.post(s, 'otter', 'kitchen'); run(s, 61); A.strictEqual(s.res.shell, 1); R.depart(s, R.STAGES[0], ids, {}); R.finish(s, R.STAGES[0], ids, { win: false, ko: [], rounds: 4 }); A.notStrictEqual(xp(), x);
  s.res.treat = 1; A(!R.depart(s, R.STAGES[0], ids, { pet: null, dish: 'treat' }).ok); A.strictEqual(s.res.treat, 1); A(R.depart(s, R.STAGES[0], ids, { pet: 'otter', dish: 'treat' }).ok);
});
T('ตัวเลขตรงกับที่บอก: เล้าเป็ดริมน้ำระดับ 2 ได้ 5 ครัวนับเฉพาะอาคารที่ได้โบนัส คำใบ้วัตถุดิบตามสภาพจริง', () => {
  const s = base(), c = s.b.find(b => b.type === 'coop'); let spots = 0; for (let y = 1; y < 21; y++) for (let x = 2; x < 22; x++) if (R.canPlace(s, m, 'coop', x, y, c.id).ok && R.bonus(s, m, 'coop', x, y, c.id).sum) { A.strictEqual(R.yieldOf(s, m, { ...c, lv: 2, x, y }), 5); spots++; } A(spots);
  const k = kit(s), x0 = k.x, y0 = k.y; for (let y = 1; y < 21; y++) for (let x = 2; x < 22; x++) { k.x = x0; k.y = y0; if (!R.canPlace(s, m, 'kitchen', x, y, k.id).ok) continue; const say = +/\d+/.exec(R.bonus(s, m, 'kitchen', x, y, k.id).list[0][0])[0]; k.x = x; k.y = y; A.strictEqual(say, s.b.filter(b => R.BUILD[b.type].make && R.bonus(s, m, b.type, b.x, b.y, b.id).list.some(q => q[0] === 'ใกล้โรงครัว')).length); } k.x = x0; k.y = y0;
  for (const p of s.p) if (p.work === c.id) p.work = 0; A(/ให้ชาวบ้าน/.test(R.from(s, 'egg'))); s.p[0].work = c.id; A(/กำลังออกไข่/.test(R.from(s, 'egg'))); c.ready = 2; A(/รอเก็บ/.test(R.from(s, 'egg'))); s.b = s.b.filter(b => b !== c); A(/สร้างเล้าเป็ด/.test(R.from(s, 'egg'))); A(/ให้นาก/.test(R.from(s, 'shell'))); R.post(s, 'otter', 'kitchen'); A(/กำลังหา/.test(R.from(s, 'shell'))); s.pets = []; A(/ฟัก/.test(R.from(s, 'herb')));
});
console.log('ครบ', n, 'ข้อ');
