/**
 * แถบเตือนพลัง on screen (core/powerCheck.ts has the formula and the calibrated bands, game/powerGate.ts builds
 * the checks): the tower gate (first fight and hardest fight of the block), every fight on the climb's path
 * choice, the quest party sheet and the arena picker. Red in the tower asks for an explicit confirm before the
 * team goes in; everywhere else the bar only informs. Nothing here changes a fight.
 */
import { BAND_TH, needsConfirm, POWER_BANDS, ARENA_BANDS, checkPowers, type PowerCheck } from '../core/powerCheck';
import { blockCheck, nodeCheck, questCheck, type BlockFight } from '../game/powerGate';
import type { Profile } from '../game/profile';
import { fmt, K, type HubHost } from './hubKit';
import { chainEnemyLine } from '../game/chain';

/** the scale of the bar: ratio 0 .. MAX fills it */
const MAX = 2.2;
const pct = (r: number) => `${Math.max(0, Math.min(100, (r / MAX) * 100)).toFixed(1)}%`;

/** the bar: four bands, the team's mark, "พลังทีม / แนะนำ" and the one plain line */
export function powerBar(c: PowerCheck, title?: string, compact = false): HTMLElement {
  const b = c.kind === 'arena' ? ARENA_BANDS : POWER_BANDS;
  const track = K.h('div.pw-track', { role: 'img', 'aria-label': `${BAND_TH[c.band]}: พลังทีม ${fmt(c.team)} แนะนำ ${fmt(c.need)}` },
    K.h('i.pw-z.z-red', { style: `width:${pct(b.orange)}` }),
    K.h('i.pw-z.z-orange', { style: `width:calc(${pct(b.yellow)} - ${pct(b.orange)})` }),
    K.h('i.pw-z.z-yellow', { style: `width:calc(${pct(b.green)} - ${pct(b.yellow)})` }),
    K.h('i.pw-z.z-green', { style: `flex:1` }),
    K.h('b.pw-need', { style: `left:${pct(b.green)}`, title: 'พลังที่แนะนำ' }),
    K.h('b.pw-mark', { style: `left:${pct(c.ratio)}` }));
  if (compact) {
    return K.h(`div.pw.pw-compact.pw-${c.band}`, { title: `${c.line}\nพลังทีม ${fmt(c.team)} / แนะนำ ${fmt(c.need)}` },
      track, K.h('span.pw-band', {}, BAND_TH[c.band]));
  }
  return K.h(`div.pw.pw-${c.band}`, {},
    K.h('div.pw-head', {},
      title ? K.h('span.pw-title', {}, title) : null,
      K.h('span.pw-band', {}, BAND_TH[c.band]),
      K.h('span.pw-nums', {}, 'พลังทีม ', K.h('b', {}, fmt(c.team)), ' / แนะนำ ', K.h('b', {}, fmt(c.need)))),
    track,
    K.h('div.pw-line', {}, c.line));
}

const fightName = (f: BlockFight) => `ชั้น ${f.floor}${f.kind === 'boss' ? ' (บอส)' : ''}`;

/** tower gate: the block's first fight and its hardest fight, with the team as it stands at full HP */
export function gatePower(host: HubHost, base: number): HTMLElement | null {
  const bc = blockCheck(host.p, base);
  if (!bc.first || !bc.worst) return null;
  const same = bc.first === bc.worst;
  return K.h('div.pw-gate', { 'data-guide': 'power-gate' },
    powerBar(bc.first.check, `ศึกแรก • ${fightName(bc.first)}`),
    same ? null : powerBar(bc.worst.check, `ศึกที่ยากที่สุด • ${fightName(bc.worst)}`),
    K.h('div.pw-note.dim', {}, 'คิดจากทีมที่จัดไว้ตอนนี้ (HP เต็ม) • ระหว่างปีน HP ที่ลดลงทำให้พลังลด — ดูแถบอีกครั้งที่ทุกทางแยก'));
}

/** one fight node on the climb: the compact bar (undefined: not a fight) */
export function nodePower(host: HubHost, idx: number): HTMLElement | null {
  const c = nodeCheck(host.p, idx);
  return c ? powerBar(c, undefined, true) : null;
}

