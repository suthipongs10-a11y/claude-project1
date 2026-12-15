/**
 * Tower events (GDD ch.16): what happens on a "?" node. Every choice shows its stakes before it is
 * picked (a gamble shows its odds), costs and rewards scale with the floor, and nothing here touches
 * summon odds or pity.
 *
 *  - EVENTS: the catalogue. Each event has a category (shown as a tag), where it may appear (zone,
 *    min floor, local floors), a rarity weight, and 2-3 choices. A choice may be locked; `need` says why
 *    (e.g. "ต้องมีอัศวินตระกูลศักดิ์สิทธิ์ในทีม").
 *  - pickEvent: the weighted pick a map uses for each event node (one RNG draw per node, so the map's
 *    stream is the same as the old flat pick). No event repeats within a run; events met in the last
 *    few runs (Profile.evSeen) weigh less.
 *  - Run boons / curses (BOONS): small run-long bonuses kept in RunState.boons and merged into each
 *    knight's battle Bonus by applyBoons (tower.ts chooseNode). Some only count against the stretch's
 *    big boss (lore events that weaken or enrage it).
 *  - Chains: a choice may schedule a follow-up event on a later event node of the same run (scheduleFollowUp).
 *  - Guests: a wandering knight may join for the rest of the run (RunState.guest). A guest is not in the
 *    roster, gets no grave, legacy or gear, and leaves when the run ends.
 *
 * Only types are imported from tower.ts so the two modules have no load-order cycle.
 */
import { TUNE, type Bonus } from '../core/battle';
import { CLASSES } from '../core/data';
import { DEX_FAMILIES } from '../core/dex';
import { safeCap } from '../core/refine';
import { fillAffixes, itemValue, QUALITY_TH, rollItem, type Item, type LootSource, type Quality } from '../core/items';
import { derive, rollKnight, RARITY_TH } from '../core/knight';
import { SUMMON_POOL } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import { applySynergies } from '../core/synergy';
import { bonusFor, knight, nextId, toRec, type KnightRec, type Profile } from './profile';
import { grantStone, seededFamily, stoneName } from './stones';
import { empireFromEvent, questNow } from './quests';
import { FARM_SIDE, sideCut, type SideStep } from './farm';
import { stretchOf, type StretchDef } from './stretches';
import type { MapNode, RunMember, RunState } from './tower';

// ------------------------------------------------------------------ boons & curses
export interface BoonDef {
  id: string; name: string; icon: string; curse?: boolean;
  /** one-line effect shown on the chip's detail */
  desc: string;
  /** only in the fight against this stretch's big boss (local floor 10) */
  bigBossOnly?: boolean;
  apply: (b: Bonus) => void;
}
/** run-long boons and curses: small on purpose (a few % each), gone when the run ends */
export const BOONS: Record<string, BoonDef> = {
  valor: { id: 'valor', name: 'ดาบกล้า', icon: '⚔', desc: 'พลังโจมตีทั้งทีม +4%', apply: b => { b.atkPct += 0.04; } },
  ward: { id: 'ward', name: 'ม่านคุ้มภัย', icon: '⛨', desc: 'เกราะและต้านเวททั้งทีม +6%', apply: b => { b.armorPct += 0.06; b.resistPct += 0.06; } },
  vigor: { id: 'vigor', name: 'เลือดอุ่น', icon: '♥', desc: 'HP สูงสุดทั้งทีม +5%', apply: b => { b.hpPct += 0.05; } },
  haste: { id: 'haste', name: 'สายลมเร่ง', icon: '≋', desc: 'ลดคูลดาวน์สกิล 4%', apply: b => { b.cdr += 0.04; } },
  dawn: { id: 'dawn', name: 'โล่อรุณ', icon: '◈', desc: 'เริ่มการต่อสู้พร้อมโล่ 3% ของ HP สูงสุด', apply: b => { b.startBarrier += 0.03; } },
  hawk: { id: 'hawk', name: 'ตาเหยี่ยว', icon: '◎', desc: 'โอกาสคริติคอล +3%', apply: b => { b.critAdd += 0.03; } },
  holy: { id: 'holy', name: 'น้ำมนต์', icon: '✚', desc: 'การรักษาที่ให้ผู้อื่น +8%', apply: b => { b.healPct += 0.08; } },
  ember: { id: 'ember', name: 'ไฟในอก', icon: '✹', desc: 'เริ่มการต่อสู้พร้อมพลังท่าไม้ตาย 6%', apply: b => { b.startEnergy = Math.min(1, b.startEnergy + 0.06); } },
  steed: { id: 'steed', name: 'ฝีเท้าม้าศึก', icon: '➶', desc: 'หลบหลีก +3%', apply: b => { b.evade += 0.03; } },
  dragon: { id: 'dragon', name: 'ไฟมังกร', icon: '♨', desc: 'ดาเมจต่อบอสทุกตัว +4%', apply: b => { b.bossDmg += 0.04; } },
  slayer: { id: 'slayer', name: 'จุดอ่อนจ้าว', icon: '♛', desc: 'ดาเมจต่อบอสใหญ่ของช่วงนี้ +6%', bigBossOnly: true, apply: b => { b.bossDmg += 0.06; } },
  // curses
  frail: { id: 'frail', name: 'ร่างเปราะ', icon: '☍', curse: true, desc: 'HP สูงสุดทั้งทีม −4%', apply: b => { b.hpPct -= 0.04; } },
  rust: { id: 'rust', name: 'สนิมกัดใบ', icon: '⚚', curse: true, desc: 'พลังโจมตีทั้งทีม −3%', apply: b => { b.atkPct -= 0.03; } },
  chains: { id: 'chains', name: 'โซ่ตรวน', icon: '⛓', curse: true, desc: 'คูลดาวน์สกิลนานขึ้น 3%', apply: b => { b.cdr -= 0.03; } },
  wound: { id: 'wound', name: 'แผลไม่สมาน', icon: '✖', curse: true, desc: 'การรักษาที่ให้ผู้อื่น −10%', apply: b => { b.healPct -= 0.1; } },
  wrath: { id: 'wrath', name: 'โทสะจ้าว', icon: '☠', curse: true, desc: 'ดาเมจต่อบอสใหญ่ของช่วงนี้ −5%', bigBossOnly: true, apply: b => { b.bossDmg -= 0.05; } },
};

/** merge the run's boons into one knight's battle bonus (unknown ids from other versions are skipped) */
export function applyBoons(run: Pick<RunState, 'boons'>, b: Bonus, bigBoss: boolean) {
  for (const id of run.boons ?? []) {
    const d = BOONS[id];
    if (d && (!d.bigBossOnly || bigBoss)) d.apply(b);
  }
}
export const runBoons = (run: Pick<RunState, 'boons'>): BoonDef[] => (run.boons ?? []).map(id => BOONS[id]).filter(Boolean);

// ------------------------------------------------------------------ event types
export type EventCat = 'gamble' | 'trade' | 'blessing' | 'party' | 'merchant' | 'knight' | 'lore' | 'jackpot' | 'chain';
export const CAT_TH: Record<EventCat, string> = {
  gamble: 'เสี่ยงโชค', trade: 'แลกเปลี่ยน', blessing: 'พรและคำสาป', party: 'ขึ้นกับทีม', merchant: 'พ่อค้าและช่าง',
  knight: 'อัศวิน', lore: 'ตำนาน', jackpot: 'หายาก', chain: 'ต่อเนื่อง',
};

/** everything a choice needs: the save, the run, the floor (absolute and within the stretch) and its zone */
export interface EvCtx { p: Profile; run: RunState; F: number; l: number; st: StretchDef; tier: number; /** set on a floor already beaten (farm.ts sideCut) */ cut?: SideStep }
type Txt = string | ((c: EvCtx) => string);

export interface EventChoice {
  label: Txt;
  /** what happens, shown before picking (odds included) */
  preview: Txt;
  /** why it is locked right now (undefined = available) */
  need?: (c: EvCtx) => string | undefined;
  /** the party trait this choice draws on (badge), e.g. 'ตระกูลศักดิ์สิทธิ์' */
  via?: string;
  apply: (c: EvCtx, r: Rng) => string;
}
export interface EventDef {
  id: string; title: string; cat: EventCat; text: Txt;
  /** rarity weight in the pick (default 10) */
  weight?: number;
  /** earliest absolute floor */
  minFloor?: number;
  /** only in these stretches (zone ids) */
  zones?: string[];
  /** only on these local floors (2, 4, 7): chain openers sit early so their follow-up has room */
  at?: number[];
  /** families the event favours: weight x1.5 if the party has one, x0.6 if not */
  affinity?: string[];
  /** extra condition at map time (party = class ids of the starting team) */
  when?: (p: Profile, base: number, party: string[]) => boolean;
  /** never picked at random: only placed by a chain */
  followUp?: boolean;
  choices: EventChoice[];
}

// ------------------------------------------------------------------ helpers
const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5);
/** gold scaled like one normal battle on floor F (25 + 8F) */
export const goldAt = (F: number, m: number) => round5((25 + 8 * F) * m);
const G = (c: EvCtx, m: number) => goldAt(c.F, m);
const S = (c: EvCtx, m: number) => Math.max(1, Math.round((8 + Math.floor(c.F / 5)) * 2 * m));
const O = (c: EvCtx, m: number) => Math.max(1, Math.round(5 * c.tier * m));
const famTh = (f: string) => DEX_FAMILIES.find(([x]) => x === f)?.[1] ?? f;
export const txt = (t: Txt, c: EvCtx) => (typeof t === 'function' ? t(c) : t);

const living = (run: RunState) => run.members.filter(m => !m.fallen);
/** roster knight or the run's guest */
export const memberKnight = (p: Profile, run: RunState, uuid: string): KnightRec | undefined =>
  knight(p, uuid) ?? (run.guest?.uuid === uuid ? run.guest : undefined);
