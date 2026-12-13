/**
 * สนามโคลอสเซียม in the อารีน่า tab (the fifth form of ui/arenaUi.ts formSwitch): home (the rules, the fee, plays left today,
 * the rewards), the knight (ONE knight each), the result (who is still standing, your reward, the top damage, the injury) and
 * the log with replays.
 *
 * Every call returns the ColoRet shape offline (game/colosseum.ts, run here) and online (server/src/colosseum.ts). The fight
 * itself is shown in the iso scene (app.ts launchColosseum); nothing here writes the profile itself.
 */
import { ARENA } from '../core/arena';
import type { BattleState } from '../core/battle';
import { COLOSSEUM, coloFee, coloReward, type ColoLogRow, type ColoMatchInit, type ColoResult, type ColoRet, type ColoView } from '../core/colosseum';
import { ENEMIES } from '../core/data';
import { strongestSheet } from '../game/arena';
import { colosseumFinish, colosseumHome, colosseumLog, colosseumReplay, colosseumStart } from '../game/colosseum';
import { isoSheetBlock } from '../game/isoArena';
import { healCost, knight, type KnightRec, type Profile } from '../game/profile';
import { battleClaim } from '../net/authority';
import { type ArenaHost, type ArenaKit } from './arenaUi';
import { fmtLeft } from './questUi';

export interface ColosseumHost extends ArenaHost {
  /** show a fight in the iso scene (`replay`: nothing is reported at the end) */
  launchColosseum(m: ColoMatchInit, replay: boolean): void;
  /** jump to a knight in the camp (to treat an injury) */
  openKnight?(uuid: string): void;
}

let K: ArenaKit;
export const initColosseumUi = (kit: ArenaKit) => { K = kit; };
type Mode = 'home' | 'log';
const S: { mode: Mode; view?: ColoView; rows?: ColoLogRow[]; busy: boolean; stale: boolean } = { mode: 'home', busy: false, stale: true };
export const colosseumEnter = () => { S.stale = true; S.mode = 'home'; };
const now = () => Date.now();

const KNIGHT_KEY = 'fk-colo-knight';
/** the chosen knight (kept on this device); a gone / hurt one falls back to the strongest healthy knight */
function chosen(p: Profile): string | undefined {
  let u: string | undefined;
  try { u = localStorage.getItem(KNIGHT_KEY) ?? undefined; } catch { u = undefined; }
  const k = u ? knight(p, u) : undefined;
  if (k && k.life === 'healthy') return k.uuid;
  return strongestSheet(p).find(x => x && knight(p, x)?.life === 'healthy') ?? undefined;
}
const keepKnight = (u: string) => { try { localStorage.setItem(KNIGHT_KEY, u); } catch { /* private mode */ } };

