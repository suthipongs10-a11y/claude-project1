/**
 * Blacksmith explanations: read-only helpers that say WHY a fusion or an enhancement can or cannot
 * happen, for the UI. They never change the profile, draw no random numbers and add no rules: the
 * rules stay in profile.ts (fusionCandidates / fusionBlock / fuse / enhance) and items.ts.
 */
import { itemValue, PLUS_CAP, QUALITY_MAX, QUALITY_TH, SLOT_TH, type Item } from '../core/items';
import { charmUseful, REFINE_ORE_TH, refineCost } from '../core/refine';
import { equippedBy, fusionCandidates, fusionCost, item, type Profile } from './profile';

export const tierTh = (t: number) => `Tier ${'I'.repeat(t)}`;
/** what a fusion material for `m` must be, e.g. "เวทมนตร์ • อาวุธหลัก • Tier II ที่ไม่มีใครสวม" */
export const fuseNeedText = (m: Item) => `${QUALITY_TH[m.quality]} • ${SLOT_TH[m.slot]} • ${tierTh(m.tier)} ที่ไม่มีใครสวม`;

/**
 * Why `x` cannot feed `m` (undefined = it can). Mirrors fusionCandidates exactly: unequipped, same
 * quality, same slot, same tier, not the main piece itself.
 */
export function matMiss(p: Profile, m: Item, x: Item): string[] {
  const out: string[] = [];
  const who = equippedBy(p, x.id);
  if (who) out.push(`${who.name.split(' ')[0]} สวมอยู่`);
  if (x.quality !== m.quality) out.push(`เป็น${QUALITY_TH[x.quality]} (ต้อง${QUALITY_TH[m.quality]})`);
  if (x.slot !== m.slot) out.push(`ช่อง${SLOT_TH[x.slot]} (ต้อง${SLOT_TH[m.slot]})`);
  if (x.tier !== m.tier) out.push(`${tierTh(x.tier)} (ต้อง ${tierTh(m.tier)})`);
  return out;
}

export interface FuseScan {
  /** usable materials, cheapest first (the auto-pick order) */
  ok: Item[];
  /** items that miss by exactly one rule, with that rule in plain Thai */
  near: { it: Item; why: string }[];
}
/** every item against the main piece: the usable materials and the near misses */
export function fuseScan(p: Profile, mainId: string): FuseScan {
  const m = item(p, mainId);
  if (!m || m.quality >= QUALITY_MAX) return { ok: [], near: [] };
  const ok = autoOrder(fusionCandidates(p, mainId));
  const near: FuseScan['near'] = [];
  for (const x of p.items) {
    if (x.id === m.id || ok.includes(x)) continue;
    const why = matMiss(p, m, x);
    if (why.length === 1) near.push({ it: x, why: why[0] });
  }
  return { ok, near };
}

/** cheapest first: lowest plus (enhancement is never wasted), then lowest value, then fewest stats */
function autoOrder(list: Item[]): Item[] {
  return [...list].sort((a, b) => a.plus - b.plus || itemValue(a) - itemValue(b) || (a.power ? 1 : 0) - (b.power ? 1 : 0)
    || a.affixes.reduce((s, x) => s + x.value, 0) - b.affixes.reduce((s, x) => s + x.value, 0) || a.id.localeCompare(b.id));
}
/** one-tap material choice: the two cheapest usable materials (never equipped ones: they are not candidates) */
export function autoFuseMats(p: Profile, mainId: string): string[] {
  return fuseScan(p, mainId).ok.slice(0, 2).map(i => i.id);
}
/** number of usable materials for `it` as a main piece (0 when it is already divine) */
export const fuseMatCount = (p: Profile, it: Item) => it.quality >= QUALITY_MAX ? 0 : fusionCandidates(p, it.id).length;

/** "Gold ไม่พอ — มี 300 ต้องการ 800 (ขาด 500)" lines for every short resource (empty = affordable) */
export function shortLines(have: { gold: number; ore: number; bossCore?: number }, need: { gold: number; ore: number; bossCore?: number }): string[] {
  const out: string[] = [];
  const f = (n: number) => n.toLocaleString('en-US');
  if (have.gold < need.gold) out.push(`Gold ไม่พอ — มี ${f(have.gold)} ต้องการ ${f(need.gold)} (ขาด ${f(need.gold - have.gold)})`);
  if (have.ore < need.ore) out.push(`แร่ไม่พอ — มี ${f(have.ore)} ต้องการ ${f(need.ore)} (ขาด ${f(need.ore - have.ore)})`);
  if ((need.bossCore ?? 0) > (have.bossCore ?? 0)) out.push('ต้องใช้แก่นจ้าวหนาม 1 ชิ้น (ได้จากบอสใหญ่ทุก 10 ชั้น)');
  return out;
}

/** the fuse button's reason in order: materials first, then the price (undefined = ready) */
export function fuseReason(p: Profile, mainId: string, mats: string[]): string | undefined {
  const m = item(p, mainId);
  if (!m) return 'ไม่พบไอเทมหลัก';
  const c = fusionCost(m);
  if (!c) return `${QUALITY_TH[m.quality]}คือคุณภาพสูงสุดแล้ว`;
  const n = fusionCandidates(p, mainId).length;
  if (n < 2) return `วัตถุดิบไม่พอ — มี ${n}/2 ชิ้น`;
  if (mats.length < 2) return `เลือกวัตถุดิบอีก ${2 - mats.length} ชิ้น`;
  return shortLines(p.res, c)[0];
}

/** refine: every short resource of the next attempt, as "… ไม่พอ — มี … ต้องการ … (ขาด …)" lines */
export function refineShort(p: Profile, it: Item, charm = false): string[] {
  const c = refineCost(it);
  if (!c) return [];
  const f = (n: number) => n.toLocaleString('en-US');
  const out: string[] = [];
  if (p.res.gold < c.gold) out.push(`Gold ไม่พอ — มี ${f(p.res.gold)} ต้องการ ${f(c.gold)} (ขาด ${f(c.gold - p.res.gold)})`);
  const have = p.res[c.ore] ?? 0;
  if (have < c.oreN) out.push(`${REFINE_ORE_TH[c.ore]}ไม่พอ — มี ${f(have)} ต้องการ ${f(c.oreN)} (ขาด ${f(c.oreN - have)})`);
  if (charm && charmUseful(it.plus, it.quality) && (p.res.smithCharm ?? 0) < 1) out.push('ไม่มียันต์ช่างตีเหล็ก');
  return out;
}
/** refine: why the button is off (undefined = ready); same checks as profile.refineBlock */
export function enhanceReason(p: Profile, it: Item, charm = false): string | undefined {
  if (it.plus >= PLUS_CAP) return `ตีบวกสูงสุดแล้ว (+${PLUS_CAP})`;
  return refineShort(p, it, charm)[0];
}
