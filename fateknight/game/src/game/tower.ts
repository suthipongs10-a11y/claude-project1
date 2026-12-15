/**
 * A climb of the tower (GDD ch.03, 14-16, 18): node map per floor, unbanked loot, camp/retreat,
 * permadeath with recovery caches, Legacy Soul on death. Segment 1 = floors 1-10 (P2): mini-boss + camp on 5, Briar Warden on 10.
 */
import { createBattle, type BattleState } from '../core/battle';
import { ENCOUNTERS, ENEMIES } from '../core/data';
import { itemValue, partyKinds, rollItem, type Item, type RollOpts } from '../core/items';
import { battleExp, battleLoot, emptyLoot, grantExp, itemDropChance, legacyFor, type Loot, type NodeKind } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import { REFINE } from '../core/refine';
import { applySynergies } from '../core/synergy';
import { bonusFor, canFight, commitRng, gearFxFor, knight, nextId, reliefIfNeeded, rng, type Profile } from './profile';
import { earnToken } from './training';
import { STRETCHES, stretchCycle, stretchOf, type BossPreview } from './stretches';
import { bossFirstStone, bossRepeatStone } from './stones';
import { bossRarityStone } from './rarityStones';
import { depthEncounter } from './depth';
import { applyBoons, ensureHp, eventCtx, eventDef, markSeen, memberKnight, pickEvent, type EventChoice, type EventDef } from './events';
import type { KnightRec } from './profile';
import { bump } from './profile';
import { empireFromBoss, questNow, towerDrop, writRank, writTitle, type Writ } from './quests';
import { farmBump, farmShare, farmCount, isRepeat, sideCut } from './farm';
import { chainScale } from './chain';
export { EVENTS, choiceLock } from './events';
export type { EventChoice, EventDef };

export const TOP_FLOOR = 10;
export const CAMP_FLOOR = 5;
export const FLOOR_NAMES_TH = ['', ...STRETCHES[0].floors];
/** the tower never ends: every 10 floors is one stretch with the same shape (mini-boss on 5, big boss on 10);
 *  each stretch has its own zone, foes and bosses (stretches.ts), cycling once they run out */
export const SEGMENT = TOP_FLOOR;
export const localFloor = (f: number) => ((f - 1) % SEGMENT) + 1;
export const segmentBase = (f: number) => Math.floor((Math.max(1, f) - 1) / SEGMENT) * SEGMENT;
/** deepest stretch the player may enter: the one right after the last big boss they beat */
export const maxStartBase = (p: Profile) => Math.floor(p.stats.highestFloor / SEGMENT) * SEGMENT;
const DEEP_TH: Record<number, string> = { 5: 'มินิบอส + แคมป์', 9: 'ลานพักก่อนบอส', 10: 'บอสใหญ่' };
/** the depth tag once the stretches have cycled ("วงลึก 2" = second time round) */
const cycleTag = (f: number) => (stretchCycle(f) ? ` · วงลึก ${stretchCycle(f) + 1}` : '');
export function floorName(f: number): string {
  if (f <= SEGMENT) return FLOOR_NAMES_TH[f] ?? '';
  const l = localFloor(f);
  const name = stretchOf(f).floors[l - 1] ?? '';
  // a wrapped-round woods floor names its boss but not the mini-boss / camp: say so the same way as the rest
  return `${name}${cycleTag(f)}${DEEP_TH[l] && !name.includes('บอส') && !name.includes('ลานพัก') ? ' — ' + DEEP_TH[l] : ''}`;
}
/** zone of the stretch holding floor f (tower gate) */
export const zoneName = (f: number) => `${stretchOf(f).zone}${cycleTag(f)}`;
/** the boss ahead from floor f: the stretch's mini-boss up to the camp floor, its big boss after */
export const bossPreview = (f: number): BossPreview => (localFloor(f) <= CAMP_FLOOR ? stretchOf(f).mini : stretchOf(f).big);
/** floors 1-10 big boss preview (kept for older callers) */
export const BOSS_PREVIEW = STRETCHES[0].big;
/** painted arena of a fight on floor f (presentation only) */
export function arenaFor(f: number, boss: boolean): { bg: string; tint?: number; glow?: number } {
  const st = stretchOf(f);
  const l = localFloor(f);
  const bg = boss ? (l === TOP_FLOOR ? st.bg.big : st.bg.mini) : l > CAMP_FLOOR ? st.bg.late : st.bg.early;
  return { bg, tint: st.bg.tint, glow: st.bg.glow };
}
export const NODE_TH: Record<NodeKind, { name: string; icon: string; desc: string }> = {
  battle: { name: 'ต่อสู้', icon: '⚔', desc: 'ศัตรูปกติ • ของดรอป 35%' },
  elite: { name: 'ศัตรูชั้นยอด', icon: '☠', desc: 'แข็งแกร่งขึ้นมาก • รางวัล ×1.5 • ของดรอป 70% • EXP Crystal' },
  boss: { name: 'บอส', icon: '♛', desc: 'รางวัล ×3 • ของหายากแน่นอน' },
  rest: { name: 'จุดพัก', icon: '⛺', desc: 'ฟื้น HP ทีม 40%' },
  event: { name: 'เหตุการณ์', icon: '?', desc: 'ทางเลือกเสี่ยง/ได้ของ (เห็นผลก่อนเลือก)' },
  shop: { name: 'พ่อค้าวิญญาณ', icon: '⚖', desc: 'ซื้ออุปกรณ์ / Recall Seal ด้วย Gold ในคลัง' },
  recovery: { name: 'กู้ของผู้ล่วงลับ', icon: '✝', desc: 'สู้ศัตรูชั้นยอดเพื่อนำอุปกรณ์คืน' },
};

