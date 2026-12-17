/**
 * ห้องประลอง in the อารีน่า tab (the seventh form of ui/arenaUi.ts formSwitch): players open their own rooms — players
 * a side, a team power ceiling, a Gold stake — and others take the free seats (core/duelRoom.ts for the rules,
 * server/src/rooms.ts for everything that happens). Online only: a room needs other players.
 *
 * The screens: the list (my rooms, open rooms, a code box, the last results), the form for a new room, and the
 * team picker before sitting down. The fights are run by the server the moment a room is full; here they are only
 * watched again (app.ts launchRoom). Nothing here writes the profile.
 */
import { onExecFail } from './execFail';
import { ARENA } from '../core/arena';
import { capBlock, ROOM, roomNet, type RoomCard, type RoomDone, type RoomReplay, type RoomRet, type RoomSeat, type RoomSide, type RoomView } from '../core/duelRoom';
import { cleanSheet, sheetBlock, teamSnap, type Sheet } from '../game/arena';
import { canFight, knight, type Profile } from '../game/profile';
import { power, type ArenaHost, type ArenaKit } from './arenaUi';
import { fmtLeft } from './questUi';
import './room.css';

export interface RoomHost extends ArenaHost {
  /** watch a stored room fight in the battle scene */
  launchRoom(r: RoomReplay): void;
}

let K: ArenaKit;
export const initRoomUi = (kit: ArenaKit) => { K = kit; };

type Mode = 'list' | 'create' | 'join';
const S: {
  mode: Mode; view?: RoomView; busy: boolean; stale: boolean;
  /** the new room being filled in */
  form: { size: number; cap: number; stake: number; open: boolean };
  /** the room being joined */
  join?: { card: RoomCard; side: RoomSide; code: string | null };
  sheet?: Sheet; code: string; last?: RoomDone;
} = { mode: 'list', busy: false, stale: true, form: { size: 1, cap: 0, stake: 0, open: true }, code: '' };
export const roomEnter = () => { S.stale = true; S.mode = 'list'; S.join = undefined; };
/** back from a replay: the list again, fresh */
export const roomFightEnded = (host: RoomHost) => { S.stale = true; S.mode = 'list'; host.render(); };

const now = () => Date.now();
const fmt = (n: number) => n.toLocaleString('en-US');
const SHEET_KEY = 'fk-room-sheet';
function teamSheet(p: Profile): Sheet {
  let s: Sheet | undefined;
  try { s = JSON.parse(localStorage.getItem(SHEET_KEY) ?? 'null') ?? undefined; } catch { s = undefined; }
  return cleanSheet(p, Array.isArray(s) ? s : undefined);
}
const keepSheet = (s: Sheet) => { try { localStorage.setItem(SHEET_KEY, JSON.stringify(s)); } catch { /* private mode */ } };

onExecFail(() => { S.busy = false; });
function call(host: RoomHost, cmd: string, args: Record<string, unknown>, then?: (r: RoomRet) => void) {
  if (S.busy) return;
  S.busy = true;
  host.exec<RoomRet>(cmd, args, () => ({ ok: false, msg: 'ห้องประลองต้องเล่นออนไลน์' }), r => {
    S.busy = false;
    if (!r) return;
    if (r.view) S.view = r.view;
    if (!r.ok && r.msg) host.toast(r.msg, true);
    else if (r.msg) host.toast(r.msg);
    if (then) then(r); else host.render();
  });
}

// ------------------------------------------------------------------ pieces
const sizeTh = (n: number) => `${n}v${n}`;
const rules = (c: { size: number; cap: number; stake: number }) => K.h('div.rm-rules', {},
  K.h('b.rm-size', {}, sizeTh(c.size)),
  K.h('span.rm-cap', { title: 'เพดานพลังทีมของแต่ละคน' }, '⚔ ', c.cap > 0 ? `ไม่เกิน ${fmt(c.cap)}` : 'ไม่จำกัดพลัง'),
  c.stake > 0 ? K.h('span.rm-stake', { title: `ผู้ชนะได้เดิมพันคืน + ${fmt(roomNet(c.stake))} Gold (หักค่าธรรมเนียม ${Math.round(ROOM.fee.pct * 100)}%)` }, K.amt('gold', fmt(c.stake), 18))
    : K.h('span.rm-stake.free', {}, 'กระชับมิตร'));
const seat = (s: RoomSeat | null) => (s
  ? K.h('div.rm-seat' + (s.me ? '.me' : ''), {}, K.h('b', {}, s.name), power(s.power))
  : K.h('div.rm-seat.empty', {}, 'ว่าง'));
