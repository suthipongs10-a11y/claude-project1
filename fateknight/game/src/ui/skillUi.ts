/**
 * หน้าสกิล (skill page) of the knight modal and the collection book: the skill and the ultimate with the
 * real numbers (core/skillsheet.ts) and a preview button that plays the skill in the battle scene
 * (core/preview.ts), plus the skill levels and branch cards of core/skilltree.ts for owned knights.
 * Like trainingUi.ts it takes app.ts's DOM helpers once and never imports app.ts.
 */
import { CLASSES, SKILLS } from '../core/data';
import type { PartyMember } from '../core/battle';
import { rollKnight, type KnightInstance, type SkillProg } from '../core/knight';
import { Rng, seedState } from '../core/rng';
import { sheetUnit, skillSheet, type SkillSheet } from '../core/skillsheet';
import type { PreviewWhich } from '../core/preview';
import {
  branchesAt, BRANCH_LEVELS, hasTree, LV_STEP, picksOf, resetCost, SKILL_COST, SKILL_LV_MAX, trackOf, TREE_FAMILIES, type BranchChoice, type Node as TreeNode, type TrackKey,
} from '../core/skilltree';
import { DEX_FAMILIES } from '../core/dex';
import { bonusFor, skillBlock, skillPick, skillReset, skillUpgrade, type KnightRec, type Profile, type Resources, type Result } from '../game/profile';
import { stoneName, stonesOf } from '../game/stones';
import { emblemOf, emblemUrl, EMBLEM_SIZE } from '../scenes/branchMap';
import { ico } from './icons';
import './skills.css';

