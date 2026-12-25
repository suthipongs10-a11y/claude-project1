// The rules of a traveller's things: what exists, who drops it, what it gives, what may be worn. Numbers only: nothing here
// draws, plays or stores, so that a server can run the same file one day and have the last word.
//
// A traveller t = { name, sex, bag: { id: how many }, plus: { weapon: 0..10 }, fail: { weapon: misses in a row }, hat, arm,
//   pity: { id: tries without luck }, quest: [step, count], show: null | { hat, arm, plus } (borrowed, only to look at) }

/** in the order of assets/wear/icons.png. hearts, sp, haste, might, ward and atk are what it gives; from = who has it */
export const ITEMS = {
  straw: { slot: 'hat', name: 'หมวกฟาง', from: 'ลุงชาวไร่ให้ตอนเริ่มเกม', hearts: 1 },
  crown: { slot: 'hat', name: 'มงกุฎสไลม์', from: 'ราชาสไลม์ เลเวล 5', hearts: 2, sp: 10 },
  cap: { slot: 'hat', name: 'หมวกเห็ดพิษ', from: 'เห็ดพิษเดินดิน เลเวล 11', hearts: 2, ward: 0.5 },
  wolf: { slot: 'hat', name: 'หูหมาป่าหิมะ', from: 'หมาป่าหิมะ เลเวล 27', hearts: 3, haste: 0.04 },
  dragon: { slot: 'hat', name: 'เขามังกรเพลิง', from: 'มังกรเพลิงนิรันดร์ เลเวล 42', hearts: 3, might: 0.08 },
  // aura = the colour of its strikes; glow = how brightly it shines by itself; range = it throws bolts that far
  wood: { slot: 'arm', name: 'ดาบไม้', from: 'ลุงชาวไร่ให้ตอนเริ่มเกม', atk: 5, aura: 'wood', glow: 0, css: '#ffd9a0' },
  axe: { slot: 'arm', name: 'ขวานก๊อบลิน', from: 'ก๊อบลินปล้น เลเวล 7', atk: 14, aura: 'earth', glow: 0, css: '#ffb27a' },
  staff: { slot: 'arm', name: 'ไม้เท้ารากไม้', from: 'ผู้เฒ่าแห่งพงไพร เลเวล 18', atk: 29, aura: 'wind', glow: 0.8, range: 7.5, css: '#8df0d8' },
  ice: { slot: 'arm', name: 'ดาบเหมันต์', from: 'แมมมอธศึก เลเวล 34', atk: 52, aura: 'frost', glow: 1, css: '#8fdcff' },
  jelly: { name: 'เมือกสไลม์', from: 'สไลม์', stuff: true },
  berry: { name: 'ผลไม้ป่า', from: 'สไลม์ หมูป่า และก๊อบลิน', eat: { hearts: 2 } },
  honey: { name: 'น้ำผึ้งป่า', from: 'ต่อเหล็กไน', eat: { sp: 45 } },
  tusk: { name: 'เขี้ยวหมูป่า', from: 'หมูป่าเขี้ยวตัน', stuff: true },
  claw: { name: 'ก้ามปูหิน', from: 'ปูหินชายฝั่ง', stuff: true },
  shard: { name: 'เศษเกราะเงา', from: 'อัศวินเงา', stuff: true },
  ore: { name: 'แร่ไฟ', from: 'โกเลมผู้พิทักษ์ และมอนสเตอร์ในแผนที่อื่น', stuff: true },
};
export const IDS = Object.keys(ITEMS), icon = id => IDS.indexOf(id), HATS = IDS.filter(i => ITEMS[i].slot === 'hat'), ARMS = IDS.filter(i => ITEMS[i].slot === 'arm');

/** [what, chance, sure after so many misses, how many]. Hats and weapons fall once; you do not need a second one */
const DROPS = {
  slime: [['jelly', 0.65], ['berry', 0.14]], boar: [['tusk', 0.55], ['berry', 0.22]], wasp: [['honey', 0.4]], crab: [['claw', 0.55], ['berry', 0.1]], goblin: [['axe', 0.14, 9], ['berry', 0.3]], shade: [['shard', 0.5], ['honey', 0.1]],
  king: [['crown', 0.6, 2], ['jelly', 1, 0, 5], ['honey', 1, 0, 2]], golem: [['ore', 1, 0, 6], ['berry', 1, 0, 2]],
  shroom: [['cap', 0.07, 20], ['ore', 0.25], ['berry', 0.1]], treant: [['staff', 0.6, 2], ['ore', 1, 0, 6]], wolf: [['wolf', 0.07, 20], ['ore', 0.3]], mammoth: [['ice', 0.6, 2], ['ore', 1, 0, 8]], drake: [['dragon', 0.6, 2], ['ore', 1, 0, 8]],
};
const REST = [['ore', 0.28], ['berry', 0.12], ['honey', 0.08]], LAIR = [['ore', 1, 0, 8], ['honey', 1, 0, 2]];
/** what falls from one foe: [[id, n], ...]. rnd gives 0..1 */
export function roll(t, kind, boss, rnd = Math.random) {
  const out = []; for (const [id, p, sure = 0, n = 1] of DROPS[kind] || (boss ? LAIR : REST)) { if (ITEMS[id].slot) { if (t.bag[id]) continue; const m = t.pity[id] = (t.pity[id] || 0) + 1; if (rnd() < p || (sure && m >= sure)) { t.pity[id] = 0; out.push([id, 1]); } } else if (rnd() < p) out.push([id, n]); }
  return out; }

