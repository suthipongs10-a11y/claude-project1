/* เซิร์ฟเวอร์เพื่อนบ้านของเผ่าริมธาร: Worker บาง ๆ หน้า Durable Object หนึ่งก้อนต่อหนึ่งหมู่บ้าน
   กติกาทั้งหมดอยู่ใน ../js/social.js  ไฟล์นี้ดูแลตัวตน ที่เก็บข้อมูล และเส้นทางเท่านั้น */
import { Shared, route, hash, pick, ABC, newKey } from './basin.mjs';
import S from '../js/social.js';
import W from '../world/rules.js';
import Z from '../world/basin/rules.js';
import L from '../world/lake/rules.js';
import PACK from './pack/files.bin';
import { rev, html, list, basin } from './pack/index.json';

S.world = W.clean; S.basin = Z.clean; S.lake = L.clean;                  // เซฟของแผนที่เปิด ลุ่มน้ำ และทะเลสาบตรวจด้วยกติกาของมันเอง
const newCode = () => pick(12, ABC), newMove = () => pick(8, ABC);

export class Village extends Shared {
  get(k) { return this.ctx.storage.get(k); }
  put(d) { return this.ctx.storage.put('d', d); }
  async create(code, key, name, look) {
    if (await this.get('d')) return false;
    const now = Date.now(); await this.put({ ...S.newVillage(code, name, look, now), kh: await hash(key) }); await this.ctx.storage.setAlarm(now + S.IDLE); return true;
  }
  /** kh = กุญแจเครื่องแรก  khs = กุญแจของเครื่องที่ย้ายมาเล่นต่อ (เก็บเฉพาะค่าแฮช) */
  async own(key) { const d = await this.get('d'); if (!d) return null; const h = await hash(key); return d.kh === h || (d.khs || []).includes(h) ? d : null; }
  /** ย้ายกุญแจนี้ไปท้ายแถว: เกิน 5 เครื่องแล้วเครื่องที่ไม่ได้ใช้นานสุดหลุดก่อน */
  async fresh(d, key) { const h = await hash(key), L = d.khs || []; if (L.includes(h)) d.khs = [...L.filter(x => x !== h), h]; }
  /** ภาพหมู่บ้านให้แขกดู ทำสดจากเซฟล่าสุด  หมู่บ้านที่ยังไม่มีเซฟบนเซิร์ฟเวอร์ใช้ภาพแบบเดิม */
  async shot(d) { const v = await this.get('v'); return v ? { snap: S.cleanSnap(S.snapOf(v.s)), at: v.at } : { snap: await this.get('s') || null, at: d.snapAt }; }
  /** ยืนยันตัวผู้มาเยือน คืนเฉพาะหน้าตาที่เปิดเผยได้ */
  async who(key) { const d = await this.own(key); return d && { c: d.code, n: d.name, l: d.look }; }
  async view(who, f) { const d = await this.get('d'); if (!d) return null; const h = d.blocked.includes(who && who.c) ? { snap: null, at: 0 } : await this.shot(d); return S.view(d, h.snap, who, Date.now(), h.at, f); }
  async act(who, cmd) { const d = await this.get('d'); if (!d) return null; const r = S.act(d, (await this.shot(d)).snap, who, cmd, Date.now()); if (r.ok) await this.put(d); return { r, me: { c: d.code, n: d.name, l: d.look } }; }
  async sync(key, q) {
    const d = await this.own(key); if (!d) return null; const now = Date.now(), v = q.claim && await this.get('v') || null;
    if (v && (v.f || 1) > (q.f || 1)) return { old: true }; if (!S.lease(d, q)) return { moved: true };
    if (q.claim) { const r = S.sync(d, {}, now); await this.fresh(d, key); await this.put(d); return { thank: [], out: { ...r.out, save: v ? v.s : null, by: v ? v.by : '', at: v ? v.at : 0 } }; }
    if (typeof q.name === 'string') { d.name = S.cleanName(q.name) || d.name; if (Number.isInteger(q.look)) d.look = Math.max(0, Math.min(2, q.look)); }
    if (q.snap) { const s = S.cleanSnap(q.snap); if (s) { d.snapAt = now; await this.ctx.storage.put('s', s); } }
    const s = q.save && S.DEV.test(q.dev) ? S.cleanSave(q.save) : null; if (s) await this.ctx.storage.put('v', { at: now, by: q.dev.slice(0, 8), f: Number.isInteger(q.f) ? q.f : 1, s });
    const r = S.sync(d, q, now); r.out.saved = !!s; await this.put(d); return r;
  }
  async link(who) { const d = await this.get('d'); if (d && S.link(d, who)) await this.put(d); }
  async note(who, o) { const d = await this.get('d'); if (d && !d.blocked.includes(who.c)) { S.event(d, who, Date.now(), o); await this.put(d); } }
  async drop(key, code) { const d = await this.own(key); if (!d) return false; S.drop(d, code); await this.put(d); if (d.b) this.ctx.waitUntil(this.pool(d.b).bFace(this.asWho(d))); return true; }
  /* ลุ่มน้ำ: d.b = ลุ่มน้ำที่อยู่ */
  asWho(d) { return { code: d.code, name: d.name, look: d.look, nb: d.nb.map(n => n.c), bad: d.blocked }; }
  /** เจ้าของกุญแจที่ถือสิทธิ์เล่นอยู่ตอนนี้เท่านั้น */
  async seat(key, dev) { const d = await this.own(key); return !d ? null : S.lease(d, { dev }) ? { who: this.asWho(d), b: d.b || '' } : { moved: true }; }
  /** จดที่นั่งใหม่เมื่อยังเป็นที่เดิมที่ผู้เรียกเห็น (was) เท่านั้น */
  async sit(b, was) { const d = await this.get('d'); if (!d || (d.b || '') !== was) return false; d.b = b; await this.put(d); return true; }
  async sat(b) { const d = await this.get('d'); return !!d && d.b === b; }
  /** หมู่บ้าน code จดเราไว้ และเราจดเขาไว้: บอกว่าเราอยู่ลุ่มน้ำไหน */
  async pal(code) { const d = await this.get('d'); return d && d.nb.some(n => n.c === code) && !d.blocked.includes(code) ? d.b || '' : null; }
  /** คืน 2 = เพิ่งเพิ่มเข้าไป  1 = มีอยู่ก่อนแล้ว  0 = รายชื่อเต็ม */
  async pair(who, off) { const d = await this.get('d'); if (!d) return 0; const had = d.nb.some(n => n.c === who.c); if (off) d.nb = d.nb.filter(n => n.c !== who.c); else if (!S.link(d, who)) return 0; await this.put(d); return had ? 1 : 2; }
  async forget(key) { const d = await this.own(key); if (!d) return null; if (d.b) await this.pool(d.b).bErase(d.code); await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return { old: d.mv }; }
  /* ย้ายเครื่อง: รหัสใช้ครั้งเดียวอยู่ในก้อนของตัวเอง ('move:'+รหัส) 15 นาที แล้วลบทิ้ง */
  async hold(m) { await this.ctx.storage.put('m', m); await this.ctx.storage.setAlarm(m.till); }
  async peek() { const m = await this.get('m'); return m && m.till > Date.now() ? m : null; }
  async drain() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  /** ผูกรหัสกับกุญแจของเครื่องใหม่ เครื่องเดิมส่งซ้ำได้เมื่อคำตอบหายกลางทาง เครื่องอื่นใช้ไม่ได้แล้ว */
  async use(h) { const m = await this.peek(); if (!m || (m.used && m.used !== h)) return null; if (!m.used) { m.used = h; await this.ctx.storage.put('m', m); } return m; }
  async moving(key, code) { const d = await this.own(key); if (!d) return null; const old = d.mv; d.mv = code; await this.fresh(d, key); await this.put(d); return { old, c: d.code, n: d.name, l: d.look }; }
  /** รูปแบบเซฟที่เก็บอยู่ ใช้ตรวจก่อนใช้รหัสย้ายเครื่อง */
  async kept() { const v = await this.get('v'); return v ? v.f || 1 : 0; }
  async grant(code, h) {
    const d = await this.get('d'), v = await this.get('v'); if (!d || !v) return null;
    if (!(d.khs || []).includes(h)) { if (d.mv !== code) return null; d.mv = null; d.khs = [...(d.khs || []), h].slice(-5); await this.put(d); }
    return { c: d.code, n: d.name, l: d.look, f: v.f || 1, s: v.s };
  }
  async alone(key) { const d = await this.own(key); if (!d) return null; const old = d.mv; d.kh = await hash(key); d.khs = []; d.mv = null; await this.put(d); if (d.b) this.ctx.waitUntil(this.pool(d.b).bFace(this.asWho(d), true)); return { old }; }
  /** ไม่กลับมา 90 วัน: ลบทุกอย่างของหมู่บ้านนี้ */
  async alarm() { const d = await this.get('d'); if (!d) { await this.ctx.storage.deleteAll(); return; } const due = d.seen + S.IDLE; if (Date.now() >= due - 1000) { if (d.b) await this.pool(d.b).bErase(d.code); await this.ctx.storage.deleteAll(); } else await this.ctx.storage.setAlarm(due); }
}

