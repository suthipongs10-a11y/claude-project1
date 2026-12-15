/**
 * หินตระกูล (family stones) + หินระดับ (rarity stones) UI: one stone screen with two sections (summon tab
 * entry + the top bar's single combined chip), the family exchange dialog and the reward lines. Rules live in game/stones.ts; app.ts hands over its DOM
 * helper once (initStonesUi) and passes itself as the host, so this module never imports app.ts.
 */
import './stones.css';
import { CLASSES } from '../core/data';
import { campCap, type Profile, type Result } from '../game/profile';
import {
  exchangeBlock, exchangeStones, familyPool, STONE_BOSS_REPEAT_CHANCE, STONE_EXCHANGE_IN, STONE_RULE, STONE_TRIAL_STAGE, stoneFamilies, stoneName, stonesOf,
  totalStones,
} from '../game/stones';
import {
  isRarityStone, rarityStoneArt, rarityStoneName, rarityStonesOf, RSTONE_BOSS_FLOOR, RSTONE_BOSS_RARITY, RSTONE_COL, RSTONE_NO_EXCHANGE, RSTONE_RARITIES,
  RSTONE_RULE, RSTONE_TOP_NOTE, totalRarityStones,
} from '../game/rarityStones';
import { pickStoneName, pickStonesOf, PICK_NOTE, PICK_RARITIES, PICK_RULE, totalPickStones } from '../game/pickStones';
import { RARITY_ODDS, SUMMON_POOL } from '../core/meta';
import { RARITY_TH } from '../core/knight';
import { rarityStoneImg, stoneImg } from './forgeArt';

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
  /** change the profile: offline `local()` runs here; online the server runs the same game function as command `cmd` (app.ts exec) */
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
  toast(msg: string, bad?: boolean): void;
  render(): void;
  /** use one stone of the family: summon + ceremony (app.ts) */
  stoneSummon(family: string): void;
  /** use one rarity stone: summon + the normal ceremony of that rarity (app.ts) */
  rarityStoneSummon(rarity: number): void;
  /** use one family-pick stone of `rarity` on the family the player chose: summon + ceremony (app.ts) */
  pickStoneSummon(rarity: number, family: string): void;
}

/** which section of the stone screen is open (kept while the app runs) */
let section: 'fam' | 'rar' | 'pick' | undefined;
/** the pick-stone screen: the rarity and family picked so far (kept while the app runs) */
let pickR: number | undefined, pickF: string | undefined;

export const stoneIcon = (family: string, size = 40) =>
  h('img.stonei', { src: stoneImg(family), alt: stoneName(family), title: stoneName(family), draggable: 'false', style: `width:${size}px;height:${size}px` });

/** families in list order: owned first (most first), then the collection-book order */
function ordered(p: Profile) {
  const fams = stoneFamilies();
  return fams.map((f, i) => ({ f, n: stonesOf(p, f.id), i })).sort((a, b) => (b.n > 0 ? 1 : 0) - (a.n > 0 ? 1 : 0) || b.n - a.n || a.i - b.i);
}

export const rarityStoneIcon = (rarity: number, size = 40) =>
  h('img.stonei', { src: rarityStoneImg(rarityStoneArt(rarity)), alt: rarityStoneName(rarity), title: rarityStoneName(rarity), draggable: 'false', style: `width:${size}px;height:${size}px` });

