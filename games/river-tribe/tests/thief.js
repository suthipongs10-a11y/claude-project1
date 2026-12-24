/* ความยากของการตามไปชิงผักคืน: ทีมและแผนต่างกันต้องได้ถุงคืนต่างกัน   node tests/thief.js */
global.window = {}; require('../assets/map.js');
const R = require('../js/rules.js'), m = R.mapInfo(window.MAPDATA);
const mk = (jobs, lv) => { const s = R.newGame(1e12, m); return [s, jobs.map((j, i) => { const p = s.p[i]; p.job = j; p.lv = { [j]: lv }; return p; })]; };
const TEAMS = { 'หน้า+หอก+สลิง': ['guard', 'spear', 'sling'], 'หน้า+หอก+หมอ': ['guard', 'spear', 'heal'], 'หน้า+หน้า+หมอ': ['guard', 'guard', 'heal'], 'สำรวจล้วน': ['scout', 'scout', 'scout'] };
const PLAN = { อัตโนมัติ: b => R.auto(b), เร่งบุก: b => ({ plan: 'rush', pin: (R.alive(b, 1).find(e => e.bag) || R.alive(b, 1)[0]).id }), ตั้งรับ: () => ({ plan: 'guard' }) };
function run(jobs, lv, n, bags, plan, o = {}) { const [s, T] = mk(jobs, lv), b = R.newBattle(s, T, Array(n).fill('civet'), { bags, mul: o.mul || 1, pet: o.pet, dish: o.dish }); while (!b.over) R.round(b, PLAN[plan](b)); const E = b.u.filter(u => u.side); return { beat: E.filter(e => !e.gone).length, bags: E.filter(e => !e.gone).reduce((a, e) => a + (e.bag || []).length, 0), r: b.r - 1, over: b.over, ko: b.u.filter(u => !u.side && !u.hp).length }; }
const bag = [{ k: 'food', n: 20 }, { k: 'food', n: 20 }];
if (require.main === module) for (const [n, mul] of [[2, 1], [3, 1], [3, 1.36]]) for (const lv of [2, 4, 7]) { console.log(`\nโจร ${n} ตัว x${mul} ทีมเลเวล ${lv}`); for (const t in TEAMS) console.log('  ' + t.padEnd(16), Object.keys(PLAN).map(p => { const q = run(TEAMS[t], lv, n, bag, p, { mul }), w = run(TEAMS[t], lv, n, bag, p, { mul, dish: 'curry', pet: 'squirrel' }); return `${p}: ถุง ${q.bags}/2 จับ ${q.beat} ล้ม ${q.ko} รอบ ${q.r} (แกง+กระรอก ${w.bags}/${w.beat})`; }).join('  ')); }
module.exports = { run };
