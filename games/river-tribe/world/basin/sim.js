/* เพื่อนบ้านจำลองสำหรับหน้าทดลอง: ลุ่มน้ำทั้งแห่งอยู่ในเบราว์เซอร์นี้ ใช้ตรรกะเดียวกับเซิร์ฟเวอร์ (commons.js)
   สามหมู่บ้านจำลองเดินด้วยกติกาจริง ปูทาง ส่งของ และต่อถนนเอง  เกมจริงไม่มีไฟล์นี้ */
(function () {
'use strict';
const C = window.Commons, Z = window.Basin, B = window.G && G.world && G.world.basin; if (!B || !window.sampleVillage) return;
const KEY = 'open-basin-sim', MINE = 'mmmmmmmmmmmm', copy = v => JSON.parse(JSON.stringify(v)), rnd = n => Math.random() * n | 0, toast = t => G.ui.toast(t);
const WHO = [{ code: 'aaaaaaaaaaaa', name: 'ส้ม (จำลอง)', look: 1, plan: ['market', 'trunk', 'home', 'west', 'market'] }, { code: 'bbbbbbbbbbbb', name: 'ต้นข้าว (จำลอง)', look: 2, plan: ['east', 'market', 'home', 'roam'] }, { code: 'cccccccccccc', name: 'ขนุน77 (จำลอง)', look: 0, plan: ['roam', 'market', 'home', 'roam'] }];
let b = null, bots = [], last = 0, base = null; const now = () => Date.now();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ b: { ...b, own: C.zip(b.own), mark: [], chg: [] }, last, at: bots.map(q => [q.w.team.x, q.w.team.y, q.i]) })); } catch (e) {} };
function boot() {
  if (b) return; let q = null; try { q = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (q && q.b && q.b.v === 1) { b = { ...q.b, own: C.unzip(q.b.own), mark: new Uint16Array(Z.N * Z.N), chg: [] }; last = q.last; } else { b = C.fresh('simulation', now()); last = now() - 25 * 6e4; }
  base = window.sampleVillage(now(), G.map()); base.p.forEach((p, i) => { p.busy = null; p.job = ['guard', 'spear', 'heal', 'sling', 'scout'][i % 5]; p.lv = { [p.job]: 4 }; });
  bots = WHO.map((o, i) => { const j = C.join(b, { ...o, nb: i < 2 ? [MINE] : [], bad: [], open: 1 }, now()), s = copy(base), w = Z.open(s); Object.assign(w, { id: b.id, m: j.m, g: j.g }); Z.seat(w); const me = C.byM(b, j.m), bot = { o, w, s, me, i: 0, L: [], nap: 0, pave: false }; talk(bot); fill(bot); Z.depart(w, s.p.slice(i, i + 3).map(p => p.id), i ? null : 'otter'); if (q && q.at[i]) { [w.team.x, w.team.y] = q.at[i]; bot.i = q.at[i][2]; } return bot; }); run((now() - last) / 1000);
}
const fill = q => { Object.assign(q.s.res, { wood: 200, stone: 150, food: 200 }); q.w.seen.fill(1); for (const k in Z.FOES) q.w.beat[k] = now(); }, talk = q => { const m = copy(Z.outbox(q.w)); Z.merge(q.w, copy(C.sync(b, q.me, m, now()).r), m); };
/** จุดหมายถัดไปของหมู่บ้านจำลอง */
function aim(q) {
  const k = q.o.plan[q.i % q.o.plan.length], w = q.w; q.pave = k === 'trunk'; let to = null, near = 0; if (k === 'home') to = Z.MAP.gates[w.g]; else if (k === 'east' || k === 'west') to = Z.MAP.big.find(o => o.id === k).ends[0]; else if (k === 'roam') to = [...Z.MAP.gates, Z.SITES.shrineN.at, Z.SITES.shrineS.at, Z.SITES.towerN.at, Z.SITES.towerS.at][rnd(12)]; else to = Z.SITES.market.at; if (k !== 'home' && k !== 'east' && k !== 'west') near = 2;
  if (k === 'trunk') { const t = Z.trunk(w); if (t) { const a = Z.route(w, ...t.path.at(-1)) || []; q.L = [...a, ...[...t.path].reverse()]; return; } } let best = null; for (let y = -near; y <= near; y++) for (let x = -near; x <= near; x++) if (Math.max(Math.abs(x), Math.abs(y)) === near) { const L = Z.route(w, to[0] + x, to[1] + y); if (L && (!best || L.length < best.length)) best = L; } q.L = best || []; if (!best) q.i++;
}
function run(sec) {
  last = now(); let left = Math.min(260, Math.max(0, sec) / .7); const share = 12; while (left > 0) { for (const q of bots) { if (q.nap > 0) { q.nap -= share; continue; } fill(q); if (!q.L.length) aim(q); for (let i = 0; i < share && q.L.length; i++) { const [x, y] = q.L.shift(); if (x === q.w.team.x && y === q.w.team.y) continue; if (!Z.step(q.w, x, y).ok) { q.L = []; break; } if (q.pave) Z.pave(q.w); } if (!q.L.length) { const k = Z.atWork(q.w); if (k && !(k === 'market' && spare())) Z.donate(q.w, k, k === 'market' ? { wood: 20, stone: 10 } : { wood: 60, stone: 25 }); q.i++; q.nap = 14 + rnd(20); } talk(q); } left -= share; }
}
const mine = () => C.find(b, MINE), spare = () => { const o = b.works.market, me = mine(); return !o.done && Z.part('market', o.by) >= .5 && !(me && (o.by[me.m] || now() - me.at > 12 * 6e4)); },      // เหลือส่วนท้ายของตลาดไว้ให้ผู้เล่นได้ช่วยก่อน
  lag = () => new Promise(r => setTimeout(r, 120));
const T = {
  ready: async () => true,
  look: async () => { boot(); await lag(); return { ok: true, list: [{ id: b.id, n: b.mem.length, who: WHO.slice(0, 2).map(o => o.name), open: 1 }] }; },
  join: async o => { boot(); await lag(); if (!mine() && o && o.id === undefined && o.open === undefined) return { ok: false, none: 1, why: 'ยังไม่ได้เลือกลุ่มน้ำ' }; const j = C.join(b, { code: MINE, name: 'คุณ', look: 0, nb: [WHO[0].code, WHO[1].code], bad: [], open: 1 }, now()); if (!j.ok) return j; keep(); return copy(C.view(b, mine(), now(), -1)); },
  sync: async q => { boot(); await lag(); const me = mine(); if (!me) return { ok: false, gone: 1 }; run((now() - last) / 1000); const r = copy(C.sync(b, me, copy(q), now()).r); keep(); return r; },
  leave: async () => { boot(); const me = mine(), by = me && C.shares(b, me.m); if (me) C.erase(b, me.m); keep(); return { ok: true, by: by || undefined }; },
  ask: async m => { const me = mine(), q = C.byM(b, m), r = C.ask(b, me, m); if (!r) return { ok: false, why: 'ส่งคำขอไม่ได้' }; if (r.wait) setTimeout(() => { C.ask(b, q, me.m); }, 4000); return { ok: true }; },
  block: async m => { C.block(b, mine(), m); return { ok: true }; },
  visit: () => toast('หน้าทดลองไม่มีหมู่บ้านเพื่อนให้แวะ เกมจริงจะพาไปหมู่บ้านของเพื่อน'), invite: () => toast('หน้าทดลองชวนเพื่อนจริงไม่ได้ เกมจริงจะได้ลิงก์ไปส่งให้เพื่อน'),
};
window.BasinSim = { T, get b() { boot(); return b; }, bots: () => bots, run, wipe() { b = null; bots = []; try { localStorage.removeItem(KEY); } catch (e) {} } }; B.use(T);
})();
