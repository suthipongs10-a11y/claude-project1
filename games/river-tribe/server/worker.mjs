/* เซิร์ฟเวอร์เพื่อนบ้านของเผ่าริมธาร: Worker บาง ๆ หน้า Durable Object หนึ่งก้อนต่อหนึ่งหมู่บ้าน
   กติกาทั้งหมดอยู่ใน ../js/social.js  ไฟล์นี้ดูแลตัวตน ที่เก็บข้อมูล และเส้นทางเท่านั้น */
import { DurableObject } from 'cloudflare:workers';
import S from '../js/social.js';
import PACK from './pack/files.bin';
import { rev, html, list } from './pack/index.json';

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async k => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('river-tribe:' + k)));
const pick = (n, abc) => { let o = ''; while (o.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) { const k = b & 31; if (k < abc.length && o.length < n) o += abc[k]; } return o; };
const newCode = () => pick(12, 'abcdefghjkmnpqrstuvwxyz23456789'), newKey = () => hex(crypto.getRandomValues(new Uint8Array(24)));   // รหัสไม่มีตัวที่อ่านสับสน (i l o 0 1)

export class Village extends DurableObject {
  get(k) { return this.ctx.storage.get(k); }
  put(d) { return this.ctx.storage.put('d', d); }
  async create(code, key, name, look) {
    if (await this.get('d')) return false;
    const now = Date.now(); await this.put({ ...S.newVillage(code, name, look, now), kh: await hash(key) }); await this.ctx.storage.setAlarm(now + S.IDLE); return true;
  }
  async own(key) { const d = await this.get('d'); return d && d.kh === await hash(key) ? d : null; }
  /** ยืนยันตัวผู้มาเยือน คืนเฉพาะหน้าตาที่เปิดเผยได้ */
  async who(key) { const d = await this.own(key); return d && { c: d.code, n: d.name, l: d.look }; }
  async view(who) { const d = await this.get('d'); if (!d) return null; return S.view(d, d.blocked.includes(who && who.c) ? null : await this.get('s') || null, who, Date.now()); }
  async act(who, cmd) { const d = await this.get('d'); if (!d) return null; const r = S.act(d, await this.get('s'), who, cmd, Date.now()); if (r.ok) await this.put(d); return { r, me: { c: d.code, n: d.name, l: d.look } }; }
  async sync(key, q) {
    const d = await this.own(key); if (!d) return null; const now = Date.now();
    if (typeof q.name === 'string') { d.name = S.cleanName(q.name) || d.name; if (Number.isInteger(q.look)) d.look = Math.max(0, Math.min(2, q.look)); }
    if (q.snap) { const s = S.cleanSnap(q.snap); if (s) { d.snapAt = now; await this.ctx.storage.put('s', s); } }
    const r = S.sync(d, q, now); await this.put(d); return r;
  }
  async link(who) { const d = await this.get('d'); if (d && S.link(d, who)) await this.put(d); }
  async note(who, o) { const d = await this.get('d'); if (d && !d.blocked.includes(who.c)) { S.event(d, who, Date.now(), o); await this.put(d); } }
  async drop(key, code) { const d = await this.own(key); if (!d) return false; S.drop(d, code); await this.put(d); return true; }
  async forget(key) { if (!await this.own(key)) return false; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return true; }
  /** ไม่กลับมา 90 วัน: ลบทุกอย่างของหมู่บ้านนี้ */
  async alarm() { const d = await this.get('d'); if (!d) return; const due = d.seen + S.IDLE; if (Date.now() >= due - 1000) await this.ctx.storage.deleteAll(); else await this.ctx.storage.setAlarm(due); }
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
  const text = await req.text(); if (text.length > 40000) return bad('ข้อมูลใหญ่เกินไป', 413);
  let q; try { q = JSON.parse(text || '{}'); } catch (e) { return bad('อ่านข้อมูลไม่ได้'); } if (!q || typeof q !== 'object' || Array.isArray(q)) return bad('อ่านข้อมูลไม่ได้');
  const vil = c => env.VILLAGE.get(env.VILLAGE.idFromName(c)), code = req.headers.get('x-code') || '', key = (req.headers.get('x-key') || '').slice(0, 64), known = S.CODE.test(code) && key;

  if (a === 'new') {
    const name = S.cleanName(q.name); if (!name) return bad('ตั้งชื่อเล่นก่อน');
    if (!(await env.RL_NEW.limit({ key: ip })).success) return bad('สร้างบ่อยเกินไป รอสักครู่แล้วลองใหม่', 429);
    for (let i = 0; i < 3; i++) { const c = newCode(), k = newKey(); if (await vil(c).create(c, k, name, q.look)) return send({ ok: true, code: c, key: k, name }); } return bad('สร้างไม่สำเร็จ ลองใหม่อีกครั้ง', 500);
  }
  if (a === 'v') {
    if (!S.CODE.test(b || '')) return bad(GONE, 404);
    const who = known ? await vil(code).who(key) : null, r = await vil(b).view(who); return r ? send({ ...r, guest: !who }) : bad(GONE, 404);
  }
  if (!known) return bad('ยังไม่ได้ตั้งชื่อเล่น', 401);
  if (a === 'act') {
    if (!S.CODE.test(b || '')) return bad(GONE, 404);
    const who = await vil(code).who(key); if (!who) return bad('ไม่รู้จักผู้เล่นนี้', 401);
    const o = await vil(b).act(who, q); if (!o) return bad(GONE, 404);
    if (o.r.ok) ctx.waitUntil(vil(code).link(o.me)); return send(o.r);
  }
  if (a === 'sync') {
    const r = await vil(code).sync(key, q); if (!r) return bad('ไม่รู้จักผู้เล่นนี้', 401);
    const me = { c: code, n: r.out.name, l: r.out.look }; for (const t of r.thank) ctx.waitUntil(vil(t.c).note(me, { k: 'got', g: t.g, a: t.a })); return send(r.out);
  }
  if (a === 'drop') { if (!S.CODE.test(q.code || '')) return bad('คำสั่งไม่ถูกต้อง'); return await vil(code).drop(key, q.code) ? send({ ok: true }) : bad('ไม่รู้จักผู้เล่นนี้', 401); }
  if (a === 'forget') return await vil(code).forget(key) ? send({ ok: true }) : bad('ไม่รู้จักผู้เล่นนี้', 401);
  return bad('ไม่มีคำสั่งนี้', 404);
}
/* ไฟล์เกม */
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
function file(req, path) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('ใช้ไม่ได้', { status: 405, headers: SAFE });
  const body = b => req.method === 'HEAD' ? null : b;
  if (path === '/' || path === '/index.html') return new Response(body(html), { headers: { ...SAFE, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-security-policy': CSP } });
  const q = /^\/r\/([0-9a-f]{12})\/(.+)$/.exec(path), f = q && Object.hasOwn(list, q[2]) && list[q[2]]; if (!f) return new Response('ไม่พบหน้านี้', { status: 404, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
  return new Response(body(new Uint8Array(PACK, f[0], f[1])), { headers: { ...SAFE, 'content-type': f[2], 'cache-control': q[1] === rev ? 'public, max-age=31536000, immutable' : 'no-store' } });   // หน้าที่เปิดค้างจากรุ่นเก่ายังโหลดภาพได้
}
export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname; if (!path.startsWith('/api/')) return file(req, path);
    try { return await api(req, env, ctx); } catch (e) { console.error(e && e.stack || e); return bad('เซิร์ฟเวอร์ขัดข้อง ลองใหม่อีกครั้ง', 500); }
  },
};