export const NAME = 14;
/** a name fit to be shown: no control characters, no runs of spaces, never empty */
export const tidy = s => [...String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME).join('').trim() || 'นักเดินทาง';
export const fresh = (name, sex) => ({ name: tidy(name), sex: sex === 'f' ? 'f' : 'm', bag: {}, plus: {}, fail: {}, hat: null, arm: null, pity: {}, quest: [0, 0], show: null });
const whole = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0));
/** a traveller out of a save that may be old, cut short or edited; null if there is none in it */
export function revive(q) {
  if (!q || typeof q !== 'object' || !q.sex) return null; const t = fresh(q.name, q.sex), g = q.bag || {};
  for (const id of IDS) { const n = whole(g[id], 0, ITEMS[id].slot ? 1 : 999); if (n) t.bag[id] = n; const p = whole(q.pity?.[id], 0, 99); if (p) t.pity[id] = p; }
  for (const id of ARMS) if (t.bag[id]) { const p = whole(q.plus?.[id], 0, 10), f = whole(q.fail?.[id], 0, 20); if (p) t.plus[id] = p; if (f) t.fail[id] = f; }
  if (HATS.includes(q.hat) && t.bag[q.hat]) t.hat = q.hat; if (ARMS.includes(q.arm) && t.bag[q.arm]) t.arm = q.arm; t.quest = [whole(q.quest?.[0], 0, 99), whole(q.quest?.[1], 0, 9999)]; return t; }

export const give = (t, id, n = 1) => { const I = ITEMS[id]; if (I) t.bag[id] = I.slot ? 1 : Math.min(999, (t.bag[id] || 0) + n); return t; };
const take = (t, id, n = 1) => { if ((t.bag[id] || 0) < n) return false; if (!(t.bag[id] -= n)) delete t.bag[id]; return true; };
/** put it on; if it is on already, take it off */
export function wear(t, id) { const I = ITEMS[id]; if (!I?.slot || !t.bag[id]) return false; t[I.slot] = t[I.slot] === id ? null : id; return true; }
export const eat = (t, id) => ITEMS[id]?.eat && take(t, id) ? ITEMS[id].eat : null;

/** weapon power with its refinement: four in a hundred for every plus */
export const power = (id, plus = 0) => Math.round((ITEMS[id]?.atk || 0) * (1 + 0.04 * plus) * 10) / 10;
/** everything that is worn, added up. Borrowed things give nothing: they are only for looking */
export function stats(t) { const h = ITEMS[t.hat] || {}, a = ITEMS[t.arm]; return { hearts: h.hearts || 0, sp: h.sp || 0, haste: h.haste || 0, might: h.might || 0, ward: h.ward ?? 1, atk: a ? power(t.arm, t.plus[t.arm]) : 0 }; }
/** what the others see */
export const look = t => t.show ? { sex: t.sex, ...t.show } : { sex: t.sex, hat: t.hat, arm: t.arm, plus: t.plus[t.arm] || 0 };

// ---- the smith: it can fail, but nothing ever breaks, and every miss makes the next try likelier
const LUCK = [1, 1, 1, 1, 0.8, 0.65, 0.5, 0.4, 0.3, 0.2];
export const stuffOf = t => IDS.reduce((s, id) => s + (ITEMS[id].stuff ? t.bag[id] || 0 : 0), 0);
export const quote = (t, id) => { const p = t.plus[id] || 0; return p >= 10 ? null : { cost: 2 + p, luck: Math.min(1, LUCK[p] + 0.1 * (t.fail[id] || 0)) }; };
/** true = one plus more, false = missed, null = not possible */
export function forge(t, id, rnd = Math.random) { const q = t.bag[id] && ITEMS[id].slot === 'arm' && quote(t, id); if (!q || stuffOf(t) < q.cost) return null; let n = q.cost; for (const s of IDS.filter(i => ITEMS[i].stuff && t.bag[i]).sort((a, b) => t.bag[b] - t.bag[a])) { const k = Math.min(n, t.bag[s]); take(t, s, k); if (!(n -= k)) break; } if (rnd() < q.luck) { t.plus[id] = (t.plus[id] || 0) + 1; delete t.fail[id]; return true; } t.fail[id] = (t.fail[id] || 0) + 1; return false; }

/** what a thing does, in words */
export function words(id, plus = 0) { const I = ITEMS[id], o = []; if (I.atk) o.push(`พลังโจมตี +${power(id, plus)}`); if (I.range) o.push('ตีธรรมดาเป็นลูกแสงจากระยะไกล'); if (I.aura === 'frost') o.push('สกิลทำให้ศัตรูเดินช้าลง'); if (I.hearts) o.push(`หัวใจ +${I.hearts}`); if (I.sp) o.push(`SP +${I.sp}`); if (I.ward) o.push('ทนพื้นพิษได้นานขึ้นสองเท่า'); if (I.haste) o.push(`ตีเร็วขึ้น ${I.haste * 100}%`); if (I.might) o.push(`ดาเมจ +${I.might * 100}%`); if (I.eat?.hearts) o.push(`ฟื้นหัวใจ ${I.eat.hearts} ดวง`); if (I.eat?.sp) o.push(`ฟื้น SP ${I.eat.sp}`); if (I.stuff) o.push('ให้ช่างตีเหล็กในเมืองใช้ตีบวกอาวุธ'); return o.join(' '); }
