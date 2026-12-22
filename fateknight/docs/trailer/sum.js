const { open, rec, ready } = require('./cap.js'); const E = process.env; const [,, name, secs, ...ids] = process.argv;
(async () => { const p = await open(); await p.evaluate(ids => { __app.debugSummon(ids.map(x => +x.split('@')[1]), ids.map(x => x.split('@')[0])).catch(() => {}); }, ids); await ready(p, 'summon');
 await p.evaluate(n => { __v.freeze(); for (let i = 0; i < n; i++) __v.step(16.667); }, +(E.SKIP || 0.2) * 60);
 await rec(p, `cap/${name}.mp4`, +secs, { fps: +(E.FPS || 60), keep: 1, mode: E.MODE, }); await p.done(); })();
