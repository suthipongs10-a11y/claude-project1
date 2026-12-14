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
async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const h: Record<string, string> = {};
  const t = token();
  if (t) h.authorization = `Bearer ${t}`;
  if (body !== undefined) h['content-type'] = 'application/json';
  let r: Response;
  try { r = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'same-origin' }); }
  catch { throw new Fail(0, 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'); }
  const data = await r.json().catch(() => undefined) as { message?: string } | undefined;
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
const when = (t: number | null | undefined) => (t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'เมื่อสักครู่' : m < 60 ? `${m} นาทีก่อน` : m < 1440 ? `${Math.round(m / 60)} ชม.ก่อน` : `${Math.round(m / 1440)} วันก่อน`; };

const root = document.getElementById('adm')!;
const view = el('main');
type Tab = 'overview' | 'accounts' | 'support' | 'market' | 'shop' | 'farm' | 'log';
const TABS: [Tab, string][] = [['overview', 'ภาพรวม'], ['accounts', 'บัญชีผู้เล่น'], ['support', 'ข้อความจากผู้เล่น'], ['market', 'ตลาด/จ้าง'], ['shop', 'ใบสั่งซื้อ'], ['farm', 'ฟาร์มหอคอย'], ['log', 'บันทึกผู้ดูแล']];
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
function go(t: Tab) { tab = t; shell(); show(el('p.dim', {}, 'กำลังโหลด…')); ({ overview, accounts, support, market, shop, farm, log })[t]().catch(fail); }

async function overview() {
  const o = await api<Record<string, number | string | boolean>>('GET', '/admin/overview');
  const card = (label: string, v: unknown) => el('div.card', {}, el('b', {}, String(v)), el('span.dim', {}, label));
  show(el('div.cards', {},
    card('บัญชีทั้งหมด', o.accounts), card('ผูก Google แล้ว', o.linked), card('มีโปรไฟล์ออนไลน์', o.online),
    card('เล่นใน 24 ชม.', o.active24h), card('เล่นใน 7 วัน', o.active7d), card('บัญชีใหม่ 24 ชม.', o.new24h),
    card('ถูกระงับ', o.banned), card('ข้อความรอตอบ', o.supportWaiting)),
  el('p.dim', {}, `รุ่นที่ลงอยู่: ${o.version} • Google login: ${o.googleOn ? 'เปิด' : 'ปิด (ยังไม่ได้ตั้ง GOOGLE_CLIENT_ID)'}`));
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

async function account(id: string) {
  const a = await api<{ account: { id: string; kind: string; created_at: number; last_seen: number; banned: number; ban_reason: string | null }; name: string; isAdmin: boolean; sessions: number;
    identities: { provider: string; email: string | null; name: string | null; created_at: number }[]; profile: Record<string, unknown> | null; commands: unknown; signals: unknown[]; sameIp: unknown[]; ipBanned: boolean; support: Msg[] }>('GET', `/admin/accounts/${id}`);
  await api('GET', `/admin/support/${id}`).catch(() => undefined); // opening the account marks its messages as read
  const again = () => { account(id).catch(fail); };
  const act = (path: string, body: unknown, ok: (r: unknown) => void = again) => { api('POST', `/admin/accounts/${id}/${path}`, body).then(ok, e => alert((e as Fail).message)); };
  const codeOut = el('div');
  show(el('div.row', {}, el('button', { onclick: () => go('accounts') }, '← รายชื่อบัญชี')),
    el('h2', {}, a.name, ' ', a.account.banned ? el('span.tag.r', {}, 'ระงับ') : el('span.tag.g', {}, 'ปกติ'), a.isAdmin ? el('span.tag.y', {}, 'ผู้ดูแล') : null),
    el('p.dim', {}, `รหัสบัญชี ${a.account.id}`),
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
      } }, 'สร้างรหัสย้ายเครื่อง')),
    codeOut,
    el('h2', {}, 'ข้อความกับทีมงาน'), threadView(a.support), replyBox(id, again),
    el('h2', {}, 'ข้อมูลเกม'), el('pre', {}, JSON.stringify({ profile: a.profile, commands: a.commands, signals: a.signals, sameIp: a.sameIp, ipBanned: a.ipBanned }, null, 2)));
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
function mailForm(): HTMLElement {
  const to = el('input', { placeholder: 'รหัสบัญชี หรือ all = ทุกบัญชีออนไลน์', size: 36 }) as HTMLInputElement;
  const title = el('input', { placeholder: 'หัวเรื่อง', size: 36, maxLength: 120 }) as HTMLInputElement;
  const body = el('textarea', { rows: 3, maxLength: 2000, placeholder: 'ข้อความ' }) as HTMLTextAreaElement;
  const keys = ['gold', 'shards', 'crystals', 'expCrystals', 'ore', 'fateStones', 'bossCore', 'recallSeals', 'oreRare', 'oreStar', 'smithCharm', 'arenaCoin'];
  const nums = keys.map(k => [k, el('input', { type: 'number', min: 0, placeholder: k, style: 'width:110px' }) as HTMLInputElement] as const);
  const out = el('span.dim');
  return el('div', {}, el('div.row', {}, to, title), body, el('div.row', {}, ...nums.map(([, i]) => i)),
    el('p.dim', {}, 'ของที่แนบคือของที่สร้างขึ้นใหม่ (faucet) — ถูกบันทึกใน ledger และ admin_log ทุกครั้ง'),
    el('div.row', {}, el('button.on', { onclick: () => {
      const res: Record<string, number> = {};
      for (const [k, i] of nums) { const n = Math.floor(Number(i.value)); if (n > 0) res[k] = n; }
      const target = to.value.trim();
      if (!target || !title.value.trim()) { out.textContent = 'ต้องมีผู้รับและหัวเรื่อง'; return; }
      if (!confirm(`ส่งจดหมาย "${title.value.trim()}" ถึง ${target === 'all' ? 'ทุกบัญชีออนไลน์' : target}${Object.keys(res).length ? ` พร้อมของ ${JSON.stringify(res)}` : ''}?`)) return;
      api<{ sent: number }>('POST', '/admin/mail', { to: target, title: title.value.trim(), body: body.value, res }).then(r => { out.textContent = `ส่งแล้ว ${r.sent} ฉบับ`; }, e => { out.textContent = (e as Fail).message; });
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

go('overview');
