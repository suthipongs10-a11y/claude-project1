/**
 * The account part of the online dialog: who is playing (guest or Google), "Sign in with Google",
 * the move-device code box for a device that is already online, and "ติดต่อทีมงาน" (messages to the team).
 */
import { apiRoot, getCloud } from './index';
import { ApiError, STATE_KEY } from './cloud';
import type { ModalHost } from './ui';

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

const token = (): string | undefined => {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || '{}').token; } catch { return undefined; }
};

/** a signed-in call to the account endpoints (works in both the cloud-save and the online mode) */
export async function apiCall<T>(method: string, path: string, body?: unknown): Promise<T> {
  const api = apiRoot();
  if (!api) throw new ApiError(0, undefined);
  const h: Record<string, string> = {};
  const tok = token();
  if (tok) h.authorization = `Bearer ${tok}`;
  if (body !== undefined) h['content-type'] = 'application/json';
  let r: Response;
  try {
    r = await fetch(api + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(15_000) });
  } catch { throw new ApiError(0, undefined); }
  const data = await r.json().catch(() => undefined);
  if (!r.ok) throw new ApiError(r.status, data);
  return data as T;
}
const errText = (e: unknown, fallback: string) => {
  if (!(e instanceof ApiError)) return fallback;
  if (e.status === 0) return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ (ออฟไลน์?)';
  if (e.status === 429) return 'ทำรายการบ่อยเกินไป รอสักครู่แล้วลองใหม่';
  const m = (e.body as { message?: string } | undefined)?.message;
  return m && /[฀-๿]/.test(m) ? m : fallback;
};

/** this device now plays `s`'s account: keep what was here as a backup where there is one, then reload */
export async function adoptSession(s: { accountId: string; token: string }): Promise<void> {
  const c = getCloud();
  if (c) return c.takeSession(async () => s);
  // online mode: the next load asks the server which profile this account has
  localStorage.setItem(STATE_KEY, JSON.stringify({ token: s.token, accountId: s.accountId, rev: 0, dirty: false, takeover: true }));
  location.reload();
}

export interface Me { accountId: string; kind: string; providers: string[]; email: string | null; isAdmin: boolean; supportUnread: number }
interface GoogleId { initialize(o: Record<string, unknown>): void; renderButton(e: HTMLElement, o: Record<string, unknown>): void }
const gsi = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;
let gsiLoad: Promise<void> | undefined;
let gsiReady = false;
let onCredential: (credential: string) => void = () => {};
const loadGsi = () => gsiLoad ??= new Promise<void>((ok, bad) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true;
  s.onload = () => ok();
  s.onerror = () => { gsiLoad = undefined; bad(new Error('gsi')); };
  document.head.append(s);
});

let me: Me | undefined;
let googleId: string | null | undefined;
/** unread answers from the team, for the badge on the status chip (asked once per page load) */
export async function supportUnread(): Promise<number> {
  try { me = await apiCall<Me>('GET', '/me'); return me.supportUnread ?? 0; } catch { return 0; }
}

/** is this account signed in with Google? (undefined: could not ask) */
export async function googleLinked(): Promise<boolean | undefined> {
  try { me = await apiCall<Me>('GET', '/me'); return me.providers.includes('google'); } catch { return undefined; }
}

/** players online right now (the server counts accounts that pinged in the last minutes); undefined when unknown */
export async function onlineCount(): Promise<number | undefined> {
  try { const n = (await apiCall<{ online: number }>('GET', '/presence')).online; return typeof n === 'number' ? n : undefined; } catch { return undefined; }
}

