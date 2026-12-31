// Who plays how much, on the owner's page: the list of those who play most, and the days of one player (server/diary.mjs keeps them).
import { el, num, short, span, day, table, empty } from './somsee_kit.js';
import { landOf, jobNow } from './somsee_game.js';

/** what can be looked at -> [name, back, days], as the server wants it */
export const RANGES = { today: ['วันนี้', 0, 1], last: ['เมื่อวาน', 1, 1], week: ['7 วันล่าสุด', 0, 7], two: ['14 วันล่าสุด', 0, 14] };
const time = m => m ? span(m * 60) : '0 นาที', rest = s => Math.max(0, s.m - s.a - s.f), hh = i => `${String(i).padStart(2, '0')}:00`;
/** the time as one bar in three parts, and the same in words: nobody has to know the colours */
export function parts(s) {
  const e = el('div', 'tmp'), b = el('span', 'tmb'), p = el('p'); b.setAttribute('aria-hidden', 'true'); for (const [c, name, v] of [['au', 'ออโต้', s.a], ['ha', 'สู้เอง', s.f], ['re', 'ไม่ได้สู้', rest(s)]]) { if (!v) continue; const i = el('i', c); i.style.flexGrow = v; b.append(i); const t = el('span', c); t.append(el('i'), `${name} ${time(v)} (${num(v / s.m * 100)}%)`); p.append(t); } e.append(b, p); return e; }
/** the 24 hours of the day, the fuller the darker. Over several days it is the average of them */
export function hours(s, days = 1) {
  const e = el('div', 'tmh'), g = el('span', 'tmg'), t = el('span', 'tmt'), on = s.h.map((v, i) => [i, v / days]).filter(q => q[1] >= 1), runs = []; for (const [i] of on) { const l = runs.at(-1); if (l && l[1] === i) l[1] = i + 1; else runs.push([i, i + 1]); }
  const said = runs.map(([a, b]) => `${hh(a)}–${hh(b)}`).join(', '); g.setAttribute('role', 'img'); g.setAttribute('aria-label', said ? `เล่นช่วง ${said}` : 'เล่นไม่ถึงนาทีต่อชั่วโมง'); s.h.forEach((v, i) => { const m = Math.min(60, v / days), c = el('i'); if (m > 0) c.style.setProperty('--v', `${Math.round(22 + m / 60 * 78)}%`); c.title = `${hh(i)} เล่น ${num(m)} นาที`; g.append(c); }); for (const i of [0, 6, 12, 18, 24]) t.append(el('small', '', String(i).padStart(2, '0'))); e.append(g, t); return e; }
/** what is worth a look. The watch has its own marks; these are only about the time */
export const odd = s => [s.run >= 720 && `เล่นติดกัน ${time(s.run)}`, s.a >= 1080 && s.days === 1 && 'เปิดออโต้เกือบทั้งวัน', s.k > 300 && s.a + s.f > 0 && s.k / (s.a + s.f) > 60 && `ล้มเร็วมาก นาทีละ ${num(s.k / (s.a + s.f))} ตัว`].filter(Boolean);
const facts = s => { const w = s.a + s.f; return [`ติดกันนานสุด ${time(s.run)}`, `เข้าเกม ${num(s.n)} ครั้ง`, `ล้ม ${num(s.k)} ตัว${w >= 10 ? ` (นาทีละ ${num(s.k / w, 1)})` : ''}`, `EXP ${short(s.x)}`, `ได้ ${short(s.g)} เหรียญ`]; };
const climbed = s => s.c.map(([n, a, b]) => [n, b > a ? `เลเวล ${num(a)} → ${num(b)}` : `เลเวล ${num(b)}`]), lands = L => L.map(([k, m]) => `${landOf(k)} ${time(m)}`).join(' · ');

/** one line of the list. p: { tn, lv, job, on, score, s: the sum of his days } */
export function heavy(p, i, name, days, tag) {
  const s = p.s, b = el('button', 'hv'); b.type = 'button'; b.dataset.k = p.id; const h = el('span', 'hv1'), who = el('span', 'hvn'), t = el('span', 'hvt'), up = s.c.find(c => c[0] === p.tn), lv = up && up[2] > up[1] ? `เลเวล ${num(up[1])} → ${num(up[2])}` : `เลเวล ${num(p.lv)}`; who.append(el('i', p.on ? 'dot on' : 'dot'), el('b', '', name), el('small', '', `${jobNow(p)} · ${lv}`)); if (p.on) who.append(tag('ออนไลน์อยู่', 'on')); if (p.score >= 25) who.append(tag('มีข้อสังเกต ดูที่หน้าตรวจตรา', 'bad')); for (const o of odd(s)) who.append(tag(o, 'warn'));
  t.append(el('b', '', time(s.m)), el('small', '', s.days > 1 ? `วันละ ${time(Math.round(s.m / s.days))}` : 'รวม')); h.append(el('span', 'hvi', num(i)), who, t); b.append(h, parts(s), hours(s, s.days), el('span', 'hvf', facts(s).join(' · ')), el('span', 'hvf', `อยู่ที่ ${lands(s.w.slice(0, 3))}`)); return b; }

/** the days of one player, on his sheet */
export function days(L, since) {
  if (!L?.length) return [empty('ยังไม่มีเวลาเล่นที่จดไว้', `เริ่มจดเมื่อ ${day(since)}`)]; const r = L[0], e = el('div', 'tmd'); e.append(el('p', 'q', `${day(r.t)}: เล่น ${time(r.m)}`), parts(r), hours(r), el('p', 'late', facts(r).join(' · ')), el('p', 'late', `อยู่ที่ ${lands(Object.entries(r.w).sort((a, b) => b[1] - a[1]).slice(0, 3))}`));
  return [e, table('เวลาเล่นแต่ละวัน', [['วันที่'], ['เล่น', 'n'], ['ออโต้', 'n'], ['สู้เอง', 'n'], ['ติดกันนานสุด', 'n'], ['ล้ม', 'n'], ['เลเวล']], L.map(r => [day(r.t), time(r.m), time(r.a), time(r.f), time(r.run), num(r.k), climbed(r).map(([n, s]) => r.c.length > 1 ? `${n} ${s}` : s).join(', ')])), el('p', 'hint', 'จดย้อนหลัง 14 วัน วันเริ่มเที่ยงคืนเวลาไทย')]; }
