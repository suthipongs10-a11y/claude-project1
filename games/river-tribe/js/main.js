/* จุดเริ่มเกม ลูปหลัก การแตะ/ลาก บันทึกเกม และการเดินทาง */
(function () {
'use strict';
const G = window.G, R = window.Rules, V = G.village, U = G.ui, B = G.battle, $ = q => document.querySelector(q);
let S, H = null, m, running = false;                                     // S = เกมของเรา  H = หมู่บ้านเพื่อนที่กำลังเยี่ยม
const cv = $('#cv');

/* ---- บันทึก */
let ls = null; try { ls = window.localStorage; } catch (e) {}
if (ls && window.SAVE_PREFIX) { const l = ls, p = window.SAVE_PREFIX; ls = { getItem: k => l.getItem(p + k), setItem: (k, v) => l.setItem(p + k, v), removeItem: k => l.removeItem(p + k) }; }      // หน้าทดลองเก็บเซฟแยก ไม่แตะหมู่บ้านจริง
const store = G.store = window.Store(ls, [...crypto.getRandomValues(new Uint8Array(8))].map(b => (b % 36).toString(36)).join(''));
/** กล่องปัจจุบัน: ตัวตนกับเซฟไปด้วยกันเสมอ */
G.box = () => { if (G.world) G.world.flush(S); return { ...G.friends.me(), s: S }; };
/** เขียนได้เฉพาะหน้าที่กำลังเล่น หน้าที่เปิดค้างไว้หรือถูกหน้าอื่นรับช่วงไปแล้วจะไม่เขียนทับของใหม่กว่า */
G.save = () => { if (!S || G.hold || !running) return false; if (!store.own()) return G.friends.away(); return store.write(G.box()); };
addEventListener('storage', e => { if (e.key === store.LOCK && running && !store.own()) G.friends.away(); });
addEventListener('pageshow', () => { if (running && !store.own()) G.friends.away(); });
/** หยุดหน้านี้: ไม่เดินเวลา ไม่เขียนเซฟ (หมู่บ้านถูกเปิดเล่นที่อื่นแล้ว) */
G.freeze = () => { G.hold = true; running = false; G.audio.stop(); };
/* ---- คืนเฝ้ายาม: จุดคบไฟ เฝ้าทางละศึก ทางใดแตกทีมที่ยันได้วิ่งกลับมาขวางหน้าศูนย์เผ่า แล้วจึงเช้า */
let skip = null; const hush = ms => new Promise(r => { if (G.fast) return r(); const id = setTimeout(done, ms); function done() { clearTimeout(id); skip = null; r(); } skip = () => { V.day = V.sky; done(); }; });
G.night = async (st, T) => {
  const res = { held: [], saved: false, ko: [], rounds: 0 }, hps = [], left = []; let bad = null;
  const dark = () => { $('#toasts').innerHTML = ''; document.body.dataset.mode = 'night'; G.audio.mood('night'); }, look = i => { const [x, y] = V.roadAt(i); G.pan(x, y + (G.view.w < 560 ? 60 : 30)); };
  dark(); V.dusk(T); G.audio.play('hammer'); look(0); await hush(2100); look(1); await hush(1700);
  const fight = async (rd, L, o) => { const q = await B.start({ stage: st, scene: rd.scene, title: rd.name, state: S, team: R.team(S, L), foes: rd.foes, mul: rd.mul, hit: rd.hit, mod: rd.mod, ...o }); B.stop(); dark(); res.rounds += q.rounds; res.ko.push(...q.ko.filter(k => !res.ko.includes(k))); return q; };
  for (const i of [0, 1]) {
    const rd = st.roads[i]; look(i); await U.watch(st, T, res.held, i); const o = await fight(rd, T[i].ids, { pet: T[i].pet, dish: T[i].dish, has: rd.has });
    res.held[i] = o.over === 'win'; hps[i] = o; left[i] = o.units.filter(u => u.side && u.hp > 0).map(u => ({ key: u.key, hp: u.hp / u.max, trait: u.trait })); if (!res.held[i]) bad = bad || o;
  }
  if (res.held[0] !== res.held[1]) {
    const w = res.held[0] ? 0 : 1, L = left[1 - w], rd = st.roads[1 - w], hp = {}; for (const id of T[w].ids) hp[id] = hps[w].hp[id] ? Math.min(1, hps[w].hp[id] + R.NIGHT.rest) : 0; const up = T[w].ids.filter(id => hp[id]);
    if (up.length) { const c = S.b[0]; V.rally([...up, T[w].pet], w); G.pan(...G.iso(c.x + 1.5, c.y + 2.5)); if (await U.stand(st, T, res.held, L, hp) === 'go') { const o = await fight({ ...rd, name: 'หน้าศูนย์เผ่า', scene: 6, foes: L.map(q => q.key) }, up, { hp, left: L, pet: T[w].pet, dish: T[w].dish, used: hps[w].used }); res.saved = o.over === 'win'; if (!res.saved) bad = o; } }
  }
  const r = R.dawn(S, st, res); G.save(); V.dawn(); G.audio.mood('home'); if (r.win) G.audio.play('win'); await hush(1100);
  const again = await U.dawn(st, T, res, r, bad); document.body.dataset.mode = 'village'; U.refresh(true); told(); if (again === 'again') U.night();
};
const catchUp = () => { const n = R.advance(S, m, Date.now()); events(n, true); R.sync(S, m); V.grid(); U.refresh(true); return n; };
/** เปลี่ยนไปเล่นเซฟอื่นทั้งก้อน (จากเซิร์ฟเวอร์หรือหมู่บ้านก่อนหน้า) */
G.adopt = s => { S = s; R.load(S); G.lastTeam = G.lastNight = null; if (!H) V.init(S, m); U.init(S, m); if (!H) home(); if (running) { catchUp(); if (!H) setTimeout(told, 1200); } return G.save(); };
G.state = () => S; G.map = () => m; G.running = () => running;
/** สลับฉากไปหมู่บ้านเพื่อน หรือกลับบ้านเมื่อ h = null  เกมของเราเดินเวลาต่อตลอด */
G.setHost = h => { H = h; V.init(h || S, m); home(); document.body.dataset.mode = h ? 'visit' : 'village'; if (!h) { G.play(); if (running) told(); } };
G.reset = () => { const n = S.net; S = R.newGame(Date.now(), m); if (n) S.net = n; G.lastTeam = G.lastNight = null; V.init(S, m); U.init(S, m); home(); G.save(); G.friends.home(); };
const home = () => { const [x, y] = G.view.w < 560 ? G.iso(...(H ? [10.6, 13.4] : [9, 14])) : G.iso(11.5, 12.8); G.cam.x = x; G.cam.y = y; pan = null; G.clampCam(); };

/* ---- กล้อง */
let pan = null; G.pan = (x, y) => { pan = x == null ? null : { x, y }; };      // ไม่ใส่ค่า = หยุดเลื่อน
G.focus = b => { const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2); G.pan(x, y); };

/* ---- คำสั่งบนฉาก */
/** รดน้ำทั้งสวน */
G.waterAt = id => { const b = R.find(S, id), r = R.water(S, m, id); if (!r.ok) { G.audio.play('no'); return U.toast(r.why); } G.audio.play('heal'); V.sprinkle(b); G.save(); U.refresh(true); };
/** แตะไล่โจรก่อนถึงแปลง */
G.shoo = (sx, sy) => { const r = R.shoo(S); if (!r.ok) return; G.audio.play('done'); U.fly(r.k, r.n, sx, sy); U.toast('ไล่โจรทัน ผักอยู่ครบ', true); U.tipOnce('guard', 'ให้คู่หูเฝ้าสวน หรือตั้งหอใกล้สวน โจรจะไม่กล้าเข้ามา'); G.save(); U.refresh(true); };
G.collectAt = id => { const b = R.find(S, id), r = R.collect(S, m, id); if (!r.ok) { U.toast(r.why); G.audio.play('no'); if (b.beds && V.sel !== id) { U.select(id); U.refresh(); } return; } const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2), p = G.worldToScreen(x, y - 50); G.audio.play('collect'); Object.entries(r.got || { [r.k]: r.n }).forEach(([k, n], i) => U.fly(k, n, p[0] + i * 34, p[1] - i * 10)); for (const k in r.got || { [r.k]: 1 }) if (R.ING.includes(k)) U.tipOnce('ing-' + k, R.RES[k] + 'เก็บไว้ที่โรงครัว ' + U.use(k)); if (r.full) U.toast('คลัง' + R.RES[r.full] + 'เต็ม บางแปลงยังไม่ได้เก็บ'); if (b.beds) V.burst(b, ['#98f4d2', '#fff4a4', '#8cc255']); b.pop = 1; const w = R.worker(S, b), a = w && V.actors.get(w.id); if (a) a.hop = 1; G.save(); U.refresh(true); };
G.helpAt = id => { const b = R.find(S, id), r = R.help(S, id); if (!r.ok) { if (r.why) U.toast(r.why); return; } G.audio.play('hammer'); b.pop = .6; const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2, G.zAt(b.x, b.y)); for (let i = 0; i < 8; i++) V.fx.push({ k: 'bit', x, y: y - 18, vx: (Math.random() - .5) * 110, vy: -40 - Math.random() * 60, c: ['#fff4a4', '#e8bd6c', '#fff'][i % 3], t: 0, d: .5 }); V.fly.push({ x, y: y - 56, t: 0, s: '−2 วิ' }); U.refresh(true); };
/** กำลังดูลุ่มน้ำอยู่: ของในหมู่บ้านแตะไม่ได้ */
const far = () => !!G.world && G.world.far();
function tap(sx, sy, touch) {
  const [px, py] = G.screenToWorld(sx, sy); if (H) return G.friends.tap(V.hit(px, py), sx, sy); if (far()) return G.world.tap(px, py);
  if (V.place) { const t = V.hit(px, py); if (t && t.thief) { if (!t.off) return G.shoo(sx, sy); return G.pan(t.thief.px, t.thief.py); } const n = R.BUILD[V.place.type].size, [gx, gy] = G.iso(V.place.x + n / 2, V.place.y + n / 2, m.tile(V.place.x, V.place.y) === 'h' ? 1 : 0); if (Math.abs(px - gx) < n * 26 && py > gy - 60 && py < gy + n * 14) { if (!touch) return U.confirmPlace(); return; } V.placeAt(px, py); U.placeBar(); if (!touch) U.confirmPlace(); return; }
  const h = V.hit(px, py);
  if (!h && G.world && G.world.tap(px, py)) return;
  if (!h) { if (U.isOpen()) { U.close(); U.refresh(); } return; }
  if (h.b) {
    const b = h.b; if (b.ready || R.ripe(b).length) return G.collectAt(b.id); if (h.hot && R.thirsty(S, m, b)) return G.waterAt(b.id);
    if (V.sel === b.id || b.st === 'build') { const tr = b.type === 'training' && S.p.some(p => p.busy && p.busy.t === 'train'); if (b.left > 0 || tr) G.helpAt(b.id); }
    G.audio.play('click'); if (V.sel !== b.id) { U.select(b.id); U.refresh(); }
  } else if (h.drift) { const r = R.pickDrift(S, h.drift.id); if (r.ok) { G.audio.play('collect'); U.fly(r.k, r.n, sx, sy); G.save(); U.refresh(true); } }
  else if (h.float) G.friends.pick(h.float, sx, sy);
  else if (h.guest) { h.guest.hop = 1; U.toast(h.guest.name + 'แวะมาช่วยงาน'); }
  else if (h.torch) U.night(h.torch - 1);
  else if (h.raid) U.team(R.raidStage(S));
  else if (h.den) { if (!h.off) return U.team(R.denStage(S)); U.close(); G.pan(...G.iso(...V.DEN)); }
  else if (h.thief) { if (!h.off) return G.shoo(sx, sy); G.pan(h.thief.px, h.thief.py); U.close(); U.toast('แตะตัวโจรเพื่อไล่'); }
  else if (h.p) { const a = V.actors.get(h.p); a.hop = 1; U.open('person', { id: h.p }); }
  else if (h.duck) { h.duck.hop = 1; G.audio.play('click'); }
  else if (h.pet) { V.actors.get(h.pet).hop = 1; G.audio.play('guard'); }
}

