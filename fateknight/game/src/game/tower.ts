/**
 * A climb of the tower (GDD ch.03, 14-16, 18): node map per floor, unbanked loot, camp/retreat,
 * permadeath with recovery caches, Legacy Soul on death. Segment 1 = floors 1-10 (P2): mini-boss + camp on 5, Briar Warden on 10.
 */
import { createBattle, type BattleState } from '../core/battle';
import { ENCOUNTERS, ENEMIES } from '../core/data';
import { itemValue, partyKinds, rollItem, type Item, type RollOpts } from '../core/items';
import { battleExp, battleLoot, emptyLoot, grantExp, itemDropChance, legacyFor, type Loot, type NodeKind } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import { applySynergies } from '../core/synergy';
import { bonusFor, canFight, commitRng, gearFxFor, knight, nextId, reliefIfNeeded, rng, type Profile } from './profile';
import { earnToken } from './training';
import { STRETCHES, stretchCycle, stretchOf, type BossPreview } from './stretches';
import { bossFirstStone, bossRepeatStone } from './stones';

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

export interface MapNode { kind: NodeKind; enc?: string; cacheId?: string; event?: string }
export interface RunMember { uuid: string; slot: number; hp?: number; maxHp?: number; ddUsed: boolean; fallen: boolean }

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
}

// ------------------------------------------------------------------ map
/** GDD ch.15 floor template: 1 normal, 2 branch, 3 normal/elite, 4 shop/rest, 5 mini-boss + camp,
 *  6 elite, 7 event, 8 normal/elite, 9 rest + boss preview, 10 main boss. Foes and bosses come from the
 *  stretch the floors belong to (stretches.ts). */
