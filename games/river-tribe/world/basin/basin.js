/* ลุ่มน้ำ ฝั่งหน้าเกม: ออกจากป่าทางปากธาร ขอที่อยู่ในลุ่มน้ำ รับส่งของร่วม และวาดทาง ประตู ตลาด สะพาน ทีมของทุกหมู่บ้าน
   เดิน สู้ แคมป์ และหมอกใช้โค้ดเดียวกับป่า (world/world.js)  ตัวส่งข้อมูลเสียบจากข้างนอกด้วย B.use: เซิร์ฟเวอร์จริง (js/friends.js) หรือเพื่อนบ้านจำลอง (sim.js) */
(function () {
'use strict';
const G = window.G, X = G.world, Z = window.Basin, M = window.BASIN; if (!X || !Z || window.RIVER_BASIN === false) return;
const R = window.Rules, U = G.ui, V = G.village, K = X.kit, { $, el, wait, pic, play, toast, esc, card, ask } = K, N = Z.N, NN = N * N, { id, xy, dist, SITES, WORKS, GATES, SPEC } = Z, HERO = [[0, 0], [-.6, .2], [.2, -.6]];
const B = X.basin = X.lands.basin = { name: 'ลุ่มน้ำ', M, Z, dir: 'world/art/basin/', near: () => 0 }, me = () => X.own.basin, home = () => X.own.home, MOUTH = [17, 46];
let T = null, due = 0, busy = false, err = 0, props = null, art = null, lay = false, clock = 0, hint = new Float32Array(NN), guests = new Map(), greet = false, trunk = null, tk = 0, soonest = 0, dirty = false, goalAt = null;
/** t = { on() เมื่อส่งได้, ready(), look(), join(o), sync(q), leave(), ask(m), block(m), visit(c), invite() } ทุกคำสั่งคืน { ok, why } */
B.use = t => { T = t; due = 0; };
const mate = m => (me().mem || []).find(q => q.m === m), nameOf = m => { const q = mate(m); return q ? q.n : 'เพื่อนบ้านที่ย้ายไปแล้ว'; }, at = g => (me().mem || []).find(q => q.g === g), done = k => !!Z.workOf(me(), k).done, col = g => M.flag[g];

/* ---- ภาพ: โหลดเมื่อเข้าใกล้ปากธารครั้งแรก ไม่ถ่วงตอนเปิดเกม */
const need = () => props || (props = K.image(B.dir + 'things.webp').then(i => { G.img.basin = i; return true; }, () => { props = null; return false; }));
const paint = async () => { if (art) return true; const p = K.image(B.dir + 'water.webp'), t = new Promise((_, no) => setTimeout(no, 9000)); try { const [w, ok] = await Promise.race([Promise.all([p, need()]), t]); if (!ok) return false; B.mask = art = w; return true; } catch (e) { return false; } };
const fade = on => { $('#fade').classList.toggle('on', on); return wait(420); };

/* ---------------------------------------------------------------- เข้าออก */
/** สลับไปดูลุ่มน้ำ  คืน false เมื่อโหลดภาพไม่ได้ (ยังอยู่ที่เดิม) */
async function show() {
  if (X.view() === 'basin') return true; const S = K.S(); await fade(true); const ok = await paint(); if (K.S() !== S || document.body.dataset.mode !== 'village') { fade(false); return false; } if (!ok) { fade(false); toast('โหลดภาพลุ่มน้ำไม่ได้ ลองใหม่เมื่อสัญญาณดีขึ้น'); return false; }
  X.go('basin'); glimpse(true); people(); greet = true; due = 0; const w = me(), [x, y] = w.team ? [w.team.x, w.team.y] : w.gate; X.look(x, y); X.follow(); fade(false); return true;
}
/** ทีมเดินลอดประตูเข้ามา */
function walkIn() { const w = me(), [x, y] = w.gate, [a, b] = M.out[w.g], L = K.heroes(), p = K.pet(); L.forEach((h, i) => { h.x = x + .5 + a * (2.6 + i * .7); h.y = y + .5 + b * (2.6 + i * .7) + HERO[i][1] * .5; h.v = 3; h.to = [x + .5 + HERO[i][0], y + .5 + HERO[i][1]]; }); if (p) { p.x = x + .5 + a * 4.6; p.y = y + .5 + b * 4.6; p.v = 3.2; p.to = [x + 1.1, y + 1.1]; } K.follow(true); }
B.walkOff = (L, p) => { const [a, b] = M.out[me().g], [x, y] = me().gate; L.forEach((h, i) => { h.v = 3; h.to = [x + .5 + a * (3.4 - i * .5), y + .5 + b * (3.4 - i * .5)]; }); if (p) p.to = [x + .5 + a * 2, y + .5 + b * 2]; dirty = true; };
/** จัดทีมจากหมู่บ้านออกมาทางประตูของเราเลย */
B.leave = async () => { U.refresh(true); play('done'); if (await show()) { K.herd(); K.crew(); walkIn(); K.hud(); } K.save(); };
B.enter = async () => { const w = me(); if (!w.id) return; play('click'); await show(); };
B.exit = async () => { if (K.busy() && !K.walking()) return; if (K.walking()) K.walking().stop = true; await fade(true); if (X.bt() || K.busy() && !K.walking()) return void fade(false); X.home(); fade(false); due = Math.min(due, 1500); };

/* ปากธาร: ทางออกจากป่าฝั่งใต้ */
const near = () => { const t = home() && home().team; return !!t && Math.max(Math.abs(t.x - MOUTH[0]), Math.abs(t.y - MOUTH[1])) <= 1; };
B.atMouth = () => near() ? 1 : 0;
B.mouth = (c, L, q) => { const w = home(); if (!w.seen[MOUTH[1] * N + MOUTH[0]] && !w.team) return; need(); if (!G.img.basin || !w.seen[MOUTH[1] * N + MOUTH[0]]) return; q.put('basin', 'gate~', MOUTH[0] - .6, MOUTH[1] + .5, 0); };
B.mouthMark = (put, live) => { const w = home(), s = w && w.seen[MOUTH[1] * N + MOUTH[0]]; put('mouth', live && !near(), MOUTH[0] + .5, MOUTH[1] + .5, 3.4, s ? 'ปากธาร ออกไปลุ่มน้ำ' : 'ปากธารอยู่ทางนี้', s ? 'good' : 'fogy'); };
B.mouthHud = (on, P) => { if (!near()) return; P.querySelector('.do').prepend(el('button', 'btn go', 'ออกไปลุ่มน้ำ')); P.querySelector('.do').firstChild.id = 'a-out'; on('#a-out', cross); };
X.lands.home.tap = (px, py, x, y) => { const w = home(); if (!w || !w.team || !w.seen[MOUTH[1] * N + MOUTH[0]] || Math.abs(x - MOUTH[0]) > 1 || Math.abs(y - MOUTH[1]) > 1) return false; if (near()) cross(); else K.propose(...MOUTH, false, cross, 'ไปปากธาร'); return true; };
async function cross() {
  if (K.busy() || !near()) return; const S = K.S(), w = me(); if (!w.id && !await seat()) return; if (K.S() !== S || !w.id || !near()) return; const first = !w.cv;
  if (!await show()) return; if (!Z.cross(home(), w)) return; K.herd(); K.crew(); walkIn(); K.fogSync(); glimpse(true); K.hud(); K.save(); play('win'); if (first) setTimeout(() => toast('ถึงลุ่มน้ำแล้ว ครั้งหน้าจัดทีมมาที่นี่ได้เลย ไม่ต้องเดินผ่านป่า', 'gd'), 900);
}

/* ---- ขอที่อยู่ */
let late = null, asking = false;      // คำขอที่นั่งที่ปิดหน้าต่างไปก่อนได้คำตอบ
const look = async () => { if (asking) return null; asking = true; try { if (late) await late; return await T.look(); } finally { asking = false; } };
const seats = q => `มีคนแล้ว ${q.n} จาก 8 หลัง`;
/** เลือกลุ่มน้ำ  คืน true เมื่อได้ที่แล้ว */
async function seat(again) {
  if (!T) { card('<h2>ลุ่มน้ำต้องเล่นออนไลน์</h2><p class="c">เป็นแผนที่ที่หมู่บ้านแปดหลังใช้ร่วมกัน เปิดเกมจากเว็บจริงแล้วเดินมาที่ปากธารอีกครั้ง</p>', [['เข้าใจแล้ว', null, 'go']]); return false; }
  if (!await T.ready()) return false; const q = await look(); if (!q) return false; if (!q.ok) { play('no'); toast(q.why); return false; } if (q.in) { const r = await T.join({}); if (r.none && !again) return seat(true); if (!r.ok) { play('no'); toast(r.why); return false; } take(r, null); return true; }
  return new Promise(res => {
    const list = q.list || []; U.modal(`<div class="dlg wood"><div class="hd"><h2>ลุ่มน้ำที่ใช้ร่วมกัน</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><p>หมู่บ้านแปดหลังอยู่รอบแผนที่ผืนเดียวกัน ทาง สะพาน และตลาดที่ใครสร้างไว้ ทุกคนใช้ได้</p><p class="tiny">เพื่อนร่วมลุ่มน้ำเห็นชื่อ ทาง แคมป์ และทีมของคุณ แต่เข้าหมู่บ้านคุณไม่ได้จนกว่าจะเป็นเพื่อนบ้านกันทั้งสองฝ่าย ย้ายออกเมื่อไรก็ได้</p><div class="opt">${list.map((b, i) => `<button data-i="${i}"><b>ไปอยู่กับ${b.who.map(esc).join(' ')}</b><small>${seats(b)}</small></button>`).join('')}<button data-o="1"><b>${list.length ? 'หาลุ่มน้ำอื่นให้' : 'เริ่มเลย แล้วเปิดรับคนอื่น'}</b><small>เพื่อนมาอยู่ด้วยได้ก่อน ประตูที่ว่างเปิดให้คนอื่นที่เล่นอยู่</small></button><button data-o="0"><b>เฉพาะเพื่อนกับคนที่ชวน</b><small>ประตูที่ว่างรอเพื่อน เล่นคนเดียวก่อนก็ได้ครบทุกอย่าง</small></button></div><p id="m-e" class="err" role="alert"></p></div>`);
    let over = false; const out = v => { over = true; U.shut(); res(v); }; $('#m-x').onclick = () => { play('click'); out(false); };
    const go = async o => { play('click'); for (const e of document.querySelectorAll('#modal .opt button')) e.disabled = true; const j = T.join(o); late = j.then(r => over && r.ok ? T.leave() : 0).catch(() => 0); const r = await j; if (over) return;      // ปิดหน้าต่างไปแล้ว ไม่เอาที่นั่งนี้ (late คืนให้)
      if (!r.ok) { play('no'); $('#m-e').textContent = r.why; for (const e of document.querySelectorAll('#modal .opt button')) e.disabled = false; return; } take(r, null); out(true); };
    for (const e of document.querySelectorAll('#modal [data-i]')) e.onclick = () => go({ id: list[+e.dataset.i].id, open: list[+e.dataset.i].open ? 1 : 0 }); for (const e of document.querySelectorAll('#modal [data-o]')) e.onclick = () => go({ open: +e.dataset.o });
  });
}

/* ---------------------------------------------------------------- รับส่งกับลุ่มน้ำ */
const work_ = w => dirty || w.q.length || w.qs.length || w.h.length;
/** ที่ยืนของทีมกับแคมป์ที่ลุ่มน้ำรู้ล่าสุด  ต่างจากตอนนี้เมื่อไรถือว่ายังมีเรื่องต้องส่ง */
const stand = w => JSON.stringify([w.team && [w.team.x, w.team.y], w.camp]), told = new WeakMap();
const pending = w => work_(w) || told.has(w) && told.get(w) !== stand(w);
/** ส่งสิ่งที่ทำแล้วรับของคนอื่น  ส่งซ้ำได้ผลเดิม คำตอบหายจึงแค่ส่งใหม่ */
async function sync() {
  const w = me(); if (!T || !w || !w.id || busy || T.on && !T.on()) return false; busy = true; const q = Z.outbox(w), had = dirty, at_ = stand(w); dirty = false; let r; try { r = await T.sync(q); } catch (e) { r = { ok: false, off: true }; } busy = false; if (me() !== w || w.id !== q.id) return false;
  if (!r.ok) { dirty = dirty || had; if (r.gone && X.bt()) { due = 3000; return false; } if (r.gone) { evict(r); return false; } err = Math.min(err + 1, 5); due = 2e4 * 2 ** (err - 1); return false; }
  err = 0; told.set(w, at_); due = dirty ? 6000 : Math.max(5, r.next || 60) * 1000; soonest = clock + 6; take(r, q); return true;
}
/** ส่งโดยเร็ว แต่ไม่ถี่กว่าหกวินาที */
const soon = (now = false) => { dirty = true; due = Math.min(due, now ? 0 : Math.max(0, (soonest - clock) * 1000)); };
/** หน้ากำลังถูกพับหรือปิด: ส่งที่ค้างไว้ทันที */
B.flush = () => { const w = me(); if (w && w.id && T && pending(w)) sync(); };
/** ตัวตนออนไลน์หายไปจากเครื่องนี้: ที่นั่งในลุ่มน้ำหายตาม แต่สิ่งที่ค้นพบแล้วยังอยู่ */
B.quit = () => { const w = me(); if (!w || !w.id) return; Z.evict(w); dirty = false; guests.clear(); X.home(); };
B.arrive = () => { const w = me(); if (work_(w)) soon(); };
const say = e => ({ join: () => `ย้ายมาอยู่${GATES[e.a]}`, gift: () => 'ส่งของช่วย' + WORKS[e.a].name, open: () => `วางไม้ชิ้นสุดท้าย ${WORKS[e.a].name}ใช้ได้แล้ว`, plank: () => 'เติมแผ่นชื่อที่' + WORKS[e.a].name, beat: () => 'ไล่' + Z.FOES[e.a].name + 'ไปแล้ว', link: () => 'ต่อถนนเกวียนจาก' + GATES[e.a] + 'ถึงตลาดแล้ว' }[e.k] || (() => ''))();
function take(r, sent) {
  const w = me(), o = Z.merge(w, r, sent); if (X.view() === 'basin') { glimpse(); K.herd(); if (o.moved && w.team) { if (K.walking()) K.walking().stop = true; K.place(w.team.x, w.team.y); } people(); } trunk = null;
  const b = Object.entries(o.back).filter(q => q[1]); if (b.length) toast('ได้คืน ' + b.map(([k, n]) => R.RES[k] + ' ' + n).join(' และ ') + (o.lim ? ' วันนี้ปูครบ 600 ช่องแล้ว พรุ่งนี้ปูต่อได้' : ' เพราะมีคนทำไปก่อนแล้ว'), 'gd');
  for (const q of o.thx || []) { play('win'); toast(WORKS[q.k].name + 'เสร็จแล้ว ขอบคุณที่ช่วย ' + K.gains(q.gain), 'gd'); }
  const L = o.news.map(e => [nameOf(e.m), say(e), e.k]).filter(q => q[1]), use = o.use.filter(q => mate(q[0])); if (X.view() === 'basin' && (L.length || use.length)) {
    if (greet && L.length + use.length > 1 && $('#modal').hidden && !X.bt()) { const top = [...use.slice(0, 1).map(([m, n]) => [nameOf(m), `เดินบนทางของคุณ ${n} ช่อง`]), ...L.reverse().sort((a, c) => (c[2] === 'open') - (a[2] === 'open'))].slice(0, 3); card(`<h2>ข่าวในลุ่มน้ำ</h2><div class="nws">${top.map(q => `<div class="pp"><span class="grow"><b>${esc(q[0])}</b><small>${esc(q[1])}</small></span></div>`).join('')}</div>`, [['ไปต่อ', null, 'go']]); }
    else if (L.length) toast(L.at(-1)[0] + ' ' + L.at(-1)[1], L.at(-1)[2] === 'open' ? 'gd' : ''); else toast(nameOf(use[0][0]) + ' เดินบนทางของคุณ', 'gd');
  } greet = false; K.hud(); U.refresh(true); K.save(); linked();
}
/** ถนนเกวียนจากประตูเราถึงตลาดครั้งแรก: บอกว่าได้อะไร แล้วเปิดตลาดได้ทันที */
function linked() {
  const w = me(); if (!w.net || w.thx.link || X.view() !== 'basin' || X.bt() || !$('#modal').hidden || !Z.linksOf(w).includes(w.g)) return; w.thx.link = 1; play('win'); const ok = Z.shop(w).ok;
  card(`<h2>ถนนเกวียนถึงตลาดแล้ว</h2><p class="c">${ok ? 'ต่อไปนี้ค้าขายได้จากหมู่บ้าน ไม่ต้องพาทีมมา กดสำรวจแล้วเลือกเปิดตลาด' : 'ตลาดซ่อมเสร็จเมื่อไร ค้าขายได้จากหมู่บ้านโดยไม่ต้องพาทีมมา'}</p><p class="c">ผู้คนจาก${GATES[w.g]}เอา${R.RES[SPEC[w.g]]}ไปขายที่ตลาดได้แล้ว</p>`, ok ? [['เปิดตลาด', market, 'go'], ['เดินต่อ']] : [['ไปต่อ', null, 'go']]); K.save();
}
function evict() { const w = me(), back = Z.evict(w); dirty = false; guests.clear(); if (X.view() === 'basin') X.home(); K.save(); U.refresh(true); card(`<h2>ประตูของคุณในลุ่มน้ำว่างแล้ว</h2><p class="c">ไม่ได้แวะมานาน ลุ่มน้ำจึงให้ประตูกับหมู่บ้านอื่น ทางที่คุณปูไว้ยังอยู่ สมบัติและเครื่องมือที่เจอแล้วยังเป็นของคุณ เดินไปที่ปากธารเพื่อหาลุ่มน้ำใหม่ได้</p>${back.wood || back.stone ? `<p class="c">ได้คืน ไม้ ${back.wood} หิน ${back.stone}</p>` : ''}`, [['เข้าใจแล้ว', null, 'go']]); }
B.wake = () => { due = Math.min(8000, Math.max(due, 1500)); err = 0; guests.clear(); hint.fill(0); lay = false; greet = true; tk = 0; goalAt = null; };
B.tick = (dt, live) => {
  clock += dt; const w = me(); if (!w) return; if (X.view() === 'basin') { stroll(dt); if ((tk -= dt) < 0) { tk = 1; if (lay) trunk = Z.trunk(w); goalAt = w.id && w.team ? Z.aim(w) : null; } }
  if (!w.id || !T || busy || document.hidden || !(X.view() === 'basin' || pending(w) || !w.net)) return; if (X.view() !== 'basin' && !err && w.net) due = Math.min(due, 5000); if ((due -= dt * 1000) <= 0) sync();
};

/* ---- มองทะลุหมอก: ทางของทุกคนเห็นชัด รอบ ๆ เห็นราง ๆ */
function glimpse(all) {
  const w = me(), h = new Float32Array(NN), dot = (x, y, r, v) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X_ = x + a, Y = y + b; if (X_ >= 0 && Y >= 0 && X_ < N && Y < N) { const i = Y * N + X_, k = a || b ? v : 1; if (h[i] < k) h[i] = k; } } };
  for (let i = 0; i < NN; i++) if (w.road[i]) dot(i % N, i / N | 0, 1, .62); for (const g of M.gates) dot(...g, 2, .8); for (const q of w.pals) for (const p of [q.camp, q.team && [q.team.x, q.team.y]]) if (p) dot(...p, 2, .8);
  const was = hint; hint = h; const L = []; for (let i = 0; i < NN; i++) if (all || h[i] > was[i] && !w.seen[i]) L.push(i); if (X.view() === 'basin') { if (all || w.pals.length && L.length > 900) K.fogSync(); else K.reveal(L); }
}
B.hint = i => hint[i]; B.start = () => { if (me()) glimpse(); };

