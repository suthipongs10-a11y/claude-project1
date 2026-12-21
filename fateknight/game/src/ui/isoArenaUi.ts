/**
 * ลานประลองกลาดิเอเตอร์ in the อารีน่า tab (ui/arenaUi.ts shows the switch "แบบแถว (เดิม)" / "แบบลาน (ใหม่)"): home
 * (rating, league, rank, tickets, the wager rules), three opponents, the pre-fight picker (both teams with their power,
 * injured knights marked, the wager), the result (rating, reward, wager, injuries) and the log with replays.
 *
 * Every call returns the IsoRet shape offline (game/isoArena.ts, run here) and online (server/src/isoArena.ts).
 * The fight itself is shown in the iso scene (app.ts launchIsoPvp); nothing here writes the profile itself.
 */
import { LOCALE } from '../i18n';
import { onExecFail } from './execFail';
import { ARENA, LEAGUES, nextLeague, timeoutText, type OppCard } from '../core/arena';
import type { BattleState } from '../core/battle';
import { fieldSimulate } from '../core/field/field';
import { createIsoPvp, ISO_PVP, type IsoFightResult, type IsoLogRow, type IsoMatchInit, type IsoView } from '../core/isoPvp';
import { cleanSheet, strongestSheet, type Sheet } from '../game/arena';
import { isoFinish, isoHome, isoLog, isoOpponents, isoReplay, isoSheetBlock, isoStart } from '../game/isoArena';
import { healCost, knight, type KnightRec, type Profile } from '../game/profile';
import { teamPower } from '../game/teams';
import { battleClaim } from '../net/authority';
import { faces, leagueBadge, power, tickets, type ArenaHost, type ArenaKit } from './arenaUi';
import { titleFor } from './tourneyUi';
import { arenaPower } from './powerUi';
import { fmtLeft } from './questUi';
import { hasArt } from './forgeArt';

export interface IsoArenaHost extends ArenaHost {
  /** show an iso PvP fight in the iso scene (`replay`: nothing is reported at the end) */
  launchIsoPvp(m: IsoMatchInit, replay: boolean): void;
  /** jump to a knight in the camp (to treat an injury) */
  openKnight?(uuid: string): void;
}

let K: ArenaKit;
export const initIsoArenaUi = (kit: ArenaKit) => { K = kit; };
type Mode = 'home' | 'opps' | 'log';
const S: { mode: Mode; view?: IsoView; opps?: OppCard[]; rows?: IsoLogRow[]; busy: boolean; stale: boolean; stake: number } = { mode: 'home', busy: false, stale: true, stake: 0 };
export const isoArenaEnter = () => { S.stale = true; S.mode = 'home'; };
const setMode = (m: Mode) => { S.mode = m; S.stale = true; };
const now = () => Date.now();
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');

