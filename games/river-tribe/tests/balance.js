// จำลองทุกทีมที่จัดได้ x ทุกด่าน ดูอัตราชนะและความหมายของการอ่านเจตนาศัตรู
const R = require('../js/rules.js');
const J = Object.keys(R.JOBS), comps = [];
for (const a of J) for (const b of J) for (const c of J) if (J.indexOf(b) <= J.indexOf(c)) comps.push([a, b, c]);
const mk = (js, lv) => js.map((j, i) => ({ id: i + 1, name: j, look: 0, job: j, lv: { [j]: lv } }));
const s0 = { b: [] };
const bots = {
  อ่านเจตนา: b => R.auto(b),
  เร่งบุกตลอด: () => ({ plan: 'rush' }), ตั้งรับตลอด: () => ({ plan: 'guard' }),
};
function fight(js, lv, foes, bot, pet, mul) { const b = R.newBattle(s0, mk(js, lv), foes, { pet, mul }); while (!b.over) R.round(b, bots[bot](b)); return b; }
for (const [nm, foes, lv, pet, mul] of [['ด่าน1', ['monkey', 'monkey'], 1], ['ด่าน2', ['toad', 'monkey', 'shroom'], 1], ['ด่าน2 lv2', ['toad', 'monkey', 'shroom'], 2], ['บอสปู lv2', ['crab'], 2], ['บอสปู lv3', ['crab'], 3], ['บอสปู lv3+นาก', ['crab'], 3, 'otter'], ['โกเลม lv4+กวาง', ['golem'], 4, 'deer'], ['โกเลม lv5+กระรอก', ['golem'], 5, 'squirrel']]) {
  for (const bot in bots) {
    const w = comps.map(c => [c, fight(c, lv, foes, bot, pet, mul)]), W = w.filter(q => q[1].over === 'win');
    const sc = fight(['scout', 'scout', 'scout'], lv, foes, bot, pet);
    console.log(nm.padEnd(18), bot.padEnd(12), `ชนะ ${W.length}/${w.length}`, 'รอบเฉลี่ย', (w.reduce((a, q) => a + q[1].r - 1, 0) / w.length).toFixed(1), '| นักสำรวจล้วน:', sc.over, sc.r - 1, 'HP', R.alive(sc, 0).reduce((a, u) => a + u.hp, 0));
  }
}
