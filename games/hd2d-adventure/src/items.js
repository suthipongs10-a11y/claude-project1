// The rules of a traveller's things: what exists, who drops it, what it gives, who may wear it. Numbers only: nothing here
// draws, plays or stores, so that a server can run the same file one day and have the last word.
//
// A traveller t = { v, name, sex, job, adv, sk: { skill: rank }, bag: { id: how many }, plus: { weapon: 0..10 }, fail: { weapon: misses
//   in a row }, hat, mask, mouth, arm, pity: { id: tries without luck }, quest: [step, count], show: null | a look (borrowed, only to
//   see it) }. The level is not in it: whoever asks says at which level.
import { JOBS, JOB, NOVICE, FIRST, isJob, tree, perks, purse, spent, forget } from './jobs.js';

const hat = (name, lv, from, o) => ({ slot: 'hat', name, lv, from, ...o }), mask = (name, lv, from, o) => ({ slot: 'mask', name, lv, from, ...o }), mouth = (name, lv, from, o) => ({ slot: 'mouth', name, lv, from, ...o });
// a weapon: aura = the colour of its strikes (none = the class chooses), glow = how brightly it shines by itself, tier 1..5
const TIER = [0, 18, 30, 52, 74, 100], AT = [0, 10, 18, 30, 40, 50], FROM = ['', 'ครูอาชีพให้ตอนเปลี่ยนอาชีพ', 'ตอไม้เฝ้าป่า เลเวล 15 และผู้เฒ่าแห่งพงไพร เลเวล 18', 'เยติ เลเวล 31 และแมมมอธศึก เลเวล 34', 'เต่าภูเขาไฟ เลเวล 39 และมังกรเพลิงนิรันดร์ เลเวล 42', 'นักเวทเงา เลเวล 48 และราชาลิชผู้ไร้กาล เลเวล 52'];
const arm = (cls, tier, name, aura, glow, css) => ({ slot: 'arm', cls, tier, name, lv: AT[tier], atk: TIER[tier], from: FROM[tier], aura, glow, css, ...(tier === 5 ? { adv: true } : {}) });
const fist = (name, lv, atk, from, aura, glow, css) => ({ slot: 'arm', cls: 'novice', tier: 0, name, lv, atk, from, aura, glow, css }), cap = (cls, name, o) => ({ slot: 'hat', cls, name, lv: FIRST, from: FROM[1], ...o });

