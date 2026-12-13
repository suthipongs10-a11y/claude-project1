/**
 * Reads of the player economy over HTTP (server/src/mail.ts, market.ts, hire.ts): the mailbox, the market boards and
 * the hire board. Light GETs with the account's bearer token; every change goes through a command (app.ts call), so
 * the profile stays the server's. Without a configured API or an account every call is unavailable.
 */
import { apiRoot } from './index';
import { STATE_KEY } from './cloud';
import type { Item } from '../core/items';
import type { PublicWrit } from '../game/quests';

const token = (): string | undefined => {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || '{}').token; } catch { return undefined; }
};
export const econOnline = () => !!apiRoot() && !!token();

export interface Reply<T> { ok: boolean; status: number; body?: T & { message?: string; error?: string } }
async function get<T>(path: string, waitMs = 10_000): Promise<Reply<T>> {
  const api = apiRoot(), t = token();
  if (!api || !t) return { ok: false, status: 0 };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), waitMs);
  try {
    const r = await fetch(api + path, { signal: ctl.signal, cache: 'no-store', credentials: 'same-origin', headers: { authorization: `Bearer ${t}` } });
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => undefined) };
  } catch {
    return { ok: false, status: 0 };
  } finally { clearTimeout(timer); }
}

// ------------------------------------------------------------------ mail
export interface Assets { res: Record<string, number>; items: Item[]; stones: Record<string, number>; rarityStones: Record<string, number> }
export interface MailView {
  id: number; ts: number; kind: string; title: string; body: string; assets: Assets | null;
  writ: { title: string; rank: string; attemptsLeft: number; expiresAt: number } | null;
  read: boolean; claimed: boolean; expiresAt: number;
}
export const fetchMail = () => get<{ now: number; days: number; mail: MailView[] }>('/mail');
export const fetchMailCount = () => get<{ unclaimed: number; unread: number; online: boolean }>('/mail/count');

// ------------------------------------------------------------------ market
export type GoodKind = 'item' | 'res' | 'stone' | 'rstone';
export interface ListingView {
  id: number; seller: string; mine: boolean; kind: GoodKind; key: string; cat: string; name: string; item: Item | null;
  qty: number; qty0: number; price: number; createdAt: number; expiresAt: number; status: string;
}
export interface OrderView {
  id: number; buyer: string; mine: boolean; kind: GoodKind; key: string; cat: string; name: string; minQuality: number; minTier: number;
  qty: number; qty0: number; price: number; createdAt: number; expiresAt: number; status: string;
  /** matching units the viewer owns (the server's count; the UI recounts from the live profile) */
  have?: number;
}
export interface MarketInfo { fee: { pct: number; min: number }; maxOpen: number; hours: number; maxPrice: number; tradableRes: string[] }
export interface BoardQuery { cat?: string; q?: string; sort?: 'price' | 'new'; page?: number }
const qs = (o: BoardQuery) => Object.entries(o).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
/** server/src/guard.ts guardView: the trade gate and today's room under the daily caps */
export interface GuardView { gate: { ok: boolean; missing: string[]; need: { ageHours: number; floor: number; battles: number } }; goldIn: number; goldInMax: number; pairMax: number }
export const fetchListings = (o: BoardQuery) => get<{ rows: ListingView[]; total: number; page: number; per: number; info: MarketInfo; guard?: GuardView }>(`/market/listings?${qs(o)}`);
export const fetchOrders = (o: BoardQuery) => get<{ rows: OrderView[]; total: number; page: number; per: number; info: MarketInfo; guard?: GuardView }>(`/market/orders?${qs(o)}`);
export const fetchMine = () => get<{ listings: ListingView[]; orders: OrderView[]; info: MarketInfo; guard?: GuardView; trades: { ts: number; side: 'sold' | 'bought'; name: string; qty: number; price: number; fee: number }[] }>('/market/mine');

// ------------------------------------------------------------------ ป้ายประกาศจักรวรรดิ (hire board, server/src/hire.ts)
export interface MercCard { name: string; ok: number; fail: number; abandoned: number; rate: number }
export interface HireReq { floor: number; jobs: number; rate: number; allowNew: boolean }
export interface PosterCard { posted: number; done: number }
export interface HireBlock { until: number; why: string }
export interface JobView {
  id: number; title: string; rank: string; tier: string; wage: number; deposit: number; net: number;
  status: 'open' | 'taken' | 'fighting' | 'won' | 'lost' | 'cancelled' | 'expired';
  owner: string; mine: boolean; taker: MercCard | null; myJob: boolean; deadline: number | null; expiresAt: number; createdAt: number;
  writ: PublicWrit; result: string | null;
  mystery: boolean; depPct: number; lossToOwner: number; req: HireReq; poster: PosterCard;
}
export interface HireInfo {
  fee: { pct: number; min: number }; depositPct: number; minutes: number; maxPosts: number; maxWage: number;
  depositLevels: number[]; mysteryDepositPct: number; lossShare: number; minWage: Record<string, number>; minWageMystery: number;
  req: { floorOver: number; jobs: number[]; rate: number[]; newBelow: number };
  merc: { cooldownH: number; strikes: number; strikeDays: number; blockH: number }; poster: { cancels: number; hours: number; cooldownH: number };
}
export const fetchHire = () => get<{ now: number; open: JobView[]; mine: JobView[]; active: JobView | null; me: MercCard; info: HireInfo; guard?: GuardView; block: HireBlock | null; postBlock: HireBlock | null; floor: number; floorMax: number; poster: PosterCard }>('/hire');