const partyKnights = (c: EvCtx) => living(c.run).map(m => memberKnight(c.p, c.run, m.uuid)).filter((k): k is KnightRec => !!k);
const fams = (c: EvCtx) => new Set(partyKnights(c).map(k => CLASSES[k.classId]?.family));
const hasFam = (c: EvCtx, fs: string[]) => fs.some(f => fams(c).has(f));
const famNeed = (fs: string[]) => (c: EvCtx) => (hasFam(c, fs) ? undefined : `ต้องมีอัศวินตระกูล${fs.map(famTh).join('หรือตระกูล')}ในทีม`);
const famVia = (fs: string[]) => `ตระกูล${fs.map(famTh).join('/')}`;
const goldNeed = (m: number) => (c: EvCtx) => (c.p.res.gold >= G(c, m) ? undefined : `Gold ในคลังไม่พอ (มี ${c.p.res.gold} ต้องใช้ ${G(c, m)})`);
const pay = (c: EvCtx, n: number) => { c.p.res.gold -= n; };
const addGold = (c: EvCtx, n: number) => { c.run.loot.gold += n; };

/** members whose max HP is not known yet (no battle fought this run): work it out as a battle would */
export function ensureHp(p: Profile, run: RunState) {
  const ks = living(run).map(m => memberKnight(p, run, m.uuid));
  const ids = ks.filter((k): k is KnightRec => !!k).map(k => k.classId);
  for (const m of living(run)) {
    if (m.maxHp) continue;
    const k = memberKnight(p, run, m.uuid);
    if (!k) continue;
    const b = bonusFor(p, k);
    applySynergies(b, ids);
    applyBoons(run, b, false);
    m.maxHp = Math.floor(derive(k, b.stats).maxHp * TUNE.hpScale * (1 + b.hpPct));
    m.hp ??= m.maxHp;
  }
}
/** every living member loses pct of max HP (never below 1) */
export function hurtAll(run: RunState, pct: number) {
  for (const m of living(run)) { const max = m.maxHp ?? 0; if (max) m.hp = Math.max(1, (m.hp ?? max) - Math.floor(max * pct)); }
}
export function healAll(run: RunState, pct: number) {
  for (const m of living(run)) { const max = m.maxHp ?? 0; if (max) m.hp = Math.min(max, (m.hp ?? max) + Math.floor(max * pct)); }
}
function hurtOne(m: RunMember | undefined, pct: number) {
  if (!m?.maxHp) return;
  m.hp = Math.max(1, (m.hp ?? m.maxHp) - Math.floor(m.maxHp * pct));
}
function addBoon(c: EvCtx, id: string): string {
  (c.run.boons ??= []).push(id);
  const d = BOONS[id];
  return `${d.curse ? 'คำสาป' : 'พร'} "${d.name}" (${d.desc})`;
}
const boonLine = (id: string) => `${BOONS[id].curse ? 'คำสาป' : 'พร'} "${BOONS[id].name}": ${BOONS[id].desc} จนจบการปีน`;
/**
 * An event's item. On a floor already beaten (c.cut) it is lower grade and, unless it was paid for, may not be
 * there at all: the miss leaves a little ore and a placeholder that is not added to the run. The miss roll has
 * its own stream, so the event's main stream is the same on a first visit and a revisit.
 */
function giveItem(c: EvCtx, r: Rng, source: LootSource, q?: Quality, paid = false): Item {
  const cut = c.cut;
  if (cut && !paid && !new Rng(seedState(`${c.run.seed}-evgear${c.F}-${c.run.items.length}`)).chance(cut.gear)) {
    c.run.loot.ore += FARM_SIDE.missOre;
    return { id: '', slot: 'main', name: `เศษแร่ ${FARM_SIDE.missOre} ก้อน (ชั้นนี้เคยผ่านแล้ว ของดีถูกเก็บไปก่อน)`, tier: 1, quality: 0, base: {}, affixes: [], plus: 0 };
  }
  const it = rollItem(r, nextId(c.p, 'i'), c.F, source, undefined, q, cut ? { down: { tier: cut.tier, quality: cut.quality } } : undefined);
  c.run.items.push(it);
  return it;
}
/** the run's highest-level living member (the one who steps forward) */
const champion = (c: EvCtx) => living(c.run).map(m => ({ m, k: memberKnight(c.p, c.run, m.uuid) })).filter(x => x.k)
  .sort((a, b) => b.k!.level - a.k!.level)[0];
const hasCurse = (c: EvCtx) => runBoons(c.run).some(b => b.curse);
const partyFull = (c: EvCtx) => living(c.run).length >= 5;

/** the free slot a guest takes (front for melee, back for ranged, else any) */
function guestSlot(run: RunState, melee: boolean): number | undefined {
  const used = new Set(living(run).map(m => m.slot));
  const order = melee ? [0, 1, 2, 3, 4] : [2, 3, 4, 0, 1];
  return order.find(s => !used.has(s));
}
/** the knight who would join on this floor: fixed by the run seed, so the preview and the result agree */
export function guestFor(c: EvCtx): KnightRec {
  const r = new Rng(seedState(`${c.run.seed}-guest${c.F}`));
  const lv = Math.max(1, Math.round(partyKnights(c).reduce((s, k) => s + k.level, 0) / Math.max(1, partyKnights(c).length)));
  const cls = r.pick(SUMMON_POOL);
  const k = toRec(c.p, rollKnight(r, cls, `guest-${c.run.seed}-${c.F}`, 2, lv));
  return k;
}
const guestLine = (c: EvCtx) => { const k = guestFor(c); return `${k.name} (${CLASSES[k.classId].nameTh} ${RARITY_TH[k.rarity]} Lv.${k.level})`; };
function joinGuest(c: EvCtx): string {
  const k = guestFor(c);
  const slot = guestSlot(c.run, CLASSES[k.classId].range === 'melee');
  if (slot === undefined || c.run.guest) return 'ทีมเต็มแล้ว เขาจึงเดินจากไป';
  c.run.guest = k;
  c.run.members.push({ uuid: k.uuid, slot, ddUsed: false, fallen: false, guest: true });
  ensureHp(c.p, c.run);
  return `${k.name} ร่วมทางจนจบการปีนนี้`;
}
const guestNeed = (c: EvCtx) => (c.run.guest ? 'มีผู้ร่วมทางอยู่แล้ว' : partyFull(c) ? 'ทีมเต็ม 5 คนแล้ว' : undefined);

/** the weapon a ghost smith would work on: lowest + among weapons the living roster members wear (only within the
 *  safe refine levels: a free +1 never skips a roll that could fail) */
function smithTarget(c: EvCtx): Item | undefined {
  const its = partyKnights(c).map(k => (k.gear.main ? c.p.items.find(i => i.id === k.gear.main) : undefined)).filter((i): i is Item => !!i && i.plus < safeCap(i.quality));
  return its.sort((a, b) => a.plus - b.plus || b.quality - a.quality)[0];
}
/** an equipped item with affixes: its lowest affix can be re-rolled */
function rerollTarget(c: EvCtx): Item | undefined {
  const its = partyKnights(c).flatMap(k => Object.values(k.gear).map(id => c.p.items.find(i => i.id === id))).filter((i): i is Item => !!i && i.affixes.length > 0);
  return its.sort((a, b) => b.quality - a.quality || b.tier - a.tier)[0];
}
/** the cheapest item found on this run (what a pawnbroker takes) */
const pawnTarget = (c: EvCtx) => c.run.items.slice().sort((a, b) => itemValue(a) - itemValue(b))[0];
const mysteryPrice = (c: EvCtx) => Math.max(G(c, 1.1), 50 * c.tier);

/** schedule a chain's follow-up on the latest later event node; add one on local floor 8 if none is left */
export function scheduleFollowUp(run: RunState, id: string) {
  const base = run.base ?? 0, cur = run.floor - base - 1;
  for (let i = run.map.length - 2; i > cur; i--) {
    const n = run.map[i].find(x => x.kind === 'event' && !x.chain);
    if (n) { n.event = id; n.chain = true; return; }
  }
  const f = Math.min(run.map.length - 2, Math.max(cur + 1, 7));
  run.map[f]?.push({ kind: 'event', event: id, chain: true });
}
const flag = (c: EvCtx, k: string) => { (c.run.flags ??= {})[k] = c.F; };

const LEAVE = (msg: string, label = 'เดินผ่านไป'): EventChoice => ({ label, preview: 'ไม่มีอะไรเกิดขึ้น', apply: () => msg });

