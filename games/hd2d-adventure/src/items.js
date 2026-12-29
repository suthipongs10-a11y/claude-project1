// The rules of a traveller: what is in the bag, what may be worn, what it gives, what falls from a foe, what a thing is worth in a fight.
// Numbers only: nothing here draws, plays or stores, so that a server can run the same file one day and have the last word.
//
// A traveller t = { v, id, name, sex, job, adv, sk: { skill: rank }, st: { attribute: points } (attr.js), gold, bag: { key: how many }, 
//   hat, mask, mouth, arm, armor, shield, cape, shoes, ring, ring2: keys, coat: [oil on the weapon, seconds left], pity: { id: tries without luck }, quest: [step, count], show: null | a look (borrowed, only to see it),
//   cook, meal (food.js), pets, pet, miss (pets.js), nest, hatched, dex, eggs (eggs.js), ride, mount (riding.js), tales, track (tales.js), stall (trade.js), book: { kind: how many beaten } }.
// Keys are explained in wares.js. The level is not in it: whoever asks says at which level.
import { isGod, green, JOBS, JOB, NOVICE, FIRST, TOP, LEGEND, isJob, isWay, wayNo, tree, rank, perks, purse, spent, forget, spread, keepKeys, keepWays, layKeys, usualKeys } from './jobs.js';
import { WAYS, ARMORY, SUITS, SECOND, suits, armOf } from './ways.js';
import { ITEMS, IDS, SLOTS, SLOT, base, grade, plus, split, join, item, gives, valid, graded, give, take, all, has, owns, mine, whose, ownArm, adds, fits, wornAt, wings, don, wayArm, wayFor, serves, godsOf, RELICS, legendOf, price, SEEN, FULL, RICH, maker, madeEl, bonus, PRO } from './wares.js';
import { BEASTS, dropsOf, rollGrade, shares, LOWEST } from './bestiary.js';
import { RARE } from './orders.js';
import { hairOf } from './hair.js';
import { DISHES, dishWords, mealGives } from './food.js';
import { manaOf, flowOf, MANA, hitOf, REACH, doseOf } from './bout.js';
import { PETS, PET, TRAIT, YARD, STARS, CLOSE, BONDS, petGives, prune, powerOf } from './pets.js';
import { keepEggs, dexGives, LAMP, LAMPS } from './eggs.js';
import { keepRide, RIDES, rides } from './riding.js';
import { keepTales } from './tales.js';
import { keepFriends } from './social.js';
import { ask, keepStall, keepFair, signed } from './trade.js';
import { boon, tidy as tidyGuild, title as guildName, isCrest, TAG } from './clan.js';
import { mark } from './ledger.js';
import { extra } from './refine.js';
import { SOULS, SOUL_RATE } from './souls.js';
import { GUARDS, FEUDS, sayKind, ELEMENTS, COATS, COAT_SECS } from './kinds.js';
import { GEAR_IDS } from './gear.js';
import { TONICS, HOLD, keepTonic, tonicWords, lift } from './tonic.js';
import { keepGems } from './gems.js';
import { ATTR, ATTRS, plain, worth, bodyOf, attrReset, attrSpread, keepAttr } from './attr.js';
export * from './wares.js';
export * from './refine.js';
export { SOULS, SOUL, soul, SOUL_RATE } from './souls.js';

// ---- who may wear what
/** why it cannot be worn, in words; '' = it can */
export function why(t, key, lv) { const I = item(key); if (!I?.slot) return I?.pslot ? 'สำหรับคู่หู' : 'ใส่ไม่ได้'; if (I.cls && I.cls !== (t.job || 'novice')) return I.cls === 'novice' ? 'ใช้ได้เฉพาะมือใหม่' : `สำหรับ${whose(I.cls)}เท่านั้น`; if (I.adv && !t.adv) return `ต้องเป็น${t.job ? JOBS[t.job].up : 'อาชีพขั้นสูง'}`; if (I.god && !t.god) return 'ต้องเป็นระดับ God'; return lv < I.lv ? `ต้องเลเวล ${I.lv}` : ''; }
/** put it on; if it is on already, take it off */
export function wear(t, key, lv) { const I = item(key); if (!I?.slot || !t.bag[key]) return false; const at = wornAt(t, key); if (at) { t[at] = null; return true; } if (why(t, key, lv)) return false; don(t, key); return true; }
/** takes off whatever is not allowed (any more): [keys] */
export function shed(t, lv) { const off = []; for (const s of SLOTS) if (t[s] && (!t.bag[t[s]] || why(t, t[s], lv))) { off.push(t[s]); t[s] = null; } return off; }
/** the strongest of its own weapons it may hold now, or null */
/** how strong a weapon is for somebody who goes a way */
export const force = (k, way = 0) => (power(k) + (extra(k).atk || 0)) * (way && (item(k).god || suits(item(k)) === way) ? 1 + SUITS : 1);
export const best = (t, lv, way = 0) => { const v = k => force(k, way); return Object.keys(t.bag).filter(k => item(k)?.slot === 'arm' && !why(t, k, lv)).sort((a, b) => v(a) - v(b)).pop() || null; };

// ---- what a companion wears: it leaves the bag while it is worn
export const whyDress = (p, key) => { const I = item(key); return !I?.pslot ? 'ใส่ให้คู่หูไม่ได้' : p.lv < I.lv ? `คู่หูต้องเลเวล ${I.lv}` : ''; };
/** puts a key on a companion (null = takes it off); what it wore goes back into the bag */
export function dress(t, p, slot, key) { if (slot !== 'hat' && slot !== 'charm') return false; if (key && (item(key)?.pslot !== slot || whyDress(p, key) || !take(t, key))) return false; if (p[slot]) give(t, p[slot]); p[slot] = key || null; mark(t, 'dress', p.name); return true; }
export const petGear = p => ['hat', 'charm'].filter(s => p[s]).map(s => ({ atk: gives(p[s], 'atk'), quick: gives(p[s], 'quick'), perk: gives(p[s], 'perk') }));
/** the companion that walks along, or null */
export const pal = t => t.pets[t.pet] || null;

