/**
 * ร้านค้า (server/src/shop.ts, catalogue core/shop.ts). A top-bar button like the market and the mailbox. Online-authority
 * profiles only: offline / local-save play shows a short note instead.
 *
 * NOTHING CAN BE BOUGHT YET. No payment provider is connected: a normal player's buy button is shown disabled with
 * "เร็ว ๆ นี้". An admin gets "ทดสอบซื้อ", which places an order and completes it with the admin-only TEST provider (no money
 * moves). The daily claim of the monthly pass is real: it is a command like any other.
 *
 * Reads are a GET (net/shop.ts); order placing and claiming are commands through host.call.
 */
import { lang } from '../i18n';
import './shop.css';
import { PRICES_FINAL, PRODUCTS, type Bundle, type Product } from '../core/shop';
import { rarityStoneName } from '../game/rarityStones';
import { RARITY_TH } from '../core/knight';
import { adminTestComplete, fetchShop, shopOnline, type OrderStatus, type OrderView, type ShopView } from '../net/shop';
import { getAuthority } from '../net';
import { K, type HubHost, type ResKey } from './hubKit';
import { dateTh, fmt, leftTh, timeTh } from './marketUi';

export const STATUS_TH: Record<OrderStatus, string> = {
  created: 'รอชำระเงิน', paid: 'ชำระแล้ว', granted: 'ได้รับของแล้ว', refunded: 'คืนเงินแล้ว', cancelled: 'ยกเลิก', failed: 'มอบของไม่สำเร็จ (ติดต่อทีมงาน)',
};
const shop: { view?: ShopView; err: string; busy: boolean } = { err: '', busy: false };
const isOpen = () => !!document.querySelector('.modal .shop');
export const TERMS_URL = `./legal/terms-${lang}.html`;
export const REFUND_URL = `./legal/refund-${lang}.html`;

export function shopButton(host: HubHost): HTMLElement {
  return K.h('button.hub-topbtn.shop-btn', { title: 'ร้านค้า — บัตรรายเดือนและแพ็กเริ่มต้น', onclick: () => void openShop(host) },
    K.h('span.hub-ico', {}, '🛒'), K.h('span.hub-toplabel', {}, 'ร้านค้า'));
}

const ready = (host: HubHost) => host.online && shopOnline();
/** from the pass's own card in the shop: the pass window (imported late: passUi imports this file for its upsell) */
async function openPassFromShop(host: HubHost) { const m = await import('./passUi'); void m.openPass(host); }
export async function openShop(host: HubHost) {
  host.openModal(() => shopPanel(host));
  if (ready(host)) await load(host);
}
async function load(host: HubHost) {
  shop.err = '';
  const r = await fetchShop();
  if (r.ok && r.body) shop.view = r.body; else shop.err = r.body?.message ?? 'โหลดร้านค้าไม่สำเร็จ (ออฟไลน์?)';
  if (isOpen()) host.openModal(() => shopPanel(host));
}

/** "฿99" with the draft mark while the prices are placeholders */
const priceTag = (p: Product, v?: ShopView) => {
  // the camp slots' price climbs with the purchases already made (core/shop.ts CAMP.ladder): the server's next price
  if (p.kind === 'slots' && v?.camp && v.camp.nextPrice === null) return K.h('span.shop-price', {}, 'ซื้อครบแล้ว');
  if (p.id === 'camp_collector' && v?.camp && v.camp.collectorPrice === null) return K.h('span.shop-price', {}, 'ซื้อแล้ว');
  const price = p.kind === 'slots' && v?.camp?.nextPrice ? v.camp.nextPrice : p.id === 'camp_collector' && v?.camp?.collectorPrice ? v.camp.collectorPrice : p.price;
  return K.h('span.shop-price' + (PRICES_FINAL ? '' : '.draft'), { title: PRICES_FINAL ? '' : 'ราคาชั่วคราว ยังไม่ใช่ราคาจริง' }, `฿${fmt(price)}`, PRICES_FINAL ? null : K.h('i', {}, ' (ราคาชั่วคราว)'));
};

