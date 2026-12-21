/**
 * ศึกตะลุมบอน in the อารีน่า tab (the fourth form of ui/arenaUi.ts formSwitch): home (the rules, today's brawls,
 * tickets, how many teams), the team (five slots, injured knights marked), the result (the placing table, the reward,
 * injuries) and the log with replays.
 *
 * Every call returns the BrawlRet shape offline (game/brawl.ts, run here) and online (server/src/brawl.ts). The fight
 * itself is shown in the iso scene (app.ts launchBrawl); nothing here writes the profile itself.
 */
import { LOCALE } from '../i18n';
import { onExecFail } from './execFail';
import { ARENA } from '../core/arena';
import type { BattleState } from '../core/battle';
import { fieldSimulate } from '../core/field/field';
import { brawlReward, createGrandMelee, GRAND_MELEE, type BrawlLogRow, type BrawlMatchInit, type BrawlResult, type BrawlView } from '../core/brawl';
import { cleanSheet, strongestSheet, type Sheet } from '../game/arena';
import { brawlFinish, brawlHome, brawlLog, brawlReplay, brawlStart } from '../game/brawl';
import { isoSheetBlock } from '../game/isoArena';
import { healCost, knight, type KnightRec, type Profile } from '../game/profile';
import { teamPower } from '../game/teams';
import { battleClaim } from '../net/authority';
import { tickets, type ArenaHost, type ArenaKit } from './arenaUi';
import { fmtLeft } from './questUi';
import { BRAWL_COLS } from './brawlCols';

export interface BrawlHost extends ArenaHost {
  /** show a brawl in the iso scene (`replay`: nothing is reported at the end) */
  launchBrawl(m: BrawlMatchInit, replay: boolean): void;
  /** jump to a knight in the camp (to treat an injury) */
  openKnight?(uuid: string): void;
}

let K: ArenaKit;
export const initBrawlUi = (kit: ArenaKit) => { K = kit; };
type Mode = 'home' | 'log';
const S: { mode: Mode; view?: BrawlView; rows?: BrawlLogRow[]; busy: boolean; stale: boolean; n: number } = { mode: 'home', busy: false, stale: true, n: GRAND_MELEE.size };
export const brawlEnter = () => { S.stale = true; S.mode = 'home'; };
const now = () => Date.now();