/** `chain`: this event node carries a follow-up placed by an earlier event of the run (events.ts) */
export interface MapNode { kind: NodeKind; enc?: string; cacheId?: string; event?: string; chain?: boolean }
/** `guest`: a knight who joined from an event for this run only (RunState.guest, not in the roster) */
export interface RunMember { uuid: string; slot: number; hp?: number; maxHp?: number; ddUsed: boolean; fallen: boolean; guest?: boolean }

export interface RunState {
  seed: string;
  floor: number; // floor about to be played (absolute: 1, 2, ... without end)
  /** first floor of this stretch minus 1 (0, 10, 20, ...); map[i] is floor base + i + 1 */
  base?: number;
  map: MapNode[][];
  members: RunMember[];
  loot: Loot;
  items: Item[];
  log: string[];
  battle?: { state: BattleState; node: MapNode; floor: number };
  event?: { id: string; floor: number };
  /** shop of the current floor; `closed` = the player stepped back to the map without buying */
  shop?: { floor: number; stock: Item[]; closed?: boolean; bought?: boolean };
  /** at a safe spot (rest/shop) on this floor: equipment may be changed */
  gearOk?: boolean;
  done?: 'cleared' | 'retreated' | 'wiped';
  /** standing at a camp (after a mini-boss): retreat is free */
  camp?: boolean;
  /** run-long boons and curses from events (events.ts BOONS ids; duplicates stack) */
  boons?: string[];
  /** chain flags set by events: flag -> floor it was set on */
  flags?: Record<string, number>;
  /** a knight travelling with the party for this run only (events.ts) */
  guest?: KnightRec;
  /** สู้ต่อเนื่อง (chain.ts): one fight per floor, nothing else; its foes are built stronger (nodeBattle). Absent on a normal run */
  chain?: boolean;
}

/** a run member's knight: the roster knight, or the run's guest */
export const runKnight = (p: Profile, uuid: string) => (p.run ? memberKnight(p, p.run, uuid) : knight(p, uuid));

// ------------------------------------------------------------------ map
/** GDD ch.15 floor template: 1 normal, 2 branch, 3 normal/elite, 4 shop/rest, 5 mini-boss + camp,
 *  6 elite, 7 event, 8 normal/elite, 9 rest + boss preview, 10 main boss. Foes and bosses come from the
 *  stretch the floors belong to (stretches.ts). */