function bundleEl(b: Bundle): HTMLElement {
  return K.h('div.shop-bundle', {}, ...Object.entries(b).filter(([, n]) => n).map(([k, n]) =>
    K.h('span.mk-res', { title: k }, K.amt(k as ResKey, fmt(n as number), 18))));
}

async function run(host: HubHost, fn: () => Promise<void>) {
  if (shop.busy) return;
  shop.busy = true;
  host.openModal(() => shopPanel(host));
  try { await fn(); } finally { shop.busy = false; }
  await load(host);
}

async function claim(host: HubHost) {
  await run(host, async () => {
    const r = await host.call<{ ok: boolean; msg?: string }>('shopClaim', {}, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' }));
    if (r) host.toast(r.msg ?? (r.ok ? 'รับของแล้ว' : 'รับไม่ได้'), !r.ok);
  });
}
/** an admin's test purchase: place the order (a command), then complete it with the admin-only test provider, then resync */
async function testBuy(host: HubHost, p: Product) {
  await run(host, async () => {
    const o = await host.call<{ ok: boolean; msg?: string; order?: OrderView }>('shopOrder', { product: p.id }, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' }));
    if (!o) return;
    if (!o.ok || !o.order) { host.toast(o.msg ?? 'สั่งซื้อไม่ได้', true); return; }
    const c = await adminTestComplete(o.order.id);
    if (!c.ok) { host.toast(c.body?.message ?? 'ทดสอบซื้อไม่สำเร็จ', true); return; }
    await getAuthority()?.resync(); // the server put the goods in the profile outside any command of this page
    host.toast(`ทดสอบซื้อ "${p.th}" สำเร็จ (ไม่มีการตัดเงินจริง)`);
  });
}

function buyButton(host: HubHost, v: ShopView, p: Product): HTMLElement {
  if (!v.admin) return K.h('button.shop-buy', { disabled: true, title: 'ยังซื้อไม่ได้ในตอนนี้' }, 'เร็ว ๆ นี้');
  const why = !v.linked ? 'ต้องเข้าสู่ระบบด้วย Google ก่อน (แตะรูปโปรไฟล์บนแถบบน)'
    : p.limit === 'once' && v.used.includes(p.id) ? 'ซื้อได้ครั้งเดียวต่อบัญชี — มีแล้ว'
      : p.kind === 'slots' && v.camp?.nextPrice === null ? (v.camp.why ?? 'ซื้อเพิ่มไม่ได้')
      : p.limit === 'season' && v.seasonUsed.includes(p.id) ? 'ฤดูกาลนี้ซื้อไปแล้ว (1 ครั้งต่อฤดูกาล)'
        : p.kind === 'season' && v.season.daysLeft < v.season.buyMinDays ? `เหลือไม่ถึง ${v.season.buyMinDays} วัน — ซื้อไม่ได้ รอฤดูกาลหน้า`
      : p.kind === 'pass' && v.pass && !v.pass.canStack ? `สะสมได้สูงสุด ${p.maxDays} วัน` : '';
  return K.h('button.shop-buy.test', { disabled: shop.busy || !!why, title: why || 'ทดสอบซื้อ: ไม่มีการตัดเงินจริง ผู้ดูแลเท่านั้น', onclick: () => void testBuy(host, p) }, 'ทดสอบซื้อ');
}

function productCard(host: HubHost, v: ShopView, p: Product): HTMLElement {
  const isPass = p.kind === 'pass';
  const owned = p.limit === 'once' && v.used.includes(p.id);
  const pass = isPass ? v.pass : null;
  return K.h('div.shop-card' + (owned ? '.owned' : ''), {},
    K.h('div.shop-head', {}, K.h('h3', {}, p.th), priceTag(p, v)),
    K.h('div.shop-desc', {}, p.desc),
    Object.keys(p.grant).length || p.rarityStones || p.campSlots ? K.h('div.shop-sub', {}, 'ได้ทันทีที่ซื้อ') : null,
    p.campSlots ? K.h('div.shop-bundle', {}, K.h('span.mk-res', { title: 'ช่องค่ายอัศวินถาวร' }, `ช่องค่ายอัศวิน +${p.campSlots}`)) : null,
    p.campFull ? K.h('div.shop-sub', {}, 'ได้ทันทีที่ซื้อ: ค่ายอัศวิน 180 ช่องถาวร') : null,
    p.id === 'camp_collector' && v.camp && v.camp.collectorPrice !== null && v.camp.collectorPrice < p.price ? K.h('div.shop-state', {}, `ส่วนลดจากช่องค่าย +5 ที่เคยซื้อ: ราคาของบัญชีนี้ ฿${fmt(v.camp.collectorPrice)} (ราคาเต็ม ฿${fmt(p.price)})`) : null,
    p.kind === 'slots' && v.camp ? K.h('div.shop-state', {}, `ช่องค่ายที่ซื้อ/ได้รับแล้ว ${v.camp.extra}/${v.camp.max} (ซื้อไปแล้ว ${v.camp.bought} ครั้ง)`) : null,
    Object.keys(p.grant).length ? bundleEl(p.grant) : null,
    p.rarityStones ? K.h('div.shop-bundle', {}, ...Object.keys(p.rarityStones).map(r => K.h('span.mk-res', { title: rarityStoneName(Number(r)) }, `หินระดับ${RARITY_TH[Number(r)]} ×${p.rarityStones![Number(r)]}`))) : null,
    p.kind === 'season' ? K.h('div.shop-foot', {}, K.h('button', { onclick: () => void openPassFromShop(host) }, 'ดูบัตรศึก (รางวัลทั้ง 28 ด่าน)')) : null,
    p.daily ? K.h('div.shop-sub', {}, `ของประจำวัน (รับได้วันละครั้ง ต่อเนื่อง ${p.days} วัน)`) : null,
    p.daily ? bundleEl(p.daily) : null,
    pass?.active ? K.h('div.shop-state', {}, `บัตรใช้งานอยู่ — เหลือ ${pass.daysLeft} วัน (หมด ${dateTh(pass.endAt)}, อีก ${leftTh(pass.endAt - v.now)})`) : null,
    pass?.active ? K.h('div.shop-claim', {},
      K.h('button.primary', { disabled: shop.busy || !pass.claimable, onclick: () => void claim(host) }, pass.claimable ? 'รับของประจำวัน' : 'วันนี้รับแล้ว'),
      pass.claimable ? null : K.h('span.dim', {}, 'รับใหม่ได้ตั้งแต่ 06:00')) : null,
    owned ? K.h('div.shop-state', {}, 'คุณมีแพ็กนี้แล้ว (ซื้อได้ครั้งเดียวต่อบัญชี)') : null,
    p.limit === 'season' && v.seasonUsed.includes(p.id) ? K.h('div.shop-state', {}, `ซื้อแล้วในฤดูกาลนี้ (เหลือ ${v.season.daysLeft} วัน) — ซื้อใหม่ได้ฤดูกาลหน้า`) : null,
    K.h('div.shop-foot', {}, buyButton(host, v, p)));
}

function ordersEl(v: ShopView): HTMLElement {
  if (!v.orders.length) return K.h('div.dim', {}, 'ยังไม่มีประวัติการสั่งซื้อ');
  const name = (id: string) => PRODUCTS.find(p => p.id === id)?.th ?? id;
  return K.h('div.shop-orders', {}, ...v.orders.map(o => K.h('div.shop-order', {},
    K.h('b', {}, `#${o.id} ${name(o.product)}`), K.h('span', {}, `฿${fmt(o.price)}`),
    K.h('span.tag' + (o.status === 'granted' ? '.g' : o.status === 'failed' ? '.r' : ''), {}, STATUS_TH[o.status]),
    o.test ? K.h('span.tag.y', { title: 'ผู้ดูแลทดสอบ ไม่มีการตัดเงินจริง' }, 'ทดสอบ') : null,
    K.h('span.dim', {}, timeTh(o.createdAt)))));
}

function shopPanel(host: HubHost): HTMLElement {
  if (!ready(host)) {
    return K.h('div.shop', {}, K.h('h2', {}, 'ร้านค้า'),
      K.h('div.panel.mk-off', {},
        K.h('h3', {}, 'ร้านค้าใช้ได้เมื่อเล่นออนไลน์เท่านั้น'),
        K.h('div', {}, 'การซื้อและบัตรรายเดือนผูกกับบัญชีบนเซิร์ฟเวอร์ ตอนนี้คุณเล่นแบบออฟไลน์หรือแบบสำรองเซฟขึ้นเซิร์ฟเวอร์ จึงเปิดร้านค้าไม่ได้'),
        K.h('div.dim', {}, 'แตะรูปโปรไฟล์บนแถบบน แล้วเลือก "ย้ายเซฟนี้ขึ้นออนไลน์"')));
  }
  const v = shop.view;
  return K.h('div.shop', {},
    K.h('h2', {}, 'ร้านค้า'),
    PRICES_FINAL ? null : K.h('div.shop-draft', {}, 'ราคาและของในร้านเป็นตัวเลขชั่วคราว ยังไม่ใช่ราคาจริง'),
    K.h('div.dim', {}, 'ร้านนี้ขายของอำนวยความสะดวก (Gold วัสดุตีบวก ของใช้สิ้นเปลือง) บัตรศึก พรีเมียม แพ็กหินระดับ และช่องค่ายอัศวิน — ไม่ขายหินวิญญาณ ไม่ขายอัศวิน ไม่ขายอุปกรณ์สำเร็จรูป และไม่เปลี่ยนโอกาสอัญเชิญหรือรอบการันตี (หินระดับ 1 ก้อน = อัญเชิญ 1 ครั้งที่ระดับนั้นแน่นอน) • ของที่ซื้อเป็นของผูกบัญชี ใช้ได้ตามปกติแต่ลงขายในตลาดไม่ได้'),
    shop.err ? K.h('div.red', {}, shop.err) : null,
    !v ? K.h('div.dim', {}, shop.err ? '' : 'กำลังโหลด…') : K.h('div', {},
      v.open || v.admin ? null : K.h('div.shop-soon', {}, 'ยังไม่เปิดให้ซื้อ — เร็ว ๆ นี้ (ตอนนี้ดูรายการได้อย่างเดียว)'),
      !v.linked ? K.h('div.shop-warn', {}, 'การซื้อต้องเข้าสู่ระบบด้วย Google ก่อน เพราะบัญชีผู้เยี่ยมชมผูกกับเบราว์เซอร์เครื่องเดียวและอาจหายได้ — กดป้ายบัญชีผู้เล่นมุมบนเพื่อผูก Google') : null,
      v.admin ? K.h('div.shop-warn.test', {}, 'โหมดผู้ดูแล: "ทดสอบซื้อ" ให้ของจริงเข้าบัญชีนี้โดยไม่ตัดเงิน และบันทึกไว้ในประวัติ') : null,
      K.h('div.shop-grid', {}, ...PRODUCTS.map(p => productCard(host, v, p))),
      K.h('h3', {}, 'ประวัติการสั่งซื้อ'), ordersEl(v)),
    K.h('div.shop-legal.dim', {},
      K.h('a', { href: TERMS_URL, target: '_blank', rel: 'noopener' }, 'เงื่อนไขการขาย (ฉบับร่าง)'), ' • ',
      K.h('a', { href: REFUND_URL, target: '_blank', rel: 'noopener' }, 'นโยบายการคืนเงิน (ฉบับร่าง)')));
}
