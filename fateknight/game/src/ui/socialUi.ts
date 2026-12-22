/**
 * กระดานอันดับหอคอย + แชทโลก (docs/HUB_FEATURES_TH.md; server/src/social.ts).
 *
 * Placement: the tab rail already holds 9 tabs (it fills a phone held sideways), so the board is a top-bar
 * button (🏆) that opens a full panel, and the chat is a small dock in the bottom-right corner that opens a side
 * panel. Neither shows during a battle (the dock hides with the hub overlay) and the closed dock is one 44 px
 * button.
 *
 * Board: highest tower floor, ties to whoever reached it first; top 50 plus the player's own rank. Online it is
 * the server's table (only floors won on the server count; cached for a minute). Offline there is no other player,
 * so it shows the player among the arena's generated players — labelled as an offline sample, never as real.
 *
 * Chat: online only. Polls every CHAT_POLL.open ms while open, every CHAT_POLL.closed ms (a cheap peek) while
 * closed for the unread badge, nothing while the page is hidden. Text is always put on screen as text, never HTML.
 * Report and block are on every message; the block list is this device's.
 */
import { LOCALE } from '../i18n';
import { LEAGUES } from '../core/arena';
import { offlineBoard } from '../game/towerBoard';
import { CLASSES } from '../core/data';
import { chatPost, chatRead, chatReport, fetchBoard, socialOnline, type BoardReply, type ChatMsg, type TowerRow } from '../net/social';
import { leagueBadge } from './arenaUi';
import { artOr, idleSprite, K, setUiPrefs, uiPrefs, type HubHost } from './hubKit';
import { titleFor } from './tourneyUi';
import { avatarEl } from './portrait';
import { FEED, feedAdd, feedDrop, feedPrune, partsOf, type FeedLine } from './chatFeed';

/** the fight's knight cards end about here (share of the picture's height; scenes/BattleHud.ts) */
const CARDS_END = 0.22;
/** closed: the dock also feeds the on-screen lines, so it asks for new messages (a cheap `since` read) about as often as a line lives */
export const CHAT_POLL = { open: 5_000, closed: 5_000 } as const;
const CHAT_MAX = 200;

// ------------------------------------------------------------------ board
export function boardButton(host: HubHost): HTMLElement {
  return K.h('button.hub-topbtn', { 'data-guide': 'board', title: 'กระดานอันดับหอคอย', onclick: () => void openBoard(host) },
    K.h('span.hub-ico.trophy', {}, '🏆'), K.h('span.hub-toplabel', {}, 'อันดับ'));
}

const when = (t: number) => new Date(t).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });

/** the figure on a podium step: the player's profile picture (as that knight's idle art) when one is set, else the strongest knight */
function podiumKnight(r: TowerRow | undefined, place: number): HTMLElement {
  const cls = r?.avatar && CLASSES[r.avatar] ? r.avatar : r?.knight && CLASSES[r.knight.classId] ? r.knight.classId : undefined;
  return cls ? idleSprite(CLASSES[cls].sprite, place === 1 ? 112 : 92) : K.h('div.pd-empty', {}, '—');
}

function podium(rows: TowerRow[]): HTMLElement {
  const spot = (r: TowerRow | undefined, place: 1 | 2 | 3) => K.h(`div.pd-spot.pd-${place}`, {},
    podiumKnight(r, place),
    K.h('div.pd-step', {},
      artOr(`board_trophy_${place}`, 'pd-trophy', String(place)),
      K.h('b.pd-name', { title: r?.name ?? '' }, r?.name ?? 'ว่าง'),
      r ? titleFor(r.you, r.title) : null,
      r ? K.h('span.pd-floor', {}, `ชั้น ${r.floor}`) : null,
      r?.knight ? K.h('span.pd-k.dim', {}, `${r.knight.name.split(' ')[0]} Lv.${r.knight.level}`) : null));
  return K.h('div.podium', {}, artOr('board_podium', 'pd-bg'), spot(rows[1], 2), spot(rows[0], 1), spot(rows[2], 3));
}