// ------------------------------------------------------------------ the catalogue
export const EVENTS: EventDef[] = [
  // ---------------------------------------------------------------- the original five (kept, sharpened)
  { id: 'shrine', title: 'ศาลเจ้าที่ถูกลืม', cat: 'blessing', affinity: ['holy'],
    text: 'ศาลหินเก่าคลุมด้วยมอส แสงอุ่นลอดผ่านรอยแตก มีที่วางเครื่องบูชาว่างเปล่า',
    choices: [
      { label: c => `ถวาย ${G(c, 0.5)} Gold`, preview: c => `Gold ในคลัง −${G(c, 0.5)} • ทีมฟื้น HP 35%`, need: goldNeed(0.5),
        apply: c => { pay(c, G(c, 0.5)); healAll(c.run, 0.35); return 'แสงอุ่นโอบทีม บาดแผลสมานลง'; } },
      { label: 'สวดภาวนา', via: famVia(['holy']), need: famNeed(['holy']), preview: `ทีมฟื้น HP 25% • ${boonLine('holy')}`,
        apply: c => { healAll(c.run, 0.25); return `บทสวดปลุกศาลให้ตื่น ได้${addBoon(c, 'holy')}`; } },
      LEAVE('คุณทิ้งศาลไว้เบื้องหลัง'),
    ] },
  { id: 'chest', title: 'หีบต้องสาป', cat: 'trade', affinity: ['ranged', 'assassin'],
    text: 'หีบเหล็กดำพันด้วยโซ่หนาม กลิ่นเลือดจาง ๆ ลอยออกมา ใครแตะก็ต้องจ่ายด้วยเลือด',
    choices: [
      { label: 'ง้างเปิดด้วยมือ', preview: 'ได้อุปกรณ์ระดับหายาก • ทุกคนเสีย HP 15%',
        apply: (c, r) => { const it = giveItem(c, r, 'boss', 2); hurtAll(c.run, 0.15); return `ได้ ${it.name} แต่หนามบาดทุกคน`; } },
      { label: 'ปลดกลไกจากระยะห่าง', via: famVia(['ranged', 'assassin']), need: famNeed(['ranged', 'assassin']), preview: 'ได้อุปกรณ์ระดับหายาก • ทุกคนเสีย HP 5%',
        apply: (c, r) => { const it = giveItem(c, r, 'boss', 2); hurtAll(c.run, 0.05); return `ลูกศรตัดโซ่ขาด ได้ ${it.name} โดยแทบไม่มีใครบาดเจ็บ`; } },
      LEAVE('บางสิ่งควรถูกปิดไว้', 'ไม่แตะต้อง'),
    ] },
  { id: 'altar', title: 'แท่นบูชาเลือด', cat: 'trade', affinity: ['dark'],
    text: 'แท่นหินจารึกคำสาบาน รอยเลือดแห้งเป็นทางไหลลงร่องสลัก มีเสียงกระซิบขอ "อีกเพียงหยด"',
    choices: [
      { label: 'กรีดเลือดถวาย', preview: 'ทุกคนเสีย HP 20% • EXP Crystal +2', apply: c => { hurtAll(c.run, 0.2); c.run.loot.expCrystals += 2; return 'แท่นรับเลือดและคืนผลึกความรู้'; } },
      { label: 'สาบานด้วยเลือด', preview: `ทุกคนเสีย HP 12% • ${boonLine('valor')}`, apply: c => { hurtAll(c.run, 0.12); return `คำสาบานติดตัวไป ได้${addBoon(c, 'valor')}`; } },
      LEAVE('คุณไม่ทำสัญญากับสิ่งที่ไม่รู้จัก', 'ปฏิเสธ'),
    ] },
  { id: 'wagon', title: 'เกวียนเสบียง', cat: 'trade',
    text: 'เกวียนพลิกคว่ำข้างทาง ของบางส่วนยังใช้ได้ แต่ขนไปได้อย่างเดียว',
    choices: [
      { label: 'ขวดยา', preview: 'ทีมฟื้น HP 30%', apply: c => { healAll(c.run, 0.3); return 'ทุกคนได้พักดื่มยา'; } },
      { label: 'แร่เหล็ก', preview: c => `แร่ +${O(c, 0.8)}`, apply: c => { c.run.loot.ore += O(c, 0.8); return `ได้แร่ ${O(c, 0.8)} ก้อน`; } },
      { label: 'หินวิญญาณ', preview: c => `หินวิญญาณ +${S(c, 2)}`, apply: c => { c.run.loot.shards += S(c, 2); return `ได้หินวิญญาณ ${S(c, 2)}`; } },
    ] },
  { id: 'wounded', title: 'อัศวินบาดเจ็บ', cat: 'chain', at: [2, 4],
    text: 'อัศวินจากกองอื่นนอนพิงต้นไม้ เลือดซึมผ่านผ้าพันแผล เขาขอให้พาไปที่ปลอดภัยและสาบานว่าจะตอบแทน',
    choices: [
      { label: 'พาไปที่ปลอดภัย', preview: 'ทุกคนเสีย HP 10% • เขาจะกลับมาตอบแทนในชั้นถัดไป (เหตุการณ์ต่อเนื่อง)',
        apply: c => { hurtAll(c.run, 0.1); flag(c, 'wounded'); scheduleFollowUp(c.run, 'wounded_return'); return 'เขาจับมือคุณแน่น "ข้าจะไม่ลืม"'; } },
      { label: 'แลกยากับตราเรียกกลับ', preview: c => `Gold ในคลัง −${G(c, 0.6)} • Recall Seal +1`, need: goldNeed(0.6),
        apply: c => { pay(c, G(c, 0.6)); c.p.res.recallSeals++; return 'เขามอบ Recall Seal ให้แลกกับยา'; } },
      LEAVE('เสียงไอของเขาค่อย ๆ จางหาย', 'ทิ้งไว้'),
    ] },

  // ---------------------------------------------------------------- gambles (odds shown)
  { id: 'dice', title: 'วงพนันกระดูก', cat: 'gamble', affinity: ['strategic'],
    text: 'ผีพนันสามตนนั่งล้อมกองไฟสีเขียว ทอยลูกเต๋าที่ทำจากข้อนิ้ว "ลงเดิมพันสิ อัศวิน ชะตาไม่เคยโกง"',
    choices: [
      { label: c => `ลงเดิมพัน ${G(c, 0.6)} Gold`, need: goldNeed(0.6),
        preview: c => `Gold ในคลัง −${G(c, 0.6)} • โอกาส 50%: ได้คืน ${G(c, 1.2)} Gold • 50%: เสียเดิมพัน`,
        apply: (c, r) => { pay(c, G(c, 0.6)); if (r.chance(0.5)) { addGold(c, G(c, 1.2)); return `เต๋าออกหกคู่! ได้ ${G(c, 1.2)} Gold`; } return 'เต๋าออกงูตา ผีหัวเราะลั่น'; } },
      { label: 'เดิมพันด้วยเลือด', preview: c => `ทุกคนเสีย HP 10% • โอกาส 50%: ได้ ${G(c, 1.2)} Gold • 50%: ไม่ได้อะไร`,
        apply: (c, r) => { hurtAll(c.run, 0.1); if (r.chance(0.5)) { addGold(c, G(c, 1.2)); return `ชนะ! ได้ ${G(c, 1.2)} Gold`; } return 'แพ้ เลือดหยดลงกองไฟเปล่า ๆ'; } },
      LEAVE('ผีพนันโห่ไล่หลัง', 'ไม่เล่น'),
    ] },
  { id: 'mimic', title: 'หีบที่หายใจได้', cat: 'gamble', minFloor: 3, affinity: ['ranged', 'assassin'],
    text: 'หีบไม้โอ๊กตั้งอยู่กลางห้องว่าง ฝาของมันขยับขึ้นลงช้า ๆ เหมือนกำลังหายใจ',
    choices: [
      { label: 'เปิดหีบ', preview: 'โอกาส 65%: ได้อุปกรณ์ (คุณภาพแบบศัตรูชั้นยอด) • 35%: หีบกินคน — ทุกคนเสีย HP 25%',
        apply: (c, r) => { if (r.chance(0.65)) { const it = giveItem(c, r, 'elite'); return `หีบจริง! ได้ ${it.name}`; } hurtAll(c.run, 0.25); return 'ฟันแหลมงับเข้าเต็มแรง — มันคือมิมิก!'; } },
      { label: 'ยิงทดสอบจากระยะไกล', via: famVia(['ranged', 'assassin']), need: famNeed(['ranged', 'assassin']),
        preview: c => `โอกาส 65%: ได้อุปกรณ์ • 35%: มิมิกตาย คายเหรียญ ${G(c, 0.6)} Gold`,
        apply: (c, r) => { if (r.chance(0.65)) { const it = giveItem(c, r, 'elite'); return `หีบจริง ได้ ${it.name}`; } addGold(c, G(c, 0.6)); return `มิมิกดิ้นตาย คาย ${G(c, 0.6)} Gold`; } },
      LEAVE('คุณเดินอ้อมหีบอย่างระวัง', 'ไม่แตะต้อง'),
    ] },
  { id: 'rift', title: 'รอยแยกแห่งเวลา', cat: 'gamble', minFloor: 3, affinity: ['arcane', 'cosmic'],
    text: 'อากาศตรงหน้าปริแตกเป็นเส้นแสง ภาพของทีมในอีกชั่วโมงข้างหน้าวูบผ่านไป ทั้งที่ยังยืนครบและที่ไม่',
    choices: [
      { label: 'แตะรอยแยก', preview: 'โอกาส 50%: ทีมฟื้น HP 60% • 50%: ทุกคนเสีย HP 12%',
        apply: (c, r) => { if (r.chance(0.5)) { healAll(c.run, 0.6); return 'เวลาย้อนบาดแผลกลับไป'; } hurtAll(c.run, 0.12); return 'เวลาเร่งไปข้างหน้า ความเหนื่อยล้าถาโถม'; } },
      { label: 'ดึงพลังรอยแยก', via: famVia(['arcane', 'cosmic']), need: famNeed(['arcane', 'cosmic']), preview: boonLine('haste'),
        apply: c => `ผนึกรอยแยกไว้ในรูน ได้${addBoon(c, 'haste')}` },
      LEAVE('รอยแยกปิดลงเงียบ ๆ', 'ถอยห่าง'),
    ] },
  { id: 'bridge', title: 'สะพานเชือกขาด', cat: 'gamble', affinity: ['mounted', 'beast'],
    text: 'สะพานเชือกเหลือเพียงเส้นเดียวพาดข้ามเหว อีกฝั่งมีซากนักเดินทางกับย่ามเงินที่ไม่มีใครเก็บ',
    choices: [
      { label: 'ปีนข้ามไป', preview: c => `โอกาส 70%: ได้ ${G(c, 1)} Gold • 30%: เชือกขาด ทุกคนเสีย HP 18%`,
        apply: (c, r) => { if (r.chance(0.7)) { addGold(c, G(c, 1)); return `ข้ามได้ ได้ย่ามเงิน ${G(c, 1)} Gold`; } hurtAll(c.run, 0.18); return 'เชือกขาด! ทุกคนร่วงลงหินด้านล่าง'; } },
      { label: 'ให้สัตว์พาหนะกระโจนข้าม', via: famVia(['mounted', 'beast']), need: famNeed(['mounted', 'beast']), preview: c => `ได้ ${G(c, 1)} Gold แน่นอน`,
        apply: c => { addGold(c, G(c, 1)); return `กระโจนข้ามอย่างสง่า ได้ ${G(c, 1)} Gold`; } },
      LEAVE('คุณเลือกทางอ้อมที่ปลอดภัย', 'อ้อมไป'),
    ] },
  { id: 'tarot', title: 'หมอดูไพ่ชะตา', cat: 'gamble', affinity: ['strategic', 'cosmic'],
    text: 'หญิงชราคลุมผ้าดำวางไพ่สามใบลงบนหิน "จั่วหนึ่งใบ ชะตาจะเลือกท่านเอง"',
    choices: [
      { label: 'จั่วไพ่หนึ่งใบ', preview: c => `โอกาส 45%: ได้พรสุ่ม (ดาบกล้า/ม่านคุ้มภัย/เลือดอุ่น/ตาเหยี่ยว) • 30%: ${G(c, 0.8)} Gold • 25%: คำสาปสุ่ม (ร่างเปราะ/สนิมกัดใบ)`,
        apply: (c, r) => { const x = r.next(); if (x < 0.45) return `ไพ่ดวงดาว ได้${addBoon(c, r.pick(['valor', 'ward', 'vigor', 'hawk']))}`;
          if (x < 0.75) { addGold(c, G(c, 0.8)); return `ไพ่เหรียญทอง ได้ ${G(c, 0.8)} Gold`; } return `ไพ่หอคอยถล่ม โดน${addBoon(c, r.pick(['frail', 'rust']))}`; } },
      { label: 'อ่านไพ่ล่วงหน้า', via: famVia(['strategic', 'cosmic']), need: famNeed(['strategic', 'cosmic']), preview: boonLine('hawk'),
        apply: c => `คุณมองทะลุสำรับ หยิบใบที่ต้องการ ได้${addBoon(c, 'hawk')}` },
      LEAVE('หญิงชรายิ้มแล้วเก็บไพ่', 'ไม่จั่ว'),
    ] },

  // ---------------------------------------------------------------- trade-offs
  { id: 'bloodmoney', title: 'นายหน้าค้าเลือด', cat: 'trade',
    text: 'ชายผอมซีดถือขวดแก้วว่างหลายใบ "เลือดอัศวินราคาดีนักในตลาดใต้ดิน ข้าจ่ายเป็นทองทันที"',
    choices: [
      { label: 'ขายเลือดเล็กน้อย', preview: c => `ทุกคนเสีย HP 12% • ได้ ${G(c, 0.8)} Gold`, apply: c => { hurtAll(c.run, 0.12); addGold(c, G(c, 0.8)); return `ได้ ${G(c, 0.8)} Gold`; } },
      { label: 'ขายเลือดมาก', preview: c => `ทุกคนเสีย HP 25% • ได้ ${G(c, 1.8)} Gold`, apply: c => { hurtAll(c.run, 0.25); addGold(c, G(c, 1.8)); return `ขาสั่นไปหมด แต่ได้ ${G(c, 1.8)} Gold`; } },
      LEAVE('นายหน้าถอนหายใจแล้วหายไปในเงา', 'ปฏิเสธ'),
    ] },
  { id: 'pawn', title: 'โรงจำนำวิญญาณ', cat: 'trade', minFloor: 3,
    text: 'ร้านเล็ก ๆ สร้างจากโลงศพเรียงซ้อน เจ้าของร้านไร้หน้ายื่นมือออกมา "ของที่ท่านเพิ่งเก็บได้ ข้ารับซื้อทุกชิ้น"',
    choices: [
      { label: c => (pawnTarget(c) ? `จำนำ ${pawnTarget(c)!.name}` : 'จำนำอุปกรณ์'), need: c => (pawnTarget(c) ? undefined : 'ยังไม่พบอุปกรณ์ในการปีนนี้'),
        preview: c => (pawnTarget(c) ? `เสีย ${pawnTarget(c)!.name} (${QUALITY_TH[pawnTarget(c)!.quality]}) • ได้ ${Math.round(itemValue(pawnTarget(c)!) * 0.7)} Gold` : 'แลกอุปกรณ์ที่พบเป็น Gold 70% ของมูลค่า'),
        apply: c => { const it = pawnTarget(c)!; const g = Math.round(itemValue(it) * 0.7); c.run.items = c.run.items.filter(x => x !== it); addGold(c, g); return `ขาย ${it.name} ได้ ${g} Gold`; } },
      { label: 'แลกเป็นพร', need: c => (pawnTarget(c) ? undefined : 'ยังไม่พบอุปกรณ์ในการปีนนี้'),
        preview: c => (pawnTarget(c) ? `เสีย ${pawnTarget(c)!.name} • ${boonLine('valor')}` : boonLine('valor')),
        apply: c => { const it = pawnTarget(c)!; c.run.items = c.run.items.filter(x => x !== it); return `${it.name} ถูกหลอมเป็นวิญญาณดาบ ได้${addBoon(c, 'valor')}`; } },
      LEAVE('ประตูโลงศพปิดลงเบา ๆ', 'ไม่ขาย'),
    ] },
  { id: 'ore_vein', title: 'สายแร่เรืองแสง', cat: 'trade',
    text: 'ผนังหินแตกเผยสายแร่สีน้ำเงินเต้นเป็นจังหวะ ยิ่งขุดลึกยิ่งร้อนจนแสบมือ',
    choices: [
      { label: 'ขุดผิวแร่', preview: c => `ทุกคนเสีย HP 8% • แร่ +${O(c, 0.6)}`, apply: c => { hurtAll(c.run, 0.08); c.run.loot.ore += O(c, 0.6); return `ได้แร่ ${O(c, 0.6)} ก้อน`; } },
      { label: 'ขุดลึกถึงแก่น', preview: c => `ทุกคนเสีย HP 18% • แร่ +${O(c, 1.4)} • หินวิญญาณ +${S(c, 0.5)}`,
        apply: c => { hurtAll(c.run, 0.18); c.run.loot.ore += O(c, 1.4); c.run.loot.shards += S(c, 0.5); return `ได้แร่ ${O(c, 1.4)} และหินวิญญาณ ${S(c, 0.5)}`; } },
      LEAVE('แสงของสายแร่ค่อย ๆ หรี่ลง'),
    ] },
  { id: 'library', title: 'หอสมุดร้าง', cat: 'trade', affinity: ['arcane'],
    text: 'ชั้นหนังสือสูงจนมองไม่เห็นเพดาน ฝุ่นหนาเป็นนิ้ว มีเวลาอ่านได้เพียงเล่มเดียวก่อนเทียนจะดับ',
    choices: [
      { label: 'ตำรายุทธ์', preview: 'EXP Crystal +1', apply: c => { c.run.loot.expCrystals += 1; return 'ความรู้กลั่นเป็นผลึก EXP Crystal +1'; } },
      { label: 'บทสวดเยียวยา', preview: boonLine('holy'), apply: c => `ท่องจำบทสวดได้ ได้${addBoon(c, 'holy')}` },
      { label: 'ถอดรหัสม้วนต้องห้าม', via: famVia(['arcane']), need: famNeed(['arcane']), preview: `EXP Crystal +1 • ${boonLine('haste')}`,
        apply: c => { c.run.loot.expCrystals += 1; return `อักษรรูนเปิดเผยตัว EXP Crystal +1 และได้${addBoon(c, 'haste')}`; } },
    ] },
  { id: 'mirrors', title: 'ห้องกระจกเงา', cat: 'trade',
    text: 'กระจกนับร้อยบานสะท้อนทีมของคุณ เงาในกระจกยิ้มทั้งที่คุณไม่ได้ยิ้ม และยื่นมือออกมาเสนอแลกเปลี่ยน',
    choices: [
      { label: 'แลกร่างกับเงา', preview: `${boonLine('valor')} • ${boonLine('frail')}`, apply: c => `เงาคืนดาบที่คมกว่าให้ ได้${addBoon(c, 'valor')} แต่โดน${addBoon(c, 'frail')}` },
      { label: 'ทุบกระจก', preview: c => `ทุกคนเสีย HP 8% • หินวิญญาณ +${S(c, 2.5)}`, apply: c => { hurtAll(c.run, 0.08); c.run.loot.shards += S(c, 2.5); return `เศษกระจกกลายเป็นหินวิญญาณ ${S(c, 2.5)}`; } },
      LEAVE('คุณหันหลังให้เงาของตัวเอง', 'ไม่มอง'),
    ] },

  // ---------------------------------------------------------------- blessings & curses
  { id: 'statue', title: 'รูปสลักเทพนักรบ', cat: 'blessing',
    text: 'รูปสลักนักรบไร้หน้าถือดาบและโล่ ฐานจารึกว่า "ข้าจะให้หนึ่ง จงเลือกให้ดี"',
    choices: [
      { label: 'ขอพรแห่งดาบ', preview: boonLine('valor'), apply: c => `ดาบหินเปล่งแสง ได้${addBoon(c, 'valor')}` },
      { label: 'ขอพรแห่งโล่', preview: boonLine('ward'), apply: c => `โล่หินเปล่งแสง ได้${addBoon(c, 'ward')}` },
      LEAVE('รูปสลักเงียบงันดังเดิม'),
    ] },
  { id: 'idol', title: 'เทวรูปต้องสาป', cat: 'blessing', affinity: ['holy'],
    text: 'เทวรูปทองเหลืองมีอัญมณีแดงฝังแทนดวงตา รอบฐานเต็มไปด้วยโครงกระดูกของคนที่เคยแคะมันออก',
    choices: [
      { label: 'แคะอัญมณี', preview: c => `ได้ ${G(c, 1.5)} Gold • ${boonLine('rust')}`, apply: c => { addGold(c, G(c, 1.5)); return `ได้ ${G(c, 1.5)} Gold แต่โดน${addBoon(c, 'rust')}`; } },
      { label: 'ชำระคำสาปก่อนแคะ', via: famVia(['holy']), need: famNeed(['holy']), preview: c => `ได้ ${G(c, 1.5)} Gold ไม่ติดคำสาป`,
        apply: c => { addGold(c, G(c, 1.5)); return `แสงศักดิ์สิทธิ์ลบคำสาปจนหมด ได้ ${G(c, 1.5)} Gold`; } },
      LEAVE('ดวงตาแดงจ้องตามหลังคุณไป'),
    ] },
  { id: 'spring', title: 'ธารน้ำค้างจันทร์', cat: 'blessing',
    text: 'ธารน้ำใสไหลออกจากรอยแยกหิน ส่องประกายเงินแม้ไม่มีแสงจันทร์ น้ำเย็นจนชาปลายนิ้ว',
    choices: [
      { label: 'ลงอาบน้ำ', preview: 'ทีมฟื้น HP 45%', apply: c => { healAll(c.run, 0.45); return 'ความเย็นชะล้างความเหนื่อยล้า'; } },
      { label: 'กรอกใส่ขวด', preview: boonLine('holy'), apply: c => `น้ำในขวดยังเรืองแสง ได้${addBoon(c, 'holy')}` },
    ] },
  { id: 'chapel', title: 'โบสถ์แห่งความเงียบ', cat: 'blessing', minFloor: 3, affinity: ['holy', 'spirit'],
    text: 'โบสถ์หลังเล็กที่เสียงทุกเสียงหายไปทันทีที่ก้าวเข้า บนแท่นวางอุปกรณ์ส่องประกาย รอผู้ยอมสละเสียงของตน',
    choices: [
      { label: 'ปฏิญาณเงียบ', preview: `ได้อุปกรณ์ระดับหายาก • ${boonLine('chains')}`, apply: (c, r) => { const it = giveItem(c, r, 'boss', 2); return `ได้ ${it.name} แต่โดน${addBoon(c, 'chains')}`; } },
      { label: 'สวดบทเงียบ', via: famVia(['holy', 'spirit']), need: famNeed(['holy', 'spirit']), preview: boonLine('ward'),
        apply: c => `ความเงียบกลายเป็นเกราะ ได้${addBoon(c, 'ward')}` },
      LEAVE('คุณออกมาโดยไม่แตะสิ่งใด'),
    ] },
  { id: 'witch', title: 'แม่มดหนองน้ำ', cat: 'blessing',
    text: 'กระท่อมบนขาไก่ยืนอยู่กลางหนอง แม่มดกวนหม้อที่ส่งกลิ่นทั้งหอมและเหม็น "ถอนคำสาปก็ได้ ให้คำสาปก็ได้ ข้าไม่เลือกลูกค้า"',
    choices: [
      { label: c => `ซื้อยาถอนคำสาป (${G(c, 0.7)} Gold)`, need: c => (!hasCurse(c) ? 'ไม่มีคำสาปให้ถอน' : goldNeed(0.7)(c)),
        preview: c => `Gold ในคลัง −${G(c, 0.7)} • ลบคำสาปทั้งหมดของการปีนนี้ • ทีมฟื้น HP 15%`,
        apply: c => { pay(c, G(c, 0.7)); c.run.boons = (c.run.boons ?? []).filter(id => !BOONS[id]?.curse); healAll(c.run, 0.15); return 'คำสาปทั้งหมดละลายไปกับควันหม้อ'; } },
      { label: 'แลกพรกับคำสาป', preview: `${boonLine('ember')} • ${boonLine('wound')}`, apply: c => `แม่มดหัวเราะ ได้${addBoon(c, 'ember')} แต่โดน${addBoon(c, 'wound')}` },
      LEAVE('กระท่อมเดินหนีไปในหมอก', 'จากไป'),
    ] },

  // ---------------------------------------------------------------- party-conditional
  { id: 'sealed_door', title: 'ประตูผนึกรูน', cat: 'party', affinity: ['arcane'],
    text: 'ประตูหินสลักรูนเรืองแสงปิดตายห้องเก็บของ รูนกระพริบเป็นจังหวะเหมือนรอคำตอบ',
    choices: [
      { label: 'งัดด้วยกำลัง', preview: 'ทุกคนเสีย HP 10% (รูนระเบิด) • ได้อุปกรณ์', apply: (c, r) => { hurtAll(c.run, 0.1); const it = giveItem(c, r, 'normal'); return `ประตูพัง รูนระเบิดใส่ทุกคน ได้ ${it.name}`; } },
      { label: 'ถอดผนึกรูน', via: famVia(['arcane']), need: famNeed(['arcane']), preview: c => `ได้อุปกรณ์ (คุณภาพแบบศัตรูชั้นยอด) • หินวิญญาณ +${S(c, 0.5)}`,
        apply: (c, r) => { const it = giveItem(c, r, 'elite'); c.run.loot.shards += S(c, 0.5); return `รูนดับลงทีละตัว ได้ ${it.name} และหินวิญญาณ ${S(c, 0.5)}`; } },
      LEAVE('รูนกระพริบช้าลงเมื่อคุณเดินจากไป'),
    ] },
  { id: 'thief_cache', title: 'คลังลับของหัวขโมย', cat: 'party', affinity: ['assassin'],
    text: 'หลังกำแพงปลอมมีหีบเหล็กใส่ของที่โจรซ่อนไว้ กุญแจซับซ้อนและมีกลิ่นน้ำมันกับดักลอยมา',
    choices: [
      { label: 'งัดกุญแจ', preview: c => `โอกาส 50%: ได้ ${G(c, 1.3)} Gold • 50%: กับดักลูกดอก ทุกคนเสีย HP 15%`,
        apply: (c, r) => { if (r.chance(0.5)) { addGold(c, G(c, 1.3)); return `กุญแจเปิด! ได้ ${G(c, 1.3)} Gold`; } hurtAll(c.run, 0.15); return 'กับดักทำงาน ลูกดอกพุ่งใส่ทุกคน'; } },
      { label: 'สะเดาะกลอนเงียบ', via: famVia(['assassin']), need: famNeed(['assassin']), preview: c => `ได้ ${G(c, 1.3)} Gold แน่นอน`,
        apply: c => { addGold(c, G(c, 1.3)); return `กลอนคลายเงียบกริบ ได้ ${G(c, 1.3)} Gold`; } },
      LEAVE('ปล่อยให้เป็นปัญหาของโจรเอง'),
    ] },
  { id: 'lost_spirit', title: 'วิญญาณหลงทาง', cat: 'party', affinity: ['spirit', 'holy'],
    text: 'เด็กหญิงโปร่งแสงยืนร้องไห้อยู่กลางทาง เธอจำไม่ได้ว่าตัวเองตายที่ไหน และไม่มีใครมารับ',
    choices: [
      { label: 'ฟังคำร้องของเธอ', preview: 'ทุกคนเสีย HP 8% (ความหนาวของวิญญาณ) • EXP Crystal +1', apply: c => { hurtAll(c.run, 0.08); c.run.loot.expCrystals += 1; return 'เรื่องเล่าของเธอเหลือไว้เป็นผลึกความรู้'; } },
      { label: 'ส่งวิญญาณสู่สุคติ', via: famVia(['spirit', 'holy']), need: famNeed(['spirit', 'holy']), preview: c => `หินวิญญาณ +${S(c, 1.5)} • ทีมฟื้น HP 10%`,
        apply: c => { c.run.loot.shards += S(c, 1.5); healAll(c.run, 0.1); return `เธอยิ้มแล้วจางหาย ทิ้งหินวิญญาณ ${S(c, 1.5)}`; } },
      LEAVE('เสียงร้องไห้ตามหลังคุณไปอีกนาน'),
    ] },
  { id: 'dragon_egg', title: 'ไข่มังกรอุ่น', cat: 'party', zones: ['hollows', 'wilds'], affinity: ['dragon'],
    text: 'ไข่สีทองแดงขนาดเท่าโล่ฝังอยู่ในเถ้าร้อน เปลือกเต้นตุบเหมือนมีหัวใจ แม่ของมันไม่อยู่… ตอนนี้',
    choices: [
      { label: 'อิงไออุ่นจากไข่', preview: 'ทีมฟื้น HP 25%', apply: c => { healAll(c.run, 0.25); return 'ไออุ่นซึมเข้ากระดูก'; } },
      { label: 'ปลุกสายเลือดมังกร', via: famVia(['dragon']), need: famNeed(['dragon']), preview: boonLine('dragon'),
        apply: c => `ไข่ตอบรับเสียงเรียกของสายเลือด ได้${addBoon(c, 'dragon')}` },
      { label: 'ขโมยไข่ไปขาย', preview: c => `ได้ ${G(c, 1.3)} Gold • ${boonLine('wrath')}`, apply: c => { addGold(c, G(c, 1.3)); return `ได้ ${G(c, 1.3)} Gold แต่โดน${addBoon(c, 'wrath')}`; } },
    ] },
  { id: 'war_horse', title: 'ม้าศึกไร้เจ้าของ', cat: 'party', affinity: ['mounted', 'beast'],
    text: 'ม้าศึกสวมเกราะครึ่งตัวยืนข้างร่างนายที่สิ้นใจ มันกระทืบเท้าใส่ทุกคนที่เข้าใกล้',
    choices: [
      { label: 'จูงไปขายพ่อค้า', preview: c => `ได้ ${G(c, 0.8)} Gold`, apply: c => { addGold(c, G(c, 0.8)); return `ได้ ${G(c, 0.8)} Gold`; } },
      { label: 'ผูกมิตรกับม้า', via: famVia(['mounted', 'beast']), need: famNeed(['mounted', 'beast']), preview: boonLine('steed'),
        apply: c => `ม้าศึกยอมให้ลูบหัว ได้${addBoon(c, 'steed')}` },
      LEAVE('ม้าศึกยังเฝ้าร่างนายต่อไป', 'ปล่อยไว้'),
    ] },

  // ---------------------------------------------------------------- merchants & smiths
  { id: 'ghost_smith', title: 'ช่างตีเหล็กวิญญาณ', cat: 'merchant', minFloor: 2,
    text: 'เสียงค้อนกระทบทั่งดังมาจากเตาที่ไม่มีไฟ ช่างตีเหล็กโปร่งแสงพยักหน้าเรียก "งานสุดท้ายของข้า ไม่คิดค่าแรง"',
    choices: [
      { label: 'ซ่อมเกราะให้ทีม', preview: 'ทีมฟื้น HP 20%', apply: c => { healAll(c.run, 0.2); return 'รอยบุบบนเกราะหายไป ทุกคนหายใจโล่งขึ้น'; } },
      { label: c => (smithTarget(c) ? `ตีบวก ${smithTarget(c)!.name} ฟรี` : 'ตีบวกอาวุธฟรี'), need: c => (smithTarget(c) ? undefined : 'ไม่มีอาวุธที่ตีบวกต่อได้ในทีม'),
        preview: c => (smithTarget(c) ? `${smithTarget(c)!.name} +${smithTarget(c)!.plus} → +${smithTarget(c)!.plus + 1} (ไม่เสีย Gold/แร่)` : 'อาวุธ +1 ฟรี'),
        apply: c => { const it = smithTarget(c)!; it.plus++; return `ค้อนวิญญาณตีครั้งเดียว ${it.name} กลายเป็น +${it.plus}`; } },
      { label: c => `ขัดเกลาค่าเสริม (${G(c, 0.4)} Gold)`, need: c => (rerollTarget(c) ? goldNeed(0.4)(c) : 'ไม่มีอุปกรณ์ที่มีค่าเสริมในทีม'),
        preview: c => (rerollTarget(c) ? `Gold ในคลัง −${G(c, 0.4)} • สุ่มค่าเสริมที่ต่ำที่สุดของ ${rerollTarget(c)!.name} ใหม่ (อาจดีขึ้นหรือแย่ลง)` : 'สุ่มค่าเสริม 1 อย่างใหม่'),
        apply: (c, r) => { const it = rerollTarget(c)!; pay(c, G(c, 0.4));
          const n = it.affixes.length, low = it.affixes.reduce((a, b) => (b.value < a.value ? b : a));
          it.affixes = it.affixes.filter(a => a !== low);
          fillAffixes(r, it.affixes, it.tier, n);
          return `${it.name} ได้ค่าเสริมใหม่`; } },
    ] },
  { id: 'mystery_box', title: 'พ่อค้ากล่องปริศนา', cat: 'merchant',
    text: 'พ่อค้าหลังค่อมแบกกล่องไม้นับสิบ ทุกกล่องปิดตายและสั่นเบา ๆ "ไม่ดูของ ไม่คืนเงิน ไม่ถามที่มา"',
    choices: [
      { label: c => `ซื้อกล่อง (${mysteryPrice(c)} Gold)`, need: c => (c.p.res.gold >= mysteryPrice(c) ? undefined : `Gold ในคลังไม่พอ (มี ${c.p.res.gold} ต้องใช้ ${mysteryPrice(c)})`),
        preview: c => `Gold ในคลัง −${mysteryPrice(c)} • ได้อุปกรณ์ 1 ชิ้น: ธรรมดา 25% • เวทมนตร์ 50% • หายาก 22% • มหากาพย์ 3%`,
        apply: (c, r) => { c.p.res.gold -= mysteryPrice(c); const it = giveItem(c, r, 'elite', undefined, true); return `เปิดกล่องได้ ${it.name} (${QUALITY_TH[it.quality]})`; } },
      { label: c => `ซื้อยาบำรุง (${G(c, 0.4)} Gold)`, need: goldNeed(0.4), preview: c => `Gold ในคลัง −${G(c, 0.4)} • ทีมฟื้น HP 40%`,
        apply: c => { pay(c, G(c, 0.4)); healAll(c.run, 0.4); return 'ยาขมปี๋แต่ได้ผล'; } },
      LEAVE('พ่อค้าแบกกล่องเดินต่อไป', 'ไม่ซื้อ'),
    ] },
  { id: 'rune_carver', title: 'ช่างสลักรูนพเนจร', cat: 'merchant', minFloor: 3,
    text: 'ช่างสลักแขนเดียวนั่งข้างทางพร้อมสิ่วเงิน "รูนของข้าอยู่ได้แค่การเดินทางครั้งนี้ แต่มันจะช่วยให้ท่านรอดถึงยอด"',
    choices: [
      { label: c => `สลักรูนดาบ (${G(c, 0.5)} Gold)`, need: goldNeed(0.5), preview: c => `Gold ในคลัง −${G(c, 0.5)} • ${boonLine('valor')}`,
        apply: c => { pay(c, G(c, 0.5)); return `ได้${addBoon(c, 'valor')}`; } },
      { label: c => `สลักรูนอรุณ (${G(c, 0.5)} Gold)`, need: goldNeed(0.5), preview: c => `Gold ในคลัง −${G(c, 0.5)} • ${boonLine('dawn')}`,
        apply: c => { pay(c, G(c, 0.5)); return `ได้${addBoon(c, 'dawn')}`; } },
      LEAVE('ช่างสลักกลับไปเหลาสิ่วต่อ', 'ไม่จ้าง'),
    ] },

  // ---------------------------------------------------------------- knights
  { id: 'wanderer', title: 'อัศวินพเนจร', cat: 'knight', minFloor: 2,
    text: 'อัศวินไร้สังกัดนั่งลับดาบข้างกองไฟ ตราประจำตระกูลบนโล่ถูกขูดออก "ข้าขายฝีมือ ไม่ขายชื่อ"',
    choices: [
      { label: c => `จ้างร่วมทาง (${G(c, 1)} Gold)`, need: c => guestNeed(c) ?? goldNeed(1)(c),
        preview: c => `Gold ในคลัง −${G(c, 1)} • ${guestLine(c)} ร่วมทีมจนจบการปีนนี้ (ไม่เข้าค่าย ถ้าล้มจะไม่มีหลุมศพ)`,
        apply: c => { pay(c, G(c, 1)); return joinGuest(c); } },
      { label: 'ฟังเรื่องเล่าข้างกองไฟ', preview: c => `ทีมฟื้น HP 15% • คำใบ้บอส: ${c.st.big.counter}`, apply: c => { healAll(c.run, 0.15); return `เขาเล่าถึง ${c.st.big.name}: ${c.st.big.counter}`; } },
      LEAVE('เขาพยักหน้าแล้วกลับไปลับดาบ', 'จากไป'),
    ] },
  { id: 'duelist', title: 'นักดาบท้าดวล', cat: 'knight', minFloor: 2, affinity: ['martial'],
    text: 'นักดาบสวมหน้ากากเหล็กปักดาบขวางทาง "ส่งคนที่เก่งที่สุดออกมา ชนะได้ทอง แพ้ได้แผล"',
    choices: [
      { label: c => `ส่ง ${champion(c)?.k?.name.split(' ')[0] ?? 'ตัวแทน'} ลงดวล`,
        preview: c => `โอกาสชนะ ${hasFam(c, ['martial']) ? 75 : 55}%${hasFam(c, ['martial']) ? ' (มีตระกูลนักรบช่วยคุมเชิง)' : ''}: ได้ ${G(c, 1.2)} Gold • แพ้: ${champion(c)?.k?.name.split(' ')[0] ?? 'ตัวแทน'} เสีย HP 35%`,
        apply: (c, r) => { const ch = champion(c); if (r.chance(hasFam(c, ['martial']) ? 0.75 : 0.55)) { addGold(c, G(c, 1.2)); return `${ch?.k?.name} ชนะ! ได้ ${G(c, 1.2)} Gold`; }
          hurtOne(ch?.m, 0.35); return `${ch?.k?.name ?? 'ตัวแทน'} แพ้และบาดเจ็บหนัก`; } },
      { label: 'ขอเรียนท่าแทน', preview: c => `Gold ในคลัง −${G(c, 0.5)} • ${boonLine('hawk')}`, need: goldNeed(0.5),
        apply: c => { pay(c, G(c, 0.5)); return `นักดาบสอนจังหวะแทงจุดตาย ได้${addBoon(c, 'hawk')}`; } },
      LEAVE('นักดาบหัวเราะใต้หน้ากาก', 'ปฏิเสธ'),
    ] },

  // ---------------------------------------------------------------- chains
  { id: 'wounded_return', title: 'คำสัญญาของผู้รอดชีวิต', cat: 'chain', followUp: true,
    text: 'อัศวินที่คุณเคยช่วยไว้ยืนรออยู่ บาดแผลหายดีแล้ว "ข้าบอกแล้วว่าจะไม่ลืม เลือกเอาเถิด"',
    choices: [
      { label: 'ให้เขาร่วมทาง', need: guestNeed, preview: c => `${guestLine(c)} ร่วมทีมจนจบการปีนนี้ (ฟรี)`, apply: c => joinGuest(c) },
      { label: 'รับของตอบแทน', preview: c => `Recall Seal +1 • ได้ ${G(c, 0.6)} Gold`, apply: c => { c.p.res.recallSeals++; addGold(c, G(c, 0.6)); return `เขามอบ Recall Seal และ ${G(c, 0.6)} Gold`; } },
    ] },
  { id: 'map_half', title: 'แผนที่ขาดครึ่ง', cat: 'chain', at: [2, 4],
    text: 'นักสำรวจที่กำลังจะสิ้นใจยื่นแผนที่ครึ่งแผ่นให้ "อีกครึ่ง… อยู่ในหัวข้า ขุมทรัพย์อยู่ชั้นบน ๆ" เขาขอค่าทำศพ',
    choices: [
      { label: c => `จ่ายค่าทำศพ (${G(c, 0.5)} Gold)`, need: goldNeed(0.5), preview: c => `Gold ในคลัง −${G(c, 0.5)} • ขุมทรัพย์จะปรากฏบนชั้นถัดไป (เหตุการณ์ต่อเนื่อง)`,
        apply: c => { pay(c, G(c, 0.5)); flag(c, 'map'); scheduleFollowUp(c.run, 'treasure'); return 'เขากระซิบเส้นทางสุดท้ายก่อนหลับตา'; } },
      { label: 'ค้นตัวเขาแทน', preview: c => `ได้ ${G(c, 0.4)} Gold`, apply: c => { addGold(c, G(c, 0.4)); return `ได้ ${G(c, 0.4)} Gold จากกระเป๋าเขา`; } },
      LEAVE('เขาสิ้นใจพร้อมความลับ', 'จากไป'),
    ] },
  { id: 'treasure', title: 'ขุมทรัพย์ตามแผนที่', cat: 'chain', followUp: true,
    text: 'เส้นทางในแผนที่พาคุณมาถึงหินก้อนใหญ่ที่สลักกากบาท ใต้ดินมีเสียงเหรียญกระทบกันแผ่ว ๆ',
    choices: [
      { label: 'ขุดตามแผนที่', preview: c => `ได้ ${G(c, 1.8)} Gold • ได้อุปกรณ์`, apply: (c, r) => { addGold(c, G(c, 1.8)); const it = giveItem(c, r, 'normal'); return `ได้ ${G(c, 1.8)} Gold และ ${it.name}`; } },
      { label: 'ขายแผนที่ให้นักล่าสมบัติ', preview: c => `ได้ ${G(c, 1.2)} Gold • ไม่ต้องขุด`, apply: c => { addGold(c, G(c, 1.2)); return `ได้ ${G(c, 1.2)} Gold`; } },
    ] },
  { id: 'hunters', title: 'ค่ายนักล่าจ้าว', cat: 'chain', at: [2, 4],
    text: c => `กลุ่มพรานตั้งค่ายเล็ก ๆ พวกเขากำลังตามรอย ${c.st.big.name} แต่เสบียงใกล้หมด "ช่วยเรา แล้วเราจะบอกจุดอ่อนของมัน"`,
    choices: [
      { label: c => `แบ่งเสบียงให้ (${G(c, 0.4)} Gold)`, need: goldNeed(0.4), preview: c => `Gold ในคลัง −${G(c, 0.4)} • พรานจะกลับมาพร้อมข่าวในชั้นถัดไป (เหตุการณ์ต่อเนื่อง)`,
        apply: c => { pay(c, G(c, 0.4)); flag(c, 'hunters'); scheduleFollowUp(c.run, 'hunters_return'); return 'พรานยกมือคำนับแล้วออกเดินทางขึ้นไปก่อน'; } },
      { label: 'ร่วมวงกินดื่ม', preview: 'ทีมฟื้น HP 20%', apply: c => { healAll(c.run, 0.2); return 'คืนนั้นทุกคนหลับสนิท'; } },
      LEAVE('คุณปล่อยให้พรานจัดการกันเอง', 'จากไป'),
    ] },
  { id: 'hunters_return', title: 'ข่าวจากพราน', cat: 'chain', followUp: true,
    text: c => `พรานคนหนึ่งรอดกลับมา ตัวเต็มไปด้วยแผล "เราเห็นมันแล้ว ${c.st.big.name}… เราพบจุดอ่อนของมัน"`,
    choices: [
      { label: 'รับแผนที่จุดอ่อน', preview: boonLine('slayer'), apply: c => `พรานชี้จุดที่เกราะบางที่สุด ได้${addBoon(c, 'slayer')}` },
      { label: 'รับส่วนแบ่งค่าหัวแทน', preview: c => `ได้ ${G(c, 1.4)} Gold`, apply: c => { addGold(c, G(c, 1.4)); return `ได้ ${G(c, 1.4)} Gold`; } },
    ] },

  // ---------------------------------------------------------------- lore: each stretch's big boss
  { id: 'briar_roots', title: 'รากหนามกระซิบ', cat: 'lore', zones: ['woods'], weight: 14,
    text: 'รากหนามขนาดเท่าแขนคนเลื้อยขึ้นไปทางยอดพง ใต้ดินมีเสียงหัวใจเต้นช้า ๆ — Briar Warden กำลังดูดพลังจากป่าทั้งผืน',
    choices: [
      { label: 'ฟันรากแก้ว', preview: `ทุกคนเสีย HP 12% (ยางพิษ) • ${boonLine('slayer')}`, apply: c => { hurtAll(c.run, 0.12); return `รากใหญ่ขาด ป่าทั้งผืนสะท้าน ได้${addBoon(c, 'slayer')}`; } },
      { label: 'กรีดยางหนามไปขาย', preview: c => `ได้ ${G(c, 1)} Gold • ${boonLine('wrath')}`, apply: c => { addGold(c, G(c, 1)); return `ได้ ${G(c, 1)} Gold แต่ผู้พิทักษ์รู้ตัวแล้ว โดน${addBoon(c, 'wrath')}`; } },
      LEAVE('เสียงหัวใจใต้ดินยังเต้นต่อไป', 'ปล่อยไว้'),
    ] },
  { id: 'wolf_bones', title: 'สุสานจ่าฝูงเก่า', cat: 'lore', zones: ['wilds'], weight: 14,
    text: 'กองกระดูกหมาป่าขนาดมหึมาถูกลากมากองไว้ รอยเขี้ยวบนกะโหลกยังใหม่ Grayfang ฆ่าจ่าฝูงคนก่อนเพื่อขึ้นครองผา',
    choices: [
      { label: c => `เผากลบกลิ่นฝูง (${G(c, 0.5)} Gold)`, need: goldNeed(0.5), preview: c => `Gold ในคลัง −${G(c, 0.5)} (น้ำมันไฟ) • ${boonLine('slayer')}`,
        apply: c => { pay(c, G(c, 0.5)); return `ฝูงสับสนกลิ่นจ่าฝูงเก่า ได้${addBoon(c, 'slayer')}`; } },
      { label: 'ถอนเขี้ยวไปขาย', preview: c => `ได้ ${G(c, 1)} Gold • ${boonLine('wrath')}`, apply: c => { addGold(c, G(c, 1)); return `ได้ ${G(c, 1)} Gold เสียงหอนแค้นดังมาจากผา โดน${addBoon(c, 'wrath')}`; } },
      LEAVE('ลมพัดผ่านกองกระดูกเป็นเสียงหอนแผ่ว ๆ', 'ปล่อยไว้'),
    ] },
  { id: 'imp_eggs', title: 'ไข่อิมป์ในเถ้าถ่าน', cat: 'lore', zones: ['hollows'], weight: 14,
    text: 'ไข่สีดำนับสิบฝังอยู่ในเถ้าร้อน แต่ละฟองเรืองแสงไฟนรก ทั้งหมดเป็นลูกของแม่รังที่รออยู่ข้างบน',
    choices: [
      { label: 'ทุบไข่ทั้งรัง', preview: `ทุกคนเสีย HP 12% (ไข่ระเบิด) • ${boonLine('slayer')}`, apply: c => { hurtAll(c.run, 0.12); return `ไข่แตกระเบิดเป็นไฟ แม่รังเสียลูกไปหนึ่งครอก ได้${addBoon(c, 'slayer')}`; } },
      { label: 'เก็บไข่ไปขาย', preview: c => `ได้ ${G(c, 1.2)} Gold • ${boonLine('wrath')}`, apply: c => { addGold(c, G(c, 1.2)); return `ได้ ${G(c, 1.2)} Gold แม่รังกรีดร้องอยู่ข้างบน โดน${addBoon(c, 'wrath')}`; } },
      LEAVE('ไข่ยังเต้นตุบอยู่ในเถ้า', 'ปล่อยไว้'),
    ] },
  { id: 'unsigned_contract', title: 'สัญญาที่ยังว่างชื่อ', cat: 'lore', zones: ['crypt'], weight: 14,
    text: 'บนแท่นศิลามีสัญญาเลือดหนึ่งฉบับ ช่องลงนามยังว่าง ตัวอักษรเรียงตัวใหม่ทุกครั้งที่อ่าน — นี่คือเหยื่อล่อของปีศาจพันธสัญญา',
    choices: [
      { label: 'ฉีกสัญญาทิ้ง', preview: `ทุกคนเสีย HP 10% (ไฟคำสาป) • ${boonLine('slayer')}`, apply: c => { hurtAll(c.run, 0.1); return `กระดาษลุกไหม้ ปีศาจเสียพันธะไปหนึ่ง ได้${addBoon(c, 'slayer')}`; } },
      { label: 'ลงนาม', preview: c => `ได้ ${G(c, 2)} Gold • ${boonLine('wrath')} • ${boonLine('frail')}`,
        apply: c => { addGold(c, G(c, 2)); return `ทองไหลออกจากแท่น ได้ ${G(c, 2)} Gold แต่โดน${addBoon(c, 'wrath')} และ${addBoon(c, 'frail')}`; } },
      LEAVE('ตัวอักษรบนสัญญาหยุดขยับ', 'ไม่แตะ'),
    ] },
  { id: 'echo', title: 'เงาของผู้ล่วงลับ', cat: 'lore', weight: 12,
    when: (p, base) => p.fallen.some(f => f.floor > base && f.floor <= base + 10),
    text: c => { const f = echoOf(c); return f ? `เงาจาง ๆ ของ ${f.name} ยืนอยู่ตรงที่เขาล้มลงเมื่อการปีนครั้งที่ ${f.run} เขายังจำศัตรูที่สังหารตนได้ — ${f.cause}` : 'เงาจาง ๆ ของอัศวินที่ล้มลงตรงนี้ยังเฝ้าทางอยู่'; },
    choices: [
      { label: 'รับพรของผู้ล่วงลับ', preview: boonLine('vigor'), apply: c => `เงาวางมือบนไหล่ทุกคน ได้${addBoon(c, 'vigor')}` },
      { label: 'เก็บเศษเกราะที่เหลือ', preview: c => `แร่ +${O(c, 0.8)}`, apply: c => { c.run.loot.ore += O(c, 0.8); return `ได้แร่ ${O(c, 0.8)} ก้อน`; } },
      LEAVE('คุณก้มคำนับแล้วเดินต่อ', 'คำนับแล้วจากไป'),
    ] },

  // ---------------------------------------------------------------- rare jackpots
  { id: 'star', title: 'ดาวตกกลางหอคอย', cat: 'jackpot', weight: 2, minFloor: 2,
    when: (p, base) => !p.stoneGrants?.[starKey(base)],
    text: 'เพดานหอคอยเปิดออกชั่วพริบตา เศษดาวดวงหนึ่งร่วงลงมาฝังในพื้นหิน ยังร้อนและส่งเสียงเหมือนบทเพลง',
    choices: [
      { label: 'เก็บแก่นดาว', need: c => (c.p.stoneGrants?.[starKey(c.run.base ?? 0)] ? 'เก็บแก่นดาวของช่วงนี้ไปแล้ว' : undefined),
        preview: c => `${stoneName(starFamily(c))} +1 (ได้ครั้งเดียวต่อช่วง 10 ชั้น เข้าคลังทันที)`,
        apply: c => { const f = starFamily(c); grantStone(c.p, f, starKey(c.run.base ?? 0)); return `แก่นดาวกลายเป็น${stoneName(f)}`; } },
      { label: 'หลอมเป็นหินชะตา', preview: 'Fate Stone +1', apply: c => { c.run.loot.fateStones += 1; return 'แสงดาวควบแน่นเป็น Fate Stone'; } },
    ] },
  { id: 'fate_throne', title: 'บัลลังก์แห่งชะตา', cat: 'jackpot', weight: 3, minFloor: 4,
    text: 'บัลลังก์หินว่างเปล่าตั้งอยู่กลางห้องโถง ใครนั่งลงจะได้เห็นชะตาของตน… และจ่ายด้วยชีวิตส่วนหนึ่ง',
    choices: [
      { label: 'นั่งลงบนบัลลังก์', preview: 'ทุกคนเสีย HP 20% • Fate Stone +1', apply: c => { hurtAll(c.run, 0.2); c.run.loot.fateStones += 1; return 'ภาพชะตาแวบผ่าน ทิ้ง Fate Stone ไว้ในมือ'; } },
      { label: 'แกะทองจากพนักพิง', preview: c => `ได้ ${G(c, 1)} Gold`, apply: c => { addGold(c, G(c, 1)); return `ได้ ${G(c, 1)} Gold`; } },
      LEAVE('บัลลังก์รอผู้กล้าคนต่อไป'),
    ] },
  { id: 'imperial_courier', title: 'ม้าเร็วจักรวรรดิ', cat: 'jackpot', weight: 2, minFloor: 3,
    text: 'ม้าเร็วของจักรวรรดิล้มลงกลางบันไดหอคอย ผู้ส่งสารบาดเจ็บหนัก ในย่ามมีใบภารกิจประทับตราทองที่ยังไม่มีผู้รับ',
    choices: [
      { label: 'รับใบภารกิจจักรวรรดิ', preview: 'ใบภารกิจจักรวรรดิ 1 ใบ (ระดับ A–SS) เข้าแฟ้มภารกิจทันที (รับได้วันละ 1 ใบ) • ทุกคนเสีย HP 5% ระหว่างแบกเขาออกมา',
        apply: c => { hurtAll(c.run, 0.05); const w = empireFromEvent(c.p, c.run.seed, c.F, questNow()); return w ? `ได้ใบภารกิจจักรวรรดิ "${w.title}" (ระดับ ${w.rank})` : 'วันนี้รับใบภารกิจจากม้าเร็วไปแล้ว หรือแฟ้มรับไม่ได้ — ใบนี้ใช้ไม่ได้'; } },
      { label: 'รักษาผู้ส่งสาร', preview: c => `เขาตอบแทน ${G(c, 1)} Gold`, apply: c => { addGold(c, G(c, 1)); return `ผู้ส่งสารมอบถุงเงิน ${G(c, 1)} Gold แล้วควบม้าต่อไป`; } },
    ] },
  { id: 'gold_crow', title: 'อีกาทองคำ', cat: 'jackpot', weight: 3,
    text: 'อีกาขนทองคำคาบเหรียญเต็มปาก มันกระโดดหนีทีละก้าว เหมือนท้าให้ไล่จับ',
    choices: [
      { label: 'ไล่จับ', preview: c => `โอกาส 40%: ได้ ${G(c, 3)} Gold • 60%: พลาดล้มกลิ้ง ทุกคนเสีย HP 8%`,
        apply: (c, r) => { if (r.chance(0.4)) { addGold(c, G(c, 3)); return `จับได้! รังของมันมี ${G(c, 3)} Gold`; } hurtAll(c.run, 0.08); return 'อีกาบินหนีพร้อมเสียงหัวเราะ'; } },
      { label: 'โปรยเศษขนมปังล่อ', preview: c => `ได้ ${G(c, 0.6)} Gold แน่นอน`, apply: c => { addGold(c, G(c, 0.6)); return `อีกาแลกเหรียญกับขนมปัง ได้ ${G(c, 0.6)} Gold`; } },
    ] },
];

