/* ฉากต่อสู้: เล่นแอนิเมชันตามขั้นตอนที่ Rules.round คำนวณไว้แล้ว */
(function () {
'use strict';
const G = window.G, R = window.Rules, B = G.battle = { on: false, speed: 1, auto: false };
const $ = q => document.querySelector(q), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const FR = { idle: 4, attack: 6 };
let b, U, fx, st, busy, pin, armed, shake, t = 0, done, zoom = 2, camx = 500, camy = 0, sc = 1, petv, token = 0;
const wait = ms => new Promise(r => setTimeout(r, G.fast ? 0 : ms / B.speed));
const POS = [[[-78, 432], [-168, 398], [-252, 446]], [[88, 432], [178, 398], [262, 446]]];

B.start = o => new Promise(res => {
  st = o.stage; done = res; b = R.newBattle(o.state, o.team, o.foes, { hp: o.hp, pet: o.pet, mul: o.mul, hit: o.hit, mod: o.mod, bags: o.bags, dish: o.dish, used: o.used, has: o.has, left: o.left }); $('#toasts').innerHTML = ''; fx = []; busy = false; pin = null; armed = false; shake = 0; token++;
  U = new Map(); $('#tags').innerHTML = '';
  for (const u of b.u) { const v = { u, x: 0, y: 0, anim: 'idle', f: 0, ph: Math.random() * 4, flash: 0, a: 1, home: u.pos }; v.tag = el('div', 'tag' + (u.side ? ' foe' : '') + (u.boss ? ' boss' : '')); v.tag.innerHTML = `<b></b><i class="bar"><s></s><em></em></i><span class="stt"></span>`; $('#tags').append(v.tag); U.set(u.id, v); }
  sync(); petv = b.pet ? { key: b.pet, anim: 'idle', f: 0 } : null;
  B.on = true; B.scene = o.scene ?? st.scene; document.body.dataset.mode = 'battle'; $('#bt-name').textContent = o.title || st.name;
  G.audio.mood('battle'); ui(); layout(true); const tr = b.u.find(u => u.trait);                      // คำแนะนำครั้งละเรื่อง ไม่ซ้อนกันบังฉาก
  G.ui.tipOnce('battle', 'อ่านป้ายเหนือหัวศัตรูก่อนเลือกแผน แตะศัตรูเพื่อเล็ง แตะเพื่อนในทีมเพื่อสลับขึ้นแนวหน้า') || (b.dark && G.ui.tipOnce('dark', 'มืดจนเห็นท่าแค่ตัวหน้าสุด ตั้งโคมหินใกล้ปากทาง หรือพากวางจันทร์มาด้วย')) || (tr && G.ui.tipOnce('trait-' + tr.trait, tr.name + ' ' + R.TRAIT[tr.trait][0] + ': ' + R.TRAIT[tr.trait][1]));
  if (o.has && o.has.tower) { const tk = token; setTimeout(() => { if (tk !== token) return; G.audio.play('throw'); for (const v of U.values()) if (v.u.side) { sparks(v.hx, v.hy - 60, 8); say(v, 'หอยิงช่วย', 'good'); } }, 450); }
  if (B.auto) setTimeout(go, 500);
});
B.stop = () => { B.on = false; token++; document.body.dataset.mode = 'village'; $('#tags').innerHTML = ''; G.audio.mood('home'); };
const home = v => { const p = POS[v.u.side][v.u.boss ? 0 : Math.min(2, v.u.pos)]; return v.u.boss ? [500 + 150 * sc + Math.max(0, 1 - sc) * 52, 440] : [500 + p[0] * sc, p[1]]; };
function layout(snap) { for (const v of U.values()) { const [x, y] = home(v); if (snap) { v.hx = x; v.hy = y; } else { v.hx += (x - v.hx) * .2; v.hy += (y - v.hy) * .2; } } }

/** โจรอีเห็นกับศัตรูด่านเข้มอยู่คนละแผ่นภาพ */
const sheetOf = k => ATLAS.bandit[k] ? 'bandit' : ATLAS.wild[k] ? 'wild' : 'battle', put = (c, k, x, y, f) => G.spr(c, sheetOf(k), k, x, y, f);
/* แสงของฉากกลางคืน [x, y, รัศมี, โคม?] ตรงกับคบไฟและโคมที่วาดไว้ใน tools/art/build.py */
const GLOW = { 4: [[250, 196, 62], [700, 196, 62]], 5: [[560, 198, 62], [830, 198, 62]], 6: [[240, 200, 62], [785, 200, 62], [325, 270, 34, 1], [700, 270, 34, 1]] };
const TICON = B.TICON = { dodge: 'dodge', shell: 'shell_t' };
const SIGN = B.SIGN = { hit: 'rush', snipe: 'eye', poison: 'poison', wind: 'time', heavy: 'hammer', slam: 'hammer', open: 'hp', guard: 'guard', bite: 'fang', pack: 'sack', flee: 'time' }, pic = k => `<img src="assets/ui/${k}.png" alt="">`, bag = u => (u.bag || []).map(q => pic(q.k) + q.n).join(' ');
/* ---- แผงคำสั่ง */
function ui() {
  if (!b) return; const H = b.u.filter(u => !u.side).sort((x, y) => x.pos - y.pos);
  $('#bt-round').innerHTML = Array.from({ length: R.MAXR }, (_, i) => `<i class="${i < b.r - 1 ? 'past' : i === b.r - 1 ? 'now' : ''}"></i>`).join('') + `<span>รอบ ${Math.min(b.r, R.MAXR)} จาก ${R.MAXR}</span>`;
  const it = R.alive(b, 1).map(u => R.seen(b, u) ? `<span>${pic(SIGN[u.intent])}<b>${u.name}</b> ${bag(u)} ${R.INTENT[u.intent][1]}</span>` : `<span>${pic('eye')}<b>${u.name}</b> อยู่ในความมืด มองไม่เห็นท่า</span>`).join('');
  $('#bt-tip').innerHTML = b.over ? '' : it + (b.dish ? `<span class="ds"><img src="assets/ui/${b.dish}.png" alt=""><b>${R.RES[b.dish]}</b><span>${b.dish === 'custard' && !b.save ? 'ใช้ไปแล้ว' : R.DISH[b.dish].fx}</span></span>` : '');
  $('#heroes').innerHTML = H.map((u, i) => { const j = R.JOBS[u.job], off = u.hp <= 0 || u.cd || busy; return `<button class="hero${u.hp <= 0 ? ' ko' : ''}" id="sk${i}" data-id="${u.id}" ${off ? 'disabled' : ''} title="${j.skill.desc}"><img src="assets/ui/f_${u.key}.png" alt=""><span class="nm">${u.name} <small>Lv ${u.lv}</small></span><span class="bar"><s style="width:${u.hp / u.max * 100}%"></s></span><span class="sk">${u.hp <= 0 ? 'หมดสภาพ' : u.cd ? 'สกิลพร้อมในอีก ' + u.cd + ' รอบ' : '<img src="assets/ui/skill.png" alt="">' + j.skill.name}</span></button>`; }).join('');
  for (const e of document.querySelectorAll('#heroes .hero')) e.onclick = () => go({ plan: 'skill', who: e.dataset.id });
  $('#p-rush').disabled = $('#p-guard').disabled = busy;
  const p = $('#p-pet'); p.hidden = !b.pet; if (b.pet) { p.disabled = busy || b.pw < 100; p.classList.toggle('armed', armed); p.innerHTML = `<img src="assets/ui/f_${b.pet}.png" alt=""><span><b>${armed ? 'พร้อมร่วมรอบนี้' : R.PETS[b.pet].name}</b><small>${b.pw < 100 ? 'พลัง ' + b.pw + '/100' : R.PETS[b.pet].skill}</small></span>`; p.style.setProperty('--pw', b.pw + '%'); }
  $('#b-auto').setAttribute('aria-pressed', B.auto); $('#b-fast').setAttribute('aria-pressed', B.speed > 1);
}
B.ui = ui;
B.toggleAuto = () => { B.auto = !B.auto; ui(); if (B.auto && !busy && !b.over) go(); };
B.toggleFast = () => { B.speed = B.speed > 1 ? 1 : 2.2; ui(); };
B.armPet = () => { if (busy || b.pw < 100) return; armed = !armed; G.audio.play('guard'); ui(); };
B.plan = p => go({ plan: p });

async function go(cmd) {
  if (busy || !B.on || b.over) return; const tk = token; busy = true; G.audio.play('click');
  const c = cmd ? { ...cmd, pin, pet: armed } : R.auto(b); armed = false; ui();
  const plan = R.PLANS[c.plan]; banner(c.plan === 'skill' ? '' : plan.name, c.plan);
  const steps = R.round(b, c); if (c.plan !== 'skill') await wait(380);
  for (const q of steps) { if (tk !== token) return; await play(q); }
  if (tk !== token) return;
  if (!R.alive(b, 1).find(u => u.id === pin)) pin = null;
  busy = false; sync(); ui();
  if (b.over) { await wait(650); if (tk === token) end(); } else if (B.auto) { await wait(260); go(); }
}
/** hpv/shv = ค่าที่โชว์บนจอ (กติกาคำนวณจบทั้งรอบแล้ว แต่ภาพค่อย ๆ ตาม) */
function sync() { for (const v of U.values()) { v.hpv = v.u.hp; v.shv = v.u.sh; } }
function end() {
  const o = { over: b.over, hp: {}, ko: [], log: b.log, units: b.u, rounds: b.r - 1, used: b.dish === 'custard' && !b.save };
  for (const u of b.u) if (!u.side) { o.hp[u.pid] = u.hp / u.max; if (!u.hp) o.ko.push(u.pid); }
  G.audio.play(b.over === 'win' ? 'win' : 'lose'); done(o);
}
B.quit = () => { if (busy) return; b.over = 'quit'; end(); };

/* ---- เล่นทีละขั้น */
const ease = q => q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2;
const tween = (ms, fn) => new Promise(r => { if (G.fast) { fn(1); return r(); } const t0 = performance.now(); const k = () => { const q = Math.min(1, (performance.now() - t0) * B.speed / ms); fn(q); q < 1 ? requestAnimationFrame(k) : r(); }; k(); });
async function frames(v, a, z, ms = 70) { for (let f = a; f <= z; f++) { v.anim = 'attack'; v.f = f; await wait(ms); } }
function say(v, txt, cls = '') { const p = screen(v.hx + v.x, v.hy + v.y - (v.u.boss ? 165 : 122)), e = el('div', 'say ' + cls, txt); e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; $('#tags').append(e); setTimeout(() => e.remove(), 1100 / B.speed); }
function num(v, txt, cls) { const p = screen(v.hx + v.x + (Math.random() * 24 - 12), v.hy + v.y - (v.u.boss ? 120 : 74)), e = el('div', 'num ' + (cls || ''), txt); e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; $('#tags').append(e); setTimeout(() => e.remove(), 950); }
function banner(txt, k) { if (!txt) return; const e = el('div', 'plan-banner ' + k, `<img src="assets/ui/${k === 'rush' ? 'rush' : 'guard'}.png" alt="">${txt}`); $('#bt').append(e); setTimeout(() => e.remove(), 900 / B.speed); }
async function hurt(g, big) {
  const v = U.get(g.id); if (!v) return; v.hpv = g.hp; v.shv = g.sh || 0;
  v.flash = 1; v.anim = g.ko ? 'ko' : 'hurt'; v.f = 0; const d = v.u.side ? 1 : -1; sparks(v.hx, v.hy - 48, big ? 16 : 9);
  num(v, (g.g && g.g >= g.d ? 'กัน ' : '') + g.d, (v.u.side ? '' : 'me') + (g.g >= g.d ? ' blk' : '')); if (g.mark && !(g.half < 0)) setTimeout(() => say(v, 'ถูกทำเครื่องหมาย'), 200); if (g.psn) setTimeout(() => say(v, 'ติดพิษ', 'bad'), 200); if (g.np) setTimeout(() => say(v, 'กันพิษได้', 'good'), 200); if (g.half < 0) v.tr = null; if (g.half) setTimeout(() => say(v, HALF[g.tr][g.half < 0 ? 1 : 0], g.half < 0 ? 'good' : 'bad'), 200); if (g.up) rise(v);
  shake = Math.max(shake, big ? 9 : 4);
  await wait(60); v.flash = 0; tween(170, q => { v.x = d * Math.sin(q * 3.14) * 14; }).then(() => { v.x = 0; if (!g.ko) { v.anim = 'idle'; } });
  if (g.ko) { G.audio.play('big'); if (v.u.side) tween(600, q => { v.a = 1 - q; }); }
}
const HALF = { dodge: ['ปัดได้', 'ปัดไม่ได้แล้ว'], shell: ['เกล็ดกันไว้', 'เกล็ดแตกแล้ว'] };
const rise = v => { setTimeout(() => { say(v, 'ไข่ตุ๋นช่วยให้ลุก', 'good'); motes(v); G.audio.play('heal'); }, 260 / B.speed); };
const sparks = (x, y, n, c = ['#fff', '#fff4a4', '#fdb23c']) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 150; fx.push({ k: 'bit', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: c[i % c.length], t: 0, d: .35 }); } fx.push({ k: 'ring', x, y, t: 0, d: .22 }); };
const dust = (x, y, n = 12) => { for (let i = 0; i < n; i++) fx.push({ k: 'puff', x: x + Math.random() * 80 - 40, y: y + Math.random() * 14 - 7, vx: Math.random() * 100 - 50, t: 0, d: .55 }); };
const motes = v => { for (let i = 0; i < 14; i++) fx.push({ k: 'mote', x: v.hx + Math.random() * 56 - 28, y: v.hy - Math.random() * 50, t: -i * .03, d: .9 }); };
async function shot(v, w, kind) { const x0 = v.hx + (v.u.side ? -36 : 36), y0 = v.hy - 52, x1 = w.hx, y1 = w.hy - 46, p = { k: kind, x: x0, y: y0, t: 0, d: 9 }; fx.push(p); G.audio.play('throw'); await tween(210, q => { p.x = G.lerp(x0, x1, q); p.y = G.lerp(y0, y1, q) - Math.sin(q * 3.14) * (kind === 'spear' ? 12 : 34); p.q = q; }); p.d = 0; }
async function play(q) {
  if (q.t === 'plan') { G.audio.play('guard'); for (const g of q.tg) { const v = U.get(g.id); v.shv = g.sh; } await wait(260); return; }
  if (q.t === 'pet') {
    petv.anim = 'attack'; G.audio.play('guard'); for (let f = 0; f < 6; f++) { petv.f = f; if (f === 3) for (const g of q.tg) { const v = U.get(g.id); if (g.heal != null) { v.hpv = g.hp; motes(v); num(v, '+' + g.heal, 'heal'); G.audio.play('heal'); } else if (g.d) { G.audio.play('hit'); hurt(g); } else { v.shv = g.sh; num(v, 'เกราะ ' + g.sh, 'heal'); } } await wait(90); }
    petv.anim = 'idle'; await wait(200); return;
  }
  if (q.t === 'soup') { for (const g of q.tg) { const v = U.get(g.id); v.hpv = g.hp; motes(v); num(v, '+' + g.heal, 'heal'); } await wait(320); return; }
  if (q.t === 'psn') { for (const g of q.tg) { const v = U.get(g.id); v.hpv = g.hp; if (g.up) rise(v); num(v, g.d, 'psn'); fx.push({ k: 'pois', x: v.hx, y: v.hy - 60, t: 0, d: .7 }); if (g.ko) { v.anim = 'ko'; v.f = 0; if (v.u.side) tween(500, z => { v.a = 1 - z; }); } } await wait(420); return; }
  if (q.t === 'flee') { G.audio.play('throw'); await Promise.all(q.ids.map(async id => { const v = U.get(id); say(v, v.u.bag ? 'หนีไปพร้อมถุง' : 'หนีไปแล้ว', 'bad'); v.run = true; await tween(620, z => { v.x = z * z * 260; v.a = 1 - Math.max(0, z - .5) * 2; }); v.hpv = 0; })); await wait(160); return; }
  const v = U.get(q.id), u = v.u, tg = q.tg.map(g => U.get(g.id)); v.wind = false; v.open = false;
  if (!u.side && q.sk) { say(v, R.JOBS[u.job].skill.name, 'skill'); fx.push({ k: 'cast', x: v.hx, y: v.hy, t: 0, d: .5 }); G.audio.play('guard'); await wait(240); }
  if (q.sk === 'flee') return;
  if (u.side && !['hit', 'snipe', 'poison'].includes(q.sk)) { say(v, R.INTENT[q.sk][0], q.sk === 'open' ? 'good' : 'bad'); await wait(200); }
  if (q.soft) { say(U.get(R.alive(b, 0)[0]?.id) || v, 'หอยอบช่วยรับแรง', 'good'); await wait(200); }
  if (q.self) { v.shv = q.self.sh; if (!q.tg.length) { G.audio.play('guard'); await wait(320); return; } }
  if (u.side && q.sk === 'wind') { v.wind = true; G.audio.play('warn'); await wait(420); return; }
  if (u.side && q.sk === 'pack') { G.audio.play('click'); await wait(380); return; }
  if (u.side && q.sk === 'open') { v.open = true; await wait(380); return; }
  if (q.heal) { await frames(v, 0, 2); const g = q.tg[0], w = tg[0]; w.hpv = g.hp; motes(w); num(w, '+' + g.heal, 'heal'); G.audio.play('heal'); await frames(v, 3, 5); v.anim = 'idle'; await wait(80); return; }
  if (!q.tg.length) return;
  const all = q.sk === 'slam', big = q.sk === 'heavy' || all || q.sk === 'pierce', sound = big ? 'big' : 'hit';
  const ranged = !u.side ? u.ranged : u.ranged || (u.boss && u.key === 'golem' && q.sk === 'snipe');
  if (ranged) {
    await frames(v, 0, 2, big ? 95 : 70); v.f = 3; const k = u.job === 'spear' ? 'spear' : u.key === 'shroom' ? 'spore' : u.job === 'heal' || u.key === 'golem' ? 'orb' : 'rock';
    const s = shot(v, tg[0], k); await wait(60); v.f = 4; await s; G.audio.play(sound); hurt(q.tg[0], big); await wait(80); v.f = 5; await wait(90);
  } else if (all) {
    await tween(300, z => { v.anim = 'attack'; v.f = 2; v.y = -Math.sin(z * 3.14) * 46; v.x = -z * 60 * sc; }); v.y = 0; v.f = 4; shake = 14; G.audio.play('big'); dust(v.hx - 120, v.hy, 26); for (const g of q.tg) hurt(g, true); await wait(300); await tween(240, z => { v.x = -(1 - z) * 60 * sc; });
  } else {
    const w = tg[0], gap = (u.boss ? 120 : 62) * (u.side ? 1 : -1), dx = w.hx + gap - v.hx, dy = w.hy - v.hy; v.anim = 'attack'; v.f = 0;
    await tween(190, z => { z = ease(z); v.x = dx * z; v.y = dy * z; v.f = z > .6 ? 2 : 1; });
    if (big) await wait(150); v.f = 3; await wait(55); v.f = 4; fx.push({ k: 'slash', x: w.hx + (u.side ? 10 : -10), y: w.hy - 52, s: u.side ? -1 : 1, t: 0, d: .2, big }); G.audio.play(sound); if (big) dust(w.hx, w.hy); hurt(q.tg[0], big); if (q.drain) { v.hpv = q.drain.hp; motes(v); num(v, '+' + q.drain.heal, 'heal'); } await wait(big ? 190 : 120); v.f = 5;
    await tween(200, z => { z = ease(z); v.x = dx * (1 - z); v.y = dy * (1 - z); });
  }
  v.x = v.y = 0; if (v.anim === 'attack') v.anim = 'idle'; await wait(90);
}

