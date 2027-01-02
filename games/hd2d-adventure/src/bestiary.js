// What is known about every creature: its level, where it lives and what falls from it. Rules only; how it fights is in beasts.js.
import { GRADES, ITEMS, SPOILS, graded, prized } from './wares.js';
import { JOBS, JOB } from './jobs.js';
import { PETS, lure, tame } from './pets.js';
import { FAR } from './realms.js';
import { MINI, WHO } from './minis.js';
import { SOULS, SOUL_RATE, soul } from './souls.js';
import { GEAR } from './gear.js';
import { LAIRS, fallsFrom, TROPHY, WAS } from './trophies.js';
import { kindOf, COATS } from './kinds.js';

const b = (lv, name, land, drops, boss) => ({ lv, name, land, drops, boss: !!boss });
/** drops = [what, chance, sure after so many misses until you own one, how many]. '@3' = the third weapon of your own class, '*3' = the
 *  third weapon of any class (for selling or for a friend). '%3' = the weapon of step three for the
 *  way you go (ways.js), '&3' = the same for any way of any class. A creature that can be tamed also drops its own lure */
export const BEASTS = {
  slime: b(1, 'สไลม์', 'home', [['jelly', 0.65], ['berry', 0.14], ['wrap', 0.03]]),
  boar: b(3, 'หมูป่าเขี้ยวตัน', 'home', [['meat', 0.45], ['tusk', 0.5], ['berry', 0.15], ['straw', 0.03]]),
  wasp: b(4, 'ต่อเหล็กไน', 'home', [['goggles', 0.09, 14], ['honey', 0.4]]),
  crab: b(6, 'ปูหินชายฝั่ง', 'home', [['claw', 0.55], ['berry', 0.1], ['grass', 0.04]]),
  goblin: b(7, 'ก๊อบลินปล้น', 'home', [['knuckle', 0.14, 8], ['bandit', 0.08, 16], ['bell', 0.03], ['*1', 0.03], ['herb', 0.3], ['berry', 0.2], ['lamp', 0.03]]),
  shade: b(9, 'อัศวินเงา', 'home', [['crystal', 0.1, 12], ['amulet', 0.04], ['*1', 0.04], ['shard', 0.5], ['honey', 0.1], ['lamp', 0.04]]),
  king: b(5, 'ราชาสไลม์', 'home', [['crown', 0.6, 2], ['lolly', 0.6, 2], ['jelly', 1, 0, 5], ['honey', 1, 0, 2], ['lslime', 0.5], ['eslime', 0.25], ['sunlamp', 0.04], ['fairywing', 0.03, 30]], 1),
  golem: { ...b(10, 'โกเลมผู้พิทักษ์', 'home', [['crystal', 0.25, 4], ['amulet', 0.2, 5], ['*1', 0.35], ['ore', 1, 0, 3], ['core', 0.2], ['ecrab', 0.03], ['lamp', 0.12], ['mechwing', 0.01]]), mini: true },
  monolith: b(15, 'โกเลมบรรพกาล', 'home', [['crystal', 0.6, 2], ['amulet', 0.4, 3], ['*1', 0.6], ['*2', 0.35], ['ore', 1, 0, 6], ['core', 0.7], ['ecrab', 0.12], ['sunlamp', 0.07], ['mechwing', 0.05, 20]], 1),
  shroom: b(11, 'เห็ดพิษเดินดิน', 'forest', [['cap', 0.08, 18], ['fungus', 0.5], ['ore', 0.22], ['frog', 0.006]]),
  spider: b(13, 'แมงมุมใยมรณะ', 'forest', [['*2', 0.012], ['herb', 0.35], ['ore', 0.25], ['honey', 0.1], ['lamp', 0.04]]),
  steed: b(14, 'ม้านิลมังกร', 'forest', [['herb', 0.4], ['honey', 0.2], ['ore', 0.2], ['*2', 0.012]]),
  stump: b(15, 'ตอไม้เฝ้าป่า', 'forest', [['@2', 0.06, 22], ['*2', 0.02], ['ore', 0.35], ['fungus', 0.3]]),
  treant: b(18, 'ผู้เฒ่าแห่งพงไพร', 'forest', [['@2', 0.7, 2], ['*2', 0.6], ['ore', 1, 0, 6], ['herb', 1, 0, 4], ['core', 0.8], ['esteed', 0.08], ['sunlamp', 0.08], ['leafwing', 0.05, 20]], 1),
  scorpion: b(19, 'แมงป่องทราย', 'desert', [['shades', 0.08, 18], ['*2', 0.02], ['chili', 0.3], ['ore', 0.28]]),
  mummy: b(21, 'มัมมี่ผ้าพัน', 'desert', [['topper', 0.04], ['*2', 0.022], ['ore', 0.3], ['honey', 0.1], ['core', 0.03], ['lamp', 0.05]]),
  cactus: b(23, 'กระบองเพชรคลั่ง', 'desert', [['chili', 0.45], ['*2', 0.024], ['ore', 0.28], ['core', 0.03], ['cowboy', 0.006]]),
  elephant: b(24, 'ช้างศึกทะเลทราย', 'desert', [['berry', 0.4], ['herb', 0.3], ['ore', 0.3], ['core', 0.04], ['*2', 0.024]]),
  worm: b(26, 'ราชันหนอนทราย', 'desert', [['*2', 0.9], ['shades', 0.6, 2], ['meat', 1, 0, 5], ['ore', 1, 0, 8], ['core', 1], ['eelephant', 0.08], ['sunlamp', 0.1], ['clockwing', 0.05, 20]], 1),
  wolf: b(27, 'หมาป่าหิมะ', 'snow', [['wolf', 0.08, 18], ['plume', 0.03], ['meat', 0.4], ['ore', 0.28], ['core', 0.03]]),
  frost: b(29, 'ภูตเหมันต์', 'snow', [['flake', 0.5], ['*3', 0.01], ['ore', 0.25], ['honey', 0.1], ['core', 0.04]]),
  yeti: b(31, 'เยติ', 'snow', [['@3', 0.06, 22], ['*3', 0.014], ['viking', 0.03], ['meat', 0.35], ['flake', 0.25], ['ore', 0.3], ['core', 0.05], ['lamp', 0.05]]),
  mammoth: b(34, 'แมมมอธศึก', 'snow', [['@3', 0.7, 2], ['*3', 0.5], ['viking', 0.4, 3], ['meat', 1, 0, 6], ['ore', 1, 0, 8], ['core', 1, 0, 2], ['ewolf', 0.1], ['sunlamp', 0.12], ['frostwing', 0.05, 20]], 1),
  salamander: b(35, 'ซาลาแมนเดอร์', 'volcano', [['fangs', 0.08, 18], ['*3', 0.012], ['chili', 0.4], ['meat', 0.25], ['ore', 0.3], ['core', 0.05]]),
  imp: b(37, 'ภูตเพลิง', 'volcano', [['*3', 0.014], ['chili', 0.35], ['ore', 0.35], ['honey', 0.1], ['core', 0.05], ['devil', 0.003]]),
  turtle: b(39, 'เต่าภูเขาไฟ', 'volcano', [['@4', 0.06, 22], ['*4', 0.008], ['meat', 0.35], ['ore', 0.45], ['core', 0.06]]),
  dragon: b(40, 'มังกรปีกเพลิง', 'volcano', [['chili', 0.4], ['ore', 0.4], ['core', 0.09], ['*4', 0.01], ['lamp', 0.05]]),
  drake: b(42, 'มังกรเพลิงนิรันดร์', 'volcano', [['dragon', 0.6, 2], ['@4', 0.7, 2], ['*4', 0.4], ['heart', 0.35, 3], ['ore', 1, 0, 8], ['core', 1, 0, 3], ['edragon', 0.06], ['sunlamp', 0.14], ['dragonwing', 0.04, 22], ['phoenixwing', 0.04, 22]], 1),
  skeleton: b(43, 'โครงกระดูกนักรบ', 'graveyard', [['bone', 0.08, 18], ['*4', 0.008], ['shard', 0.4], ['ore', 0.3], ['core', 0.06]]),
  ghost: b(45, 'วิญญาณโหยหวน', 'graveyard', [['*4', 0.01], ['flake', 0.3], ['honey', 0.2], ['ore', 0.3], ['core', 0.07]]),
  bat: b(46, 'ค้างคาวโลหิต', 'graveyard', [['plume', 0.04], ['*4', 0.01], ['berry', 0.3], ['ore', 0.28], ['core', 0.06]]),
  mare: b(47, 'อาชาวิญญาณ', 'graveyard', [['shard', 0.4], ['ore', 0.35], ['core', 0.09], ['honey', 0.15], ['*4', 0.01], ['lamp', 0.05]]),
  warlock: b(48, 'นักเวทเงา', 'graveyard', [['%1', 0.03, 34], ['@5', 0.05, 26], ['*5', 0.006], ['halo', 0.02], ['ore', 0.35], ['honey', 0.15], ['core', 0.08]]),
  lich: b(52, 'ราชาลิชผู้ไร้กาล', 'graveyard', [['%1', 0.5, 2], ['&1', 0.25], ['@5', 0.7, 2], ['*5', 0.35], ['halo', 0.4, 3], ['ore', 1, 0, 10], ['honey', 1, 0, 3], ['core', 1, 0, 4], ['emare', 0.06], ['sunlamp', 0.16], ['fallenwing', 0.05, 20]], 1),
};
for (const p of FAR) for (const k in p.who) { const [lv, name, drops, boss] = p.who[k]; BEASTS[k] = b(lv, name, p.id, drops, boss); }
/** the spoil of a land between the lands: every creature that lives nowhere else leaves it behind */
for (const land in SPOILS) { const p = FAR.find(p => p.id === land), id = SPOILS[land][1]; for (const k in p.who) BEASTS[k].drops.push([id, 0.3]); ITEMS[id].from = `${Object.values(p.who).map(w => `${w[1]} เลเวล ${w[0]}`).join(' ')} เฉพาะใน${p.name}`; }
for (const k in WHO) { const [lv, name, land, drops] = WHO[k]; BEASTS[k] = { ...b(lv, name, land, drops), mini: true }; }
/** what only bosses had before, some of the mini-bosses carry, too: the card of the thing says so */
for (const id in ITEMS) { const L = MINI.filter(k => WHO[k][3].some(q => q[0] === id)); if (L.length && ITEMS[id].slot && !ITEMS[id].cls && typeof ITEMS[id].from === 'string') { const who = L.map(k => `${WHO[k][1]} เลเวล ${WHO[k][0]}`).join(' กับ'); ITEMS[id].from += ITEMS[id].from ? ` และมินิบอส${who}` : `มินิบอส${who}`; } }
/** armour and the like: who carries it is written beside the thing itself */
const SOLD = { smith: 'ช่างตีเหล็กในเมืองธารศิลา', house: 'ห้องเสื้อแพรพลอยในเมืองธารศิลา', guild: 'ร้านกิลด์ ใช้เหรียญกิลด์แลก' };
for (const id in GEAR) { const { drops, shop } = GEAR[id]; for (const [k, p, sure] of drops) BEASTS[k].drops.push(sure ? [id, p, sure] : [id, p]); const L = drops.map(([k]) => `${BEASTS[k].name} เลเวล ${BEASTS[k].lv}`); ITEMS[id].from = [shop && SOLD[shop], ...L].filter(Boolean).reduce((s, q, i, A) => s + (!i ? '' : i === A.length - 1 ? ' และ' : ' ') + q, ''); const [to, of] = SPOILS[ITEMS[id].own] || []; if (to === id) ITEMS[id].from += ` หรือนำ${ITEMS[of].name} ${ITEMS[of].need} ชิ้นไปให้ช่างตีเหล็กในเมืองธารศิลาทำ`; }
/** the oil that gives a weapon an element comes from creatures of that element */
for (const id in COATS) for (const k in BEASTS) if (kindOf(k).el === COATS[id] || (COATS[id] === 'holy' && kindOf(k).race === 'undead')) BEASTS[k].drops.push([id, BEASTS[k].boss ? 0.5 : BEASTS[k].mini ? 0.3 : 0.02]);
/** how much rarer than written above the things are that one goes hunting for: [how often, how many misses until it is sure]. What is of use every
 *  day, what an errand asks for and what always falls stays as it is */
