/**
 * The one item description renderer (cards, picker, shop, battle report, smith). Builds DOM from the
 * structured description in core/itemDesc.ts, so every screen shows an item the same way:
 *
 *   Name +N                      quality colour
 *   หายาก • ดาบ • Tier II         dim, the quality word in its colour
 *   +12 STR (+2)                 base: white, enhancement share green
 *   +7% คริติคอล (4–8) ★          affix: magic-property colour, range small and dim, ★ = best roll
 *   ✦ Power name / description   power block: gold name, warm text
 *   Set name (2/4) + tiers       set green, inactive tiers grey
 *   ▲ / ▼ per stat               against the equipped item
 * Colours live in items.css.
 */
import './items.css';
import { compareItems, describeItem, fmtStat, type ItemDesc, type StatLine } from '../core/itemDesc';
import type { Item, ItemPower } from '../core/items';
import { powerText } from '../core/items';
import { glowTier } from '../core/refine';

/** quality frame colours (match items.css --q0..--q5 and core/items.ts QUALITY_COL) */
export const QCSS = ['#a7afc2', '#4fcf6a', '#4d9bff', '#a86bff', '#ff9330', '#ff4646'];

type Kid = Node | string | number | false | null | undefined;
function el(tag: string, cls = '', ...kids: Kid[]): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k !== false && k !== null && k !== undefined) e.append(k instanceof Node ? k : String(k));
  return e;
}

/** "+12 STR" with the enhancement share "(+2)" */
export function baseLineEl(l: StatLine): HTMLElement {
  return el('div', 'id-l id-base', el('b', '', fmtStat(l)), ` ${l.label}`, l.enh ? el('span', 'id-enh', ` (+${l.enh})`) : null);
}
/** "+7% คริติคอล (4–8) ★" */
export function affixLineEl(l: StatLine, ranges = true): HTMLElement {
  return el('div', 'id-l id-aff', el('b', '', fmtStat(l)), ` ${l.label}`,
    l.enh ? el('span', 'id-enh', ` (+${l.enh})`) : null,
    ranges && l.range ? el('span', 'id-rng', ` (${l.range[0]}–${l.range[1]})`) : null,
    l.max ? el('span', 'id-max', ' ★') : null);
}
/** the special power block; `guide` adds the 💡 line */
export function powerEl(pw: ItemPower | ItemDesc['power'] | undefined, guide = false, mul = 1): HTMLElement | null {
  if (!pw) return null;
  const t = 'desc' in pw ? pw : { ...powerText(pw, mul), lvl: pw.lvl };
  const box = el('div', `id-pow${t.lvl === 2 ? ' lv2' : ''}`, el('div', 'id-pn', `✦ ${t.name}`), el('div', 'id-pd', t.desc),
    guide ? el('div', 'id-pg', `💡 ${t.guide}`) : null);
  box.title = t.guide;
  return box;
}
export function setEl(s: ItemDesc['set']): HTMLElement | null {
  if (!s) return null;
  return el('div', 'id-set', el('div', 'id-sn', `◈ ชุด${s.name} (${s.have}/${s.total})`),
    ...s.tiers.map(t => el('div', `id-st${t.on ? ' on' : ''}`, `(${t.n}) ${t.text}`)));
}
/** ▲ / ▼ per stat against the equipped item ("ใส่ได้เลย" when the slot is empty) */
export function compareEl(it: Item, cur: Item | undefined): HTMLElement {
  const d = compareItems(it, cur);
  const box = el('div', 'id-cmp', el('div', 'id-ch', cur ? 'เทียบกับที่ใส่อยู่' : 'ช่องนี้ว่าง — ทุกค่าเพิ่มขึ้น'));
  if (!d.length) box.append(el('div', 'id-l dim', 'ค่าสถานะเท่ากัน'));
  for (const x of d) box.append(el('div', `id-l ${x.delta > 0 ? 'up' : 'down'}`, x.delta > 0 ? '▲ ' : '▼ ', el('b', '', fmtStat({ value: x.delta, pct: x.pct })), ` ${x.label}`));
  if (cur?.power && it.power?.id !== cur.power.id) box.append(el('div', 'id-l down', `▼ เสียพลัง ✦ ${powerText(cur.power).name}`));
  if (it.power && it.power.id !== cur?.power?.id) box.append(el('div', 'id-l up', `▲ ได้พลัง ✦ ${powerText(it.power).name}`));
  return box;
}

export interface DescOpts {
  /** show the name + meta lines (cards); the smith draws its own animated name */
  head?: boolean;
  /** roll ranges on affix lines (default on) */
  ranges?: boolean;
  /** power guide line */
  guide?: boolean;
  /** compare against this equipped item (or `null` = the slot is empty) */
  compare?: Item | null;
  /** pieces of the item's set the wearer has on, and the lowest tier among them */
  setWorn?: number;
  setTier?: number;
}
/** name line in the quality colour with the +N suffix */
export function nameEl(it: Pick<Item, 'name' | 'plus' | 'quality'>, tag = 'div'): HTMLElement {
  const g = glowTier(it.plus);
  return el(tag, `id-name qt${it.quality}${g ? ` pg${g}` : ''}`, it.name, it.plus ? el('span', 'id-plus', ` +${it.plus}`) : null);
}
export function metaEl(d: ItemDesc): HTMLElement {
  return el('div', 'id-meta', el('span', `qt${d.quality}`, d.qualityTh), ` • ${d.typeTh} • ${d.tierTh}`);
}

/** the full description block */
export function itemDescEl(it: Item, o: DescOpts = {}): HTMLElement {
  const d = describeItem(it, o.setWorn, o.setTier);
  const box = el('div', 'idesc');
  if (o.head !== false) box.append(nameEl(it), metaEl(d));
  for (const l of d.base) box.append(baseLineEl(l));
  for (const l of d.affixes) box.append(affixLineEl(l, o.ranges !== false));
  const pw = powerEl(d.power, o.guide);
  if (pw) box.append(pw);
  const st = setEl(d.set);
  if (st) box.append(st);
  if (o.compare !== undefined) box.append(compareEl(it, o.compare ?? undefined));
  return box;
}