/** what falls from one foe of level lv: [[key, n], ...]. rnd gives 0..1. Something to wear comes in a random grade; the first of its kind is
 *  sure to come after so many misses. part < 1: the share of somebody who only helped (deeds.js): less often, fewer of a heap, and what is sure
 *  after so many misses goes on being counted, but is handed over only to the one who did the most
 *  ease < 1: beaten by the auto mode (orders.js): all but the rare things fall less often, and only so many misses are counted */
export const roll = (...a) => fall(...a).map(([key, n]) => [key, n]);
/** the same, and behind each thing how often it falls by hand: [key, n, 0..1] */
export function fall(t, kind, boss, rnd = Math.random, lv = BEASTS[kind]?.lv || 1, part = 1, ease = 1) {
  const out = [], luck = 1 + stats(t).luck, more = luck * (1 + lift(t, 'drop')) /* a clover: more falls, but not in better grades */, G = ease < 1 ? shares(lv, boss) : null;
  for (const [q, p, sure = 0, n = 1] of dropsOf(kind, boss)) {
    const id = q[0] === '%' ? wayArm(t, +q[1]) : q[0] === '&' ? ARMORY.filter(a => a[3] === +q[1])[Math.min(14, Math.floor(rnd() * 15))][0] : q[0] === '@' ? ownArm(t, +q[1]) : q[0] === '*' ? JOBS[JOB[Math.min(JOB.length - 1, Math.floor(rnd() * JOB.length))]].arms[+q[1] - 1] : q === '^1' ? godsOf(t.job)[1] : q === '!1' ? RELICS[Math.min(RELICS.length - 1, Math.floor(rnd() * RELICS.length))] : q; if (!id) continue;
    if (ITEMS[id].soul) { if (rnd() < SOUL_RATE * part && !lost(SOUL_RATE, ease, rnd)) out.push([id, 1, SOUL_RATE]); continue; } /* the same for everybody, however lucky */
    if (!graded(id)) { if (rnd() < p * more * (n > 1 ? 1 : part) && !lost(p, ease, rnd)) { const m = part < 1 && n > 1 ? Math.floor(n * part + rnd()) : n; if (m) out.push([id, m, p]); } continue; }
    const first = sure && mine(t, id) && !owns(t, id); if (first && !lost(p, ease, rnd)) t.pity[id] = (t.pity[id] || 0) + 1; const now = first && part >= 1 && t.pity[id] >= sure; if (rnd() < p * more * part || now) { const g = Math.max(LOWEST[kind] || 0, rollGrade(lv, boss, luck, rnd)), c = G ? p * G[g] : p; if (!now && lost(c, ease, rnd)) continue; delete t.pity[id]; out.push([join(id, g), n, c]); } }
  return out; }
/** the auto mode gets it less often, unless it is one of the rare ones. c = how often it falls by hand */
export const lost = (c, ease, rnd = Math.random) => ease < 1 && c >= RARE && rnd() >= ease;
/** one more for the book of monsters */
export const beaten = (t, kind) => { if (BEASTS[kind]) t.book[kind] = Math.min(999999, (t.book[kind] || 0) + 1); };

export const NAME = 14, VERSION = 10 /* 4 = levels to 120, friends. 5 = wings, the fashion house. 6 = companions are looked after and learn what makes them special. 7 = mini-bosses in the book and in the orders. 8 = the ways of the greater forms, their weapons, six buttons. 9 = soul crystals and ores. 10 = armour, shields, cloaks, shoes, trinkets, a store, a guild. The server takes no save of an older page over that of a newer one */;
/** a name fit to be shown: no control characters, no runs of spaces, never empty */
export const tidy = (s, or = 'นักเดินทาง') => [...String(s ?? '').slice(0, 400).normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}\p{DI}\u2800<>]/gu, '').replace(/(\p{M}{3})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, NAME).join('').trim() || or;
export const fresh = (name, sex, hair, hue) => ({ v: VERSION, id: null, name: tidy(name), sex: sex === 'f' ? 'f' : 'm', ...hairOf({ hair, hue }), job: null, adv: false, sk: {}, keys: usualKeys(), st: plain(), gold: 0, bag: {}, hat: null, mask: null, mouth: null, arm: null, armor: null, shield: null, cape: null, shoes: null, ring: null, ring2: null, coat: null, tonic: {}, store: {}, guild: null, fair: null, pity: {}, quest: [0, 0], show: null, cook: 0, meal: null, pets: [], pet: -1, spared: 0, self: 1, miss: {}, nest: [], hatched: 0, dex: {}, eggs: 0, ride: 0, mount: -1, tales: {}, track: null, stall: null, book: {}, friends: [], asked: [] });
/** puts on the best armour, shield and so on that this level may wear out of the bag */
export function dressUp(t, lv) { for (const s of SLOTS.slice(4)) { const k = Object.keys(t.bag).filter(q => fits(q, s) && !why(t, q, lv) && !(s === 'ring2' && base(q) === base(t.ring))).sort((a, b) => item(a).lv - item(b).lv || price(a) - price(b)).pop(); if (k) t[s] = k; } }
/** one who has everything already, only for trying out what comes later: level 10 before choosing a class, level 50, or 100 and 120 with
 *  everything there is: whoever that is gets the greater form of a class at once */
export function tester(name, sex, lv) { const t = fresh(name, sex), far = lv >= 50, peak = lv >= LEGEND; for (const id of IDS) { const I = ITEMS[id]; if (I.dish && !far && DISHES[id].lv > 2) continue; if (!I.cls || I.cls === 'novice') give(t, id, I.slot || I.pslot ? 1 : I.egg ? (far || PETS[I.egg].lv < 16) + 0 : I.lure ? 3 : I.dish ? 2 : I.lamp === 2 ? 3 : I.soul ? 1 : I.boost ? 10 : I.coat ? 5 : I.tonic ? 3 : 30); }
  give(t, 'crystal.1+4'); give(t, far ? 'dragon.3' : 'crown.2'); t.arm = 'crystal.1+4'; t.hat = far ? 'crown' : 'crown.2'; t.mouth = far ? 'angelwing' : 'fairywing'; dressUp(t, lv); t.gold = peak ? 400000 : far ? 60000 : 3000; t.cook = far ? 56 : 5; t.quest = [10, 0]; t.kit = peak ? [0, 0, 0, 0, '.2+7', '.3+8', lv >= TOP ? '.4+10' : '.4+9'] : far ? [0, 0, '.1+4', '.2+7', '.4+10'] : [0]; t.ride = far ? 18001 : 1201; t.hatched = far ? 10 : 3; for (const k of far ? ['wolf', 'imp', 'steed', 'elephant', 'dragon', 'mare'] : ['slime', 'boar']) t.pets.push({ k, name: PETS[k].call, lv: peak ? lv - 5 : far ? 45 : 8, xp: 0, star: far ? 2 : 0, g: far ? 2 : 0, tr: 'brave', sk: peak ? [5, 5, 5, 5, 5] : far ? [5, 5, 5, 5, 3] : [2, 1, 0, 1, 0], bond: far ? CLOSE : BONDS[1] + 20, food: far ? 100 : 60, hat: null, charm: null }); t.pet = 0; t.mount = far ? 2 : 1; for (const p of t.pets) t.dex[p.k] = p.g + 1; return t; }