/** the block shown inside the online dialogs; `rerender` redraws the dialog that holds it */
export function accountSection(host: ModalHost, rerender: () => void, opts: { redeem?: boolean } = {}): HTMLElement {
  const box = el('div.net-sec');
  let msg = '';
  let busy = false;
  const paint = () => {
    box.replaceChildren(el('h3', {}, 'บัญชี'));
    if (!me) { box.append(el('p.dim', {}, 'กำลังโหลดข้อมูลบัญชี…')); return; }
    const linked = me.providers.includes('google');
    box.append(el('p.dim', {}, linked ? `เข้าสู่ระบบด้วย Google${me.email ? `: ${me.email}` : ''}` : 'บัญชีผู้เยี่ยมชม (ยังไม่ได้เข้าสู่ระบบ) • ข้อมูลผูกกับเครื่องนี้'),
      el('p.dim', {}, `รหัสบัญชี: ${me.accountId.slice(0, 10)}…`));
    if (!linked) {
      if (googleId) {
        const slot = el('div.net-gbtn');
        box.append(el('p.dim', {}, 'เข้าสู่ระบบด้วย Google เพื่อผูกความคืบหน้านี้กับบัญชี Google แล้วเล่นต่อจากเครื่องอื่นได้โดยไม่ต้องใช้รหัส'), slot);
        void loadGsi().then(() => {
          const g = gsi();
          if (!g) return;
          onCredential = c => { void signIn(c, false); };
          if (!gsiReady) { gsiReady = true; g.initialize({ client_id: googleId, callback: (r: { credential?: string }) => { if (r.credential) onCredential(r.credential); }, ux_mode: 'popup' }); }
          g.renderButton(slot, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', locale: 'th' });
        }, () => { slot.textContent = 'โหลดปุ่ม Google ไม่ได้ (ตรวจการเชื่อมต่อหรือตัวบล็อกโฆษณา)'; });
      } else if (googleId === null) box.append(el('p.dim', {}, 'การเข้าสู่ระบบด้วย Google ยังไม่เปิดใช้บนเซิร์ฟเวอร์นี้'));
    }
    if (opts.redeem) {
      const input = el('input.net-code', { placeholder: 'XXXX-XXXX-XXXX', maxLength: 20, autocomplete: 'off', spellcheck: false }) as HTMLInputElement;
      box.append(el('p.dim', {}, 'มีรหัสย้ายเครื่องจากเครื่องอื่น? ใส่ที่นี่เพื่อเล่นบัญชีนั้นบนเครื่องนี้'),
        el('div.row', {}, input, el('button', { disabled: busy, onclick: () => {
          const code = input.value.trim();
          if (!code) return;
          host.confirm('เปลี่ยนไปเล่นบัญชีของรหัสนี้บนเครื่องนี้? บัญชีที่เล่นอยู่ตอนนี้จะเข้าจากเครื่องนี้ไม่ได้อีก ถ้าไม่ได้ผูก Google หรือไม่มีรหัสย้ายเครื่องของมัน', () => {
            busy = true; msg = ''; paint();
            apiCall<{ accountId: string; token: string }>('POST', '/auth/transfer/redeem', { code }).then(adoptSession,
              e => { busy = false; msg = errText(e, 'รหัสไม่ถูกต้องหรือหมดอายุแล้ว'); paint(); });
          });
        } }, 'ใช้รหัส')));
    }
    box.append(el('div.row', {},
      el('button', { onclick: () => openSupport(host, rerender) }, me.supportUnread ? `ติดต่อทีมงาน (มีคำตอบใหม่ ${me.supportUnread})` : 'ติดต่อทีมงาน'),
      me.isAdmin ? el('button', { onclick: () => { window.open('./admin.html', '_blank'); } }, 'หน้าผู้ดูแล') : null));
    if (msg) box.append(el('p.red', {}, msg));
  };
  const signIn = async (credential: string, sw: boolean) => {
    busy = true; msg = ''; paint();
    try {
      const r = await apiCall<{ status: string; accountId: string; token?: string }>('POST', '/auth/login/google', sw ? { credential, switch: true } : { credential });
      if ((r.status === 'switched' || r.status === 'created') && r.token) return adoptSession({ accountId: r.accountId, token: r.token });
      host.toast(r.status === 'linked' ? 'ผูกบัญชี Google แล้ว' : 'เข้าสู่ระบบด้วย Google แล้ว');
      me = await apiCall<Me>('GET', '/me');
    } catch (e) {
      const code = e instanceof ApiError ? (e.body as { error?: string } | undefined)?.error : undefined;
      if (code === 'has_account' && !sw) {
        busy = false; paint();
        host.confirm('บัญชี Google นี้มีข้อมูลเกมอยู่แล้ว เปลี่ยนไปเล่นบัญชีนั้นบนเครื่องนี้? ความคืบหน้าของบัญชีผู้เยี่ยมชมที่เล่นอยู่ตอนนี้จะไม่ถูกรวมเข้าไป',
          () => { void signIn(credential, true); });
        return;
      }
      msg = errText(e, 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ');
    }
    busy = false; paint();
  };
  paint();
  void Promise.all([
    apiCall<Me>('GET', '/me').then(m => { me = m; }, () => { msg = 'โหลดข้อมูลบัญชีไม่ได้'; }),
    googleId !== undefined ? undefined : apiCall<{ google: string | null }>('GET', '/auth/config').then(c => { googleId = c.google; }, () => { googleId = null; }),
  ]).then(paint);
  return box;
}

interface Msg { id: number; ts: number; dir: 'in' | 'out'; body: string }
const fmt = (t: number) => new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });

