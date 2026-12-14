/**
 * ภารกิจ tab (game/quests.ts): personal dailies / weeklies with the chest track, the city board, the writ
 * file (accepted city writs, empire writs, writs found in the tower), the mercenary rank and the locked hire
 * board. app.ts hands over its DOM helpers once (initQuestUi) and passes itself as the host.
 */
import './quests.css';
import { CLASSES } from '../core/data';
import type { Item } from '../core/items';
import { FORM_TH, formOf, knightBlock, MISSIONS, MODS, maxTeam, type QuestSpec } from '../core/questBattle';
import { canFight, knight, type KnightRec, type Profile, type Resources, type Result } from '../game/profile';
import {
  abandonWrit, acceptBlock, acceptWrit, autoQuestTeam, CHESTS, CITY_ACCEPTS, claimChest, claimTask, claimWrit, condLines, foeLines, HELD_CAP,
  liveWrits, MERC_RANKS, mercRank, questBlock, questSave, refreshQuests, slotEnd, startQuest, successRate, taskViews, TIER_TH, TIER_SEAL, dayEnd,
  questExp, newQuestSave, rarityStoneOfRank, ESCORT_BONUS, ESCORT_GRADE_TH, type QuestReport, type TaskView, type Writ, type WritReward, type PublicWrit, hasReward, claimableCount, rankIx, questNow,
  MYSTERY, mysteryHidden, mysterySealed, writPlace, writRank, writTitle, writView,
} from '../game/quests';
import { stoneName } from '../game/stones';
import { rarityStoneArt, rarityStoneName, RSTONE_COL } from '../game/rarityStones';
import { rarityStoneImg, stoneImg } from './forgeArt';
import { questPower } from './powerUi';
import { econOnline, fetchHire, type HireInfo, type HireReq, type JobView, type MercCard } from '../net/market';
import { guardNote } from './marketUi';
import { chestArm, chestCancel } from './chestFx';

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
const rankBadge = (rank: string, cls = '') => rank === '?'
  ? K.h(`span.q-rank.q-rM${cls}`, { title: 'ระดับ: ปริศนา' }, K.h('b', {}, '?'))
  : K.h(`span.q-rank.q-r${rank}${cls}`, { title: `ระดับ ${rank}` }, K.h('b', {}, rank));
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

/** ใบภารกิจปริศนา before its first fight: only the place, the party size, the attempts (game/quests.ts MYSTERY) */
function mysteryView(w: PublicWrit, extra?: string): HTMLElement {
  return K.h('div.q-spec.q-myst', {},
    K.h('div.q-mystline', {}, '❓ ', MYSTERY.lore),
    K.h('div.q-foes', {}, K.h('span.dim', {}, 'สถานที่: '), K.h('b', {}, writPlace(w) || '—'), K.h('span.dim', {}, ` • ${MISSIONS[w.spec.type].name}`)),
    w.spec.ward ? K.h('div.q-ward', {}, '⛨ ', K.h('b', {}, w.spec.ward.name), ` ใช้ตำแหน่ง ${w.spec.ward.slot + 1}`) : null,
    K.h('div.dim.q-meta', {}, `ลงสนามได้ ${maxTeam(w.spec)} คน • โอกาส ${w.attemptsLeft} ครั้ง${extra ? ` • ${extra}` : ''} • ระดับ ศัตรู ความเสี่ยง และรางวัล: ไม่มีใครรู้จนกว่าจะเริ่มสู้`));
}
/** the confirm before a mystery fight (quests injure, never kill: the existing quest rules) */
function mysteryConfirm(host: QuestHost, go: () => void, back: () => void) {
  host.openModal(() => K.h('div.q-mconfirm', {},
    K.h('h2', {}, '❓ ', MYSTERY.title),
    K.h('div', {}, 'ภารกิจปริศนา: ไม่รู้ระดับศัตรูและความเสี่ยง อัศวินอาจล้ม — ยืนยัน?'),
    K.h('div.dim', {}, 'อัศวินที่ล้มในภารกิจไม่ตาย — กลับมาในสภาพบาดเจ็บ (รักษาที่ค่ายได้) • เมื่อเริ่มสู้แล้ว ใบนี้จะเปิดเผยระดับและศัตรู ส่วนรางวัลเปิดเผยเมื่อทำสำเร็จ'),
    K.h('div.row', { style: 'margin-top:10px;gap:6px' },
      K.h('button.primary', { onclick: () => { host.closeModal(); go(); } }, 'ยืนยัน เริ่มสู้'),
      K.h('button', { onclick: () => back() }, 'กลับไปจัดทีม'))));
}