const SHEET_KEY = 'fk-brawl-sheet';
function teamSheet(p: Profile): Sheet {
  let s: Sheet | undefined;
  try { s = JSON.parse(localStorage.getItem(SHEET_KEY) ?? 'null') ?? undefined; } catch { s = undefined; }
  return cleanSheet(p, Array.isArray(s) ? s : undefined);
}
const keepSheet = (s: Sheet) => { try { localStorage.setItem(SHEET_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

type Ret = import('../core/brawl').BrawlRet;
// no answer from the server: the next draw asks again instead of waiting for ever
onExecFail(() => { S.busy = false; S.stale = true; });
function call(host: BrawlHost, cmd: string, args: Record<string, unknown>, local: () => Ret, then?: (r: Ret) => void) {
  S.busy = true;
  host.exec<Ret>(cmd, args, local, r => {
    S.busy = false;
    if (!r) return;
    if (r.view) S.view = r.view;
    if (r.rows) S.rows = r.rows;
    if (!host.online) host.save();
    if (!r.ok && r.msg) host.toast(r.msg, true);
    else if (r.msg && !r.result) host.toast(r.msg);
    if (then) then(r); else host.render();
  });
}
function refresh(host: BrawlHost) {
  S.stale = false;
  const p = host.p;
  call(host, 'brawlHome', {}, () => brawlHome(p, now()), r => {
    if (!r.ok || !r.view?.unlocked) return host.render();
    if (S.mode === 'log') return call(host, 'brawlLog', {}, () => brawlLog(p, now()));
    host.render();
  });
}

// ------------------------------------------------------------------ the form
export function brawlView(host: BrawlHost): HTMLElement {
  if (S.stale && !S.busy) queueMicrotask(() => refresh(host));
  const v = S.view;
  if (!v) return K.h('div.dim.ar-wait', {}, 'กำลังเปิดประตูโคลอสเซียม…');
  const tab = (m: Mode, label: string) => K.h('button.ar-st' + (S.mode === m ? '.on' : ''), { onclick: () => { S.mode = m; S.stale = true; host.render(); } }, label);
  return K.h('div.ia.bw', {}, K.h('div.sub-tabs.ar-tabs', {}, tab('home', GRAND_MELEE.th), tab('log', 'บันทึก')), S.mode === 'log' ? logView(host) : homeView(host, v));
}

function rules(): HTMLElement {
  const R = (place: number, n: number) => brawlReward(place, n, 0).arenaCoin;
  const n = S.n;
  return K.h('ul.ia-rules', {},
    K.h('li', {}, `${n} ทีมลงโคลอสเซียมพร้อมกัน ทุกทีมเป็นศัตรูกันหมด — `, K.h('b', {}, 'ผู้เล่นดูอย่างเดียว'), ' ผลขึ้นกับการจัดทัพ อุปกรณ์ สกิล และเลเวลอัศวิน'),
    K.h('li', {}, `ทีมอื่นมีพลังราว ${Math.round(GRAND_MELEE.spread[0] * 100)}–${Math.round(GRAND_MELEE.spread[1] * 100)}% ของทีมคุณ • ทีมสุดท้ายที่ยืนอยู่ชนะ`),
    K.h('li', {}, `ไม่เกิน ${GRAND_MELEE.fight.limit} วินาที: ตั้งแต่วินาทีที่ 40 ทุกทีมคลั่งเลือด (ตีแรงขึ้นเรื่อย ๆ) เข้าช่วงชี้ขาด (เกราะ ฮีลและโล่อ่อนลงทุก 10 วินาที) และวงลานจะบีบเข้า • หมดเวลาแล้วจัดอันดับตามพลังชีวิตที่เหลือ`),
    K.h('li', {}, 'ไม่มีใครตาย แต่อัศวินที่ล้มจะ ', K.h('b', {}, 'บาดเจ็บ'), ' ต้องรักษาที่ค่ายก่อนลงสนามอีก'),
    K.h('li', {}, `รางวัลตามอันดับ (เหรียญอารีน่า): ที่ 1 ได้ ${R(1, n)} • ที่ 2 ได้ ${R(2, n)} • ที่ ${n} ได้ ${R(n, n)} (+ Gold สำหรับครึ่งบน) • ไม่มีการเดิมพัน`),
    K.h('li', {}, `ใช้ตั๋วอารีน่า 1 ใบ • วันละ ${GRAND_MELEE.perDay} ครั้ง`));
}

function homeView(host: BrawlHost, v: BrawlView): HTMLElement {
  const p = host.p;
  const pend = v.pending;
  const left = Math.max(0, GRAND_MELEE.perDay - v.fightsToday);
  return K.h('div.ar-home', {},
    K.h('div.panel.bw-me', {},
      K.h('div', {}, K.h('b', {}, v.name), ' ', K.h('span.ia-tag', {}, GRAND_MELEE.th)),
      K.h('div.bw-stat', {}, tickets(p), K.h('span', {}, `วันนี้เหลือ `, K.h('b', {}, `${left}/${GRAND_MELEE.perDay}`), ' ศึก'),
        K.h('span.dim', {}, `รอบใหม่ใน ${fmtLeft(v.dayEndsAt - now())}`))),
    pend ? K.h('div.panel.ar-pend', {},
      K.h('div', {}, `⚔ ศึกตะลุมบอน ${pend.teams.length} ทีมยังไม่จบ`, K.h('div.dim', {}, `ส่งผลภายใน ${ARENA.pendingMin} นาทีหลังเริ่ม มิฉะนั้นนับเป็นที่สุดท้าย และอัศวินที่จะล้มในศึกนี้จะบาดเจ็บเท่ากับสู้จริง (ทิ้งแล้วบาดเจ็บเท่ากับสู้แพ้)`)),
      K.h('div.row', {},
        K.h('button.primary', { onclick: () => host.launchBrawl(pend, false) }, 'ดูการต่อสู้'),
        K.h('button', { onclick: () => skipToResult(host, pend) }, 'ข้ามไปดูผล'))) : null,
    K.h('div.panel', {}, K.h('h3', {}, `กติกา${GRAND_MELEE.th}`), rules()),
    pend ? null : teamPanel(host, left));
}

/** the team (5 slots), the number of teams, the start button */
function teamPanel(host: BrawlHost, left: number): HTMLElement {
  const p = host.p;
  const sheet = teamSheet(p);
  const healthy = (k: KnightRec) => k.life === 'healthy';
  const pick = (slot: number) => {
    const list = p.roster.slice().sort((a, b) => +healthy(b) - +healthy(a) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า — ใกล้กลางลาน)' : '(แนวหลัง)'}`),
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
  const tp = teamPower(p, sheet);
  const why = isoSheetBlock(p, sheet);
  return K.h('div.panel.bw-team', {},
    K.h('div.bw-n', {}, K.h('b', {}, 'จำนวนทีม: '), ...GRAND_MELEE.sizes.map(n => K.h('button.ar-mini' + (S.n === n ? '.primary' : ''), { onclick: () => { S.n = n; host.render(); } }, `${n} ทีม`))),
    K.h('div.bw-cols', {}, ...BRAWL_COLS.slice(0, S.n).map((c, i) => K.h('span.bw-dot', { style: `--tc:${c.css}`, title: c.th }, i === 0 ? 'คุณ' : ''))),
    K.h('div.form', {},
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า (ใกล้กลางลาน)'), K.h('div.slots', {}, slot(0), slot(1))),
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
    K.h('div.dim', {}, `พลังทีม ⚔ ${tp.total.toLocaleString('en-US')} • ทีมคุณใส่วงสีทอง พร้อมธงชื่อ`),
    why ? K.h('div.red', {}, why) : null,
    K.h('div.row.ar-go', {},
      K.h('button', { onclick: () => { keepSheet(strongestSheet(p).map(u => (u && knight(p, u)?.life === 'healthy' ? u : null))); host.render(); } }, 'จัดทีมแข็งแกร่งสุด'),
      K.h('button.primary.big.bw-go', { disabled: !!why || S.busy || !left || !(p.res.arenaTicket > 0), onclick: () => start(host, sheet) },
        `⚔ ลงศึก ${S.n} ทีม (`, K.res('arenaTicket', 18), '1)')));
}

function start(host: BrawlHost, sheet: Sheet) {
  const p = host.p, n = S.n;
  call(host, 'brawlStart', { sheet: [...sheet], n }, () => brawlStart(p, sheet, n, now()), r => {
    if (!r.ok || !r.match) return host.render();
    host.closeModal();
    host.launchBrawl(r.match, false);
  });
}

/** the fight scene ended (app.ts): report it (re-run by the server / the offline game) and show the result */
export function brawlFightEnded(host: BrawlHost, m: BrawlMatchInit, replay: boolean, s: BattleState) {
  if (replay) { S.mode = 'log'; S.stale = true; host.render(); return; }
  finish(host, m.id, s);
}
/** the skip button: online the fight is run here too (headless, as the offline game runs it) so its report carries a claim like a watched one; the server runs it again either way */
function skipToResult(host: BrawlHost, m: BrawlMatchInit) {
  let s: BattleState | undefined;
  if (host.online) { const f = createGrandMelee(m); fieldSimulate(f, GRAND_MELEE.fight.limit + 5); s = f; }
  finish(host, m.id, s);
}
function finish(host: BrawlHost, id: string, s: BattleState | undefined) {
  const p = host.p;
  call(host, 'brawlFinish', { id, ...(host.online && s ? { claim: battleClaim(s) } : {}) }, () => brawlFinish(p, id, now()), r => {
    S.mode = 'home';
    host.render();
    if (r.ok && r.result) resultPanel(host, r.result);
  });
}

const PLACE_TH = (n: number) => (n === 1 ? '🏆 ที่ 1' : `ที่ ${n}`);
export function resultPanel(host: BrawlHost, r: BrawlResult) {
  host.openModal(() => K.h(`div.ar-result.bw-res.${r.place === 1 ? 'win' : 'loss'}`, {},
    K.h('h2.ar-rh', {}, r.place === 1 ? 'ชนะศึกตะลุมบอน!' : `จบอันดับ ${r.place} จาก ${r.n}`),
    K.h('div.dim', {}, r.end === 'ko' ? `เหลือทีมเดียวยืนอยู่ • ${Math.round(r.time)} วินาที` : `หมดเวลา ${GRAND_MELEE.fight.limit} วินาที — ทีมที่ยังยืนจัดอันดับตามพลังชีวิตที่เหลือ`),
    K.h('table.bw-table', {},
      K.h('tr', {}, K.h('th', {}, 'อันดับ'), K.h('th', {}, 'ทีม'), K.h('th', {}, 'ผล')),
      ...r.table.map(row => K.h('tr' + (row.kind === 'you' ? '.you' : ''), {},
        K.h('td', {}, PLACE_TH(row.place)),
        K.h('td', {}, K.h('span.bw-dot', { style: `--tc:${BRAWL_COLS[row.team].css}` }), ' ', row.kind === 'you' ? K.h('b', {}, `${row.name} (คุณ)`) : row.name, row.kind === 'player' ? K.h('span.dim', {}, ' • ผู้เล่น') : ''),
        K.h('td.dim', {}, row.out === undefined ? `ยืนจนจบ • HP ${Math.round(row.hp * 100)}%` : `ล้มทั้งทีมที่ ${Math.round(row.out)} วิ`)))),
    K.h('div.ar-rew', {}, r.reward.arenaCoin ? K.amt('arenaCoin', `+${r.reward.arenaCoin}`, 22) : null, r.reward.gold ? K.amt('gold', `+${r.reward.gold}`, 22) : null),
    r.injured.length ? K.h('div.ia-inj', {}, K.h('b', {}, `บาดเจ็บ ${r.injured.length} คน (ไม่มีใครตาย): `), r.injured.map(x => x.name).join(', '),
      K.h('div.dim', {}, 'รักษาที่ค่ายก่อนลงสนามอีกครั้ง')) : K.h('div.dim', {}, 'ไม่มีใครบาดเจ็บ'),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px;flex-wrap:wrap' },
      K.h('button', { onclick: () => { host.closeModal(); S.mode = 'log'; S.stale = true; host.render(); } }, 'บันทึก'),
      r.injured.length && host.openKnight ? K.h('button', { onclick: () => { host.closeModal(); host.openKnight!(r.injured[0].uuid); } }, 'ไปรักษา') : null,
      K.h('button.primary', { onclick: () => { host.closeModal(); host.render(); } }, 'ตกลง'))));
}

function logView(host: BrawlHost): HTMLElement {
  const p = host.p;
  const rows = S.rows;
  if (!rows) return K.h('div.dim', {}, 'กำลังโหลดบันทึก…');
  if (!rows.length) return K.h('div.panel.dim', {}, 'ยังไม่เคยลงศึกตะลุมบอน');
  const when = (t: number) => new Date(t).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return K.h('div.ar-log', {}, K.h('div.dim', {}, `เก็บศึกล่าสุด ${GRAND_MELEE.logKeep} รายการ`),
    ...rows.map(r => K.h(`div.ar-lrow.${r.place === 1 ? 'win' : 'loss'}`, {},
      K.h('span.ar-kind', {}, `⚔ ${r.n} ทีม`),
      K.h('span.ar-res', {}, r.abandoned ? 'ไม่ได้สู้' : PLACE_TH(r.place)),
      K.h('div.ar-who', {}, r.winner ? K.h('span.dim', {}, `ผู้ชนะ: ${r.winner}`) : null),
      K.h('span.dim.ar-when', {}, when(r.t), r.coin ? ` • +${r.coin} เหรียญ` : '', r.injured ? ` • บาดเจ็บ ${r.injured}` : ''),
      K.h('div.ar-lact', {}, r.abandoned ? K.h('span.dim', {}, r.injured ? 'ทิ้งศึก — บาดเจ็บเท่าสู้แพ้' : 'หมดเวลา') :
        K.h('button.ar-mini', { onclick: () => call(host, 'brawlReplay', { id: r.id }, () => brawlReplay(p, r.id, now()), x => { if (x.ok && x.match) host.launchBrawl(x.match, true); else host.render(); }) }, '▶ ดูย้อนหลัง')))));
}