export function genMap(r: Rng, p: Profile, base = 0): MapNode[][] {
  const st = stretchOf(base + 1);
  const enc = (f: number) => r.pick(st.enc[f]);
  // one draw per event node (as the old flat pick): weighted by zone, floor, rarity, party, no repeats (events.ts)
  const party = p.formation.map(u => (u ? knight(p, u) : undefined)).filter(k => k && canFight(k)).map(k => k!.classId);
  const used = new Set<string>();
  const ev = (l: number) => pickEvent(r.next(), p, base, l, party, used);
  const map: MapNode[][] = [
    [{ kind: 'battle', enc: enc(1) }],
    [{ kind: 'battle', enc: enc(2) }, { kind: 'event', event: ev(2) }],
    [{ kind: 'battle', enc: enc(3) }, { kind: 'elite', enc: enc(3) }],
    [{ kind: 'rest' }, { kind: 'shop' }, { kind: 'event', event: ev(4) }],
    [{ kind: 'boss', enc: st.miniBoss }],
    [{ kind: 'elite', enc: enc(6) }, { kind: 'battle', enc: enc(6) }],
    [{ kind: 'event', event: ev(7) }, { kind: 'battle', enc: enc(7) }],
    [{ kind: 'battle', enc: enc(8) }, { kind: 'elite', enc: enc(8) }],
    [{ kind: 'rest' }, { kind: 'shop' }],
    [{ kind: 'boss', enc: st.bigBoss }],
  ];
  if (r.chance(0.4)) map[1].push({ kind: 'elite', enc: enc(2) });
  for (const c of p.caches) {
    let f = Math.max(1, Math.min(TOP_FLOOR - 1, c.floor - base));
    if (f === CAMP_FLOOR) f--;
    map[f - 1].push({ kind: 'recovery', enc: enc(Math.max(1, f)), cacheId: c.id });
  }
  return map;
}

/**
 * The map of a สู้ต่อเนื่อง climb: exactly one node per floor and every node a fight. Floors 1-4 and 6-9 a regular
 * encounter of the stretch (the one the floor would roll as a regular fight; no elites), floor 5 the mini-boss, floor 10
 * the big boss. No shop, event, rest or recovery nodes.
 */
export function chainMap(r: Rng, base = 0): MapNode[][] {
  const st = stretchOf(base + 1);
  return Array.from({ length: TOP_FLOOR }, (_, i): MapNode[] => {
    const l = i + 1;
    if (l === CAMP_FLOOR) return [{ kind: 'boss', enc: st.miniBoss }];
    if (l === TOP_FLOOR) return [{ kind: 'boss', enc: st.bigBoss }];
    return [{ kind: 'battle', enc: r.pick(st.enc[l]) }];
  });
}

export function startRun(p: Profile, base = 0, chain = false): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่';
  if (base < 0 || base % SEGMENT !== 0) return 'ชั้นเริ่มต้นไม่ถูกต้อง';
  if (base > maxStartBase(p)) return `ต้องชนะบอสชั้น ${base} ก่อน`;
  const members: RunMember[] = [];
  p.formation.forEach((uuid, slot) => {
    const k = uuid ? knight(p, uuid) : undefined;
    if (k && canFight(k)) members.push({ uuid: k.uuid, slot, ddUsed: false, fallen: false });
  });
  if (!members.length) return 'จัดทีมอย่างน้อย 1 คนที่พร้อมรบ';
  const r = rng(p);
  const seed = `${p.seed}-run${p.stats.runs}`;
  // A run left before its first floor was played comes back with the same map: starting and leaving
  // over and over must not be a free way to draw maps until a favourite event shows up.
  const held = p.mapHold && p.mapHold.base === base && p.mapHold.chain === chain ? p.mapHold.map : undefined;
  const map = held ?? (chain ? chainMap(r, base) : genMap(r, p, base));
  p.mapHold = { base, chain, map: structuredClone(map) };
  commitRng(p, r);
  p.stats.runs++;
  p.run = { seed, floor: base + 1, base, map, members, loot: emptyLoot(), items: [], log: [], ...(chain ? { chain: true } : {}) };
  return undefined;
}

/** the choices of the floor about to be played */
export const floorNodes = (run: RunState): MapNode[] => run.map[run.floor - (run.base ?? 0) - 1] ?? [];
export const livingMembers = (run: RunState) => run.members.filter(m => !m.fallen);

