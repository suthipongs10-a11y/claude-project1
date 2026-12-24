// The plan page: the starting traveller to dress and undress, the status point calculator, and the lists drawn from data.
// Sheets come from tools/bake_novice.cpp; every layer has the same frames, so a frame number means the same pose in all of them.
{
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HATS = {
  straw: ['หมวกฟาง', 'ได้ตอนเริ่มเกม', 'เลือด +20'],
  crown: ['มงกุฎสไลม์', 'ราชาสไลม์ เลเวล 5', 'เลือด +60 SP +10'],
  cap: ['หมวกเห็ดพิษ', 'เห็ดพิษเดินดิน เลเวล 11', 'เลือด +110 พิษเบาลง 20%'],
  wolf: ['หูหมาป่าหิมะ', 'หมาป่าหิมะ เลเวล 27', 'เลือด +240 ตีเร็วขึ้น 4%'],
  dragon: ['เขามังกรเพลิง', 'มังกรเพลิงนิรันดร์ เลเวล 42', 'เลือด +360 ดาเมจไฟ +8%'] };
const ARMS = {
  wood: ['ดาบไม้', 'ได้ตอนเริ่มเกม', 5, 'ประชิด', '#ffd9a0'],
  axe: ['ขวานก๊อบลิน', 'ก๊อบลินปล้น เลเวล 7', 14, 'ประชิด', '#ffb27a'],
  staff: ['ไม้เท้ารากไม้', 'ผู้เฒ่าแห่งพงไพร เลเวล 18', 29, 'เวท', '#8df0d8'],
  ice: ['ดาบเหมันต์', 'แมมมอธศึก เลเวล 34', 52, 'ประชิด', '#8fdcff'] };
const SEX = { m: 'ชาย', f: 'หญิง' }, KEY = 'riverland-plan';
let me = { sex: 'm', hat: 'straw', arm: 'wood', plus: 0 }, dir = 0, anim = 'idle', back = 'idle', t0 = 0, flash = null;
const sim = { lv: 10, v: null, pre: 'knight' };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ me, sim })); } catch {} };
const load = s => { if (!s) return; if (s.me && SEX[s.me.sex]) me = { sex: s.me.sex, hat: HATS[s.me.hat] ? s.me.hat : null, arm: ARMS[s.me.arm] ? s.me.arm : null, plus: Math.min(10, Math.max(0, s.me.plus | 0)) }; if (s.sim?.v?.length === 6) { sim.lv = Math.min(60, Math.max(1, s.sim.lv | 0)); sim.v = s.sim.v.map(n => Math.min(80, Math.max(5, n | 0))); sim.pre = s.sim.pre || null; if (used() > pool()) sim.v = null; } };

// ---- sheets
const sheets = {}, need = n => sheets[n] ||= { p: Promise.all([fetch(`assets/${n}.json`).then(r => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `assets/${n}.png`; })]).then(([m, i]) => { Object.assign(sheets[n], { m, i }); }) };
const pic = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const PAD = 8, box = () => { const c = document.createElement('canvas'); c.width = c.height = 80 + PAD * 2; return c; };
const buf = box(), bx = buf.getContext('2d'), sil = box(), sx = sil.getContext('2d');
const names = q => [`body_${q.sex}`, `${q.hat && q.hat !== 'wolf' && q.hat !== 'dragon' ? 'flat' : 'hair'}_${q.sex}`, q.hat && `hat_${q.hat}`, q.arm && `arm_${q.arm}`];
function put(g, n, k, x = PAD, y = PAD) { const s = sheets[n]; if (!s?.m) return; const c = s.m.cut, i = k * 6; g.drawImage(s.i, c[i], c[i + 1], c[i + 2], c[i + 3], x + c[i + 4], y + c[i + 5], c[i + 2], c[i + 3]); }
/** the shape of one layer in one colour */
function shape(n, k, css) { sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, 96, 96); put(sx, n, k); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = css; sx.fillRect(0, 0, 96, 96); return sil; }
function edge(g, n, k, css, r, a) { shape(n, k, css); g.globalAlpha = a; for (const [x, y] of [[r, 0], [-r, 0], [0, r], [0, -r]]) g.drawImage(sil, x, y); g.globalAlpha = 1; }
/** all layers of one look, in the right order, on g */
function dress(g, q, a, f, d, blink) {
  const [body, hair, hat, arm] = names(q), at = sheets[body]?.m?.anims; if (!at) return false; const k = (at[a].start + f) * 8 + d;
  put(g, body, blink ? (at.blink.start + f) * 8 + d : k);
  const weapon = () => { if (!arm || !sheets[arm].m) return; const c = ARMS[q.arm][4]; if (q.plus >= 7) edge(g, arm, k, c, 2, 0.28); if (q.plus >= 4) edge(g, arm, k, c, 1, q.plus >= 7 ? 0.95 : 0.6); put(g, arm, k); };
  const behind = arm && sheets[arm].m?.back[k] === '1'; if (behind) weapon(); put(g, hair, k); if (hat) put(g, hat, k); if (!behind) weapon(); return k; }

