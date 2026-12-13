/**
 * Online status chip for the top bar ("ออนไลน์ • บันทึกแล้ว" / "ออฟไลน์") and the
 * "ย้ายเครื่อง" (move to another device) dialog. Renders nothing when the online layer is off.
 */
import './net.css';
import { getAuthority, getCloud, goOnlineFrom, offlineFallback } from './index';
import type { NetStatus } from './cloud';
import { ApiError } from './cloud';
import type { AuthStatus } from './authority';
import { accountSection, googleLinked, onlineCount, supportUnread } from './account';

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
  synced: 'เซฟในเครื่อง • สำรองแล้ว',
  pending: 'เซฟในเครื่อง • รอสำรอง',
  saving: 'เซฟในเครื่อง • กำลังสำรอง…',
  offline: 'เซฟในเครื่อง • ออฟไลน์',
  error: 'เซฟในเครื่อง • สำรองไม่สำเร็จ',
};

let chip: HTMLElement | undefined;
/** a dot on the chip when the team has answered (asked once per page load) */
const flagUnread = (c: HTMLElement) => { void supportUnread().then(n => { if (n > 0) c.dataset.mail = '1'; }); };

/** online mode (server-owned profile) */
export const AUTH_TH: Record<AuthStatus, string> = {
  online: 'ออนไลน์ • เซิร์ฟเวอร์',
  busy: 'ออนไลน์ • กำลังส่งคำสั่ง…',
  offline: 'ออฟไลน์ • ทำรายการไม่ได้',
  error: 'ออนไลน์ • มีปัญหา (แตะเพื่อซิงก์)',
};
const AUTH_DOT: Record<AuthStatus, NetStatus> = { online: 'synced', busy: 'saving', offline: 'offline', error: 'error' };

let acct: HTMLElement | undefined;
/** "เข้าสู่ระบบ" / "บัญชี" button for the top bar: opens the account dialog (Google sign-in, transfer code, messages
 *  to the team); null without a server */
export function accountButton(host: ModalHost): HTMLElement | null {
  if (!getAuthority() && !getCloud()) return null;
  if (!acct) {
    const label = el('span', {}, 'บัญชี');
    acct = el('button.net-acct', { title: 'บัญชี: เข้าสู่ระบบด้วย Google • ย้ายเครื่อง • ติดต่อทีมงาน', onclick: () => (getAuthority() ? openOnline(host) : openTransfer(host)) }, '👤 ', label);
    void googleLinked().then(l => { if (l === false) label.textContent = 'เข้าสู่ระบบ'; });
  }
  return acct;
}

