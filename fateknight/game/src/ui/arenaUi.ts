/**
 * อารีน่า tab (docs/ARENA_DESIGN_TH.md): home (league, rating, rank, tickets, season, daily chest), the three
 * opponents, the pre-fight team picker that shows the enemy defence, the defence editor, the battle log with
 * replays and revenge, the leaderboard and the arena shop. app.ts hands over its DOM helpers once (initArenaUi)
 * and passes itself as the host.
 *
 * Every arena call returns the same ArenaRet shape offline (game/arena.ts, run here) and online (the server's
 * commands, server/src/arena.ts), so this file does not care which mode it is in. What the screen last heard is
 * kept in `S`; nothing here writes the profile itself.
 */
import { LOCALE } from '../i18n';
import { onExecFail } from './execFail';
import './arena.css';
import { ARENA, createPvp, LEAGUES, nextLeague, SHOP, type ArenaView, type BoardRow, type FightResult, type LogRow, type MatchInit, type OppCard, type ShopDef, timeoutText } from '../core/arena';
import { simulate, type BattleState } from '../core/battle';
import { CLASSES } from '../core/data';
import {
  arenaBoard, arenaDaily, arenaFinish, arenaHome, arenaLog, arenaOpponents, arenaRename, arenaReplay, arenaSeasonClaim, arenaSetDefence, arenaShop,
  arenaStart, cleanSheet, strongestSheet, teamSnap, type ArenaRet, type Sheet,
} from '../game/arena';
import { canFight, knight, type KnightRec, type Profile, type Resources } from '../game/profile';
import { stoneFamilies, stoneName } from '../game/stones';
import { battleClaim } from '../net/authority';
import { profileCard } from '../net/social';
import { arenaPower } from './powerUi';
import { hasArt, stoneImg } from './forgeArt';
import { fmtLeft } from './questUi';
import { initIsoArenaUi, isoArenaEnter, isoArenaView, type IsoArenaHost } from './isoArenaUi';
import { initTourneyUi, setOpenTourneyForm, titleFor, tourneyEnter, tourneyView, type TourneyHost } from './tourneyUi';
import { brawlEnter, brawlView, initBrawlUi, type BrawlHost } from './brawlUi';
import { colosseumEnter, colosseumView, initColosseumUi, type ColosseumHost } from './colosseumUi';
import { guildEnter, guildView, initGuildUi, setOpenGuildForm, type GuildHost } from './guildUi';
import { chestArm, chestCancel } from './chestFx';
import { initRoomUi, roomEnter, roomView, type RoomHost } from './roomUi';