function rowEl(r: TowerRow): HTMLElement {
  return K.h('div.bd-row' + (r.you ? '.you' : ''), {},
    K.h('span.bd-rank', {}, `#${r.rank}`),
    r.league !== undefined ? leagueBadge(r.league, 20) : K.h('span.bd-nolg'),
    K.h('span.bd-name', {}, r.avatar ? avatarEl(r.avatar, 22) : null, r.name, r.you ? K.h('span.tag.ok', {}, 'คุณ') : null, titleFor(r.you, r.title)),
    K.h('span.bd-floor', {}, `ชั้น ${r.floor}`),
    K.h('span.bd-at.dim', {}, when(r.at)));
}

export async function openBoard(host: HubHost) {
  let data: BoardReply | undefined, err = '';
  const online = socialOnline();
  const view = () => K.h('div.board', {},
    K.h('h2', {}, 'กระดานอันดับหอคอย'),
    online ? K.h('div.dim', {}, 'อันดับชั้นสูงสุดที่ชนะบนเซิร์ฟเวอร์ • เท่ากันใครถึงก่อนอยู่หน้า • อัปเดตทุก 1 นาที')
      : K.h('div.bd-sample', {}, '⚠ ตัวอย่างออฟไลน์: ผู้เล่นอื่นในตารางนี้เป็นผู้เล่นจำลองจากอารีน่า ไม่ใช่ผู้เล่นจริง — อันดับจริงใช้ได้เมื่อเชื่อมต่อเซิร์ฟเวอร์'),
    err ? K.h('div.red', {}, err) : null,
    !data ? K.h('div.dim', { style: 'padding:20px' }, 'กำลังโหลด…') : K.h('div', {},
      podium(data.top),
      data.me && data.me.rank > 50 ? K.h('div.bd-me', {}, 'อันดับของคุณ', rowEl(data.me)) : !data.me ? K.h('div.dim.bd-me', {}, online ? 'ยังไม่มีอันดับ — ชนะการต่อสู้ในหอคอยบนเซิร์ฟเวอร์เพื่อขึ้นกระดาน' : 'ยังไม่มีอันดับ — ปีนหอคอยชั้นแรกก่อน') : null,
      K.h('div.bd-list', {}, ...data.top.map(rowEl))));
  host.openModal(view);
  if (!online) { data = offlineBoard(host.p); host.openModal(view); return; }
  const r = await fetchBoard();
  if (r.ok && r.body) data = r.body; else { err = r.body?.message ?? 'โหลดกระดานไม่สำเร็จ (ออฟไลน์?)'; data = { at: Date.now(), top: [], me: null }; }
  host.openModal(view);
}

// ------------------------------------------------------------------ chat dock
interface ChatState {
  open: boolean; since: number; dt: number; msgs: ChatMsg[]; last: number; seen: number;
  canPost?: boolean; why?: string; err?: string; sending?: boolean; timer?: ReturnType<typeof setTimeout>;
  menu?: number; draft: string;
  /** the on-screen lines (closed dock only) */
  feed: FeedLine[];
}
const S: ChatState = { open: false, since: 0, dt: 0, msgs: [], last: 0, seen: 0, draft: '', feed: [] };
let dock: HTMLElement | undefined;
let feedBox: HTMLElement | undefined;
const feedEls = new Map<number, HTMLElement>();
let H: HubHost;

const blocked = () => new Set(uiPrefs().blocked ?? []);
const hhmm = (t: number) => new Date(t).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
const cid = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);

export function mountChatDock(host: HubHost) {
  H = host;
  if (dock) return;
  const prefs = uiPrefs();
  S.seen = prefs.chatSeen ?? 0;
  S.open = !!prefs.chatOpen && socialOnline();
  dock = K.h('div.chat-dock.fk', { 'data-guide': 'chat' });
  feedBox = K.h('div.chat-feed.fk', { 'aria-live': 'off' });
  document.body.append(dock, feedBox);
  setInterval(tickFeed, 1_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(0); });
  trackViewport();
  drawDock();
  schedule(500);
}

function schedule(ms: number) {
  clearTimeout(S.timer);
  if (!socialOnline()) return;
  S.timer = setTimeout(() => void poll(), ms);
}