// ------------------------------------------------------------------ nodes
/** choose a node on the current floor. Battle nodes create run.battle; others resolve or open a dialog. */
export function chooseNode(p: Profile, idx: number): string | undefined {
  const run = p.run!;
  const node = floorNodes(run)[idx];
  if (!node) return 'ไม่มีทางนี้';
  if (run.shop && run.shop.floor !== run.floor) run.shop = undefined;
  switch (node.kind) {
    case 'battle': case 'elite': case 'boss': case 'recovery': {
      run.camp = false; run.gearOk = false;
      run.battle = { state: nodeBattle(p, run, node), node, floor: run.floor };
      return undefined;
    }
    case 'rest':
      run.camp = false;
      for (const m of livingMembers(run)) if (m.hp !== undefined && m.maxHp) m.hp = Math.min(m.maxHp, m.hp + Math.floor(m.maxHp * 0.4));
      run.log.push(`ชั้น ${run.floor}: พักที่แคมป์ ฟื้น HP 40%`);
      run.floor++;
      run.gearOk = true;
      return undefined;
    case 'event':
      run.event = { id: node.event!, floor: run.floor };
      return undefined;
    case 'shop': {
      if (run.shop) { run.shop.closed = false; return undefined; } // same floor: same stock, sold items stay sold
      const r = new Rng(seedState(`${run.seed}-shop${run.floor}`));
      // a floor already beaten: the merchant brings lower-grade stock, lower still after many repeats today (farm.ts sideCut)
      const cut = sideCut(p, run.floor, questNow());
      const shopOpts = cut ? { ...runLootOpts(p), down: { tier: cut.tier, quality: cut.quality } } : runLootOpts(p);
      run.shop = { floor: run.floor, stock: cut?.noShop ? [] : [0, 1, 2].map(() => rollItem(r, nextId(p, 'i'), run.floor, 'shop', undefined, undefined, shopOpts)) };
      return undefined;
    }
  }
}

/**
 * The battle a fight node of the current floor starts: the living climbers as they stand (HP, Death's Door,
 * gear, Fate, research, synergies, the run's boons and curses) against the node's encounter at its tier.
 * Pure: chooseNode stores what this returns; the power check (game/powerGate.ts) reads it without storing it.
 */
export function nodeBattle(p: Profile, run: RunState, node: MapNode): BattleState {
  // the depth rules (game/depth.ts): chiefs past floor 40, every big boss's retinue and ward; `run.floor` is the floor, not the elite tier
  const enc = depthEncounter(ENCOUNTERS.find(e => e.id === node.enc)!, run.floor, node.kind, `${run.seed}-f${run.floor}-${node.kind}`);
  const party = run.members.filter(m => !m.fallen && runKnight(p, m.uuid)).map(m => {
    const k = runKnight(p, m.uuid)!;
    return { knight: k, slot: m.slot, hp: m.hp, deathsDoorUsed: m.ddUsed, bonus: bonusFor(p, k), gearFx: gearFxFor(p, k) };
  });
  const fams = party.map(x => x.knight.classId);
  // run boons/curses from events; "big boss only" ones count on the stretch's last floor
  const bigBoss = node.kind === 'boss' && localFloor(run.floor) === TOP_FLOOR;
  for (const x of party) { applySynergies(x.bonus, fams); applyBoons(run, x.bonus, bigBoss); }
  // elites/recovery guards fight at a deeper stat tier (+4 floors ~ +20% stats)
  const tier = node.kind === 'elite' || node.kind === 'recovery' ? run.floor + 4 : run.floor;
  const s = createBattle(party, enc, tier, `${run.seed}-f${run.floor}-${node.kind}`);
  return run.chain ? chainScale(s) : s; // สู้ต่อเนื่อง: the foes are stronger (chain.ts); the power bars read this same battle
}

/** party-aware loot: half of the weapon drops pick among the kinds the living climbers can wield */
export function runLootOpts(p: Profile): RollOpts {
  const ids = (p.run?.members ?? []).filter(m => !m.fallen).map(m => knight(p, m.uuid)?.classId).filter((c): c is string => !!c);
  return { kinds: partyKinds(ids) };
}

export const shopPrice = (it: Item) => itemValue(it) * 2;
export const SEAL_PRICE = 120;

export function shopBuy(p: Profile, which: number | 'seal'): string | undefined {
  const run = p.run!;
  if (!run.shop) return 'ร้านปิดแล้ว';
  if (which === 'seal') {
    if (p.res.gold < SEAL_PRICE) return `Gold ในคลังไม่พอ (${SEAL_PRICE})`;
    p.res.gold -= SEAL_PRICE; p.res.recallSeals++;
    run.shop.bought = true;
    return undefined;
  }
  const it = run.shop.stock[which];
  if (!it) return 'ขายไปแล้ว';
  const c = shopPrice(it);
  if (p.res.gold < c) return `Gold ในคลังไม่พอ (${c})`;
  p.res.gold -= c;
  p.items.push(it); // bought with banked gold -> goes straight to the stash
  run.shop.bought = true;
  run.shop.stock = run.shop.stock.map((x, i) => (i === which ? (undefined as unknown as Item) : x));
  return undefined;
}

/** equipment can be changed at the camp, right after a rest, or while the shop is open */
export const canChangeGear = (run: RunState) => !!(run.camp || run.gearOk || (run.shop && !run.shop.closed && run.shop.floor === run.floor));

