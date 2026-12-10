/**
 * Online status chip for the top bar ("ออนไลน์ • บันทึกแล้ว" / "ออฟไลน์") and the
 * "ย้ายเครื่อง" (move to another device) dialog. Renders nothing when the online layer is off.
 */
import './net.css';
import { getCloud } from './index';
import type { NetStatus } from './cloud';
import { ApiError } from './cloud';

export interface ModalHost {
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  toast(msg: string, bad?: boolean): void;
  confirm(text: string, yes: () => void): void;
}

type Kid = Node | string | null | undefined | false;
function el(tag: string, attrs: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElement {
  const [t, ...cls] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else (e as unknown as Record<string, unknown>)[k] = v;
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}

export const STATUS_TH: Record<NetStatus, string> = {
  connecting: 'กำลังเชื่อมต่อ…',
  synced: 'ออนไลน์ • บันทึกแล้ว',
  pending: 'ออนไลน์ • รอบันทึก',
  saving: 'ออนไลน์ • กำลังบันทึก…',
  offline: 'ออฟไลน์',
  error: 'ออนไลน์ • บันทึกไม่สำเร็จ',
};

let chip: HTMLElement | undefined;

/** the status chip (one element, moved into each re-rendered top bar); null when offline-only build */
export function netBadge(host: ModalHost): HTMLElement | null {
  const c = getCloud();
  if (!c) return null;
  if (!chip) {
    const dot = el('i');
    const label = el('span');
    chip = el('button.net-chip', { title: 'บันทึกออนไลน์ • แตะเพื่อย้ายเครื่อง', onclick: () => openTransfer(host) }, dot, label);
    const paint = (s: NetStatus) => { chip!.dataset.s = s; label.textContent = STATUS_TH[s]; };
    paint(c.status);
    c.onStatus(paint);
  }
  return chip;
}

const fmtTime = (t: number) => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const REASON_TH: Record<string, string> = {
  'replaced-by-server': 'เซฟเครื่องนี้ก่อนถูกแทนด้วยเซฟออนไลน์',
  'server-copy-replaced': 'เซฟออนไลน์เดิมที่ถูกแทนด้วยเซฟเครื่องนี้',
  'before-transfer': 'เซฟเครื่องนี้ก่อนย้ายบัญชีเข้ามา',
  'before-restore': 'เซฟก่อนกู้คืนครั้งล่าสุด',
};

export function openTransfer(host: ModalHost) {
  const c = getCloud();
  if (!c) return;
  let code: { code: string; expiresAt: number } | undefined;
  let busy = false;
  let msg = '';
  const input = el('input.net-code', { placeholder: 'XXXX-XXXX-XXXX', maxLength: 20, autocomplete: 'off', spellcheck: false }) as HTMLInputElement;
  const rerender = () => host.openModal(build);
  const fail = (e: unknown) => {
    busy = false;
    msg = e instanceof ApiError ? (e.status === 429 ? 'ลองบ่อยเกินไป รอสักครู่แล้วลองใหม่' : e.status === 400 ? 'รหัสไม่ถูกต้องหรือหมดอายุแล้ว' : 'เซิร์ฟเวอร์ตอบกลับผิดพลาด')
      : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ (ออฟไลน์?)';
    rerender();
  };
  const make = async () => {
    busy = true; msg = ''; rerender();
    try { code = await c.makeTransferCode(); busy = false; rerender(); } catch (e) { fail(e); }
  };
  const redeem = () => {
    const v = input.value.trim();
    if (!v) return;
    busy = true; msg = ''; rerender();
    c.redeemTransferCode(v).catch(fail); // success reloads the page
  };
  const build = () => el('div.net-dlg', {},
    el('h2', {}, 'ย้ายเครื่อง'),
    el('p.dim', {}, `สถานะ: ${STATUS_TH[c.status]}${c.rev ? ` • เซฟออนไลน์ครั้งที่ ${c.rev}` : ''}`),
    el('div.net-sec', {},
      el('h3', {}, '1) เครื่องเก่า: สร้างรหัสย้ายเครื่อง'),
      el('p.dim', {}, 'รหัสใช้ได้ครั้งเดียว ภายใน 24 ชั่วโมง อย่าบอกรหัสนี้กับใคร — ใครมีรหัสก็เข้าบัญชีนี้ได้'),
      code ? el('div.net-show', {},
        el('b.net-big', {}, code.code),
        el('button', { onclick: () => { void navigator.clipboard?.writeText(code!.code).then(() => host.toast('คัดลอกรหัสแล้ว')); } }, 'คัดลอก'),
        el('div.dim', {}, `หมดอายุ ${fmtTime(code.expiresAt)}`))
        : el('button.primary', { disabled: busy, onclick: make }, 'สร้างรหัส')),
    el('div.net-sec', {},
      el('h3', {}, '2) เครื่องใหม่: ใส่รหัสจากเครื่องเก่า'),
      el('p.dim', {}, 'ความคืบหน้าบนเครื่องนี้จะถูกแทนด้วยเซฟของบัญชีที่ย้ายมา (เซฟเดิมของเครื่องนี้ถูกเก็บสำรองไว้ กู้คืนได้ด้านล่าง)'),
      el('div.row', {}, input, el('button.primary', { disabled: busy, onclick: redeem }, 'ย้ายมาเครื่องนี้'))),
    msg ? el('p.red', {}, msg) : null,
    backupsView(host),
  );
  host.openModal(build);
}

function backupsView(host: ModalHost): HTMLElement | null {
  const c = getCloud()!;
  const list = c.backups();
  if (!list.length) return null;
  return el('div.net-sec', {},
    el('h3', {}, 'เซฟสำรองในเครื่องนี้'),
    ...list.map(b => el('div.net-bk', {},
      el('span', {}, `${fmtTime(b.at)} • ชั้นสูงสุด ${b.floor} • ${REASON_TH[b.reason] ?? b.reason}`),
      el('button', { onclick: () => host.confirm('กู้คืนเซฟสำรองนี้? เซฟปัจจุบันจะถูกเก็บสำรองไว้แทน แล้วเกมจะโหลดใหม่', () => c.restoreBackup(b)) }, 'กู้คืน'))));
}
