// const {open,rec}=require('./cap.js')
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const fs = require('fs'), { spawn } = require('child_process'); const shim = fs.readFileSync(__dirname + '/shim.js', 'utf8');
const URL0 = process.env.U || 'http://localhost:4195/';
exports.open = async (o = {}) => { const b = await chromium.launch({ args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio'] });
  const c = await b.newContext(o.ctx || { viewport: { width: 1280, height: 720 } }); const p = await c.newPage(); p.setDefaultTimeout(40000);
  p.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
  await p.addInitScript(`window.__SS=${o.ss || 1.5};` + shim); if (o.pre) await o.pre(p); await p.goto(o.url || URL0);
  if (!/gift/.test(o.url||'')) await p.locator('.tt-play').click(); await p.waitForFunction(() => window.__app && window.__app.p); await p.waitForTimeout(1200); await p.evaluate(() => { __app.closeModal(); });
  p.done = () => b.close(); return p; };
// record: mode 'canvas' (WebGL canvas only) or 'page' (screenshot); each = per-frame hook run inside the page: function(i, t)
exports.rec = async (p, out, secs, o = {}) => { const fps = o.fps || 60, n = Math.round(secs * fps), t0 = Date.now(); if (!o.cont) await p.evaluate(() => __v.freeze());
  if (o.each) await p.evaluate(`window.__each=${o.each.toString()}`); else if (!o.keep) await p.evaluate('window.__each=null');
  const size = o.mode === 'page' ? '' : ''; const ff = spawn('ffmpeg', ['-y','-v','error','-f','image2pipe','-framerate', String(fps),'-c:v','mjpeg','-i','-', ...(o.vf ? ['-vf', o.vf] : []), '-c:v','libx264','-preset','veryfast','-crf', o.crf || '12','-pix_fmt','yuv420p', out], { stdio: ['pipe','inherit','inherit'] });
  for (let i = 0; i < n; i++) { let buf; if (o.at && o.at[i]) await o.at[i](p);
    if (o.mode === 'page') { await p.evaluate(([ms, i]) => { __v.step(ms); if (window.__each) __each(i, i * ms / 1000); }, [1000 / fps * (o.speed || 1), i]); buf = await p.screenshot({ type: 'jpeg', quality: 95 }); }
    else { const u = await p.evaluate(([ms, i]) => { if (window.__each) __each(i, i * ms / 1000); __v.step(ms); return (window.__cv||__glc).toDataURL('image/jpeg', .96); }, [1000 / fps * (o.speed || 1), i]); buf = Buffer.from(u.slice(23), 'base64'); }
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  const log = await p.evaluate(async () => { const o = []; for (const [b, i] of __v.bufs) { const d = b.getChannelData(0); let s = ''; const u = new Uint8Array(new Int16Array(Array.from(d, x => Math.max(-1, Math.min(1, x)) * 32767)).buffer); for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192)); o.push([i, b.sampleRate, btoa(s)]); } return { sfx: __v.sfx, bufs: o }; }).catch(() => null);
  if (log) fs.writeFileSync(out.replace(/\.mp4$/, '.sfx.json'), JSON.stringify(log)); console.log(out, n, 'frames', ((Date.now() - t0) / n).toFixed(0), 'ms/f', log ? log.sfx.length + ' sfx' : ''); };
exports.ready = (p, k) => p.waitForFunction(k => { const s = __fk.scene.getScene(k); return s && s.sys.settings.status === 5 && s.children.list.length > 0; }, k);