/** a writ card. `board`: still on the city board; otherwise held in the file */
function writCard(host: QuestHost, w0: Writ, board: boolean, now: number): HTMLElement {
  const p = host.p;
  // what may be shown of it (a mystery writ: a stub before its first fight, its reward blank until it is won)
  const w = writView(w0);
  const hidden = mysteryHidden(w0), sealed = mysterySealed(w0);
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
      host.online && econOnline() ? K.h('button', { title: 'ประกาศบนป้ายประกาศจักรวรรดิ ให้ผู้เล่นอื่นทำแทน จ่ายเป็น Gold เมื่อสำเร็จ', onclick: () => hireOffer(host, w0) }, '📜 ประกาศจ้าง') : null,
      K.h('button', { onclick: () => host.openModal(() => K.h('div', {}, K.h('h2', {}, 'สละใบภารกิจ?'), K.h('div.dim', {}, 'นับเป็นภารกิจล้มเหลว (อัตราสำเร็จลดลง) และไม่ได้รางวัล'),
        K.h('div.row', { style: 'margin-top:10px' }, K.h('button', { onclick: () => { host.closeModal(); host.exec('questAbandon', { id: w.id }, () => abandonWrit(p, w.id)); } }, 'สละ'), K.h('button.primary', { onclick: () => host.closeModal() }, 'เก็บไว้')))) }, 'สละ'),
    ] : [];
  return K.h(`div.q-writ.q-${w.tier}${found ? '.q-found' : ''}${ready ? '.q-ready' : ''}${closed ? '.q-closed' : ''}${w0.mystery ? '.q-mystery' : ''}${hidden ? '.q-hidden' : ''}`, {},
    seal(w.tier, '.q-seal'),
    found ? K.h('span.q-foundtag', {}, pic('writ_found'), w0.mystery ? 'ปริศนา • พบในหอคอย' : 'พบในหอคอย') : null,
    K.h('div.q-head', {},
      rankBadge(w.rank),
      pic(m.art, '.q-ticon', m.name),
      K.h('div.q-title', {},
        K.h('div', {}, K.h('b', {}, w.title)),
        K.h('div.dim', {}, hidden ? `${MYSTERY.title} • สถานที่: ${writPlace(w)}` : K.h('span', {}, formTag(w.spec), ` ${m.name} • ใบภารกิจ${w0.mystery ? 'ปริศนา (เปิดเผยแล้ว)' : TIER_TH[w.tier]}`))),
      ready || status ? null : K.h('div.q-left' + (left < 2 * 36e5 ? '.soon' : ''), {}, left > 0 ? `⌛ ${fmtLeft(left)}` : 'หมดเวลา')),
    // the outcome sits on its own full-width row (a tag beside the title wrapped into a narrow column on a phone)
    ready ? K.h('div.q-readybar', {},
      K.h('span.q-done', {}, '✓ สำเร็จ — รอเปิดผนึก'),
      K.h('button.primary.q-claim', { onclick: () => openSeal(host, w) }, pic(w.tier === 'empire' ? 'writ_empire' : 'writ_city'), 'เปิดผนึก รับรางวัล')) : null,
    status ? K.h('div.q-status', {}, status) : null,
    hidden ? null : K.h('div.q-lore', {}, w.lore),
    hidden ? mysteryView(w) : specView(w.spec, w),
    // the player's own writ: its reward simply shown (a mystery writ: nothing until it is won)
    sealed ? K.h('div.q-sealed.imp.q-mysterysealed', {}, '✉ รางวัล: ยังเป็นปริศนา — เปิดเผยเมื่อทำสำเร็จ (มากกว่าใบปกติของระดับเดียวกัน ×1.25)')
      : K.h('details.q-sealed' + (empire ? '.imp' : ''), { open: true },
        K.h('summary', {}, '✉ รางวัลในใบภารกิจ'),
        rewardView(host, w.reward, w.rank, !board),
        board ? null : K.h('div.dim.q-hirenote', {}, 'ถ้าประกาศจ้าง ผู้รับจ้างจะไม่เห็นรางวัลนี้')),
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
function showParty(host: QuestHost, writId: string, hire?: { job: number; pub: PublicWrit; lossNote: string }) {
  const p = host.p;
  const q = questSave(p);
  // a hire job: the writ is the owner's public copy (no reward); questBlock / the power bar read it from a stand-in owner
  const stand = hire ? ({ ...p, quests: { ...newQuestSave(), held: [hire.pub] } } as Profile) : p;
  const real = hire ? undefined : q.held.find(x => x.id === writId);
  const w = (hire ? hire.pub : real ? writView(real) : undefined) as Writ | undefined;
  if (!w) return;
  const spec = w.spec;
  // a mystery writ nobody has fought: no foes, no power bar, a confirm before the fight
  const hidden = mysteryHidden(w);
  // the sheet starts from the tower formation, then a fit team if the formation cannot go
  const team = () => q.team.map((u, i) => (i === spec.ward?.slot ? null : u)).map(u => (u && knight(p, u) ? u : null));
  q.team = team();
  if (!q.team.some(Boolean)) q.team = p.formation.map((u, i) => (i === spec.ward?.slot ? null : u));
  if (questBlock(stand, p, w.id, q.team, questNow())) autoQuestTeam(p, w);
  const pick = (slot: number) => {
    // why a knight may not go on this writ (the conditions about who may go; the party size is shown apart)
    const fit = (k: KnightRec) => knightBlock(spec.cond, { classId: k.classId, rarity: k.rarity, level: k.level });
    const list = p.roster.slice().sort((a, b) => +!!fit(a) - +!!fit(b) || b.level - a.level || b.rarity - a.rarity);
    const okN = list.filter(k => canFight(k) && !fit(k)).length;
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      condLines(spec.cond).length ? K.h('div.q-pickconds', {}, K.h('div.q-conds', {}, ...condLines(spec.cond).map(c => K.h('span.q-cond', {}, '⚑ ', c))),
        K.h('div.dim', {}, `อัศวินที่เข้าเงื่อนไขและพร้อมรบ ${okN}/${list.length} คน • คนที่ไม่เข้าเงื่อนไขเป็นสีเทา กดเลือกไม่ได้`)) : null,
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { q.team[slot] = null; showParty(host, writId, hire); } }, '— ว่าง —'),
        ...list.map(k => {
          const why = fit(k);
          const el = host.knightCard(k, () => {
            const bad = why ?? (!canFight(k) ? 'บาดเจ็บสาหัส ต้องรักษาก่อน' : undefined);
            if (bad) return host.toast(bad, true);
            const prev = q.team.indexOf(k.uuid);
            if (prev >= 0) q.team[prev] = q.team[slot];
            q.team[slot] = k.uuid;
            showParty(host, writId, hire);
          }, why ? K.h('div.red.q-why', {}, '✖ ', why) : null);
          if (why) el.classList.add('q-blocked');
          return el;
        }))));
  };
  const slot = (i: number) => {
    if (spec.ward?.slot === i) return K.h('div.card.q-wardslot', {}, K.h('div', {}, '⛨ ', K.h('b', {}, spec.ward.name)), K.h('div.dim', {}, spec.ward.fights ? 'ผู้ร่วมทาง (สู้ด้วย)' : 'ไม่สู้ — ต้องปกป้อง'));
    const k = q.team[i] ? knight(p, q.team[i]!) : undefined;
    if (!k) return K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
    return host.knightCard(k, () => pick(i), !canFight(k) ? K.h('div.red', {}, 'ลงสนามไม่ได้') : null);
  };
  const why = questBlock(stand, p, w.id, q.team, questNow());
  host.openModal(() => K.h('div.q-party', {},
    K.h('h2.q-partyh', {}, rankBadge(w.rank), pic(MISSIONS[w.type].art, '.q-ticon'), w.title, ' ', hidden ? null : formTag(spec)),
    hidden ? mysteryView(w) : specView(spec, w),
    K.h('div.form', {},
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
    hidden ? K.h('div.dim.q-mystnote', {}, '❓ แถบพลังทีม vs ศัตรู: ไม่มี — ไม่มีใครรู้ว่าศัตรูแข็งแค่ไหน') : questPower({ p: stand }, w.id, q.team), // แถบพลัง: information only (quests injure, never kill)
    K.h('div.dim', {}, hire ? `งานจ้าง: ชนะ (ผลตรวจจากเซิร์ฟเวอร์) ได้ค่าจ้าง + เงินประกันคืน • แพ้: ไม่ได้ค่าจ้าง ${hire.lossNote} • อัศวินที่ล้มบาดเจ็บ ไม่ตาย${hidden ? '' : ` • ชนะ: ทีมได้ EXP ${questExp(w)}`}`
      : `อัศวินที่ล้มในภารกิจไม่ตาย — กลับมาในสภาพบาดเจ็บ (รักษาที่ค่ายได้)${hidden ? '' : ` • ชนะ: ทีมได้ EXP ${questExp(w)}`} • แพ้: เสียโอกาส 1 ครั้ง (เหลือ ${w.attemptsLeft})`),
    K.h('div.row', { style: 'margin-top:10px;flex-wrap:wrap;gap:6px' },
      K.h('button', { onclick: () => { autoQuestTeam(p, w); showParty(host, writId, hire); } }, 'จัดทีมอัตโนมัติ'),
      hire ? K.h('button.primary.big', { disabled: !!why, title: why ?? '', onclick: () => {
        const go = () => void host.call<Result>('hireStart', { id: hire.job, sheet: [...questSave(p).team] }, () => ({ ok: false, msg: 'ใช้ได้เมื่อเล่นออนไลน์' })).then(r => {
          if (!r?.ok) return host.act(r ?? 'เริ่มไม่ได้');
          host.launchQuest();
        });
        if (hidden) mysteryConfirm(host, go, () => showParty(host, writId, hire)); else go();
      } }, '⚔ เริ่มงานจ้าง') : K.h('button.primary.big', { disabled: !!why, title: why ?? '', onclick: () => {
        const go = () => host.exec('questStart', { writId: w.id, sheet: [...questSave(p).team] }, () => startQuest(p, p, w.id, questNow()), r => {
          if (!r.ok) return host.act(r);
          host.launchQuest();
        });
        if (hidden) mysteryConfirm(host, go, () => showParty(host, writId, hire)); else go();
      } }, hidden ? '❓ เริ่มภารกิจปริศนา' : '⚔ เริ่มภารกิจ'),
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
        tab('file', 'writ_city', `แฟ้มภารกิจ ${liveWrits(q).length}/${HELD_CAP}`, nFile), tab('merc', mr.rank.art, 'ป้ายประกาศจักรวรรดิ')),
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
            onclick: () => { chestArm(c.name, `${ART}chest_weekly.webp`); host.exec('questChest', { i }, () => claimChest(host.p, i), r => { if (!r.ok) chestCancel(); host.act(r.ok ? undefined : r); }); }, disabled: !ready,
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
      K.h('div.dim', {}, 'ใบภารกิจเมืองที่รับไว้ • ใบภารกิจจักรวรรดิ (จากบอสใหญ่ เหตุการณ์หายาก) • ใบภารกิจที่พบในหอคอย — ระดับของใบที่พบไม่ขึ้นกับความเก่งของคุณ ใบ S/SS อาจเกินกำลังตอนนี้ เก็บไว้ได้ 7 วัน (ประกาศจ้างผู้เล่นอื่นทำแทนได้ที่ป้ายประกาศจักรวรรดิ) • บางใบที่พบเป็นใบภารกิจปริศนา ไม่รู้ระดับ ศัตรู และรางวัลจนกว่าจะเริ่มสู้ • แฟ้มเต็มแล้วใบใหม่ที่พบจะหายไป')),
    live.length ? K.h('div.q-list', {}, ...live.map(w => writCard(host, w, false, now))) : K.h('div.panel.dim', {}, 'แฟ้มว่าง — รับภารกิจจากกระดานเมือง หรือออกหาใบภารกิจในหอคอย'),
    old.length ? K.h('div.panel', {}, K.h('h3', {}, 'ล่าสุด'), ...old.map(w => K.h('div.q-oldrow', {}, rankBadge(writRank(w), '.sm'), ' ', writTitle(w), ' ', K.h('span.dim', {}, w.status === 'claimed' ? 'สำเร็จ' : w.status === 'failed' ? 'ล้มเหลว' : 'หมดเวลา')))) : null);
}

