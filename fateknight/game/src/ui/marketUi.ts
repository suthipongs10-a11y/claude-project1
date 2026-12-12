/**
 * กล่องจดหมาย + ตลาดกลาง (docs/MARKET_TH.md; server/src/mail.ts, market.ts). Two top-bar buttons, like the tower board:
 * the tab rail is full. Both open a full panel. Online-authority profiles only: a guest playing offline or in the
 * cloud-save mode sees a short explanation instead.
 *
 * Reads are GETs (net/market.ts); every change is a command through host.call, so the server applies it to its own
 * copy of the profile and the screen is patched from its answer.
 */
import './market.css';
import * as ITEMS from '../core/items';
import type { Item } from '../core/items';
import { equippedBy } from '../game/profile';
import { stoneFamilies, stoneName, stonesOf } from '../game/stones';
import { rarityStoneArt, rarityStoneName, rarityStonesOf, RSTONE_COL, RSTONE_RARITIES } from '../game/rarityStones';
import { econOnline, fetchListings, fetchMail, fetchMailCount, fetchMine, fetchOrders, type Assets, type GoodKind, type GuardView, type ListingView, type MailView, type MarketInfo, type OrderView } from '../net/market';
import { itemImg, rarityStoneImg, stoneImg } from './forgeArt';
import { QCSS } from './itemUi';
import { K, type HubHost, type ResKey } from './hubKit';

export const RES_TH: Record<string, string> = { gold: 'Gold', shards: 'หินวิญญาณ', crystals: 'Soul Crystal', expCrystals: 'EXP Crystal', ore: 'แร่', recallSeals: 'Recall Seal',
  fateStones: 'Fate Stone', bossCore: 'แก่นจ้าวหนาม', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก', arenaCoin: 'เหรียญอารีน่า', arenaTicket: 'ตั๋วอารีน่า', legacy: 'Legacy Soul' };
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export const dateTh = (t: number) => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
export const timeTh = (t: number) => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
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
    K.h('div.dim', {}, 'ตอนนี้คุณเล่นแบบออฟไลน์หรือแบบสำรองเซฟขึ้นคลาวด์ — กดป้ายสถานะมุมบนเพื่อย้ายขึ้นเล่นออนไลน์'));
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
    K.h('option', { value: 'price', selected: mk.sort === 'price' }, 'ราคาต่ำสุดก่อน'), K.h('option', { value: 'new', selected: mk.sort === 'new' }, 'ใหม่ล่าสุดก่อน'));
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
  if (kind === 'res') return (p.res as unknown as Record<string, number>)[key] ?? 0;
  if (kind === 'stone') return stonesOf(p, key);
  if (kind === 'rstone') return rarityStonesOf(p, Number(key));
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
    const keys = sellS.kind === 'res' ? (info?.tradableRes ?? ['expCrystals', 'ore', 'fateStones', 'bossCore', 'recallSeals'])
      : sellS.kind === 'stone' ? stoneFamilies().map(f => f.id) : RSTONE_RARITIES.map(String);
    const name = (k: string) => (sellS.kind === 'res' ? RES_TH[k] ?? k : sellS.kind === 'stone' ? stoneName(k) : rarityStoneName(Number(k)));
    picker = K.h('div.mk-goods', {}, ...keys.map(k => {
      const have = stackHave(p, sellS.kind, k);
      return K.h('button' + (sellS.key === k ? '.on' : ''), { disabled: !have, onclick: () => { sellS.key = k; sellS.qty = Math.min(sellS.qty, have) || 1; re(); } }, `${name(k)} (${fmt(have)})`);
    }));
  }
  const chosen = sellS.kind === 'item' ? !!free.find(i => i.id === sellS.itemId) : stackHave(p, sellS.kind, sellS.key) > 0;
  const max = sellS.kind === 'item' ? 1 : stackHave(p, sellS.kind, sellS.key);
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
      num(sellS.kind === 'item' ? 'ราคา (Gold)' : 'ราคาต่อชิ้น (Gold)', sellS.price, 1, info?.maxPrice ?? 100_000_000, n => { sellS.price = n; }),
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
function ordersView(_host: HubHost): HTMLElement { return K.h('div.dim.mk-empty', {}, 'ประกาศรับซื้อ — กำลังจะเปิด'); }
function orderRow(_host: HubHost, o: OrderView, _mine = false): HTMLElement { return K.h('div.mk-row', {}, o.name); }
function fillOrderView(_host: HubHost, _o: OrderView): HTMLElement { return K.h('div'); }
function newOrderView(_host: HubHost): HTMLElement { return K.h('div.dim', {}, 'กำลังจะเปิด'); }