const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const send = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEAD });
const bad = (why, status = 400) => send({ ok: false, why }, status);
const GONE = 'ไม่พบหมู่บ้านนี้ ลิงก์อาจพิมพ์ไม่ครบหรือถูกลบไปแล้ว';

async function api(req, env, ctx) {
  const url = new URL(req.url), [, , a, b] = url.pathname.split('/');
  if (req.method !== 'POST' || !(req.headers.get('content-type') || '').startsWith('application/json')) return bad('ใช้ POST แบบ JSON เท่านั้น', 405);
  const org = req.headers.get('origin'); if (org && org !== url.origin) return bad('เรียกจากเว็บอื่นไม่ได้', 403);
  const ip = req.headers.get('cf-connecting-ip') || 'local'; if (!(await env.RL_ALL.limit({ key: ip })).success) return bad('เร็วเกินไป รอสักครู่แล้วลองใหม่', 429);
  const text = await req.text(); if (text.length > 60000) return bad('ข้อมูลใหญ่เกินไป', 413);
  let q; try { q = JSON.parse(text || '{}'); } catch (e) { return bad('อ่านข้อมูลไม่ได้'); } if (!q || typeof q !== 'object' || Array.isArray(q)) return bad('อ่านข้อมูลไม่ได้');
  const vil = c => env.VILLAGE.get(env.VILLAGE.idFromName(c)), code = req.headers.get('x-code') || '', key = (req.headers.get('x-key') || '').slice(0, 64), known = S.CODE.test(code) && key;

  if (a === 'new') {
    const name = S.cleanName(q.name); if (!name) return bad('ตั้งชื่อเล่นก่อน');
    if (!(await env.RL_NEW.limit({ key: ip })).success) return bad('สร้างบ่อยเกินไป รอสักครู่แล้วลองใหม่', 429);
    for (let i = 0; i < 3; i++) { const c = newCode(), k = newKey(); if (await vil(c).create(c, k, name, q.look)) return send({ ok: true, code: c, key: k, name }); } return bad('สร้างไม่สำเร็จ ลองใหม่อีกครั้ง', 500);
  }
  if (a === 'v') {
    if (!S.CODE.test(b || '')) return bad(GONE, 404);
    const who = known ? await vil(code).who(key) : null, r = await vil(b).view(who, Number.isInteger(q.f) ? q.f : 1); return r ? send({ ...r, guest: !who }) : bad(GONE, 404);
  }
  if (a === 'moved') {                                                   // เครื่องใหม่ใส่รหัส: look = ดูชื่อก่อนยืนยัน
    if (!(await env.RL_NEW.limit({ key: ip })).success) return bad('ลองบ่อยเกินไป รอสักครู่แล้วลองใหม่', 429);
    const old = 'รหัสนี้ใช้ไม่ได้ อาจพิมพ์ผิด หมดเวลา หรือใช้ไปแล้ว'; if (typeof q.move !== 'string' || !S.MOVE.test(q.move)) return bad(old, 404);
    const box = vil('move:' + q.move); if (q.look) { const m = await box.peek(); return m && (!m.used || (S.KEYS.test(q.key) && m.used === await hash(q.key))) ? send({ ok: true, name: m.n, look: m.l }) : bad(old, 404); }
    if (typeof q.key !== 'string' || !S.KEYS.test(q.key)) return bad('เกมมีรุ่นใหม่ โหลดหน้านี้ใหม่แล้วใส่รหัสอีกครั้ง', 426);
    const h = await hash(q.key), was = await box.peek(); if (!was || was.used && was.used !== h) return bad(old, 404); if (await vil(was.c).kept() > (q.f || 1)) return bad('เกมมีรุ่นใหม่ โหลดหน้านี้ใหม่แล้วใส่รหัสอีกครั้ง', 426);      // หน้ารุ่นเก่าไม่ทำให้รหัสหมด
    const m = await box.use(h); if (!m) return bad(old, 404); const w = await vil(m.c).grant(q.move, h); if (!w) return bad(old, 404);
    return send({ ok: true, code: w.c, name: w.n, look: w.l, save: w.s });
  }
  if (!known) return bad('ยังไม่ได้ตั้งชื่อเล่น', 401); const drain = c => { if (c) ctx.waitUntil(vil('move:' + c).drain()); };
  if (a === 'move') {
    if (!(await env.RL_NEW.limit({ key: ip })).success) return bad('ขอรหัสบ่อยเกินไป รอสักครู่แล้วลองใหม่', 429);
    const mv = newMove(), w = await vil(code).moving(key, mv); if (!w) return bad('ไม่รู้จักผู้เล่นนี้', 401);
    drain(w.old); await vil('move:' + mv).hold({ c: w.c, n: w.n, l: w.l, till: Date.now() + S.MOVE_LIFE }); return send({ ok: true, move: mv });
  }
  if (a === 'alone' || a === 'forget') { const w = await vil(code)[a](key); if (!w) return bad('ไม่รู้จักผู้เล่นนี้', 401); drain(w.old); return send({ ok: true }); }
  if (a === 'act') {
    if (!S.CODE.test(b || '')) return bad(GONE, 404);
    const who = await vil(code).who(key); if (!who) return bad('ไม่รู้จักผู้เล่นนี้', 401);
    const o = await vil(b).act(who, q); if (!o) return bad(GONE, 404);
    if (o.r.ok) ctx.waitUntil(vil(code).link(o.me)); return send(o.r);
  }
  if (a === 'basin') return basin ? route({ env, ctx, q, b, code, key, ip, size: text.length, vil, send, bad }) : bad('ลุ่มน้ำปิดปรับปรุงอยู่ ลองใหม่ภายหลัง', 503);
  if (a === 'sync') {
    const r = await vil(code).sync(key, q); if (!r) return bad('ไม่รู้จักผู้เล่นนี้', 401); if (r.moved) return send({ ok: false, moved: true, why: 'หมู่บ้านนี้เปิดเล่นอยู่ที่อื่น' }, 409);
    if (r.old) return send({ ok: false, old: true, why: 'เกมมีรุ่นใหม่ โหลดหน้านี้ใหม่ก่อนเล่นต่อ' }, 426);
    const me = { c: code, n: r.out.name, l: r.out.look }; for (const t of r.thank) ctx.waitUntil(vil(t.c).note(me, { k: 'got', g: t.g, a: t.a })); return send(r.out);
  }
  if (a === 'drop') { if (!S.CODE.test(q.code || '')) return bad('คำสั่งไม่ถูกต้อง'); return await vil(code).drop(key, q.code) ? send({ ok: true }) : bad('ไม่รู้จักผู้เล่นนี้', 401); }
  return bad('ไม่มีคำสั่งนี้', 404);
}
/* ไฟล์เกม */
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
/* ช่วงไม่กี่วินาทีที่กำลังเปลี่ยนรุ่น หน้าเว็บรุ่นหนึ่งอาจได้ไฟล์ของอีกรุ่น ภาพกับโค้ดจะไม่ตรงกัน
   js/online.js เป็นสคริปต์แรกของหน้า ถ้าเลขรุ่นไม่ตรงให้โหลดหน้าใหม่เอง ไม่เกินสี่ครั้งต่อรุ่น */