/** step back to the node choice without committing (only before buying anything) */
export function closeShop(p: Profile): string | undefined {
  const run = p.run!;
  if (!run.shop) return undefined;
  if (run.shop.bought) return 'ซื้อของแล้ว — ต้องเดินทางต่อ';
  run.shop.closed = true;
  return undefined;
}

/** step back from an event before picking a choice */
export function closeEvent(p: Profile) {
  p.run!.event = undefined;
}

/** what a retreat right now would leave you with */
export function retreatPreview(p: Profile): { loot: Loot; items: number } {
  const run = p.run!;
  const { lose } = retreatPenalty(p);
  const loot = { ...run.loot };
  if (lose) for (const key of Object.keys(loot) as (keyof Loot)[]) loot[key] = Math.floor(loot[key] * (1 - lose));
  return { loot, items: lose ? run.items.filter((_, i) => i % 3 !== 2).length : run.items.length };
}

export function leaveShop(p: Profile) {
  const run = p.run!;
  run.shop = undefined;
  run.camp = false; run.gearOk = false;
  run.log.push(`ชั้น ${run.floor}: แวะพ่อค้าวิญญาณ`);
  run.floor++;
}

// ------------------------------------------------------------------ events (GDD ch.16: catalogue and rules in events.ts)
export function eventChoose(p: Profile, idx: number): string {
  const run = p.run!;
  const ev: EventDef = eventDef(run.event?.id);
  const c = ev.choices[idx];
  if (!c) return 'ไม่มีทางเลือกนี้';
  const ctx = eventCtx(p);
  if (c.need?.(ctx)) return 'ทำไม่ได้';
  ensureHp(p, run); // before the first battle the party's max HP is not known yet
  const r = new Rng(seedState(`${run.seed}-ev${run.floor}`));
  const msg = c.apply(ctx, r);
  markSeen(p, ev.id);
  bump(p, 'event');
  const found = towerDrop(p, run.seed, run.floor, 'event', questNow());
  run.log.push(`ชั้น ${run.floor}: ${ev.title} — ${msg}${found ? ` • พบใบภารกิจ "${writTitle(found)}" (${writRank(found)})` : ''}`);
  run.event = undefined;
  run.camp = false; run.gearOk = false;
  run.floor++;
  return found ? `${msg} • พบใบภารกิจ "${writTitle(found)}" (ระดับ ${writRank(found)})` : msg;
}

// ------------------------------------------------------------------ battle result
export interface BattleReport {
  won: boolean;
  loot: Loot;
  items: Item[];
  exp: number;
  levelUps: string[];
  fallen: { name: string; legacy: number; cache?: number }[];
  recovered?: number;
  runOver?: 'cleared' | 'wiped';
  camp?: boolean;
  firstClear?: boolean;
  /** a training token (ลานฝึก) was earned by this win */
  token?: boolean;
  /** family of the หินตระกูล this win gave (big bosses: first clear always, later clears by chance) */
  stone?: string;
  /** rarity of the หินระดับ this win gave (first clear of the floor-40 big boss) */
  rstone?: number;
  /** ใบภารกิจ found by this win (game/quests.ts: big-boss empire writs, random tower drops) */
  writs?: Writ[];
  /** a repeat fight paid less (game/farm.ts): the shares of loot and EXP it paid, and which repeat of the day it was */
  farm?: { loot: number; exp: number; k: number };
  /** the server found the fight over faster than a person could watch it: it advanced the run but paid nothing */
  tooFast?: boolean;
}

/** how a fight is settled: the callers that know the clock / the server's verdict pass it in (the rules read no clock) */
export interface FinishOpts {
  /** pay nothing (no loot, gear, EXP, token, writ, first-clear, task tallies) and leave the farm counter alone; the run still advances */
  noReward?: boolean;
  /** a sweep's fight (game/sweep.ts): sweeps have their own daily limit, so their fights pay in full and are not counted as repeats */
  sweep?: boolean;
  /** ms epoch deciding the 06:00-Thai day of the farm counter (default: the tower clock, questNow) */
  now?: number;
}