type Child = Node | string | number | false | null | undefined;
type ResKey = keyof Resources;
export interface SkillKit {
  h: (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
  res: (k: ResKey, size?: number) => HTMLElement;
  cost: (k: ResKey, need: number, have: number) => HTMLElement;
}
export interface SkillHost {
  p: Profile;
  toast(msg: string, bad?: boolean): void;
  act(r: Result | string | undefined, okMsg?: string): void;
  /** change the profile: offline `local()` runs here; online the server runs the same game function as command `cmd` (app.ts exec) */
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
  render(): void;
  /** play a preview of `which` for this battle member; `back` reopens the page afterwards */
  previewSkill(member: PartyMember, which: PreviewWhich, back: () => void): void;
}

let K: SkillKit;
export const initSkillUi = (kit: SkillKit) => { K = kit; };

/** a reference knight for the collection book (classes nobody owns): Lv.1 Common with even rolls */
export function refKnight(classId: string): KnightInstance {
  const k = rollKnight(new Rng(seedState(`ref-${classId}`)), classId, `ref-${classId}`, 0, 1);
  for (const s of Object.keys(k.rolls)) (k.rolls as Record<string, number>)[s] = 1;
  k.growth = 'C';
  return k;
}

/** the battle member a page shows: an owned knight with its gear / Fate / awakening, or a reference knight */
export function memberOf(p: Profile | undefined, k: KnightInstance): PartyMember {
  const own = p && (k as KnightRec).gear ? (k as KnightRec) : undefined;
  return { knight: k, slot: 0, bonus: own ? bonusFor(p!, own) : undefined };
}

/** one skill card: name, timing, target, effect lines with numbers, preview button, `extra` below */
export function skillCard(host: SkillHost, m: PartyMember, which: PreviewWhich, sheet: SkillSheet, back: () => void, extra?: Child): HTMLElement {
  const h = K.h;
  const classId = m.knight.classId;
  return h('div.sk-card' + (sheet.ultimate ? '.ult' : ''), {},
    h('div.sk-head', {},
      ico(classId, 40, sheet.ultimate ? 'ult' : 'sk'),
      h('div.sk-nm', {},
        h('div', {}, h('b', {}, sheet.nameTh), ' ', h('span.sk-kind', {}, sheet.ultimate ? 'ท่าไม้ตาย' : 'สกิล')),
        h('div.dim.sk-en', {}, sheet.def.name))),
    h('div.sk-timing', {}, ...sheet.timing.map(t => h('span', {}, t))),
    h('div.sk-tgt', {}, h('span.dim', {}, 'เป้าหมาย: '), sheet.target),
    h('ul.sk-lines', {}, ...sheet.lines.map(l => h('li', {}, l.text, l.num ? h('span.sk-num', {}, l.num) : null))),
    h('div.sk-foot', {},
      h('button.sk-pv', { onclick: () => host.previewSkill(m, which, back) }, '▶ ดูตัวอย่าง')),
    extra ?? null);
}

// ------------------------------------------------------------------ skill levels and branches (core/skilltree.ts)
/** the branch's painted emblem (scenes/branchMap.ts), the same picture the battle plays */
function emblem(classId: string, which: PreviewWhich, ch: BranchChoice, size: number): HTMLElement | null {
  const key = emblemOf(ch.key, SKILLS[CLASSES[classId].skills[which === 'skill' ? 0 : 1]]);
  if (!key || !EMBLEM_SIZE[key]) return null;
  return K.h('span.br-em', { style: `width:${size}px;height:${size}px` }, K.h('img', { src: emblemUrl(key), alt: '', loading: 'lazy', draggable: false }));
}

const TRACK: Record<PreviewWhich, TrackKey> = { skill: 's', ult: 'u' };
/** the families with skill trees, in Thai, for the coming-soon note: "นักรบ ผู้พิทักษ์ ... และธาตุ" */
export function openFamilies(): string {
  const th = TREE_FAMILIES.map(f => DEX_FAMILIES.find(([id]) => id === f)?.[1] ?? f);
  return th.length > 1 ? `${th.slice(0, -1).join(' ')} และ${th[th.length - 1]}` : th.join('');
}
const ui = { open: undefined as string | undefined };

/** the same knight with one track's progress replaced (what a branch card shows and previews) */
function withTrack(k: KnightInstance, t: TrackKey, lv: number, node?: TreeNode, b?: 'A' | 'B' | null): KnightInstance {
  const tr = { ...trackOf(k, t), lv };
  if (node && b) tr[node === 3 ? 'b3' : 'b5'] = b;
  else if (node) delete tr[node === 3 ? 'b3' : 'b5'];
  const sk: SkillProg = { ...(k.sk ?? {}), [t]: tr };
  return { ...k, sk } as KnightInstance;
}

/** badge on knight cards: skill / ultimate levels with the branch picks (A gold, B blue) */
export function skillBadge(k: KnightInstance, cls = ''): HTMLElement | null {
  if (!hasTree(k.classId)) return null;
  const s = trackOf(k, 's'), u = trackOf(k, 'u');
  if (s.lv <= 1 && u.lv <= 1) return null;
  const h = K.h;
  const names: string[] = [];
  const part = (label: string, t: TrackKey) => {
    const tr = trackOf(k, t);
    const picks = BRANCH_LEVELS.map(node => {
      const b = node === 3 ? tr.b3 : tr.b5;
      if (!b) return null;
      names.push(`${label} Lv.${node}: ${branchesAt(k.classId, t, node)![b === 'A' ? 0 : 1].nameTh}`);
      return h(`i.skb-${b.toLowerCase()}`, {}, b);
    });
    return h('span', {}, `${label}${tr.lv}`, ...picks);
  };
  return h('span.skb' + cls, { title: `ระดับสกิล ${s.lv}/${SKILL_LV_MAX} • ท่าไม้ตาย ${u.lv}/${SKILL_LV_MAX}${names.length ? '\n' + names.join('\n') : ''}` },
    part('ส', 's'), part('ม', 'u'));
}

/** one branch option: name, behaviour, the resulting skill with real numbers (changed lines lit), preview + pick */
function branchCard(host: SkillHost, k: KnightRec, which: PreviewWhich, node: TreeNode, ch: BranchChoice, b: 'A' | 'B', state: 'pick' | 'locked' | 'chosen' | 'other', back: () => void): HTMLElement {
  const h = K.h;
  const t = TRACK[which];
  const lv = Math.max(trackOf(k, t).lv, node);
  const hk = withTrack(k, t, lv, node, b);
  const hm = memberOf(host.p, hk);
  const id = CLASSES[k.classId].skills[which === 'skill' ? 0 : 1];
  const sh = skillSheet(sheetUnit(hm), id);
  // lines this branch adds or changes, against the same level without it
  const now = skillSheet(sheetUnit(memberOf(host.p, withTrack(k, t, lv, node, null))), id).lines.map(l => l.text);
  const lines = sh.lines.map(l => ({ ...l, fresh: !now.includes(l.text) }));
  return h(`div.br-card.br-${b.toLowerCase()}.${state}`, {},
    h('div.br-head', {}, emblem(k.classId, which, ch, 50),
      h('div.br-hn', {}, h('div', {}, h('span.br-tag', {}, b), state === 'chosen' ? h('span.br-on', {}, ' ✔ เลือกแล้ว') : null), h('b', {}, ch.nameTh))),
    h('div.br-desc', {}, ch.desc),
    h('ul.sk-lines.br-lines', {}, ...lines.map(l => h('li' + (l.fresh ? '.fresh' : ''), {}, l.text, l.num ? h('span.sk-num', {}, l.num) : null))),
    h('div.sk-foot', {},
      h('button.sk-pv', { onclick: () => host.previewSkill(hm, which, back) }, '▶ ดูตัวอย่าง'),
      state === 'pick' ? h('button.primary', { onclick: () => host.exec('skillPick', { uuid: k.uuid, track: t, node, branch: b }, () => skillPick(host.p, k.uuid, t, node, b)) }, 'เลือกทางนี้') : null));
}

/** level, upgrade button and the two branch nodes under one skill card */
function treePanel(host: SkillHost, k: KnightRec, which: PreviewWhich, back: () => void): HTMLElement {
  const h = K.h, p = host.p;
  const t = TRACK[which];
  const tr = trackOf(k, t);
  const block = skillBlock(p, k, t);
  const c = SKILL_COST[tr.lv + 1];
  const fam = CLASSES[k.classId]?.family ?? '';
  const pips = h('span.sk-pips', {}, ...Array.from({ length: SKILL_LV_MAX }, (_, i) => h('i' + (i < tr.lv ? '.on' : '') + (i === 2 || i === 4 ? '.node' : ''), {})));
  const up = tr.lv >= SKILL_LV_MAX ? h('span.gold', {}, 'เลเวลสูงสุด')
    : h('div.sk-up', {},
      h('button.primary', { disabled: !!block, title: block ?? '', onclick: () => host.exec('skillUpgrade', { uuid: k.uuid, track: t }, () => skillUpgrade(p, k.uuid, t)) }, `อัปเป็น Lv.${tr.lv + 1}`),
      K.cost('gold', c.gold, p.res.gold),
      c.fateStones ? K.cost('fateStones', c.fateStones, p.res.fateStones) : null,
      c.bossCore ? K.cost('bossCore', c.bossCore, p.res.bossCore) : null,
      c.familyStone ? h('span.sk-fstone' + (stonesOf(p, fam) >= c.familyStone ? '' : '.bad'), {}, `${stoneName(fam)} ${stonesOf(p, fam)}/${c.familyStone}`) : null,
      block && block !== 'เลือกทางแยกก่อน' ? h('span.dim', {}, block) : null);
  const nodes = BRANCH_LEVELS.map(node => {
    const pair = branchesAt(k.classId, t, node)!;
    const picked = node === 3 ? tr.b3 : tr.b5;
    const key = `${k.uuid}:${t}${node}`;
    const pending = tr.lv >= node && !picked;
    if (picked && ui.open !== key) {
      const ch = pair[picked === 'A' ? 0 : 1];
      return h('div.br-chosen', {},
        emblem(k.classId, which, ch, 30), h('span.dim', {}, `Lv.${node} `), h(`span.br-tag.br-${picked.toLowerCase()}`, {}, picked), ' ', h('b', {}, ch.nameTh),
        h('span.dim.br-short', {}, ` — ${ch.desc}`),
        h('button.link', { onclick: () => { ui.open = key; host.render(); } }, 'เทียบ'));
    }
    if (!pending && !picked && ui.open !== key) {
      return h('div.br-chosen.locked', {},
        h('span.dim', {}, `ทางแยก Lv.${node}: `), h('b', {}, pair[0].nameTh), h('span.dim', {}, ' หรือ '), h('b', {}, pair[1].nameTh),
        h('button.link', { onclick: () => { ui.open = key; host.render(); } }, 'ดูรายละเอียด'));
    }
    const state = (b: 'A' | 'B') => (picked ? (picked === b ? 'chosen' : 'other') : pending ? 'pick' : 'locked') as 'pick' | 'locked' | 'chosen' | 'other';
    return h('div.br-node' + (pending ? '.pending' : ''), {},
      h('div.br-title', {}, pending ? h('b.gold', {}, `เลือกทางแยก Lv.${node} (เลือกได้ 1 ทาง)`) : h('span', {}, `ทางแยก Lv.${node}${picked ? '' : ' — ถึง Lv.' + node + ' แล้วจึงเลือกได้'}`),
        !pending ? h('button.link', { onclick: () => { ui.open = undefined; host.render(); } }, 'ย่อ') : null),
      h('div.br-grid', {}, branchCard(host, k, which, node, pair[0], 'A', state('A'), back), branchCard(host, k, which, node, pair[1], 'B', state('B'), back)));
  });
  return h('div.sk-tree', {},
    h('div.sk-lv', {}, h('b', {}, `Lv.${tr.lv}`), pips, h('span.dim', {}, `พลังสกิล +${Math.round(LV_STEP * 100 * (tr.lv - 1))}%`)),
    up, ...nodes);
}

/** the whole page: both skills of the knight `k` (owned or a reference) */
export function skillsView(host: SkillHost, k: KnightInstance, back: () => void, owned = true): HTMLElement {
  const h = K.h;
  const m = memberOf(owned ? host.p : undefined, k);
  const u = sheetUnit(m);
  const [sid, uid] = CLASSES[k.classId].skills;
  const tree = hasTree(k.classId);
  const rec = owned && (k as KnightRec).gear ? (k as KnightRec) : undefined;
  // a summoner of Legendary rarity or ★3 awakening casts its ultimate with the extra legend (ClassDef.ultX)
  const ss = skillSheet(u, sid), us = skillSheet(u, u.ultimate && u.ultimate === CLASSES[k.classId].ultX ? u.ultimate : uid);
  const n = rec ? picksOf(rec) : 0;
  const rc = rec ? resetCost(n, rec.skResets ?? 0) : 0;
  return h('div.sk-page', {},
    h('div.dim.sk-note', {}, owned
      ? `ตัวเลขคำนวณจากค่าพลังปัจจุบันของอัศวินตัวนี้ (เลเวล อุปกรณ์ Fate ตื่นพลัง ความหายาก ระดับสกิลและทางแยก) ด้วยสูตรเดียวกับในการต่อสู้ • ดาเมจคิดก่อนหักเกราะ/ต้านเวทของเป้า • ยังไม่รวมโบนัสตระกูลในทีม`
      : 'ตัวอย่างตัวเลขของอัศวินระดับธรรมดา Lv.1 (ค่าสุ่มกลาง ไม่มีอุปกรณ์) • ของจริงแรงขึ้นตามเลเวล ความหายาก และอุปกรณ์'),
    !tree ? h('div.sk-soon', {}, '✦ อัปเกรดสกิลและทางแยก: ', h('b', {}, 'เร็ว ๆ นี้'), h('span.dim', {}, ` (เปิดแล้วสำหรับตระกูล${openFamilies()})`))
      : !rec ? h('div.sk-soon', {}, '✦ อัศวินตระกูลนี้อัปเกรดสกิลได้ถึง Lv.5 และเลือกทางแยกที่ Lv.3 / Lv.5 — เมื่อมีอัศวินตัวนี้ในค่าย')
      : null,
    h('div.sk-grid', {},
      skillCard(host, m, 'skill', ss, back, rec && tree ? treePanel(host, rec, 'skill', back) : undefined),
      skillCard(host, m, 'ult', us, back, rec && tree ? treePanel(host, rec, 'ult', back) : undefined)),
    rec && tree && n ? h('div.sk-reset', {},
      h('button', { onclick: () => host.exec('skillReset', { uuid: rec.uuid }, () => skillReset(host.p, rec.uuid)) }, 'รีเซ็ตทางแยกทั้งหมด'),
      rc ? K.cost('gold', rc, host.p.res.gold) : h('span.green', {}, 'ครั้งแรกฟรี'),
      h('span.dim', {}, ' • เลเวลสกิลคงเดิม เลือกทางแยกใหม่ได้ทันที')) : null);
}
