/**
 * ลานฝึก (training grounds) tab + the knight's awakening sub-tab + the training report.
 * Kept out of app.ts: app.ts hands over its small DOM helpers once (initTrainingUi) and passes itself
 * as the host, so this module never imports app.ts.
 */
import { CLASSES } from '../core/data';
import { activeSynergies } from '../core/synergy';
import { derive, RARITY_TH } from '../core/knight';
import { AWAKEN_MAX, AWAKEN_STEPS, awakenOf, nextAwaken } from '../core/awakening';
import {
  CREST_PCT, CREST_STAGES, crestLevel, familyCount, firstClearReward, stageFoes, TEAM_MAX, trialExp, trialFamilies, trialGold, TRIAL_MIN_FAMILY, TRIAL_STAGES,
  type TrialFamily,
} from '../core/trials';
import { bonusFor, canFight, knight, type KnightRec, type Profile, type Resources, type Result } from '../game/profile';
import {
  clearedOf, setSheet, sheetAfter, sheetFromFormation, sheetKnights, sparBlock, sparPreview, SPAR_LOSE_SHARE, SPAR_WIN_SHARE, startSpar, startTrial, TOKEN_CAP,
  trialBlock, type TrainingReport,
} from '../game/training';
import { awaken, awakenBlock, awakenMaterials } from '../game/awaken';
import { stoneGain, stoneIcon } from './stonesUi';
import { STONE_TRIAL_STAGE } from '../game/stones';

