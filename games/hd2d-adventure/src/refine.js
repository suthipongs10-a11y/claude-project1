// The anvil: how likely every plus is, which ore it takes, how old scrap becomes ore, and soul crystals that go into a thing for good.
// Numbers only, like items.js. A blow can miss, and then ore and coins are gone, but nothing ever breaks.
import { ITEMS, IDS, SLOTS, FULL, item, split, join, give, take, base, valid, price, sockets, souls, shut, hole, prized, spare, SPOILS } from './wares.js';
import { BECOMES, piecesOf } from './trophies.js';
import { SOULS, soul } from './souls.js';
import { mark } from './ledger.js';

/** the chance of +1, +2 ... +10: weapons of level 1 to 4, and a = everything else that is worn */
export const RATE = {
  1: [1, 1, 1, 1, 1, 1, 1, 0.6, 0.4, 0.19],
  2: [1, 1, 1, 1, 1, 1, 0.6, 0.4, 0.2, 0.19],
  3: [1, 1, 1, 1, 1, 0.6, 0.5, 0.2, 0.2, 0.19],
  4: [1, 1, 1, 1, 0.6, 0.4, 0.4, 0.2, 0.2, 0.09],
  a: [1, 1, 1, 1, 0.6, 0.4, 0.4, 0.2, 0.2, 0.09],
};
/** from which level on a weapon counts as one of level 2, 3 and 4 */
export const STEPS_UP = [18, 40, 70];
/** the row of RATE a thing belongs to: '1'..'4', 'a', or '' when it cannot be refined */
export const rowOf = key => { const I = item(key); return !I?.slot || I.slot === 'ring' ? '' : I.slot === 'arm' ? String(1 + STEPS_UP.filter(l => I.lv >= l).length) : 'a'; };
export const rowName = key => { const r = rowOf(key); return r === 'a' ? 'เครื่องสวมใส่' : r ? `อาวุธเลเวล ${r}` : ''; };
export const ORES = IDS.filter(id => ITEMS[id].ore), BOOSTS = IDS.filter(id => ITEMS[id].boost), oreFor = key => { const r = rowOf(key); return ORES.find(id => ITEMS[id].ore.includes(r)) || null; };
/** from +7 on the smith asks for more, step by step (the tries for +7, +8, +9, +10): there the coins of whoever has enough of them go. The chances are not touched by it */
export const STEEP = [3, 5, 8, 12];
/** what the next plus takes: { ore: its id, cost: how many, gold, base: the chance by itself, luck: with the boost in it }, null at +10. A blacksmith pays half.
 *  boost = the id of a special ore that goes into the fire as well */
export function quote(t, key, boost = null) { const [id, , p] = split(key), r = rowOf(key); if (!r || p >= 10) return null; const I = ITEMS[id], me = t.job === 'merchant' && t.adv, b = RATE[r][p]; return { ore: oreFor(key), cost: 1, gold: p < 3 ? 0 : Math.round((20 + I.lv * 5) * (p - 1) * (STEEP[p - 6] || 1) * (me ? 0.5 : 1)), base: b, luck: Math.min(1, Math.round((b + (ITEMS[boost]?.boost || 0)) * 1000) / 1000) }; }
/** why it cannot be done now, in words; '' = it can */
export function whyForge(t, key, boost = null) { const q = quote(t, key, boost); return !q || !t.bag[key] ? 'ตีบวกไม่ได้แล้ว' : (t.bag[q.ore] || 0) < q.cost ? `${ITEMS[q.ore].name}ไม่พอ` : boost && !(ITEMS[boost]?.boost && t.bag[boost]) ? `ไม่มี${ITEMS[boost]?.name || 'แร่พิเศษ'}` : t.gold < q.gold ? 'เหรียญไม่พอ' : ''; }
/** one of these becomes something else, and where it is worn that is worn from now on */
function become(t, key, up) { take(t, key); give(t, up); for (const s of SLOTS) if (t[s] === key) t[s] = up; return up; }
/** { ok, key: what it is now, sure: it could not have failed }, or null = not possible */
export function forge(t, key, boost = null, rnd = Math.random) { if (whyForge(t, key, boost)) return null; const [id, g, p, S, m, no] = split(key), up = join(id, g, p + 1, S, m, no); if ((t.bag[up] || 0) >= FULL) return null; const q = quote(t, key, boost); take(t, q.ore, q.cost); if (boost && q.base < 1) take(t, boost); t.gold -= q.gold;
  if (rnd() >= q.luck) { mark(t, 'miss'); return { ok: false, key }; } become(t, key, up); mark(t, 'forge'); return { ok: true, key: up }; }