/** the highest rarity stone owned (undefined = none) */
const topRarity = (p: Profile) => [...RSTONE_RARITIES].reverse().find(r => rarityStonesOf(p, r) > 0);
/** family stones and rarity stones are counted apart everywhere: one mixed total hid which kind was left */
const famIcon = (p: Profile, size: number) => stoneIcon(totalStones(p) ? ordered(p)[0].f.id : 'holy', size);
const kindParts = (p: Profile, size: number, short: boolean) => {
  const nf = totalStones(p), nr = totalRarityStones(p), top = topRarity(p), np = totalPickStones(p);
  return [
    nf ? h('span.st-kind', {}, famIcon(p, size), h('b', {}, short ? `${nf}` : `ตระกูล ${nf}`)) : null,
    nr && top !== undefined ? h('span.st-kind', { style: `color:${RSTONE_COL[top]}` }, rarityStoneIcon(top, size), h('b', {}, short ? `${nr}` : `ระดับ ${nr}`)) : null,
    np ? h('span.st-kind.pk', { style: `color:${RSTONE_COL[PICK_RARITIES.find(r => pickStonesOf(p, r) > 0) ?? 5]}` }, pickStoneIcon(PICK_RARITIES.find(r => pickStonesOf(p, r) > 0) ?? 5, size), h('b', {}, short ? `${np}` : `เลือก ${np}`)) : null,
  ];
};
/** every rarity stone held, by tier ("ตำนาน 1, มหากาพย์ 2") */
const rarityList = (p: Profile) => [...RSTONE_RARITIES].reverse().filter(r => rarityStonesOf(p, r) > 0).map(r => `${RARITY_TH[r]} ${rarityStonesOf(p, r)}`).join(', ');
const kindTitle = (p: Profile) => `หินตระกูล ${totalStones(p)} ก้อน • หินระดับ ${totalRarityStones(p)} ก้อน${totalRarityStones(p) ? ` (${rarityList(p)})` : ''}${totalPickStones(p) ? ` • หินเลือกตระกูล ${totalPickStones(p)} ก้อน` : ''} — แตะเพื่อดูทั้งหมด`;

/** the icon of a family-pick stone: the rarity stone's picture with a ring (it is a rarity stone you aim at a family) */
export const pickStoneIcon = (rarity: number, size = 40) =>
  h('span.pkicon', { title: pickStoneName(rarity), style: `width:${size}px;height:${size}px;--rc:${RSTONE_COL[rarity]}` }, rarityStoneIcon(rarity, Math.round(size * 0.8)));

/** the top bar: one chip with the two kinds counted apart, only once the player owns a stone */
export function stoneChip(host: StoneHost): HTMLElement | null {
  const p = host.p;
  if (!totalStones(p) && !totalRarityStones(p) && !totalPickStones(p)) return null;
  return h('button.chip.st-chip', { title: kindTitle(p), onclick: () => showStones(host, 'auto') }, ...kindParts(p, 20, true));
}

/** the summon tab's entry: a button that opens the stone screen */
export function stoneButton(host: StoneHost): HTMLElement {
  const p = host.p, n = totalStones(p) + totalRarityStones(p) + totalPickStones(p);
  return h('button.st-open' + (n ? '.has' : ''), { title: n ? kindTitle(p) : 'อัญเชิญด้วยหินตระกูล / หินระดับ', onclick: () => showStones(host, 'auto') },
    ...(n ? [h('span', {}, 'หิน'), ...kindParts(p, 18, false)] : [famIcon(p, 18), h('span', {}, 'หินพิเศษ 0')]));
}

/** the switch at the top of the stone screen (the pick-stone tab shows only once the player owns, or has owned, one) */
function sectionTabs(host: StoneHost, on: 'fam' | 'rar' | 'pick') {
  const p = host.p;
  const tab = (id: 'fam' | 'rar' | 'pick', label: string, n: number) => h('button.st-tab' + (on === id ? '.on' : ''), {
    onclick: () => { if (section !== id) { section = id; host.render(); } },
  }, label, h('b', {}, n));
  return h('div.st-tabs', {}, tab('fam', 'หินตระกูล', totalStones(p)), tab('rar', 'หินระดับ', totalRarityStones(p)), tab('pick', 'หินเลือกตระกูล', totalPickStones(p)));
}

