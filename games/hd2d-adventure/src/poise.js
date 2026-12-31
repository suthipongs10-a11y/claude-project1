// What there is to do by hand in a fight with a great one: to break into the big move it is drawing back for, to roll through a blow at the last moment, and, once
// both have thrown it off its feet, one last great blow for everybody. Rules only: the page has them in foil.js, the server in wild.mjs. The auto mode does none of it.
import { KINDS } from './beasts.js';

/** near = m from its skin to break into a move, reach = m for the last blow; win = s before the blow falls in which the press counts, late = the same as a share of the whole sign at the most (of a short sign
 *  more would be all of it); wait = s until it can be broken into again: it is on its guard now; open = s it then needs to collect itself, least = s a sign must last to be broken into at all.
 *  fill = what each deed adds to the bar, need = the bar, more = so much longer it is after each fall, most = and never longer; down = s it lies there, rest = s after that in which nothing adds up;
 *  crowd = so many who roll through the same blow add to the bar, blow = what the last blow is worth against a plain one (it is always a critical one);
 *  gain = what each deed adds to the EXP and the coins of whoever did it, cap = and no more than that */
export const FOIL = { near: 8, reach: 11, win: 0.36, late: 0.6, wait: 14, open: 1.1, least: 0.34, fill: { foil: 34, dodge: 9 }, need: 100, more: 0.2, most: 2, down: 3.4, rest: 18, crowd: 2, blow: 3.2, gain: { foil: 0.06, end: 0.05, dodge: 0.01 }, cap: 0.3 };
/** who can be thrown off his feet: every great one but the god of all bosses, who leaves nobody such a moment */
export const shaky = K => !!K && !!(K.boss || K.mini) && !K.god;
/** the golem has no table of moves: this is the number of its slam on the wire (mobs.js) */
export const SLAM = 36;
/** is move i of this kind one that can be broken into, and how long is its sign at the most, in s: angry it is shorter, frozen longer */
export const sign = (kind, i) => { const K = KINDS[kind], s = K?.skills?.[i]; return !shaky(K) ? 0 : K.skills ? s && !s.plain && s.w >= FOIL.least ? s.w : 0 : i === SLAM ? 1.25 : 0; };
/** s before the blow from which on a press counts, when the whole sign lasts so long */
export const grace = all => Math.min(FOIL.win, all * FOIL.late);

/** how firmly one of them stands, and who has done what to it. now = ms of one clock */
export class Poise {
  constructor() { this.v = 0; this.falls = 0; this.foilT = this.end = -1e9; this.rows = new Map(); this.done = new Set(); this.same = new Set(); this.dodgeT = -1e9; this.dodges = 0; }
  row(who) { let r = this.rows.get(who); if (!r) this.rows.set(who, r = { foil: 0, dodge: 0, end: 0, t: -1e9 }); return r; }
  get need() { return FOIL.need * Math.min(FOIL.most, 1 + FOIL.more * this.falls); }
  /** how full the bar is, 0..1 */
  get share() { return Math.min(1, this.v / this.need); }
  down(now) { return now < this.end; }
  /** may it be broken into: not while it lies there, and not again so soon */
  open(now, slack = 0) { return !this.down(now) && now - this.foilT >= FOIL.wait * 1000 - slack; }
  /** adds to the bar. true = that was too much, down it goes */
  add(v, now) { if (now < this.end + FOIL.rest * 1000) return false; this.v += v; if (this.v < this.need) return false; this.v = 0; this.falls++; this.end = now + FOIL.down * 1000; this.done.clear(); return true; }
  /** somebody broke into its move. 0 = that did not count, 1 = it did, 2 = and it falls, 3 = a friend was a blink of an eye faster: his is the bar, but this one did it as well */
  foil(who, now, slack = 0) { if (now - this.foilT < 700 && !this.same.has(who)) { this.same.add(who); this.row(who).foil++; return 3; } if (!this.open(now, slack)) return 0; this.foilT = now; this.same = new Set([who]); this.row(who).foil++; return this.add(FOIL.fill.foil, now) ? 2 : 1; }
  /** somebody rolled through a blow at the last moment. The same answers; blows that fall together are one, and only the first few who got out of it add to the bar */
  dodge(who, now) { const r = this.row(who); if (this.down(now) || now - r.t < 1200) return 0; r.t = now; r.dodge++; if (now - this.dodgeT > 900) { this.dodgeT = now; this.dodges = 0; } return ++this.dodges > FOIL.crowd ? 3 : this.add(FOIL.fill.dodge, now) ? 2 : 1; }
  /** the last great blow, once for everybody each time it lies there */
  finish(who, now, slack = 0) { if (now >= this.end + slack || this.done.has(who)) return false; this.done.add(who); this.row(who).end++; return true; }
  /** so much more EXP and coins for him */
  bonus(who) { const r = this.rows.get(who), G = FOIL.gain; return r ? Math.min(FOIL.cap, Math.round((r.foil * G.foil + r.end * G.end + r.dodge * G.dodge) * 100) / 100) : 0; }
}