const starKey = (base: number) => `event:star:${base}`;
const starFamily = (c: EvCtx) => seededFamily(`${c.run.seed}|star|${c.run.base ?? 0}`);
function echoOf(c: EvCtx) {
  const base = c.run.base ?? 0;
  return c.p.fallen.filter(f => f.floor > base && f.floor <= base + 10).slice(-1)[0];
}

const BY_ID = new Map(EVENTS.map(e => [e.id, e]));
/** the event of an id; an id this version does not know (a newer or removed event) falls back to the wagon */
export const eventDef = (id: string | undefined): EventDef => BY_ID.get(id ?? '') ?? BY_ID.get('wagon')!;

// ------------------------------------------------------------------ selection
/** events met in the last RECENT_RUNS-ish runs weigh RECENT_MUL as much */
export const RECENT_KEEP = 9;
export const RECENT_MUL = 0.35;

export function eventWeight(e: EventDef, p: Profile, base: number, l: number, party: string[], used: Set<string>): number {
  if (e.followUp || used.has(e.id)) return 0;
  const F = base + l;
  if ((e.minFloor ?? 1) > F) return 0;
  if (e.zones && !e.zones.includes(stretchOf(base + 1).id)) return 0;
  if (e.at && !e.at.includes(l)) return 0;
  if (e.when && !e.when(p, base, party)) return 0;
  let w = e.weight ?? 10;
  if (e.affinity) w *= party.some(c => e.affinity!.includes(CLASSES[c]?.family ?? '')) ? 1.5 : 0.6;
  if ((p.evSeen ?? []).includes(e.id)) w *= RECENT_MUL;
  return w;
}