const sides = (a: (RoomSeat | null)[], b: (RoomSeat | null)[], win?: RoomSide | 'draw') => K.h('div.rm-sides', {},
  K.h('div.rm-side' + (win === 'a' ? '.win' : ''), {}, K.h('i', {}, 'ฝั่ง A'), ...a.map(seat)),
  K.h('span.rm-vs', {}, 'VS'),
  K.h('div.rm-side' + (win === 'b' ? '.win' : ''), {}, K.h('i', {}, 'ฝั่ง B'), ...b.map(seat)));

function openJoin(host: RoomHost, card: RoomCard, side: RoomSide, code: string | null) {
  S.join = { card, side, code };
  S.sheet = teamSheet(host.p);
  S.mode = 'join';
  host.render();
}
function roomCard(host: RoomHost, c: RoomCard, code: string | null = null): HTMLElement {
  const free = (side: RoomSide) => (side === 'a' ? c.a : c.b).some(s => !s);
  const inIt = !!c.mySide;
  return K.h('div.panel.rm-card' + (inIt ? '.mine' : ''), {},
    K.h('div.rm-top', {}, rules(c),
      K.h('span.dim', {}, `#${c.id} • ${c.open ? 'สาธารณะ' : 'ส่วนตัว'} • ปิดใน ${fmtLeft(c.expiresAt - now())}`)),
    sides(c.a, c.b),
    inIt
      ? K.h('div.row.rm-act', {},
        K.h('span.rm-code', { title: 'ส่งรหัสนี้ให้เพื่อนเพื่อเข้าห้อง' }, 'รหัสห้อง ', K.h('b', {}, c.code ?? '')),
        K.h('button', { onclick: () => { void navigator.clipboard?.writeText(c.code ?? '').then(() => host.toast('คัดลอกรหัสห้องแล้ว'), () => undefined); } }, 'คัดลอก'),
        K.h('button.danger', { disabled: S.busy, onclick: () => call(host, 'roomLeave', { id: c.id }) }, c.mine ? 'ปิดห้อง' : 'ออกจากห้อง'))
      : K.h('div.row.rm-act', {},
        K.h('button.primary', { disabled: !free('a'), onclick: () => openJoin(host, c, 'a', code) }, 'เข้าฝั่ง A'),
        K.h('button.primary', { disabled: !free('b'), onclick: () => openJoin(host, c, 'b', code) }, 'เข้าฝั่ง B')));
}

function showDone(host: RoomHost, d: RoomDone) {
  const won = d.winner === d.mySide, draw = d.winner === 'draw';
  host.openModal(() => K.h('div.rm-result', {},
    K.h('h2' + (draw ? '' : won ? '.win' : '.lose'), {}, draw ? 'เสมอ' : won ? 'ฝั่งคุณชนะ!' : 'ฝั่งคุณแพ้'),
    rules(d), sides(d.a, d.b, d.winner),
    K.h('div.rm-fights', {}, ...d.fights.map((f, i) => K.h('div.rm-fight', {},
      K.h('span', {}, `คู่ที่ ${i + 1}: `, K.h('b', {}, d.a[i]?.name ?? '?'), ` ${Math.round(f.hpA * 100)}% — ${Math.round(f.hpB * 100)}% `, K.h('b', {}, d.b[i]?.name ?? '?')),
      K.h('span.rm-won', {}, f.won === 'draw' ? 'เสมอ' : `ฝั่ง ${f.won.toUpperCase()} ชนะ`),
      K.h('button', { onclick: () => call(host, 'roomWatch', { id: d.id, ix: i }, r => { if (r.replay) { host.closeModal(); host.launchRoom(r.replay); } else host.render(); }) }, '▶ ดู')))),
    d.stake > 0 ? K.h('div.rm-gold' + (d.gold > 0 ? '.up' : d.gold < 0 ? '.down' : ''), {},
      d.gold > 0 ? `ได้รางวัล +${fmt(d.gold)} Gold (และเดิมพันคืน)` : d.gold < 0 ? `เสียเดิมพัน ${fmt(-d.gold)} Gold` : 'คืนเดิมพันทุกคน',
      K.h('div.dim', {}, 'Gold ของผู้เล่นที่ไม่ได้กดเริ่มคู่สุดท้ายส่งทางจดหมาย')) : null,
    K.h('div.row', {}, K.h('button.primary', { onclick: () => host.closeModal() }, 'ตกลง'))));
}

