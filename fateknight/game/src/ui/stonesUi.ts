/**
 * หินตระกูล (family stones) UI: the stone list (summon tab section + the top bar's single combined chip),
 * the exchange dialog and the reward line. Rules live in game/stones.ts; app.ts hands over its DOM
 * helper once (initStonesUi) and passes itself as the host, so this module never imports app.ts.
 */
import './stones.css';
import { CLASSES } from '../core/data';
import type { Profile, Result } from '../game/profile';
import {
  exchangeBlock, exchangeStones, familyPool, STONE_BOSS_REPEAT_CHANCE, STONE_EXCHANGE_IN, STONE_RULE, STONE_TRIAL_STAGE, stoneFamilies, stoneName, stonesOf,
  totalStones,
} from '../game/stones';
import { stoneImg } from './forgeArt';

type Child = Node | string | number | false | null | undefined;
type H = (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
let h: H;
export function initStonesUi(kit: { h: H }) { h = kit.h; }

export interface StoneHost {
  p: Profile;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  confirm(text: string, yes: () => void): void;
  act(r: Result | string | undefined, okMsg?: string): void;
  toast(msg: string, bad?: boolean): void;
  render(): void;
  /** use one stone of the family: summon + ceremony (app.ts) */
  stoneSummon(family: string): void;
}

export const stoneIcon = (family: string, size = 40) =>
  h('img.stonei', { src: stoneImg(family), alt: stoneName(family), title: stoneName(family), draggable: 'false', style: `width:${size}px;height:${size}px` });

/** families in list order: owned first (most first), then the collection-book order */
function ordered(p: Profile) {
  const fams = stoneFamilies();
  return fams.map((f, i) => ({ f, n: stonesOf(p, f.id), i })).sort((a, b) => (b.n > 0 ? 1 : 0) - (a.n > 0 ? 1 : 0) || b.n - a.n || a.i - b.i);
}

/** the top bar: one compact chip with the total, only once the player owns a stone */
export function stoneChip(host: StoneHost): HTMLElement | null {
  const p = host.p, n = totalStones(p);
  if (!n) return null;
  const top = ordered(p)[0].f.id;
  return h('button.chip.st-chip', { title: 'หินตระกูล — แตะเพื่อดูทั้งหมด', onclick: () => showStones(host) }, stoneIcon(top, 20), h('b', {}, n));
}

/** the summon tab's entry: a button that opens the stone list */
export function stoneButton(host: StoneHost): HTMLElement {
  const n = totalStones(host.p);
  return h('button.st-open' + (n ? '.has' : ''), { title: 'อัญเชิญด้วยหินตระกูล', onclick: () => showStones(host) },
    stoneIcon(n ? ordered(host.p)[0].f.id : 'holy', 18), `หินตระกูล ${n}`);
}

const sourcesLine = () => h('div.st-src.dim', {},
  `ได้จาก: ผ่านด่าน ${STONE_TRIAL_STAGE} ของทดสอบประจำตระกูลครั้งแรก (หินตระกูลนั้น) • พิชิตบอสใหญ่แต่ละชั้น (10, 20, 30 …) ครั้งแรก (สุ่มตระกูล) • ชนะบอสใหญ่ซ้ำ มีโอกาส ${Math.round(STONE_BOSS_REPEAT_CHANCE * 100)}%`);

/** the list: 18 families with counts, owned first; tap one to summon with it */
export function showStones(host: StoneHost) {
  host.openModal(() => {
    const p = host.p;
    const free = p.rosterCap - p.roster.length;
    const why = p.run ? 'ใช้ได้เมื่อกลับฐาน (ระหว่างปีนหอคอยอัญเชิญไม่ได้)' : free < 1 ? `ค่ายอัศวินเต็ม (${p.roster.length}/${p.rosterCap}) — ปลดประจำการหรือขยายค่ายก่อน` : undefined;
    const total = totalStones(p);
    const tile = ({ f, n }: { f: ReturnType<typeof stoneFamilies>[number]; n: number }) =>
      h('button.st-tile' + (n ? '.own' : '.none'), {
        title: `${stoneName(f.id)} — อัศวินที่อาจได้: ${familyPool(f.id).map(c => CLASSES[c].nameTh).join(', ')}`,
        onclick: () => {
          if (!n) return host.toast(`ยังไม่มี${stoneName(f.id)}`, true);
          if (why) return host.toast(why, true);
          host.confirm(`ใช้${stoneName(f.id)} 1 ก้อน (มี ${n}) อัญเชิญอัศวินตระกูล${f.name} 1 คน? — ${STONE_RULE}`, () => host.stoneSummon(f.id));
        },
      }, stoneIcon(f.id, 44), h('span.st-nm', {}, f.name), h('b.st-n', {}, `×${n}`));
    return h('div.st-box', {},
      h('h2', {}, 'หินตระกูล'),
      h('div.st-rule', {}, STONE_RULE),
      h('div.dim.st-sub', {}, 'หิน 1 ก้อน = อัญเชิญ 1 ครั้ง ได้อัศวินของตระกูลนั้นแน่นอน (สุ่มเท่ากันทุกคลาสในตระกูล) • ระดับความหายากใช้อัตราเดียวกับการอัญเชิญปกติ และนับรอบการันตีมหากาพย์/ตำนานร่วมกัน'),
      why ? h('div.st-why', {}, why) : null,
      h('div.st-grid', {}, ...ordered(p).map(tile)),
      h('div.st-foot', {},
        h('button', { disabled: total < STONE_EXCHANGE_IN || !!p.run, title: p.run ? 'กลับฐานก่อน' : total < STONE_EXCHANGE_IN ? `ต้องมีหินอย่างน้อย ${STONE_EXCHANGE_IN} ก้อน` : '',
          onclick: () => showExchange(host) }, `แลกหิน ${STONE_EXCHANGE_IN} → 1`),
        h('span.dim', {}, `รวม ${total} ก้อน`)),
      sourcesLine());
  });
}

/** exchange: pick STONE_EXCHANGE_IN stones of any mix, pick the family wanted, confirm */
export function showExchange(host: StoneHost) {
  const give: string[] = [];
  let target: string | undefined;
  const fams = stoneFamilies();
  const nameOf = (id: string) => fams.find(f => f.id === id)?.name ?? id;
  const build = () => {
    const p = host.p;
    const left = (id: string) => stonesOf(p, id) - give.filter(x => x === id).length;
    const slots = Array.from({ length: STONE_EXCHANGE_IN }, (_, i) => give[i]
      ? h('button.st-slot.on', { title: 'แตะเพื่อเอาออก', onclick: () => { give.splice(i, 1); refresh(); } }, stoneIcon(give[i], 36), h('span', {}, nameOf(give[i])))
      : h('div.st-slot', {}, h('span.dim', {}, 'ว่าง')));
    const owned = fams.filter(f => stonesOf(p, f.id) > 0);
    const why = exchangeBlock(p, give, target ?? '');
    return h('div.st-box', {},
      h('h2', {}, `แลกหินตระกูล ${STONE_EXCHANGE_IN} → 1`),
      h('div.dim', {}, `ใช้หินตระกูลใดก็ได้ ${STONE_EXCHANGE_IN} ก้อน (ผสมกันได้) แลกหินของตระกูลที่เลือก 1 ก้อน • หินที่นำมาแลกต้องไม่ใช่ตระกูลที่ต้องการ`),
      h('div.st-h', {}, '1. เลือกหินที่จะใช้แลก'),
      h('div.st-slots', {}, ...slots),
      h('div.st-grid.small', {}, ...owned.map(f => {
        const n = left(f.id);
        return h('button.st-tile' + (n > 0 ? '.own' : '.none'), {
          disabled: n <= 0 || give.length >= STONE_EXCHANGE_IN || f.id === target,
          onclick: () => { give.push(f.id); refresh(); },
        }, stoneIcon(f.id, 34), h('span.st-nm', {}, f.name), h('b.st-n', {}, `×${n}`));
      })),
      h('div.st-h', {}, '2. เลือกตระกูลที่ต้องการ'),
      h('div.st-grid.small', {}, ...fams.map(f => h('button.st-tile.pick' + (target === f.id ? '.sel' : ''), {
        disabled: give.includes(f.id),
        onclick: () => { target = f.id; refresh(); },
      }, stoneIcon(f.id, 34), h('span.st-nm', {}, f.name)))),
      h('div.st-why', {}, why ?? `พร้อมแลก: ${give.map(nameOf).join(' + ')} → ${stoneName(target!)}`),
      h('div.row', { style: 'margin-top:8px' },
        h('button.primary', {
          disabled: !!why,
          onclick: () => host.confirm(`แลก ${give.map(x => stoneName(x)).join(', ')} (รวม ${STONE_EXCHANGE_IN} ก้อน) เป็น${stoneName(target!)} 1 ก้อน? — ย้อนกลับไม่ได้`, () => {
            const r = exchangeStones(host.p, give, target!);
            host.act(r);
            if (r.ok) showStones(host);
          }),
        }, 'แลก'),
        h('button', { onclick: () => showStones(host) }, 'กลับ')));
  };
  // first open, then re-render in place (render() refreshes the open modal and keeps its scroll)
  const refresh = () => host.render();
  host.openModal(build);
}

/** reward popup line: "ได้รับหินตระกูลX 1 ก้อน" */
export const stoneGain = (family: string | undefined, note = '') => family
  ? h('div.st-gain', {}, stoneIcon(family, 28), h('b', {}, `ได้รับ${stoneName(family)} 1 ก้อน`), note ? h('span.dim', {}, ` ${note}`) : null)
  : null;
