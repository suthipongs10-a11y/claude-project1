/**
 * กิลด์ and ศึกชิงปราสาท (the fifth form of the อารีน่า tab, ui/arenaUi.ts formSwitch), and the castle banner at the
 * tower front. Online only: every call is a server command (server/src/guild.ts, rules in core/guildWar.ts); offline
 * the screen explains that and offers the practice war (ศึกซ้อม: the player's team and two generated allies against a
 * generated guild, nothing saved, no reward, no injury). The fights are shown in the iso scene (app.ts launchGuildWar).
 */
import './guild.css';
import * as GW from '../core/guildWar';
import { GUILD_FIELD } from '../core/field/guildwar';
import { cleanSheet, strongestSheet, teamSnap, type Sheet } from '../game/arena';
import { isoSheetBlock } from '../game/isoArena';
import { healCost, knight, type KnightRec, type Profile } from '../game/profile';
import { teamPower } from '../game/teams';
import { guildChatPost, guildChatRead, type GuildChatMsg } from '../net/social';
import type { ArenaHost, ArenaKit } from './arenaUi';
import { fmtLeft } from './questUi';
import { paintCloth, paintPole, paintShield } from './standard';

export interface GuildHost extends ArenaHost {
  tab: string;
  setTab(id: string): void;
  /** show a guild battle (a replay or a practice) in the iso scene */
  launchGuildWar(m: GW.WarMatchInit): void;
  confirm(msg: string, yes: () => void): void;
  call<T>(cmd: string, args: Record<string, unknown>, local: () => T): Promise<T | undefined>;
  openKnight?(uuid: string): void;
}

let K: ArenaKit;
export const initGuildUi = (kit: ArenaKit) => { K = kit; };
type Mode = 'home' | 'war' | 'chat' | 'hall' | 'list';
const S: { mode: Mode; view?: GuildView; at: number; list?: GW.GuildBrief[]; q: string; busy: boolean; stale: boolean;
  chat: GuildChatMsg[]; chatLast: number; chatAt: number; chatWhy?: string; practiceK: number } =
  { mode: 'home', at: 0, q: '', busy: false, stale: true, chat: [], chatLast: 0, chatAt: 0, practiceK: 0 };
type GuildView = GW.GuildView;
export const guildEnter = () => { S.stale = true; };
const now = () => Date.now();
const offline = (): GW.GuildRet => ({ ok: false, msg: 'กิลด์ใช้ได้เฉพาะเมื่อเล่นออนไลน์' });

function call(host: GuildHost, cmd: string, args: Record<string, unknown>, then?: (r: GW.GuildRet) => void) {
  S.busy = true;
  void host.call<GW.GuildRet>(cmd, args, offline).then(r => {
    S.busy = false;
    // not sent (another command in flight, offline): a read is tried again shortly; an action is left to the player
    if (!r) { if (cmd === 'guildHome' || cmd === 'guildList') setTimeout(() => { S.stale = true; if (host.tab === 'arena') host.render(); }, 1500); return; }
    if (r.view) { S.view = r.view; S.at = now(); paidToast(host, r.view); }
    if (r.list) S.list = r.list;
    if (!r.ok && r.msg) host.toast(r.msg, true);
    else if (r.msg) host.toast(r.msg);
    if (then) then(r); else host.render();
  });
}
function refresh(host: GuildHost) {
  S.stale = false;
  call(host, 'guildHome', {}, () => { if (!S.view?.guild && !S.list) call(host, 'guildList', {}); else host.render(); });
}
function paidToast(host: GuildHost, v: GuildView) {
  if (v.paid?.length) {
    const c = v.paid.reduce((n, x) => n + x.arenaCoin, 0), g = v.paid.reduce((n, x) => n + x.gold, 0);
    host.toast(`${v.paid.map(x => x.why).join(' • ')}: +${c} เหรียญอารีน่า${g ? ` +${g} Gold` : ''}`);
  }
  if (v.injured?.length) host.toast(`บาดเจ็บจาก${GW.WAR.th} ${v.injured.length} คน: ${v.injured.map(x => x.name).join(', ')} (ไม่มีใครตาย)`, true);
}

// ------------------------------------------------------------------ small pieces
const BKK = { timeZone: 'Asia/Bangkok' } as const;
const when = (t: number) => new Date(t).toLocaleString('th-TH', { ...BKK, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const ago = (t: number) => { const m = Math.max(0, Math.floor((now() - t) / 60000)); return m < 5 ? 'ออนไลน์ล่าสุด' : m < 60 ? `${m} นาทีก่อน` : m < 1440 ? `${Math.floor(m / 60)} ชม.ก่อน` : `${Math.floor(m / 1440)} วันก่อน`; };
const cd = (until: number) => K.h('b.gd-cd', { 'data-gcd': String(until) }, fmtLeft(until - now()));
let ticker = 0;
function ensureTicker(host: GuildHost) {
  if (ticker) return;
  ticker = window.setInterval(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-gcd]');
    if (!els.length) { window.clearInterval(ticker); ticker = 0; return; }
    let edge = false;
    els.forEach(e => { const u = Number(e.dataset.gcd); if (u <= now()) edge = true; e.textContent = fmtLeft(u - now()); });
    if (edge && !S.busy && host.tab === 'arena') { S.stale = true; host.render(); }
  }, 1000);
}
/** a guild's emblem: a shield painted by code (the tournament's crests and colours) */
export function emblemEl(e: GW.Emblem | undefined, size: number): HTMLElement {
  const cv = document.createElement('canvas');
  cv.className = 'gd-em';
  cv.style.width = cv.style.height = `${size}px`;
  paintShield(cv, size, GW.emblemHouse(e ?? { s: 7, c1: 0, c2: 0 }));
  return cv;
}
const gname = (g: { name: string; tag: string; emblem?: GW.Emblem }, size = 22) => K.h('span.gd-gn', {}, emblemEl(g.emblem, size), K.h('b', {}, g.name), K.h('span.gd-tag', {}, g.tag));

