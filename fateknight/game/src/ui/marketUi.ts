/**
 * กล่องจดหมาย + ตลาดกลาง (docs/MARKET_TH.md; server/src/mail.ts, market.ts). Two top-bar buttons, like the tower board:
 * the tab rail is full. Both open a full panel. Online-authority profiles only: a guest playing offline or in the
 * cloud-save mode sees a short explanation instead.
 *
 * Reads are GETs (net/market.ts); every change is a command through host.call, so the server applies it to its own
 * copy of the profile and the screen is patched from its answer.
 */
import { LOCALE } from '../i18n';
import './market.css';
import * as ITEMS from '../core/items';
import type { Item } from '../core/items';
import { minPrice } from '../core/marketFloor';
import { equippedBy } from '../game/profile';
import { stoneFamilies, stoneName, stonesOf } from '../game/stones';
import { freeOf } from '../game/bound';
import { rarityStoneArt, rarityStoneName, RSTONE_COL, RSTONE_RARITIES } from '../game/rarityStones';
import { redeemCoupon } from '../net/social';
import { econOnline, fetchListings, fetchMail, fetchMailCount, fetchMine, fetchOrders, type Assets, type GoodKind, type GuardView, type ListingView, type MailView, type MarketInfo, type OrderView } from '../net/market';
import { itemImg, rarityStoneImg, stoneImg } from './forgeArt';
import { QCSS } from './itemUi';
import { K, type HubHost, type ResKey } from './hubKit';

