/* ทะเลสาบ ฝั่งหน้าเกม: เดินต่อจากท่าเรือร้างในป่า สร้างท่า ล่องแพและเรือใหญ่ หนีหรือสู้เรือโจร แล้วค้าขายกับท่าเพื่อนบ้าน
   เดินบก สู้ หมอก และกล้องใช้โค้ดเดียวกับป่า (world/world.js)  ที่นี่มีเฉพาะเรื่องน้ำ  กติกาอยู่ใน world/lake/rules.js */
(function () {
'use strict';
const G = window.G, X = G.world, Z = window.Lake, M = window.LAKE; if (!X || !Z || window.RIVER_LAKE === false) return;
const R = window.Rules, U = G.ui, K = X.kit, { $, el, wait, pic, play, toast, card, tween, esc } = K, N = Z.N, { id, xy, dist, SEA, FOES, ISLE } = Z, HERO = [[0, 0], [-.6, .2], [.2, -.6]], rnd = (a, b) => a + Math.random() * (b - a);
window.Wild.lake = true;
const B = X.lake = X.lands.lake = { name: 'ทะเลสาบ', M, Z, dir: 'world/art/lake/', near: () => 0, rest: 'ท่า' }, me = () => X.own.lake, home = () => X.own.home, SITE = window.Wild.SITES.dock;
const WL = -.14, PIER = .2, boats = {}, DECK = { raft: .02, ship: .22, pir: .18 }, AX = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let sinks = [], art = null;

/* ---------------------------------------------------------------- เข้าออก */
const fade = on => { $('#fade').classList.toggle('on', on); return wait(420); };
const paint = async () => { if (art) return true; const all = Promise.all([K.image(B.dir + 'dock.webp'), K.image(B.dir + 'water.webp')]), t = new Promise((_, no) => setTimeout(no, 12000)); try { const [a, w] = await Promise.race([all, t]); G.img.dock = art = a; B.mask = w; return true; } catch (e) { return false; } };
/** สลับไปดูทะเลสาบ  คืน false เมื่อโหลดภาพไม่ได้ (ยังอยู่ที่เดิม) */
async function show() {
  if (X.view() === 'lake') return true; const S = K.S(); await fade(true); const ok = await paint(); if (K.S() !== S || document.body.dataset.mode !== 'village') { fade(false); return false; } if (!ok) { fade(false); toast('โหลดภาพทะเลสาบไม่ได้ ลองใหม่เมื่อสัญญาณดีขึ้น'); return false; }
  X.go('lake'); const w = me(), [x, y] = w.team ? [w.team.x, w.team.y] : Z.HOME; X.look(x, y); if (w.team) X.follow(); fade(false); return true;
}
const walkIn = () => { const [x, y] = Z.HOME, L = K.heroes(), p = K.pet(), far = Z.OLD[7]; L.forEach((h, i) => { h.x = far[0] + .5 + HERO[i][0]; h.y = far[1] + .5 + HERO[i][1]; h.v = 3; h.to = [x + .5 + HERO[i][0], y + .5 + HERO[i][1]]; }); if (p) { p.x = far[0] - .6; p.y = far[1] + .6; p.v = 3.2; p.to = [x + 1.1, y + 1.1]; } K.follow(true); };
B.walkOff = (L, p) => { const [x, y] = Z.OLD[6]; L.forEach((h, i) => { h.v = 3; h.to = [x + .5 + HERO[i][0], y + .5 + HERO[i][1]]; }); if (p) p.to = [x + 1, y + 1]; };
const arrive = () => { K.herd(); K.crew(); walkIn(); K.hud(); };
B.leave = async () => { U.refresh(true); play('done'); if (await show()) arrive(); K.save(); };
B.enter = async () => { if (!me().cv) return; play('click'); await show(); };
B.exit = async () => { if (K.busy() && !K.walking()) return; if (K.walking()) K.walking().stop = true; await fade(true); U.shut(); if (X.bt() || K.busy() && !K.walking()) return void fade(false); X.home(); fade(false); };

/* ท่าเรือร้างในป่า: ทางเก่าไปทะเลสาบ */
const near = () => { const h = home(), t = h && h.team; return !!t && !!h.found.dock && Math.max(Math.abs(t.x - SITE.at[0]), Math.abs(t.y - SITE.at[1])) <= SITE.r + 1; };
async function cross() {
  if (K.busy() || !near()) return; const S = K.S(), w = me(), first = !w.cv; if (!await show() || K.S() !== S || !Z.cross(home(), w)) return; arrive(); K.fogSync(); K.save(); play('win');
  if (first) { await wait(1500); if (X.view() === 'lake' && $('#modal').hidden) card('<h2>ลานอู่ริมทะเลสาบ</h2><p class="c">เรือใหญ่เก่าลำนี้เคยไปถึงหมู่บ้านฝั่งใต้ แต่ใบเรือกับหางเสือหายไปอยู่คนละเกาะ</p><p class="c">เดินไปยืนชิดน้ำแล้วสร้างท่า ต่อแพ แล้วออกไปหา ระวังเรือโจร ครั้งหน้าจัดทีมจากหมู่บ้านมาที่นี่ได้เลย</p>', [['เริ่มเลย', () => U.tipOnce('l-go', 'แตะพื้นริมน้ำใกล้ ๆ เพื่อเดินไป แล้วกดปุ่มสร้างท่า'), 'go']]); }
}
const toLake = () => { if (near()) return cross(); const [x, y] = SITE.at, r = SITE.r + 1, w = home(), L = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && window.Wild.kind(w, x + a, y + b)) L.push([x + a, y + b]); const p = L.sort((p, q) => dist(p, [w.team.x, w.team.y]) - dist(q, [w.team.x, w.team.y])).find(p => window.Wild.plan(w, ...p)); if (p) K.propose(...p, false, cross, 'ไปท่าเรือร้าง'); else toast('หาทางไปท่าเรือร้างไม่เจอ'); };
B.atMouth = () => near() ? 1 : 0; B.mouth = () => {}; B.mouthMark = () => {}; B.mouthHud = (on, P) => { if (!near()) return; const e = el('button', 'btn go', 'ไปทะเลสาบ'); e.id = 'a-lake'; P.querySelector('.do').prepend(e); on('#a-lake', () => { play('click'); cross(); }); };
X.lands.home.via = { dock: toLake }; X.lands.home.next = { dock: ['เดินต่อไปทะเลสาบ', cross] };

/* ---------------------------------------------------------------- เรือบนจอ  a.on = เรือที่ตัวละครยืนอยู่ */
/** ที่ยืนบนเรือตามแนวหัวเรือ คนที่สี่คือคู่หู */
const STAND = { raft: [[.4, .05], [-.28, .42], [-.2, -.42], [-.62, .06]], ship: [[1.05, 0], [.62, .2], [.62, -.24], [1.42, .05]], pir: [[.55, 0], [.2, .2], [.75, -.2]] }, SEAT = [[-.55, .26], [-.55, -.26], [-.95, .22], [-.95, -.22], [-.2, .28], [-.2, -.28]], CREW = ['spear0', 'guard0', 'heal2', 'scout2', 'sling1', 'guard2'];
const turnTo = (b, dx, dy) => { if (Math.abs(dx) + Math.abs(dy) > .02) b.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); };
const deck = (b, [u, v]) => { const f = b.dir > 1 ? -1 : 1, [a, c] = AX[b.dir]; return [b.x + a * u * f - c * v, b.y + c * u * f + a * v]; };
const vessel = (kind, x, y) => ({ kind, x: x + .5, y: y + .5, dir: 1, to: null, v: 4, ph: Math.random() * 6, wake: 0 });
/** ให้เรือบนจอตรงกับสภาพ */
function fleet(snap) {
  const w = me(); for (const k of ['raft', 'ship']) { const b = w[k]; if (!b) { delete boats[k]; continue; } if (!boats[k] || snap) { const d = boats[k] ? boats[k].dir : 1; boats[k] = vessel(k, b.x, b.y); boats[k].dir = d; } }
  for (const k of SEA) { const p = w.sea[k]; if (!Z.alive(w, k) || w.beat[k]) { delete boats[k]; continue; } if (!boats[k] || snap) boats[k] = vessel('pir', p.x, p.y); }
}
B.start = () => { for (const k in boats) delete boats[k]; sinks = []; if (me()) fleet(true); }; B.refit = () => fleet(true);
B.herd = P => { fleet(); for (const k of SEA) if (!boats[k]) delete P[k]; else if (!P[k]) P[k] = FOES[k].foes.map((q, i) => K.actor(q, boats[k].x, boats[k].y, { foe: k, on: k, seat: STAND.pir[i] })); };
B.riders = (L, p) => { const w = me(), k = w.on; if (k) fleet(); for (const [i, a] of [...L, ...(p ? [p] : [])].entries()) { a.on = k; a.seat = k ? STAND[k][a.pet ? 3 : i] : null; a.oy = 0; } };
B.ride = a => { const b = boats[a.on]; if (!b) return; [a.x, a.y] = deck(b, a.seat); a.z = DECK[b.kind]; a.dir = b.dir; };
B.rise = L => { for (const a of L) if (a.on) { B.ride(a); a.on = null; a.seat = null; } }; B.deck = a => DECK[a.u && a.u.side ? 'pir' : me().on] || 0; B.sink = k => { if (boats[k]) sinks.push([{ ...boats[k] }, 0]); delete boats[k]; };
B.z = (x, y) => { const a = Math.floor(x), b = Math.floor(y), w = me(); return Z.cell(a, b) !== 'w' ? 0 : w && Z.road(w, a, b) ? Z.pierAt(w, a, b) ? PIER : .15 : WL; };
const steer = v => { for (const k of SEA) { const b = boats[k], p = me().sea[k]; if (!b) continue; const q = [p.x + .5, p.y + .5], d = Math.hypot(b.x - q[0], b.y - q[1]); if (d > .05) { b.to = q; b.v = Math.max(v, d * 2.2); } } };
const settleBoat = async b => { const w0 = K.w(); while (b && b.to && !X.fast && K.w() === w0) await wait(16); if (X.fast) B.moor(); }; B.moor = () => { if (X.fast) for (const b of Object.values(boats)) if (b.to) { [b.x, b.y] = b.to; b.to = null; } };
B.step = dt => {
  for (const b of Object.values(boats)) if (b.to) { if (!K.bt()) turnTo(b, b.to[0] - b.x, b.to[1] - b.y); const dx = b.to[0] - b.x, dy = b.to[1] - b.y, d = Math.hypot(dx, dy), m = b.v * dt; if (d <= m) { [b.x, b.y] = b.to; b.to = null; } else { b.x += dx / d * m; b.y += dy / d * m; } }
  for (const q of sinks) q[1] += dt * .7; sinks = sinks.filter(q => q[1] < 1);
};
/** เรือโจรมาเทียบข้าง เลือกด้านที่เป็นน้ำและใกล้มันที่สุด */
B.slots = (k, unit, pet) => {
  const w = me(), b = boats[w.on], p = boats[k], F_ = K.bt().F.b, raft = w.on === 'raft', g = raft ? 2 : 2.1, x0 = b.x, y0 = b.y, D = Z.D4.map(([a, c]) => ({ a, c, v: [1, 2].reduce((n, i) => n + (Z.cell(Math.floor(x0 + a * i), Math.floor(y0 + c * i)) === 'w' ? 0 : 6), 0) + Math.hypot(x0 + a * g - p.x, y0 + c * g - p.y) })).sort((x, y) => x.v - y.v)[0], { a, c } = D;
  b.to = null; b.dir = a ? 1 : 0; p.dir = b.dir; p.to = [x0 + a * g, y0 + c * g]; p.v = Math.max(3, Math.hypot(p.x - p.to[0], p.y - p.to[1]) / .8); const [u, v] = [c ? 1 : 0, a ? 1 : 0], put = (x, y, [m, n]) => [x + a * m + u * n, y + c * m + v * n], W = raft ? [[.32, 0], [-.3, .5], [-.3, -.5], [-.62, 0]] : [[.2, .05], [.05, 1.15], [.05, -1.05], [-.28, .5]], E = R.alive(F_, 1).length === 1 ? [[-.1, .1]] : [[-.15, 0], [.05, -.85], [.05, .8]];
  R.alive(F_, 0).forEach((q, i) => { unit(q.id).slot = put(x0, y0, W[i]); }); R.alive(F_, 1).forEach((q, i) => { unit(q.id).slot = put(...p.to, E[i]); }); if (pet) pet.slot = put(x0, y0, W[3]); return [x0 + a * g / 2, y0 + c * g / 2];
};

