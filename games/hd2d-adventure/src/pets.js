// Companions: which creatures can be won over, how likely a throw is to hold them, and how they grow. Rules only, like items.js.
//
// A traveller's  pets: [{ k: kind, name, lv, xp, star, g, tr, sk: [r, r, r], hat: key | null, charm: key | null }]   pet: index of the one that
// walks along, -1 = none   miss: { kind: throws in a row that did not hold }   and of each: g = its grade (0..4), tr = its nature
// Every creature has one thing it cannot resist (its lure). Only the creature itself drops it, or a quest gives it. What is won is an
// egg (eggs.js); some of them can be ridden (riding.js).

const S = (name, move, cd, dmg, say, o = {}) => ({ name, move, cd, dmg, say, max: 5, ...o }), P = (name, per, say) => ({ name, per, say, max: 5, passive: true });
/** move = what the world does with it (pet.js): leap (jumps onto the foe), rush (runs through), bite (three quick bites), spit (throws one),
 *  fan (throws several), nova (a ring around itself), rain (from above), mend (heals the owner), shell (a shield for the owner).
 *  dmg = share of the owner's bare attack power at rank 5. per = what one rank of the third skill gives its owner, in the terms of stats() */
export const PETS = {
  slime: { lv: 1, of: 'สไลม์', call: 'ปุ๊กปิ๊ก', lure: 'เยลลี่สีรุ้ง', au: 'frost', role: 'ตัวเด้งดึ๋ง กระแทกศัตรูเป็นวง', sk: [S('เด้งทับ', 'leap', 5, 0.95, 'กระโดดทับศัตรู ทำดาเมจเป็นวงเล็ก'), S('เมือกพยาบาล', 'mend', 22, 1.2, 'เด้งรอบตัวเจ้าของ ฟื้น HP ให้'), P('ตัวนุ่มนิ่ม', { hearts: 0.2 }, 'HP สูงสุดของเจ้าของเพิ่มขึ้น')] },
  boar: { lv: 3, of: 'หมูป่าเขี้ยวตัน', call: 'หมูทู่', lure: 'เห็ดทรัฟเฟิลทอง', au: 'earth', role: 'พุ่งชนทะลุแนวศัตรู', sk: [S('พุ่งชน', 'rush', 6, 1.05, 'วิ่งชนศัตรูทุกตัวในแนว'), S('กระทืบเท้า', 'nova', 13, 1.0, 'กระทืบพื้นผลักศัตรูรอบตัว'), P('หนังหนา', { def: 0.012 }, 'เจ้าของรับดาเมจน้อยลง')] },
  crab: { lv: 6, of: 'ปูหินชายฝั่ง', call: 'ก้ามโต', lure: 'เปลือกหอยมุก', au: 'frost', role: 'คอยกางเกราะให้เจ้าของ', sk: [S('ก้ามหนีบ', 'bite', 5, 0.34, 'หนีบศัตรูสามครั้งติดกัน'), S('กระดองหิน', 'shell', 26, 1, 'กางเกราะกันดาเมจให้เจ้าของ'), P('เกราะหิน', { def: 0.016 }, 'เจ้าของรับดาเมจน้อยลง')] },
  shroom: { lv: 11, of: 'เห็ดพิษเดินดิน', call: 'ดอกเห็ด', lure: 'สปอร์เรืองแสง', au: 'venom', role: 'พ่นสปอร์พิษเป็นวง', sk: [S('พ่นสปอร์', 'nova', 7, 1.05, 'พ่นสปอร์พิษรอบตัว'), S('สปอร์เยียวยา', 'mend', 22, 1.3, 'โปรยสปอร์ฟื้น HP ให้เจ้าของ'), P('รากมานา', { regen: 0.06 }, 'SP ของเจ้าของฟื้นเร็วขึ้น')] },
  cactus: { lv: 23, of: 'กระบองเพชรคลั่ง', call: 'หนามเตย', lure: 'ดอกกระบองเพชรแดง', au: 'wood', role: 'ยิงหนามกระจายจากระยะไกล', sk: [S('ยิงหนาม', 'fan', 5, 0.36, 'ยิงหนามห้าดอกเป็นพัด'), S('ฝนหนาม', 'rain', 15, 0.4, 'เรียกหนามตกใส่ศัตรูเป็นวง'), P('ปลายแหลม', { crit: 0.01 }, 'โอกาสคริติคอลของเจ้าของเพิ่มขึ้น')] },
  wolf: { lv: 27, of: 'หมาป่าหิมะ', call: 'หิมะ', lure: 'กระดูกน้ำแข็งแกะสลัก', au: 'frost', role: 'ไล่กัดเร็วที่สุด', sk: [S('เขี้ยวสามแฉก', 'bite', 4, 0.44, 'พุ่งกัดสามครั้งติดกัน'), S('กระโจนเหมันต์', 'leap', 11, 1.7, 'กระโจนใส่ศัตรู ระเบิดน้ำแข็งเป็นวง'), P('ฝีเท้าหมาป่า', { speed: 0.016, haste: 0.005 }, 'เจ้าของเดินและโจมตีเร็วขึ้น')] },
  frost: { lv: 29, of: 'ภูตเหมันต์', call: 'เกล็ดแก้ว', lure: 'เกล็ดแก้วบริสุทธิ์', au: 'frost', role: 'นักเวทตัวจิ๋ว ยิงน้ำแข็งและเติมพลัง', sk: [S('ลูกแก้วเหมันต์', 'spit', 4, 1.0, 'ยิงลูกแก้วน้ำแข็งใส่ศัตรู'), S('พายุเกล็ดหิมะ', 'rain', 14, 0.45, 'เรียกเกล็ดหิมะตกใส่ศัตรูเป็นวง'), P('ใจเย็น', { sp: 8, regen: 0.03 }, 'SP สูงสุดของเจ้าของเพิ่มและฟื้นเร็วขึ้น')] },
  salamander: { lv: 35, of: 'ซาลาแมนเดอร์', call: 'ถ่านไฟ', lure: 'ถ่านนิรันดร์', au: 'fire', role: 'พุ่งไฟแรงที่สุด', sk: [S('พุ่งเปลวเพลิง', 'rush', 6, 1.45, 'พุ่งชนทิ้งแนวไฟ'), S('ระเบิดลาวา', 'nova', 14, 1.6, 'ปล่อยคลื่นไฟรอบตัว'), P('เลือดร้อน', { might: 0.016 }, 'ดาเมจของเจ้าของเพิ่มขึ้น')] },
  imp: { lv: 37, of: 'ภูตเพลิง', call: 'จอมซน', lure: 'เหรียญทองคำไฟ', au: 'fire', role: 'บินยิงลูกไฟ หาของเก่ง', sk: [S('ลูกไฟจอมซน', 'spit', 3.6, 1.1, 'ยิงลูกไฟใส่ศัตรู'), S('ห่าลูกไฟ', 'fan', 12, 0.55, 'ยิงลูกไฟห้าลูกเป็นพัด'), P('จมูกไวต่อทอง', { luck: 0.05 }, 'ของตกบ่อยขึ้น')] },
  ghost: { lv: 45, of: 'วิญญาณโหยหวน', call: 'หลอน', lure: 'โคมวิญญาณ', au: 'shadow', role: 'เงาคอยคุ้มครองและดูดพลัง', sk: [S('กรีดร้อง', 'nova', 7, 1.5, 'กรีดร้องเป็นวงคลื่นเงา'), S('ม่านวิญญาณ', 'shell', 24, 1, 'คลุมม่านกันดาเมจให้เจ้าของ'), P('กระซิบมรณะ', { cdmg: 0.05, crit: 0.004 }, 'คริติคอลของเจ้าของแรงและติดง่ายขึ้น')] },
  steed: { lv: 14, of: 'ม้านิลมังกร', call: 'นิลมังกร', lure: 'หญ้าไข่มุกเรืองแสง', au: 'wind', role: 'ม้าครึ่งมังกร ขี่วิ่งบนผิวน้ำได้', sk: [S('ควบทะลวงลม', 'rush', 5, 1.2, 'ควบชนศัตรูทุกตัวในแนว'), S('คลื่นกีบมังกร', 'nova', 13, 1.25, 'กระทืบกีบหน้า ปล่อยคลื่นลมรอบตัว'), P('ลมใต้กีบ', { speed: 0.02, flee: 0.004 }, 'เจ้าของเดินเร็วขึ้นและหลบเก่งขึ้น')] },
  elephant: { lv: 24, of: 'ช้างศึกทะเลทราย', call: 'พลายทอง', lure: 'อ้อยทองคำ', au: 'earth', role: 'ตัวใหญ่ใจดี รับดาเมจแทน ขี่ได้', sk: [S('กระทืบธรณี', 'nova', 7, 1.35, 'กระทืบพื้นผลักศัตรูรอบตัว'), S('งวงพิทักษ์', 'shell', 24, 1, 'ชูงวงกางเกราะกันดาเมจให้เจ้าของ'), P('ใจช้างศึก', { hearts: 0.16, def: 0.008 }, 'HP สูงสุดเพิ่มขึ้น และรับดาเมจน้อยลง')] },
  dragon: { lv: 40, of: 'มังกรปีกเพลิง', call: 'อัคคี', lure: 'ทับทิมเปลวไฟ', au: 'fire', role: 'มังกรมีปีก พ่นไฟ ขี่บินข้ามหน้าผาได้', sk: [S('ลมหายใจเพลิง', 'fan', 5, 0.62, 'พ่นลูกไฟห้าลูกเป็นพัด'), S('โฉบทลาย', 'leap', 12, 2.0, 'บินโฉบลงมาระเบิดไฟเป็นวง'), P('สายเลือดมังกร', { might: 0.012, cdmg: 0.02 }, 'ดาเมจและคริติคอลของเจ้าของแรงขึ้น')] },
  mare: { lv: 47, of: 'อาชาวิญญาณ', call: 'ราตรี', lure: 'เทียนวิญญาณ', au: 'shadow', role: 'ม้าแห่งเงา ขี่แล้วมอนสเตอร์แทบไม่เห็น', sk: [S('ควบผ่านเงา', 'rush', 5, 1.55, 'วิ่งทะลุศัตรูทุกตัวในแนว'), S('ดูดวิญญาณ', 'mend', 20, 1.5, 'ดูดพลังรอบตัวมาฟื้น HP ให้เจ้าของ'), P('ลมหายใจสุดท้าย', { crit: 0.008, haste: 0.007 }, 'คริติคอลติดง่ายขึ้น และตีเร็วขึ้น')] },
};
export const PET = Object.keys(PETS), lure = k => 'l' + k, egg = k => 'e' + k, YARD = 24, STARS = 5, PSLOT = { hat: 'หมวก', charm: 'เครื่องราง' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const tame = k => typeof k === 'string' && own(PETS, k);
/** its nature, which nobody knows before the egg is open. own = what it gives its owner (in the terms of stats()), pet = what it does for itself, v = a faster ride */
export const TRAITS = {
  brave: { name: 'ใจกล้า', say: 'ตีแรงขึ้น 10%', pet: { atk: 0.1 } }, nimble: { name: 'ปราดเปรียว', say: 'ใช้สกิลถี่ขึ้น 8% และขี่เร็วขึ้น 4%', pet: { quick: 0.08 }, v: 0.04 },
  loyal: { name: 'ซื่อสัตย์', say: 'ผลสกิลติดตัวแรงขึ้น 25%', pet: { perk: 0.25 } }, thrifty: { name: 'ช่างเก็บ', say: 'เจ้าของได้เหรียญเพิ่ม 6% ของตกบ่อยขึ้น 3%', own: { gold: 0.06, luck: 0.03 } },
  tough: { name: 'อึดถึก', say: 'เจ้าของ HP เพิ่ม 5%', own: { hearts: 0.25 } }, calm: { name: 'ใจเย็น', say: 'เจ้าของ SP เพิ่ม 12 และฟื้นเร็วขึ้น 4%', own: { sp: 12, regen: 0.04 } },
  clever: { name: 'หัวไว', say: 'ได้ EXP เพิ่ม 20%', pet: { xp: 0.2 } }, charmed: { name: 'ตัวนำโชค', say: 'เจ้าของคริติคอลเพิ่ม 1.5% ของตกบ่อยขึ้น 5%', own: { crit: 0.015, luck: 0.05 } },
}, TRAIT = Object.keys(TRAITS), nature = p => own(TRAITS, p.tr || '') ? TRAITS[p.tr] : null;

// ---- the throw
/** how well the ring was hit: 0 = not at all .. 3 = in the very middle */
export const HITS = [{ name: 'พลาดจังหวะ', k: 0.55, css: '#c9cfc9' }, { name: 'ดี', k: 1, css: '#9fe08a' }, { name: 'เยี่ยม', k: 1.25, css: '#7fc4ff' }, { name: 'สมบูรณ์แบบ', k: 1.5, css: '#ffd76a' }], MOST = 0.9;
/** the chance for a steady throw at a healthy creature of level lv: 60 in a hundred at the first level, 14 at the forty-fifth */
export const wild = lv => Math.max(0.05, 0.61 - 0.0104 * lv);
/** what it is in the end. hp = the share of its health that is left; every throw in a row that did not hold helps the next a little.
 *  It is never certain */
export const chance = (t, k, lv, hp = 1, hit = 1) => Math.min(MOST, (wild(lv) * (1 + 0.3 * (1 - Math.min(1, Math.max(0, hp)))) + 0.02 * Math.min(5, t.miss[k] || 0)) * HITS[hit].k);
/** why nothing can be thrown at it, in words; '' = it can */
export const whyThrow = (t, k) => !tame(k) ? 'ตัวนี้จับเป็นคู่หูไม่ได้' : !t.bag[lure(k)] ? `ต้องมี${PETS[k].lure}` : '';
/** throws one. The lure is gone either way. Returns null (not possible), or { ok, p, shakes: 0..3 }. What was won is laid by lay() of eggs.js */
export function toss(t, k, lv, hp, hit, rnd = Math.random) {
  if (whyThrow(t, k)) return null; const p = chance(t, k, lv, hp, hit); if (!(t.bag[lure(k)] -= 1)) delete t.bag[lure(k)]; const r = rnd(), ok = r < p; if (!ok) { t.miss[k] = Math.min(9, (t.miss[k] || 0) + 1); return { ok, p, shakes: Math.min(2, Math.floor((1 - r) / Math.max(0.01, 1 - p) * 3)) }; }
  delete t.miss[k]; return { ok, p, shakes: 3 }; }
/** it is yours now */
export function adopt(t, k, lv = 1, g = 0, tr = null) { if (!tame(k) || t.pets.length >= YARD) return null; const p = { k, name: PETS[k].call, lv: Math.max(1, Math.floor(lv)), xp: 0, star: 0, g, tr, sk: [1, 0, 0], hat: null, charm: null }; t.pets.push(p); if (t.pet < 0) t.pet = t.pets.length - 1; return p; }
/** back to the wild. What it wore is yours again: [keys] */
export function release(t, i) { const p = t.pets[i]; if (!p) return null; const got = [p.hat, p.charm].filter(Boolean); t.pets.splice(i, 1); for (const s of ['pet', 'mount']) if (t[s] === i) t[s] = -1; else if (t[s] > i) t[s]--; return got; }

// ---- how it grows
export const petNeed = lv => 60 + lv * 45;
/** it learns with you, but never gets ahead of you. Returns how many levels it went up */
export function raise(p, xp, cap) { let n = 0; if (p.lv >= cap) { p.xp = 0; return 0; } p.xp += Math.max(0, xp) * (1 + (nature(p)?.pet?.xp || 0)); while (p.xp >= petNeed(p.lv) && p.lv < cap) { p.xp -= petNeed(p.lv); p.lv++; n++; } if (p.lv >= cap) p.xp = 0; return n; }
export const petPoints = p => Math.min(15, 1 + Math.floor(p.lv / 3)) - p.sk[0] - p.sk[1] - p.sk[2];
export const GATE = [1, 6, 12];   // its level for each of the three
export const whyTeach = (p, i) => p.sk[i] >= 5 ? 'เต็มแล้ว' : p.lv < GATE[i] ? `คู่หูต้องเลเวล ${GATE[i]}` : petPoints(p) < 1 ? 'แต้มไม่พอ (ได้เพิ่มทุก 3 เลเวล)' : '';
export const teach = (p, i) => { if (whyTeach(p, i)) return false; p.sk[i]++; return true; };
/** a star more: its own lures and some gold. Returns { lure, n, gold } or null at the top */
export const starCost = p => p.star >= STARS ? null : { lure: lure(p.k), n: p.star + 1, gold: Math.round((120 + PETS[p.k].lv * 14) * (p.star + 1) ** 1.6 / 10) * 10 };
export function starUp(t, p) { const c = starCost(p); if (!c || (t.bag[c.lure] || 0) < c.n || t.gold < c.gold) return false; if (!(t.bag[c.lure] -= c.n)) delete t.bag[c.lure]; t.gold -= c.gold; p.star++; return true; }
/** what it is worth in a fight. gear = [{ atk, quick, perk }] of what it wears (already with its grade): power as a share of what somebody of
 *  its level hits with, quick = less waiting, perk = how much of its third skill works */
export const petStats = (p, gear = []) => { const N = nature(p)?.pet || {}, G = p.g || 0, s = k => gear.reduce((a, g) => a + (g[k] || 0), N[k] || 0); return { power: (1 + 0.1 * p.star) * (1 + 0.07 * G) * (1 + s('atk')), quick: Math.min(0.4, s('quick') + 0.02 * p.star), perk: (1 + 0.08 * p.star) * (1 + 0.08 * G) * (1 + s('perk')), size: 1 + 0.03 * p.star + 0.015 * G }; };
/** strength of a skill by its rank */
export const petMight = r => r ? 0.5 + 0.1 * r : 0;
/** what it does for its owner just by being there, in the terms of stats() */
export function petGives(p, gear) { const o = {}, a = PETS[p.k].sk[2], r = p.sk[2], k = petStats(p, gear).perk; if (r) for (const n in a.per) o[n] = a.per[n] * r * k; const N = nature(p)?.own; for (const n in N) o[n] = (o[n] || 0) + N[n]; return o; }
