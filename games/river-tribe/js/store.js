/* ที่เก็บหมู่บ้านในเบราว์เซอร์นี้
   กล่องเดียว (KEY) เก็บตัวตนกับเซฟไว้ด้วยกัน จึงไม่มีทางที่เซฟของหมู่บ้านหนึ่งจะไปอยู่ใต้ชื่อของอีกหมู่บ้าน
   { id: ตัวตนออนไลน์หรือ null, up: เวลาในเกมของเซฟล่าสุดที่ขึ้นเซิร์ฟเวอร์แล้ว, s: เซฟ }
   มีหน้าเดียวที่เขียนได้ คือหน้าที่กดเล่นล่าสุด (LOCK) */
(function (root) {
'use strict';
const KEY = 'river-tribe-v2', KEY1 = 'river-tribe-v1', ID1 = 'river-tribe-id', PREV = 'river-tribe-prev', LOCK = 'river-tribe-tab', MAX = 5;
function make(ls, page) {
  const raw = k => { try { return ls.getItem(k); } catch (e) { return null; } }, get = k => { try { return JSON.parse(raw(k)); } catch (e) { return null; } };
  const set = (k, v) => { try { ls.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } };
  const okS = s => s && s.v === 1 && Array.isArray(s.b) && Array.isArray(s.p) ? s : null, okId = i => i && /^[a-z2-9]{12}$/.test(i.code) && i.key ? i : null;
  const box = q => ({ id: okId(q.id), up: Number.isFinite(q.up) ? q.up : null, s: q.s });
  const t = {
    page, KEY, LOCK,
    /** กล่องล่าสุด หรือของรุ่นก่อนที่เก็บแยกสองช่อง (up = null คือไม่รู้ว่าขึ้นเซิร์ฟเวอร์ถึงไหน) */
    read() { const q = get(KEY); if (q && okS(q.s)) return box(q); const s = okS(get(KEY1)), id = okId(get(ID1)); return s || id ? { id, up: null, s } : null; },
    write: q => set(KEY, q),
    take: () => set(LOCK, page),
    own: () => { const v = raw(LOCK); return !v || v === page; },
    /** หมู่บ้านอื่นที่เคยเล่นในเบราว์เซอร์นี้ เก่าสุดอยู่หน้า */
    prev() { const q = get(PREV), L = Array.isArray(q) ? q : q && q.save ? [{ k: 'old', id: q.id, s: q.save }] : []; return L.filter(e => e && okS(e.s)).map(e => ({ k: String(e.k), ...box(e) })); },
    /** เก็บเพิ่ม: หมู่บ้านออนไลน์เดิมถูกแทนด้วยอันใหม่กว่า เกิน 5 หลังจึงตัดอันเก่าสุด (ยกเว้น not) */
    stash(q, not) { const L = t.prev().filter(e => !(e.id && q.id && e.id.code === q.id.code)); L.push({ k: Math.random().toString(36).slice(2, 10), ...q }); while (L.length > MAX + (not ? 1 : 0)) L.splice(L[0].k === not ? 1 : 0, 1); return set(PREV, L); },
    unstash: k => set(PREV, t.prev().filter(e => e.k !== k)),
    /** หลังที่จะถูกตัดถ้าเก็บเพิ่มอีกหนึ่ง */
    full: q => { const L = t.prev().filter(e => !(e.id && q.id && e.id.code === q.id.code)); return L.length >= MAX ? L[0] : null; },
    forget() { try { ls.removeItem(ID1); } catch (e) {} },
  };
  return t;
}
if (typeof module !== 'undefined') module.exports = make; else root.Store = make;
})(typeof window !== 'undefined' ? window : this);