const again = old => `window.RIVER_ONLINE = true;\ntry { const k = 'river-tribe-rev-${old}', n = +sessionStorage.getItem(k) || 0; if (n < 4) { sessionStorage.setItem(k, n + 1); setTimeout(() => location.reload(), 400 * 2 ** n); } } catch (e) {}\n`;
function file(req, path) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('ใช้ไม่ได้', { status: 405, headers: SAFE });
  const body = b => req.method === 'HEAD' ? null : b;
  if (path === '/' || path === '/index.html') return new Response(body(html), { headers: { ...SAFE, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-security-policy': CSP } });
  const q = /^\/r\/([0-9a-f]{12})\/(.+)$/.exec(path), f = q && Object.hasOwn(list, q[2]) && list[q[2]]; if (!f) return new Response('ไม่พบหน้านี้', { status: 404, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
  if (q[1] !== rev && q[2] === 'js/online.js') return new Response(body(again(q[1])), { headers: { ...SAFE, 'content-type': f[2], 'cache-control': 'no-store' } });
  return new Response(body(new Uint8Array(PACK, f[0], f[1])), { headers: { ...SAFE, 'content-type': f[2], 'cache-control': q[1] === rev ? 'public, max-age=31536000, immutable' : 'no-store' } });   // หน้าที่เปิดค้างจากรุ่นเก่ายังโหลดภาพได้
}
export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname; if (!path.startsWith('/api/')) return file(req, path);
    try { return await api(req, env, ctx); } catch (e) { console.error(e && e.stack || e); return bad('เซิร์ฟเวอร์ขัดข้อง ลองใหม่อีกครั้ง', 500); }
  },
};
