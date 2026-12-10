/**
 * The "ใครใส่ได้" strip on an item card: who may wear the piece, which of your knights would gain,
 * and a one-tap equip. Logic lives in game/itemFit.ts; this file only draws it.
 */
import { CLASSES } from '../core/data';
import { SLOT_TH, type Item } from '../core/items';
import { fitSummary, itemClasses, itemClassText, itemFits } from '../game/itemFit';
import { canFight, equip, item, type Profile, type Result } from '../game/profile';

export interface FitHost {
  p: Profile;
  act(r: Result | string | undefined, okMsg?: string): void;
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
}

/** cards the player has opened stay open across re-renders */
const open = new Set<string>();
const SHOW = 12;

function el(tag: string, cls = '', text = ''): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export function whoCanUseEl(host: FitHost, it: Item, portrait: (sprite: string, size: number) => HTMLElement, redraw: () => void): HTMLElement {
  const p = host.p;
  const rows = itemFits(p, it);
  const s = fitSummary(rows);
  const box = el('div', 'wcu' + (s.better ? ' has-up' : ''));
  const head = el('button', 'wcu-head') as HTMLButtonElement;
  head.type = 'button';
  const sum = !rows.length ? 'ยังไม่มีอัศวินที่ใส่ได้' : `ใส่ได้ ${s.can} คน` + (s.better ? ` • ดีขึ้น ${s.better} คน` : '');
  head.append(el('span', 'wcu-ic', '👥'), el('span', 'wcu-sum', sum), el('span', 'wcu-arrow', open.has(it.id) ? '▴' : '▾'));
  head.onclick = e => { e.stopPropagation(); if (open.has(it.id)) open.delete(it.id); else open.add(it.id); redraw(); };
  box.append(head);
  if (!open.has(it.id)) return box;

  const body = el('div', 'wcu-body');
  body.onclick = e => e.stopPropagation();
  const cls = itemClasses(it);
  body.append(el('div', 'wcu-rule', itemClassText(it)));
  if (!cls.all) {
    const names = cls.ids.map(id => CLASSES[id].nameTh);
    body.append(el('div', 'wcu-classes', names.slice(0, 14).join(' • ') + (names.length > 14 ? ` • และอีก ${names.length - 14} อาชีพ` : '')));
  }
  const owned = !!item(p, it.id);
  const inRun = p.run ? new Set(p.run.members.filter(m => !m.fallen).map(m => m.uuid)) : undefined;
  for (const r of rows.slice(0, SHOW)) {
    const k = r.knight, c = CLASSES[k.classId];
    const row = el('div', 'wcu-row' + (r.wearing ? ' on' : r.gain > 0 ? ' up' : ''));
    const info = el('div', 'wcu-info');
    info.append(el('div', 'wcu-nm', k.name), el('div', 'wcu-sub', `${c.nameTh} • Lv.${k.level}` + (canFight(k) ? '' : ' • บาดเจ็บ')));
    const note = r.wearing ? 'ใส่อยู่' : !r.cur ? `ช่อง${SLOT_TH[it.slot]}ว่าง` : r.gain > 0 ? `⬆ ดีกว่าที่ใส่ ${r.pct !== undefined ? `+${r.pct}%` : ''}` : '▼ ด้อยกว่าที่ใส่';
    const tag = el('div', 'wcu-tag', note);
    row.append(portrait(c.sprite, 34), info, tag);
    if (owned && !r.wearing && (!inRun || inRun.has(k.uuid))) {
      const b = el('button', 'wcu-eq' + (r.gain > 0 ? ' primary' : ''), 'ใส่') as HTMLButtonElement;
      b.type = 'button';
      b.onclick = e => {
        e.stopPropagation();
        host.exec('equip', { uuid: k.uuid, itemId: it.id }, () => equip(p, k.uuid, it.id), res => { host.act(res, `${k.name.split(' ')[0]} ใส่ ${it.name} แล้ว`); redraw(); });
      };
      row.append(b);
    }
    body.append(row);
  }
  if (rows.length > SHOW) body.append(el('div', 'wcu-more', `และอีก ${rows.length - SHOW} คน (เรียงจากคนที่ได้ประโยชน์มากสุด)`));
  if (!owned && rows.length) body.append(el('div', 'wcu-more', 'ได้ของชิ้นนี้เข้าคลังแล้วจึงกดใส่ได้'));
  else if (inRun && rows.some(r => !inRun.has(r.knight.uuid))) body.append(el('div', 'wcu-more', 'ระหว่างปีนหอคอยเปลี่ยนได้เฉพาะอัศวินในทีม'));
  box.append(body);
  return box;
}