/* ---- อินพุต */
const pt = new Map(); let drag = null, pinch = null, hold = null;
const live = () => /^(village|visit)$/.test(document.body.dataset.mode);
const canHold = (x, y) => { const h = !H && !far() && !V.place && V.hit(...G.screenToWorld(x, y)); return h && h.b ? h.b : null; };
cv.addEventListener('pointerdown', e => {
  G.audio.start(); try { cv.setPointerCapture(e.pointerId); } catch (q) {} pt.set(e.pointerId, [e.clientX, e.clientY]); if (B.on || !live()) { drag = { x: e.clientX, y: e.clientY, mv: false }; return; }
  if (pt.size === 2) { const [a, b] = [...pt.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; drag = null; clearTimeout(hold); return; }
  let ghost = false; if (V.place) { const n = R.BUILD[V.place.type].size, [px, py] = G.screenToWorld(e.clientX, e.clientY), [gx, gy] = G.iso(V.place.x + n / 2, V.place.y + n / 2, m.tile(V.place.x, V.place.y) === 'h' ? 1 : 0); ghost = Math.abs(px - gx) < n * 34 && py > gy - 74 && py < gy + n * 20; }
  drag = { x: e.clientX, y: e.clientY, cx: G.cam.x, cy: G.cam.y, mv: false, ghost }; pan = null;
  const b = canHold(e.clientX, e.clientY); clearTimeout(hold); if (b) hold = setTimeout(() => { if (drag && !drag.mv) { drag.held = true; U.close(); U.place(b.type, b); drag.ghost = true; pan = null; } }, 480);
});
cv.addEventListener('pointermove', e => {
  if (pt.has(e.pointerId)) pt.set(e.pointerId, [e.clientX, e.clientY]);
  if (B.on) return;
  if (pinch && pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > pinch.d * 1.22 || d < pinch.d / 1.22) { G.zoomBy(d > pinch.d ? 1 : -1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch.d = d; } return; }
  if (!drag) { if (V.place && e.pointerType === 'mouse' && (pan = null, true) && V.placeAt(...G.screenToWorld(e.clientX, e.clientY))) U.placeBar(); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.mv && Math.hypot(dx, dy) < 7) return; drag.mv = true; clearTimeout(hold);
  if (drag.ghost && V.place && (e.pointerType !== 'mouse' || drag.held)) { if (V.placeAt(...G.screenToWorld(e.clientX, e.clientY))) { U.placeBar(); } return; }
  if (drag.cx != null) { const k = G.view.dpr / G.cam.z; G.cam.x = drag.cx - dx * k; G.cam.y = drag.cy - dy * k; G.clampCam(); }
});
const up = e => { clearTimeout(hold); pt.delete(e.pointerId); if (pt.size < 2) pinch = null; const d = drag; if (!pt.size) drag = null; if (!d || d.mv || d.held || e.type === 'pointercancel') return; if (skip) return skip(); if (G.world && G.world.tapFight(e.clientX, e.clientY)) return; if (B.on) return B.tap(e.clientX, e.clientY); if (live()) tap(e.clientX, e.clientY, e.pointerType !== 'mouse'); };
cv.addEventListener('touchend', e => e.preventDefault(), { passive: false });      // ไม่ให้เบราว์เซอร์ส่งคลิกตามหลัง: แผงที่เพิ่งเปิดใต้นิ้วจะโดนกดเอง
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (!B.on && Math.abs(e.deltaY) > 2 && performance.now() - (cv._w || 0) > 110) { cv._w = performance.now(); G.zoomBy(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY); } }, { passive: false });
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (V.place) { V.place = null; U.placeBar(); } });
addEventListener('keydown', e => {
  if (G.hold || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (U.key(k)) return;
  if (B.on) { if (k === 'q') B.plan('rush'); else if (k === 'w') B.plan('guard'); else if (k === 'e') B.armPet(); else if ('123'.includes(k)) { const b = $('#sk' + (k - 1)); if (b && !b.disabled) b.click(); } return; }
  if (H && k === 'escape') return G.friends.leave(); if (H && !k.startsWith('arrow')) return; if (!live()) return; if (far() && !k.startsWith('arrow')) return G.world.key(k);
  if (k === 'escape') { if (V.place) { V.place = null; U.placeBar(); } else U.close(); U.refresh(); } else if (k === 'b') U.open('build'); else if (k === 'p') U.open('people'); else if (k === 'm') U.open('map'); else if (k === 'r' && V.place) V.place.f ^= 1;
  const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (d) { if (V.place) { const P = V.place; P.x += d[0] || d[1] * 0; P.y += d[1]; V.checkPlace(); U.placeBar(); } else if (!document.activeElement || document.activeElement === document.body) { G.cam.x += d[0] * 40; G.cam.y += d[1] * 28; G.clampCam(); } } else if (k === 'enter' && V.place && document.activeElement === document.body) U.confirmPlace();
});
document.querySelectorAll('#dock button').forEach(b => b.onclick = () => { G.audio.start(); U.open(b.dataset.p); });
$('#quest').onclick = () => { G.audio.start(); U.claim(); }; $('#crest').onclick = () => { if (G.world && G.world.far()) { if (G.world.busy()) return; G.world.home(); } G.focus(S.b[0]); U.select(S.b[0].id); };
$('#s-in').onclick = () => G.zoomBy(1); $('#s-out').onclick = () => G.zoomBy(-1); $('#s-menu').onclick = U.menu;
$('#s-snd').onclick = () => { G.audio.start(); $('#s-snd').setAttribute('aria-pressed', G.audio.toggle()); }; $('#s-snd').setAttribute('aria-pressed', G.audio.on);
$('#p-rush').onclick = () => B.plan('rush'); $('#p-guard').onclick = () => B.plan('guard'); $('#p-pet').onclick = B.armPet; $('#b-auto').onclick = B.toggleAuto; $('#b-fast').onclick = B.toggleFast; $('#b-quit').onclick = B.quit; if (G.world) G.world.wire();

/* ---- ออกเดินทาง */
G.trip = async (st, ids) => {
  const dish = S.trip.dish, foes = st.foes, hp = {}, gain = {}, ko = []; let o, win = true, used = false, rounds = 0;
  const fight = (f, title) => B.start({ stage: st, bags: st.bags, state: S, team: ids.filter(i => !ko.includes(i)).map(i => R.person(S, i)), foes: f, hp, pet: S.trip.pet, dish, used, mul: st.mul, hit: st.hit, mod: st.mod, title }).then(o => { used = used || o.used; rounds += o.rounds; return o; });
  let beat = 0, bags = []; if (!st.route) { o = await fight(foes); win = o.over === 'win'; ko.push(...o.ko); if (st.id === 'thief') { const L = o.units.filter(u => u.side && u.hp <= 0 && !u.gone); beat = L.length; bags = L.flatMap(u => u.bag || []); win = beat > 0; } }
  else {
    o = { over: 'win', log: [], ko: [], units: [] }; B.showScene = st.scene;
    const road = R.routeOf(st); for (let i = 0; i < road.length; i++) {
      B.stop(); document.body.dataset.mode = 'route';
      const n = road[i], a = await U.route(n, i, { ids, hp, gain }); if (a === 'out') { win = false; o = { ...o, over: 'quit' }; break; }
      if (n.t === 'fight') { o = await fight(n.foes, n.name); Object.assign(hp, o.hp); ko.push(...o.ko.filter(k => !ko.includes(k))); if (o.over !== 'win' || ko.length >= ids.length) { win = false; break; } continue; }      // ชนะทั้งที่ล้มหมดเพราะพิษ เดินต่อไม่ได้
      const q = n.opts.find(z => z.id === a); if (q.cost) R.pay(S, q.cost); if (q.gain) for (const k in q.gain) gain[k] = (gain[k] || 0) + q.gain[k];
      for (const id of ids) if (hp[id] !== 0) hp[id] = Math.max(.05, Math.min(1, (hp[id] ?? 1) - (q.hurt || 0) + (q.heal || 0))); G.audio.play(q.heal ? 'heal' : q.hurt ? 'hit' : 'collect');
    }
    B.showScene = null;
  }
  const r = R.finish(S, st, ids, { win, ko, rounds, beat, bags }, gain); V.grid(); o.ko = ko; G.save();
  const again = await U.result(o, r, st, o.over !== 'quit' && st.id !== 'thief'); B.stop(); V.returnTeam(ids); U.refresh(true); told(); if (win && !st.route) G.pan(...G.iso(12, 14));
  if (again) U.team(st);
};

/* ---- ป้ายเหนืออาคาร วาดความละเอียดจอจริงให้ตัวอักษรคม */
const pic = {}; const icon = k => pic[k] || (pic[k] = Object.assign(new Image(), { src: 'assets/ui/' + k + '.png' }));
/** บอกว่าของหายครั้งเดียวต่อหนึ่งเหตุการณ์ ไม่ว่าจะเห็นตอนนั้นหรือกลับมาทีหลัง */
/** ของใหม่ที่เป้าหมายจะไม่พาไปเจอ เพราะหมู่บ้านนี้ผ่านช่วงนั้นมาก่อนแล้ว  บอกครั้งเดียว */
const fresh = () => { if (document.body.dataset.mode !== 'village' || far() || !$('#modal').hidden || U.isOpen()) return setTimeout(fresh, 4000); if (S.quest > 9 && !R.count(S, 'garden')) U.tipOnce('new-garden', 'ของใหม่: กดสร้างแล้วเลือกสวนริมน้ำ ปลูกได้ทั้งข้าว สมุนไพร และเครื่องเทศ'); if (G.world && S.quest > 4 && !G.world.state().stat.trips) U.tipOnce('new-world', 'ของใหม่: ป่าฝั่งใต้เปิดแล้ว กดสำรวจ แล้วพาทีมสามคนข้ามสะพานออกไป'); else if (R.nightOpen(S) && S.quest > 20) U.tipOnce('new-night', 'ของใหม่: คืนเฝ้ายาม แตะคบไฟที่ปากทาง หรือกดสำรวจ แล้วแบ่งหกคนเฝ้าสองทาง'); else if (S.quest > 22) U.tipOnce('new-foes', 'ของใหม่: ด่านระดับเข้มเปลี่ยนศัตรูและโจทย์แล้ว กดสำรวจเพื่อดู'); };
let toldId = 0; const told = () => { const t = S.thief; if (!t || toldId === t.i) return; toldId = t.i; G.audio.play('warn'); U.toast('โจรขโมย' + bagText(t.bag) + ' ตามไปชิงคืนได้'); U.tipOnce('den', 'แตะป้ายตามโจร แล้วล้มตัวที่แบกถุงก่อนมันหนี'); }; G.told = () => { if (running && !H && document.body.dataset.mode === 'village' && !far()) told(); };
const bagText = L => { const o = {}; for (const q of L) o[q.k] = (o[q.k] || 0) + q.n; return Object.entries(o).map(([k, n]) => R.RES[k] + ' ' + n).join(' และ'); }; G.bagText = bagText;
const TOP = { garden: 40, house: 84, tower: 128, kitchen: 80, pavilion: 86, center: 128, coop: 82 };
const mine = () => S;
function labels(c) {                                                      // H = หมู่บ้านเพื่อนที่กำลังเยี่ยม อย่าตั้งตัวแปรชื่อซ้ำในนี้
  const S = H || mine(), z = G.cam.z, d = G.view.dpr, X = p => (p - V.ox) * z, Y = p => (p - V.oy) * z; c.textBaseline = 'middle';
  const box = (x, y, w, h, f = '#f6e8c8') => { c.fillStyle = '#3b2028'; c.fillRect(x - 2 * d, y - 2 * d, w + 4 * d, h + 4 * d); c.fillStyle = f; c.fillRect(x, y, w, h); };
  const img = (i, x, y, s) => { if (i.complete && i.naturalWidth) { const k = s / Math.max(i.naturalWidth, i.naturalHeight); c.drawImage(i, x + (s - i.naturalWidth * k) / 2, y + (s - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); } };
  const font = (n, al) => { c.font = `700 ${n * d}px Mali,"Noto Sans Thai",sans-serif`; c.textAlign = al; };
  const timer = (x, y, k, left, p, mark) => { const w = 74 * d, h = 25 * d; mark(w, h); box(x - w / 2, y - h, w, h); img(icon(k), x - w / 2 + 2 * d, y - h + 1 * d, 22 * d); c.fillStyle = '#3b2028'; font(13, 'left'); c.fillText(U.sec(left), x - w / 2 + 28 * d, y - h / 2 - 1.5 * d); c.fillStyle = '#c39a63'; c.fillRect(x - w / 2, y - 4 * d, w, 4 * d); c.fillStyle = '#c8602b'; c.fillRect(x - w / 2, y - 4 * d, w * p, 4 * d); };
  const empty = (x, y, t, mark) => { const q = Math.sin(V.t * 3) * 3 * d; font(13, 'center'); const w = Math.max(64 * d, c.measureText(t).width + 16 * d), h = 24 * d; mark(w, h); box(x - w / 2, y - h + q, w, h, '#ffcf9a'); c.fillStyle = '#7c2438'; c.fillText(t, x, y - h / 2 + q); };
  /** ป้ายเรียกให้แตะ: แตะที่ตัวป้ายได้เลย */
  const call = (o, k, t, x, y) => { font(13, 'left'); const w = c.measureText(t).width + 36 * d, h = 26 * d, q = Math.sin(V.t * 3) * 3 * d; sign(o, x, y, w, h, true); box(x - w / 2, y - h + q, w, h, '#ffcf9a'); img(icon(k), x - w / 2 + 3 * d, y - h + q + 2 * d, 22 * d); c.fillStyle = '#7c2438'; font(13, 'left'); c.fillText(t, x - w / 2 + 28 * d, y - h / 2 + q); };
  V.marks = []; const sign = (o, x, y, w, h, hot, dp = 99) => V.marks.push({ o, hot, d: dp, x: x / z + V.ox, y: y / z + V.oy, w: w / 2 / z, h: h / z, u: 12 * d / z });
  for (const b of S.b) {
    if (V.place && V.place.id === b.id) continue; const D = R.BUILD[b.type], n = D.size, [px, py] = G.iso(b.x + n / 2, b.y + n / 2, G.zAt(b.x + .5, b.y + .5)); const x = X(px), y = Y(py - (b.st === 'build' ? 56 : TOP[b.type] || 66)), mark = (w, h, hot = false) => sign({ b }, x, y, w, h, hot, b.x + b.y);
    if (H && G.friends.canHelp() && D.decor == null && b.left <= 0) { const s = 34 * d, q = Math.sin(V.t * 3 + b.id) * 3 * d; mark(s, s, true); box(x - s / 2, y - s + q, s, s, '#dff3e2'); img(icon(b.beds ? 'water' : 'hammer'), x - s / 2 + 2 * d, y - s + q + 2 * d, s - 4 * d); continue; } if (H && b.ready) continue;
    if (b.ready) { const s = 42 * d, q = Math.sin(V.t * 4 + b.id) * 4 * d; mark(s, s, true); box(x - s / 2, y - s + q, s, s, '#fff4b0'); c.fillStyle = '#3b2028'; c.beginPath(); c.moveTo(x - 7 * d, y + q + 2 * d); c.lineTo(x + 7 * d, y + q + 2 * d); c.lineTo(x, y + q + 10 * d); c.fill(); img(icon(D.make[0]), x - s / 2 + 2 * d, y - s + q + 2 * d, s - 4 * d); continue; }
    if (b.beds && b.st === 'ok') {
      const L = R.ripe(b), s = 42 * d, q = Math.sin(V.t * 4 + b.id) * 4 * d, pop = (k, f, n) => { mark(s, s, true); box(x - s / 2, y - s + q, s, s, f); c.fillStyle = '#3b2028'; c.beginPath(); c.moveTo(x - 7 * d, y + q + 2 * d); c.lineTo(x + 7 * d, y + q + 2 * d); c.lineTo(x, y + q + 10 * d); c.fill(); img(icon(k), x - s / 2 + 2 * d, y - s + q + 2 * d, s - 4 * d); if (n > 1) { c.font = `700 ${14 * d}px Mali,"Noto Sans Thai",sans-serif`; c.textAlign = 'right'; c.lineWidth = 4 * d; c.lineJoin = 'round'; c.strokeStyle = '#fff4b0'; c.strokeText(n, x + s / 2 - 2 * d, y + q - 8 * d); c.fillText(n, x + s / 2 - 2 * d, y + q - 8 * d); } };
      if (H) continue; if (L.length) { pop(L[0].k, '#fff4b0', L.length); continue; } if (R.thirsty(S, m, b)) { pop('water', '#d8eef6', 0); continue; }
      const A = b.beds.filter(q => q.k).map(q => ({ q, t: R.bedLeft(S, m, b, q) })).map(({ q, t }) => ({ k: q.k, left: t, p: q.g / R.CROP[q.k].time / 1000 })).sort((p, q) => p.left - q.left)[0];
      if (A) timer(x, y, A.k, A.left, A.p, mark); else empty(x, y, 'แปลงว่าง', mark); continue;
    }
    const tr = b.type === 'training' && b.st === 'ok' ? S.p.find(p => p.busy && p.busy.t === 'train') : null, o = tr ? tr.busy : b, w = D.make && R.worker(S, b), on = b.st !== 'ok' || tr || (D.make && w && !w.busy) || b.type === 'kitchen';
    if (on && o.left > 0) timer(x, y, b.st !== 'ok' ? 'hammer' : tr ? 'spear' : D.make ? D.make[0] : b.dish || 'meal', o.left, 1 - o.left / o.total, mark);
    else if (!H && D.make && b.st === 'ok' && !w) empty(x, y, 'ขาดคน', mark);
  }
  if (S.raid) { const [px, py] = G.iso(3.1, 18.9); call({ raid: 1 }, 'rush', 'ลิงบุก แตะไล่', X(px), Y(py - 64)); }
  if (!H && !S.night && R.nightOpen(S) && V.torch.length && !V.place && !U.isOpen()) { const [x, y] = V.torch.find(q => !q[2]) || V.torch[0], [px, py] = G.iso(x, y); call({ torch: 1 }, 'torch', 'คืนเฝ้ายาม', X(px), Y(py - 56)); }
  /** ป้ายของสิ่งที่อยู่นอกจอเกาะขอบจอ แตะแล้วกล้องพาไป */
  const edge = (px, py, half) => { const x0 = X(px), y0 = Y(py), W = G.view.dw, x = Math.max(half * d, Math.min(W - half * d, x0)), y = Math.max((U.qb || 150) * d + 40 * d, Math.min(G.view.dh - 130 * d, y0)); return { x, y, off: Math.abs(x - x0) + Math.abs(y - y0) > 60 * d }; };
  if (S.thief && (!H || G.friends.canHelp())) { const [px, py] = G.iso(...V.DEN); if (H) call({ den: 1 }, 'sack', 'โจรขโมยผัก แตะช่วยไล่', X(px), Y(py - 66)); else { const e = edge(px, py - 66, 76); call({ den: 1, off: e.off }, 'sack', 'ตามโจร ' + U.sec(S.thief.left), e.x, e.y); } }
  const th = !H && V.actors.get('th'); if (th && !th.run && th.px != null) { const e = edge(th.px, th.py - 40, 72); call({ thief: th, off: e.off }, 'sack', e.off ? 'มีโจร แตะดู' : 'โจร แตะไล่', e.x, e.y); }
  const q = R.QUEST[S.quest]; if (q && q.at && !q.ok(S) && !U.isOpen()) { const b = S.b.find(b => b.type === q.at && b.st === 'ok'); if (b && !b.ready) { const n = R.BUILD[b.type].size, [px, py] = G.iso(b.x + n / 2, b.y + n / 2), x = X(px), y = Y(py - 104) + Math.abs(Math.sin(V.t * 4)) * 8 * d; c.fillStyle = '#3b2028'; c.beginPath(); c.moveTo(x - 16 * d, y - 18 * d); c.lineTo(x + 16 * d, y - 18 * d); c.lineTo(x, y + 4 * d); c.fill(); c.fillStyle = '#fad65c'; c.beginPath(); c.moveTo(x - 11 * d, y - 15 * d); c.lineTo(x + 11 * d, y - 15 * d); c.lineTo(x, y); c.fill(); } }
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const f of V.fly) { f.t += .016; c.globalAlpha = Math.max(0, 1 - f.t / .8); c.font = `700 ${19 * d}px Mali,"Noto Sans Thai",sans-serif`; c.lineWidth = 5 * d; c.strokeStyle = '#3b2028'; c.fillStyle = '#fff4a4'; const x = X(f.x), y = Y(f.y - f.t * 34); c.strokeText(f.s, x, y); c.fillText(f.s, x, y); c.globalAlpha = 1; } V.fly = V.fly.filter(f => f.t < .8);
  for (const p of S.p) { const a = V.actors.get(p.id); if (!a || a.hide || !p.busy || p.busy.t !== 'rest' || a.px == null) continue; const x = X(a.px), y = Y(a.py - 46); box(x - 24 * d, y - 16 * d, 48 * d, 18 * d, '#d8e8f6'); c.fillStyle = '#22405e'; c.font = `700 ${12 * d}px Mali,"Noto Sans Thai",sans-serif`; c.fillText('พัก ' + Math.ceil(p.busy.left / 1000), x, y - 7 * d); }
  const tag = (px, py, t, f) => { const x = X(px), y = Y(py); c.font = `700 ${13 * d}px Mali,"Noto Sans Thai",sans-serif`; const w = c.measureText(t).width + 14 * d; box(x - w / 2, y - 18 * d, w, 20 * d, f); c.fillStyle = '#3b2028'; c.fillText(t, x, y - 8 * d); };
  for (const f of V.floats) if (f.par && f.px != null) tag(f.px, f.py - 30, 'จาก' + f.par.n, '#fff4b0');
  for (const a of V.actors.values()) if (a.guest && !a.hide && a.px != null) tag(a.px, a.py - 46, a.name, '#dff3e2');
  for (const f of V.fx) if (f.k === 'emote' && f.a.px != null) { const x = X(f.a.px), y = Y(f.a.py - 48); box(x - 24 * d, y - 18 * d, 48 * d, 20 * d, '#fff4b0'); c.fillStyle = '#3b2028'; c.font = `700 ${13 * d}px Mali,"Noto Sans Thai",sans-serif`; c.fillText(f.s, x, y - 8 * d); }
}

/* ---- เหตุการณ์จากกติกา */
let late = '';
function events(L, quiet) {
  for (const e of L) {
    if (e.t === 'recruit') { if (!H) V.arrive(e.p); if (!quiet) { G.audio.play('done'); U.toast(e.p.name + 'ขอเข้าร่วมเผ่า', true); } }
    else if (e.t === 'built') { let w; if (R.BUILD[e.b.type].make && !R.worker(S, e.b)) { w = S.p.find(p => !p.busy && !p.work); if (w) R.assign(S, m, w.id, e.b.id); } R.sync(S, m); V.grid(); if (quiet) continue; V.burst(e.b); G.audio.play('done'); U.toast('สร้าง' + R.BUILD[e.b.type].name + 'เสร็จแล้ว', true); if (w) U.toast(w.name + 'เริ่มงานที่' + R.BUILD[e.b.type].name); if (e.b.type === 'tower') U.towerSay(e.b); U.refresh(true); }
    else if (quiet) { if (e.t === 'steal' && !H && far() && document.body.dataset.mode === 'village') { G.audio.play('warn'); U.toast('โจรขโมย' + bagText(e.bag) + ' ที่หมู่บ้าน กลับไปตามชิงคืนได้'); } if (e.t === 'gone') late = 'โจรหนีไปแล้ว พร้อม' + bagText(e.bag); continue; }
    else if (e.t === 'up') { V.burst(e.b, ['#98f4d2', '#fff4a4', '#ffffff']); G.audio.play('win'); U.toast('ศูนย์เผ่าเป็นระดับ 2 แล้ว', true); U.refresh(true); }
    else if (e.t === 'trained') { const a = V.actors.get(e.p.id); if (a) a.hop = 1; const b = S.b.find(b => b.type === 'training'); if (b) V.burst(b); G.audio.play('done'); U.toast(e.p.name + 'เป็น' + R.JOBS[e.p.job].name + 'แล้ว', true); U.refresh(true); }
    else if (e.t === 'meal') { G.audio.play('done'); U.toast(R.RES[e.k] + (e.n > 1 ? ' ' + e.n + ' จาน' : '') + 'พร้อมแล้ว', true); U.refresh(true); }
    else if (e.t === 'pet') { const n = e.b ? R.BUILD[e.b.type].size / 2 : 0, [x, y] = G.iso(e.b ? e.b.x + n : e.x, e.b ? e.b.y + n : e.y); if (!H) V.fly.push({ x, y: y - (e.b ? 70 : 20), t: 0, s: '+' + e.n + ' ' + R.RES[e.r] }); const a = V.actors.get(e.k); if (a) a.hop = 1; }
    else if (e.t === 'sneak') { if (!S.sneak) continue; G.audio.play('warn'); U.toast('มีโจรย่องมาที่สวน'); U.tipOnce('sneak', 'แตะโจรเพื่อไล่ก่อนมันถึงสวน'); }
    else if (e.t === 'steal') { if (!H) V.dust(e.b); told(); U.refresh(true); }
    else if (e.t === 'gone') U.toast('โจรหนีไปแล้ว พร้อม' + bagText(e.bag));
    else if (e.t === 'empty') U.toast('เก็บผักทัน โจรกลับไปมือเปล่า', true);
    else if (e.t === 'shoo') { const a = V.actors.get(e.by); if (a) a.hop = 1; G.audio.play('done'); U.toast((e.by === 'tower' ? 'หอสังเกตการณ์เห็นโจรก่อน โจรจึงหนีไป' : R.PETS[e.by].name + 'ไล่โจรไปแล้ว'), true); U.refresh(true); }
    else if (e.t === 'raid') { G.audio.play('warn'); U.toast('ลิงโคลนมาตั้งค่ายฝั่งตรงข้าม'); }
  }
}

/* ---- ลูป */
let last = 0, tu = 0, ts = 0, act = 0, touched = 0; for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { touched = Date.now(); }, true);
function loop(now) {
  requestAnimationFrame(loop); const raw = now - last || 0, dt = Math.min(.05, raw / 1000); last = now; if (!S) return;
  const mode = document.body.dataset.mode; if (running) { events(R.advance(S, m, Date.now()), mode !== 'village' || far()); if (B.on || Date.now() - touched < 6e4) act += Math.min(1000, raw); } if (H) { R.advance(H, m, Date.now()); }
  if (B.on) { B.update(dt); B.draw(); }
  else if (B.showScene != null) { const z = Math.max(1, Math.ceil(Math.max(G.view.dw / 1000, G.view.dh / 560))), c = G.begin(z); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(G.img['scene' + B.showScene], Math.round(G.view.w / 2 - 500), Math.round((G.view.h - 560) / 2)); G.end(z); }
  else {
    if (pan) { const k = 1 - Math.pow(.002, dt), x0 = G.cam.x, y0 = G.cam.y; G.cam.x += (pan.x - G.cam.x) * k; G.cam.y += (pan.y - G.cam.y) * k; if (Math.hypot(pan.x - G.cam.x, pan.y - G.cam.y) < 1) pan = null; G.clampCam(); if (pan && dt && Math.hypot(G.cam.x - x0, G.cam.y - y0) < .01) pan = null; }
    if (far()) { V.update(dt, true); G.world.update(dt); G.world.frame(); } else { V.update(dt); if (G.world) G.world.update(dt); const c = V.draw(); if (mode === 'village' || mode === 'visit') labels(c); }
  }
  if (late && mode === 'village') { U.toast(late); late = ''; }
  if ((tu += dt) > .25 && running && !B.on) { tu = 0; U.refresh(); } if ((ts += dt) > 4 && running) { ts = 0; G.friends.ran(act); act = 0; G.save(); }
}
addEventListener('resize', G.resize); if (window.ResizeObserver) { const ro = new ResizeObserver(G.resize); ro.observe(cv); }
document.addEventListener('visibilitychange', () => { if (running) G.save(); }); addEventListener('pagehide', G.save);