/** in the order of assets/wear/icons.png. hearts, sp, haste, might, ward, crit, def, luck, regen and atk are what it gives */
export const ITEMS = {
  straw: hat('หมวกฟาง', 1, 'ลุงชาวไร่ให้ตอนเริ่มเกม', { hearts: 0.5 }),
  crown: hat('มงกุฎสไลม์', 5, 'ราชาสไลม์ เลเวล 5', { hearts: 1, sp: 10 }),
  cap: hat('หมวกเห็ดพิษ', 11, 'เห็ดพิษเดินดิน เลเวล 11', { hearts: 1.5, ward: 0.5 }),
  wolf: hat('หูหมาป่าหิมะ', 25, 'หมาป่าหิมะ เลเวล 27', { hearts: 2, haste: 0.04 }),
  dragon: hat('เขามังกรเพลิง', 40, 'มังกรเพลิงนิรันดร์ เลเวล 42', { hearts: 2.5, might: 0.08 }),
  goggles: mask('แว่นนักสำรวจ', 3, 'ต่อเหล็กไน เลเวล 4', { crit: 0.03 }),
  bandit: mask('ผ้าคาดตาโจร', 8, 'ก๊อบลินปล้น เลเวล 7', { luck: 0.25 }),
  shades: mask('แว่นดำทะเลทราย', 19, 'แมงป่องทราย เลเวล 19', { def: 0.05 }),
  fox: mask('หน้ากากจิ้งจอก', 28, 'เยติ เลเวล 31', { sp: 25, haste: 0.02 }),
  bone: mask('หน้ากากกระดูก', 43, 'โครงกระดูกนักรบ เลเวล 43', { might: 0.06 }),
  grass: mouth('หญ้าคาบปาก', 1, 'ลุงชาวไร่ให้ตอนเริ่มเกม', { regen: 0.1 }),
  lolly: mouth('อมยิ้มสไลม์', 5, 'ราชาสไลม์ เลเวล 5', { sp: 12 }),
  rose: mouth('กุหลาบคาบ', 13, 'แมงมุมใยมรณะ เลเวล 13', { hearts: 0.5, regen: 0.1 }),
  ninja: mouth('ผ้าปิดปากนินจา', 21, 'มัมมี่ผ้าพัน เลเวล 21', { haste: 0.03 }),
  fangs: mouth('หน้ากากเขี้ยว', 35, 'ซาลาแมนเดอร์ เลเวล 35', { crit: 0.05 }),
  wrap: fist('ผ้าพันมือ', 1, 3, 'ลุงชาวไร่ให้ตอนเริ่มเกม', 'wood', 0, '#ffd9a0'),
  knuckle: fist('สนับมือก๊อบลิน', 5, 7, 'ก๊อบลินปล้น เลเวล 7', 'earth', 0, '#ffb27a'),
  crystal: fist('สนับมือคริสตัล', 8, 12, 'อัศวินเงา เลเวล 9 และโกเลมผู้พิทักษ์ เลเวล 10', 'frost', 1, '#8fdcff'),
  helm: cap('knight', 'หมวกเหล็กนักดาบ', { hearts: 1, def: 0.04 }),
  iron: arm('knight', 1, 'ดาบเหล็กกล้า', null, 0, '#e6f0ff'),
  axe: arm('knight', 2, 'ขวานศึกก๊อบลิน', 'earth', 0, '#ffb27a'),
  ice: arm('knight', 3, 'ดาบเหมันต์', 'frost', 1, '#8fdcff'),
  flame: arm('knight', 4, 'ดาบเพลิงลาวา', 'fire', 1, '#ff8b3d'),
  sun: arm('knight', 5, 'มหาดาบสุริยะ', 'holy', 1, '#ffd76a'),
  witch: cap('mage', 'หมวกแม่มด', { hearts: 0.5, sp: 25 }),
  oak: arm('mage', 1, 'คทาไม้โอ๊ก', null, 0, '#ffd9a0'),
  staff: arm('mage', 2, 'ไม้เท้ารากไม้', 'wind', 0.8, '#8df0d8'),
  rime: arm('mage', 3, 'ไม้เท้าเกล็ดหิมะ', 'frost', 1, '#8fdcff'),
  ember: arm('mage', 4, 'ไม้เท้าถ่านเพลิง', 'fire', 1, '#ff8b3d'),
  star: arm('mage', 5, 'คทาดาราจรัส', 'storm', 1, '#b78cff'),
  ranger: cap('archer', 'หมวกพรานป่า', { hearts: 0.5, crit: 0.04 }),
  bow: arm('archer', 1, 'ธนูไม้ยิว', null, 0, '#ffd9a0'),
  vine: arm('archer', 2, 'ธนูเถาวัลย์', 'wind', 0.8, '#7df0b0'),
  hail: arm('archer', 3, 'ธนูผลึกน้ำแข็ง', 'frost', 1, '#8fdcff'),
  blaze: arm('archer', 4, 'ธนูเปลวเพลิง', 'fire', 1, '#ff8b3d'),
  storm: arm('archer', 5, 'ธนูอัสนีบาต', 'storm', 1, '#b78cff'),
  coif: cap('priest', 'ผ้าคลุมนักบวช', { hearts: 1, sp: 15 }),
  rod: arm('priest', 1, 'คทาแสงจันทร์', null, 0, '#e6f0ff'),
  bloom: arm('priest', 2, 'คทาดอกไม้ป่า', 'wind', 0.8, '#7df0b0'),
  aurora: arm('priest', 3, 'คทาแสงเหนือ', 'frost', 1, '#8fdcff'),
  lantern: arm('priest', 4, 'คทาโคมเพลิง', 'fire', 1, '#ff8b3d'),
  dawn: arm('priest', 5, 'คทารุ่งอรุณ', 'holy', 1, '#ffd76a'),
  hood: cap('assassin', 'ฮู้ดนักฆ่า', { hearts: 0.5, haste: 0.03 }),
  knife: arm('assassin', 1, 'มีดคู่เหล็กกล้า', null, 0, '#e6f0ff'),
  thorn: arm('assassin', 2, 'มีดหนามพิษ', 'venom', 0.8, '#cde84a'),
  icicle: arm('assassin', 3, 'มีดแท่งน้ำแข็ง', 'frost', 1, '#8fdcff'),
  magma: arm('assassin', 4, 'มีดหินหนืด', 'fire', 1, '#ff8b3d'),
  eclipse: arm('assassin', 5, 'มีดสุริยคราส', 'shadow', 1, '#ee84e4'),
  jelly: { name: 'เมือกสไลม์', from: 'สไลม์', stuff: true },
  berry: { name: 'ผลไม้ป่า', from: 'สไลม์ หมูป่า และก๊อบลิน', eat: { hearts: 2 } },
  honey: { name: 'น้ำผึ้งป่า', from: 'ต่อเหล็กไน', eat: { sp: 45 } },
  tusk: { name: 'เขี้ยวหมูป่า', from: 'หมูป่าเขี้ยวตัน', stuff: true },
  claw: { name: 'ก้ามปูหิน', from: 'ปูหินชายฝั่ง', stuff: true },
  shard: { name: 'เศษเกราะเงา', from: 'อัศวินเงา', stuff: true },
  ore: { name: 'แร่ไฟ', from: 'โกเลมผู้พิทักษ์ และมอนสเตอร์ในแผนที่อื่น', stuff: true },
};
export const IDS = Object.keys(ITEMS), icon = id => IDS.indexOf(id), SLOTS = ['hat', 'mask', 'mouth', 'arm'], SLOT = { hat: 'หมวก', mask: 'หน้ากาก', mouth: 'ปาก', arm: 'อาวุธ' };
export const wearable = slot => IDS.filter(i => ITEMS[i].slot === slot), ARMS = wearable('arm');
/** what a class may own: things for everybody, and its own */
export const mine = (t, id) => { const c = ITEMS[id].cls; return !c || c === (t.job || 'novice'); };
export const whose = c => c === 'novice' ? 'มือใหม่' : JOBS[c]?.name || '';

