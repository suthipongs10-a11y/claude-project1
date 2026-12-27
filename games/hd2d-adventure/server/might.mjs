// How hard a traveller can hit at the very most, from what the server knows of him: level, gear, skills, companions. A page says how much each of its blows
// took off; what is beyond this is cut. The bound is generous on purpose (everything lit, every skill the moment it is ready, blessed by friends): nobody
// who really plays must ever feel it. It stops made-up numbers, not good players.
import { stats, edges, attack, petGear, CRIT, CDMG } from '../src/items.js';
import { JOBS, NOVICE, might, haste } from '../src/jobs.js';
import { isWay, wayNo, vals, UNHOLY } from '../src/ways.js';
import { petStats, petMight, zeal, powerOf, nature, PETS, FINAL, GREAT } from '../src/pets.js';
import { greatMight, SOON } from '../src/powers.js';
import { steedOf, rideStats } from '../src/riding.js';
import { KIND, kindOf, against, ELEMENT } from '../src/kinds.js';
import { KINDS } from '../src/beasts.js';

/** what one cast does to ONE big foe that stands in all of it, in shares of the attack power: [first form, greater form (awake), seconds between two, seconds of the chain
 *  of plain blows]. The numbers stand in combat.js, classes.js, merchant.js and the arts; test: S/r28/t/might.mjs */
const BASE = {
  novice: { atk: [3.85, 3.85, 0.838], s1: [1.9, 1.9, 5], s2: [1.7, 1.7, 4.5] },
  knight: { atk: [4, 6.1, 0.891], s1: [2, 6, 3.2], s2: [5.1, 10.5, 6], s3: [11, 18, 9], ult: [9, 15] }, mage: { atk: [3.55, 10.65, 0.897], s1: [3.1, 6.1, 4.5], s2: [3.2, 4.6, 6.5], s3: [11.9, 17.85, 10], ult: [25.9, 37.3] },
  archer: { atk: [4.18, 9.42, 0.924], s1: [3.1, 11.5, 3.6], s2: [5.95, 9.35, 6], s3: [12.48, 18.72, 9], ult: [9.2, 13.6] }, priest: { atk: [3.65, 8.45, 0.897], s1: [7.6, 13.6, 3.8], s2: [2.4, 3.6, 11], s3: [1.5, 1.5, 12], ult: [27.1, 37.9] },
  assassin: { atk: [3.94, 4.93, 0.825], s1: [2.1 * 1.6, 3.3 * 1.6 /* always a critical one */, 3.4], s2: [13.8, 20.1, 6], s3: [9.24, 13.58, 10], ult: [19.15, 25.1] }, merchant: { atk: [5.15, 7.25, 1.135], s1: [2.3, 3.4, 3.8], s2: [5.58, 9.3, 6], s3: [6, 9.3, 9], ult: [9, 15] } };
/** the skills of the ways, by number: 2, 4, 5, 6 of each */
const WAY = {
  knight: [[4.4, 10.2, 15, 34], [3.8, 7.5, 16.2, 33]], mage: [[5.85, 9.6, 19.1, 34.4], [4.2, 7.6, 15, 32.8], [4.1, 12.6, 16.15, 35], [3.9, 8.4, 15.3, 34], [4.8, 8.4, 16.8, 35]], archer: [[2.6 * 1.6, 8.6, 21.97, 34], [3.9, 9.3, 16.4, 34.5]],
  priest: [[0, 3, 8.5, 16], [4.2, 7.7, 16.8, 34.8]], assassin: [[4.4, 4.8, 17.88, 35], [5.9, 11.2, 16.5, 36]], merchant: [[3, 12.4, 17.4, 35.1], [4.5, 4, 16.5, 35]] };
const HITS = { bite: 3, fan: 5, rain: 6, leap: 1, rush: 1, nova: 1, spit: 1 }, KEYS = 6 /* buttons */, FALL = 6.4 /* out of the sky onto somebody */, SIDE = 1.5 /* fire, wind and what two elements make together, a second */,
  LUCK = 1.25 /* weakened, cracked, from above: each of them 1.2 to 1.25, seldom together and never all the time */, CAST = 0.5 /* s: nobody begins two skills at once */, HEAP = 3 /* so many of the strongest within one blink; the others come out of what flows in meanwhile */, BLESSED = 1.25, SLACK = 1.1, PLENTY = LUCK * BLESSED * SLACK;