const whole = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0)), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/** where the errands of the first version went when more of them came in between */
const ERRANDS = [0, 1, 2, 3, 4, 6, 7, 8, 9];
/** the bag of the first two versions had one of each thing and its refinement beside it: now both are in the key */
function older(q) { const v1 = !(q.v >= 2), was = id => v1 && id === 'wrap' ? 'wood' : id /* the wooden sword became bandages for the fists */, bag = {}, pity = {}, on = {}, g = obj(q.bag); for (const id of IDS) { const o = was(id), n = whole(g[o], 0, ITEMS[id].slot ? 1 : FULL); if (n) { const key = join(id, 0, ITEMS[id].slot === 'arm' ? whole(q.plus?.[o], 0, 10) : 0); bag[key] = n; for (const s of SLOTS) if (q[s] === o && ITEMS[id].slot === s) on[s] = key; } if (q.pity?.[o]) pity[id] = q.pity[o]; } return { ...q, hat: null, mask: null, mouth: null, arm: null, ...on, bag, pity, v1, v2: true, ...(v1 ? { job: null, adv: false, sk: {} } : {}) }; }
/** a traveller out of a save that may be old, cut short or edited; null if there is none in it. lv = its level.
 *  off = what it wore and may not wear any more */
export function revive(q, lv = 1) {
  if (!q || typeof q !== 'object' || !q.sex) return null; if (!(q.v >= 3)) q = older(q); const t = fresh(q.name, q.sex, q.hair, q.hue), T0 = q.v1;
  if (isJob(q.job) && lv >= FIRST) { t.job = q.job; t.adv = q.adv === true && lv >= 50; if (q.god === true && t.adv && lv >= TOP) t.god = true; } t.id = typeof q.id === 'string' && /^[a-z0-9]{8,24}$/.test(q.id) ? q.id : null;
  if (q.woke > 0 && q.woke <= Date.now()) t.woke = Math.floor(q.woke); /* when somebody called himself back to life */ t.gold = whole(q.gold, 0, RICH); const bag = obj(q.bag); for (const key of Object.keys(bag).slice(0, 2000)) if (valid(key)) { const n = whole(bag[key], 0, FULL); if (n) t.bag[key] = n; }
  for (const id of IDS) { const p = whole(q.pity?.[id], 0, 999); if (p) t.pity[id] = p; }
  const T = tree(t); for (const n in T) { const r = whole(q.sk?.[n], 0, T[n].max); if (r && (!T[n].adv || t.adv)) t.sk[n] = r; } keepWays(t, lv); keepKeys(t, q.keys); if (t.job && !t.sk.s1) t.sk.s1 = 1; if (spent(t) > purse(t, lv)) forget(t); if (t.adv && Array.isArray(q.armed)) { const g = [...new Set(q.armed.map(Number))].filter(b => WAYS[t.job][b - 1]); if (g.length) t.armed = g; } if (t.adv && !(q.v >= 8)) t.paths = true; /* told once that there are ways now */ keepGems(t, q.gem); keepAttr(t, q.st, lv);
  if (t.job && t.gold < ask(JOBS[t.job].arms[0]) && !JOBS[t.job].arms.some(id => has(t, id) || Object.keys(obj(q.store)).some(k => base(k) === id))) give(t, JOBS[t.job].arms[0]); /* a class is never without its weapon: who cannot pay the smith for a new one finds it in the bag */
  for (const s of SLOTS) if (typeof q[s] === 'string' && fits(q[s], s) && t.bag[q[s]] && !(item(q[s]).wing && wings(t)) && !(s === 'ring2' && base(q[s]) === base(t.ring))) t[s] = q[s];
  if (Array.isArray(q.coat) && own(COATS, q.coat[0])) { const s = Math.min(COAT_SECS, Number(q.coat[1]) || 0); if (s > 0) t.coat = [q.coat[0], s]; } t.tonic = keepTonic(q.tonic); const store = obj(q.store); for (const key of Object.keys(store).slice(0, 2000)) if (valid(key)) { const n = whole(store[key], 0, FULL); if (n) t.store[key] = n; }
  let [i, n] = [whole(q.quest?.[0], 0, 99), whole(q.quest?.[1], 0, 9999)]; if (T0) { if (i > 2) { give(t, 'grass'); give(t, 'wrap'); } if (i === 3) n = 0; i = ERRANDS[Math.min(i, 8)]; } const had = whole(q.quest?.[2], 0, 63); t.quest = had ? [i, n, had] : [i, n];
  t.cook = whole(q.cook, 0, 99999); if (Array.isArray(q.meal) && typeof q.meal[0] === 'string' && own(DISHES, q.meal[0])) { const s = Math.min(DISHES[q.meal[0]].secs, Number(q.meal[1]) || 0); if (s > 0) t.meal = [q.meal[0], s]; }
  for (const p of (Array.isArray(q.pets) ? q.pets : []).slice(0, YARD)) if (PET.includes(p?.k)) { const o = { k: p.k, name: tidy(p.name, PETS[p.k].call), lv: whole(p.lv, 1, TOP), xp: whole(p.xp, 0, 1e6), star: whole(p.star, 0, STARS), g: whole(p.g, 0, 4), tr: TRAIT.includes(p.tr) ? p.tr : null, sk: [0, 1, 2, 3, 4].map(i => whole(p.sk?.[i], i ? 0 : 1, 5)), ...(typeof p.bond === 'number' ? { bond: Math.round((Math.min(CLOSE, Math.max(0, p.bond)) || 0) * 100) / 100, food: Math.round((Math.min(100, Math.max(0, p.food)) || 0) * 100) / 100 } : q.v >= 6 ? { bond: 0, food: 40 } : { bond: 200, food: 70 } /* old friends know you well */), pat: whole(p.pat, 0, 360), gift: whole(p.gift ?? 900, 0, 1500), hat: null, charm: null }; for (const s of ['hat', 'charm']) if (typeof p[s] === 'string' && item(p[s])?.pslot === s) o[s] = p[s]; t.pets.push(prune(o)); } t.spared = whole(q.spared, 0, 600); t.self = q.self === 0 ? 0 : 1; if (t.pets.length && (q.care === 1 || !(q.v >= 6))) t.care = 1; /* told once that they have to be taught now: until their window has been opened */ t.pet = t.pets.length ? whole(q.pet ?? -1, -1, t.pets.length - 1) : -1; for (const k of PET) { const m = whole(q.miss?.[k], 0, 9); if (m) t.miss[k] = m; }
  keepRide(t, q); keepEggs(t, q); for (const k in BEASTS) { const m = whole(q.book?.[k], 0, 999999); if (m) t.book[k] = m; } if (q.vend) t.vend = 1; if (q.pro) t.pro = 1; /* he has had the welcome set (welcome.js) */ { const s = typeof q.sign === 'string' ? signed(q.sign) : ''; if (s) t.sign = s; } if (Array.isArray(q.kit)) t.kit = []; /* the shop asks for it; filled below */ keepTales(t, q); keepStall(t, q); keepFair(t, q); { /* the guild: what stands beside the name; book = all of it, where no server keeps it */ const g = obj(q.guild); if (typeof g.i === 'string' && TAG.test(g.i) && guildName(g.n) && isCrest(g.em)) { const b = tidyGuild(g.book); t.guild = { i: g.i, n: guildName(g.n), em: g.em, l: whole(g.l, 1, 10), r: whole(g.r, 0, 2), w: whole(g.w, 0, 1e6), ...(b && b.id === g.i ? { book: b } : {}) }; } } keepFriends(t, q);
  if (Array.isArray(q.kit)) t.kit = q.kit.slice(0, 7).map(s => typeof s === 'string' && /^(\.[1-4])?(\+\d{1,2})?$/.test(s) ? s : 0); /* a trial goes on after an update of the page: every class still finds its weapons */
  const off = shed(t, lv); if (off.includes(q.arm) && !t.arm) t.arm = t.job ? best(t, lv) : all(t, 'wrap')[0] || null; if (T0) t.old = true; else if (q.v2) t.news = true; else if (!q.st && lv > 1) t.grew = true; else if (q.hatched === undefined && lv > 1) t.hen = true; else if (!(q.v >= 5) && lv > 1) t.chic = true; /* the first time with: classes, grades and companions, attributes, eggs, wings */ if (off.length) t.off = off; return t; }

