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
/* ---- สวนและโจร */
const WETAT = [4, 0], find2 = w => { for (let y = 1; y < 20; y++) for (let x = 2; x < 20; x++) if (R.wetAt(m, x, y) === w && R.canPlace({ b: [] }, m, 'garden', x, y).ok) return [x, y]; };
/** หมู่บ้านที่มีสวนติดน้ำหรือไม่ติดน้ำ และผ่านปูหินแล้ว (โจรเริ่มมา) */
function farm(wet = true) { const s = base(['otter', 'deer']); s.b = s.b.filter(b => ['center', 'house'].includes(b.type) && Math.hypot(b.x - 11, b.y - 10) < 1); s.p.forEach(p => { p.work = 0; p.busy = null; }); s.posts = {}; s.done = { 1: 1, 2: 1, 3: 1 }; s.raid = null; s.raidIn = 1e12; const [x, y] = find2(wet), b = R.build(Object.assign(s, { res: { ...s.res, wood: 200, stone: 150 } }), m, 'garden', x, y).b; b.st = 'ok'; b.left = 0; return [s, b]; }
const go = (s, sec) => { const ev = []; for (let i = 0; i < sec; i++) ev.push(...R.advance(s, m, s.t + S)); return ev; }, fill = (s, b, ks) => ks.forEach(k => A(R.plant(s, b.id, k).ok));
T('สวน: ติดน้ำผักโตเร็ว แห้งช้าครึ่งหนึ่ง พริกกลับกัน คนสวนช่วยได้ทั้งสองแบบ', () => {
  const [s, b] = farm(true), [d, c] = farm(false), t = (s, b, k, l) => R.growth(s, m, b, k, l).time;
  A.deepStrictEqual([t(s, b, 'veg'), t(d, c, 'veg')], [48, 120]); A.deepStrictEqual([t(s, b, 'chili'), t(d, c, 'chili')], [300, 120]); A(R.water(d, m, c.id).ok); A.strictEqual(t(d, c, 'veg'), 60); A(!R.water(d, m, c.id).ok); A(!R.water(s, m, b.id).ok);
  c.wet = 0; R.assign(d, m, d.p[0].id, c.id); A.strictEqual(t(d, c, 'veg'), 48); A.strictEqual(t(s, b, 'veg', 'veg'), 64); d.p[0].busy = { t: 'rest', left: 1e9, total: 1e9 }; A.strictEqual(t(d, c, 'veg'), 120);
  fill(s, b, ['veg']); go(s, 47); A.strictEqual(R.ripe(b).length, 0); go(s, 1); A.strictEqual(R.ripe(b).length, 1);       // เวลาที่บอกตรงกับเวลาจริง
});
T('สวน: เก็บทีเดียวทุกแปลงที่สุก ไม่เน่า ไม่ล้นคลัง ปลูกซ้ำดินจืดแต่สลับแปลงแล้วไม่จืด', () => {
  const [s, b] = farm(true); fill(s, b, ['veg', 'veg', 'lemon', 'gold']); A(!R.plant(s, b.id, 'veg').ok); s.res.food = 100; s.res.herb = 8; s.res.coin = 0; s.done = {}; R.advance(s, m, s.t + 11 * 36e5); A.strictEqual(R.ripe(b).length, 4, 'ไม่เข้าเกมนานผักต้องยังอยู่'); const f = s.res.food, r = R.collect(s, m, b.id); A(r.ok); A.deepStrictEqual(r.got, { food: 10, herb: 1, coin: 4 }); A.strictEqual(s.res.food, f + 10); A.strictEqual(s.farmed, 4);
  A.strictEqual(R.bedFor(b, 'veg'), 2); A.strictEqual(R.replant(s, b.id).n, 4); A(b.beds.every(q => q.k && q.k !== q.l)); A.deepStrictEqual(b.beds.map(q => q.k).sort(), ['gold', 'lemon', 'veg', 'veg']);
  R.advance(s, m, s.t + 36e5); s.res.food = 248; s.res.herb = 9; const q = R.collect(s, m, b.id); A.deepStrictEqual([q.got, q.full], [{ coin: 4 }, q.full]); A.strictEqual(R.ripe(b).length, 3); s.res.coin = 0; const z = R.collect(s, m, b.id); A(!z.ok && /เต็ม/.test(z.why)); A.strictEqual(R.ripe(b).length, 3);
  A(R.plant(s, b.id, 'rice', b.beds.findIndex(q => !q.k)).ok); const i = b.beds.findIndex(q => q.k === 'rice'); A(R.plant(s, b.id, 'veg', i).ok); A(!R.plant(s, b.id, 'veg', i).ok); A(!R.plant(s, b.id, 'chili', b.beds.findIndex(q => q.k === 'lemon')).ok, 'ห้ามปลูกทับผักสุก');
});
T('โจร: มาเมื่อผักสุกค้าง 2 แปลง ไล่ทันได้เหรียญ ไม่ทันเสียไม่เกินครึ่ง', () => {
  const [s, b] = farm(true); s.quest = 0; fill(s, b, ['veg', 'veg', 'veg', 'veg']); go(s, 60); let ev = go(s, R.THIEF.wait + 4); A(ev.some(e => e.t === 'sneak')); A(s.sneak); const c = s.res.coin; A(R.shoo(s).ok); A.strictEqual(s.res.coin, c + 3); A.strictEqual(R.ripe(b).length, 4); A.strictEqual(s.caught, 1);
  ev = go(s, R.THIEF.rest - 1); A(!s.sneak && !s.thief); go(s, 3); A(s.sneak); ev = go(s, R.THIEF.sneak + 1); A(ev.some(e => e.t === 'steal')); A.strictEqual(R.ripe(b).length, 2); A.strictEqual(s.thief.bag.length, 2); const q = { ...JSON.parse(JSON.stringify(s)), raidIn: 5e4 }; A.deepStrictEqual(C.cleanSave(q), q); go(s, R.THIEF.stay + 1); A.strictEqual(s.thief, null); A.strictEqual(R.ripe(b).length, 2);
  s.thiefIn = 0; go(s, 1); A(s.sneak); R.collect(s, m, b.id); go(s, R.THIEF.sneak + 1); A(!s.thief && !s.sneak, 'เก็บผักหนีโจรทัน'); const one = farm(true); one[0].quest = 0; fill(one[0], one[1], ['veg']); go(one[0], 400); A(!one[0].sneak && !one[0].thief && !one[0].caught, 'ผักแปลงเดียวโจรไม่สนใจ');
});
T('โจร: ไม่อยู่ทั้งคืนโดนครั้งเดียว และยังตามทัน  ยังไม่ถึงด่านปูหินไม่มีโจร', () => {
  const [s, b] = farm(true); fill(s, b, ['rice', 'rice', 'veg', 'veg']); const ev = R.advance(s, m, s.t + 11 * 36e5); A.strictEqual(ev.filter(e => e.t === 'steal').length, 1); A.strictEqual(R.ripe(b).length, 3); A.strictEqual(s.thief.left, R.THIEF.stay * S); A.deepStrictEqual(s.thief.bag.map(q => q.n), [5], 'มาตอนสุกแค่สองแปลง ได้ไปแปลงเดียว');
  const [u, c] = farm(true); u.done = { 1: 1, 2: 1 }; fill(u, c, ['veg', 'veg', 'veg', 'veg']); R.advance(u, m, u.t + 11 * 36e5); A.strictEqual(R.ripe(c).length, 4);
});
T('เฝ้าสวน: คู่หูหรือหอใกล้สวนกันได้ พาคู่หูไปรบแล้วสวนไม่มีคนเฝ้า', () => {
  const [s, b] = farm(true); A(R.post(s, 'otter', 'guard').ok); A.strictEqual(R.guardOf(s, b), 'otter'); fill(s, b, ['veg', 'veg', 'veg', 'veg']); s.quest = 0; go(s, 60); const ev = go(s, R.THIEF.wait + 40); A(ev.some(e => e.t === 'shoo' && e.by === 'otter')); A.strictEqual(R.ripe(b).length, 4); A(!s.thief);
  s.prest.otter = 5 * S; A.strictEqual(R.guardOf(s, b), null); go(s, 6); A.strictEqual(R.guardOf(s, b), 'otter'); s.trip = { food: 0, ids: [], pet: 'otter' }; A.strictEqual(R.guardOf(s, b), null); s.trip = null; R.post(s, 'otter', 'guard'); A.strictEqual(R.guardOf(s, b), null);
  s.b.push({ id: 900, type: 'tower', x: b.x + 2 + R.THIEF.near, y: b.y, st: 'ok', lv: 1 }); A.strictEqual(R.guardOf(s, b), 'tower'); s.b[s.b.length - 1].x++; A.strictEqual(R.guardOf(s, b), null); const e = farm(true)[0]; e.b = e.b.filter(q => !q.beds); A(!R.post(e, 'deer', 'guard').ok);
});
T('ตามไปชิงคืน: ได้คืนเฉพาะถุงของตัวที่จัดการทัน ถอยก่อนสู้ยังตามใหม่ได้ ไม่ได้ของซ้ำ', () => {
  const mk = () => { const [s, b] = farm(true); s.res = { ...s.res, food: 0, coin: 0, herb: 0 }; s.thief = { i: 77, b: b.id, bag: [{ k: 'food', n: 20 }, { k: 'herb', n: 1 }], left: 1000 }; s.p.forEach(p => { p.busy = null; }); return s; }, ids = s => s.p.slice(0, 3).map(p => p.id);
  let s = mk(), st = R.denStage(s); A.strictEqual(st.foes.length, 2); A(R.depart(s, st, ids(s)).ok); go(s, 30); A(s.thief, 'ระหว่างสู้โจรไม่หนีไปก่อน'); let r = R.finish(s, st, ids(s), { win: true, ko: [], rounds: 3, beat: 1, bags: [st.bags[0]] }); A.deepStrictEqual(r.gain, { food: 20, coin: 4 }); A.deepStrictEqual(r.lost, [{ k: 'herb', n: 1 }]); A.strictEqual(s.thief, null); A.strictEqual(s.res.food, 20);
  s = mk(); st = R.denStage(s); R.depart(s, st, ids(s)); r = R.finish(s, st, ids(s), { win: false, ko: [], rounds: 0, beat: 0, bags: [] }); A(s.thief); A.deepStrictEqual(r.gain, {}); s.thief = null; A(!R.depart(s, st, ids(s)).ok);
  s = mk(); st = R.denStage(s); R.depart(s, st, ids(s)); const c = R.friendChase(s); A.deepStrictEqual(c.got, { food: 20, herb: 1 }); r = R.finish(s, st, ids(s), { win: true, ko: [], rounds: 2, beat: 2, bags: st.bags }); A.strictEqual(s.res.food, 20, 'เพื่อนไล่ให้แล้ว ชิงเองอีกต้องไม่ได้ซ้ำ');
  const b = R.newBattle(mk(), R.team(mk(), [4, 5, 6].map((_, i) => mk().p[i].id)), ['civet', 'civet'], { bags: [{ k: 'food', n: 5 }] }); b.u.forEach(u => { if (u.side) { u.hp = u.max = 9999; } }); while (!b.over) R.round(b, { plan: 'guard' }); A.strictEqual(b.over, 'fled'); A.strictEqual(b.r - 1, 4); A(b.u.filter(u => u.side).every(u => u.gone));
});
T('เพื่อนช่วยสวน: รดน้ำผักโตเร็วขึ้น ไล่โจรได้ของคืน และแขกคนถัดไปไม่เห็นโจรซ้ำ', () => {
  const [s, b] = farm(false); fill(s, b, ['rice', 'veg']); const r = R.friendHelp(s, b.id); A.deepStrictEqual([r.k, r.n], ['time', 90 * S]); A.strictEqual(b.beds[0].g, 90 * S); A.strictEqual(b.wet, R.WET * S);
  s.thief = { i: 55, b: b.id, bag: [{ k: 'food', n: 20 }], left: 9e4 }; const snap = C.cleanSnap(C.snapOf(s)), now = s.t, d = C.newVillage('a'.repeat(12), 'บ้าน', 0, now), w = c => ({ c: c.repeat(12), n: 'แขก', l: 0 }); A.deepStrictEqual(snap.thief, { i: 55, b: b.id }); A(!('bag' in snap.thief));
  A.deepStrictEqual(C.view(d, snap, null, now).snap.thief, snap.thief); A(C.act(d, snap, w('b'), { op: 'chase001', k: 'chase' }, now).ok); A.strictEqual(C.view(d, snap, null, now).snap.thief, null); A(!C.act(d, snap, w('d'), { op: 'chase002', k: 'chase' }, now).ok); A.strictEqual(d.ev[0].k, 'chase'); const h = C.hostState(snap, 0, m, now); A(h.thief); R.advance(h, m, now + 36e5); A(h.thief && R.ripe(h.b.find(q => q.beds)).length === 2);
  const old = C.view(d, snap, null, now, now, 1).snap; A(old.b.every(q => q.type !== 'garden') && !('thief' in old)); A(old.p.every(p => !p.work || old.b.some(q => q.id === p.work)));
});
T('เซฟรุ่นก่อน: เป้าหมายที่ทำอยู่ไม่เลื่อน ไม่ได้ข้ามหรือทำซ้ำ', () => {
  const at = q => { const s = R.newGame(now0, m); for (const k of ['ver', 'farmed', 'caught', 'thief', 'sneak', 'thiefIn']) delete s[k]; s.quest = q; R.load(s); R.load(s); return s; }, was = ['มีนักรบที่ฝึกแล้ว 3 คน', 'ชนะปูหินเฝ้าสะพาน'];
  A.strictEqual(R.QUEST[at(7).quest].text, 'ผ่านป่าไผ่เสียงลม'); A.strictEqual(R.QUEST[at(8).quest].text, 'สร้างสวนริมน้ำ'); A.strictEqual(R.QUEST[at(9).quest].text, was[1]); A.strictEqual(R.QUEST[at(13).quest].text, 'อัปศูนย์เผ่าเป็นระดับ 2'); A.strictEqual(R.QUEST[at(14).quest].text, 'ให้คู่หูเข้าครัว'); const s = at(14); A(s.thiefIn > 0 && s.farmed === 0); const q = JSON.parse(JSON.stringify(s)); A.deepStrictEqual(C.cleanSave(q), q);
});
T('แก้ตามผู้ตรวจ: เก็บทันแล้วเริ่มนับโจรใหม่ โจรรอทั้งเที่ยว บอกเวลาจริงหลังรดน้ำ และเป้าหมายที่ขาดอาคาร', () => {
  const [s, b] = farm(true); s.quest = 0; for (let i = 0; i < 20; i++) { fill(s, b, ['veg', 'veg', 'veg', 'veg']); go(s, 64 + 60); if (R.ripe(b).length) { s.res.food = s.res.herb = 0; A(R.collect(s, m, b.id).ok); } } A(!s.caught && !s.thief && !s.sneak, 'เก็บภายในหนึ่งนาทีครึ่งต้องไม่เจอโจร');
  s.thief = { i: 5, b: b.id, bag: [{ k: 'food', n: 5 }], left: 5000 }; s.trip = { food: 0, ids: [], pet: null }; go(s, 30); A(s.thief && s.thief.left === 5000, 'ออกเดินทางอยู่ โจรรอ'); s.trip = null; go(s, 6); A(!s.thief);
  const [d, c] = farm(false); fill(d, c, ['rice']); A(R.water(d, m, c.id).ok); const say = R.bedLeft(d, m, c, c.beds[0]); A.strictEqual(say, 480 * S); go(d, 479); A(!R.ripe(c).length); go(d, 1); A(R.ripe(c).length, 'เวลาที่บอกตรงกับเวลาจริง');
  const g = farm(true); fill(g[0], g[1], ['gold']); A.strictEqual(R.growth(g[0], m, g[1], 'veg', null).time, 39); A.strictEqual(R.growth(g[0], m, g[1], 'gold', null).time, 240);
  const e = farm(true)[0], f = n => R.QUEST.findIndex(q => q.text === n); e.quest = f('ไล่โจรที่มาขโมยผัก'); A.strictEqual(R.lacks(e), ''); e.b = e.b.filter(q => !q.beds); A.strictEqual(R.lacks(e), 'garden'); e.quest = f('ให้คู่หูเข้าครัว'); A.strictEqual(R.lacks(e), 'kitchen'); for (const q of R.QUEST) if (q.make) A(R.BUILD[q.make] && q.ui === 'build');
  const at = q => { const s = R.newGame(now0, m); delete s.ver; s.quest = q; return R.load(s) || s; }; A.deepStrictEqual([17, 18, 19, 20].map(q => (at(q).quest)), [19, 22, 23, 25]);
});
T('ศัตรูมีลักษณะพิเศษ: ปัดอาวุธไกลจนถูกทำเครื่องหมาย เกล็ดแข็งจนถูกหาจุดอ่อน ค้างคาวฟื้นเท่าที่กัดเข้า', () => {
  const st = q => q.flatMap(o => o.tg || []), hits = (b, id) => st(b.log.at(-1).steps.filter(o => o.id === id)).filter(g => g.d), go = (b, c) => R.round(b, { plan: 'guard', ...c }), B = (L, F, o) => R.newBattle({ b: [] }, L, F, o);
  let b = B([hero(1, 'guard'), hero(2, 'spear'), hero(3, 'sling')], ['heron'], { mul: 9, hit: .01 }); go(b); const far = hits(b, 'h2')[0], near = hits(b, 'h1')[0]; A.strictEqual(far.half, 1); A.strictEqual(near.half, undefined); go(b, { plan: 'skill', who: 'h3', pin: 'e0' }); A.strictEqual(hits(b, 'h3')[0].half, -1); A.strictEqual(b.u[3].trait, null); go(b); go(b); A.strictEqual(hits(b, 'h2')[0].half, undefined, 'แก้ทางแล้วไม่กลับมาปัดอีก'); A(hits(b, 'h2')[0].d >= far.d * 3.5);
  b = B([hero(1, 'scout', 1), hero(2, 'spear'), hero(3, 'guard')], ['pango'], { mul: 9, hit: .01 }); go(b); go(b); const hard = hits(b, 'h2')[0]; A.strictEqual(hard.half, 1); go(b, { plan: 'skill', who: 'h1' }); A.strictEqual(hits(b, 'h1')[0].half, -1); go(b); A(hits(b, 'h3')[0].half === undefined);
  b = B([hero(1, 'guard'), hero(2, 'spear'), hero(3, 'guard')], ['pango'], { mul: 9, hit: .01 }); for (let i = 0; i < 4; i++) go(b); A.strictEqual(b.u[3].intent, 'open'); go(b); A.strictEqual(hits(b, 'h2')[0].half, undefined, 'ตอนเกราะเปิดโดนเต็ม'); go(b); A.strictEqual(hits(b, 'h2')[0].half, 1);
  b = B([hero(1, 'guard'), hero(2, 'spear'), hero(3, 'heal')], ['bat'], { hp: { 3: .5 }, mul: 3 }); b.u[3].hp = 100; go(b, { plan: 'rush' }); const o = b.log[0].steps.find(o => o.sk === 'bite'); A.strictEqual(o.tg[0].id, 'h3', 'กัดคนที่เจ็บสุด'); A.strictEqual(o.drain.heal, o.tg[0].d - o.tg[0].g);
  b = B(trio(8), ['crab'], { mod: { trait: 'shell' } }); A.strictEqual(b.u[3].trait, 'shell'); A.strictEqual(B(trio(8), ['crab']).u[3].trait, null); b = B(trio(8), ['crab'], { mod: { ai: ['wind', 'slam'] } }); A.strictEqual(b.u[3].intent, 'wind');
});
T('ด่านเข้มเปลี่ยนโจทย์ ด่านปกติและเส้นทางเดิมไม่เปลี่ยน ค่ายลิงมีพรรคพวกใหม่หลังจบซาก', () => {
  const old = new Set(['monkey', 'shroom', 'toad', 'crab', 'golem']); A(R.STAGES.every(st => R.fights(st).flat().every(k => old.has(k)))); const k = JSON.stringify(R.ROUTE); A.deepStrictEqual(R.fights(R.STAGES[3]), [['toad', 'shroom', 'monkey'], ['golem']]);
  for (const st of R.STAGES) for (const r of [1, 2]) { const q = R.stageAt(st, r); A(q.mul > 1 && q.hit > 1 && q.text !== st.text && R.fights(q).flat().every(f => R.FOES[f])); } A.deepStrictEqual(R.fights(R.stageAt(R.STAGES[3], 2)), [['heron', 'heron', 'bat'], ['golem']]); A.strictEqual(JSON.stringify(R.ROUTE), k);
  const s = base(), seen = new Set(); for (let i = 0; i < 40; i++) { s.raid = null; s.raidIn = 1; run(s, 1); A(s.raid.includes('monkey')); s.raid.forEach(f => seen.add(f)); save(s); } for (const f of ['heron', 'pango', 'bat']) A(seen.has(f), f); s.rank = { 1: 2, 2: 2, 3: 2, 4: 2 }; A(R.raidStage(s).mul < 2); s.done = { 1: 1 }; s.raid = null; s.raidIn = 1; run(s, 1); A.deepStrictEqual(s.raid, ['monkey', 'shroom']); A.strictEqual(R.raidStage(s).mul, 1);
});
const tribe = () => { const s = R.newGame(now0, m); s.done = { 1: 1, 2: 1, 3: 1, 4: 1 }; s.res = { ...s.res, food: 90, clam: 1, treat: 1, coin: 0, core: 0 }; s.pets = ['otter', 'deer']; while (s.p.length < 7) s.p.push({ ...JSON.parse(JSON.stringify(s.p[0])), id: 50 + s.p.length }); s.nid = 100; s.p.forEach(p => { p.busy = null; p.work = 0; }); return s; }, pair = s => R.muster(s).map(ids => ({ ids, pet: null, dish: null }));
T('คืนเฝ้ายาม: จ่ายครั้งเดียว จัดครบหกคนไม่ซ้ำ คู่หูกับอาหารไปได้ทางเดียว ปิดหน้าเว็บกลางคืนได้ของคืน', () => {
  let s = tribe(), st = R.nightStage(s), t = pair(s); s.done = {}; A(!R.nightOpen(s) && !R.watch(s, st, t).ok); s.done = { 4: 1 }; A.strictEqual(new Set(t.flatMap(q => q.ids)).size, 6); const j0 = JSON.stringify(s), nope = f => { const q = pair(s); f(q); A(!R.watch(s, st, q).ok); A.strictEqual(JSON.stringify(s), j0, 'จัดผิดต้องไม่เสียอะไร'); };
  nope(q => q[0].ids.pop()); nope(q => { q[1].ids[0] = q[0].ids[0]; }); nope(q => { q[0].pet = q[1].pet = 'deer'; }); nope(q => { q[0].pet = 'squirrel'; }); nope(q => { q[0].dish = q[1].dish = 'clam'; }); nope(q => { q[0].dish = 'treat'; }); nope(q => { q[0].dish = 'curry'; }); s.res.food = 19; const low = JSON.stringify(s); A(!R.watch(s, st, t).ok); A.strictEqual(JSON.stringify(s), low); s.res.food = 90;
  Object.assign(t[0], { pet: 'otter', dish: 'treat' }); Object.assign(t[1], { pet: 'deer', dish: 'clam' }); A(R.watch(s, st, t).ok); A.deepStrictEqual([s.res.food, s.res.clam, s.res.treat], [70, 0, 0]); A(R.petOut(s, 'otter') && R.petOut(s, 'deer')); save(s); A(!R.watch(s, st, pair(s)).ok, 'ออกไปแล้วเริ่มซ้ำไม่ได้');
  const q = C.cleanSave(JSON.parse(JSON.stringify(s))); R.load(q); R.abortTrip(q); A.deepStrictEqual([q.res.food, q.res.clam, q.res.treat, q.trip, q.night], [90, 1, 1, null, 0]); A(q.p.every(p => !p.busy));
});
T('คืนเฝ้ายาม: ผลรุ่งเช้า แพ้แล้วไม่เสียบ้านหรือคน คืนเดิมรออยู่ ชนะแล้วรับซ้ำไม่ได้', () => {
  const night = res => { const s = tribe(), st = R.nightStage(s), t = pair(s); s.res.food = 40; A(R.watch(s, st, t).ok); res.ko = (res.ko || []).map(() => t[0].ids[2]); const n = [s.b.length, s.p.length]; const r = R.dawn(s, st, { ko: [], rounds: 5, ...res }); A.deepStrictEqual([s.b.length, s.p.length], n); A.strictEqual(s.trip, null); save(s); return [s, r, st, t[0].ids[2]]; };
  let [s, r, st, hurt] = night({ held: [true, true], ko: [1] }); A(r.win && r.both); A.strictEqual(s.night, 1); A.strictEqual(s.res.coin, st.first.coin + 20); A.strictEqual(s.p.find(p => p.id === hurt).busy.t, 'rest'); A(!R.watch(s, st, pair(s)).ok, 'คืนเดิมเล่นซ้ำไม่ได้'); A.strictEqual(R.nightStage(s).n, 2);
  [s, r] = night({ held: [true, false], saved: true }); A(r.win && !r.both); A.strictEqual(s.res.coin, st.first.coin); for (const q of [{ held: [true, false], saved: false }, { held: [false, true], saved: false }, { held: [false, false], saved: false }]) { [s, r] = night(q); A(!r.win); A.deepStrictEqual(r.gain, {}); A.deepStrictEqual([s.night, s.res.coin, s.res.food], [0, 0, 20]); A(s.p.slice(0, 6).every(p => p.xp[p.job] > 0), 'แพ้ก็ยังได้ประสบการณ์'); }
});
T('คืนเฝ้ายาม: หอ โคม รั้ว นับตามระยะจริงทีละทาง และมีผลในศึกตามที่บอก', () => {
  const s = tribe(), put = (type, x, y) => s.b.push({ id: 900 + s.b.length, type, x, y, st: 'ok', lv: 1 }), at = R.ROADS[1].at, W = () => R.nightStage(s).roads.map(r => r.has); A(W().every(h => !h.tower && !h.lantern && !h.fence)); put('tower', at[0] + 5, at[1]); A.deepStrictEqual(W().map(h => h.tower), [false, true]); s.b.pop(); put('tower', at[0] + 7, at[1]); A(!W()[1].tower); s.b.pop();
  put('lantern', at[0] + 1, at[1]); A(!W()[1].lantern); put('lantern', at[0], at[1] + 2); A(W()[1].lantern && !W()[0].lantern); for (let i = 0; i < 3; i++) put('fence', at[0] + i, at[1] + 1); A(W()[1].fence); s.b.at(-1).st = 'build'; A(!W()[1].fence, 'ยังสร้างไม่เสร็จไม่นับ');
  const T3 = R.team(s, R.muster(s)[0]), F = ['monkey', 'shroom'], B = (has, o) => R.newBattle(s, T3, F, { has, ...o }), no = { tower: false, lantern: false, fence: false }, hp = b => b.u.filter(u => u.side).map(u => u.hp / u.max); const b0 = B(no); A(b0.dark); A(hp(b0).every(h => h === 1)); A.deepStrictEqual(b0.u.filter(u => u.side).map(u => R.seen(b0, u)), [true, false]); A(hp(B({ ...no, tower: true })).every(h => Math.abs(h - .85) < .02)); A(B({ ...no, fence: true }).u.filter(u => !u.side).every(u => u.sh > 0) && b0.u.every(u => !u.side ? !u.sh : true)); A(!B({ ...no, lantern: true }).dark && !B(no, { pet: 'deer' }).dark && !R.newBattle(s, T3, F, {}).dark, 'กลางวันไม่มืด');
  const L = B(no, { left: [{ hp: .4, trait: null }, { hp: 1 }] }); A(Math.abs(hp(L)[0] - .4) < .02 && hp(L)[1] === 1); const a = R.auto(b0); A(a && a.plan);
});
T('คืนเฝ้ายาม: ทุกคืนมีสองทาง ศัตรูมีจริง ยากขึ้นเมื่อวนรอบ แก่นธารทุกสามคืน และเซฟรุ่นก่อนไม่เลื่อนเป้าหมาย', () => {
  const s = tribe(); for (let n = 1; n <= 30; n++) { const st = R.nightStage(s, n); A.strictEqual(st.roads.length, 2); A(st.roads.every(r => r.foes.length >= 1 && r.foes.length <= 3 && r.foes.every(f => R.FOES[f]) && r.mul > 1 && r.hit > 1)); A.strictEqual(!!st.first.core, n % 3 === 0); A(st.text && !st.roads[0].foes.every((f, i) => f === st.roads[1].foes[i])); if (n > 9) { const o = R.nightStage(s, n - 9).roads; A(st.roads.every((r, i) => r.mul * r.foes.length > o[i].mul * o[i].foes.length)); } }
  const at = q => { const s = R.newGame(now0, m); s.ver = 2; delete s.night; s.quest = q; R.load(s); const once = s.quest; R.load(s); A.strictEqual(s.quest, once); A.strictEqual(s.night, 0); save(s); return R.QUEST[s.quest] && R.QUEST[s.quest].text; }; A.deepStrictEqual([19, 20, 21, 22, 23, 24, 25].map(at), ['ไล่โจรที่มาขโมยผัก', 'ชนะด่านไหนก็ได้ในระดับเข้ม', 'อัปโรงครัวเป็นระดับ 2', 'ชนะซากโบราณระดับเข้ม', 'ชนะครบทั้งสี่ด่านในระดับเข้ม', 'ชนะครบทั้งสี่ด่านในระดับเข้มมาก', undefined]);
  for (const bad of [-3, 1.5, 'x', null, 1e9]) { const q = JSON.parse(JSON.stringify(s)); q.night = bad; const c = C.cleanSave(q); A(Number.isInteger(c.night) && c.night >= 0); R.nightStage(c); }
});
console.log('ครบ', n, 'ข้อ');