const RARER = { foe: [0.5, 2], great: [0.6, 1.7], pet: [0.5, 2], core: [0.6, 1] };
for (const k in BEASTS) { const B = BEASTS[k]; B.drops = B.drops.map(([q, p, sure = 0, n = 1]) => {
  const I = ITEMS[q], w = !I || I.slot ? (B.boss || B.mini ? RARER.great : RARER.foe) : I.pslot || I.egg || I.lamp === 2 ? RARER.pet : q === 'core' && p < 1 ? RARER.core : null;
  return w ? [q, Math.round(p * w[0] * 1e5) / 1e5, Math.ceil(sure * w[1]), n] : [q, p, sure, n]; }); }
/** what the anvil needs falls everywhere, the better the stronger the foe; what makes the anvil kinder only great foes have */
for (const k in BEASTS) { const { lv, boss, mini, drops } = BEASTS[k], main = lv < 18 ? 'bronze' : lv < 36 ? 'lunar' : 'stellar';
  if (boss) drops.push([main, 1, 0, 5], ['aegis', 1, 0, 3], ['dragonite', 0.3]); else if (mini) drops.push([main, 1, 0, 3], ['aegis', 1, 0, 2], ['dragonite', 0.12]); else { if (lv < 18) drops.push(['bronze', 0.1]); if (lv >= 12 && lv < 40) drops.push(['lunar', 0.06]); if (lv >= 36) drops.push(['stellar', 0.035]); if (lv >= 5) drops.push(['aegis', 0.02]); }
  if (boss ? lv >= 40 : mini && lv >= 60) drops.push(['divinite', boss ? 0.07 : 0.025]); }