/**
 * pick the event of one map node from a single uniform draw x in [0,1) (the map's own RNG draw).
 * `used` collects the run's picks so nothing repeats.
 */
export function pickEvent(x: number, p: Profile, base: number, l: number, party: string[], used: Set<string>): string {
  const ws = EVENTS.map(e => eventWeight(e, p, base, l, party, used));
  const total = ws.reduce((a, b) => a + b, 0);
  let id = 'wagon';
  if (total > 0) {
    let t = x * total;
    for (let i = 0; i < EVENTS.length; i++) {
      if (ws[i] <= 0) continue;
      id = EVENTS[i].id;
      t -= ws[i];
      if (t < 0) break;
    }
  }
  used.add(id);
  return id;
}

// ------------------------------------------------------------------ resolving
export function eventCtx(p: Profile, now: number = questNow()): EvCtx {
  const run = p.run!;
  const F = run.event?.floor ?? run.floor;
  const st = stretchOf(F);
  return { p, run, F, l: ((F - 1) % 10) + 1, st, tier: Math.min(8, 1 + Math.floor((F - 1) / 10)), cut: sideCut(p, F, now) };
}
/** why choice i of the open event is locked (undefined = it can be picked) */
export function choiceLock(p: Profile, i: number): string | undefined {
  const ev = eventDef(p.run?.event?.id);
  const ch = ev.choices[i];
  if (!ch) return 'ไม่มีทางเลือกนี้';
  return ch.need?.(eventCtx(p));
}
/** a node on the map that carries a chain follow-up (shown on the node card) */
export const chainHint = (n: MapNode): string | undefined => (n.kind === 'event' && n.chain ? eventDef(n.event).title : undefined);

/** remember the event in the save's short history (lower weight for the next runs) */
export function markSeen(p: Profile, id: string) {
  const s = (p.evSeen ??= []);
  s.push(id);
  if (s.length > RECENT_KEEP) s.splice(0, s.length - RECENT_KEEP);
}