// ------------------------------------------------------------------ the team picker (shared by "new room" and "join")
function teamEditor(host: RoomHost, cap: number): { el: HTMLElement; block: string | null } {
  const p = host.p;
  const sheet = (S.sheet ??= teamSheet(p));
  const pick = (slot: number) => {
    const list = p.roster.filter(canFight).slice().sort((a, b) => b.level - a.level || b.rarity - a.rarity);
    host.openModal(() => K.h('div', {},
      K.h('h2', {}, `ทีมห้องประลอง • ตำแหน่ง ${slot + 1} ${slot < 2 ? '(แนวหน้า)' : '(แนวหลัง)'}`),
      K.h('div.grid', {},
        K.h('div.card.empty', { onclick: () => { sheet[slot] = null; keepSheet(sheet); host.closeModal(); host.render(); } }, '— ว่าง —'),
        ...list.map(k => host.knightCard(k, () => {
          const prev = sheet.indexOf(k.uuid);
          if (prev >= 0) sheet[prev] = sheet[slot];
          sheet[slot] = k.uuid;
          keepSheet(sheet); host.closeModal(); host.render();
        })))));
  };
  const slot = (i: number) => {
    const k = sheet[i] ? knight(p, sheet[i]!) : undefined;
    return k ? host.knightCard(k, () => pick(i)) : K.h('div.card.empty', { onclick: () => pick(i) }, '+ เลือกอัศวิน');
  };
  const bad = sheetBlock(p, sheet);
  const pw = bad ? 0 : teamSnap(p, sheet).power;
  const over = bad ? null : capBlock(cap, pw);
  const el = K.h('div.panel.rm-team', {},
    K.h('h3', {}, 'ทีมของคุณในห้องนี้'),
    K.h('div.form', {},
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหน้า'), K.h('div.slots', {}, slot(0), slot(1))),
      K.h('div.lane', {}, K.h('h4', {}, 'แนวหลัง'), K.h('div.slots', {}, slot(2), slot(3), slot(4)))),
    K.h('div.rm-pow' + (over ? '.over' : ''), {}, 'พลังทีม ', power(pw), cap > 0 ? K.h('span', {}, ` / เพดาน ${fmt(cap)}`) : null),
    bad || over ? K.h('div.rm-warn', {}, bad ?? over) : K.h('div.dim', {}, 'ทีมถูกบันทึกตามสภาพตอนนั่ง (อัปเกรดทีหลังไม่มีผลกับห้องนี้) • ลดพลังได้โดยเอาอัศวินออกหรือเปลี่ยนตัว'));
  return { el, block: bad ?? over };
}

const stakeNote = (v: RoomView, stake: number) => (stake > 0
  ? K.h('div.rm-note', {},
    `ผู้ชนะได้เดิมพันคืน + ${fmt(roomNet(stake))} Gold (ค่าธรรมเนียม ${Math.round(ROOM.fee.pct * 100)}%) • ผู้แพ้เสีย ${fmt(stake)} Gold`,
    K.h('div.dim', {}, `Gold ที่รับจากผู้เล่นอื่นใน 24 ชม.: ${fmt(v.goldIn)} / ${fmt(v.goldCap)} (รวมกับตลาด)`),
    v.stakeBlock ? K.h('div.rm-warn', {}, v.stakeBlock) : null)
  : K.h('div.rm-note.dim', {}, 'ห้องกระชับมิตร: ไม่มีใครได้หรือเสียอะไร'));

function numInput(value: number, max: number, set: (n: number) => void, host: RoomHost): HTMLInputElement {
  return K.h('input.rm-num', {
    type: 'number', inputMode: 'numeric', min: 0, max, value: String(value),
    onchange: (e: Event) => { const n = Math.floor(Number((e.target as HTMLInputElement).value)); set(Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0); host.render(); },
  }) as HTMLInputElement;
}