function mercView(host: QuestHost): HTMLElement {
  const q = questSave(host.p);
  const m = q.merc;
  const mr = mercRank(m.points);
  return K.h('div', {},
    hirePanel(host),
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
        K.h('div', {}, K.h('div', {}, r.name), K.h('div.dim', {}, `${r.pts} แต้ม`)))))));
}

// ------------------------------------------------------------------ ป้ายประกาศจักรวรรดิ (the hire board, server/src/hire.ts)
const hr: { data?: Awaited<ReturnType<typeof fetchHire>>['body']; err: string; at: number; busy: boolean } = { err: '', at: 0, busy: false };
const hireReady = (host: QuestHost) => host.online && econOnline();
/** the server's constants (server/src/hire.ts HIRE) until the first read of the board arrives */
const INFO0: HireInfo = {
  fee: { pct: 0.05, min: 1 }, depositPct: 0.05, minutes: 30, maxPosts: 5, maxWage: 10_000_000, depositLevels: [5, 25, 50, 100], mysteryDepositPct: 5, lossShare: 0.5,
  minWage: { D: 50, C: 50, B: 100, A: 200, S: 400, SS: 800 }, minWageMystery: 200, req: { floorOver: 20, jobs: [0, 3, 10, 30], rate: [0, 50, 70, 90], newBelow: 3 },
  merc: { cooldownH: 2, strikes: 3, strikeDays: 7, blockH: 24 }, poster: { cancels: 5, hours: 24, cooldownH: 1 },
};
const infoOf = () => hr.data?.info ?? INFO0;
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
/** the deposit and what happens to it, in one plain line */
const depositLine = (j: Pick<JobView, 'deposit' | 'depPct' | 'mystery' | 'lossToOwner'>) =>
  `เงินประกัน ${fmtG(j.deposit)} Gold (${j.depPct}%) • ชนะ: คืนเต็ม • แพ้: ${j.mystery ? 'คืนเต็ม (งานปริศนา)' : `${fmtG(j.lossToOwner)} ชดเชยผู้ว่าจ้าง ที่เหลือคืน`} • สละงาน/ไม่เริ่มทันเวลา: เสียทั้งหมดให้ผู้ว่าจ้าง`;
