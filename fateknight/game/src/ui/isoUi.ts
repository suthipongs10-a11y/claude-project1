/**
 * ลานประลอง (ทดลอง): the tester entry of the iso arena prototype (game/isoTrial.ts, scenes/IsoBattleScene.ts).
 * A button on the tower tab (and the `?mode=iso` link, optional `&floor=N&boss=1`) opens a small panel: floor and
 * boss, then the fight with the current formation. The fight never touches the save: nobody dies for real and
 * nothing is won. app.ts hands over its DOM helper once (initIsoUi) and passes itself as the host.
 */
import type { FieldState } from '../core/field/field';
import { CLASSES } from '../core/data';
import { isBossFloor, isoFloorFor } from '../game/isoTrial';
import { canFight, knight, type Profile } from '../game/profile';

type Child = Node | string | number | false | null | undefined;
interface IsoKit { h: (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement }
let K: IsoKit;
export const initIsoUi = (kit: IsoKit) => { K = kit; };

export interface IsoHost {
  p: Profile;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  toast(msg: string, bad?: boolean): void;
  launchIso(floor: number, boss: boolean): void;
}

export const ISO_LABEL = '⚔ ลองโหมดลานประลอง (ทดลอง)';

export function isoTrialButton(host: IsoHost): HTMLElement {
  const ready = host.p.formation.some(u => u && canFight(knight(host.p, u)!));
  return K.h('button.plate', { disabled: !ready, title: 'โหมดต่อสู้แบบใหม่ (ต้นแบบ) — ไม่มีผลกับเซฟ', onclick: () => isoTrialPanel(host) }, ISO_LABEL);
}

export function isoTrialPanel(host: IsoHost, floor0?: number, boss0?: boolean) {
  const { h } = K;
  let floor = floor0 ?? isoFloorFor(host.p);
  let boss = boss0 ?? isBossFloor(floor);
  host.openModal(() => {
    const input = h('input', { type: 'number', min: 1, max: 200, value: floor, style: 'width:80px', oninput: (e: Event) => {
      floor = Math.max(1, Math.min(200, Math.round(Number((e.target as HTMLInputElement).value) || 1)));
    } }) as HTMLInputElement;
    const box = h('input', { type: 'checkbox', onchange: (e: Event) => { boss = (e.target as HTMLInputElement).checked; } }) as HTMLInputElement;
    box.checked = boss;
    return h('div', {},
      h('h2', {}, 'ลานประลอง (ทดลอง)'),
      h('p', {}, 'โหมดต่อสู้แบบใหม่ที่กำลังทดลอง: ลานหินกว้างมองจากมุมเฉียง อัศวินเดินได้อิสระทุกทิศ ศัตรูบุกเข้ามาเป็นระลอกจากทุกขอบลาน มีศัตรูชั้นยอดคั่น และบอสเป็นระลอกสุดท้าย สกิลวงกว้างโดนได้หลายตัว ท่าใหญ่ของบอสมีวงแดงเตือนบนพื้นให้หลบ'),
      h('p.gold', {}, 'ทดลองเท่านั้น — ไม่มีผลกับเซฟ: อัศวินไม่ตายจริง ไม่ได้ของ ไม่ได้ EXP'),
      h('div.row', { style: 'gap:10px;align-items:center;flex-wrap:wrap' },
        h('label', {}, 'ความยากเท่าชั้น ', input),
        h('label', {}, box, ' จบด้วยบอสของช่วงนั้น')),
      h('div.dim', { style: 'margin-top:6px' }, `ทีม: ${host.p.formation.map(u => (u ? knight(host.p, u) : undefined)).filter(k => k && canFight(k)).map(k => k!.name || CLASSES[k!.classId].nameTh).join(', ')}`),
      h('div.row', { style: 'margin-top:12px;gap:8px' },
        h('button.primary.big.plate', { onclick: () => { host.closeModal(); host.launchIso(floor, boss); } }, 'เริ่มต่อสู้'),
        h('button', { onclick: () => host.closeModal() }, 'ยกเลิก')));
  });
}

export function isoResultPanel(host: IsoHost, st: FieldState, floor: number, boss: boolean) {
  const { h } = K;
  const f = st.field;
  const win = st.result === 'win';
  const knights = st.units.filter(u => u.side === 'p' && !u.minion);
  const down = knights.filter(u => !u.alive);
  const how = !st.result ? 'ออกก่อนจบ' : win ? 'ชนะ — เคลียร์ทุกระลอก' : f.ended === 'time' ? 'แพ้ — หมดเวลา' : 'แพ้ — ทีมล้มทั้งหมด';
  host.openModal(() => h('div', {},
    h('h2', {}, `ลานประลอง (ทดลอง) ชั้น ${floor}`),
    h(win ? 'p.gold' : 'p.red', {}, how),
    h('p', {}, `ล้มศัตรู ${f.kills} / ${f.total} • ระลอก ${Math.max(0, f.wave + 1)} / ${f.waves.length} • ${Math.floor(st.time)} วินาที`),
    h('p', {}, down.length ? `อัศวินที่ล้มในลาน (ไม่ตายจริง): ${down.map(u => u.name).join(', ')}` : 'อัศวินยืนครบทุกคน'),
    h('p.dim', {}, 'ไม่มีผลกับเซฟ — ไม่มีใครตายจริง ไม่ได้ของ'),
    h('div.row', { style: 'gap:8px' },
      h('button.primary.plate', { onclick: () => { host.closeModal(); host.launchIso(floor, boss); } }, 'สู้อีกครั้ง'),
      h('button', { onclick: () => isoTrialPanel(host, floor, boss) }, 'เปลี่ยนชั้น'),
      h('button', { onclick: () => host.closeModal() }, 'กลับ'))));
}

/** `?mode=iso[&floor=N][&boss=1]`: open the tester fight straight away (the link is taken off the address bar) */
export function isoFromLink(host: IsoHost): boolean {
  const u = new URL(location.href);
  if (u.searchParams.get('mode') !== 'iso') return false;
  const floor = Math.max(1, Math.round(Number(u.searchParams.get('floor')) || isoFloorFor(host.p)));
  const b = u.searchParams.get('boss');
  u.searchParams.delete('mode'); u.searchParams.delete('floor'); u.searchParams.delete('boss');
  history.replaceState(null, '', u.pathname + u.search + u.hash);
  if (!host.p.formation.some(x => x && canFight(knight(host.p, x)!))) { host.toast('จัดทัพก่อน แล้วค่อยลองลานประลอง', true); return false; }
  host.launchIso(floor, b === null ? isBossFloor(floor) : b === '1');
  return true;
}
