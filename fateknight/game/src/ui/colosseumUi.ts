/**
 * สนามโคลอสเซียม in the อารีน่า tab (the fifth form of ui/arenaUi.ts formSwitch): home (the rules, the fee, plays left today,
 * the rewards), the knight (ONE knight each), the result (who is still standing, your reward, the top damage, the injury) and
 * the log with replays.
 *
 * Every call returns the ColoRet shape offline (game/colosseum.ts, run here) and online (server/src/colosseum.ts). The fight
 * itself is shown in the iso scene (app.ts launchColosseum); nothing here writes the profile itself.
 */
import { LOCALE } from '../i18n';
import { onExecFail } from './execFail';
import { ARENA } from '../core/arena';
import type { BattleState } from '../core/battle';
import { COLO_ITEMS, COLO_TIERS, COLOSSEUM, bossOf, coloFee, coloReward, coloSimulate, createColosseum, type ColoItem, type Items, type ColoLogRow, type ColoMatchInit, type ColoResult, type ColoRet, type ColoView } from '../core/colosseum';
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
const S: { mode: Mode; view?: ColoView; rows?: ColoLogRow[]; busy: boolean; stale: boolean; tier: number } = { mode: 'home', busy: false, stale: true, tier: 1 };

const ITEM_TH: Record<ColoItem, string> = { fateStones: 'หินชะตา', bossCore: 'แก่นจ้าวหนาม', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก' };
export const itemsLine = (it: Items): string => COLO_ITEMS.filter(k => it[k]).map(k => `${ITEM_TH[k]} ×${it[k]}`).join(' · ');
const ROLE_TH: Record<string, string> = { Tank: 'แทงค์', Support: 'ซัพพอร์ต', Control: 'คุม', DPS: 'ดาเมจ', Hybrid: 'ผสม', Summon: 'อัญเชิญ' };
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

// no answer from the server: the next draw asks again instead of waiting for ever
onExecFail(() => { S.busy = false; S.stale = true; });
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

function tierCard(host: ColosseumHost, v: ColoView, t: number): HTMLElement {
  const p = host.p, f = p.stats.highestFloor, td = COLOSSEUM.tiers[t - 1], open = t <= v.tierOpen;
  const live = coloReward({ survived: true, bossKilled: false, rank: 0 }, f, t), kill = coloReward({ survived: true, bossKilled: true, rank: 0 }, f, t);
  const boss = t === 4 ? ENEMIES[bossOf('', 4)]?.nameTh : t === 5 ? ENEMIES[bossOf('', 5)]?.nameTh : 'บอสสุ่มจากสิบกว่าตัว';
  const line = (label: string, r: typeof live) => K.h('div.dim', {}, `${label}: `, K.amt('gold', `+${r.gold.toLocaleString('en-US')}`, 14), ' ', K.amt('arenaCoin', `+${r.arenaCoin}`, 14), ` ${itemsLine(r.items)}`);
  return K.h('div.panel.co-tier' + (S.tier === t ? '.on' : '') + (open ? '' : '.locked'), { onclick: () => { if (open) { S.tier = t; host.render(); } else host.toast('รอดชีวิตจากด่านก่อนหน้าก่อน จึงจะปลดล็อกด่านนี้', true); } },
    K.h('div', {}, K.h('b', {}, `ด่าน ${t} · ${td.th}`), ' ', open ? K.h('span.ia-tag', {}, `ค่าเข้า ${coloFee(f, t).toLocaleString('en-US')} ทอง`) : K.h('span.red', {}, '🔒 ยังไม่ปลดล็อก')),
    K.h('div.dim', {}, `บอส: ${boss}`),
    line('รอดชีวิต', live), line('รอดและบอสตาย', kill));
}

function rules(host: ColosseumHost, v: ColoView): HTMLElement {
  const bonus = COLOSSEUM.rankBonus.map((b, i) => `อันดับ ${i + 1} +${Math.round(b.gold * 100)}% ของค่าเข้า +${b.coin} เหรียญ`).join(' • ');
  return K.h('ul.ia-rules', {},
    K.h('li', {}, `ส่งอัศวิน `, K.h('b', {}, '1 คน'), ` ลงสนามพร้อมนักสู้อีก ${COLOSSEUM.size - 1} คน พลังราว ${Math.round(COLOSSEUM.spread[0] * 100)}–${Math.round(COLOSSEUM.spread[1] * 100)}% ของคุณ — ทั้งสิบฝ่ายเดียวกันสู้บอสสุดโหดตัวเดียว • `, K.h('b', {}, 'ผู้เล่นดูอย่างเดียว')),
    K.h('li', {}, K.h('b', {}, 'เพื่อนในภาคีมาก่อน'), ': ระบบเลือกอัศวินของสมาชิกภาคีเดียวกันที่พลังอยู่ในช่วง มาเป็นนักสู้ก่อน แล้วค่อยผู้เล่นอื่น และนักสู้จำลองเติมที่เหลือ (ยังไม่ใช่ห้องเรียลไทม์ — เป็นอัศวินที่เซฟไว้)'),
    K.h('li', {}, K.h('b', {}, 'รอด'), ' = อัศวินของคุณยังยืนอยู่ตอนจบ: บอสตาย หรือหมด ', `${COLOSSEUM.fight.limit} วินาที`, ' • ', K.h('b', {}, 'ล้มก่อนจบ = ไม่ได้อะไรเลย เสียค่าเข้า'), ' อัศวินบาดเจ็บ (ไม่ตายถาวร) รักษาที่ค่ายด้วย Gold'),
    K.h('li', {}, `ผู้รอดที่ได้คะแนนบทบาทอันดับ 1-3 ได้โบนัสเพิ่ม: ${bonus}`),
    K.h('li', {}, `รอดจากด่านไหน ปลดล็อกด่านถัดไป (ตอนนี้เปิดถึงด่าน ${v.tierOpen} จาก ${COLO_TIERS}) • รางวัลตายตัวตามผล ด่าน และอันดับ ไม่มีเดิมพัน ไม่มีสุ่ม • วันละ ${COLOSSEUM.perDay} ครั้ง ไม่ใช้ตั๋วอารีน่า`));
}

function homeView(host: ColosseumHost, v: ColoView): HTMLElement {
  const p = host.p;
  const pend = v.pending;
  const left = Math.max(0, COLOSSEUM.perDay - v.fightsToday);
  if (S.tier > v.tierOpen) S.tier = v.tierOpen;
  const fee = coloFee(p.stats.highestFloor, S.tier);
  return K.h('div.ar-home', {},
    K.h('div.panel.bw-me', {},
      K.h('div', {}, K.h('b', {}, v.name), ' ', K.h('span.ia-tag', {}, COLOSSEUM.th)),
      K.h('div.bw-stat', {}, K.h('span', {}, `ด่าน ${S.tier} · ค่าเข้า `, K.amt('gold', fee.toLocaleString('en-US'), 18)), K.h('span', {}, `วันนี้เหลือ `, K.h('b', {}, `${left}/${COLOSSEUM.perDay}`), ' ครั้ง'),
        K.h('span.dim', {}, `รอบใหม่ใน ${fmtLeft(v.dayEndsAt - now())}`))),
    pend ? K.h('div.panel.ar-pend', {},
      K.h('div', {}, `⚔ ศึกในสนามโคลอสเซียมยังไม่จบ`, K.h('div.dim', {}, `ส่งผลภายใน ${ARENA.pendingMin} นาทีหลังเริ่ม มิฉะนั้นนับว่าสละสิทธิ์ (เสียค่าเข้า ไม่ได้รางวัล และอัศวินบาดเจ็บเท่ากับสู้แพ้)`)),
      K.h('div.row', {},
        K.h('button.primary', { onclick: () => host.launchColosseum(pend, false) }, 'ดูการต่อสู้'),
        K.h('button', { onclick: () => skipToResult(host, pend) }, 'ข้ามไปดูผล'))) : null,
    K.h('div.panel', {}, K.h('h3', {}, `กติกา${COLOSSEUM.th}`), rules(host, v)),
    K.h('div.co-tiers', {}, ...COLOSSEUM.tiers.map((_, i) => tierCard(host, v, i + 1))),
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
  call(host, 'colosseumEnter', { knight: uuid, tier: S.tier }, () => colosseumStart(p, uuid, now(), S.tier), r => {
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
/** the skip button: online the fight is run here too (headless, as the offline game runs it) so its report carries a claim like a watched one; the server runs it again either way */
function skipToResult(host: ColosseumHost, m: ColoMatchInit) {
  let s: BattleState | undefined;
  if (host.online) { const f = createColosseum(m); coloSimulate(f, COLOSSEUM.fight.limit + 5); s = f; }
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
  const rp = r.reward.parts, me = r.rows[0];
  const sorted = r.rows.slice().sort((a, b) => a.rank - b.rank);
  const got = [rp.survive ? 'รอด' : '', rp.boss ? 'บอสตาย' : '', rp.rank ? `อันดับ ${rp.rank}` : ''].filter(Boolean).join(' + ');
  host.openModal(() => K.h(`div.ar-result.bw-res.co-res.${r.survived ? 'win' : 'loss'}`, {},
    K.h('h2.ar-rh', {}, head),
    K.h('div.dim', {}, `ด่าน ${r.tier} · บอส: ${r.boss.name} • ${sub}`),
    K.h('div', {}, `รอดชีวิต `, K.h('b', {}, `${r.survivors} จาก ${r.n}`), ' คน • คะแนนของคุณ ', K.h('b', {}, `${me.score}`), ` (${ROLE_TH[me.role] ?? me.role}) อันดับ `, K.h('b', {}, `${me.rank}`)),
    K.h('table.bw-table.co-table', {},
      K.h('tr', {}, K.h('th', {}, '#'), K.h('th', {}, 'นักสู้'), K.h('th', {}, 'บทบาท'), K.h('th', {}, 'คะแนน'), K.h('th', {}, 'เหตุผล'), K.h('th', {}, 'ผล')),
      ...sorted.map(row => K.h('tr' + (row.ix === 0 ? '.you' : '') + (row.alive ? '' : '.out'), {},
        K.h('td', {}, `${row.rank}`),
        K.h('td', {}, row.ix === 0 ? K.h('b', {}, `${row.name} (คุณ)`) : row.name, row.kind === 'guild' ? K.h('span.dim', {}, ' • ภาคี') : row.kind === 'player' ? K.h('span.dim', {}, ' • ผู้เล่น') : ''),
        K.h('td', {}, ROLE_TH[row.role] ?? row.role),
        K.h('td', {}, K.h('b', {}, `${row.score}`)),
        K.h('td.dim', {}, row.reason),
        K.h('td.dim', {}, row.alive ? `รอด • HP ${Math.round(row.hp * 100)}%` : `ล้มที่ ${Math.round(row.out ?? 0)} วิ`)))),
    K.h('div.dim', {}, `ค่าเข้า ${r.fee.toLocaleString('en-US')} Gold • ${got ? 'ได้: ' + got : 'ล้มก่อนจบ ไม่ได้รางวัล'}`),
    K.h('div.ar-rew', {}, r.reward.arenaCoin ? K.amt('arenaCoin', `+${r.reward.arenaCoin}`, 22) : null, r.reward.gold ? K.amt('gold', `+${r.reward.gold.toLocaleString('en-US')}`, 22) : null),
    itemsLine(r.reward.items) ? K.h('div', {}, itemsLine(r.reward.items)) : null,
    r.survived && r.tier < COLO_TIERS ? K.h('div.dim', {}, `ปลดล็อกด่าน ${r.tier + 1} แล้ว`) : null,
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
  const when = (t: number) => new Date(t).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return K.h('div.ar-log', {}, K.h('div.dim', {}, `เก็บล่าสุด ${COLOSSEUM.logKeep} รายการ`),
    ...rows.map(r => K.h(`div.ar-lrow.${r.survived ? 'win' : 'loss'}`, {},
      K.h('span.ar-kind', {}, `⚔ ด่าน ${r.tier} ${ENEMIES[r.boss]?.nameTh ?? 'บอส'}`),
      K.h('span.ar-res', {}, r.abandoned ? 'สละสิทธิ์' : r.survived ? (r.bossKilled ? 'รอด • บอสตาย' : 'รอด') : 'ล้ม'),
      K.h('div.ar-who', {}, r.abandoned ? null : K.h('span.dim', {}, `รอด ${r.survivors}/${COLOSSEUM.size} • อันดับ ${r.rank} คะแนน ${r.score}`)),
      K.h('span.dim.ar-when', {}, when(r.t), ` • ค่าเข้า ${r.fee.toLocaleString('en-US')}`, r.gold ? ` • +${r.gold.toLocaleString('en-US')} ทอง` : '', r.coin ? ` • +${r.coin} เหรียญ` : '', itemsLine(r.items) ? ` • ${itemsLine(r.items)}` : '', r.injured ? ' • บาดเจ็บ' : ''),
      K.h('div.ar-lact', {}, r.abandoned ? K.h('span.dim', {}, r.injured ? 'ทิ้งศึก — บาดเจ็บเท่าสู้แพ้' : 'หมดเวลา') :
        K.h('button.ar-mini', { onclick: () => call(host, 'colosseumReplay', { id: r.id }, () => colosseumReplay(p, r.id, now()), x => { if (x.ok && x.match) host.launchColosseum(x.match, true); else host.render(); }) }, '▶ ดูย้อนหลัง')))));
}