function call(host: ColosseumHost, cmd: string, args: Record<string, unknown>, local: () => ColoRet, then?: (r: ColoRet) => void) {
  S.busy = true;
  host.exec<ColoRet>(cmd, args, local, r => {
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
function refresh(host: ColosseumHost) {
  S.stale = false;
  const p = host.p;
  call(host, 'colosseumHome', {}, () => colosseumHome(p, now()), r => {
    if (!r.ok || !r.view?.unlocked) return host.render();
    if (S.mode === 'log') return call(host, 'colosseumLog', {}, () => colosseumLog(p, now()));
    host.render();
  });
}

// ------------------------------------------------------------------ the form
export function colosseumView(host: ColosseumHost): HTMLElement {
  if (S.stale && !S.busy) queueMicrotask(() => refresh(host));
  const v = S.view;
  if (!v) return K.h('div.dim.ar-wait', {}, 'กำลังเปิดประตูโคลอสเซียม…');
  const tab = (m: Mode, label: string) => K.h('button.ar-st' + (S.mode === m ? '.on' : ''), { onclick: () => { S.mode = m; S.stale = true; host.render(); } }, label);
  return K.h('div.ia.bw.co', {}, K.h('div.sub-tabs.ar-tabs', {}, tab('home', COLOSSEUM.th), tab('log', 'บันทึก')), S.mode === 'log' ? logView(host) : homeView(host, v));
}

function rules(p: Profile): HTMLElement {
  const f = p.stats.highestFloor, R = COLOSSEUM.reward;
  const live = coloReward({ survived: true, bossKilled: false, top: false }, f), kill = coloReward({ survived: true, bossKilled: true, top: false }, f);
  const top = coloReward({ survived: false, bossKilled: false, top: true }, f), fall = coloReward({ survived: false, bossKilled: false, top: false }, f);
  const row = (label: string, r: { arenaCoin: number; gold: number }) => K.h('li', {}, `${label}: `, r.gold ? K.amt('gold', `+${r.gold.toLocaleString('en-US')}`, 16) : null, ' ', K.amt('arenaCoin', `+${r.arenaCoin}`, 16));
  return K.h('ul.ia-rules', {},
    K.h('li', {}, `ส่งอัศวิน `, K.h('b', {}, '1 คน'), ` ลงสนามพร้อมนักสู้อีก ${COLOSSEUM.size - 1} คน (อัศวินของผู้เล่นอื่นและนักสู้จำลอง พลังราว ${Math.round(COLOSSEUM.spread[0] * 100)}–${Math.round(COLOSSEUM.spread[1] * 100)}% ของคุณ) — ทั้งสิบฝ่ายเดียวกัน สู้บอสสุดโหดหนึ่งตัว • `, K.h('b', {}, 'ผู้เล่นดูอย่างเดียว')),
    K.h('li', {}, K.h('b', {}, 'รอด'), ' = อัศวินของคุณยังยืนอยู่ตอนจบ: บอสตาย หรือหมด ', `${COLOSSEUM.fight.limit} วินาที`, ' (ถ้านักสู้ล้มหมดก่อนก็จบเลย)'),
    K.h('li', {}, K.h('b', {}, 'ล้มแล้วบาดเจ็บ ไม่ตายถาวร'), ' — รักษาที่ค่ายด้วย Gold ก่อนลงสนามอีก'),
    row('รอดชีวิต', live),
    row(`รอดและบอสตาย (เพิ่ม ${R.boss.coin} เหรียญ)`, kill),
    row('ทำดาเมจสูงสุดในสิบคน (เสริมให้ แม้ล้ม)', top),
    row('ล้ม (ปลอบใจ)', fall),
    K.h('li', {}, `รางวัลตายตัวตามผลเท่านั้น ไม่มีเดิมพัน ไม่มีสุ่ม • วันละ ${COLOSSEUM.perDay} ครั้ง ไม่ใช้ตั๋วอารีน่า`));
}

function homeView(host: ColosseumHost, v: ColoView): HTMLElement {
  const p = host.p;
  const pend = v.pending;
  const left = Math.max(0, COLOSSEUM.perDay - v.fightsToday);
  const fee = coloFee(p.stats.highestFloor);
  return K.h('div.ar-home', {},
    K.h('div.panel.bw-me', {},
      K.h('div', {}, K.h('b', {}, v.name), ' ', K.h('span.ia-tag', {}, COLOSSEUM.th)),
      K.h('div.bw-stat', {}, K.h('span', {}, 'ค่าเข้า ', K.amt('gold', fee.toLocaleString('en-US'), 18)), K.h('span', {}, `วันนี้เหลือ `, K.h('b', {}, `${left}/${COLOSSEUM.perDay}`), ' ครั้ง'),
        K.h('span.dim', {}, `รอบใหม่ใน ${fmtLeft(v.dayEndsAt - now())}`))),
    pend ? K.h('div.panel.ar-pend', {},
      K.h('div', {}, `⚔ ศึกในสนามโคลอสเซียมยังไม่จบ`, K.h('div.dim', {}, `ส่งผลภายใน ${ARENA.pendingMin} นาทีหลังเริ่ม มิฉะนั้นนับว่าสละสิทธิ์ (เสียค่าเข้า ไม่ได้รางวัล)`)),
      K.h('div.row', {},
        K.h('button.primary', { onclick: () => host.launchColosseum(pend, false) }, 'ดูการต่อสู้'),
        K.h('button', { onclick: () => finish(host, pend.id, undefined) }, 'ข้ามไปดูผล'))) : null,
    K.h('div.panel', {}, K.h('h3', {}, `กติกา${COLOSSEUM.th}`), rules(p)),
    pend ? null : knightPanel(host, left, fee));
}

/** the one knight, the fee, the start button */
function knightPanel(host: ColosseumHost, left: number, fee: number): HTMLElement {
  const p = host.p;
  const uuid = chosen(p);
  const k = uuid ? knight(p, uuid) : undefined;
  const healthy = (x: KnightRec) => x.life === 'healthy';
  const pick = () => {
    const list = p.roster.slice().sort((a, b) => +healthy(b) - +healthy(a) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, 'เลือกอัศวิน 1 คน'),
      K.h('div.grid', {}, ...list.map(x => host.knightCard(x, healthy(x) ? () => { keepKnight(x.uuid); host.closeModal(); host.render(); }
        : () => host.toast(`${x.name} บาดเจ็บ — รักษาที่ค่ายก่อน (${healCost(x)} Gold)`, true), healthy(x) ? null : K.h('div.red', {}, 'บาดเจ็บ — ต้องรักษาก่อน'))))));
  };
  const why = !k ? 'ไม่มีอัศวินที่พร้อมลงสนาม' : isoSheetBlock(p, [k.uuid, null, null, null, null]);
  const poor = p.res.gold < fee;
  return K.h('div.panel.bw-team', {},
    K.h('div.form', {}, K.h('div.lane', {}, K.h('h4', {}, 'อัศวินของคุณ'), K.h('div.slots', {}, k ? host.knightCard(k, pick, healthy(k) ? null : K.h('div.red', {}, 'บาดเจ็บ')) : K.h('div.card.empty', { onclick: pick }, '+ เลือกอัศวิน')))),
    K.h('div.dim', {}, 'อัศวินของคุณมีวงสีทองและลูกศรทองเหนือหัว นักสู้ทุกคนมีป้ายชื่อเจ้าของ'),
    why ? K.h('div.red', {}, why) : null,
    poor && !why ? K.h('div.red', {}, `ทองไม่พอ — ต้องมี ${fee.toLocaleString('en-US')} Gold`) : null,
    K.h('div.row.ar-go', {},
      K.h('button.primary.big.bw-go', { disabled: !!why || poor || S.busy || !left, onclick: () => start(host, k!.uuid) },
        '⚔ ลงสนาม (', K.res('gold', 18), ` ${fee.toLocaleString('en-US')})`)));
}

function start(host: ColosseumHost, uuid: string) {
  const p = host.p;
  call(host, 'colosseumEnter', { knight: uuid }, () => colosseumStart(p, uuid, now()), r => {
    if (!r.ok || !r.match) return host.render();
    host.closeModal();
    host.launchColosseum(r.match, false);
  });
}

/** the fight scene ended (app.ts): report it (re-run by the server / the offline game) and show the result */
export function colosseumFightEnded(host: ColosseumHost, m: ColoMatchInit, replay: boolean, s: BattleState) {
  if (replay) { S.mode = 'log'; S.stale = true; host.render(); return; }
  finish(host, m.id, s);
}
function finish(host: ColosseumHost, id: string, s: BattleState | undefined) {
  const p = host.p;
  call(host, 'colosseumFinish', { id, ...(host.online && s ? { claim: battleClaim(s) } : {}) }, () => colosseumFinish(p, id, now()), r => {
    S.mode = 'home';
    host.render();
    if (r.ok && r.result) resultPanel(host, r.result);
  });
}

export function resultPanel(host: ColosseumHost, r: ColoResult) {
  const head = r.survived ? (r.bossKilled ? 'รอดชีวิต และโค่นบอสได้!' : 'รอดชีวิต!') : 'อัศวินของคุณล้มในสนาม';
  const sub = r.end === 'boss' ? `${r.boss.name} ล้มแล้ว • ${Math.round(r.time)} วินาที` : r.end === 'time' ? `หมดเวลา ${COLOSSEUM.fight.limit} วินาที — ผู้ที่ยังยืนอยู่คือผู้รอด` : `นักสู้ล้มครบทั้งสนาม • ${Math.round(r.time)} วินาที`;
  const rp = r.reward.parts;
  host.openModal(() => K.h(`div.ar-result.bw-res.${r.survived ? 'win' : 'loss'}`, {},
    K.h('h2.ar-rh', {}, head),
    K.h('div.dim', {}, `บอส: ${r.boss.name} • ${sub}`),
    K.h('div', {}, `รอดชีวิต `, K.h('b', {}, `${r.survivors} จาก ${r.n}`), ' คน • ดาเมจสูงสุด: ', K.h('b', {}, r.rows[r.top].name + (r.top === 0 ? ' (คุณ)' : ''))),
    K.h('table.bw-table', {},
      K.h('tr', {}, K.h('th', {}, 'นักสู้'), K.h('th', {}, 'ดาเมจ'), K.h('th', {}, 'ผล')),
      ...r.rows.map(row => K.h('tr' + (row.ix === 0 ? '.you' : ''), {},
        K.h('td', {}, row.ix === 0 ? K.h('b', {}, `${row.name} (คุณ)`) : row.name, row.kind === 'player' ? K.h('span.dim', {}, ' • ผู้เล่น') : '', row.ix === r.top ? ' 🗡' : ''),
        K.h('td', {}, row.dmg.toLocaleString('en-US')),
        K.h('td.dim', {}, row.alive ? `รอด • HP ${Math.round(row.hp * 100)}%` : `ล้มที่ ${Math.round(row.out ?? 0)} วิ`)))),
    K.h('div.dim', {}, `ค่าเข้า ${r.fee.toLocaleString('en-US')} Gold • ได้: ${[rp.survive ? 'รอด' : '', rp.boss ? 'บอสตาย' : '', rp.top ? 'ดาเมจสูงสุด' : '', rp.fallen ? 'ปลอบใจ' : ''].filter(Boolean).join(' + ')}`),
    K.h('div.ar-rew', {}, r.reward.arenaCoin ? K.amt('arenaCoin', `+${r.reward.arenaCoin}`, 22) : null, r.reward.gold ? K.amt('gold', `+${r.reward.gold.toLocaleString('en-US')}`, 22) : null),
    r.injured.length ? K.h('div.ia-inj', {}, K.h('b', {}, `บาดเจ็บ (ไม่ตายถาวร): `), r.injured.map(x => x.name).join(', '), K.h('div.dim', {}, 'รักษาที่ค่ายก่อนลงสนามอีกครั้ง')) : K.h('div.dim', {}, 'ไม่มีใครบาดเจ็บ'),
    K.h('div.row', { style: 'justify-content:center;margin-top:10px;flex-wrap:wrap' },
      K.h('button', { onclick: () => { host.closeModal(); S.mode = 'log'; S.stale = true; host.render(); } }, 'บันทึก'),
      r.injured.length && host.openKnight ? K.h('button', { onclick: () => { host.closeModal(); host.openKnight!(r.injured[0].uuid); } }, 'ไปรักษา') : null,
      K.h('button.primary', { onclick: () => { host.closeModal(); host.render(); } }, 'ตกลง'))));
}

function logView(host: ColosseumHost): HTMLElement {
  const p = host.p;
  const rows = S.rows;
  if (!rows) return K.h('div.dim', {}, 'กำลังโหลดบันทึก…');
  if (!rows.length) return K.h('div.panel.dim', {}, 'ยังไม่เคยลงสนามโคลอสเซียม');
  const when = (t: number) => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return K.h('div.ar-log', {}, K.h('div.dim', {}, `เก็บล่าสุด ${COLOSSEUM.logKeep} รายการ`),
    ...rows.map(r => K.h(`div.ar-lrow.${r.survived ? 'win' : 'loss'}`, {},
      K.h('span.ar-kind', {}, `⚔ ${ENEMIES[r.boss]?.nameTh ?? 'บอส'}`),
      K.h('span.ar-res', {}, r.abandoned ? 'สละสิทธิ์' : r.survived ? (r.bossKilled ? 'รอด • บอสตาย' : 'รอด') : 'ล้ม'),
      K.h('div.ar-who', {}, r.abandoned ? null : K.h('span.dim', {}, `รอด ${r.survivors}/${COLOSSEUM.size}`)),
      K.h('span.dim.ar-when', {}, when(r.t), ` • ค่าเข้า ${r.fee.toLocaleString('en-US')}`, r.gold ? ` • +${r.gold.toLocaleString('en-US')} ทอง` : '', r.coin ? ` • +${r.coin} เหรียญ` : '', r.injured ? ' • บาดเจ็บ' : ''),
      K.h('div.ar-lact', {}, r.abandoned ? K.h('span.dim', {}, 'หมดเวลา') :
        K.h('button.ar-mini', { onclick: () => call(host, 'colosseumReplay', { id: r.id }, () => colosseumReplay(p, r.id, now()), x => { if (x.ok && x.match) host.launchColosseum(x.match, true); else host.render(); }) }, '▶ ดูย้อนหลัง')))));
}
