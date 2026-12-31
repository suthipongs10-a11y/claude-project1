// Who lives in the temple of the golden scales (far_sanctum.js): the angel who weighs souls, his little helpers with the lanterns, and the errand that leads to him.
// Imports nothing, like the packs: a server can read it.

/** { kind: [level, name, drops (bestiary.js), boss] } */
export const SANCTUM = {
  acolyte: [110, 'ทูตน้อยถือโคมแสง', [['%5', 0.015, 40], ['honey', 0.35], ['shard', 0.4], ['ore', 0.45], ['core', 0.16], ['*7', 0.006], ['lamp', 0.05]]],
  arbiter: [112, 'เทวทูตตราชั่งทอง', [['%5', 0.5, 2], ['&5', 0.22], ['@7', 0.7, 2], ['veil', 0.5, 2], ['*7', 0.42], ['honey', 1, 0, 8], ['shard', 1, 0, 10], ['ore', 1, 0, 16], ['core', 1, 0, 11], ['sunlamp', 0.26], ['garudawing', 0.05]], 1],
};

/** how they fight. The arbiter's great moves are all about WHERE one stands: on the light side of the scales, near him or far from him, between the arms of the cross. Everything is on the ground before it happens */
export const foes = k => {
  const { R, TAU, foe, holy, gold, dir, ahead, lead, around, blow, volley, blink, heightAt } = k, low = (m, q) => m.hp < m.max * q;
  /** the same chance on every page that sees him: out of what is sent of the move (far_pantheon.js), so that those who fight together see the same side sink */
  const luck = (m, g) => { let s = ((m.row?.i || 0) * 73856093 ^ Math.round((g?.P.x || 0) * 100) * 19349663 ^ Math.round((g?.P.z || 0) * 100) * 83492791) >>> 0; return () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const roll = (m, g) => { m.dice = m.row && g ? luck(m, g) : R; m.arena.sound.charge(0.6); };
  /** how far the floor of his court reaches, whose two halves are the pans of the scales */
  const COURT = 15.5, SPOTS = []; for (const [x, h] of [[3.3, 4], [7.7, 3], [12, 2]]) for (let i = -h; i <= h; i++) if (Math.hypot(x, i * 4.3) < COURT) SPOTS.push([x, i * 4.3]);
  /** many circles that are one blow: nobody is hit twice by it, and the thunder is made once */
  const field = (m, L, t, au, force = 1.2) => { const once = new Set(), A = m.arena, V = A.vfx; L.forEach(([x, z, r], i) => m.tell(x, z, r, t, p => { V.ring(p.x, p.y, p.z, p.r, au, 0.35, 0.7); V.crack(p.x, p.y, p.z, p.r, au, 0.7, 0.7); if (i % 2 === 0) V.beam(p.x, p.y, p.z, 0.45, 2.4, au, 0.35); if (!i) { A.sound.boom(0.9); A.quakeAt(m, 0.6); } A.smash(m, p.x, p.y, p.z, p.r + 0.1, force, 1.8, once); }, { keep: true })); };
  /** one pan sinks: s = -1 the half in the west, 1 the half in the east. The line in the middle belongs to the side that is safe */
  const tilt = (m, s, t) => field(m, SPOTS.map(([x, z]) => [m.hx + s * x, m.hz + z, 3.05]), t, s < 0 ? gold : holy);
  /** the bell: either close to him or far from him is safe */
  const toll = (m, x, z, near, t) => { const L = near ? [[x, z, 3.2]] : []; for (const [d, n, r] of near ? [[4.3, 6, 2.5]] : [[8.3, 11, 2.5], [12.4, 16, 2.6]]) for (let i = 0; i < n; i++) L.push([...around(x, z, d, i / n * TAU), r]); field(m, L, t, gold, 1.1); };
  /** a lane of light in the direction h, drawn beforehand; and the light itself */
  const mark = (m, h, len, half, t) => { const was = m.h; m.h = h; m.lane(len, half, t).still = true; m.h = was; };
  const beam = (m, h, len, half, au, once) => { const V = m.arena.vfx, s = Math.sin(h), c = Math.cos(h), y = m.y + 0.75, l = len / 2; for (const w of [half * 0.5, half * 0.22]) V.dart(m.x + s * l, y, m.z + c * l, [s, 0, c], au, w, l, 0.5); for (let d = half; d <= len; d += half * 1.3) { const x = m.x + s * d, z = m.z + c * d; if (d % 4 < half * 1.3) V.crack(x, heightAt(x, z), z, half, au, 0.6, 0.7); m.arena.smash(m, x, m.y, z, half, 1, 1.7, once); } };
  const cross = (m, a0, n, t) => { for (let i = 0; i < n; i++) mark(m, a0 + i / n * TAU, 15, 0.85, t); m.later(t, () => { const once = new Set(); m.arena.sound.boom(0.6); for (let i = 0; i < n; i++) beam(m, a0 + i / n * TAU, 15, 0.85, gold, once); }); };
  /** the hammer from one side to the other */
  const swing = (m, d, r, t, big) => { for (let i = 0; i < 5; i++) m.tell(...ahead(m, d, m.side * (1.4 - i * 0.7)), r, t + i * 0.05, p => { m.burst(p, i % 2 ? gold : foe, big && i === 2); i || m.arena.sound.slash(2, 0.8); }); };
  return {
    // ---- the helper: it hits with its staff, throws the light of its lantern, and comes down where somebody stands too long
    acolyte: { k: 40, w: 1.4, dmg: 2.35, size: 0.5, tall: 0.8, scale: 1.05, float: true, v: 2.8, keep: [1.2, 3], au: gold, skills: [
      { a: 'bash', at: 0.57, ...blow(1.35, 1.35, 0.5, null, { cd: 1.7, rec: 0.35, arc: -0.4 }) },
      { n: 'แสงโคมสามดวง', a: 'cast', p: 2, cd: 4.6, w: 0.65, ...volley(3, 0.34, { au: gold, v: 7, t: 1.6, look: 'orb', w: 0.36, home: 0.8 }, { r: [2, 10] }) },
      { n: 'โคมส่องบาป', a: 'cast', p: 2, r: [0, 9], cd: 8, w: 0.75, rec: 0.6, armor: true, hit: (m, g) => { if (!g) return; const [x, z] = lead(g, 0.3); m.tell(x, z, 1.9, 0.95, p => m.burst(p, gold, true), { keep: true }); for (let i = 0; i < 4; i++) { const q = around(x, z, 3.4, i / 4 * TAU + m.h); m.later(0.45, () => m.tell(...q, 1.2, 0.8, p => m.burst(p, holy), { keep: true })); } } }] },
    // ---- the judge himself
    arbiter: { k: 7000, w: 1.6, dmg: 2.55, soft: 0.4, size: 1.35, tall: 1.6, scale: 1.25, v: 3, stride: 2.4, float: true, au: gold, skills: [
      /* the last word: the pans sink in turn, faster and faster, and at the end the bell */
      { n: 'คำตัดสินสุดท้าย', a: 'scales', loop: 'scales', hp: [0.6, 0.25], r: [0, 40], w: 1.0, act: 8.6, rec: 1.0, armor: true, frame: (m, ph, u, f) => f('scales', ph === 0 ? u * 0.6 : ph === 1 ? 0.99 : 1 - u), go: roll, hit: m => { m.shell = true; const D = m.dice || R; let s = D() < 0.5 ? -1 : 1, at = 0.1; const x = m.x, z = m.z; m.arena.sound.roar(); m.arena.vfx.rune(x, m.y, z, 6, gold, 1.4);
        for (const t of [2.1, 1.9, 1.7]) { const q = s; m.later(at, () => tilt(m, q, t)); at += t + 0.25; if (D() < 0.75) s = -s; } const near = D() < 0.5; m.later(at, () => toll(m, x, z, near, 1.5)); }, end: m => { m.shell = false; m.daze(3, 'ตราชั่งหยุดนิ่ง!'); } },
      { a: 'slash', at: 0.55, r: [0, 4.2], cd: 1.7, w: 0.5, rec: 0.32, go: m => m.tell(...ahead(m, 2.5), 1.9, 0.5 / m.rate, p => m.burst(p, foe)) },
      { n: 'ค้อนกวาดบาป', a: 'slash', at: 0.55, p: 3, r: [0, 5.2], cd: 5.5, w: 0.85, rec: 0.6, armor: true, go: m => swing(m, 3.5, 1.8, 0.8 / m.rate, true) },
      { n: 'ตราชั่งเอียง', a: 'scales', p: 4, r: [0, 30], cd: 13, w: 0.8, act: 0.5, rec: 0.7, armor: true, frame: (m, ph, u, f) => f('scales', ph === 0 ? u * 0.6 : ph === 1 ? 0.6 + u * 0.39 : 0.99 - u * 0.9), go: roll, hit: m => { const D = m.dice || R, s = D() < 0.5 ? -1 : 1, t = low(m, 0.5) ? 1.8 : 2.1; tilt(m, s, t); if (low(m, 0.7)) m.later(t + 0.3, () => tilt(m, D() < 0.7 ? -s : s, t)); } },
      { n: 'ระฆังพิพากษา', a: 'smash', at: 0.57, p: 3, r: [0, 16], cd: 11, w: 0.8, rec: 0.7, armor: true, go: roll, hit: m => { const D = m.dice || R, near = D() < 0.5, x = m.x, z = m.z; m.arena.sound.boom(0.5); m.arena.vfx.ring(x, m.y + 0.1, z, 5, gold, 0.5, 0.8); toll(m, x, z, near, 1.35); m.later(1.6, () => toll(m, x, z, !near, 1.35)); } },
      { n: 'กางเขนแสง', a: 'cast', p: 2, r: [0, 15], cd: 9, w: 0.7, act: 0.4, rec: 0.7, armor: true, hit: (m, g) => { const a = g ? dir(m, g) : m.h, n = low(m, 0.4) ? 6 : 4; cross(m, a, n, 1.05); m.later(1.25, () => cross(m, a + Math.PI / n, n, 1.0)); } },
      { n: 'เสาแสงไล่รอยเท้า', a: 'cast', p: 2, r: [0, 22], cd: 7.5, w: 0.6, rec: 0.5, hit: m => { for (let i = 0; i < (low(m, 0.5) ? 9 : 6); i++) m.later(i * 0.25, () => { const T = m.toTarget(); if (T) m.tell(...(i % 3 ? around(T.P.x, T.P.z, 1.3 + R() * 2.6) : lead(T, 0.4)), i % 3 ? 1.35 : 1.7, 0.85, p => { m.arena.vfx.beam(p.x, p.y, p.z, 0.6, 5, gold, 0.4); m.burst(p, gold, i % 3 === 0); }, { keep: true }); }); } },
      { n: 'วงแหวนดวงวิญญาณ', a: 'roar', p: 2, r: [3, 18], cd: 9, w: 0.8, act: 1.1, rec: 0.5, armor: true, hit: m => { m.nk = 0; m.kt = 0; }, run: (m, dt) => { if ((m.kt -= dt) < 0 && m.nk < 3) { m.kt = 0.42; for (let i = 0; i < 14; i++) m.bolt((i + m.nk * 0.5) / 14 * TAU, { au: m.nk % 2 ? holy : gold, v: 7, t: 2.1, look: 'orb', w: 0.36 }); m.nk++; } } },
      { n: 'ก้าวผ่านแสง', a: 'cast', p: 4, cd: 7, ...blink('behind', { r: [5.5, 26], next: 2 }) }] },
  };
};

export const tale = k => ({ id: 'goldscales', name: 'ตราชั่งที่ไม่ยอมนิ่ง', who: 'แม่ชีผู้เฝ้าตราชั่ง', lv: 110, open: 'ตราชั่งทองของวิหารนี้เคยชั่งใจคนอย่างเที่ยงธรรม แต่ตั้งแต่สวรรค์ล่มลง เทวทูตผู้ถือมันก็ตัดสินทุกคนว่าผิดหมด ช่วยไปหยุดท่านที', close: 'ตราชั่งนิ่งแล้ว ฟังสิ เงียบจนได้ยินเสียงน้ำในสระ ใจของเจ้าหนักแน่นพอดีเลยนะ รับนี่ไปเถิด',
  wait: 'ค่อย ๆ ไปเถอะ ตราชั่งนั้นไม่หนีไปไหน แต่อย่ายืนข้างที่มันกำลังจมลงนะ', young: 'แสงในวิหารนี้แรงเกินไปสำหรับเจ้าตอนนี้ แกร่งกว่านี้อีกหน่อยแล้วค่อยกลับมาหาข้า', after: 'ข้าลองชั่งใจตัวเองดูแล้ว เบากว่าที่คิดเยอะเลย',
  steps: [{ ...k.slay('acolyte', 12, 'ทูตน้อยถือโคมแสงลอยอยู่ในลานสองข้างทางเดินขึ้นวิหาร'), land: 'sanctum' }, k.slay('arbiter', 1, 'เทวทูตตราชั่งทองอยู่กลางลานตราชั่งทางเหนือสุด เห็นวงแดงขึ้นครึ่งลานให้วิ่งไปอีกครึ่ง อาวุธธาตุเงาทำให้เจ็บกว่าปกติ'), k.talk('แม่ชีผู้เฝ้าตราชั่ง', 'sanctum', 'กลับไปบอกแม่ชีผู้เฝ้าตราชั่ง', 'แม่ชียืนอยู่ในค่ายทางใต้ของวิหาร')],
  gift: { xp: 1.2, gold: 90000, things: [['@7.2', 1], ['core', 20]] } });