/** what a plus gives to something that is not a weapon (a weapon: four in a hundred more attack, see power): HP and a harder skin */
export const PLUS = { hearts: 0.05, def: 0.002 }, LESS = 0.6 /* armour, shields, cloaks and shoes: there are many places on a body */;

// ---- scrap into ore: [what comes out, what goes in ('' = any scrap from foes), how many]. Lunar is the end of it: the smith sells that without end, so whoever could melt it on into
// stellar and aegis bought himself every plus. Those two have to be won: from foes, great ones, boxes, crystals, or for the spoils in BLEND
export const SMELT = [['bronze', '', 5], ['lunar', 'bronze', 5]];
export const stuffOf = t => IDS.reduce((s, id) => s + (ITEMS[id].stuff ? t.bag[id] || 0 : 0), 0);
/** how many could be made. keep = { id: so many are wanted for something else and stay } */
export const canSmelt = (t, id, keep = {}) => { const r = SMELT.find(q => q[0] === id); if (!r) return 0; const have = r[1] ? t.bag[r[1]] || 0 : IDS.reduce((s, i) => s + (ITEMS[i].stuff ? Math.max(0, (t.bag[i] || 0) - (keep[i] || 0)) : 0), 0); return Math.min(FULL - (t.bag[id] || 0), Math.floor(have / r[2])); };
/** makes n of them; of scrap it takes what there is most of. false = not possible */
export function smelt(t, id, n = 1, keep = {}) { n = Math.floor(n); if (!(n > 0) || canSmelt(t, id, keep) < n) return false; const [, from, k] = SMELT.find(q => q[0] === id); let left = n * k; if (from) take(t, from, left); else while (left > 0) { const free = i => (t.bag[i] || 0) - (keep[i] || 0), s = IDS.filter(i => ITEMS[i].stuff && free(i) > 0).sort((a, b) => free(b) - free(a)), m = Math.min(left, Math.max(1, free(s[0]) - (s[1] ? free(s[1]) : 0))); take(t, s[0], m); left -= m; } give(t, id, n); mark(t, 'smelt'); return true; }

// ---- what the smith takes in part exchange: spoils that are good for nothing else by the heap, and coins for the coal
export const BLEND = { wild: { to: 'aegis', of: ['meat', 'flake', 'honey'], n: 50, gold: 450 }, core: { to: 'stellar', of: ['core'], n: 8, gold: 800 },
  /* and the piece of a land between the lands, for whoever brings enough of what its creatures leave behind (k = the piece itself). It costs a little more than it is worth: nobody lives on that */
  ...Object.fromEntries(Object.values(SPOILS).map(([to, of]) => [to, { to, of: [of], n: ITEMS[of].need, gold: Math.ceil((price(to) * 1.05 - ITEMS[of].need * price(of)) / 50) * 50, piece: true }])) };
/** the key of what comes out of it: the smith in town never makes a piece with a hole */
export const madeOf = k => shut(BLEND[k].to);
const loose = (t, q, keep) => q.of.reduce((s, i) => s + Math.max(0, (t.bag[i] || 0) - (keep[i] || 0)), 0);
/** how much of what goes into it he has */
export const blendOf = (t, k, keep = {}) => loose(t, BLEND[k], keep);
/** how many could be made: by the heap, by the purse and by the room there is */
export const canBlend = (t, k, keep = {}) => { const q = BLEND[k]; return !q ? 0 : Math.max(0, Math.min(FULL - (t.bag[madeOf(k)] || 0), Math.floor(loose(t, q, keep) / q.n), Math.floor(t.gold / q.gold))); };
/** makes n of them, of what there is most of first. false = not possible */
export function blend(t, k, n = 1, keep = {}) { n = Math.floor(n); if (!(n > 0) || canBlend(t, k, keep) < n) return false; const q = BLEND[k]; let left = n * q.n; while (left > 0) { const have = i => (t.bag[i] || 0) - (keep[i] || 0), s = q.of.filter(i => have(i) > 0).sort((a, b) => have(b) - have(a)), m = Math.min(left, Math.max(1, have(s[0]) - (s[1] ? have(s[1]) : 0))); take(t, s[0], m); left -= m; } t.gold -= n * q.gold; give(t, madeOf(k), n); mark(t, 'smelt'); return true; }