// ------------------------------------------------------------------ the form
export function guildView(host: GuildHost): HTMLElement {
  if (!host.online) return offlineView(host);
  if (S.stale && !S.busy) queueMicrotask(() => refresh(host));
  ensureTicker(host);
  const v = S.view;
  if (!v) return K.h('div.dim.ar-wait', {}, 'กำลังเปิดหอกิลด์…');
  const tab = (m: Mode, label: string) => K.h('button.ar-st' + (S.mode === m ? '.on' : ''), { onclick: () => { S.mode = m; if (m === 'list') call(host, 'guildList', { q: S.q }); else S.stale = true; host.render(); } }, label);
  const inG = !!v.guild;
  if (!inG && S.mode === 'chat') S.mode = 'home';
  const body = S.mode === 'war' ? warView(host, v) : S.mode === 'chat' && inG ? chatView(host) : S.mode === 'hall' ? hallView(v) : S.mode === 'list' ? listView(host, v) : inG ? myGuildView(host, v) : noGuildView(host, v);
  return K.h('div.ia.gd', {},
    K.h('div.sub-tabs.ar-tabs', {}, tab('home', 'กิลด์'), tab('war', GW.WAR.th), inG ? tab('chat', 'แชท') : null, tab('list', 'รายชื่อ'), tab('hall', 'ทำเนียบ')),
    castleStrip(host, v), body);
}

function offlineView(host: GuildHost): HTMLElement {
  return K.h('div.ia.gd', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'กิลด์และ' + GW.WAR.th),
      K.h('p', {}, 'กิลด์เป็นระบบออนไลน์: สร้างหรือเข้าร่วมกิลด์ ลงทะเบียนทีม แล้วสู้ชิงปราสาททุกวันพุธและอาทิตย์ 21:00 น. (เวลาไทย) — เข้าสู่ระบบออนไลน์เพื่อใช้งาน'),
      K.h('p.dim', {}, 'ระหว่างนี้ลองศึกซ้อมได้: ทีมของคุณกับพันธมิตรจำลอง 2 ทีม ปะทะกิลด์จำลอง 3 ทีม ไม่มีรางวัล ไม่บาดเจ็บ ไม่บันทึกผล')),
    practicePanel(host));
}

function practicePanel(host: GuildHost): HTMLElement {
  const p = host.p;
  const sheet = warSheet(p);
  const why = isoSheetBlock(p, sheet);
  return K.h('div.panel.gd-prac', {},
    K.h('h3', {}, 'ศึกซ้อม'),
    K.h('div.dim', {}, `ใช้ทีม${GW.WAR.th}ของคุณ (พลัง ⚔ ${teamPower(p, sheet).total.toLocaleString('en-US')}) • ไม่มีรางวัล ไม่มีบาดเจ็บ`),
    why ? K.h('div.red', {}, why) : null,
    K.h('button.primary', { disabled: !!why, onclick: () => {
      const m = GW.practiceMatch({ name: 'ทีมของคุณ', snap: teamSnap(p, sheet) }, S.practiceK++, 'fk-practice');
      host.launchGuildWar(m);
    } }, '⚔ เริ่มศึกซ้อม'));
}

/** the castle and who holds it, one line under the sub-tabs */
function castleStrip(host: GuildHost, v: GuildView): HTMLElement {
  const c = v.castle;
  return K.h('div.gd-castle', { onclick: () => proclaim(host, v, false) },
    K.h('span.gd-ci', {}, '🏰'),
    c.gid ? K.h('span', {}, 'ปราสาท: ', gname({ name: c.name!, tag: c.tag!, emblem: c.emblem }, 20), c.since ? K.h('span.dim', {}, ` ตั้งแต่ ${when(c.since)}`) : null)
      : K.h('span.dim', {}, 'ปราสาทว่าง — กิลด์แรกที่ชนะศึกจะได้ครอง'),
    K.h('span.gd-next', {}, warLine(v.war)));
}
function warLine(w: GW.WarCard): HTMLElement {
  const s = w.state;
  return s === 'upcoming' ? K.h('span', {}, 'เปิดลงทะเบียนใน ', cd(w.openAt))
    : s === 'open' ? K.h('span', {}, 'ลงทะเบียน • ปิดใน ', cd(w.lockAt))
    : s === 'locked' ? K.h('span', {}, 'จับสายแล้ว • เริ่มใน ', cd(w.startAt))
    : s === 'running' ? K.h('span', {}, 'กำลังรบ! ผลศึกตัดสินใน ', cd(w.endAt))
    : K.h('span', {}, 'จบแล้ว');
}

