// Things that belong together. Whoever wears several pieces of one set gets something on top, little by little: the more pieces, the more.
// Grade, refinement, sockets and makers do not matter, only what the thing is, so everything that was found before counts as well.
// Nothing of the Diamond Shop is in a set, and of what only Gods can bear just the dress of Zenith is. The dress of every boss is a set of its own (trophies.js), and there the divine form of a hat is as good as the hat.
import { SLOTS, base } from './wares.js';
import { LAIR_SETS, WAS } from './trophies.js';

/** { id: { name, of: the pieces, at: [[how many, { what it gives, in the words of stats() (items.js) }], ...] } }. What stands at 2 stays when there are 3 */
export const SETS = {
  pilgrim: { name: 'ชุดเริ่มเดินทาง', of: ['tunic', 'buckler', 'roadcape', 'sandals', 'beads'], at: [[2, { hearts: 0.1 }], [3, { vigor: 0.1 }], [5, { hearts: 0.15, speed: 0.015 }]] },
  forest: { name: 'ชุดพรานพงไพร', of: ['hideplate', 'crabguard', 'leafcape', 'trailboots', 'clover'], at: [[2, { hearts: 0.15 }], [3, { vigor: 0.15 }], [5, { luck: 0.04, flee: 0.01 }]] },
  desert: { name: 'ชุดนักรบทะเลทราย', of: ['chainmail', 'sunguard', 'sandcape', 'duneboots', 'powerring'], at: [[2, { atk: 3 }], [3, { hearts: 0.25, r_earth: 0.05 }], [5, { haste: 0.02, atk: 3 }]] },
  border: { name: 'ชุดนักล่าชายแดน', of: ['sulfurmail', 'spotguard', 'ashcape', 'cliffshoes'], at: [[2, { hearts: 0.2 }], [3, { speed: 0.015 }], [4, { luck: 0.04, exp: 0.01 }]] },
  frost: { name: 'ชุดเหมันต์นิรันดร์', of: ['furmail', 'rimeguard', 'furcape', 'snowboots', 'sagering'], at: [[2, { sp: 10 }], [3, { hearts: 0.3, r_water: 0.05 }], [5, { regen: 0.1, cdr: 0.015 }]] },
  flame: { name: 'ชุดมังกรเพลิง', of: ['drakemail', 'embercape', 'lavaboots', 'fangring'], at: [[2, { hearts: 0.25 }], [3, { r_fire: 0.06 }], [4, { crit: 0.015, cdmg: 0.05 }]] },
  night: { name: 'ชุดเงาราตรีกาล', of: ['nightsuit', 'skullguard', 'duskcape', 'spiritring'], at: [[2, { flee: 0.008 }], [3, { r_shadow: 0.06 }], [4, { twin: 0.03, haste: 0.015 }]] },
  tiger: { name: 'ชุดพยัคฆ์ไผ่เขียว', of: ['tigermail', 'tigerguard', 'craneshoes', 'jadebeads'], at: [[2, { hearts: 0.35 }], [3, { crit: 0.012 }], [4, { again: 0.03, might: 0.01 }]] },
  web: { name: 'ชุดใยผลึกราตรี', of: ['shellmail', 'silkcape', 'mothshoes', 'webring'], at: [[2, { flee: 0.01 }], [3, { r_venom: 0.06 }], [4, { cdmg: 0.1 }]] },
  tide: { name: 'ชุดเจ้าสมุทร', of: ['tritonmail', 'tideshoes', 'pearlring', 'deepring'], at: [[2, { sp: 20 }], [3, { hearts: 0.35, r_water: 0.06 }], [4, { cdr: 0.02, feast: 2 }]] },
  wander: { name: 'ชุดนักสำรวจแดนลับ', of: ['jademail', 'suncrust', 'whitesilk', 'lotusshoes', 'honeycharm'], at: [[2, { luck: 0.03 }], [3, { speed: 0.02 }], [5, { luck: 0.05, gold: 0.05, exp: 0.02 }]] },
  king: { name: 'ชุดราชันอมตะ', of: ['bonemail', 'deathguard', 'kingcape', 'reapershoes', 'skullring'], at: [[2, { hearts: 0.5 }], [3, { bulwark: 0.03 }], [5, { leech: 0.01, might: 0.015 }]] },
  sun: { name: 'ชุดสุริยคราส', of: ['sunmail', 'goldguard', 'goldshoes', 'eclipsering', 'scarab'], at: [[2, { hearts: 0.5 }], [3, { r_fire: 0.05, r_holy: 0.05 }], [5, { might: 0.025, crit: 0.015 }]] },
  banner: { name: 'ชุดธงกิลด์', of: ['guildcape', 'guildring'], at: [[2, { hearts: 0.2, vigor: 0.1 }]] },
  pact: { name: 'ชุดพันธสัญญา', of: ['pactcape', 'pactring'], at: [[2, { hearts: 0.3, might: 0.01 }]] },
  ...LAIR_SETS,
};
export const SET_IDS = Object.keys(SETS), /** { thing: the set it belongs to } */ setOf = Object.fromEntries(SET_IDS.flatMap(s => SETS[s].of.map(i => [i, s]))); for (const i in WAS) setOf[i] = setOf[WAS[i]];
/** what it counts as in a set */
const kin = id => Object.hasOwn(WAS, id) ? WAS[id] : id;

/** how many pieces of every set are worn: { set: n }, only what there is */
export function wornSets(t) { const o = {}, seen = new Set(); for (const s of SLOTS) { const i = t[s] && kin(base(t[s])), k = Object.hasOwn(setOf, i) && setOf[i]; if (k && !seen.has(i)) { seen.add(i); o[k] = (o[k] || 0) + 1; } } return o; }
/** what they give altogether, like the things themselves */
export function setGives(t) { const W = wornSets(t), o = {}; for (const s in W) for (const [n, g] of SETS[s].at) if (W[s] >= n) for (const k in g) o[k] = (o[k] || 0) + g[k]; return o; }
/** is this piece of a set worn, in whatever grade */
export const wears = (t, id) => SLOTS.some(s => t[s] && kin(base(t[s])) === id);
