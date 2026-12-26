// The skills of the ways, put together: names and numbers from ways.js, what is to be seen and done from arts_<class>.js. classes.js asks for
// them when somebody of the greater form is dressed.
//
// One entry of an arts file:  x24: { icon: '<path .../>', r: 8, go(f, dir, { P, A, V, S, au, quick, s, v, r }) { ... } }
//   icon = what is drawn inside <svg viewBox="0 0 24 24"> with lines only (the passive x21 has just that)
//   r    = from how far away (metres, to the body of the foe) the auto mode uses it; far = and no nearer than this
//   when(q) = instead of the usual rule: q = { e distance, close foes within 3.4 m, pack foes round the target, strong, hurt somebody of the team, down one lies there }
//   au   = the element, if it is not that of the way
//   go   = s: the skill of ways.js (hit, times, end, heal, name), v: what grows with the rank, already looked up ({ t: 6, crack: 0.12 }), r: the rank
import { JOBS } from './jobs.js';
import { WAYS, partNo, wayNo } from './ways.js';
import { AURA } from './vfx.js';
import { arts as knight } from './arts_knight.js';
import { arts as pyre } from './arts_mage_a.js';
import { arts as gale } from './arts_mage_b.js';
import { arts as archer } from './arts_archer.js';
import { arts as priest } from './arts_priest.js';
import { arts as assassin } from './arts_assassin.js';
import { arts as merchant } from './arts_merchant.js';

const ARTS = { knight, mage: { ...pyre, ...gale }, archer, priest, assassin, merchant };
/** the element of a way; the others take that of the fighter */
const EL = { mage: ['fire', 'frost', 'wind', 'earth', 'shadow'], priest: ['holy', 'holy'] };
/** { skills, arts, icons } for the class of somebody who has gone up */
export function waysOf(job) {
  const skills = {}, arts = {}, icons = {}, L = JOBS[job].skills, M = ARTS[job]; for (const n in L) { const s = L[n]; if (!s.way) continue; const a = M[n] || {}; icons[n] = a.icon || M[`x${s.way}1`]?.icon || '<circle cx="12" cy="12" r="8"/>'; if (s.passive) continue;
    const au = a.au || EL[job]?.[s.way - 1]; skills[n] = { ...s, au: au && AURA[au] ? au : null, r: a.r ?? 6, far: a.far || 0, when: a.when, calm: !!s.buff && !s.hit, unholy: job === 'priest' && s.way === 2 }; arts[n] = (f, dir, o) => a.go?.(f, dir, o); }
  return { skills, arts, icons }; }
/** the order in which the auto mode thinks of them: blessings, the last secret, the great one, the second blow, the first */
const TURN = { 3: 0, 6: 1, 5: 2, 4: 3, 2: 4 };
export const inTurn = L => L.filter(n => n && n[0] === 'x').sort((a, b) => TURN[partNo(a)] - TURN[partNo(b)] || wayNo(a) - wayNo(b));
/** is this the moment for it? */
export const fit = (f, n, s, q) => s.when ? s.when(q, f, n) : q.e <= s.r && (!s.far || q.e >= s.far) /* inside a giant it is less than nothing */ && (s.buff ? !f.has(n) : s.top || s.big ? q.strong || q.pack > 1 : s.part === 4 ? q.strong || q.pack > 1 || q.close > 1 : true);
export { WAYS };
