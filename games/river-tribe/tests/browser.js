/* เปิดเกมจริงใน Chromium: node tests/browser.js [โฟลเดอร์ภาพ] */
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(), errs = [];
  const url = 'file://' + path.resolve(__dirname, '../index.html');
  for (const [n, w, h, mob] of [['desk', 1280, 800], ['pane', 700, 760], ['land', 844, 390, 1], ['port', 390, 844, 1]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: !!mob }), p = await c.newPage();
    p.on('pageerror', e => errs.push(n + ': ' + e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(n + ': ' + m.text()));
    await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('#go', { timeout: 20000 }); await p.waitForTimeout(500);
    const s = async k => p.screenshot({ path: `${out}/${n}-${k}.png` });
    await s('0title'); await p.click('#go'); await p.waitForTimeout(900); await s('1home');
    for (const k of ['build', 'people', 'map', 'pet']) { await p.click(`#dock [data-p=${k}]`); await p.waitForTimeout(150); await s('2' + k); await p.click('#panel [data-x]'); }
    await p.evaluate(() => { G.state().res = { food: 90, wood: 90, stone: 60, coin: 50, core: 0, meal: 2 }; G.ui.place('house'); }); await p.waitForTimeout(700); await s('3place');
    await p.evaluate(() => { G.village.place = null; G.ui.placeBar(); G.ui.team(Rules.STAGES[0]); }); await p.waitForTimeout(150); await s('4team');
    await p.click('#panel [data-go]'); await p.waitForTimeout(1500); await s('5battle'); await p.click('#p-rush'); await p.waitForTimeout(1200); await s('6hit');
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errs.push(n + ': เลื่อนข้างได้ ' + over);
    await c.close();
  }
  console.log(errs.length ? errs.join('\n') : 'ไม่มี error'); await b.close();
})();
