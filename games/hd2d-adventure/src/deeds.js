// Who did how much against a boss, and what each of them gets for it. Rules only, no picture: mvp.js shows it and carries it from page to page.
//
// A deed is counted in shares of the life of the foe as one single fighter meets it (1 = all of it):
//   dmg    what he took from it. The last blow counts like any other
//   heal   whole lives he gave back to others while the fight went on
//   guard  whole lives the foe took from him: whoever stands in front has a share in the victory, too, but lying down again and again is no art
// The one with the most is the MVP and gets everything that falls, as if he had been alone, and a present on top. All others who took part get
// less and less, down the list. Everybody rolls for himself (items.js, roll):
// nobody can take anything away from anybody else.
import { BEASTS } from './bestiary.js';
import { JOBS, isJob } from './jobs.js';
import { SOUL_RATE, soul } from './souls.js';
import { TROPHY } from './trophies.js';
import { isBox, grand } from './chest.js';
import { GRADES, item, split, valid, label, graded, handOf, hole, twofold, prized } from './items.js';

export const LIFE = { heal: 0.06, healed: 20 /* no more than so many: what another page believes ends there, too */, guard: 0.04, most: 0.2 };
export const PART = [1, 0.6, 0.45, 0.35, 0.25], LEAST = 0.03 /* of all deeds: whoever did less only watched, unless it was a tenth of its life */, MORE = 0.4 /* so much more life has a boss for each further fighter */;
/** what the MVP of a real boss learns on top */
export const LEARN = 0.15;

/** a number as it travels from page to page (mvp.js, dec) */
const sent = v => Math.round(v * 1e4) / 1e4;
export const points = r => r.dmg + Math.min(LIFE.healed, r.heal) * LIFE.heal + Math.min(LIFE.most, r.guard * LIFE.guard);

export class Deeds {
  constructor() { this.rows = new Map(); }
  /** the line of one fighter. who = { name, me, bot (made up by the game), peer (his page, and mine for myself), lv, id } */
  row(id, who) { let r = this.rows.get(id); if (!r) this.rows.set(id, r = { id, name: '', me: false, bot: false, peer: null, lv: 1, dmg: 0, heal: 0, guard: 0 }); if (who) Object.assign(r, who); return r; }
  drop(id) { this.rows.delete(id); }
  /** everybody who did something, the best first. rank counts real people only (1 = MVP); share = his part of all deeds; part = how much of the spoils is his */
  get list() {
    const L = [...this.rows.values()].map(r => ({ ...r, pts: points(r), as: points({ dmg: sent(r.dmg), heal: sent(r.heal), guard: sent(r.guard) }) /* as the other pages hear it */ })).filter(r => r.pts > 0), sum = Q => Q.reduce((s, r) => s + r.pts, 0) || 1, all = sum(L), men = L.filter(r => !r.bot), real = sum(men); const T = v => Math.round(v * 1e3), key = r => r.peer || r.id; L.sort((a, b) => T(b.as) - T(a.as) || T(sent(b.dmg)) - T(sent(a.dmg)) || (key(a) < key(b) ? -1 : 1)); /* as good as equal: then by the name of the page, so that all pages say the same */ let n = 0;
    const none = !L.every(r => r.me || r.id[0] === 'b') && men[0] && men.every(r => r.pts < 0.1 && r.pts / all < LEAST); /* somebody else's made-up friends did all of it */
    for (const r of L) { r.share = r.pts / all; r.rank = r.bot ? 0 : ++n; r.mvp = r.rank === 1 && !none; r.part = r.bot || none ? 0 : n === 1 ? 1 : r.pts / real < LEAST && r.pts < 0.1 ? 0 : PART[Math.min(n, PART.length) - 1] * Math.max(0.2, Math.min(1, r.pts / real * men.length * 2)) /* who did less than half of what would have been his turn gets less for it */; } return L; }
}

/** what somebody else's page may claim at the most after t seconds: more than the strongest really do (ten seconds for a whole life), so that two
 *  honest pages always come to the same list. Made-up numbers are held back by this and by what is left of the foe (mvp.js, count) */
export const fair = (t, life = 1) => (0.2 + t / 10) * life;

