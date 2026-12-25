/* ของร่วมของลุ่มน้ำ: ตรรกะล้วน ใช้ไฟล์เดียวกันทั้งเซิร์ฟเวอร์ (server/worker.mjs) หน้าทดลอง (sim.js) และบอตทดสอบ
   b = สภาพของลุ่มน้ำหนึ่งแห่ง  ทุกข้อความส่งซ้ำได้โดยผลไม่เปลี่ยน: ทางเป็นเซต ของบริจาคเป็นยอดสะสม
   ข้อมูลส่วนตัวของสมาชิกอยู่ใน b.mem เท่านั้น  ที่อื่นอ้างด้วยเลข m  ออกจากลุ่มน้ำแล้วชื่อหายจากทุกที่ */
(function (root) {
'use strict';
const Z = root.Basin || require('./rules.js'), S = root.Social || require('../../js/social.js');
const { NN = Z.N * Z.N, id, xy, in_, WORKS, GATE_ID, BIG, DIR } = Z;
const DAY = 864e5, LIVE = 150e3, NEAR = 180e3, CHG = 700, LOG = 40, SEATS = 8, M_MAX = 126, GONE = 127, TILES = 400, PER_DAY = 600, SAY = 8, WALK = 60, IDLE = 30 * DAY, GUEST = 3 * DAY, GUEST_TILES = 12, STONE = 128;
const int = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d, no = why => ({ ok: false, why });

/* ---- ห่อแผนที่ทางให้เล็ก: เก็บเฉพาะช่องที่มีทาง ระยะห่างจากช่องก่อนหน้าเป็น varint แล้วตามด้วยเจ้าของ */
const b64 = L => { let t = ''; for (const v of L) t += String.fromCharCode(v); return typeof btoa === 'function' ? btoa(t) : Buffer.from(t, 'latin1').toString('base64'); };
function zip(own) { const L = []; let p = 0; for (let i = 0; i < NN; i++) if (own[i]) { let d = i - p; p = i; while (d > 127) { L.push(d & 127 | 128); d >>= 7; } L.push(d, own[i]); } return b64(L); }
function unzip(t) { const o = new Uint8Array(NN), s = typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('latin1'); let p = 0; for (let i = 0; i < s.length;) { let d = 0, k = 0, c; do { c = s.charCodeAt(i++); d |= (c & 127) << k; k += 7; } while (c & 128); p += d; if (p >= NN) break; o[p] = s.charCodeAt(i++); } return o; }

const fresh = (bid, now) => ({ v: 1, id: bid, made: now, n: 0, next: 1, own: new Uint8Array(NN), mark: new Uint16Array(NN), chg: [], mem: [], works: Object.fromEntries(Object.keys(WORKS).map(k => [k, { by: {}, done: 0 }])), hurt: {}, log: [], li: 0, links: [], ask: {} });
const day = now => S.today(now), find = (b, code) => b.mem.find(q => q.code === code) || null, byM = (b, m) => b.mem.find(q => q.m === m) || null;
const friends = (p, q) => p.nb.includes(q.code) && q.nb.includes(p.code), shut = (p, q) => p.bad.includes(q.code) || q.bad.includes(p.code);
/** ข่าว 40 เรื่องล่าสุด คนหนึ่งมีได้ไม่เกินแปดเรื่อง ข่าวของคนอื่นจึงไม่ถูกดันหาย */
function note(b, now, m, k, a) { const mine = b.log.filter(e => e.m === m); if (mine.length >= SAY) b.log.splice(b.log.indexOf(mine[0]), 1); b.log.push({ i: ++b.li, d: day(now), m, k, ...(a !== undefined ? { a } : {}) }); if (b.log.length > LOG) b.log.splice(0, b.log.length - LOG); }
function put(b, i, v) { b.own[i] = v; b.chg.push([++b.n, i]); if (b.chg.length > CHG) b.chg.splice(0, b.chg.length - CHG); }

/* ---- เข้า ออก */
const guest = q => q.tiles < GUEST_TILES, idle = (q, now) => now - q.t > (guest(q) ? GUEST : IDLE);
/** ที่ว่าง: ประตูที่ยังไม่มีคน หรือประตูของคนที่หายไปนาน (ใช้เมื่อเต็มเท่านั้น) */
function seatFor(b, now) { const used = new Set(b.mem.map(q => q.g)); if (used.size < SEATS) return { old: null }; const L = b.mem.filter(q => idle(q, now)).sort((p, q) => p.t - q.t); return L.length ? { old: L[0] } : null; }
/** เปิดรับคนที่ไม่รู้จักเมื่อทุกคนในลุ่มน้ำเลือกเปิด */
const isOpen = b => b.mem.length > 0 && b.mem.every(q => q.open), freeSeats = (b, now) => SEATS - b.mem.filter(q => !idle(q, now)).length;
/** ประตูที่ว่าง: เพื่อนอยู่ฝั่งไหนได้ประตูใกล้เพื่อน  มาคนแรกได้ประตูที่เดินถึงตลาดง่าย */
const ORDER = [1, 5, 0, 4, 2, 6, 3, 7];
function pickGate(b, who) { const used = new Set(b.mem.map(q => q.g)), L = ORDER.filter(g => !used.has(g)), P = b.mem.filter(q => friends(who, q)); if (!P.length) return L[0]; const d = g => Math.min(...P.map(q => Z.dist(Z.MAP.gates[g], Z.MAP.gates[q.g]))); return L.sort((a, c) => d(a) - d(c))[0]; }
/** who = { code, name, look, nb, bad, open }  ขอซ้ำได้ที่เดิม */
/** ยอดปูของวันนี้ติดตัวหมู่บ้านไป ย้ายออกแล้วกลับเข้ามาก็ยังนับต่อ  เก็บเป็นเลขย่อของรหัส ล้างเมื่อขึ้นวันใหม่ */
const short = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
/** ย้ายส่วนที่คนหนึ่งเคยให้ไปไว้ในช่องไม่มีชื่อ (128 ขึ้นไป) */
function bury(by, m, done) { const v = by[m]; if (!v) return; delete by[m]; let i = 128; if (done) by[i] = [0, 1].map(j => (by[i] ? by[i][j] : 0) + v[j]); else { while (by[i]) i++; by[i] = v; } }
function join(b, who, now) {
  const old = find(b, who.code); if (old) { Object.assign(old, { name: who.name, look: who.look, nb: who.nb, bad: who.bad, open: who.open ? 1 : 0, t: now }); return { ok: true, m: old.m, g: old.g }; }
  if (b.mem.some(q => shut(who, q))) return { ...no('เข้าลุ่มน้ำนี้ไม่ได้'), shut: 1 }; const s = seatFor(b, now); if (!s) return { ...no('ลุ่มน้ำนี้เต็มแล้ว'), full: 1 }; if (s.old) erase(b, s.old.m, now);
  while (byM(b, b.next)) b.next = b.next % M_MAX + 1; const m = b.next; b.next = m % M_MAX + 1;      // เลขของคนที่ย้ายไปแล้วใช้ซ้ำได้ เพราะ erase ล้างเลขนั้นออกจากของร่วมหมดแล้ว
  const q = { m, g: pickGate(b, who), code: who.code, name: who.name, look: who.look, nb: who.nb, bad: who.bad, open: who.open ? 1 : 0, at: now, t: now, tiles: 0, day: b.quota && b.quota.d === day(now) ? { d: day(now), n: b.quota.u[short(who.code)] || 0 } : { d: 0, n: 0 }, camp: null, team: null, use: {}, k: '' }; b.mem.push(q); note(b, now, q.m, 'join', q.g); return { ok: true, m: q.m, g: q.g };
}
/** ออกจากลุ่มน้ำ: ชื่อ รหัส ทีม และแคมป์หายไป ทางและของที่ให้ไว้ยังอยู่โดยไม่มีเจ้าของ (ทางเป็นของเลข GONE  ยอดบริจาคย้ายไปเลขที่ไม่มีใครใช้ ตั้งแต่ 128) */
function erase(b, m) {
  const me = byM(b, m); if (me && me.day.n) { if (!b.quota || b.quota.d < me.day.d) b.quota = { d: me.day.d, u: {} }; if (b.quota.d === me.day.d) b.quota.u[short(me.code)] = me.day.n; }
  let had = false; for (let i = 0; i < NN; i++) { if ((b.own[i] & 127) === m) { b.own[i] = b.own[i] & STONE | GONE; had = true; } if (b.mark[i] >> 8 === m) b.mark[i] = GONE << 8 | b.mark[i] & 255; } if (had) { b.chg = []; b.n++; }
  for (const k in b.works) bury(b.works[k].by, m, b.works[k].done);
  b.mem = b.mem.filter(q => q.m !== m); for (const q of b.mem) delete q.use[m]; delete b.ask[m]; for (const k in b.ask) b.ask[k] = b.ask[k].filter(x => x !== m); b.log = b.log.filter(e => e.m !== m); for (const k in b.hurt) if (b.hurt[k][0] === m) delete b.hurt[k]; return b.mem.length;
}

/* ---- รับสิ่งที่สมาชิกทำ */
const land = i => { const [x, y] = xy(i), c = Z.cell(x, y); return (c === '.' || c === 'h' || c === 'r' || c === 'w') && !Z.solid(x, y); };
const isRoad = (b, i) => !!b.own[i] || GATE_ID.includes(i) || Object.keys(BIG).some(k => b.works[k].done && BIG[k].includes(i));
const list = v => [...new Set((Array.isArray(v) ? v : []).slice(0, TILES).filter(i => Number.isInteger(i) && i >= 0 && i < NN))], tileOk = v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) && in_(v[0], v[1]);
const cartOf = b => { const a = new Uint8Array(NN); for (let i = 0; i < NN; i++) a[i] = b.own[i] >> 7; for (const k in BIG) if (b.works[k].done) for (const i of BIG[k]) a[i] = 1; return a; };
/** ทางดินที่หมู่บ้านอื่นเดินซ้ำ (คนละหมู่บ้าน หรือคนเดิมคนละวัน) แน่นเป็นถนนเกวียนเอง */
function tread(b, me, i, d) {
  const o = b.own[i] & 127; if (!o || o === me.m) return false; const now = me.m << 8 | d & 255, was = b.mark[i]; if (was === now) return false; b.mark[i] = now; const q = byM(b, o); if (q) q.use[me.m] = (q.use[me.m] || 0) + 1;
  if (was && !(b.own[i] & STONE)) { put(b, i, o | STONE); return true; } return true;
}
/** me = สมาชิก  q = ข้อความจากเครื่องผู้เล่น  คืนคำตอบ (r) และบอกว่ามีอะไรเปลี่ยนที่ต้องเขียนลงที่เก็บหรือไม่ (dirty) */
function sync(b, me, q, now) {
  const d = day(now), r = { no: [], dup: [], nos: [], dups: [] }; let dirty = now - me.t > 10 * 6e4, links = false; me.t = now; if (me.day.d !== d) me.day = { d, n: 0 }; if (b.quota && b.quota.d < d) delete b.quota;
  for (const i of list(q.t)) {
    const [x, y] = xy(i); if (b.own[i]) { if ((b.own[i] & 127) !== me.m) r.dup.push(i); continue; } if (GATE_ID.includes(i)) { r.dup.push(i); continue; }
    if (me.day.n >= PER_DAY) { r.no.push(i); r.lim = [1]; continue; } if (!land(i) || !Z.D4.some(([p, o]) => in_(x + p, y + o) && isRoad(b, id(x + p, y + o)))) { r.no.push(i); continue; } put(b, i, me.m); me.tiles++; me.day.n++; dirty = true;
  }
  for (const i of list(q.s)) { if (!b.own[i] || GATE_ID.includes(i)) { r.nos.push(i); continue; } if (b.own[i] & STONE) { if ((b.own[i] & 127) !== me.m) r.dups.push(i); continue; } if (me.day.n >= PER_DAY) { r.nos.push(i); r.lim = [1]; continue; } put(b, i, me.m | STONE); me.tiles++; me.day.n++; dirty = links = true; }
  for (const k in WORKS) {
    const w = b.works[k], p = q.w && Array.isArray(q.w[k]) ? q.w[k].map(v => int(v, 0, 1e5)) : null; if (!p || p.length !== 2) continue; const had = w.by[me.m] || [0, 0], max = Z.room(k, w.by, me.m, w.done), got = [0, 1].map(j => Math.max(had[j], Math.min(p[j], had[j] + max[j]))); if (got[0] === had[0] && got[1] === had[1]) continue;
    w.by[me.m] = got; me.tiles += got[0] + got[1] - had[0] - had[1]; dirty = true; const s = Z.sum(k, w.by), full = Z.RES2.every((o, j) => s[j] >= WORKS[k].need[o]); if (!w.done && full) { w.done = now; links = true; b.n++; note(b, now, me.m, 'open', k); } else { const last = b.log.at(-1); if (!last || last.m !== me.m || last.k !== (w.done ? 'plank' : 'gift') || last.a !== k) note(b, now, me.m, w.done ? 'plank' : 'gift', k); }
  }
  if (q.c === null ? me.camp : tileOk(q.c) && (!me.camp || me.camp[0] !== q.c[0] || me.camp[1] !== q.c[1])) { if (q.c === null) me.camp = null; else if ('.h'.includes(Z.cell(...q.c)) && !Z.solid(...q.c)) me.camp = [...q.c]; dirty = true; }
  for (const k of Array.isArray(q.h) ? q.h.slice(0, 12) : []) if (typeof k === 'string' && Object.hasOwn(Z.FOES, k)) { b.hurt[k] = [me.m, now]; dirty = true; const e = b.log.at(-1); if (!e || e.m !== me.m || e.a !== k) note(b, now, me.m, 'beat', k); }
  const T = q.team && Number.isInteger(q.team.x) && Number.isInteger(q.team.y) && in_(q.team.x, q.team.y) ? q.team : null;
  if (tileOk(q.from) && typeof q.path === 'string' && /^[RDLU]{1,400}$/.test(q.path)) { let [x, y] = q.from; for (const c of q.path) { const [p, o] = Z.D4[DIR.indexOf(c)]; x += p; y += o; if (!in_(x, y)) break; if (b.own[id(x, y)] && tread(b, me, id(x, y), d)) dirty = links = true; } }
  if (T) { const P = typeof q.path === 'string' && /^[RDLU]*$/.test(q.path) ? q.path.slice(-WALK) : '', l = (Array.isArray(T.l) ? T.l : []).slice(0, 3).filter(v => typeof v === 'string' && /^(scout|guard|spear|sling|heal)[0-2]$/.test(v)), t = { x: T.x, y: T.y, p: P, l, pet: typeof T.p === 'string' && /^[a-z]{3,10}$/.test(T.p) ? T.p : null }; if (l.length === 3) { const o = me.team; if (!o || o.x !== t.x || o.y !== t.y || P || o.pet !== t.pet) { me.team = { ...t, at: now }; dirty = true; } } } else if (me.team) { me.team = null; dirty = true; }
  if (links) { const L = Z.links(cartOf(b)); for (const g of L) if (!b.links.includes(g)) note(b, now, me.m, 'link', g); if (L.join() !== b.links.join()) { b.links = L; dirty = true; } }
  return { r: { ...view(b, me, now, q.id === b.id ? int(q.n, -1, 1e9, -1) : -1), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v.length)) }, dirty };
}
/** ชื่อที่คนไม่รู้จักเห็น: ตัดตัวเลขออก กันเบอร์โทร */
const mask = n => n.replace(/[0-9๐-๙]/g, '').replace(/ +/g, ' ').trim() || 'เพื่อนบ้านใหม่';
/** สิ่งที่สมาชิกคนหนึ่งเห็น: รหัสหมู่บ้านไปถึงเฉพาะคนที่เป็นเพื่อนบ้านกันอยู่แล้ว  คนที่บล็อกกันเห็นแต่ทาง */
const anon = (b, hid) => Object.fromEntries(Object.entries(b.works).map(([k, q]) => { const by = { ...q.by }; for (const m of Object.keys(by)) if (hid(+m)) bury(by, m, q.done); return [k, { ...q, by }]; }));
function view(b, me, now, n) {
  const L = b.mem.filter(q => q === me || !shut(q, me)).map(q => { const f = q !== me && friends(q, me), o = { m: q.m, g: q.g, n: q === me || f ? q.name : mask(q.name), l: q.look, camp: q.camp, team: null }; if (f) { o.f = 1; o.c = q.code; } if (q !== me && (b.ask[q.m] || []).includes(me.m)) o.ask = 1; if ((b.ask[me.m] || []).includes(q.m)) o.sent = 1; if (q !== me && q.team) { const { at, p, ...t } = q.team, on = now - q.t < LIVE; o.team = f ? { ...t, on: on ? 1 : 0, p: on ? p : '', ago: Math.round((now - at) / 6e4) } : { ...t, on: 0, p: '' }; } return o; });
  const hid = m => { const q = byM(b, m); return !!q && q !== me && shut(q, me); }, c = b.chg, part = n >= 0 && n <= b.n && (n === b.n || c.length && c[0][0] <= n + 1), o = { ok: true, id: b.id, m: me.m, g: me.g, n: b.n, day: day(now), mem: L, works: anon(b, hid), links: b.links, hurt: {}, use: Object.fromEntries(Object.entries(me.use).filter(([m]) => !hid(+m))), log: b.log.filter(e => !hid(e.m)), open: isOpen(b) ? 1 : 0, mine: me.open, next: b.mem.some(q => q !== me && now - q.t < NEAR) ? 20 : 60 };
  const gone = b.mem.filter(q => hid(q.m)).map(q => q.m), own = gone.length ? b.own.map(v => gone.includes(v & 127) ? v & STONE | GONE : v) : b.own;      // คนที่บล็อกกันดูเหมือนย้ายออกไปแล้ว
  for (const k in b.hurt) { const left = b.hurt[k][1] + Z.HURT - now; if (left > 0) o.hurt[k] = [hid(b.hurt[k][0]) ? GONE : b.hurt[k][0], left]; } if (part) { const s = new Set(c.filter(q => q[0] > n).map(q => q[1])); o.chg = [...s].map(i => [i, own[i]]); } else o.all = zip(own); return o;
}
/** ขอเป็นเพื่อนบ้าน: สำเร็จเมื่ออีกฝ่ายกดด้วย คืนสมาชิกอีกฝ่ายให้เซิร์ฟเวอร์จดทั้งสองบ้าน */
function ask(b, me, m) { const o = byM(b, m); if (!o || o === me || shut(o, me)) return null; if (friends(o, me)) return null; const L = b.ask[me.m] || (b.ask[me.m] = []); if (!L.includes(m)) L.push(m); if (!(b.ask[m] || []).includes(me.m)) return { wait: true }; b.ask[me.m] = L.filter(x => x !== m); b.ask[m] = b.ask[m].filter(x => x !== me.m); for (const [p, q] of [[me, o], [o, me]]) if (!p.nb.includes(q.code)) p.nb.push(q.code); return { with: o }; }
function block(b, me, m) { const o = byM(b, m); if (!o || o === me) return null; if (!me.bad.includes(o.code)) me.bad.push(o.code); me.nb = me.nb.filter(c => c !== o.code); return o; }

const shares = (b, m) => Object.fromEntries(Object.entries(b.works).filter(([, q]) => q.by[m]).map(([k, q]) => [k, [...q.by[m]]]));
const api = { shares, SEATS, IDLE, GUEST, STONE, zip, unzip, fresh, join, erase, sync, view, ask, block, find, byM, isOpen, freeSeats, friends, shut, cartOf, mask, isRoad, PER_DAY, GONE };
if (typeof module !== 'undefined') module.exports = api; else root.Commons = api;
})(typeof window !== 'undefined' ? window : globalThis);
