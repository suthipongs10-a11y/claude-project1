/* กติกาเพื่อนบ้าน: ตรรกะล้วน ใช้ไฟล์เดียวกันทั้งเซิร์ฟเวอร์ (server/worker.mjs) และหน้าเกม
   d = ข้อมูลสังคมของหมู่บ้านหนึ่งหลัง  ทุกฟังก์ชันไม่ยุ่งกับเครือข่ายหรือที่เก็บข้อมูล */
(function (root) {
'use strict';
const R = typeof module !== 'undefined' ? require('./rules.js') : root.Rules;
const DAY = 864e5, HELP = 3, GIFT = 3, GIFT_IN = 10, LAMP = 5, FLOAT_MAX = 8, LAMP_MAX = 8, NB_MAX = 12, EV_MAX = 60, OPS_MAX = 120, LAMP_LIFE = 2 * DAY, IDLE = 90 * DAY;
const GOODS = ['food', 'wood', 'stone'], AMOUNT = [5, 10, 20], THANKS = 2;
/* ไม่มีช่องพิมพ์อิสระ มีแต่ข้อความสำเร็จรูป */
const MSG = ['แวะมาทักทาย', 'หมู่บ้านสวยจัง', 'ขอให้ปลาชุม', 'สู้ ๆ นะ', 'ขอบคุณที่ช่วย', 'ฝากดูแลลำธารด้วย', 'ไว้ไปลงซากด้วยกัน', 'ราตรีสวัสดิ์'];
const CODE = /^[a-z2-9]{12}$/, OP = /^[a-z0-9]{8,24}$/, MOVE = /^[a-z2-9]{8}$/, DEV = /^[a-z0-9]{8}:[a-z0-9]{8}$/, KEYS = /^[0-9a-f]{48}$/, MOVE_LIFE = 15 * 6e4, OUT = 20, FMT = 5, GAP = 6e4;   // FMT = รุ่นของเซฟที่หน้านี้อ่านได้ หน้าเกมที่เก่ากว่าเซฟจะไม่ได้รับไปเขียนทับ
/** รุ่นของเซฟแต่ละใบ: ใบที่ยังไม่มีทะเลสาบหรือลุ่มน้ำใช้ได้กับเกมรุ่นก่อนต่อไป */
const fmt = s => s && s.lake ? 5 : s && s.basin ? 4 : 3;

const today = now => Math.floor((now + 7 * 36e5) / DAY);                  // ตัดวันตามเวลาไทย
const int = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d;
const no = why => ({ ok: false, why }), yes = o => ({ ok: true, ...o });
/** ชื่อเล่น: อักษรไทย อังกฤษ ตัวเลข ช่องว่าง ไม่เกิน 12 ตัว (จึงใส่ลิงก์หรือโค้ดไม่ได้) */
const cleanName = v => typeof v === 'string' ? v.normalize('NFC').replace(/[^฀-๿A-Za-z0-9 ]/g, '').replace(/ +/g, ' ').trim().slice(0, 12).trim() : '';

/* ------------------------------------------------ ภาพหมู่บ้านที่เพื่อนเห็น */
/** ย่อสถานะเกมเหลือเท่าที่ต้องวาด: ไม่ส่งทรัพยากร ชื่อชาวบ้าน หรือความคืบหน้า */
const snapOf = s => ({ v: 1, pets: s.pets, posts: s.posts || {}, thief: s.thief ? { i: s.thief.i, b: s.thief.b } : null, b: s.b.map(b => ({ id: b.id, type: b.type, x: b.x, y: b.y, f: b.f, lv: b.lv, st: b.st, left: Math.round(b.left || 0), total: Math.round(b.total || 0), ready: b.ready || 0, ...(b.beds ? { beds: b.beds, wet: b.wet } : {}) })),
  p: s.p.map(p => ({ id: p.id, look: p.look, job: p.job, lv: p.lv[p.job] || 1, work: p.work || 0, busy: p.busy ? { t: p.busy.t, job: p.busy.job, left: Math.round(p.busy.left || 0), total: Math.round(p.busy.total || 0) } : null })) });
const crop = k => typeof k === 'string' && Object.hasOwn(R.CROP, k) ? k : null;
const bedsOf = L => Array.from({ length: R.BEDS }, (_, i) => { const q = Array.isArray(L) && L[i] || {}, k = crop(q.k); return { k, g: k ? int(q.g, 0, R.CROP[k].time * 1000) : 0, l: crop(q.l) }; });
/** ตรวจของที่ส่งมาจากเครื่องผู้เล่น คืนค่าใหม่ที่สร้างเองทุกช่อง หรือ null */
function cleanSnap(q) {
  if (!q || q.v !== 1 || !Array.isArray(q.b) || !Array.isArray(q.p) || q.b.length > 90 || q.p.length > 40) return null;
  const T = 24 * 36e5, ids = new Set(), n = {}, b = [], p = [];
  for (const o of q.b) {
    if (!o || !Object.hasOwn(R.BUILD, o.type) || !Number.isInteger(o.id) || o.id < 1 || ids.has(o.id)) return null;
    n[o.type] = (n[o.type] || 0) + 1; if (n[o.type] > (R.BUILD[o.type].max || 1)) return null;
    const size = R.BUILD[o.type].size; if (!Number.isInteger(o.x) || !Number.isInteger(o.y) || o.x < 0 || o.y < 0 || o.x + size > 24 || o.y + size > 24) return null;
    ids.add(o.id); b.push({ id: o.id, type: o.type, x: o.x, y: o.y, f: o.f ? 1 : 0, lv: o.lv > 1 ? 2 : 1, st: o.st === 'build' || o.st === 'up' ? o.st : 'ok', left: int(o.left, 0, T), total: int(o.total, 1, T), ready: int(o.ready, 0, 200), ...(o.type === 'garden' ? { beds: bedsOf(o.beds), wet: int(o.wet, 0, R.WET * 1000) } : {}) });
  }
  if (n.center !== 1 || b[0].type !== 'center') return null;
  for (const o of q.p) {
    if (!o || !Object.hasOwn(R.JOBS, o.job) || !Number.isInteger(o.id) || o.id < 1 || ids.has(o.id)) return null; ids.add(o.id);
    const u = o.busy, t = u && ['train', 'rest', 'trip'].includes(u.t) ? { t: u.t, job: Object.hasOwn(R.JOBS, u.job) ? u.job : o.job, left: int(u.left, 0, T), total: int(u.total, 1, T) } : null;
    const w = b.find(k => k.id === o.work); p.push({ id: o.id, look: int(o.look, 0, 2), job: o.job, lv: int(o.lv, 1, 10), work: w && (R.BUILD[w.type].make || R.BUILD[w.type].crew) ? w.id : 0, busy: t });
  }
  const pets = Array.isArray(q.pets) ? Object.keys(R.PETS).filter(k => q.pets.includes(k)) : [], posts = {}; for (const k of pets) if (q.posts && ['kitchen', 'work', 'guard'].includes(q.posts[k])) posts[k] = q.posts[k];
  const t = q.thief, g = t && b.find(o => o.id === t.b && o.type === 'garden');
  return { v: 1, b, p, pets, posts, thief: g && Number.isInteger(t.i) && t.i > 0 ? { i: t.i, b: g.id } : null };
}
/* ------------------------------------------------ เซฟทั้งเกมบนเซิร์ฟเวอร์ */
/** ตรวจเซฟที่มาจากอีกเครื่อง สร้างใหม่ทุกช่องจากค่าที่รู้จัก (จึงไม่มีโค้ดแฝงมากับเซฟ) คืน null เมื่อใช้ไม่ได้ */
function cleanSave(q) {
  const base = q && Array.isArray(q.p) && q.res && typeof q.res === 'object' && cleanSnap({ ...q, p: q.p.map(p => p && { ...p, lv: 1 }) }); if (!base) return null;
  const T = 24 * 36e5, obj = o => o && typeof o === 'object' ? o : {}, opt = (o, from, k, a, b) => { if (Number.isFinite(from[k])) o[k] = int(from[k], a, b); };
  const pick = (keys, from, a, b) => { const o = {}; for (const k of keys) opt(o, obj(from), k, a, b); return o; }, jobs = Object.keys(R.JOBS);
  const b = base.b.map((c, i) => { const f = q.b[i], o = { id: c.id, type: c.type, x: c.x, y: c.y, f: c.f, lv: c.lv, st: c.st, left: c.left, ready: c.ready, helped: int(f.helped, 0, T), y0: int(f.y0, 0, 200) }; if (c.type === 'kitchen' && typeof f.dish === 'string' && Object.hasOwn(R.DISH, f.dish)) o.dish = f.dish; if (c.beds) { o.beds = c.beds; o.wet = c.wet; } opt(o, f, 'total', 1, T); if (typeof f.hill === 'boolean') o.hill = f.hill; return o; });
  const field = i => b.some(o => o.id === i && o.type === 'garden'), bag = obj(q.thief).bag, thief = base.thief && Array.isArray(bag) && bag.length && bag.length <= R.BEDS && bag.every(o => o && Object.values(R.CROP).some(c => c.make[0] === o.k && c.make[1] === o.n)) ? { ...base.thief, bag: bag.map(o => ({ k: o.k, n: o.n })), left: int(q.thief.left, 0, T) } : null;
  const petK = k => typeof k === 'string' && Object.hasOwn(R.PETS, k) ? k : null, dishK = k => typeof k === 'string' && Object.hasOwn(R.DISH, k) && R.DISH[k].war ? k : null;
  const ids = base.p.map(p => p.id), t = obj(q.trip), trip = q.trip && Array.isArray(t.ids) && t.ids.every(i => ids.includes(i)) ? { food: int(t.food, 0, 100), ids: t.ids.slice(0, t.night ? 6 : 3), pet: petK(t.pet), dish: dishK(t.dish), ...(t.night ? { pet2: petK(t.pet2), dish2: dishK(t.dish2), night: int(t.night, 1, 1e6) } : {}) } : null;
  const p = base.p.map((c, i) => {
    const f = q.p[i], lv = pick(jobs, f.lv, 1, 10); lv[c.job] = lv[c.job] || 1; let busy = null;
    if (c.busy && (c.busy.t !== 'trip' || trip)) { busy = { t: c.busy.t, left: c.busy.left }; if (c.busy.t === 'train') busy.job = c.busy.job; opt(busy, f.busy, 'total', 1, T); opt(busy, f.busy, 'helped', 0, T); }
    return { id: c.id, name: R.NAMES.includes(f.name) ? f.name : R.NAMES[i % R.NAMES.length], look: c.look, job: c.job, lv, xp: pick(jobs, f.xp, 0, 1e4), work: c.work, busy };
  });
  const raid = Array.isArray(q.raid) && q.raid.length && q.raid.length < 5 && q.raid.every(k => Object.hasOwn(R.FOES, k)) ? [...q.raid] : null;
  const drift = (Array.isArray(q.drift) ? q.drift : []).slice(0, 6).filter(d => d && Number.isInteger(d.id) && Number.isFinite(d.x) && Number.isFinite(d.y) && (d.k === 'wood' || d.k === 'stone')).map(d => ({ id: d.id, x: Math.max(0, Math.min(24, d.x)), y: Math.max(0, Math.min(24, d.y)), k: d.k, n: int(d.n, 1, 5) }));
  const top = Math.max(0, ...b.map(o => o.id), ...ids, ...drift.map(d => d.id), thief ? thief.i : 0);
  const s = { v: 1, t: int(q.t, 0, 1e14), res: { ...Object.fromEntries(Object.keys(R.RES).map(k => [k, 0])), ...pick(Object.keys(R.RES), q.res, 0, 1e6) }, nid: Math.max(int(q.nid, 1, 1e9), top + 1), b, p, pets: Array.isArray(q.pets) ? [...new Set(q.pets)].filter(k => typeof k === 'string' && Object.hasOwn(R.PETS, k)) : [], pet: null, eggs: int(q.eggs, 0, 3),
    posts: base.posts, prest: pick(Object.keys(R.PETS), q.prest, 0, T), pgo: pick(Object.keys(R.PETS), q.pgo, 0, T), rank: pick(['1', '2', '3', '4'], q.rank, 0, R.RANK.length - 1), night: int(q.night, 0, 1e6), cooked: int(q.cooked, 0, 1e6), farmed: int(q.farmed, 0, 1e9), caught: int(q.caught, 0, 1e6),
    thief, sneak: !thief && q.sneak && field(q.sneak.b) ? { b: q.sneak.b, left: int(q.sneak.left, 0, T) } : null, thiefIn: int(q.thiefIn, 0, T),
    done: pick(['1', '2', '3', '4'], q.done, 0, 1e6), wins: int(q.wins, 0, 1e6), quest: int(q.quest, 0, R.QUEST.length), recruit: int(q.recruit, 0, T), raid, raidIn: int(q.raidIn, 0, T), drift, driftIn: int(q.driftIn, 0, T), seed: int(q.seed, 0, 0x7fffffff, 7), built: int(q.built, 0, 1e6), trained: int(q.trained, 0, 1e6), collected: int(q.collected, 0, 1e9), seenEnd: !!q.seenEnd };
  if (s.pets.includes(q.pet)) s.pet = q.pet; opt(s, q, 'pn', 0, 1e6); opt(s, q, 'ver', 2, 3); if ('trip' in q) s.trip = trip;
  if (api.world) { const w = api.world(q.world); if (w) s.world = w; }           // แผนที่เปิด: world/rules.js ลงทะเบียนตัวตรวจไว้
  if (api.basin) { const w = api.basin(q.basin); if (w) s.basin = w; }           // ลุ่มน้ำ: world/basin/rules.js
  if (api.lake) { const w = api.lake(q.lake); if (w) s.lake = w; }              // ทะเลสาบ: world/lake/rules.js
  if (q.net) {
    const n = obj(q.net), arr = (v, k) => Array.isArray(v) ? v.slice(0, k) : [], who = e => e && typeof e === 'object' && CODE.test(e.c);
    s.net = { ack: int(n.ack, 0, 1e9), got: arr(n.got, 20).filter(Number.isInteger), out: arr(n.out, OUT).filter(o => o && OP.test(o.op) && CODE.test(o.to) && GOODS.includes(o.g) && AMOUNT.includes(o.n)).map(o => ({ op: o.op, to: o.to, g: o.g, n: o.n, ...(o.c === 1 ? { c: 1 } : {}) })),
      log: arr(n.log, 14).filter(who).map(e => ({ at: int(e.at, 0, 1e14), c: e.c, n: cleanName(e.n), l: int(e.l, 0, 2), t: typeof e.t === 'string' ? e.t.replace(/[<>&"']/g, '').slice(0, 90) : '', pic: [...GOODS, 'egg', 'hammer', 'krathong', 'water', 'sack'].includes(e.pic) ? e.pic : 'krathong' })) };
  }
  return s;
}
/** หมู่บ้านหนึ่งหลังเล่นได้ทีละหน้า: หน้าที่เปิดล่าสุดได้สิทธิ์เขียน หน้าอื่นจะถูกบอกให้หยุด
    dev = เบราว์เซอร์:หน้า  (หน้าเกมรุ่นแรกไม่ส่ง dev จึงใช้ได้จนกว่าจะมีหน้ารุ่นใหม่มาจับจอง) */
function lease(d, q) { if (q.claim) { if (!DEV.test(q.dev)) return false; d.dev = q.dev; return true; } return !d.dev || d.dev === q.dev; }

/** มีเซฟสองชุด ใช้ชุดไหน: 'mine' ในเครื่อง  'server'  'ask' ให้ผู้เล่นเลือก
    same = เซฟบนเซิร์ฟเวอร์มาจากเบราว์เซอร์นี้เอง  played = เวลาในเซฟของเครื่องตอนเริ่มเล่นหน้านี้  at = เวลาที่เซิร์ฟเวอร์ได้รับเซฟ
    run = ผู้เล่นเล่นจริงในเครื่องนี้นานเท่าไรแล้วที่ยังไม่ได้ส่งขึ้นไป (หมู่บ้านเดินเองตอนไม่อยู่ไม่นับ)  up = null คือเซฟจากรุ่นก่อนที่ไม่ได้จดไว้ */
function pickSave(o) {
  if (o.srv == null || (o.same && o.srv <= o.played)) return 'mine';
  return o.grown && (o.run > GAP || (!o.same && o.up == null && o.played - o.at > GAP)) ? 'ask' : 'server';
}

/** สร้างสถานะสำหรับวาดหมู่บ้านเพื่อน แล้วเดินเวลาต่อจากตอนที่บันทึกไว้ age มิลลิวินาที */
function hostState(snap, age, m, now) {
  const s = { v: 1, visit: 1, t: now - Math.max(0, age), res: { food: 0, wood: 0, stone: 0, coin: 0, core: 0, meal: 0 }, nid: 1e6, seed: 1, done: {}, raid: null, thief: snap.thief || null, drift: [], quest: 99, eggs: 0, pet: null, pets: snap.pets, posts: snap.posts || {}, prest: {}, built: 0, trained: 0, collected: 0,
    b: snap.b.map(b => ({ ...b, helped: 0, y0: b.ready })), p: snap.p.map(p => ({ ...p, name: '', xp: {}, lv: { [p.job]: p.lv } })) };
  for (const b of s.b) if (R.BUILD[b.type].make) b.y0 = R.yieldOf(s, m, b);
  R.sync(s, m); R.advance(s, m, now); return s;
}

/* ------------------------------------------------ ฝั่งเจ้าบ้าน */
const newVillage = (code, name, look, now) => ({ v: 1, code, name, look: int(look, 0, 2), made: now, seen: now, snapAt: 0, nb: [], blocked: [], ev: [], evn: 0, par: [], lamps: [], q: {}, ops: [] });
const face = w => ({ c: w.c, n: w.n, l: w.l });
const quota = (d, c, now) => { const t = today(now); if (d.q.t !== t) d.q = { t, in: 0, by: {} }; return d.q.by[c] || (d.q.by[c] = { h: 0, g: 0, l: 0 }); };
const left = (d, c, now) => { const q = d.q.t === today(now) && d.q.by[c] || { h: 0, g: 0, l: 0 }; return { help: HELP - q.h, gift: Math.max(0, Math.min(GIFT - q.g, GIFT_IN - (d.q.t === today(now) ? d.q.in : 0))), lamp: LAMP - q.l }; };
const lampsOf = (d, now) => d.lamps.filter(l => now - l.at < LAMP_LIFE);
const open = L => L.map(l => ({ n: l.n, l: l.l, m: l.m, at: l.at }));               // แขกคนอื่นไม่เห็นรหัสหมู่บ้านของกัน
function event(d, w, now, o) { d.ev.push({ i: ++d.evn, at: now, ...face(w), ...o }); if (d.ev.length > EV_MAX) d.ev.splice(0, d.ev.length - EV_MAX); }
/** จดเพื่อนบ้าน: อัปเดตชื่อถ้ามีแล้ว เต็ม 12 หลังแล้วไม่เพิ่ม */
function link(d, w) { if (w.c === d.code || d.blocked.includes(w.c)) return false; const o = d.nb.find(n => n.c === w.c); if (o) { o.n = w.n; o.l = w.l; return true; } if (d.nb.length >= NB_MAX) return false; d.nb.push(face(w)); return true; }
/** โจรที่มีเพื่อนบ้านไล่ไปแล้วแต่เจ้าบ้านยังไม่ได้เข้ามารับข่าว ไม่ต้องให้คนถัดไปเห็นอีก */
const safe = (d, snap) => snap && snap.thief && snap.thief.i === d.nt ? { ...snap, thief: null } : snap;
/** หน้าเกมรุ่นแรกที่ยังเปิดค้างอยู่ไม่รู้จักอาคารที่เพิ่มทีหลัง ส่งให้เฉพาะที่วาดได้ */
const FIRST = ['center', 'house', 'dock', 'lumber', 'quarry', 'training', 'kitchen', 'tower', 'pavilion', 'lantern', 'flower', 'banner', 'fence', 'totem'];
const plain = snap => { if (!snap) return snap; let t = 0; const b = snap.b.filter(o => FIRST.includes(o.type) && (o.type !== 'tower' || !t++)), has = new Set(b.map(o => o.id)); return { v: 1, pets: snap.pets, b, p: snap.p.map(o => has.has(o.work) ? o : { ...o, work: 0 }) }; };
/** สิ่งที่ผู้มาเยือนเห็น  who = null เมื่อยังไม่ได้บอกชื่อ  f = รุ่นของหน้าเกมที่ขอดู */
const view = (d, snap, who, now, at = d.snapAt, f = FMT) => yes({ name: d.name, look: d.look, code: d.code, snap: f < 2 ? plain(snap) : safe(d, snap), age: Math.max(0, now - at), lamps: open(lampsOf(d, now)), left: who ? left(d, who.c, now) : { help: HELP, gift: GIFT, lamp: LAMP } });
/** คำสั่งของผู้มาเยือน: ช่วยงาน วางกระทง ลอยของ  ส่งซ้ำด้วย op เดิมได้ผลเดิม ไม่ทำสองครั้ง */
function act(d, snap, w, c, now) {
  if (!c || typeof c !== 'object' || !OP.test(c.op)) return no('คำสั่งไม่ถูกต้อง');
  const id = w.c + ':' + c.op, old = d.ops.find(o => o[0] === id); if (old) return old[1];
  if (w.c === d.code) return no('นี่คือหมู่บ้านของคุณเอง');
  if (d.blocked.includes(w.c)) return no('หมู่บ้านนี้ยังไม่เปิดรับแขก');
  const q = quota(d, w.c, now); let r;
  if (c.k === 'help') {
    const b = snap && snap.b.find(b => b.id === c.b); if (!b || R.BUILD[b.type].decor != null) return no('ช่วยงานตรงนี้ไม่ได้');
    if (q.h >= HELP) return no('วันนี้ช่วยบ้านนี้ครบ ' + HELP + ' ครั้งแล้ว');
    q.h++; const make = R.BUILD[b.type].make; event(d, w, now, { k: 'help', b: b.id, y: b.type }); r = { gain: { k: make && GOODS.includes(make[0]) ? make[0] : 'food', n: THANKS } };
  } else if (c.k === 'chase') {
    const t = snap && (safe(d, snap) || {}).thief; if (!t) return { ...no('โจรหนีไปแล้ว'), gone: 1 }; if (q.h >= HELP) return no('วันนี้ช่วยบ้านนี้ครบ ' + HELP + ' ครั้งแล้ว');
    q.h++; d.nt = t.i; event(d, w, now, { k: 'chase' }); r = { gain: { k: 'food', n: THANKS * 2 } };
  } else if (c.k === 'lamp') {
    if (!Number.isInteger(c.m) || !MSG[c.m]) return no('เลือกข้อความก่อน');
    if (q.l >= LAMP) return no('วันนี้ฝากกระทงบ้านนี้ครบแล้ว');
    q.l++; d.lamps = [...lampsOf(d, now).filter(l => l.c !== w.c), { ...face(w), m: c.m, at: now }].slice(-LAMP_MAX); event(d, w, now, { k: 'lamp', m: c.m }); r = { lamps: open(d.lamps) };
  } else if (c.k === 'gift') {
    if (!GOODS.includes(c.g) || !AMOUNT.includes(c.n)) return no('เลือกของก่อน');
    if (q.g >= GIFT) return no('วันนี้ลอยของให้บ้านนี้ครบ ' + GIFT + ' ครั้งแล้ว');
    if (d.q.in >= GIFT_IN || d.par.length >= FLOAT_MAX) return no('ท่าน้ำบ้านนี้มีของลอยเต็มแล้ว');
    q.g++; d.q.in++; d.par.push({ i: ++d.evn, at: now, ...face(w), g: c.g, a: c.n }); r = {};
  } else return no('คำสั่งไม่ถูกต้อง');
  link(d, w); r = yes({ ...r, left: left(d, w.c, now) });
  d.ops.push([id, r]); if (d.ops.length > OPS_MAX) d.ops.shift(); return r;
}
/** เจ้าบ้านมารับข่าว: ลบสิ่งที่เครื่องยืนยันว่ารับแล้ว  คืนรายชื่อผู้ส่งของที่ควรได้รับคำขอบคุณ */
function sync(d, q, now) {
  d.seen = now; const ack = int(q.ack, 0, d.evn), got = Array.isArray(q.got) ? q.got.slice(0, 20) : [], thank = [];
  d.ev = d.ev.filter(e => e.i > ack); d.par = d.par.filter(p => { if (!got.includes(p.i)) return true; thank.push({ c: p.c, g: p.g, a: p.a }); return false; }); d.lamps = lampsOf(d, now);
  return { thank, out: yes({ name: d.name, look: d.look, code: d.code, ev: d.ev, par: d.par, lamps: d.lamps, nb: d.nb }) };
}
const drop = (d, c) => { d.nb = d.nb.filter(n => n.c !== c); d.lamps = d.lamps.filter(l => l.c !== c); d.par = d.par.filter(p => p.c !== c); if (!d.blocked.includes(c)) d.blocked = [...d.blocked, c].slice(-100); };

const api = { HELP, GIFT, NB_MAX, GOODS, AMOUNT, MSG, CODE, MOVE, DEV, KEYS, MOVE_LIFE, OUT, FMT, fmt, GAP, cleanSave, pickSave, lease, IDLE, FLOAT_MAX, LAMP_MAX, today, cleanName, snapOf, cleanSnap, hostState, newVillage, view, act, sync, link, drop, event };
if (typeof module !== 'undefined') module.exports = api; else root.Social = api;
})(typeof window !== 'undefined' ? window : this);