async function start(data) {
  m = R.mapInfo(window.MAPDATA); G.initCanvas(cv);
  try { await G.load(q => { $('#load-b').style.width = q * 100 + '%'; }); } catch (e) { $('#load-t').textContent = e.message + ' ลองเปิดหน้านี้ใหม่อีกครั้ง'; return; }
  const kept = store.read(), old = (data && data.save) || (kept && kept.s); if (kept) G.friends.use(kept); S = old || R.newGame(Date.now(), m); R.load(S);
  V.init(S, m); U.init(S, m); home(); $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 400);
  /** เริ่มเล่นในหน้านี้: อ่านของล่าสุดจากเครื่องก่อนเสมอ เพราะแท็บอื่นอาจเล่นไปแล้วหลังจากหน้านี้เปิด */
  const go = G.play = () => {
    if (running || G.hold) return; const l = store.read(), had = !!(l && l.s) || !!(data && data.save); if (l) G.friends.use(l);
    if (l && l.s && l.s.t !== S.t && !(data && data.save)) { S = l.s; R.load(S); if (!H) V.init(S, m); U.init(S, m); } if (!had) S.t = Date.now();
    store.take(); G.audio.start(); running = true; G.friends.begin(S.t); const all = catchUp(), n = all.filter(e => !['pet', 'ripe', 'sneak', 'steal', 'gone', 'shoo', 'empty'].includes(e.t)), kept = all.find(e => e.t === 'shoo'); G.save(); const o = store.rescue(); if (n.length > 2 && had) U.toast('ระหว่างที่ไม่อยู่ ชาวเผ่าทำงานเสร็จ ' + n.length + ' อย่าง', true); if (kept && had) U.toast((kept.by === 'tower' ? 'หอสังเกตการณ์' : R.PETS[kept.by].name) + 'เฝ้าสวนให้ตอนที่ไม่อยู่ ผักอยู่ครบ', true); G.friends.start(); if (o) G.friends.found(o); if (S.thief && had) setTimeout(told, 1200); if (had) setTimeout(fresh, 3200);
  };
  if (data && data.playing) { document.body.dataset.mode = 'village'; go(); } else { S.t = old ? S.t : Date.now(); const F = G.friends, q = F.linked(), title = G.title = () => { U.title(!!old && (S.quest > 0 || S.b.length > 3), go); F.title(); };
    requestAnimationFrame(loop); if (!(q.v && await F.enter(q.v)) && !(q.m && await F.moveIn(q.m))) title(); return hotSave(); }
  requestAnimationFrame(loop); hotSave();
}
const hotSave = () => { const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(() => ({ save: S, playing: running })); };
const hot = window.claude && window.claude.hot; if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