type Child = Node | string | number | false | null | undefined;
type ResKey = keyof Resources;
export interface ArenaKit {
  h: (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
  amt: (k: ResKey, n: Child, size?: number) => HTMLElement;
  res: (k: ResKey, size?: number) => HTMLElement;
  banner: (text: string) => HTMLElement;
  art: (classId: string, rarity: number, w?: number) => HTMLElement;
}
export interface ArenaHost {
  p: Profile;
  readonly online: boolean;
  knightCard(k: KnightRec, onclick?: () => void, extra?: Child): HTMLElement;
  toast(msg: string, bad?: boolean): void;
  render(): void;
  save(): void;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
  /** show a fight in the battle scene (`replay`: nothing is reported at the end) */
  launchArena(m: MatchInit, replay: boolean): void;
}

let K: ArenaKit;
export const initArenaUi = (kit: ArenaKit) => { K = kit; initIsoArenaUi(kit); initTourneyUi(kit); initBrawlUi(kit); initColosseumUi(kit); initGuildUi(kit); initRoomUi(kit); };
const ART = '/ui-art/';
type Mode = 'home' | 'opps' | 'defence' | 'log' | 'board' | 'shop';
/** what the screen last heard (refreshed on entering the tab and after every call) */
const S: {
  mode: Mode; view?: ArenaView; opps?: OppCard[]; rows?: LogRow[]; board?: BoardRow[]; me?: BoardRow;
  busy: boolean; stale: boolean; defSheet?: Sheet;
} = { mode: 'home', busy: false, stale: true };
/** entering the tab: fetch everything again */
export const arenaEnter = () => { S.stale = true; S.mode = 'home'; isoArenaEnter(); tourneyEnter(); brawlEnter(); colosseumEnter(); guildEnter(); roomEnter(); };

// ------------------------------------------------------------------ the two forms: lane (the original) and field (ลานประลองกลาดิเอเตอร์, ui/isoArenaUi.ts)
// the third: งานประลองของราชา (ui/tourneyUi.ts); the fourth: ศึกตะลุมบอน (ui/brawlUi.ts)
type Form = 'lane' | 'iso' | 'tourney' | 'brawl' | 'colo' | 'guild' | 'room';
const FORM_KEY = 'fk-arena-form';
let form: Form = (() => { try { const f = localStorage.getItem(FORM_KEY); return f === 'iso' || f === 'tourney' || f === 'brawl' || f === 'colo' || f === 'guild' || f === 'room' ? f : 'lane'; } catch { return 'lane'; } })();
export const setArenaForm = (f: Form) => { form = f; try { localStorage.setItem(FORM_KEY, f); } catch { /* private mode */ } };
setOpenTourneyForm(() => setArenaForm('tourney'));
setOpenGuildForm(() => setArenaForm('guild'));
function formSwitch(host: ArenaHost): HTMLElement {
  const ICON: Record<Form, string> = { lane: 'arena_mode_lane', iso: 'arena_mode_field', tourney: 'arena_mode_tourney', brawl: 'arena_mode_brawl', colo: 'arena_mode_colo', guild: 'arena_mode_guild', room: 'arena_mode_room' };
  const b = (f: Form, label: string, sub: string) => K.h('button.ar-form' + (form === f ? '.on' : '') + (hasArt(ICON[f]) ? '.painted' : ''), { onclick: () => { if (form !== f) { setArenaForm(f); arenaEnter(); host.render(); } } },
    hasArt(ICON[f]) ? K.h('img.ar-fi', { src: `/ui-art/${ICON[f]}.webp`, alt: '' }) : null,
    K.h('b', {}, label), K.h('span', {}, sub));
  return K.h('div.ar-forms', {}, b('lane', 'แบบแถว (เดิม)', 'สองแถวปะทะกันด้านข้าง'), b('iso', 'แบบลาน (ใหม่)', 'ลานประลองกลาดิเอเตอร์ เดินอิสระ'),
    b('tourney', (hasArt(ICON.tourney) ? '' : '♛ ') + 'งานประลองของราชา', 'แข่งแพ้คัดออก ชิงฉายาและธงหน้าหอคอย'),
    b('brawl', (hasArt(ICON.brawl) ? '' : '⚔ ') + 'ศึกตะลุมบอน', 'หลายทีมในโคลอสเซียม ทุกทีมเป็นศัตรู'),
    b('colo', (hasArt(ICON.colo) ? '' : '🦁 ') + 'สนามโคลอสเซียม', 'อัศวินคนเดียว สิบนักสู้ สู้บอสสุดโหด'),
    b('guild', (hasArt(ICON.guild) ? '' : '🏰 ') + 'ภาคี & ศึกชิงปราสาท', 'รวมภาคี สู้ชิงปราสาท พุธ/อาทิตย์ 21:00'),
    b('room', (hasArt(ICON.room) ? '' : '🚪 ') + 'ห้องประลอง', 'เปิดห้องเอง ตั้งเพดานพลัง-เดิมพัน 1v1 ถึง 3v3'));
}
export const setArenaMode = (m: Mode) => { S.mode = m; S.stale = true; };

// ------------------------------------------------------------------ the attack sheet (kept on this device, like a UI preference)
const SHEET_KEY = 'fk-arena-sheet';
function attackSheet(p: Profile): Sheet {
  let s: Sheet | undefined;
  try { s = JSON.parse(localStorage.getItem(SHEET_KEY) ?? 'null') ?? undefined; } catch { s = undefined; }
  return cleanSheet(p, Array.isArray(s) ? s : undefined);
}
const keepSheet = (s: Sheet) => { try { localStorage.setItem(SHEET_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

// ------------------------------------------------------------------ calls
const now = () => Date.now();
/** run an arena call (offline here, online on the server), keep what it returned, then `then` */
// no answer from the server: the next draw asks again instead of waiting for ever
onExecFail(() => { S.busy = false; S.stale = true; });
function call(host: ArenaHost, cmd: string, args: Record<string, unknown>, local: () => ArenaRet, then?: (r: ArenaRet) => void) {
  S.busy = true;
  host.exec<ArenaRet>(cmd, args, local, r => {
    S.busy = false;
    if (!r) return;
    if (r.view) S.view = r.view;
    if (r.opps) S.opps = r.opps;
    if (r.rows) S.rows = r.rows;
    if (r.board) { S.board = r.board; S.me = r.me; }
    if (!host.online) host.save();
    if (!r.ok && r.msg) host.toast(r.msg, true);
    else if (r.msg && !r.result) host.toast(r.msg);
    if (then) then(r);
    else host.render();
  });
}
function refresh(host: ArenaHost) {
  S.stale = false;
  const p = host.p;
  // what each screen needs, after the home call (it rolls the day / season over)
  call(host, 'arenaHome', {}, () => arenaHome(p, now()), r => {
    if (!r.ok || !r.view?.unlocked) return host.render();
    if (S.mode === 'opps') return call(host, 'arenaOpponents', { refresh: false }, () => arenaOpponents(p, false, now()));
    if (S.mode === 'log') return call(host, 'arenaLog', {}, () => arenaLog(p, now()));
    if (S.mode === 'board') return call(host, 'arenaBoard', {}, () => arenaBoard(p, now()));
    host.render();
  });
}

// ------------------------------------------------------------------ small pieces
/** league badge: the painted badge once delivered (art/prompts/Arena-Prompts.md: arena_league_<id>), else a CSS shield */
export function leagueBadge(ix: number, size = 34): HTMLElement {
  const L = LEAGUES[Math.max(0, Math.min(LEAGUES.length - 1, ix))];
  const name = `arena_league_${L.id}`;
  if (hasArt(name)) return K.h('img.ar-badge', { src: `${ART}${name}.webp`, alt: L.th, title: `ลีก${L.th}`, style: `width:${size}px;height:${size}px` });
  return K.h(`span.ar-badge.ar-l${ix}`, { title: `ลีก${L.th}`, style: `--lc:${L.col};width:${size}px;height:${Math.round(size * 1.15)}px` },
    K.h('i', {}, ix >= LEAGUES.length - 1 ? '♛' : String(ix + 1)));
}
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
/** five little portraits of a team (by slot) */
export function faces(fs: { classId: string; level: number; rarity: number; slot: number; name?: string }[], w = 34): HTMLElement {
  return K.h('div.ar-faces', {}, ...[0, 1, 2, 3, 4].map(i => {
    const f = fs.find(x => x.slot === i);
    return f ? K.h('div.ar-face', { title: `${f.name ?? ''} ${CLASSES[f.classId]?.nameTh ?? ''} Lv.${f.level}` }, K.art(f.classId, f.rarity, w), K.h('b', {}, f.level))
      : K.h('div.ar-face.empty', { style: `width:${w}px;height:${Math.round(w * 1.18)}px` });
  }));
}
export const power = (n: number) => K.h('span.ar-pow', { title: 'พลังรบโดยประมาณ (ใช้ดูเท่านั้น — การจับคู่ใช้คะแนนอันดับ)' }, '⚔ ', n.toLocaleString('en-US'));
export const tickets = (p: Profile) => K.h('span.ar-tix', { title: `ตั๋วอารีน่า: ได้วันละ ${ARENA.tickets.daily} ใบ เก็บได้สูงสุด ${ARENA.tickets.cap}` }, K.res('arenaTicket', 22), K.h('b', {}, p.res.arenaTicket ?? 0), K.h('span.dim', {}, `/${ARENA.tickets.cap}`));

function subTabs(host: ArenaHost): HTMLElement {
  const tab = (m: Mode, label: string) => K.h('button.ar-st' + (S.mode === m ? '.on' : ''), { onclick: () => { setArenaMode(m); host.render(); } }, label);
  return K.h('div.sub-tabs.ar-tabs', {}, tab('home', 'สนามประลอง'), tab('opps', 'ท้าประลอง'), tab('defence', 'ทีมป้องกัน'), tab('log', 'บันทึก'), tab('board', 'อันดับ'), tab('shop', 'ร้านค้า'));
}

// ------------------------------------------------------------------ the tab
export function viewArena(host: ArenaHost): HTMLElement {
  const p = host.p;
  if (S.stale && !S.busy) queueMicrotask(() => refresh(host));
  const v = S.view;
  if (!v) return K.h('div.page.arena', {}, K.banner('อารีน่า'), K.h('div.dim.ar-wait', {}, 'กำลังเปิดประตูสนามประลอง…'));
  if (!v.unlocked) return K.h('div.page.arena', {}, K.banner('อารีน่า'), lockedView(p));
  if (form === 'iso') return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), isoArenaView(host as IsoArenaHost));
  if (form === 'tourney') return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), tourneyView(host as TourneyHost));
  if (form === 'guild') return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), guildView(host as GuildHost));
  if (form === 'colo') return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), colosseumView(host as ColosseumHost));
  if (form === 'room') return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), roomView(host as RoomHost));
  if (form === 'brawl') return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), brawlView(host as BrawlHost));
  const body = S.mode === 'opps' ? oppsView(host, v) : S.mode === 'defence' ? defenceView(host, v) : S.mode === 'log' ? logView(host)
    : S.mode === 'board' ? boardView(host) : S.mode === 'shop' ? shopView(host, v) : homeView(host, v);
  return K.h('div.page.arena', {}, K.banner('อารีน่า'), formSwitch(host), subTabs(host), body);
}

