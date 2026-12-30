// How long the auto mode may play in a day. The hours belong to the account, not to one traveller: they lie beside the coins of the guild in t.fair, which all travellers
// of an account share: t.fair.autoT = { d: the day it counts for, u: seconds used, m: minutes a day allowed }. Where there is a server it counts, and its owner says how
// many hours there are (somsee, rules.hours); the page counts along so that the time on the button runs. Without a server the page counts alone.
import { fairOf } from './trade.js';
import { dayOf } from './bond.js';

export const /** as good as no limit at all */ OPEN = 24, /** until the owner says otherwise. The players like the auto mode: it costs them things (orders.js, LAZY), not hours */ HOURS = OPEN;
const DAY = OPEN * 60;
/** minutes a day, as this traveller knows it */
export const span = t => t?.fair?.autoT?.m ?? HOURS * 60;
export const free = t => span(t) >= DAY;
/** seconds left today */
export const left = (t, now) => { const a = t?.fair?.autoT, m = span(t) * 60; return free(t) ? Infinity : a && a.d === dayOf(now) ? Math.max(0, m - a.u) : m; };
/** the clock goes on by dt seconds. true = something the page has to hear of: another day, other hours, or none left */
export function meter(t, now, dt, hours = HOURS) {
  const a = fairOf(t).autoT ||= { d: 0, u: 0, m: -1 }, d = dayOf(now), m = Math.round(hours * 60); let on = false; if (a.d !== d) { a.d = d; a.u = 0; on = true; } if (a.m !== m) { a.m = m; on = true; }
  if (dt > 0 && m < DAY && a.u < m * 60) { a.u = Math.min(m * 60, Math.round((a.u + dt) * 10) / 10); if (a.u >= m * 60) on = true; } return on; }
/** in words, whole minutes, never less than there are */
export const words = s => { const m = Math.ceil(s / 60), h = Math.floor(m / 60); return h ? `${h} ชั่วโมง${m % 60 ? ` ${m % 60} นาที` : ''}` : `${m} นาที`; };
/** on the button: 1:42 */
export const short = s => { const m = Math.ceil(s / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
