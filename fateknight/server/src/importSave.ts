/**
 * One-time import of a local (offline) save into an online account.
 *
 * The save was produced on the player's device, so nothing in it is trusted. It must pass:
 *  1. the stage-1 shape check (validate.ts: types, bounds, sizes)
 *  2. hard rules: things the game can never produce (unknown classes / items / affixes, stats outside the
 *     roll ranges, levels past the cap, gear on two knights, broken references, ...) -> rejected
 *  3. caps relative to progress: balances, items and knights a player at this floor / run count could
 *     plausibly have, with generous slack (tester gift links included) -> rejected with the reason
 *  4. state that cannot be verified is not carried over: a climb, quest or training battle in progress
 *     (rejected: finish it first), unclaimed finished writs (rejected: claim first), other held writs
 *     (dropped, reported; their sealed rewards cannot be checked)
 * Then it is re-keyed: a new server-secret seed and a fresh RNG, so nothing about the online future can be
 * predicted from the old save. The same local save (by its seed or its knights' rolls) imports only once.
 */
import { createHash } from 'node:crypto';
import { AWAKEN_MAX, CLASSES, FATE, ITEMS, KN, META, P, Q, REF, RS, ST } from './shared.js';
import type { Item, Profile } from './shared.js';
import { validateProfile } from './validate.js';
import { freshRng } from './store.js';
import { newSecretSeed } from './view.js';

export interface ImportResult {
  ok: boolean;
  errors: string[];
  /** soft observations kept with the ledger row (not reasons to reject) */
  notes: string[];
  dropped: { writs: number };
  profile?: Profile;
  fingerprints: string[];
}

const isInt = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const BAD_KEY = /^(__proto__|constructor|prototype)$/;

/** caps relative to progress: runs R, highest floor F (all generous; see docs/SERVER_STAGE2_TH.md) */
export function importCaps(R: number, F: number, fallen: number) {
  const Fx = Math.max(10, F);
  const runs = R + 1;
  const perRunGold = 10 * META.battleLoot(Fx, 'boss').gold * 2;
  const perRunShards = 10 * META.battleLoot(Fx, 'boss').shards * 2;
  return {
    res: {
      gold: 20_000 + runs * perRunGold * 3,
      shards: 12_000 + runs * perRunShards * 2, // 10,000 = the tester gift link
      crystals: 20 + 3 * F + 2 * R,
      expCrystals: 20 + 6 * runs,
      ore: 200 + 40 * runs,
      legacy: 30 * (fallen + 1),
      recallSeals: 10 + runs,
      fateStones: 10 + 2 * F + R,
      bossCore: 2 + Math.floor(F / 10) + R,
      // refine materials (core/refine.ts): drops are a few per run; 30 / 12 / 5 = the ?gift=refine tester link
      oreRare: 40 + 4 * runs,
      oreStar: 15 + Math.floor(F / 10) * 2 + runs,
      smithCharm: 8 + Math.floor(F / 10) + Math.floor(runs / 5),
      // arena (core/arena.ts): the offline arena is a sandbox against generated teams; a save may bring a small
      // purse of its coins (600 = the ?gift=arena tester link) and a day or two of tickets, nothing more
      arenaCoin: 2_000,
      arenaTicket: 20,
    } as Record<string, number>,
    stonesTotal: 30 + F,
    rarityStonesTotal: 8 + Math.floor(F / 10) * 2,
    items: 1500,
    itemTier: Math.max(5, Math.min(8, 2 + Math.floor((F - 1) / 10))),
    levelMax: Math.min(META.LEVEL_CAP, Math.max(30, 2 * F + 25)),
  };
}