/** all of the above falls half as often, and it takes twice as many misses until a thing is sure. A pile that always falls stays sure and is half as large. The soul crystals come after this: their rate is fixed */
export const LEAN = 0.5; const lean = ([q, p, sure = 0, n = 1]) => p >= 1 && n > 1 ? [q, p, sure, Math.ceil(n * LEAN)] : [q, Math.round(p * LEAN * 1e6) / 1e6, Math.ceil(sure / LEAN), n];
for (const k in BEASTS) BEASTS[k].drops = BEASTS[k].drops.map(lean);
// ---- what is said here is final: no luck of the numbers above changes it
/** what tames a creature: one in a thousand from the smallest of them, one in five thousand from the greatest. A great foe that carries one has it ten times as often */
export const LURE = [0.001, 0.0002]; const tameLv = Object.values(PETS).map(p => p.lv); export const lureRate = lv => Math.round((LURE[0] - (LURE[0] - LURE[1]) * (lv - Math.min(...tameLv)) / (Math.max(...tameLv) - Math.min(...tameLv))) * 1e5) / 1e5;
/** What an ordinary foe carries that can be worn: one in a hundred at the most for the common grade, less the stronger the foe is, and every better grade is rarer than the one before it
 *  (shares). Whatever is rarer than that already stays as it is. What is sure after so many misses is so after three times as many as it takes on average */
