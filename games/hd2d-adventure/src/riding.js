// Riding: which companions carry a rider, what each of them can do that no other can, and the skill of riding itself, which has nothing to
// do with the class. Rules only; how it looks and moves is in mount.js.
//
// A traveller's  ride: 0 = never learned, else 1 + the metres ridden so far   mount: index in pets of the one that is saddled, -1 = none
import { powerOf, mood, POWER, FINAL, GREAT } from './pets.js';
import { greatMight } from './powers.js';

/** rank = the riding skill it takes. v = how fast against running on foot, jump = how high against one's own jump: that is all it gives to anybody.
 *  What makes it special has to be taught: its power (powers.js), and act = its great move under the key for dodging: move and dmg are for
 *  mount.js (dmg = share of the rider's attack at the fourth rank), cd = seconds. Until then that key only makes it hurry */
export const RIDES = {
  boar: { rank: 1, v: 1.32, jump: 1, act: { move: 'ram', cd: 6, dmg: 2.2, say: 'พุ่งชนศัตรูทุกตัวที่ขวางหน้า' } },
  steed: { rank: 2, v: 1.72, jump: 1.05, act: { move: 'surge', cd: 7, dmg: 1.6, say: 'เร่งฝีเท้าเต็มที่สองวินาที ศัตรูที่โดนลมพัดกระเด็น' } },
  elephant: { rank: 2, v: 1.22, jump: 0.8, act: { move: 'stomp', cd: 9, dmg: 3.4, say: 'กระทืบพื้นเป็นวงกว้าง ศัตรูมึนไปชั่วครู่' } },
  wolf: { rank: 3, v: 1.55, jump: 1.05, act: { move: 'howl', cd: 24, dmg: 0, say: 'หอนก้อง เราตีแรงขึ้น 15% ลงจากหลังแล้วก็ยังได้ผล' } },
  dragon: { rank: 4, v: 1.5, jump: 1.15, act: { move: 'breath', cd: 8, dmg: 4.2, say: 'พ่นไฟเป็นแนวกว้างด้านหน้า' } },
  mare: { rank: 5, v: 1.8, jump: 1.1, act: { move: 'phase', cd: 6, dmg: 3.0, say: 'หายตัวพุ่งทะลุศัตรู ทำดาเมจทุกตัวที่ผ่าน' } },
};
/** what the key does with one that has not learned its great move */
export const SPURT = { name: 'เร่งฝีเท้า', move: 'spurt', cd: 3, dmg: 0, say: 'เร่งฝีเท้าชั่วครู่' };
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
/** what riding it comes to for this traveller: the skill, its grade, its stars and its nature all count a little, and what it has been taught counts
 *  most. nat = what its nature adds (pets.js). water, fly = seconds, sink = how fast it glides down, dig = metres from one find to the next */
export function rideStats(t, p, nat = 0) {
  const R = RIDES[p.k], r = rideRank(t), g = p.g || 0, s = p.star || 0, w = powerOf(p) || {}, n = p.sk[FINAL] || 0, a = n ? R.act : SPURT;
  return { power: powerOf(p) ? p.sk[POWER] : 0, v: R.v * (1 + 0.025 * (r - 1) + 0.015 * g + 0.01 * s + nat), jump: w.jump || R.jump, def: w.def || 0, firm: !!w.firm, quick: !!w.quick, soft: !!(w.jump || w.fly), veil: w.veil || 1, dig: w.dig || 0, rich: w.rich || 1, water: w.water || 0, fly: w.fly ? w.fly * (1 + 0.1 * (r - R.rank) + 0.05 * g) : 0, sink: w.sink || 0,
    great: n, act: n ? { ...a, name: GREAT[p.k].name } : a, cd: a.cd * (1 - 0.05 * (r - 1)) * (n && !mood(p) ? 2 : 1), dmg: a.dmg * greatMight(n) * (1 + 0.08 * g + 0.05 * s) * (1 + (p.lv - 1) / 60) }; }
/** out of a save: t is the clean traveller (with its pets), q what was stored */
export function keepRide(t, q) { const n = Number(q.ride); t.ride = n > 0 ? Math.min(FAR, Math.floor(n * 10) / 10) : 0; const m = Math.floor(Number(q.mount ?? -1)); t.mount = t.pets[m] && rides(t.pets[m].k) ? m : t.pets.findIndex(p => rides(p.k)); }