// ---- who may wear what
/** why it cannot be worn, in words; '' = it can */
export function why(t, id, lv) { const I = ITEMS[id]; if (!I?.slot) return 'ใส่ไม่ได้'; if (I.cls && I.cls !== (t.job || 'novice')) return I.cls === 'novice' ? 'ใช้ได้เฉพาะมือใหม่' : `สำหรับ${whose(I.cls)}เท่านั้น`; if (I.adv && !t.adv) return `ต้องเป็น${t.job ? JOBS[t.job].up : 'อาชีพขั้นสูง'}`; return lv < I.lv ? `ต้องเลเวล ${I.lv}` : ''; }
/** put it on; if it is on already, take it off */
export function wear(t, id, lv) { const I = ITEMS[id]; if (!I?.slot || !t.bag[id]) return false; if (t[I.slot] === id) { t[I.slot] = null; return true; } if (why(t, id, lv)) return false; t[I.slot] = id; return true; }
/** takes off whatever is not allowed (any more): [ids] */
export function shed(t, lv) { const off = []; for (const s of SLOTS) if (t[s] && (!t.bag[t[s]] || why(t, t[s], lv))) { off.push(t[s]); t[s] = null; } return off; }

/** [what, chance, sure after so many misses, how many]. '@3' = the third weapon of your own class. Things to wear fall once; you do not need a second one */
const DROPS = {
  slime: [['jelly', 0.65], ['berry', 0.14]], boar: [['tusk', 0.55], ['berry', 0.22]], wasp: [['goggles', 0.09, 14], ['honey', 0.4]], crab: [['claw', 0.55], ['berry', 0.1]], goblin: [['knuckle', 0.16, 8], ['bandit', 0.08, 16], ['berry', 0.3]], shade: [['crystal', 0.1, 12], ['shard', 0.5], ['honey', 0.1]],
  king: [['crown', 0.6, 2], ['lolly', 0.6, 2], ['jelly', 1, 0, 5], ['honey', 1, 0, 2]], golem: [['crystal', 0.6, 2], ['ore', 1, 0, 6], ['berry', 1, 0, 2]],
  shroom: [['cap', 0.08, 18], ['ore', 0.25], ['berry', 0.1]], spider: [['rose', 0.08, 18], ['ore', 0.28], ['honey', 0.1]], stump: [['@2', 0.06, 22], ['ore', 0.35], ['berry', 0.12]], treant: [['@2', 0.7, 2], ['ore', 1, 0, 6]],
  scorpion: [['shades', 0.08, 18], ['ore', 0.28], ['berry', 0.1]], mummy: [['ninja', 0.08, 18], ['ore', 0.3], ['honey', 0.1]], wolf: [['wolf', 0.08, 18], ['ore', 0.3]], yeti: [['fox', 0.08, 18], ['@3', 0.06, 22], ['ore', 0.35]], mammoth: [['@3', 0.7, 2], ['ore', 1, 0, 8]],
  salamander: [['fangs', 0.08, 18], ['ore', 0.3], ['honey', 0.1]], turtle: [['@4', 0.06, 22], ['ore', 0.4]], drake: [['dragon', 0.6, 2], ['@4', 0.7, 2], ['ore', 1, 0, 8]], skeleton: [['bone', 0.08, 18], ['ore', 0.3], ['berry', 0.1]], warlock: [['@5', 0.05, 26], ['ore', 0.35], ['honey', 0.15]], lich: [['@5', 0.7, 2], ['ore', 1, 0, 10], ['honey', 1, 0, 3]],
};
const REST = [['ore', 0.28], ['berry', 0.12], ['honey', 0.08]], LAIR = [['ore', 1, 0, 8], ['honey', 1, 0, 2]];
/** the weapon of a tier for this traveller, or null */
export const own = (t, tier) => t.job ? JOBS[t.job].arms[tier - 1] || null : null;
/** what falls from one foe: [[id, n], ...]. rnd gives 0..1 */
export function roll(t, kind, boss, rnd = Math.random) {
  const out = [], luck = 1 + (ITEMS[t.mask]?.luck || 0); for (const [q, p, sure = 0, n = 1] of (Object.prototype.hasOwnProperty.call(DROPS, kind) && DROPS[kind]) || (boss ? LAIR : REST)) { const id = q[0] === '@' ? own(t, +q[1]) : q; if (!id) continue; if (ITEMS[id].slot) { if (t.bag[id] || !mine(t, id)) continue; const m = t.pity[id] = (t.pity[id] || 0) + 1; if (rnd() < p * luck || (sure && m >= sure)) { t.pity[id] = 0; out.push([id, 1]); } } else if (rnd() < p * luck) out.push([id, n]); }
  return out; }