/* ---- วาด */
const screen = (x, y) => [((x - camx) * zoom + G.view.dw / 2) / G.view.dpr, (y - camy) * zoom / G.view.dpr];
B.update = dt => { t += dt; shake *= Math.pow(.001, dt); if (shake < .4) shake = 0; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d); };
B.draw = () => {
  const V = G.view, ch = $('#cmd').offsetHeight, ph = ch * V.dpr, avail = V.dh - ph; zoom = Math.max(1, Math.ceil(V.dw / 1000), Math.min(Math.floor(V.dw / 470) || 1, Math.round(avail / 390)));
  const c = G.begin(zoom), vw = V.dw / zoom; sc = Math.min(1.1, vw / 640); camx = 500 + (sc < .8 ? 12 : 0); { const a = avail / zoom; camy = a > 560 ? 560 - a : Math.max(0, 478 - a); } layout();
  const sx = shake && !G.reduced ? Math.round((Math.random() - .5) * shake) : 0, sy = shake && !G.reduced ? Math.round((Math.random() - .5) * shake * .6) : 0, ox = Math.round(camx - vw / 2) + sx, oy = Math.round(camy) + sy;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1c1426'; c.fillRect(0, 0, V.w, V.h); c.setTransform(1, 0, 0, 1, -ox, -oy); c.drawImage(G.img['scene' + B.scene], 0, 0); if (camy < 0) { const up = G.img['sky' + B.scene]; if (up) { c.fillStyle = '#070a24'; c.fillRect(0, camy - 8, 1000, 8 - camy); c.drawImage(up, 0, -up.height); } else { c.save(); c.scale(1, -1); c.drawImage(G.img['scene' + B.scene], 0, 0); c.restore(); }      // จอตั้ง: กลางคืนต่อฟ้าขึ้นไป กลางวันพลิกแนวไม้
    const g = c.createLinearGradient(0, camy, 0, 30); g.addColorStop(0, up ? 'rgba(20,16,34,.6)' : 'rgba(20,16,34,.92)'); g.addColorStop(1, 'rgba(20,16,34,0)'); c.fillStyle = g; c.fillRect(0, camy - 4, 1000, 34 - camy); }
  if (B.scene === 0) { c.fillStyle = 'rgba(214,246,232,.5)'; for (let i = 0; i < 16; i++) { const x = (i * 137 + t * 14) % 1000, y = 250 + (i * 53) % 38; c.fillRect(x | 0, y, 10 + i % 3 * 5, 1); } }
  if (B.scene === 3 || B.scene === 1) for (let i = 0; i < 22; i++) { const x = (i * 97 + Math.sin(t * .4 + i) * 26 + 1000) % 1000, y = 120 + (i * 61) % 300 + Math.cos(t * .5 + i * 2) * 16, f = Math.max(0, Math.sin(t * 1.4 + i)); c.globalAlpha = f; c.fillStyle = '#d8ffc0'; c.fillRect(x | 0, y | 0, 2, 2); G.glow(c, x, y, 7, '150,255,190', f * .6); c.globalAlpha = 1; }
  if (GLOW[B.scene]) for (const [x, y, r, lamp] of GLOW[B.scene]) { const f = lamp ? .5 : .5 + .12 * Math.sin(t * 9 + x); G.glow(c, x, y, r, '255,150,50', f); if (!lamp) G.glow(c, x, y + 130, 150, '255,140,50', f * .8); }
  const L = [...U.values()].filter(v => v.a > 0);
  c.fillStyle = 'rgba(16,14,40,.36)'; for (const v of L) { const w = v.u.boss ? 92 : v.u.key === 'toad' ? 40 : 30; c.globalAlpha = v.a; c.beginPath(); c.ellipse(v.hx + v.x + 6, v.hy, w, w * .28, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (petv) { const x = 500 - 300 * sc, y = 392; c.beginPath(); c.ellipse(x + 4, y, 26, 8, 0, 0, 7); c.fill(); if (b.pw >= 100) G.glow(c, x, y - 28, 46, '120,255,210', .5 + .3 * Math.sin(t * 4)); G.spr(c, 'battle', `${petv.key}.${petv.anim}.${petv.anim === 'idle' ? Math.floor(t * 3) % 4 : petv.f}`, x, y); }
  if (pin && U.get(pin)) { const v = U.get(pin), r = 1 + Math.sin(t * 6) * .06, w = (v.u.boss ? 100 : 42) * r; c.strokeStyle = '#ffd24a'; c.lineWidth = 2; c.beginPath(); c.ellipse(v.hx, v.hy, w, w * .3, 0, 0, 7); c.stroke(); }
  for (const v of L.sort((p, q) => (p.hy + p.y) - (q.hy + q.y))) {
    let k = v.anim, f = v.f; if (v.u.hp > 0 || busy) { if (k === 'idle') { f = Math.floor(t * 3.2 + v.ph) % 4; if (v.wind) { k = 'attack'; f = 2; } else if (v.open) { k = 'hurt'; f = 0; } else if (v.run || v.it === 'flee') { k = 'run'; f = Math.floor(t * 12 + v.ph) % 6; } else if (v.it === 'pack') { k = 'pack'; f = Math.floor(t * 3 + v.ph) % 4; } } } else if (v.u.gone) { k = 'run'; f = Math.floor(t * 12) % 6; } else k = 'ko', f = 0;
    const x = v.hx + v.x + (v.wind ? Math.round(Math.sin(t * 40)) : 0), y = v.hy + v.y; c.globalAlpha = v.a; if (v.wind) G.glow(c, x, y - 60, 60, '255,90,50', .5 + .3 * Math.sin(t * 9)); c.globalAlpha = v.a;
    { const id = `${v.u.key}${v.u.key === 'civet' && !v.u.bag ? 0 : ''}.${k}.${f}`; if (R.seen(b, v.u) || v.flash) put(c, id, x, y, v.flash); else { G.shade(c, sheetOf(id), id, x, y); } } c.globalAlpha = 1;
    if (v.shv > 0) { const r = v.u.boss ? 118 : 50; c.strokeStyle = 'rgba(150,236,255,.85)'; c.fillStyle = 'rgba(110,210,255,.16)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y - (v.u.boss ? 62 : 44), r, r * (v.u.boss ? .72 : 1.06), 0, 0, 7); c.fill(); c.stroke(); }
  }
  for (const f of fx) draw(c, f);
  G.end(zoom); if (B.cmd !== ch) document.body.style.setProperty('--cmd', (B.cmd = ch) + 'px'); tags();
};
function draw(c, f) {
  if (f.t < 0) return; const q = f.t / f.d, X = Math.round(f.x), Y = Math.round(f.y);
  if (f.k === 'bit') { c.fillStyle = f.c; c.fillRect(Math.round(f.x + f.vx * f.t), Math.round(f.y + f.vy * f.t + 200 * f.t * f.t), 3, 3); }
  else if (f.k === 'ring') { c.strokeStyle = `rgba(255,250,220,${1 - q})`; c.lineWidth = 3; c.beginPath(); c.ellipse(X, Y, 8 + q * 26, 8 + q * 26, 0, 0, 7); c.stroke(); }
  else if (f.k === 'puff') { c.globalAlpha = .75 * (1 - q); c.fillStyle = '#e6d3ac'; const r = 6 + q * 14; c.beginPath(); c.ellipse(X + f.vx * f.t, Y - q * 14, r, r * .7, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (f.k === 'mote') { c.fillStyle = q < .5 ? '#ccfce6' : '#62dcbe'; const y = Y - q * 44; c.fillRect(X - 1, y - 4 | 0, 3, 9); c.fillRect(X - 4, y - 1 | 0, 9, 3); }
  else if (f.k === 'cast') { c.strokeStyle = `rgba(255,226,120,${1 - q})`; c.lineWidth = 3; c.beginPath(); c.ellipse(X, Y, 16 + q * 46, 5 + q * 14, 0, 0, 7); c.stroke(); }
  else if (f.k === 'slash') { c.strokeStyle = `rgba(255,255,255,${1 - q * .7})`; c.lineWidth = f.big ? 11 : 6; const r = f.big ? 54 : 38, a = f.s > 0 ? -2.2 : Math.PI + 2.2; c.beginPath(); c.arc(X - 16 * f.s, Y, r, a, a + f.s * (.5 + q * 2.6), f.s < 0); c.stroke(); }
  else if (f.k === 'pois') { c.fillStyle = `rgba(190,120,230,${.8 * (1 - q)})`; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(X + Math.sin(i * 2.4) * 24, Y + 20 - q * 34 - i * 4, 4 + i % 3, 0, 7); c.fill(); } }
  else if (f.k === 'spear') { c.save(); c.translate(X, Y); c.rotate((f.q - .5) * .5); c.fillStyle = '#3b2028'; c.fillRect(-36, -3, 66, 6); c.fillStyle = '#d3aa68'; c.fillRect(-35, -2, 56, 4); c.fillStyle = '#e8f0ee'; c.beginPath(); c.moveTo(20, -6); c.lineTo(38, 0); c.lineTo(20, 6); c.fill(); c.restore(); }
  else if (f.k === 'rock') { c.fillStyle = '#2e3044'; c.beginPath(); c.arc(X, Y, 7, 0, 7); c.fill(); c.fillStyle = '#b3bab9'; c.beginPath(); c.arc(X - 1, Y - 1, 5, 0, 7); c.fill(); }
  else if (f.k === 'spore') { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#bd92d6' : '#6b4796'; c.beginPath(); c.arc(X + Math.sin(i * 2 + f.t * 20) * 10, Y + Math.cos(i * 3 + f.t * 16) * 8, 6 - i * .6, 0, 7); c.fill(); } }
  else if (f.k === 'orb') { G.glow(c, X, Y, 26, '110,255,210', 1); c.fillStyle = '#f4fff6'; c.beginPath(); c.arc(X, Y, 6, 0, 7); c.fill(); }
}
function tags() {
  const front = R.alive(b, 0)[0], W = innerWidth - (innerWidth <= 760 ? 36 : 46); $('#tags').classList.toggle('dense', R.alive(b, 1).length > (b.dark ? 1 : 2));
  for (const v of U.values()) {
    const u = v.u; if (!busy) { v.it = u.intent; v.tr = u.trait; } const H = u.boss ? 172 : { toad: 92, shroom: 92, heron: 132, pango: 98, bat: 122 }[u.key] || 112, [x, y0] = screen(v.hx + v.x, Math.max(camy + (u.boss ? 62 : 40), v.hy + v.y - H)), y = Math.max(y0, 52 + (v.th || 0)), hp = v.hpv ?? u.hp, e = v.tag; e.style.transform = `translate(${u.side && !u.boss ? Math.min(W, x) : x}px,${y}px) translate(-50%,-100%)`; e.hidden = hp <= 0 || v.a < .5;
    const lit = R.seen(b, u), k = [hp, u.intent, lit, busy, u.psn, u.mark, v.tr, front === u, pin === u.id, v.shv].join(); if (v.tk === k) continue; v.tk = k;
    e.querySelector('s').style.width = hp / u.max * 100 + '%'; e.querySelector('em').textContent = hp;
    e.querySelector('b').innerHTML = u.side ? (busy ? '' : !lit ? '<span class="int unk"><b>?</b><span>มองไม่เห็น</span></span>' : `<span class="int ${u.intent}">${pic(SIGN[u.intent])}<span>${R.INTENT[u.intent][0]}</span></span>`) : '';
    e.querySelector('.stt').innerHTML = [u.psn > 0 ? 'พิษ ' + u.psn : '', u.mark > 0 ? 'เครื่องหมาย ' + u.mark : '', v.tr ? `<span class="tr" title="${R.TRAIT[v.tr][0]}">${pic(TICON[v.tr])}<span>${R.TRAIT[v.tr][0]}</span></span>` : '', !u.side && front === u ? 'แนวหน้า' : '', bag(u)].filter(Boolean).join(' · '); v.th = e.offsetHeight;
  }
}
B.tap = (sx, sy) => {
  if (busy || b.over) return; let best = null;
  for (const v of U.values()) { if (v.u.hp <= 0) continue; const [x, y] = screen(v.hx, v.hy - (v.u.boss ? 60 : 45)), k = zoom / G.view.dpr, d = Math.hypot((sx - x) / k / (v.u.boss ? 2 : 1), (sy - y) / k / 1.3); if (d < 52 && (!best || d < best[1])) best = [v, d]; }
  if (!best) return; const v = best[0];
  if (v.u.side) { pin = pin === v.u.id ? null : v.u.id; G.audio.play('click'); } else { const r = R.swapFront(b, v.u.id); if (r.ok) { G.audio.play('throw'); ui(); } else if (r.why) G.ui.toast(r.why); }
};
B.debug = () => ({ b, busy });
})();
