// The three boxes nobody can look into before they are opened: one from some of the ordinary foes, one from mini-bosses, one from bosses. What is in them, how
// likely it is, and what happens when one is opened. Rules only: the window is coffer.js, who carries a box stands in bestiary.js (BOXED).
//
// A box holds exactly one thing (or one heap). Which kind of thing it is stands in TABLE, in shares that add up to 1; which thing of that kind goes by the level of
// whoever opens it, for any class: what one cannot use somebody else can. Grades are shared out as they are for what falls from the carrier of the box.
// Never in a box: soul crystals (they have one rate for everybody), what belongs to a single land, what only Gods wear, what the shop for diamonds has, presents of the owner. The one exception
// are the ticket for boring a hole and the fire of the Gods: the best box has them too, and they stay with whoever finds them, as if they had been bought.
import { ITEMS, IDS, FULL, split, join, price, prized } from './wares.js';
import { shares, rollGrade, BEASTS, lureRate } from './bestiary.js';
import { PETS } from './pets.js';
import { pocket } from './trade.js';
import { mark, tellOf } from './ledger.js';

/** as = whose grades it has; hole = how many of the things to wear in it have a hole for a crystal; low, high = how far below and above his own level they may be */
export const BOXES = {
  boxgift: { as: false, hole: 0.1, low: 25, high: 2, hat: 5000, wing: 20 },
  boxblue: { as: 'mini', hole: 0.15, low: 15, high: 6, hat: 20000, wing: 65 },
  boxviolet: { as: true, hole: 0.2, low: 12, high: 10, hat: 60000, wing: 120 },
};
export const BOX = Object.keys(BOXES);
/** and the crate: one lure of any of the foes that can be caught, the same for everybody, the rarer ones less often. No secret beyond which one it is, so it stands beside the three */
export const CRATE = 'boxlure', ALL = [...BOX, CRATE], isBox = id => typeof id === 'string' && ALL.includes(id); BOXES[CRATE] = { as: false, hole: 0, low: 0, high: 0, hat: 0, wing: 0 };
/** so many at once at the most */
export const AT_ONCE = 10;

/** what kinds of things there are: [what the window calls it, a picture for it] */
export const KINDS = {
  boxwing: ['ปีกที่มีเฉพาะในกล่อง', 'riverwing'], wing: ['ปีก', 'leafwing'], face: ['หน้ากากและของที่ปาก', 'goggles'], divine: ['แร่เทวะ', 'divinite'], dragon: ['แร่มังกร', 'dragonite'], bore: ['ตั๋วเจาะรู', 'borer'], flame: ['ไฟหลอมเทวะ', 'godflame'], arm: ['อาวุธ', 'iron'], gear: ['หมวก เกราะ โล่ ผ้าคลุม รองเท้า และเครื่องประดับ', 'chainmail'],
  chic: ['หมวกแฟชั่น', 'beanie'], oath: ['ผลึกพันธสัญญา', 'oath'], box: ['กล่องสุ่ม', 'boxblue'], egg: ['ไข่คู่หู', 'eslime'], pet: ['อุปกรณ์คู่หูและตะเกียง', 'bell'], lure: ['ของล่อมอนสเตอร์', 'lslime'],
  ore: ['แร่ตีบวก', 'lunar'], coat: ['น้ำมันเคลือบอาวุธ', 'coatfire'], food: ['ยาและอาหาร', 'cureleaf'], stuff: ['วัสดุและวัตถุดิบ', 'jelly'] };
/** how likely each kind is, the rarest first */
export const TABLE = {
  boxgift: { boxwing: 0.0001, wing: 0.0001, face: 0.0005, egg: 0.004, oath: 0.006, box: 0.01, chic: 0.02, pet: 0.02, lure: 0.03, arm: 0.03, gear: 0.0394, coat: 0.06, ore: 0.15, stuff: 0.29, food: 0.3399 },
  boxblue: { boxwing: 0.001, wing: 0.001, face: 0.002, dragon: 0.006, egg: 0.008, oath: 0.015, box: 0.02, pet: 0.022, lure: 0.026, chic: 0.04, coat: 0.05, ore: 0.12, stuff: 0.14, food: 0.15, arm: 0.17, gear: 0.229 },
  boxviolet: { boxwing: 0.003, divine: 0.003, wing: 0.003, face: 0.005, box: 0.01, egg: 0.01, dragon: 0.024, oath: 0.03, pet: 0.025, flame: 0.02, bore: 0.04, chic: 0.07, food: 0.08, ore: 0.13, arm: 0.26, gear: 0.287 },
  boxlure: { lure: 1 },
};

