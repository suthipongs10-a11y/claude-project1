/* ลุ่มน้ำบนเซิร์ฟเวอร์: ก้อนชื่อ 'basin:<รหัส>' เก็บของร่วมหนึ่งแห่ง และก้อน 'basins' เป็นสมุดรายชื่อลุ่มน้ำที่ยังรับคน
   ตรรกะทั้งหมดอยู่ใน ../world/basin/commons.js  ก้อนพวกนี้ไม่ตั้ง alarm เลย ของเก่าเก็บกวาดตอนมีคนเรียก
   สมาชิกยืนยันตัวกับก้อนหมู่บ้านครั้งเดียว (seat) แล้วได้ตั๋ว k  หลังจากนั้นส่งตรงมาที่ก้อนลุ่มน้ำโดยไม่ผ่านก้อนหมู่บ้าน */
import { DurableObject } from 'cloudflare:workers';
import C from '../world/basin/commons.js';
import Z from '../world/basin/rules.js';
import S from '../js/social.js';

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const hash = async k => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('river-tribe:' + k)));
export const newKey = () => hex(crypto.getRandomValues(new Uint8Array(24)));
export const pick = (n, abc) => { let o = ''; while (o.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) { const k = b & 31; if (k < abc.length && o.length < n) o += abc[k]; } return o; };
export const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';                      // ไม่มีตัวที่อ่านสับสน (i l o 0 1)
const isId = v => typeof v === 'string' && Z.ID.test(v), isKey = v => typeof v === 'string' && S.KEYS.test(v), FULL = 'ลุ่มน้ำนี้เต็มแล้ว', KEEP = 400, OLD = 30;

