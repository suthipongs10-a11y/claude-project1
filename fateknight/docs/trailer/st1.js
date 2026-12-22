const { go } = require('./still.js'); (async () => { await go('A', 1500, async p => {
 for (const t of ['tower','quest','training','arena','barracks','smith','dex']) { const e = await p.evaluate(t => { try { __app.setTab(t); return 'ok'; } catch (e) { return String(e); } }, t); await p.waitForTimeout(1600); await p.shot('A_' + t); console.log(t, e); } }); })();