/* ---------------------------------------------------------------- เดินทาง: ปูทาง ขึ้นเรือ ล่อง ขึ้นฝั่ง */
const WORK = { road: 0, ground: .13, water: .5, tree: .7, rock: .9 }, splash = (x, y, n) => { const [px, py] = G.iso(x, y, WL); for (let i = 0; i < n; i++) { const q = rnd(0, 6.28), v = rnd(16, 60); K.fx({ k: 'bit', x: px + rnd(-14, 14), y: py + rnd(-6, 6), vx: Math.cos(q) * v, vy: -rnd(30, 80), c: ['#f2fffb', '#bfeee6', '#7fd0cc'][i % 3], t: 0, d: rnd(.35, .6) }); } };
/** กระโดดขึ้นลงเรือ */
async function hop(h, [x, y], ms) { await wait(ms); const x0 = h.x, y0 = h.y; h.on = null; K.turn(h, x - x0, y - y0); h.run = true; await tween(300, z => { h.x = G.lerp(x0, x, z); h.y = G.lerp(y0, y, z); h.oy = -Math.sin(z * 3.14) * 20; }); h.oy = 0; h.run = false; }
const crew = () => [...K.heroes(), ...(K.pet() ? [K.pet()] : [])], S = () => K.S();
async function travel(path, after) {
  if (K.busy()) return; K.busy(true); K.set({ pv: null }); K.bar(); K.follow(true); const w = me(), walk = { stop: false }, gone = () => K.w() !== w, L = K.heroes()[0], todo = [...path]; K.set({ walk }); let hit = null, end = null, count = 0, port = 0;
  for (const m of path) {
    if (!await K.clear(w)) return; if (walk.stop && !(w.on === 'raft' && Z.rapid(w.team.x, w.team.y) && count++ < 6)) break; todo.shift(); const T = w.team, from = [T.x, T.y], [x, y] = m.to, k = m.m === 'step' ? Z.kind(w, x, y) : null, before = SPOT.filter(k => Z.spots(w, k));
    if (m.m === 'step') { if (!k) { toast('ทางนี้ไปไม่ได้แล้ว'); break; } if (k !== 'road' && S().res.wood >= Z.price(w, k)) { K.turn(L, x - T.x, y - T.y); L.anim = 'work'; if (k !== 'ground') { play('hammer'); setTimeout(() => play('hammer'), 330); } await wait(WORK[k] * 1000); if (gone()) return; } }
    const was = w.on, q = Z.move(w, m); L.anim = 'idle'; if (!q.ok) { toast(q.why); play('no'); break; } K.reveal(q.seen); steer(w.on === 'raft' ? 3.4 : 3.8);
    if (m.m === 'step') {
      if (q.fresh) { play(k === 'water' ? 'hammer' : 'place'); K.dust(x + .5, y + .5, k === 'ground' ? 4 : 9); } if (q.got) K.float(x + .5, y + .5, '+' + q.got + ' ไม้', 'heal'); if (q.wood < -3) K.float(x + .5, y + .5, q.wood + ' ไม้', 'psn');
      const trail = K.trail(); trail.push(from); if (trail.length > 6) trail.shift(); L.v = k === 'road' ? 6.4 : 3.6; L.to = [x + .5, y + .5]; const tail = (h, i) => { const p = trail[trail.length - i] || from; h.v = L.v * 1.08; h.to = [p[0] + .5 + (i - 1.5) * .5, p[1] + .5 - (i - 1.5) * .5]; }; K.heroes().forEach((h, i) => { if (i) tail(h, i); }); if (K.pet()) { tail(K.pet(), 3); K.pet().to[0] -= .75; K.pet().to[1] += .75; }
      K.hud(); while (L.to && !X.fast) { await wait(16); if (gone()) return; } if (X.fast) { for (const h of crew()) if (h.to) { [h.x, h.y] = h.to; h.to = null; } B.moor(); }
    } else if (m.m === 'board') {
      const b = boats[m.by]; play('place'); if (q.load) toast('ขนลังลงเรือ ' + q.load + ' ลัง', 'gd'); turnTo(b, x - from[0], y - from[1]); await Promise.all(crew().map((h, i) => hop(h, deck(b, STAND[m.by][h.pet ? 3 : i]), i * 90))); if (gone()) return; for (const h of crew()) h.to = null; B.riders(K.heroes(), K.pet()); K.hud(); U.tipOnce('l-sail-' + m.by, m.by === 'raft' ? 'แพถูกน้ำเชี่ยวพัดไปตามลูกศรหนึ่งช่องทุกจังหวะ เล็งเผื่อไว้ด้วย' : 'เรือใหญ่ไม่กลัวน้ำเชี่ยว แต่ฝีพายกินเสบียงตามระยะทาง');
    } else if (m.m === 'sail') {
      const b = boats[m.by], v = m.by === 'raft' ? 3.4 : 3.8, to = [T.x + .5, T.y + .5]; b.wake = 1; if (!q.wreck) { if (q.via || q.hit) { b.v = v * 1.3; b.to = [m.step[0] + .5, m.step[1] + .5]; turnTo(b, m.step[0] - from[0], m.step[1] - from[1]); await settleBoat(b); if (q.via) { b.v = 5.5; b.to = to; splash(b.x, b.y, 3); } } else { b.v = v; b.to = to; turnTo(b, to[0] - b.x, to[1] - b.y); } } else { b.v = v * 1.3; b.to = [m.step[0] + .5, m.step[1] + .5]; } await settleBoat(b); if (gone()) return;
      if (q.hit) { K.set({ shake: 8 }); play('big'); splash(b.x, b.y, 16); K.float(b.x, b.y, q.wreck ? 'แพแตก' : 'ชนแก่ง', 'psn'); } if (q.crate) { play('collect'); K.float(b.x, b.y, 'ได้ลัง ' + Z.boat(w).load + '/' + Z.ROOM[w.on], 'heal'); splash(q.crate[0] + .5, q.crate[1] + .5, 5); } if (q.full) U.tipOnce('l-full', 'เรือเต็มแล้ว เอาลังไปลงที่ท่าก่อน'); if (q.weak && !walk.weak) { walk.weak = 1; toast('อาหารหมด ฝีพายพายได้ช้าลง โจรจะตามทัน'); play('warn'); } K.hud(); if (q.wreck) { end = q.wreck; break; }
    } else {
      const b = boats[was]; b.wake = 0; B.rise(crew()); play('place'); K.set({ trail: [] }); await Promise.all(crew().map((h, i) => hop(h, [x + .5 + (HERO[i] || [.8, .8])[0] * .7, y + .5 + (HERO[i] || [.8, .8])[1] * .7], i * 90))); if (gone()) return; if (q.fix) toast('ซ่อมแพที่ท่าแล้ว', 'gd'); if (q.bank) { play('win'); toast('ส่งลังเข้าคลัง ' + q.bank + ' ลัง', 'gd'); } if (q.port) port = 1; K.hud();
    }
    if (q.item) { if (q.item.part) part(q.item); else K.found(q.item); } if (q.healed) { play('heal'); for (const h of K.heroes()) K.motes(h.x, h.y); toast('ชาวบ้านที่ลานอู่ทำแผลให้ หายดีทุกคนแล้ว', 'gd'); K.hud(); } if (X.gap) await new Promise(r => setTimeout(r)); if (gone()) return;
    if (q.foe) { hit = q.foe; break; } if (alarm(q.sea)) walk.stop = true;
    const lurk = SPOT.find(k => Z.spots(w, k) && !before.includes(k) && todo.some(p => dist(p.to, FOES[k].at) <= FOES[k].r)); if (lurk) { play('warn'); toast('เจอ' + FOES[lurk].name + 'ขวางทาง ' + K.ODDS[Z.odds(w, lurk)][0]); walk.stop = true; }
  }
  if (!await K.clear(w)) return; if (w.on && boats[w.on]) boats[w.on].wake = 0; K.set({ walk: null }); K.busy(false); K.save(); K.hud(); if (end) return sunk(end); if (hit) { await settleBoat(boats[hit]); if (gone()) return; return X.battle(hit); }
  if (Z.canFind(w, 'lamp')) return X.discover('lamp'); const z = path.at(-1); if (after && (!z || w.team.x === z.to[0] && w.team.y === z.to[1])) return after(); if (port && !w.done && Z.aboard(w) && Z.aboard(w).load >= Z.NEED) trade();
}
const SPOT = ['heron', 'lair'];
function alarm(q) { if (!q) return false; if (q.spot) { play('warn'); const b = boats[q.spot]; if (b) K.add('say bad', 'เห็นแล้ว', G.worldToScreen(...G.iso(b.x, b.y, 2.2)), 1200); toast(`เรือโจรเห็นเราแล้ว ${K.ODDS[Z.odds(me(), q.spot)][0]} หลบเข้ากอกก ลงน้ำเชี่ยว ขึ้นฝั่ง หรือสู้`); return true; } if (q.lost) toast('เรือโจรเลิกตามแล้ว', 'gd'); return false; }
/** ย้ายทีมและเรือไปที่ใหม่หลังจอมืด */
async function shift(f) { const w = me(); if (K.w() !== w) return null; K.busy(true); await fade(true); if (K.w() !== w) { fade(false); K.busy(false); return null; } const o = f && f(); fleet(true); K.place(w.team.x, w.team.y); K.herd(); X.look(w.team.x, w.team.y); X.follow(); await fade(false); if (K.w() !== w) return null; K.busy(false); K.hud(); K.save(); U.refresh(true); return o || true; }
async function sunk(o) { if (!await shift()) return; play('lose'); card(`<h2>แพแตกเพราะชนแก่ง</h2><p class="c">ทุกคนว่ายกลับมาถึงฝั่งได้ครบ ${o.lost ? 'เสียลังบนแพไป ' + o.lost + ' ลัง' : 'ไม่มีของเสียหาย'} ต่อแพใหม่ได้ที่ท่า</p><p class="c">ดูลูกศรในน้ำเชี่ยว แล้วเริ่มข้ามจากเหนือน้ำให้ห่างก้อนหิน</p>`, [['เข้าใจแล้ว', null, 'go']]); }
function part(q) { play('win'); K.motes(q.at[0] + .5, q.at[1] + .5); K.hud(); const n = Z.parts(me()); card(`<h2>ได้${q.k === 'sail' ? 'ใบเรือ' : 'หางเสือ'}แล้ว</h2><p class="c">${n < 2 ? 'ชิ้นส่วนเรือใหญ่ 1 จาก 2 ' + (q.k === 'sail' ? 'หางเสืออยู่เกาะตะวันออก หลังน้ำเชี่ยว' : 'ใบเรืออยู่เกาะใกล้ฝั่งบ้าน') : 'ครบสองชิ้นแล้ว กลับไปซ่อมเรือใหญ่ที่ลานอู่ ใช้ไม้ ' + Z.COST.ship}</p>`, [['ไปต่อ', null, 'go']]); }
/** จอดรอหนึ่งจังหวะ */
async function hang() { if (K.busy()) return; const w = me(), q = Z.idle(w); if (!q.ok) { play('no'); return toast(q.why); } K.busy(true); play('click'); K.reveal(q.seen); steer(3.4); await wait(320); if (K.w() !== w) return; if (X.fast) B.moor(); K.busy(false); K.hud(); K.save(); if (q.foe) { await settleBoat(boats[q.foe]); if (K.w() === w) return X.battle(q.foe); return; } alarm(q.sea); }