export const NAME = 14, VERSION = 2;
/** a name fit to be shown: no control characters, no runs of spaces, never empty */
export const tidy = s => [...String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME).join('').trim() || 'นักเดินทาง';
export const fresh = (name, sex) => ({ v: VERSION, name: tidy(name), sex: sex === 'f' ? 'f' : 'm', job: null, adv: false, sk: {}, bag: {}, plus: {}, fail: {}, hat: null, mask: null, mouth: null, arm: null, pity: {}, quest: [0, 0], show: null });
/** one who has everything already, only for trying out what comes later: level 10 before choosing a class, or level 50 */
export function tester(name, sex, lv) { const t = fresh(name, sex); for (const id of IDS) if (!ITEMS[id].cls || ITEMS[id].cls === 'novice' || (lv >= 50 && ITEMS[id].cls === 'knight' && ITEMS[id].slot === 'arm')) give(t, id, ITEMS[id].slot ? 1 : 30); /* the five weapons change into those of whatever class you take */
  Object.assign(t.plus, lv >= 50 ? { crystal: 4, ice: 4, flame: 7, sun: 10 } : { crystal: 4 }); t.arm = 'crystal'; t.hat = 'crown'; t.quest = [10, 0]; return t; }
const whole = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0));
/** where the errands of the first version went when more of them came in between */
const ERRANDS = [0, 1, 2, 3, 4, 6, 7, 8, 9];
/** a traveller out of a save that may be old, cut short or edited; null if there is none in it. lv = its level.
 *  off = what it wore and may not wear any more */
