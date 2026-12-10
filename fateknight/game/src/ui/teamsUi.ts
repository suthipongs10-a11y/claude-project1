/**
 * Team power on the formation panel and the saved-team switcher (game/teams.ts has the rules).
 */
import { CLASSES } from '../core/data';
import { knight } from '../game/profile';
import { activeTeam, savedTeams, TEAM_MAX, TEAM_NAME_MAX, teamDelete, teamLoad, teamPower, teamSave, type TeamPower } from '../game/teams';
import { K, type HubHost } from './hubKit';

type Portrait = (sprite: string, size: number) => HTMLElement;
const fmt = (n: number) => n.toLocaleString('en-US');

/** "พลังทีม 4,877" for the panel head */
export function teamPowerEl(tp: TeamPower): HTMLElement {
  return K.h('div.tm-power', { title: 'พลังรวมของอัศวินที่ออกรบได้ในทีม (เลเวล อุปกรณ์ แต้ม Fate และโบนัสทีม) — ตัวเลขเดียวกับแถบเตือนพลัง' },
    K.h('span.tm-pl', {}, 'พลังทีม'), K.h('b', {}, fmt(tp.total)), K.h('span.dim', {}, ` • ${tp.fighters}/5 คน`));
}

/** the line under a knight in a formation slot */
export const slotPowerEl = (tp: TeamPower, uuid: string): HTMLElement | null =>
  tp.by[uuid] !== undefined ? K.h('div.tm-kp', {}, '⚔ พลัง ', K.h('b', {}, fmt(tp.by[uuid]))) : null;

/** saved teams as chips (tap = use that team) and the button that opens the manager */
export function teamsRow(host: HubHost, portrait: Portrait): HTMLElement {
  const p = host.p;
  const list = savedTeams(p);
  const act = activeTeam(p);
  const locked = !!p.run;
  return K.h('div.tm-row', { 'data-guide': 'teams' },
    K.h('span.tm-lab', {}, 'ทีมที่บันทึกไว้'),
    ...list.map((t, i) => K.h('button.tm-chip' + (i === act ? '.on' : ''), {
      disabled: locked, title: i === act ? 'ทีมที่ใช้อยู่ตอนนี้' : 'แตะเพื่อใช้ทีมนี้',
      onclick: () => host.exec('teamLoad', { idx: i }, () => teamLoad(p, i), r => { host.act(r); host.showHub(); }),
    }, i === act ? '✓ ' : '', t.name, K.h('span.tm-cp', {}, fmt(teamPower(p, t.slots).total)))),
    list.length ? null : K.h('span.dim', {}, 'ยังไม่มี — จัดทีมแล้วกดบันทึกไว้สลับใช้ได้'),
    K.h('button.tm-manage', { onclick: () => openTeams(host, portrait) }, '💾 บันทึก / จัดการทีม'));
}

function openTeams(host: HubHost, portrait: Portrait) {
  let name = '';
  host.openModal(() => {
    const p = host.p;
    const list = savedTeams(p);
    const act = activeTeam(p);
    const cur = teamPower(p);
    const again = (r: Parameters<HubHost['act']>[0]) => { host.act(r); host.showHub(); };
    const faces = (slots: (string | null)[]) => K.h('div.tm-faces', {}, ...slots.slice(0, 5).map(u => {
      const k = u ? knight(p, u) : undefined;
      return k ? K.h('div.tm-face', { title: `${k.name} • ${CLASSES[k.classId].nameTh} Lv.${k.level}` }, portrait(CLASSES[k.classId].sprite, 34))
        : K.h('div.tm-face.empty', { title: u ? 'อัศวินคนนี้ไม่อยู่แล้ว' : 'ช่องว่าง' }, u ? '✝' : '—');
    }));
    const input = K.h('input.tm-name', { type: 'text', maxLength: TEAM_NAME_MAX, placeholder: `ชื่อทีม (ไม่ใส่ก็ได้) เช่น ทีมตีบอส`, value: name }) as HTMLInputElement;
    input.oninput = () => { name = input.value; };
    return K.h('div.tm-modal', {},
      K.h('h2', {}, 'ทีมที่บันทึกไว้'),
      K.h('div.dim', {}, `บันทึกได้ ${TEAM_MAX} ทีม • แตะ "ใช้" เพื่อสลับทั้งทีมในครั้งเดียว • อุปกรณ์ติดอยู่กับอัศวิน ไม่ได้ย้ายตามทีม`),
      K.h('div.tm-card.cur', {},
        K.h('div.tm-ct', {}, K.h('b', {}, 'ทีมตอนนี้'), K.h('span.tm-cp', {}, `พลัง ${fmt(cur.total)}`), act >= 0 ? K.h('span.green', {}, ` ✓ ตรงกับ "${list[act].name}"`) : null),
        faces(p.formation),
        K.h('div.tm-save', {}, input,
          K.h('button.primary', {
            disabled: list.length >= TEAM_MAX || !cur.fighters && !p.formation.some(Boolean),
            title: list.length >= TEAM_MAX ? `ครบ ${TEAM_MAX} ทีมแล้ว — บันทึกทับทีมเดิมหรือลบก่อน` : '',
            onclick: () => { const n = name; name = ''; host.exec('teamSave', n.trim() ? { idx: list.length, name: n } : { idx: list.length }, () => teamSave(p, list.length, n), again); },
          }, '💾 บันทึกเป็นทีมใหม่'))),
      ...list.map((t, i) => K.h('div.tm-card' + (i === act ? '.on' : ''), {},
        K.h('div.tm-ct', {}, K.h('b', {}, `${i + 1}. ${t.name}`), K.h('span.tm-cp', {}, `พลัง ${fmt(teamPower(p, t.slots).total)}`)),
        faces(t.slots),
        K.h('div.tm-btns', {},
          K.h('button.primary', { disabled: !!p.run || i === act, title: p.run ? 'เปลี่ยนทีมระหว่างปีนหอคอยไม่ได้' : '', onclick: () => host.exec('teamLoad', { idx: i }, () => teamLoad(p, i), again) }, i === act ? 'ใช้อยู่' : 'ใช้ทีมนี้'),
          K.h('button', { disabled: i === act, title: 'เอาทีมตอนนี้มาเก็บแทนทีมนี้ (ชื่อเดิม)', onclick: () => host.exec('teamSave', name.trim() ? { idx: i, name } : { idx: i }, () => teamSave(p, i, name.trim() ? name : undefined), again) }, 'บันทึกทับ'),
          K.h('button.danger', { onclick: () => host.exec('teamDelete', { idx: i }, () => teamDelete(p, i), again) }, 'ลบ')))),
      list.length ? null : K.h('div.dim', { style: 'margin-top:8px' }, 'ยังไม่มีทีมที่บันทึกไว้'));
  });
}