export const WORN = [0.01, 0.004], wornMost = lv => WORN[0] - (WORN[0] - WORN[1]) * (lv - 1) / 119;
/** the ores of the anvil from an ordinary foe: about one in two hundred, the better the rarer */
export const ORED = { bronze: 0.006, lunar: 0.005, stellar: 0.004, aegis: 0.003 };
for (const k in BEASTS) { const B = BEASTS[k], big = B.boss || B.mini, most = Math.floor(wornMost(B.lv) / shares(B.lv)[0] * 1e6) / 1e6; B.drops = B.drops.map(([q, p, sure, n]) => { const I = ITEMS[q]; if (I?.lure) return [q, lureRate(PETS[I.lure].lv) * 10, 0, n]; if (big) return [q, p, sure, n]; if (ORED[q]) return [q, ORED[q], 0, n]; return (I && !I.slot && !I.pslot) || p <= most ? [q, p, sure, n] : [q, most, sure && Math.ceil(3 / most), n]; }); if (PETS[k]) B.drops.push([lure(k), lureRate(PETS[k].lv)]); }
/** what SP is made of: grapes from the weaker foes, blue herbs from the stronger ones, and empty bottles */
export const SAP = { grape: 0.16, azure: 0.08, flask: 0.1 };
for (const k in BEASTS) { const { lv, boss, mini, drops } = BEASTS[k]; if (boss || mini) { if (lv >= 25) drops.push(['azure', 1, 0, boss ? 6 : 3]); else drops.push(['grape', 1, 0, boss ? 6 : 4]); continue; } if (lv < 60) drops.push(['grape', lv < 40 ? SAP.grape : SAP.grape / 2]); if (lv >= 25) drops.push(['azure', lv < 60 ? SAP.azure : SAP.azure * 1.5]); drops.push(['flask', SAP.flask]); }
/** what heals: a bottle of the kind that is made for somebody of that level, a little nectar from the stronger ones, and what gives back half or all of both bars only from the great ones, or once in a long while */
export const CURE = { curefruit: [10, 0.05], cureleaf: [25, 0.05], curelotus: [40, 0.045], cureroot: [60, 0.04], curelily: [75, 0.035], curebloom: [90, 0.03], cureorchid: [105, 0.03], nectar: [60, 0.04], dew: 0.003 };
for (const k in BEASTS) { const { lv, boss, mini, drops } = BEASTS[k]; if (boss || mini) { if (lv >= 40) drops.push(boss ? ['dew', 1, 0, 2] : ['dew', 0.25]); if (lv >= 60) drops.push(['moonfruit', boss ? 0.35 : 0.04]); continue; } const id = Object.keys(CURE).filter(c => c.startsWith('cure') && lv >= CURE[c][0]).at(-1); if (!id) continue; drops.push([id, CURE[id][1]]); if (lv >= 60) drops.push(['nectar', CURE.nectar[1] * (lv < 90 ? 1 : 1.5)], ['dew', CURE.dew]); }
/** what a guild is founded with and what helps it most: now and then from an ordinary foe, often from the great ones */
export const OATH = { from: 10, foe: 0.002, mini: 0.25, boss: 0.5 };
for (const k in BEASTS) { const { lv, boss, mini, drops } = BEASTS[k]; if (lv >= OATH.from) drops.push(['oath', boss ? OATH.boss : mini ? OATH.mini : OATH.foe]); }
/** masks and what is held in the mouth: as seldom as a soul crystal, from whoever carries them. Wings: only from mini-bosses and bosses, a little more often. None of it is ever sure */
export const WINGED = { mini: 0.001, boss: 0.002 };
for (const k in BEASTS) BEASTS[k].drops = BEASTS[k].drops.map(d => prized(d[0]) ? [d[0], ITEMS[d[0]].wing ? BEASTS[k].boss ? WINGED.boss : WINGED.mini : SOUL_RATE] : d);
/** the boxes that nobody can look into (chest.js): from some of the ordinary foes, from every mini-boss and from every boss; the stronger a great foe, the more often. It is the same for everybody by hand; a clover helps */
export const BOXED = { foe: 0.003, most: 0.01, mini: [0.05, 0.15], boss: [0.15, 0.45] };
export const CARRIERS = ['goblin', 'hare', 'steed', 'meerkat', 'mummy', 'yeti', 'otter', 'imp', 'crow', 'seahorse', 'warlock', 'lampghost', 'monkey', 'pirate', 'hermit', 'jadelizard', 'siren', 'moth', 'angler', 'cocoon', 'reaper', 'seadrake', 'scarab', 'djinn', 'acolyte', 'skybow', 'orcseer', 'evileye'];
/** what is in a box goes by who opens it, so somebody far above the foe finds one less often: all of the chance up to `from` levels above it, then less by `by` a level, never under `least` */
export const BELOW = { from: 15, by: 0.036, least: 0.1 }, boxShare = (lv, foe) => Math.max(BELOW.least, Math.min(1, 1 - (lv - foe - BELOW.from) * BELOW.by));
const boxRate = ([a, b], lv) => Math.round((a + (b - a) * lv / 120) * 100) / 100;
for (const k in BEASTS) { const { lv, boss, mini, drops } = BEASTS[k]; if (boss) drops.push(['boxviolet', boxRate(BOXED.boss, lv)]); else if (mini) drops.push(['boxblue', boxRate(BOXED.mini, lv)]); else if (CARRIERS.includes(k)) drops.push(['boxgift', k === 'hermit' ? BOXED.most /* it lives in a treasure chest */ : BOXED.foe]); }
/** the crate with a lure in it: every foe there is has it, hardly any gives it away. As seldom as the commonest lure from an ordinary one */
export const CRATE = { foe: 0.001, mini: 0.01, boss: 0.02 };
for (const k in BEASTS) { const { boss, mini, drops } = BEASTS[k]; drops.push(['boxlure', CRATE[boss ? 'boss' : mini ? 'mini' : 'foe']]); }
const cent = p => +(p * 100).toFixed(3);
/** the dress of a boss: from that boss alone, never sure, and nothing above changes how seldom */
for (const k of LAIRS) for (const [id, p] of fallsFrom(k)) { BEASTS[k].drops.push([id, p]); ITEMS[id].from = `${BEASTS[k].name} เลเวล ${BEASTS[k].lv} เท่านั้น โอกาส ${cent(p)}% ต่อตัว`; }
for (const id in WAS) ITEMS[id].from = `ช่างตีเหล็กในเมืองธารศิลาหลอมจาก${ITEMS[WAS[id]].name} ต้องใช้ไฟหลอมเทวะ`;
for (const id in ITEMS) if (prized(id) && !ITEMS[id].boxed) { const L = Object.values(BEASTS).filter(q => q.drops.some(d => d[0] === id)), I = ITEMS[id]; I.from = !L.length ? 'ผู้เล่นที่มีอยู่แล้ว ตอนนี้ไม่มีมอนสเตอร์ตัวไหนทำตก' : I.from + (I.wing ? ` โอกาส${[['มินิบอส', L.some(q => q.mini), WINGED.mini], ['บอส', L.some(q => q.boss), WINGED.boss]].filter(q => q[1]).map(q => ` ${q[0]} ${cent(q[2])}%`).join('')} ต่อตัว` : ` โอกาส ${cent(SOUL_RATE)}% ต่อตัว`); }
/** and every one of them its own soul crystal, all but never */
for (const k in BEASTS) { const { lv, name, boss, mini } = BEASTS[k], id = soul(k); BEASTS[k].drops.push([id, SOUL_RATE]); Object.assign(ITEMS[id], { name: 'ผลึกวิญญาณ' + name, tag: name, great: boss ? 2 : mini ? 1 : 0, from: `${name} เลเวล ${lv} โอกาส ${+(SOUL_RATE * 100).toFixed(3)}% ต่อตัว`, worth: Math.round((20000 + lv * 1200) * (boss ? 5 : mini ? 3 : 1)) }); }
export const BEAST = Object.keys(BEASTS), REST = [['ore', 0.28], ['berry', 0.12], ['grape', 0.3], ['flask', 0.2]].map(lean), LAIR = [['ore', 1, 0, 8], ['honey', 1, 0, 2], ['core', 1]].map(lean);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const dropsOf = (kind, boss) => own(BEASTS, kind) ? BEASTS[kind].drops : boss ? LAIR : REST;

