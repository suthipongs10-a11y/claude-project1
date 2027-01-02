// What makes hunting pay more for a while: a book for more EXP and a clover for more things that fall. Only the shop for diamonds has them (premium.js). Rules only.
//
// t.tonic = { exp: seconds left, drop: seconds left }. The clock runs only while somebody plays (acts.js); it stands still while he is away. Taking another one adds
// its time. Nothing here touches the soul crystals: they have one rate for everybody.

/** what it is worth while it works, for either kind */
export const BOOST = 0.5;
/** so much time can lie in store, for each kind */
export const HOLD = 24 * 3600;
export const TONICS = { tomea: ['exp', 1800], tomeb: ['exp', 3600], tomec: ['exp', 10800], clovera: ['drop', 1800], cloverb: ['drop', 3600], cloverc: ['drop', 10800] };
/** kind -> [what it gives, in short, its colour] */
export const FORCE = { exp: ['EXP', '#8ee3ff'], drop: ['ของดรอป', '#a6f08a'] };
/** how much more there is of it just now: 0 or BOOST */
export const lift = (t, k) => t?.tonic?.[k] > 0 ? BOOST : 0;
/** out of a save: only what there is, and never more than there may be */
export const keepTonic = q => { const o = {}; for (const k in FORCE) { const s = Math.min(HOLD, Number(q?.[k]) || 0); if (s > 0) o[k] = s; } return o; };
/** time goes by; true = one of them has come to its end */
export function ebb(t, dt) { let end = false; for (const k in t.tonic) if (!((t.tonic[k] -= dt) > 0)) { delete t.tonic[k]; end = true; } return end; }
/** how long, in words: 2 ชม. 15 น., 45 นาที, 38 วิ. short = the first part only where there is little room */
export const span = (s, short) => { s = Math.max(0, Math.ceil(s)); if (s < 60) return `${s} วิ`; const m = Math.ceil(s / 60), h = Math.floor(m / 60); return h < 1 ? `${m} นาที` : `${h} ชม.${m % 60 && !(short && h > 9) ? ` ${m % 60} น.` : ''}`; };
/** what it does, in one line */
export const tonicWords = id => { const [k, s] = TONICS[id]; return `ใช้แล้ว${k === 'exp' ? `ได้ EXP จากมอนสเตอร์เพิ่ม ${BOOST * 100}%` : `มอนสเตอร์ทำของตกบ่อยขึ้น ${BOOST * 100}% ยกเว้นผลึกวิญญาณ ปีก หน้ากาก ของที่ปาก และหมวกกับชุดของบอส`} นาน ${span(s)} เวลาเดินเฉพาะตอนอยู่ในเกม ใช้ซ้ำแล้วเวลาบวกเพิ่ม สะสมได้ ${HOLD / 3600} ชั่วโมง`; };