function lockedView(p: Profile): HTMLElement {
  const f = p.stats.highestFloor, need = ARENA.unlockFloor;
  return K.h('div.panel.ar-locked', {},
    K.h('div.ar-gate', {}, K.h('span.ar-lock', {}, '🔒'), K.h('div', {},
      K.h('h3', {}, 'สนามประลองยังปิดอยู่'),
      K.h('div', {}, `ผ่านหอคอยชั้น ${need} เพื่อเปิดอารีน่า`),
      K.h('div.ar-prog', {}, K.h('i', { style: `width:${Math.min(100, (f / need) * 100)}%` }), K.h('span', {}, `ชั้น ${f}/${need}`)))),
    K.h('ul.ar-teaser', {},
      K.h('li', {}, 'จัดทีมป้องกัน 5 คน ให้ผู้ท้าคนอื่นมาลองดาบ — ทีมของคุณสู้เองแม้คุณไม่อยู่'),
      K.h('li', {}, 'ท้าประลองวันละ 5 ครั้ง ไต่ 7 ลีก ตั้งแต่ทองแดงจนถึงเทพอัศวิน'),
      K.h('li', {}, 'ทุก 28 วันรับรางวัลฤดูกาลตามลีกสูงสุด: หินวิญญาณ แร่ตีบวก หินตระกูล และหินระดับในลีกบนสุด'),
      K.h('li', {}, 'เหรียญอารีน่าแลกยันต์ช่างตีเหล็ก แร่หายาก และหินตระกูลที่เลือกเองได้')),
    K.h('div.ar-leagues', {}, ...LEAGUES.map((L, i) => K.h('div', {}, leagueBadge(i, 30), K.h('span', {}, L.th)))));
}