export function revive(q, lv = 1) {
  if (!q || typeof q !== 'object' || !q.sex) return null; const t = fresh(q.name, q.sex), g = q.bag || {}, old = !(q.v >= 2), was = id => old && id === 'wrap' ? 'wood' : id; /* the wooden sword became bandages for the fists */
  if (!old && isJob(q.job) && lv >= FIRST) { t.job = q.job; t.adv = q.adv === true && lv >= 50; }
  for (const id of IDS) { const o = was(id), n = whole(g[o], 0, ITEMS[id].slot ? 1 : 999); if (n) t.bag[id] = n; const p = whole(q.pity?.[o], 0, 99); if (p) t.pity[id] = p; }
  for (const id of ARMS) if (t.bag[id]) { const o = was(id), p = whole(q.plus?.[o], 0, 10), f = whole(q.fail?.[o], 0, 20); if (p) t.plus[id] = p; if (f) t.fail[id] = f; }
  const T = tree(t); for (const n in T) { const r = whole(q.sk?.[n], 0, T[n].max); if (r && !old && (!T[n].adv || t.adv)) t.sk[n] = r; } if (t.job && !t.sk.s1) t.sk.s1 = 1; if (spent(t) > purse(t, lv)) forget(t);
  if (t.job && !JOBS[t.job].arms.some(id => t.bag[id])) give(t, JOBS[t.job].arms[0]); /* a class is never without its weapon */
  for (const s of SLOTS) { const id = old && q[s] === 'wood' ? 'wrap' : q[s]; if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(ITEMS, id) && ITEMS[id].slot === s && t.bag[id]) t[s] = id; }
  let [i, n] = [whole(q.quest?.[0], 0, 99), whole(q.quest?.[1], 0, 9999)]; if (old) { if (i > 2) { give(t, 'grass'); give(t, 'wrap'); } if (i === 3) n = 0; i = ERRANDS[Math.min(i, 8)]; } t.quest = [i, n];
  const off = shed(t, lv); if (off.includes(q.arm) && !t.arm && !why(t, 'wrap', lv) && t.bag.wrap) t.arm = 'wrap'; if (t.job && !t.arm && off.includes(q.arm)) t.arm = JOBS[t.job].arms.filter(id => t.bag[id] && !why(t, id, lv)).pop() || null; if (old) t.old = true; if (off.length) t.off = off; return t; }

export const give = (t, id, n = 1) => { const I = ITEMS[id]; if (I) t.bag[id] = I.slot ? 1 : Math.min(999, (t.bag[id] || 0) + n); return t; };
const take = (t, id, n = 1) => { if ((t.bag[id] || 0) < n) return false; if (!(t.bag[id] -= n)) delete t.bag[id]; return true; };
export const eat = (t, id) => ITEMS[id]?.eat && take(t, id) ? ITEMS[id].eat : null;

/** become one of the five. The teacher gives the first weapon and the hat; weapons of other classes are changed into your own of the
 *  same tier, and the best refinement of your fists goes into the new weapon. Returns what you got: [ids] */
export function choose(t, job, lv) { if (t.job || !isJob(job) || lv < FIRST) return null; const J = JOBS[job], got = [J.arms[0], J.hat]; let p = 0; t.job = job; t.adv = false;
  for (const id of ARMS) { if (!t.bag[id] || ITEMS[id].cls === job) continue; const I = ITEMS[id], to = I.tier ? J.arms[I.tier - 1] : null; if (to) { if (!t.bag[to] && !got.includes(to)) got.push(to); give(t, to); t.plus[to] = Math.max(t.plus[to] || 0, t.plus[id] || 0); } else p = Math.max(p, t.plus[id] || 0); delete t.bag[id]; delete t.plus[id]; delete t.fail[id]; }
  give(t, got[0]); give(t, got[1]); if (p) t.plus[got[0]] = Math.max(t.plus[got[0]] || 0, p); for (const id of ARMS) if (!t.plus[id]) delete t.plus[id]; forget(t); shed(t, lv); t.show = null; t.hat = J.hat; t.arm = J.arms.filter(id => t.bag[id] && !why(t, id, lv)).pop(); return got; }
/** the greater form. Its weapon has to be won */
export function rise(t, lv, ok) { if (!t.job || t.adv || !ok) return false; t.adv = true; t.show = null; return true; }

/** weapon power with its refinement: four in a hundred for every plus */
export const power = (id, plus = 0) => Math.round((ITEMS[id]?.atk || 0) * (1 + 0.04 * plus) * 10) / 10;
/** everything that is worn and learned, added up. Borrowed things give nothing: they are only for looking */
export function stats(t) { const o = { hearts: 0, sp: 0, haste: 0, might: 0, ward: 1, atk: 0, crit: 0, cdmg: 0, def: 0, luck: 0, regen: 0, heal: 0, gauge: 0, wake: 0 }; for (const s of SLOTS) { const I = ITEMS[t[s]]; if (I) for (const k in o) if (k === 'ward') o.ward = Math.min(o.ward, I.ward ?? 1); else if (k !== 'atk') o[k] += I[k] || 0; } const P = perks(t); for (const k in P) o[k] += P[k]; if (t.arm) o.atk = power(t.arm, t.plus[t.arm]); return o; }
/** what the others see */
export const look = t => ({ sex: t.sex, job: t.job, adv: t.adv, ...(t.show || { hat: t.hat, mask: t.mask, mouth: t.mouth, arm: t.arm, plus: t.plus[t.arm] || 0 }) });

