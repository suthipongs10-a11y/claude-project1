/**
 * กล่องจดหมาย + ตลาดกลาง (docs/MARKET_TH.md; server/src/mail.ts, market.ts). Two top-bar buttons, like the tower board:
 * the tab rail is full. Both open a full panel. Online-authority profiles only: a guest playing offline or in the
 * cloud-save mode sees a short explanation instead.
 *
 * Reads are GETs (net/market.ts); every change is a command through host.call, so the server applies it to its own
 * copy of the profile and the screen is patched from its answer.
 */
import './market.css';
import type { Item } from '../core/items';
import { stoneName } from '../game/stones';
import { rarityStoneArt, rarityStoneName, RSTONE_COL } from '../game/rarityStones';
import { econOnline, fetchMail, fetchMailCount, type Assets, type MailView } from '../net/market';
import { rarityStoneImg, stoneImg } from './forgeArt';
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