function createView(host: RoomHost, v: RoomView): HTMLElement {
  const f = S.form, p = host.p;
  const team = teamEditor(host, f.cap);
  const pw = sheetBlock(p, S.sheet!) ? 0 : teamSnap(p, S.sheet!).power;
  const opt = (on: boolean, label: string, click: () => void) => K.h('button.rm-opt' + (on ? '.on' : ''), { onclick: () => { click(); host.render(); } }, label);
  const poor = f.stake > (p.res.gold ?? 0);
  const block = team.block ?? (f.stake > 0 && v.stakeBlock ? v.stakeBlock : null) ?? (poor ? 'Gold ไม่พอวางเดิมพัน' : null);
  return K.h('div.rm-form', {},
    K.h('div.panel', {},
      K.h('h3', {}, 'เปิดห้องใหม่'),
      K.h('div.rm-field', {}, K.h('label', {}, 'รูปแบบ'), K.h('div.rm-opts', {}, ...ROOM.sizes.map(n => opt(f.size === n, sizeTh(n), () => { f.size = n; })))),
      f.size > 1 ? K.h('div.dim', {}, `${f.size} คนต่อฝั่ง: คนที่ ${Array.from({ length: f.size }, (_, i) => i + 1).join(', ')} ของสองฝั่งสู้กันเป็นคู่ ฝั่งที่ชนะมากคู่กว่าชนะห้อง (ชนะเท่ากันดู HP ที่เหลือรวม)`) : null,
      K.h('div.rm-field', {}, K.h('label', {}, 'เพดานพลังทีม'), numInput(f.cap, ROOM.cap.max, n => { f.cap = n; }, host),
        K.h('div.rm-opts', {}, opt(f.cap === 0, 'ไม่จำกัด', () => { f.cap = 0; }), pw > 0 ? opt(false, `เท่าทีมนี้ (${fmt(pw)})`, () => { f.cap = pw; }) : null)),
      K.h('div.rm-field', {}, K.h('label', {}, 'เดิมพัน (Gold ต่อคน)'), numInput(f.stake, ROOM.stake.max, n => { f.stake = n; }, host),
        K.h('div.rm-opts', {}, ...[0, 100, 1000, 5000].map(n => opt(f.stake === n, n ? fmt(n) : 'ไม่เดิมพัน', () => { f.stake = n; })))),
      stakeNote(v, f.stake),
      K.h('div.rm-field', {}, K.h('label', {}, 'การมองเห็น'), K.h('div.rm-opts', {},
        opt(f.open, 'สาธารณะ (ขึ้นรายการ)', () => { f.open = true; }), opt(!f.open, 'ส่วนตัว (เข้าด้วยรหัส)', () => { f.open = false; })))),
    team.el,
    K.h('div.row.rm-go', {},
      K.h('button', { onclick: () => { S.mode = 'list'; host.render(); } }, 'ย้อนกลับ'),
      K.h('button.primary', { disabled: !!block || S.busy, title: block ?? '', onclick: () => call(host, 'roomCreate', { size: f.size, cap: f.cap, stake: f.stake, open: f.open, sheet: S.sheet! },
        r => { if (r.ok) S.mode = 'list'; host.render(); }) }, f.stake > 0 ? `เปิดห้อง (วาง ${fmt(f.stake)} Gold)` : 'เปิดห้อง')));
}

function joinView(host: RoomHost, v: RoomView): HTMLElement {
  const j = S.join!, c = j.card, p = host.p;
  const team = teamEditor(host, c.cap);
  const poor = c.stake > (p.res.gold ?? 0);
  const block = team.block ?? (c.stake > 0 && v.stakeBlock ? v.stakeBlock : null) ?? (poor ? 'Gold ไม่พอวางเดิมพัน' : null);
  const last = [...c.a, ...c.b].filter(s => !s).length === 1;
  return K.h('div.rm-form', {},
    K.h('div.panel', {},
      K.h('h3', {}, `เข้าห้อง #${c.id} • ฝั่ง ${j.side.toUpperCase()}`),
      rules(c), sides(c.a, c.b), stakeNote(v, c.stake),
      K.h('div.dim', {}, last ? 'คุณคือคนสุดท้าย: กดแล้วเซิร์ฟเวอร์จะตัดสินผลทันที' : 'ยังรอผู้เล่นคนอื่น: ผลจะออกเมื่อครบทุกที่นั่ง (ออกจากห้องได้ก่อนครบ)')),
    team.el,
    K.h('div.row.rm-go', {},
      K.h('button', { onclick: () => { S.mode = 'list'; S.join = undefined; host.render(); } }, 'ย้อนกลับ'),
      K.h('button.primary', { disabled: !!block || S.busy, title: block ?? '', onclick: () => call(host, 'roomJoin', { id: c.id, side: j.side, sheet: S.sheet!, code: j.code },
        r => { if (r.ok) { S.mode = 'list'; S.join = undefined; } host.render(); if (r.done) showDone(host, r.done); }) }, c.stake > 0 ? `นั่ง (วาง ${fmt(c.stake)} Gold)` : 'นั่ง')));
}