/* ---------------------------------------------------------------- แตะแผนที่ */
const BY = { road: 'เดินบก', raft: 'ล่องแพ', ship: 'เรือใหญ่' };
function whyNot(x, y) {
  const w = me(), T = w.team, edge = w.on === 'raft' && [-2, -1, 0, 1, 2].some(a => [-2, -1, 0, 1, 2].some(b => Z.main(T.x + a, T.y + b))); if (!Z.seen(w, x, y)) return edge ? 'สายน้ำใหญ่แรงเกินแพ ต้องใช้เรือใหญ่' : 'ไปทางนั้นต่อไม่ได้ ลองเปิดหมอกรอบ ๆ ก่อน'; const wet = Z.cell(x, y) === 'w', apart = !wet && Z.landOf(x, y) !== Z.landOf(T.x, T.y); if (Z.cell(x, y) === 'x') return 'ตรงนั้นไปไม่ได้';
  if (!w.on && (wet || apart) && !w.raft && !w.ship) return w.docks.length ? 'ต้องข้ามน้ำ ต่อแพที่ท่าก่อน' : 'ต้องข้ามน้ำ สร้างท่าเรือแล้วต่อแพก่อน'; if (w.on === 'ship' && !wet) return 'เรือใหญ่จอดได้เฉพาะที่ท่า ใช้แพ หรือมาสร้างท่าที่ฝั่งนั้นก่อน'; if (Z.main(x, y) || !w.ship && Z.landOf(x, y) === Z.SOUTH) return 'สายน้ำใหญ่แรงเกินแพ ต้องใช้เรือใหญ่';
  if (Z.solid(x, y) || !wet && !apart && !w.on && !Z.kind(w, x, y)) return Z.ROCK.includes(Z.ent(w, x, y)) ? 'หินขวางอยู่ ต้องพาผู้พิทักษ์มาทุบ' : 'ตรงนั้นไปไม่ได้'; return w.on ? 'น้ำพาไปไม่ถึงตรงนั้น ลองอ้อมจากเหนือน้ำ' : 'ไปไม่ถึง ลองเปิดหมอกรอบ ๆ ก่อน';
}
const sorted = (x, y, near) => Z.options(me(), x, y, near && Z.seen(me(), x, y)).sort((a, b) => a.cost - b.cost), cur = p => p && p.L && p.L[p.i];
function set(p) { K.set({ pv: p }); if (p && p.L) { const c = cur(p); p.path = c.path.map(q => q.to); p.end = p.path.at(-1); p.odds = c.foe ? Z.odds(me(), c.foe) : 0; } K.bar(); }
B.propose = (x, y, near, after, name) => {
  const w = me(), T = w.team, pv = K.pv(); if (name && pv && pv.name === name && pv.x === x && pv.y === y) return X.confirm(); const L = sorted(x, y, near);
  if (!L.length) { if (Math.abs(T.x - x) + Math.abs(T.y - y) <= (near ? 1 : 0)) { if (after) after(); return; } play('no'); set(null); return toast(whyNot(x, y)); }
  if (L[0].fog) { after = null; name = name ? 'มุ่งไปทาง' + name.replace(/^(บุก|ไปที่|ไป)/, '') : 'มุ่งหน้าเข้าหมอก'; } const T0 = Z.HUT, i = Math.max(0, w.ship && !w.on && (Z.landOf(x, y) === Z.SOUTH || !w.done && Z.cargo(w) >= Z.NEED && dist([x, y], T0) < dist([T.x, T.y], T0) - 6) ? L.findIndex(q => q.by === 'ship') : 0), p = L[i]; if (!p.path.length) { if (after) after(); return; } play('click'); if (L.length === 1 && !p.fresh && !p.foe && !p.pirate && !p.hit && !p.food) return travel(p.path, after);
  set({ L, i, x, y, near, after, name, go() { const c = cur(this); travel(c.path, this.after); } }); if (L.length > 1) U.tipOnce('l-pick', 'ไปได้หลายแบบ แตะปุ่มในแถบด้านล่างเพื่อเทียบระยะกับของที่ใช้');
};
B.bar = P => {
  const pv = K.pv(), w = me(), res = S().res; let h;
  if (pv.dock) h = '<div class="d"><div class="big">สร้างท่าเรือตรงนี้</div><small>ต่อแพ พักทีม และเก็บลังได้ที่ท่า เรือใหญ่จอดได้เฉพาะที่ท่า</small></div>';
  else {
    const p = cur(pv), f = p.foe && FOES[p.foe], ship = p.by === 'ship' && !w.on && p.path.some(q => q.m === 'board'), tabs = pv.L.length > 1 ? `<div class="ways" role="tablist">${pv.L.map((q, i) => `<button role="tab" aria-selected="${i === pv.i}" data-w="${i}">${BY[q.by]}<small>${q.path.length} ช่อง${q.wood ? ' · ไม้ ' + q.wood : ''}${q.food ? ' · อาหาร ' + q.food : ''}</small></button>`).join('')}</div>` : '';
    const note = [p.water && 'ต่อสะพาน ' + p.water + ' ช่อง', p.get && 'ตัดไม้ระหว่างทางได้ ' + p.get, p.stop >= 0 && `<b class="bad">ไม้พอแค่ ${p.stop} ช่องแรก</b>`, p.rapid && p.by === 'raft' && 'ผ่านน้ำเชี่ยว ' + p.rapid + ' ช่อง', p.main && 'ข้ามสายน้ำใหญ่ กินอาหารสองเท่า ' + p.main + ' ช่อง', p.hit && `<b class="bad">ชนแก่ง ${p.hit} ครั้ง</b>`, p.food > res.food && '<b class="bad">อาหารไม่พอ ฝีพายจะช้าลง</b>', p.pirate && '<b class="bad">ผ่านเขตเรือโจร</b>', f && (pv.name && pv.name.startsWith('บุก') ? f.text : `<b class="bad">ผ่านเขต${f.name}</b>`)].filter(Boolean).join(' · ');
    h = `<div class="d">${tabs}<div class="big">${pv.name || (p.by === 'road' ? p.fresh ? 'ปูทาง ' + p.fresh + ' ช่อง' : 'เดินตามทางเดิม' : !p.sail ? 'ขึ้น' + (p.by === 'raft' ? 'แพ' : 'เรือใหญ่') : (p.by === 'raft' ? 'ล่องแพ ' : 'แล่นเรือใหญ่ ') + p.sail + ' ช่อง')}${p.wood ? `<span class="${p.stop >= 0 ? 'bad' : ''}">${pic('wood')}${p.wood}</span>` : ''}${p.food ? `<span class="${p.food > res.food ? 'bad' : ''}">${pic('food')}${p.food}</span>` : ''}${f ? `<span class="odds ${K.ODDS[pv.odds][1]}">${K.ODDS[pv.odds][0]}</span>` : ''}</div><small>${note || (p.by === 'road' ? 'ทางบกปลอดภัยจากเรือโจร' : 'น้ำนิ่งตลอดทาง')}</small>${ship ? `<div class="rows"><b>ฝีพาย</b>${[2, 4, 6].map(n => `<button data-r="${n}" aria-pressed="${w.rowers === n}">${n} คน</button>`).join('')}<small>${Z.ROW[w.rowers].name}</small></div>` : ''}</div>`;
  }
  P.innerHTML = `<div class="row">${h}<button class="btn sec" id="g-no">${pv.dock ? 'ดูที่อื่นก่อน' : 'ยกเลิก'}</button><button class="btn go" id="g-ok">${pv.dock ? pic('wood') + Z.COST.dock + ' สร้างท่า' : 'ไปกัน'}</button></div>`;
  for (const e of P.querySelectorAll('[data-w]')) e.onclick = () => { pv.i = +e.dataset.w; play('click'); set(pv); }; for (const e of P.querySelectorAll('[data-r]')) e.onclick = () => { w.rowers = +e.dataset.r; play('click'); const by = cur(pv).by, L = sorted(pv.x, pv.y, pv.near); if (L.length) { pv.L = L; pv.i = Math.max(0, L.findIndex(q => q.by === by)); } set(pv); };
  $('#g-no').onclick = () => { play('click'); set(null); }; $('#g-ok').onclick = X.confirm;
};
const box = (px, py, [x, y], W, h, z = 0) => { const [a, b] = G.iso(x, y, z); return Math.abs(px - a) < W && py < b + 8 && py > b - h; }, mid = p => [p[0] + .5, p[1] + .5];
const shown = k => { const b = boats[k], w = me(); return !!b && (!!w.found.lamp || Z.seen(w, Math.floor(b.x), Math.floor(b.y))); };
/** แตะของบนทะเลสาบ  คืน true เมื่อที่นี่จัดการแล้ว */
B.tap = (px, py, x, y) => {
  const w = me(); for (const k of SEA) if (shown(k) && box(px, py, [boats[k].x, boats[k].y], 34, 56)) { play('click'); toast(`${FOES[k].name} ${FOES[k].foes.length} ตัว เห็นไกล ${Z.SENSE} ช่อง เข้าใกล้แล้วจะไล่ปล้นลัง`); return true; }
  if (!w.team) return false; if (!w.ship && box(px, py, mid(Z.HULK), 70, 70)) return yard(), true; if (!w.found.lamp && Z.seen(w, ...ISLE.lamp) && box(px, py, mid(ISLE.lamp), 24, 92)) { if (Z.canFind(w, 'lamp')) X.discover('lamp'); else B.propose(...ISLE.lamp, true, null, 'ไปประภาคารเก่า'); return true; }
  if (Z.seen(w, ...Z.HUT) && box(px, py, mid(Z.HUT), 80, 110)) return trade(), true; if (Z.alive(w, 'lair') && Z.seen(w, ...Z.LAIR) && box(px, py, mid(Z.LAIR), 44, 64)) return X.tapFoe('lair'), true;
  if (!w.on) for (const k of ['raft', 'ship']) { const b = boats[k]; if (b && !(Z.seen(w, x, y) && Z.road(w, x, y)) && Z.seen(w, w[k].x, w[k].y) && box(px, py, [b.x, b.y], 40, k === 'ship' ? 84 : 26)) return B.propose(w[k].x, w[k].y, false, null, k === 'raft' ? 'ขึ้นแพ' : 'ขึ้นเรือใหญ่'), true; }
  return false;
};
/** เรือใหญ่เก่าที่ลานอู่ */
function yard() {
  const w = me(); if (w.ship) return; const wood = S().res.wood, li = (on, a, b) => `<li class="${on ? 'on' : ''}">${a}<small>${b}</small></li>`;
  const go = () => { const why = Z.canFix(w); card(`<h2>เรือใหญ่เก่า</h2><p class="c">ซ่อมเสร็จแล้วข้ามสายน้ำใหญ่ไปถึงหมู่บ้านฝั่งใต้ได้ บรรทุกได้ ${Z.ROOM.ship} ลัง แต่ฝีพายกินอาหารตามระยะทาง</p><ul class="site">${li(w.parts.sail, 'ใบเรือ', 'เกาะใกล้ฝั่งบ้าน')}${li(w.parts.rudder, 'หางเสือ', 'เกาะตะวันออก')}${li(wood >= Z.COST.ship, 'ไม้ ' + Math.min(wood, Z.COST.ship) + '/' + Z.COST.ship, 'จากคลังหมู่บ้าน')}${li(w.docks.length, 'ท่าเรือ', 'ให้เรือจอด')}</ul>`, why ? [['เข้าใจแล้ว', null, 'go']] : [['ซ่อมเรือ', repair, 'go'], ['ยังก่อน']]); }; if (Z.atYard(w)) go(); else B.propose(...Z.HOME, false, go, 'ไปลานอู่');
}
async function repair() {
  if (X.view() !== 'lake' || K.busy()) return; const w = me(), out = () => { K.busy(false); K.set({ hold: null }); }, q = Z.fix(w); if (!q.ok) { play('no'); return toast(q.why); } K.busy(true); K.save(); U.refresh(true); for (let i = 0; i < 4; i++) { play('hammer'); K.dust(Z.HULK[0] + rnd(-1, 2), Z.HULK[1] + rnd(0, 1), 10); await wait(280); if (K.w() !== w) return out(); } fleet(); play('done'); const b = boats.ship; K.set({ hold: G.iso(b.x, b.y) }); await wait(1500); if (K.w() !== w) return out(); splash(b.x, b.y, 18); K.busy(false); K.set({ hold: null }); K.hud();
  card(`<h2>เรือใหญ่ลงน้ำแล้ว</h2><p class="c">จอดรออยู่ที่ท่า ไม่ถูกน้ำพัด ข้ามสายน้ำใหญ่ได้ จอดได้เฉพาะที่ท่า เลือกจำนวนฝีพายได้ก่อนออกเรือ</p><p class="c">${w.done ? 'ออกเรือไปค้าขายได้เลย' : `เก็บลังให้ครบ ${Z.NEED} ลัง แล้วพาไปส่งที่ท่าเพื่อนบ้านฝั่งใต้`}</p>`, [['ไปต่อ', null, 'go']]);
}
B.won = (k, o) => { if (k === 'lair') card(`<h2>ล้มรังโจรน้ำแล้ว</h2><p class="c">${o.back ? 'ได้ลังที่ถูกปล้นคืน ' + o.back + ' ลัง กับของโจรอีกหนึ่ง' : 'ได้ลังของโจรหนึ่งลัง'} เก็บเข้าคลังแล้ว เรือโจรหายไปจากทะเลสาบพักใหญ่</p>`, [['ไปต่อ', null, 'go']]); };

