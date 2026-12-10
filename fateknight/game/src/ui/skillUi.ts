/**
 * หน้าสกิล (skill page) of the knight modal and the collection book: the skill and the ultimate with the
 * real numbers (core/skillsheet.ts) and a preview button that plays the skill in the battle scene
 * (core/preview.ts). Like trainingUi.ts it takes app.ts's DOM helpers once and never imports app.ts.
 */
import { CLASSES } from '../core/data';
import type { PartyMember } from '../core/battle';
import { rollKnight, type KnightInstance } from '../core/knight';
import { Rng, seedState } from '../core/rng';
import { sheetUnit, skillSheet, type SkillSheet } from '../core/skillsheet';
import type { PreviewWhich } from '../core/preview';
import { bonusFor, type KnightRec, type Profile, type Resources, type Result } from '../game/profile';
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

/** the whole page: both skills of the knight `k` (owned or a reference) */
export function skillsView(host: SkillHost, k: KnightInstance, back: () => void, owned = true): HTMLElement {
  const h = K.h;
  const m = memberOf(owned ? host.p : undefined, k);
  const u = sheetUnit(m);
  const [sid, uid] = CLASSES[k.classId].skills;
  return h('div.sk-page', {},
    h('div.dim.sk-note', {}, owned
      ? `ตัวเลขคำนวณจากค่าพลังปัจจุบันของอัศวินตัวนี้ (เลเวล อุปกรณ์ Fate ตื่นพลัง ความหายาก) ด้วยสูตรเดียวกับในการต่อสู้ • ดาเมจคิดก่อนหักเกราะ/ต้านเวทของเป้า • ยังไม่รวมโบนัสตระกูลในทีม`
      : 'ตัวอย่างตัวเลขของอัศวินระดับธรรมดา Lv.1 (ค่าสุ่มกลาง ไม่มีอุปกรณ์) • ของจริงแรงขึ้นตามเลเวล ความหายาก และอุปกรณ์'),
    h('div.sk-grid', {},
      skillCard(host, m, 'skill', skillSheet(u, sid), back),
      skillCard(host, m, 'ult', skillSheet(u, uid), back)));
}