/** rubs an oil on the weapon: another one takes its place, more of the same only makes it last its full time again */
export const coat = (t, id) => { if (!ITEMS[id]?.coat || !take(t, id)) return false; t.coat = [id, COAT_SECS]; mark(t, 'eat'); return true; };
/** the element on the weapon just now, or null */
/** a book or a clover: its time comes on top of what is left. true, or why not */
export function tonic(t, id) { const [k, s] = TONICS[id], T = t.tonic ||= {}; if ((T[k] || 0) + s > HOLD + 60) return `สะสมเวลาได้ไม่เกิน ${HOLD / 3600} ชั่วโมง ใช้ของเดิมให้เหลือน้อยลงก่อน`; if (!take(t, id)) return false; T[k] = Math.min(HOLD, (T[k] || 0) + s); mark(t, 'eat'); return true; }
export const coatOf = t => t?.coat ? COATS[t.coat[0]] : null;
/** the element of his blows, whatever his weapon is made of: an oil as long as it lasts, else what its maker has forged into it; null = neither */
export const bladeOf = t => coatOf(t) || (t?.arm ? madeEl(t.arm) : null);
export const eat = (t, id) => ITEMS[id]?.eat && take(t, id) ? (mark(t, 'eat'), ITEMS[id].eat) : null;

/** become one of the classes. The teacher gives the first weapon and the hat, and the best refinement of your fists goes into the new
 *  weapon. Returns what you got: [keys] */
export function choose(t, job, lv) { if (t.job || !isJob(job) || lv < FIRST) return null; const J = JOBS[job]; let p = 0, from = null; for (const k in t.bag) if (ITEMS[base(k)].cls === 'novice' && plus(k) > p) { p = plus(k); from = k; } if (from) { take(t, from); if (!item(from).pro) give(t, join(base(from), grade(from), 0, split(from)[3])); if (t.arm === from) t.arm = null; } for (const k in t.bag) if (item(k).pro && item(k).cls) { /* the knuckles of the welcome set have done what they were for */ delete t.bag[k]; if (t.arm === k) t.arm = null; }
  const got = [join(J.arms[0], 0, p), J.hat]; if (t.kit) t.kit.forEach((q, i) => i && got.push(J.arms[i] + (q || ''))); t.job = job; delete t.god; t.adv = (t.kit?.length || 0) > 5; for (const k of got) give(t, k); t.keys = usualKeys(); delete t.armed; forget(t); attrReset(t); /* a mage has no use for the arms of a brawler: all points back */ shed(t, lv); t.show = null; t.hat = J.hat; t.arm = best(t, lv) || got[0]; if (t.adv) { t.hat = 'regal'; t.mask = 'eyes'; t.mouth = lv >= ITEMS.galaxywing.lv ? 'galaxywing' : 'demonwing'; for (const k of ['regal.3', 'eyes.3', 'veil.3', t.mouth + '.3']) give(t, k); for (const s of ['hat', 'mask', 'mouth']) if (t[s] && t.bag[t[s] + '.3']) t[s] += '.3'; for (const id of GEAR_IDS) if (ITEMS[id].lv <= lv && ITEMS[id].lv > lv - 30) give(t, id + '.3'); dressUp(t, lv); if (t.kit) for (const [id, cls, , step] of ARMORY) if (cls === job && ITEMS[id].lv <= lv) { const k = id + ['', '.1+4', '.2+6', '.3+7', '.3+8', '.4+10'][step]; give(t, k); got.push(k); } spread(t, lv); layKeys(t); attrSpread(t, lv); t.arm = best(t, lv, wayFor(t)) || t.arm; mark(t, 'job'); const W = winged(t, lv); if (W) t.mouth = W; if (godly(t, lv)) { /* whoever tries the last level out has the best there is */ const W = godsOf(t.job)[1] + '.4+10'; give(t, W); t.arm = W; dressUp(t, lv); } } mark(t, 'job'); return got; }