/* ---------------------------------------------------------------- ท่าเพื่อนบ้าน */
B.visit = () => trade();
/** ส่งลังสามลังแรก แล้วหลังจากนั้นแลกของหรือฝากลังไปบ้านเพื่อน */
function trade() {
  const w = me(); if (!Z.atPort(w)) return B.propose(...Z.PORT.tiles[1], false, trade, 'ไปท่าเพื่อนบ้าน'); const got = Z.deliver(w);
  if (got) { play('win'); for (let i = 0; i < 4; i++) K.motes(w.team.x + rnd(-1, 2), w.team.y + rnd(-1, 2)); K.hud(); U.refresh(true); K.save(); return card(`<h2>เส้นทางเรือเปิดแล้ว</h2><p class="c">ส่งสินค้า ${got.n} ลังถึงมือเพื่อนบ้านฝั่งใต้ ต่อไปนี้พาลังมาแลกของที่นี่ได้ตลอด</p><div class="loot">${Object.entries(got.gain).map(([r, v]) => `<span>${pic(r)}+${v}<small>${R.RES[r]}</small></span>`).join('')}</div>`, [['ดูของที่แลกได้', trade, 'go'], ['ไปต่อ']]); }
  if (!w.done) return card(`<h2>ท่าเพื่อนบ้าน</h2><p class="c">คนที่นี่รอสินค้า ${Z.NEED} ลัง ตอนนี้บนเรือที่ท่านี้มี ${Z.aboard(w) ? Z.aboard(w).load : 0} ลัง</p><p class="c">ลังลอยอยู่ตามน้ำ เก็บแล้วเอาเข้าคลังที่ท่าของเราก่อน ขึ้นเรือใหญ่เมื่อไรลังจะขนตามไปเอง</p>`, [['เข้าใจแล้ว', null, 'go']]);
  const n = Z.aboard(w) ? Z.aboard(w).load : 0, F = G.friends && G.friends.crate, pals = F ? F.list() : [];
  U.modal(`<div class="dlg wood"><div class="hd"><h2>ท่าเพื่อนบ้าน</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><div class="sc"><p><b>ลังบนเรือ ${n} ลัง</b>${n ? '' : ' เก็บลังลอยน้ำแล้วพาเรือใหญ่มาที่นี่'}</p><b>แลกของ</b><div class="goods swap">${Object.entries(Z.DEAL).map(([k, [a, b]]) => `<button data-k="${k}" ${Z.canSwap(w, k) ? 'disabled' : ''}>${pic(k)}<b>${R.RES[k]} +${b}</b><small>ใช้ ${a} ลัง</small></button>`).join('')}</div>${pals.length ? `<b>ฝากลังไปบ้านเพื่อน</b><p class="tiny">ใช้ 1 ลัง เพื่อนได้ไม้ 10 ส่งบ้านเดียวกันได้วันละ ${window.Social.GIFT} ห่อ รวมของที่ลอยเอง</p><div class="goods swap">${pals.map((p, i) => `<button data-p="${i}" ${n ? '' : 'disabled'}>${pic('f_scout' + (p.l | 0) % 3)}<small>${esc(p.n)}</small></button>`).join('')}</div>` : ''}</div><div class="act"><button class="btn go" id="m-ok">ปิด</button></div></div>`);
  $('#m-x').onclick = $('#m-ok').onclick = () => { play('click'); U.shut(); }; const again = () => { K.hud(); U.refresh(true); K.save(); trade(); };
  for (const e of document.querySelectorAll('#modal [data-k]')) e.onclick = () => { const o = Z.swap(w, e.dataset.k); if (!o.ok) { play('no'); return toast(o.why); } play('collect'); toast('ได้' + R.RES[o.k] + ' ' + o.n, 'gd'); again(); };
  for (const e of document.querySelectorAll('#modal [data-p]')) e.onclick = () => { const p = pals[+e.dataset.p]; if (!F.room()) { play('no'); return toast('มีของรอส่งอยู่เต็มแล้ว รอให้สัญญาณกลับมาก่อน'); } if (!Z.ship(w)) return play('no'); F.send(p.c); play('place'); toast('ฝากลังไปบ้าน' + p.n + 'แล้ว', 'gd'); again(); };
}