/** the explicit confirm for a red fight in the tower (knights who fall there are gone for good) */
export function redConfirm(host: HubHost, c: PowerCheck, what: string, go: () => void) {
  host.openModal(() => K.h('div.pw-confirm', {},
    K.h('h2.red', {}, '⚠ เสี่ยงสูง — อัศวินอาจตายถาวร'),
    powerBar(c, what),
    K.h('p', {}, 'อัศวินที่ล้มในหอคอยจะตายถาวร (ไปอยู่ที่สุสาน ชุบชีวิตไม่ได้) • ประตูมรณะช่วยได้คนละ 1 ครั้งต่อการปีนเท่านั้น'),
    K.h('p.dim', {}, 'ทางเลือกที่ปลอดภัยกว่า: ฝึกเลเวลและใส่อุปกรณ์ที่ค่ายอัศวิน หรือเลือกเส้นทางอื่นบนชั้นนี้'),
    K.h('div.row', {},
      K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'),
      K.h('button.danger', { 'data-guide': 'power-confirm', onclick: () => { host.closeModal(); go(); } }, 'เข้าใจความเสี่ยง — ไปต่อ'))));
}

/** pick a path node: a red fight asks first */
export function guardNode(host: HubHost, idx: number, go: () => void) {
  const c = nodeCheck(host.p, idx);
  if (needsConfirm(c)) return redConfirm(host, c!, 'ศึกถัดไป', go);
  go();
}

/** start a climb: a red first fight asks first */
export function guardClimb(host: HubHost, base: number, go: () => void) {
  const f = blockCheck(host.p, base).first;
  if (f && needsConfirm(f.check)) return redConfirm(host, f.check, `ศึกแรก • ${fightName(f)}`, go);
  go();
}

/**
 * สู้ต่อเนื่อง: the confirm the player must accept before the chain starts. The bars inside are the chain climb's own
 * numbers (blockCheck with chain = true: the first fight and the hardest fight as that climb builds them), so the
 * player confirms on true figures. The dialog states the foes' extra strength (chainEnemyLine) and the bars include it.
 */
export function chainConfirm(host: HubHost, base: number, go: () => void) {
  const bc = blockCheck(host.p, base, true);
  const red = needsConfirm(bc.first?.check) || needsConfirm(bc.worst?.check);
  host.openModal(() => K.h('div.pw-confirm.chain-confirm', {},
    K.h('h2', {}, 'สู้ต่อเนื่อง'),
    K.h('p', {}, 'ทีมจะสู้ทีละชั้นต่อกันไปโดยไม่หยุด โหมดนี้ไม่มีพ่อค้า ไม่มีเหตุการณ์ และไม่มีจุดพัก มีแต่การต่อสู้เท่านั้น'),
    K.h('p', {}, 'อัศวินที่ล้มจะตายถาวรเหมือนการปีนปกติ และเพราะไม่มีช่วงพักระหว่างชั้น ความเสี่ยงจึงสูงกว่า • คุณหยุดได้ทุกครั้งระหว่างศึก'),
    K.h('p.chain-foes', {}, chainEnemyLine()),
    bc.first ? powerBar(bc.first.check, `ศึกแรก • ${fightName(bc.first)}`) : null,
    bc.worst && bc.worst !== bc.first ? powerBar(bc.worst.check, `ศึกที่ยากที่สุด • ${fightName(bc.worst)}`) : null,
    red ? K.h('p.red', {}, '⚠ มีศึกที่เสี่ยงสูง — อัศวินอาจตายถาวร') : null,
    K.h('div.row', {},
      K.h('button', { onclick: () => host.closeModal() }, 'ยกเลิก'),
      K.h(`button.${red ? 'danger' : 'primary'}`, { onclick: () => { host.closeModal(); go(); } }, 'ยืนยัน เริ่มสู้ต่อเนื่อง'))));
}

/** the quest party sheet (information only: quests injure, never kill) */
export function questPower(host: { p: Profile }, writId: string, sheet: (string | null)[]): HTMLElement | null {
  const c = questCheck(host.p, writId, sheet);
  // an escort on the iso field (แบบลาน) is read against all its waves (game/powerGate.ts, calibrated like a lane quest)
  const field = !!host.p.quests?.held.find(w => w.id === writId)?.spec.field;
  if (c && field) return K.h('div.pw-quest', {}, powerBar(c, 'พลังทีม vs ศัตรูทุกระลอก'), K.h('div.pw-note.dim', {}, 'แบบลาน: นับศัตรูทุกระลอกที่จะบุกมา แถบมีความหมายเดียวกับภารกิจแบบแถว'));
  return c ? K.h('div.pw-quest', {}, powerBar(c, 'พลังทีม vs ศัตรูชุดแรก'), K.h('div.pw-note.dim', {}, 'นับเฉพาะศัตรูที่อยู่ในสนามตอนเริ่ม — ภารกิจที่มีศัตรูมาเพิ่มเป็นระลอกจะยากกว่าที่แถบแสดง')) : null;
}

/** the arena picker: attacker snapshot power vs the defender's (information only) */
export function arenaPower(mine: number, theirs: number): HTMLElement {
  return K.h('div.pw-arena', {}, powerBar(checkPowers(mine, theirs, 'arena'), 'พลังรบเทียบคู่ประลอง'));
}