// ---- the stage: the picture is placed so that its road is under the hero's feet and one sprite pixel is a whole number of screen pixels
const view = $('view'), vg = view.getContext('2d'), BG = { w: 1920, h: 1080, x: 499.6, y: 723.4, px: 5.6 }; let scene = null, N = 4, ax = 0, ay = 0;
const size = () => { const r = Math.min(3, devicePixelRatio || 1), w = view.clientWidth, h = view.clientHeight; if (!w) return; const W = Math.round(w * r), H = Math.round(h * r); if (view.width !== W || view.height !== H) { view.width = W; view.height = H; } const wide = innerWidth > 900; ax = Math.round(W * (wide ? 0.29 : 0.5)); ay = Math.round(H * (wide ? 0.83 : 0.79));
  const s = Math.max(ax / BG.x, (W - ax) / (BG.w - BG.x), ay / BG.y, (H - ay) / (BG.h - BG.y)); N = Math.max(Math.ceil(s * BG.px), Math.round(H * (wide ? 0.62 : 0.64) / 68)); };
const FPS = { idle: 7, walk: 14, slash: 20 };
function draw(now) {
  const g = vg, W = view.width, H = view.height, s = N / BG.px; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if (scene) g.drawImage(scene, ax - BG.x * s, ay - BG.y * s, BG.w * s, BG.h * s); else { g.fillStyle = '#8a9a45'; g.fillRect(0, 0, W, H); }
  const m = sheets[`body_${me.sex}`]?.m; if (!m) return; const A = m.anims[anim], t = (now - t0) / 1000; let f = Math.floor(t * FPS[anim]);
  if (!A.loop && f >= A.frames + 3) { anim = back; t0 = now; f = 0; moves(); } const B = m.anims[anim]; f = B.loop ? f % B.frames : Math.min(f, B.frames - 1); if (still && anim === 'idle') f = 0;
  const blink = !still && anim === 'idle' && Math.floor(t * 7) % 29 < 2; bx.clearRect(0, 0, 96, 96); const k = dress(bx, me, anim, f, dir, blink); if (k === false) return;
  if (flash) { const u = (now - flash.t) / 260; if (u >= 1) flash = null; else if (sheets[flash.n]?.m) { bx.globalAlpha = (1 - u) * 0.85; bx.drawImage(shape(flash.n, k, '#fff'), 0, 0); bx.globalAlpha = 1; } }
  g.imageSmoothingEnabled = false; const X = ax - (40 + PAD) * N, Y = ay - (68 + PAD) * N;
  sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, 96, 96); sx.drawImage(buf, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#1a2408'; sx.fillRect(0, 0, 96, 96); g.globalAlpha = 0.42; g.setTransform(N * 0.86, N * 0.10, -N * 0.78, N * 0.30, ax, ay - N * 0.5); g.drawImage(sil, -48, -76); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  g.drawImage(buf, X, Y, 96 * N, 96 * N);
  if (me.arm && me.plus >= 10) { const c = sheets[`arm_${me.arm}`]?.m?.cut; if (c) { g.fillStyle = ARMS[me.arm][4]; for (let i = 0; i < 7; i++) { const u = still ? i / 7 : ((now / 1500 + i * 0.37) % 1), q = k * 6; g.globalAlpha = Math.sin(u * Math.PI) * 0.95; g.fillRect(X + Math.round(PAD + c[q + 4] + ((i * 0.31 + 0.1) % 1) * c[q + 2]) * N, Y + Math.round(PAD + c[q + 5] + ((i * 0.57) % 1) * c[q + 3] - u * 12) * N, N, N); } g.globalAlpha = 1; } } }
let seen = true; const loop = now => { if (seen && !document.hidden) { if (!t0) t0 = now; draw(now); } requestAnimationFrame(loop); };
const eye = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); eye.observe(view); const fit = new ResizeObserver(size); fit.observe(view);
const turn = n => { dir = (dir + n + 8) % 8; };
{ let x0 = null; view.addEventListener('pointerdown', e => { x0 = e.clientX; view.setPointerCapture(e.pointerId); }); view.addEventListener('pointermove', e => { if (x0 === null) return; const n = Math.trunc((e.clientX - x0) / 36); if (n) { turn(n); x0 += n * 36; } }); for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => { x0 = null; }); }