/** the first skill of a way was learned: once for every way the teacher has its first weapon for you. Returns its key, or null */
export function armed(t, n) { if (!isWay(n) || !t.adv || !rank(t, n)) return null; const b = wayNo(n); if (t.armed?.includes(b)) return null; const id = armOf(WAYS[t.job][b - 1], 1); t.armed = [...(t.armed || []), b]; give(t, id); mark(t, 'gift'); return id; }
/** level 100 in the greater form: the wings of legend of the class, once for all. Returns their key if they are new */
export function winged(t, lv) { const id = legendOf(t.job); if (!t.adv || lv < LEGEND || owns(t, id)) return null; give(t, id + '.4'); mark(t, 'gift'); return id + '.4'; }
/** level 120 in the greater form: from now on he is a God, once for all. His dress changes by itself; hat, wings and weapon are put on, what they take the place of stays in the bag. Returns their keys if it is new */
export function godly(t, lv) { if (!t.job || !t.adv || t.god || lv < TOP) return null; t.god = true; t.show = null; const [hat, arm, wing] = godsOf(t.job), L = [hat + '.4', wing + '.4', arm]; for (const k of L) if (!owns(t, base(k))) give(t, k); mark(t, 'gift'); for (const k of L) if (t.bag[k] && (k !== arm || !t.arm || force(k, 1) > force(t.arm, suits(item(t.arm)) === wayFor(t) ? 1 : 0))) don(t, k); return L; }
/** what stands before the name of whoever has come to the very end of a way: { name, css }, or null */
export const honor = (job, way, lv) => { const W = lv >= TOP && WAYS[job]?.[way - 1]; return W ? { name: W.honor, css: W.css } : null; };
/** the greater form. Its weapon has to be won */
export function rise(t, lv, ok) { if (!t.job || t.adv || !ok) return false; t.adv = true; t.show = null; return true; }

/** weapon power with its grade and refinement: four in a hundred for every plus */
export const power = key => Math.round(gives(key, 'atk') * (1 + 0.04 * plus(key)) * 10) / 10;
/** what a weapon adds to HIT: better ones and refined ones lie better in the hand */
export const aim = key => key ? REACH.grade * grade(key) + REACH.plus * plus(key) : 0;
/** everything that is worn, learned and eaten, and what the companion does, added up. Borrowed things give nothing: they are only for looking */
export function stats(t) { const o = { hearts: 0, sp: 0, wit: 0, haste: 0, might: 0, ward: 1, atk: 0, crit: 0, cdmg: 0, def: 0, luck: 0, regen: 0, heal: 0, gauge: 0, wake: 0, speed: 0, gold: 0, craft: 0, flee: 0, cdr: 0, vigor: 0, again: 0, twin: 0, dose: 0, grace: 0, reach: 0, giant: 0, holy: 0, bulwark: 0, leech: 0, feast: 0, exp: 0, hit: 0, ...NIL }, add = q => { for (const k in q) o[k] += q[k]; };
  for (const s of SLOTS) { const I = item(t[s]); if (I) for (const k in o) if (k === 'ward') o.ward = Math.min(o.ward, I.ward ?? 1); else if (k !== 'atk' || s !== 'arm') o[k] += gives(t[s], k); if (t[s]) { const { st, ...x } = extra(t[s]); add(x); } } add(perks(t)); const B = t.adv && serves(t), H = B && JOBS[t.job].skills[`x${B}1`], hr = H?.held ? rank(t, `x${B}1`) : 0; if (hr) for (const k in H.held) o[k] += H.held[k] * hr; add(mealGives(t)); const p = pal(t); if (p) add(petGives(p, petGear(p))); add(dexGives(t)); if (t.guild) add(boon(t.guild.l)); if (t.arm) { o.atk += power(t.arm); o.hit += aim(t.arm); } const A = total(t); for (const k of ATTR) add(worth(t.job, k, A[k] - 1)); /* last of all what the class makes of it */ const Y = bodyOf(t.job); o.hearts = (5 + o.hearts) * Y.hp - 5; if (o.def > 0) o.def = Math.min(Y.wall, o.def * Y.def); o.flee = Math.min(Y.slip, o.flee + Y.flee); o.might = o.might * Y.force + (Y.force - 1); for (const k in MOST) o[k] = Math.min(MOST[k], o[k]); const w = p && powerOf(p); if (w?.ward) o.ward *= 1 - w.ward; return o; }
/** no matter what is worn, eaten and blessed: never more than this */
export const MOST = { def: 0.75, haste: 0.4, flee: 0.75 /* what a class gets to by itself: BODY.slip */, cdr: 0.3, again: 0.4, twin: 0.15, giant: 0.5, holy: 0.5, bulwark: 0.4, leech: 0.05, exp: 0.3, ...Object.fromEntries([...GUARDS, ...FEUDS].map(k => [k, 0.5])) }, NIL = Object.fromEntries([...GUARDS, ...FEUDS].map(k => [k, 0]));
/** how much stronger the skills of its ways are for this traveller: { atk, 1: ..., 2: ... }. Its passive, a weapon that suits it, and its second attribute.
 *  Every other weapon of the class serves every way as well, only without that last bit. atk = ordinary blows with a weapon of a way whose passive is known */
