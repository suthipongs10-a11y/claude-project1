// Riding: which companions carry a rider, what each of them can do that no other can, and the skill of riding itself, which has nothing to
// do with the class. Rules only; how it looks and moves is in mount.js.
//
// A traveller's  ride: 0 = never learned, else 1 + the metres ridden so far   mount: index in pets of the one that is saddled, -1 = none

/** rank = the riding skill it takes. v = how fast against running on foot, jump = how high against one's own jump.
 *  gift = what it does by itself while it is ridden, act = its own skill (the key for dodging): move and dmg are for mount.js (dmg = share of the
 *  rider's attack), cd = seconds.
 *  dig: finds things on the way  water: walks on water  def: share of the damage that never arrives, firm: a blow does not throw the rider
 *  quick: what falls from a foe comes at once  jump, soft: no harm from a fall  fly: seconds of flight  veil: how near one must come to be noticed (1 = as ever) */
export const RIDES = {
  boar: { rank: 1, v: 1.32, jump: 1, dig: true, gift: ['จมูกนักขุด', 'วิ่งไปสักพักจะขุดเจอผลไม้ สมุนไพร หรือแร่ข้างทาง'], act: { name: 'ขวิดทะลวง', move: 'ram', cd: 6, dmg: 2.2, say: 'พุ่งชนศัตรูทุกตัวที่ขวางหน้า' } },
  steed: { rank: 2, v: 1.72, jump: 1.05, water: true, gift: ['กีบเหนือน้ำ', 'วิ่งบนผิวน้ำได้ ข้ามแม่น้ำกับทะเลสาบได้เลย'], act: { name: 'ควบสายลม', move: 'surge', cd: 7, dmg: 1.6, say: 'เร่งฝีเท้าเต็มที่สองวินาที ศัตรูที่โดนลมพัดกระเด็น' } },
  elephant: { rank: 2, v: 1.22, jump: 0.8, def: 0.35, firm: true, quick: true, gift: ['กำแพงเดินได้', 'รับดาเมจน้อยลง 35% โดนตีก็ไม่ตกหลัง และใช้งวงเก็บของตกให้ทันที'], act: { name: 'กระทืบธรณี', move: 'stomp', cd: 9, dmg: 3.4, say: 'กระทืบพื้นเป็นวงกว้าง ศัตรูมึนไปชั่วครู่' } },
  wolf: { rank: 3, v: 1.55, jump: 1.38, soft: true, gift: ['อุ้งเท้าหิมะ', 'กระโดดสูงขึ้น 38% ตกจากที่สูงก็ไม่เจ็บ'], act: { name: 'หอนปลุกใจ', move: 'howl', cd: 24, dmg: 0, say: 'หอนก้อง ผู้ขี่ตีแรงขึ้น 15% นาน 15 วินาที ลงจากหลังแล้วก็ยังได้ผล' } },
  dragon: { rank: 4, v: 1.5, jump: 1.15, soft: true, fly: 6, gift: ['ปีกเพลิง', 'กดกระโดดค้างกลางอากาศเพื่อบิน ข้ามหน้าผาและแม่น้ำได้'], act: { name: 'ลมหายใจเพลิง', move: 'breath', cd: 8, dmg: 4.2, say: 'พ่นไฟเป็นแนวกว้างด้านหน้า' } },
  mare: { rank: 5, v: 1.8, jump: 1.1, veil: 0.35, gift: ['ย่างเท้าเงา', 'มอนสเตอร์แทบไม่สังเกตเห็น จนกว่าจะเข้าไปใกล้มาก'], act: { name: 'ผ่านเงา', move: 'phase', cd: 6, dmg: 3.0, say: 'หายตัวพุ่งทะลุศัตรู ทำดาเมจทุกตัวที่ผ่าน' } },
};
export const RIDE = Object.keys(RIDES), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), rides = k => typeof k === 'string' && own(RIDES, k);
/** metres ridden for the ranks 1 to 5: about two, seven, seventeen and thirty minutes in the saddle */
export const WAY = [0, 1200, 4200, 10000, 18000], RANKS = WAY.length, FAR = 999999;
export const metres = t => Math.max(0, t.ride - 1);
export const rideRank = t => { if (!(t.ride > 0)) return 0; let r = 1; while (r < RANKS && metres(t) >= WAY[r]) r++; return r; };
/** learned from the keeper; false = known already */
export const learnRide = t => t.ride ? false : !!(t.ride = 1);
/** so many metres in the saddle: the new rank if there is one, else 0 */
export function rode(t, m) { if (!t.ride || !(m > 0)) return 0; const a = rideRank(t); t.ride = Math.min(FAR, t.ride + m); const b = rideRank(t); return b > a ? b : 0; }
/** why this companion cannot be ridden now, in words; '' = it can */
export const whyRide = (t, p) => !p ? 'ยังไม่มีสัตว์ขี่ ฟักไข่หมูป่า ม้านิลมังกร หรือช้างศึกมาก่อน' : !rides(p.k) ? 'ตัวนี้ขี่ไม่ได้' : !t.ride ? 'ยังขี่ไม่เป็น เรียนได้จากลุงชื่นในเมืองธารศิลา' : rideRank(t) < RIDES[p.k].rank ? `ต้องมีสกิลขี่ระดับ ${RIDES[p.k].rank} (ตอนนี้ระดับ ${rideRank(t)})` : '';
/** the companion that is saddled, or null */
export const steedOf = t => { const p = t.pets[t.mount]; return p && rides(p.k) ? p : null; };
/** saddles one, or none (-1) */
export function saddle(t, i) { if (i !== -1 && !(t.pets[i] && rides(t.pets[i].k))) return false; t.mount = i; return true; }
/** what riding it comes to for this traveller: the skill, its grade, its stars and its nature all count a little. nat = what its nature adds (pets.js) */
export function rideStats(t, p, nat = 0) { const R = RIDES[p.k], r = rideRank(t), g = p.g || 0, s = p.star || 0, a = R.act; return { v: R.v * (1 + 0.025 * (r - 1) + 0.015 * g + 0.01 * s + nat), jump: R.jump, def: R.def || 0, fly: R.fly ? R.fly * (1 + 0.1 * (r - R.rank) + 0.05 * g) : 0, cd: a.cd * (1 - 0.05 * (r - 1)), dmg: a.dmg * (1 + 0.08 * g + 0.05 * s) * (1 + (p.lv - 1) / 60) }; }
/** out of a save: t is the clean traveller (with its pets), q what was stored */
export function keepRide(t, q) { const n = Number(q.ride); t.ride = n > 0 ? Math.min(FAR, Math.floor(n * 10) / 10) : 0; const m = Math.floor(Number(q.mount ?? -1)); t.mount = t.pets[m] && rides(t.pets[m].k) ? m : t.pets.findIndex(p => rides(p.k)); }
