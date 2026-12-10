/**
 * ภารกิจ tab (game/quests.ts): personal dailies / weeklies with the chest track, the city board, the writ
 * file (accepted city writs, empire writs, writs found in the tower), the mercenary rank and the locked hire
 * board. app.ts hands over its DOM helpers once (initQuestUi) and passes itself as the host.
 */
import './quests.css';
import { CLASSES } from '../core/data';
import type { Item } from '../core/items';
import { MISSIONS, MODS, maxTeam, teamBlock, type QuestSpec } from '../core/questBattle';
import { canFight, knight, type KnightRec, type Profile, type Resources, type Result } from '../game/profile';
import {
  abandonWrit, acceptBlock, acceptWrit, autoQuestTeam, CHESTS, CITY_ACCEPTS, claimChest, claimTask, claimWrit, condLines, foeLines, HELD_CAP,
  liveWrits, MERC_RANKS, mercRank, questBlock, questSave, refreshQuests, slotEnd, startQuest, successRate, taskViews, TIER_TH, dayEnd,
  questExp, rarityStoneOfRank, type QuestReport, type TaskView, type Writ, type WritReward, type PublicWrit, hasReward, claimableCount, rankIx, questNow,
} from '../game/quests';
import { stoneName } from '../game/stones';
import { rarityStoneArt, rarityStoneName, RSTONE_COL } from '../game/rarityStones';
import { rarityStoneImg, stoneImg } from './forgeArt';