function homeView(host: ArenaHost, v: ArenaView): HTMLElement {
  const p = host.p;
  const nx = nextLeague(v.rating);
  const L = LEAGUES[v.league];
  const pend = v.pending;
  return K.h('div.ar-home', {},
    K.h('div.panel.ar-me', { style: `--lc:${L.col}` },
      leagueBadge(v.league, 64),
      K.h('div.ar-mid', {},
        K.h('div.ar-name', {}, K.h('b', {}, v.name), titleFor(true),
          profileCard()?.name ? null : K.h('button.ar-mini', { title: 'สุ่มชื่อใหม่ (ตั้งชื่อเองได้ที่ปุ่มโปรไฟล์ ครั้งเดียว)', onclick: () => call(host, 'arenaRename', {}, () => arenaRename(p, now())) }, '↻ ชื่อ')),
        K.h('div.ar-league', {}, `ลีก${L.th}`, v.best > v.league ? K.h('span.dim', {}, ` • สูงสุดฤดูกาลนี้: ${LEAGUES[v.best].th}`) : null),
        K.h('div.ar-rating', {}, K.h('span.ar-big', {}, v.rating), K.h('span.dim', {}, ' คะแนน'),
          K.h('span.ar-rank', {}, `อันดับ ${v.rank.toLocaleString('en-US')}/${v.total.toLocaleString('en-US')}`)),
        nx ? K.h('div.ar-next.dim', {}, `อีก ${nx.need} คะแนนถึงลีก${LEAGUES[nx.ix].th}`) : null),
      K.h('div.ar-side', {}, tickets(p),
        K.h('div.dim', {}, `ตั๋วใหม่ใน ${fmtLeft(v.dayEndsAt - now())}`),
        K.h('div.ar-season', {}, `ฤดูกาลที่ ${v.season}`, K.h('br'), K.h('span.dim', {}, `เหลือ ${fmtLeft(v.seasonEndsAt - now())}`)))),
    pend ? K.h('div.panel.ar-pend', {},
      K.h('div', {}, '⚔ การประลองกับ ', K.h('b', {}, pend.d.name), ' ยังไม่จบ', K.h('div.dim', {}, `ส่งผลภายใน ${ARENA.pendingMin} นาทีหลังเริ่ม มิฉะนั้นนับเป็นแพ้`)),
      K.h('div.row', {},
        K.h('button.primary', { onclick: () => host.launchArena(pend, false) }, 'ดูการต่อสู้'),
        K.h('button', { onclick: () => skipToResult(host, pend) }, 'ข้ามไปดูผล'))) : null,
    v.seasonClaim ? K.h('div.panel.ar-claim', {},
      leagueBadge(v.seasonClaim.league, 40),
      K.h('div', {}, K.h('b', {}, `รางวัลฤดูกาลที่ ${v.seasonClaim.season}`), K.h('div.dim', {}, `ลีกสูงสุด: ${LEAGUES[v.seasonClaim.league].th}`)),
      K.h('button.primary', { onclick: () => call(host, 'arenaSeason', {}, () => arenaSeasonClaim(p, now()), r => { if (r.ok && r.got) gotModal(host, r.msg ?? 'รับรางวัลแล้ว', r.got); else host.render(); }) }, 'รับรางวัล')) : null,
    K.h('div.ar-row', {},
      K.h('div.panel.ar-chest' + (v.chestClaimed ? '.done' : v.fightsToday ? '.ready' : ''), {},
        K.h('h3', {}, 'หีบประจำวัน'),
        K.h('div.ar-chesticon', {}, v.chestClaimed ? '✔' : '🎁'),
        K.h('div.dim', {}, v.chestClaimed ? 'รับแล้ว — หีบใหม่ 06:00' : v.fightsToday ? `ลีก${L.th}` : 'ประลอง 1 ครั้งวันนี้เพื่อเปิด'),
        K.h('button' + (v.fightsToday && !v.chestClaimed ? '.primary' : ''), { disabled: v.chestClaimed || !v.fightsToday,
          onclick: () => { chestArm('หีบประจำวัน', `${ART}chest_weekly.webp`); call(host, 'arenaDaily', {}, () => arenaDaily(p, now()), r => { if (!r.ok) chestCancel(); host.render(); }); } }, 'เปิดหีบ')),
      K.h('div.panel.ar-defbox', {},
        K.h('h3', {}, 'ทีมป้องกัน'),
        faces(v.defence.faces, 30),
        K.h('div.dim', {}, v.defence.set ? 'ทีมที่ตั้งไว้ (คงที่ตามตอนบันทึก)' : 'อัตโนมัติ: ทีมที่แข็งแกร่งที่สุด', ' • ', power(v.defence.power)),
        K.h('button', { onclick: () => { S.defSheet = undefined; setArenaMode('defence'); host.render(); } }, 'แก้ทีมป้องกัน'))),
    K.h('div.ar-cta', {},
      K.h('button.primary.big.ar-fight', { disabled: !!pend, onclick: () => { setArenaMode('opps'); host.render(); } }, '⚔ ท้าประลอง'),
      K.h('span.dim', {}, `วันนี้ประลองแล้ว ${v.fightsToday} ครั้ง • ฤดูกาลนี้ ${v.seasonFights} ครั้ง (ต้องมี ${ARENA.season.minFights} ครั้งเพื่อรับรางวัลฤดูกาล)`)));
}

