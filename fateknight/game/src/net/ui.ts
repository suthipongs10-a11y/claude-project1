/**
 * The "players online" chip for the top bar and the account half of the profile window (link status, Google sign-in,
 * the code to move to another device). Renders nothing when the online layer is off.
 */
import './net.css';
import { getAuthority } from './index';
import type { AuthStatus } from './authority';
import { accountSection, onlineCount } from './account';
import { COMMUNITY, FB_ICON } from '../community';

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

/** status of the link for the one top-bar button that opens the profile + account window (ui/profileUi.ts) */
export const authDot = (s: AuthStatus): string => AUTH_DOT[s];

const dlg: { code?: { code: string; expiresAt: number }; msg: string } = { msg: '' };
/** a fresh visit to the window: no old transfer code or message on show */
export function resetAccountPanel() { dlg.code = undefined; dlg.msg = ''; }

/**
 * The account half of the profile window: link status and resync, Google sign-in, the code to move to another device,
 * messages to the team. `rerender` redraws the window that holds it. Null in a build without a server.
 */
export function accountPanel(host: ModalHost, rerender: () => void): HTMLElement | null {
  const a = getAuthority();
  if (!a) return null;
  return el('div.net-dlg', {},
    accountSection(host, rerender, { redeem: true }),
    COMMUNITY.facebook ? el('div.net-sec', {},
      el('h3', {}, 'ชุมชนผู้เล่น'),
      el('a.net-fb', { href: COMMUNITY.facebook, target: '_blank', rel: 'noopener noreferrer' },
        el('span', { innerHTML: FB_ICON }), el('span', {}, el('b', {}, 'Facebook Group'), el('span', {}, 'พูดคุยเกมนี้')))) : null,
    el('div.net-sec', {},
      el('h3', {}, 'ย้ายเครื่อง: สร้างรหัส'),
      el('p.dim', {}, 'ใส่รหัสนี้ในเครื่องใหม่ (แตะรูปโปรไฟล์บนแถบบน → ใส่รหัสย้ายเครื่อง) ใช้ได้ครั้งเดียวภายใน 24 ชั่วโมง อย่าบอกใคร'),
      dlg.code ? el('b.net-big', {}, dlg.code.code) : el('button.primary', {
        onclick: () => { void a.call<{ code: string; expiresAt: number }>('POST', '/auth/transfer').then(c => { dlg.code = c; rerender(); }, () => { dlg.msg = 'สร้างรหัสไม่สำเร็จ'; rerender(); }); },
      }, 'สร้างรหัส')),
    el('div.net-sec', {},
      el('h3', {}, 'การเชื่อมต่อ'),
      el('p.dim', {}, `สถานะ: ${AUTH_TH[a.status].replace('บัญชีผู้เล่น • ', '')} • ข้อมูลรุ่นที่ ${a.rev}`),
      el('p.dim', {}, 'ทุกการเปลี่ยนแปลงคำนวณบนเซิร์ฟเวอร์ ถ้าขาดการเชื่อมต่อ ทำรายการไม่ได้ และเกมจะเชื่อมต่อใหม่ให้เอง'),
      el('div.row', {}, el('button', { onclick: () => { void a.resync().then(ok => { dlg.msg = ok ? 'ซิงก์ข้อมูลจากเซิร์ฟเวอร์แล้ว' : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'; rerender(); }); } }, 'ซิงก์ใหม่')),
      dlg.msg ? el('p.dim', {}, dlg.msg) : null),
  );
}