/** why no stone summon can happen right now (undefined = it can) */
function blockedWhy(p: Profile) {
  const cap = campCap(p, Date.now()), free = cap - p.roster.length;
  return p.run ? 'ใช้ได้เมื่อกลับฐาน (ระหว่างปีนหอคอยอัญเชิญไม่ได้)' : free < 1 ? `ค่ายอัศวินเต็ม (${p.roster.length}/${cap}) — ปลดประจำการหรือขยายค่ายก่อน` : undefined;
}

const sourcesLine = () => h('div.st-src.dim', {},
  `ได้จาก: ผ่านด่าน ${STONE_TRIAL_STAGE} ของทดสอบประจำตระกูลครั้งแรก (หินตระกูลนั้น) • พิชิตบอสใหญ่แต่ละชั้น (10, 20, 30 …) ครั้งแรก (สุ่มตระกูล) • ชนะบอสใหญ่ซ้ำ มีโอกาส ${Math.round(STONE_BOSS_REPEAT_CHANCE * 100)}%`);

/** the stone screen: two sections, หินตระกูล (18 families) and หินระดับ (5 rarities) */
export function showStones(host: StoneHost, open?: 'fam' | 'rar' | 'pick' | 'auto') {
  if (open && open !== 'auto') section = open;
  // first visit: the section the player has stones of (family first)
  section ??= !totalStones(host.p) && totalRarityStones(host.p) ? 'rar' : !totalStones(host.p) && !totalRarityStones(host.p) && totalPickStones(host.p) ? 'pick' : 'fam';
  // from the hub buttons: never land on a section that is empty while the other one has stones
  if (open === 'auto') {
    const n = { fam: totalStones(host.p), rar: totalRarityStones(host.p), pick: totalPickStones(host.p) };
    if (section && !n[section] && (n.fam || n.rar || n.pick)) section = n.fam ? 'fam' : n.rar ? 'rar' : 'pick';
  }
  host.openModal(() => section === 'rar' ? rarityView(host) : section === 'pick' ? pickView(host) : familyView(host));
}

/** หินระดับ: 5 tiles in the knight-rarity colours with counts; tap one to summon with it */
function rarityView(host: StoneHost) {
  const p = host.p;
  const why = blockedWhy(p);
  const tile = (r: number) => {
    const n = rarityStonesOf(p, r);
    return h('button.st-tile.st-rtile' + (n ? '.own' : '.none'), {
      style: `--rc:${RSTONE_COL[r]}`,
      title: `${rarityStoneName(r)} — อัศวินระดับ${RARITY_TH[r]}แน่นอน (อัตราปกติ ${RARITY_ODDS[r]}%)`,
      onclick: () => {
        if (!n) return host.toast(`ยังไม่มี${rarityStoneName(r)}`, true);
        if (why) return host.toast(why, true);
        host.confirm(`ใช้${rarityStoneName(r)} 1 ก้อน (มี ${n}) อัญเชิญอัศวินระดับ${RARITY_TH[r]} 1 คน? — ${RSTONE_RULE}`, () => host.rarityStoneSummon(r));
      },
    }, rarityStoneIcon(r, 44), h('span.st-nm', {}, RARITY_TH[r]), h('b.st-n', {}, `×${n}`));
  };
  return h('div.st-box', {},
    sectionTabs(host, 'rar'),
    h('h2', {}, 'หินระดับ', h('span.st-h2s', {}, ' — การันตีระดับอัศวิน')),
    h('div.st-rule', {}, RSTONE_RULE),
    h('div.dim.st-sub', {}, `หิน 1 ก้อน = อัญเชิญ 1 ครั้ง ได้อัศวินระดับนั้นแน่นอน (ตรงระดับ ไม่ใช่ "ขึ้นไป") • คลาสสุ่มเท่ากันจากทั้ง ${SUMMON_POOL.length} คลาสทุกตระกูล • ไม่นับและไม่รีเซ็ตรอบการันตีมหากาพย์/ตำนาน • ${RSTONE_TOP_NOTE}`),
    why ? h('div.st-why', {}, why) : null,
    h('div.st-grid.st-rgrid', {}, ...RSTONE_RARITIES.map(tile)),
    h('div.st-foot', {}, h('span.dim', {}, `รวม ${totalRarityStones(p)} ก้อน • ${RSTONE_NO_EXCHANGE}`)),
    h('div.st-src.dim', {}, `ได้จาก: พิชิตบอสใหญ่ชั้น ${RSTONE_BOSS_FLOOR} ครั้งแรก (${rarityStoneName(RSTONE_BOSS_RARITY)} 1 ก้อน) • หายากมาก`));
}

