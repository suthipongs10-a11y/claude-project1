/**
 * บัตรศึก (Battle Pass; game/pass.ts has the rules and the tables, docs/PASS_TH.md the design): a window with the season, the
 * progress bar, today's points and caps, the four chapters (week 1..4; a closed chapter shows the day it opens) and two rows
 * of seven cells for the chapter on show, free above and premium below. Every ready cell is a claim button; "รับทั้งหมด"
 * claims all. A hub button shows a dot while something can be claimed. The premium upsell opens the shop.
 *
 * Online the points come from the server (it counts them from verified play); the window asks `passHome` first so the profile
 * is settled from the server's tables. Offline only the free row exists (premium is a shop purchase, which needs an account).
 */
import { LOCALE } from '../i18n';
import { RARITY_TH } from '../core/knight';
import {
  chapterOf, PASS, PASS_DAY_MAX, PASS_RES_KEYS, PASS_SOURCES, PASS_SOURCE_KEYS, PASS_TOTAL, passChapterOpens, passClaim, passClaimAll, passReward, passSum,
  passView, passWaiting, passRewardText, isPassMilestone, type PassClaimable, type PassClaimRet, type PassLane, type PassReward, type PassSeasonView,
} from '../game/pass';
import { PASS_BUY_MIN_DAYS, PRICES_FINAL, productOf } from '../core/shop';
import { pickStoneName } from '../game/pickStones';
import { questNow } from '../game/quests';
import { rarityStoneName } from '../game/rarityStones';
import { K, fmt, type HubHost } from './hubKit';
import { dateTh, leftTh } from './marketUi';
import { openShop } from './shopUi';
import { pickStoneIcon, rarityStoneIcon } from './stonesUi';
import './pass.css';

const now = () => questNow();
const S: { chapter?: number; season: 'cur' | 'prev'; busy: boolean; got?: { text: string; items: PassReward } } = { season: 'cur', busy: false };

export const passDot = (host: HubHost) => passWaiting(host.p, now());

export function passButton(host: HubHost): HTMLElement {
  const v = passView(host.p, now());
  return K.h('button.hub-topbtn.pass-btn' + (passDot(host) ? '.has' : ''), {
    'data-guide': 'pass', title: `บัตรศึก ฤดูกาลที่ ${v.season} — ด่านที่ ${v.cur.level}/${PASS.levels}`, onclick: () => void openPass(host),
  }, K.h('span.hub-ico', {}, '⚔️'), K.h('span.hub-toplabel', {}, 'บัตรศึก'), passDot(host) ? K.h('span.dot', {}, '!') : null);
}

/** the date a chapter opens, short ("22 ธ.ค.") */
const openDate = (season: number, ch: number) => new Date(passChapterOpens(season, ch)).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });

/** small resource chips of one reward */
function chips(r: PassReward, size: number): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const k of PASS_RES_KEYS) if (r[k]) out.push(K.h('span.pp-chip', {}, K.res(k, size), K.h('b', {}, k === 'gold' ? (r[k]! >= 10000 ? `${r[k]! / 1000}k` : fmt(r[k]!)) : r[k])));
  if (r.rarityStone !== undefined) out.push(K.h('span.pp-chip.stone', { title: `${rarityStoneName(r.rarityStone)} 1 ก้อน` }, rarityStoneIcon(r.rarityStone, size + 10), K.h('b', {}, RARITY_TH[r.rarityStone])));
  if (r.pickStone !== undefined) out.push(K.h('span.pp-chip.stone.pick', { title: `${pickStoneName(r.pickStone)} 1 ก้อน (เลือกตระกูลเอง)` }, pickStoneIcon(r.pickStone, size + 12), K.h('b', {}, `เลือกตระกูล ${RARITY_TH[r.pickStone]}`)));
  return out;
}

export async function openPass(host: HubHost) {
  // online: settle the profile's pass part from the server's tables first (a command that changes nothing else)
  if (host.online && !host.p.run) await host.call('passHome', {}, () => ({ ok: true, msg: '' }));
  const v0 = passView(host.p, now());
  S.season = 'cur';
  const first = v0.cur.claimable[0];
  S.chapter = first ? chapterOf(first.level) : Math.max(1, Math.min(PASS.chapters, v0.cur.week || 1)); // open on the first chapter with something to take
  S.got = undefined;
  host.openModal(() => build(host));
}