/** the last row that somebody of level lv has reached */
const upTo = (lv, L) => L.filter(q => lv >= q[0]).at(-1)[1], pick = (L, rnd) => L[Math.min(L.length - 1, Math.floor(rnd() * L.length))];
/** one of them by its weight: L = [[thing, weight], ...] */
export function draw(L, rnd) { let r = rnd() * L.reduce((s, q) => s + q[1], 0); for (const q of L) if ((r -= q[1]) < 0) return q[0]; return L.at(-1)[0]; }

const LOOSE = IDS.filter(id => { const I = ITEMS[id]; return I.slot && !I.god && !I.legend && !I.own && !I.bound && !I.cash && !I.event && !I.pro && !I.pact && !I.lair && !I.plain; });
const ARMS = LOOSE.filter(id => ITEMS[id].slot === 'arm'), GEARS = LOOSE.filter(id => ITEMS[id].slot !== 'arm' && !ITEMS[id].fashion && !prized(id) && id !== 'grass'), CHIC = LOOSE.filter(id => ITEMS[id].fashion);
/** what a foe carries still: what nobody gets any more is not in a box either */
const FOUND = new Set(Object.values(BEASTS).flatMap(b => b.drops.map(d => d[0]))), PRIZED = LOOSE.filter(id => prized(id) && FOUND.has(id)), WINGS = PRIZED.filter(id => ITEMS[id].wing), ALONE = LOOSE.filter(id => ITEMS[id].boxed), FACES = PRIZED.filter(id => !ITEMS[id].wing);
/** those near his level; if there are none, the nearest ones */
function near(L, lv, B) { const N = L.filter(id => ITEMS[id].lv >= lv - B.low && ITEMS[id].lv <= lv + B.high); if (N.length) return N; const far = id => Math.abs(ITEMS[id].lv - lv), d = Math.min(...L.map(far)); return L.filter(id => far(id) === d); }

/** what may come out of a box for one kind of thing: [[id, how many, weight], ...] */
export function pool(box, kind, lv) {
  const B = BOXES[box], n = box === 'boxviolet' ? 2 : 1, even = L => L.map(id => [id, 1, 1]), cure = upTo(lv, [[1, 'curefruit'], [20, 'cureleaf'], [40, 'curelotus'], [60, 'cureroot'], [75, 'curelily'], [90, 'curebloom'], [105, 'cureorchid']]);
  switch (kind) {
    /* the dearer a pair of wings, the rarer */ case 'wing': return WINGS.filter(id => ITEMS[id].lv <= B.wing).map(id => [id, 1, 1e4 / price(id)]);
    case 'boxwing': return ALONE.map(id => [id, 1, 1]);
    case 'face': return FACES.map(id => [id, 1, 1]);
    case 'divine': return [['divinite', 1, 1]]; case 'dragon': return [['dragonite', 1, 1]]; case 'oath': return [['oath', n, 1]]; case 'bore': return [['borer', 1, 1]]; case 'flame': return [['godflame', 1, 1]];
    case 'arm': return even(near(ARMS, lv, B)); case 'gear': return even(near(GEARS, lv, B)); case 'chic': return even(CHIC.filter(id => price(id) <= B.hat));
    case 'box': return box === 'boxgift' ? [['boxgift', 2, 6], ['boxblue', 1, 3.6], ['boxviolet', 1, 0.4]] : box === 'boxblue' ? [['boxgift', 3, 8], ['boxviolet', 1, 2]] : [['boxblue', 2, 1]];
    case 'egg': return IDS.filter(id => ITEMS[id].egg).map(id => [id, 1, 400 / price(id)]);
    case 'pet': return [...IDS.filter(id => ITEMS[id].pslot).map(id => [id, 1, 1]), ['lamp', 3, 2], ['sunlamp', 1, box === 'boxviolet' ? 6 : 1]];
    case 'lure': if (box === CRATE) return IDS.filter(id => ITEMS[id].lure).map(id => [id, 1, Math.round(lureRate(PETS[ITEMS[id].lure].lv) * 1e5)]); return IDS.filter(id => ITEMS[id].lure).map(id => [id, 1, PETS[ITEMS[id].lure].lv <= lv + 5 ? 3 : 1]);
    case 'ore': { const main = upTo(lv, [[1, 'bronze'], [15, 'lunar'], [40, 'stellar']]), m = box === 'boxgift' ? 1 : box === 'boxblue' ? 2 : 4; return [[main, main === 'stellar' ? m : 2 * m, 7], ['aegis', m, 3]]; }
    case 'coat': return ['coatfire', 'coatwater', 'coatwind', 'coatearth'].map(id => [id, 1, 2]).concat([['coatholy', 1, 1]]);
    case 'food': return box === 'boxviolet' ? [['dew', 2, 6], ['nectar', 10, 6], ['elixir', 5, 4], ['draught', 3, 3], ['feast', 1, 2], ['moonfruit', 1, 1]]
      : [['berry', 10, 4], ['honey', 6, 3], [cure, box === 'boxblue' ? 12 : 6, 6], ['vial', box === 'boxblue' ? 6 : 3, 3], ...['skewer', 'soup', 'pancake', 'crabrice'].map(id => [id, 1, 1]), ...(box === 'boxblue' ? [['nectar', 4, 2], ['dew', 1, 1]] : [])];
    case 'stuff': return [['jelly', 6, 2], ['tusk', 4, 2], ['claw', 4, 2], ['shard', 3, 2], ['ore', 4, 2], ['core', 1, 1], ['grape', 6, 3], ['azure', 4, 2], ['flask', 5, 2], ...['meat', 'fungus', 'herb', 'chili', 'flake', 'flour', 'egg', 'spice'].map(id => [id, 5, 0.6])];
  }
  return []; }