/** what a chest / claim / purchase gave */
function gotModal(host: ArenaHost, title: string, got: Record<string, number | string[]>) {
  const rows: HTMLElement[] = [];
  for (const [k, v] of Object.entries(got)) {
    if (k === 'stones' && Array.isArray(v)) for (const f of v) rows.push(K.h('div.ar-got', {}, K.h('img', { src: stoneImg(f), alt: '' }), stoneName(f)));
    else if (k === 'rarity') rows.push(K.h('div.ar-got', {}, `หินระดับ ${v} ดาว ×1`));
    else if (typeof v === 'number' && v) rows.push(K.h('div.ar-got', {}, K.amt(k as ResKey, v.toLocaleString('en-US'), 22)));
  }
  host.render();
  host.openModal(() => K.h('div.ar-gotbox', {}, K.h('h2', {}, title), ...rows, K.h('button.primary', { onclick: () => host.closeModal() }, 'ตกลง')));
}

// ------------------------------------------------------------------ opponents + the team picker
function oppsView(host: ArenaHost, v: ArenaView): HTMLElement {
  const p = host.p;
  const free = Math.max(0, ARENA.refresh.free - v.refreshesUsed);
  const BAND = { below: 'ต่ำกว่า', near: 'สูสี', above: 'สูงกว่า' } as const;
  return K.h('div.ar-opps', {},
    K.h('div.ar-bar', {}, tickets(p),
      K.h('button', { disabled: S.busy, onclick: () => call(host, 'arenaOpponents', { refresh: true }, () => arenaOpponents(p, true, now())) },
        '↻ รายชื่อใหม่ ', free ? K.h('span.dim', {}, `(ฟรีอีก ${free})`) : K.amt('gold', ARENA.refresh.gold, 16)),
      K.h('span.dim', {}, `ท้าคนเดิมได้วันละ ${ARENA.pairPerDay} ครั้ง`)),
    v.pending ? K.h('div.panel.dim', {}, 'มีการประลองที่ยังไม่จบ — กลับไปหน้าสนามประลองเพื่อดูผล') : null,
    S.opps ? K.h('div.ar-cards', {}, ...S.opps.map(o => K.h(`div.panel.ar-opp.ar-b${o.band}`, { style: `--lc:${LEAGUES[o.league].col}` },
      K.h('div.ar-band', {}, BAND[o.band]),
      K.h('div.ar-oh', {}, leagueBadge(o.league, 40), K.h('div', {}, K.h('b', {}, o.name), K.h('div.ar-ltag', { style: `--lc:${LEAGUES[o.league].col}` }, `ลีก${LEAGUES[o.league].th}`),K.h('div', {}, K.h('b.ar-r', {}, o.rating), ' ', power(o.power)))),
      faces(o.faces, 36),
      K.h('div.ar-oa', {},
        K.h('span.dim', {}, `ท้าได้อีก ${o.left} ครั้งวันนี้`),
        K.h('button.primary', { disabled: !o.left || !!v.pending || !(p.res.arenaTicket > 0), onclick: () => picker(host, o) }, 'เลือก'))))) : K.h('div.dim', {}, 'กำลังหาคู่ประลอง…'));
}

