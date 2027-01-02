// How hard a traveller can hit at the very most, from what the server knows of him: level, gear, skills, companions. A page says how much each of its blows
// took off; what is beyond this is cut. The bound is generous on purpose (everything lit, every skill the moment it is ready, blessed by friends): nobody
// who really plays must ever feel it. It stops made-up numbers, not good players.
import { stats, edges, attack, petGear, item, bladeOf, CRIT, CDMG } from '../src/items.js';
import { JOBS, NOVICE, might, haste } from '../src/jobs.js';
import { isWay, wayNo, vals, UNHOLY, BLESS, blessing } from '../src/ways.js';
import { petStats, petMight, zeal, powerOf, nature, PETS, FINAL, GREAT } from '../src/pets.js';
import { greatMight, SOON } from '../src/powers.js';
import { steedOf, rideStats } from '../src/riding.js';
import { kindOf, elementOf, against, feud } from '../src/kinds.js';
import { KINDS } from '../src/beasts.js';
import { GREEN } from '../src/bout.js';
import { POWERS, powersOn, armourOf } from '../src/soulpowers.js';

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
  CAST = 0.5 /* s: nobody begins two skills at once */, HEAP = 3 /* so many of the strongest within one blink; the others come out of what flows in meanwhile */;
/** the lights a class may choose from as long as its weapon has none of its own (auras in classes.js), and those of its ways */
const DYE = { knight: ['frost', 'storm', 'fire'], mage: ['fire', 'frost', 'storm'], archer: ['wind', 'fire', 'frost', 'storm'], priest: ['holy', 'fire', 'frost', 'storm'], assassin: ['shadow', 'fire', 'frost', 'storm'], merchant: ['fire', 'storm', 'frost'] }, ROAD = { knight: ['', ''], archer: ['', ''], merchant: ['', ''], mage: ['fire', 'frost', 'wind', 'earth', 'shadow'], priest: ['holy', 'holy'], assassin: ['', 'venom'] };
/** with what elements he can strike at all */
function lights(t, faith) { const L = new Set(['plain']), c = bladeOf(t) /* an oil, or what the smith has forged in */, I = item(t.arm), p = t.pets[t.pet], m = steedOf(t); if (c) L.add(c); else if (I?.aura) L.add(elementOf(I.aura)); else for (const a of DYE[t.job] || []) L.add(elementOf(a)); if (t.job === 'priest' || faith) L.add('holy'); (ROAD[t.job] || []).forEach((a, i) => { if (a && t.sk[`x${i + 1}2`]) L.add(elementOf(a)); }); for (const q of [p, m]) if (q) L.add(elementOf(PETS[q.k].au)); if (p?.k === 'salamander') L.add('fire'); return [...L]; }

/** the numbers above count every skill the moment it is ready and every part of it. So much of that a real fighter gets done, twice and more what auto does (measured in the page, S/r28/t/lim_*):
 *  a second for the young, then for each way from level 50 and for each from level 100; and at once */
const SHARE = { novice: [0.8], knight: [0.85, [1.2, 0.85], [0.8, 0.95]], mage: [1.1, [1.1, 1.1, 1.45, 1.05, 1.35], [0.75, 1, 1.6, 0.95, 1.25]], archer: [1.15, [1, 1.1], [0.85, 1.25]], priest: [0.9, [0.45, 0.7], [0.5, 0.8]], assassin: [0.95, [1.35, 1.25], [1.4, 0.8]], merchant: [0.8, [0.85, 0.95], [0.8, 0.6]] },
  BURST = { novice: [0.55], knight: [0.2, [0.35, 0.2], [1.3, 0.55]], mage: [0.35, [0.25, 0.15, 0.15, 0.25, 0.2], [0.35, 0.55, 0.12, 0.4, 0.5]], archer: [0.45, [0.3, 0.2], [0.3, 0.4]], priest: [0.2, [0.15, 0.25], [0.15, 0.4]], assassin: [0.25, [0.12, 0.15], [0.55, 0.55]], merchant: [0.25, [0.15, 0.15], [0.2, 0.6]] }, MORE = [1, 1] /* and of the calculated strength of animals and companions */;
/** who has put only a point or two into another way has little of its strength */
function share(t, lv) { const R = t.adv ? ROAD[t.job].map((_, i) => { let n = 0; for (const k in t.sk) if (isWay(k) && wayNo(k) === i + 1) n += t.sk[k]; return n ? Math.min(1, 0.6 + 0.1 * n) : 0; }) : [], any = R.some(Boolean); return [SHARE, BURST].map(T => { const [y, ...A] = T[t.job || 'novice'], w = t.adv && A[lv >= 100 ? 1 : 0]; return w ? Math.max(...w.map((q, i) => any ? q * R[i] : q)) : y; }); }
/** { own: [at once, a second], ride: [the same of his mount and of what his animal lends him], aid: [of his animal], s: his values, un, with: elements, end: seconds between two of the last strokes that fell at once }, in points of
 *  life of a foe that is made of nothing in particular. gifts = { blessing: rank } of real friends */