async function poll() {
  if (document.hidden) return; // resumes on visibilitychange
  if (S.open) {
    const r = await chatRead(S.since, S.dt);
    if (r.ok && r.body) {
      const b = r.body;
      S.err = undefined;
      if (b.me) { S.canPost = b.me.canPost; S.why = b.me.why; }
      if (!S.since) S.msgs = b.msgs; else S.msgs.push(...b.msgs);
      // the panel is open but a fight covers it: the lines still float over the fight
      S.feed = feedDrop(S.feed, b.del);
      if (!panelShown()) S.feed = feedAdd(S.feed, b.msgs, { now: Date.now(), serverNow: b.now, blocked: blocked() });
      drawFeed();
      if (b.del.length) { const d = new Set(b.del); S.msgs = S.msgs.filter(m => !d.has(m.id)); }
      S.msgs = S.msgs.slice(-200);
      S.since = b.last; S.last = Math.max(S.last, b.last); S.dt = b.now;
      markSeen();
      drawDock(b.msgs.length > 0);
    } else { S.err = r.status === 0 ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' : r.body?.message ?? 'โหลดแชทไม่สำเร็จ'; drawDock(); }
    schedule(CHAT_POLL.open);
  } else {
    // closed: new messages only (`since`), for the unread dot and the on-screen lines
    const r = await chatRead(S.since, S.dt);
    if (r.ok && r.body && !S.open) {
      const b = r.body;
      if (b.me) { S.canPost = b.me.canPost; S.why = b.me.why; }
      S.since = b.last; S.last = Math.max(S.last, b.last); S.dt = b.now;
      S.feed = feedDrop(S.feed, b.del);
      S.feed = feedAdd(S.feed, b.msgs, { now: Date.now(), serverNow: b.now, blocked: blocked() });
      drawFeed();
      drawDock();
    }
    schedule(CHAT_POLL.closed);
  }
}

function markSeen() { if (S.last > S.seen) { S.seen = S.last; setUiPrefs({ chatSeen: S.seen }); } }

function toggle(open: boolean) {
  S.open = open;
  setUiPrefs({ chatOpen: open });
  if (open) { S.since = 0; S.dt = 0; S.feed = []; markSeen(); }
  drawDock();
  drawFeed();
  if (open) schedule(0); else schedule(CHAT_POLL.closed);
}

async function send(input: HTMLInputElement) {
  const text = input.value.trim();
  if (!text || S.sending) return;
  S.sending = true;
  const r = await chatPost(text, cid());
  S.sending = false;
  if (r.ok && r.body) { S.draft = ''; input.value = ''; schedule(0); }
  else H.toast(r.body?.message ?? 'ส่งไม่สำเร็จ', true);
  drawDock();
}

function msgEl(m: ChatMsg): HTMLElement {
  if (m.sys) return K.h('div.cm.sys', {}, K.h('span.cm-t', {}, hhmm(m.t)), K.h('span.cm-text', {}, ...partSpans(m)));
  const actions = S.menu === m.id && !m.mine ? K.h('div.cm-menu', {},
    K.h('button', { onclick: () => void report(m) }, '⚑ รายงาน'),
    K.h('button', { onclick: () => { setUiPrefs({ blocked: [...blocked(), m.from] }); S.menu = undefined; H.toast(`บล็อก ${m.name} แล้ว (เฉพาะเครื่องนี้)`); drawDock(); } }, '⊘ บล็อก'),
    K.h('button', { onclick: () => { S.menu = undefined; drawDock(); } }, 'ปิด')) : null;
  return K.h('div.cm' + (m.mine ? '.mine' : ''), {},
    K.h('div.cm-h', {},
      m.avatar ? avatarEl(m.avatar, 22) : null,
      m.league !== undefined ? leagueBadge(m.league, 16) : null,
      K.h('button.cm-name', { title: m.mine ? '' : 'รายงาน / บล็อก', style: m.league !== undefined ? `--lc:${LEAGUES[m.league]?.col ?? '#ccc'}` : '', onclick: () => { if (!m.mine) { S.menu = S.menu === m.id ? undefined : m.id; drawDock(); } } }, m.name),
      titleFor(m.mine, m.title),
      K.h('span.cm-t', {}, hhmm(m.t))),
    K.h('div.cm-text', {}, m.text), // a text node: whatever was typed is never parsed as HTML
    actions);
}

/** the pieces of a system line as coloured spans: text nodes only (textContent), whatever the server sent */
function partSpans(m: ChatMsg): HTMLElement[] {
  return partsOf(m).map(x => { const e = document.createElement('span'); e.className = `cp-${/^(who|boss|floor)$/.test(x.k) ? x.k : 'plain'}`; e.textContent = x.t; return e; });
}

// ------------------------------------------------------------------ on-screen lines
/** the open panel is really on screen (hub.css hides it during a fight) */
const panelShown = () => S.open && !!dock?.getClientRects().length;

/** a line: avatar, coloured name, text (a structured system line keeps its colours). It never takes a tap: whatever is under it still works */
function feedLine(m: ChatMsg): HTMLElement {
  const lc = m.league !== undefined ? LEAGUES[m.league]?.col : undefined;
  return m.sys
    ? K.h('div.cf-line.sys', {}, K.h('span.cf-text', {}, ...partSpans(m)))
    : K.h('div.cf-line', {}, m.avatar ? avatarEl(m.avatar, 20) : avatarEl(undefined, 20),
      K.h('span.cf-text', {}, K.h('b.cf-name', { style: lc ? `--lc:${lc}` : '' }, m.name), ' ', m.text)); // text nodes: never parsed as HTML
}

function drawFeed() {
  if (!feedBox) return;
  const live = panelShown() || uiPrefs().chatPopOff ? [] : S.feed;
  if (live.length) placeFeed();
  const ids = new Set(live.map(l => l.msg.id));
  for (const [id, el] of feedEls) if (!ids.has(id)) { el.remove(); feedEls.delete(id); }
  for (const l of live) {
    if (feedEls.has(l.msg.id)) continue;
    const el = feedLine(l.msg);
    el.style.setProperty('--ttl', `${FEED.ttl}ms`);
    el.style.setProperty('--fade', `${FEED.fade}ms`);
    feedEls.set(l.msg.id, el);
    feedBox.append(el);
  }
}
/**
 * Where the lines float: under the hub's top bar; over an open window at the very top (its title and close button stay clear);
 * in a fight in the empty band above the picture when there is one (a phone held upright), else under the row of knight cards.
 */
function placeFeed() {
  const bar = document.querySelector('#ui:not(.hidden) > .top')?.getBoundingClientRect();
  let top = 'calc(6px + var(--sat, 0px))';
  if (!document.querySelector('.modal-bg')) {
    if (bar?.height) top = `${Math.round(bar.bottom + 6)}px`;
    else {
      const c = document.querySelector('canvas')?.getBoundingClientRect();
      if (c && c.top > 130) top = `${Math.round(c.top - 120)}px`;
      else if (c) top = `${Math.round(c.top + c.height * CARDS_END)}px`;
    }
  }
  feedBox!.style.setProperty('--cf-top', top);
}
function tickFeed() {
  if (S.feed.length) placeFeed();
  const kept = feedPrune(S.feed, Date.now());
  if (kept !== S.feed) { S.feed = kept; drawFeed(); }
}

async function report(m: ChatMsg) {
  S.menu = undefined;
  const r = await chatReport(m.id, '');
  H.toast(r.body?.message ?? (r.ok ? 'ส่งรายงานแล้ว' : 'รายงานไม่สำเร็จ'), !r.ok);
  drawDock();
}

/** keep --vvt / --vvh at the visual viewport (the part the on-screen keyboard leaves): hub.css sizes the open chat from them */
function trackViewport() {
  const vv = window.visualViewport;
  if (!vv) return;
  const set = () => {
    const st = document.documentElement.style;
    st.setProperty('--vvt', `${Math.round(vv.offsetTop)}px`);
    st.setProperty('--vvh', `${Math.round(vv.height)}px`);
    dock?.classList.toggle('kb', window.innerHeight - vv.height > 120);
    // the keyboard may have scrolled the page under the fixed chat: the newest lines stay in view
    const list = dock?.querySelector('.chat-list');
    if (list && dock?.classList.contains('kb')) list.scrollTop = list.scrollHeight;
  };
  vv.addEventListener('resize', set);
  vv.addEventListener('scroll', set);
  set();
}

function drawDock(scroll = false) {
  if (!dock) return;
  const online = socialOnline();
  const unread = !S.open && S.last > S.seen;
  const btn = K.h('button.chat-btn', { title: 'แชทโลก', 'aria-label': 'แชทโลก', onclick: () => toggle(!S.open) },
    artOr('icon_chat', 'chat-ico', '💬'), unread ? K.h('span.dot.chat-dot', {}, '•') : null);
  if (!S.open) { dock.replaceChildren(btn); dock.classList.remove('open'); return; }
  dock.classList.add('open');
  const hidden = blocked();
  const list = K.h('div.chat-list', {},
    !online ? K.h('div.chat-off', {}, 'ใช้ได้เมื่อเชื่อมต่อเซิร์ฟเวอร์', K.h('div.dim', {}, 'แชทโลกต้องมีบัญชีออนไลน์ — เกมนี้กำลังเล่นแบบออฟไลน์')) : null,
    online && S.err ? K.h('div.red', {}, S.err) : null,
    online && !S.msgs.length && !S.err ? K.h('div.dim.chat-empty', {}, 'ยังไม่มีข้อความ') : null,
    ...S.msgs.filter(m => !hidden.has(m.from)).map(msgEl));
  const input = K.h('input.chat-in', { type: 'text', maxLength: CHAT_MAX, placeholder: online ? (S.canPost === false ? S.why ?? 'ยังส่งข้อความไม่ได้' : 'พิมพ์ข้อความ (สูงสุด 200 ตัวอักษร)') : 'ออฟไลน์', value: S.draft,
    disabled: !online || S.canPost === false,
    oninput: (e: Event) => { S.draft = (e.target as HTMLInputElement).value; count.textContent = `${[...S.draft].length}/${CHAT_MAX}`; },
    onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') void send(e.target as HTMLInputElement); } }) as HTMLInputElement;
  const count = K.h('span.chat-count.dim', {}, `${[...S.draft].length}/${CHAT_MAX}`);
  const panel = K.h('div.chat-panel', {},
    K.h('div.chat-head', {}, artOr('icon_chat', 'chat-ico', '💬'), K.h('b', {}, 'แชทโลก'),
      hidden.size ? K.h('button.chat-unblock', { title: 'ยกเลิกการบล็อกทั้งหมด', onclick: () => { setUiPrefs({ blocked: [] }); drawDock(); } }, `บล็อก ${hidden.size}`) : null,
      K.h('button.chat-unblock.chat-pop', { title: 'ข้อความแชทลอยขึ้นด้านบนจอ', 'aria-pressed': String(!uiPrefs().chatPopOff), onclick: () => { setUiPrefs({ chatPopOff: !uiPrefs().chatPopOff }); drawDock(); } }, uiPrefs().chatPopOff ? 'ข้อความลอย: ปิด' : 'ข้อความลอย: เปิด'),
      K.h('button.chat-x', { title: 'ปิดแชท', onclick: () => toggle(false) }, '✕')),
    list,
    K.h('div.chat-form', {}, input, count, K.h('button.primary.chat-send', { disabled: !online || S.canPost === false || S.sending, onclick: () => void send(input) }, 'ส่ง')),
    K.h('div.chat-rules.dim', {}, 'สุภาพ • ห้ามสแปม/ลิงก์ • แตะชื่อเพื่อรายงานหรือบล็อก'));
  const keep = dock.querySelector('.chat-list');
  const atBottom = !keep || keep.scrollHeight - keep.scrollTop - keep.clientHeight < 40;
  const prevTop = keep?.scrollTop ?? 0;
  const focused = document.activeElement?.classList.contains('chat-in');
  dock.replaceChildren(panel);
  list.scrollTop = scroll && atBottom || !keep ? list.scrollHeight : atBottom ? list.scrollHeight : prevTop;
  if (focused) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}