const lossNote = (j: JobView) => (j.mystery ? 'เงินประกันคืนเต็ม' : `เงินประกัน ${fmtG(j.lossToOwner)} ชดเชยผู้ว่าจ้าง ที่เหลือคืน`);
const reqLines = (r: HireReq) => [r.floor ? `ผ่านหอคอยถึงชั้น ${r.floor}` : '', r.jobs ? `ทำงานจ้างสำเร็จ ≥ ${r.jobs} งาน` : '',
  r.rate ? `อัตราสำเร็จ ≥ ${r.rate}%${r.allowNew ? ' (รับมือใหม่)' : ' (ไม่รับมือใหม่)'}` : ''].filter(Boolean);
/** the same requirement check the server makes when a job is taken (server/src/hire.ts reqRefusal), for the button */
function reqWhy(r: HireReq, floor: number, m: MercCard): string | undefined {
  if (r.floor && floor < r.floor) return `ต้องผ่านหอคอยถึงชั้น ${r.floor} (คุณชั้น ${floor})`;
  if (r.jobs && m.ok < r.jobs) return `ต้องทำงานจ้างสำเร็จอย่างน้อย ${r.jobs} งาน (คุณ ${m.ok})`;
  if (r.rate) {
    if (m.ok + m.fail < infoOf().req.newBelow) { if (!r.allowNew) return 'ผู้ว่าจ้างไม่รับมือใหม่'; }
    else if (m.rate * 100 < r.rate) return `ต้องมีอัตราสำเร็จอย่างน้อย ${r.rate}% (คุณ ${Math.round(m.rate * 100)}%)`;
  }
  return undefined;
}
/** a live countdown: every [data-until] in the page is rewritten once a second (no re-render) */
let ticker = 0;
function countdown(until: number, cls = ''): HTMLElement {
  if (!ticker) ticker = window.setInterval(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-until]');
    if (!els.length) { clearInterval(ticker); ticker = 0; return; }
    els.forEach(e => { const ms = Number(e.dataset.until) - Date.now(); e.textContent = ms > 0 ? `⌛ ${fmtLeftS(ms)}` : 'หมดเวลา'; });
  }, 1000);
  const ms = until - Date.now();
  return K.h(`span.q-count${cls}`, { 'data-until': String(until) }, ms > 0 ? `⌛ ${fmtLeftS(ms)}` : 'หมดเวลา');
}
const fmtLeftS = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return s >= 3600 ? fmtLeft(ms) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** the confirm before taking a job: wage, deposit and the loss / abandon rule restated */
function takeConfirm(host: QuestHost, j: JobView) {
  host.openModal(() => K.h('div.q-takeconfirm', {},
    K.h('h2', {}, 'รับงานนี้?'),
    K.h('div', {}, j.mystery ? rankBadge('?', '.sm') : rankBadge(j.rank, '.sm'), ' ', K.h('b', {}, j.title), K.h('span.dim', {}, ` • ผู้ว่าจ้าง ${j.owner}`)),
    K.h('div.q-wage', {}, 'ค่าจ้าง ', K.amt('gold', fmtG(j.wage), 18), K.h('span.dim', {}, ` → คุณได้ ${fmtG(j.net)} เมื่อชนะ (ผลตรวจจากเซิร์ฟเวอร์) เท่านั้น`)),
    K.h('div.q-deprule', {}, `วางเงินประกัน ${fmtG(j.deposit)} Gold ตอนรับงาน`),
    K.h('ul.q-rules', {},
      K.h('li', {}, 'ชนะ: ได้ค่าจ้าง − ค่าธรรมเนียม และเงินประกันคืนเต็ม'),
      K.h('li', {}, j.mystery ? 'แพ้: ไม่ได้ค่าจ้าง เงินประกันคืนเต็ม (งานปริศนา ไม่มีใครรู้ความเสี่ยง)' : `แพ้: ไม่ได้ค่าจ้าง เสียเงินประกัน ${fmtG(j.lossToOwner)} Gold ให้ผู้ว่าจ้าง (ชดเชยโอกาสที่เสียไป) ที่เหลือ ${fmtG(j.deposit - j.lossToOwner)} คืน`),
      K.h('li', {}, `สละงาน หรือไม่เริ่มสู้ภายใน ${infoOf().minutes} นาที: เสียเงินประกันทั้งหมด ${fmtG(j.deposit)} Gold และพักรับงาน ${infoOf().merc.cooldownH} ชม. (${infoOf().merc.strikes} ครั้งใน ${infoOf().merc.strikeDays} วัน: ${infoOf().merc.blockH} ชม.)`),
      j.mystery ? K.h('li', {}, 'งานปริศนา: ไม่รู้ระดับ ศัตรู และความเสี่ยงจนกว่าจะเริ่มสู้ — อัศวินที่ล้มบาดเจ็บ ไม่ตาย') : null),
    K.h('div.row', { style: 'margin-top:10px;gap:6px' },
      K.h('button.primary', { onclick: () => { host.closeModal(); void hireCall(host, 'hireTake', { id: j.id }); } }, `รับงาน (วางเงินประกัน ${fmtG(j.deposit)})`),
      K.h('button', { onclick: () => host.closeModal() }, 'ยังก่อน'))));
}
function abandonConfirm(host: QuestHost, j: JobView) {
  host.openModal(() => K.h('div', {}, K.h('h2', {}, 'สละงานนี้?'),
    K.h('div', {}, `เสียเงินประกัน ${fmtG(j.deposit)} Gold ทั้งหมดให้ผู้ว่าจ้าง งานกลับขึ้นป้ายประกาศ`),
    K.h('div.dim', {}, `และพักรับงาน ${infoOf().merc.cooldownH} ชม. (สละ/ไม่เริ่มทันเวลา ${infoOf().merc.strikes} ครั้งใน ${infoOf().merc.strikeDays} วัน: รับงานไม่ได้ ${infoOf().merc.blockH} ชม.)`),
    K.h('div.row', { style: 'margin-top:10px' }, K.h('button', { onclick: () => { host.closeModal(); void hireCall(host, 'hireAbandon', { id: j.id }); } }, `สละงาน (เสีย ${fmtG(j.deposit)} Gold)`), K.h('button.primary', { onclick: () => host.closeModal() }, 'ทำต่อ'))));
}