// ---- buttons
const btn = (label, on, fn, c = 'b px') => { const b = document.createElement('button'); b.className = c; if (on !== null) b.setAttribute('aria-pressed', on); if (label instanceof Node) b.append(label); else b.textContent = label; b.onclick = fn; return b; };
function moves() { $('moves').replaceChildren(btn('‹', null, () => turn(-1)), btn('›', null, () => turn(1)), ...[['idle', 'ยืน'], ['walk', 'เดิน'], ['slash', 'ฟัน']].map(([a, n]) => btn(n, anim === a, () => { if (a !== 'slash') back = a; anim = a; t0 = performance.now(); moves(); }))); $('moves').children[0].ariaLabel = 'หมุนซ้าย'; $('moves').children[1].ariaLabel = 'หมุนขวา'; }
const icons = pic('assets/icons.png'), icon = n => { const c = document.createElement('canvas'); c.width = c.height = 30; icons.then(i => i && c.getContext('2d').drawImage(i, -30 * n, 0)); return c; };
function wear(slot, id) { const on = me[slot] === id; me[slot] = on ? null : id; if (!on) { const n = `${slot}_${id}`; need(n).p?.then(() => { flash = still ? null : { n, t: performance.now() }; }); } need(names(me)[1]); paint(slot); keep(); }
const rows = { sex: {}, hat: {}, arm: {} };
for (const [k, n] of Object.entries(SEX)) $('sex').append(rows.sex[k] = btn(n, false, () => { me.sex = k; names(me).forEach(n => n && need(n)); paint('sex'); keep(); }));
for (const [slot, list, el, d] of [['hat', HATS, 'hats', 0], ['arm', ARMS, 'arms', 5]]) for (const k in list) { const b = rows[slot][k] = btn(icon(d + Object.keys(list).indexOf(k)), false, () => wear(slot, k), 'b px it'); b.ariaLabel = b.title = list[k][0]; $(el).append(b); }
const plus = n => { me.plus = Math.min(10, Math.max(0, me.plus + n)); paint('arm'); keep(); }; $('rm').onclick = () => plus(-1); $('rp').onclick = () => plus(1);
const line = (a, b, c) => { const p = document.createElement('p'), s = document.createElement('b'); s.textContent = a; p.append(s, ` ${b}`, document.createElement('br'), c); return p; };
function paint(last) {
  for (const s in rows) for (const k in rows[s]) rows[s][k].setAttribute('aria-pressed', me[s] === k);
  $('rv').textContent = `+${me.plus}`; $('rs').textContent = !me.arm ? 'ใส่อาวุธก่อนจึงจะเห็นแสง' : me.plus >= 10 ? 'ละอองแสงลอยจากอาวุธ' : me.plus >= 7 ? 'ขอบเรืองสีธาตุ' : me.plus >= 4 ? 'สันคมเรืองบาง ๆ' : 'เริ่มเรืองแสงที่ +4';
  const h = me.hat && HATS[me.hat], a = me.arm && ARMS[me.arm], hl = h && line(h[0], h[1], h[2]), al = a && line(`${a[0]}${me.plus ? ` +${me.plus}` : ''}`, a[1], `พลังโจมตี${a[3]} +${Math.round(a[2] * (1 + me.plus * 0.04))}`), out = last === 'arm' ? [al, hl] : [hl, al];
  $('say').replaceChildren(...out.filter(Boolean)); if (!h && !a) $('say').append('ชุดเริ่มต้นล้วน ๆ ทุกคนเข้าเกมมาหน้าตาแบบนี้'); layers(); }

// ---- the layers, taken apart
function layers() { const q = { ...me, plus: 0 }, n = names(q), part = [[n[0], 'ตัว'], [n[1], 'ผม'], [n[2], 'หมวก'], [n[3], 'อาวุธ']].filter(p => p[0]); Promise.all(part.map(p => need(p[0]).p)).then(() => { if (names({ ...me }).join() !== n.join()) return;
  const cell = (label, fn, c) => { const d = document.createElement('div'), v = document.createElement('canvas'); v.width = v.height = 64; const g = v.getContext('2d'); g.translate(-16, -20); fn(g); d.append(v, label); if (c) d.className = c; return d; }, kids = [];
  part.forEach(([s, l], i) => { if (i) kids.push('+'); kids.push(cell(l, g => put(g, s, 0, 0, 8))); }); kids.push('=', cell('ที่เห็นในเกม', g => { g.translate(-PAD, 0); dress(g, q, 'idle', 0, 0, false); }, 'all')); $('sheets').replaceChildren(...kids); }).catch(() => {}); }