// ------------------------------------------------------------------ not in a guild: found one, or join
const draft: { name: string; tag: string; emblem: GW.Emblem; open: boolean } = { name: '', tag: '', emblem: { s: 0, c1: 0, c2: 0 }, open: true };
function noGuildView(host: GuildHost, v: GuildView): HTMLElement {
  return K.h('div.gd-home', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'ยังไม่มีกิลด์'),
      K.h('p.dim', {}, `เข้าร่วมกิลด์จากรายชื่อ หรือก่อตั้งกิลด์ของคุณเอง (ผ่านหอคอยชั้น ${GW.GUILD.minFloor} • ${GW.GUILD.createGold.toLocaleString('en-US')} Gold) • กิลด์ละไม่เกิน ${GW.GUILD.maxMembers} คน`),
      v.cooldownUntil && v.cooldownUntil > now() ? K.h('div.red', {}, 'เพิ่งออกจากกิลด์ — เข้ากิลด์ใหม่ได้ใน ', cd(v.cooldownUntil)) : null,
      K.h('div.row', {}, K.h('button', { onclick: () => { S.mode = 'list'; call(host, 'guildList', { q: S.q }); } }, '🔎 หากิลด์เข้าร่วม'))),
    foundPanel(host, v));
}
function emblemPicker(e: GW.Emblem, onPick: (e: GW.Emblem) => void): HTMLElement {
  const row = (label: string, n: number, key: keyof GW.Emblem, sw: (i: number) => HTMLElement) =>
    K.h('div.gd-pick', {}, K.h('span.dim', {}, label), ...Array.from({ length: n }, (_, i) => K.h('button.gd-sw' + (e[key] === i ? '.on' : ''), { onclick: () => onPick({ ...e, [key]: i }) }, sw(i))));
  return K.h('div.gd-emb', {},
    K.h('div.gd-prev', {}, emblemEl(e, 72)),
    K.h('div', {},
      row('ตรา', GW.EMBLEM_CRESTS.length, 's', i => emblemEl({ ...e, s: i }, 26)),
      row('พื้น', GW.EMBLEM_FIELDS.length, 'c1', i => K.h('i.gd-dot', { style: `background:${GW.EMBLEM_FIELDS[i]}` })),
      row('ขอบ', GW.EMBLEM_TRIMS.length, 'c2', i => K.h('i.gd-dot', { style: `background:${GW.EMBLEM_TRIMS[i]}` }))));
}
function foundPanel(host: GuildHost, v: GuildView): HTMLElement {
  const p = host.p;
  const input = (key: 'name' | 'tag', ph: string, max: number) => K.h('input.gd-in', { value: draft[key], placeholder: ph, maxlength: String(max),
    oninput: (e: Event) => { draft[key] = (e.target as HTMLInputElement).value; } });
  const gold = p.res.gold >= GW.GUILD.createGold;
  return K.h('div.panel.gd-found', {},
    K.h('h3', {}, 'ก่อตั้งกิลด์'),
    K.h('label.gd-f', {}, K.h('span', {}, `ชื่อกิลด์ (${GW.GUILD.name.min}–${GW.GUILD.name.max} ตัว)`), input('name', 'เช่น อัศวินรุ่งอรุณ', GW.GUILD.name.max)),
    K.h('label.gd-f', {}, K.h('span', {}, `ตัวย่อ (${GW.GUILD.tag.min}–${GW.GUILD.tag.max} ตัว A–Z 0–9)`), input('tag', 'เช่น DAWN', GW.GUILD.tag.max)),
    emblemPicker(draft.emblem, e => { draft.emblem = e; host.render(); }),
    K.h('label.gd-chk', {}, K.h('input', { type: 'checkbox', checked: draft.open, onchange: (e: Event) => { draft.open = (e.target as HTMLInputElement).checked; } }), ' เปิดรับสมาชิกทันที (ไม่ต้องอนุมัติ)'),
    !v.canFound && v.why ? K.h('div.red', {}, v.why) : null,
    K.h('div.row', {}, K.h('button.primary', { disabled: S.busy || !v.canFound || !gold, onclick: () => call(host, 'guildCreate', { name: draft.name, tag: draft.tag.toUpperCase(), emblem: draft.emblem, open: draft.open }, r => { if (r.ok) S.mode = 'home'; host.render(); }) },
      'ก่อตั้ง (', K.res('gold', 16), `${GW.GUILD.createGold.toLocaleString('en-US')})`)));
}