/** how the grades are shared out for something that falls from a creature of level lv. Better grades need stronger creatures and get rarer
 *  and rarer; from an ordinary foe every grade is clearly rarer than the one before it. A boss is three times as generous and one grade ahead, a mini-boss (boss = 'mini') twice as generous. Adds up to 1 */
export function shares(lv, boss, luck = 1) { const o = [0, 0, 0, 0, 0], small = boss === 'mini'; let all = 0; if (small) boss = false; for (let g = 1; g < GRADES.length; g++) { if (lv < GRADES[boss ? g - 1 : g].from && !(boss && g === 1)) continue; o[g] = Math.min(boss || small ? g > 1 ? o[g - 1] * 0.8 : 0.45 : g > 1 ? o[g - 1] * 0.5 : 0.3, GRADES[g].share * (1 + lv / 80) * (boss ? 3 : small ? 2 : 1) * luck); all += o[g]; } if (all > 0.92) { for (let g = 1; g < 5; g++) o[g] *= 0.92 / all; all = 0.92; } o[0] = 1 - all; return o; }
/** what falls from the god of all bosses is never worse than this grade */
export const LOWEST = { zenith: 2 };
export function rollGrade(lv, boss, luck, rnd) { const s = shares(lv, boss, luck); let r = rnd(); for (let g = s.length - 1; g > 0; g--) if ((r -= s[g]) < 0) return g; return 0; }
/** the coins it carries: [least, most] */
export const coins = (lv, boss) => { const m = 3 + lv * 1.7; return boss === 'mini' ? [Math.round(m * 6), Math.round(m * 9)] : boss ? [Math.round(m * 16), Math.round(m * 24)] : [Math.ceil(m * 0.6), Math.round(m * 1.4)]; };

