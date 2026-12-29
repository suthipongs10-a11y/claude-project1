// The welcome set: hat, clothes, shoes and a weapon for whoever has an account, once for every traveller, and only as long as he is new. Rules only, the same for the
// page and for the server. What the four things are: wares.js (pro), their colours: pro.js, the window: greet.js.
import { add } from './acts.js';
import { ITEMS, JOBS, SLOTS, PRO, item, base, give, stats, don, why, force } from './items.js';
import { mark } from './ledger.js';

export { PRO };
/** has he still got it coming? */
export const waits = (t, lv) => !!t && !t.pro && lv <= PRO.until;
/** the four of them. Whoever has a class already holds its first weapon instead of the knuckles, refined as far */
export const setOf = t => ['prohat', (t.job ? JOBS[t.job].arms[0] : 'profist') + '+3', 'prosuit', 'proshoes'];
const worth = (t, s, k) => { const S = stats({ ...t, [s]: k }); return S.hearts * 0.2 + S.def; };
/** does this one of the four go on at once? A better weapon stays in his hands; as long as the set teaches him anything all the rest goes on, after that only what is no step back */
export const better = (t, k, lv) => { const s = item(k).slot, was = t[s]; return !why(t, k, lv) && (!was || (s === 'arm' ? force(was) <= force(k) : lv < PRO.until || worth(t, s, was) <= worth(t, s, k))); };
/** how much more a foe teaches whoever wears it: so much for every piece, until he has outgrown it */
export const tutor = (t, lv) => t && lv < PRO.until ? Math.round(PRO.up * 100) * SLOTS.filter(s => item(t[s])?.pro).length / 100 : 0;

add({
  /** all four at once, and on with them (better). On the server only for somebody with an account */
  welcome: w => {
    const { t, lv } = w; if (!waits(t, lv)) return t.pro ? 'ตัวละครนี้รับชุดต้อนรับไปแล้ว' : `ชุดนี้สำหรับตัวละครที่เลเวลไม่เกิน ${PRO.until}`; if (w.server && !w.hero?.name) return 'ชุดนี้สำหรับคนที่มีบัญชี สมัครบัญชีก่อนแล้วกลับมารับได้เลย';
    t.pro = 1; t.show = null; const L = setOf(t); for (const k of L) { give(t, k); if (better(t, k, lv)) don(t, k); } mark(t, 'gift'); return { items: L.map(k => [k, 1]) }; },
  /** a piece he has no more use for. Only of this set: it cannot be sold, and would lie in his bag for ever */
  discard: ({ t }, k) => { if (typeof k !== 'string' || !Object.hasOwn(t.bag, k) || !ITEMS[base(k)]?.pro) return false; for (const s of SLOTS) if (t[s] === k) t[s] = null; delete t.bag[k]; mark(t, 'toss'); return true; },
}, ['welcome']);