function listView(host: GuildHost, v: GuildView): HTMLElement {
  const list = S.list;
  const search = () => call(host, 'guildList', S.q ? { q: S.q } : {});
  return K.h('div.gd-list', {},
    K.h('div.row.gd-search', {},
      K.h('input.gd-in', { value: S.q, placeholder: 'ค้นหาชื่อหรือตัวย่อ', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') search(); }, oninput: (e: Event) => { S.q = (e.target as HTMLInputElement).value; } }),
      K.h('button', { onclick: search }, 'ค้นหา')),
    !list ? K.h('div.dim', {}, 'กำลังโหลด…') : !list.length ? K.h('div.panel.dim', {}, 'ไม่พบกิลด์') :
      K.h('div.gd-rows', {}, ...list.map(g => {
        const asked = v.asked.includes(g.gid), mine = v.guild?.gid === g.gid;
        return K.h('div.gd-row' + (g.holds ? '.holds' : ''), {},
          K.h('span.gd-rn', { onclick: () => info(host, g.gid) }, gname(g, 26), g.holds ? K.h('span.gd-hold', {}, '🏰 ครองปราสาท') : null),
          K.h('span.gd-rs.dim', {}, `${g.members}/${GW.GUILD.maxMembers} คน • ชนะ ${g.wins} แพ้ ${g.losses}${g.castles ? ` • ครองปราสาท ${g.castles} ครั้ง` : ''}${g.power ? ` • ⚔ ${g.power.toLocaleString('en-US')}` : ''}`),
          K.h('span.gd-ra', {}, mine ? K.h('span.tag.ok', {}, 'กิลด์ของคุณ') : v.guild ? null
            : asked ? K.h('button.ar-mini', { onclick: () => call(host, 'guildCancel', { gid: g.gid }) }, 'ยกเลิกคำขอ')
            : K.h('button.ar-mini.primary', { disabled: g.members >= GW.GUILD.maxMembers, onclick: () => call(host, 'guildJoin', { gid: g.gid }, r => { if (r.ok && r.view?.guild) S.mode = 'home'; host.render(); }) }, g.open ? 'เข้าร่วม' : 'ขอเข้าร่วม')));
      })));
}
function info(host: GuildHost, gid: number) {
  call(host, 'guildInfo', { gid }, r => {
    host.render();
    if (!r.ok || !r.guild) return;
    const g = r.guild;
    host.openModal(() => K.h('div.gd-info', {},
      K.h('h2', {}, gname(g, 40)),
      g.notice ? K.h('p.gd-notice', {}, g.notice) : null,
      K.h('div.dim', {}, `${g.members}/${GW.GUILD.maxMembers} คน • ชนะ ${g.wins} แพ้ ${g.losses} • ครองปราสาท ${g.castles} ครั้ง • ${g.open ? 'เปิดรับสมาชิก' : 'ต้องขออนุมัติ'}`),
      K.h('table.gd-tbl', {}, K.h('tr', {}, K.h('th', {}, 'ชื่อ'), K.h('th', {}, 'ตำแหน่ง'), K.h('th', {}, 'ชั้น'), K.h('th', {}, 'พลังทีม')),
        ...(r.members ?? []).map(m => K.h('tr', {}, K.h('td', {}, m.name, m.title ? K.h('span.gd-title', {}, m.title) : null), K.h('td', {}, GW.ROLE_TH[m.role]), K.h('td', {}, m.floor), K.h('td', {}, m.power.toLocaleString('en-US'))))),
      K.h('div.row', { style: 'justify-content:center;margin-top:10px' }, K.h('button.primary', { onclick: () => host.closeModal() }, 'ปิด'))));
  });
}

// ------------------------------------------------------------------ my guild
function myGuildView(host: GuildHost, v: GuildView): HTMLElement {
  const g = v.guild!;
  const lead = g.role === 'leader', off = g.role === 'officer';
  const actions = (m: GW.MemberView): HTMLElement | null => {
    if (m.you) return null;
    const b: HTMLElement[] = [];
    if (lead && m.role === 'member') b.push(K.h('button.ar-mini', { onclick: () => call(host, 'guildRole', { pub: m.pub, role: 'officer' }) }, 'แต่งตั้งรอง'));
    if (lead && m.role === 'officer') b.push(K.h('button.ar-mini', { onclick: () => call(host, 'guildRole', { pub: m.pub, role: 'member' }) }, 'ปลดรอง'));
    if (lead) b.push(K.h('button.ar-mini', { onclick: () => host.confirm(`โอนหัวหน้ากิลด์ให้ ${m.name}?`, () => call(host, 'guildTransfer', { pub: m.pub })) }, 'โอนหัวหน้า'));
    if ((lead && m.role !== 'leader') || (off && m.role === 'member')) b.push(K.h('button.ar-mini.danger', { onclick: () => host.confirm(`เชิญ ${m.name} ออกจากกิลด์?`, () => call(host, 'guildKick', { pub: m.pub })) }, 'เชิญออก'));
    return b.length ? K.h('div.gd-acts', {}, ...b) : null;
  };
  return K.h('div.gd-home', {},
    K.h('div.panel.gd-head', {},
      emblemEl(g.emblem, 64),
      K.h('div', {},
        K.h('div.gd-hn', {}, K.h('b', {}, g.name), K.h('span.gd-tag', {}, g.tag), g.holds ? K.h('span.gd-hold', {}, `🏰 ${GW.WAR.title}`) : null),
        K.h('div.dim', {}, `${g.members}/${GW.GUILD.maxMembers} คน • ชนะ ${g.wins} แพ้ ${g.losses} • ครองปราสาท ${g.castles} ครั้ง • ${g.open ? 'เปิดรับสมาชิก' : 'ต้องขออนุมัติ'}`),
        K.h('div', {}, 'ตำแหน่งของคุณ: ', K.h('b', {}, GW.ROLE_TH[g.role])))),
    K.h('div.panel.gd-noticebox', {},
      K.h('h4', {}, 'ประกาศกิลด์'),
      K.h('p.gd-notice', {}, g.notice || K.h('span.dim', {}, '— ยังไม่มีประกาศ —')),
      lead || off ? K.h('button.ar-mini', { onclick: () => editNotice(host, g.notice) }, '✎ แก้ประกาศ') : null),
    g.requests?.length ? K.h('div.panel', {}, K.h('h4', {}, `คำขอเข้าร่วม (${g.requests.length})`),
      ...g.requests.map(r => K.h('div.gd-req', {}, K.h('span', {}, K.h('b', {}, r.name), K.h('span.dim', {}, ` • ชั้น ${r.floor} • ⚔ ${r.power.toLocaleString('en-US')}`)),
        K.h('span', {}, K.h('button.ar-mini.primary', { onclick: () => call(host, 'guildAnswer', { pub: r.pub, accept: true }) }, 'รับ'), ' ',
          K.h('button.ar-mini', { onclick: () => call(host, 'guildAnswer', { pub: r.pub, accept: false }) }, 'ปฏิเสธ'))))) : null,
    K.h('div.panel.gd-roster', {},
      K.h('h4', {}, 'สมาชิก'),
      K.h('div.gd-mrows', {}, ...g.roster.map(m => K.h('div.gd-m' + (m.you ? '.you' : ''), {},
        K.h('div.gd-mn', {}, K.h('b', {}, m.name), m.you ? K.h('span.tag.ok', {}, 'คุณ') : null, m.title ? K.h('span.gd-title', {}, m.title) : null, m.war ? K.h('span.gd-war', { title: `ลงทะเบียน${GW.WAR.th}แล้ว` }, '⚔') : null),
        K.h('div.gd-ms.dim', {}, K.h('span.gd-role.r-' + m.role, {}, GW.ROLE_TH[m.role]), ` • ชั้น ${m.floor} • ⚔ ${m.power.toLocaleString('en-US')} • ${m.you ? 'ออนไลน์' : ago(m.seen)}`),
        actions(m))))),
    lead ? settingsPanel(host, g) : null,
    K.h('div.row.gd-leave', {},
      K.h('button.danger', { onclick: () => host.confirm(lead && g.members > 1 ? 'หัวหน้ากิลด์ต้องโอนตำแหน่งก่อนออก (หรือยุบกิลด์)' : `ออกจากกิลด์ ${g.name}? เข้ากิลด์ใหม่ได้หลัง ${GW.GUILD.leaveCooldownH} ชั่วโมง`, () => call(host, 'guildLeave', {})) }, 'ออกจากกิลด์'),
      lead ? K.h('button.danger', { onclick: () => disband(host, g.name, g.members) }, 'ยุบกิลด์') : null));
}
function settingsPanel(host: GuildHost, g: NonNullable<GuildView['guild']>): HTMLElement {
  const em = { ...g.emblem };
  return K.h('div.panel.gd-set', {},
    K.h('h4', {}, 'ตั้งค่ากิลด์ (หัวหน้า)'),
    K.h('label.gd-chk', {}, K.h('input', { type: 'checkbox', checked: g.open, onchange: (e: Event) => call(host, 'guildSettings', { open: (e.target as HTMLInputElement).checked }) }), ' เปิดรับสมาชิกทันที (ไม่ต้องอนุมัติ)'),
    K.h('button.ar-mini', { onclick: () => {
      let cur = em;
      const build = (): HTMLElement => K.h('div', {}, K.h('h3', {}, 'เปลี่ยนตรากิลด์'), emblemPicker(cur, e => { cur = e; host.openModal(build); }),
        K.h('div.row', { style: 'justify-content:center;margin-top:10px' }, K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'),
          K.h('button.primary', { onclick: () => { host.closeModal(); call(host, 'guildSettings', { emblem: cur }); } }, 'บันทึก')));
      host.openModal(build);
    } }, '🛡 เปลี่ยนตรากิลด์'));
}
function editNotice(host: GuildHost, cur: string) {
  let text = cur;
  host.openModal(() => K.h('div', {}, K.h('h3', {}, 'ประกาศกิลด์'),
    K.h('textarea.gd-ta', { maxlength: String(GW.GUILD.noticeMax), oninput: (e: Event) => { text = (e.target as HTMLTextAreaElement).value; } }, cur),
    K.h('div.dim', {}, `ไม่เกิน ${GW.GUILD.noticeMax} ตัวอักษร • คำไม่สุภาพและลิงก์ถูกกรองออก`),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px' }, K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'),
      K.h('button.primary', { onclick: () => { host.closeModal(); call(host, 'guildSettings', { notice: text }); } }, 'บันทึก'))));
}
function disband(host: GuildHost, name: string, n: number) {
  let typed = '';
  host.openModal(() => K.h('div', {}, K.h('h3', {}, 'ยุบกิลด์'),
    K.h('p', {}, n > 1 ? `สมาชิก ${n} คนจะออกจากกิลด์ทั้งหมด พิมพ์ชื่อกิลด์ "${name}" เพื่อยืนยัน` : 'คุณเป็นสมาชิกคนเดียว — ยืนยันการยุบกิลด์?'),
    n > 1 ? K.h('input.gd-in', { oninput: (e: Event) => { typed = (e.target as HTMLInputElement).value; } }) : null,
    K.h('div.row', { style: 'justify-content:center;margin-top:10px' }, K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'),
      K.h('button.danger', { onclick: () => { host.closeModal(); call(host, 'guildDisband', { confirm: n > 1 ? typed : name }, r => { if (r.ok) { S.mode = 'home'; S.list = undefined; } host.render(); }); } }, 'ยุบกิลด์'))));
}