/** for the book of monsters: [{ id, what: 'own' | 'any' | null, tier, p, n, grades: [five chances] | null }], p and grades in 0..1 */
export function page(kind) { const B = BEASTS[kind]; return B.drops.map(([q, p, , n = 1]) => { const what = { '@': 'own', '*': 'any', '%': 'way', '&': 'anyway', '^': 'god', '!': 'anygod' }[q[0]] || null, tier = +q[1] || 0; return { id: what ? null : q, what, tag: q, tier, p, n, grades: what || graded(q) ? shares(B.lv, B.boss || (B.mini && 'mini')).map((s, g, S) => p * (g < (LOWEST[kind] || 0) ? 0 : g === LOWEST[kind] ? S.slice(0, g + 1).reduce((a, b) => a + b) : s)) : null }; }).sort((a, b1) => b1.p - a.p); }
/** who drops it, and how often one of them does: [[kind, chance, which grades], ...], the best first. own = only somebody of that class (or way) gets it from there.
 *  any = for somebody who does not go the way of this weapon: only what falls for everybody */
export function droppers(id, any) {
  const I = ITEMS[id], L = []; for (const k of BEAST) for (const q of page(k)) {
    const p = q.id === id ? q.p : I.slot !== 'arm' ? 0 : q.what === 'own' ? I.cls !== 'novice' && !I.way && JOBS[I.cls]?.arms[q.tier - 1] === id ? q.p : 0 : q.what === 'any' ? !I.way && JOBS[I.cls]?.arms[q.tier - 1] === id ? q.p / JOB.length : 0 : q.what === 'way' ? !any && I.way && I.step === q.tier ? q.p : 0 : q.what === 'anyway' ? I.way && I.step === q.tier ? q.p / 15 : 0 : q.what === 'god' ? I.god ? q.p : 0 : q.what === 'anygod' ? I.god ? q.p / JOB.length : 0 : 0;
    if (p) { const old = L.find(r => r[0] === k); if (old) old[1] = 1 - (1 - old[1]) * (1 - p); else L.push([k, p, q.grades]); } }
  return L.sort((a, b) => b[1] - a[1] || BEASTS[a[0]].lv - BEASTS[b[0]].lv); }
export { ITEMS, tame };
