/**
 * Structured item descriptions: what every screen shows about an item, as data (no DOM). The one
 * renderer is ui/itemUi.ts; tests read this directly.
 *
 *   name line    item name in its quality colour (+N enhancement suffix)
 *   meta line    quality • type • tier
 *   base stats   white; the enhancement share of each value separately (shown green "(+2)")
 *   affixes      the "magic property" colour, one per line, with the roll range for the item's tier and
 *                a marker when the roll is the best possible
 *   power        legendary / divine special power: name, description, guide line
 *   set          set name, pieces worn / total, each bonus tier on or off
 */
import { accMul, affixValue, AFFIX_TH, atTier, baseValue, itemTypeTh, powerText, QUALITY_TH, setInfo, type Item } from './items';

export interface StatLine {
  /** stat or affix key (STR, critAdd, ...) */
  key: string;
  /** Thai label (STR, คริติคอล, ...) */
  label: string;
  /** total value shown (base lines include enhancement) */
  value: number;
  pct: boolean;
  /** the part of `value` that comes from enhancement (base lines; affix lines of a refined accessory) */
  enh?: number;
  /** affix lines: the roll range at this item's tier */
  range?: [number, number];
  /** affix lines: rolled the maximum */
  max?: boolean;
}
export interface SetDesc { name: string; have: number; total: number; tiers: { n: number; text: string; on: boolean }[] }
export interface ItemDesc {
  name: string;
  plus: number;
  quality: number;
  qualityTh: string;
  /** "หายาก • ดาบ • Tier II" */
  meta: string;
  typeTh: string;
  tierTh: string;
  base: StatLine[];
  affixes: StatLine[];
  power?: { name: string; desc: string; guide: string; lvl: 1 | 2 };
  set?: SetDesc;
}

export const tierRoman = (t: number) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][t - 1] ?? String(t);
/** "+12" or "+7%" */
export const fmtStat = (l: Pick<StatLine, 'value' | 'pct'>) => `${l.value < 0 ? '' : '+'}${l.value}${l.pct ? '%' : ''}`;

/**
 * `setWorn`: how many pieces of the item's set the wearer has on (defaults to 1 = just this one);
 * pass the real count where the wearer is known so the active bonus tiers light up.
 */
export function describeItem(it: Item, setWorn?: number, setTier?: number): ItemDesc {
  const base: StatLine[] = Object.entries(it.base).map(([k, v]) => {
    const value = Math.floor(baseValue(it, v!));
    return { key: k, label: k, value, pct: false, enh: value - v! };
  });
  const affixes: StatLine[] = it.affixes.map(a => {
    const d = AFFIX_TH[a.key];
    const range: [number, number] | undefined = d ? [atTier(d.min, it.tier, !!d.pct), atTier(d.max, it.tier, !!d.pct)] : undefined;
    const value = affixValue(it, a), enh = Math.round((value - a.value) * 10) / 10;
    return { key: a.key, label: d?.th ?? a.key, value, pct: !!d?.pct, ...(enh ? { enh } : {}), range, max: !!range && a.value >= range[1] };
  });
  const typeTh = itemTypeTh(it);
  const tierTh = `Tier ${tierRoman(it.tier)}`;
  const out: ItemDesc = {
    name: it.name, plus: it.plus, quality: it.quality, qualityTh: QUALITY_TH[it.quality],
    meta: `${QUALITY_TH[it.quality]} • ${typeTh} • ${tierTh}`, typeTh, tierTh, base, affixes,
  };
  if (it.power) { const t = powerText(it.power, accMul(it)); out.power = { ...t, lvl: it.power.lvl }; }
  const s = setInfo(it, setWorn, setTier);
  if (s) out.set = s;
  return out;
}

/** every number an item gives, keyed like StatLine.key (base with enhancement + affixes) */
export function statTotals(it: Item): Map<string, { label: string; pct: boolean; value: number }> {
  const d = describeItem(it);
  const out = new Map<string, { label: string; pct: boolean; value: number }>();
  for (const l of [...d.base, ...d.affixes]) {
    const o = out.get(l.key);
    if (o) o.value += l.value; else out.set(l.key, { label: l.label, pct: l.pct, value: l.value });
  }
  return out;
}

export interface StatDelta { key: string; label: string; pct: boolean; delta: number }
/** per-stat change from wearing `it` instead of `cur` (non-zero only; gains first, then losses) */
export function compareItems(it: Item, cur: Item | undefined): StatDelta[] {
  const a = statTotals(it), b = cur ? statTotals(cur) : new Map<string, { label: string; pct: boolean; value: number }>();
  const keys = [...new Set([...a.keys(), ...b.keys()])];
  const out: StatDelta[] = [];
  for (const k of keys) {
    const x = a.get(k), y = b.get(k);
    const delta = Math.round(((x?.value ?? 0) - (y?.value ?? 0)) * 10) / 10;
    if (delta) out.push({ key: k, label: (x ?? y)!.label, pct: (x ?? y)!.pct, delta });
  }
  return out.sort((p, q) => Math.sign(q.delta) - Math.sign(p.delta));
}

/** plain multi-line text (title attributes, toasts) */
export function itemPlain(it: Item): string {
  const d = describeItem(it);
  const lines = [`${d.name}${d.plus ? ` +${d.plus}` : ''}`, d.meta,
    ...d.base.map(l => `${l.label} ${fmtStat(l)}`), ...d.affixes.map(l => `${fmtStat(l)} ${l.label}`)];
  if (d.power) lines.push(`✦ ${d.power.name}: ${d.power.desc}`);
  if (d.set) lines.push(`ชุด ${d.set.name} (${d.set.have}/${d.set.total})`);
  return lines.join('\n');
}