/* ---------------------------------------------------------------- แผงทีม */
const dockPath = () => { const w = me(), D = [...w.docks].sort((a, b) => dist(a.foot, [w.team.x, w.team.y]) - dist(b.foot, [w.team.x, w.team.y])); return D.find(d => sorted(...d.foot).some(o => !o.fog)) || D[0]; };
/** กลับบ้าน: เดินหรือแล่นไปเอง หรือเรียกชาวบ้านพายเรือมารับ */
B.back = () => {
  const w = me(), own = () => B.propose(...Z.HOME, false, K.homeward, 'กลับบ้าน'), L = sorted(...Z.HOME); if (!w.on && Z.landOf(w.team.x, w.team.y) === Z.landOf(...Z.HOME)) return own();
  const lift = async () => { const q = Z.chased(w) ? Z.call(w) : await shift(() => Z.call(w)); if (!q) return; if (!q.ok) { play('no'); return toast(q.why); } play('done'); toast('ชาวบ้านพายเรือมารับถึงลานอู่แล้ว' + (q.food ? ' ใช้อาหาร ' + q.food : ''), 'gd'); };
  card(`<h2>กลับบ้าน</h2><p class="c">เรียกชาวบ้านพายเรือมารับ ใช้อาหาร ${Z.COST.call} ทีมกับเรือทุกลำจะกลับไปที่ฝั่งบ้าน${S().res.food < Z.COST.call ? ' อาหารไม่พอก็มารับ เอาเท่าที่มี' : ''}</p>`, [['เรียกเรือมารับ', lift, 'go'], ...(L.length && !L[0].fog ? [['พาทีมกลับเอง', own]] : []), ['ยังก่อน']]);
};
B.acts = () => {
  const w = me(); if (!w || !w.team) return null; const A = [], add = (i, c, h, f) => A.push([i, c, h, f]), d = Z.dockAt(w), own = d && !d.port, wood = S().res.wood;
  if (w.on) { if (!(w.on === 'raft' && Z.rapid(w.team.x, w.team.y))) add('a-wait', 'sec', 'จอดรอ', hang); if (w.docks.length) add('a-dock-go', 'sec', 'กลับท่า', () => B.propose(...dockPath().foot, false, null, 'กลับท่า')); return A; }
  if (Z.atPort(w)) add('a-trade', 'go', 'ค้าขาย', () => { play('click'); trade(); }); if (Z.atYard(w) && !Z.canFix(w)) add('a-fix', 'go', 'ซ่อมเรือใหญ่', yard); if (own && !Z.canRaft(w)) add('a-raft', w.raft || w.ship ? 'sec' : 'go', `${pic('wood')}${Z.COST.raft} ต่อแพ`, build); if (Z.bed(w) && Z.tired(w)) add('a-rest', 'go', 'พัก', K.rest);
  if (!d && w.docks.length < Z.DOCKS && Z.dockSpot(w)) add('a-dock', w.docks.length ? 'sec' : 'go', `${pic('wood')}${Z.COST.dock} สร้างท่า`, plant); if (wood < (Z.need(w) || Z.COST.water)) add('a-gather', 'sec', 'เก็บกิ่งไม้', K.gather); if (w.crates && Z.nearStore(w)) add('a-open', 'sec', 'เปิดลัง ' + w.crates, open);
  A.splice(3); return A;
};
B.badge = () => { const w = me(), b = w && Z.boat(w); return b ? `<div class="boat"><b>${w.on === 'raft' ? 'แพ' : 'เรือใหญ่'}</b><span>${w.on === 'raft' ? Array.from({ length: Z.hullMax(w) }, (_, i) => `<i class="pip${i < b.hull ? ' on' : ''}"></i>`).join('') : 'ฝีพาย ' + w.rowers}</span><span>ลัง ${b.load}/${Z.ROOM[w.on]}</span>${Z.hidden(w) ? '<span class="hid">ซ่อนอยู่</span>' : ''}</div>` : ''; };
B.key = () => { const A = B.acts(); return (A ? A.map(q => q[0] + q[1] + q[2]).join() : '') + B.badge(); };
B.hud = (on, P) => { P.classList.toggle('sea', !!me().on); };
function build() { const w = me(), why = Z.canRaft(w); if (why) { play('no'); return toast(why); } const f = () => { const q = Z.raft(w); if (!q.ok) return toast(q.why); delete boats.raft; fleet(); play('done'); splash(q.at[0] + .5, q.at[1] + .5, 12); K.hud(); K.save(); U.refresh(true); toast('แพพร้อมแล้ว แตะผืนน้ำหรือเกาะที่อยากไป', 'gd'); }; if (w.raft) K.ask('ต่อแพลำใหม่', 'แพลำเก่าที่จอดไว้ที่อื่นจะถูกปล่อยลอยไป' + (w.raft.load ? ' พร้อมลัง ' + w.raft.load + ' ลัง' : ''), 'ต่อแพใหม่', f); else f(); }
function plant() { const w = me(), why = Z.canDock(w); if (why) { play('no'); return toast(why); } play('click'); const at = Z.dockSpot(w); set({ dock: true, at, path: at.tiles, end: at.tiles[1], x: -9, y: -9, go() { const q = Z.dock(w); set(null); if (!q.ok) { play('no'); return toast(q.why); } play('done'); for (const c of q.at.tiles) K.dust(c[0] + .5, c[1] + .5, 10); K.reveal(q.seen); K.hud(); K.save(); U.refresh(true); toast('ท่าเรือพร้อมแล้ว ต่อแพได้เลย', 'gd'); } }); }
function open() { const w = me(), q = Z.unpack(w); if (!q) return; if (q.full) { play('no'); return toast('คลังไม้กับอาหารเต็มแล้ว เก็บลังไว้ก่อน'); } play('collect'); K.float(w.team.x + .5, w.team.y + .5, K.gains(q), 'heal'); K.hud(); K.save(); U.refresh(true); }
B.aim = () => { const w = me(); return w && w.team ? Z.aim(w) : null; };

