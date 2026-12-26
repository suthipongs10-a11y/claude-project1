// The blacksmith's own work: every weapon and most things to wear can be made from ore, cores and coins. Rules only.
import { ITEMS, IDS, GRADES, join, give, price } from './wares.js';

const MATS = [null, { ore: 6 }, { ore: 12, tusk: 6, core: 1 }, { ore: 20, flake: 6, core: 4 }, { ore: 30, shard: 10, core: 8 }, { ore: 45, shard: 20, core: 16 }, { ore: 70, shard: 35, core: 34 }, { ore: 110, shard: 60, core: 70 }], COIN = [0, 330, 420, 1300, 3400, 8500, 24000, 64000], SURE = [1, 1, 0.92, 0.84, 0.75, 0.66, 0.58, 0.5];
/** what can be made: weapons of every class, hats, masks, mouth pieces, and things for companions */
export const MADE = IDS.filter(id => { const I = ITEMS[id]; return I.pslot || (I.slot && !I.fashion && !I.wing && I.cls !== 'novice' && !['straw', 'grass'].includes(id)); });
export const isSmith = t => t.job === 'merchant' && t.adv === true;
/** { gold, need: { what: how many }, sure: chance that it works } ; craft = stats(t).craft */
export function recipe(id, craft = 0) { const I = ITEMS[id]; if (!MADE.includes(id)) return null; if (I.tier) return { gold: COIN[I.tier], need: MATS[I.tier], sure: Math.min(1, SURE[I.tier] + craft * 0.6) };
  const n = I.lv, need = { ore: 4 + Math.floor(n / 2) }; if (n >= 12) need.core = Math.ceil(n / 9); need[I.pslot || id === 'lolly' ? 'jelly' : I.slot === 'hat' ? 'tusk' : I.slot === 'mask' ? 'claw' : 'herb'] = 4 + Math.floor(n / 6); return { gold: Math.round(price(id) * 0.45 / 10) * 10, need, sure: Math.min(1, 0.95 - n * 0.004 + craft * 0.6) }; }
/** how the grades of a finished piece are shared out. Adds up to 1 */
export function odds(craft = 0) { const k = 1 + craft * 2.5, o = [0, 0.28, 0.13 * k, 0.045 * k, 0.009 * k]; o[0] = Math.max(0, 1 - o[1] - o[2] - o[3] - o[4]); return o; }
/** why it cannot be made, in words; '' = it can */
export function whyMake(t, id, craft = 0) { if (!isSmith(t)) return 'ต้องเป็นแบล็กสมิธ'; const r = recipe(id, craft); if (!r) return 'สร้างไม่ได้'; for (const k in r.need) if ((t.bag[k] || 0) < r.need[k]) return `${ITEMS[k].name}ไม่พอ`; return t.gold < r.gold ? 'เหรียญไม่พอ' : ''; }
/** makes one. { ok, key, back } ; a piece that cracks gives half of the material back. null = not possible */
export function make(t, id, craft = 0, rnd = Math.random) { if (whyMake(t, id, craft)) return null; const r = recipe(id, craft); t.gold -= r.gold; for (const k in r.need) if (!(t.bag[k] -= r.need[k])) delete t.bag[k];
  if (rnd() >= r.sure) { const back = {}; for (const k in r.need) { const n = Math.floor(r.need[k] / 2); if (n) { give(t, k, n); back[k] = n; } } return { ok: false, back }; }
  const o = odds(craft); let q = rnd(), g = 0; for (let i = GRADES.length - 1; i > 0; i--) if ((q -= o[i]) < 0) { g = i; break; } const key = join(id, g); give(t, key); return { ok: true, key }; }