/** settle a finished battle into the run + profile (atomic for each Fallen, GDD ch.14) */
export function finishBattle(p: Profile, opts: FinishOpts = {}): BattleReport {
  const run = p.run!;
  const b = run.battle!;
  const s = b.state;
  const won = s.result === 'win';
  const floor = b.floor;
  const kind = b.node.kind === 'recovery' ? 'elite' : b.node.kind;
  const rep: BattleReport = { won, loot: emptyLoot(), items: [], exp: 0, levelUps: [], fallen: [] };
  const bossKilled = won && s.units.some(u => u.side === 'e' && u.boss);

  for (const m of run.members) {
    if (m.fallen) continue;
    const u = s.units.find(x => x.knightUuid === m.uuid);
    const k = runKnight(p, m.uuid);
    if (!u || !k) continue;
    // career stats (per person, GDD ch.19)
    k.career.encounters++;
    k.career.kills += u.tally.kills;
    k.career.dmg += u.tally.dmg;
    k.career.heal += u.tally.heal;
    k.career.guarded += u.tally.guarded;
    k.career.highestFloor = Math.max(k.career.highestFloor, floor);
    if (bossKilled && u.alive) k.career.bossKills++;
    m.maxHp = u.maxHp;
    m.hp = u.hp;
    m.ddUsed = u.deathsDoor;
    if (!u.alive) {
      m.fallen = true;
      // a guest has no grave, legacy or gear: they simply fall out of the party
      rep.fallen.push(m.guest ? { name: `${k.name} (ผู้ร่วมทาง)`, legacy: 0 } : fall(p, k, floor, causeOf(s)));
    }
  }

  if (won) {
    const alive = run.members.filter(m => !m.fallen);
    if (opts.noReward) {
      // a fight finished faster than a person could watch it: the run goes on, nothing is paid and nothing is counted
      rep.tooFast = true;
      rep.token = false;
      for (const m of alive) if (m.hp !== undefined && m.maxHp) m.hp = Math.min(m.maxHp, m.hp + Math.floor(m.maxHp * 0.35));
    } else {
      // repeat farming (game/farm.ts): a floor already beaten, not a boss, pays less the more of them were won today
      const now = opts.now ?? questNow();
      const repeat = !opts.sweep && isRepeat(p, floor, kind);
      const k = farmCount(p, now) + 1;
      const share = repeat ? farmShare(k) : { loot: 1, exp: 1 };
      if (share.loot < 1 || share.exp < 1) rep.farm = { ...share, k };
      if (repeat) farmBump(p, now);
      rep.token = share.loot >= 1 ? earnToken(p) : false; // ลานฝึก: every full-pay tower win earns a training token (capped)
      const r = rng(p);
      const l = battleLoot(floor, kind);
      l.shards = Math.round(l.shards * (1 + 0.1 * (p.research.soul_echo ?? 0)));
      if (share.loot < 1) for (const key of ['gold', 'shards', 'ore', 'expCrystals'] as const) l[key] = Math.floor(l[key] * share.loot);
      const bossId = s.units.find(u => u.side === 'e' && u.boss)?.defId;
      p.stats.bossFirst ??= {};
      // deeper stretches reuse bosses for now: each depth pays its own first-clear reward
      const firstKey = bossId && floor > SEGMENT ? `${bossId}@${floor}` : bossId;
      if (bossKilled && firstKey && !p.stats.bossFirst[firstKey]) {
        l.crystals += 1; l.fateStones += 1; p.stats.bossFirst[firstKey] = true; rep.firstClear = true;
        if (bossId === 'B_THORN_KNIGHT') p.stats.bossFirstClear = true;
      }
      // every big boss (floor 10, 20, ...) leaves a core for divine fusion; banked like the rest of the run loot
      if (bossKilled && floor % 10 === 0) l.bossCore += 1;
      // refine ores / charm (core/refine.ts): their own stream (run seed + floor), so the item drops stay as they were
      refineDrops(l, run.seed, floor, kind, bossKilled && floor % 10 === 0, !!rep.firstClear);
      // หินตระกูล (stones.ts): every big-boss floor's first clear gives one; later clears a small chance.
      // A big-boss win ends the run as cleared, so the stone goes straight to the save.
      if (bossKilled && floor % 10 === 0 && firstKey) rep.stone = rep.firstClear ? bossFirstStone(p, firstKey) : bossRepeatStone(p, run.seed, floor);
      // หินระดับ (rarityStones.ts): the floor-40 big boss's first clear, once per save, straight to the save too
      if (bossKilled && rep.firstClear && firstKey) rep.rstone = bossRarityStone(p, firstKey);
      // ภารกิจ (quests.ts): counters for personal tasks; empire writs from big bosses; random writ drops
      bump(p, 'win');
      if (kind === 'elite' || kind === 'boss') bump(p, 'elite');
      if (bossKilled) bump(p, 'boss');
      const writs = [
        bossKilled && floor % 10 === 0 && bossId ? empireFromBoss(p, bossId, run.seed, floor, questNow()) : undefined,
        towerDrop(p, run.seed, floor, kind === 'boss' ? 'boss' : kind === 'elite' ? 'elite' : 'battle', questNow(), share.loot),
      ].filter((w): w is Writ => !!w);
      if (writs.length) rep.writs = writs;
      rep.loot = l;
      for (const key of Object.keys(l) as (keyof Loot)[]) run.loot[key] = (run.loot[key] ?? 0) + l[key];
      if (r.chance(itemDropChance(kind) * share.loot)) {
        const it = rollItem(r, nextId(p, 'i'), floor, kind === 'boss' ? 'boss' : kind === 'elite' ? 'elite' : 'normal', undefined, undefined, runLootOpts(p));
        run.items.push(it);
        rep.items.push(it);
      }
      commitRng(p, r);
      // EXP split between surviving participants
      const team = Math.floor(Math.round(battleExp(floor, kind) * (1 + 0.1 * (p.research.fallen_lessons ?? 0))) * share.exp);
      rep.exp = alive.length ? Math.floor(team / alive.length) : 0;
      for (const m of alive) {
        const k = runKnight(p, m.uuid);
        if (!k) continue;
        const up = grantExp(k, rep.exp);
        if (up) rep.levelUps.push(`${k.name} → Lv.${k.level}`);
        // short breather between floors
        if (m.hp !== undefined && m.maxHp) m.hp = Math.min(m.maxHp, m.hp + Math.floor(m.maxHp * 0.35));
      }
    }
    // recovery node: the fallen's gear returns to the stash
    if (b.node.kind === 'recovery') {
      const c = p.caches.find(x => x.id === b.node.cacheId);
      if (c) { p.items.push(...c.items); rep.recovered = c.items.length; p.caches = p.caches.filter(x => x !== c); }
    }
    run.log.push(`ชั้น ${floor}: ชนะ (${Math.round(s.time)} วิ)`);
    run.battle = undefined;
    p.stats.highestFloor = Math.max(p.stats.highestFloor, floor);
    run.camp = false;
    if (b.node.kind === 'boss' && floor >= (run.base ?? 0) + run.map.length) { rep.runOver = 'cleared'; endRun(p, 'cleared'); }
    else if (b.node.kind === 'boss') {
      // mini-boss camp (GDD ch.15): heal up, retreat is free from here
      for (const m of alive) if (m.hp !== undefined && m.maxHp) m.hp = Math.min(m.maxHp, m.hp + Math.floor(m.maxHp * 0.25));
      run.camp = true;
      rep.camp = true;
      run.log.push(`ชั้น ${floor}: ตั้งแคมป์ — ฟื้น HP และถอนตัวได้ฟรี`);
      run.floor++;
    } else run.floor++;
  } else {
    run.battle = undefined;
    rep.runOver = 'wiped';
    endRun(p, 'wiped');
  }
  return rep;
}

