/**
 * ภารกิจ tab (game/quests.ts): personal dailies / weeklies with the chest track, the city board, the writ
 * file (accepted city writs, empire writs, writs found in the tower), the mercenary rank and the locked hire
 * board. app.ts hands over its DOM helpers once (initQuestUi) and passes itself as the host.
 */
import './quests.css';
import { CLASSES } from '../core/data';
import type { Item } from '../core/items';
import { FORM_TH, formOf, MISSIONS, MODS, maxTeam, teamBlock, type QuestSpec } from '../core/questBattle';
import { canFight, knight, type KnightRec, type Profile, type Resources, type Result } from '../game/profile';
import {
  abandonWrit, acceptBlock, acceptWrit, autoQuestTeam, CHESTS, CITY_ACCEPTS, claimChest, claimTask, claimWrit, condLines, foeLines, HELD_CAP,
  liveWrits, MERC_RANKS, mercRank, questBlock, questSave, refreshQuests, slotEnd, startQuest, successRate, taskViews, TIER_TH, TIER_SEAL, dayEnd,
  questExp, newQuestSave, rarityStoneOfRank, ESCORT_BONUS, ESCORT_GRADE_TH, type QuestReport, type TaskView, type Writ, type WritReward, type PublicWrit, hasReward, claimableCount, rankIx, questNow,
} from '../game/quests';
import { stoneName } from '../game/stones';
import { rarityStoneArt, rarityStoneName, RSTONE_COL } from '../game/rarityStones';
import { rarityStoneImg, stoneImg } from './forgeArt';
import { questPower } from './powerUi';
import { econOnline, fetchHire, type JobView, type MercCard } from '../net/market';
import { guardNote } from './marketUi';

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
  /** online play (the hire board needs the server) */
  readonly online: boolean;
  /** a command through the server, with its answer (hubKit.ts HubHost.call) */
  call<T>(cmd: string, args: Record<string, unknown>, local: () => T): Promise<T | undefined>;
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