// ---- levels
$('maps').innerHTML = [['แดนผาสายน้ำ', '1–10', 0.5], ['ป่าเห็ดพันปี', '11–18', 1.1], ['ทะเลทรายสุริยัน', '19–26', 2], ['ยอดเขาหิมะนิรันดร์', '27–34', 3], ['หุบเขาไฟอเวจี', '35–42', 4.3], ['สุสานจันทร์ดับ', '43–52', 7.5], ['แผนที่ในอนาคต', '53–60', 6.8]].map(([n, l, h], i) => `<div><i ${i > 5 ? 'class="none"' : `style="background-position:${i * 20}% 0"`}></i><span><b>${n}</b><small>เลเวล ${l}</small></span><span class="bar"><u ${i > 5 ? 'class="far"' : ''} style="width:${h / 7.5 * 78}%"></u>${h < 1 ? '30 นาที' : `${h} ชม.`}</span></div>`).join('');

// ---- status points: three a level, dearer the higher a value is
const ST = [['พลัง', 'แรงประชิด'], ['ว่องไว', 'ตีเร็วขึ้น พุ่งหลบคืนไว'], ['ทนทาน', 'เลือดและป้องกัน'], ['ปัญญา', 'แรงเวท รักษา และ SP'], ['แม่นยำ', 'แรงยิงไกล สกิลคืนไว'], ['โชค', 'โอกาสและแรงคริติคอล']];
const PRE = { knight: ['นักดาบ', 0, 2], mage: ['นักเวทย์', 3, 4], archer: ['นักธนู', 4, 1], priest: ['นักบวช', 3, 2], assassin: ['นักฆ่า', 0, 5] };
const price = v => v < 20 ? 1 : v < 40 ? 2 : v < 60 ? 3 : 4, spent = v => { let s = 0; for (let i = 5; i < v; i++) s += price(i); return s; }, pool = () => 3 * (sim.lv - 1), used = () => sim.v.reduce((s, v) => s + spent(v), 0);
/** the suggested spread: sixty points in a hundred for the main value, thirty for the second, the rest for health */
function spread(p) { const [, a, b] = PRE[p], v = [5, 5, 5, 5, 5, 5]; let left = pool(); const buy = (i, cap) => { while (v[i] < 80 && price(v[i]) <= left && cap >= price(v[i])) { cap -= price(v[i]); left -= price(v[i]); v[i]++; } }; buy(a, Math.round(left * 0.6)); buy(b, Math.round(pool() * 0.3)); buy(b === 2 ? 1 : 2, left); buy(a, left); sim.v = v; sim.pre = p; }
for (const [k, [n]] of Object.entries(PRE)) { const b = btn(n, false, () => { spread(k); count(); }); b.dataset.k = k; $('pre').append(b); }
const cells = ST.map(([n, d], i) => { const r = document.createElement('div'); r.className = 'st'; r.innerHTML = `<div><b>${n}</b><small>${d}</small></div><button class="b px" aria-label="ลด${n}">−</button><output></output><button class="b px" aria-label="เพิ่ม${n}">+</button><em></em>`; const [, m, o, p, e] = r.children; m.onclick = () => { sim.v[i]--; sim.pre = null; count(); }; p.onclick = () => { sim.v[i]++; sim.pre = null; count(); }; $('stats').append(r); return { m, o, p, e }; });
$('lvl').oninput = e => { const was = sim.pre; sim.lv = +e.target.value; if (was) spread(was); else if (used() > pool()) sim.v = [5, 5, 5, 5, 5, 5]; count(); };
$('wipe').onclick = () => { sim.v = [5, 5, 5, 5, 5, 5]; sim.pre = null; count(); };
function count() { const L = sim.lv, [s, a, v, n, d, l] = sim.v.map(x => x - 5), left = pool() - used(), base = 16 + 1.5 * L + 1.4 * L;
  $('lvl').value = L; $('lvo').textContent = L; $('left').textContent = `เหลือ ${left} จาก ${pool()} แต้ม`; for (const b of $('pre').children) b.setAttribute('aria-pressed', b.dataset.k === sim.pre);
  cells.forEach((c, i) => { const x = sim.v[i], p = price(x); c.o.textContent = x; c.e.textContent = `ใช้ ${p}`; c.m.disabled = x <= 5; c.p.disabled = x >= 80 || p > left; });
  const f = x => Math.round(x).toLocaleString('en-US'), out = [['แรงประชิด', f(base + s), (base + s) / 265], ['แรงยิงไกล', f(base + d), (base + d) / 265], ['แรงเวท', f(base + n), (base + n) / 265], ['เลือด', f((100 + 15 * L) * (1 + v * 0.012)), (100 + 15 * L) * (1 + v * 0.012) / 1650], ['SP', f((94 + 6 * L) * (1 + n * 0.008)), (94 + 6 * L) * (1 + n * 0.008) / 640], ['คริติคอล', `${(3 + l * 0.3).toFixed(1)}%`, (3 + l * 0.3) / 26], ['ความเร็วตี', `+${Math.min(30, a * 0.4).toFixed(1)}%`, Math.min(30, a * 0.4) / 30], ['สกิลคืนไวขึ้น', `${Math.min(30, d * 0.4).toFixed(1)}%`, Math.min(30, d * 0.4) / 30]];
  $('res').innerHTML = out.map(([n, v, w]) => `<div><span>${n}</span><strong>${v}</strong><u style="--w:${Math.min(100, Math.max(0, w * 100)).toFixed(1)}%"></u></div>`).join('') + '<p style="font-size:15px;color:#cfe3e3">แรงโจมตีรวมอาวุธที่เหมาะกับเลเวลนั้นแล้ว</p>'; keep(); }