export function edges(t) { const o = { atk: 1 }; if (!t.job || !t.adv) return o; const A = total(t), S = serves(t), T = tree(t); WAYS[t.job].forEach((W, i) => { const b = i + 1, d = T[`x${b}1`].deep * rank(t, `x${b}1`); o[b] = 1 + d + (S === b ? SUITS : 0) + SECOND * (A[W.st[1]] - 1); if (S === b) o.atk = 1 + d; if (W.id === 'judge') o.un = d / 2; /* against ghosts and demons */ }); return o; }
/** the attributes with what the worn things add to them */
export function total(t) { const o = { ...t.st }; for (const s of SLOTS) { for (const [k, n] of adds(t[s])) o[k] += n; const { st } = extra(t[s]); for (const k in st) o[k] += st[k]; } return o; }

// ---- the same in numbers that mean something to a player. Fighter (combat.js) counts with these too
export const unit = lv => 20 + lv * 5, attack = (lv, s, job = 'any') => (14 + s.atk + lv * 4) * (1 + s.might) * green(lv, job), spirit = (lv, s, job = null) => Math.round(manaOf(lv, bodyOf(job).mind, s.wit) + s.sp), CRIT = 0.2, CDMG = 1.8;
const pct = (v, n = 1) => String(Math.round(v * 100 * 10 ** n) / 10 ** n) + '%', gain = v => (v > 0 ? '+' : '') + pct(v), gain0 = v => '+' + Math.round(v);
/** [name, how it is written, what it is, always shown] */
const SHEET = { atk: ['พลังโจมตี', Math.round, (s, lv, t) => attack(lv, s, t.job), 1], hp: ['HP สูงสุด', Math.round, (s, lv) => (5 + s.hearts) * unit(lv), 1], sp: ['SP สูงสุด', Math.round, (s, lv, t) => spirit(lv, s, t.job), 1], def: ['ลดดาเมจที่รับ', pct, s => s.def, 1], crit: ['โอกาสคริติคอล', pct, s => Math.min(1, CRIT + s.crit), 1], cdmg: ['คริติคอลแรง', v => pct(v, 0), s => CDMG + s.cdmg, 1], hit: ['HIT ความแม่นยำ', Math.round, (s, lv) => hitOf(lv, s.hit), 1], haste: ['ตีเร็วขึ้น', gain, s => s.haste, 1], speed: ['เดินเร็วขึ้น', gain, s => s.speed, 1], flee: ['โอกาสหลบ', pct, s => s.flee, 1], grace: ['หลบด้วยโชค', pct, s => s.grace, 1], cdr: ['สกิลรอสั้นลง', pct, s => s.cdr, 1], vigor: ['HP ฟื้นนอกการสู้เร็วขึ้น', gain, s => s.vigor, 1], flow: ['SP ฟื้นต่อนาที', Math.round, (s, lv, t) => 60 * flowOf(spirit(lv, s, t.job), s.wit) * (1 + s.regen), 1], regen: ['SP ฟื้นเร็วขึ้น', gain, s => s.regen], heal: ['ฟื้น HP แรงขึ้น', gain, s => s.heal], luck: ['ของตกบ่อยขึ้น', gain, s => s.luck, 1], gauge: ['เกจท่าไม้ตายเร็วขึ้น', gain, s => s.gauge], gold: ['ขายของได้เพิ่ม', gain, s => s.gold], craft: ['ฝีมือช่าง', gain, s => s.craft], giant: ['ดาเมจใส่บอส', gain, s => s.giant], holy: ['ดาเมจใส่ผีและอสูร', gain, s => s.holy], bulwark: ['ลดดาเมจจากบอส', pct, s => s.bulwark], leech: ['ดูด HP จากดาเมจ', pct, s => s.leech], feast: ['SP ต่อศัตรูที่ล้ม', gain0, s => s.feast], again: ['โอกาสตีซ้ำ', pct, s => s.again], twin: ['โอกาสโจมตีดับเบิล', pct, s => s.twin], exp: ['EXP ที่ได้รับ', gain, s => s.exp], ...Object.fromEntries([...GUARDS, ...FEUDS].map(k => [k, [sayKind(k)[0], v => sayKind(k)[1] + pct(v), s => s[k]]])) };
/** everything about a traveller at a level: [{ k, name, v: the number, text }, ...]. all = also what is zero and seldom matters */
export function sheet(t, lv, all = false) { const s = stats(t); return Object.entries(SHEET).map(([k, [name, say, of, always]]) => { const v = of(s, lv, t); return { k, name, v, text: String(say(v)), show: all || !!always || v > 0 }; }).filter(r => r.show); }
/** what changes when a key is put on instead of what is worn there now (null = that place is empty): [{ name, from, to, up }, ...] */
export function change(t, slot, key, lv) { const n = { ...t, [slot]: null }; if (key) { n[slot] = t[slot]; don(n, key); } const a = sheet(t, lv, true), b = sheet(n, lv, true); return a.map((r, i) => ({ k: r.k, name: r.name, from: r.text, to: b[i].text, up: b[i].v > r.v })).filter(r => r.from !== r.to); }
/** what the others see: ids without grades, and how far the weapon is refined */
export const look = t => { const q = { sex: t.sex, ...hairOf(t), job: t.job, adv: t.adv, god: isGod(t), ...(t.show || clothes(t)) }; return ITEMS[q.wing]?.legend ? { ...q, way: wayFor(t) } : q; };
/** wings are named on their own: nothing of them is in the face */
const clothes = t => { const f = s => item(t[s])?.wing ? null : base(t[s]); return { hat: base(t.hat), mask: f('mask'), mouth: f('mouth'), wing: base(wings(t)), cape: base(t.cape), shield: base(t.shield), arm: base(t.arm), plus: plus(t.arm), dress: attire(t) }; };
/** what the welcome set makes of the clothes of somebody without a class: s = the tunic, b = the shoes (pro.js) */
export const attire = t => t.job ? '' : (item(t.armor)?.pro ? 's' : '') + (item(t.shoes)?.pro ? 'b' : '');
/** the same with one more thing on it, only to see it: id = what, p = how far the weapon is refined */
export const tryOn = (t, id, p = 0) => { const I = ITEMS[id], { sex, job, adv, god, way, ...o } = look(t); if (!I.wing && !SEEN[I.slot]) return t.show || null; /* not to be seen on the figure */ if (I.slot === 'arm') o.plus = p; o[I.wing ? 'wing' : I.slot] = id; return o; };

