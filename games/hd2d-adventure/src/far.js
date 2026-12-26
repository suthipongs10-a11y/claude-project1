// The lands from level 53 on. Each is a pack in a file of its own: its shape, its light, what grows and stands there, who lives there,
// what falls from them, and how they fight. realms.js, themes.js, wilds.js, scenery.js, beasts.js, bestiary.js and tales.js take
// their part out of it. A pack imports nothing: what it needs is handed to its functions, so a server can read the tables as well.
//
//   id (2 to 12 small letters), name, lv [from, to], css, note, stone (the foot of its crystals), dust (colour of the dust)
//   who: { kind: [level, name, drops (see bestiary.js), boss] }      kinds(k): { kind: the rest of its line in beasts.js }
//   realm(k): coast, regions, ramps, paths, camp, warps, zones ... as in realms.js      theme: as in themes.js
//   grow(k): model, big, small as in wilds.js      ladders, folk, scene(k): as in scenery.js      tale(k): an errand as in tales.js
import bamboo from './far_bamboo.js';
import webs from './far_webs.js';
import ossuary from './far_ossuary.js';
import crimson from './far_crimson.js';

export const FAR = [bamboo, webs, ossuary, crimson];
export const farOf = id => FAR.find(p => p.id === id);