/** one box, opened by somebody of level lv: { kind, key, n } */
export function look(box, lv, rnd) {
  const kind = draw(Object.entries(TABLE[box]), rnd), L = pool(box, kind, lv), q = draw(L.map(e => [e, e[2]]), rnd), I = ITEMS[q[0]], B = BOXES[box];
  return I.slot || I.pslot || I.egg ? { kind, key: join(q[0], rollGrade(lv, B.as, 1, rnd), 0, [], '', rnd() >= B.hole), n: 1 } : { kind, key: q[0], n: q[1] }; }

/** is it something everybody should hear of */
export const grand = key => { const [id, g] = split(key), I = ITEMS[id]; return !!I && (g >= 4 && !!I.slot || prized(id) || I.boost > 0.15); };

/** opens n boxes: [{ kind, key, n, home: true = it went into the storehouse }], or words why not. Whoever asks has made sure that he has them */
export function unbox(t, box, n, lv, rnd) {
  if (!isBox(box) || !(t.bag[box] >= n)) return null; const out = []; if (!(t.bag[box] -= n)) delete t.bag[box];
  /* what neither the bag nor the storehouse can hold is no find: it is drawn again */ const fits = q => (t.bag[q.key] || 0) + q.n <= FULL || (t.store[q.key] || 0) + q.n <= FULL;
  for (let i = 0; i < n; i++) { let q = look(box, lv, rnd); for (let k = 0; k < 200 && !fits(q); k++) q = look(box, lv, rnd); const have = t.bag[q.key] || 0, full = have + q.n > FULL && (t.store[q.key] || 0) + q.n <= FULL; if (full) { t.store[q.key] = (t.store[q.key] || 0) + q.n; q.home = true; tellOf(t, { why: 'home', got: { [q.key]: q.n } }); } else if (pocket(t, q.key, q.n)) q.home = true; out.push(q); }
  mark(t, 'box'); return out; }

/** for the window and the book: [[kind, its chance, what may come out], ...], the likeliest first */
export const inside = (box, lv) => Object.entries(TABLE[box]).sort((a, b) => b[1] - a[1]).map(([k, p]) => [k, p, pool(box, k, lv).map(q => q[0])]);
/** how the grades of the things to wear in it are shared out: five numbers */
export const gradesOf = (box, lv) => shares(lv, BOXES[box].as);