type Child = Node | string | number | false | null | undefined;
type ResKey = keyof Resources;
export interface QuestKit {
  h: (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
  amt: (k: ResKey, n: Child, size?: number) => HTMLElement;
  banner: (text: string) => HTMLElement;
}
export interface QuestHost {
  p: Profile;
  knightCard(k: KnightRec, onclick?: () => void, extra?: Child): HTMLElement;
  itemCard(it: Item, onclick?: () => void, extra?: Child): HTMLElement;
  toast(msg: string, bad?: boolean): void;
  act(r: Result | string | undefined, okMsg?: string): void;
  render(): void;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  launchQuest(): void;
  /** offline: runs `local` here; online: the server runs command `cmd` (app.ts exec) */
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
}

let K: QuestKit;
export const initQuestUi = (kit: QuestKit) => { K = kit; };
const ART = '/ui-art/';
type Mode = 'personal' | 'city' | 'file' | 'merc';
const ui: { mode: Mode } = { mode: 'personal' };
export const setQuestMode = (m: Mode) => { ui.mode = m; };

/** "2 วัน 4 ชม." / "3 ชม. 12 นาที" / "8 นาที" */
export function fmtLeft(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${d} วัน ${hh} ชม.` : hh ? `${hh} ชม. ${mm} นาที` : `${mm} นาที`;
}

const rankBadge = (rank: string, cls = '') => K.h(`span.q-rank.q-r${rank}${cls}`, { title: `ระดับ ${rank}` }, rank);

/** a stone reward chip: icon + name (+ count), rarity stones in their rarity colour */
const stoneTag = (src: string, name: string, n = 1, col?: string) => K.h('span.q-stone' + (col ? '.rs' : ''), { title: name, style: col ? `--rc:${col}` : '' },
  K.h('img', { src, alt: '', draggable: 'false' }), K.h('b', {}, name), n > 1 || col ? ` ×${n}` : null);

/** the reward block of a writ (owner only): resources + item cards via the shared item card. `rank` fixes the rarity stone */
function rewardView(host: QuestHost, rw: WritReward, rank: string, compact = false): HTMLElement {
  const res: [ResKey, number][] = [['gold', rw.gold], ['ore', rw.ore], ['expCrystals', rw.expCrystals], ['crystals', rw.crystals], ['fateStones', rw.fateStones], ['bossCore', rw.bossCore]];
  return K.h('div.q-reward', {},
    K.h('div.q-loot', {}, ...res.filter(([, n]) => n).map(([k, n]) => K.amt(k, n, 18)),
      ...rw.stones.map(f => stoneTag(stoneImg(f), stoneName(f))),
      rw.rarityStones ? (() => { const r = rarityStoneOfRank(rank); return stoneTag(rarityStoneImg(rarityStoneArt(r)), rarityStoneName(r), rw.rarityStones, RSTONE_COL[r]); })() : null),
    compact ? (rw.items.length ? K.h('div.dim', {}, `+ อุปกรณ์ ${rw.items.length} ชิ้น: ${rw.items.map(i => i.name).join(', ')}`) : null)
      : K.h('div.q-items', {}, ...rw.items.map(it => host.itemCard(it))));
}

function specView(spec: QuestSpec, w: PublicWrit): HTMLElement {
  const conds = condLines(spec.cond);
  return K.h('div.q-spec', {},
    K.h('div.q-rule', {}, K.h('b', {}, MISSIONS[spec.type].name), ' — ', MISSIONS[spec.type].rule),
    K.h('div.q-foes', {}, K.h('span.dim', {}, 'ศัตรู: '), foeLines(spec).join(', '),
      spec.waves.length > 1 ? K.h('span.dim', {}, ` • ${spec.waves.length} ระลอก`) : null,
      spec.holdSec ? K.h('span.dim', {}, ` • ยืนหยัด ${spec.holdSec} วิ`) : null,
      spec.ritual ? K.h('span.dim', {}, ` • พิธีเสร็จใน ${spec.ritual.sec} วิ`) : null),
    spec.ward ? K.h('div.q-ward', {}, '⛨ ', K.h('b', {}, spec.ward.name), spec.ward.fights ? ' สู้ร่วมทีม' : ' ไม่สู้', ` • ใช้ตำแหน่ง ${spec.ward.slot + 1} • ศัตรูเล็งเขาก่อน`) : null,
    spec.mods.length ? K.h('div.q-mods', {}, ...spec.mods.map(m => K.h('span.q-mod', { title: MODS[m].desc }, K.h('i', {}, MODS[m].icon), K.h('b', {}, MODS[m].name), K.h('span', {}, MODS[m].desc)))) : null,
    conds.length ? K.h('div.q-conds', {}, ...conds.map(c => K.h('span.q-cond', {}, '⚑ ', c))) : null,
    K.h('div.dim.q-meta', {}, `ระดับพลังศัตรู ≈ ชั้น ${spec.tier} • ลงสนามได้ ${maxTeam(spec)} คน • โอกาส ${w.attemptsLeft} ครั้ง • แต้มนักรับจ้าง +${w.points}`));
}

/** a writ card. `board`: still on the city board; otherwise held in the file */
function writCard(host: QuestHost, w: Writ, board: boolean, now: number): HTMLElement {
  const p = host.p;
  const m = MISSIONS[w.type];
  const left = w.expiresAt - now;
  const empire = w.tier === 'empire';
  const found = w.source.startsWith('drop:');
  const status = w.status === 'done' ? K.h('span.tag.ok', {}, '✓ สำเร็จ — รอเปิดผนึก') : w.status === 'claimed' ? K.h('span.tag', {}, 'รับรางวัลแล้ว')
    : w.status === 'failed' ? K.h('span.tag.bad', {}, 'ล้มเหลว') : w.status === 'expired' ? K.h('span.tag.bad', {}, 'หมดเวลา') : null;
  const why = board ? acceptBlock(p, w.id, now) : undefined;
  const actions = board
    ? [K.h('button.primary', { disabled: !!why, title: why ?? '', onclick: () => host.exec('questAccept', { id: w.id }, () => acceptWrit(p, w.id, questNow())) }, w.status === 'accepted' ? 'รับแล้ว' : 'รับภารกิจ'), why && w.status === 'open' ? K.h('span.why', {}, why) : null]
    : w.status === 'accepted' ? [
      K.h('button.primary', { onclick: () => showParty(host, w.id) }, '⚔ ลงมือ'),
      K.h('button', { onclick: () => host.openModal(() => K.h('div', {}, K.h('h2', {}, 'สละใบภารกิจ?'), K.h('div.dim', {}, 'นับเป็นภารกิจล้มเหลว (อัตราสำเร็จลดลง) และไม่ได้รางวัล'),
        K.h('div.row', { style: 'margin-top:10px' }, K.h('button', { onclick: () => { host.closeModal(); host.exec('questAbandon', { id: w.id }, () => abandonWrit(p, w.id)); } }, 'สละ'), K.h('button.primary', { onclick: () => host.closeModal() }, 'เก็บไว้')))) }, 'สละ'),
    ] : w.status === 'done' ? [K.h('button.primary.q-claim', { onclick: () => openSeal(host, w) }, '✉ เปิดผนึก รับรางวัล')] : [];
  return K.h(`div.q-writ.q-${w.tier}${found ? '.q-found' : ''}${w.status !== 'open' && w.status !== 'accepted' ? '.q-closed' : ''}`, {},
    empire ? K.h('div.q-seal', { title: 'ตราจักรวรรดิ' }, '✠') : null,
    K.h('div.q-head', {},
      rankBadge(w.rank),
      K.h('img.q-ticon', { src: `${ART}${m.art}.webp`, alt: '' }),
      K.h('div.q-title', {},
        K.h('div', {}, K.h('b', {}, w.title)),
        K.h('div.dim', {}, `${m.icon} ${m.name} • ใบภารกิจ${TIER_TH[w.tier]}${found ? ' • พบในหอคอย' : ''}`)),
      K.h('div.q-left' + (left < 2 * 36e5 ? '.soon' : ''), {}, status ?? (left > 0 ? `⌛ ${fmtLeft(left)}` : 'หมดเวลา'))),
    K.h('div.q-lore', {}, w.lore),
    specView(w.spec, w),
    K.h('details.q-sealed' + (empire ? '.imp' : ''), { open: board || w.status === 'done' ? true : undefined },
      K.h('summary', {}, '✉ รางวัลในใบภารกิจ (เห็นเฉพาะเจ้าของใบ)'),
      rewardView(host, w.reward, w.rank, !board && w.status !== 'done')),
    K.h('div.q-act', {}, ...actions));
}

/** the owner opens a finished writ: the sealed card with everything inside, then it is paid */
function openSeal(host: QuestHost, w: Writ) {
  const p = host.p;
  host.openModal(() => K.h('div.q-open', {},
    K.h('div.q-seal.big', {}, w.tier === 'empire' ? '✠' : '✉'),
    K.h('h2', {}, `ใบภารกิจ${TIER_TH[w.tier]} ${w.rank}`),
    K.h('div.gold', {}, w.title),
    rewardView(host, w.reward, w.rank),
    K.h('div.row', { style: 'margin-top:10px' }, K.h('button.primary.big', { onclick: () => { host.closeModal(); host.exec('questClaim', { id: w.id }, () => claimWrit(p, w.id)); } }, 'เก็บรางวัลทั้งหมด'))));
}

// ------------------------------------------------------------------ party
function showParty(host: QuestHost, writId: string) {
  const p = host.p;
  const q = questSave(p);
  const w = q.held.find(x => x.id === writId);
  if (!w) return;
  const spec = w.spec;
  // the sheet starts from the tower formation, then a fit team if the formation cannot go
  const team = () => q.team.map((u, i) => (i === spec.ward?.slot ? null : u)).map(u => (u && knight(p, u) ? u : null));
  q.team = team();
  if (!q.team.some(Boolean)) q.team = p.formation.map((u, i) => (i === spec.ward?.slot ? null : u));
  if (questBlock(p, p, w.id, q.team, questNow())) autoQuestTeam(p, w);
  const pick = (slot: number) => {
    const fit = (k: KnightRec) => teamBlock({ ...spec, cond: { ...spec.cond, maxKnights: undefined } }, [{ classId: k.classId, rarity: k.rarity, level: k.level }]);
    const list = p.roster.slice().sort((a, b) => +!!fit(a) - +!!fit(b) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { q.team[slot] = null; showParty(host, writId); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, () => {
          const bad = !canFight(k) ? 'บาดเจ็บสาหัส ต้องรักษาก่อน' : fit(k);
          if (bad) return host.toast(bad, true);
          const prev = q.team.indexOf(k.uuid);
          if (prev >= 0) q.team[prev] = q.team[slot];
          q.team[slot] = k.uuid;
          showParty(host, writId);
        }, fit(k) ? K.h('div.red', {}, fit(k)!) : null)))));
  };
  const slot = (i: number) => {
    if (spec.ward?.slot === i) return K.h('div.card.q-wardslot', {}, K.h('div', {}, '⛨ ', K.h('b', {}, spec.ward.name)), K.h('div.dim', {}, spec.ward.fights ? 'ผู้ร่วมทาง (สู้ด้วย)' : 'ไม่สู้ — ต้องปกป้อง'));
    const k = q.team[i] ? knight(p, q.team[i]!) : undefined;
    if (!k) return K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
    return host.knightCard(k, () => pick(i), !canFight(k) ? K.h('div.red', {}, 'ลงสนามไม่ได้') : null);
  };
  const why = questBlock(p, p, w.id, q.team, questNow());
  host.openModal(() => K.h('div.q-party', {},
    K.h('h2', {}, rankBadge(w.rank), ' ', w.title),
    specView(spec, w),
    K.h('div.form', {},
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
    K.h('div.dim', {}, `อัศวินที่ล้มในภารกิจไม่ตาย — กลับมาในสภาพบาดเจ็บ (รักษาที่ค่ายได้) • ชนะ: ทีมได้ EXP ${questExp(w)} • แพ้: เสียโอกาส 1 ครั้ง (เหลือ ${w.attemptsLeft})`),
    K.h('div.row', { style: 'margin-top:10px;flex-wrap:wrap;gap:6px' },
      K.h('button', { onclick: () => { autoQuestTeam(p, w); showParty(host, writId); } }, 'จัดทีมอัตโนมัติ'),
      K.h('button.primary.big', { disabled: !!why, title: why ?? '', onclick: () => {
        host.exec('questStart', { writId: w.id, sheet: [...questSave(p).team] }, () => startQuest(p, p, w.id, questNow()), r => {
          if (!r.ok) return host.act(r);
          host.launchQuest();
        });
      } }, '⚔ เริ่มภารกิจ'),
      why ? K.h('span.why', {}, why) : null)));
}

// ------------------------------------------------------------------ the tab
export function viewQuests(host: QuestHost): HTMLElement {
  const p = host.p;
  const now = questNow();
  refreshQuests(p, now);
  const q = questSave(p);
  const v = taskViews(p);
  const nTask = [...v.daily, ...v.weekly].filter(t => t.done && !t.claimed).length + (q.weekly ? CHESTS.filter((c, i) => q.weekly!.pts >= c.pts && !q.weekly!.chest.includes(i)).length : 0);
  const nFile = q.held.filter(w => w.status === 'done').length;
  const tab = (id: Mode, label: string, dot = 0) => K.h('button' + (ui.mode === id ? '.on' : ''), { onclick: () => { ui.mode = id; host.render(); } }, label, dot ? K.h('span.q-dot', {}, dot) : null);
  const mr = mercRank(q.merc.points);
  return K.h('div.page.quests', {},
    K.banner('ภารกิจ'),
    K.h('div.q-top', {},
      K.h('div.sub-tabs', {},
        tab('personal', 'ส่วนตัว', nTask), tab('city', 'กระดานเมือง'), tab('file', `แฟ้มภารกิจ ${liveWrits(q).length}/${HELD_CAP}`, nFile), tab('merc', 'นักรับจ้าง')),
      K.h('span.q-me', { title: 'ยศนักรับจ้างของคุณ' }, K.h('i', { style: `color:${mr.rank.col}` }, mr.rank.glyph), mr.rank.name)),
    ui.mode === 'personal' ? personalView(host, v, now) : ui.mode === 'city' ? cityView(host, now) : ui.mode === 'file' ? fileView(host, now) : mercView(host));
}

function taskRow(host: QuestHost, t: TaskView): HTMLElement {
  const g = t.def.reward(Math.max(4, host.p.stats.highestFloor));
  return K.h('div.q-task' + (t.claimed ? '.got' : t.done ? '.ready' : ''), {},
    K.h('div.q-tname', {}, t.def.name),
    K.h('div.q-bar', {}, K.h('i', { style: `width:${Math.round((t.have / t.def.n) * 100)}%` }), K.h('span', {}, `${t.have}/${t.def.n}`)),
    K.h('div.q-loot', {}, ...(Object.entries(g) as [ResKey, number][]).filter(([, n]) => n).map(([k, n]) => K.amt(k, n, 16))),
    t.claimed ? K.h('span.tag.ok', {}, '✓ รับแล้ว') : K.h('button' + (t.done ? '.primary' : ''), { disabled: !t.done, onclick: () => host.exec('questTask', { id: t.def.id }, () => claimTask(host.p, t.def.id)) }, 'รับ'));
}

function personalView(host: QuestHost, v: { daily: TaskView[]; weekly: TaskView[] }, now: number): HTMLElement {
  const q = questSave(host.p);
  const pts = q.weekly?.pts ?? 0;
  const top = CHESTS[CHESTS.length - 1].pts;
  return K.h('div', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'ภารกิจประจำวัน'), K.h('div.dim.q-sub', {}, `รีเซ็ตใน ${fmtLeft(dayEnd(now) - now)} (06:00)`),
      ...v.daily.map(t => taskRow(host, t))),
    K.h('div.panel', {},
      K.h('h3', {}, 'ภารกิจประจำสัปดาห์'), K.h('div.dim.q-sub', {}, 'รีเซ็ตทุกวันจันทร์ 06:00'),
      ...v.weekly.map(t => taskRow(host, t))),
    K.h('div.panel', {},
      K.h('h3', {}, 'หีบประจำสัปดาห์'), K.h('div.dim.q-sub', {}, `แต้ม ${pts} • รายวัน +1 รายสัปดาห์ +3`),
      K.h('div.q-chestbar', {}, K.h('i', { style: `width:${Math.min(100, Math.round((pts / top) * 100))}%` }),
        ...CHESTS.map((c, i) => {
          const got = !!q.weekly?.chest.includes(i), ready = !got && pts >= c.pts;
          return K.h('button.q-chest' + (got ? '.got' : ready ? '.ready' : ''), {
            style: `left:${(c.pts / top) * 100}%`, title: c.name,
            onclick: () => host.exec('questChest', { i }, () => claimChest(host.p, i)), disabled: !ready,
          }, K.h('b', {}, got ? '✓' : '▣'), K.h('span', {}, `${c.pts}`));
        })),
      K.h('div.q-chestinfo', {}, ...CHESTS.map(c => K.h('div', {}, K.h('b', {}, `${c.name} (${c.pts})`), ': ',
        ...(Object.entries(c.reward(Math.max(4, host.p.stats.highestFloor))) as [ResKey, number][]).map(([k, n]) => K.amt(k, n, 16)),
        c.item !== undefined ? K.h('span.dim', {}, ' + อุปกรณ์มหากาพย์ 1') : null)))));
}

function cityView(host: QuestHost, now: number): HTMLElement {
  const p = host.p;
  const q = questSave(p);
  const used = q.accepts.n;
  return K.h('div', {},
    K.h('div.panel.q-boardhead', {},
      K.h('h3', {}, 'กระดานประกาศของเมือง'),
      K.h('div.dim', {}, `เปลี่ยนใบประกาศวันละ 2 รอบ (06:00 และ 18:00 เวลาไทย) • รอบนี้เหลือ ${fmtLeft(slotEnd(now) - now)} • รับได้วันละ ${CITY_ACCEPTS} ใบ (วันนี้รับแล้ว ${used}/${CITY_ACCEPTS}) • ใบที่รับแล้วอยู่ในแฟ้ม ทำได้ถึงสิ้นรอบถัดไป`)),
    K.h('div.q-list', {}, ...(q.board?.writs ?? []).map(w => writCard(host, w, true, now))));
}

function fileView(host: QuestHost, now: number): HTMLElement {
  const q = questSave(host.p);
  // live writs first, oldest-expiring first; finished ones after
  const live = liveWrits(q).sort((a, b) => +(b.status === 'done') - +(a.status === 'done') || a.expiresAt - b.expiresAt);
  const old = q.held.filter(w => !live.includes(w)).sort((a, b) => b.expiresAt - a.expiresAt);
  return K.h('div', {},
    K.h('div.panel', {},
      K.h('h3', {}, `แฟ้มภารกิจ ${live.length}/${HELD_CAP}`),
      K.h('div.dim', {}, 'ใบภารกิจเมืองที่รับไว้ • ใบภารกิจจักรวรรดิ (จากบอสใหญ่ เหตุการณ์หายาก) • ใบภารกิจที่พบในหอคอย — ระดับของใบที่พบไม่ขึ้นกับความเก่งของคุณ ใบ S/SS อาจเกินกำลังตอนนี้ เก็บไว้ได้ 7 วัน (เมื่อเปิดกระดานรับจ้างจะจ้างผู้เล่นอื่นทำแทนได้) • แฟ้มเต็มแล้วใบใหม่ที่พบจะหายไป')),
    live.length ? K.h('div.q-list', {}, ...live.map(w => writCard(host, w, false, now))) : K.h('div.panel.dim', {}, 'แฟ้มว่าง — รับภารกิจจากกระดานเมือง หรือออกหาใบภารกิจในหอคอย'),
    old.length ? K.h('div.panel', {}, K.h('h3', {}, 'ล่าสุด'), ...old.map(w => K.h('div.q-oldrow', {}, rankBadge(w.rank), ' ', w.title, ' ', K.h('span.dim', {}, w.status === 'claimed' ? 'สำเร็จ' : w.status === 'failed' ? 'ล้มเหลว' : 'หมดเวลา')))) : null);
}

function mercView(host: QuestHost): HTMLElement {
  const q = questSave(host.p);
  const m = q.merc;
  const mr = mercRank(m.points);
  return K.h('div', {},
    K.h('div.panel.q-merc', {},
      K.h('div.q-insig', { style: `--mc:${mr.rank.col}` }, K.h('b', {}, mr.rank.glyph), K.h('span', {}, `ยศ ${mr.rank.n + 1}`)),
      K.h('div', {},
        K.h('h3', {}, mr.rank.name, ' ', K.h('span.dim', {}, `“${mr.rank.title}”`)),
        K.h('div.q-bar.wide', {}, K.h('i', { style: `width:${mr.next ? Math.round((mr.into / mr.need) * 100) : 100}%` }), K.h('span', {}, mr.next ? `${m.points} / ${mr.next.pts} แต้ม → ${mr.next.name}` : `${m.points} แต้ม • ยศสูงสุด`)),
        K.h('div.dim', {}, `สำเร็จ ${m.ok} • ล้มเหลว ${m.fail} • อัตราสำเร็จ ${Math.round(successRate(m) * 100)}%`),
        K.h('div.q-byrank', {}, ...(['D', 'C', 'B', 'A', 'S', 'SS'] as const).map(r => K.h('span', {}, rankBadge(r, '.sm'), ` ${m.byRank[r] ?? 0}`))))),
    K.h('div.panel', {},
      K.h('h3', {}, 'บันไดยศนักรับจ้าง'),
      K.h('div.dim', {}, 'แต้มได้จากภารกิจเมือง/จักรวรรดิที่สำเร็จ ยิ่งระดับสูงยิ่งได้มาก (D 1 • C 2 • B 4 • A 7 • S 11 • จักรวรรดิ A 15 / S 24 / SS 38)'),
      K.h('div.q-ladder', {}, ...MERC_RANKS.map(r => K.h('div.q-rung' + (r.n === mr.rank.n ? '.on' : r.n < mr.rank.n ? '.past' : ''), { style: `--mc:${r.col}` },
        K.h('b', {}, r.glyph), K.h('div', {}, K.h('div', {}, r.name), K.h('div.dim', {}, `${r.pts} แต้ม`)))))),
    K.h('div.panel.q-hire', {},
      K.h('div.q-lock', {}, '🔒'),
      K.h('h3', {}, 'กระดานรับจ้าง — เปิดเมื่อเซิร์ฟเวอร์ออนไลน์'),
      K.h('div', {}, '• เจ้าของใบภารกิจตั้งค่าจ้างเป็น Soul Crystal ระบบถือค่าจ้างไว้ให้ จ่ายเมื่องานสำเร็จ คืนเมื่อไม่สำเร็จ'),
      K.h('div', {}, '• นักรับจ้างเห็นเฉพาะประเภท ระดับ ศัตรู และเงื่อนไข — รางวัลในใบภารกิจเป็นของเจ้าของเท่านั้น'),
      K.h('div', {}, '• เซิร์ฟเวอร์จำลองการต่อสู้ซ้ำเพื่อยืนยันผล ยศนักรับจ้างของคุณจะแสดงให้ผู้ว่าจ้างเห็น')));
}

// ------------------------------------------------------------------ report
export function showQuestReport(host: QuestHost, rep: QuestReport) {
  const h = K.h;
  host.openModal(() => h('div.q-report', {},
    h('h2', { style: `color:${rep.won ? 'var(--gold)' : 'var(--red)'}` }, rep.won ? 'ภารกิจสำเร็จ!' : 'ภารกิจล้มเหลว'),
    h('div', {}, rankBadge(rep.writ.rank), ' ', h('b', {}, rep.writ.title)),
    h('div.dim', {}, `${rep.why} • ${rep.time} วินาที`),
    rep.won ? h('div.gold', { style: 'margin:6px 0' }, `แต้มนักรับจ้าง +${rep.points}${rep.rankUp ? ` • เลื่อนยศเป็น "${rep.rankUp}"!` : ''}`)
      : h('div.dim', { style: 'margin:6px 0' }, rep.attemptsLeft > 0 ? `เหลือโอกาสอีก ${rep.attemptsLeft} ครั้ง — จัดทีมใหม่แล้วลองอีกครั้ง` : 'หมดโอกาสแล้ว ใบภารกิจนี้ล้มเหลว'),
    rep.rows.some(r => r.injured) ? h('div.red', {}, `บาดเจ็บ: ${rep.rows.filter(r => r.injured).map(r => r.name).join(', ')} (ไม่มีใครตายในภารกิจ — รักษาได้ที่ค่ายอัศวิน)`) : null,
    h('table.odds.tr-tab', {},
      h('tr', {}, h('td', {}, h('b.gold', {}, 'ทีม')), h('td', {}, 'ดาเมจ'), h('td', {}, 'ฮีล'), h('td', {}, 'ล้ม'), h('td', {}, 'EXP')),
      ...rep.rows.map(r => h('tr', {},
        h('td', {}, `${r.standing ? '' : '✖ '}${r.name}`, ' ', h('span.dim', {}, CLASSES[r.classId]?.nameTh ?? '')),
        h('td', {}, r.dmg), h('td', {}, r.heal), h('td', {}, r.kills),
        h('td', {}, r.exp ? h('span.green', {}, `+${r.exp}${r.levelUp ? ` ▲Lv.${r.levelUp}` : ''}`) : '—')))),
    h('div.row', { style: 'margin-top:12px;gap:6px' },
      rep.claimable ? h('button.primary.big', { onclick: () => { host.closeModal(); const w = questSave(host.p).held.find(x => x.id === rep.writ.id); if (w) openSeal(host, w); } }, '✉ เปิดผนึก รับรางวัล') : null,
      h('button' + (rep.claimable ? '' : '.primary.big'), { onclick: () => { host.closeModal(); host.render(); } }, 'กลับหน้าภารกิจ'))), false);
}

/** tab badge: claimable things */
export const questDot = (p: Profile) => claimableCount(p, questNow());
export { hasReward, rankIx };
