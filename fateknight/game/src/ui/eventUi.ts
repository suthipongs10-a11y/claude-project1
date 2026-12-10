/**
 * Tower event UI: the event dialog (category tag, choices with their stakes, why a choice is locked,
 * the party trait it draws on), the run's boon / curse chip row with a detail dialog, and the hint on
 * a map node that carries a chain follow-up. Rules live in game/events.ts; app.ts hands over its DOM
 * helper once (initEventUi) and passes itself as the host, so this module never imports app.ts.
 */
import './events.css';
import type { Profile, Result } from '../game/profile';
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

/** the event dialog of the node the party stands on */
export function showEvent(host: EventHost) {
  const p = host.p;
  const ev = eventDef(p.run!.event!.id);
  host.openModal(() => {
    const c = eventCtx(p);
    return h('div.ev-box', {},
      h('div.ev-head', {},
        h("img.ev-ico", { src: `${ART}event_${ev.cat}.webp`, alt: "" }),
        h('div', {},
          h(`span.ev-cat.c-${ev.cat}`, {}, CAT_TH[ev.cat]),
          h('h2', {}, ev.title))),
      h('p.ev-text', {}, txt(ev.text, c)),
      h('div.ev-choices', {}, ...ev.choices.map((ch, i) => {
        const why = choiceLock(p, i);
        return h('button.ev-ch' + (why ? '.locked' : '') + (ch.via ? '.via' : ''), {
          disabled: !!why,
          onclick: () => host.exec('eventChoose', { idx: i }, () => eventChoose(p, i), msg => { host.closeModal(); host.act(undefined, msg); }),
        },
        h('div.ev-l', {}, h('b', {}, txt(ch.label, c)), ch.via ? h('span.ev-via', {}, `✦ ${ch.via}`) : null),
        h('div.ev-pv', {}, txt(ch.preview, c)),
        why ? h('div.ev-why', {}, `🔒 ${why}`) : null);
      })),
      runBoons(p.run!).length ? h('div.ev-now', {}, h('span.dim', {}, 'ติดตัวอยู่: '), ...runBoons(p.run!).map(b => chip(b))) : null,
      h('div.row', { style: 'margin-top:10px' },
        h('button', { onclick: () => host.exec('closeEvent', {}, () => closeEvent(p), () => { host.closeModal(); host.act(undefined); }) }, '← กลับไปเลือกทาง')),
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

/** the line under an event node that carries a chain follow-up */
export function nodeHint(n: MapNode): HTMLElement | null {
  const t = chainHint(n);
  return t ? h('div.ev-hint', {}, `⛓ ${t}`) : null;
}