export class Shared extends DurableObject {
  pool(id) { return this.env.VILLAGE.get(this.env.VILLAGE.idFromName('basin:' + id)); }
  async load() { if (!this.b) { const q = await this.ctx.storage.get('b'); if (!this.b && q) this.b = { ...q, own: C.unzip(q.own), mark: new Uint16Array(q.mark) }; } return this.b || null; }
  save() { const b = this.b; return this.ctx.storage.put('b', { ...b, own: C.zip(b.own) }); }
  /** บอกสมุดรายชื่อว่ายังรับคนได้กี่หลัง (เฉพาะแห่งที่เปิดรับคนทั่วไป) */
  tell() { const b = this.b, now = Date.now(); b.reg = S.today(now); this.ctx.waitUntil(this.env.VILLAGE.get(this.env.VILLAGE.idFromName('basins')).rSet(b.id, C.isOpen(b) ? C.freeSeats(b, now) : 0)); }
  /** who = { code, name, look, nb, bad }  nb คือคนที่ตรวจแล้วว่าเป็นเพื่อนบ้านกันทั้งสองฝ่าย  how = { make, open } */
  async bJoin(id, who, how) {
    const k = newKey(), h = await hash(k), now = Date.now(); let b = await this.load(); if (!b) { if (!how.make) return { ok: false, none: 1, why: 'ไม่พบลุ่มน้ำนี้แล้ว' }; b = this.b = C.fresh(id, now); }
    const old = C.find(b, who.code); if (!old && b.mem.length && !C.isOpen(b) && !b.mem.some(q => who.nb.includes(q.code))) return { ok: false, why: 'ลุ่มน้ำนี้รับเฉพาะเพื่อนของคนที่อยู่ก่อน' };
    const r = C.join(b, { ...who, open: old ? b.mem.length === 1 && how.open !== undefined ? how.open : old.open : b.mem.length ? C.isOpen(b) : how.open }, now); if (!r.ok) return { ok: false, why: r.why };
    for (const q of b.mem) if (who.nb.includes(q.code) && !q.nb.includes(who.code)) q.nb.push(who.code);
    const me = C.byM(b, r.m); me.k = h; this.tell(); await this.save(); return { ...C.view(b, me, now, -1), k };
  }
  /** ตั๋วใบใหม่ของหน้าที่ถือสิทธิ์อยู่ตอนนี้ ใบเก่าของเครื่องอื่นใช้ไม่ได้ทันที */
  async bEnter(who) { const k = newKey(), h = await hash(k), b = await this.load(), me = b && C.find(b, who.code); if (!me) return { ok: false, gone: 1 }; Object.assign(me, { k: h, name: who.name, look: who.look, nb: who.nb, bad: who.bad }); await this.save(); return { ok: true, id: b.id, k }; }
  async mine(code, k) { const h = await hash(k), b = await this.load(), me = b && C.find(b, code); return !me ? { ok: false, gone: 1 } : !me.k || me.k !== h ? { ok: false, stale: 1 } : { ok: true, b, me }; }
  async bSync(code, k, q) { const o = await this.mine(code, k); if (!o.ok) return o; const now = Date.now(), { r, dirty } = C.sync(o.b, o.me, q, now), day = o.b.reg !== S.today(now); if (day) this.tell(); if (dirty || day) await this.save(); return r; }
  async bAsk(code, k, m) { const o = await this.mine(code, k); if (!o.ok) return o; const r = C.ask(o.b, o.me, m); if (!r) return { ok: false, why: 'ส่งคำขอไม่ได้' }; await this.save(); const face = q => ({ c: q.code, n: q.name, l: q.look }); return r.with ? { ok: true, a: face(o.me), b: face(r.with) } : { ok: true, wait: 1 }; }
  /** รายชื่อเพื่อนบ้านของฝ่ายหนึ่งเต็ม: ยกเลิกการเป็นเพื่อนที่เพิ่งจับคู่ */
  async bPart(a, c) { const b = await this.load(); if (!b) return; for (const [p, q] of [[a, c], [c, a]]) { const o = C.find(b, p); if (o) o.nb = o.nb.filter(x => x !== q); } await this.save(); }
  async bBlock(code, k, m) { const o = await this.mine(code, k); if (!o.ok) return o; const q = C.block(o.b, o.me, m); if (!q) return { ok: false, why: 'ไม่พบหมู่บ้านนี้แล้ว' }; await this.save(); return { ok: true, c: q.code }; }
  /** หมู่บ้านเปลี่ยนรายชื่อเพื่อนหรือคนที่บล็อก  cut = ให้ทุกเครื่องขอตั๋วใหม่ */
  async bFace(who, cut) { const b = await this.load(), me = b && C.find(b, who.code); if (!me) return; Object.assign(me, { name: who.name, look: who.look, nb: who.nb, bad: who.bad }); if (cut) me.k = ''; await this.save(); }
  /** คืนส่วนที่คนนี้เคยให้งานร่วม  null = ไม่ได้อยู่ที่นี่ */
  async bErase(code) { const b = await this.load(), me = b && C.find(b, code); if (!me) return null; const by = C.shares(b, me.m); if (C.erase(b, me.m)) { this.tell(); await this.save(); return by; } this.b = null; await this.ctx.storage.deleteAll(); await this.env.VILLAGE.get(this.env.VILLAGE.idFromName('basins')).rSet(b.id, 0); return by; }
  /** การ์ดสั้น ๆ ก่อนเข้า: เห็นเฉพาะชื่อเพื่อนของตัวเอง */
  async bLook(who) { const b = await this.load(), now = Date.now(); if (!b || !b.mem.length) return null; if (C.find(b, who.code)) return { id: b.id, in: 1 }; const L = b.mem.filter(q => who.nb.includes(q.code)); return !L.length || C.freeSeats(b, now) < 1 || b.mem.some(q => C.shut(who, q)) ? null : { id: b.id, n: b.mem.length, who: L.map(q => q.name).slice(0, 3) }; }
  /* สมุดรายชื่อ: { รหัสลุ่มน้ำ: [ที่ว่าง, วันที่ล่าสุดที่มีคนเล่น] } */
  async rSet(id, free) { const L = await this.ctx.storage.get('L') || {}, d = S.today(Date.now()), was = L[id]; if (free > 0 ? was && was[0] === free && was[1] === d : !was) return; if (free > 0) L[id] = [free, d]; else delete L[id]; const E = Object.entries(L).filter(([, q]) => d - q[1] < OLD).sort((p, q) => q[1][1] - p[1][1]).slice(0, KEEP); await this.ctx.storage.put('L', Object.fromEntries(E)); }
  /** แห่งที่มีคนเล่นล่าสุดและใกล้เต็มก่อน คนใหม่จึงเจอเพื่อนบ้านจริง */
  async rPick() { const L = await this.ctx.storage.get('L') || {}; return Object.entries(L).sort(([, p], [, q]) => q[1] - p[1] || p[0] - q[0]).slice(0, 5).map(e => e[0]); }
}

