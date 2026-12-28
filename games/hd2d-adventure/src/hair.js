// The hair somebody has chosen for himself when he began: eight styles for each sex, twelve colours. It stays the same through all classes, up to the Gods.
// Travellers from before there was a choice have none, and keep the hair of their class. The sheets are baked by tools/bake_wear.cpp, all in the colours of the
// first hue; the others are laid on by look.js.
export const HAIRS = {
  m: ['รองทรง', 'แสกข้าง', 'ตั้งแหลม', 'รวบหางยาว', 'ประบ่า', 'โมฮอว์ก', 'ปิดตา', 'มวยซามูไร'],
  f: ['หางม้า', 'บ๊อบหน้าม้า', 'แกละสองข้าง', 'ยาวตรง', 'ซาลาเปา', 'เปียข้าง', 'ลอนยาว', 'ซอยสั้น'] };
/** darkest first, as on the sheets */
export const HUES = [
  ['น้ำตาลทอง', [0x4a2a26, 0x7a4632, 0xa96a3e, 0xd39a58, 0xf6cf8c]], ['ดำ', [0x17161f, 0x2a2935, 0x42424f, 0x666878, 0x9ea4b4]], ['น้ำตาลเข้ม', [0x2c1a1a, 0x4a2c26, 0x6b4232, 0x916148, 0xc2946e]], ['ทอง', [0x7c5222, 0xb98330, 0xe7b84c, 0xfadd80, 0xfff6c6]],
  ['ส้ม', [0x6e2614, 0xad451a, 0xe47428, 0xfba650, 0xffdc9e]], ['แดง', [0x4c0f1c, 0x861a26, 0xc22f33, 0xe8605a, 0xffaa98]], ['ชมพู', [0x7a2c58, 0xb84c82, 0xe880ac, 0xfcb2cc, 0xffe2ec]], ['ม่วง', [0x352058, 0x5a3a92, 0x8660c4, 0xb494e6, 0xe2d0fc]],
  ['น้ำเงิน', [0x142050, 0x23408a, 0x3d6cc4, 0x70a0e8, 0xb8d8fc]], ['ฟ้า', [0x1c5470, 0x2e86a8, 0x54b8d4, 0x92dcec, 0xd6f6fc]], ['เขียวมินต์', [0x1c5448, 0x2e8468, 0x56b48c, 0x92dab0, 0xd8f8dc]], ['เงิน', [0x5c6078, 0x8e94ac, 0xbcc4d6, 0xe0e6f0, 0xffffff]]];
export const STYLES = 8, WAS = HUES[0][1];
const int = (v, n) => Number.isInteger(v) && v >= 1 && v <= n ? v : 0;
/** what may be believed of a style and a colour, whoever says so: { hair, hue }, or nothing at all */
export const hairOf = q => { const hair = int(q?.hair, STYLES); return hair ? { hair, hue: int(q.hue, HUES.length) || 1 } : {}; };
/** the name of the sheet of a style, as it is under the open sky, and pressed flat by a hat */
export const hairSheet = (sex, n, flat) => `${flat ? 'flat' : 'hair'}${n > 1 ? '_' + n : ''}_${sex}`;
export const css = v => '#' + v.toString(16).padStart(6, '0');