export const RES_TH: Record<string, string> = { gold: 'Gold', shards: 'หินวิญญาณ', crystals: 'Soul Crystal', expCrystals: 'EXP Crystal', ore: 'แร่', recallSeals: 'Recall Seal',
  fateStones: 'Fate Stone', bossCore: 'แก่นจ้าวหนาม', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก', arenaCoin: 'เหรียญอารีน่า', arenaTicket: 'ตั๋วอารีน่า', legacy: 'Legacy Soul' };
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export const dateTh = (t: number) => new Date(t).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: '2-digit' });
export const timeTh = (t: number) => new Date(t).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** "2 วัน 4 ชม." / "3 ชม. 12 นาที" / "8 นาที" */
export function leftTh(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${d} วัน ${hh} ชม.` : hh ? `${hh} ชม. ${mm} นาที` : `${mm} นาที`;
}

/** the economy needs a server-owned profile */
export const econReady = (host: HubHost) => host.online && econOnline();
export function offlineNote(what: string): HTMLElement {
  return K.h('div.panel.mk-off', {},
    K.h('h3', {}, `${what}ใช้ได้เมื่อเล่นออนไลน์`),
    K.h('div', {}, 'ระบบนี้ย้ายของและเงินระหว่างผู้เล่น จึงต้องให้เซิร์ฟเวอร์เป็นผู้ถือโปรไฟล์ของคุณ (โหมดออนไลน์)'),
    K.h('div.dim', {}, 'ตอนนี้คุณเล่นแบบออฟไลน์หรือแบบสำรองเซฟขึ้นเซิร์ฟเวอร์ — แตะรูปโปรไฟล์บนแถบบน แล้วเลือก "ย้ายเซฟนี้ขึ้นออนไลน์"'));
}

/** a stone chip: icon + name (+ count) */
export const stoneChip = (src: string, name: string, n: number, col?: string) => K.h('span.mk-stone' + (col ? '.rs' : ''), { title: name, style: col ? `--rc:${col}` : '' },
  K.h('img', { src, alt: '', draggable: 'false' }), K.h('b', {}, name), ` ×${fmt(n)}`);
export const stoneEl = (f: string, n: number) => stoneChip(stoneImg(f), stoneName(f), n);
export const rstoneEl = (r: number, n: number) => stoneChip(rarityStoneImg(rarityStoneArt(r)), rarityStoneName(r), n, RSTONE_COL[r]);

/** attachments as icons + item cards */
export function assetsEl(host: HubHost, a: Assets, itemCards = true): HTMLElement {
  return K.h('div.mk-att', {},
    ...Object.entries(a.res).filter(([, n]) => n).map(([k, n]) => K.h('span.mk-res', { title: RES_TH[k] ?? k }, K.amt(k as ResKey, fmt(n), 18))),
    ...Object.entries(a.stones).map(([f, n]) => stoneEl(f, n)),
    ...Object.entries(a.rarityStones).map(([r, n]) => rstoneEl(Number(r), n)),
    ...(itemCards ? a.items.map((it: Item) => host.itemCard(it)) : a.items.map(it => K.h('span.mk-iname', {}, it.name))));
}

// ------------------------------------------------------------------ mail badge
const mailS: { unclaimed: number; unread: number; at: number; busy: boolean } = { unclaimed: 0, unread: 0, at: 0, busy: false };
export const MAIL_POLL = 60_000;
async function refreshCount(host: HubHost, force = false) {
  if (mailS.busy || (!force && Date.now() - mailS.at < MAIL_POLL)) return;
  mailS.busy = true;
  const r = await fetchMailCount();
  mailS.busy = false;
  mailS.at = Date.now();
  if (!r.ok || !r.body) return;
  const changed = r.body.unclaimed !== mailS.unclaimed || r.body.unread !== mailS.unread;
  mailS.unclaimed = r.body.unclaimed; mailS.unread = r.body.unread;
  if (changed && !document.querySelector('.modal-bg')) host.render();
}
export const mailBadge = () => mailS.unclaimed + mailS.unread;

export function mailButton(host: HubHost): HTMLElement | null {
  if (econReady(host)) queueMicrotask(() => void refreshCount(host));
  const n = econReady(host) ? mailBadge() : 0;
  return K.h('button.hub-topbtn.mk-mailbtn', { title: 'กล่องจดหมาย — ของจากตลาด การรับจ้าง และทีมงาน', onclick: () => void openMail(host) },
    K.h('span.hub-ico', {}, '✉'), K.h('span.hub-toplabel', {}, 'จดหมาย'), n ? K.h('span.dot', {}, n > 99 ? '99+' : n) : null);
}

// ------------------------------------------------------------------ mailbox
const KIND_IC: Record<string, string> = { system: '📜', market_sold: '💰', market_bought: '📦', market_returned: '↩', order_filled: '📦', order_sold: '💰', order_returned: '↩',
  hire_wage: '💰', hire_reward: '🏅', hire_refund: '↩', hire_deposit: '↩', hire_writ: '📜', hire_notice: '⚔' };

export async function openMail(host: HubHost) {
  let list: MailView[] | undefined, err = '', busy = false;
  let code = '', couponMsg = '', couponErr = '', couponBusy = false;
  const load = async () => {
    const r = await fetchMail();
    if (r.ok && r.body) { list = r.body.mail; err = ''; } else { err = r.body?.message ?? 'โหลดกล่องจดหมายไม่สำเร็จ (ออฟไลน์?)'; list = list ?? []; }
    void refreshCount(host, true);
    if (open()) host.openModal(view);
  };
  const open = () => !!document.querySelector('.modal .mk-mailbox');
  const claim = async (cmd: 'mailClaim' | 'mailClaimAll', args: Record<string, unknown>) => {
    if (busy) return;
    busy = true;
    host.openModal(view);
    const r = await host.call<{ ok: boolean; msg?: string }>(cmd, args, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' }));
    busy = false;
    if (r) host.act(r as never);
    await load();
  };
  /** the gift-code box: the server answers and mails the reward, so the list is simply reloaded (no profile write here) */
  const redeem = async () => {
    const c = code.trim();
    if (couponBusy || !c) return;
    couponBusy = true; couponMsg = ''; couponErr = '';
    host.openModal(view);
    const r = await redeemCoupon(c);
    couponBusy = false;
    if (r.ok && r.body) { couponMsg = r.body.message; code = ''; } else couponErr = r.body?.message ?? (r.status === 0 ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' : 'ใช้โค้ดนี้ไม่ได้');
    if (r.ok) await load(); else if (open()) host.openModal(view);
  };
  const couponBox = () => K.h('div.mk-coupon', {},
    K.h('b', {}, 'กรอกโค้ดของขวัญ'),
    K.h('div.row', {},
      K.h('input', { type: 'text', value: code, maxLength: 40, placeholder: 'โค้ดของขวัญ', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, disabled: couponBusy,
        oninput: (e: Event) => { code = (e.target as HTMLInputElement).value; },
        onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') void redeem(); } }),
      K.h('button.primary', { disabled: couponBusy, onclick: () => void redeem() }, 'ใช้โค้ด')),
    couponMsg ? K.h('div.ok', {}, couponMsg) : null,
    couponErr ? K.h('div.red', {}, couponErr) : null);
  const now = () => Date.now();
  const card = (m: MailView) => {
    const left = m.expiresAt - now();
    const att = !!(m.assets || m.writ);
    return K.h(`div.mk-mail${m.claimed ? '.got' : att ? '.att' : ''}`, {},
      K.h('div.mk-mhead', {}, K.h('span.mk-mic', {}, KIND_IC[m.kind] ?? '✉'), K.h('b.mk-mt', {}, m.title), K.h('span.dim.mk-mts', {}, timeTh(m.ts))),
      m.body ? K.h('div.mk-mbody', {}, m.body) : null,
      m.assets ? assetsEl(host, m.assets) : null,
      m.writ ? K.h('div.mk-writ', {}, `📜 ใบภารกิจ "${m.writ.title}" ระดับ ${m.writ.rank} • เหลือโอกาส ${m.writ.attemptsLeft} ครั้ง • ใบหมดเวลา ${timeTh(m.writ.expiresAt)}`) : null,
      K.h('div.mk-mfoot', {},
        m.claimed ? K.h('span.tag.ok', {}, att ? '✓ รับแล้ว' : 'อ่านแล้ว')
          : K.h('span.mk-exp' + (left < 3 * 86_400_000 ? '.soon' : ''), {}, `หมดอายุ ${dateTh(m.expiresAt)} (อีก ${leftTh(left)})${att ? ' — ไม่รับภายในวันนั้น ของจะหายไป' : ''}`),
        !m.claimed && att ? K.h('button.primary', { disabled: busy, onclick: () => void claim('mailClaim', { id: m.id }) }, 'รับของ') : null));
  };
  const view = () => {
    if (!econReady(host)) return K.h('div.mk-mailbox', {}, K.h('h2', {}, 'กล่องจดหมาย'), offlineNote('กล่องจดหมาย'));
    const waiting = (list ?? []).filter(m => !m.claimed && (m.assets || m.writ)).length;
    return K.h('div.mk-mailbox', {},
      K.h('h2', {}, 'กล่องจดหมาย'),
      K.h('div.dim', {}, 'ของที่ซื้อจากตลาด เงินที่ขายได้ ค่าจ้าง ของที่คืนจากการยกเลิก และจดหมายจากทีมงาน มาที่นี่ทั้งหมด • จดหมายอยู่ได้ 30 วัน'),
      err ? K.h('div.red', {}, err) : null,
      couponBox(),
      K.h('div.row.mk-mtop', {},
        K.h('button.primary', { disabled: busy || !waiting, onclick: () => void claim('mailClaimAll', {}) }, `รับทั้งหมด${waiting ? ` (${waiting})` : ''}`),
        K.h('button', { disabled: busy, onclick: () => void load() }, '↻ โหลดใหม่')),
      !list ? K.h('div.dim', { style: 'padding:20px' }, 'กำลังโหลด…')
        : list.length ? K.h('div.mk-mlist', {}, ...list.map(card)) : K.h('div.dim.mk-empty', {}, 'ยังไม่มีจดหมาย'));
  };
  host.openModal(view);
  if (econReady(host)) await load();
}

// ------------------------------------------------------------------ market
type MkTab = 'sell' | 'buy' | 'mine';
type Detail = { t: 'listing'; l: ListingView } | { t: 'new-listing' } | { t: 'order'; o: OrderView } | { t: 'new-order' };
const mk: {
  tab: MkTab; cat: string; q: string; sort: 'price' | 'new'; page: number;
  listings?: { rows: ListingView[]; total: number; per: number }; orders?: { rows: OrderView[]; total: number; per: number };
  mine?: Awaited<ReturnType<typeof fetchMine>>['body']; info?: MarketInfo; guard?: GuardView; err: string; busy: boolean; detail?: Detail;
} = { tab: 'sell', cat: '', q: '', sort: 'price', page: 0, err: '', busy: false };

const CATS: [string, string][] = [['', 'ทั้งหมด'], ...ITEMS.SLOTS.map(s => [s, ITEMS.SLOT_TH[s]] as [string, string]), ['stone', 'หินตระกูล'], ['rstone', 'หินระดับ'], ['res', 'ทรัพยากร']];
const isOpen = () => !!document.querySelector('.modal .mk');

/** the picture of a good */
function goodIc(kind: GoodKind, key: string, item: Item | null): HTMLElement {
  if (kind === 'item' && item) return K.h('span.mk-ic', {}, K.h('img', { src: itemImg(item), alt: '' }));
  if (kind === 'stone') return K.h('span.mk-ic', {}, K.h('img', { src: stoneImg(key), alt: '' }));
  if (kind === 'rstone') return K.h('span.mk-ic', { style: `border-color:${RSTONE_COL[Number(key)] ?? '#fff3'}` }, K.h('img', { src: rarityStoneImg(rarityStoneArt(Number(key))), alt: '' }));
  return K.h('span.mk-ic', {}, K.res(key as ResKey, 32));
}
const itemSub = (it: Item | null) => (it ? `${ITEMS.QUALITY_TH[it.quality]} • ขั้น ${it.tier}${it.plus ? ` • +${it.plus}` : ''}` : '');

async function loadTab(host: HubHost) {
  mk.err = '';
  if (mk.tab === 'mine') {
    const r = await fetchMine();
    if (r.ok && r.body) { mk.mine = r.body; mk.info = r.body.info; mk.guard = r.body.guard ?? mk.guard; } else mk.err = r.body?.message ?? 'โหลดไม่สำเร็จ (ออฟไลน์?)';
  } else {
    const q = { cat: mk.cat, q: mk.q, sort: mk.sort, page: mk.page };
    const r = mk.tab === 'sell' ? await fetchListings(q) : await fetchOrders(q);
    if (r.ok && r.body) {
      mk.info = r.body.info;
      mk.guard = r.body.guard ?? mk.guard;
      if (mk.tab === 'sell') mk.listings = r.body as { rows: ListingView[]; total: number; per: number };
      else mk.orders = r.body as { rows: OrderView[]; total: number; per: number };
    } else mk.err = r.body?.message ?? 'โหลดไม่สำเร็จ (ออฟไลน์?)';
  }
  if (isOpen()) host.openModal(() => marketView(host));
}
async function mkCall(host: HubHost, cmd: string, args: Record<string, unknown>): Promise<boolean> {
  if (mk.busy) return false;
  mk.busy = true;
  host.openModal(() => marketView(host));
  const r = await host.call<{ ok: boolean; msg?: string }>(cmd, args, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' }));
  mk.busy = false;
  if (r) host.act(r as never);
  void refreshCount(host, true);
  return !!r?.ok;
}

export function marketButton(host: HubHost): HTMLElement {
  return K.h('button.hub-topbtn.mk-btn', { title: 'ตลาดกลาง — ซื้อขายของกับผู้เล่นอื่น', onclick: () => void openMarket(host) },
    K.h('span.hub-ico', {}, '⚖'), K.h('span.hub-toplabel', {}, 'ตลาด'));
}
export async function openMarket(host: HubHost, tab?: MkTab) {
  if (tab) mk.tab = tab;
  mk.detail = undefined;
  host.openModal(() => marketView(host));
  if (econReady(host)) await loadTab(host);
}

function marketView(host: HubHost): HTMLElement {
  if (!econReady(host)) return K.h('div.mk', {}, K.h('h2', {}, 'ตลาดกลาง'), offlineNote('ตลาดกลาง'));
  const info = mk.info;
  const tabBtn = (id: MkTab, label: string) => K.h('button' + (mk.tab === id ? '.on' : ''), { onclick: () => { mk.tab = id; mk.page = 0; mk.detail = undefined; void loadTab(host); } }, label);
  const body = mk.detail ? detailView(host, mk.detail) : mk.tab === 'mine' ? mineView(host) : mk.tab === 'sell' ? listingsView(host) : ordersView(host);
  return K.h('div.mk', {},
    K.h('h2', {}, 'ตลาดกลาง'),
    K.h('div.dim', {}, `ซื้อขายด้วย Gold เท่านั้น • ค่าธรรมเนียม ${Math.round((info?.fee.pct ?? 0.05) * 100)}% (ขั้นต่ำ 1) หักจากผู้ขาย • ประกาศอยู่ได้ ${info?.hours ?? 72} ชม. • ของและเงินที่ได้ส่งเข้ากล่องจดหมาย • อัศวินและหินวิญญาณ/Soul Crystal ซื้อขายไม่ได้`),
    K.h('div.mk-tabs', {}, tabBtn('sell', 'ขาย'), tabBtn('buy', 'รับซื้อ'), tabBtn('mine', 'ของฉัน'),
      K.h('button.primary', { style: 'margin-left:auto', onclick: () => { mk.detail = mk.tab === 'buy' ? { t: 'new-order' } : { t: 'new-listing' }; host.openModal(() => marketView(host)); } },
        mk.tab === 'buy' ? '+ ตั้งรับซื้อ' : '+ ลงขาย')),
    guardNote(mk.guard),
    mk.err ? K.h('div.red', {}, mk.err) : null,
    body);
}

/** why this account cannot trade yet (server/src/guard.ts), or today's room under the cap on Gold from other players */
export function guardNote(g: GuardView | undefined): HTMLElement | null {
  if (!g) return null;
  if (!g.gate.ok) return K.h('div.mk-gate', {},
    K.h('b', {}, 'ยังซื้อขาย/รับจ้างไม่ได้ — กันการสร้างหลายบัญชีมาโอนทองเข้าบัญชีหลัก'),
    K.h('ul', {}, ...g.gate.missing.map(m => K.h('li', {}, m))),
    K.h('div.dim', {}, 'ดูประกาศได้ตามปกติ เมื่อครบเงื่อนไขแล้วจะใช้ได้ทันที'));
  return K.h('div.dim.mk-cap', {}, `รับ Gold จากผู้เล่นอื่นใน 24 ชม.: ${fmt(g.goldIn)} / ${fmt(g.goldInMax)} • ซื้อขาย/จ้างกับคนเดียวกันได้ ${g.pairMax} ครั้งต่อ 24 ชม.`);
}

function filterBar(host: HubHost): HTMLElement {
  const input = K.h('input', { value: mk.q, placeholder: 'ค้นหาชื่อ…', maxLength: 40 }) as HTMLInputElement;
  const go = () => { mk.q = input.value.trim(); mk.page = 0; void loadTab(host); };
  input.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') go(); });
  const sel = K.h('select', { onchange: (e: Event) => { mk.cat = (e.target as HTMLSelectElement).value; mk.page = 0; void loadTab(host); } },
    ...CATS.map(([v, n]) => K.h('option', { value: v, selected: v === mk.cat }, n)));
  const sort = K.h('select', { onchange: (e: Event) => { mk.sort = (e.target as HTMLSelectElement).value as 'price' | 'new'; mk.page = 0; void loadTab(host); } },
    K.h('option', { value: 'price', selected: mk.sort === 'price' }, mk.tab === 'buy' ? 'ราคาสูงสุดก่อน' : 'ราคาต่ำสุดก่อน'), K.h('option', { value: 'new', selected: mk.sort === 'new' }, 'ใหม่ล่าสุดก่อน'));
  return K.h('div.mk-filter', {}, sel, input, K.h('button', { onclick: go }, 'ค้นหา'), sort);
}
function pager(host: HubHost, total: number, per: number): HTMLElement | null {
  const pages = Math.ceil(total / per);
  if (pages <= 1) return null;
  return K.h('div.mk-pager', {},
    K.h('button', { disabled: mk.page === 0, onclick: () => { mk.page--; void loadTab(host); } }, '← ก่อนหน้า'),
    K.h('span.dim', {}, `หน้า ${mk.page + 1}/${pages} • ${total} รายการ`),
    K.h('button', { disabled: mk.page + 1 >= pages, onclick: () => { mk.page++; void loadTab(host); } }, 'ถัดไป →'));
}

function listingRow(host: HubHost, l: ListingView, mine = false): HTMLElement {
  const left = l.expiresAt - Date.now();
  return K.h(`div.mk-row${l.mine ? '.mine' : ''}`, {},
    goodIc(l.kind, l.key, l.item),
    K.h('div.mk-mid', {},
      K.h('span.mk-name', { style: l.item ? `color:${QCSS[l.item.quality]}` : '' }, l.name),
      K.h('span.mk-sub', {}, [l.item ? itemSub(l.item) : `เหลือ ${fmt(l.qty)} ชิ้น`, mine ? (l.status === 'open' ? `ขายไปแล้ว ${fmt(l.qty0 - l.qty)}/${fmt(l.qty0)}` : STATUS_TH[l.status] ?? l.status) : `ผู้ขาย ${l.seller}`,
        l.status === 'open' ? `หมดเวลาใน ${leftTh(left)}` : ''].filter(Boolean).join(' • '))),
    K.h('div.mk-price', {},
      K.h('b', {}, K.amt('gold', fmt(l.price), 16), l.kind === 'item' ? '' : ' /ชิ้น'),
      mine ? (l.status === 'open' ? K.h('button', { disabled: mk.busy, onclick: () => void mkCall(host, 'marketCancel', { id: l.id }).then(() => loadTab(host)) }, 'ยกเลิก') : null)
        : l.mine ? K.h('span.tag', {}, 'ของคุณ') : K.h('button.primary', { onclick: () => { mk.detail = { t: 'listing', l }; host.openModal(() => marketView(host)); } }, l.kind === 'item' ? 'ดู / ซื้อ' : 'ซื้อ')));
}
const STATUS_TH: Record<string, string> = { sold: 'ขายหมดแล้ว', cancelled: 'ยกเลิกแล้ว', expired: 'หมดเวลา', filled: 'ได้ครบแล้ว', open: 'เปิดอยู่' };

function listingsView(host: HubHost): HTMLElement {
  const d = mk.listings;
  return K.h('div.mk-list', {},
    filterBar(host),
    !d ? K.h('div.dim', { style: 'padding:16px' }, 'กำลังโหลด…') : d.rows.length ? K.h('div.mk-list', {}, ...d.rows.map(l => listingRow(host, l))) : K.h('div.dim.mk-empty', {}, 'ยังไม่มีของวางขายในหมวดนี้'),
    d ? pager(host, d.total, d.per) : null);
}

function buyListingView(host: HubHost, l: ListingView): HTMLElement {
  const p = host.p;
  let n = 1;
  const sum = K.h('div.mk-sum');
  const btn = K.h('button.primary.big') as HTMLButtonElement;
  const upd = () => {
    const total = n * l.price;
    sum.replaceChildren('รวม ', K.h('b', {}, `${fmt(total)} Gold`), ` • คุณมี ${fmt(p.res.gold)} Gold`, total > p.res.gold ? K.h('span.red', {}, ' — Gold ไม่พอ') : '', ' • ของจะส่งเข้ากล่องจดหมาย');
    btn.textContent = `ซื้อ${l.kind === 'item' ? '' : ` ${fmt(n)} ชิ้น`} • ${fmt(total)} Gold`;
    btn.disabled = mk.busy || total > p.res.gold;
  };
  btn.onclick = () => void mkCall(host, 'marketBuy', { id: l.id, qty: n }).then(ok => { if (ok) mk.detail = undefined; void loadTab(host); });
  const qty = l.kind === 'item' ? null : K.h('label', {}, `จำนวน (มี ${fmt(l.qty)} ชิ้น)`,
    K.h('input', { type: 'number', min: 1, max: l.qty, value: 1, inputMode: 'numeric', oninput: (e: Event) => { n = Math.max(1, Math.min(l.qty, Math.floor(Number((e.target as HTMLInputElement).value) || 1))); upd(); } }));
  upd();
  return K.h('div.mk-form', {},
    K.h('div.mk-row', {}, goodIc(l.kind, l.key, l.item), K.h('div.mk-mid', {}, K.h('span.mk-name', {}, l.name), K.h('span.mk-sub', {}, `ผู้ขาย ${l.seller} • หมดเวลาใน ${leftTh(l.expiresAt - Date.now())}`)),
      K.h('div.mk-price', {}, K.h('b', {}, K.amt('gold', fmt(l.price), 16), l.kind === 'item' ? '' : ' /ชิ้น'))),
    l.item ? K.h('div.mk-att', {}, host.itemCard(l.item)) : null,
    qty, sum, K.h('div.row', {}, btn, K.h('button', { onclick: () => { mk.detail = undefined; host.openModal(() => marketView(host)); } }, '← กลับ')));
}

/** ลงขาย: pick a good, then quantity and price */
const sellS: { kind: GoodKind; key: string; itemId: string; qty: number; price: number } = { kind: 'item', key: '', itemId: '', qty: 1, price: 100 };
function stackHave(p: HubHost['p'], kind: GoodKind, key: string): number {
  // account-bound goods (game/bound.ts) are never sellable: only the free part counts here
  if (kind === 'res') return freeOf(p, 'res', key);
  if (kind === 'stone') return stonesOf(p, key);
  if (kind === 'rstone') return freeOf(p, 'rarityStones', key);
  return 0;
}
function newListingView(host: HubHost): HTMLElement {
  const p = host.p;
  const info = mk.info;
  const kinds: [GoodKind, string][] = [['item', 'อุปกรณ์'], ['res', 'ทรัพยากร'], ['stone', 'หินตระกูล'], ['rstone', 'หินระดับ']];
  const re = () => host.openModal(() => marketView(host));
  const free = p.items.filter(it => !equippedBy(p, it.id));
  let picker: HTMLElement;
  if (sellS.kind === 'item') {
    picker = free.length ? K.h('div.mk-pick', {}, ...free.map(it => {
      const c = host.itemCard(it, () => { sellS.itemId = it.id; sellS.qty = 1; re(); });
      if (it.id === sellS.itemId) c.classList.add('sel');
      return c;
    })) : K.h('div.dim', {}, 'ไม่มีอุปกรณ์ที่ไม่ได้สวมใส่ (ถอดจากอัศวินก่อนจึงลงขายได้)');
  } else {
    const keys = sellS.kind === 'res' ? (info?.tradableRes ?? ['expCrystals', 'ore', 'recallSeals', 'fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm'])
      : sellS.kind === 'stone' ? stoneFamilies().map(f => f.id) : RSTONE_RARITIES.map(String);
    const name = (k: string) => (sellS.kind === 'res' ? RES_TH[k] ?? k : sellS.kind === 'stone' ? stoneName(k) : rarityStoneName(Number(k)));
    picker = K.h('div.mk-goods', {}, ...keys.map(k => {
      const have = stackHave(p, sellS.kind, k);
      return K.h('button' + (sellS.key === k ? '.on' : ''), { disabled: !have, onclick: () => { sellS.key = k; sellS.qty = Math.min(sellS.qty, have) || 1; re(); } }, `${name(k)} (${fmt(have)})`);
    }));
  }
  const chosen = sellS.kind === 'item' ? !!free.find(i => i.id === sellS.itemId) : stackHave(p, sellS.kind, sellS.key) > 0;
  const max = sellS.kind === 'item' ? 1 : stackHave(p, sellS.kind, sellS.key);
  const sellFloor = chosen ? minPrice(sellS.kind, sellS.key, sellS.kind === 'item' ? free.find(i => i.id === sellS.itemId) : undefined) : 1;
  if (chosen && sellS.price < sellFloor) sellS.price = sellFloor;
  const total = sellS.qty * sellS.price;
  const fee = Math.min(total, Math.max(1, Math.floor(total * (info?.fee.pct ?? 0.05))));
  const num = (label: string, v: number, lo: number, hi: number, set: (n: number) => void) => K.h('label', {}, label,
    K.h('input', { type: 'number', min: lo, max: hi, value: v, inputMode: 'numeric', onchange: (e: Event) => { set(Math.max(lo, Math.min(hi, Math.floor(Number((e.target as HTMLInputElement).value) || lo)))); re(); } }));
  return K.h('div.mk-form', {},
    K.h('h3', {}, 'ลงขาย'),
    K.h('div.mk-goods', {}, ...kinds.map(([k, n]) => K.h('button' + (sellS.kind === k ? '.on' : ''), { onclick: () => { sellS.kind = k; sellS.key = ''; sellS.itemId = ''; sellS.qty = 1; re(); } }, n))),
    picker,
    chosen ? K.h('div.mk-form', {},
      sellS.kind === 'item' ? null : num(`จำนวน (มี ${fmt(max)})`, sellS.qty, 1, max, n => { sellS.qty = n; }),
      num(sellS.kind === 'item' ? 'ราคา (Gold)' : 'ราคาต่อชิ้น (Gold)', sellS.price, sellFloor, info?.maxPrice ?? 100_000_000, n => { sellS.price = n; }),
      K.h('div.dim', {}, `ราคาขั้นต่ำของตลาด: ${fmt(sellFloor)} Gold${sellS.kind === 'item' ? '' : ' ต่อชิ้น'}`),
      K.h('div.mk-sum', {}, 'ถ้าขายหมด ได้รับ ', K.h('b', {}, `${fmt(total - fee)} Gold`), ` (ราคารวม ${fmt(total)} − ค่าธรรมเนียม ${fmt(fee)}) • ของจะถูกเก็บไว้ในตลาดจนขายได้ ยกเลิกได้ตลอด`),
      K.h('div.row', {},
        K.h('button.primary.big', { disabled: mk.busy, onclick: () => {
          const args = sellS.kind === 'item' ? { kind: 'item', itemId: sellS.itemId, qty: 1, price: sellS.price } : { kind: sellS.kind, key: sellS.key, qty: sellS.qty, price: sellS.price };
          void mkCall(host, 'marketSell', args).then(ok => { if (ok) { mk.detail = undefined; sellS.itemId = ''; mk.tab = 'mine'; } void loadTab(host); });
        } }, 'ลงขาย'),
        K.h('button', { onclick: () => { mk.detail = undefined; re(); } }, 'ยกเลิก'))) : K.h('div.row', {}, K.h('button', { onclick: () => { mk.detail = undefined; re(); } }, '← กลับ')));
}

function mineView(host: HubHost): HTMLElement {
  const m = mk.mine;
  if (!m) return K.h('div.dim', { style: 'padding:16px' }, 'กำลังโหลด…');
  const openL = m.listings.filter(l => l.status === 'open').length, openO = m.orders.filter(o => o.status === 'open').length;
  return K.h('div.mk-list', {},
    K.h('h3', {}, `ของที่ฉันลงขาย (เปิดอยู่ ${openL}/${m.info.maxOpen})`),
    m.listings.length ? K.h('div.mk-list', {}, ...m.listings.map(l => listingRow(host, l, true))) : K.h('div.dim', {}, 'ยังไม่ได้ลงขายอะไร'),
    K.h('h3', {}, `ประกาศรับซื้อของฉัน (เปิดอยู่ ${openO}/${m.info.maxOpen})`),
    m.orders.length ? K.h('div.mk-list', {}, ...m.orders.map(o => orderRow(host, o, true))) : K.h('div.dim', {}, 'ยังไม่ได้ตั้งรับซื้ออะไร'),
    m.trades.length ? K.h('div.panel', {}, K.h('h3', {}, 'ซื้อขายล่าสุด'), K.h('div.mk-trades', {}, ...m.trades.map(t =>
      K.h('div', {}, K.h('span.dim', {}, timeTh(t.ts)), ' ', t.side === 'sold' ? K.h('span.green', {}, 'ขาย') : K.h('span.gold', {}, 'ซื้อ'), ` ${t.name}${t.qty > 1 ? ` ×${fmt(t.qty)}` : ''} • ${fmt(t.price * t.qty)} Gold${t.fee ? ` (ค่าธรรมเนียม ${fmt(t.fee)})` : ''}`)))) : null);
}

function detailView(host: HubHost, d: Detail): HTMLElement {
  if (d.t === 'listing') return buyListingView(host, d.l);
  if (d.t === 'new-listing') return newListingView(host);
  if (d.t === 'order') return fillOrderView(host, d.o);
  return newOrderView(host);
}

// ------------------------------------------------------------------ buy orders (รับซื้อ)
const baseDef = (id: string) => ITEMS.BASES.find(b => b.id === id);
/** the picture of what an order asks for (gear: the base item's art) */
function orderIc(o: Pick<OrderView, 'kind' | 'key' | 'minQuality'>): HTMLElement {
  if (o.kind !== 'item') return goodIc(o.kind, o.key, null);
  const b = baseDef(o.key);
  return b ? K.h('span.mk-ic', { style: `border-color:${QCSS[o.minQuality]}` }, K.h('img', { src: itemImg({ slot: b.slot, kind: b.kind, name: b.names[0][0] } as Item), alt: '' })) : K.h('span.mk-ic');
}
/** my unequipped items that fill a gear order */
const fitting = (p: HubHost['p'], o: OrderView) => p.items.filter(it => !equippedBy(p, it.id) && ITEMS.baseOf(it)?.id === o.key && it.quality >= o.minQuality && it.tier >= o.minTier);

function orderRow(host: HubHost, o: OrderView, mine = false): HTMLElement {
  const left = o.expiresAt - Date.now();
  const have = o.kind === 'item' ? fitting(host.p, o).length : stackHave(host.p, o.kind, o.key);
  return K.h(`div.mk-row${o.mine ? '.mine' : ''}`, {},
    orderIc(o),
    K.h('div.mk-mid', {},
      K.h('span.mk-name', { style: o.kind === 'item' ? `color:${QCSS[o.minQuality]}` : '' }, o.name),
      K.h('span.mk-sub', {}, [mine ? (o.status === 'open' ? `ได้แล้ว ${fmt(o.qty0 - o.qty)}/${fmt(o.qty0)}` : STATUS_TH[o.status] ?? o.status) : `ต้องการอีก ${fmt(o.qty)} ชิ้น • ผู้รับซื้อ ${o.buyer}`,
        o.status === 'open' ? `หมดเวลาใน ${leftTh(left)}` : ''].filter(Boolean).join(' • ')),
      !mine && !o.mine ? K.h('span.mk-sub' + (have ? '.green' : ''), {}, have ? `✓ คุณมีของที่ตรง ${fmt(have)} ชิ้น` : 'คุณยังไม่มีของที่ตรง') : null),
    K.h('div.mk-price', {},
      K.h('b', {}, K.amt('gold', fmt(o.price), 16), ' /ชิ้น'),
      mine ? (o.status === 'open' ? K.h('button', { disabled: mk.busy, onclick: () => void mkCall(host, 'marketOrderCancel', { id: o.id }).then(() => loadTab(host)) }, 'ยกเลิก') : null)
        : o.mine ? K.h('span.tag', {}, 'ของคุณ') : K.h('button.primary', { disabled: !have, onclick: () => { mk.detail = { t: 'order', o }; host.openModal(() => marketView(host)); } }, 'ขาย')));
}
function ordersView(host: HubHost): HTMLElement {
  const d = mk.orders;
  return K.h('div.mk-list', {},
    filterBar(host),
    !d ? K.h('div.dim', { style: 'padding:16px' }, 'กำลังโหลด…') : d.rows.length ? K.h('div.mk-list', {}, ...d.rows.map(o => orderRow(host, o))) : K.h('div.dim.mk-empty', {}, 'ยังไม่มีประกาศรับซื้อในหมวดนี้'),
    d ? pager(host, d.total, d.per) : null);
}
/** ขายให้ประกาศรับซื้อ: pick the item (gear) or the quantity (stacks) */
let fillItem = '';
function fillOrderView(host: HubHost, o: OrderView): HTMLElement {
  const p = host.p;
  const info = mk.info;
  const re = () => host.openModal(() => marketView(host));
  const back = K.h('button', { onclick: () => { mk.detail = undefined; re(); } }, '← กลับ');
  const head = K.h('div.mk-row', {}, orderIc(o), K.h('div.mk-mid', {}, K.h('span.mk-name', {}, o.name), K.h('span.mk-sub', {}, `ผู้รับซื้อ ${o.buyer} • ต้องการอีก ${fmt(o.qty)} ชิ้น • หมดเวลาใน ${leftTh(o.expiresAt - Date.now())}`)),
    K.h('div.mk-price', {}, K.h('b', {}, K.amt('gold', fmt(o.price), 16), ' /ชิ้น')));
  const net = (n: number) => { const t = n * o.price; const fee = Math.min(t, Math.max(1, Math.floor(t * (info?.fee.pct ?? 0.05)))); return { t, fee, net: t - fee }; };
  if (o.kind === 'item') {
    const fit = fitting(p, o);
    if (!fit.find(i => i.id === fillItem)) fillItem = fit[0]?.id ?? '';
    const v = net(1);
    return K.h('div.mk-form', {}, head,
      fit.length ? K.h('div.mk-pick', {}, ...fit.map(it => { const c = host.itemCard(it, () => { fillItem = it.id; re(); }); if (it.id === fillItem) c.classList.add('sel'); return c; }))
        : K.h('div.dim', {}, 'ไม่มีอุปกรณ์ที่ตรง (ต้องไม่ได้สวมใส่อยู่)'),
      K.h('div.mk-sum', {}, 'ได้รับทันที ', K.h('b', {}, `${fmt(v.net)} Gold`), ` (${fmt(v.t)} − ค่าธรรมเนียม ${fmt(v.fee)}) • อุปกรณ์ส่งไปให้ผู้รับซื้อ`),
      K.h('div.row', {}, K.h('button.primary.big', { disabled: mk.busy || !fillItem, onclick: () => void mkCall(host, 'marketFill', { id: o.id, qty: 1, itemId: fillItem }).then(ok => { if (ok) mk.detail = undefined; void loadTab(host); }) }, `ขาย • ${fmt(v.net)} Gold`), back));
  }
  const have = stackHave(p, o.kind, o.key), max = Math.min(have, o.qty);
  let n = Math.max(1, max);
  const sum = K.h('div.mk-sum');
  const btn = K.h('button.primary.big') as HTMLButtonElement;
  const upd = () => { const v = net(n); sum.replaceChildren('ได้รับทันที ', K.h('b', {}, `${fmt(v.net)} Gold`), ` (${fmt(v.t)} − ค่าธรรมเนียม ${fmt(v.fee)}) • คุณมี ${fmt(have)}`); btn.textContent = `ขาย ${fmt(n)} ชิ้น • ${fmt(v.net)} Gold`; btn.disabled = mk.busy || !max; };
  btn.onclick = () => void mkCall(host, 'marketFill', { id: o.id, qty: n }).then(ok => { if (ok) mk.detail = undefined; void loadTab(host); });
  upd();
  return K.h('div.mk-form', {}, head,
    K.h('label', {}, `จำนวน (ขายได้สูงสุด ${fmt(max)})`, K.h('input', { type: 'number', min: 1, max: Math.max(1, max), value: n, inputMode: 'numeric', oninput: (e: Event) => { n = Math.max(1, Math.min(Math.max(1, max), Math.floor(Number((e.target as HTMLInputElement).value) || 1))); upd(); } })),
    sum, K.h('div.row', {}, btn, back));
}
/** ตั้งรับซื้อ: what (gear base + lowest quality / tier, or a stack key), how many, the price per unit */
const ordS: { kind: GoodKind; key: string; minQuality: number; minTier: number; qty: number; price: number } = { kind: 'item', key: '', minQuality: 0, minTier: 1, qty: 1, price: 100 };
function newOrderView(host: HubHost): HTMLElement {
  const p = host.p;
  const info = mk.info;
  const re = () => host.openModal(() => marketView(host));
  const kinds: [GoodKind, string][] = [['item', 'อุปกรณ์'], ['res', 'ทรัพยากร'], ['stone', 'หินตระกูล'], ['rstone', 'หินระดับ']];
  let picker: HTMLElement;
  if (ordS.kind === 'item') {
    const sel = K.h('select', { onchange: (e: Event) => { ordS.key = (e.target as HTMLSelectElement).value; re(); } },
      K.h('option', { value: '' }, '— เลือกชนิดอุปกรณ์ —'),
      ...ITEMS.SLOTS.map(sl => K.h('optgroup', { label: ITEMS.SLOT_TH[sl] }, ...ITEMS.BASES.filter(b => b.slot === sl).map(b => K.h('option', { value: b.id, selected: b.id === ordS.key }, b.th)))));
    const q = K.h('select', { onchange: (e: Event) => { ordS.minQuality = Number((e.target as HTMLSelectElement).value); re(); } },
      ...ITEMS.QUALITY_TH.map((t, i) => K.h('option', { value: i, selected: i === ordS.minQuality }, `${t}ขึ้นไป`)));
    const t = K.h('select', { onchange: (e: Event) => { ordS.minTier = Number((e.target as HTMLSelectElement).value); re(); } },
      ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => K.h('option', { value: i, selected: i === ordS.minTier }, `ขั้น ${i} ขึ้นไป`)));
    picker = K.h('div.mk-filter', {}, sel, q, t);
  } else {
    const keys = ordS.kind === 'res' ? (info?.tradableRes ?? ['expCrystals', 'ore', 'recallSeals', 'fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm'])
      : ordS.kind === 'stone' ? stoneFamilies().map(f => f.id) : RSTONE_RARITIES.map(String);
    const name = (k: string) => (ordS.kind === 'res' ? RES_TH[k] ?? k : ordS.kind === 'stone' ? stoneName(k) : rarityStoneName(Number(k)));
    picker = K.h('div.mk-goods', {}, ...keys.map(k => K.h('button' + (ordS.key === k ? '.on' : ''), { onclick: () => { ordS.key = k; re(); } }, name(k))));
  }
  const chosen = ordS.kind === 'item' ? !!baseDef(ordS.key) : !!ordS.key;
  const maxQ = ordS.kind === 'item' ? 20 : 1_000_000;
  ordS.qty = Math.min(ordS.qty, maxQ);
  const ordFloor = chosen ? minPrice(ordS.kind, ordS.key, ordS.kind === 'item' ? { quality: ordS.minQuality, tier: ordS.minTier, plus: 0 } : undefined) : 1;
  if (chosen && ordS.price < ordFloor) ordS.price = ordFloor;
  const total = ordS.qty * ordS.price;
  const num = (label: string, v: number, lo: number, hi: number, set: (n: number) => void) => K.h('label', {}, label,
    K.h('input', { type: 'number', min: lo, max: hi, value: v, inputMode: 'numeric', onchange: (e: Event) => { set(Math.max(lo, Math.min(hi, Math.floor(Number((e.target as HTMLInputElement).value) || lo)))); re(); } }));
  return K.h('div.mk-form', {},
    K.h('h3', {}, 'ตั้งรับซื้อ'),
    K.h('div.dim', {}, 'Gold ทั้งหมดถูกกันไว้ตอนตั้งประกาศ ใครมีของที่ตรงกดขายได้ทันที ของส่งเข้ากล่องจดหมายของคุณ • ยกเลิกเมื่อไรก็ได้ Gold ส่วนที่เหลือคืนทันที'),
    K.h('div.mk-goods', {}, ...kinds.map(([k, n]) => K.h('button' + (ordS.kind === k ? '.on' : ''), { onclick: () => { ordS.kind = k; ordS.key = ''; ordS.qty = 1; re(); } }, n))),
    picker,
    chosen ? K.h('div.mk-form', {},
      num(`จำนวนที่ต้องการ${ordS.kind === 'item' ? ' (สูงสุด 20 ชิ้น)' : ''}`, ordS.qty, 1, maxQ, n => { ordS.qty = n; }),
      num('ราคาต่อชิ้น (Gold)', ordS.price, ordFloor, info?.maxPrice ?? 100_000_000, n => { ordS.price = n; }),
      K.h('div.dim', {}, `ราคาขั้นต่ำของตลาด: ${fmt(ordFloor)} Gold ต่อชิ้น`),
      K.h('div.mk-sum', {}, 'กัน Gold ไว้ ', K.h('b', {}, `${fmt(total)} Gold`), ` • คุณมี ${fmt(p.res.gold)}`, total > p.res.gold ? K.h('span.red', {}, ' — Gold ไม่พอ') : ''),
      K.h('div.row', {},
        K.h('button.primary.big', { disabled: mk.busy || total > p.res.gold, onclick: () => {
          const args: Record<string, unknown> = { kind: ordS.kind, key: ordS.key, qty: ordS.qty, price: ordS.price };
          if (ordS.kind === 'item') { args.minQuality = ordS.minQuality; args.minTier = ordS.minTier; }
          void mkCall(host, 'marketOrder', args).then(ok => { if (ok) { mk.detail = undefined; mk.tab = 'mine'; } void loadTab(host); });
        } }, 'ตั้งรับซื้อ'),
        K.h('button', { onclick: () => { mk.detail = undefined; re(); } }, 'ยกเลิก'))) : K.h('div.row', {}, K.h('button', { onclick: () => { mk.detail = undefined; re(); } }, '← กลับ')));
}