/** { own: [at once, a second], aid: [the same of his companions], s: his values, un }, in points of life of a foe that is made of nothing in particular. n = made-up companions beside him */
export function power(t, lv, n = 0) {
  const s = stats(t), e = edges(t), B = BASE[t.job || 'novice'], S = (t.job ? JOBS[t.job] : NOVICE).skills, adv = +!!t.adv, up = (t.sk.ult || 0) > 0, L = [], boon = { might: 0, crit: 0, haste: 0, cdr: 0, echo: 0, burn: 0, next: 0, first: 0 };
  for (const k in S) { const r = t.sk[k] || 0; if (!r || !S[k].cd && !B[k]) continue; const w = isWay(k); if (w) { const v = vals(S[k], r), q = +k[2]; for (const b in boon) if (v[b] && !(b === 'burn' && q === 2) && !(b === 'might' && t.job === 'priest')) boon[b] += v[b]; const raw = WAY[t.job]?.[wayNo(k) - 1]?.[{ 2: 0, 4: 1, 5: 2, 6: 3 }[q]]; if (raw) L.push([raw * might(r) * (e[wayNo(k)] || 1), S[k].cd * haste(r)]); } else if (B[k] && k !== 'ult') { const g = t.job ? r : r + 2; L.push([B[k][up ? 1 : adv] * might(g), B[k][2] * haste(g)]); } }
  const quick = (1 - Math.min(0.6, s.haste + boon.haste)) * (up ? 0.8 : 1), wait = quick * (1 - Math.min(0.4, s.cdr + boon.cdr)), sharp = CDMG + s.cdmg, mean = 1 + Math.min(1, CRIT + s.crit + boon.crit) * (sharp - 1), again = 1 + s.again + boon.echo, cry = [t.pets[t.pet], t.pets[t.mount]].some(p => p?.k === 'wolf' && p.sk[FINAL]) ? 1.15 : 1;
  const atk = attack(lv, { ...s, might: s.might + boon.might }, t.job) * (up ? 1.4 : 1) * cry, six = [...L].sort((a, b) => b[0] - a[0]).slice(0, KEYS), rate = [...L].sort((a, b) => b[0] / b[1] - a[0] / a[1]).slice(0, KEYS), ult = up ? B.ult[adv] * might(t.sk.ult) : 0, chain = (up && adv ? B.atk[1] : B.atk[0]) * e.atk, top = six[0]?.[0] || 0;
  const busy = rate.reduce((a, q) => a + CAST / (q[1] * wait), 0); let once = six.slice(0, HEAP).reduce((a, q) => a + q[0], 0) * (1 + boon.next) + Math.max(ult, top) * boon.first + ult + chain * 2 + FALL + SIDE * 3, dps = chain / (B.atk[2] * quick) * Math.max(0.3, 1 - busy) + rate.reduce((a, q) => a + q[0] / (q[1] * wait), 0) / Math.max(1, busy) * (1 + boon.next * 0.7) + ult / 15;
  once *= (mean + sharp) / 2 * again * 0.7 /* measured: a real fighter on auto never owes a quarter of what is left */; dps = dps * mean * again + (SIDE + boon.burn) * Math.max(...Object.values(e).filter(Number.isFinite)) * 1.3;
  const m = steedOf(t); if (m) { const R = rideStats(t, m, nature(m)?.v || 0), k = R.dmg * (R.act.move === 'surge' ? 2 : 1); once += k * sharp; dps += k * mean / Math.max(3, R.cd * 0.95); }
  let aid = 0, more = 0; const p = t.pets[t.pet]; if (p) {
    const v = powerOf(p); if (v?.dmg) { once += v.dmg; dps += v.dmg / v.wait; } if (v?.first) once *= 1 + v.first * 0.5; const q = petStats(p, petGear(p)), hit = (14 + 4 * p.lv) * (1 + p.lv / 20) * q.power * zeal(p); let a = 0, b = 0;
    for (const i of [0, 1]) { const [, move, cd, dmg] = act(PETS[p.k].sk[i]), r = p.sk[i] || 0; if (r && HITS[move]) { const f = dmg * HITS[move] * petMight(r); a += f; b += f / (cd * (1 - q.quick) * 0.94); } } const g = GREAT[p.k], r = p.sk[FINAL] || 0; if (r) { const f = g.dmg * greatMight(r) * (g.move === 'reap' ? 2 : 1); a += f; b += f / (SOON * 0.94); } aid += hit * a * 1.8; more += hit * b * 1.16; }
  if (n) { const hit = (16 + 4 * lv) * 0.3 * 1.4 * n; aid += hit * 45 * 1.8; more += hit * 14 * 1.16; }
  return { own: [once * atk, dps * atk], aid: [aid, more], s, un: e.un || 0 }; }
/** a skill of a companion, however the table writes it down */
const act = q => Array.isArray(q) ? q : [q.name, q.act || q.move, q.cd, q.dmg];

const best = {}; /** the most an element can do to this kind */ const element = k => best[k] ||= Math.max(...ELEMENT.map(a => against(a, kindOf(k))));
/** [at once, a second] against one foe of this kind, with all that may come on top */
export function limit(P, kind) { const K = KINDS[kind], { s } = P, f = element(kind) * PLENTY, g = f * (K?.boss || K?.mini ? 1 + s.giant : 1) * (UNHOLY.has(kind) ? 1 + s.holy + P.un : 1) * (1 + (s['v_' + kindOf(kind).race] || 0)); return [P.own[0] * g + P.aid[0] * f, P.own[1] * g + P.aid[1] * f]; }

const LAST = 20000 /* ms: a shot, a wound or a tower of stone still has the strength of the moment it was made */;
/** the strength of one traveller as time goes by: the best of the last twenty seconds counts */
export class Might {
  constructor() { this.L = []; this.at = -1e9; this.by = {}; }
  /** looked up again every few seconds, or when a blow seems too strong (again) */
  look(t, lv, n, now, again) { if (now - this.at < (again ? 250 : 2500)) return; this.at = now; const P = power(t, lv, n), sig = JSON.stringify([P.own, P.aid, P.s, P.un]), l = this.L.at(-1); if (l?.sig === sig) { l.till = now; if (this.L.length < 2 || this.L[0].till > now - LAST) return; } else this.L.push({ P, sig, till: now }); while (this.L.length > 1 && this.L[0].till < now - LAST) this.L.shift(); if (this.L.length > 30) this.L.splice(0, 1); this.by = {}; }
  of(kind) { return this.by[kind] ||= this.L.map(q => limit(q.P, kind)).reduce((a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1])], [0, 0]); }
}