/**
 * Refine drops of one won battle (REFINE.sources.tower): rare ore from elite / boss wins on mid floors, and
 * on every big boss rare ore plus a chance of meteor ore; a big boss's first clear adds a meteor ore and a
 * blacksmith charm. Rolled on a stream of its own (run seed + floor: one battle per floor), never the profile RNG.
 */
export function refineDrops(l: Loot, runSeed: string, floor: number, kind: string, bigBoss: boolean, firstClear: boolean) {
  const t = REFINE.sources.tower;
  const r = new Rng(seedState(`${runSeed}|refine|f${floor}`));
  const frac = (x: number) => Math.floor(x) + (r.chance(x - Math.floor(x)) ? 1 : 0);
  if (bigBoss) {
    l.oreRare += frac(t.bigRare);
    l.oreStar += frac(t.bigStar) + (firstClear ? t.firstStar : 0);
    if (firstClear) l.smithCharm += t.firstCharm;
  } else if (floor >= t.rareFrom && (kind === 'elite' || kind === 'boss')) {
    l.oreRare += frac(kind === 'boss' ? t.bossRare : t.eliteRare);
  }
}

function causeOf(s: BattleState): string {
  const boss = s.units.find(u => u.side === 'e' && u.boss);
  if (boss) return ENEMIES[boss.defId].nameTh;
  const e = s.units.find(u => u.side === 'e');
  return e ? ENEMIES[e.defId].nameTh : 'ป่ากระซิบ';
}