/* ---------------------------------------------------------------- ทีมของเพื่อน เดินตามเส้นที่เดินไปจริง */
function people() {
  const w = me(), on = new Set();
  for (const p of w.pals) {
    if (!p.team) continue; on.add(p.m); const t = p.team, key = t.l.join() + t.pet; let g = guests.get(p.m); const P = [[t.x, t.y]]; for (let i = t.p.length - 1; i >= 0; i--) { const [a, b] = Z.D4[Z.DIR.indexOf(t.p[i])]; P.unshift([P[0][0] - a, P[0][1] - b]); }
    if (!g || g.key !== key) { g = { key, m: p.m, way: [], end: P[0], A: t.l.map((k, i) => K.actor(k, P[0][0] + .5 + HERO[i][0], P[0][1] + .5 + HERO[i][1], { guest: 1 })) }; if (t.pet) g.A.push(K.actor(t.pet, P[0][0] + 1.1, P[0][1] + 1.1, { pet: 1, guest: 1 })); guests.set(p.m, g); }
    let i = -1; P.forEach((q, k) => { if (q[0] === g.end[0] && q[1] === g.end[1]) i = k; }); if (i < 0) { i = 0; g.A.forEach((a, k) => { const o = HERO[k] || [.6, .6]; a.x = P[0][0] + .5 + o[0]; a.y = P[0][1] + .5 + o[1]; a.to = null; }); } g.way = P.slice(i + 1); g.end = P.at(-1); g.v = Math.max(2.6, Math.min(6.4, g.way.length / 16)); g.on = t.on; g.ago = t.ago; g.f = p.f;
  }
  for (const m of [...guests.keys()]) if (!on.has(m)) guests.delete(m);
}
function stroll(dt) { for (const g of guests.values()) { const L = g.A[0]; if (!L.to && g.way.length) { const [x, y] = g.way.shift(), o = [L.x, L.y]; L.v = g.v; L.to = [x + .5, y + .5]; g.A.slice(1).forEach((a, i) => { a.v = g.v * 1.06; a.to = [(g.p || o)[0] + (i - .5) * .5, (g.p || o)[1] - (i - .5) * .5]; }); g.p = o; } for (const a of g.A) { K.go(a, dt); a.z += (X.z(a.x, a.y) - a.z) * Math.min(1, dt * 14); } } }

