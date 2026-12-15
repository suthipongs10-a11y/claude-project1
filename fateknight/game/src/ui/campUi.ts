/**
 * ช่องค่ายอัศวิน on the screens: the "ช่องค่าย X/Y (ฟรี A + ซื้อเพิ่ม B + บัตรรายเดือน C)" line, the camp-slot price in the
 * barracks tab, and the "ปลดประจำการ" window the summon tab opens when the camp is full (game/camp.ts has the rules).
 *
 * Nothing here writes the profile: drawing only reads it, and the one change (retiring) is the existing `retireMany`
 * command handed to host.exec (online the server runs it; a screen never writes the profile itself).
 */
import './campSlots.css';
import { RARITY_TH } from '../core/knight';
import { CAMP, PRICES_FINAL } from '../core/shop';
import { campSplit, retireMany, retireReward, type KnightRec, type Profile } from '../game/profile';
import { fetchShop, shopOnline, type ShopView } from '../net/shop';
import { K, type HubHost } from './hubKit';
import { openShop } from './shopUi';

/** the camp numbers in one Thai line: "ช่องค่าย 31/52 (ฟรี 40 + ซื้อเพิ่ม 10 + บัตรรายเดือน 2)" */
export function campLine(p: Profile, now: number): string {
  const s = campSplit(p, now);
  if (s.full) return `ช่องค่าย ${p.roster.length}/${s.total} (ค่ายนักสะสม)`;
  return `ช่องค่าย ${p.roster.length}/${s.total} (ฟรี ${s.free} + ซื้อเพิ่ม ${s.bought} + บัตรรายเดือน ${s.pass})`;
}

// ------------------------------------------------------------------ the next camp-slot price (a GET, cached for the barracks tab)
let offer: ShopView | undefined;
let offerAt = 0, loading = false;
/** read the shop's view at most once in a while and redraw when it arrives (drawing itself stays read-only) */
function ensureOffer(host: HubHost) {
  if (loading || !shopOnline() || (offer && Date.now() - offerAt < 30_000)) return;
  loading = true;
  void fetchShop().then(r => {
    loading = false;
    if (r.ok && r.body) { offer = r.body; offerAt = Date.now(); if (host.tab === 'barracks' && !document.querySelector('.modal')) host.render(); }
  });
}
/** the price box of the barracks tab: next price, the slots held, and the same buy-button rule as the shop */
export function campBuyBox(host: HubHost): HTMLElement | null {
  if (!host.online || !shopOnline()) return null;
  ensureOffer(host);
  const v = offer;
  if (!v?.camp) return K.h('div.camp-buy.dim', {}, 'ช่องค่ายซื้อเพิ่ม: กำลังโหลดราคา…');
  const c = v.camp;
  if (c.full) return K.h('div.camp-buy', {}, K.h('span', {}, `ค่ายนักสะสม: ค่ายอัศวิน ${c.fullCap} ช่อง (สูงสุดแล้ว)`));
  const draft = (n: number) => K.h('span.shop-price' + (PRICES_FINAL ? '' : '.draft'), { title: PRICES_FINAL ? '' : 'ราคาชั่วคราว ยังไม่ใช่ราคาจริง' }, `฿${n}`, PRICES_FINAL ? null : K.h('i', {}, ' (ราคาชั่วคราว)'));
  // the shop's own rule: a player's buy button is closed ("เร็ว ๆ นี้"); an admin goes to the shop's "ทดสอบซื้อ"
  const btn = () => v.admin ? K.h('button', { onclick: () => { offerAt = 0; void openShop(host); } }, 'ไปที่ร้านค้า (ทดสอบซื้อ)')
    : K.h('button', { disabled: true, title: 'ยังซื้อไม่ได้ในตอนนี้' }, 'เร็ว ๆ นี้');
  return K.h('div', {},
    c.nextPrice === null ? K.h('div.camp-buy', {}, K.h('span', {}, `ช่องค่ายที่ซื้อ/ได้รับ ${c.extra}/${c.max}`), K.h('span.dim', {}, c.why ?? 'ซื้อเพิ่มไม่ได้')) : K.h('div.camp-buy', {},
      K.h('span', {}, `ซื้อช่องค่ายถาวร +${CAMP.step} (ซื้อ/ได้รับแล้ว ${c.extra}/${c.max})`), draft(c.nextPrice), btn()),
    c.collectorPrice !== null ? K.h('div.camp-buy', {},
      K.h('span', {}, `ค่ายนักสะสม: ขยายเป็น ${c.fullCap} ช่องทันที (ซื้อครั้งเดียว${c.collectorPrice < CAMP.collectorPrice ? ' • หักส่วนลดจากช่อง +5 ที่ซื้อแล้ว' : ''})`), draft(c.collectorPrice), btn()) : null);
}

// ------------------------------------------------------------------ the retire window
const sel = new Set<string>();
let armed = false;
/** knights that may be retired from here: not locked and not in the formation */
export const retirable = (p: Profile): KnightRec[] =>
  p.roster.filter(k => !k.locked && !p.formation.includes(k.uuid)).sort((a, b) => a.rarity - b.rarity || a.level - b.level);