// ---- the smith: it can fail, but nothing ever breaks, and every miss makes the next try likelier
const LUCK = [1, 1, 1, 1, 0.8, 0.65, 0.5, 0.4, 0.3, 0.2];
export const stuffOf = t => IDS.reduce((s, id) => s + (ITEMS[id].stuff ? t.bag[id] || 0 : 0), 0);
export const quote = (t, id) => { const p = t.plus[id] || 0; return p >= 10 ? null : { cost: 2 + p, luck: Math.min(1, LUCK[p] + 0.1 * (t.fail[id] || 0)) }; };
/** true = one plus more, false = missed, null = not possible */
export function forge(t, id, rnd = Math.random) { const q = t.bag[id] && ITEMS[id].slot === 'arm' && quote(t, id); if (!q || stuffOf(t) < q.cost) return null; let n = q.cost; for (const s of IDS.filter(i => ITEMS[i].stuff && t.bag[i]).sort((a, b) => t.bag[b] - t.bag[a])) { const k = Math.min(n, t.bag[s]); take(t, s, k); if (!(n -= k)) break; } if (rnd() < q.luck) { t.plus[id] = (t.plus[id] || 0) + 1; delete t.fail[id]; return true; } t.fail[id] = (t.fail[id] || 0) + 1; return false; }

/** what a thing does, in words. HP is counted in fifths of what everybody starts with */
export function words(id, plus = 0) { const I = ITEMS[id], o = [], pc = v => Math.round(v * 100) + '%'; if (I.atk) o.push(`พลังโจมตี +${Math.round(power(id, plus))}`); if (I.aura && EL[I.aura]) o.push(EL[I.aura]); if (I.hearts) o.push(`HP +${pc(I.hearts / 5)}`); if (I.sp) o.push(`SP +${I.sp}`); if (I.regen) o.push(`SP ฟื้นเร็วขึ้น ${pc(I.regen)}`); if (I.def) o.push(`รับดาเมจ -${pc(I.def)}`); if (I.crit) o.push(`โอกาสคริติคอล +${pc(I.crit)}`); if (I.ward) o.push('ทนพื้นพิษได้นานขึ้นสองเท่า'); if (I.haste) o.push(`ตีเร็วขึ้น ${pc(I.haste)}`); if (I.might) o.push(`ดาเมจ +${pc(I.might)}`); if (I.luck) o.push(`ของตกบ่อยขึ้น ${pc(I.luck)}`); if (I.eat?.hearts) o.push(`ฟื้น HP ${pc(I.eat.hearts / 5)}`); if (I.eat?.sp) o.push(`ฟื้น SP ${I.eat.sp}`); if (I.stuff) o.push('ให้ช่างตีเหล็กในเมืองใช้ตีบวกอาวุธ'); return o.join(' '); }
const EL = { frost: 'ธาตุน้ำแข็ง สกิลทำให้ศัตรูช้าลง', fire: 'ธาตุไฟ สกิลเผาศัตรูต่อเนื่อง', wind: 'ธาตุลม สกิลฟันซ้ำอีกครั้ง', storm: 'ธาตุสายฟ้า สกิลแล่นไปหาศัตรูใกล้เคียง', holy: 'ธาตุแสง มีโอกาสดรอปดวงฟื้น HP', shadow: 'ธาตุเงา ศัตรูรับดาเมจเพิ่ม 20%', venom: 'พิษ สกิลกัด HP ศัตรูต่อเนื่อง' };
/** who may wear it, in words */
export const needs = id => { const I = ITEMS[id]; return [`เลเวล ${I.lv}`, I.cls ? `เฉพาะ${I.adv ? JOBS[I.cls].up : whose(I.cls)}` : 'ใส่ได้ทุกอาชีพ']; };
export { JOBS, JOB, NOVICE };
