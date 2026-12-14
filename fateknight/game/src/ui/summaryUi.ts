/**
 * การ์ดสรุปหลังจบชั้น and กวาดชั้น on screen (game/battleSummary.ts, game/sweep.ts; docs/HUB_FEATURES_TH.md).
 * The card reads the finished fight's counters (presentation only); the sweep runs the real game functions
 * (offline here, online as the server command sweepRun) and shows every fight of it as one card.
 */
import { CLASSES } from '../core/data';
import type { Loot } from '../core/meta';
import { combine, MVP_WEIGHTS, type FightSummary, type KnightLine, type Totals } from '../game/battleSummary';
import { farmLeft, farmNext } from '../game/farm';
import type { Profile } from '../game/profile';
import { passRecord } from '../game/pass';
import { questNow } from '../game/quests';
import { runFight, STOP_TH, SWEEP, sweepAsync, sweepBlock, sweepsLeft, type SweepResult } from '../game/sweep';
import { SEGMENT, type BattleReport } from '../game/tower';
import { artOr, fmt, idleSprite, K, type Child, type HubHost, type ResKey } from './hubKit';
import { powerBar } from './powerUi';

const KIND_TH: Record<string, string> = { battle: 'ต่อสู้', elite: 'ศัตรูชั้นยอด', boss: 'บอส', recovery: 'กู้ของผู้ล่วงลับ' };
const secs = (t: number) => (t >= 60 ? `${Math.floor(t / 60)} นาที ${Math.round(t % 60)} วินาที` : `${Math.round(t)} วินาที`);
const spriteOf = (classId: string) => CLASSES[classId]?.sprite;

/** per-knight rows: damage dealt / taken / healing as bars against the best of the card, kills, fallen marked */
function rowsView(rows: KnightLine[], mvp: string | undefined, fallen: Set<string>): HTMLElement {
  const max = { dmg: 1, taken: 1, heal: 1 };
  for (const r of rows) { max.dmg = Math.max(max.dmg, r.dmg); max.taken = Math.max(max.taken, r.taken); max.heal = Math.max(max.heal, r.heal); }
  const bar = (cls: string, v: number, m: number, label: string) => K.h(`div.sc-bar.${cls}`, { title: `${label} ${fmt(v)}` },
    K.h('i', { style: `width:${((v / m) * 100).toFixed(1)}%` }), K.h('span', {}, fmt(v)));
  return K.h('div.sc-rows', {},
    K.h('div.sc-legend.dim', {}, K.h('span.l-dmg', {}, 'ดาเมจที่ทำ'), K.h('span.l-taken', {}, 'ดาเมจที่รับ'), K.h('span.l-heal', {}, 'ฮีล'), K.h('span', {}, '☠ สังหาร')),
    ...rows.map(r => {
      const dead = fallen.has(r.name);
      return K.h('div.sc-row' + (r.uuid === mvp ? '.is-mvp' : '') + (dead ? '.is-dead' : ''), {},
        K.h('div.sc-who', {}, K.h('b', {}, r.name.split(' ')[0]), r.uuid === mvp ? K.h('span.sc-mvptag', {}, 'MVP') : null, dead ? K.h('span.sc-dead', {}, '✝ ล่วงลับ') : null),
        bar('b-dmg', r.dmg, max.dmg, 'ดาเมจที่ทำ'), bar('b-taken', r.taken, max.taken, 'ดาเมจที่รับ'), bar('b-heal', r.heal, max.heal, 'ฮีล'),
        K.h('div.sc-kills', { title: 'สังหาร' }, `☠ ${r.kills}`));
    }));
}

function mvpView(rows: KnightLine[], mvp: string | undefined): HTMLElement | null {
  const r = rows.find(x => x.uuid === mvp);
  if (!r) return null;
  const sp = spriteOf(r.classId);
  return K.h('div.sc-mvp', { title: `คะแนน MVP = ดาเมจที่ทำ + ฮีล + ${MVP_WEIGHTS.taken} × ดาเมจที่รับ` },
    artOr('result_mvp', 'sc-mvpart', '★'),
    sp ? idleSprite(sp, 84) : null,
    K.h('div', {}, K.h('div.sc-mvpt', {}, 'MVP'), K.h('b', {}, r.name), K.h('div.dim', {}, `คะแนน ${fmt(r.score)} • ดาเมจ ${fmt(r.dmg)} • ฮีล ${fmt(r.heal)} • รับ ${fmt(r.taken)}`)));
}

/** the head of the card: banner (art hook), floor, fight kind, battle time */
function head(won: boolean, title: string, sub: string, firstClear: boolean): HTMLElement {
  return K.h('div.sc-head' + (won ? '.won' : '.lost'), {},
    artOr(won ? 'result_banner_victory' : 'result_banner_defeat', 'sc-banner', won ? 'ชนะ' : 'พ่ายแพ้'),
    K.h('div.sc-title', {}, K.h('b', {}, title), K.h('span.dim', {}, sub)),
    firstClear ? K.h('div.sc-first', { title: 'พิชิตครั้งแรก' }, artOr('result_first_clear', 'sc-firstart', '✦'), 'พิชิตครั้งแรก!') : null);
}