/** a notice on the board (and the poster's own / the mercenary's active job) */
function jobCard(host: QuestHost, j: JobView): HTMLElement {
  const m = MISSIONS[j.writ.type];
  const d = hr.data;
  const live = ['open', 'taken', 'fighting'].includes(j.status);
  const hidden = j.mystery && mysteryHidden(j.writ);
  // why this player cannot take it (the server checks the same and more)
  const why = !j.mine && !j.myJob ? (!d?.guard?.gate.ok ? 'ยังไม่ผ่านด่านบัญชีใหม่' : d?.active ? 'รับงานได้ทีละงาน' : d?.block ? `${d.block.why} (อีก ${fmtLeft(d.block.until - Date.now())})` : d ? reqWhy(j.req, d.floor, d.me) : undefined) : undefined;
  const act = j.myJob
    ? [K.h('button.primary', { disabled: j.status !== 'taken', onclick: () => showParty(host, j.writ.id, { job: j.id, pub: j.writ, lossNote: lossNote(j) }) }, '⚔ จัดทีมและเริ่ม'),
      j.status === 'taken' ? K.h('button.q-abandon', { onclick: () => abandonConfirm(host, j) }, `สละงาน (เสียเงินประกัน ${fmtG(j.deposit)})`) : null]
    : j.mine ? [j.status === 'open' ? K.h('button', { disabled: hr.busy, onclick: () => void hireCall(host, 'hireCancel', { id: j.id }) }, 'ยกเลิกประกาศ (ค่าจ้าง + ใบภารกิจคืน)') : null]
      : [K.h('button.primary', { disabled: hr.busy || !!why, title: why ?? '', onclick: () => takeConfirm(host, j) }, `รับงาน (เงินประกัน ${fmtG(j.deposit)} Gold)`), why ? K.h('span.why', {}, why) : null];
  const reqs = reqLines(j.req);
  return K.h(`div.q-writ.q-${j.mystery ? 'empire' : j.writ.tier}.q-job${j.mystery ? '.q-mystery' : ''}${hidden ? '.q-hidden' : ''}`, {},
    seal((j.mystery ? 'empire' : j.writ.tier) as keyof typeof TIER_SEAL, '.q-seal'),
    K.h('div.q-head', {},
      rankBadge(j.mystery && hidden ? '?' : j.rank),
      pic(m.art, '.q-ticon', m.name),
      K.h('div.q-title', {},
        K.h('div', {}, K.h('b', {}, j.title)),
        K.h('div.dim', {}, hidden ? `${MYSTERY.title} • สถานที่: ${writPlace(j.writ)}` : K.h('span', {}, formTag(j.writ.spec), ` ${m.name} • ${writPlace(j.writ)}`))),
      live ? (j.myJob && j.deadline && j.status === 'taken' ? countdown(j.deadline, '.q-left' + (j.deadline - Date.now() < 10 * 60_000 ? '.soon' : '')) : K.h('div.q-left', {}, `⌛ ${fmtLeft(j.expiresAt - Date.now())}`)) : null),
    K.h('div.q-wage', {}, 'ค่าจ้าง ', K.amt('gold', fmtG(j.wage), 18), K.h('span.dim', {}, ` → ได้รับ ${fmtG(j.net)} หลังหักค่าธรรมเนียม • จ่ายเมื่อชนะ (ผลตรวจจากเซิร์ฟเวอร์) เท่านั้น`)),
    K.h('div.q-deprule', {}, depositLine(j)),
    reqs.length ? K.h('div.q-reqs', {}, K.h('span.dim', {}, 'เงื่อนไขผู้รับงาน: '), ...reqs.map(r => K.h('span.q-cond', {}, '⚑ ', r))) : K.h('div.dim.q-reqs', {}, 'เงื่อนไขผู้รับงาน: ไม่มี'),
    K.h('div.dim', {}, `ผู้ว่าจ้าง ${j.owner} • ประกาศแล้ว ${j.poster.posted} งาน • สำเร็จ ${j.poster.done} งาน`),
    j.mine || j.myJob ? K.h('div.q-status', {}, K.h('span.tag', {}, JOB_TH[j.status]), j.taker ? K.h('span.dim', {}, ` นักรับจ้าง: ${mercLine(j.taker)}`) : null) : null,
    j.mine ? null : hidden ? mysteryView(j.writ) : specView(j.writ.spec, j.writ),
    K.h('div.dim', {}, '✉ รางวัลในใบภารกิจเป็นของผู้ว่าจ้างเท่านั้น — นักรับจ้างไม่เห็น'),
    act.some(Boolean) ? K.h('div.q-act', {}, ...act) : null);
}