/* ---------------------------------------------------------------- วาด */
const HOT = [255, 224, 120];
/** ทางดิน ถนนเกวียน สะพานใหญ่ และธงของคนปู  คืน true = วาดแล้ว */
B.path = (c, L, x, y, m, cl, px, py) => {
  const w = me(), i = y * N + x, cart = w.cart[i], ax = (m & 5) && !(m & 10) ? '~' : ''; if (!G.img.basin) return false; const own = w.net ? w.net.own[i] & 127 : 0, q = own && (x + 2 * y) % 9 === 0 && cl === '.' && mate(own); if (q) L.push([x + y + .3, () => { G.spr(c, 'basin', 'flag_s', px + 14, py - 8); G.spr(c, 'basin', 'flag.' + q.g, px + 14, py - 8); }]);
  if (cl === 'v') { const [a, b] = G.iso(x + .5, y + .5); L.push([x + y + .2, () => G.spr(c, 'basin', 'big' + ax, a, b)]); return true; } if (cl === 'w') { if (!cart) return false; const [a, b] = G.iso(x + .5, y + .5); L.push([x + y + .2, () => G.spr(c, 'basin', 'cartw' + ax, a, b)]); return true; }
  if (!cart) return false; G.spr(c, 'basin', 'cart' + m, px, py); return true;
};
/** ลานข้างรัง: พื้นแห้งที่ใกล้ที่สุดด้านหน้า ไม่ทับน้ำหรือทางเดิน */
const yards = {}, yard = (k, [x, y]) => { if (yards[k]) return yards[k]; let b = null; for (let v = 0; v < 5; v++) for (let u = -1; u < 5; u++) { const X_ = x + u, Y = y + v, d = Math.abs(u - 2) + Math.abs(v - 2); if (u + v < 2 || !'.h'.includes(Z.cell(X_, Y)) || Z.solid(X_, Y) || Z.isTree(Z.ENT.get(id(X_, Y)))) continue; if ([[1, 0], [0, 1], [1, 1]].some(([p, q]) => Z.wet(Z.cell(X_ + p, Y + q)))) continue; if (!b || d < b[2]) b = [X_ + .5, Y + .5, d]; } return yards[k] = b || [x + 2.1, y + 2.5]; };
B.draw = (c, L, { put, on, A }) => {
  const w = me(), t = K.t(); if (!G.img.basin) return;
  M.gates.forEach(([x, y], g) => { const [a, b] = M.out[g], X_ = x + .5 + a * 1.4, Y = y + .5 + b * 1.4, q = at(g); if (q) { put('basin', 'gate', X_, Y, a < 0 ? -.4 : .4); put('basin', 'flag.' + g, x + .5 + a * .7, y - .9, 0, false); put('basin', 'hut', x + .5 + a * 3.8, y - 1.6); put('basin', 'hut~', x + .5 + a * 4.4, y + 2.6); } else { put('basin', 'gate0', X_, Y, a < 0 ? -.4 : .4); put('basin', 'keeper.' + (Math.floor(t * 2.4 + g) % 4), x + .5 + a * .9, y - .6, 0, false); } });
  for (const b of M.big) { b.ends.forEach(([x, y], i) => put('basin', 'post' + (b.tiles[0][1] === b.tiles[1][1] ? '~' : ''), x + .5, y + .5, i ? .3 : -.3)); if (!done(b.id)) for (const [x, y] of b.tiles) { const [px, py] = G.iso(x + .5, y + .5); if (on(px, py)) L.push([x + y + .2, () => { c.globalAlpha = .75; G.spr(c, 'basin', 'scaf' + (b.tiles[0][1] === b.tiles[1][1] ? '~' : ''), px, py); c.globalAlpha = 1; }]); } }
  for (const [k, f] of Object.entries(Z.FOES)) if (f.lair && Z.alive(w, k) && Z.seen(w, ...f.at)) { put('things', 'den', f.at[0] - 1.4, f.at[1] - 1.6); const [x, y] = yard(k, f.at); put('world', 'camp', x, y); }
  for (const q of w.pals) if (q.camp) { const [x, y] = q.camp; put('things', 'tent.' + (Math.floor(t * 8 + q.m) % 4), x + .5, y + .5); put('basin', 'flag.' + q.g, x + 1.15, y + .1, 0, false); }
  const fight = X.bt() && w.team; for (const g of guests.values()) for (const a of g.A) { a.a = fight && dist([a.x, a.y], [fight.x, fight.y]) < 7 ? .3 : 1; A.push(a); }      // ทีมเพื่อนจางลงระหว่างศึก จะได้ไม่ปนกับศัตรู
  if (lay && trunk) for (const [x, y] of trunk.path) { const i = id(x, y); if (!Z.canPave(w, i)) continue; const [px, py] = G.iso(x, y); if (!on(px, py)) continue; G.diamond(c, x, y); c.fillStyle = `rgba(${HOT},${.3 + .14 * Math.sin(t * 4)})`; c.fill(); }
};
const LOOK = { shrineN: 46, shrineS: 46, towerN: 40, towerS: 40, temple: 70, cave: 60, market: 60 };
B.site = (k, x, y, { c, L, put, on }) => {
  if (!G.img.basin) return; const w = me(), f = w.found[k], [sh, key] = k === 'market' ? ['basin', done('market') ? 'market1' : 'market0'] : k === 'temple' ? ['basin', 'temple'] : k === 'cave' ? ['things', 'cave'] : k.startsWith('tower') ? ['basin', f ? 'beacon1' : 'beacon0'] : ['things', f ? 'shrine1' : 'shrine']; put(sh, key, x, y, 1.2, true, LOOK[k]);
  if (f && SITES[k].bed) { const [px, py] = G.iso(x, y); if (on(px, py)) L.push([x + y + 99, () => G.glow(c, px, py - 38, 90, '120,255,210', .55 + .2 * Math.sin(K.t() * 2))]); }
};
/** โคมไฟตอนกลางคืน */
B.glow = (c, n) => { if (n <= .02 || !me()) return; const f = (x, y, h, r, a = 1) => { const [px, py] = G.iso(x, y); G.glow(c, px, py - h, r, '255,176,72', n * a * (.85 + .12 * Math.sin(K.t() * 3 + x))); }; M.gates.forEach(([x, y], g) => { if (at(g)) f(x + .5 + M.out[g][0] * 1.4, y + .5, 74, 34); }); if (done('market')) { const [x, y] = SITES.market.at; f(x + 1.6, y + .5, 50, 40); f(x + .5, y + 1.6, 50, 40); } for (const k of ['towerN', 'towerS']) if (me().found[k]) f(SITES[k].at[0] + .5, SITES[k].at[1] + .5, 104, 44); for (const q of me().pals) if (q.camp) f(q.camp[0] + .5, q.camp[1] + .5, -6, 40, .7); for (const b of M.big) for (const e of b.ends) f(e[0] + .5, e[1] + .5, 52, 22, .8); };