type Child = Node | string | number | false | null | undefined;
type ResKey = keyof Resources;
/** app.ts helpers, handed over once at start-up */
export interface Kit {
  h: (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
  res: (k: ResKey, size?: number) => HTMLElement;
  amt: (k: ResKey, n: Child, size?: number) => HTMLElement;
  banner: (text: string) => HTMLElement;
  cost: (k: ResKey, need: number, have: number) => HTMLElement;
  fchip: (on: boolean, label: Child | Child[], onclick: () => void, cls?: string) => HTMLElement;
  art: (classId: string, rarity: number, w?: number) => HTMLElement;
}
/** what the training UI needs from the app */
export interface Host {
  p: Profile;
  /** the profile runs on the server (every change below is a command) */
  readonly online: boolean;
  /** change the profile: offline `local()` runs here; online the server runs the same game function as command `cmd` (app.ts exec) */
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
  knightCard(k: KnightRec, onclick?: () => void, extra?: Child): HTMLElement;
  toast(msg: string, bad?: boolean): void;
  act(r: Result | string | undefined, okMsg?: string): void;
  render(): void;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  launchTraining(): void;
}

let K: Kit;
export const initTrainingUi = (kit: Kit) => { K = kit; };

/** the tab's own state (not saved) */
const ui: { mode: 'spar' | 'trial'; fam?: string; awSel?: string; awFor?: string; awAsk?: boolean } = { mode: 'spar' };

const SHEET_TH = { sparA: 'ทีมทอง', sparB: 'ทีมแดง', trialTeam: 'ทีมทดสอบ' } as const;
type Sheet = keyof typeof SHEET_TH;

// ------------------------------------------------------------------ small pieces
/** awakening badge for cards: ✦3 (nothing at ★0) */
export function awakenBadge(k: { awaken?: number }, cls = ''): HTMLElement | null {
  const n = awakenOf(k);
  if (!n) return null;
  return K.h('span.awk' + (n >= AWAKEN_MAX ? '.max' : '') + cls, { title: `ตื่นพลัง ${n}/${AWAKEN_MAX} ดาว` }, `✦${n}`);
}

const tokenChip = (p: Profile) => K.h('span.tk-chip', { title: 'ตราประลอง: +1 ทุกครั้งที่ชนะการต่อสู้ในหอคอย (เก็บได้สูงสุด 5)' },
  K.h('img', { src: '/ui-art/node_battle.webp', alt: '' }), 'ตราประลอง ', K.h('b', {}, `${p.train.tokens}/${TOKEN_CAP}`));

/**
 * Change a team sheet. Offline `edit` runs on the profile right here; online the sheet it would produce is computed on a
 * scratch copy and sent as one `trainSheet` command (the server owns the profile).
 */
function editSheet(host: Host, sheet: Sheet, edit: (q: Profile) => Result | void) {
  const slots = host.online ? sheetAfter(host.p, sheet, edit) : [];
  host.exec<Result>('trainSheet', { sheet, slots }, () => edit(host.p) ?? { ok: true as const }, r => host.act(r));
}

function pickInto(host: Host, sheet: Sheet, slot: number) {
  const p = host.p;
  const t = p.train;
  const where = (u: string) => {
    for (const s of ['sparA', 'sparB', 'trialTeam'] as Sheet[]) {
      if ((sheet === 'trialTeam') !== (s === 'trialTeam')) continue;
      const i = t[s].indexOf(u);
      if (i >= 0) return K.h('span.tag' + (s === 'sparB' ? '' : '.ok'), {}, `${SHEET_TH[s]} ${i + 1}`);
    }
    return null;
  };
  const fam = sheet === 'trialTeam' ? curFamily(p)?.id : undefined;
  const list = p.roster.slice().sort((a, b) =>
    (fam ? +(CLASSES[b.classId].family === fam) - +(CLASSES[a.classId].family === fam) : 0) || b.level - a.level || b.rarity - a.rarity);
  host.openModal(() => K.h('div', {},
    K.h('h2', {}, `${SHEET_TH[sheet]} • ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
    K.h('div.grid', {},
      K.h('div.card.empty', { onclick: () => { host.closeModal(); editSheet(host, sheet, q => setSheet(q, sheet, slot, null)); } }, '— ว่าง —'),
      ...list.map(k => host.knightCard(k, () => {
        if (!canFight(k)) return host.toast('อัศวินบาดเจ็บสาหัส ต้องรักษาก่อน', true);
        host.closeModal(); editSheet(host, sheet, q => setSheet(q, sheet, slot, k.uuid));
      }, where(k.uuid))))));
}

/** a 5-slot sheet laid out like the tower formation (front 2 / back 3) */
function sheetView(host: Host, sheet: Sheet, cls = ''): HTMLElement {
  const p = host.p;
  const list = p.train[sheet];
  const slot = (i: number) => {
    const k = list[i] ? knight(p, list[i]!) : undefined;
    if (!k) return K.h('div.card.empty', { onclick: () => pickInto(host, sheet, i) }, '+ เลือกอัศวิน');
    return host.knightCard(k, () => pickInto(host, sheet, i), !canFight(k) ? K.h('div.red', {}, 'ลงสนามไม่ได้ — รักษาก่อน') : null);
  };
  return K.h('div.form' + cls, {},
    K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
    K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4))));
}

function synRow(ids: string[]): HTMLElement {
  const act = activeSynergies(ids);
  return act.length ? K.h('div.row', { style: 'flex-wrap:wrap;gap:6px;margin-top:8px' }, ...act.map(a => K.h('div.synchip' + (a.tiers.length ? '.on' : ''), { title: a.def.tiers.map(t => `${t.n}: ${t.text}`).join('\n') },
    K.h('b', {}, `${a.def.icon} ${a.def.name} ${a.count}`),
    K.h('span', {}, a.tiers.length ? a.tiers.map(t => t.text).join(' • ') : `ต้องมี ${a.next!.n} ตัว: ${a.next!.text}`))))
    : K.h('div.dim', { style: 'margin-top:8px' }, 'ยังไม่มี Synergy ตระกูล');
}

// ------------------------------------------------------------------ the tab
export function viewTraining(host: Host): HTMLElement {
  const p = host.p;
  const tab = (id: typeof ui.mode, label: string) => K.h('button' + (ui.mode === id ? '.on' : ''), { onclick: () => { ui.mode = id; host.render(); } }, label);
  return K.h('div.page.train', {},
    K.banner('ลานฝึก'),
    K.h('div.tr-head', {},
      K.h('div.sub-tabs', {}, tab('spar', '⚔ ประลองในค่าย'), tab('trial', '♜ ทดสอบประจำตระกูล')),
      tokenChip(p)),
    ui.mode === 'spar' ? sparView(host) : trialView(host));
}

function sparView(host: Host): HTMLElement {
  const p = host.p;
  const pv = sparPreview(p);
  const ids = (s: Sheet) => sheetKnights(p, p.train[s]).map(k => k.classId);
  const realWhy = sparBlock(p, false), freeWhy = sparBlock(p, true);
  const team = (s: 'sparA' | 'sparB', side: 'a' | 'b') => K.h(`div.panel.tr-team.tr-${side}`, {},
    K.h('h3', {}, side === 'a' ? '◀ ทีมทอง (ซ้าย)' : 'ทีมแดง (ขวา) ▶'),
    sheetView(host, s),
    synRow(ids(s)),
    K.h('div.row', { style: 'margin-top:8px' },
      K.h('button', { onclick: () => editSheet(host, s, q => { sheetFromFormation(q, s); }) }, 'ใช้ทัพหอคอย'),
      K.h('button', { onclick: () => editSheet(host, s, q => { q.train[s] = [null, null, null, null, null]; }) }, 'ล้างทีม'),
      K.h('span.dim', {}, `ถ้าชนะ +${pv[side].win} EXP/คน • แพ้/เสมอ +${pv[side].lose}`)));
  return K.h('div', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'ประลองในค่าย'),
      K.h('div.dim', {}, `แบ่งอัศวินของคุณเป็น 2 ทีม (ทีมละไม่เกิน ${TEAM_MAX} คน คนเดียวอยู่ได้ทีมเดียว) แล้วให้สู้กันจริงด้วยสกิล ค่าพลัง อุปกรณ์ และ Synergy ของตัวเอง • ไม่มีใครตายหรือบาดเจ็บ: HP ประตูมรณะ และความตาย ไม่ติดออกจากลาน • ใช้ทดลองจัดทีมก่อนปีนหอคอยได้`),
      K.h('div.tr-rules', {},
        K.h('div', {}, K.h('b', {}, 'ประลอง'), ` ใช้ตราประลอง 1 • ทีมชนะได้ EXP ${Math.round(SPAR_WIN_SHARE * 100)}% ทีมแพ้ ${Math.round(SPAR_LOSE_SHARE * 100)}% ของ EXP การต่อสู้ปกติในหอคอยระดับเดียวกัน (แบ่งกันในทีม)`),
        K.h('div', {}, K.h('b', {}, 'ซ้อมเปล่า'), ' ฟรี ไม่จำกัด แต่ไม่ได้ EXP — ไว้ทดสอบทีม'),
        K.h('div', {}, K.h('b', {}, 'ตราประลอง'), ` +1 ทุกครั้งที่ชนะการต่อสู้ในหอคอย เก็บได้สูงสุด ${TOKEN_CAP} • ระดับการประลอง = เลเวลเฉลี่ย (ไม่เกินชั้นสูงสุดที่เคยไปถึง) ตอนนี้ Lv.${pv.level}`))),
    K.h('div.tr-vs', {}, team('sparA', 'a'), K.h('div.tr-x', {}, 'VS'), team('sparB', 'b')),
    K.h('div.tr-go', {},
      K.h('button.primary.big', { disabled: !!realWhy, title: realWhy ?? '', onclick: () => host.exec('sparStart', { practice: false }, () => startSpar(p), r => { if (!r.ok) return host.act(r); host.launchTraining(); }) }, 'ประลอง (ใช้ตรา 1 • ได้ EXP)'),
      K.h('button.big', { disabled: !!freeWhy, title: freeWhy ?? '', onclick: () => host.exec('sparStart', { practice: true }, () => startSpar(p, true), r => { if (!r.ok) return host.act(r); host.launchTraining(); }) }, 'ซ้อมเปล่า (ฟรี • ไม่ได้ EXP)'),
      realWhy ? K.h('div.why', {}, realWhy) : null));
}

const curFamily = (p: Profile): TrialFamily | undefined => {
  const fams = trialFamilies();
  return fams.find(f => f.id === (ui.fam ?? p.train.trialFamily)) ?? fams[0];
};

/** fill the trial team: this family's best knights first, then the strongest others, up to 5 */
function autoTrialTeam(p: Profile, fam: string) {
  const ok = p.roster.filter(canFight).sort((a, b) => b.level - a.level || b.rarity - a.rarity);
  const mine = ok.filter(k => CLASSES[k.classId].family === fam);
  const rest = ok.filter(k => CLASSES[k.classId].family !== fam);
  const team = [...mine, ...rest].slice(0, TEAM_MAX);
  // tanks and melee in front, ranged behind
  team.sort((a, b) => +(CLASSES[a.classId].range !== 'melee') - +(CLASSES[b.classId].range !== 'melee'));
  p.train.trialTeam = [0, 1, 2, 3, 4].map(i => team[i]?.uuid ?? null);
  p.train.trialFamily = fam;
}

function trialView(host: Host): HTMLElement {
  const p = host.p;
  const fams = trialFamilies();
  const fam = curFamily(p);
  if (!fam) return K.h('div.panel', {}, 'ยังไม่มีตระกูลที่อัญเชิญได้');
  const cleared = clearedOf(p, fam.id);
  const team = sheetKnights(p, p.train.trialTeam);
  const famN = familyCount(team.map(k => k.classId), fam.id);
  const crest = crestLevel(cleared);
  const stageRow = (n: number) => {
    const st = TRIAL_STAGES[n - 1];
    const done = n <= cleared, next = n === cleared + 1, locked = n > cleared + 1;
    const fc = firstClearReward(n);
    const why = locked ? undefined : trialBlock(p, fam.id, n);
    return K.h('div.tr-st' + (done ? '.clr' : next ? '.next' : '.lock') + (st.boss ? '.boss' : ''), {},
      K.h('i.tr-n', {}, st.boss ? K.h('img', { src: '/ui-art/node_boss.webp', alt: '' }) : n),
      K.h('div.tr-info', {},
        K.h('div', {}, K.h('b', {}, `ด่าน ${n} • ${st.name}`), ' ', K.h('span.dim', {}, `แนะนำ Lv.${st.level}+`), done ? K.h('span.tag.ok', {}, '✓ ผ่านแล้ว') : null),
        K.h('div.dim', {}, `ศัตรู: ${stageFoes(fam.id, st).join(', ')}`),
        K.h('div.loot', {},
          done ? K.h('span.dim', {}, 'ชนะซ้ำ:') : K.h('span.gold', {}, 'ผ่านครั้งแรก:'),
          done ? null : fc.fateStones ? K.amt('fateStones', fc.fateStones, 16) : null,
          done ? null : K.amt('expCrystals', fc.expCrystals, 16),
          done ? null : fc.crest ? K.h('span.gold', {}, `ตราตระกูล ${crestLevel(n)}`) : null,
          done || n !== STONE_TRIAL_STAGE ? null : K.h('span.amt', { title: 'หินตระกูล: อัญเชิญได้อัศวินตระกูลนี้แน่นอน' }, stoneIcon(fam.id, 18), K.h('b', {}, `หินตระกูล${fam.name} 1`)),
          done ? null : K.h('span.dim', {}, '• ทุกครั้งที่ชนะ:'),
          K.amt('gold', trialGold(st), 16), K.h('span', {}, `EXP ${trialExp(st)}/ทีม`))),
      locked ? K.h('span.dim.tr-lk', {}, `🔒 ผ่านด่าน ${n - 1} ก่อน`)
        : K.h('button' + (next ? '.primary' : ''), {
          disabled: !!why, title: why ?? '',
          onclick: () => host.exec('trialStart', { family: fam.id, n }, () => startTrial(p, fam.id, n), r => { if (!r.ok) return host.act(r); host.launchTraining(); }),
        }, done ? 'ท้าซ้ำ (ตรา 1)' : 'ท้าทาย (ฟรี)'));
  };
  const firstOpen = Math.min(TRIAL_STAGES.length, cleared + 1);
  const why = trialBlock(p, fam.id, firstOpen);
  return K.h('div', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'ทดสอบประจำตระกูล'),
      K.h('div.fgroup.tr-fams', {}, ...fams.map(f => K.fchip(f.id === fam.id, [`${f.icon} ${f.name} `, K.h('span.dim', {}, `${clearedOf(p, f.id)}/${TRIAL_STAGES.length}`)],
        // the family on screen is a view choice; offline it is also remembered in the save (online the server sets it when a trial starts)
        () => { ui.fam = f.id; if (!host.online) p.train.trialFamily = f.id; host.act(undefined); }))),
      K.h('div.tr-rules', {},
        K.h('div', {}, K.h('b', {}, 'กติกา'), ` ทีมไม่เกิน ${TEAM_MAX} คน ต้องเป็นตระกูล${fam.name}อย่างน้อย ${TRIAL_MIN_FAMILY} คน • ไม่มีใครตายหรือบาดเจ็บ • ด่านใหม่ท้าได้ฟรี ด่านที่ผ่านแล้วท้าซ้ำใช้ตราประลอง 1`),
        K.h('div', {}, K.h('b', {}, 'รางวัล'), ` ผ่านครั้งแรก: Fate Stone (ด่านคู่ และด่าน ${CREST_STAGES.join(', ')}) + EXP Crystal • ทุกครั้งที่ชนะ: Gold และ EXP ครึ่งหนึ่งของชั้นหอคอยระดับเดียวกัน`),
        K.h('div', {}, K.h('b', {}, 'ตราตระกูล'), ` ผ่านด่าน ${CREST_STAGES.join(' และ ')} ได้ตราตระกูลขั้นละ +${Math.round(CREST_PCT * 100)}% HP และพลังโจมตี ให้อัศวินตระกูล${fam.name}ทุกคน (ใช้ได้ทุกที่) • ตอนนี้ขั้น ${crest}/${CREST_STAGES.length}`))),
    K.h('div.tr-grid', {},
      K.h('div.panel.tr-team', {},
        K.h('h3', {}, `ทีมทดสอบ • ${fam.icon} ${fam.name} ${famN} คน (ขั้นต่ำ ${TRIAL_MIN_FAMILY})`),
        sheetView(host, 'trialTeam'),
        synRow(team.map(k => k.classId)),
        K.h('div.row', { style: 'margin-top:8px' },
          K.h('button', { onclick: () => editSheet(host, 'trialTeam', q => { autoTrialTeam(q, fam.id); }) }, '⚡ จัดทีมอัตโนมัติ'),
          K.h('button', { onclick: () => editSheet(host, 'trialTeam', q => { q.train.trialTeam = [null, null, null, null, null]; }) }, 'ล้างทีม')),
        why && cleared < TRIAL_STAGES.length ? K.h('div.why', {}, why) : null),
      K.h('div.panel.tr-ladder', {},
        K.h('h3', {}, `บันไดทดสอบ ${cleared}/${TRIAL_STAGES.length}`),
        ...TRIAL_STAGES.map(st => stageRow(st.n)))));
}

// ------------------------------------------------------------------ report
export function showTrainingReport(host: Host, rep: TrainingReport) {
  const h = K.h;
  const title = rep.kind === 'spar'
    ? (rep.winner === 'draw' ? 'เสมอ — หมดเวลา' : rep.winner === 'A' ? 'ทีมทองชนะ!' : 'ทีมแดงชนะ!')
    : rep.winner === 'A' ? `ผ่านด่าน ${rep.stage}!` : `ไม่ผ่านด่าน ${rep.stage}`;
  const fam = rep.family ? trialFamilies().find(f => f.id === rep.family) : undefined;
  const table = (side: 'A' | 'B') => {
    const rows = rep.rows.filter(r => r.side === side);
    if (!rows.length) return null;
    return h('table.odds.tr-tab', {},
      h('tr', {}, h('td', {}, h('b' + (side === 'A' ? '.gold' : '.red'), {}, rep.kind === 'trial' ? 'ทีมทดสอบ' : side === 'A' ? 'ทีมทอง' : 'ทีมแดง')), h('td', {}, 'ดาเมจ'), h('td', {}, 'ฮีล'), h('td', {}, 'ล้ม'), h('td', {}, 'EXP')),
      ...rows.map(r => h('tr', {},
        h('td', {}, `${r.standing ? '' : '✖ '}${r.name}`, ' ', h('span.dim', {}, CLASSES[r.classId]?.nameTh ?? '')),
        h('td', {}, r.dmg), h('td', {}, r.heal), h('td', {}, r.kills),
        h('td', {}, r.exp ? h('span.green', {}, `+${r.exp}${r.levelUp ? ` ▲Lv.${r.levelUp}` : ''}`) : '—'))));
  };
  host.openModal(() => h('div', {},
    h('h2', { style: `color:${rep.winner === 'B' && rep.kind === 'trial' ? 'var(--red)' : 'var(--gold)'}` }, title),
    h('div.dim', {}, rep.kind === 'spar' ? `ประลองในค่าย${rep.practice ? ' (ซ้อมเปล่า — ไม่ได้ EXP)' : ''} • ${rep.time} วินาที` : `ทดสอบประจำตระกูล${fam?.name ?? ''} • ${rep.time} วินาที`),
    h('div.green', { style: 'margin:4px 0 8px' }, 'ทุกคนกลับออกมาครบ HP เต็ม ไม่มีใครบาดเจ็บ'),
    rep.gold || rep.firstClear ? h('div.loot', {}, 'ได้: ', rep.gold ? K.amt('gold', rep.gold) : null,
      rep.firstClear?.fateStones ? K.amt('fateStones', rep.firstClear.fateStones) : null,
      rep.firstClear ? K.amt('expCrystals', rep.firstClear.expCrystals) : null) : null,
    rep.firstClear ? h('div.gold', {}, `รางวัลผ่านด่าน ${rep.stage} ครั้งแรก`) : null,
    stoneGain(rep.stone, '— ผ่านด่านสุดท้ายของทดสอบประจำตระกูลครั้งแรก'),
    rep.crestLevel ? h('div.gold', {}, `♜ ได้ตราตระกูล${fam?.name ?? ''} ขั้น ${rep.crestLevel}: อัศวินตระกูลนี้ทุกคน HP และพลังโจมตี +${Math.round(rep.crestLevel * CREST_PCT * 100)}%`) : null,
    rep.kind === 'trial' && rep.winner === 'B' ? h('div.dim', {}, 'ไม่เสียอะไร ลองจัดทีมใหม่หรือฝึกเลเวลแล้วกลับมาท้าใหม่') : null,
    h('div.tr-tabs', {}, table('A'), table('B')),
    h('div.row', { style: 'margin-top:12px' },
      h('button.primary.big', { onclick: () => { host.closeModal(); host.render(); } }, 'กลับลานฝึก'))), false);
}

// ------------------------------------------------------------------ awakening (knight detail sub-tab)
export function awakenView(host: Host, k: KnightRec): HTMLElement {
  const p = host.p;
  const h = K.h;
  const c = CLASSES[k.classId];
  const n = awakenOf(k);
  const step = nextAwaken(k);
  if (ui.awFor !== k.uuid) { ui.awFor = k.uuid; ui.awSel = undefined; ui.awAsk = false; }
  const mats = awakenMaterials(p, k.uuid);
  if (ui.awSel && !mats.some(m => m.uuid === ui.awSel)) ui.awSel = undefined;
  // before -> after of the next star, from the same Bonus the battles use
  const power = (stars: number) => {
    const was = k.awaken;
    k.awaken = stars;
    const b = bonusFor(p, k);
    k.awaken = was;
    const d = derive(k, b.stats);
    return { hp: Math.floor(d.maxHp * (1 + b.hpPct)), atk: Math.floor(d.patk * (1 + b.atkPct)), matk: Math.floor(d.matk * (1 + b.atkPct)),
      armor: Math.floor(d.armor * (1 + b.armorPct)), resist: Math.floor(d.resist * (1 + b.resistPct)), ult: b.ultPower ?? 0, en: b.startEnergy };
  };
  const ladder = h('div.aw-ladder', {}, ...AWAKEN_STEPS.map(s => h('div.aw-st' + (s.star <= n ? '.on' : s.star === n + 1 ? '.next' : '') + (s.special ? '.sp' : ''), {},
    h('b', {}, `✦${s.star}`), h('span', {}, s.text))));
  let next: HTMLElement;
  if (!step) next = h('div.gbox', {}, h('h4.gold', {}, `✦ ตื่นพลังครบ ${AWAKEN_MAX} ดาวแล้ว`), h('div.dim', {}, 'อัศวินตัวนี้ได้รับพลังจากการตื่นครบทุกขั้น'));
  else {
    const a = power(n), b = power(n + 1);
    const cmp = (label: string, x: number, y: number, suf = '') => h('div', {}, h('span.dim', {}, label), h('span', {}, `${x}${suf} → `, h(y > x ? 'b.green' : 'b', {}, `${y}${suf}`)));
    const why = awakenBlock(p, k.uuid, ui.awSel);
    const sel = ui.awSel ? knight(p, ui.awSel) : undefined;
    next = h('div.gbox.aw-next', {},
      h('h4', {}, `ขั้นถัดไป ✦${step.star}: `, h(step.special ? 'span.gold' : 'span', {}, step.text)),
      h('div.stats', {},
        cmp('HP', a.hp, b.hp), cmp('โจมตี', a.atk, b.atk), cmp('เวท', a.matk, b.matk), cmp('เกราะ', a.armor, b.armor), cmp('ต้านเวท', a.resist, b.resist),
        cmp('ท่าไม้ตาย', Math.round(a.ult * 100), Math.round(b.ult * 100), '%'), cmp('พลังเริ่มต้น', Math.round(a.en * 100), Math.round(b.en * 100), '%')),
      h('div.row', { style: 'margin-top:8px' }, h('span.dim', {}, 'ค่าใช้จ่าย'), K.cost('gold', step.gold, p.res.gold), step.fateStones ? K.cost('fateStones', step.fateStones, p.res.fateStones) : null,
        h('span.dim', {}, '+ อัศวินซ้ำ 1 ตัว')),
      h('h4', { style: 'margin-top:10px' }, `เลือก${c.nameTh}ที่จะดูดซับ (${mats.length})`),
      mats.length ? h('div.grid.aw-mats', {}, ...mats.map(m => {
        const gear = Object.values(m.gear).filter(Boolean).length;
        const card = host.knightCard(m, () => { if (m.locked) return host.toast(`${m.name} ถูกล็อกไว้ — ปลดล็อกก่อน`, true); ui.awSel = ui.awSel === m.uuid ? undefined : m.uuid; ui.awAsk = false; host.render(); },
          h('div.dim', {}, gear ? `อุปกรณ์ ${gear} ชิ้นจะกลับเข้าคลัง` : 'ไม่มีอุปกรณ์'));
        if (ui.awSel === m.uuid) card.classList.add('sel');
        return card;
      })) : h('div.dim', {}, `ยังไม่มี${c.nameTh}ตัวซ้ำ — อัญเชิญเพิ่มเพื่อใช้ตื่นพลัง`),
      sel && ui.awAsk && !why ? h('div.aw-ask', {},
        h('div', {}, `${k.name} ดูดซับ ${sel.name} (${RARITY_TH[sel.rarity]} Lv.${sel.level}) เพื่อตื่นพลัง ✦${step.star}? ${sel.name} จะหายไปถาวร อุปกรณ์ของเขากลับเข้าคลัง`),
        h('div.row', { style: 'margin-top:6px' },
          h('button.danger', { onclick: () => { ui.awSel = undefined; ui.awAsk = false; host.exec('awaken', { uuid: k.uuid, mat: sel.uuid }, () => awaken(p, k.uuid, sel.uuid)); } }, 'ยืนยันตื่นพลัง'),
          h('button', { onclick: () => { ui.awAsk = false; host.render(); } }, 'ยกเลิก')))
        : h('div.row', { style: 'margin-top:10px' },
          h('button.primary', { disabled: !sel || !!why, title: why ?? '', onclick: () => { ui.awAsk = true; host.render(); } },
            sel ? `ดูดซับ ${sel.name} → ✦${step.star}` : 'เลือกอัศวินที่จะดูดซับก่อน'),
          why && (sel || !mats.length) ? h('span.why', {}, why) : null));
  }
  return h('div.guide.aw', {},
    h('div.gbox', {},
      h('h4', {}, `✦ ตื่นด้วยพลังซ้ำ ${n}/${AWAKEN_MAX}`),
      ladder,
      h('div.dim', { style: 'margin-top:6px' },
        `ดูดซับ${c.nameTh}ตัวซ้ำ (อาชีพเดียวกัน ระดับความหายากใดก็ได้) เพื่อเพิ่ม 1 ดาว สูงสุด ${AWAKEN_MAX} • ตัวที่ถูกดูดซับหายไปถาวร เลเวลและ EXP ของมันหายไป ไม่ได้ Legacy Soul • อุปกรณ์ที่มันใส่อยู่กลับเข้าคลัง • ตัวที่ล็อกไว้ใช้ไม่ได้ • ตื่นครบ ${AWAKEN_MAX} ดาวมีค่าราวหนึ่งระดับความหายาก`)),
    next);
}
