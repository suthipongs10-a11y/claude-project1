/**
 * "Who can use this item?" — which classes may wear a piece, and which of the player's own knights
 * would gain from it. Read-only: nothing here changes the profile.
 */
import { CLASSES } from '../core/data';
import { canEquip, CLASS_WEAPON, itemScore, KIND_TH, type Item } from '../core/items';
import { item, type KnightRec, type Profile } from './profile';

export interface FitRow {
  knight: KnightRec;
  /** what the knight wears in that slot now */
  cur?: Item;
  /** this very item is what the knight wears */
  wearing: boolean;
  /** score change for this knight's class if it swapped to the item (0 when wearing it) */
  gain: number;
  /** the same as a share of the worn piece's score; undefined when the slot is empty */
  pct?: number;
}

/** classes allowed to wear the item; `all` = every class (armour and trinkets have no class limit) */
export function itemClasses(it: Item): { all: boolean; ids: string[] } {
  const every = Object.keys(CLASS_WEAPON).filter(id => CLASSES[id]);
  const ids = every.filter(id => canEquip(id, it));
  return { all: ids.length === every.length, ids };
}

/** one line saying who may wear it, e.g. "ดาบ — 23 อาชีพ" */
export function itemClassText(it: Item): string {
  const c = itemClasses(it);
  if (c.all) return 'ทุกอาชีพใส่ได้';
  if (it.slot === 'off') return `เฉพาะอาชีพที่ถือโล่ (${c.ids.length} อาชีพ)`;
  return `เฉพาะอาชีพที่ใช้${it.kind ? KIND_TH[it.kind] : 'อาวุธนี้'} (${c.ids.length} อาชีพ)`;
}

/** the player's knights that can wear the item, biggest gain first */
export function itemFits(p: Profile, it: Item): FitRow[] {
  const rows: FitRow[] = [];
  for (const k of p.roster) {
    if (!canEquip(k.classId, it)) continue;
    const curId = k.gear[it.slot];
    const cur = curId ? item(p, curId) : undefined;
    const wearing = curId === it.id;
    const mine = itemScore(it, k.classId);
    const base = cur ? itemScore(cur, k.classId) : 0;
    const gain = wearing ? 0 : mine - base;
    rows.push({ knight: k, cur, wearing, gain, pct: cur && !wearing && base > 0 ? Math.round((gain / base) * 100) : undefined });
  }
  return rows.sort((a, b) => Number(b.wearing) - Number(a.wearing) || b.gain - a.gain || b.knight.level - a.knight.level);
}

export const fitSummary = (rows: FitRow[]) => ({ can: rows.length, better: rows.filter(r => !r.wearing && r.gain > 0).length });