/** a painted picture from /ui-art (art/quest_src, packed by art/item_pack.py) */
const pic = (name: string, cls = '', alt = '') => K.h(`img${cls}`, { src: `${ART}${name}.webp`, alt, draggable: false });
/** rank badge: the painted empty frame (rank_<r>) with the letter set on it in the rank's own face and colour (quests.css) */
const rankBadge = (rank: string, cls = '') => K.h(`span.q-rank.q-r${rank}${cls}`, { title: `ระดับ ${rank}` }, K.h('b', {}, rank));
/** the battle form of a writ: แบบแถว (the lane) / แบบลาน (the iso field) */
const formTag = (spec: QuestSpec) => { const f = formOf(spec); return K.h(`span.q-form.q-form-${f}`, { title: f === 'field' ? 'สู้บนลานกว้าง มองจากมุมสูง ศัตรูบุกจากรอบทิศ' : 'สู้บนแนวรบแบบแถว' }, FORM_TH[f]); };
/** a tier's wax seal (personal / city / empire) */
const seal = (tier: keyof typeof TIER_SEAL, cls = '') => pic(TIER_SEAL[tier], '.q-sealimg' + cls, `ตรา${TIER_TH[tier]}`);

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
    rw.bonus ? K.h('div.q-bonus', {}, `★ โบนัส${ESCORT_GRADE_TH[rw.bonus.grade]}: `, K.amt('gold', rw.bonus.gold, 16), ' ', K.amt('ore', rw.bonus.ore, 16)) : null,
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
    spec.field ? K.h('div.q-ward', {}, '⛨ ', K.h('b', {}, spec.field.name),
      spec.field.mode === 'convoy' ? ' เคลื่อนช้า ๆ ตามถนนไปยังประตูปลายทาง • ศัตรูซุ่มโจมตีจากข้างทาง' : ' จอดกลางลาน • ต้านศัตรูให้หมดทุกระลอก') : null,
    spec.field ? K.h('div.dim.q-gradeinfo', {}, `โบนัสคุ้มกัน: ${spec.field.name}เหลือ ≥80% ทอง +${ESCORT_BONUS.clean.gold * 100}% แร่ +${ESCORT_BONUS.clean.ore} • ≥50% ทอง +${ESCORT_BONUS.fair.gold * 100}% แร่ +${ESCORT_BONUS.fair.ore}`) : null,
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
  // done but not yet opened: the most actionable card (glow + call to action at the top), never greyed like a closed one
  const ready = !board && w.status === 'done';
  const closed = w.status === 'claimed' || w.status === 'failed' || w.status === 'expired';
  const status = w.status === 'claimed' ? K.h('span.tag', {}, 'รับรางวัลแล้ว')
    : w.status === 'failed' ? K.h('span.tag.bad', {}, 'ล้มเหลว') : w.status === 'expired' ? K.h('span.tag.bad', {}, 'หมดเวลา') : null;
  const why = board ? acceptBlock(p, w.id, now) : undefined;
  const actions = board
    ? [K.h('button.primary', { disabled: !!why, title: why ?? '', onclick: () => host.exec('questAccept', { id: w.id }, () => acceptWrit(p, w.id, questNow())) }, w.status === 'accepted' ? 'รับแล้ว' : 'รับภารกิจ'), why && w.status === 'open' ? K.h('span.why', {}, why) : null]
    : w.status === 'accepted' ? [
      K.h('button.primary', { onclick: () => showParty(host, w.id) }, '⚔ ลงมือ'),
      host.online && econOnline() ? K.h('button', { title: 'ให้ผู้เล่นอื่นทำแทน จ่ายเป็น Gold เมื่อสำเร็จ', onclick: () => hireOffer(host, w) }, '🤝 จ้างนักรับจ้าง') : null,
      K.h('button', { onclick: () => host.openModal(() => K.h('div', {}, K.h('h2', {}, 'สละใบภารกิจ?'), K.h('div.dim', {}, 'นับเป็นภารกิจล้มเหลว (อัตราสำเร็จลดลง) และไม่ได้รางวัล'),
        K.h('div.row', { style: 'margin-top:10px' }, K.h('button', { onclick: () => { host.closeModal(); host.exec('questAbandon', { id: w.id }, () => abandonWrit(p, w.id)); } }, 'สละ'), K.h('button.primary', { onclick: () => host.closeModal() }, 'เก็บไว้')))) }, 'สละ'),
    ] : [];
  return K.h(`div.q-writ.q-${w.tier}${found ? '.q-found' : ''}${ready ? '.q-ready' : ''}${closed ? '.q-closed' : ''}`, {},
    seal(w.tier, '.q-seal'),
    found ? K.h('span.q-foundtag', {}, pic('writ_found'), 'พบในหอคอย') : null,
    K.h('div.q-head', {},
      rankBadge(w.rank),
      pic(m.art, '.q-ticon', m.name),
      K.h('div.q-title', {},
        K.h('div', {}, K.h('b', {}, w.title)),
        K.h('div.dim', {}, formTag(w.spec), ` ${m.name} • ใบภารกิจ${TIER_TH[w.tier]}`)),
      ready || status ? null : K.h('div.q-left' + (left < 2 * 36e5 ? '.soon' : ''), {}, left > 0 ? `⌛ ${fmtLeft(left)}` : 'หมดเวลา')),
    // the outcome sits on its own full-width row (a tag beside the title wrapped into a narrow column on a phone)
    ready ? K.h('div.q-readybar', {},
      K.h('span.q-done', {}, '✓ สำเร็จ — รอเปิดผนึก'),
      K.h('button.primary.q-claim', { onclick: () => openSeal(host, w) }, pic(w.tier === 'empire' ? 'writ_empire' : 'writ_city'), 'เปิดผนึก รับรางวัล')) : null,
    status ? K.h('div.q-status', {}, status) : null,
    K.h('div.q-lore', {}, w.lore),
    specView(w.spec, w),
    K.h('details.q-sealed' + (empire ? '.imp' : ''), { open: board ? true : undefined },
      K.h('summary', {}, '✉ รางวัลในใบภารกิจ (เห็นเฉพาะเจ้าของใบ)'),
      rewardView(host, w.reward, w.rank, !board)),
    actions.length ? K.h('div.q-act', {}, ...actions) : null);
}