/** the pre-fight screen: the enemy defence above, your five below, start (one ticket) */
function picker(host: ArenaHost, o: OppCard | undefined, revenge?: LogRow) {
  const p = host.p;
  let sheet = attackSheet(p);
  const pick = (slot: number) => {
    const list = p.roster.filter(canFight).slice().sort((a, b) => b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { sheet[slot] = null; keepSheet(sheet); show(); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, () => {
          const prev = sheet.indexOf(k.uuid);
          if (prev >= 0) sheet[prev] = sheet[slot];
          sheet[slot] = k.uuid;
          keepSheet(sheet);
          show();
        })))));
  };
  const slot = (i: number) => {
    const k = sheet[i] ? knight(p, sheet[i]!) : undefined;
    return k ? host.knightCard(k, () => pick(i)) : K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
  };
  const show = () => host.openModal(() => {
    const mine = teamSnap(p, sheet);
    const ok = sheet.some(Boolean);
    return K.h('div.ar-pick', {},
      K.h('h2', {}, revenge ? `แก้แค้น ${revenge.opp.name}` : `ท้าประลอง ${o!.name}`),
      o ? K.h('div.ar-enemy', {},
        K.h('div.ar-eh', {}, leagueBadge(o.league, 30), K.h('b', {}, o.name), K.h('span', {}, ` ${o.rating} คะแนน`), power(o.power)),
        K.h('div.dim', {}, 'ทีมป้องกันของคู่ประลอง (ฝั่งขวา)'),
        faces(o.faces, 44)) : K.h('div.panel.dim', {}, 'การแก้แค้นจะเจอทีมป้องกันปัจจุบันของผู้เล่นคนนั้น — แก้แค้นได้ครั้งเดียว ไม่นับรวมโควตาท้าคนเดิม'),
      K.h('div.ar-vs', {}, 'VS'),
      K.h('div.form', {},
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
      o && ok ? arenaPower(mine.power, o.power) : null, // แถบพลัง: information only
      K.h('div.dim', {}, 'ทีมของคุณ (ฝั่งซ้าย) ', power(mine.power), ` • สู้ไม่เกิน ${ARENA.fight.limit} วินาที: หมดเวลาแล้วฝ่ายที่เหลือพลังชีวิตมากกว่าชนะ (ห่างกันไม่ถึง 2% ตัดสินด้วยดาเมจที่ทำได้ เท่ากันหมดฝ่ายป้องกันชนะ) • ตั้งแต่วินาทีที่ 45 เข้าช่วงชี้ขาด: เกราะ ฮีลและโล่อ่อนลงทุก 10 วินาที • ไม่มีใครบาดเจ็บหรือตายในอารีน่า`),
      K.h('div.row.ar-go', {},
        K.h('button', { onclick: () => { sheet = strongestSheet(p); keepSheet(sheet); show(); } }, 'จัดทีมแข็งแกร่งสุด'),
        K.h('button.primary.big', { disabled: !ok || S.busy, onclick: () => start(host, o, sheet, revenge) }, '⚔ เริ่ม (', K.res('arenaTicket', 18), '1)')));
  });
  show();
}

function start(host: ArenaHost, o: OppCard | undefined, sheet: Sheet, revenge?: LogRow) {
  const p = host.p;
  const args: Record<string, unknown> = { sheet: [...sheet], ...(revenge ? { revenge: revenge.id } : { opp: o!.id }) };
  call(host, 'arenaStart', args, () => arenaStart(p, o?.id ?? '', sheet, now(), revenge?.id), r => {
    if (!r.ok || !r.match) return host.render();
    host.closeModal();
    host.launchArena(r.match, false);
  });
}

/** the fight scene ended (app.ts): report it (the server / the offline game re-runs it) and show the result */
export function arenaFightEnded(host: ArenaHost, m: MatchInit, replay: boolean, s: BattleState) {
  if (replay) { setArenaMode('log'); host.render(); return; }
  finish(host, m.id, s);
}
/** the skip button: online the fight is run here too (headless, as the offline game runs it) so its report carries a claim like a watched one; the server runs it again either way */
function skipToResult(host: ArenaHost, m: MatchInit) {
  let s: BattleState | undefined;
  if (host.online) { s = createPvp(m.att, m.def, m.seed); simulate(s, ARENA.fight.limit + 5); }
  finish(host, m.id, s);
}
function finish(host: ArenaHost, id: string, s: BattleState | undefined) {
  const p = host.p;
  call(host, 'arenaFinish', { id, ...(host.online && s ? { claim: battleClaim(s) } : {}) }, () => arenaFinish(p, id, now()), r => {
    S.mode = 'home';
    S.opps = undefined; // ratings moved: the cards are fetched again
    host.render();
    if (r.ok && r.result) resultPanel(host, r.result);
  });
}