/** open the window over the summon tab (no tab change) */
export function openRetireWindow(host: HubHost) {
  sel.clear(); armed = false;
  host.openModal(() => retirePanel(host));
}

function retirePanel(host: HubHost): HTMLElement {
  const p = host.p, now = Date.now();
  const list = retirable(p);
  for (const u of [...sel]) if (!list.some(k => k.uuid === u)) sel.delete(u);
  const chosen = list.filter(k => sel.has(k.uuid));
  const gold = chosen.reduce((a, k) => a + retireReward(k).gold, 0), shards = chosen.reduce((a, k) => a + retireReward(k).shards, 0);
  const cap = campSplit(p, now).total, free = cap - p.roster.length, freeAfter = free + chosen.length;
  const high = chosen.filter(k => k.rarity >= 3).length;
  const rerender = () => host.render();
  const pickRarity = (r: number) => {
    const of = list.filter(k => k.rarity === r);
    if (of.length && of.every(k => sel.has(k.uuid))) for (const k of of) sel.delete(k.uuid); else for (const k of of) sel.add(k.uuid);
    armed = false; rerender();
  };
  const lowRars = [0, 1, 2].filter(r => list.some(k => k.rarity === r));
  const go = () => {
    const uuids = chosen.map(k => k.uuid);
    host.exec('retireMany', { uuids }, () => retireMany(p, uuids), r => { if (r.ok) { sel.clear(); armed = false; } host.act(r); });
  };
  return K.h('div.rt', {},
    K.h('h2', {}, 'ปลดประจำการอัศวิน'),
    K.h('div.rt-need', {}, `ช่องค่าย ${p.roster.length}/${cap} • ว่าง ${free} ช่อง`,
      free < 10 ? ` • ต้องมีที่ว่าง 10 ช่องถึงอัญเชิญ x10 ได้ (ปลดอีก ${10 - free} คน)` : ' • อัญเชิญ x10 ได้แล้ว'),
    K.h('div.dim', {}, 'แสดงเฉพาะอัศวินที่ไม่ได้ล็อกและไม่ได้อยู่ในทีม (ตัวที่ล็อกหรืออยู่ในทีมเลือกไม่ได้) • ปลดแล้วได้ Gold และหินวิญญาณคืนเล็กน้อย • ย้อนกลับไม่ได้'),
    list.length ? K.h('div.rt-chips', {},
      ...(lowRars.includes(0) ? [K.h('button.fchip', { onclick: () => pickRarity(0) }, 'เลือกระดับธรรมดาทั้งหมด')] : []),
      ...lowRars.filter(r => r !== 0).map(r => K.h('button.fchip', { onclick: () => pickRarity(r) }, `เลือกระดับ${RARITY_TH[r]}ทั้งหมด`)),
      K.h('button.fchip', { disabled: !sel.size, onclick: () => { sel.clear(); armed = false; rerender(); } }, 'ล้างที่เลือก'))
      : null,
    list.length ? K.h('div.rt-list', {}, ...list.map(k => {
      const rw = retireReward(k), on = sel.has(k.uuid);
      return K.h('label.rt-row' + (on ? '.on' : ''), {},
        K.h('input', { type: 'checkbox', checked: on, onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) sel.add(k.uuid); else sel.delete(k.uuid); armed = false; rerender(); } }),
        K.h('span.rt-name', {}, `${k.name} • Lv.${k.level} • `, K.h(`span.rar.r${k.rarity}`, {}, RARITY_TH[k.rarity])),
        K.h('span.rt-rw', {}, K.amt('gold', rw.gold, 14), K.amt('shards', rw.shards, 14)));
    })) : K.h('div.dim.empty-note', {}, 'ไม่มีอัศวินที่ปลดประจำการได้ (ทุกตัวถูกล็อกหรืออยู่ในทีม)'),
    K.h('div.rt-sum', {}, K.h('b', {}, `เลือกแล้ว ${chosen.length} คน`),
      chosen.length ? K.h('span', {}, 'จะได้ ', K.amt('gold', gold, 16), ' ', K.amt('shards', shards, 16)) : K.h('span.dim', {}, 'ยังไม่ได้เลือก'),
      chosen.length ? K.h('span.dim', {}, `ว่างหลังปลด ${freeAfter} ช่อง`) : null),
    high ? K.h('div.rt-warn', {}, `⚠ มีอัศวินระดับ${RARITY_TH[3]}ขึ้นไป ${high} คน`) : null,
    K.h('div.rt-btns', {},
      ...(armed
        ? [K.h('span.rt-warn', {}, `ยืนยันปลดประจำการ ${chosen.length} คน? ย้อนกลับไม่ได้`), K.h('button.danger', { onclick: go }, 'ยืนยัน'), K.h('button', { onclick: () => { armed = false; rerender(); } }, 'กลับ')]
        : [K.h('button.danger', { disabled: !chosen.length || !!p.run, title: p.run ? 'ปลดประจำการระหว่างปีนหอคอยไม่ได้' : '', onclick: () => { armed = true; rerender(); } }, `ปลดประจำการ ${chosen.length} คน`),
          K.h('button', { onclick: () => host.closeModal() }, 'ปิด')])));
}