// ---- a hole for a crystal where there is none
// It takes a ticket (borer), which only the shop for diamonds and the best of the boxes have, and a lot of coins. It can fail: then both are gone, but the thing stays as it
// was, and the next try at a thing of the same row is likelier by AGAIN, until it cannot fail any more. So it is hard, and still everybody gets there in the end.
// t.bore = { row: how often it has failed since the last time it came off }, for each traveller.
export const DRILL = 'borer', AGAIN = 0.1;
/** by grade: how likely the first try is, and what the smith takes for each. n = all that is found and made, p = what is as rare as a crystal (prized: wings, masks, what is held in the mouth) */
export const BORE = { n: { luck: [0.5, 0.4, 0.3, 0.2, 0.15], gold: [20000, 40000, 80000, 160000, 300000] }, p: { luck: [0.3, 0.25, 0.2, 0.15, 0.1], gold: [40000, 80000, 160000, 320000, 600000] } };
/** can there be a hole in it at all? Not in what has one already, nor in what was meant to have none (solid) */
export const canBore = key => { const [id, , , , , no] = split(key); return !!id && no && hole(key) === 'shut'; };
export const boreRow = key => { const [id, g] = split(key); return (prized(id) ? 'p' : 'n') + g; };
/** the chance after so many failures */
export const boreLuck = (row, n = 0) => Math.min(1, Math.round((BORE[row[0]].luck[row[1]] + AGAIN * n) * 100) / 100);
/** { row, n: failures so far, base: the chance by itself, luck: the chance now, gold }, null = it cannot be bored */
export function quoteBore(t, key) { if (!canBore(key)) return null; const row = boreRow(key), n = Math.max(0, Math.min(9, Math.floor(t.bore?.[row]) || 0)); return { row, n, base: boreLuck(row), luck: boreLuck(row, n), gold: BORE[row[0]].gold[row[1]] }; }
/** why it cannot be done now, in words; '' = it can */
export function whyBore(t, key) { const q = quoteBore(t, key); return !q || !t.bag[key] ? 'ชิ้นนี้เจาะรูไม่ได้' : !t.bag[DRILL] ? `ไม่มี${ITEMS[DRILL].name}` : t.gold < q.gold ? 'เหรียญไม่พอ' : ''; }
/** { ok, key: what it is now, next: the chance of the next try after a failure }, or null = not possible */
export function bore(t, key, rnd = Math.random) { if (whyBore(t, key)) return null; const q = quoteBore(t, key), [id, g, p, , m] = split(key), up = join(id, g, p, [], m); if (!valid(up) || (t.bag[up] || 0) >= FULL) return null; take(t, DRILL); t.gold -= q.gold; const B = t.bore ||= {};
  if (rnd() >= q.luck) { B[q.row] = q.n + 1; mark(t, 'boremiss'); return { ok: false, key, next: boreLuck(q.row, q.n + 1) }; } delete B[q.row]; become(t, key, up); mark(t, 'bore'); return { ok: true, key: up }; }
// ---- the divine form of the hat of a boss
// The hat goes into the fire of the Gods (godflame: the shop for diamonds or the best of the boxes) together with another piece of the same dress, which is used up, cores, the finest ore and coins. It always
// comes off, and the grade, the plus, the crystal and whose mark it bears stay. What comes out may be sold and swapped like the hat itself.
export const FLAME = 'godflame';
/** { to: what it becomes, need: { what: how many }, gold } for the hat of a boss, or null */
export function quoteHallow(key) { const [id] = split(key); if (!id || !Object.hasOwn(BECOMES, id)) return null; const { lv } = ITEMS[id]; return { to: BECOMES[id], need: { [FLAME]: 1, core: 5 + Math.floor(lv / 5), dragonite: lv < 40 ? 1 : 2, ...(lv >= 80 ? { divinite: 1 } : {}) }, gold: Math.round(lv ** 1.5 * 4) * 100 }; }
/** the keys in the bag that may go into the fire with it: another piece of that dress, or the same hat once more, neither worn nor promised. The cheapest first */
export const offerings = (t, key) => { const I = item(key); return I?.lair && !I.rise ? Object.keys(t.bag).filter(k => { const id = base(k), q = ITEMS[id]; return !!q && (q.lair === I.lair && !q.rise || piecesOf(I.lair).includes(id)) && spare(t, k) > (k === key && !SLOTS.some(s => t[s] === key) ? 1 : 0); }).sort((a, b) => price(a) - price(b) || (a < b ? -1 : 1)) : []; };
/** why it cannot be done now, in words; '' = it can. gift = the key of the other piece */
export function whyHallow(t, key, gift) { const q = quoteHallow(key); if (!q || !t.bag[key]) return 'หลอมชิ้นนี้ไม่ได้'; if (!offerings(t, key).includes(gift)) return 'ต้องมีของอีก 1 ชิ้นจากชุดเดียวกัน'; for (const k in q.need) if ((t.bag[k] || 0) < q.need[k]) return `${ITEMS[k].name}ไม่พอ`; return t.gold < q.gold ? 'เหรียญไม่พอ' : ''; }
/** { key: what it is now }, or null = not possible */
export function hallow(t, key, gift) { if (whyHallow(t, key, gift)) return null; const q = quoteHallow(key), [, g, p, S, m, no] = split(key), up = join(q.to, g, p, S, m, no); if (!valid(up) || (t.bag[up] || 0) >= FULL) return null; take(t, gift); for (const k in q.need) take(t, k, q.need[k]); t.gold -= q.gold; become(t, key, up); mark(t, 'hallow'); return { key: up }; }
/** out of a save: only rows that there are */
export const keepBore = (t, q) => { const B = {}; for (const k in BORE) for (let g = 0; g < 5; g++) { const n = Math.max(0, Math.min(9, Math.floor(Number(q?.[k + g])) || 0)); if (n) B[k + g] = n; } if (Object.keys(B).length) t.bore = B; };