/** the result: win / loss, the rating counting to its new value, the reward */
function resultPanel(host: ArenaHost, r: FightResult) {
  let shown = r.before;
  const ratingEl = K.h('span.ar-big', {}, r.before);
  const t0 = performance.now(), dur = 900;
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / dur);
    shown = Math.round(r.before + (r.after - r.before) * (1 - Math.pow(1 - k, 3)));
    ratingEl.textContent = String(shown);
    if (k < 1 && ratingEl.isConnected) requestAnimationFrame(tick);
  };
  host.openModal(() => K.h(`div.ar-result.${r.won ? 'win' : 'loss'}`, {},
    K.h('h2.ar-rh', {}, r.won ? 'ชนะ!' : 'แพ้'),
    K.h('div.dim', {}, r.end === 'ko' ? (r.won ? 'โค่นทีมป้องกันได้ทั้งหมด' : 'ทีมของคุณล้มทั้งหมด')
      : timeoutText(ARENA.fight.limit, { a: r.hpA, b: r.hpB, by: r.by, da: r.da, db: r.db })),
    K.h('div.ar-rchange', {}, leagueBadge(r.leagueAfter, 46), ratingEl, K.h(`span.ar-delta.${r.delta >= 0 ? 'up' : 'down'}`, {}, signed(r.delta))),
    r.leagueAfter !== r.leagueBefore ? K.h('div.ar-lchange', {}, r.leagueAfter > r.leagueBefore ? `เลื่อนขึ้นลีก${LEAGUES[r.leagueAfter].th}!` : `ตกลงลีก${LEAGUES[r.leagueAfter].th}`) : null,
    K.h('div.ar-rew', {}, r.reward.arenaCoin ? K.amt('arenaCoin', `+${r.reward.arenaCoin}`, 22) : null, r.reward.gold ? K.amt('gold', `+${r.reward.gold}`, 22) : null),
    K.h('div.dim', {}, `${r.opp.name}: ${signed(r.opp.delta)} คะแนน`),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px' },
      K.h('button', { onclick: () => { host.closeModal(); setArenaMode('log'); host.render(); } }, 'บันทึกการต่อสู้'),
      K.h('button.primary', { onclick: () => { host.closeModal(); setArenaMode('opps'); host.render(); } }, 'ท้าต่อ'))));
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ defence editor
function defenceView(host: ArenaHost, v: ArenaView): HTMLElement {
  const p = host.p;
  S.defSheet ??= strongestSheet(p);
  const sheet = S.defSheet;
  const pick = (slot: number) => {
    const list = p.roster.filter(canFight).slice().sort((a, b) => b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ทีมป้องกัน • ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { sheet[slot] = null; host.closeModal(); host.render(); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, () => {
          const prev = sheet.indexOf(k.uuid);
          if (prev >= 0) sheet[prev] = sheet[slot];
          sheet[slot] = k.uuid;
          host.closeModal(); host.render();
        })))));
  };
  const slot = (i: number) => {
    const k = sheet[i] ? knight(p, sheet[i]!) : undefined;
    return k ? host.knightCard(k, () => pick(i)) : K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
  };
  const draft = teamSnap(p, sheet);
  return K.h('div.ar-def', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'ทีมป้องกันตอนนี้'),
      faces(v.defence.faces, 40),
      K.h('div.dim', {}, v.defence.set ? 'ทีมที่ตั้งไว้ — ผู้ท้าเจอทีมนี้ตามสภาพตอนที่บันทึก (อัปเกรดอัศวินภายหลังต้องบันทึกใหม่)' : 'อัตโนมัติ — ทีมที่แข็งแกร่งที่สุดของคุณ อัปเดตทุกครั้งที่เปิดอารีน่า', ' • ', power(v.defence.power))),
    K.h('div.panel', {},
      K.h('h3', {}, 'จัดทีมป้องกันใหม่'),
      K.h('div.form', {},
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
      K.h('div.dim', {}, 'พลังรบทีมนี้ ', power(draft.power)),
      K.h('div.row', { style: 'margin-top:8px;flex-wrap:wrap;gap:6px' },
        K.h('button', { onclick: () => { S.defSheet = strongestSheet(p); host.render(); } }, 'จัดทีมแข็งแกร่งสุด'),
        K.h('button', { onclick: () => call(host, 'arenaDefence', { sheet: null }, () => arenaSetDefence(p, null, now())) }, 'ใช้ทีมอัตโนมัติ'),
        K.h('button.primary', { disabled: !sheet.some(Boolean), onclick: () => call(host, 'arenaDefence', { sheet: [...sheet] }, () => arenaSetDefence(p, [...sheet], now())) }, 'บันทึกทีมป้องกัน'))));
}