/** the summary card of one tower fight: goes at the top of the report (the reward lines stay below it) */
export function fightCard(sum: FightSummary, rep: BattleReport): HTMLElement {
  const fallen = new Set(rep.fallen.map(f => f.name));
  return K.h('div.sumcard', {},
    head(rep.won, `ชั้น ${sum.floor} • ${KIND_TH[sum.kind] ?? sum.kind}`, `เวลาต่อสู้ ${secs(sum.time)}`, !!rep.firstClear),
    mvpView(sum.rows, sum.mvp),
    rowsView(sum.rows, sum.mvp, fallen));
}

// ------------------------------------------------------------------ sweep
const LOOT_KEYS: ResKey[] = ['gold', 'shards', 'expCrystals', 'ore', 'crystals', 'fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm'];
function lootRow(l: Loot): HTMLElement {
  const parts = LOOT_KEYS.filter(k => (l as unknown as Record<string, number>)[k] > 0).map(k => K.amt(k, fmt((l as unknown as Record<string, number>)[k])));
  return K.h('div.loot', {}, parts.length ? 'ได้: ' : 'ไม่ได้ของ', ...parts);
}

/** repeat-farming state under the tower gate (game/farm.ts): today's payout share for floors already beaten */
export function farmRow(p: Profile, now = Date.now()): HTMLElement {
  const nx = farmNext(p, now);
  return K.h('div.dim.farm-row', { style: 'margin-top:6px' }, nx.loot >= 1 && nx.exp >= 1
    ? `รางวัลชั้นที่ผ่านแล้ววันนี้: เต็ม (เหลือ ${farmLeft(p, now)} ศึก)`
    : `รางวัลชั้นที่ผ่านแล้ววันนี้เหลือ ${Math.round(nx.loot * 100)}% • EXP ${Math.round(nx.exp * 100)}% (รีเซ็ต 06:00)`);
}

/** the line a result card shows when a fight paid less (or nothing) */
export function farmNote(rep: { farm?: { loot: number; exp: number }; tooFast?: boolean }): HTMLElement | null {
  if (rep.tooFast) return K.h('div.red', {}, 'ศึกจบเร็วผิดปกติ ไม่ได้รับรางวัล');
  return rep.farm ? K.h('div.dim', {}, `รางวัลลดลงเพราะฟาร์มชั้นที่ผ่านแล้วซ้ำวันนี้ (ของ ${Math.round(rep.farm.loot * 100)}% • EXP ${Math.round(rep.farm.exp * 100)}%)`) : null;
}

/** the sweep row under the tower gate: the button, today's count, and why not */
export function sweepRow(host: HubHost, base: number): HTMLElement {
  const p = host.p;
  const cleared = base + SEGMENT <= p.stats.highestFloor;
  if (!cleared) return K.h('div.sw-row.dim', { 'data-guide': 'sweep' }, `⟳ กวาดชั้น: เปิดเมื่อพิชิตบอสใหญ่ชั้น ${base + SEGMENT} แล้ว`);
  const now = Date.now();
  const why = sweepBlock(p, base, now);
  const left = sweepsLeft(p, now);
  return K.h('div.sw-row', {},
    K.h('button.steel', { 'data-guide': 'sweep', disabled: !!why, title: why ?? '', onclick: () => confirmSweep(host, base) }, `⟳ กวาดชั้น ${base + 1}–${base + SEGMENT}`),
    K.h('span.dim', {}, `เหลือวันนี้ ${left}/${SWEEP.perDay}`),
    why ? K.h('span.sw-why', {}, why) : null);
}

function confirmSweep(host: HubHost, base: number) {
  host.openModal(() => K.h('div.sw-confirm', {},
    K.h('h2', {}, `กวาดชั้น ${base + 1}–${base + SEGMENT}`),
    K.h('p', {}, 'ทีมจะปีนช่วงนี้ให้เองแบบไม่ต้องดูการต่อสู้ — ผลการต่อสู้คำนวณจริงทุกศึก เหมือนปีนเอง (ของดรอป EXP และความตายเหมือนกันทุกอย่าง)'),
    K.h('ul.sw-rules', {},
      K.h('li', {}, 'ทุกชั้น: เลือกการต่อสู้ปกติ (ไม่เลือกศัตรูชั้นยอด) • ชั้นบอสสู้บอส • จุดพักพัก • พ่อค้าเดินผ่านไม่ซื้อ • เหตุการณ์ไม่เลือก'),
      K.h('li', {}, 'ก่อนทุกศึกตรวจแถบพลังด้วย HP จริง — ไม่เป็นสีเขียวหยุดทันที'),
      K.h('li', {}, 'มีอัศวินล้มแม้คนเดียว (ตายถาวร) หยุดทันที — การปีนยังเปิดอยู่ ให้คุณเลือกเองว่าจะไปต่อหรือถอนตัว'),
      K.h('li', {}, `วันละ ${SWEEP.perDay} ครั้ง • เว้น ${SWEEP.cooldownSec} วินาทีระหว่างครั้ง`)),
    K.h('div.row', {},
      K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'),
      K.h('button.primary', { onclick: () => void runSweep(host, base) }, '⟳ เริ่มกวาด'))));
}