/* ---- ป้าย */
B.marks = (put, live) => {
  const w = me(); if (!w) return; M.gates.forEach(([x, y], g) => { const q = at(g); put('b_g' + g, live, x + .5 + M.out[g][0] * 1.4, y + .5 + M.out[g][1] * 1.4, 3.6, q ? (q.m === w.m ? 'ประตูหมู่บ้านเรา' : 'หมู่บ้าน' + esc(q.n)) + (q.ask ? '<i></i>' : '') : GATES[g], q ? 'good' : 'fogy'); });
  const pr = k => done(k) ? '' : ' ' + Math.floor(Z.part(k, Z.workOf(w, k).by) * 100) + '%'; put('b_mk', live, SITES.market.at[0] + .5, SITES.market.at[1] + .5, 3.4, WORKS.market.name + pr('market'), 'good'); for (const b of M.big) { const e = b.ends[0]; put('b_' + b.id, live && (done(b.id) ? false : hint[id(...e)] > 0 || w.seen[id(...e)] || !!goalAt && goalAt.name === WORKS[b.id].name), e[0] + .5, e[1] + .5, 2.4, WORKS[b.id].name + pr(b.id), 'good'); }
  for (const q of me().pals) { const g = guests.get(q.m); put('b_t' + q.m, live && g, ...(g ? [g.A[0].x, g.A[0].y] : [0, 0]), 1.7, esc(q.n) + (g && !g.on && g.f && g.ago > 3 ? ' หยุดพัก' : ''), 'pal'); put('b_c' + q.m, live && q.camp, ...(q.camp ? [q.camp[0] + .5, q.camp[1] + .5] : [0, 0]), 1.9, 'แคมป์' + esc(q.n), 'pal'); }
};
const box = (px, py, x, y, W, h) => { const [a, b] = G.iso(x, y); return Math.abs(px - a) < W && py < b + 10 && py > b - h; };
/** แตะของร่วม  คืน true เมื่อที่นี่จัดการแล้ว */
B.tap = (px, py) => {
  const w = me(); for (const g of guests.values()) for (const a of g.A) if (box(px, py, a.x, a.y, 18, 52)) return member(g.m), true;
  for (let g = 0; g < 8; g++) { const [x, y] = M.gates[g]; if (box(px, py, x + .5 + M.out[g][0] * 1.4, y + .5 + M.out[g][1] * 1.4, 62, 120)) { const q = at(g); if (q && q.m === w.m && w.team) { if (Z.atGate(w)) X.homeward(); else K.propose(...M.gates[g], false, X.homeward, 'กลับไปที่ประตู'); } else gate(g); return true; } }
  if (box(px, py, SITES.market.at[0] + .5, SITES.market.at[1] + .5, 84, 118)) return B.visit('market'), true;
  for (const b of M.big) if (!done(b.id) && [...b.tiles, ...b.ends].some(([x, y]) => box(px, py, x + .5, y + .5, 34, 40))) return B.visit(b.id), true;
  return false;
};
/** ไปที่งานร่วม ถึงแล้วเปิดการ์ด  ค้าขายจากไกลได้ถ้ามีถนนเกวียนจากประตูเรา */
B.visit = k => {
  const w = me(), open = () => k === 'market' && done('market') ? market() : work(k); if (Z.atWork(w) === k || k === 'market' && Z.shop(w).ok) return open(); if (!w.team) return k === 'market' && done(k) ? toast('ต้องมีถนนเกวียนจากประตูเราถึงตลาด หรือพาทีมไปที่ตลาด') : work(k);
  const spots = k === 'market' ? [] : [M.big.find(b => b.id === k).ends[0]]; if (k === 'market') { const q = SITES.market, r = q.r + 1; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) spots.push([q.at[0] + a, q.at[1] + b]); if (lay && (trunk = Z.trunk(w))) spots.splice(0, 99, trunk.path.at(-1)); }
  const S = spots.filter(p => Z.kind(w, ...p)).sort((p, q) => dist(p, [w.team.x, w.team.y]) - dist(q, [w.team.x, w.team.y])), p = S.find(p => Z.plan(w, ...p)) || S[0] || spots[0]; K.propose(...p, false, open, 'ไปที่' + WORKS[k].name);
};