// ------------------------------------------------------------------ the war
const SHEET_KEY = 'fk-guildwar-sheet';
function warSheet(p: Profile): Sheet {
  let s: Sheet | undefined;
  try { s = JSON.parse(localStorage.getItem(SHEET_KEY) ?? 'null') ?? undefined; } catch { s = undefined; }
  return cleanSheet(p, Array.isArray(s) ? s : undefined);
}
const keepSheet = (s: Sheet) => { try { localStorage.setItem(SHEET_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

function rules(): HTMLElement {
  const W = GW.WAR, R = W.reward;
  return K.h('ul.ia-rules', {},
    K.h('li', {}, `ทุกวันพุธและอาทิตย์ 21:00 น. (เวลาไทย) • เปิดลงทะเบียน ${W.openH} ชม.ก่อน ปิด ${W.lockMin} นาทีก่อนเริ่ม`),
    K.h('li', {}, `สมาชิกแต่ละคนลงทะเบียนทีม 5 คนได้ 1 ทีม • กิลด์ต้องมีอย่างน้อย ${W.minTeams} ทีมจึงได้ลงศึก • ทีมถูกบันทึกตอนปิดลงทะเบียน (อัศวินที่บาดเจ็บตอนนั้นลงไม่ได้)`),
    K.h('li', {}, `แต่ละศึก กิลด์ส่ง ${W.squads} ทีมลงสนามเป็นพันธมิตรกัน ปะทะอีกกิลด์ — ผู้เล่นดูอย่างเดียว • สกิลช่วยเหลือมีผลกับทุกทีมในกิลด์เดียวกัน ไม่ข้ามไปฝั่งศัตรู`),
    K.h('li', {}, `แพ้คัดออก (กิลด์ที่แข็งที่สุดได้บายก่อน) • ผู้ชนะสายท้าชิงกับเจ้าของปราสาท • ไม่มีเจ้าของ: ผู้ชนะสายได้ปราสาท • รอบคัดใช้ทีมหมุนเวียน ศึกตัดสินใช้ 3 ทีมแข็งที่สุด`),
    K.h('li', {}, `ศึกละไม่เกิน ${GUILD_FIELD.limit} วินาที วงลานบีบเข้า ทุกทีมคลั่งเลือดและเข้าช่วงชี้ขาด (เกราะ ฮีลและโล่อ่อนลงเรื่อย ๆ) • หมดเวลาตัดสินด้วยพลังชีวิตที่เหลือ`),
    K.h('li', {}, 'ไม่มีใครตาย อัศวินที่ล้มบาดเจ็บ (ครั้งเดียวต่อศึก) ต้องรักษาที่ค่าย'),
    K.h('li', {}, `รางวัล (สมาชิกกิลด์ที่ได้ลงศึก): ${R.part} เหรียญอารีน่า + ${R.perWin} ต่อศึกที่ชนะ • เจ้าของปราสาท +${R.hold.coin} และฉายา “${W.title}” • เบี้ยเลี้ยงรายวันของสมาชิกกิลด์เจ้าปราสาท ${R.stipend.coin} เหรียญ + Gold เมื่อเข้าเกมวันนั้น • ไม่มีการเดิมพัน`));
}

function warView(host: GuildHost, v: GuildView): HTMLElement {
  const w = v.war, g = v.guild;
  return K.h('div.gd-war', {},
    K.h('div.panel.gd-wcard.s-' + w.state, {},
      K.h('h3', {}, `${GW.WAR.th} • ${when(w.startAt)}`),
      K.h('div.gd-wl', {}, warLine(w)),
      w.state === 'open' || w.state === 'upcoming' ? K.h('div.dim', {}, `กิลด์ที่ทีมครบแล้ว: ${w.qualified ?? 0}`) : null,
      g && (w.state === 'open' || w.state === 'upcoming') ? teamsPanel(host, v) : null,
      !g ? K.h('div.dim', {}, 'เข้าร่วมกิลด์ก่อนจึงลงทะเบียนได้') : null),
    w.draw ? bracketPanel(host, w) : null,
    v.last?.draw?.guilds.length ? K.h('div.panel', {}, K.h('h3', {}, `ศึกครั้งก่อน • ${when(v.last.startAt)}`), v.last.castle ? castleResult(v.last.castle) : null, bracketPanel(host, v.last, true)) : null,
    K.h('div.panel', {}, K.h('h3', {}, 'กติกา'), rules()),
    practicePanel(host));
}
function castleResult(c: GW.CastleView): HTMLElement {
  const how: Record<string, string> = { held: 'ป้องกันปราสาทไว้ได้', taken: 'ยึดปราสาทได้', walkover: 'ได้ปราสาท (ไม่มีคู่แข่ง)', kept: 'ครองปราสาทต่อ (ไม่มีผู้ท้าชิง)', vacant: 'ปราสาทว่าง' };
  return K.h('div.gd-cres', {}, '🏰 ', c.gid ? gname({ name: c.name!, tag: c.tag!, emblem: c.emblem }) : null, ' ', K.h('b', {}, how[c.how ?? 'vacant'] ?? ''));
}

function teamsPanel(host: GuildHost, v: GuildView): HTMLElement {
  const p = host.p, w = v.war;
  const sheet = warSheet(p);
  const healthy = (k: KnightRec) => k.life === 'healthy';
  const pick = (slot: number) => {
    const list = p.roster.slice().sort((a, b) => +healthy(b) - +healthy(a) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { sheet[slot] = null; keepSheet(sheet); host.closeModal(); host.render(); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, healthy(k) ? () => {
          const prev = sheet.indexOf(k.uuid);
          if (prev >= 0) sheet[prev] = sheet[slot];
          sheet[slot] = k.uuid;
          keepSheet(sheet);
          host.closeModal(); host.render();
        } : () => host.toast(`${k.name} บาดเจ็บ — รักษาที่ค่ายก่อน (${healCost(k)} Gold)`, true), healthy(k) ? null : K.h('div.red', {}, 'บาดเจ็บ — ต้องรักษาก่อน'))))));
  };
  const slot = (i: number) => {
    const k = sheet[i] ? knight(p, sheet[i]!) : undefined;
    return k ? host.knightCard(k, () => pick(i), healthy(k) ? null : K.h('div.red', {}, 'บาดเจ็บ')) : K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
  };
  const why = isoSheetBlock(p, sheet);
  const open = w.state === 'open';
  return K.h('div.gd-teams', {},
    K.h('h4', {}, `ทีมของกิลด์ที่ลงทะเบียน (${w.myTeams?.length ?? 0})`),
    w.myTeams?.length ? K.h('div.gd-trows', {}, ...w.myTeams.map(t => K.h('div.gd-trow' + (t.you ? '.you' : ''), {}, K.h('b', {}, t.name), K.h('span.dim', {}, ` ⚔ ${t.power.toLocaleString('en-US')}`), t.you ? K.h('span.tag.ok', {}, 'คุณ') : null)))
      : K.h('div.dim', {}, 'ยังไม่มีทีมลงทะเบียน'),
    K.h('h4', {}, w.registered ? 'ทีมของคุณ (เปลี่ยนได้จนปิดลงทะเบียน)' : 'ทีมของคุณ'),
    K.h('div.form', {},
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
    K.h('div.dim', {}, `พลังทีม ⚔ ${teamPower(p, sheet).total.toLocaleString('en-US')} • ทีมถูกบันทึกตอนปิดลงทะเบียน: อย่าให้อัศวินบาดเจ็บก่อนเวลานั้น`),
    why ? K.h('div.red', {}, why) : null,
    K.h('div.row.ar-go', {},
      K.h('button', { onclick: () => { keepSheet(strongestSheet(p).map(u => (u && knight(p, u)?.life === 'healthy' ? u : null))); host.render(); } }, 'จัดทีมแข็งแกร่งสุด'),
      K.h('button.primary', { disabled: !open || !!why || S.busy, onclick: () => call(host, 'warRegister', { sheet: [...sheet] }) }, w.registered ? 'บันทึกทีมใหม่' : '⚔ ลงทะเบียนทีม'),
      w.registered ? K.h('button', { disabled: !open, onclick: () => call(host, 'warWithdraw', {}) }, 'ถอนทีม') : null));
}

/** the bracket: one column per round (then the castle battle), each battle with its two guilds, the winner lit, a replay */
function bracketPanel(host: GuildHost, w: GW.WarCard, nested = false): HTMLElement {
  const d = w.draw!;
  const G = (i: number | null | undefined) => (i === null || i === undefined ? undefined : d.guilds[i]);
  const R = d.size >= 2 ? Math.round(Math.log2(d.size)) : 0;
  /** a battle whose result is revealed (the server lists known pairs without a winner too) */
  const find = (r: number, i: number) => d.battles.find(b => b.r === r && b.i === i && b.w !== undefined);
  // pairs per round from the slots and the revealed battles (undefined = not known yet)
  type P = [number | null | undefined, number | null | undefined];
  const rounds: P[][] = [];
  if (R) {
    rounds.push(Array.from({ length: d.size / 2 }, (_, i) => [d.slots[2 * i], d.slots[2 * i + 1]] as P));
    for (let r = 1; r < R; r++) {
      const prev = rounds[r - 1];
      const win = prev.map(([a, b], i) => (a === null ? b : b === null ? a : a === undefined || b === undefined ? undefined : (() => { const x = find(r - 1, i); return x ? (x.w === 0 ? a : b) : undefined; })()));
      rounds.push(Array.from({ length: win.length / 2 }, (_, i) => [win[2 * i], win[2 * i + 1]] as P));
    }
  }
  const cell = (r: number, i: number, a: number | null | undefined, b: number | null | undefined, castle = false) => {
    const x = find(r, i);
    const side = (gi: number | null | undefined, s: 0 | 1) => {
      const g = G(gi);
      if (gi === null) return K.h('div.gd-bs.bye', {}, '— บาย —');
      if (!g) return K.h('div.gd-bs.tbd', {}, 'รอผล');
      const won = x?.w === s, lost = x && x.w !== s;
      return K.h('div.gd-bs' + (won ? '.won' : '') + (lost ? '.lost' : '') + (g.mine ? '.mine' : ''), {}, emblemEl(g.emblem, 18), K.h('span.gd-bn', {}, g.name), K.h('span.gd-tag', {}, g.tag),
        x && x.hpA !== undefined ? K.h('span.dim.gd-hp', {}, `${Math.round((s ? x.hpB! : x.hpA!) * 100)}%`) : null);
    };
    const bye = a === null || b === null;
    return K.h('div.gd-bb' + (castle ? '.castle' : ''), {},
      side(a, 0), side(b, 1),
      x ? K.h('button.ar-mini.gd-rp', { onclick: () => call(host, 'warReplay', { wid: w.wid, r, i }, rr => { if (rr.ok && rr.match) host.launchGuildWar(rr.match); else host.render(); }) }, `▶ ดู${x.end === 'time' ? ' (หมดเวลา)' : ''}`)
        : bye ? null : K.h('div.dim.gd-when', {}, w.state === 'finished' ? '' : 'ผลจะประกาศตามเวลา'));
  };
  const cols: HTMLElement[] = rounds.map((ps, r) => K.h('div.gd-bc', {}, K.h('div.gd-bh', {}, GW.roundName(R, r)), ...ps.map(([a, b], i) => cell(r, i, a, b, r === R - 1 && d.holder === undefined))));
  if (d.holder !== undefined) {
    const bw = R ? (() => { const last = rounds[R - 1]?.[0]; if (!last) return undefined; const [a, b] = last; if (a === null) return b; if (b === null) return a; const x = find(R - 1, 0); return x ? (x.w === 0 ? a : b) : undefined; })() : d.slots[0];
    cols.push(K.h('div.gd-bc', {}, K.h('div.gd-bh', {}, '🏰 ศึกป้องกันปราสาท'), cell(R, 0, bw, d.holder, true)));
  } else if (d.size === 1) cols.push(K.h('div.gd-bc', {}, K.h('div.gd-bh', {}, 'กิลด์เดียว'), K.h('div.gd-bb', {}, K.h('div.gd-bs.won', {}, G(d.slots[0])?.name ?? ''))));
  return K.h(nested ? 'div.gd-bracket' : 'div.panel.gd-bracket', {},
    K.h('h4', {}, `สายการแข่ง • ${d.guilds.length} กิลด์`, w.state !== 'finished' && d.nextAt ? K.h('span.dim', {}, ' • ผลรอบถัดไปใน ', cd(d.nextAt)) : null),
    d.guilds.length ? K.h('div.gd-bscroll', {}, K.h('div.gd-bcols', {}, ...cols)) : K.h('div.dim', {}, 'ไม่มีกิลด์ที่ทีมครบ'));
}

function hallView(v: GuildView): HTMLElement {
  const how: Record<string, string> = { held: 'ป้องกันไว้ได้', taken: 'ยึดได้', walkover: 'ไม่มีคู่แข่ง', kept: 'ครองต่อ' };
  return K.h('div.panel.gd-hall', {},
    K.h('h3', {}, 'ทำเนียบเจ้าครองปราสาท'),
    v.hall.length ? K.h('div.gd-rows', {}, ...v.hall.map(r => K.h('div.gd-row', {}, gname(r, 26), K.h('span.dim', {}, `${when(r.at)} • ${how[r.how] ?? r.how}`))))
      : K.h('div.dim', {}, 'ยังไม่มีกิลด์ใดครองปราสาท'));
}

// ------------------------------------------------------------------ guild chat (polled while open)
let chatTimer = 0;
function pollChat(host: GuildHost) {
  if (S.mode !== 'chat' || host.tab !== 'arena' || !document.querySelector('.gd-chat')) { window.clearInterval(chatTimer); chatTimer = 0; return; }
  void guildChatRead(S.chatLast).then(r => {
    if (!r.ok || !r.body) { S.chatWhy = r.body?.message ?? 'เชื่อมต่อแชทไม่ได้'; return; }
    S.chatWhy = undefined;
    const fresh = r.body.msgs.filter(m => !S.chat.some(x => x.id === m.id));
    if (!fresh.length && S.chatAt) return;
    S.chat = [...S.chat, ...fresh].slice(-GW.GUILD.chat.keep);
    S.chatLast = r.body.last; S.chatAt = now();
    const box = document.querySelector('.gd-msgs');
    if (box) { box.replaceChildren(...S.chat.map(msgEl)); box.scrollTop = box.scrollHeight; }
  });
}
const msgEl = (m: GuildChatMsg) => K.h('div.gd-msg' + (m.mine ? '.mine' : ''), {}, K.h('b', {}, m.name), K.h('span.dim', {}, ` ${new Date(m.t).toLocaleTimeString('th-TH', { ...BKK, hour: '2-digit', minute: '2-digit' })}`), K.h('div', {}, m.text));
function chatView(host: GuildHost): HTMLElement {
  if (!chatTimer) { chatTimer = window.setInterval(() => pollChat(host), 5000); queueMicrotask(() => pollChat(host)); }
  const send = (inp: HTMLInputElement) => {
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    void guildChatPost(text, `g${now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`).then(r => {
      if (!r.ok || !r.body) return host.toast(r.body?.message ?? 'ส่งไม่ได้', true);
      if (!S.chat.some(x => x.id === r.body!.msg.id)) S.chat.push(r.body.msg);
      pollChat(host);
      const box = document.querySelector('.gd-msgs');
      if (box) { box.replaceChildren(...S.chat.map(msgEl)); box.scrollTop = box.scrollHeight; }
    });
  };
  const inp = K.h('input.gd-in', { maxlength: String(GW.GUILD.chat.maxLen), placeholder: 'พิมพ์ข้อความถึงสมาชิกกิลด์', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') send(e.target as HTMLInputElement); } }) as HTMLInputElement;
  const box = K.h('div.gd-msgs', {}, ...S.chat.map(msgEl));
  requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
  return K.h('div.panel.gd-chat', {},
    S.chatWhy ? K.h('div.red', {}, S.chatWhy) : null,
    box,
    K.h('div.row.gd-send', {}, inp, K.h('button.primary', { onclick: () => send(inp) }, 'ส่ง')),
    K.h('div.dim', {}, `เห็นเฉพาะสมาชิกกิลด์ • ไม่เกิน ${GW.GUILD.chat.maxLen} ตัวอักษร • คำไม่สุภาพและลิงก์ถูกกรอง`));
}

// ------------------------------------------------------------------ the tower front: the castle holder's banner, the proclamation
/** the holder's banner beside the champion's standard (online only; nothing when the castle is empty) */
export function castleFront(host: GuildHost): HTMLElement[] {
  if (!host.online) return [];
  if (!S.busy && now() - S.at > 60_000) { S.at = now() - 50_000; setTimeout(() => refresh(host), 1200); }
  const v = S.view;
  const c = v?.castle;
  if (!v || !c?.gid) return [];
  const pole = document.createElement('canvas'), cloth = document.createElement('canvas');
  pole.className = 'std-pole'; cloth.className = 'std-cloth-cv';
  const house = GW.emblemHouse(c.emblem ?? { s: 7, c1: 0, c2: 0 });
  const el = K.h('div.std.std-side.std-castle', { style: `--c1:${house.c1};--c2:${house.c2}`, title: `ปราสาท: ${c.name} [${c.tag}]` },
    pole, K.h('div.std-cloth', {}, cloth, K.h('div.std-rib', {}, c.tag ?? '')),
    K.h('div.std-plate', {}, K.h('b', {}, c.name ?? ''), K.h('span', {}, '🏰 เจ้าปราสาท')));
  const paint = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    paintPole(pole, w, h); paintCloth(cloth, w, h, house, 'castle');
    pole.style.width = cloth.style.width = `${w}px`; pole.style.height = cloth.style.height = `${h}px`;
  };
  requestAnimationFrame(paint);
  if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => paint()); ro.observe(el); }
  el.addEventListener('click', () => proclaim(host, v, false));
  maybeProclaim(host, v);
  return [K.h('div.ht-castle', {}, el)];
}
const SEEN_KEY = 'fk-castle-seen';
const seenKey = (c: GW.CastleView) => `${c.wid ?? 0}:${c.gid ?? 0}`;
let proclaimed = false;
function maybeProclaim(host: GuildHost, v: GuildView) {
  const c = v.castle;
  if (proclaimed || !c.gid || !c.since || (c.how !== 'taken' && c.how !== 'walkover')) return;
  if (now() - c.since > GW.WAR.heraldHours * 36e5) return;
  let seen = '';
  try { seen = localStorage.getItem(SEEN_KEY) ?? ''; } catch { /* private mode */ }
  if (seen === seenKey(c)) return;
  proclaimed = true;
  setTimeout(() => { proclaimed = false; if (host.tab === 'tower' && !document.querySelector('.modal-bg')) proclaim(host, v, true); }, 1200);
}
function proclaim(host: GuildHost, v: GuildView, auto: boolean) {
  const c = v.castle;
  try { localStorage.setItem(SEEN_KEY, seenKey(c)); } catch { /* private mode */ }
  host.openModal(() => K.h('div.tn-decree.gd-decree', {},
    K.h('div.dc-head', {}, K.h('span.dc-tr', {}, '📯'), K.h('div', {}, K.h('div.dc-k', {}, 'ประกาศแห่งนคร'), K.h('div.dc-s', {}, GW.WAR.th)), K.h('span.dc-tr.r', {}, '📯')),
    c.gid ? K.h('div.gd-dbody', {},
      emblemEl(c.emblem, 120),
      K.h('div.dc-text', {},
        K.h('p.dc-lead', {}, 'ประชาชนแห่งนครจงรับรู้:'),
        K.h('div.dc-name', {}, `${c.name} [${c.tag}]`, v.guild?.gid === c.gid ? K.h('span.tag.ok', {}, 'กิลด์ของคุณ') : null),
        K.h('p', {}, c.how === 'held' ? 'ป้องกันปราสาทไว้ได้อย่างองอาจ' : c.how === 'walkover' ? 'เข้าครองปราสาทโดยไม่มีผู้ใดท้าชิง' : 'ยึดปราสาทได้ในศึกชิงปราสาท', c.since ? ` เมื่อ ${when(c.since)}` : ''),
        K.h('p', {}, 'สมาชิกทุกคนได้รับฉายา ', K.h('span.gd-title', {}, GW.WAR.title), ' และเบี้ยเลี้ยงรายวัน'),
        K.h('p.dc-flag', {}, 'ธงของกิลด์จะโบกสะบัดหน้าหอคอยวิญญาณ จนกว่าจะมีผู้ยึดปราสาทได้'))) : K.h('p', {}, 'ปราสาทยังว่างอยู่ — ศึกครั้งหน้า ', when(v.war.startAt)),
    K.h('div.row', { style: 'justify-content:center;margin-top:12px;flex-wrap:wrap' },
      K.h('button.primary', { onclick: () => host.closeModal() }, auto ? 'รับทราบ!' : 'ปิด'),
      K.h('button', { onclick: () => { host.closeModal(); host.setTab('arena'); openGuild(host); } }, GW.WAR.th))));
}
let openForm: (() => void) | undefined;
/** arenaUi sets this: switch the arena tab to the guild form */
export const setOpenGuildForm = (f: () => void) => { openForm = f; };
const openGuild = (host: GuildHost) => { openForm?.(); S.mode = 'war'; S.stale = true; host.render(); };

/** the fight scene ended (app.ts): a practice shows its result; a replay goes back to the bracket */
export function guildFightEnded(host: GuildHost, m: GW.WarMatchInit, winner: 0 | 1) {
  S.mode = 'war';
  host.render();
  if (!m.practice) return;
  const won = (winner === 0) === !!m.a.mine;
  host.openModal(() => K.h(`div.ar-result.${won ? 'win' : 'loss'}`, {},
    K.h('h2.ar-rh', {}, won ? 'ชนะศึกซ้อม!' : 'แพ้ศึกซ้อม'),
    K.h('div.dim', {}, 'ศึกซ้อม: ไม่มีรางวัล ไม่มีใครบาดเจ็บ ไม่บันทึกผล'),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px' }, K.h('button.primary', { onclick: () => host.closeModal() }, 'ตกลง'))));
}