/** what a soul crystal gives, in words: [[what, how much], ...] */
const GEM = { atk: ['พลังโจมตี', v => '+' + v], hit: ['HIT', v => '+' + v], hearts: ['HP', v => '+' + pct(v / 5)], sp: ['SP', v => '+' + v], def: ['รับดาเมจ', v => '-' + pct(v)], crit: ['โอกาสคริติคอล', gain], cdmg: ['คริติคอลแรง', gain], might: ['ดาเมจ', gain], haste: ['ตีเร็วขึ้น', v => pct(v)], flee: ['โอกาสหลบ', gain], cdr: ['สกิลรอสั้นลง', v => pct(v)], speed: ['เดินเร็วขึ้น', v => pct(v)], vigor: ['HP ฟื้นนอกการสู้เร็วขึ้น', v => pct(v)], regen: ['SP ฟื้นเร็วขึ้น', v => pct(v)], heal: ['ฟื้น HP แรงขึ้น', v => pct(v)], luck: ['ของตกบ่อยขึ้น', v => pct(v)], gold: ['ขายของได้ราคาดีขึ้น', v => pct(v)], giant: ['ดาเมจใส่บอสและมินิบอส', gain], holy: ['ดาเมจใส่ผีและอสูร', gain], bulwark: ['ดาเมจที่รับจากบอส', v => '-' + pct(v)], leech: ['ดาเมจที่ทำคืนเป็น HP', v => pct(v)], feast: ['SP เมื่อปราบศัตรูได้', v => '+' + v], again: ['โอกาสตีซ้ำทันที', v => pct(v)], twin: ['โอกาสโจมตีดับเบิล', v => pct(v)], exp: ['EXP ที่ได้รับ', gain], ...Object.fromEntries([...GUARDS, ...FEUDS].map(k => [k, [sayKind(k)[0], v => sayKind(k)[1] + pct(v)]])) };
export const gemFacts = kind => { const { slot, was, st = {}, ...o } = SOULS[kind]; return [...Object.keys(o).map(k => [GEM[k][0], GEM[k][1](o[k])]), ...Object.keys(st).map(k => [ATTRS[k].tag, '+' + st[k]])]; };
/** where a crystal fits, in words */
export const gemPlace = kind => SLOT[SOULS[kind].slot];

/** what a thing that is worn gives: [[what, how much], ...]. HP is counted in fifths of what everybody starts with */
export function facts(key) { const I = item(key), g = k => gives(key, k), o = [], own = bonus(key) > 0 /* what a maker adds is little: it is not to be lost in the rounding */, whole = v => v < 100 && own ? Math.round(v * 10) / 10 : Math.round(v), pc = v => { const n = Math.round(v * 1000) / 10; return (n >= 10 && !own ? Math.round(n) : n) + '%'; }, put = (k, name, v) => { if (I[k]) o.push([name, v]); }; if (!I) return o;
  if (I.pslot) { put('atk', 'คู่หูตีแรงขึ้น', pc(g('atk'))); put('quick', 'คู่หูใช้สกิลถี่ขึ้น', pc(g('quick'))); put('perk', 'ผลสกิลติดตัวของคู่หู', '+' + pc(g('perk'))); return o; }
  put('atk', 'พลังโจมตี', '+' + whole(power(key))); if (I.slot === 'arm' && aim(key)) o.push(['HIT', '+' + aim(key)]); const forged = madeEl(key); if (forged) o.push([`ธาตุ${ELEMENTS[forged].name}ที่ช่างตีใส่ไว้${(EL[forged === 'water' ? 'frost' : forged] || '').replace(/^\S+/, '')}`, '']); else if (EL[I.aura]) o.push([EL[I.aura], '']); if (I.god && I.slot === 'arm') o.push(['สกิลทุกสายของอาชีพแรงขึ้น', pc(SUITS)]); else if (suits(I)) o.push([`สกิล${WAYS[I.cls][suits(I) - 1].name}แรงขึ้น`, pc(SUITS)]); put('twin', 'ตีธรรมดามีโอกาสโจมตีดับเบิล', pc(g('twin'))); put('leech', 'ดูด HP จากดาเมจ', pc(g('leech'))); put('hearts', 'HP', '+' + pc(g('hearts') / 5)); put('sp', 'SP', '+' + whole(g('sp'))); put('regen', 'SP ฟื้นเร็วขึ้น', pc(g('regen'))); put('def', 'รับดาเมจ', '-' + pc(g('def'))); put('crit', 'โอกาสคริติคอล', '+' + pc(g('crit'))); put('cdmg', 'คริติคอลแรง', '+' + pc(g('cdmg'))); put('ward', 'ทนพื้นพิษได้นานขึ้นสองเท่า', ''); put('haste', 'ตีเร็วขึ้น', pc(g('haste'))); put('might', 'ดาเมจ', '+' + pc(g('might'))); put('luck', 'ของตกบ่อยขึ้น', pc(g('luck'))); put('speed', 'เดินเร็วขึ้น', pc(g('speed'))); put('flee', 'โอกาสหลบ', '+' + pc(g('flee'))); put('cdr', 'สกิลรอสั้นลง', pc(g('cdr'))); put('vigor', 'HP ฟื้นนอกการสู้', pc(g('vigor'))); put('heal', 'ฟื้น HP แรงขึ้น', pc(g('heal'))); put('gold', 'ขายของได้ราคาดีขึ้น', pc(g('gold'))); put('bulwark', 'ดาเมจที่รับจากบอส', '-' + pc(g('bulwark'))); for (const k of [...GUARDS, ...FEUDS]) if (I[k]) o.push([sayKind(k)[0], sayKind(k)[1] + pc(g(k))]); if (I.pro) o.push([`EXP จากมอนสเตอร์ ก่อนถึงเลเวล ${PRO.until}`, '+' + pc(PRO.up)]); return o; }