export function power(t, lv, gifts = {}, shareOf = share) {
  const s = stats(t), e = edges(t), B = BASE[t.job || 'novice'], S = (t.job ? JOBS[t.job] : NOVICE).skills, adv = +!!t.adv, up = (t.sk.ult || 0) > 0, L = [], boon = { might: 0, crit: 0, haste: 0, cdr: 0, echo: 0, burn: 0, next: 0, first: 0 }, gems = powersOn(t); if (gems.has('alpha')) boon.haste += POWERS.alpha.haste;
  const own = {}; for (const id in BLESS) { const [job, k, L] = BLESS[id], mine = t.job === job && t.sk[k] || 0, r = Math.max(mine, gifts[id] || 0); if (mine) own[k] = 1; if (r) { const q = blessing(id, r).per; for (const b of L) if (b in boon) boon[b] += q[b]; } }
  for (const k in S) { const r = t.sk[k] || 0; if (!r || !S[k].cd && !B[k]) continue; const w = isWay(k); if (w) { const v = vals(S[k], r), q = +k[2]; if (!own[k]) for (const b in boon) if (v[b] && !(b === 'burn' && q === 2)) boon[b] += v[b]; const raw = WAY[t.job]?.[wayNo(k) - 1]?.[{ 2: 0, 4: 1, 5: 2, 6: 3 }[q]]; if (raw) L.push([raw * might(r) * (e[wayNo(k)] || 1), S[k].cd * haste(r)]); } else if (B[k] && k !== 'ult') { if (S[k].grow) { const v = vals(S[k], r); for (const b in boon) if (v[b]) boon[b] += v[b]; } const g = t.job ? r : r + 2; L.push([B[k][up ? 1 : adv] * might(g), B[k][2] * haste(g)]); } }
  const quick = (1 - Math.min(0.6, s.haste + boon.haste)) * (up ? 0.8 : 1), wait = quick * (1 - Math.min(0.4, s.cdr + boon.cdr)), sharp = CDMG + s.cdmg, mean = 1 + Math.min(1, CRIT + s.crit + boon.crit) * (sharp - 1), again = 1 + s.again + boon.echo, cry = [t.pets[t.pet], t.pets[t.mount]].some(p => p?.k === 'wolf' && p.sk[FINAL]) ? 1.15 : 1;
  const atk = attack(lv, { ...s, might: s.might + boon.might }, t.job) * (up ? 1.4 : 1) * cry, six = [...L].sort((a, b) => b[0] - a[0]).slice(0, KEYS), rate = [...L].sort((a, b) => b[0] / b[1] - a[0] / a[1]).slice(0, KEYS), ult = up ? B.ult[adv] * might(t.sk.ult) : 0, chain = (up && adv ? B.atk[1] : B.atk[0]) * e.atk * (1 + s.twin) /* a blow that lands twice */, top = six[0]?.[0] || 0;
  const busy = rate.reduce((a, q) => a + CAST / (q[1] * wait), 0); let once = six.slice(0, HEAP).reduce((a, q) => a + q[0], 0) * (1 + boon.next) + Math.max(ult, top) * boon.first + ult + chain * 2 + FALL + SIDE * 3, dps = chain / (B.atk[2] * quick) * Math.max(0.3, 1 - busy) + rate.reduce((a, q) => a + q[0] / (q[1] * wait), 0) / Math.max(1, busy) * (1 + boon.next * 0.7) + ult / 15;
  const form = shareOf(t, lv); once *= form[1] * (mean + sharp) / 2 * again; dps = form[0] * (dps * mean * again + (SIDE + boon.burn) * Math.max(...Object.values(e).filter(Number.isFinite)) * 1.3);
  const ride = [0, 0], m = steedOf(t); if (m) { const R = rideStats(t, m, nature(m)?.v || 0), k = R.dmg * (R.act.move === 'surge' ? 2 : 1); ride[0] += k * sharp * atk; ride[1] += k * mean / Math.max(3, R.cd * 0.95) * atk; }
  let aid = 0, more = 0; const p = t.pets[t.pet]; if (p) {
    const v = powerOf(p); if (v?.dmg) { ride[0] += v.dmg * sharp * atk; ride[1] += v.dmg * mean / v.wait * atk; } if (v?.first) once *= 1 + v.first * 0.5; const q = petStats(p, petGear(p)), hit = (14 + 4 * p.lv) * (1 + p.lv / 20) * q.power * zeal(p); let a = 0, b = 0;
    for (const i of [0, 1]) { const [, move, cd, dmg] = act(PETS[p.k].sk[i]), r = p.sk[i] || 0; if (r && HITS[move]) { const f = dmg * HITS[move] * petMight(r); a += f; b += f / (cd * (1 - q.quick) * 0.94); } } const g = GREAT[p.k], r = p.sk[FINAL] || 0; if (r) { const f = g.dmg * greatMight(r) * (g.move === 'reap' ? 2 : 1); a += f; b += f / (SOON * 0.94); } aid += hit * a * 1.8; more += hit * b * 1.16; }
  return { green: !t.job, own: [once * atk, dps * atk], ride, aid: [aid, more], s, soul: jewels(t, atk, chain * atk, B.atk[2] * quick), un: e.un || 0, with: lights(t, !!(gifts.faith || own.x23 && t.job === 'priest')), end: t.sk.x26 ? S.x26.cd * haste(t.sk.x26) * wait * 0.8 : 0 }; }
