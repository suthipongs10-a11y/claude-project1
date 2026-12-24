// เรนเดอร์ภาพทุกช็อตลง assets/ (1080x1920, 30fps) ต้องมี playwright + ffmpeg
// ใช้: node gen_assets.cjs          ทำใหม่ทั้งหมด
//      node gen_assets.cjs lean price  เฉพาะบางไฟล์
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
const here = __dirname, out = (f) => path.join(here, 'assets', f), only = process.argv.slice(2);
const want = (n) => !only.length || only.includes(n);
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const HOLD = 8; // ค้างเฟรมท้ายไว้ยาวๆ เพื่อให้พอกับเสียงพากย์ทุกความยาว

async function video(page, name, secs, frame) {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-vf', `tpad=stop_mode=clone:stop_duration=${HOLD},scale=1080:1920:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-r', '30', '-movflags', '+faststart', out(name + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error(name + ' ffmpeg ' + c)) : r())));
  for (let i = 0; i < secs * 30; i++) {
    await frame(i / 30);
    if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 96 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; console.log(name + '.mp4');
}

(async () => {
  const b = await chromium.launch(), jobs = [];
  const scenes = async (fn) => { const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto('file://' + path.join(here, 'scenes.html')); await fn(p); await p.close(); };
  const anim = { clock: 2.5, women48: 1.6, weeks: 2, concept: 2.1 };
  jobs.push(scenes(async (p) => { for (const id of await p.evaluate(() => ids)) if (!(id in anim) && want(id)) { await p.evaluate((i) => show(i), id); await p.screenshot({ path: out(id + '.png') }); } }));
  for (const [id, s] of Object.entries(anim)) if (want(id)) jobs.push(scenes((p) => video(p, id, s, (t) => p.evaluate(([i, t]) => show(i, t), [id, t]))));

  // หน้าเว็บจริง (โค้ดเดียวกับที่ออนไลน์) ไม่ยิงตัวนับ
  const site = async (css, fn) => {
    const p = await b.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 });
    await p.route('**/*', (r) => (r.request().url().endsWith('index.html') ? r.continue() : r.fulfill({ status: 204 })));
    await p.goto('file://' + path.join(here, '../site/src/index.html'));
    await p.addStyleTag({ content: css + '*{caret-color:transparent}:focus-visible{outline:none!important}#tap{position:fixed;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,255,255,.45);border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.4);z-index:2147483647;pointer-events:none}' });
    await fn(p); await p.close();
  };
  const demoCss = 'body{background:#14302c!important}header,section,footer,.hero>div:first-child,.demo fieldset,.demo .note,.demo .btn{display:none!important}.hero{padding:54px 0 0!important}.demo{padding:0 4px!important}.demo h2{font-size:28px!important}.session li{padding:8px 0!important}';
  const setH = (p, h, tap = true) => p.evaluate(([h, tap]) => {
    const s = document.getElementById('sl'); const v = Math.round(h); if (+s.value !== v) { s.value = v; s.dispatchEvent(new Event('input')); }
    let d = document.getElementById('tap'); if (!d) { d = document.createElement('div'); d.id = 'tap'; document.body.append(d); }
    const r = s.getBoundingClientRect(); d.style.display = tap ? '' : 'none'; d.style.left = r.left + 8 + (r.width - 16) * (h - 3) / 6 + 'px'; d.style.top = r.top + r.height / 2 + 'px';
  }, [h, tap]);
  if (want('demo-to7')) jobs.push(site(demoCss, (p) => video(p, 'demo-to7', 2.2, (t) => setH(p, 5 + 2 * ease((t - .3) / 1)))));
  if (want('demo-to4')) jobs.push(site(demoCss, (p) => video(p, 'demo-to4', 2.2, (t) => setH(p, 7 - 3 * ease((t - .3) / 1.1)))));
  if (want('demo-wiggle')) jobs.push(site(demoCss, (p) => video(p, 'demo-wiggle', 3.4, (t) => setH(p, t < 1.7 ? 7 - 4 * ease((t - .2) / 1.3) : 3 + 6 * ease((t - 1.8) / 1.4)))));
  for (const h of [4, 7]) if (want(`demo-${h}-close`)) jobs.push(site(demoCss + '.sleep,#sl,.demo h2{display:none!important}.hero{padding-top:110px!important}.session{border:0!important;font-size:25px}.session .why{font-size:21px!important}.session li{font-size:22px}', async (p) => { await setH(p, h, false); await p.screenshot({ path: out(`demo-${h}-close.png`) }); }));
  if (want('hero')) jobs.push(site('header .when,.demo,section,footer{display:none!important}.hero{padding-top:60px!important}', async (p) => { await p.screenshot({ path: out('hero.png') }); }));
  // ตัวเล่นพาทำตาม: 2 ครั้งแรกของ sit-to-stand
  if (want('follow')) jobs.push(site('#play{width:100%!important;height:100%!important;max-height:none!important;border-radius:0!important;padding:46px 0 284px!important}#play .ib,#play .ctl,#play #pw{display:none!important}#play h2{font-size:30px!important}#cue,#rep{font-size:32px!important}', async (p) => {
    await p.evaluate(() => { voice = false; document.querySelector('[data-play]').click(); stop(); });
    await video(p, 'follow', 8, (t) => p.evaluate((t) => { clock = LEAD + t; paint(); }, t));
  }));
  if (want('plans-tap')) jobs.push(site('.sub{font-size:19px}dialog{margin-top:56px!important}', (p) => {
    let clicked = false;
    return p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.getElementById('plans').offsetTop - 20); const d = document.createElement('div'); d.id = 'tap'; document.body.append(d); })
      .then(() => video(p, 'plans-tap', 2.4, async (t) => {
        await p.evaluate((k) => { const r = document.querySelector('[data-plan=yearly]').getBoundingClientRect(), d = document.getElementById('tap'); d.style.left = 380 - (380 - r.left - r.width / 2) * k + 'px'; d.style.top = 700 - (700 - r.top - r.height / 2) * k + 'px'; }, ease((t - .2) / .8));
        if (t > 1.25 && !clicked) { clicked = true; await p.evaluate(() => { document.querySelector('[data-plan=yearly]').click(); document.getElementById('tap').style.display = 'none'; document.activeElement.blur(); }); }
      }));
  }));
  await Promise.all(jobs); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