/**
 * หินเลือกตระกูล: the stones owned (Mythic / Divine) as two tiles, the 18 families as a picker, and a confirm that names both.
 * The stone fixes the rarity, the family is chosen here; the class is uniform over the family (game/pickStones.ts).
 */
function pickView(host: StoneHost) {
  const p = host.p;
  const why = blockedWhy(p);
  const owned = PICK_RARITIES.filter(r => pickStonesOf(p, r) > 0);
  if (pickR === undefined || pickStonesOf(p, pickR) < 1) pickR = owned[owned.length - 1];
  if (pickF !== undefined && !stoneFamilies().some(f => f.id === pickF)) pickF = undefined;
  const tile = (r: number) => {
    const n = pickStonesOf(p, r);
    return h('button.st-tile.st-rtile' + (n ? '.own' : '.none') + (pickR === r ? '.sel' : ''), {
      style: `--rc:${RSTONE_COL[r]}`, title: `${pickStoneName(r)} — อัศวินระดับ${RARITY_TH[r]}แน่นอน ในตระกูลที่คุณเลือก`,
      onclick: () => { if (!n) return host.toast(`ยังไม่มี${pickStoneName(r)}`, true); pickR = r; host.render(); },
    }, pickStoneIcon(r, 48), h('span.st-nm', {}, RARITY_TH[r]), h('b.st-n', {}, `×${n}`));
  };
  const fam = (f: ReturnType<typeof stoneFamilies>[number]) => h('button.st-tile.pick' + (pickF === f.id ? '.sel' : ''), {
    title: `ตระกูล${f.name} — อัศวินที่อาจได้: ${familyPool(f.id).map(c => CLASSES[c].nameTh).join(', ')}`,
    onclick: () => { pickF = f.id; host.render(); },
  }, stoneIcon(f.id, 34), h('span.st-nm', {}, f.name));
  const ready = pickR !== undefined && pickF !== undefined && !why;
  const f = stoneFamilies().find(x => x.id === pickF);
  const line = !owned.length ? 'ยังไม่มีหินเลือกตระกูล — ได้จากบัตรศึก (แถวพรีเมียม ด่าน 21 และ 28)'
    : pickR === undefined ? 'เลือกหินที่จะใช้' : !f ? 'เลือกตระกูลที่ต้องการ'
      : `พร้อมใช้: ${pickStoneName(pickR)} → อัศวินระดับ${RARITY_TH[pickR]} ตระกูล${f.name} (คลาสสุ่มเท่ากัน: ${familyPool(f.id).map(c => CLASSES[c].nameTh).join(', ')})`;
  return h('div.st-box', {},
    sectionTabs(host, 'pick'),
    h('h2', {}, 'หินเลือกตระกูล', h('span.st-h2s', {}, ' — การันตีระดับ + เลือกตระกูลเอง')),
    h('div.st-rule', {}, PICK_RULE),
    h('div.dim.st-sub', {}, `หิน 1 ก้อน = อัญเชิญ 1 ครั้ง ได้อัศวินระดับนั้นแน่นอนในตระกูลที่คุณเลือก • ไม่นับและไม่รีเซ็ตรอบการันตี • ${PICK_NOTE}`),
    why ? h('div.st-why', {}, why) : null,
    h('div.st-h', {}, '1. เลือกหิน'),
    h('div.st-grid.st-rgrid', {}, ...PICK_RARITIES.map(tile)),
    h('div.st-h', {}, '2. เลือกตระกูล'),
    h('div.st-grid.small', {}, ...stoneFamilies().map(fam)),
    h('div.st-why', {}, line),
    h('div.st-foot', {},
      h('button.primary', {
        disabled: !ready, title: why ?? '',
        onclick: () => host.confirm(`ใช้${pickStoneName(pickR!)} 1 ก้อน (มี ${pickStonesOf(p, pickR!)}) อัญเชิญอัศวินระดับ${RARITY_TH[pickR!]} ตระกูล${f!.name} 1 คน? — ${PICK_RULE}`, () => host.pickStoneSummon(pickR!, pickF!)),
      }, 'ยืนยันอัญเชิญ'),
      h('span.dim', {}, `รวม ${totalPickStones(p)} ก้อน`)),
    h('div.st-src.dim', {}, 'ได้จาก: บัตรศึก แถวพรีเมียม ด่าน 21 (เทพนิยาย) และด่าน 28 (เทพ) ของแต่ละฤดูกาล'));
}

