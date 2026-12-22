/**
 * งานประลองของราชา on screen (rules: core/tourney.ts; offline game/tourney.ts; online server/src/tourney.ts).
 *
 *  - the arena tab's third form ("งานประลองของราชา" beside "แบบแถว (เดิม)" / "แบบลาน (ใหม่)", ui/arenaUi.ts): the two
 *    tournaments (royal, daily) with their state and countdown, sign-up (a frozen team of five healthy knights),
 *    the prize table, the title holders and the hall of fame, an unclaimed result first
 *  - the bracket: rounds side by side, results revealed by the clock, the player's path lit, ▶ on every revealed match
 *    (the iso scene, app.ts launchTourney)
 *  - the tower front (app.ts viewTower): the champion's standard (ui/standard.ts) at the right of the tower painting,
 *    a herald strip with the countdown chip along its top, and once per new royal champion (or a daily one the player
 *    took part in) the King's proclamation
 *
 * Every call returns the TRet shape offline and online. Offline the matches are worked out a few at a time
 * (`budget`), the view says `busy` until they are done and this module asks again.
 */
import { LOCALE } from '../i18n';
import { onExecFail } from './execFail';
import './tourney.css';
import type { ResKey } from './hubKit';
import { CLASSES } from '../core/data';
import {
  PLACE_TH, prizeFor, roundName, TIERS, TOURNEY,
  type Champion, type House, type Place, type TCard, type TEntrantView, type Tier, type TMatchInit, type TourneyView, type TRet,
} from '../core/tourney';
import { QUALITY_TH } from '../core/items';
import { cleanSheet, strongestSheet, type Sheet } from '../game/arena';
import { healCost, knight, type KnightRec, type Profile } from '../game/profile';
import { teamPower } from '../game/teams';
import { giftTourney, myTitles, signupBlock, tourneyClaim, tourneyHome, tourneyMatch, tourneyNow, tourneySignup, tourneyWarp, tourneyWithdraw } from '../game/tourney';
import { faces, power, type ArenaHost, type ArenaKit } from './arenaUi';
import { idleSprite } from './hubKit';
import { hasArt } from './forgeArt';
import { paintCloth, paintPole, paintShield, STD } from './standard';

export interface TourneyHost extends ArenaHost {
  tab: string;
  setTab(id: string): void;
  /** show a revealed match in the iso scene (the colosseum with the King's box) */
  launchTourney(m: TMatchInit): void;
  openKnight?(uuid: string): void;
}

