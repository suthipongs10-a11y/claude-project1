/**
 * Tower event UI: the event dialog (category tag, choices with their stakes, why a choice is locked,
 * the party trait it draws on), the run's boon / curse chip row with a detail dialog, and the hint on
 * a map node that carries a chain follow-up. Rules live in game/events.ts; app.ts hands over its DOM
 * helper once (initEventUi) and passes itself as the host, so this module never imports app.ts.
 */
import './events.css';
import type { Profile, Result } from '../game/profile';
import type { SideCut } from '../game/farm';
import { CAT_TH, chainHint, choiceLock, eventCtx, eventDef, runBoons, txt, type BoonDef } from '../game/events';
import { closeEvent, eventChoose, type MapNode, type RunState } from '../game/tower';

type Child = Node | string | number | false | null | undefined;
type H = (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
let h: H;
export function initEventUi(kit: { h: H }) { h = kit.h; }

export interface EventHost {
  p: Profile;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  act(r: Result | string | undefined, okMsg?: string): void;
  /** offline: runs `local` here; online: the server runs command `cmd` (app.ts exec) */
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
}

const ART = '/ui-art/';
/** where event gold goes: paid from the banked treasury, won into this climb's unbanked loot (lost on a wipe) */
export const GOLD_NOTE = 'Gold ที่จ่ายหักจากคลังทันที • Gold ที่ได้เข้ากองของรอบนี้ — เสียหมดถ้าล้มทั้งทีม';

/** what a beaten floor does to an event's item / the merchant's stock (game/farm.ts FARM_SIDE) */
export function sideNote(cut: SideCut, where: 'event' | 'shop'): string {
  const grade = cut.quality || cut.tier ? `คุณภาพต่ำลง ${cut.quality} ขั้น ระดับต่ำลง ${cut.tier} ขั้น` : 'คุณภาพและระดับเท่าครั้งแรก';
  const pace = cut.fast ? ' • วันนี้เล่นซ้ำเร็วต่อเนื่อง จึงลดเร็วกว่าปกติ' : '';
  if (where === 'shop') return cut.noShop
    ? `ชั้นนี้เคยผ่านแล้ว และวันนี้เล่นซ้ำมากแล้ว: พ่อค้าไม่มีของเหลือขาย (เริ่มนับใหม่ 06:00)`
    : `ชั้นนี้เคยผ่านแล้ว: ของที่พ่อค้านำมา ${grade} (ยิ่งเล่นซ้ำในวันเดียวกันยิ่งลด)${pace}`;
  return `ชั้นนี้เคยผ่านแล้ว: โอกาสได้อุปกรณ์จากเหตุการณ์ ${Math.round(cut.gear * 100)}% • ${grade} (ยิ่งเล่นซ้ำในวันเดียวกันยิ่งลด)${pace}`;
}

/** the event dialog of the node the party stands on */
export function showEvent(host: EventHost) {
  const p = host.p;
  const ev = eventDef(p.run!.event!.id);
  host.openModal(() => {
    const c = eventCtx(p);
    const previews = ev.choices.map(ch => txt(ch.preview, c));
    // a choice that wins gold ("ได้ 40 Gold"): say once where it goes (paid gold already reads "Gold ในคลัง −N")
    const wins = previews.some(t => /\d Gold/.test(t));
    // the picture and the story on one side, the choices on the other (side by side on a landscape phone, ui: events.css)
    return h('div.ev-box.ev-dlg', {},
      h('div.ev-side', {},
        h('div.ev-head', {},
          h('img.ev-ico', { src: `${ART}event_${ev.cat}.webp`, alt: '' }),
          h('div.ev-ttl', {},
            h(`span.ev-cat.c-${ev.cat}`, {}, CAT_TH[ev.cat]),
            h('h2', {}, ev.title))),
        h('p.ev-text', {}, txt(ev.text, c))),
      h('div.ev-main', {},
        h('div.ev-choices', {}, ...ev.choices.map((ch, i) => {
          const why = choiceLock(p, i);
          return h('button.ev-ch' + (why ? '.locked' : '') + (ch.via ? '.via' : ''), {
            disabled: !!why,
            onclick: () => host.exec('eventChoose', { idx: i }, () => eventChoose(p, i), msg => { host.closeModal(); host.act(undefined, msg); }),
          },
          h('div.ev-l', {}, h('b', {}, txt(ch.label, c)), ch.via ? h('span.ev-via', {}, `✦ ${ch.via}`) : null),
          h('div.ev-pv', {}, previews[i]),
          why ? h('div.ev-why', {}, `🔒 ${why}`) : null);
        })),
        wins ? h('div.ev-note', {}, GOLD_NOTE) : null,
        c.cut && previews.some(t => t.includes('อุปกรณ์') || t.includes('กล่อง') || t.includes('หีบ')) ? h('div.ev-note', {}, sideNote(c.cut, 'event')) : null,
        runBoons(p.run!).length ? h('div.ev-now', {}, h('span.dim', {}, 'ติดตัวอยู่: '), ...runBoons(p.run!).map(b => chip(b))) : null,
        h('div.row', { style: 'margin-top:10px' },
          h('button', { onclick: () => host.exec('closeEvent', {}, () => closeEvent(p), () => { host.closeModal(); host.act(undefined); }) }, '← กลับไปเลือกทาง'))),
    );
  }, false);
}

const chip = (b: BoonDef, onclick?: () => void) =>
  h('span.bn-chip' + (b.curse ? '.curse' : '') + (onclick ? '.tap' : ''), { title: `${b.name}: ${b.desc}`, onclick }, h('i', {}, b.icon), b.name);

/** the climb page's row of boons and curses (null when there is none); tap opens the details */
export function boonRow(host: EventHost, run: RunState): HTMLElement | null {
  const list = runBoons(run);
  if (!list.length) return null;
  const open = () => showBoons(host, run);
  return h('div.bn-row', { title: 'พรและคำสาปของการปีนนี้ — แตะเพื่อดูรายละเอียด' },
    h('span.bn-h', {}, 'พร/คำสาป'), ...list.map(b => chip(b, open)));
}

function showBoons(host: EventHost, run: RunState) {
  const list = runBoons(run);
  const sec = (title: string, xs: BoonDef[]) => xs.length ? h('div', {}, h('h3', {}, title),
    ...xs.map(b => h('div.bn-line' + (b.curse ? '.curse' : ''), {}, h('i', {}, b.icon), h('b', {}, b.name), h('span', {}, ` — ${b.desc}`)))) : null;
  host.openModal(() => h('div.ev-box', {},
    h('h2', {}, 'พรและคำสาปของการปีนนี้'),
    sec('พร', list.filter(b => !b.curse)),
    sec('คำสาป', list.filter(b => b.curse)),
    h('div.dim', { style: 'margin-top:8px' }, 'ได้จากเหตุการณ์ในหอคอย • มีผลทุกการต่อสู้จนจบการปีนนี้ (ซ้อนกันได้) • กลับฐานแล้วหายไป • แม่มดหนองน้ำถอนคำสาปได้'),
    h('div.row', { style: 'margin-top:10px' }, h('button', { onclick: () => host.closeModal() }, 'ปิด'))));
}

/** a chain follow-up node shows its event's category picture instead of the generic event hex (it is already known) */
export function nodeArt(n: MapNode): string | undefined {
  return chainHint(n) ? `event_${eventDef(n.event).cat}` : undefined;
}

/** the line under an event node that carries a chain follow-up */
export function nodeHint(n: MapNode): HTMLElement | null {
  const t = chainHint(n);
  return t ? h('div.ev-hint', {}, `⛓ ${t}`) : null;
}