/** the owner opens a finished writ: the sealed card with everything inside, then it is paid */
function openSeal(host: QuestHost, w: Writ) {
  const p = host.p;
  const art = w.tier === 'empire' ? 'writ_empire' : 'writ_city';
  // sealed -> tap -> open (quests.css plays a short unroll unless the player prefers reduced motion). The state lives
  // here so a modal refresh keeps the writ open without replaying the reveal.
  let opened = false;
  host.openModal(() => {
    const box = K.h(`div.q-open.q-o${w.tier}${opened ? '.opened' : ''}`, {},
      K.h('div.q-writpic', {},
        K.h('button.q-sealbtn', { ariaLabel: 'เปิดผนึก', title: 'เปิดผนึก', disabled: opened, onclick: () => { opened = true; box.classList.add('opened', 'q-reveal'); } },
          pic(art, '.q-wsealed'), K.h('span.q-taphint', {}, 'แตะเพื่อเปิดผนึก')),
        pic(`${art}_open`, '.q-wopen')),
      K.h('h2', {}, rankBadge(w.rank, '.sm'), ` ใบภารกิจ${TIER_TH[w.tier]} ${w.rank}`),
      K.h('div.gold', {}, w.title),
      K.h('div.q-inside', {},
        rewardView(host, w.reward, w.rank),
        K.h('div.row', { style: 'margin-top:10px' }, K.h('button.primary.big', { onclick: () => { host.closeModal(); host.exec('questClaim', { id: w.id }, () => claimWrit(p, w.id)); } }, 'เก็บรางวัลทั้งหมด'))));
    return box;
  });
}