/** หินตระกูล: 18 families with counts, owned first; tap one to summon with it */
function familyView(host: StoneHost) {
  const p = host.p;
  const why = blockedWhy(p);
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
    sectionTabs(host, 'fam'),
    h('h2', {}, 'หินตระกูล', h('span.st-h2s', {}, ' — การันตีตระกูล')),
    h('div.st-rule', {}, STONE_RULE),
    h('div.dim.st-sub', {}, 'หิน 1 ก้อน = อัญเชิญ 1 ครั้ง ได้อัศวินของตระกูลนั้นแน่นอน (สุ่มเท่ากันทุกคลาสในตระกูล) • ระดับความหายากใช้อัตราเดียวกับการอัญเชิญปกติ และนับรอบการันตีมหากาพย์/ตำนานร่วมกัน'),
    why ? h('div.st-why', {}, why) : null,
    h('div.st-grid', {}, ...ordered(p).map(tile)),
    h('div.st-foot', {},
      h('button', { disabled: total < STONE_EXCHANGE_IN || !!p.run, title: p.run ? 'กลับฐานก่อน' : total < STONE_EXCHANGE_IN ? `ต้องมีหินอย่างน้อย ${STONE_EXCHANGE_IN} ก้อน` : '',
        onclick: () => showExchange(host) }, `แลกหินตระกูล ${STONE_EXCHANGE_IN} → 1`),
      h('span.dim', {}, `รวม ${total} ก้อน`)),
    sourcesLine());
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
            host.exec('exchangeStones', { give: [...give], target: target! }, () => exchangeStones(host.p, give, target!), r => {
              host.act(r);
              if (r.ok) showStones(host, 'fam');
            });
          }),
        }, 'แลก'),
        h('button', { onclick: () => showStones(host, 'fam') }, 'กลับ')));
  };
  // first open, then re-render in place (render() refreshes the open modal and keeps its scroll)
  const refresh = () => host.render();
  host.openModal(build);
}

/** reward popup line: "ได้รับหินตระกูลX 1 ก้อน" */
export const stoneGain = (family: string | undefined, note = '') => family
  ? h('div.st-gain', {}, stoneIcon(family, 28), h('b', {}, `ได้รับ${stoneName(family)} 1 ก้อน`), note ? h('span.dim', {}, ` ${note}`) : null)
  : null;

/** reward popup line: "ได้รับหินระดับX 1 ก้อน" */
export const rarityStoneGain = (rarity: number | undefined, note = '') => rarity !== undefined && isRarityStone(rarity)
  ? h('div.st-gain.st-rgain', { style: `--rc:${RSTONE_COL[rarity]}` }, rarityStoneIcon(rarity, 28), h('b', {}, `ได้รับ${rarityStoneName(rarity)} 1 ก้อน`), note ? h('span.dim', {}, ` ${note}`) : null)
  : null;