// the attack sheet of this form, kept on this device like the lane arena's
const SHEET_KEY = 'fk-iso-sheet';
function attackSheet(p: Profile): Sheet {
  let s: Sheet | undefined;
  try { s = JSON.parse(localStorage.getItem(SHEET_KEY) ?? 'null') ?? undefined; } catch { s = undefined; }
  return cleanSheet(p, Array.isArray(s) ? s : undefined);
}
const keepSheet = (s: Sheet) => { try { localStorage.setItem(SHEET_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

type Ret = import('../core/isoPvp').IsoRet;
// no answer from the server: the next draw asks again instead of waiting for ever
onExecFail(() => { S.busy = false; S.stale = true; });
function call(host: IsoArenaHost, cmd: string, args: Record<string, unknown>, local: () => Ret, then?: (r: Ret) => void) {
  S.busy = true;
  host.exec<Ret>(cmd, args, local, r => {
    S.busy = false;
    if (!r) return;
    if (r.view) S.view = r.view;
    if (r.opps) S.opps = r.opps;
    if (r.rows) S.rows = r.rows;
    if (!host.online) host.save();
    if (!r.ok && r.msg) host.toast(r.msg, true);
    else if (r.msg && !r.result) host.toast(r.msg);
    if (then) then(r); else host.render();
  });
}
function refresh(host: IsoArenaHost) {
  S.stale = false;
  const p = host.p;
  call(host, 'isoHome', {}, () => isoHome(p, now()), r => {
    if (!r.ok || !r.view?.unlocked) return host.render();
    if (S.mode === 'opps') return call(host, 'isoOpponents', { refresh: false }, () => isoOpponents(p, false, now()));
    if (S.mode === 'log') return call(host, 'isoLog', {}, () => isoLog(p, now()));
    host.render();
  });
}

/** the rules a player sees before the first fight (and on the home screen) */
function rules(v: IsoView): HTMLElement {
  const W = ISO_PVP.wager;
  return K.h('ul.ia-rules', {},
    K.h('li', {}, 'ทีมละ 5 คนลงลานกว้าง เดินได้อิสระทุกทิศ — ', K.h('b', {}, 'ผู้เล่นดูอย่างเดียว'), ' ผลขึ้นกับการจัดทัพ อุปกรณ์ สกิล และเลเวลอัศวิน'),
    K.h('li', {}, `สู้ไม่เกิน ${ISO_PVP.fight.limit} วินาที: หมดเวลาแล้วฝ่ายที่เหลือพลังชีวิต (สัดส่วน) มากกว่าชนะ ห่างกันไม่ถึง 2% ตัดสินด้วยดาเมจที่ทำได้ • ตั้งแต่วินาทีที่ 50 เข้าช่วงชี้ขาด: เกราะ ฮีลและโล่อ่อนลงทุก 10 วินาที • ใช้ตั๋วอารีน่าใบเดียวกับแบบแถว`),
    K.h('li', {}, 'ไม่มีใครตายในลานประลอง แต่อัศวินที่ล้มจะ ', K.h('b', {}, 'บาดเจ็บ'), ' ต้องรักษาที่ค่าย (จ่าย Gold) ก่อนลงลานนี้อีก'),
    K.h('li', {}, 'เดิมพัน (ไม่บังคับ): เหรียญอารีน่าเท่านั้น ทั้งสองฝ่ายวางเท่ากัน ผู้ชนะได้ทั้งหมด — สู้กับทีมที่บันทึกไว้ สนามวางคู่ให้ 1:1 ไม่มีอัตราต่อรอง ไม่มีการสุ่มรางวัล ไม่เคยใช้อัศวินเป็นเดิมพัน'),
    K.h('li', {}, `เพดานเดิมพันต่อรอบ: ตามลีก (${W.league.join(' / ')}) ไม่เกิน ${W.floorPer} × ชั้นหอคอยสูงสุด และไม่เกิน ${Math.round(W.share * 100)}% ของเหรียญที่มี • วันละ ${W.perDay} รอบ • ตอนนี้: `,
      K.h('b', {}, v.wagerCap ? `สูงสุด ${v.wagerCap}` : 'เดิมพันไม่ได้')));
}

// ------------------------------------------------------------------ the form
export function isoArenaView(host: IsoArenaHost): HTMLElement {
  if (S.stale && !S.busy) queueMicrotask(() => refresh(host));
  const v = S.view;
  if (!v) return K.h('div.dim.ar-wait', {}, 'กำลังเปิดประตูลานประลอง…');
  const tab = (m: Mode, label: string) => K.h('button.ar-st' + (S.mode === m ? '.on' : ''), { onclick: () => { setMode(m); host.render(); } }, label);
  const body = S.mode === 'opps' ? oppsView(host, v) : S.mode === 'log' ? logView(host) : homeView(host, v);
  return K.h('div.ia', {}, K.h('div.sub-tabs.ar-tabs', {}, tab('home', 'ลานประลอง'), tab('opps', 'ท้าประลอง'), tab('log', 'บันทึก')), body);
}

function homeView(host: IsoArenaHost, v: IsoView): HTMLElement {
  const p = host.p;
  const L = LEAGUES[v.league], nx = nextLeague(v.rating);
  const pend = v.pending;
  return K.h('div.ar-home', {},
    K.h('div.panel.ar-me.ia-me', { style: `--lc:${L.col}` },
      leagueBadge(v.league, 64),
      K.h('div.ar-mid', {},
        K.h('div.ar-name', {}, K.h('b', {}, v.name), titleFor(true), K.h('span.ia-tag', {}, ISO_PVP.th)),
        K.h('div.ar-league', {}, `ลีก${L.th}`, v.best > v.league ? K.h('span.dim', {}, ` • สูงสุดฤดูกาลนี้: ${LEAGUES[v.best].th}`) : null),
        K.h('div.ar-rating', {}, K.h('span.ar-big', {}, v.rating), K.h('span.dim', {}, ' คะแนนลาน'),
          K.h('span.ar-rank', {}, `อันดับ ${v.rank.toLocaleString('en-US')}/${v.total.toLocaleString('en-US')}`)),
        nx ? K.h('div.ar-next.dim', {}, `อีก ${nx.need} คะแนนถึงลีก${LEAGUES[nx.ix].th} • คะแนนแยกจากแบบแถว`) : null),
      K.h('div.ar-side', {}, tickets(p),
        K.h('div.dim', {}, `ตั๋วใหม่ใน ${fmtLeft(v.dayEndsAt - now())}`),
        K.h('div', {}, K.amt('arenaCoin', (p.res.arenaCoin ?? 0).toLocaleString('en-US'), 18)))),
    pend ? K.h('div.panel.ar-pend', {},
      K.h('div', {}, '⚔ การประลองกับ ', K.h('b', {}, pend.d.name), ' ยังไม่จบ', pend.stake ? ` • เดิมพัน ${pend.stake}` : '',
        K.h('div.dim', {}, `ส่งผลภายใน ${ARENA.pendingMin} นาทีหลังเริ่ม มิฉะนั้นนับเป็นแพ้ และอัศวินที่จะล้มในศึกนี้จะบาดเจ็บเท่ากับสู้จริง (ทิ้งแล้วบาดเจ็บเท่ากับสู้แพ้)`)),
      K.h('div.row', {},
        K.h('button.primary', { onclick: () => host.launchIsoPvp(pend, false) }, 'ดูการต่อสู้'),
        K.h('button', { onclick: () => skipToResult(host, pend) }, 'ข้ามไปดูผล'))) : null,
    K.h('div.panel', {}, K.h('h3', {}, `กติกา${ISO_PVP.th}`), rules(v)),
    K.h('div.ar-cta', {},
      K.h('button.primary.big.ar-fight', { disabled: !!pend, onclick: () => { setMode('opps'); host.render(); } }, '⚔ ท้าประลองในลาน'),
      K.h('span.dim', {}, `วันนี้ประลองแล้ว ${v.fightsToday} ครั้ง • เดิมพันแล้ว ${v.wagersToday}/${ISO_PVP.wager.perDay}`)));
}

function oppsView(host: IsoArenaHost, v: IsoView): HTMLElement {
  const p = host.p;
  const BAND = { below: 'ต่ำกว่า', near: 'สูสี', above: 'สูงกว่า' } as const;
  return K.h('div.ar-opps', {},
    K.h('div.ar-bar', {}, tickets(p),
      K.h('button', { disabled: S.busy, onclick: () => call(host, 'isoOpponents', { refresh: true }, () => isoOpponents(p, true, now())) }, '↻ รายชื่อใหม่ ', K.amt('gold', ARENA.refresh.gold, 16)),
      K.h('span.dim', {}, `คู่ประลองจากกระดานเดียวกับแบบแถว จับคู่ตามคะแนนลาน • ท้าคนเดิมได้วันละ ${ARENA.pairPerDay} ครั้ง`)),
    v.pending ? K.h('div.panel.dim', {}, 'มีการประลองที่ยังไม่จบ — กลับไปหน้าลานประลองเพื่อดูผล') : null,
    S.opps ? K.h('div.ar-cards', {}, ...S.opps.map(o => K.h(`div.panel.ar-opp.ar-b${o.band}`, { style: `--lc:${LEAGUES[o.league].col}` },
      K.h('div.ar-band', {}, BAND[o.band]),
      K.h('div.ar-oh', {}, leagueBadge(o.league, 40), K.h('div', {}, K.h('b', {}, o.name), K.h('div.ar-ltag', { style: `--lc:${LEAGUES[o.league].col}` }, `ลีก${LEAGUES[o.league].th}`), K.h('div', {}, K.h('b.ar-r', {}, o.rating), ' ', power(o.power)))),
      faces(o.faces, 36),
      K.h('div.ar-oa', {},
        K.h('span.dim', {}, `ท้าได้อีก ${o.left} ครั้งวันนี้`),
        K.h('button.primary', { disabled: !o.left || !!v.pending || !(p.res.arenaTicket > 0), onclick: () => picker(host, o) }, 'เลือก'))))) : K.h('div.dim', {}, 'กำลังหาคู่ประลอง…'));
}

/** the pre-fight screen: their team (right), yours (left) with power, injuries marked, the wager */
function picker(host: IsoArenaHost, o: OppCard) {
  const p = host.p;
  let sheet = attackSheet(p);
  const healthy = (k: KnightRec) => k.life === 'healthy';
  const pick = (slot: number) => {
    const list = p.roster.slice().sort((a, b) => +healthy(b) - +healthy(a) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า — ใกล้กลางลาน)' : '(แนวหลัง)'}`),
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
    return k ? host.knightCard(k, () => pick(i), healthy(k) ? null : K.h('div.red', {}, 'บาดเจ็บ — ต้องรักษาก่อน')) : K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
  };
  const show = () => host.openModal(() => {
    const v = S.view!;
    const tp = teamPower(p, sheet);
    const why = isoSheetBlock(p, sheet);
    const cap = v.wagerCap;
    if (S.stake > cap) S.stake = cap;
    const stakes = [0, ...Array.from({ length: Math.floor(cap / ISO_PVP.wager.step) }, (_, i) => (i + 1) * ISO_PVP.wager.step)];
    return K.h('div.ar-pick.ia-pick', {},
      K.h('h2', {}, `ท้าประลองในลาน: ${o.name}`),
      K.h('div.ia-sides', {},
        K.h('div.ia-side.ia-a', {}, K.h('div.ia-sh', {}, K.h('b', {}, 'ทีมของคุณ (ซ้าย • ทอง)'), K.h('span.ar-pow', {}, '⚔ ', tp.total.toLocaleString('en-US')))),
        K.h('div.ar-vs', {}, 'VS'),
        K.h('div.ia-side.ia-b', {}, K.h('div.ia-sh', {}, leagueBadge(o.league, 24), K.h('b', {}, `${o.name} (ขวา • แดง)`), power(o.power)), faces(o.faces, 40))),
      K.h('div.form', {},
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า (ใกล้กลางลาน)'), K.h('div.slots', {}, slot(0), slot(1))),
        K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
      tp.total ? arenaPower(tp.total, o.power) : null,
      K.h('div.panel.ia-wager', {},
        hasArt('arena_wager') ? K.h('img.ia-wi', { src: '/ui-art/arena_wager.webp', alt: '' }) : null,
        K.h('b', {}, 'เดิมพัน (เหรียญอารีน่า): '),
        cap ? K.h('span.ia-stakes', {}, ...stakes.map(n => K.h('button.ar-mini' + (S.stake === n ? '.primary' : ''), { onclick: () => { S.stake = n; show(); } }, n ? String(n) : 'ไม่เดิมพัน')))
          : K.h('span.dim', {}, v.wagersToday >= ISO_PVP.wager.perDay ? `วันนี้เดิมพันครบ ${ISO_PVP.wager.perDay} รอบแล้ว` : 'เหรียญไม่พอสำหรับเดิมพัน'),
        K.h('div.dim', {}, S.stake ? `วาง ${S.stake} — สนามวางคู่ ${S.stake} (1:1) ชนะได้คืน ${S.stake * 2} • แพ้เสีย ${S.stake} • ไม่มีอัตราต่อรอง` : 'ไม่เดิมพัน: ได้เฉพาะรางวัลปกติ')),
      why ? K.h('div.red', {}, why) : null,
      K.h('div.dim', {}, `อัศวินที่ล้มจะบาดเจ็บ (ไม่ตาย) • สู้ไม่เกิน ${ISO_PVP.fight.limit} วินาที • ชนะ: เหรียญ ${ISO_PVP.reward.win.coin} + Gold • แพ้: เหรียญ ${ISO_PVP.reward.loss.coin}`),
      K.h('div.row.ar-go', {},
        K.h('button', { onclick: () => { sheet = strongestSheet(p).map(u => (u && knight(p, u)?.life === 'healthy' ? u : null)); keepSheet(sheet); show(); } }, 'จัดทีมแข็งแกร่งสุด'),
        K.h('button.primary.big', { disabled: !!why || S.busy, onclick: () => start(host, o, sheet) }, '⚔ เริ่ม (', K.res('arenaTicket', 18), '1', S.stake ? K.h('span', {}, ' • ', K.amt('arenaCoin', S.stake, 16)) : '', ')')));
  });
  show();
}

function start(host: IsoArenaHost, o: OppCard, sheet: Sheet) {
  const p = host.p;
  const stake = S.stake;
  call(host, 'isoStart', { opp: o.id, sheet: [...sheet], ...(stake ? { stake } : {}) }, () => isoStart(p, o.id, sheet, stake, now()), r => {
    if (!r.ok || !r.match) return host.render();
    host.closeModal();
    host.launchIsoPvp(r.match, false);
  });
}

/** the fight scene ended (app.ts): report it (re-run by the server / the offline game) and show the result */
export function isoArenaFightEnded(host: IsoArenaHost, m: IsoMatchInit, replay: boolean, s: BattleState) {
  if (replay) { setMode('log'); host.render(); return; }
  finish(host, m.id, s);
}
/** the skip button: online the fight is run here too (headless, as the offline game runs it) so its report carries a claim like a watched one; the server runs it again either way */
function skipToResult(host: IsoArenaHost, m: IsoMatchInit) {
  let s: BattleState | undefined;
  if (host.online) { const f = createIsoPvp(m.att, m.def, m.seed); fieldSimulate(f, ISO_PVP.fight.limit + 5); s = f; }
  finish(host, m.id, s);
}
function finish(host: IsoArenaHost, id: string, s: BattleState | undefined) {
  const p = host.p;
  call(host, 'isoFinish', { id, ...(host.online && s ? { claim: battleClaim(s) } : {}) }, () => isoFinish(p, id, now()), r => {
    S.mode = 'home'; S.opps = undefined;
    host.render();
    if (r.ok && r.result) resultPanel(host, r.result);
  });
}

function resultPanel(host: IsoArenaHost, r: IsoFightResult) {
  const ratingEl = K.h('span.ar-big', {}, r.before);
  const t0 = performance.now();
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / 900);
    ratingEl.textContent = String(Math.round(r.before + (r.after - r.before) * (1 - Math.pow(1 - k, 3))));
    if (k < 1 && ratingEl.isConnected) requestAnimationFrame(tick);
  };
  host.openModal(() => K.h(`div.ar-result.${r.won ? 'win' : 'loss'}`, {},
    K.h('h2.ar-rh', {}, r.won ? 'ชนะในลานประลอง!' : 'แพ้ในลานประลอง'),
    K.h('div.dim', {}, r.end === 'ko' ? (r.won ? 'โค่นทีมคู่ประลองได้ทั้งหมด' : 'ทีมของคุณล้มทั้งหมด')
      : timeoutText(ISO_PVP.fight.limit, { a: r.hpA, b: r.hpB, by: r.by, da: r.da, db: r.db })),
    K.h('div.ar-rchange', {}, leagueBadge(r.leagueAfter, 46), ratingEl, K.h(`span.ar-delta.${r.delta >= 0 ? 'up' : 'down'}`, {}, signed(r.delta))),
    r.leagueAfter !== r.leagueBefore ? K.h('div.ar-lchange', {}, r.leagueAfter > r.leagueBefore ? `เลื่อนขึ้นลีก${LEAGUES[r.leagueAfter].th}!` : `ตกลงลีก${LEAGUES[r.leagueAfter].th}`) : null,
    K.h('div.ar-rew', {}, r.reward.arenaCoin ? K.amt('arenaCoin', `+${r.reward.arenaCoin}`, 22) : null, r.reward.gold ? K.amt('gold', `+${r.reward.gold}`, 22) : null),
    r.stake ? K.h('div.ia-wres' + (r.won ? '.up' : '.down'), {}, r.won ? `เดิมพัน: ได้คืน ${r.payout} (วาง ${r.stake} + สนามวางคู่ ${r.stake})` : `เดิมพัน: เสีย ${r.stake}`) : null,
    r.injured.length ? K.h('div.ia-inj', {}, K.h('b', {}, `บาดเจ็บ ${r.injured.length} คน (ไม่มีใครตาย): `), r.injured.map(x => x.name).join(', '),
      K.h('div.dim', {}, 'รักษาที่ค่ายก่อนลงลานประลองอีกครั้ง')) : K.h('div.dim', {}, 'ไม่มีใครบาดเจ็บ'),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px;flex-wrap:wrap' },
      K.h('button', { onclick: () => { host.closeModal(); setMode('log'); host.render(); } }, 'บันทึกการต่อสู้'),
      r.injured.length && host.openKnight ? K.h('button', { onclick: () => { host.closeModal(); host.openKnight!(r.injured[0].uuid); } }, 'ไปรักษา') : null,
      K.h('button.primary', { onclick: () => { host.closeModal(); setMode('opps'); host.render(); } }, 'ท้าต่อ'))));
  requestAnimationFrame(tick);
}

function logView(host: IsoArenaHost): HTMLElement {
  const p = host.p;
  const rows = S.rows;
  if (!rows) return K.h('div.dim', {}, 'กำลังโหลดบันทึก…');
  if (!rows.length) return K.h('div.panel.dim', {}, 'ยังไม่มีการประลองในลาน');
  const when = (t: number) => new Date(t).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return K.h('div.ar-log', {}, K.h('div.dim', {}, `เก็บการประลองล่าสุด ${ISO_PVP.logKeep} รายการ`),
    ...rows.map(r => K.h(`div.ar-lrow.${r.won ? 'win' : 'loss'}`, {},
      K.h('span.ar-kind', {}, '⚔ ลาน'),
      K.h('span.ar-res', {}, r.won ? 'ชนะ' : 'แพ้'),
      K.h('div.ar-who', {}, leagueBadge(r.opp.league, 22), K.h('b', {}, r.opp.name), K.h('span.dim', {}, ` ${r.opp.rating}`)),
      K.h(`span.ar-delta.${r.delta >= 0 ? 'up' : 'down'}`, {}, signed(r.delta)),
      K.h('span.dim.ar-when', {}, when(r.t), r.stake ? ` • เดิมพัน ${r.stake}` : '', r.injured ? ` • บาดเจ็บ ${r.injured}` : ''),
      K.h('div.ar-lact', {}, r.abandoned ? K.h('span.dim', {}, r.injured ? 'ทิ้งศึก — บาดเจ็บเท่าสู้แพ้' : 'ไม่ได้สู้ (หมดเวลา)') :
        K.h('button.ar-mini', { onclick: () => call(host, 'isoReplay', { id: r.id }, () => isoReplay(p, r.id, now()), x => { if (x.ok && x.match) host.launchIsoPvp(x.match, true); else host.render(); }) }, '▶ ดูย้อนหลัง')))));
}