/** what the refinement of a hat, a mask or the like gives */
export const plusWords = key => { const x = extra(join(base(key), 0, plus(key))); return `ตีบวก +${plus(key)} HP +${pct(x.hearts / 5)} รับดาเมจ -${pct(x.def)}`; };
/** what is eaten or drunk raw gives back. t = for this traveller: VIT and INT make more of it */
export function eatWords(id, t) { const E = ITEMS[id].eat, G = t?.st ? stats(t) : null, q = doseOf(E, 0, 0, G); return [q.hp && `ฟื้น HP ${q.hp}`, q.sp && `ฟื้น SP ${q.sp}`, E.full && `ฟื้น HP และ SP ${E.full < 1 ? pct(E.full, 0) : 'เต็ม'}`, E.lv && `ใช้ได้ตั้งแต่เลเวล ${E.lv}`].filter(Boolean).join(' '); }
/** what a thing does, in one line, its bonus attributes too */
export function words(key, t) { const I = item(key); if (!I) return ''; if (I.dish) return dishWords(t || { job: DISHES[base(key)].cls }, base(key)).join(' '); const o = facts(key).map(q => q.filter(Boolean).join(' ')); for (const [k, n] of adds(key)) o.push(`${ATTRS[k].tag} +${n}`); if (plus(key) && I.slot !== 'arm') o.push(plusWords(key)); for (const k of split(key)[3]) o.push(`ผลึกวิญญาณ${ITEMS['soul' + k].tag} ${gemFacts(k).map(q => q.join(' ')).join(' ')}`);
  if (I.soul) o.push(`ใส่ใน${gemPlace(I.soul)}ได้ ${gemFacts(I.soul).map(q => q.join(' ')).join(' ')}`); if (I.ore) o.push(I.ore[0] === 'a' ? 'ให้ช่างตีเหล็กใช้ตีบวกหมวก หน้ากาก ของที่ปาก ปีก เกราะ โล่ ผ้าคลุม และรองเท้า' : `ให้ช่างตีเหล็กใช้ตีบวกอาวุธเลเวล ${I.ore.join(' และ ')}`); if (I.boost) o.push(`ใส่เพิ่มตอนตีบวก โอกาสสำเร็จ +${Math.round(I.boost * 100)}% ใช้ได้กับทุกชิ้น`); if (I.coat) o.push(`ใช้แล้วอาวุธเป็นธาตุ${ELEMENTS[I.coat].name} ${COAT_SECS / 60} นาที ทั้งตีธรรมดาและสกิลที่ใช้ธาตุของอาวุธ`);
  if (I.tonic) o.push(tonicWords(base(key))); if (I.eat) o.push(eatWords(base(key), t)); if (I.stuff) o.push('ให้ช่างตีเหล็กหลอมเป็นแร่ตีบวก และแบล็กสมิธใช้สร้างของ'); if (I.raw) o.push('วัตถุดิบทำอาหาร'); if (I.part) o.push('ให้แบล็กสมิธใช้สร้างอาวุธและอุปกรณ์'); if (I.lure) o.push(`ใช้ขว้างจับ${PETS[I.lure].of} จับได้จะได้เป็นไข่`); if (I.egg) o.push(`ฟักแล้วได้${PETS[I.egg].of} ${PETS[I.egg].role} วางลงรังพร้อมตะเกียงฟักไข่ในหน้าต่างคู่หู`); if (I.lamp) { const L = LAMPS[LAMP[I.lamp]]; o.push(`ใช้ฟักไข่หนึ่งใบ${L.need < 1 ? ` ฟักเร็วขึ้นเท่าตัว และมีโอกาส ${Math.round(L.up * 100)}% ได้ตัวที่ดีกว่าไข่หนึ่งระดับ` : ''}`); } return o.join(' '); }
/** what an attribute gives in all, in words: [[what, how much], ...] */
export const attrWords = (job, k, n) => { const w = worth(job, k, n); if (w.def) w.def *= bodyOf(job).def; /* as stats() counts it */ const P = { might: 'ดาเมจ', cdmg: 'คริแรง', haste: 'ตีไว', flee: 'หลบ', speed: 'เดินไว', grace: 'หลบด้วยโชค', dose: 'ยา HP ได้ผล', def: 'กันดาเมจ', vigor: 'HP ฟื้นไว', regen: 'SP ฟื้นไว', heal: 'ฟื้นฟู', cdr: 'สกิลรอสั้นลง', crit: 'คริติคอล', luck: 'ของตก' }; return ['might', 'hit', 'hearts', 'wit', 'haste', 'crit', 'cdmg', 'flee', 'grace', 'def', 'cdr', 'speed', 'vigor', 'dose', 'regen', 'heal', 'luck'].filter(q => w[q]).map(q => q === 'hit' ? ['HIT', '+' + Math.round(w[q] * 10) / 10] : q === 'hearts' ? ['HP', '+' + pct(w[q] / 5, w[q] < 0.05 ? 2 : 1)] : q === 'wit' ? ['SP และผลของยา SP', '+' + pct(w[q] * MANA.wit)] : [P[q], '+' + pct(w[q], w[q] < 0.01 ? 2 : 1)]); };
const EL = { frost: 'ธาตุน้ำแข็ง สกิลทำให้ศัตรูช้าลง', fire: 'ธาตุไฟ สกิลเผาศัตรูต่อเนื่อง', wind: 'ธาตุลม สกิลฟันซ้ำอีกครั้ง', storm: 'ธาตุสายฟ้า สกิลแล่นไปหาศัตรูใกล้เคียง', holy: 'ธาตุแสง มีโอกาสดรอปดวงฟื้น HP', shadow: 'ธาตุเงา ศัตรูรับดาเมจเพิ่ม 20%', venom: 'พิษ สกิลกัด HP ศัตรูต่อเนื่อง' };
/** what the hands of its maker add, in words: ['ฝีมือของ X', '+3.5%'], or null. madeEl says which element is in it */
export const handOf = key => { const w = maker(key); return w ? [`ฝีมือของ ${w}`, '+' + pct(bonus(key))] : null; };
/** who may wear it, in words */
export const needs = key => { const I = item(key); return [`${I.pslot ? 'คู่หู' : ''}เลเวล ${I.lv}`, I.pslot ? 'สำหรับคู่หู' : I.god ? `เฉพาะ${I.cls ? JOBS[I.cls].god : 'ระดับ God'}` : I.cls ? `เฉพาะ${I.adv ? JOBS[I.cls].up : whose(I.cls)}` : 'ใส่ได้ทุกอาชีพ']; };
export { JOBS, JOB, NOVICE, ATTR, ATTRS, WAYS, suits };