// ------------------------------------------------------------------ log, board, shop
function logView(host: ArenaHost): HTMLElement {
  const p = host.p;
  const rows = S.rows;
  if (!rows) return K.h('div.dim', {}, 'กำลังโหลดบันทึก…');
  if (!rows.length) return K.h('div.panel.dim', {}, 'ยังไม่มีการประลอง — ท้าใครสักคน หรือรอผู้ท้ามาเยือนทีมป้องกันของคุณ');
  const when = (t: number) => new Date(t).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return K.h('div.ar-log', {}, K.h('div.dim', {}, `เก็บการโจมตีและการป้องกันล่าสุดอย่างละ ${ARENA.logKeep} รายการ`),
    ...rows.map(r => K.h(`div.ar-lrow.${r.won ? 'win' : 'loss'}`, {},
      K.h('span.ar-kind', {}, r.kind === 'att' ? '⚔ โจมตี' : '🛡 ป้องกัน'),
      K.h('span.ar-res', {}, r.won ? 'ชนะ' : 'แพ้'),
      K.h('div.ar-who', {}, leagueBadge(r.opp.league, 22), K.h('b', {}, r.opp.name), K.h('span.dim', {}, ` ${r.opp.rating}`)),
      K.h(`span.ar-delta.${r.delta >= 0 ? 'up' : 'down'}`, {}, signed(r.delta)),
      K.h('span.dim.ar-when', {}, when(r.t)),
      K.h('div.ar-lact', {},
        K.h('button.ar-mini', { onclick: () => call(host, 'arenaReplay', { id: r.id }, () => arenaReplay(p, r.id, now()), x => { if (x.ok && x.match) host.launchArena(x.match, true); else host.render(); }) }, '▶ ดูย้อนหลัง'),
        r.canRevenge ? K.h('button.ar-mini.primary', { disabled: !(p.res.arenaTicket > 0), onclick: () => picker(host, undefined, r) }, 'แก้แค้น') : null,
        r.revenged ? K.h('span.dim', {}, 'แก้แค้นแล้ว') : null))));
}

function boardView(host: ArenaHost): HTMLElement {
  const b = S.board;
  if (!b) return K.h('div.dim', {}, 'กำลังโหลดอันดับ…');
  const row = (r: BoardRow) => K.h(`div.ar-brow${r.you ? '.you' : ''}`, {},
    K.h('span.ar-rk', {}, r.rank), leagueBadge(r.league, 24), K.h('b.ar-bn', {}, r.name, titleFor(r.you, r.title)), K.h('span.ar-br', {}, r.rating));
  const me = S.me;
  return K.h('div.ar-board', {},
    K.h('div.dim', {}, `${LEAGUES[LEAGUES.length - 1].th}: ${LEAGUES[LEAGUES.length - 1].min}+ คะแนน และอยู่ใน ${LEAGUES[LEAGUES.length - 1].top} อันดับแรก`),
    ...b.map(row),
    me && !b.some(r => r.you) ? K.h('div', {}, K.h('div.ar-gap', {}, '⋯'), row(me)) : null);
}

function shopView(host: ArenaHost, v: ArenaView): HTMLElement {
  const p = host.p;
  const icon = (it: ShopDef) => (it.stone ? K.h('img.resi', { src: stoneImg(stoneFamilies()[0]?.id ?? ''), alt: '', style: 'width:34px;height:34px' }) : K.res(Object.keys(it.give)[0] as ResKey, 34));
  const buy = (it: ShopDef, family?: string) => call(host, 'arenaShop', { id: it.id, ...(family ? { family } : {}) }, () => arenaShop(p, it.id, family, now()), r => { if (r.ok && r.got) gotModal(host, r.msg ?? '', r.got); else host.render(); });
  const chooseFamily = (it: ShopDef) => host.openModal(() => K.h('div', {}, K.h('h2', {}, 'เลือกตระกูลของหิน'),
    K.h('div.ar-fams', {}, ...stoneFamilies().map(f => K.h('button.ar-fam', { onclick: () => { host.closeModal(); buy(it, f.id); } }, K.h('img', { src: stoneImg(f.id), alt: '' }), stoneName(f.id))))));
  return K.h('div.ar-shop', {},
    K.h('div.ar-bar', {}, K.h('span.ar-coins', {}, K.amt('arenaCoin', (p.res.arenaCoin ?? 0).toLocaleString('en-US'), 24)), K.h('span.dim', {}, 'จำนวนซื้อรีเซ็ตทุกวันจันทร์ 06:00')),
    K.h('div.ar-items', {}, ...SHOP.map(it => {
      const left = it.week - (v.shop[it.id] ?? 0);
      return K.h('div.panel.ar-item' + (left ? '' : '.out'), {},
        icon(it), K.h('b', {}, it.th),
        K.h('span.dim', {}, `เหลือ ${left}/${it.week} สัปดาห์นี้`),
        K.h('button.primary', { disabled: !left || (p.res.arenaCoin ?? 0) < it.price, onclick: () => (it.stone ? chooseFamily(it) : buy(it)) }, K.amt('arenaCoin', it.price, 16)));
    })));
}
