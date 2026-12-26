// What everybody in the game hears of. Rules only, no picture: herald.js shows it. A page never sends a sentence, only what happened and to which
// thing or creature, and every page makes the words itself: so nobody can put anything of his own into them.
import { BEASTS } from './bestiary.js';
import { SOUL_RATE, soul } from './souls.js';
import { GRADES, item, split, valid, label, graded } from './items.js';

/** the last step of the anvil */
export const PEAK = 10;
const own = k => typeof k === 'string' && k.length < 40 && Object.hasOwn(BEASTS, k), of = {
  soul: k => own(k) && valid(soul(k)) && [['', ' ได้รับ '], ['it', soul(k)], ['', ` 1 ea อัตราดรอป ${+(SOUL_RATE * 100).toFixed(3)}%`]],
  plus: k => { if (typeof k !== 'string' || k.length > 60 || !valid(k) || !item(k).slot || split(k)[2] !== PEAK) return null; const g = split(k)[1]; return [['', ' ตีบวกสำเร็จ '], ['it', k], ['', g && graded(split(k)[0]) ? ` ระดับ${GRADES[g].name}` : '']]; },
  mvp: k => own(k) && !!BEASTS[k].boss && [['', ' กำจัดบอส'], ['foe', BEASTS[k].name], ['', ' ได้เป็น MVP']] };
/** what comes after the name: [[kind, text or key], ...], '' = words, it = a thing, foe = the name of a boss. null = no such news */
export const parts = (k, v) => { const L = typeof k === 'string' && Object.hasOwn(of, k) && of[k](v); return L ? L.filter(p => p[1]) : null; };
/** the same in one line */
export const words = (n, k, v) => { const L = parts(k, v); return L ? n + L.map(([t, s]) => t === 'it' ? label(s) : s).join('') : ''; };