/** "ติดต่อทีมงาน": the player's thread with the team */
export function openSupport(host: ModalHost, back?: () => void) {
  let list: Msg[] | undefined;
  let msg = '';
  let busy = false;
  let max = 1000;
  const input = el('textarea.net-msg', { rows: 4, placeholder: 'พิมพ์ข้อความถึงทีมงาน: ปัญหาที่เจอ ข้อเสนอแนะ หรือคำถาม' }) as HTMLTextAreaElement;
  const rerender = () => host.openModal(build);
  const load = () => apiCall<{ messages: Msg[]; max: number }>('GET', '/support').then(r => { list = r.messages; max = r.max; if (me) me.supportUnread = 0; }, e => { msg = errText(e, 'โหลดข้อความไม่ได้'); list ??= []; }).then(rerender);
  const send = () => {
    const body = input.value.trim();
    if (!body || busy) return;
    if (body.length > max) { msg = `ข้อความยาวเกิน ${max} ตัวอักษร`; rerender(); return; }
    busy = true; msg = ''; rerender();
    apiCall<{ message: Msg }>('POST', '/support', { body }).then(r => { list = [...(list ?? []), r.message]; input.value = ''; host.toast('ส่งข้อความถึงทีมงานแล้ว'); },
      e => { msg = errText(e, 'ส่งข้อความไม่สำเร็จ'); }).then(() => { busy = false; rerender(); });
  };
  const build = () => {
    input.maxLength = max;
    const log = el('div.net-thread', {}, ...(list === undefined ? [el('p.dim', {}, 'กำลังโหลด…')]
      : list.length ? list.map(m => el(`div.net-m.${m.dir}`, {}, el('b', {}, m.dir === 'in' ? 'คุณ' : 'ทีมงาน'), el('span.dim', {}, ` • ${fmt(m.ts)}`), el('p', {}, m.body)))
        : [el('p.dim', {}, 'ยังไม่มีข้อความ ทีมงานจะตอบกลับในหน้านี้')]));
    queueMicrotask(() => { log.scrollTop = log.scrollHeight; });
    return el('div.net-dlg', {},
      el('h2', {}, 'ติดต่อทีมงาน'),
      log, input,
      msg ? el('p.red', {}, msg) : null,
      el('div.row', {}, el('button.primary', { disabled: busy, onclick: send }, 'ส่งข้อความ'), back ? el('button', { onclick: back }, 'กลับ') : null));
  };
  host.openModal(build);
  void load();
}