export function genMap(r: Rng, p: Profile, base = 0): MapNode[][] {
  const st = stretchOf(base + 1);
  const enc = (f: number) => r.pick(st.enc[f]);
  const map: MapNode[][] = [
    [{ kind: 'battle', enc: enc(1) }],
    [{ kind: 'battle', enc: enc(2) }, { kind: 'event', event: r.pick(EVENT_IDS) }],
    [{ kind: 'battle', enc: enc(3) }, { kind: 'elite', enc: enc(3) }],
    [{ kind: 'rest' }, { kind: 'shop' }, { kind: 'event', event: r.pick(EVENT_IDS) }],
    [{ kind: 'boss', enc: st.miniBoss }],
    [{ kind: 'elite', enc: enc(6) }, { kind: 'battle', enc: enc(6) }],
    [{ kind: 'event', event: r.pick(EVENT_IDS) }, { kind: 'battle', enc: enc(7) }],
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

export function startRun(p: Profile, base = 0): string | undefined {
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
  const map = genMap(r, p, base);
  commitRng(p, r);
  p.stats.runs++;
  p.run = { seed, floor: base + 1, base, map, members, loot: emptyLoot(), items: [], log: [] };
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
      const enc = ENCOUNTERS.find(e => e.id === node.enc)!;
      const party = run.members.filter(m => !m.fallen).map(m => {
        const k = knight(p, m.uuid)!;
        return { knight: k, slot: m.slot, hp: m.hp, deathsDoorUsed: m.ddUsed, bonus: bonusFor(p, k), gearFx: gearFxFor(p, k) };
      });
      const fams = party.map(x => x.knight.classId);
      for (const x of party) applySynergies(x.bonus, fams);
      // elites/recovery guards fight at a deeper stat tier (+4 floors ~ +20% stats)
      const tier = node.kind === 'elite' || node.kind === 'recovery' ? run.floor + 4 : run.floor;
      const state = createBattle(party, enc, tier, `${run.seed}-f${run.floor}-${node.kind}`);
      run.battle = { state, node, floor: run.floor };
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
      run.shop = { floor: run.floor, stock: [0, 1, 2].map(() => rollItem(r, nextId(p, 'i'), run.floor, 'shop', undefined, undefined, runLootOpts(p))) };
      return undefined;
    }
  }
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

// ------------------------------------------------------------------ events (GDD ch.16 subset)
export interface EventChoice { label: string; preview: string; can?: (p: Profile) => boolean; apply: (p: Profile, r: Rng) => string }
export interface EventDef { id: string; title: string; text: string; choices: EventChoice[] }

const hurtAll = (run: RunState, pct: number) => { for (const m of livingMembers(run)) { const max = m.maxHp ?? 0; if (max) m.hp = Math.max(1, (m.hp ?? max) - Math.floor(max * pct)); } };
const healAll = (run: RunState, pct: number) => { for (const m of livingMembers(run)) { const max = m.maxHp ?? 0; if (max) m.hp = Math.min(max, (m.hp ?? max) + Math.floor(max * pct)); } };

export const EVENTS: EventDef[] = [
  { id: 'shrine', title: 'ศาลเจ้าที่ถูกลืม', text: 'ศาลหินเก่าคลุมด้วยมอส แสงอุ่นลอดผ่านรอยแตก มีที่วางเครื่องบูชา',
    choices: [
      { label: 'ถวาย 40 Gold', preview: 'Gold ในคลัง −40 • ทีมฟื้น HP 35%', can: p => p.res.gold >= 40, apply: p => { p.res.gold -= 40; healAll(p.run!, 0.35); return 'แสงอุ่นโอบทีม บาดแผลสมานลง'; } },
      { label: 'เดินผ่านไป', preview: 'ไม่มีอะไรเกิดขึ้น', apply: () => 'คุณทิ้งศาลไว้เบื้องหลัง' },
    ] },
  { id: 'chest', title: 'หีบต้องสาป', text: 'หีบเหล็กดำพันด้วยโซ่หนาม กลิ่นเลือดจาง ๆ ลอยออกมา',
    choices: [
      { label: 'ง้างเปิด', preview: 'ได้อุปกรณ์ระดับหายาก • ทุกคนเสีย HP 15%', apply: (p, r) => {
        const it = rollItem(r, nextId(p, 'i'), p.run!.floor, 'boss', undefined, 2);
        p.run!.items.push(it); hurtAll(p.run!, 0.15); return `ได้ ${it.name} แต่หนามบาดทุกคน`; } },
      { label: 'ไม่แตะต้อง', preview: 'ปลอดภัย', apply: () => 'บางสิ่งควรถูกปิดไว้' },
    ] },
  { id: 'altar', title: 'แท่นบูชาเลือด', text: 'แท่นหินจารึกคำสาบาน รอยเลือดแห้งเป็นทางไหลลงร่องสลัก',
    choices: [
      { label: 'กรีดเลือดถวาย', preview: 'ทุกคนเสีย HP 20% • ได้ EXP Crystal 2', apply: p => { hurtAll(p.run!, 0.2); p.run!.loot.expCrystals += 2; return 'แท่นรับเลือดและคืนผลึกความรู้'; } },
      { label: 'ปฏิเสธ', preview: 'ไม่มีอะไรเกิดขึ้น', apply: () => 'คุณไม่ทำสัญญากับสิ่งที่ไม่รู้จัก' },
    ] },
  { id: 'wagon', title: 'เกวียนเสบียง', text: 'เกวียนพลิกคว่ำข้างทาง ของบางส่วนยังใช้ได้ แต่ขนไปได้อย่างเดียว',
    choices: [
      { label: 'ขวดยา', preview: 'ทีมฟื้น HP 30%', apply: p => { healAll(p.run!, 0.3); return 'ทุกคนได้พักดื่มยา'; } },
      { label: 'แร่เหล็ก', preview: 'แร่ +6', apply: p => { p.run!.loot.ore += 6; return 'ได้แร่ 6 ก้อน'; } },
      { label: 'หินวิญญาณ', preview: 'หินวิญญาณ +40', apply: p => { p.run!.loot.shards += 40; return 'ได้หินวิญญาณ 40'; } },
    ] },
  { id: 'wounded', title: 'อัศวินบาดเจ็บ', text: 'อัศวินจากกองอื่นนอนพิงต้นไม้ เขาขอความช่วยเหลือและเสนอตราเรียกกลับเป็นค่าตอบแทน',
    choices: [
      { label: 'ช่วยพาไปที่ปลอดภัย', preview: 'ทุกคนเสีย HP 10% • ได้ Recall Seal 1', apply: p => { hurtAll(p.run!, 0.1); p.res.recallSeals++; return 'เขามอบ Recall Seal ให้อย่างซาบซึ้ง'; } },
      { label: 'ทิ้งไว้', preview: 'ไม่มีอะไรเกิดขึ้น', apply: () => 'เสียงไอของเขาค่อย ๆ จางหาย' },
    ] },
];
const EVENT_IDS = EVENTS.map(e => e.id);

export function eventChoose(p: Profile, idx: number): string {
  const run = p.run!;
  const ev = EVENTS.find(e => e.id === run.event?.id)!;
  const c = ev.choices[idx];
  if (c.can && !c.can(p)) return 'ทำไม่ได้';
  const r = new Rng(seedState(`${run.seed}-ev${run.floor}`));
  const msg = c.apply(p, r);
  run.log.push(`ชั้น ${run.floor}: ${ev.title} — ${msg}`);
  run.event = undefined;
  run.camp = false; run.gearOk = false;
  run.floor++;
  return msg;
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
}

/** settle a finished battle into the run + profile (atomic for each Fallen, GDD ch.14) */
export function finishBattle(p: Profile): BattleReport {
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
    const k = knight(p, m.uuid);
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
      rep.fallen.push(fall(p, k, floor, causeOf(s)));
    }
  }

  if (won) {
    rep.token = earnToken(p); // ลานฝึก: every tower win earns a training token (capped)
    const r = rng(p);
    const l = battleLoot(floor, kind);
    l.shards = Math.round(l.shards * (1 + 0.1 * (p.research.soul_echo ?? 0)));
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
    // หินตระกูล (stones.ts): every big-boss floor's first clear gives one; later clears a small chance.
    // A big-boss win ends the run as cleared, so the stone goes straight to the save.
    if (bossKilled && floor % 10 === 0 && firstKey) rep.stone = rep.firstClear ? bossFirstStone(p, firstKey) : bossRepeatStone(p, run.seed, floor);
    rep.loot = l;
    for (const key of Object.keys(l) as (keyof Loot)[]) run.loot[key] = (run.loot[key] ?? 0) + l[key];
    if (r.chance(itemDropChance(kind))) {
      const it = rollItem(r, nextId(p, 'i'), floor, kind === 'boss' ? 'boss' : kind === 'elite' ? 'elite' : 'normal', undefined, undefined, runLootOpts(p));
      run.items.push(it);
      rep.items.push(it);
    }
    commitRng(p, r);
    // EXP split between surviving participants
    const alive = run.members.filter(m => !m.fallen);
    const team = Math.round(battleExp(floor, kind) * (1 + 0.1 * (p.research.fallen_lessons ?? 0)));
    rep.exp = alive.length ? Math.floor(team / alive.length) : 0;
    for (const m of alive) {
      const k = knight(p, m.uuid)!;
      const up = grantExp(k, rep.exp);
      if (up) rep.levelUps.push(`${k.name} → Lv.${k.level}`);
      // short breather between floors
      if (m.hp !== undefined && m.maxHp) m.hp = Math.min(m.maxHp, m.hp + Math.floor(m.maxHp * 0.35));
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
  if (how !== 'wiped') {
    for (const key of Object.keys(run.loot) as (keyof Loot)[]) {
      const map: Record<keyof Loot, keyof Profile['res']> = { gold: 'gold', shards: 'shards', crystals: 'crystals', expCrystals: 'expCrystals', ore: 'ore', fateStones: 'fateStones', bossCore: 'bossCore' };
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
