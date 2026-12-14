/**
 * Online status chip for the top bar ("ออนไลน์ • บันทึกแล้ว" / "ออฟไลน์") and the
 * "ย้ายเครื่อง" (move to another device) dialog. Renders nothing when the online layer is off.
 */
import './net.css';
import { getAuthority } from './index';
import type { AuthStatus } from './authority';
import { accountSection, onlineCount, supportUnread } from './account';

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

let chip: HTMLElement | undefined;
/** a dot on the chip when the team has answered (asked once per page load) */
const flagUnread = (c: HTMLElement) => { void supportUnread().then(n => { if (n > 0) c.dataset.mail = '1'; }); };

/** online mode (server-owned profile) */
export const AUTH_TH: Record<AuthStatus, string> = {
  online: 'บัญชีผู้เล่น • ออนไลน์',
  busy: 'บัญชีผู้เล่น • กำลังส่งคำสั่ง…',
  offline: 'ขาดการเชื่อมต่อ • ทำรายการไม่ได้',
  error: 'บัญชีผู้เล่น • มีปัญหา (แตะเพื่อซิงก์)',
};
const AUTH_DOT: Record<AuthStatus, string> = { online: 'synced', busy: 'saving', offline: 'offline', error: 'error' };

let crowd: HTMLElement | undefined;
/** "players online" chip for the top bar (one element, asked once a minute while the page is visible); null without a server */
export function onlineBadge(): HTMLElement | null {
  if (!getAuthority()) return null;
  if (!crowd) {
    const label = el('b', {}, '–');
    const c = crowd = el('span.net-crowd', { title: 'จำนวนผู้เล่นที่ออนไลน์อยู่ตอนนี้' }, el('i'), 'ออนไลน์ ', label);
    const ask = () => {
      if (document.visibilityState === 'hidden') return;
      void onlineCount().then(n => { label.textContent = n === undefined ? '–' : n.toLocaleString('en-US'); c.dataset.s = n === undefined ? 'off' : 'on'; });
    };
    ask();
    setInterval(ask, 60_000);
    document.addEventListener('visibilitychange', ask);
  }
  return crowd;
}

/** the status chip (one element, moved into each re-rendered top bar); null in a build without a server */
export function netBadge(host: ModalHost): HTMLElement | null {
  const a = getAuthority();
  if (a) {
    if (!chip) {
      const label = el('span');
      chip = el('button.net-chip', { title: 'บัญชีผู้เล่น: เข้าสู่ระบบด้วย Google • ย้ายเครื่อง • ติดต่อทีมงาน (เล่นออนไลน์ เซิร์ฟเวอร์เป็นผู้เก็บข้อมูล)', onclick: () => openOnline(host) }, el('i'), el('em', {}, '👤'), label);
      const paint = (s: AuthStatus) => { chip!.dataset.s = AUTH_DOT[s]; label.textContent = AUTH_TH[s]; };
      paint(a.status);
      a.onStatus(paint);
      flagUnread(chip);
    }
    return chip;
  }
  return null;
}

/** online mode: status, resync, and a code to move the account to another device */
export function openOnline(host: ModalHost) {
  const a = getAuthority();
  if (!a) return;
  let code: { code: string; expiresAt: number } | undefined;
  let msg = '';
  const rerender = () => host.openModal(build);
  const build = () => el('div.net-dlg', {},
    el('h2', {}, 'บัญชีผู้เล่น'),
    el('p.dim', {}, `สถานะ: ${AUTH_TH[a.status].replace("บัญชีผู้เล่น • ", "")} • ข้อมูลรุ่นที่ ${a.rev}`),
    el('p.dim', {}, 'ทุกการเปลี่ยนแปลงคำนวณบนเซิร์ฟเวอร์ ถ้าขาดการเชื่อมต่อ ทำรายการไม่ได้ และเกมจะเชื่อมต่อใหม่ให้เอง'),
    el('div.row', {}, el('button', { onclick: () => { void a.resync().then(ok => { msg = ok ? 'ซิงก์ข้อมูลจากเซิร์ฟเวอร์แล้ว' : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'; rerender(); }); } }, 'ซิงก์ใหม่')),
    accountSection(host, rerender, { redeem: true }),
    el('div.net-sec', {},
      el('h3', {}, 'ย้ายเครื่อง: สร้างรหัส'),
      el('p.dim', {}, 'ใส่รหัสนี้ในเครื่องใหม่ (ปุ่ม "บัญชีผู้เล่น" → ใส่รหัสย้ายเครื่อง) ใช้ได้ครั้งเดียวภายใน 24 ชั่วโมง อย่าบอกใคร'),
      code ? el('b.net-big', {}, code.code) : el('button.primary', {
        onclick: () => { void a.call<{ code: string; expiresAt: number }>('POST', '/auth/transfer').then(c => { code = c; rerender(); }, () => { msg = 'สร้างรหัสไม่สำเร็จ'; rerender(); }); },
      }, 'สร้างรหัส')),
    msg ? el('p.dim', {}, msg) : null,
  );
  host.openModal(build);
}