// a hidden tab gets no animation frame: the timer lets the sweep go on there
const frame = () => new Promise<void>(r => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 60); });

async function runSweep(host: HubHost, base: number) {
  let n = 0;
  const prog = K.h('div.sw-prog', {}, K.h('div.sw-spin'), K.h('b', {}, 'กำลังกวาดชั้น…'), K.h('span.dim', {}, 'ศึกที่ 1'));
  host.openModal(() => prog, false);
  let r: SweepResult | undefined;
  if (host.online) {
    r = await host.call<SweepResult>('sweepRun', { base }, () => undefined as never);
  } else {
    r = await sweepAsync(host.p, base, Date.now(), async s => {
      n++;
      prog.lastElementChild!.textContent = `ศึกที่ ${n}`;
      await frame();
      return runFight(s);
    });
    passRecord(host.p, 'sweepRun', r, questNow()); // บัตรศึก (offline save): the won fights count
    host.save();
  }
  host.closeModal();
  if (!r) { host.render(); return; }
  if (!r.ok) { host.act(r.msg); return; }
  host.showHub();
  showSweepResult(host, r);
}

/** the combined card of a sweep */
export function showSweepResult(host: HubHost, r: SweepResult) {
  const t: Totals = combine(r.fights, r.reports);
  const fallen = new Set(t.fallen.map(f => f.name));
  const items = r.reports.flatMap(x => x.items);
  const stopBad = r.stop && r.stop !== 'cleared';
  const kids: Child[] = [
    head(r.stop === 'cleared', `กวาดชั้น ${r.base + 1}–${r.base + SEGMENT}`, `${t.fights} ศึก ชนะ ${t.won} • เวลาต่อสู้รวม ${secs(t.time)}`, t.firstClear),
    K.h('div.sw-stop' + (stopBad ? '.bad' : '.good'), {}, r.stop ? STOP_TH[r.stop] : r.msg),
    r.risk ? powerBar(r.risk.check, `ศึกที่หยุดก่อนเข้า • ชั้น ${r.risk.floor}`) : null,
    mvpView(t.rows, t.mvp),
    t.rows.length ? rowsView(t.rows, t.mvp, fallen) : null,
    lootRow(t.loot),
    farmNote({ farm: r.reports.find(x => x.farm)?.farm, tooFast: r.reports.some(x => x.tooFast) }),
    t.exp ? K.h('div', {}, `EXP รวม +${fmt(t.exp)} ต่อคน (รวมทุกศึกที่รอด)`) : null,
    ...t.levelUps.map(s => K.h('div.green', {}, `▲ ${s}`)),
    items.length ? K.h('details.sw-items', {}, K.h('summary', {}, `อุปกรณ์ ${items.length} ชิ้น`), K.h('div.grid', {}, ...items.map(it => host.itemCard(it)))) : null,
    ...t.fallen.map(f => K.h('div.red', {}, `✝ ${f.name} ล่วงลับ • Legacy Soul +${f.legacy}${f.cache ? ` • อุปกรณ์ ${f.cache} ชิ้นรอกู้ในหอคอย` : ''}`)),
    r.passed.length ? K.h('details.sw-passed', {}, K.h('summary', {}, `ชั้นที่ไม่ใช่การต่อสู้ ${r.passed.length} ชั้น`), ...r.passed.map(s => K.h('div.dim', {}, s))) : null,
    r.runOpen ? K.h('div.cyan', {}, 'ของที่ได้ยังอยู่ในการปีน — เข้าคลังเมื่อกลับฐาน') : r.stop === 'cleared' ? K.h('div.green', {}, 'ของทั้งหมดเข้าคลังแล้ว') : null,
    r.relief ? K.h('div.gold', {}, r.relief) : null,
    K.h('div.row', { style: 'margin-top:12px' },
      r.runOpen ? K.h('button.primary.big', { onclick: () => { host.closeModal(); host.render(); } }, 'ไปต่อ (เลือกทางเอง)') : null,
      r.runOpen ? K.h('button.big', { onclick: () => { host.closeModal(); host.confirmRetreat(); } }, 'กลับค่าย')
        : K.h('button.primary.big', { onclick: () => { host.closeModal(); host.render(); } }, 'กลับค่าย')),
  ];
  host.openModal(() => K.h('div.sumcard.sweep', {}, ...kids), false);
}
