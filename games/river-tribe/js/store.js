/* ที่เก็บหมู่บ้านในเบราว์เซอร์นี้
   กล่องเดียว (KEY) เก็บตัวตนกับเซฟไว้ด้วยกัน จึงไม่มีทางที่เซฟของหมู่บ้านหนึ่งจะไปอยู่ใต้ชื่อของอีกหมู่บ้าน
   { id: ตัวตนออนไลน์หรือ null, up: เวลาในเกมของเซฟล่าสุดที่ขึ้นเซิร์ฟเวอร์แล้ว, run: เล่นไปกี่มิลลิวินาทีหลังจากนั้น, s: เซฟ }
   มีหน้าเดียวที่เขียนได้ คือหน้าที่กดเล่นล่าสุด (LOCK) */
(function (root) {
'use strict';
const KEY = 'river-tribe-v2', KEY1 = 'river-tribe-v1', ID1 = 'river-tribe-id', PREV = 'river-tribe-prev', LOCK = 'river-tribe-tab', MOVED = 'river-tribe-v1-moved', MAX = 5;
function make(ls, page) {
  const raw = k => { try { return ls.getItem(k); } catch (e) { return null; } }, get = k => { try { return JSON.parse(raw(k)); } catch (e) { return null; } };
  const set = (k, v) => { try { ls.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } };
  const okS = s => s && s.v === 1 && Array.isArray(s.b) && Array.isArray(s.p) ? s : null, okId = i => i && /^[a-z2-9]{12}$/.test(i.code) && i.key ? i : null;
  const box = q => ({ id: okId(q.id), up: Number.isFinite(q.up) ? q.up : null, run: Number.isFinite(q.run) ? q.run : 0, s: q.s });
  const sig = s => [s.quest, s.collected, s.wins, s.b.length].join(), code = e => e && e.id ? e.id.code : '';          // sig เปลี่ยนเมื่อผู้เล่นทำอะไรเท่านั้น
  // ชุดซ้ำของหมู่บ้านเดียวกัน: หมู่บ้านออนไลน์เก็บหลังละหนึ่ง  ชุดที่ไม่ได้เลือก (alt) เก็บแยกอีกหลังละหนึ่ง
  const dup = (e, q) => !!e.alt === !!q.alt && code(e) === code(q) && !!(q.alt || q.id), full = L => L.filter(e => !e.alt);
  const t = {
    page, KEY, LOCK,
    /** กล่องล่าสุด หรือของรุ่นก่อนที่เก็บแยกสองช่อง (up = null คือไม่รู้ว่าขึ้นเซิร์ฟเวอร์ถึงไหน) */
    read() { const q = get(KEY); if (q && okS(q.s)) return box(q); const s = okS(get(KEY1)), id = okId(get(ID1)); return s || id ? { id, up: null, run: 0, s } : null; },
    write(q) { if (raw(KEY) === null) { const s = okS(get(KEY1)); set(MOVED, s ? sig(s) : '-'); } return set(KEY, q); },
    /** แท็บที่ยังเปิดเกมรุ่นก่อนค้างไว้เล่นต่อได้ แต่เขียนลงช่องเก่า: คืนชุดนั้นถ้ามีการเล่นเพิ่ม และคืนซ้ำทุกครั้งจนกว่าจะเรียก seen หลังผู้เล่นเลือกแล้ว
        ตอนนั้นยังไม่มีชื่อเล่นก็ใช้ชื่อของหลังที่เปิดอยู่ เว้นแต่หลังที่ไม่มีชื่อถูกเก็บแยกไว้แล้ว (แปลว่าหลังที่เปิดอยู่เป็นคนละหลัง) */
    rescue() {
      const s = okS(get(KEY1)); if (!s || raw(KEY) === null || raw(MOVED) === sig(s)) return null; if (raw(MOVED) === null) { t.seen(s); return null; }
      const now = t.read(); return { id: okId(get(ID1)) || (now && full(t.prev()).every(e => e.id) ? now.id : null), up: null, run: 0, s, alt: 1 };
    },
    seen: s => set(MOVED, sig(s)),
    take: () => set(LOCK, page),
    own: () => { const v = raw(LOCK); return !v || v === page; },
    /** หมู่บ้านอื่นที่เคยเล่นในเบราว์เซอร์นี้ เก่าสุดอยู่หน้า */
    prev() { const q = get(PREV), L = Array.isArray(q) ? q : q && q.save ? [{ k: 'old', id: q.id, s: q.save }] : []; return L.filter(e => e && okS(e.s)).map(e => ({ k: String(e.k), ...box(e), ...(e.alt ? { alt: 1 } : {}) })); },
    /** เก็บเพิ่ม: หมู่บ้านออนไลน์เดิมถูกแทนด้วยอันใหม่กว่า เกิน 5 หลังจึงตัดอันเก่าสุดหนึ่งหลัง  not = รายการที่กำลังจะสลับไปเปิด การสลับไม่ตัดหลังไหนทิ้ง  ชุดที่ไม่ได้เลือกไม่นับ */
    stash(q, not) { let L = t.prev().filter(e => e.k === not || !dup(e, q)); L.push({ ...q, k: Math.random().toString(36).slice(2, 10) }); if (!not && !q.alt && full(L).length > MAX) { const x = full(L)[0]; L = L.filter(e => e !== x); } return set(PREV, L); },
    unstash: k => set(PREV, t.prev().filter(e => e.k !== k)),
    /** หลังที่จะถูกตัดถ้าเก็บเพิ่มอีกหนึ่ง */
    full: q => { const L = full(t.prev().filter(e => !dup(e, q))); return L.length >= MAX ? L[0] : null; },
    forget() { try { ls.removeItem(ID1); } catch (e) {} },
  };
  return t;
}
if (typeof module !== 'undefined') module.exports = make; else root.Store = make;
})(typeof window !== 'undefined' ? window : this);