/* ---------------------------------------------------------------- แผงทีม */
B.key = () => [lay, w0(), w0() && done(w0()), me().net ? 1 : 0].join(); const w0 = () => Z.atWork(me()) || '';
B.hud = (on, P) => {
  const D = P.querySelector('.do'), k = Z.atWork(me()), add = (i, c, h) => { const e = el('button', c, h); e.id = i; D.prepend(e); return e; };
  add('a-lay', 'btn sec tog', pic('stone') + (lay ? 'ปูหินอยู่' : 'ปูหิน')).setAttribute('aria-pressed', lay); on('#a-lay', () => { lay = !lay; play('click'); trunk = lay ? Z.trunk(me()) : null; if (lay) { const o = trunk && !trunk.path.some(q => q[0] === me().team.x && q[1] === me().team.y) ? null : B.pave(); if (o && !o.ok) toast(o.why); U.tipOnce('b-lay', 'เปิดไว้แล้วเดินบนทางไหน ทางนั้นเป็นถนนเกวียน เส้นสีเหลืองคือทางสั้นสุดจากประตูเราถึงตลาด'); K.save(); } K.hud(); });
  if (k) { add('a-work', 'btn go', k === 'market' && done(k) ? 'เข้าตลาด' : done(k) ? 'ดูแผ่นชื่อ' : 'ช่วยสร้าง'); on('#a-work', () => { play('click'); B.visit(k); }); }
};
/** ปูหินช่องที่ทีมยืนอยู่ถ้าเปิดโหมดปูหินไว้ */
B.pave = () => { if (!lay) return null; const only = K.walking() && K.walking().only, at_ = me().team; if (only && !only.has(id(at_.x, at_.y))) return null; const o = Z.pave(me()); if (!o.ok) { lay = false; trunk = null; K.hud(); } else if (o.n) { const T_ = me().team; play('place'); K.dust(T_.x + .5, T_.y + .5, 5); dirty = true; linked(); } return o; };
/** ปูหินอยู่ และที่หมายอยู่บนเส้นเหลือง: เดินเข้าหาเส้นแล้วไปตามเส้น ปูเฉพาะช่องบนเส้น หินจึงพอดีกับที่บอกไว้ */
B.way = (x, y) => {
  const w = me(), t = lay && w.team && Z.trunk(w); if (!t || !t.left) return null; const P = t.path, T_ = [w.team.x, w.team.y], find = q => P.findIndex(p => p[0] === q[0] && p[1] === q[1]), to = find([x, y]); if (to < 0) return null; let i = find(T_), go = [];
  if (i < 0) { let b = null; for (const p of [...P].sort((p, q) => dist(p, T_) - dist(q, T_)).slice(0, 6)) { const L = Z.route(w, ...p); if (L && (!b || L.length < b.length)) { b = L; i = find(p); } } if (!b) return null; const c = b.findIndex(q => find(q) >= 0); go = b.slice(0, c + 1); i = find(go.at(-1)); }
  return { ...Z.tally(w, [...go, ...(i <= to ? P.slice(i + 1, to + 1) : P.slice(to, i).reverse())]), only: new Set(P.map(p => id(...p))) };
};
B.aim = () => goalAt;
B.stones = (P, only) => lay ? P.filter((q, n) => P.findIndex(p => p[0] === q[0] && p[1] === q[1]) === n && (!only || only.has(id(...q))) && !me().cart[id(...q)] && !Z.GATE_ID.includes(id(...q))).length * Z.cartCost(me()) : 0;

