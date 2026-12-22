/**
 * The owner's admin panel (admin.html). Uses the session of the game on this browser: sign in to the game
 * first with an admin account (ADMIN_EMAILS + Google, or `admin grant-admin <account>` on the machine).
 * Everything shown comes from /api/v1/admin/*, which the server only answers for admins.
 */
import './admin.css';

const API = '/api/v1';
const KEY = 'fateknight_net_v1';
const token = (): string | undefined => { try { return JSON.parse(localStorage.getItem(KEY) || '{}').token; } catch { return undefined; } };

class Fail extends Error { constructor(readonly status: number, message: string) { super(message); } }
async function api<T>(method: string, path: string, body?: unknown, again = true): Promise<T> {
  const h: Record<string, string> = {};
  const t = token();
  if (t) h.authorization = `Bearer ${t}`;
  if (body !== undefined) h['content-type'] = 'application/json';
  let r: Response;
  try { r = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'same-origin' }); }
  catch { throw new Fail(0, 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'); }
  const data = await r.json().catch(() => undefined) as { message?: string; error?: string } | undefined;
  if (r.status === 403 && data?.error === 'admin_verify' && again) { await confirmGoogle(); return api<T>(method, path, body, false); }
  const until = Number(r.headers.get('x-admin-until'));
  if (until) lockAt(until);
  if (!r.ok) throw new Fail(r.status, data?.message ?? `error ${r.status}`);
  return data as T;
}

type Kid = Node | string | number | null | undefined | false;
function el(tag: string, attrs: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElement {
  const [t, ...cls] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else (e as unknown as Record<string, unknown>)[k] = v;
  }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) e.append(typeof c === 'number' ? String(c) : c);
  return e;
}

// ------------------------------------------------------------------ the second check: Google again, every 30 minutes (server/src/auth.ts)
interface Gsi { initialize(o: Record<string, unknown>): void; renderButton(e: HTMLElement, o: Record<string, unknown>): void }
const gsi = () => (window as unknown as { google?: { accounts?: { id?: Gsi } } }).google?.accounts?.id;
let gsiLoad: Promise<void> | undefined;
const loadGsi = () => gsiLoad ??= new Promise<void>((ok, bad) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = () => ok();
  s.onerror = () => { gsiLoad = undefined; bad(new Error('gsi')); };
  document.head.append(s);
});
let onCred: ((credential: string) => void) | undefined;
let inited = false;
let asking: Promise<void> | undefined;
let lockTimer = 0, lockTime = 0;
/** the right ends at `until`: cover the page then, whatever is on it */
function lockAt(until: number) {
  if (until === lockTime) return;
  lockTime = until;
  clearTimeout(lockTimer);
  lockTimer = window.setTimeout(() => void confirmGoogle().catch(() => undefined), Math.max(0, until - Date.now()));
}
/** a full cover with the Google button; what was typed underneath stays. Resolves once the server accepted the confirmation */
function confirmGoogle(): Promise<void> {
  return asking ??= new Promise<void>((ok, bad) => {
    const slot = el('div', {}, 'กำลังโหลดปุ่ม Google…'), msg = el('p.red');
    const cover = el('div.lock', {}, el('div.lockbox', {}, el('h2', {}, 'ยืนยันตัวตนผู้ดูแล'),
      el('p', {}, 'กดปุ่ม Google ด้วยบัญชีที่ผูกกับผู้ดูแลคนนี้ ใช้ได้ครั้งละ 30 นาที'), slot, msg,
      el('p', {}, el('a.dim', { href: './' }, 'กลับไปที่เกม'))));
    const done = (e?: unknown) => { cover.remove(); asking = undefined; if (e) bad(e); else ok(); };
    document.body.append(cover);
    onCred = credential => {
      msg.textContent = 'กำลังตรวจ…';
      api<{ until: number }>('POST', '/admin/verify', { credential }, false).then(r => { lockAt(r.until); done(); },
        (e: Fail) => { if (e.status === 401 || e.message === 'admin only') done(e); else msg.textContent = e.message; });
    };
    void (async () => {
      try {
        const { google } = await api<{ google: string | null }>('GET', '/auth/config');
        await loadGsi();
        const g = gsi();
        if (!google || !g) throw new Error('gsi');
        if (!inited) { inited = true; g.initialize({ client_id: google, callback: (r: { credential?: string }) => { if (r.credential) onCred?.(r.credential); } }); }
        slot.replaceChildren();
        g.renderButton(slot, { theme: 'filled_black', size: 'large', text: 'continue_with', locale: 'th' });
      } catch { slot.textContent = 'โหลดปุ่ม Google ไม่ได้ ตรวจการเชื่อมต่อหรือตัวบล็อกโฆษณา แล้วรีเฟรชหน้านี้'; }
    })();
  });
}
const when = (t: number | null | undefined) => (t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'เมื่อสักครู่' : m < 60 ? `${m} นาทีก่อน` : m < 1440 ? `${Math.round(m / 60)} ชม.ก่อน` : `${Math.round(m / 1440)} วันก่อน`; };

const root = document.getElementById('adm')!;
const view = el('main');
type Tab = 'overview' | 'accounts' | 'support' | 'suspects' | 'coupons' | 'returning' | 'market' | 'shop' | 'farm' | 'log';
const TABS: [Tab, string][] = [['overview', 'ภาพรวม'], ['accounts', 'บัญชีผู้เล่น'], ['support', 'ข้อความจากผู้เล่น'], ['suspects', 'น่าสงสัย'], ['coupons', 'คูปอง'], ['returning', 'ผู้เล่นกลับมา'], ['market', 'ตลาด/จ้าง'], ['shop', 'ใบสั่งซื้อ'], ['farm', 'ฟาร์มหอคอย'], ['log', 'บันทึกผู้ดูแล']];
let tab: Tab = 'overview';
const nav = el('nav');
function shell() {
  nav.replaceChildren(...TABS.map(([id, name]) => el(`button${tab === id ? '.on' : ''}`, { onclick: () => go(id) }, name)));
  root.replaceChildren(el('header', {}, el('h1', {}, 'FATEKNIGHT • ผู้ดูแล'), nav, el('a.dim', { href: './' }, 'กลับไปที่เกม')), view);
}
const show = (...kids: Kid[]) => view.replaceChildren(...kids.filter((k): k is Node | string => !!k).map(k => (typeof k === 'string' ? el('p', {}, k) : k)));
const fail = (e: unknown) => {
  const f = e as Fail;
  if (f.status === 401) return show(el('p.red', {}, 'ยังไม่ได้เข้าสู่ระบบบนเบราว์เซอร์นี้'), el('p.dim', {}, 'เปิดเกมในเบราว์เซอร์นี้ก่อน แล้วเข้าสู่ระบบด้วยบัญชี Google ที่เป็นผู้ดูแล จากนั้นกลับมาหน้านี้'));
  if (f.status === 403) return show(el('p.red', {}, 'บัญชีที่เข้าสู่ระบบอยู่ไม่ใช่ผู้ดูแล'), el('p.dim', {}, 'ผู้ดูแลกำหนดได้ด้วยตัวแปร ADMIN_EMAILS บนเครื่อง หรือคำสั่ง grant-admin ของเครื่องมือ admin'));
  show(el('p.red', {}, f.message || 'เกิดข้อผิดพลาด'));
};
function go(t: Tab) { tab = t; shell(); show(el('p.dim', {}, 'กำลังโหลด…')); ({ overview, accounts, support, suspects, coupons, returning, market, shop, farm, log })[t]().catch(fail); }