/** the mercenary's own job: the start deadline counting down, the start button, abandon with its forfeit stated */
function activePanel(host: QuestHost, j: JobView): HTMLElement {
  return K.h('div.q-active', {},
    K.h('h4', {}, 'งานที่คุณรับไว้'),
    j.status === 'taken' && j.deadline ? K.h('div.q-activebar', {}, 'เริ่มสู้ภายใน ', countdown(j.deadline, '.big'),
      K.h('span.dim', {}, ` — ไม่เริ่มทันเวลา = เสียเงินประกัน ${fmtG(j.deposit)} Gold ให้ผู้ว่าจ้าง`)) : K.h('div.q-activebar', {}, 'กำลังสู้ — ดูผลการต่อสู้ให้จบ'),
    jobCard(host, j));
}

function hirePanel(host: QuestHost): HTMLElement {
  if (!hireReady(host)) return K.h('div.panel.q-hire', {},
    K.h('h3', {}, 'ป้ายประกาศจักรวรรดิ'),
    K.h('div.dim', {}, 'ใช้ได้เมื่อเล่นออนไลน์บนเซิร์ฟเวอร์ (บัญชีที่บันทึกบนคลาวด์แบบเดิมหรือเล่นออฟไลน์ใช้ไม่ได้) — เจ้าของใบภารกิจประกาศจ้างผู้เล่นอื่นทำแทนด้วย Gold'));
  if (!hr.data || Date.now() - hr.at > 30_000) void loadHire(host);
  const d = hr.data;
  const i = infoOf();
  return K.h('div.panel.q-hire.on', {},
    K.h('h3', {}, pic('quest_seal_empire', '.q-h3ic'), 'ป้ายประกาศจักรวรรดิ'),
    K.h('div.dim', {}, `เจ้าของใบภารกิจตั้งค่าจ้างเป็น Gold ระบบกันไว้ให้ • นักรับจ้างวางเงินประกันตามที่ผู้ว่าจ้างเลือก (${i.depositLevels.join('/')}%) แล้วสู้ด้วยทีมของตัวเองภายใน ${i.minutes} นาที • ชนะ: ได้ค่าจ้าง − ${Math.round(i.fee.pct * 100)}% และเงินประกันคืน • แพ้: ค่าจ้างคืนผู้ว่าจ้าง เงินประกันครึ่งหนึ่งชดเชยผู้ว่าจ้าง (งานปริศนาคืนเต็ม) • สละงาน/ไม่เริ่มทันเวลา: เงินประกันเป็นของผู้ว่าจ้าง และพักรับงาน ${i.merc.cooldownH} ชม.`),
    guardNote(d?.guard),
    hr.err ? K.h('div.red', {}, hr.err) : null,
    d?.block ? K.h('div.red.q-block', {}, `⛔ ${d.block.why} — รับงานได้อีกครั้งใน `, countdown(d.block.until)) : null,
    d?.postBlock ? K.h('div.red.q-block', {}, `⛔ ${d.postBlock.why} — ประกาศได้อีกครั้งใน `, countdown(d.postBlock.until)) : null,
    d ? K.h('div.dim', {}, `นักรับจ้าง ${mercLine(d.me)} • ผู้ว่าจ้าง: ประกาศแล้ว ${d.poster.posted} • สำเร็จ ${d.poster.done}`) : K.h('div.dim', {}, 'กำลังโหลด…'),
    d?.active ? activePanel(host, d.active) : null,
    d ? K.h('h4', {}, `ประกาศที่เปิดรับ (${d.open.length})`) : null,
    d ? (d.open.length ? K.h('div.q-list', {}, ...d.open.map(j => jobCard(host, j))) : K.h('div.dim', {}, 'ยังไม่มีประกาศ — ใบภารกิจในแฟ้มของคุณกด "ประกาศจ้าง" ได้')) : null,
    d?.mine.length ? K.h('h4', {}, `ประกาศของฉัน (สูงสุด ${d.info.maxPosts})`) : null,
    d?.mine.length ? K.h('div.q-list', {}, ...d.mine.map(j => jobCard(host, j))) : null,
    K.h('div.row', {}, K.h('button', { onclick: () => void loadHire(host) }, '↻ รีเฟรช')));
}