// ---- classes and refining
$('cls').innerHTML = [['นักดาบ', 'พลัง ทนทาน', 'จันทร์เสี้ยว, วงวายุ, หอกแสง, ดาบสวรรค์', 'ท้าทายศัตรู, ยืนหยัด', 'ชำนาญดาบ, ร่างเหล็ก'], ['นักเวทย์', 'ปัญญา แม่นยำ', 'อุกกาบาต, วงเวทสะท้าน, พายุธาตุ, มหาเวทดาราถล่ม', 'กำแพงน้ำแข็ง, วาร์ปสั้น', 'สมาธิเวท, ชำนาญธาตุ'], ['นักธนู', 'แม่นยำ ว่องไว', 'ศรทะลวง, ตีลังกายิงกระจาย, ห่าฝนธนู, วิหคพายุ', 'กับดักราก, ศรติดตาม', 'ตาเหยี่ยว, เท้าเบา'], ['นักบวช', 'ปัญญา ทนทาน', 'แสงชำระ, วงพรศักดิ์สิทธิ์, โล่แสงเทพ, ปีกแห่งรุ่งอรุณ', 'พรเร่งฝีเท้า, ล้างพิษ', 'ศรัทธา, แสงคุ้มกาย'], ['นักฆ่า', 'พลัง โชค', 'ก้าวเงา, วงมีดสังหาร, แยกเงา, ราตรีสังหาร', 'อาบพิษ, ซ่อนกาย', 'ชำนาญมีดคู่, จุดตาย']]
  .map(([n, s, a, b, c], i) => `<div><figure role="img" aria-label="${n}" style="background-position:${-i * 240 - 45}px -20px"></figure><h3>${n}</h3><dl><dt>แต้มหลัก</dt><dd>${s}</dd><dt>มีในเกมแล้ว</dt><dd>${a}</dd><dt>ท่าใหม่</dt><dd>${b}</dd><dt>ติดตัว</dt><dd>${c}</dd></dl></div>`).join('');
$('ref').innerHTML = [100, 100, 100, 100, 90, 70, 55, 40, 30, 20].map((p, i) => { const worst = 1 + Math.ceil((100 - p) / 10); return `<div><b>+${i + 1}</b><span><u style="width:${Math.max(12, p)}%">${p}%</u></span><small>${worst > 1 ? `สำเร็จแน่ภายใน ${worst} ครั้ง` : 'สำเร็จเสมอ'}</small></div>`; }).join('');
for (const c of document.querySelectorAll('.stack td')) c.dataset.l = c.closest('table').rows[0].cells[c.cellIndex].textContent;

// ---- go
const start = d => { let s = d?.me ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch {} load(s); if (!sim.v) spread(PRE[sim.pre] ? sim.pre : 'knight'); size(); moves(); names(me).forEach(n => n && need(n)); paint(); count(); pic('assets/stage.webp').then(i => { scene = i; }); requestAnimationFrame(loop); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ me, sim })); if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
