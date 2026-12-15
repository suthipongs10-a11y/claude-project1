/**
 * ร้านค้า over HTTP (server/src/shop.ts). The view is a GET; placing an order and claiming the pass are commands
 * (ui/shopUi.ts goes through host.call); the admin's test purchase is an admin-only POST that the server answers only
 * for an admin account. Without a configured API or an account every call is unavailable.
 */
import { apiRoot } from './index';
import { STATE_KEY } from './cloud';
import type { PassState } from '../core/shop';

const token = (): string | undefined => {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || '{}').token; } catch { return undefined; }
};
export const shopOnline = () => !!apiRoot() && !!token();

export interface Reply<T> { ok: boolean; status: number; body?: T & { message?: string; error?: string } }
async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown, waitMs = 12_000): Promise<Reply<T>> {
  const api = apiRoot(), t = token();
  if (!api || !t) return { ok: false, status: 0 };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), waitMs);
  try {
    const h: Record<string, string> = { authorization: `Bearer ${t}` };
    if (body !== undefined) h['content-type'] = 'application/json';
    const r = await fetch(api + path, { method, signal: ctl.signal, cache: 'no-store', credentials: 'same-origin', headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => undefined) };
  } catch {
    return { ok: false, status: 0 };
  } finally { clearTimeout(timer); }
}

export type OrderStatus = 'created' | 'paid' | 'granted' | 'refunded' | 'cancelled' | 'failed';
export interface OrderView {
  id: number; product: string; price: number; currency: string; status: OrderStatus; provider: string; test: boolean;
  createdAt: number; paidAt: number | null; grantedAt: number | null; refundedAt: number | null;
}
export interface ShopView {
  now: number; day: number;
  /** the shop takes orders from every player (off until a payment provider is connected) */
  open: boolean;
  admin: boolean;
  /** a Google identity is attached to this account */
  linked: boolean;
  profile: boolean;
  pricesFinal: boolean;
  pass: (PassState & { active: boolean; daysLeft: number; claimable: boolean; canStack: boolean }) | null;
  owned: string[];
  used: string[];
  orders: OrderView[];
  /** the 28-day arena season now, the days left (counting today), and the products already bought in it (a refund does not free them) */
  season: { id: number; daysLeft: number; endsAt: number; buyMinDays: number };
  seasonUsed: string[];
  /** ช่องค่ายซื้อเพิ่ม: the permanent slots held (bought + starter pack + pass), the ceiling, the next price (null = none) and why not */
  camp: { extra: number; bought: number; max: number; nextPrice: number | null; why?: string; full: boolean; fullCap: number; collectorPrice: number | null };
}
export const fetchShop = () => call<ShopView>('GET', '/shop');
/** admin only: complete a TEST order (no real payment; the server refuses anyone who is not an admin) */
export const adminTestComplete = (orderId: number) => call<{ ok: boolean; status?: string }>('POST', `/admin/shop/orders/${orderId}/test-complete`, {});