// ------------------------------------------------------------------ party
function showParty(host: QuestHost, writId: string, hire?: { job: number; pub: PublicWrit }) {
  const p = host.p;
  const q = questSave(p);
  // a hire job: the writ is the owner's public copy (no reward); questBlock / the power bar read it from a stand-in owner
  const stand = hire ? ({ ...p, quests: { ...newQuestSave(), held: [hire.pub] } } as Profile) : p;
  const w = (hire ? hire.pub : q.held.find(x => x.id === writId)) as Writ | undefined;
  if (!w) return;
  const spec = w.spec;
  // the sheet starts from the tower formation, then a fit team if the formation cannot go
  const team = () => q.team.map((u, i) => (i === spec.ward?.slot ? null : u)).map(u => (u && knight(p, u) ? u : null));
  q.team = team();
  if (!q.team.some(Boolean)) q.team = p.formation.map((u, i) => (i === spec.ward?.slot ? null : u));
  if (questBlock(stand, p, w.id, q.team, questNow())) autoQuestTeam(p, w);
  const pick = (slot: number) => {
    const fit = (k: KnightRec) => teamBlock({ ...spec, cond: { ...spec.cond, maxKnights: undefined } }, [{ classId: k.classId, rarity: k.rarity, level: k.level }]);
    const list = p.roster.slice().sort((a, b) => +!!fit(a) - +!!fit(b) || b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { q.team[slot] = null; showParty(host, writId, hire); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, () => {
          const bad = !canFight(k) ? 'บาดเจ็บสาหัส ต้องรักษาก่อน' : fit(k);
          if (bad) return host.toast(bad, true);
          const prev = q.team.indexOf(k.uuid);
          if (prev >= 0) q.team[prev] = q.team[slot];
          q.team[slot] = k.uuid;
          showParty(host, writId, hire);
        }, fit(k) ? K.h('div.red', {}, fit(k)!) : null)))));
  };
  const slot = (i: number) => {
    if (spec.ward?.slot === i) return K.h('div.card.q-wardslot', {}, K.h('div', {}, '⛨ ', K.h('b', {}, spec.ward.name)), K.h('div.dim', {}, spec.ward.fights ? 'ผู้ร่วมทาง (สู้ด้วย)' : 'ไม่สู้ — ต้องปกป้อง'));
    const k = q.team[i] ? knight(p, q.team[i]!) : undefined;
    if (!k) return K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
    return host.knightCard(k, () => pick(i), !canFight(k) ? K.h('div.red', {}, 'ลงสนามไม่ได้') : null);
  };
  const why = questBlock(stand, p, w.id, q.team, questNow());
  host.openModal(() => K.h('div.q-party', {},
    K.h('h2.q-partyh', {}, rankBadge(w.rank), pic(MISSIONS[w.type].art, '.q-ticon'), w.title, ' ', formTag(spec)),
    specView(spec, w),
    K.h('div.form', {},
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
    questPower({ p: stand }, w.id, q.team), // แถบพลัง: information only (quests injure, never kill)
    K.h('div.dim', {}, hire ? `งานรับจ้าง: ชนะ (ผลตรวจจากเซิร์ฟเวอร์) ได้ค่าจ้าง + มัดจำคืน • แพ้: ไม่ได้ค่าจ้าง มัดจำคืน • อัศวินที่ล้มบาดเจ็บ ไม่ตาย • ชนะ: ทีมได้ EXP ${questExp(w)}`
      : `อัศวินที่ล้มในภารกิจไม่ตาย — กลับมาในสภาพบาดเจ็บ (รักษาที่ค่ายได้) • ชนะ: ทีมได้ EXP ${questExp(w)} • แพ้: เสียโอกาส 1 ครั้ง (เหลือ ${w.attemptsLeft})`),
    K.h('div.row', { style: 'margin-top:10px;flex-wrap:wrap;gap:6px' },
      K.h('button', { onclick: () => { autoQuestTeam(p, w); showParty(host, writId, hire); } }, 'จัดทีมอัตโนมัติ'),
      hire ? K.h('button.primary.big', { disabled: !!why, title: why ?? '', onclick: () => {
        void host.call<Result>('hireStart', { id: hire.job, sheet: [...questSave(p).team] }, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' })).then(r => {
          if (!r?.ok) return host.act(r ?? 'เริ่มไม่ได้');
          host.launchQuest();
        });
      } }, '⚔ เริ่มงานรับจ้าง') : K.h('button.primary.big', { disabled: !!why, title: why ?? '', onclick: () => {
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
  const mr = mercRank(q.merc.points);
  const tab = (id: Mode, icon: string, label: string, dot = 0) => K.h('button.q-tab' + (ui.mode === id ? '.on' : ''), { onclick: () => { ui.mode = id; host.render(); } },
    pic(icon, '.q-tabic'), K.h('span', {}, label), dot ? K.h('span.q-dot', {}, dot) : null);
  return K.h('div.page.quests', {},
    K.banner('ภารกิจ'),
    K.h('div.q-top', {},
      K.h('div.sub-tabs', {},
        tab('personal', TIER_SEAL.personal, 'ส่วนตัว', nTask), tab('city', TIER_SEAL.city, 'กระดานเมือง'),
        tab('file', 'writ_city', `แฟ้มภารกิจ ${liveWrits(q).length}/${HELD_CAP}`, nFile), tab('merc', mr.rank.art, 'นักรับจ้าง')),
      K.h('span.q-me', { title: 'ยศนักรับจ้างของคุณ', style: `--mc:${mr.rank.col}` }, pic(mr.rank.art, '', mr.rank.glyph), mr.rank.name)),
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
      K.h('h3', {}, seal('personal', '.q-h3ic'), 'ภารกิจประจำวัน'), K.h('div.dim.q-sub', {}, `รีเซ็ตใน ${fmtLeft(dayEnd(now) - now)} (06:00)`),
      ...v.daily.map(t => taskRow(host, t))),
    K.h('div.panel', {},
      K.h('h3', {}, seal('personal', '.q-h3ic'), 'ภารกิจประจำสัปดาห์'), K.h('div.dim.q-sub', {}, 'รีเซ็ตทุกวันจันทร์ 06:00'),
      ...v.weekly.map(t => taskRow(host, t))),
    K.h('div.panel', {},
      K.h('h3', {}, pic('chest_weekly', '.q-h3ic'), 'หีบประจำสัปดาห์'), K.h('div.dim.q-sub', {}, `แต้ม ${pts} • รายวัน +1 รายสัปดาห์ +3`),
      K.h('div.q-chestbar', {}, K.h('i', { style: `width:${Math.min(100, Math.round((pts / top) * 100))}%` }),
        ...CHESTS.map((c, i) => {
          const got = !!q.weekly?.chest.includes(i), ready = !got && pts >= c.pts;
          return K.h('button.q-chest' + (got ? '.got' : ready ? '.ready' : ''), {
            style: `left:${(c.pts / top) * 100}%`, title: c.name,
            onclick: () => host.exec('questChest', { i }, () => claimChest(host.p, i)), disabled: !ready,
            ariaLabel: `${c.name} (${c.pts} แต้ม)${got ? ' รับแล้ว' : ready ? ' เปิดได้' : ''}`,
          }, pic('chest_weekly'), got ? K.h('b', {}, '✓') : null, K.h('span', {}, `${c.pts}`));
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
      K.h('h3', {}, seal('city', '.q-h3ic'), 'กระดานประกาศของเมือง'),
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
    old.length ? K.h('div.panel', {}, K.h('h3', {}, 'ล่าสุด'), ...old.map(w => K.h('div.q-oldrow', {}, rankBadge(w.rank, '.sm'), ' ', w.title, ' ', K.h('span.dim', {}, w.status === 'claimed' ? 'สำเร็จ' : w.status === 'failed' ? 'ล้มเหลว' : 'หมดเวลา')))) : null);
}

function mercView(host: QuestHost): HTMLElement {
  const q = questSave(host.p);
  const m = q.merc;
  const mr = mercRank(m.points);
  return K.h('div', {},
    K.h('div.panel.q-merc', {},
      K.h('div.q-insig', { style: `--mc:${mr.rank.col}` }, pic(mr.rank.art, '', mr.rank.name), K.h('span', {}, `ยศ ${mr.rank.n + 1} / ${MERC_RANKS.length}`)),
      K.h('div', {},
        K.h('h3', {}, mr.rank.name, ' ', K.h('span.dim', {}, `“${mr.rank.title}”`)),
        K.h('div.q-bar.wide', {}, K.h('i', { style: `width:${mr.next ? Math.round((mr.into / mr.need) * 100) : 100}%` }), K.h('span', {}, mr.next ? `${m.points} / ${mr.next.pts} แต้ม → ${mr.next.name}` : `${m.points} แต้ม • ยศสูงสุด`)),
        K.h('div.dim', {}, `สำเร็จ ${m.ok} • ล้มเหลว ${m.fail} • อัตราสำเร็จ ${Math.round(successRate(m) * 100)}%`),
        K.h('div.q-byrank', {}, ...(['D', 'C', 'B', 'A', 'S', 'SS'] as const).map(r => K.h('span', {}, rankBadge(r, '.sm'), ` ${m.byRank[r] ?? 0}`))))),
    K.h('div.panel', {},
      K.h('h3', {}, 'บันไดยศนักรับจ้าง'),
      K.h('div.dim', {}, 'แต้มได้จากภารกิจเมือง/จักรวรรดิที่สำเร็จ ยิ่งระดับสูงยิ่งได้มาก (D 1 • C 2 • B 4 • A 7 • S 11 • จักรวรรดิ A 15 / S 24 / SS 38)'),
      K.h('div.q-ladder', {}, ...MERC_RANKS.map(r => K.h('div.q-rung' + (r.n === mr.rank.n ? '.on' : r.n < mr.rank.n ? '.past' : '.locked'), { style: `--mc:${r.col}` },
        K.h('span.q-rungic', {}, pic(r.art, '', r.glyph), r.n > mr.rank.n ? K.h('i', {}, '🔒') : null),
        K.h('div', {}, K.h('div', {}, r.name), K.h('div.dim', {}, `${r.pts} แต้ม`)))))),
    hirePanel(host));
}

// ------------------------------------------------------------------ กระดานรับจ้าง (server/src/hire.ts)
const hr: { data?: Awaited<ReturnType<typeof fetchHire>>['body']; err: string; at: number; busy: boolean } = { err: '', at: 0, busy: false };
const hireReady = (host: QuestHost) => host.online && econOnline();
async function loadHire(host: QuestHost) {
  const r = await fetchHire();
  hr.at = Date.now();
  if (r.ok && r.body) { hr.data = r.body; hr.err = ''; } else hr.err = r.body?.message ?? 'โหลดไม่สำเร็จ (ออฟไลน์?)';
  if (ui.mode === 'merc' && !document.querySelector('.modal')) host.render();
}
async function hireCall(host: QuestHost, cmd: string, args: Record<string, unknown>): Promise<boolean> {
  if (hr.busy) return false;
  hr.busy = true;
  const r = await host.call<Result>(cmd, args, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' }));
  hr.busy = false;
  if (r) host.act(r);
  await loadHire(host);
  return !!r?.ok;
}
const fmtG = (n: number) => n.toLocaleString('en-US');
const mercLine = (m: MercCard) => `${m.name} • สำเร็จ ${m.ok} • ล้มเหลว ${m.fail}${m.ok + m.fail ? ` • อัตราสำเร็จ ${Math.round(m.rate * 100)}%` : ''}${m.abandoned ? ` • สละงาน ${m.abandoned}` : ''}`;
const JOB_TH: Record<JobView['status'], string> = { open: 'รอนักรับจ้าง', taken: 'มีคนรับแล้ว (รอเริ่มสู้)', fighting: 'กำลังสู้', won: 'สำเร็จ — ใบภารกิจส่งเข้ากล่องจดหมาย', lost: 'ไม่สำเร็จ — ค่าจ้างคืนทางจดหมาย', cancelled: 'ยกเลิกแล้ว', expired: 'หมดเวลา' };

function jobCard(host: QuestHost, j: JobView): HTMLElement {
  const m = MISSIONS[j.writ.type];
  const left = (j.myJob && j.deadline ? j.deadline : j.expiresAt) - Date.now();
  const busy = !!hr.data?.active;
  const act = j.myJob
    ? [K.h('button.primary', { disabled: j.status !== 'taken', onclick: () => showParty(host, j.writ.id, { job: j.id, pub: j.writ }) }, '⚔ จัดทีมและเริ่ม'),
      j.status === 'taken' ? K.h('button', { onclick: () => host.openModal(() => K.h('div', {}, K.h('h2', {}, 'สละงานนี้?'), K.h('div.dim', {}, `เสียเงินมัดจำ ${fmtG(j.deposit)} Gold ให้ผู้ว่าจ้าง งานกลับขึ้นกระดาน`),
        K.h('div.row', { style: 'margin-top:10px' }, K.h('button', { onclick: () => { host.closeModal(); void hireCall(host, 'hireAbandon', { id: j.id }); } }, 'สละงาน'), K.h('button.primary', { onclick: () => host.closeModal() }, 'ทำต่อ')))) }, 'สละงาน') : null]
    : j.mine ? [j.status === 'open' ? K.h('button', { disabled: hr.busy, onclick: () => void hireCall(host, 'hireCancel', { id: j.id }) }, 'ยกเลิกประกาศ (ค่าจ้าง + ใบภารกิจคืน)') : null]
      : [K.h('button.primary', { disabled: hr.busy || busy || !hr.data?.guard?.gate.ok, title: busy ? 'รับงานได้ทีละงาน' : '', onclick: () => void hireCall(host, 'hireTake', { id: j.id }) }, `รับงาน (มัดจำ ${fmtG(j.deposit)} Gold)`)];
  return K.h(`div.q-writ.q-${j.writ.tier}.q-job`, {},
    seal(j.writ.tier as keyof typeof TIER_SEAL, '.q-seal'),
    K.h('div.q-head', {},
      rankBadge(j.rank),
      pic(m.art, '.q-ticon', m.name),
      K.h('div.q-title', {},
        K.h('div', {}, K.h('b', {}, j.title)),
        K.h('div.dim', {}, formTag(j.writ.spec), ` ${m.name} • ผู้ว่าจ้าง ${j.owner}`)),
      ['open', 'taken', 'fighting'].includes(j.status) ? K.h('div.q-left' + (left < 10 * 60_000 ? '.soon' : ''), {}, left > 0 ? `⌛ ${fmtLeft(left)}` : 'หมดเวลา') : null),
    K.h('div.q-wage', {}, 'ค่าจ้าง ', K.amt('gold', fmtG(j.wage), 18), K.h('span.dim', {}, ` → ได้รับ ${fmtG(j.net)} หลังหักค่าธรรมเนียม • มัดจำ ${fmtG(j.deposit)} • จ่ายเมื่อชนะ (ผลตรวจจากเซิร์ฟเวอร์) เท่านั้น`)),
    j.mine || j.myJob ? K.h('div.q-status', {}, K.h('span.tag', {}, JOB_TH[j.status]), j.taker ? K.h('span.dim', {}, ` นักรับจ้าง: ${mercLine(j.taker)}`) : null) : null,
    j.mine ? null : specView(j.writ.spec, j.writ),
    K.h('div.dim', {}, '✉ รางวัลในใบภารกิจเป็นของผู้ว่าจ้างเท่านั้น — นักรับจ้างไม่เห็น'),
    act.some(Boolean) ? K.h('div.q-act', {}, ...act) : null);
}

function hirePanel(host: QuestHost): HTMLElement {
  if (!hireReady(host)) return K.h('div.panel.q-hire', {},
    K.h('h3', {}, 'กระดานรับจ้าง'),
    K.h('div.dim', {}, 'ใช้ได้เมื่อเล่นออนไลน์บนเซิร์ฟเวอร์ (บัญชีที่บันทึกบนคลาวด์แบบเดิมหรือเล่นออฟไลน์ใช้ไม่ได้) — เจ้าของใบภารกิจจ้างผู้เล่นอื่นทำแทนด้วย Gold'));
  if (!hr.data || Date.now() - hr.at > 30_000) void loadHire(host);
  const d = hr.data;
  return K.h('div.panel.q-hire.on', {},
    K.h('h3', {}, 'กระดานรับจ้าง'),
    K.h('div.dim', {}, `เจ้าของใบภารกิจตั้งค่าจ้างเป็น Gold ระบบกันไว้ให้ • นักรับจ้างวางมัดจำ ${Math.round((d?.info.depositPct ?? 0.05) * 100)}% แล้วสู้ด้วยทีมของตัวเองภายใน ${d?.info.minutes ?? 30} นาที • ชนะ: ได้ค่าจ้าง − ${Math.round((d?.info.fee.pct ?? 0.05) * 100)}% และมัดจำคืน รางวัลในใบเป็นของเจ้าของ • แพ้: ค่าจ้างคืนเจ้าของ มัดจำคืนนักรับจ้าง • สละงาน/ไม่เริ่มทันเวลา: มัดจำเป็นของเจ้าของ`),
    guardNote(d?.guard),
    hr.err ? K.h('div.red', {}, hr.err) : null,
    d ? K.h('div.dim', {}, `นักรับจ้าง ${mercLine(d.me)}`) : K.h('div.dim', {}, 'กำลังโหลด…'),
    d?.active ? K.h('div', {}, K.h('h4', {}, 'งานที่คุณรับไว้'), jobCard(host, d.active)) : null,
    d ? K.h('h4', {}, `งานเปิดรับ (${d.open.length})`) : null,
    d ? (d.open.length ? K.h('div.q-list', {}, ...d.open.map(j => jobCard(host, j))) : K.h('div.dim', {}, 'ยังไม่มีงานจ้าง — ใบภารกิจในแฟ้มของคุณกด "จ้างนักรับจ้าง" ได้')) : null,
    d?.mine.length ? K.h('h4', {}, `ประกาศจ้างของฉัน (สูงสุด ${d.info.maxPosts})`) : null,
    d?.mine.length ? K.h('div.q-list', {}, ...d.mine.map(j => jobCard(host, j))) : null,
    K.h('div.row', {}, K.h('button', { onclick: () => void loadHire(host) }, '↻ รีเฟรช')));
}

/** the owner offers a held writ on the hire board */
function hireOffer(host: QuestHost, w: Writ) {
  let wage = 500;
  const info = hr.data?.info;
  const sum = K.h('div.mk-sum');
  const upd = () => { const fee = Math.min(wage, Math.max(1, Math.floor(wage * (info?.fee.pct ?? 0.05)))); sum.replaceChildren(`กัน Gold ไว้ ${fmtG(wage)} • นักรับจ้างได้ ${fmtG(wage - fee)} เมื่อทำสำเร็จ (ค่าธรรมเนียม ${fmtG(fee)}) • ไม่สำเร็จ/ยกเลิก: คืนเต็มจำนวน • คุณมี ${fmtG(host.p.res.gold)}`); };
  upd();
  host.openModal(() => K.h('div.mk-form', {},
    K.h('h2', {}, 'จ้างนักรับจ้าง'),
    K.h('div', {}, rankBadge(w.rank, '.sm'), ' ', K.h('b', {}, w.title)),
    K.h('div.dim', {}, 'ใบภารกิจย้ายไปที่กระดานรับจ้างจนกว่างานจะจบ นักรับจ้างเห็นเฉพาะภารกิจ ศัตรู และเงื่อนไข — รางวัลเป็นของคุณ เมื่อทำสำเร็จใบภารกิจจะส่งกลับเข้ากล่องจดหมายให้คุณเปิดผนึก'),
    K.h('label', {}, 'ค่าจ้าง (Gold)', K.h('input', { type: 'number', min: 1, max: info?.maxWage ?? 10_000_000, value: wage, inputMode: 'numeric', oninput: (e: Event) => { wage = Math.max(1, Math.floor(Number((e.target as HTMLInputElement).value) || 1)); upd(); } })),
    sum,
    K.h('div.row', {}, K.h('button.primary.big', { onclick: () => { host.closeModal(); void hireCall(host, 'hirePost', { writId: w.id, wage }).then(ok => { if (ok) { ui.mode = 'merc'; host.render(); } }); } }, 'ประกาศจ้าง'),
      K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'))));
}

// ------------------------------------------------------------------ report
export function showQuestReport(host: QuestHost, rep: QuestReport) {
  const h = K.h;
  host.openModal(() => h('div.q-report', {},
    h('h2', { style: `color:${rep.won ? 'var(--gold)' : 'var(--red)'}` }, rep.won ? 'ภารกิจสำเร็จ!' : 'ภารกิจล้มเหลว'),
    h('div.q-rephead', {}, rankBadge(rep.writ.rank), pic(MISSIONS[rep.writ.type]?.art ?? 'qtype_hunt', '.q-ticon'), h('b', {}, rep.writ.title)),
    h('div.dim', {}, `${rep.why} • ${rep.time} วินาที`),
    rep.cart ? h('div', { style: 'margin:4px 0' }, `⛨ ${rep.cart.name}เหลือ ${Math.round(rep.cart.left * 100)}%`,
      rep.cart.grade ? h('b.gold', {}, ` • ★ ${ESCORT_GRADE_TH[rep.cart.grade]} (โบนัสอยู่ในใบภารกิจ)`) : rep.won ? h('span.dim', {}, ' • บอบช้ำหนัก ไม่ได้โบนัส') : null) : null,
    rep.hire ? h('div.q-wage', { style: 'margin:6px 0' }, rep.hire.net
      ? `งานรับจ้าง: ค่าจ้าง ${rep.hire.wage.toLocaleString('en-US')} − ค่าธรรมเนียม ${rep.hire.fee.toLocaleString('en-US')} = ${rep.hire.net.toLocaleString('en-US')} Gold ส่งเข้ากล่องจดหมาย • มัดจำ ${rep.hire.deposit.toLocaleString('en-US')} คืนแล้ว`
      : `งานรับจ้าง: ไม่ได้ค่าจ้าง (จ่ายเฉพาะเมื่อชนะ)${rep.hire.deposit ? ` • มัดจำ ${rep.hire.deposit.toLocaleString('en-US')} คืนแล้ว` : ''} • ใบภารกิจกลับไปหาผู้ว่าจ้าง`) : null,
    rep.won ? h('div.gold', { style: 'margin:6px 0' }, `แต้มนักรับจ้าง +${rep.points}${rep.rankUp ? ` • เลื่อนยศเป็น "${rep.rankUp}"!` : ''}`)
      : rep.hire ? null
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