let K: ArenaKit;
export const initTourneyUi = (kit: ArenaKit) => { K = kit; };
type Mode = 'home' | 'bracket';
const S: { view?: TourneyView; at: number; busy: boolean; mode: Mode; tid?: string; edge: number } = { at: 0, busy: false, mode: 'home', edge: 0 };
export const tourneyEnter = () => { S.mode = 'home'; S.at = 0; };
const BKK = { timeZone: 'Asia/Bangkok' } as const;
const clock = (t: number) => new Date(t).toLocaleTimeString(LOCALE, { ...BKK, hour: '2-digit', minute: '2-digit' });
const dayClock = (t: number) => new Date(t).toLocaleString(LOCALE, { ...BKK, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const shortDate = (t: number) => new Date(t).toLocaleDateString(LOCALE, { ...BKK, day: 'numeric', month: 'short' });
function left(ms: number): string {
  const m = Math.max(0, Math.ceil(ms / 60000));
  const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${d} วัน ${hh} ชม.` : hh ? `${hh} ชม. ${mm} นาที` : `${mm} นาที`;
}
const vnow = () => (S.view ? S.view.now + (Date.now() - S.at) : Date.now());

// ------------------------------------------------------------------ talking to the game / the server
const busyFight = (p: Profile) => !!(p.run || p.quests?.battle || p.train?.battle);
// no answer from the server: the next draw asks again instead of waiting for ever
onExecFail(() => { S.busy = false; });
function call(host: TourneyHost, cmd: string, args: Record<string, unknown>, local: () => TRet, then?: (r: TRet) => void) {
  S.busy = true;
  host.exec<TRet>(cmd, args, local, r => {
    S.busy = false;
    if (!r) return;
    if (r.view) { S.view = r.view; S.at = Date.now(); S.edge = nextEdge(r.view); }
    if (!host.online) host.save();
    if (!r.ok && r.msg) host.toast(r.msg, true);
    else if (r.msg) host.toast(r.msg);
    if (then) then(r);
    else host.render();
    if (r.view?.busy && !host.online) setTimeout(() => refresh(host, true), 30);
  });
}
/** the next moment the view changes by itself (a lock, a round, an end) */
function nextEdge(v: TourneyView): number {
  const t = v.now;
  const marks = v.cards.flatMap(c => [c.openAt, c.lockAt, c.endAt, ...(c.bracket?.nextAt ? [c.bracket.nextAt] : [])]).filter(x => x > t);
  return marks.length ? Math.min(...marks) : Infinity;
}
/** ask again if the view is old or a lock / round / end has passed since (no call during a climb or a fight) */
export function refresh(host: TourneyHost, force = false) {
  const p = host.p;
  if (S.busy || busyFight(p)) return;
  if (!force && S.view && Date.now() - S.at < 60_000 && vnow() < S.edge) return;
  call(host, 'tourneyHome', {}, () => tourneyHome(p, Date.now(), 40), () => host.render());
}
/** the latest view (the hub's standard and herald read it; may be undefined before the first answer) */
export const tourneyLatest = () => S.view;

// countdowns tick on screen without re-rendering
let ticker = 0;
function tickCountdowns() {
  const t = vnow();
  for (const el of document.querySelectorAll<HTMLElement>('[data-cd]')) el.textContent = left(Number(el.dataset.cd) - t);
}
function ensureTicker(host: TourneyHost) {
  if (ticker) return;
  ticker = window.setInterval(() => {
    tickCountdowns();
    if (S.view && vnow() >= S.edge && (host.tab === 'tower' || host.tab === 'arena')) refresh(host);
  }, 15_000);
}
const cd = (until: number) => K.h('b.tn-cd', { 'data-cd': String(until) }, left(until - vnow()));

// ------------------------------------------------------------------ small pieces
const TIER_ICON: Record<Tier, string> = { royal: '♛', daily: '⚔' };
const STATE_TH: Record<TCard['state'], string> = { upcoming: 'เร็ว ๆ นี้', open: 'เปิดรับสมัคร', locked: 'จับสายแล้ว', running: 'กำลังแข่ง', finished: 'จบแล้ว' };
export function shield(house: House, size = 22): HTMLElement {
  const cv = document.createElement('canvas');
  cv.className = 'tn-shield';
  cv.style.width = `${size}px`; cv.style.height = `${size}px`;
  paintShield(cv, size, house);
  return cv;
}
/** the title tag beside a name */
/** a painted picture from /ui-art (packed by art/iso_backdrops.py), or null when it is not packed (the caller keeps its code-drawn look) */
const pic = (name: string, cls: string) => (hasArt(name) ? K.h(`img.${cls}`, { src: `/ui-art/${name}.webp`, alt: '' }) : null);
/** the King's face and shoulders out of his throne portrait (a crop of tourney_king, see .tn-kface in tourney.css) */
const kingFace = (cls: string) => (hasArt('tourney_king') ? K.h(`div.tn-kface.${cls}`, { role: 'img', 'aria-label': 'ราชา' }) : null);
export const titleTag = (t?: string) => (t ? K.h('span.tn-title', { title: 'ฉายาจากงานประลองของราชา' }, pic('tourney_title_crest', 'tn-crest') ?? '♛ ', t) : null);
/** the player's own title(s) (offline from the save; online from the last view) */
export function myTitle(p: Profile, online: boolean): string | undefined {
  if (!online) return myTitles(p)[0];
  return S.view?.champs.find(c => c.you)?.title;
}
/** the title tag for a name on a board or in the chat: the server's `title`, or the player's own (from the last view) */
export function titleFor(you: boolean | undefined, title?: string): HTMLElement | null {
  const t = title ?? (you ? S.view?.champs.find(c => c.you)?.title : undefined);
  return t && K ? titleTag(t) : null;
}
function when(c: TCard): HTMLElement {
  if (c.state === 'upcoming') return K.h('span', {}, 'เปิดรับสมัครใน ', cd(c.openAt));
  if (c.state === 'open') return K.h('span', {}, 'ปิดรับสมัครใน ', cd(c.lockAt), K.h('span.dim', {}, ` • แข่ง ${dayClock(c.startAt)}`));
  if (c.state === 'locked') return K.h('span', {}, 'รอบแรกใน ', cd(c.bracket?.nextAt ?? c.startAt));
  if (c.state === 'running') return K.h('span', {}, `${roundName(c.bracket?.rounds ?? 5, c.bracket?.revealed ?? 0)} ใน `, cd(c.bracket?.nextAt ?? c.endAt));
  return K.h('span', {}, `จบเมื่อ ${dayClock(c.endAt)}`);
}

// ------------------------------------------------------------------ the arena tab's form
export function tourneyView(host: TourneyHost): HTMLElement {
  ensureTicker(host);
  if (!S.view || (Date.now() - S.at > 60_000) || vnow() >= S.edge) queueMicrotask(() => refresh(host));
  const v = S.view;
  if (!v) return K.h('div.dim.ar-wait', {}, 'กำลังเปิดประตูลานประลองของราชา…');
  if (S.mode === 'bracket') {
    const c = v.cards.find(x => x.tid === S.tid);
    if (c?.bracket) return bracketView(host, v, c);
    S.mode = 'home';
  }
  const pending = v.cards.filter(c => c.result && !c.result.claimed);
  const focus = TIERS.map(t => v.cards.filter(c => c.tier === t).sort((a, b) => b.n - a.n)[0]).filter((c): c is TCard => !!c);
  return K.h('div.tn', {},
    __TESTER__ && v.warp ? testerBar(host) : null,
    ...pending.map(c => resultCard(host, c)),
    hasArt('tourney_king') ? K.h('div.panel.tn-king', {}, kingFace('tn-kimg'),
      K.h('div', {}, K.h('div.tn-kq', {}, '“อัศวินผู้กล้าแห่งนคร จงส่งทีมของเจ้ามาประลองต่อหน้าเรา”'),
        K.h('div.dim', {}, 'แข่งแพ้คัดออก • แชมป์ได้ฉายา ถ้วยรางวัล และธงโบกสะบัดหน้าหอคอยวิญญาณ'))) : null,
    K.h('div.tn-cards', {}, ...focus.map(c => tierCard(host, v, c))),
    champsPanel(host, v),
    rulesPanel());
}

function testerBar(host: TourneyHost): HTMLElement {
  const p = host.p;
  return K.h('div.panel.tn-test', {},
    K.h('b', {}, '⏩ ทดสอบ: '), 'นาฬิกางานประลองเดินเร็วกว่าจริง (ลิงก์ ?gift=tourney • ออฟไลน์เท่านั้น)',
    K.h('div.row', {},
      K.h('button.ar-mini', { onclick: () => call(host, 'tourneyWarp', {}, () => tourneyWarp(p, 'next', Date.now())) }, 'ข้ามไปช่วงถัดไป'),
      K.h('button.ar-mini', { onclick: () => call(host, 'tourneyWarp', {}, () => tourneyWarp(p, 'end', Date.now())) }, 'ข้ามไปจบงาน'),
      K.h('button.ar-mini', { onclick: () => call(host, 'tourneyWarp', {}, () => tourneyWarp(p, 'off', Date.now())) }, 'กลับเวลาจริง')));
}

function tierCard(host: TourneyHost, v: TourneyView, c: TCard): HTMLElement {
  const T = TOURNEY.tiers[c.tier];
  const st = c.state;
  const champ = v.champs.find(x => x.tier === c.tier);
  const me = c.me;
  return K.h(`div.panel.tn-card.tn-${c.tier}.st-${st}`, {},
    K.h('div.tn-ch', {},
      K.h('span.tn-ico', {}, TIER_ICON[c.tier]),
      K.h('div', {}, K.h('h3.tn-name', {}, T.th), K.h('div.dim', {}, c.tier === 'royal' ? 'ทุกสัปดาห์ • 32 ทีม • ฉายา “' + T.title + '”' : 'ทุกวัน • 16 ทีม • ฉายา “' + T.title + '”')),
      K.h(`span.tn-state.s-${st}`, {}, STATE_TH[st])),
    K.h('div.tn-when', {}, when(c)),
    K.h('div.tn-meta.dim', {},
      `รับสมัคร ${dayClock(c.openAt)} – ${clock(c.lockAt)} • รอบละ ${TOURNEY.roundMin} นาที • ชิงชนะเลิศ ${clock(c.endAt)}`,
      T.fee ? ` • ค่าสมัคร: ตั๋วอารีน่า ${T.fee} ใบ (คืนเมื่อถอนตัว)` : ' • ไม่มีค่าสมัคร',
      host.online ? ` • สมัครแล้ว ${c.signed}/${c.max} คน (ที่ว่างเติมด้วยตระกูลอัศวิน)` : ' • คู่แข่งคือตระกูลอัศวินทั่วนคร'),
    me ? K.h('div.tn-me', {}, K.h('b', {}, 'ทีมที่ส่งแข่ง: '), power(me.power), faces(me.faces, 30), K.h('span.dim', {}, ' (ทีมนี้ถูกบันทึกไว้แล้ว — ใช้ทีมนี้แข่งทั้งงาน)')) : null,
    K.h('div.row.tn-act', {},
      st === 'open' ? K.h('button.primary', { disabled: !v.unlocked, onclick: () => picker(host, c) }, me ? 'เปลี่ยนทีม' : 'ส่งทีมเข้าประลอง') : null,
      st === 'open' && me ? K.h('button', { onclick: () => call(host, 'tourneyWithdraw', { tier: c.tier }, () => tourneyWithdraw(host.p, c.tier, Date.now())) }, 'ถอนตัว') : null,
      c.bracket ? K.h('button' + (st === 'running' ? '.primary' : ''), { onclick: () => { S.mode = 'bracket'; S.tid = c.tid; host.render(); } }, st === 'finished' ? 'ดูสายการแข่งขัน' : '⚔ ดูสายการแข่งขัน') : null,
      K.h('button', { onclick: () => prizeTable(host, c.tier) }, 'ตารางรางวัล'),
      champ ? K.h('span.tn-holder', {}, 'ผู้ครองฉายา: ', shield(champ.house, 18), K.h('b', {}, champ.name), champ.you ? K.h('span.tag.ok', {}, 'คุณ') : null) : null),
    !v.unlocked ? K.h('div.red', {}, `ส่งทีมได้เมื่อผ่านหอคอยชั้น ${TOURNEY.unlockFloor}`) : null,
    c.result ? K.h('div.tn-res', {}, `ผลของคุณ: ${PLACE_TH[c.result.place]}`, c.result.claimed ? K.h('span.dim', {}, ' • รับรางวัลแล้ว') : null) : null);
}

function resultCard(host: TourneyHost, c: TCard): HTMLElement {
  const r = c.result!;
  const T = TOURNEY.tiers[c.tier];
  return K.h(`div.panel.tn-result.p-${r.place}`, {},
    K.h('div.tn-rh', {}, r.place === 'champion' ? '🏆 ' : '⚔ ', K.h('b', {}, `${T.th} ${shortDate(c.endAt)}: ${PLACE_TH[r.place]}`)),
    prizeRow(r.prize),
    r.injured.length ? K.h('div.ia-inj', {}, K.h('b', {}, `บาดเจ็บจากนัดสุดท้าย ${r.injured.length} คน (ไม่มีใครตาย): `), r.injured.map(x => x.name).join(', ')) : K.h('div.dim', {}, 'นัดสุดท้ายไม่มีใครบาดเจ็บ'),
    K.h('div.row', {},
      K.h('button.primary', { onclick: () => claim(host, c) }, 'รับรางวัล'),
      c.bracket ? K.h('button', { onclick: () => { S.mode = 'bracket'; S.tid = c.tid; host.render(); } }, 'ดูสายการแข่งขัน') : null,
      r.injured.length && host.openKnight ? K.h('button', { onclick: () => host.openKnight!(r.injured[0].uuid) }, 'ไปรักษา') : null));
}
function prizeRow(pz: { arenaCoin: number; gold: number; shards: number; item?: number }): HTMLElement {
  return K.h('div.ar-rew.tn-prize', {},
    pz.arenaCoin ? K.amt('arenaCoin', `+${pz.arenaCoin}`, 20) : null,
    pz.gold ? K.amt('gold', `+${pz.gold.toLocaleString('en-US')}`, 20) : null,
    pz.shards ? K.amt('shards' as ResKey, `+${pz.shards}`, 20) : null,
    pz.item ? K.h('span.tn-item', {}, `อุปกรณ์ระดับ${QUALITY_TH[pz.item]} 1 ชิ้น`) : null);
}
function claim(host: TourneyHost, c: TCard) {
  call(host, 'tourneyClaim', { tid: c.tid }, () => tourneyClaim(host.p, c.tid, Date.now()), r => {
    host.render();
    if (r.ok && c.result) resultModal(host, c);
  });
}
function resultModal(host: TourneyHost, c: TCard) {
  const r = c.result!;
  const champ = r.place === 'champion';
  host.openModal(() => K.h(`div.tn-done.p-${r.place}`, {},
    champ ? pic('tourney_trophy', 'tn-trophy') : null,
    K.h('h2', {}, champ ? `🏆 คุณคือแชมป์${TOURNEY.tiers[c.tier].th}!` : `${TOURNEY.tiers[c.tier].th}: ${PLACE_TH[r.place]}`),
    champ ? K.h('div.tn-crowned', {}, 'ได้รับฉายา ', titleTag(TOURNEY.tiers[c.tier].title), ' — ธงของคุณโบกสะบัดหน้าหอคอยแล้ว') : null,
    K.h('div.dim', {}, 'รางวัลเข้าคลังแล้ว:'),
    prizeRow(r.prize),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px' },
      champ ? K.h('button.primary', { onclick: () => { host.closeModal(); host.setTab('tower'); } }, 'ไปดูธงหน้าหอคอย') : null,
      K.h('button', { onclick: () => host.closeModal() }, 'ปิด'))));
}

function champsPanel(host: TourneyHost, v: TourneyView): HTMLElement {
  return K.h('div.panel.tn-champs', {},
    K.h('h3', {}, pic('tourney_trophy', 'tn-h3cup'), 'ผู้ครองฉายาแห่งนคร'),
    K.h('div.tn-holders', {}, ...TIERS.map(t => {
      const c = v.champs.find(x => x.tier === t);
      return K.h('div.tn-hold', {},
        standardEl(c, t, 'mini'),
        K.h('div', {}, K.h('div.dim', {}, TOURNEY.tiers[t].th),
          c ? K.h('div', {}, K.h('b', {}, c.name), c.you ? K.h('span.tag.ok', {}, 'คุณ') : null) : K.h('div.dim', {}, 'ยังไม่มีผู้ชนะ'),
          c ? titleTag(c.title) : null,
          c ? K.h('div.dim', {}, `ชนะเมื่อ ${dayClock(c.at)} • ⚔ ${c.power.toLocaleString('en-US')}`) : null));
    })),
    K.h('div.row', {}, K.h('button', { onclick: () => hallModal(host, v) }, `หอเกียรติยศ (${v.hall.length})`)));
}

function rulesPanel(): HTMLElement {
  return K.h('div.panel', {}, K.h('h3', {}, 'กติกางานประลองของราชา'),
    K.h('ul.ia-rules', {},
      K.h('li', {}, 'ราชาต้องการอัศวินที่แกร่งพอจะรับใช้ จึงจัดงานประลองแบบแพ้คัดออก ', K.h('b', {}, 'ผู้เล่นดูอย่างเดียว'), ' — ทุกนัดสู้ในลานกลาดิเอเตอร์ 5 ต่อ 5 ไม่เกิน 100 วินาที หมดเวลาแล้วฝ่ายที่เหลือพลังชีวิต (สัดส่วน) มากกว่าชนะ ห่างกันไม่ถึง 2% ตัดสินด้วยดาเมจที่ทำได้ (วินาทีที่ 50 เป็นต้นไปเข้าช่วงชี้ขาด เกราะ ฮีลและโล่อ่อนลงเรื่อย ๆ)'),
      K.h('li', {}, 'ส่งทีม 5 คนที่ไม่บาดเจ็บ ทีมจะถูก ', K.h('b', {}, 'บันทึกไว้ตอนส่ง'), ' (เลเวล อุปกรณ์ สกิล) ส่งใหม่ได้จนปิดรับสมัคร หลังจากนั้นจะฝึกหรือเปลี่ยนอุปกรณ์อย่างไรก็ไม่มีผลกับงานนี้'),
      K.h('li', {}, 'ปิดรับสมัครแล้วจับสายตามพลังทีม (ทีมแกร่งสุดสองทีมพบกันได้แค่รอบชิง) ที่ว่างเติมด้วยตระกูลอัศวินแห่งนคร ผลแต่ละรอบประกาศทุก 10 นาที'),
      K.h('li', {}, 'ไม่มีใครตาย: เมื่องานจบ อัศวินที่ล้มใน ', K.h('b', {}, 'นัดสุดท้ายของคุณ'), ' (นัดที่ตกรอบ หรือนัดชิง) จะบาดเจ็บ ต้องรักษาที่ค่าย — รอบก่อนหน้าไม่นับ'),
      K.h('li', {}, 'รางวัลตามอันดับเป็นของในเกมเท่านั้น ไม่มีการเดิมพันหรือทายผล แชมป์ได้ฉายาข้างชื่อ ประกาศทั่วนคร และธงประจำตัวหน้าหอคอยจนกว่าจะมีแชมป์คนใหม่')));
}

function prizeTable(host: TourneyHost, tier: Tier) {
  const fl = host.p.stats.highestFloor;
  const places: Place[] = tier === 'royal' ? ['champion', 'final', 'semi', 'quarter', 'r16', 'entry'] : ['champion', 'final', 'semi', 'quarter', 'r16'];
  host.openModal(() => K.h('div.tn-prizes', {},
    K.h('h2', {}, `ตารางรางวัล: ${TOURNEY.tiers[tier].th}`),
    K.h('div.dim', {}, `Gold คิดจากชั้นสูงสุดของคุณ (ชั้น ${Math.min(fl, TOURNEY.prizeFloorCap)}; นับไม่เกินชั้น ${TOURNEY.prizeFloorCap}) • รับรางวัลได้ครั้งเดียวหลังงานจบ`),
    K.h('table.tn-pt', {},
      K.h('tr', {}, K.h('th', {}, 'อันดับ'), K.h('th', {}, 'เหรียญอารีน่า'), K.h('th', {}, 'Gold'), K.h('th', {}, 'หินวิญญาณ'), K.h('th', {}, 'อื่น ๆ')),
      ...places.map(pl => {
        const z = prizeFor(tier, pl, fl);
        const label = pl === 'r16' && tier === 'daily' ? 'แพ้รอบแรก' : pl === 'entry' ? 'แพ้รอบแรก' : PLACE_TH[pl];
        return K.h(`tr.p-${pl}`, {}, K.h('td', {}, label), K.h('td', {}, z.arenaCoin), K.h('td', {}, z.gold ? z.gold.toLocaleString('en-US') : '—'), K.h('td', {}, z.shards || '—'),
          K.h('td', {}, [z.item ? `อุปกรณ์${QUALITY_TH[z.item]}` : '', pl === 'champion' ? `ฉายา “${TOURNEY.tiers[tier].title}” + ธงหน้าหอคอย` : ''].filter(Boolean).join(' • ') || '—'));
      })),
    K.h('div.dim', {}, 'ไม่มีอัศวินระดับสูงสุดเป็นรางวัล อัตราอัญเชิญและการันตีไม่เปลี่ยน')));
}

function hallModal(host: TourneyHost, v: TourneyView) {
  host.openModal(() => K.h('div.tn-hall', {},
    K.h('h2', {}, 'หอเกียรติยศ'),
    v.hall.length ? K.h('div.tn-hrows', {}, ...v.hall.map(c => K.h('div.tn-hrow' + (c.you ? '.you' : ''), {},
      shield(c.house, 26),
      K.h('span.tn-hn', {}, K.h('b', {}, c.name), c.you ? K.h('span.tag.ok', {}, 'คุณ') : null),
      titleTag(c.title),
      K.h('span.dim', {}, `${TIER_ICON[c.tier]} ${TOURNEY.tiers[c.tier].short} • ${shortDate(c.at)}`))))
      : K.h('div.dim', {}, 'ยังไม่มีแชมป์ — งานแรกใกล้เข้ามาแล้ว')));
}

// ------------------------------------------------------------------ sign-up
const SHEET_KEY = 'fk-tourney-sheet';
function savedSheet(p: Profile): Sheet {
  let s: Sheet | undefined;
  try { s = JSON.parse(localStorage.getItem(SHEET_KEY) ?? 'null') ?? undefined; } catch { s = undefined; }
  const out = cleanSheet(p, Array.isArray(s) ? s : undefined);
  return out.map(u => (u && knight(p, u)?.life === 'healthy' ? u : null));
}
const keepSheet = (s: Sheet) => { try { localStorage.setItem(SHEET_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

function picker(host: TourneyHost, c: TCard) {
  const p = host.p;
  let sheet = savedSheet(p);
  if (!sheet.some(Boolean)) sheet = strongestSheet(p).map(u => (u && knight(p, u)?.life === 'healthy' ? u : null));
  const healthy = (k: KnightRec) => k.life === 'healthy';
  const pick = (slot: number) => {
    const list = p.roster.slice().sort((a, b) => +healthy(b) - +healthy(a) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { sheet[slot] = null; keepSheet(sheet); show(); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, healthy(k) ? () => {
          const prev = sheet.indexOf(k.uuid);
          if (prev >= 0) sheet[prev] = sheet[slot];
          sheet[slot] = k.uuid;
          keepSheet(sheet);
          show();
        } : () => host.toast(`${k.name} บาดเจ็บ — รักษาที่ค่ายก่อน (${healCost(k)} Gold)`, true), healthy(k) ? null : K.h('div.red', {}, 'บาดเจ็บ — ต้องรักษาก่อน'))))));
  };
  const slot = (i: number) => {
    const k = sheet[i] ? knight(p, sheet[i]!) : undefined;
    return k ? host.knightCard(k, () => pick(i)) : K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
  };
  const T = TOURNEY.tiers[c.tier];
  const show = () => host.openModal(() => {
    const tp = teamPower(p, sheet);
    const why = signupBlock(p, sheet);
    return K.h('div.ar-pick.tn-pick', {},
      K.h('div.tn-phead', {}, kingFace('tn-pking'), K.h('div', {},
        K.h('h2', {}, `${TIER_ICON[c.tier]} ส่งทีมเข้า${T.th}`),
        hasArt('tourney_king') ? K.h('div.tn-kq', {}, '“จงเลือกอัศวินที่ดีที่สุดของเจ้า”') : null)),
      K.h('div.dim', {}, `ปิดรับสมัคร ${dayClock(c.lockAt)} • ทีมจะถูกบันทึกไว้ตอนกดส่ง (ส่งใหม่ได้จนปิดรับสมัคร)`),
      K.h('div.tn-pp', {}, K.h('b', {}, 'พลังทีม '), K.h('span.ar-pow', {}, '⚔ ', tp.total.toLocaleString('en-US'))),
      K.h('div.form', {},
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
      why ? K.h('div.red', {}, why) : null,
      K.h('div.dim', {}, 'อัศวินที่ล้มในนัดสุดท้ายของคุณจะบาดเจ็บเมื่องานจบ (ไม่มีใครตาย)', T.fee && !c.me ? ` • ค่าสมัคร: ตั๋วอารีน่า ${T.fee} ใบ (มี ${p.res.arenaTicket ?? 0})` : ''),
      K.h('div.row.ar-go', {},
        K.h('button', { onclick: () => { sheet = strongestSheet(p).map(u => (u && knight(p, u)?.life === 'healthy' ? u : null)); keepSheet(sheet); show(); } }, 'จัดทีมแข็งแกร่งสุด'),
        K.h('button', { onclick: () => prizeTable(host, c.tier) }, 'ตารางรางวัล'),
        K.h('button.primary.big', { disabled: !!why || S.busy, onclick: () => signup(host, c, sheet) }, c.me ? 'บันทึกทีมใหม่' : 'ส่งทีม', T.fee && !c.me ? K.h('span', {}, ' (', K.res('arenaTicket', 18), String(T.fee), ')') : '')));
  });
  show();
}
function signup(host: TourneyHost, c: TCard, sheet: Sheet) {
  call(host, 'tourneySignup', { tier: c.tier, sheet: [...sheet] }, () => tourneySignup(host.p, c.tier, sheet, Date.now()), r => {
    if (r.ok) host.closeModal();
    host.render();
  });
}

// ------------------------------------------------------------------ the bracket
/** a knightly house's name without the 'ตระกูล' and the city (the full name is in the row's tooltip) */
const short = (n: string) => (n.startsWith('ตระกูล') ? n.slice(6).replace(/ แห่ง.*$/, '') : n);
function bracketView(host: TourneyHost, v: TourneyView, c: TCard): HTMLElement {
  const b = c.bracket!;
  const T = TOURNEY.tiers[c.tier];
  const ent = b.entrants;
  const youSlot = ent.findIndex(e => e.you);
  const onPath = (slot: number) => slot === youSlot;
  const col = (r: number) => {
    const ms = b.matches[r];
    const reveal = r < b.revealed;
    const head = K.h('div.tn-rh2', {}, K.h('b', {}, roundName(b.rounds, r)), K.h('span.dim', {}, reveal ? ' ✓' : ` ${clock(c.endAt - (b.rounds - 1 - r) * c.roundMs)}`));
    if (!ms) return K.h('div.tn-col', {}, head, K.h('div.tn-colb', {}, ...Array.from({ length: 2 ** (b.rounds - 1 - r) }, () => K.h('div.tn-m.tbd', {}, K.h('div.tn-row', {}, '—'), K.h('div.tn-row', {}, '—')))));
    return K.h('div.tn-col', {}, head, K.h('div.tn-colb', {}, ...ms.map((m, i) => {
      const row = (slot: number, side: 0 | 1) => {
        const e: TEntrantView = ent[slot];
        const won = m.w === side, lost = m.w !== undefined && m.w !== side;
        return K.h('div.tn-row' + (won ? '.won' : '') + (lost ? '.lost' : '') + (onPath(slot) ? '.you' : ''), { title: `${e.name} • มือวาง ${e.seed} • ⚔ ${e.power.toLocaleString('en-US')}` },
          K.h('span.tn-seed', {}, e.seed), shield(e.house, 16), K.h('span.tn-nm', {}, short(e.name)), e.title ? K.h('span.tn-tt', {}, pic('tourney_title_crest', 'tn-crest') ?? '♛') : null,
          m.w !== undefined ? K.h('span.tn-hp', {}, `${Math.round((side ? m.hpB! : m.hpA!) * 100)}%`) : K.h('span.tn-pw', {}, e.power.toLocaleString('en-US')));
      };
      const mine = onPath(m.a) || onPath(m.b);
      const isFinal = r === b.rounds - 1;
      return K.h('div.tn-m' + (mine ? '.mine' : '') + (isFinal ? '.final' : ''), {},
        row(m.a, 0), row(m.b, 1),
        m.w !== undefined ? K.h('button.tn-watch' + (mine || isFinal ? '.hot' : ''), { title: 'ชมการแข่งขัน', onclick: () => watch(host, c, r, i) }, '▶') : null);
    })));
  };
  const champ = b.revealed >= b.rounds ? v.champs.find(x => x.tid === c.tid) ?? v.hall.find(x => x.tid === c.tid) : undefined;
  return K.h('div.tn-br' + (hasArt('tourney_bracket_bg') ? '.painted' : ''), {},
    K.h('div.tn-bar', {},
      K.h('button', { onclick: () => { S.mode = 'home'; host.render(); } }, '‹ กลับ'),
      K.h('b', {}, `${TIER_ICON[c.tier]} ${T.th} • ${shortDate(c.startAt)}`),
      K.h(`span.tn-state.s-${c.state}`, {}, STATE_TH[c.state]),
      b.nextAt ? K.h('span', {}, `${roundName(b.rounds, b.revealed)} ประกาศใน `, cd(b.nextAt)) : null,
      youSlot >= 0 ? K.h('span.dim', {}, 'เส้นทางของคุณเป็นสีฟ้า • ▶ ชมนัดที่ประกาศผลแล้ว') : K.h('span.dim', {}, '▶ ชมนัดที่ประกาศผลแล้ว'),
      __TESTER__ && v.warp ? K.h('button.ar-mini', { onclick: () => call(host, 'tourneyWarp', {}, () => tourneyWarp(host.p, 'next', Date.now())) }, '⏩ (ทดสอบ) รอบถัดไป') : null),
    K.h('div.panel.tn-tree', { style: `--rounds:${b.rounds};--r1:${b.rounds - 1}` }, ...Array.from({ length: b.rounds }, (_, r) => col(r)),
      K.h('div.tn-col.tn-champcol', {}, K.h('div.tn-rh2', {}, K.h('b', {}, '♛ แชมป์')), K.h('div.tn-colb', {},
        champ ? K.h('div.tn-champ', {}, standardEl(champ, c.tier, 'mini'), K.h('b', {}, champ.name), titleTag(champ.title)) : K.h('div.tn-champ.dim', {}, '?')))));
}
function watch(host: TourneyHost, c: TCard, r: number, i: number) {
  call(host, 'tourneyMatch', { tid: c.tid, r, i }, () => tourneyMatch(host.p, c.tid, r, i, Date.now()), x => {
    if (x.ok && x.match) host.launchTourney(x.match); else host.render();
  });
}
/** back from watching a match: the bracket again */
export function tourneyWatched(host: TourneyHost, m: TMatchInit) { S.mode = 'bracket'; S.tid = m.tid; host.render(); }

// ------------------------------------------------------------------ the standard (tower front, champion lists, the proclamation)
type StdSize = 'tower' | 'mini' | 'big' | 'side';
/** the figure under a standard: the champion's profile picture (as that knight's idle art) when they set one, else their lead knight */
function standardKnight(c: Champion | undefined): HTMLElement | null {
  const av = (c as { avatar?: string } | undefined)?.avatar;
  const cls = av && CLASSES[av] ? av : c?.lead && CLASSES[c.lead.classId] ? c.lead.classId : undefined;
  return cls ? idleSprite(CLASSES[cls].sprite, 96) : null;
}
/** the standard of a champion (or the empty one of a tier): painted pole + cloth, the title on the ribbon, the lead knight, the name on the plinth */
export function standardEl(c: Champion | undefined, tier: Tier, size: StdSize, extra?: { empty?: string; foot?: string }): HTMLElement {
  if (hasArt('tourney_banner_champion')) return standardArt(c, tier, size, extra);
  const pole = document.createElement('canvas'), cloth = document.createElement('canvas');
  pole.className = 'std-pole'; cloth.className = 'std-cloth-cv';
  const house: House = c?.house ?? { c1: '#1a2140', c2: '#6a6450', crest: 'crown' };
  const knightEl = standardKnight(c);
  const el = K.h(`div.std.std-${size}.std-${tier}` + (c ? '' : '.empty'), { style: `--c1:${house.c1};--c2:${house.c2};--rib:${STD.ribbonY * 100}%;--plinth:${STD.plinthTop * 100}%`, title: c ? `${c.name} • ${c.title}` : '' },
    pole,
    K.h('div.std-cloth', {}, cloth,
      K.h('div.std-rib', {}, c ? c.title : (extra?.empty ?? 'ธงว่าง'))),
    knightEl ? K.h('div.std-knight', {}, knightEl) : (!c ? K.h('div.std-knight.ghost', {}, '?') : null),
    K.h('div.std-plate', {}, K.h('b', {}, c ? c.name : 'รอผู้ชนะ'), extra?.foot ? K.h('span', {}, extra.foot) : null));
  // paint at the real size once it is in the page (and again if it changes)
  const paint = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    paintPole(pole, w, h); paintCloth(cloth, w, h, house, tier, !c);
    pole.style.width = cloth.style.width = `${w}px`; pole.style.height = cloth.style.height = `${h}px`;
    if (knightEl) {
      const s = Math.round(Math.min(w * 0.78, h * 0.36));
      knightEl.style.transform = `scale(${s / 96})`;
    }
  };
  requestAnimationFrame(paint);
  if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => paint()); ro.observe(el); }
  return el;
}

/** the painted champion's banner (art/iso_src/tourney_banner_champion.png, 256x512): the lead knight stands in its empty middle panel
 *  on the house's colours, the title sits on the purple band under it and the name on a plaque over the pole. The panel's place
 *  on the picture (fractions of its width and height) is measured on the packed image. */
const BANNER = { panel: { l: 0.30, r: 0.70, t: 0.295, b: 0.53 }, band: { t: 0.545, b: 0.635 }, plaque: { t: 0.79, b: 0.905 } };
function standardArt(c: Champion | undefined, tier: Tier, size: StdSize, extra?: { empty?: string; foot?: string }): HTMLElement {
  const house: House = c?.house ?? { c1: '#1a2140', c2: '#6a6450', crest: 'crown' };
  const knightEl = standardKnight(c);
  const P = BANNER.panel, B = BANNER.band, Q = BANNER.plaque;
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  const panel = K.h('div.sa-panel', { style: `left:${pct(P.l)};right:${pct(1 - P.r)};top:${pct(P.t)};bottom:${pct(1 - P.b)}` },
    knightEl ? K.h('div.sa-knight', {}, knightEl) : K.h('div.sa-ghost', {}, c ? '' : '?'));
  const box = K.h('div.sa-box', {},
    K.h('img.sa-img', { src: '/ui-art/tourney_banner_champion.webp', alt: '' }),
    panel,
    K.h('div.sa-rib', { style: `top:${pct(B.t)};bottom:${pct(1 - B.b)}` }, c ? c.title : (extra?.empty ?? 'ธงว่าง')),
    K.h('div.sa-plaque', { style: `top:${pct(Q.t)};bottom:${pct(1 - Q.b)}` }, K.h('b', {}, c ? c.name : 'รอผู้ชนะ'), extra?.foot ? K.h('span', {}, extra.foot) : null));
  const el = K.h(`div.std.std-art.std-${size}.std-${tier}` + (c ? '' : '.empty'), { style: `--c1:${house.c1};--c2:${house.c2}`, title: c ? `${c.name} • ${c.title}` : '' }, box);
  const fit = () => {
    if (!knightEl) return;
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    // the whole figure fits the panel (its height over the feet, data-rise); only a very tall weapon may be cut, never a head
    const rise = Math.min(+(knightEl.dataset.rise ?? 0), 96);
    knightEl.style.transform = `scale(${rise ? Math.min(w * 1.25 / 96, (h * 0.98 + 8) / (rise + 14)) : Math.min(w * 1.25, h * 1.15) / 96})`;
  };
  requestAnimationFrame(fit);
  if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => fit()); ro.observe(el); }
  return el;
}

/** the tower front: the champion's standard at the right of the painting, the herald strip and the countdown along its top */
export function towerFront(host: TourneyHost): HTMLElement[] {
  ensureTicker(host);
  queueMicrotask(() => refresh(host));
  const v = S.view;
  const royal = v?.champs.find(c => c.tier === 'royal'), daily = v?.champs.find(c => c.tier === 'daily');
  const main = royal ?? daily;
  const mainTier: Tier = royal ? 'royal' : daily ? 'daily' : 'royal';
  const next = v?.cards.find(c => c.tier === 'royal' && c.state !== 'finished') ?? v?.cards.find(c => c.tier === 'royal');
  const std = standardEl(main, mainTier, 'tower', { empty: 'ธงว่าง', foot: main ? `${TIER_ICON[mainTier]} ${TOURNEY.tiers[mainTier].short}` : next ? `งานแรก ${dayClock(next.startAt)}` : undefined });
  std.addEventListener('click', () => (main ? proclaim(host, main, false) : (host.setTab('arena'), openTourneyForm(host))));
  const out: HTMLElement[] = [K.h('div.ht-std', {}, std)];
  if (royal && daily) {
    const side = standardEl(daily, 'daily', 'side');
    side.addEventListener('click', () => proclaim(host, daily, false));
    out.push(K.h('div.ht-std2', {}, side));
  }
  out.push(heraldStrip(host, v));
  maybeProclaim(host, v);
  return out;
}

/** the countdown chip and the herald's scrolling line along the top of the painting */
function heraldStrip(host: TourneyHost, v: TourneyView | undefined): HTMLElement {
  const chip = chipEl(host, v);
  const her = v?.herald ?? [];
  const line = her.length ? her.map(c => `📯 ราชาประกาศ: ${c.name} คว้าชัย${TOURNEY.tiers[c.tier].th} ได้รับฉายา “${c.title}”!`).join('   ✦   ') : '';
  return K.h('div.ht-herald' + (line ? '.on' : ''), {},
    chip,
    line ? K.h('div.hh-run' + (hasArt('tourney_herald_scroll') ? '.painted' : ''), { onclick: () => proclaim(host, her[0], false) }, K.h('div.hh-text', { style: `--len:${line.length}` }, line, K.h('span', { 'aria-hidden': 'true' }, '   ✦   ' + line))) : null);
}
function chipEl(host: TourneyHost, v: TourneyView | undefined): HTMLElement | null {
  if (!v) return null;
  // the most pressing: a running one, then an open royal, then an open daily, then the next royal
  const order = (c: TCard) => (c.state === 'running' || c.state === 'locked' ? 0 : c.state === 'open' ? (c.tier === 'royal' ? 1 : 2) : c.state === 'upcoming' ? 3 : 9);
  const c = [...v.cards].filter(x => x.state !== 'finished').sort((a, b) => order(a) - order(b))[0];
  if (!c) return null;
  const T = TOURNEY.tiers[c.tier];
  const what = c.state === 'running' || c.state === 'locked' ? 'กำลังแข่ง!' : c.state === 'open' ? (c.me ? 'ส่งทีมแล้ว • ปิดรับใน' : 'รับสมัคร • ปิดใน') : 'เปิดรับสมัครใน';
  const until = c.state === 'open' ? c.lockAt : c.state === 'upcoming' ? c.openAt : 0;
  return K.h(`button.hh-chip.t-${c.tier}.s-${c.state}`, { title: T.th, onclick: (e: Event) => { e.stopPropagation(); host.setTab('arena'); openTourneyForm(host); } },
    K.h('span.hh-i', {}, TIER_ICON[c.tier]), K.h('span.hh-n', {}, T.short), K.h('span.hh-w', {}, what, until ? ' ' : '', until ? cd(until) : null));
}
let openForm: (() => void) | undefined;
/** arenaUi sets this: switch the arena tab to the tournament form */
export const setOpenTourneyForm = (f: () => void) => { openForm = f; };
const openTourneyForm = (host: TourneyHost) => { openForm?.(); S.mode = 'home'; host.render(); };

// ------------------------------------------------------------------ the King's proclamation
const SEEN_KEY = 'fk-tourney-seen';
const seen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]; } catch { return []; } };
const markSeen = (tid: string) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify([tid, ...seen().filter(x => x !== tid)].slice(0, 20))); } catch { /* private mode */ } };
let proclaimed = false;
function maybeProclaim(host: TourneyHost, v: TourneyView | undefined) {
  if (!v || proclaimed) return;
  const s = seen();
  // the royal champion always; a daily one if the player took part (or won)
  const c = v.herald.find(x => !s.includes(x.tid) && (x.tier === 'royal' || x.you || v.cards.some(k => k.tid === x.tid && (k.me || k.result))));
  if (!c) return;
  proclaimed = true;
  setTimeout(() => { proclaimed = false; if (host.tab === 'tower' && !document.querySelector('.modal-bg')) proclaim(host, c, true); }, 900);
}
export function proclaim(host: TourneyHost, c: Champion, auto: boolean) {
  markSeen(c.tid);
  const T = TOURNEY.tiers[c.tier];
  host.openModal(() => K.h(`div.tn-decree.t-${c.tier}`, {},
    K.h('div.dc-head' + (hasArt('tourney_herald_scroll') ? '.painted' : ''), {}, hasArt('tourney_herald_scroll') ? null : K.h('span.dc-tr', {}, '📯'), K.h('div', {}, K.h('div.dc-k', {}, 'ราชโองการ'), K.h('div.dc-s', {}, `ประกาศผล${T.th}`)), hasArt('tourney_herald_scroll') ? null : K.h('span.dc-tr.r', {}, '📯')),
    K.h('div.dc-body', {},
      standardEl(c, c.tier, 'big'),
      K.h('div.dc-text', {},
        K.h('div.dc-kingrow', {}, kingFace('dc-king'), K.h('p.dc-lead', {}, 'ราชาแห่งนครประกาศแก่ไพร่ฟ้าและอัศวินทั้งปวง:')),
        K.h('div.dc-name', {}, c.name, c.you ? K.h('span.tag.ok', {}, 'คุณ') : null),
        K.h('p', {}, `คว้าชัยใน${T.th} เมื่อ ${dayClock(c.at)} ด้วยพลังทีม ⚔ ${c.power.toLocaleString('en-US')}`),
        K.h('p', {}, 'ขอมอบฉายา ', titleTag(c.title), ' แก่ผู้ชนะ'),
        c.lead ? K.h('p.dim', {}, `อัศวินผู้นำทัพ: ${c.lead.name} Lv.${c.lead.level}`) : null,
        K.h('p.dc-flag', {}, 'ธงของผู้ชนะจะโบกสะบัดหน้าหอคอยวิญญาณ จนกว่าจะมีผู้ชนะคนใหม่'))),
    K.h('div.row', { style: 'justify-content:center;margin-top:12px;flex-wrap:wrap' },
      K.h('button.primary', { onclick: () => host.closeModal() }, auto ? 'ถวายพระพร!' : 'ปิด'),
      K.h('button', { onclick: () => { host.closeModal(); host.setTab('arena'); openTourneyForm(host); } }, 'งานประลองของราชา'))));
}

// ------------------------------------------------------------------ tester link (tester builds only: ui/tester.ts)
/** ?gift=tourney (offline only): see game/tourney.ts giftTourney */
export function tourneyGift(host: TourneyHost): string {
  const r = giftTourney(host.p, Date.now());
  S.at = 0;
  return `งานประลองของราชา (ลิงก์ทดสอบ): นาฬิกางานประลองเลื่อนไปก่อนปิดรับสมัคร 3 นาที${r.gaveTeam ? ' พร้อมทีมทดสอบจากลิงก์อารีน่า' : ''} — ใช้ปุ่ม ⏩ เพื่อข้ามเวลา`;
}
/** debug: `__app.tourneyWarp('next' | 'end' | 'off')` (offline) */
export function debugWarp(host: TourneyHost, step: 'next' | 'end' | 'off') {
  if (host.online) return { now: 'online: the server owns the clock' }; // never touches an online profile
  const r = tourneyWarp(host.p, step, Date.now());
  S.view = r.view; S.at = Date.now(); S.edge = r.view ? nextEdge(r.view) : 0;
  host.save(); refresh(host, true); host.render();
  return { now: new Date(tourneyNow(host.p, Date.now())).toISOString() };
}