function checkItem(it: unknown, where: string, caps: ReturnType<typeof importCaps>, errs: string[]) {
  if (!obj(it)) { errs.push(`${where}: not an item`); return; }
  const i = it as unknown as Item;
  if (typeof i.id !== 'string' || !i.id || i.id.length > 120) errs.push(`${where}: bad id`);
  if (!ITEMS.SLOTS.includes(i.slot)) errs.push(`${where}: bad slot`);
  if (!isInt(i.tier, 1, caps.itemTier)) errs.push(`${where}: tier ${i.tier} not possible at this progress`);
  if (!isInt(i.quality, 0, ITEMS.QUALITY_MAX)) errs.push(`${where}: bad quality`);
  if (!isInt(i.plus, 0, ITEMS.PLUS_CAP)) errs.push(`${where}: plus ${i.plus} over +${ITEMS.PLUS_CAP}`);
  if (typeof i.name !== 'string' || i.name.length > 80) errs.push(`${where}: bad name`);
  const bases = ITEMS.BASES.filter(b => b.slot === i.slot && (b.kind ?? undefined) === (i.kind ?? undefined));
  if (!bases.length) errs.push(`${where}: unknown base`);
  if (!obj(i.base)) errs.push(`${where}: bad base stats`);
  else for (const [k, v] of Object.entries(i.base)) {
    const max = Math.max(0, ...bases.map(b => (b.base as Record<string, number>)[k] ?? 0)) * (i.tier | 0);
    if (typeof v !== 'number' || v < 0 || v > max) errs.push(`${where}: base ${k}=${v} outside the base type`);
  }
  if (!Array.isArray(i.affixes) || i.affixes.length > ITEMS.AFFIX_COUNT[i.quality as 0]) errs.push(`${where}: too many affixes`);
  else {
    const seen = new Set<string>();
    for (const a of i.affixes) {
      const d = ITEMS.AFFIX_POOL.find(x => x.key === a?.key);
      if (!d || seen.has(a.key)) { errs.push(`${where}: bad affix ${a?.key}`); continue; }
      seen.add(a.key);
      // items rolled before the tier curve grew linearly with tier, newer ones follow ITEMS.tierMul: accept both
      const lo = Math.min(d.min * i.tier, Math.floor(d.min * ITEMS.tierMul(i.tier, !!d.pct)));
      if (typeof a.value !== 'number' || a.value < lo || a.value > d.max * i.tier) errs.push(`${where}: affix ${a.key}=${a.value} outside its roll`);
    }
  }
  if (i.power !== undefined) {
    const d = (ITEMS.POWERS as Record<string, { slot: string }>)[i.power?.id];
    const lvl = i.quality >= 5 ? 2 : 1;
    if (!d || d.slot !== i.slot || i.quality < 4 || i.power.lvl > lvl || i.power.lvl < 1) errs.push(`${where}: bad power`);
  }
  if (i.set !== undefined && !(i.set in ITEMS.SETS)) errs.push(`${where}: bad set`);
}