const MB = (n: number | null | undefined) => (n == null ? '—' : `${(n / 1_048_576).toLocaleString('en-US', { maximumFractionDigits: 1 })} MB`);
const dur = (sec: number) => { const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60); return `${d ? `${d} วัน ` : ''}${h || d ? `${h} ชม. ` : ''}${m} นาที`; };
interface Status {
  now: number; version: string; node: string; uptimeS: number; memory: { rss: number; heapUsed: number; heapTotal: number };
  db: { fileBytes: number | null; walBytes: number | null; pageSize: number; pageCount: number; freePages: number; schemaVersion: number };
  verify: Record<string, unknown>; signals24h: Record<string, number>; online5m: number; presence: number; activeToday: number; backup?: { newest: number | null; file: string | null };
}
async function overview() {
  const o = await api<Record<string, number | string | boolean>>('GET', '/admin/overview');
  const card = (label: string, v: unknown) => el('div.card', {}, el('b', {}, String(v)), el('span.dim', {}, label));
  show(el('div.cards', {},
    card('บัญชีทั้งหมด', o.accounts), card('ผูก Google แล้ว', o.linked), card('มีโปรไฟล์ออนไลน์', o.online),
    card('เล่นใน 24 ชม.', o.active24h), card('เล่นใน 7 วัน', o.active7d), card('บัญชีใหม่ 24 ชม.', o.new24h),
    card('ถูกระงับ', o.banned), card('ข้อความรอตอบ', o.supportWaiting)),
  el('p.dim', {}, `รุ่นที่ลงอยู่: ${o.version} • Google login: ${o.googleOn ? 'เปิด' : 'ปิด (ยังไม่ได้ตั้ง GOOGLE_CLIENT_ID)'}`),
  el('h2', {}, 'สถานะเซิร์ฟเวอร์'));
  const box = el('div', {}, el('p.dim', {}, 'กำลังโหลด…'));
  view.append(box);
  api<Status>('GET', '/admin/status').then(st => {
    const free = st.db.pageCount ? Math.round(st.db.freePages * 100 / st.db.pageCount) : 0;
    box.replaceChildren(
      el('div.cards', {},
        card('เปิดมานาน', dur(st.uptimeS)), card('Node', st.node), card('หน่วยความจำ (rss)', MB(st.memory.rss)), card('heap ที่ใช้ / ทั้งหมด', `${MB(st.memory.heapUsed)} / ${MB(st.memory.heapTotal)}`),
        card('ไฟล์ฐานข้อมูล', MB(st.db.fileBytes)), card('ไฟล์ WAL', MB(st.db.walBytes)), card('หน้าว่างในฐานข้อมูล', `${st.db.freePages.toLocaleString('en-US')} / ${st.db.pageCount.toLocaleString('en-US')} (${free}%)`),
        card('เวอร์ชันสคีมา', st.db.schemaVersion), card('เปิดเกมอยู่ตอนนี้', st.presence), card('เล่นวันนี้ (นับจากคำขอ)', st.activeToday), card('เห็นใน 5 นาที (last_seen)', st.online5m),
        card('สำรองข้อมูลล่าสุด', st.backup ? (st.backup.newest ? when(st.backup.newest) : 'ยังไม่มีไฟล์') : 'ไม่ทราบที่เก็บ')),
      el('p.dim', {}, 'last_seen ถูกเขียนอย่างมากชั่วโมงละครั้งต่อเครื่อง ตัวเลข "5 นาที" จึงต่ำกว่าจริง — ดู "เปิดเกมอยู่ตอนนี้" (หน้าเกมที่ส่งสัญญาณใน 2.5 นาที เก็บในหน่วยความจำ รีสตาร์ทแล้วเริ่มนับใหม่)'),
      el('h2', {}, 'ตัวตรวจศึก (worker pool)'), el('pre', {}, JSON.stringify(st.verify, null, 2)),
      el('h2', {}, 'สัญญาณผิดปกติใน 24 ชม.'),
      Object.keys(st.signals24h).length ? table(['ชนิด', 'จำนวน'], Object.entries(st.signals24h).map(([k, n]) => el('tr', {}, el('td', {}, signalName(k)), el('td', {}, n)))) : el('p.dim', {}, 'ไม่มี'));
  }, e => box.replaceChildren(el('p.red', {}, (e as Fail).message)));
}

interface AccRow { id: string; kind: string; created_at: number; last_seen: number; banned: number; is_admin: number; email: string | null; floor: number | null; name: string }
let q = ''; let filter = 'all'; let offset = 0;
async function accounts() {
  const r = await api<{ total: number; rows: AccRow[] }>('GET', `/admin/accounts?q=${encodeURIComponent(q)}&filter=${filter}&limit=50&offset=${offset}`);
  const input = el('input', { value: q, placeholder: 'ค้นหา: รหัสบัญชี อีเมล ชื่อในเกม', size: 30 }) as HTMLInputElement;
  const sel = el('select', {}, ...[['all', 'ทั้งหมด'], ['linked', 'ผูก Google'], ['guest', 'ผู้เยี่ยมชม'], ['banned', 'ถูกระงับ'], ['admin', 'ผู้ดูแล']]
    .map(([v, n]) => el('option', { value: v, selected: v === filter }, n))) as HTMLSelectElement;
  const search = () => { q = input.value.trim(); filter = sel.value; offset = 0; go('accounts'); };
  input.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') search(); });
  show(el('div.row', {}, input, sel, el('button', { onclick: search }, 'ค้นหา'), el('span.dim', {}, `พบ ${r.total} บัญชี`)),
    el('div.scroll', {}, el('table', {},
      el('tr', {}, ...['ชื่อในเกม', 'อีเมล Google', 'ชั้นสูงสุด', 'เล่นล่าสุด', 'สร้างเมื่อ', 'สถานะ', 'รหัสบัญชี'].map(h => el('th', {}, h))),
      ...r.rows.map(a => el('tr.click', { onclick: () => { account(a.id).catch(fail); } },
        el('td', {}, a.name), el('td', {}, a.email ?? el('span.dim', {}, 'ผู้เยี่ยมชม')), el('td', {}, a.floor ?? '—'), el('td', {}, ago(a.last_seen)), el('td', {}, when(a.created_at)),
        el('td', {}, a.banned ? el('span.tag.r', {}, 'ระงับ') : el('span.tag.g', {}, 'ปกติ'), a.is_admin ? el('span.tag.y', {}, 'ผู้ดูแล') : null),
        el('td.dim', {}, a.id.slice(0, 12) + '…'))))),
    el('div.row', {},
      el('button', { disabled: offset === 0, onclick: () => { offset = Math.max(0, offset - 50); go('accounts'); } }, '← ก่อนหน้า'),
      el('button', { disabled: offset + 50 >= r.total, onclick: () => { offset += 50; go('accounts'); } }, 'ถัดไป →')));
}