/** a skill of a companion, however the table writes it down */
const act = q => Array.isArray(q) ? q : [q.name, q.act || q.move, q.cd, q.dmg];

/** what the powers of his crystals can add (soulpowers.js), in points of life: k = [how much more every blow of his does to ordinary foes, to great ones], on = whose armour he breaks, L = [[element, at once, a second]] of
 *  what comes by itself. To one foe: a blast that hits six counts once. It is as much as he can have with a little luck */
function jewels(t, atk, blow, gap) {
  const on = powersOn(t), L = [], Q = POWERS; let k = 1; if (on.has('arachne')) k += Q.arachne.k; if (on.has('fallen')) k *= 1 + Q.fallen.k; if (on.has('warchief')) k *= 1 + Q.warchief.k; for (const s of on) { const q = Q[s], f = atk * 1.1; if (q.as === 'rouse') k *= 1 + q.k; if (q.dmg) L.push([elementOf(q.el), q.dmg * f + (q.dot || 0) * f, q.dmg * f / (q.wait + 0.3) + (q.dot || 0) * f * 0.5]); else if (q.dot) L.push([elementOf(q.el), q.dot * f, q.dot * f]); }
  if (on.has('oni')) L.push(['', blow * 2, blow * 1.8 / gap * Q.oni.k]); return { k: [k * (on.has('headsman') ? 1 + Q.headsman.k : 1), k], on: [...on], L }; }
/** [at once, a second] against foes of this kind */
export function limit(P, kind) { const K = KINDS[kind], { s } = P, great = !!(K?.boss || K?.mini), f = Math.max(...P.with.map(a => against(a, kindOf(kind)))) * (1 - (K?.def || 0) * armourOf(P.soul.on, great)) * P.soul.k[+great] * (P.green && (K?.boss || K?.mini) ? GREEN.give : 1), g = f * (K?.boss || K?.mini ? 1 + s.giant : 1) * (UNHOLY.has(kind) ? 1 + s.holy + P.un : 1) * feud(s, kindOf(kind), K?.size || 0.4); const best = Math.max(...P.with.map(a => against(a, kindOf(kind)))), gem = [0, 1].map(i => P.soul.L.reduce((a, q) => a + q[i + 1] * (q[0] ? against(q[0], kindOf(kind)) / best : 1), 0)); return [0, 1].map(i => (P.own[i] + gem[i]) * g + (P.ride[i] * g + P.aid[i] * f) * MORE[i]); }

const LAST = 20000 /* ms: a shot, a wound or a tower of stone still has the strength of the moment it was made */, LOAN = 5000 /* what was only borrowed is given back sooner */;
/** the strength of one traveller as time goes by: the best of the last twenty seconds counts */
export class Might {
  constructor() { this.L = []; this.at = -1e9; this.by = {}; }
  /** looked up again every few seconds, or when a blow seems too strong (again) */
  due(now, again) { return now - this.at >= (again ? 250 : 2500); }
  look(t, lv, now, gifts, loan = 0) { this.at = now; const P = power(t, lv, gifts), sig = JSON.stringify([P.green, P.own, P.ride, P.aid, P.s, P.un, P.with, P.soul, loan]), l = this.L.at(-1); if (l?.sig === sig) l.till = now; else { this.L.push({ P, sig, till: now, loan }); this.by = {}; } const L = this.L.filter((q, i, a) => i === a.length - 1 || i > a.length - 31 && now - q.till < (q.loan ? LOAN : LAST)); if (L.length < this.L.length) { this.L = L; this.by = {}; } }
  of(kind) { return this.by[kind] ||= this.L.map(q => limit(q.P, kind)).reduce((a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1])], [0, 0]); }
  /** the best HIT he had of late, without his level */
  get hit() { return this.L.reduce((a, q) => Math.max(a, q.P.s.hit), 0); }
  /** the borrowed level in it, and how soon the last stroke of all comes back */
  get loan() { return this.L.reduce((a, q) => Math.max(a, q.loan), 0); }
  get end() { return this.L.at(-1)?.P.end || 60; }
}