/** mark dead -> gear to cache -> record -> legacy once -> remove from formation/roster */
function fall(p: Profile, k: ReturnType<typeof knight> & object, floor: number, cause: string) {
  const items = Object.values(k.gear).map(id => p.items.find(i => i.id === id)!).filter(Boolean);
  let cacheId: string | undefined;
  if (items.length) {
    cacheId = nextId(p, 'c');
    p.items = p.items.filter(i => !items.includes(i));
    p.caches.push({ id: cacheId, floor, owner: k.name, items, runsLeft: 3 });
  }
  k.gear = {};
  const legacy = legacyFor(k.level, k.career);
  p.res.legacy += legacy;
  p.fallen.push({ uuid: k.uuid, name: k.name, classId: k.classId, rarity: k.rarity, growth: k.growth, level: k.level, floor, cause,
    run: p.stats.runs, career: { ...k.career }, legacy, cacheId });
  p.roster = p.roster.filter(x => x.uuid !== k.uuid);
  p.formation = p.formation.map(f => (f === k.uuid ? null : f));
  return { name: k.name, legacy, cache: items.length || undefined };
}

// ------------------------------------------------------------------ leaving the tower
/** retreat between floors: free after the camp (boss cleared), else a Recall Seal or lose 30% unbanked loot */
export function retreatPenalty(p: Profile): { seal: boolean; lose: number; free?: boolean } {
  if (p.run?.camp) return { seal: false, lose: 0, free: true };
  return p.res.recallSeals > 0 ? { seal: true, lose: 0 } : { seal: false, lose: 0.3 };
}

export function retreat(p: Profile, useSeal: boolean): string {
  const run = p.run!;
  let lose = 0;
  if (run.camp) { endRun(p, 'retreated'); return 'กลับจากแคมป์ — ของทั้งหมดเข้าคลัง'; }
  if (useSeal && p.res.recallSeals > 0) p.res.recallSeals--;
  else lose = 0.3;
  if (lose) {
    for (const key of Object.keys(run.loot) as (keyof Loot)[]) run.loot[key] = Math.floor(run.loot[key] * (1 - lose));
    run.items = run.items.filter((_, i) => i % 3 !== 2); // lose roughly a third of found items
  }
  endRun(p, 'retreated');
  return lose ? 'ถอนตัวโดยไม่มี Recall Seal: ของที่ยังไม่ได้นำกลับฐานหายไป 30%' : 'ใช้ Recall Seal ถอนตัวอย่างปลอดภัย';
}

/** bank or lose loot, set injuries, age recovery caches, relief kit after a total loss */
function endRun(p: Profile, how: 'cleared' | 'retreated' | 'wiped') {
  const run = p.run!;
  run.done = how;
  if (how === 'wiped' || run.floor > (run.base ?? 0) + 1) delete p.mapHold; // something was played: the next run draws a new map
  if (how !== 'wiped') {
    for (const key of Object.keys(run.loot) as (keyof Loot)[]) {
      const map: Record<keyof Loot, keyof Profile['res']> = { gold: 'gold', shards: 'shards', crystals: 'crystals', expCrystals: 'expCrystals', ore: 'ore', fateStones: 'fateStones', bossCore: 'bossCore',
        oreRare: 'oreRare', oreStar: 'oreStar', smithCharm: 'smithCharm' };
      p.res[map[key]] = (p.res[map[key]] ?? 0) + (run.loot[key] ?? 0);
    }
    p.items.push(...run.items);
    if (how === 'cleared') p.stats.clears++;
  } else p.stats.wipes++;
  // injuries (GDD ch.14): Death's Door -> severe; ended under 30% HP -> injured
  for (const m of run.members) {
    if (m.fallen) continue;
    const k = knight(p, m.uuid);
    if (!k) continue;
    if (m.ddUsed) k.life = 'severe';
    else if (m.hp !== undefined && m.maxHp && m.hp < m.maxHp * 0.3) k.life = 'injured';
  }
  // caches last 3 runs, then salvage 20%
  for (const c of p.caches) c.runsLeft--;
  for (const c of p.caches.filter(c => c.runsLeft <= 0)) p.res.gold += Math.round(c.items.reduce((s, it) => s + itemValue(it), 0) * 0.2);
  p.caches = p.caches.filter(c => c.runsLeft > 0);
}

/** after the result screen: drop the finished run and hand out the relief kit if needed */
export function closeRun(p: Profile): string | undefined {
  p.run = undefined;
  return reliefIfNeeded(p);
}