interface Msg { id: number; ts: number; dir: 'in' | 'out'; body: string }
const threadView = (list: Msg[]) => el('div.thread', {}, ...(list.length ? list.map(m => el(`div.m.${m.dir}`, {}, el('b', {}, m.dir === 'in' ? 'ผู้เล่น' : 'ทีมงาน'), el('span.dim', {}, ` • ${when(m.ts)}`), el('p', {}, m.body)))
  : [el('p.dim', {}, 'ยังไม่มีข้อความ')]));
function replyBox(id: string, done: () => void) {
  const ta = el('textarea', { rows: 3, maxLength: 1000, placeholder: 'ตอบกลับผู้เล่น (ผู้เล่นจะเห็นในหน้า ติดต่อทีมงาน ของเกม)' }) as HTMLTextAreaElement;
  const err = el('span.red');
  return el('div', {}, ta, el('div.row', {}, el('button.on', { onclick: () => {
    const body = ta.value.trim();
    if (!body) return;
    api('POST', `/admin/support/${id}/reply`, { body }).then(done, e => { err.textContent = (e as Fail).message; });
  } }, 'ส่งคำตอบ'), err));
}

interface AccDetail {
  account: { id: string; kind: string; created_at: number; last_seen: number; banned: number; ban_reason: string | null; ip_hash: string | null };
  name: string; displayName: string | null; nameSetAt: number | null; isAdmin: boolean; sessions: number; resources: Record<string, number> | null; highestFloor: number | null;
  identities: { provider: string; email: string | null; name: string | null; created_at: number }[]; profile: Record<string, unknown> | null; commands: unknown; signals: unknown[];
  sameIp: { id: string; created_at: number; banned: number }[]; ipBanned: boolean; support: Msg[];
  recentSignals: { id: number; ts: number; kind: string; detail: string | null }[];
  recentLedger: { id: number; ts: number; cmd: string; ok: boolean; revBefore: number | null; revAfter: number | null; resBefore: string | null; resAfter: string | null; ref: string | null; note: string | null }[];
}
const RES_NAME: Record<string, string> = { gold: 'Gold', shards: 'หินวิญญาณ', crystals: 'Soul Crystal', expCrystals: 'EXP Crystal', ore: 'แร่', recallSeals: 'Recall Seal', fateStones: 'Fate Stone',
  bossCore: 'แก่นจ้าวหนาม', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก', arenaCoin: 'เหรียญอารีน่า', arenaTicket: 'ตั๋วอารีน่า', legacy: 'Legacy Soul' };
async function account(id: string) {
  const a = await api<AccDetail>('GET', `/admin/accounts/${id}`);
  await api('GET', `/admin/support/${id}`).catch(() => undefined); // opening the account marks its messages as read
  const again = () => { account(id).catch(fail); };
  const act = (path: string, body: unknown, ok: (r: unknown) => void = again) => { api('POST', `/admin/accounts/${id}/${path}`, body).then(ok, e => alert((e as Fail).message)); };
  const codeOut = el('div');
  const ip = a.account.ip_hash;
  const sendBox = el('div'); // the system-mail form, opened with this account's id filled in
  show(el('div.row', {}, el('button', { onclick: () => go('accounts') }, '← รายชื่อบัญชี')),
    el('h2', {}, a.name, ' ', a.account.banned ? el('span.tag.r', {}, 'ระงับ') : el('span.tag.g', {}, 'ปกติ'), a.isAdmin ? el('span.tag.y', {}, 'ผู้ดูแล') : null),
    el('p.dim', {}, `รหัสบัญชี ${a.account.id}`),
    el('p', {}, a.displayName ? `ชื่อที่ผู้เล่นตั้งเอง: ${a.displayName} (ตั้งเมื่อ ${when(a.nameSetAt)})` : 'ยังไม่ได้ตั้งชื่อเอง (ใช้ชื่อสุ่มของอารีน่า)', ' ',
      a.displayName ? el('button.bad', { onclick: () => { if (confirm(`ล้างชื่อ "${a.displayName}"? ผู้เล่นจะตั้งชื่อใหม่ได้อีกครั้ง และชื่อนี้จะว่างให้คนอื่นใช้`)) act('clear-name', {}); } }, 'ล้างชื่อ') : null),
    el('p', {}, a.identities.length ? `Google: ${a.identities.map(i => `${i.email ?? '(ไม่มีอีเมล)'}${i.name ? ` (${i.name})` : ''}`).join(', ')}` : 'ผู้เยี่ยมชม (ไม่ได้ผูก Google)'),
    el('p.dim', {}, `สร้าง ${when(a.account.created_at)} • เล่นล่าสุด ${when(a.account.last_seen)} • อุปกรณ์ที่เข้าสู่ระบบอยู่ ${a.sessions}`),
    a.account.banned ? el('p.red', {}, `เหตุผลที่ระงับ: ${a.account.ban_reason ?? '—'}`) : null,
    el('div.row', {},
      a.account.banned
        ? el('button', { onclick: () => act('unban', {}) }, 'ยกเลิกการระงับ')
        : el('button.bad', { onclick: () => { const reason = prompt('เหตุผลที่ระงับบัญชีนี้'); if (reason?.trim()) act('ban', { reason: reason.trim() }); } }, 'ระงับบัญชี'),
      el('button', { onclick: () => { if (confirm('ออกจากระบบทุกอุปกรณ์ของบัญชีนี้?')) act('signout', {}); } }, 'ออกจากระบบทุกอุปกรณ์'),
      el('button', { onclick: () => {
        if (!confirm('สร้างรหัสย้ายเครื่องให้บัญชีนี้? ใครได้รหัสไปจะเข้าบัญชีนี้ได้ ส่งให้เจ้าของบัญชีเท่านั้น')) return;
        act('transfer', {}, r => { const c = r as { code: string; expiresAt: number }; codeOut.replaceChildren(el('span.code', {}, c.code), el('span.dim', {}, ` ใช้ได้ครั้งเดียว หมดอายุ ${when(c.expiresAt)}`)); });
      } }, 'สร้างรหัสย้ายเครื่อง'),
      a.resources ? el('button.on', { onclick: () => { sendBox.replaceChildren(mailForm(id)); sendBox.scrollIntoView({ block: 'nearest' }); } }, 'ส่งของ/จดหมาย') : el('span.dim', {}, 'ยังไม่มีโปรไฟล์ออนไลน์ ส่งจดหมายไม่ได้')),
    codeOut, sendBox,
    el('h2', {}, 'ทรัพยากรและความคืบหน้า'),
    el('p', {}, `ชั้นสูงสุดที่ผ่าน: ${a.highestFloor ?? '—'}`),
    a.resources ? el('div.cards', {}, ...Object.entries(a.resources).map(([k, n]) => el('div.card', {}, el('b', {}, Number(n).toLocaleString('en-US')), el('span.dim', {}, RES_NAME[k] ?? k)))) : el('p.dim', {}, 'ไม่มีโปรไฟล์ออนไลน์'),
    el('h2', {}, 'รหัส IP (แฮช) และบัญชีอื่นที่ใช้ IP เดียวกัน'),
    ip ? el('div.row', {}, el('span.code.small', {}, ip), a.ipBanned ? el('span.tag.r', {}, 'IP ถูกระงับ') : null,
      a.ipBanned ? el('button', { onclick: () => ipAct(ip, 'unban', {}, again) }, 'ปลดระงับ IP')
        : el('button.bad', { onclick: () => { const reason = prompt('เหตุผลที่ระงับ IP นี้ (ทุกบัญชีที่ใช้ IP นี้จะเข้าเกมไม่ได้)'); if (reason?.trim()) ipAct(ip, 'ban', { reason: reason.trim() }, again); } }, 'ระงับ IP'))
      : el('p.dim', {}, 'ไม่มีข้อมูล IP'),
    a.sameIp.length ? table(['บัญชี', 'สร้างเมื่อ', 'สถานะ'], a.sameIp.map(o => el('tr.click', { onclick: () => { account(o.id).catch(fail); } }, el('td.dim', {}, o.id), el('td', {}, when(o.created_at)), el('td', {}, o.banned ? el('span.tag.r', {}, 'ระงับ') : el('span.tag.g', {}, 'ปกติ')))))
      : el('p.dim', {}, 'ไม่มีบัญชีอื่นบน IP นี้'),
    el('h2', {}, 'ข้อความกับทีมงาน'), threadView(a.support), replyBox(id, again),
    el('h2', {}, 'สัญญาณผิดปกติล่าสุด (50)'),
    table(['เวลา', 'ชนิด', 'รายละเอียด'], a.recentSignals.map(x => el('tr', {}, el('td', {}, when(x.ts)), el('td', {}, signalName(x.kind)), el('td.dim', {}, x.detail ?? '')))),
    el('h2', {}, 'ledger ล่าสุด (50)'),
    table(['เวลา', 'คำสั่ง', 'ผล', 'rev', 'ก่อน → หลัง', 'หมายเหตุ'], a.recentLedger.map(l => el('tr', {}, el('td', {}, when(l.ts)), el('td', {}, l.cmd), el('td', {}, l.ok ? el('span.tag.g', {}, 'ok') : el('span.tag.r', {}, 'ปฏิเสธ')),
      el('td.dim', {}, l.revBefore == null ? '—' : `${l.revBefore}→${l.revAfter ?? '—'}`), el('td.dim', {}, l.resAfter ? `${l.resBefore ?? ''} → ${l.resAfter}` : ''), el('td.dim', {}, l.note ?? l.ref ?? '')))),
    el('h2', {}, 'ข้อมูลดิบ'), el('pre', {}, JSON.stringify({ profile: a.profile, commands: a.commands, signals: a.signals }, null, 2)));
}
/** ban / unban one IP hash (only hashes exist: the server never stores a raw IP) */
function ipAct(hash: string, what: 'ban' | 'unban', body: unknown, done: () => void) {
  api('POST', `/admin/ip/${hash}/${what}`, body).then(done, e => alert((e as Fail).message));
}

async function support() {
  const r = await api<{ threads: { account: string; name: string; last_ts: number; n: number; unread: number; last_dir: string; last_body: string }[] }>('GET', '/admin/support');
  show(r.threads.length ? el('div.scroll', {}, el('table', {},
    el('tr', {}, ...['ผู้เล่น', 'สถานะ', 'ข้อความล่าสุด', 'เมื่อ', 'จำนวน'].map(h => el('th', {}, h))),
    ...r.threads.map(t => el('tr.click', { onclick: () => { account(t.account).catch(fail); } },
      el('td', {}, t.name), el('td', {}, t.last_dir === 'in' ? el('span.tag.y', {}, t.unread ? `รอตอบ • ใหม่ ${t.unread}` : 'รอตอบ') : el('span.tag.g', {}, 'ตอบแล้ว')),
      el('td', {}, t.last_body), el('td', {}, ago(t.last_ts)), el('td', {}, t.n)))))
    : el('p.dim', {}, 'ยังไม่มีข้อความจากผู้เล่น'));
}

async function log() {
  const r = await api<{ rows: { id: number; ts: number; admin_id: string; action: string; target: string | null; detail: string | null }[] }>('GET', '/admin/log');
  show(r.rows.length ? el('div.scroll', {}, el('table', {},
    el('tr', {}, ...['เวลา', 'ผู้ดูแล', 'การกระทำ', 'บัญชีเป้าหมาย', 'รายละเอียด'].map(h => el('th', {}, h))),
    ...r.rows.map(x => el('tr', {}, el('td', {}, when(x.ts)), el('td.dim', {}, x.admin_id.slice(0, 10) + '…'), el('td', {}, x.action), el('td.dim', {}, x.target ? x.target.slice(0, 12) + '…' : '—'), el('td', {}, x.detail ?? '')))))
    : el('p.dim', {}, 'ยังไม่มีบันทึก'));
}

// ------------------------------------------------------------------ ตลาด/จ้าง (server/src/market.ts, hire.ts, mail.ts)
type Row = Record<string, unknown>;
const short = (v: unknown) => (typeof v === 'string' ? v.slice(0, 10) + '…' : '—');
const who = (r: Row, k: string) => el('span', { title: String(r[k] ?? '') }, String(r[`${k}_name`] ?? '—'), el('span.dim', {}, ` ${short(r[k])}`));
function table(head: string[], rows: Node[]): HTMLElement {
  return rows.length ? el('div.scroll', {}, el('table', {}, el('tr', {}, ...head.map(x => el('th', {}, x))), ...rows)) : el('p.dim', {}, 'ไม่มีรายการ');
}
function cancelBtn(path: string, label = 'ยกเลิก (คืนของ)') {
  return el('button.bad', { onclick: () => {
    const reason = prompt('เหตุผล (ผู้เล่นจะเห็นในจดหมายคืนของ)');
    if (reason === null) return;
    api('POST', path, { reason: reason.trim() }).then(() => go('market'), e => alert((e as Fail).message));
  } }, label);
}
// ------------------------------------------------------------------ gear attached to a mail or a coupon (server: mail.ts GiftItem)
interface GiftItem { floor: number; quality: number; slot?: string }
const GIFT_SLOTS: [string, string][] = [['', 'สุ่มช่อง'], ['main', 'อาวุธหลัก'], ['off', 'มือรอง'], ['head', 'หมวก'], ['armor', 'เกราะ'], ['boots', 'รองเท้า'], ['ring', 'แหวน']];
const GIFT_QUALITY = ['ธรรมดา', 'เวทมนตร์', 'หายาก', 'มหากาพย์', 'ตำนาน', 'ทิพย์'];
const giftLine = (g: GiftItem[]) => g.map(x => `${GIFT_SLOTS.find(s => s[0] === (x.slot ?? ''))?.[1] ?? x.slot} ระดับ ${Math.min(8, 1 + Math.floor((x.floor - 1) / 10))} ${GIFT_QUALITY[x.quality]}`).join(', ');
/** up to 5 rows of slot / floor / quality; read() gives what the server takes */
function giftPicker(): { node: HTMLElement; read: () => GiftItem[] } {
  const rows: { slot: HTMLSelectElement; floor: HTMLInputElement; q: HTMLSelectElement; row: HTMLElement }[] = [];
  const list = el('div');
  const add = el('button', { onclick: () => {
    if (rows.length >= 5) return;
    const slot = el('select', {}, ...GIFT_SLOTS.map(([v, n]) => el('option', { value: v }, n))) as HTMLSelectElement;
    const floor = el('input', { type: 'number', min: 1, max: 80, value: '10', style: 'width:80px', title: 'ชั้นหอคอยที่ของชิ้นนี้เทียบเท่า (ทุก 10 ชั้น = 1 ระดับ)' }) as HTMLInputElement;
    const q = el('select', {}, ...GIFT_QUALITY.map((n, i) => el('option', { value: String(i) }, n))) as HTMLSelectElement;
    const r = { slot, floor, q, row: el('div.row') };
    r.row.append(el('span.dim', {}, 'อุปกรณ์'), slot, el('span.dim', {}, 'เทียบชั้น'), floor, el('span.dim', {}, 'คุณภาพ'), q,
      el('button', { onclick: () => { rows.splice(rows.indexOf(r), 1); r.row.remove(); } }, 'ลบ'));
    rows.push(r); list.append(r.row);
  } }, '+ แนบอุปกรณ์ (สูงสุด 5 ชิ้น)');
  return { node: el('div', {}, list, el('div.row', {}, add, el('span.dim', {}, 'ผู้รับแต่ละคนได้ของที่สุ่มค่าเสริมใหม่ของตัวเอง ตามช่อง ระดับ และคุณภาพที่เลือก'))),
    read: () => rows.map(r => ({ floor: Math.min(80, Math.max(1, Math.floor(Number(r.floor.value)) || 1)), quality: Number(r.q.value), ...(r.slot.value ? { slot: r.slot.value } : {}) })) };
}
function mailForm(prefill = ''): HTMLElement {
  const to = el('input', { placeholder: 'รหัสบัญชี หรือ all = ทุกบัญชีออนไลน์', size: 36, value: prefill }) as HTMLInputElement;
  const title = el('input', { placeholder: 'หัวเรื่อง', size: 36, maxLength: 120 }) as HTMLInputElement;
  const body = el('textarea', { rows: 3, maxLength: 2000, placeholder: 'ข้อความ' }) as HTMLTextAreaElement;
  const keys = ['gold', 'shards', 'crystals', 'expCrystals', 'ore', 'fateStones', 'bossCore', 'recallSeals', 'oreRare', 'oreStar', 'smithCharm', 'arenaCoin'];
  const nums = keys.map(k => [k, el('input', { type: 'number', min: 0, placeholder: k, style: 'width:110px' }) as HTMLInputElement] as const);
  const out = el('span.dim');
  const gifts = giftPicker();
  return el('div', {}, el('div.row', {}, to, title), body, el('div.row', {}, ...nums.map(([, i]) => i)), gifts.node,
    el('p.dim', {}, 'ของที่แนบคือของที่สร้างขึ้นใหม่ (faucet) — ถูกบันทึกใน ledger และ admin_log ทุกครั้ง'),
    el('div.row', {}, el('button.on', { onclick: () => {
      const res: Record<string, number> = {};
      for (const [k, i] of nums) { const n = Math.floor(Number(i.value)); if (n > 0) res[k] = n; }
      const target = to.value.trim();
      if (!target || !title.value.trim()) { out.textContent = 'ต้องมีผู้รับและหัวเรื่อง'; return; }
      const items = gifts.read();
      if (!confirm(`ส่งจดหมาย "${title.value.trim()}" ถึง ${target === 'all' ? 'ทุกบัญชีออนไลน์' : target}${Object.keys(res).length ? ` พร้อมของ ${JSON.stringify(res)}` : ''}${items.length ? ` พร้อมอุปกรณ์ ${giftLine(items)}` : ''}?`)) return;
      api<{ sent: number }>('POST', '/admin/mail', { to: target, title: title.value.trim(), body: body.value, res, items }).then(r => { out.textContent = `ส่งแล้ว ${r.sent} ฉบับ`; }, e => { out.textContent = (e as Fail).message; });
    } }, 'ส่งจดหมายระบบ'), out));
}
async function market() {
  const r = await api<{ trades: Row[]; listings: Row[]; orders?: Row[]; hires?: Row[]; signals: Row[]; sinks: Row; faucets: Row }>('GET', '/admin/market');
  show(
    el('h2', {}, 'ซื้อขายล่าสุด'),
    table(['เวลา', 'ที่มา', 'ผู้ขาย', 'ผู้ซื้อ', 'ของ', 'จำนวน', 'ราคา/ชิ้น', 'รวม', 'ค่าธรรมเนียม', 'IP เดียวกัน'], r.trades.map(t => el('tr', {},
      el('td', {}, when(t.ts as number)), el('td', {}, `${t.src} #${t.ref}`), el('td', {}, who(t, 'seller')), el('td', {}, who(t, 'buyer')), el('td', {}, String(t.name)),
      el('td', {}, String(t.qty)), el('td', {}, String(t.unit_price)), el('td', {}, String(t.total)), el('td', {}, String(t.fee)), el('td', {}, t.same_ip ? el('span.tag.r', {}, 'ใช่') : '')))),
    el('h2', {}, 'ประกาศขายที่เปิดอยู่'),
    table(['#', 'ผู้ขาย', 'ของ', 'เหลือ', 'ราคา/ชิ้น', 'หมดเวลา', ''], r.listings.map(l => el('tr', {},
      el('td', {}, String(l.id)), el('td', {}, who(l, 'seller')), el('td', {}, String(l.name)), el('td', {}, `${l.qty}/${l.qty0}`), el('td', {}, String(l.unit_price)),
      el('td', {}, when(l.expires_at as number)), el('td', {}, cancelBtn(`/admin/market/listing/${l.id}/cancel`))))),
    r.orders ? el('h2', {}, 'ประกาศรับซื้อที่เปิดอยู่') : null,
    r.orders ? table(['#', 'ผู้ซื้อ', 'ต้องการ', 'เหลือ', 'ราคา/ชิ้น', 'หมดเวลา', ''], r.orders.map(o => el('tr', {},
      el('td', {}, String(o.id)), el('td', {}, who(o, 'buyer')), el('td', {}, String(o.name)), el('td', {}, `${o.qty}/${o.qty0}`), el('td', {}, String(o.unit_price)),
      el('td', {}, when(o.expires_at as number)), el('td', {}, cancelBtn(`/admin/market/order/${o.id}/cancel`, 'ยกเลิก (คืน Gold)')))))
      : null,
    r.hires ? el('h2', {}, 'ป้ายประกาศจักรวรรดิ: งานจ้างล่าสุด') : null,
    r.hires ? table(['#', 'สถานะ', 'ผู้ว่าจ้าง', 'นักรับจ้าง', 'ภารกิจ', 'ค่าจ้าง', 'เงินประกัน', 'อัปเดต', ''], r.hires.map(j => el('tr', {},
      el('td', {}, String(j.id)), el('td', {}, String(j.status)), el('td', {}, who(j, 'owner')), el('td', {}, j.fighter ? who(j, 'fighter') : '—'), el('td', {}, `${j.rank}${j.mystery ? ' (ปริศนา)' : ''} ${j.title}`),
      el('td', {}, String(j.wage)), el('td', {}, `${j.deposit ?? '—'}${j.dep_pct ? ` (${j.dep_pct}%)` : ''}`), el('td', {}, when(j.updated_at as number)),
      el('td', {}, j.status === 'open' || j.status === 'taken' ? cancelBtn(`/admin/market/hire/${j.id}/cancel`, 'ยกเลิก (คืนเงิน + ใบภารกิจ)') : null))))
      : null,
    el('h2', {}, 'สัญญาณผิดปกติ (บันทึกอย่างเดียว ไม่ได้บล็อก)'),
    table(['เวลา', 'บัญชี', 'ชนิด', 'รายละเอียด'], r.signals.map(x => el('tr', {}, el('td', {}, when(x.ts as number)), el('td.dim', {}, short(x.account_id)), el('td', {}, signalName(x.kind)), el('td', {}, String(x.detail ?? '')))) ),
    el('h2', {}, 'ออกจากระบบ (sinks) / เข้าสู่ระบบ (faucets)'),
    el('pre', {}, JSON.stringify({ sinks: r.sinks, faucets: r.faucets }, null, 2)),
    el('h2', {}, 'ส่งจดหมายระบบ'), mailForm());
}

// ------------------------------------------------------------------ ใบสั่งซื้อ (server/src/shop.ts): the shop's orders ledger
const ORDER_TH: Record<string, string> = { created: 'รอชำระเงิน', paid: 'ชำระแล้ว', granted: 'มอบของแล้ว', refunded: 'คืนเงินแล้ว', cancelled: 'ยกเลิก', failed: 'มอบของไม่สำเร็จ' };
const PRODUCT_TH: Record<string, string> = { monthly_pass: 'บัตรรายเดือน', starter_pack: 'แพ็กเริ่มต้น', battle_pass: 'บัตรศึก พรีเมียม', stone_pack: 'แพ็กหินระดับ' };
let orderFilter = '';
async function shop() {
  const r = await api<{ total: number; rows: Row[] }>('GET', `/admin/shop/orders?limit=100${orderFilter ? `&status=${orderFilter}` : ''}`);
  const act = (o: Row, path: string, label: string, cls: string, ask: string, withReason = false) => el(`button.${cls}`, { onclick: () => {
    if (!confirm(ask)) return;
    const reason = withReason ? prompt('เหตุผล (บันทึกไว้ในประวัติ)') : '';
    if (reason === null) return;
    api('POST', `/admin/shop/orders/${o.id}/${path}`, withReason ? { reason: (reason ?? '').trim() } : {}).then(() => go('shop'), e => alert((e as Fail).message));
  } }, label);
  const filter = el('select', { onchange: (e: Event) => { orderFilter = (e.target as HTMLSelectElement).value; go('shop'); } },
    el('option', { value: '' }, 'ทุกสถานะ'), ...Object.entries(ORDER_TH).map(([k, v]) => el('option', { value: k, selected: orderFilter === k }, v)));
  show(
    el('h2', {}, 'ใบสั่งซื้อของร้านค้า'),
    el('p.dim', {}, 'ยังไม่มีระบบชำระเงินจริง: ใบสั่งซื้อทำให้สำเร็จได้ด้วย "ทดสอบสำเร็จ" ของผู้ดูแลเท่านั้น (ให้ของเข้าบัญชีผู้เล่นโดยไม่ตัดเงิน และบันทึกใน ledger กับ admin_log)'),
    el('p.red', {}, 'การคืนเงิน: ระบบนี้ "บันทึก" การคืน ยุติสิทธิ์ (บัตรรายเดือนหมด / แพ็กถูกใช้ไปแล้ว) แต่ "ไม่ดึงของที่ผู้เล่นได้ไปแล้วคืน" เพราะอาจถูกใช้ไปหมดแล้ว และไม่ทำให้ทรัพยากรติดลบ — ส่วนเงินจริงต้องคืนที่ผู้ให้บริการชำระเงินเอง'),
    el('div.row', {}, filter, el('span.dim', {}, `ทั้งหมด ${r.total} รายการ`)),
    table(['#', 'เวลา', 'ผู้เล่น', 'สินค้า', 'ราคา', 'สถานะ', 'ผู้ให้บริการ / อ้างอิง', 'ทำล่าสุดโดย', 'หมายเหตุ', ''], r.rows.map(o => el('tr', {},
      el('td', {}, String(o.id)), el('td', {}, when(o.createdAt as number)),
      el('td', {}, el('a.click', { onclick: () => { account(o.account as string).catch(fail); } }, String(o.name ?? short(o.account)))),
      el('td', {}, PRODUCT_TH[o.product as string] ?? String(o.product)), el('td', {}, `${o.price} ${o.currency}`),
      el('td', {}, el(`span.tag${o.status === 'granted' ? '.g' : o.status === 'failed' ? '.r' : '.y'}`, {}, ORDER_TH[o.status as string] ?? String(o.status))),
      el('td.dim', {}, `${o.provider}${o.providerRef ? ` • ${o.providerRef}` : ''}`), el('td.dim', {}, o.markedBy ? String(o.markedBy).slice(0, 18) : '—'), el('td.dim', {}, String(o.note ?? '')),
      el('td', {},
        o.status === 'created' && o.test ? act(o, 'test-complete', 'ทดสอบสำเร็จ', 'on', `ให้ของจากใบสั่งซื้อ #${o.id} เข้าบัญชีผู้เล่น (ทดสอบ ไม่ตัดเงินจริง)?`) : null,
        o.status === 'created' ? act(o, 'cancel', 'ยกเลิก', 'bad', `ยกเลิกใบสั่งซื้อ #${o.id}?`) : null,
        o.status === 'granted' || (o.status === 'failed' && o.paidAt) ? act(o, 'refund', 'คืนเงิน', 'bad', `บันทึกการคืนเงินของ #${o.id} และยุติสิทธิ์? ของที่ได้ไปแล้วจะไม่ถูกดึงคืน`, true) : null)))));
}

/** Thai names of the abuse signals the admin page shows (server/src/ledger.ts SignalKind) */
const SIGNAL_TH: Record<string, string> = {
  battle_too_fast: 'ศึกจบเร็วผิดปกติ (ไม่ได้รับรางวัล)',
  coupon_guess: 'คูปอง: ใส่โค้ดผิดหลายครั้งติดกัน (เดาโค้ด?)',
  accounts_per_ip: 'สร้างบัญชีใหม่หลายบัญชีจาก IP เดียวใน 24 ชม.', rate_limited: 'ยิงคำขอถี่เกินกำหนด',
  farm_heavy: 'ฟาร์มหนัก — สู้ในหอคอยเกิน 300 ศึกในวันเดียว',
  farm_marathon: 'ฟาร์มมาราธอน — สู้ในหอคอยไม่เว้นเกิน 10 นาทีต่อเนื่อง 6 ชั่วโมง',
  market_pair: 'ตลาด: ซื้อขายกับคู่เดิมบ่อย', market_price: 'ตลาด: ราคาผิดปกติ', market_same_ip: 'ตลาด: ซื้อขายระหว่างบัญชี IP เดียวกัน',
  hire_pair: 'รับจ้าง: จ้างกับคู่เดิมบ่อย', hire_same_ip: 'รับจ้าง: ว่าจ้างระหว่างบัญชี IP เดียวกัน',
  hire_forfeit_pair: 'ป้ายประกาศ: คู่เดิมเสียเงินประกันให้กัน 2 ครั้งขึ้นไปใน 7 วัน (สละงาน/ไม่เริ่ม/แพ้)',
};
const signalName = (k: unknown) => SIGNAL_TH[String(k)] ?? String(k);
async function farm() {
  const r = await api<{ signals: Row[] }>('GET', '/admin/farm');
  show(
    el('h2', {}, 'สัญญาณฟาร์มหอคอย (บันทึกอย่างเดียว ไม่ได้ระงับบัญชีอัตโนมัติ)'),
    el('p.dim', {}, 'ฟาร์มหนัก = เกิน 300 ศึกต่อวัน (วันเริ่ม 06:00) • ฟาร์มมาราธอน = มีศึกทุกช่วง 10 นาทีต่อเนื่อง 6 ชั่วโมง • ศึกจบเร็วผิดปกติ = เร็วกว่า 4 เท่าของเวลาจริง ศึกนั้นไม่จ่ายรางวัล'),
    table(['เวลา', 'บัญชี', 'ชนิด', 'รายละเอียด'], r.signals.map(x => el('tr', {}, el('td', {}, when(x.ts as number)),
      el('td', {}, x.account_id ? el('a.click', { onclick: () => { account(x.account_id as string).catch(fail); } }, String(x.name ?? short(x.account_id))) : '—'),
      el('td', {}, signalName(x.kind)), el('td.dim', {}, String(x.detail ?? ''))))));
}

// ------------------------------------------------------------------ น่าสงสัย (server/src/adminPanel.ts suspects)
interface IpGroup { ipHash: string; accounts: number; newest: number; banned: number; ipBanned: boolean; list: { id: string; name: string; banned: number; createdAt: number }[] }
interface SusAcc { id: string; name: string; banned: boolean; n24: number; n7: number; kinds: Record<string, { n24: number; n7: number }> }
async function suspects() {
  const r = await api<{ groups: IpGroup[]; accounts: SusAcc[] }>('GET', '/admin/suspects');
  show(
    el('h2', {}, 'IP ที่มีหลายบัญชี (ตั้งแต่ 3 บัญชีขึ้นไป)'),
    el('p.dim', {}, 'ระบบเก็บเฉพาะแฮชของ IP ไม่เก็บ IP จริง • บ้านเดียวกัน โรงเรียน หรือเครือข่ายมือถือก็ใช้ IP ร่วมกันได้ ดูประกอบกับสัญญาณก่อนระงับ'),
    table(['รหัส IP (แฮช)', 'จำนวนบัญชี', 'ถูกระงับ', 'บัญชีใหม่สุด', 'บัญชี (สูงสุด 10)', ''], r.groups.map(g => el('tr', {},
      el('td.dim', {}, g.ipHash), el('td', {}, g.accounts), el('td', {}, g.banned), el('td', {}, when(g.newest)),
      el('td.wrap', {}, ...g.list.flatMap(a => [el('a.click', { onclick: () => { account(a.id).catch(fail); } }, a.name), a.banned ? el('span.tag.r', {}, 'ระงับ') : null, ' '])),
      el('td', {}, g.ipBanned ? el('span.tag.r', {}, 'IP ถูกระงับ') : null,
        g.ipBanned ? el('button', { onclick: () => ipAct(g.ipHash, 'unban', {}, () => go('suspects')) }, 'ปลดระงับ IP')
          : el('button.bad', { onclick: () => {
            const reason = prompt(`เหตุผลที่ระงับ IP นี้ (${g.accounts} บัญชีบน IP นี้จะเข้าเกมไม่ได้)`);
            if (reason?.trim()) ipAct(g.ipHash, 'ban', { reason: reason.trim() }, () => go('suspects'));
          } }, 'ระงับ IP'))))),
    el('h2', {}, 'บัญชีที่มีสัญญาณผิดปกติมากสุด'),
    table(['บัญชี', '24 ชม.', '7 วัน', 'แยกตามชนิด (24 ชม. / 7 วัน)', 'สถานะ'], r.accounts.map(a => el('tr.click', { onclick: () => { account(a.id).catch(fail); } },
      el('td', {}, a.name, el('span.dim', {}, ` ${short(a.id)}`)), el('td', {}, a.n24), el('td', {}, a.n7),
      el('td', {}, Object.entries(a.kinds).map(([k, v]) => `${signalName(k)}: ${v.n24} / ${v.n7}`).join(' • ')),
      el('td', {}, a.banned ? el('span.tag.r', {}, 'ระงับ') : el('span.tag.g', {}, 'ปกติ'))))));
}

// ------------------------------------------------------------------ คูปอง (server/src/coupons.ts)
interface Coupon { id: number; code: string; title: string; body: string; res: Record<string, number>; items?: GiftItem[]; maxUses: number; used: number; startsAt: number | null; expiresAt: number | null; newAccountsDays: number | null; enabled: boolean; createdAt: number }
const resLine = (r: Record<string, number>) => Object.entries(r).map(([k, n]) => `${RES_NAME[k] ?? k} ${n.toLocaleString('en-US')}`).join(', ');
const dtLocal = (v: string) => (v ? new Date(v).getTime() : null);
function couponForm(keys: readonly string[]): HTMLElement {
  const code = el('input', { placeholder: 'โค้ด A-Z 0-9 (4-24 ตัว) เว้นว่าง = สุ่ม', size: 28, maxLength: 24 }) as HTMLInputElement;
  const title = el('input', { placeholder: 'หัวเรื่องจดหมาย', size: 30, maxLength: 120 }) as HTMLInputElement;
  const body = el('textarea', { rows: 2, maxLength: 1000, placeholder: 'ข้อความในจดหมาย' }) as HTMLTextAreaElement;
  const nums = keys.map(k => [k, el('input', { type: 'number', min: 0, placeholder: k, style: 'width:110px' }) as HTMLInputElement] as const);
  const maxUses = el('input', { type: 'number', min: 0, value: '0', style: 'width:90px' }) as HTMLInputElement;
  const starts = el('input', { type: 'datetime-local' }) as HTMLInputElement;
  const ends = el('input', { type: 'datetime-local' }) as HTMLInputElement;
  const young = el('input', { type: 'number', min: 1, placeholder: 'วัน', style: 'width:80px' }) as HTMLInputElement;
  const out = el('span.dim');
  const gifts = giftPicker();
  return el('div', {}, el('div.row', {}, code, title), body, el('div.row', {}, ...nums.map(([, i]) => i)), gifts.node,
    el('div.row', {}, el('span.dim', {}, 'ใช้ได้กี่ครั้ง (0 = ไม่จำกัด)'), maxUses, el('span.dim', {}, 'เริ่ม'), starts, el('span.dim', {}, 'หมดอายุ'), ends, el('span.dim', {}, 'เฉพาะบัญชีอายุไม่เกิน'), young),
    el('p.dim', {}, 'ทุกบัญชีใช้ได้โค้ดละ 1 ครั้งเสมอ • ของจะเข้าจดหมายระบบให้ผู้เล่นกดรับ • บันทึกใน ledger (faucet coupon) และ admin_log'),
    el('div.row', {}, el('button.on', { onclick: () => {
      const res: Record<string, number> = {};
      for (const [k, i] of nums) { const n = Math.floor(Number(i.value)); if (n > 0) res[k] = n; }
      const items = gifts.read();
      if (!title.value.trim() || (!Object.keys(res).length && !items.length)) { out.textContent = 'ต้องมีหัวเรื่องและของแนบอย่างน้อย 1 อย่าง'; return; }
      const payload = { code: code.value.trim(), title: title.value.trim(), body: body.value, res, items, maxUses: Math.max(0, Math.floor(Number(maxUses.value)) || 0),
        startsAt: dtLocal(starts.value), expiresAt: dtLocal(ends.value), newAccountsDays: young.value ? Math.floor(Number(young.value)) : null };
      if (!confirm(`สร้างคูปอง "${payload.title}" ของแนบ ${[resLine(res), giftLine(items)].filter(Boolean).join(' + ')}?`)) return;
      api<{ coupon: Coupon }>('POST', '/admin/coupons', payload).then(r => { out.textContent = `สร้างแล้ว: ${r.coupon.code}`; go('coupons'); }, e => { out.textContent = (e as Fail).message; });
    } }, 'สร้างคูปอง'), out));
}
async function coupons() {
  const r = await api<{ rows: Coupon[]; resKeys: string[] }>('GET', '/admin/coupons');
  const detail = el('div');
  const redeems = (c: Coupon) => api<{ rows: { account: string; name: string; ts: number; ipHash: string | null }[] }>('GET', `/admin/coupons/${c.id}/redeems`).then(x => {
    detail.replaceChildren(el('h2', {}, `ผู้ใช้โค้ด ${c.code} (${x.rows.length})`),
      table(['เวลา', 'ผู้เล่น', 'รหัส IP (แฮช)'], x.rows.map(o => el('tr', {}, el('td', {}, when(o.ts)),
        el('td', {}, el('a.click', { onclick: () => { account(o.account).catch(fail); } }, o.name), el('span.dim', {}, ` ${short(o.account)}`)), el('td.dim', {}, o.ipHash ?? '—')))));
  }, e => alert((e as Fail).message));
  show(
    el('h2', {}, 'คูปองทั้งหมด'),
    table(['โค้ด', 'หัวเรื่อง', 'ของแนบ', 'ใช้แล้ว', 'ช่วงเวลา', 'เฉพาะบัญชีใหม่', 'สถานะ', ''], r.rows.map(c => el('tr', {},
      el('td', {}, el('span.code.small', {}, c.code)), el('td', {}, c.title), el('td', {}, [resLine(c.res), giftLine(c.items ?? [])].filter(Boolean).join(' + ')), el('td', {}, `${c.used}${c.maxUses ? ` / ${c.maxUses}` : ' (ไม่จำกัด)'}`),
      el('td.dim', {}, c.startsAt || c.expiresAt ? `${c.startsAt ? when(c.startsAt) : '…'} – ${c.expiresAt ? when(c.expiresAt) : '…'}` : 'ไม่จำกัด'),
      el('td', {}, c.newAccountsDays ? `อายุไม่เกิน ${c.newAccountsDays} วัน` : '—'),
      el('td', {}, c.enabled ? el('span.tag.g', {}, 'เปิด') : el('span.tag.r', {}, 'ปิด')),
      el('td', {}, el('button', { onclick: () => { void redeems(c); } }, 'ดูผู้ใช้'),
        el(c.enabled ? 'button.bad' : 'button', { onclick: () => {
          if (!confirm(`${c.enabled ? 'ปิด' : 'เปิด'}คูปอง ${c.code}?`)) return;
          api('POST', `/admin/coupons/${c.id}/${c.enabled ? 'disable' : 'enable'}`, {}).then(() => go('coupons'), e => alert((e as Fail).message));
        } }, c.enabled ? 'ปิด' : 'เปิด'))))),
    detail,
    el('h2', {}, 'สร้างคูปองใหม่'), couponForm(r.resKeys));
}

// ------------------------------------------------------------------ ผู้เล่นกลับมา (server/src/adminPanel.ts retention)
interface Retention {
  date: string; days: number; trackedSince: string | null; dau: { day: number; date: string; n: number }[];
  cohorts: { day: number; date: string; size: number; d1: number | null; d3: number | null; d7: number | null; d14: number | null }[];
  regulars: { id: string; name: string; days: number; lastDate: string; floor: number | null }[];
}
let retDays = 30;
async function returning() {
  const r = await api<Retention>('GET', `/admin/retention?days=${retDays}`);
  const sel = el('select', { onchange: (e: Event) => { retDays = Number((e.target as HTMLSelectElement).value); go('returning'); } },
    ...[7, 14, 30, 60, 90].map(n => el('option', { value: n, selected: n === retDays }, `${n} วัน`))) as HTMLSelectElement;
  const max = Math.max(1, ...r.dau.map(d => d.n));
  const pct = (n: number | null, size: number) => (n === null ? el('span.dim', {}, 'ยังไม่ถึงวัน') : el('span', {}, `${n} `, el('span.dim', {}, `(${size ? Math.round(n * 100 / size) : 0}%)`)));
  show(
    el('div.row', {}, el('span.dim', {}, 'ย้อนหลัง'), sel, el('span.dim', {}, `วันนี้ (เริ่ม 06:00) = ${r.date} • ${r.trackedSince ? `เริ่มนับกิจกรรมตั้งแต่ ${r.trackedSince}` : 'ยังไม่มีข้อมูลกิจกรรม'}`)),
    el('p.dim', {}, 'นับจากคำขอที่ล็อกอินแล้ว 1 แถวต่อบัญชีต่อวัน (วันเริ่ม 06:00 เวลาไทย) • ข้อมูลก่อนวันที่เริ่มนับจะว่าง ไม่ใช่ศูนย์จริง'),
    el('h2', {}, 'ผู้เล่นต่อวัน (DAU)'),
    el('div.scroll', {}, el('table', {}, el('tr', {}, el('th', {}, 'วัน'), el('th', {}, 'บัญชีที่เล่น'), el('th', {}, '')),
      ...[...r.dau].reverse().map(d => el('tr', {}, el('td', {}, d.date), el('td', {}, d.n), el('td', {}, el('span.bar', { style: `width:${Math.round(d.n * 220 / max)}px` })))))),
    el('h2', {}, 'กลุ่มผู้สมัครรายวัน — กลับมาเล่นในวันที่ 1 / 3 / 7 / 14 หลังวันสมัคร'),
    table(['วันที่สมัคร', 'จำนวนที่สมัคร', 'วันที่ 1', 'วันที่ 3', 'วันที่ 7', 'วันที่ 14'], r.cohorts.map(c => el('tr', {}, el('td', {}, c.date), el('td', {}, c.size),
      el('td', {}, pct(c.d1, c.size)), el('td', {}, pct(c.d3, c.size)), el('td', {}, pct(c.d7, c.size)), el('td', {}, pct(c.d14, c.size))))),
    el('h2', {}, 'กลับมาเล่นซ้ำ — เล่นอย่างน้อย 3 วันใน 7 วันล่าสุด'),
    table(['ผู้เล่น', 'เล่นกี่วัน (ใน 7 วัน)', 'ล่าสุด', 'ชั้นสูงสุด'], r.regulars.map(p => el('tr.click', { onclick: () => { account(p.id).catch(fail); } },
      el('td', {}, p.name, el('span.dim', {}, ` ${short(p.id)}`)), el('td', {}, p.days), el('td', {}, p.lastDate), el('td', {}, p.floor ?? '—')))));
}

go('overview');
