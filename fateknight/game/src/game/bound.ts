/**
 * ของผูกบัญชี (account-bound goods): the part of a resource or rarity-stone balance that came from the shop, a pass
 * or the login calendar and may never be listed on the player market or given to fill a buy order.
 *
 * Stored as plain counts beside the balances (`p.bound`). The rule is a floor, not a tag on single units:
 *   sellable = max(0, owned - bound)
 * so spending uses the free part first, and once the balance falls under the bound count the count follows it down
 * (clampBound, run whenever a profile is loaded). Nothing in the game rules needs to know which unit was spent.
 * Bound goods are used exactly like any other; only the escrow's takeAssets (server) refuses them.
 */
import type { Profile } from './profile';

export interface Bound { res?: Record<string, number>; rarityStones?: Record<string, number> }
export type BoundKind = 'res' | 'rarityStones';
type BSave = Pick<Profile, 'res' | 'rarityStones'> & { bound?: Bound };

const have = (p: BSave, kind: BoundKind, key: string) =>
  (kind === 'res' ? (p.res as unknown as Record<string, number>)[key] : p.rarityStones?.[key]) ?? 0;

export const boundOf = (p: BSave, kind: BoundKind, key: string | number) => p.bound?.[kind]?.[String(key)] ?? 0;
/** how many of this good may be listed or traded away */
export const freeOf = (p: BSave, kind: BoundKind, key: string | number) => Math.max(0, have(p, kind, String(key)) - boundOf(p, kind, key));

/** mark `n` more of a good as bound (call right after crediting the balance) */
export function addBound(p: BSave, kind: BoundKind, key: string | number, n: number) {
  // gold is the price and wage currency: it is never bound (a bound count would block paying with it)
  if (!(n > 0) || (kind === 'res' && key === 'gold')) return;
  const b = ((p.bound ??= {})[kind] ??= {});
  b[String(key)] = (b[String(key)] ?? 0) + Math.floor(n);
}

/** keep the counts sane: whole, positive, never above what is owned. Safe on every load. */
export function clampBound(p: BSave) {
  const out: Bound = {};
  for (const kind of ['res', 'rarityStones'] as const) {
    const src = p.bound?.[kind];
    if (!src || typeof src !== 'object') continue;
    for (const [k, n] of Object.entries(src)) {
      const v = Math.min(Math.floor(Number(n) || 0), have(p, kind, k));
      if (v > 0) (out[kind] ??= {})[k] = v;
    }
  }
  if (out.res || out.rarityStones) p.bound = out; else delete p.bound;
}

export const BOUND_NOTE = 'ของผูกบัญชี (จากร้านค้า บัตร และรางวัลล็อกอิน) ใช้ได้ตามปกติ แต่ลงขายในตลาดไม่ได้';