/** the present for the MVP of a real boss: something everybody can use, better with its level */
export function present(lv, rnd = Math.random) { const L = lv < 20 ? [['ore', 4], ['honey', 2]] : [['core', 1 + Math.floor(lv / 30)], ['ore', 4 + Math.floor(lv / 20)]]; L.push(lv < 18 ? ['bronze', 5] : lv < 40 ? ['lunar', 3] : ['stellar', 2]); if (rnd() < 0.06 + lv / 1500) L.push(['sunlamp', 1]); return L; }

// ---- What everybody in the game hears of. Rules only, no picture: herald.js shows it. A page never sends a sentence, only what happened and to which
// thing or creature, and every page makes the words itself: so nobody can put anything of his own into them. Only 'say' carries a sentence: it is the
// word of the people who run the game. The server lets no page send it, and herald.js believes it only when it comes from no page.
/** the last step of the anvil */
export const PEAK = 10;
/** a hole that was bored: is it worth telling? Only in something of the highest grade, or in wings and masks */
export const bigHole = k => typeof k === 'string' && k.length <= 60 && valid(k) && twofold(split(k)[0]) && hole(k) === 'open' && (split(k)[1] === 4 || prized(split(k)[0]));
/** so many letters an announcement may have */
export const SAID = 160;
const own = k => typeof k === 'string' && k.length < 40 && Object.hasOwn(BEASTS, k), of = {
  soul: k => own(k) && valid(soul(k)) && [['', ' ได้รับ '], ['it', soul(k)], ['', ` 1 ea อัตราดรอป ${+(SOUL_RATE * 100).toFixed(3)}%`]],
  plus: k => { if (typeof k !== 'string' || k.length > 60 || !valid(k) || !item(k).slot || split(k)[2] !== PEAK) return null; const g = split(k)[1]; return [['', ' ตีบวกสำเร็จ '], ['it', k], ['', g && graded(split(k)[0]) ? ` ระดับ${GRADES[g].name}` : ''], ['', handOf(k) ? ' ' + handOf(k)[0] : '']]; },
  bore: k => { if (!bigHole(k)) return null; const g = split(k)[1]; return [['', ' เจาะรูสำเร็จ '], ['it', k], ['', g ? ` ระดับ${GRADES[g].name}` : '']]; },
  hallow: k => typeof k === 'string' && k.length <= 60 && valid(k) && !!item(k).rise && [['', ' หลอมไฟเทวะสำเร็จ ได้ '], ['it', k]],
  /* the hat of a boss that fell */ helm: k => typeof k === 'string' && k.length <= 60 && valid(k) && !!item(k).lair && item(k).slot === 'hat' && !item(k).rise && [['', ' ได้รับ '], ['it', k], ['', ` จาก${BEASTS[item(k).lair].name} อัตราดรอป ${+(TROPHY.hat * 100).toFixed(2)}%`]],
  god: j => isJob(j) && [['', ' ก้าวข้ามขีดจำกัด กลายเป็นระดับ God '], ['foe', JOBS[j].god]],
  woke: k => own(k) && !!BEASTS[k].boss && [['', ' ปลุก'], ['foe', BEASTS[k].name], ['', ' ให้ตื่นแล้ว']],
  mvp: k => own(k) && !!BEASTS[k].boss && [['', ' กำจัดบอส'], ['foe', BEASTS[k].name], ['', ' ได้เป็น MVP']],
  box: v => { const [b, k, more] = typeof v === 'string' && v.length < 90 ? v.split('/') : []; if (more !== undefined || !isBox(b) || !k || !valid(k) || !grand(k)) return null; const g = split(k)[1]; return [['', ' ได้รับ '], ['it', k], ['', g ? ` ระดับ${GRADES[g].name}` : ''], ['', ' จากการเปิด'], ['it', b]]; },
  say: s => typeof s === 'string' && s.length <= 2 * SAID && !!s.trim() && [...s].length <= SAID && [['', s.trim()]] };
/** what comes after the name: [[kind, text or key], ...], '' = words, it = a thing, foe = the name of a boss. null = no such news */
export const parts = (k, v) => { const L = typeof k === 'string' && Object.hasOwn(of, k) && of[k](v); return L ? L.filter(p => p[1]) : null; };
/** the same in one line. An announcement is nobody's deed: no name before it */
export const words = (n, k, v) => { const L = parts(k, v); return L ? (k === 'say' ? '' : n) + L.map(([t, s]) => t === 'it' ? label(s) : s).join('') : ''; };