/** เส้นทาง /api/basin/<b>  t = { env, ctx, q, b, code, key, ip, size, vil, send, bad } */
export async function route(t) {
  const { env, ctx, q, b, code, key, ip, vil, send, bad } = t, pool = i => vil('basin:' + i), many = () => bad('เร็วเกินไป รอสักครู่แล้วลองใหม่', 429), say = r => send(r, r.ok ? 200 : r.gone ? 410 : r.stale || r.moved ? 409 : 400);
  if (t.size > 12000) return bad('ข้อมูลใหญ่เกินไป', 413); if (!(await (b === 'join' ? env.RL_NEW : env.RL_SYNC).limit({ key: b === 'join' ? ip : ip + ' ' + code })).success) return many();
  if (['sync', 'ask', 'block'].includes(b)) {
    if (!isId(q.id) || !isKey(q.k)) return bad('คำสั่งไม่ถูกต้อง'); const at = pool(q.id); if (b === 'sync') return say(await at.bSync(code, q.k, q)); if (!Number.isInteger(q.m)) return bad('คำสั่งไม่ถูกต้อง');
    if (b === 'block') { const r = await at.bBlock(code, q.k, q.m); if (!r.ok) return say(r); return await vil(code).drop(key, r.c) ? send({ ok: true }) : bad('ไม่รู้จักผู้เล่นนี้', 401); }
    const r = await at.bAsk(code, q.k, q.m); if (!r.ok || r.wait) return say(r); const mine = await vil(r.a.c).pair(r.b), yours = mine && await vil(r.b.c).pair(r.a); if (mine && yours) return send({ ok: true });
    if (mine === 2) await vil(r.a.c).pair(r.b, true); await at.bPart(r.a.c, r.b.c); return bad(mine ? 'รายชื่อเพื่อนบ้านของอีกฝ่ายเต็มแล้ว' : 'รายชื่อเพื่อนบ้านของคุณเต็มแล้ว เอาออกบ้างก่อน');
  }
  if (!['look', 'join', 'enter', 'leave'].includes(b)) return bad('ไม่มีคำสั่งนี้', 404);
  const w = await vil(code).seat(key, q.dev); if (!w) return bad('ไม่รู้จักผู้เล่นนี้', 401); if (w.moved) return say({ ok: false, moved: true, why: 'หมู่บ้านนี้เปิดเล่นอยู่ที่อื่น' });
  /* จองที่ทีละคำสั่ง: ก้อนหมู่บ้านต้องยังจำที่เดิมที่คำสั่งนี้เห็น คำสั่งซ้อนกันจึงไม่ทำให้อยู่สองลุ่มน้ำ */
  let cur = w.b; const sit = async i => { const o = await vil(code).sit(i, cur); if (o) cur = i; return o; }, twice = () => bad('มีคำสั่งก่อนหน้านี้ทำอยู่ ลองใหม่อีกครั้ง');
  /** ได้ที่แล้ว ตรวจอีกครั้งว่าหมู่บ้านยังอยู่และยังจำที่นี่ (ลบข้อมูลระหว่างนั้นได้) */
  const seated = async (i, r) => { if (!r.ok || await vil(code).sat(i)) return say(r); await pool(i).bErase(code); return twice(); };
  if (b === 'leave') { let by = null; if (w.b) { by = await pool(w.b).bErase(code); await sit(''); } return send({ ok: true, ...(by ? { by } : {}) }); }
  if (b === 'enter') { if (!w.b || w.b !== q.id) return say({ ok: false, gone: 1 }); const r = await pool(w.b).bEnter(w.who); if (r.gone) await sit(''); return say(r); }
  const o = w.b ? await pool(w.b).bLook(w.who) : null; if (b === 'look' && o && o.in) return send({ ok: true, in: w.b, list: [] }); if (q.id !== undefined && !isId(q.id)) return bad('คำสั่งไม่ถูกต้อง');
  // เพื่อนบ้านที่จดกันไว้ทั้งสองฝ่ายเท่านั้น  null = อีกฝ่ายไม่ได้จดเราไว้
  const pals = (await Promise.all(w.who.nb.map(async c => [c, await vil(c).pal(code)]))).filter(o => o[1] !== null), who = { ...w.who, nb: pals.map(o => o[0]) }, n = {}; for (const [, i] of pals) if (i) n[i] = (n[i] || 0) + 1;
  if (b === 'join' && w.b) {
    if (o && o.in && (q.id === undefined || q.id === w.b)) return seated(w.b, await pool(w.b).bJoin(w.b, who, q.open === undefined || q.id !== undefined ? {} : { open: q.open ? 1 : 0 }));      // คำตอบครั้งก่อนหายกลางทาง: ที่เดิมยังอยู่
    const was = w.b; if (!await sit('')) return twice(); await pool(was).bErase(code);      // เลือกที่ใหม่ หรือที่เดิมไม่มีเราแล้ว: ล้างทั้งสองฝั่ง จะได้ไม่เหลือเงา
  }
  if (b === 'join' && q.id === undefined && q.open === undefined) return say({ ok: false, none: 1, why: 'ยังไม่ได้เลือกลุ่มน้ำ' });
  if (b === 'look') return send({ ok: true, list: (await Promise.all(Object.keys(n).sort((x, y) => n[y] - n[x]).slice(0, 3).map(i => pool(i).bLook(who)))).filter(Boolean) });
  const open = q.open ? 1 : 0; let L = []; if (q.id !== undefined) L = [q.id]; else if (open) L = await vil('basins').rPick();
  let r = null; for (const i of L) { if (!await sit(i)) return twice(); r = await pool(i).bJoin(i, who, {}); if (r.ok) return seated(i, r); if (r.none) ctx.waitUntil(vil('basins').rSet(i, 0)); }
  if (q.id !== undefined) { await sit(''); return bad(r && r.why || FULL); } const i = pick(10, ABC); if (!await sit(i)) return twice(); return seated(i, await pool(i).bJoin(i, who, { make: 1, open }));
}