/** the owner posts a held writ on the notice board: wage, guarantee deposit, requirements */
function hireOffer(host: QuestHost, w: Writ) {
  if (!hr.data) void loadHire(host);
  const i = infoOf();
  const mystery = mysteryHidden(w);
  const minWage = mystery ? i.minWageMystery : i.minWage[w.rank] ?? i.minWageMystery;
  const st = { wage: Math.max(500, minWage), dep: mystery ? i.mysteryDepositPct : i.depositLevels[0], floor: 0, jobs: 0, rate: 0, allowNew: true };
  const floorMax = hr.data?.floorMax ?? host.p.stats.highestFloor + i.req.floorOver;
  const sum = K.h('div.mk-sum');
  const depOf = () => (st.dep === 5 ? Math.min(st.wage, Math.max(1, Math.floor(st.wage * i.fee.pct))) : Math.min(st.wage, Math.max(1, Math.floor((st.wage * st.dep) / 100))));
  const upd = () => {
    const fee = Math.min(st.wage, Math.max(1, Math.floor(st.wage * i.fee.pct)));
    const dep = depOf();
    sum.replaceChildren(
      K.h('div', {}, `กัน Gold ไว้ ${fmtG(st.wage)} • นักรับจ้างได้ ${fmtG(st.wage - fee)} เมื่อทำสำเร็จ (ค่าธรรมเนียม ${fmtG(fee)}) • ไม่สำเร็จ/ยกเลิก: ค่าจ้างคืนเต็ม • คุณมี ${fmtG(host.p.res.gold)}`),
      K.h('div', {}, depositLine({ deposit: dep, depPct: st.dep, mystery, lossToOwner: mystery ? 0 : Math.floor(dep * i.lossShare) })),
      ...(st.wage < minWage ? [K.h('div.red', {}, `ค่าจ้างขั้นต่ำ${mystery ? 'ของงานปริศนา' : `ของระดับ ${w.rank}`}: ${fmtG(minWage)} Gold`)] : []));
    postBtn.disabled = st.wage < minWage || !!hr.data?.postBlock;
  };
  const postBtn = K.h('button.primary.big', { onclick: () => {
    host.closeModal();
    void hireCall(host, 'hirePost', { writId: w.id, wage: st.wage, deposit: st.dep, minFloor: st.floor, minJobs: st.jobs, minRate: st.rate, allowNew: st.allowNew })
      .then(ok => { if (ok) { ui.mode = 'merc'; host.render(); } });
  } }, 'ติดประกาศ') as HTMLButtonElement;
  const depBtns = K.h('div.q-depbtns', {}, ...i.depositLevels.map(pct => K.h('button' + (pct === st.dep ? '.on' : ''), {
    disabled: mystery && pct !== i.mysteryDepositPct, ariaPressed: String(pct === st.dep),
    onclick: (e: Event) => { st.dep = pct; depBtns.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); upd(); },
  }, `${pct}%`)));
  const sel = (vals: number[], label: (v: number) => string, set: (v: number) => void) =>
    K.h('select', { onchange: (e: Event) => { set(Number((e.target as HTMLSelectElement).value)); upd(); } }, ...vals.map(v => K.h('option', { value: v }, label(v))));
  upd();
  host.openModal(() => K.h('div.mk-form.q-postform', {},
    K.h('h2', {}, 'ติดประกาศบนป้ายประกาศจักรวรรดิ'),
    K.h('div', {}, rankBadge(mystery ? '?' : w.rank, '.sm'), ' ', K.h('b', {}, writTitle(w))),
    K.h('div.dim', {}, mystery
      ? 'ใบภารกิจปริศนา: นักรับจ้างเห็นแค่สถานที่ จำนวนคนที่ลงได้ และเวลาที่เหลือ • เงินประกันคงที่ 5% และถ้าแพ้ คืนเต็ม (ไม่มีใครรู้ความเสี่ยง)'
      : 'ใบภารกิจย้ายไปที่ป้ายประกาศจนกว่างานจะจบ นักรับจ้างเห็นเฉพาะภารกิจ ศัตรู และเงื่อนไข — รางวัลเป็นของคุณ เมื่อทำสำเร็จใบภารกิจจะส่งกลับเข้ากล่องจดหมายให้คุณเปิดผนึก'),
    hr.data?.postBlock ? K.h('div.red', {}, `⛔ ${hr.data.postBlock.why}`) : null,
    K.h('label', {}, `ค่าจ้าง (Gold) — ขั้นต่ำ ${fmtG(minWage)}`, K.h('input', { type: 'number', min: minWage, max: i.maxWage, value: st.wage, inputMode: 'numeric', oninput: (e: Event) => { st.wage = Math.max(1, Math.floor(Number((e.target as HTMLInputElement).value) || 1)); upd(); } })),
    K.h('div.q-field', {}, K.h('span', {}, 'เงินประกันที่นักรับจ้างต้องวาง (% ของค่าจ้าง)'), depBtns),
    K.h('fieldset.q-reqform', {},
      K.h('legend', {}, 'เงื่อนไขผู้รับงาน (ไม่บังคับ)'),
      K.h('label', {}, `ชั้นหอคอยขั้นต่ำ (สูงสุด ${floorMax})`, K.h('input', { type: 'number', min: 0, max: floorMax, value: 0, inputMode: 'numeric', oninput: (e: Event) => { st.floor = Math.min(floorMax, Math.max(0, Math.floor(Number((e.target as HTMLInputElement).value) || 0))); upd(); } })),
      K.h('label', {}, 'งานจ้างที่ทำสำเร็จขั้นต่ำ', sel(i.req.jobs, v => (v ? `${v} งาน` : 'ไม่กำหนด'), v => { st.jobs = v; })),
      K.h('label', {}, 'อัตราสำเร็จขั้นต่ำ', sel(i.req.rate, v => (v ? `${v}%` : 'ไม่กำหนด'), v => { st.rate = v; })),
      K.h('label.q-check', {}, K.h('input', { type: 'checkbox', checked: true, onchange: (e: Event) => { st.allowNew = (e.target as HTMLInputElement).checked; upd(); } }),
        ` รับมือใหม่ (ทำงานจ้างจบไม่ถึง ${i.req.newBelow} งาน — ใช้กับเงื่อนไขอัตราสำเร็จ)`)),
    sum,
    K.h('div.row', {}, postBtn, K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'))));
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
      ? `งานจ้าง: ค่าจ้าง ${rep.hire.wage.toLocaleString('en-US')} − ค่าธรรมเนียม ${rep.hire.fee.toLocaleString('en-US')} = ${rep.hire.net.toLocaleString('en-US')} Gold ส่งเข้ากล่องจดหมาย • เงินประกัน ${rep.hire.deposit.toLocaleString('en-US')} คืนแล้ว`
      : `งานจ้าง: ไม่ได้ค่าจ้าง (จ่ายเฉพาะเมื่อชนะ)${rep.hire.deposit ? ` • เงินประกัน ${rep.hire.deposit.toLocaleString('en-US')} คืนแล้ว` : ''}${rep.hire.depositLost ? ` • เงินประกัน ${rep.hire.depositLost.toLocaleString('en-US')} ชดเชยผู้ว่าจ้าง` : ''} • ใบภารกิจกลับไปหาผู้ว่าจ้าง`) : null,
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