/* ---------------------------------------------------------------- วาด */
const bob = b => G.reduced ? 0 : Math.sin(K.t() * 1.9 + b.ph) * .9;
/** เรือ: ส่วนใต้น้ำจางหาย มีฟองรอบตัวและคลื่นท้ายเรือ */
function drawBoat(c, b, al = 1) {
  const t = K.t(), [px, py] = G.iso(b.x, b.y, WL), y = py + Math.round(bob(b)), moving = b.to || b.wake, f = moving ? Math.floor(t * 5) % 3 : 0, key = b.kind === 'raft' ? 'raft.' + b.dir : `${b.kind}.${b.dir}.${f}`, L = b.kind === 'ship' ? 58 : b.kind === 'pir' ? 44 : 34; c.globalAlpha = al;
  c.save(); c.translate(px, py + 3); c.transform(1, b.dir % 2 ? -.42 : .42, 0, 1, 0, 0); c.fillStyle = 'rgba(10,40,62,.35)'; c.beginPath(); c.ellipse(0, 3, L, L * .32, 0, 0, 7); c.fill(); c.strokeStyle = `rgba(226,250,246,${moving ? .8 : .45})`; c.lineWidth = 2; c.setLineDash([9, 5]); c.lineDashOffset = t * (moving ? 40 : 8); c.beginPath(); c.ellipse(0, 3, L + 3, L * .34 + 2, 0, 0, 7); c.stroke(); c.restore(); c.setLineDash([]);
  if (moving) { const [a, d] = AX[b.dir]; for (let i = 1; i < 4; i++) { const [wx, wy] = G.iso(b.x - a * (.7 + i * .5), b.y - d * (.7 + i * .5), WL); c.globalAlpha = al * (.5 - i * .12); c.strokeStyle = '#e6fbf6'; c.lineWidth = 1; c.beginPath(); c.ellipse(wx, wy, 9 + i * 6, 4 + i * 2.6, 0, 0, 7); c.stroke(); } } c.globalAlpha = al; G.spr(c, 'dock', key, px, y); c.globalAlpha = 1;
}
const RUN = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Z.dirOf(Z.flow(x, y)); if (d) RUN.push([x, y, ...d, Z.main(x, y)]); }
/** น้ำเชี่ยว: เส้นฟองวิ่งตามทิศน้ำ  สายน้ำใหญ่ถี่และขาวกว่า */
B.under = (c, on) => {
  const w = me(), t = G.reduced ? 0 : K.t(); for (const [x, y, a, b, big] of RUN) {
    if (!w.seen[y * N + x]) continue; const [px, py] = G.iso(x + .5, y + .5, WL); if (!on(px, py, 40)) continue; const vx = (a - b) * 32, vy = (a + b) * 16, h = (x * 7 + y * 13) % 10 / 10; G.diamond(c, x, y, WL); c.fillStyle = big ? 'rgba(10,38,84,.34)' : 'rgba(190,240,236,.2)'; c.fill();
    for (let i = 0; i < 3; i++) { const k = ((t * (big ? 1.5 : 1.05) + h + i * .37) % 1) - .5, o = ((x * 3 + y * 5 + i * 4) % 7 - 3) * .13, ex = px + vx * k + (a ? -32 : 32) * o, ey = py + vy * k + 16 * o, l = big ? .42 : .36; c.globalAlpha = Math.max(0, 1 - Math.abs(k) * 1.7) * .95; c.strokeStyle = big ? '#f4fffd' : '#d2f4ee'; c.lineWidth = i ? 2 : 3; c.beginPath(); c.moveTo(ex | 0, ey | 0); c.lineTo(ex + vx * l | 0, ey + vy * l | 0); c.stroke(); }
  } c.globalAlpha = 1;
};
const arrow = (c, x, y, [a, b], col) => { const [px, py] = G.iso(x + .5, y + .5, WL), vx = (a - b) * 11, vy = (a + b) * 5.5; c.fillStyle = col; c.beginPath(); c.moveTo(px + vx, py + vy); c.lineTo(px - vx * .5 - vy * 1.1, py - vy * .5 + vx * .4); c.lineTo(px - vx * .5 + vy * 1.1, py - vy * .5 - vx * .4); c.closePath(); c.fill(); };
/** เส้นทางที่กำลังเลือก: บนบก บนน้ำ และจุดที่น้ำเชี่ยวจะพัดไป */
B.plan = (c, pv) => {
  if (pv.dock) { for (const q of pv.at.tiles) { G.diamond(c, ...q, WL); c.fillStyle = 'rgba(120,240,190,.55)'; c.fill(); } return; } const p = cur(pv); p.path.forEach((m, i) => { const [x, y] = m.to, sail = m.m === 'sail' || m.m === 'board', bad = p.stop >= 0 && i >= p.stop && !sail; if (m.via) { G.diamond(c, ...m.via, WL); c.fillStyle = 'rgba(120,226,240,.3)'; c.fill(); arrow(c, ...m.via, Z.dirOf(Z.flow(...m.via)), '#f4fffd'); } G.diamond(c, x, y, sail ? WL : Math.max(0, B.z(x + .5, y + .5))); c.fillStyle = bad || m.hit ? 'rgba(220,60,50,.55)' : sail ? 'rgba(120,236,240,.46)' : m.k === 'road' ? 'rgba(255,244,190,.28)' : m.k === 'water' ? 'rgba(255,190,80,.62)' : 'rgba(255,214,92,.5)'; c.fill(); if (i === p.path.length - 1) { c.strokeStyle = '#fff4a4'; c.lineWidth = 2; c.stroke(); } });
};
/** ช่องของท่าวาดเองใน draw */
B.path = (c, L, x, y) => !!Z.pierAt(me(), x, y);
const ring = (c, x, y, r, col, fill) => { const [px, py] = G.iso(x, y, WL); c.strokeStyle = `rgba(${col},.85)`; c.lineWidth = 2; c.setLineDash([7, 6]); c.lineDashOffset = -K.t() * 7; c.beginPath(); c.ellipse(px, py, r * 45.2, r * 22.6, 0, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = `rgba(${col},${fill || .07})`; c.fill(); };
B.draw = (c, L, { put, on }) => {
  const w = me(), t = K.t(), clear = (x, y) => X.fogAt(x, y) < 1, top = 2 * N; if (!G.img.dock) return;
  for (const p of [...w.docks, Z.PORT]) { if (!Z.seen(w, ...p.foot)) continue; const [dx, dy] = p.dir, q = dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3; p.tiles.forEach(([x, y], i) => { const [px, py] = G.iso(x + .5, y + .5); if (on(px, py)) L.push([x + y + .2, () => G.spr(c, 'dock', i ? 'end.' + q : 'pier' + (dx ? '~' : ''), px, py)]); }); }
  if (!K.bt()) for (const k of SEA) if (shown(k)) { const b = boats[k], p = w.sea[k]; if (w.found.lamp) { c.fillStyle = 'rgba(255,214,150,.75)'; FOES[k].loop.forEach(([x, y], i) => { if ((i + Math.floor(t * 4)) % 4) return; const [a, d] = G.iso(x + .5, y + .5, WL); if (on(a, d, 0)) c.fillRect(a - 1, d - 1, 3, 2); }); } if (!p.cool && w.team) ring(c, b.x, b.y, Z.SENSE, p.mad ? '255,70,50' : '226,84,60', p.mad ? .16 : 0); }
  for (const i of Z.STONE) { const [x, y] = xy(i); if (!clear(x, y)) continue; const [px, py] = G.iso(x + .5, y + .5, WL); if (!on(px, py)) continue; const f = Math.sin(t * 5 + i); c.fillStyle = 'rgba(240,255,252,.75)'; c.beginPath(); c.ellipse(px, py + 2, 25 + f, 11 + f * .6, 0, 0, 7); c.fill(); put('world', i % 2 ? 'rock1' : 'rock2', x + .5, y + .5, .1, false); }
  for (const i of Z.REED) { const [x, y] = xy(i); if (!clear(x, y)) continue; for (let j = 0; j < 4; j++) { const a = ((i * 7 + j * 31) % 17) / 17, b = ((i * 13 + j * 19) % 23) / 23; put('world', 'reeds', x + (j % 2) * .5 + a * .4 + .05, y + (j >> 1) * .5 + b * .4 + .05, .15, false, 14); } }
  for (const i of Z.floats(w)) { const [x, y] = Z.FLOAT[i]; if (!Z.seen(w, x, y)) continue; const [px, py] = G.iso(x + .5, y + .5, WL + Math.sin(t * 2 + i) * .03); if (!on(px, py)) continue; c.strokeStyle = 'rgba(230,252,246,.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(px, py + 2, 21 + Math.sin(t * 2 + i) * 2, 9, 0, 0, 7); c.stroke(); L.push([x + y + 1, () => G.spr(c, 'dock', 'crate.' + (Math.sin(t * 2 + i) > 0 ? 1 : 0), px, py)]); }
  const [hx, hy] = Z.HOME; if (!w.ship) put('dock', 'hulk', Z.HULK[0] + .5, Z.HULK[1] + .5, .8, true, 50); else put('world', 'drift', Z.HULK[0] + .5, Z.HULK[1] + .5); put('world', 'house2', hx + 2.6, hy - 3.4, 0, true, 40); put('world', 'lantern', hx + 1.8, hy - .9); put('world', 'banner', hx - 1.6, hy - 1.6);
  if (Z.seen(w, ...Z.LAIR)) { const [x, y] = Z.LAIR; put('dock', 'den', x + .5, y + .5, .6, true, 40); if (Z.alive(w, 'lair')) put('world', 'camp', x + 1.4, y + 2.6); for (let i = 0; i < Math.min(4, w.stolen); i++) put('dock', 'crate.0', x - 1.2 + i * .55, y + 1.9 + (i % 2) * .4, 0, false); }
  for (const k in boats) {
    const b = boats[k]; if (b.kind === 'pir' ? !shown(k) : !Z.seen(w, Math.floor(b.x), Math.floor(b.y))) continue; const [px, py] = G.iso(b.x, b.y); if (!on(px, py, 120)) continue; const D = b.x + b.y - (b.kind === 'raft' ? .4 : .2), load = w[k] && w[k].load || 0; L.push([D, () => drawBoat(c, b)]);
    for (let i = 0; i < Math.min(load, 3); i++) { const [u, v] = deck(b, b.kind === 'raft' ? [[-.62, .3], [-.62, -.3], [0, 0]][i] : [[-1.25, .12], [-1.3, -.2], [-1.0, 0]][i]), [a, d] = G.iso(u, v, DECK[b.kind]); L.push([D + .1 + i * .01, () => G.spr(c, 'dock', 'crate.0', a, d + bob(b))]); }
    if (k === 'ship' && w.on === 'ship') SEAT.slice(0, w.rowers).forEach((q, i) => { const [u, v] = deck(b, q), key = CREW[i] + `.walk.${b.dir}.${b.to || b.wake ? Math.floor(t * 6) % 6 : 0}`, [a, d] = G.iso(u, v, DECK.ship - .1); L.push([D + .02 + (u + v - b.x - b.y) * .01, () => G.spr(c, 'people', key, a, d + bob(b))]); });
  }
  for (const q of sinks) L.push([q[0].x + q[0].y, () => { c.save(); const [px, py] = G.iso(q[0].x, q[0].y, WL); c.beginPath(); c.rect(px - 100, py - 200, 200, 212); c.clip(); c.translate(0, q[1] * 60); drawBoat(c, q[0], Math.max(0, 1 - q[1])); c.restore(); }]);
};
B.site = (k, x, y, { c, L, put, on }) => {
  const w = me(); if (!G.img.dock || !Z.seen(w, x | 0, y | 0)) return; if (k === 'lamp') { put('dock', w.found.lamp ? 'beacon1' : 'beacon0', x, y, .4, true, 20); if (w.found.lamp) { const [px, py] = G.iso(x, y), t = K.t(); if (on(px, py, 160)) L.push([2 * N + 9, () => G.glow(c, px, py - 74, 90, '255,206,110', .5 + .15 * Math.sin(t * 3))]); } return; }
  put('dock', 'hut', x, y, 1, true, 60); put('world', 'house', x - 3.5, y + 2.5, 0, true, 40); put('world', 'house2', x + 2.9, y - 3.7, 0, true, 40); put('world', 'banner', Z.PORT.foot[0] + .5, Z.PORT.foot[1] + 1.7);
};
/** ตัวละครที่อยู่บนเรือไม่มีเงาบนพื้น และขยับตามคลื่น */
B.actor = (c, L, a) => { const bt = K.bt(), b = a.on ? boats[a.on] : null, sea = bt && bt.sea && (a.u || a.pet); if (!b && !sea) return false; L.push([b ? b.x + b.y + .15 + (a.x + a.y - b.x - b.y) * .1 : a.x + a.y + 1.2, () => { if (!b) return K.drawActor(c, a); const o = a.oy; a.oy += bob(b); K.drawActor(c, a); a.oy = o; }]); return true; };
/** โคมที่หัวท่าตอนกลางคืน */
B.glow = (c, n) => { const w = me(); if (n <= .02 || !w) return; const f = (x, y, h, r) => { const [px, py] = G.iso(x, y); G.glow(c, px, py - h, r, '255,176,72', n * (.85 + .12 * Math.sin(K.t() * 3 + x))); }; for (const p of [...w.docks, Z.PORT]) if (Z.seen(w, ...p.foot)) f(...mid(p.tiles[1]), 34, 40); f(Z.HOME[0] + 1.8, Z.HOME[1] - .9, 30, 40); if (w.found.lamp) f(...mid(ISLE.lamp), 78, 60); };
B.marks = (put, live) => {
  const w = me(); if (!w) return; const sn = p => Z.seen(w, ...p), at = (k, on, p, h, txt, c) => put('l_' + k, live && on, p[0] + .5, p[1] + .5, h, txt, c); at('yard', true, Z.HULK, 2.2, w.ship ? 'ลานอู่' : 'เรือใหญ่เก่า', 'good'); at('sail', !w.parts.sail && w.docks.length, ISLE.sail, 1.7, 'ใบเรือ', sn(ISLE.sail) ? 'good' : 'fogy'); at('rudder', !w.parts.rudder && w.docks.length, ISLE.rudder, 1.7, 'หางเสือ', sn(ISLE.rudder) ? 'good' : 'fogy'); at('port', w.done || w.ship || sn(Z.HUT), Z.HUT, 3.6, 'ท่าเพื่อนบ้าน', sn(Z.HUT) ? 'good' : 'fogy'); if (w.stolen) at('stolen', Z.alive(w, 'lair'), Z.LAIR, 3.4, 'ลังของเรา ' + w.stolen, 'fogy');
  for (const k of SEA) { const b = boats[k]; put('l_' + k, live && shown(k), b ? b.x : 0, b ? b.y : 0, 2.1, b && w.sea[k].mad ? 'กำลังไล่เรา' : 'เรือโจร'); }
};

/* ---------------------------------------------------------------- ในแผงสำรวจของหมู่บ้าน */
B.row = () => {
  const w = me(); if (!w) return ''; const t = w.team; if (!w.cv) return `<div class="stage lock"><div class="th laketh"></div><div><h3>ทะเลสาบ</h3><small>${home().found.dock ? 'พาทีมไปที่ท่าเรือร้างในป่าลึก แล้วเดินต่อไปถึงทะเลสาบ' : 'ว่ากันว่ามีเรือใหญ่จอดทิ้งไว้ ต้องหาท่าเรือร้างในป่าลึกให้เจอก่อน'}</small></div><button class="btn" disabled>ยังไปไม่ถึง</button></div>`;
  const [a, b] = Z.goal(w), n = w.crates + (w.ship ? w.ship.load : 0) + (w.raft ? w.raft.load : 0); return `<div class="stage"><div class="th laketh"></div><div><h3>ทะเลสาบ</h3><small>${t ? 'ทีมกำลังอยู่ที่ทะเลสาบ' : a + ' · ' + b}</small><div class="cost"><span>ลังสินค้า ${n}</span>${w.done ? '<span>เส้นทางเรือเปิดแล้ว</span>' : ''}</div></div><button class="btn go" data-wild="lake">${t ? 'ไปที่ทีม' : 'ดูทะเลสาบ'}</button></div>`;
};
Object.assign(B, { boats, go: travel, trade, yard, hang, cross, show, fleet, shown });
})();