let crowd: HTMLElement | undefined;
/** "players online" chip for the top bar (one element, asked once a minute while the page is visible); null without a server */
export function onlineBadge(): HTMLElement | null {
  if (!getAuthority() && !getCloud()) return null;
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

/** the status chip (one element, moved into each re-rendered top bar); null when offline-only build */
export function netBadge(host: ModalHost): HTMLElement | null {
  const a = getAuthority();
  if (a) {
    if (!chip) {
      const label = el('span');
      chip = el('button.net-chip', { title: 'โปรไฟล์ออนไลน์ (เซิร์ฟเวอร์เป็นผู้เก็บข้อมูล)', onclick: () => openOnline(host) }, el('i'), label);
      const paint = (s: AuthStatus) => { chip!.dataset.s = AUTH_DOT[s]; label.textContent = AUTH_TH[s]; };
      paint(a.status);
      a.onStatus(paint);
      flagUnread(chip);
    }
    return chip;
  }
  if (offlineFallback) {
    chip ??= el('button.net-chip', { title: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ตอนเปิดเกม', onclick: () => host.confirm('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตอนนี้กำลังเล่นเซฟในเครื่อง ซึ่งแยกจากโปรไฟล์ออนไลน์และจะไม่ถูกส่งขึ้นเซิร์ฟเวอร์ — โหลดหน้าใหม่เพื่อลองเชื่อมต่ออีกครั้ง?', () => location.reload()) },
      el('i'), el('span', {}, 'ออฟไลน์ • เซฟในเครื่อง (แยกจากออนไลน์)'));
    chip.dataset.s = 'offline';
    return chip;
  }
  const c = getCloud();
  if (!c) return null;
  if (!chip) {
    const dot = el('i');
    const label = el('span');
    chip = el('button.net-chip', { title: 'เล่นด้วยเซฟในเครื่อง (สำรองขึ้นเซิร์ฟเวอร์) • แตะเพื่อย้ายขึ้นเล่นออนไลน์หรือย้ายเครื่อง', onclick: () => openTransfer(host) }, dot, label);
    const paint = (s: NetStatus) => { chip!.dataset.s = s; label.textContent = STATUS_TH[s]; };
    paint(c.status);
    c.onStatus(paint);
    flagUnread(chip);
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
    accountSection(host, rerender),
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
    el('div.net-sec', {},
      el('h3', {}, '3) โหมดออนไลน์ (เซิร์ฟเวอร์เก็บข้อมูล)'),
      el('p.dim', {}, 'ย้ายเซฟนี้ขึ้นเซิร์ฟเวอร์ได้ครั้งเดียว จากนั้นการอัญเชิญ ตีบวก การต่อสู้ และรางวัล จะคำนวณบนเซิร์ฟเวอร์ทั้งหมด '
        + 'เซฟในเครื่องนี้ยังอยู่เป็นโปรไฟล์ออฟไลน์แยกต่างหาก และจะไม่ถูกส่งขึ้นบัญชีออนไลน์อีก'),
      el('div.row', {},
        el('button.primary', { disabled: busy, onclick: () => host.confirm('ย้ายเซฟนี้ขึ้นโหมดออนไลน์? (ทำได้ครั้งเดียวต่อเซฟ)', () => goOnline('import')) }, 'ย้ายเซฟนี้ขึ้นออนไลน์'),
        el('button', { disabled: busy, onclick: () => host.confirm('เริ่มโปรไฟล์ออนไลน์ใหม่ตั้งแต่ต้น? (เซฟในเครื่องไม่เปลี่ยน)', () => goOnline('new')) }, 'เริ่มใหม่บนออนไลน์'))),
    backupsView(host),
  );
  const goOnline = (kind: 'import' | 'new') => {
    busy = true; msg = ''; rerender();
    void goOnlineFrom(kind).then(err => { if (err) { busy = false; msg = err; rerender(); } }); // success reloads the page
  };
  host.openModal(build);
}

/** online mode: status, resync, and a code to move the account to another device */
export function openOnline(host: ModalHost) {
  const a = getAuthority();
  if (!a) return;
  let code: { code: string; expiresAt: number } | undefined;
  let msg = '';
  const rerender = () => host.openModal(build);
  const build = () => el('div.net-dlg', {},
    el('h2', {}, 'โปรไฟล์ออนไลน์'),
    el('p.dim', {}, `สถานะ: ${AUTH_TH[a.status]} • ข้อมูลรุ่นที่ ${a.rev}`),
    el('p.dim', {}, 'ทุกการเปลี่ยนแปลงคำนวณบนเซิร์ฟเวอร์ ถ้าไม่มีอินเทอร์เน็ต ทำรายการไม่ได้ (เปิดเกมตอนออฟไลน์จะได้เล่นเซฟในเครื่อง ซึ่งแยกกัน)'),
    el('div.row', {}, el('button', { onclick: () => { void a.resync().then(ok => { msg = ok ? 'ซิงก์ข้อมูลจากเซิร์ฟเวอร์แล้ว' : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'; rerender(); }); } }, 'ซิงก์ใหม่')),
    accountSection(host, rerender, { redeem: true }),
    el('div.net-sec', {},
      el('h3', {}, 'ย้ายเครื่อง: สร้างรหัส'),
      el('p.dim', {}, 'ใส่รหัสนี้ในเครื่องใหม่ (เมนูออนไลน์ → ย้ายมาเครื่องนี้) ใช้ได้ครั้งเดียวภายใน 24 ชั่วโมง อย่าบอกใคร'),
      code ? el('b.net-big', {}, code.code) : el('button.primary', {
        onclick: () => { void a.call<{ code: string; expiresAt: number }>('POST', '/auth/transfer').then(c => { code = c; rerender(); }, () => { msg = 'สร้างรหัสไม่สำเร็จ'; rerender(); }); },
      }, 'สร้างรหัส')),
    msg ? el('p.dim', {}, msg) : null,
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
