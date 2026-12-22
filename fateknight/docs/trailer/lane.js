// node lane.js name floor(or arena) secs ui ids... ; env SKIP, Z0,Z1, FPS, SEED, EN, FOE
const { open, rec, ready } = require('./cap.js'); const [,, name, where, secs, ui, ...ids] = process.argv; const E = process.env;
(async () => { const p = await open(); 
 await p.evaluate(([where, ids, foe, seed]) => { const a = __app, P = a.p; if (where === 'arena') return a.benchLane(ids.map(x => x + '@7'), foe.map(x => x + '@7'), seed);
   if (where[0] === 'L') return a.creatureGallery('lane', where.slice(1) || 'L');
   const k0 = P.roster[0]; P.roster = ids.map((c, i) => ({ ...JSON.parse(JSON.stringify(k0)), uuid: 'z' + i, classId: c, rarity: 6, level: 60, name: c })); P.formation = P.roster.map(k => k.uuid);
   const r = a.towerStage(+where.replace('n', ''), where.includes('n') ? 'normal' : 'boss'); if (r !== 'ok') throw new Error(r); a.launchBattle(); }, [where, ids, (E.FOE || 'K150,K125,K058,K131,K100').split(','), E.SEED || 's1']);
 await ready(p, 'battle');
 await p.evaluate(([ui, z0, z1, secs, en, yy, follow]) => { const s = __fk.scene.getScene('battle'); s.setSpeed(1); 
   const us = s.st.units; us.forEach((u, i) => { u.maxHp *= 5; u.hp = u.maxHp; if (u.side === 'p') { u.energy = en - i * 6; for (const k in u.cd) u.cd[k] *= .3; } else if (u.boss) u.energy = 60; });
   let cx = 320, cy = 215; s.frameCamera = () => { const cam = s.cameras.main; const t = window.__ct || 0, k = Math.min(1, t / secs), z = z0 + (z1 - z0) * (k * k * (3 - 2 * k)); cam.setZoom(z); const al = s.st.units.filter(u => u.alive && !u.minion); let mx = al.reduce((a, u) => a + u.x, 0) / (al.length || 1); if (!follow) mx = 320;
     cx += (mx - cx) * .02; cy += (yy - cy) * .05; const hw = 640 / z, hh = 360 / z; cam.centerOn(Math.max(hw, Math.min(640 - hw, cx)), Math.max(hh, Math.min(360 - hh, cy))); };
   window.__types = {}; window.__each = (i, t) => { window.__ct = t; const uc = s.cameras.cameras[1]; if (ui === 'none') uc.setVisible(false); else if (ui === 'num') { for (const o of s.ui.list) { const k = o.type + (o.list ? ':' + o.list.map(c => c.type).join('+') : ''); __types[k] = (__types[k] || 0) + 1; const ok = !!(o.list && o.list.length && o.list[0].type === 'Image' && o.list.every(c => c.type === 'Image' || c.type === 'Text')); if (!ok || o.y < 110) o.setVisible && o.setVisible(false); } } if (ui !== 'full') s.bars.setVisible(false); }; }, [ui, +(E.Z0 || 2.1), +(E.Z1 || 2.5), +secs, +(E.EN || 100), +(E.YY || 225), +(E.FOL || 1)]);
 await p.evaluate(n => { __v.freeze(); for (let i = 0; i < n; i++) { __each(i, 0); __v.step(16.667); } }, Math.round(+(E.SKIP || 1.3) * 60));
 await rec(p, `cap/${name}.mp4`, +secs, { fps: +(E.FPS || 60), each: E.NOP ? undefined : undefined, cont: 0, keep: 1 });
 console.log(JSON.stringify(await p.evaluate(() => __types))); await p.done(); })();