function listView(host: RoomHost, v: RoomView): HTMLElement {
  const left = Math.max(0, v.limit - v.used);
  const findCode = () => {
    const code = S.code.trim().toUpperCase();
    if (!code) return;
    call(host, 'roomFind', { code }, r => { if (r.card) { if (r.card.mySide) host.toast('คุณอยู่ในห้องนี้แล้ว'); else return openJoin(host, r.card, r.card.a.some(s => !s) && !r.card.b.some(s => !s) ? 'a' : 'b', code); } host.render(); });
  };
  return K.h('div.rm-list', {},
    K.h('div.panel.rm-head', {},
      K.h('div', {},
        K.h('h3', {}, 'ห้องประลอง'),
        K.h('div.dim', {}, `ตั้งกติกาเอง: 1v1 / 2v2 / 3v3 เพดานพลัง และ Gold เดิมพัน • สู้แบบแถว ${ARENA.fight.limit} วินาทีในโคลอสเซียม • ไม่มีใครบาดเจ็บ ไม่กระทบคะแนนอารีน่า • มองไม่เห็นทีมของอีกฝั่งก่อนสู้`)),
      K.h('div.rm-quota', {},
        K.h('b', {}, `เหลือ ${left}/${v.limit}`), K.h('span.dim', {}, ` ครั้งวันนี้ • รีเซ็ตใน ${fmtLeft(v.dayEndsAt - now())}`),
        v.supporter ? K.h('div.rm-sup', {}, '★ ผู้สนับสนุนเซิร์ฟเวอร์') : K.h('div.dim', {}, `ผู้สนับสนุนเซิร์ฟเวอร์ได้วันละ ${ROOM.perDay.supporter} ครั้ง`))),
    K.h('div.row.rm-bar', {},
      K.h('button.primary', { disabled: left <= 0, onclick: () => { S.mode = 'create'; S.sheet = teamSheet(host.p); host.render(); } }, '+ เปิดห้องใหม่'),
      K.h('input.rm-codein', { value: S.code, maxLength: ROOM.codeLen, placeholder: 'รหัสห้อง', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false,
        oninput: (e: Event) => { S.code = (e.target as HTMLInputElement).value; },
        onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === 'Enter') findCode(); } }),
      K.h('button', { onclick: findCode }, 'เข้าด้วยรหัส'),
      K.h('button', { disabled: S.busy, onclick: () => { S.stale = true; host.render(); } }, '⟳ รีเฟรช')),
    v.mine.length ? K.h('div', {}, K.h('h4.rm-h', {}, 'ห้องที่คุณอยู่ (รอผู้เล่นครบ)'), ...v.mine.map(c => roomCard(host, c))) : null,
    K.h('div', {}, K.h('h4.rm-h', {}, 'ห้องที่เปิดรับ'),
      ...(v.open.length ? v.open.map(c => roomCard(host, c)) : [K.h('div.panel.dim', {}, 'ยังไม่มีห้องสาธารณะ — เปิดห้องเองแล้วชวนเพื่อนด้วยรหัสห้องได้')])),
    v.done.length ? K.h('div', {}, K.h('h4.rm-h', {}, 'ผลล่าสุด'),
      K.h('div.panel.rm-log', {}, ...v.done.map(d => {
        const won = d.winner === d.mySide, draw = d.winner === 'draw';
        return K.h('button.rm-row' + (draw ? '' : won ? '.win' : '.lose'), { onclick: () => showDone(host, d) },
          K.h('b', {}, draw ? 'เสมอ' : won ? 'ชนะ' : 'แพ้'), K.h('span', {}, `${sizeTh(d.size)} #${d.id}`),
          K.h('span.rm-names', {}, `${d.a.map(s => s.name).join(', ')} vs ${d.b.map(s => s.name).join(', ')}`),
          d.stake > 0 ? K.h('span.rm-g', {}, d.gold > 0 ? `+${fmt(d.gold)}` : d.gold < 0 ? `−${fmt(-d.gold)}` : '±0', ' Gold') : K.h('span.dim', {}, 'กระชับมิตร'));
      }))) : null);
}

export function roomView(host: RoomHost): HTMLElement {
  if (!host.online) return K.h('div.panel.dim', {}, 'ห้องประลองต้องเล่นออนไลน์ (ต้องมีผู้เล่นคนอื่น)');
  if (S.stale && !S.busy) { S.stale = false; queueMicrotask(() => call(host, 'roomHome', {})); }
  const v = S.view;
  if (!v) return K.h('div.dim.ar-wait', {}, 'กำลังเปิดห้องประลอง…');
  if (!v.unlocked) return K.h('div.panel.dim', {}, `ห้องประลองเปิดเมื่อผ่านหอคอยชั้น ${ROOM.unlockFloor}`);
  return S.mode === 'create' ? createView(host, v) : S.mode === 'join' && S.join ? joinView(host, v) : listView(host, v);
}