async function run(host: HubHost, fn: () => Promise<PassClaimRet | undefined>) {
  if (S.busy) return;
  S.busy = true;
  host.render();
  const r = await fn();
  S.busy = false;
  if (r) {
    if (r.ok) { S.got = { text: r.msg, items: passSum(r.got ?? []) }; host.save(); } else host.toast(r.msg, true);
  }
  host.render();
}
const claimOne = (host: HubHost, c: PassClaimable) => run(host, () => host.call<PassClaimRet>('passClaim', c as unknown as Record<string, unknown>, () => passClaim(host.p, c, now())));
const claimAll = (host: HubHost) => run(host, () => host.call<PassClaimRet>('passClaimAll', {}, () => passClaimAll(host.p, now())));

function build(host: HubHost): HTMLElement {
  const p = host.p, v = passView(p, now());
  const sv: PassSeasonView = S.season === 'prev' && v.prev ? v.prev : v.cur;
  if (S.season === 'prev' && !v.prev) S.season = 'cur';
  const ch = S.chapter ?? 1;
  const total = sv.claimable.length;

  const cell = (level: number, lane: PassLane) => {
    const r = passReward(level, lane)!;
    const done = (lane === 'f' ? sv.f : sv.p).has(level);
    const locked = level > sv.level;
    const chapterClosed = locked && level <= sv.levelByPts; // earned by points but its chapter is not open yet
    const noPrem = lane === 'p' && !sv.prem;
    const ready = !done && !locked && !noPrem;
    const state = done ? 'done' : ready ? 'ready' : noPrem ? 'noprem' : chapterClosed ? 'closed' : 'far';
    const c: PassClaimable = { season: sv.season, level, lane };
    const body = [K.h('span.pp-lv', {}, isPassMilestone(level) ? `ด่าน ${level} ★` : level), K.h('div.pp-rw', {}, ...chips(r, 12))];
    const title = `ด่านที่ ${level} (${lane === 'f' ? 'ฟรี' : 'พรีเมียม'}): ${passRewardText(r)}${noPrem ? ' — ต้องมีบัตรศึก พรีเมียม' : chapterClosed ? ` — บทที่ ${chapterOf(level)} เปิด ${openDate(sv.season, chapterOf(level))}` : locked ? ` — ต้องมี ${level * PASS.perLevel} แต้ม` : ''}`;
    const cls = `pp-cell.${state}.${lane === 'f' ? 'free' : 'prem'}${isPassMilestone(level) ? '.ms' : ''}`;
    return K.h(`button.${cls}`, {
      title, disabled: S.busy && ready,
      onclick: () => { if (ready) void claimOne(host, c); else if (noPrem) void openShop(host); else host.toast(title.split(' — ')[1] ?? 'ยังรับไม่ได้', true); },
    }, ...body, done ? K.h('span.pp-tick', {}, '✓') : noPrem ? K.h('span.pp-lock', {}, '🔒') : locked ? K.h('span.pp-lock', {}, chapterClosed ? '⏳' : '·') : null);
  };
  const lvls = Array.from({ length: PASS.perChapter }, (_, i) => (ch - 1) * PASS.perChapter + i + 1);
  const row = (lane: PassLane) => K.h('div.pp-row.' + (lane === 'f' ? 'free' : 'prem'), {},
    K.h('div.pp-rowh', {}, lane === 'f' ? 'ฟรี' : 'พรีเมียม'), ...lvls.map(l => cell(l, lane)));

  const chTab = (n: number) => {
    const open = sv.week >= n || sv.season < v.season;
    return K.h('button.pp-ch' + (ch === n ? '.on' : '') + (open ? '' : '.shut'), { onclick: () => { S.chapter = n; host.render(); }, title: open ? `ด่าน ${(n - 1) * 7 + 1}–${n * 7}` : `บทที่ ${n} เปิด ${openDate(sv.season, n)}` },
      `บท ${n}`, K.h('span.dim', {}, open ? ` ด่าน ${(n - 1) * 7 + 1}–${n * 7}` : ` 🔒 เปิด ${openDate(sv.season, n)}`));
  };

  const pct = Math.min(100, Math.round(100 * sv.pts / PASS_TOTAL));
  const marks = [1, 2, 3].map(i => K.h('i.pp-mark', { style: `left:${i * 25}%` }));
  const today = K.h('details.pp-today', {},
    K.h('summary', {}, `วันนี้ ${v.todayPts}/${PASS_DAY_MAX} แต้ม`),
    K.h('div.pp-src', {}, ...PASS_SOURCE_KEYS.map(k => K.h('div', { title: PASS_SOURCES[k].what }, K.h('span', {}, PASS_SOURCES[k].th), K.h('b', {}, `${v.today[k].n}/${v.today[k].cap}`), K.h('span.dim', {}, `ละ ${v.today[k].pts} แต้ม`)))),
    K.h('div.dim.pp-srcnote', {}, 'นับเฉพาะการเล่นที่เซิร์ฟเวอร์ตรวจแล้ว มีเพดานต่อวัน (เปลี่ยนวัน 06:00) • แต้มเกินเพดานของวันไม่ถูกนับ'));

  const prem = productOf('battle_pass')!;
  const premBox = sv.prem ? K.h('span.pp-prem.on', {}, '★ พรีเมียมของฤดูกาลนี้') : sv.season === v.season
    ? K.h('button.pp-prem.buy', { title: v.premiumOpen ? undefined : `ซื้อไม่ได้เมื่อเหลือไม่ถึง ${PASS_BUY_MIN_DAYS} วัน`, onclick: () => void openShop(host) },
      `ปลดแถวพรีเมียม ฿${prem.price}`, PRICES_FINAL ? null : K.h('i', {}, ' (ราคาชั่วคราว)'))
    : K.h('span.pp-prem', {}, 'ไม่มีพรีเมียมของฤดูกาลนั้น');

  const seasonTabs = v.prev ? K.h('div.pp-seasons', {},
    K.h('button' + (S.season === 'prev' ? '.on' : ''), { onclick: () => { S.season = 'prev'; S.chapter = 4; host.render(); } }, `ฤดูกาลที่ ${v.prev.season} (หมดเขตรับ อีก ${leftTh(v.prev.graceEnds - v.now)})`),
    K.h('button' + (S.season === 'cur' ? '.on' : ''), { onclick: () => { S.season = 'cur'; S.chapter = Math.max(1, Math.min(4, v.cur.week || 1)); host.render(); } }, `ฤดูกาลที่ ${v.cur.season}`)) : null;

  const endLine = sv.running ? `เหลือ ${sv.daysLeft} วัน (จบ ${dateTh(sv.endsAt)}) • รางวัลที่ไม่ได้รับของฤดูกาลนี้ยังรับได้อีก ${PASS.graceDays} วันแรกของฤดูกาลหน้า แล้วหมดอายุ`
    : `ฤดูกาลนี้จบแล้ว — รางวัลที่ยังไม่ได้รับหมดอายุใน ${leftTh(sv.graceEnds - v.now)} (${dateTh(sv.graceEnds)})`;
  const why = p.run ? 'กลับฐานก่อนค่อยรับรางวัล' : '';

  return K.h('div.pp-box', {},
    K.h('div.pp-head', {}, K.h('h2', {}, `⚔️ บัตรศึก • ฤดูกาลที่ ${sv.season}`), premBox),
    seasonTabs,
    K.h('div.pp-bar', {},
      K.h('b', {}, `ด่านที่ ${sv.level}/${PASS.levels}`), K.h('span.dim', {}, `${fmt(sv.pts)}/${fmt(PASS_TOTAL)} แต้ม (ด่านละ ${PASS.perLevel})`),
      sv.level < PASS.levels ? K.h('span.dim', {}, sv.level < sv.levelByPts ? `• แต้มพอสำหรับด่านต่อไป แต่บทที่ ${chapterOf(sv.level + 1)} ยังไม่เปิด` : `• อีก ${(sv.level + 1) * PASS.perLevel - sv.pts} แต้มถึงด่านที่ ${sv.level + 1}`) : K.h('span.dim', {}, '• ครบ 28 ด่านแล้ว'),
      K.h('div.pp-prog', {}, K.h('i', { style: `width:${pct}%` }), ...marks), today),
    K.h('div.pp-chs', {}, ...[1, 2, 3, 4].map(chTab)),
    K.h('div.pp-grid', {}, row('f'), row('p')),
    S.got ? K.h('div.pp-got', {}, K.h('b', {}, S.got.text.startsWith('รับรางวัลทั้งหมด') ? S.got.text : 'รับแล้ว'), K.h('div.pp-gotrw', {}, ...chips(S.got.items, 14))) : null,
    K.h('div.pp-foot', {},
      K.h('button.primary.pp-all', { disabled: S.busy || !total || !!p.run, title: why || undefined, onclick: () => void claimAll(host) }, total ? `รับทั้งหมด (${total})` : 'รับทั้งหมด'),
      K.h('div.dim.pp-note', {}, `${endLine} • ด่านที่ 7 หินระดับมหากาพย์ (ฟรี) • ด่านที่ 14 หินระดับตำนาน (ฟรี) • ด่านที่ 21 หินเลือกตระกูลเทพนิยาย (พรีเมียม) • ด่านที่ 28 หินเลือกตระกูลเทพ (พรีเมียม) • ของที่ตลาดซื้อขายได้เป็นของผูกบัญชี • บทที่ k เปิดตามสัปดาห์ที่ k ของฤดูกาล สะสมแต้มไว้ได้และตามทันภายหลัง`)));
}