// ---- soul crystals
/** may this crystal go into this thing: '' = yes, else why not, in words */
export function whySet(t, key, gem) { const S = SOULS[item(gem)?.soul]; if (!S || !item(key)?.slot) return 'ใส่ไม่ได้'; if (!sockets(key)) return 'ชิ้นนี้ไม่มีรูใส่ผลึก'; if (S.slot !== item(key).slot) return 'คนละช่องสวมใส่'; if (souls(key).length >= sockets(key)) return 'ช่องผลึกเต็มแล้ว'; return !t.bag[key] || !t.bag[gem] ? 'ไม่มีในกระเป๋า' : ''; }
/** sets it; returns the new key of the thing, or null */
export function setSoul(t, key, gem) { if (whySet(t, key, gem)) return null; const [id, g, p, S, m] = split(key), up = join(id, g, p, [...S, item(gem).soul].sort(), m); if (!valid(up) || (t.bag[up] || 0) >= FULL) return null; take(t, gem); become(t, key, up); mark(t, 'set'); return up; }
/** A crystal stays where it was set. The smith knows how to get one out unharmed, but he does not do it: true here opens that again, at his anvil too */
export const PULL = false;
/** what he would take for it */
export const pullCost = kind => Math.round(price(soul(kind)) * 0.1 / 100) * 100;
/** gets the i-th crystal out: both are whole. Returns the new key of the thing, or null */
export function pullSoul(t, key, i = 0, open = PULL) { if (!open) return null; const [id, g, p, S, m] = split(key), k = S[i]; if (!k || !t.bag[key] || t.gold < pullCost(k) || (t.bag[soul(k)] || 0) >= FULL) return null; const up = join(id, g, p, S.filter((_, j) => j !== i), m); if ((t.bag[up] || 0) >= FULL) return null; t.gold -= pullCost(k); become(t, key, up); give(t, soul(k)); mark(t, 'pull'); return up; }
/** things in the bag this crystal fits into, what is worn first */
export const hosts = (t, gem) => Object.keys(t.bag).filter(k => !whySet(t, k, gem)).sort((a, b) => SLOTS.some(s => t[s] === b) - SLOTS.some(s => t[s] === a) || price(b) - price(a));
/** crystals in the bag that fit into this thing */
export const gemsFor = (t, key) => Object.keys(t.bag).filter(k => item(k).soul && !whySet(t, key, k)).sort((a, b) => price(b) - price(a));
/** what the crystals and the refinement of a thing add up to: { hearts, crit ..., atk, st: { attribute: points } } */
export function extra(key, still = false /* its crystal sleeps (mute in wares.js) */) { const [id, , p, S] = split(key), o = { st: {} }; if (!id) return o; if (p && ITEMS[id].slot !== 'arm') for (const k in PLUS) o[k] = PLUS[k] * p * (ITEMS[id].gear ? LESS : 1); if (!still) for (const q of S) for (const k in SOULS[q]) if (k === 'st') for (const a in SOULS[q].st) o.st[a] = (o.st[a] || 0) + SOULS[q].st[a]; else if (k !== 'slot' && k !== 'was' && k !== 'el') o[k] = (o[k] || 0) + SOULS[q][k]; return o; }
export { base };
