/**
 * The player's profile (server/src/profile.ts): a profile picture (any knight class in the collection book, changed
 * freely) and a display name that can be set ONCE, and under them the account (net/ui.ts accountPanel: Google sign-in,
 * move to another device, messages to the team, link status). ONE top-bar button opens the one window; its dot shows
 * the state of the link. Online only: the offline build has no other players and no account, so no button there.
 *
 * Nothing here touches the game profile: the picture and the name live on the account and travel by their own HTTP
 * endpoints (net/social.ts fetchProfile / setProfileName / setProfileAvatar); the panel keeps its own copy of the card.
 */
import { CLASSES } from '../core/data';
import { getAuthority } from '../net/index';
import type { AuthStatus } from '../net/authority';
import { supportUnread } from '../net/account';
import { AUTH_TH, accountPanel, authDot, resetAccountPanel } from '../net/ui';
import { fetchProfile, profileCard, setProfileAvatar, setProfileName, socialOnline, type ProfileReply } from '../net/social';
import { K, type HubHost } from './hubKit';
import type { ModalHost } from '../net/ui';
import { avatarEl } from './portrait';

interface PS { data?: ProfileReply; err: string; busy: boolean; draft: string; confirming: boolean; filter: string; picking: boolean }
const S: PS = { err: '', busy: false, draft: '', confirming: false, filter: '', picking: false };
/** the link to the server and "the team has answered", shown on every drawn button */
let link: AuthStatus | undefined;
let mail = false;
let watching = false;
function watch() {
  const a = getAuthority();
  if (watching || !a) return;
  watching = true;
  link = a.status;
  a.onStatus(s => { link = s; paintButtons(); });
  void supportUnread().then(n => { if (n > 0) { mail = true; paintButtons(); } });
}
let loading = false;

/** ask the server for the card once per page (and after changes); the top-bar buttons already drawn are updated in place */
async function load(): Promise<void> {
  if (loading) return;
  loading = true;
  const r = await fetchProfile();
  loading = false;
  if (r.ok && r.body) { S.data = r.body; S.err = ''; } else if (!S.data) S.err = r.body?.message ?? 'โหลดโปรไฟล์ไม่สำเร็จ';
  paintButtons();
}

function paintButtons() {
  const c = S.data ?? profileCard();
  for (const b of Array.from(document.querySelectorAll<HTMLElement>('.pf-btn'))) fillButton(b, c);
}
function fillButton(b: HTMLElement, c: { name: string | null; avatar: string | null } | undefined) {
  b.replaceChildren(
    K.h('span.hub-ico', {}, c?.avatar && CLASSES[c.avatar] ? avatarEl(c.avatar, 26) : '👤'),
    K.h('span.hub-toplabel', {}, c?.name ?? 'โปรไฟล์'),
    ...(link ? [K.h('i.pf-dot')] : []));
  if (link) b.dataset.s = authDot(link); else delete b.dataset.s;
  if (mail) b.dataset.mail = '1'; else delete b.dataset.mail;
  b.title = `${c?.name ? `โปรไฟล์ของคุณ: ${c.name}` : 'โปรไฟล์และบัญชี'} • รูปและชื่อ • เข้าสู่ระบบด้วย Google • ย้ายเครื่อง • ติดต่อทีมงาน${link ? ` • ${AUTH_TH[link]}` : ''}`;
}

/** the top-bar button (null in the offline build) */
export function profileButton(host: HubHost & ModalHost): HTMLElement | null {
  if (!socialOnline()) return null;
  watch();
  const b = K.h('button.hub-topbtn.pf-btn', { 'data-guide': 'profile', onclick: () => openProfile(host) });
  fillButton(b, S.data ?? profileCard());
  if (!S.data) void load();
  return b;
}