/* ---------------------------------------------------------------- การ์ด */
const dlg = (h, c = '') => { if ($('#modal').hidden) $('#toasts').replaceChildren(); U.modal(`<div class="dlg wood ${c}">${h}</div>`); const x = $('#m-x'); if (x) x.onclick = () => { play('click'); U.shut(); }; }, hd = t => `<div class="hd"><h2>${t}</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div>`, bind = (q, f) => { for (const e of document.querySelectorAll('#modal ' + q)) e.onclick = () => f(e); };
const chip = g => `<i class="chip" style="background:${col(g)}"></i>`, RES2 = ['wood', 'stone'];
/** งานร่วม: ใครให้ไปเท่าไร เหลืออีกเท่าไร และจะให้เท่าไร */
function work(k, give) {
  const w = me(), q = Z.workOf(w, k), W = WORKS[k], S = K.S(), there = Z.atWork(w) === k, by = { ...q.by, [w.m]: w.paid[k] || [0, 0] }, left = Z.room(k, by, w.m, q.done), sum = Z.sum(k, by), least = left.map(v => Math.min(LOT, v)), max = RES2.map((r, j) => S.res[r] < least[j] ? 0 : Math.min(left[j], S.res[r])); give = give || max.map((v, j) => Math.min(v, q.done ? j ? 0 : LOT : W.bonus[RES2[j]] ? Math.max(LOT, W.bonus[RES2[j]] - by[w.m][j]) : v)); give = give.map((v, j) => { v = Math.max(0, Math.min(max[j], v)); return v < least[j] ? 0 : v; });
  const names = Object.entries(q.by).filter(([, v]) => v[0] || v[1]).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]), bar = (r, j) => `<div class="need">${pic(r)}<i class="bar"><s style="width:${Math.min(1, sum[j] / W.need[r]) * 100}%"></s></i><b>${Math.min(sum[j], W.need[r])}/${W.need[r]}</b></div>`;
  const first = RES2.map((r, j) => Math.max(0, W.bonus[r] - by[w.m][j])), step = (r, j) => `<div class="give">${pic(r)}<b>${R.RES[r]}</b><button class="btn sec" data-d="${j},-10" ${give[j] ? '' : 'disabled'} aria-label="ลด${R.RES[r]}">−10</button><span>${give[j]}</span><button class="btn sec" data-d="${j},10" ${give[j] < max[j] ? '' : 'disabled'} aria-label="เพิ่ม${R.RES[r]}">+10</button><button class="btn sec" data-d="${j},999" ${give[j] < max[j] ? '' : 'disabled'}>สุด</button></div>${max[j] ? '' : `<p class="tiny">ส่ง${R.RES[r]}ครั้งละอย่างน้อย ${least[j]} ตอนนี้มี ${S.res[r]}</p>`}`;
  const can = give.some(v => v > 0);
  dlg(hd(W.name) + `<div class="sc"><p>${W.text}</p>${q.done ? `<p class="good">สร้างเสร็จแล้ว ใช้ได้ทุกหมู่บ้าน</p>${there && left.some(v => v) ? `<p class="tiny">แผ่นชื่อคือรายชื่อหมู่บ้านที่ช่วย จะเติมชื่อเราด้วยก็ได้ ไม่บังคับ${w.thx[k] ? '' : ' ครั้งแรกได้ชุดอาหาร 1 กับเหรียญ 30'}</p>` : left.some(v => v) ? '<p class="tiny">พาทีมมาที่นี่ถ้าอยากเติมชื่อเราในแผ่นชื่อ</p>' : ''}` : RES2.map(bar).join('')}${!q.done && first.some(v => v) ? `<p class="tiny">ของชุดแรกของแต่ละหมู่บ้านนับสามเท่า ของคุณยังเหลือสิทธิ์ ${RES2.map((r, j) => first[j] ? R.RES[r] + ' ' + first[j] : '').filter(Boolean).join(' กับ')}</p>` : ''}${names.length ? `<div class="names">${names.map(([m, v]) => `<span>${mate(+m) ? chip(mate(+m).g) : ''}${esc(+m === w.m ? 'คุณ' : nameOf(+m))}<small>ไม้ ${v[0]} หิน ${v[1]}</small></span>`).join('')}</div>` : '<p class="tiny">ยังไม่มีใครเริ่ม</p>'}${there && left.some(v => v) ? RES2.map((r, j) => left[j] ? step(r, j) : '').join('') : ''}</div><div class="act">${there ? left.some(v => v) ? `<button class="btn go" id="w-ok" ${can ? '' : 'disabled'}>${q.done ? 'เติมแผ่นชื่อของเรา' : 'ส่งของช่วยสร้าง'}</button>` : `<button class="btn" id="w-no">${q.done ? 'ปิด' : 'ครบแล้ว รอส่งถึงลุ่มน้ำ'}</button>` : `<button class="btn" id="w-no">${q.done ? 'ปิด' : 'พาทีมมาที่นี่เพื่อช่วยสร้าง'}</button>`}</div>`);
  bind('[data-d]', e => { const [j, d] = e.dataset.d.split(',').map(Number); play('click'); give[j] += d; work(k, give); }); bind('#w-no', () => { play('click'); U.shut(); });
  bind('#w-ok', () => { const o = Z.donate(w, k, { wood: give[0], stone: give[1] }); if (!o.ok) { play('no'); return toast(o.why); } U.shut(); play('done'); const [x, y] = k === 'market' ? SITES.market.at : M.big.find(b => b.id === k).tiles[0]; K.dust(x + .5, y + .5, 18); toast('ส่ง' + RES2.map((r, j) => o[r] ? R.RES[r] + ' ' + o[r] : '').filter(Boolean).join(' และ') + ' แล้ว', 'gd'); K.hud(); U.refresh(true); K.save(); soon(true); });
}
const LOT = Z.LOT; let sell = 'wood', buy = 'stone', amt = 20;
/** ตลาด: ขายอะไร เอาอะไร ได้เท่าไร */
function market() {
  const w = me(), S = K.S(), q = Z.shop(w), have = Object.keys(Z.POINT).filter(k => S.res[k] > 0 || Z.BASE.includes(k)); if (!q.ok) return toast('ต้องมีถนนเกวียนถึงตลาด หรือพาทีมไปที่ตลาด'); if (!have.includes(sell)) sell = 'wood'; if (!q.goods.includes(buy) || buy === sell) buy = q.goods.find(k => k !== sell);
  const base = Z.BASE.includes(sell), min = base ? LOT : 1, step = base ? 10 : 1, top = S.res[sell]; amt = Math.max(Math.min(min, top), Math.min(top, amt)); const got = Z.quote(q, sell, amt, buy), room = R.CAP[buy] - (S.res[buy] || 0), bad = top < min ? R.RES[sell] + 'มีไม่ถึง ' + min : got < 1 ? 'น้อยไป แลกไม่ได้สักชิ้น' : got > room ? 'คลัง' + R.RES[buy] + 'รับได้อีก ' + room : '';
  const pickR = (L, on, a) => `<div class="goods">${L.map(k => `<button data-${a}="${k}" aria-pressed="${k === on}">${pic(k)}<small>${R.RES[k]}</small></button>`).join('')}</div>`, other = q.links.filter(g => g !== w.g).length;
  dlg(hd('ตลาดเกาะกลาง') + `<div class="sc"><b>ขาย</b>${pickR(have, sell, 'a')}<b>เอา</b>${pickR(q.goods.filter(k => k !== sell), buy, 'b')}<div class="deal">${pic(sell)}<button class="btn sec" id="d-dn" ${amt > min ? '' : 'disabled'} aria-label="ลด">−</button><b>${amt}</b><button class="btn sec" id="d-up" ${amt < top ? '' : 'disabled'} aria-label="เพิ่ม">+</button><span>แลกได้</span>${pic(buy)}<b class="${bad ? 'bad' : 'good'}">${got}</b></div><p class="tiny ${bad ? 'bad' : ''}">${bad || `ได้คืน ${Math.round(q.rate * 100)}% ของราคา${other < 7 ? ' ต่อถนนเกวียนจากประตูอื่นถึงตลาดเพิ่มประตูละ 5%' : ''}`}</p><div class="links">${M.gates.map((p, g) => `<span class="${q.links.includes(g) ? 'on' : ''}">${chip(g)}${GATES[g]}<small>${R.RES[SPEC[g]]}</small></span>`).join('')}</div><p class="tiny">ประตูที่ต่อถนนเกวียนถึงตลาดแล้วเอาของขึ้นชื่อมาขาย${q.on ? ' ประตูเราต่อถึงแล้ว จึงค้าขายได้โดยไม่ต้องพาทีมมา' : ''}</p></div><div class="act"><button class="btn sec" id="d-pl">แผ่นชื่อ</button><button class="btn go" id="d-ok" ${bad ? 'disabled' : ''}>แลกเลย</button></div>`);
  bind('[data-a]', e => { sell = e.dataset.a; amt = Z.BASE.includes(sell) ? 20 : 1; play('click'); market(); }); bind('[data-b]', e => { buy = e.dataset.b; play('click'); market(); }); bind('#d-dn', () => { amt -= step; play('click'); market(); }); bind('#d-up', () => { amt += step; play('click'); market(); }); bind('#d-pl', () => { play('click'); work('market'); });
  bind('#d-ok', () => { const o = Z.trade(w, sell, amt, buy); if (!o.ok) { play('no'); return toast(o.why); } play('collect'); toast('ได้' + R.RES[buy] + ' ' + o.got, 'gd'); U.refresh(true); K.save(); market(); });
}
/** ประตู: ของใคร หรือว่างอยู่ */
function gate(g) {
  const q = at(g), w = me(); if (q && q.m !== w.m) return member(q.m); if (q) return map(); const L = Z.linksOf(w).includes(g);
  card(`<h2>${GATES[g]}</h2><p class="c">ประตูนี้ยังไม่มีเพื่อนบ้านให้ทัก คนที่ยืนอยู่คือผู้เฒ่าเฝ้าประตู เป็นตัวละครของเกม ไม่ใช่ผู้เล่น</p><p class="c">${L ? 'มีถนนเกวียนถึงตลาดแล้ว ' : 'ต่อถนนเกวียนจากที่นี่ถึงตลาด แล้ว'}ผู้เฒ่าจะเอา${R.RES[SPEC[g]]}ไปขายที่ตลาด</p>`, T && T.invite ? [['ชวนเพื่อนมาอยู่', () => T.invite(), 'go'], ['ปิด']] : [['ปิด']]);
}
/** เพื่อนร่วมลุ่มน้ำหนึ่งคน */
function member(m) {
  const q = mate(m), w = me(); if (!q) return; const n = esc(q.n), i = w.net ? w.net.own.reduce((a, v) => a + ((v & 127) === m), 0) : 0, act = async (f, ok, good) => { const r = await f; if (!r.ok) { play('no'); return toast(r.why); } play('done'); toast(good || ok, 'gd'); U.shut(); due = 0; };
  dlg(hd('หมู่บ้าน' + n) + `<div class="sc"><p>${chip(q.g)}${GATES[q.g]} ขึ้นชื่อเรื่อง${R.RES[SPEC[q.g]]}</p><p class="tiny">ปูทางไว้ ${i} ช่อง${q.team ? ' ทีมกำลังออกเดินอยู่' : ''}${q.f ? ' เป็นเพื่อนบ้านกันแล้ว' : ''}</p></div><div class="act">${q.f ? '<button class="btn go" id="b-go">แวะหมู่บ้าน</button>' : q.sent ? '<button class="btn" disabled>รออีกฝ่ายตอบ</button>' : `<button class="btn go" id="b-ask">${q.ask ? 'ตกลงเป็นเพื่อนบ้าน' : 'ขอเป็นเพื่อนบ้าน'}</button>`}<button class="btn sec" id="b-shut">ไม่อยากเจอ</button></div>`);
  bind('#b-go', () => { play('click'); U.shut(); T.visit(q.c, q.n); }); bind('#b-ask', e => { e.disabled = true; act(T.ask(m), q.ask ? 'เป็นเพื่อนบ้านกันแล้ว' : 'ส่งคำขอแล้ว รออีกฝ่ายตกลง'); });
  bind('#b-shut', () => { play('click'); U.shut(); ask('ไม่อยากเจอ' + n, 'จะไม่เห็นชื่อ ทีม และแคมป์ของกันอีก และจะไม่ถูกจับมาอยู่ลุ่มน้ำเดียวกันอีก ทางที่ปูไว้ยังใช้ได้', 'ตกลง', () => act(T.block(m), 'จะไม่เจอกันอีกแล้ว')); });
}
/** แผนที่รวมของลุ่มน้ำ: ทางของใครสีอะไร ใครอยู่ประตูไหน ทีมใครอยู่ตรงไหน */
function map() {
  const w = me(); if (!w.id) return; const H = 5, wd = 94 * H, h = 57 * H, d = 2, px = (x, y) => [(wd / 2 + (x - y) * H) * d, ((x + y - 40) * H / 2 + 8) * d], links = Z.linksOf(w);
  dlg(hd('แผนที่ลุ่มน้ำ') + `<div class="sc"><canvas id="b-map" width="${wd * d}" height="${h * d}" role="img" aria-label="แผนที่ลุ่มน้ำ"></canvas><p class="tiny">เส้นหนาคือถนนเกวียน เส้นบางคือทางดิน สีเขียวอ่อนคืองานที่ช่วยกันสร้าง แตะแผนที่เพื่อไปดูตรงนั้น</p><div class="list mems">${M.gates.map((p, g) => { const q = at(g), mine = q && q.m === w.m; return `<button class="pp" data-g="${g}">${chip(g)}<span class="grow"><b>${q ? mine ? 'หมู่บ้านเรา' : esc(q.n) : 'ว่าง'}</b><small>${GATES[g]}${links.includes(g) ? ' ถึงตลาดแล้ว' : ''}${q && q.team && !mine ? ' ทีมออกเดินอยู่' : ''}${q && q.ask ? ' <i class="good">ขอเป็นเพื่อนบ้าน</i>' : ''}</small></span></button>`; }).join('')}</div></div><div class="act"><button class="btn sec" id="b-out">ย้ายลุ่มน้ำ</button>${Z.shop(w).ok ? '<button class="btn go" id="b-mk">เปิดตลาด</button>' : ''}</div>`, 'wide');
  const cv = $('#b-map'), c = cv.getContext('2d'), tile = (x, y, f) => { const [a, b] = px(x + .5, y + .5), s = H * d; c.fillStyle = f; c.beginPath(); c.moveTo(a, b - s / 2); c.lineTo(a + s, b); c.lineTo(a, b + s / 2); c.lineTo(a - s, b); c.closePath(); c.fill(); }, COL = { '.': '#7fb354', h: '#9cc56a', r: '#93bd62', w: '#4d9dbd', v: '#3d4668', x: '#4b7a3a' };
  c.fillStyle = '#3f6b33'; c.fillRect(0, 0, cv.width, cv.height); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [a, b] = px(x, y); if (a < -9 || a > cv.width + 9 || b < -9 || b > cv.height + 9) continue; const s = w.seen[y * N + x], k = Z.cell(x, y); if (s || k === 'w' || k === 'v') { tile(x, y, COL[k]); if (!s) tile(x, y, 'rgba(110,130,150,.45)'); } else tile(x, y, k === 'x' ? '#5c7d62' : '#8ba08a'); }
  const own = i => { const q = w.net && mate(w.net.own[i] & 127); return q ? col(q.g) : '#e8d6a8'; }, dot = (x, y, r, f) => { const [a, b] = px(x + .5, y + .5); c.fillStyle = '#3b2028'; c.beginPath(); c.arc(a, b, (r + 1.4) * d, 0, 7); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(a, b, r * d, 0, 7); c.fill(); };
  // งานร่วมที่ยังไม่เสร็จเป็นข้าวหลามตัดสีเขียวอ่อน ไม่ซ้ำสีธงของใคร  ประตูว่างใช้สีของตัวเองแบบหม่น
  const block = (x, y) => { const [a, b] = px(x + .5, y + .5); for (const [r, f] of [[8, '#3b2028'], [6, '#b6f25c']]) { c.fillStyle = f; c.beginPath(); c.moveTo(a, b - r * d); c.lineTo(a + r * d, b); c.lineTo(a, b + r * d); c.lineTo(a - r * d, b); c.closePath(); c.fill(); } }, dull = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .45 + 84).toString(16).padStart(2, '0')).join(''), pct = k => Math.floor(Z.part(k, Z.workOf(w, k).by || {}) * 100) + '%';
  for (const big of [0, 1]) for (let i = 0; i < NN; i++) if (w.road[i]) { const [x, y] = xy(i), [a, b] = px(x + .5, y + .5); c.strokeStyle = big ? own(i) : '#3b2028'; c.lineWidth = ((w.cart[i] ? 3.4 : 1.6) + (big ? 0 : 1.8)) * d; c.lineCap = 'round'; for (const [p, q] of [[1, 0], [0, 1]]) if (Z.in_(x + p, y + q) && w.road[id(x + p, y + q)]) { const [e, f] = px(x + p + .5, y + q + .5); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); } }
  c.font = `700 ${12 * d}px Mali,"Noto Sans Thai",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; const tag = (x, y, t, up = 11) => { const [a, b] = px(x + .5, y + .5); c.lineWidth = 4 * d; c.strokeStyle = '#3b2028'; c.fillStyle = '#fff7e0'; const X_ = Math.max(c.measureText(t).width / 2 + 6, Math.min(cv.width - c.measureText(t).width / 2 - 6, a)); c.strokeText(t, X_, b - up * d); c.fillText(t, X_, b - up * d); };
  for (const k in WORKS) if (!done(k)) { const p = k === 'market' ? SITES.market.at : M.big.find(b => b.id === k).tiles[2]; block(...p); } for (const k in w.found) dot(...SITES[k].at, 4, '#b8f0dc'); M.gates.forEach((p, g) => { dot(...p, at(g) ? 6 : 4, at(g) ? col(g) : dull(col(g))); }); for (const q of w.mem || []) { const t = q.m === w.m ? w.team : q.team; if (t) dot(t.x, t.y, 5, '#fff7e0'), dot(t.x, t.y, 3, col(q.g)); }
  tag(...SITES.market.at, 'ตลาด' + (done('market') ? '' : ' ' + pct('market'))); for (const b of M.big) if (!done(b.id)) tag(...b.tiles[2], WORKS[b.id].name + ' ' + pct(b.id)); M.gates.forEach((p, g) => { const q = at(g); if (q) tag(...p, q.m === w.m ? 'เรา' : q.n); }); if (w.team) tag(w.team.x, w.team.y, 'ทีมเรา', [SITES.market.at, ...M.big.filter(b => !done(b.id)).map(b => b.tiles[2])].some(p => dist([w.team.x, w.team.y], p) < 12) || M.gates.some((p, g) => at(g) && dist(p, [w.team.x, w.team.y]) < 9) ? -20 : 11);
  cv.onclick = e => { const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * wd, b = (e.clientY - r.top) / r.height * h, p = (a - wd / 2) / H, q = (b - 8) / H * 2 + 40, x = (p + q) / 2, y = (q - p) / 2; play('click'); U.shut(); (async () => { if (await show()) X.look(x, y); })(); };
  bind('[data-g]', e => { play('click'); gate(+e.dataset.g); }); bind('#b-mk', () => { play('click'); market(); }); bind('#b-out', () => { play('click'); move(); });
}
function move() {
  ask('ย้ายไปลุ่มน้ำอื่น', 'ทางและสะพานที่คุณสร้างยังอยู่ให้คนที่นี่ใช้โดยไม่มีชื่อ ทีมกลับหมู่บ้าน สมบัติและเครื่องมือที่เจอแล้วยังเป็นของคุณ แล้วเดินไปปากธารเพื่อเลือกลุ่มน้ำใหม่', 'ย้ายออก', async () => { if (K.busy()) return toast('รอให้ทีมหยุดก่อน'); for (let i = 0; i < 90 && busy; i++) await new Promise(r => setTimeout(r, 100)); if (pending(me())) await sync(); if (!me().id) return; const r = await T.leave(); if (!r.ok) { play('no'); return toast(r.why); } const back = Z.evict(me(), r.by); guests.clear(); dirty = false; X.home(); K.save(); U.refresh(true); play('done'); toast('ย้ายออกจากลุ่มน้ำแล้ว' + (back.wood || back.stone ? ` ได้คืน ไม้ ${back.wood} หิน ${back.stone}` : ''), 'gd'); });
}

/* ---------------------------------------------------------------- ในแผงสำรวจของหมู่บ้าน และปุ่มลัด */
B.row = () => {
  const w = me(); if (!w) return ''; const t = w.team, h = home(), away = h && h.team; if (!w.id || !w.cv) return `<div class="stage${w.id ? '' : ' lock'}"><div class="th basinth"></div><div><h3>ลุ่มน้ำ</h3><small>แผนที่ที่หมู่บ้านแปดหลังใช้ร่วมกัน พาทีมจากป่าฝั่งใต้เดินไปถึงปากธารทางซ้ายก่อน</small></div><button class="btn" disabled>ยังไปไม่ถึง</button></div>`;
  const [a, b] = Z.goal(w), n = (w.mem || []).length; return `<div class="stage"><div class="th basinth"></div><div><h3>ลุ่มน้ำ</h3><small>${t ? 'ทีมกำลังอยู่ในลุ่มน้ำ' : a + ' · ' + b}</small><div class="cost">${n ? `<span>อยู่ด้วยกัน ${n} จาก 8 หลัง</span>` : ''}</div></div><div class="two">${Z.shop(w).ok ? '<button class="btn sec" data-wild="market">เปิดตลาด</button>' : ''}<button class="btn go" data-wild="basin">${t ? 'ไปที่ทีม' : 'ดูลุ่มน้ำ'}</button></div></div>`;
};
B.keyPress = k => { if (k === 'm') { play('click'); map(); } };
B.wire = () => { const e = el('button', 'btn sec', 'แผนที่ลุ่มน้ำ'); e.id = 'j-map'; e.onclick = () => { play('click'); map(); }; $('#jump').prepend(e); };
Object.assign(B, { sync, soon, map, market, work, gate, member, cross, seat, show, glimpse, guests, lay: v => { if (v !== undefined) { lay = v; trunk = v ? Z.trunk(me()) : null; K.hud(); } return lay; }, net: () => T, busy: () => busy, err: () => err });
})();