export function checkImport(data: unknown, schema: number): ImportResult {
  const out: ImportResult = { ok: false, errors: [], notes: [], dropped: { writs: 0 }, fingerprints: [] };
  const errs = out.errors;
  const shape = validateProfile(data, schema);
  if (shape.length) { out.errors = shape.map(e => `${e.path}: ${e.msg}`); return out; }
  const p = structuredClone(data) as Profile;

  // ---- in-flight state that cannot be verified
  if (p.run) errs.push('กำลังปีนหอคอยอยู่ — จบการปีนก่อนย้ายเซฟ');
  if (p.quests?.battle) errs.push('มีภารกิจที่กำลังต่อสู้ค้างอยู่ — จบก่อนย้ายเซฟ');
  if (p.train?.battle) errs.push('มีการต่อสู้ในลานฝึกค้างอยู่ — จบก่อนย้ายเซฟ');
  const held = Array.isArray(p.quests?.held) ? p.quests!.held : [];
  if (held.some(w => w?.status === 'done')) errs.push('มีใบภารกิจที่สำเร็จแล้วแต่ยังไม่รับรางวัล — รับรางวัลก่อนย้ายเซฟ');
  if (errs.length) return out;

  // ---- progress
  const st = p.stats;
  const R = st.runs | 0, F = st.highestFloor | 0, C = st.clears | 0;
  if (C > R) errs.push('stats: more clears than runs');
  if (F > 0 && R < 1) errs.push('stats: floors without a run');
  if (F > 10 * (C + 1)) errs.push(`stats: floor ${F} needs at least ${Math.ceil(F / 10) - 1} cleared climbs (has ${C})`);
  const fallen = Array.isArray(p.fallen) ? p.fallen.length : 0;
  const caps = importCaps(R, F, fallen);

  // ---- balances
  for (const [k, v] of Object.entries(p.res)) {
    if (!(k in caps.res)) { errs.push(`res.${k}: unknown resource`); continue; }
    if (!isInt(v, 0, caps.res[k])) errs.push(`res.${k}=${v} is more than this progress allows (cap ${caps.res[k]})`);
  }
  const counts = (o: unknown, name: string, valid: (k: string) => boolean, total: number) => {
    if (o === undefined) return;
    if (!obj(o)) { errs.push(`${name}: not an object`); return; }
    let sum = 0;
    for (const [k, v] of Object.entries(o)) {
      if (BAD_KEY.test(k) || !valid(k)) errs.push(`${name}.${k}: unknown`);
      else if (!isInt(v, 0, 1000)) errs.push(`${name}.${k}: bad count`);
      else sum += v as number;
    }
    if (sum > total) errs.push(`${name}: ${sum} is more than this progress allows (cap ${total})`);
  };
  counts(p.stones, 'stones', k => ST.isStoneFamily(k), caps.stonesTotal);
  counts(p.rarityStones, 'rarityStones', k => RS.RSTONE_RARITIES.some(r => String(r) === k), caps.rarityStonesTotal);

  // ---- barracks and knights
  // bought camp slots and the monthly pass's lent slots are granted by the server's shop only: an imported save carries none
  if ((p.campExtra ?? 0) !== 0) errs.push('campExtra: camp slots cannot be imported');
  if (p.campFull !== undefined) errs.push('campFull: the collector camp cannot be imported');
  if (p.campPassUntil !== undefined) errs.push('campPassUntil: cannot be imported');
  if (!P.BARRACKS.some(b => b.cap === p.rosterCap)) errs.push(`rosterCap ${p.rosterCap} is not a barracks size`);
  if (p.roster.length > p.rosterCap) errs.push('more knights than barracks space');
  const uuids = new Set<string>();
  const equipped = new Map<string, string>();
  const itemIds = new Set<string>();
  for (const [n, it] of p.items.entries()) {
    checkItem(it, `items[${n}]`, caps, errs);
    if (itemIds.has(it.id)) errs.push(`items[${n}]: duplicate id`);
    itemIds.add(it.id);
  }
  if (p.items.length > caps.items) errs.push(`more than ${caps.items} items`);
  for (const [n, k] of p.roster.entries()) {
    const w = `roster[${n}]`;
    if (typeof k.uuid !== 'string' || !k.uuid || uuids.has(k.uuid)) errs.push(`${w}: missing or duplicate uuid`);
    uuids.add(k.uuid);
    if (!CLASSES[k.classId]) { errs.push(`${w}: unknown class ${k.classId}`); continue; }
    if (!isInt(k.rarity, 0, 7)) errs.push(`${w}: bad rarity`);
    if (!(KN.GROWTH as readonly string[]).includes(k.growth)) errs.push(`${w}: bad growth`);
    if (!obj(k.rolls) || KN.STAT_KEYS.some(s => typeof k.rolls[s] !== 'number' || k.rolls[s] < 0.9 - 1e-9 || k.rolls[s] > 1.1 + 1e-9)) errs.push(`${w}: stat rolls outside 0.90-1.10`);
    if (!isInt(k.level, 1, caps.levelMax)) errs.push(`${w}: level ${k.level} is more than this progress allows (cap ${caps.levelMax})`);
    if (typeof k.xp !== 'number' || k.xp < 0 || (k.level < META.LEVEL_CAP && k.xp >= META.expToNext(k.level) + 1)) errs.push(`${w}: bad xp`);
    if (!['healthy', 'injured', 'severe'].includes(k.life)) errs.push(`${w}: bad life state`);
    if (!isInt(k.awaken ?? 0, 0, AWAKEN_MAX)) errs.push(`${w}: bad awakening`);
    if (!Array.isArray(k.fate) || k.fate.some(f => typeof f !== 'string' || BAD_KEY.test(f) || !FATE.FATE_BY_ID[f]) || new Set(k.fate).size !== k.fate.length) errs.push(`${w}: bad fate nodes`);
    else if (FATE.fateSpent(k.fate) > FATE.fatePoints(k.level)) errs.push(`${w}: more fate points spent than the level gives`);
    if (!obj(k.gear)) errs.push(`${w}: bad gear`);
    else for (const [slot, id] of Object.entries(k.gear)) {
      if (!id) continue;
      const it = p.items.find(i => i.id === id);
      if (!it || it.slot !== slot) errs.push(`${w}: gear ${slot} -> missing item`);
      else if (!ITEMS.canEquip(k.classId, it)) errs.push(`${w}: cannot wear ${it.id}`);
      if (equipped.has(id)) errs.push(`${w}: item ${id} worn twice`);
      equipped.set(id, k.uuid);
    }
    if (k.sk !== undefined && (!obj(k.sk) || Object.entries(k.sk).some(([t, tr]) => !['s', 'u'].includes(t) || !obj(tr) || !isInt(tr.lv, 1, 5)))) errs.push(`${w}: bad skill levels`);
  }
  for (const [n, u] of p.formation.entries()) if (u !== null && !uuids.has(u as string)) errs.push(`formation[${n}]: unknown knight`);
  if (Array.isArray(p.caches)) for (const [n, c] of p.caches.entries()) {
    if (!obj(c) || !Array.isArray(c.items) || c.items.length > 6) { errs.push(`caches[${n}]: bad cache`); continue; }
    c.items.forEach((it, j) => checkItem(it, `caches[${n}].items[${j}]`, caps, errs));
  }
  if (st.summons < p.roster.length - 3 - 3 * Math.max(0, st.wipes | 0)) out.notes.push('more knights than summons');
  if (errs.length) { out.errors = errs.slice(0, 30); return out; }

  // ---- refine levels: +0..+10 pass the shape check above, but a local save cannot prove its +6..+10 rolls,
  // so anything over REF.REFINE.importMax (+7) comes online cut down to it (reported, not rejected)
  const cut: string[] = [];
  const capPlus = (it: Item) => { if (it.plus > REF.REFINE.importMax) { cut.push(`${it.id} +${it.plus}`); it.plus = REF.REFINE.importMax; } };
  p.items.forEach(capPlus);
  if (Array.isArray(p.caches)) for (const c of p.caches) c.items.forEach(capPlus);
  if (cut.length) out.notes.push(`refine capped to +${REF.REFINE.importMax}: ${cut.slice(0, 10).join(', ')}${cut.length > 10 ? ' …' : ''}`);

  // ---- fingerprints: the save's own seed, and its knights' rolls (a copied save has both)
  const rolls = p.roster.map(k => `${k.classId}:${KN.STAT_KEYS.map(s => k.rolls[s]).join(',')}`).sort().join('|');
  out.fingerprints = [createHash('sha256').update('seed:' + p.seed).digest('hex'), createHash('sha256').update('rolls:' + rolls).digest('hex')];

  // ---- re-key and drop what cannot be verified
  const q = Q.questSave(p);
  out.dropped.writs = q.held.filter(w => w.status === 'accepted' || w.status === 'open').length;
  q.held = [];
  delete q.board; delete q.daily; delete q.weekly;
  q.battle = undefined;
  // the offline arena (rating, log, generated ladder) has nothing the online arena can use: it starts fresh
  if (p.arena) { delete p.arena; out.notes.push('offline arena record not carried over (the online arena starts at 1000)'); }
  // the daily login calendar is kept by the server (table login_claims): a save's own counter is not carried over
  delete p.login;
  // the Battle Pass is counted by the server (tables pass_days / pass_claims / pass_premium); a save's own points, claims and
  // family-pick stones cannot be proven and are not carried over
  delete p.pass;
  delete p.pickStones;
  const oldSeed = p.seed;
  p.seed = newSecretSeed();
  p.rng = freshRng();
  const json = JSON.stringify(p);
  out.profile = JSON.parse(oldSeed ? json.split(JSON.stringify(oldSeed).slice(1, -1)).join(p.seed) : json) as Profile;
  out.ok = true;
  return out;
}