export function openProfile(host: HubHost & ModalHost) {
  S.err = ''; S.confirming = false; S.filter = ''; S.picking = false;
  resetAccountPanel();
  mail = false; // the thread is in this window
  paintButtons();
  const draw = () => host.openModal(view);
  const reload = async () => { await load(); draw(); };
  const pick = async (classId: string) => {
    if (S.busy) return;
    S.busy = true;
    const r = await setProfileAvatar(classId);
    S.busy = false;
    if (r.ok) { host.toast('เปลี่ยนรูปโปรไฟล์แล้ว'); await reload(); } else { S.err = r.body?.message ?? 'เปลี่ยนรูปไม่สำเร็จ'; draw(); }
  };
  const saveName = async () => {
    if (S.busy) return;
    S.busy = true;
    const r = await setProfileName(S.draft);
    S.busy = false;
    S.confirming = false;
    if (r.ok) { S.draft = ''; S.err = ''; host.toast('ตั้งชื่อแล้ว'); await reload(); } else { S.err = r.body?.message ?? 'ตั้งชื่อไม่สำเร็จ'; draw(); }
  };

  const nameForm = (d: ProfileReply): HTMLElement => {
    const len = [...S.draft].length;
    const input = K.h('input.pf-in', { type: 'text', maxLength: d.rules.max, placeholder: `${d.rules.min}-${d.rules.max} ตัวอักษร`, value: S.draft, disabled: S.confirming || S.busy,
      oninput: (e: Event) => { S.draft = (e.target as HTMLInputElement).value; S.err = ''; cnt.textContent = `${[...S.draft].length}/${d.rules.max}`; ok.disabled = [...S.draft].length < d.rules.min; },
      onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !ok.disabled) { S.confirming = true; draw(); } } }) as HTMLInputElement;
    const cnt = K.h('span.dim.pf-cnt', {}, `${len}/${d.rules.max}`);
    const ok = K.h('button.primary', { disabled: len < d.rules.min || S.busy, onclick: () => { S.confirming = true; S.err = ''; draw(); } }, 'ตั้งชื่อ') as HTMLButtonElement;
    return K.h('div.pf-name-form', {},
      K.h('h3', {}, 'ตั้งชื่อผู้เล่น'),
      K.h('div.pf-warn', {}, '⚠ ตั้งชื่อได้ ', K.h('b', {}, 'ครั้งเดียวเท่านั้น'), ' — ตั้งแล้วเปลี่ยนไม่ได้อีก ไม่ว่ากรณีใด คิดให้ดีก่อนยืนยัน'),
      K.h('div.dim', {}, `${d.rules.min}-${d.rules.max} ตัวอักษร • ห้ามช่องว่างหน้า/หลังชื่อ • ห้ามคำไม่สุภาพ ลิงก์ หรือสัญลักษณ์ซ่อน • ห้ามซ้ำกับผู้เล่นอื่น (ไม่สนตัวพิมพ์เล็ก/ใหญ่)`),
      S.confirming
        ? K.h('div.pf-confirm', {},
          K.h('p', {}, 'ยืนยันตั้งชื่อเป็น ', K.h('b.pf-chosen', {}, S.draft), ' ?'),
          K.h('p.red', {}, 'ชื่อนี้จะเปลี่ยนไม่ได้อีก'),
          K.h('div.row', {}, K.h('button.primary', { disabled: S.busy, onclick: () => void saveName() }, 'ยืนยัน ตั้งชื่อนี้ถาวร'),
            K.h('button', { disabled: S.busy, onclick: () => { S.confirming = false; draw(); } }, 'กลับไปแก้')))
        : K.h('div.row.pf-row', {}, input, cnt, ok));
  };

  const account = () => accountPanel(host, draw);
  const close = () => K.h('div.row', { style: 'margin-top:10px' }, K.h('button', { onclick: () => host.closeModal() }, 'ปิด'));
  const view = (): HTMLElement => {
    const d = S.data;
    if (!d) {
      // the card did not load: the account half (sign-in, resync, the team) must still be reachable
      if (!loading && !S.err) void reload();
      return K.h('div.profile', {}, K.h('h2', {}, 'โปรไฟล์และบัญชี'), S.err ? K.h('div.red', {}, S.err) : K.h('div.dim', {}, 'กำลังโหลด…'),
        S.err ? K.h('div.row', {}, K.h('button', { onclick: () => { S.err = ''; void reload(); } }, 'ลองใหม่')) : null,
        account(), close());
    }
    const q = S.filter.trim().toLowerCase();
    const owned = d.owned.filter(id => CLASSES[id]).filter(id => !q || CLASSES[id].nameTh.toLowerCase().includes(q) || id.toLowerCase().includes(q));
    return K.h('div.profile', {},
      K.h('h2', {}, 'โปรไฟล์และบัญชี'),
      K.h('div.pf-head', {},
        K.h('button.pf-face', { title: 'เปลี่ยนรูปโปรไฟล์', 'aria-label': 'เปลี่ยนรูปโปรไฟล์', onclick: () => { S.picking = !S.picking; draw(); } }, avatarEl(d.avatar, 72)),
        K.h('div.pf-id', {},
          K.h('b.pf-name', {}, d.name ?? 'ยังไม่ได้ตั้งชื่อ'),
          K.h('div.dim', {}, d.name ? 'ชื่อนี้ตั้งแล้ว เปลี่ยนไม่ได้' : 'ตอนนี้คนอื่นเห็นชื่อสุ่มของคุณ'),
          K.h('button.pf-pick', { onclick: () => { S.picking = !S.picking; draw(); } }, S.picking ? 'ซ่อนรายการรูป' : d.avatar && CLASSES[d.avatar] ? 'เปลี่ยนรูปโปรไฟล์' : 'เลือกรูปโปรไฟล์'))),
      S.err ? K.h('div.red.pf-err', {}, S.err) : null,
      S.picking ? K.h('div.pf-pickbox', {},
        K.h('div.dim', {}, `เลือกจากอัศวินที่เคยมีในสมุดสะสม (${d.owned.length} ตระกูล) • เปลี่ยนได้ทุกเมื่อ • รูปแสดงในแชท กระดานอันดับ และธงแชมป์`),
        d.owned.length > 12 ? K.h('input.pf-search', { type: 'search', placeholder: 'ค้นหาชื่ออัศวิน', value: S.filter, oninput: (e: Event) => { S.filter = (e.target as HTMLInputElement).value; fillGrid(); } }) : null,
        grid(owned, d.avatar, id => void pick(id))) : null,
      d.canRename ? nameForm(d) : null,
      account(),
      close());
  };
  function fillGrid() {
    const g = document.querySelector('.pf-grid');
    const d = S.data;
    if (!g || !d) return;
    const q = S.filter.trim().toLowerCase();
    g.replaceWith(grid(d.owned.filter(id => CLASSES[id]).filter(id => !q || CLASSES[id].nameTh.toLowerCase().includes(q) || id.toLowerCase().includes(q)), d.avatar, id => void pick(id)));
  }
  draw();
  void load().then(draw);
}

function grid(ids: string[], current: string | null, pick: (id: string) => void): HTMLElement {
  return K.h('div.pf-grid', {}, ...(ids.length ? ids.map(id =>
    K.h('button.pf-cell' + (id === current ? '.on' : ''), { title: CLASSES[id].nameTh, 'aria-label': CLASSES[id].nameTh, 'aria-pressed': id === current ? 'true' : 'false', onclick: () => pick(id) },
      avatarEl(id, 56))) : [K.h('div.dim', {}, 'ไม่พบ')]));
}
