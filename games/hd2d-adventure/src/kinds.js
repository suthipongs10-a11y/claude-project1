// What a creature is made of: its element and its people. A blow carries the element of the weapon or of the skill, and each element is strong
// against another. Tables and small sums only, like items.js.

/** the elements; css = their colour in every window. plain = none at all: never strong, never weak */
export const ELEMENTS = {
  plain: { name: 'กลาง', css: '#dcd8cc' }, fire: { name: 'ไฟ', css: '#ff9a5c' }, water: { name: 'น้ำ', css: '#7fd0ff' }, wind: { name: 'ลม', css: '#a8f0a0' },
  earth: { name: 'ดิน', css: '#e0b878' }, venom: { name: 'พิษ', css: '#c6e85a' }, holy: { name: 'แสง', css: '#ffe9a0' }, shadow: { name: 'เงา', css: '#cc9cff' },
};
export const ELEMENT = Object.keys(ELEMENTS), RACES = { brute: 'สัตว์', insect: 'แมลง', plant: 'พืช', fish: 'สัตว์น้ำ', human: 'กึ่งมนุษย์', undead: 'ผีดิบ', demon: 'ปีศาจ', dragon: 'มังกร', stone: 'ไร้รูป' }, RACE = Object.keys(RACES);
/** the light of a weapon or a skill (AURA in vfx.js), as an element: ice is water, lightning belongs to the wind */
const OF = { fire: 'fire', frost: 'water', tide: 'water', wind: 'wind', storm: 'wind', earth: 'earth', venom: 'venom', holy: 'holy', shadow: 'shadow' };
export const elementOf = aura => OF[aura] || 'plain';

const K = (el, race) => ({ el, race });
export const KIND = {
  slime: K('water', 'stone'), boar: K('earth', 'brute'), wasp: K('wind', 'insect'), crab: K('water', 'fish'), goblin: K('plain', 'human'), shade: K('shadow', 'demon'), king: K('water', 'stone'), golem: K('earth', 'stone'), monolith: K('earth', 'stone'), darkboar: K('shadow', 'brute'), roc: K('wind', 'brute'),
  shroom: K('venom', 'plant'), spider: K('venom', 'insect'), steed: K('wind', 'dragon'), stump: K('earth', 'plant'), treant: K('earth', 'plant'), bear: K('earth', 'brute'), toad: K('venom', 'fish'),
  scorpion: K('fire', 'insect'), mummy: K('shadow', 'undead'), cactus: K('earth', 'plant'), elephant: K('earth', 'brute'), worm: K('earth', 'insect'), antlion: K('earth', 'insect'), lizard: K('earth', 'brute'),
  wolf: K('water', 'brute'), frost: K('water', 'stone'), yeti: K('water', 'human'), mammoth: K('water', 'brute'), alpha: K('water', 'brute'), walrus: K('water', 'fish'),
  salamander: K('fire', 'brute'), imp: K('fire', 'demon'), turtle: K('fire', 'brute'), dragon: K('fire', 'dragon'), drake: K('fire', 'dragon'), cerberus: K('fire', 'demon'), titan: K('fire', 'stone'), phoenix: K('fire', 'brute'),
  skeleton: K('shadow', 'undead'), ghost: K('shadow', 'undead'), bat: K('shadow', 'brute'), mare: K('shadow', 'demon'), warlock: K('shadow', 'human'), lich: K('shadow', 'undead'), scarecrow: K('fire', 'plant'), gargoyle: K('wind', 'demon'), dullahan: K('shadow', 'undead'),
  monkey: K('earth', 'brute'), panda: K('earth', 'brute'), crane: K('wind', 'brute'), tigerling: K('wind', 'brute'), tiger: K('wind', 'brute'), oni: K('fire', 'demon'), ninetail: K('fire', 'demon'), loong: K('water', 'dragon'),
  brood: K('venom', 'insect'), moth: K('venom', 'insect'), mantis: K('wind', 'insect'), beetle: K('earth', 'insect'), arachne: K('venom', 'insect'), centipede: K('venom', 'insect'), maneater: K('earth', 'plant'),
  bonehound: K('shadow', 'undead'), reaper: K('shadow', 'demon'), bonebow: K('plain', 'undead'), dread: K('shadow', 'undead'), boneking: K('shadow', 'undead'), wyrm: K('shadow', 'dragon'), headsman: K('fire', 'human'),
  cobra: K('venom', 'brute'), sphinx: K('earth', 'stone'), djinn: K('wind', 'demon'), anubis: K('holy', 'human'), emperor: K('fire', 'insect'), minotaur: K('earth', 'brute'), sobek: K('water', 'human'), fallen: K('shadow', 'demon'),
  zenith: K('shadow', 'demon'),
  // under the sea
  medusa: K('water', 'fish'), puffer: K('water', 'fish'), seahorse: K('water', 'fish'), eel: K('water', 'fish'), pirate: K('water', 'undead'), hermit: K('water', 'fish'), lobster: K('water', 'fish'), siren: K('water', 'demon'), triton: K('water', 'human'),
  angler: K('shadow', 'fish'), shark: K('water', 'fish'), nautilus: K('water', 'fish'), kraken: K('water', 'fish'), tidelord: K('water', 'human'), seadrake: K('water', 'dragon'), leviathan: K('water', 'dragon'),
  // the lands between the lands
  hare: K('earth', 'brute'), hedgehog: K('earth', 'brute'), mole: K('earth', 'brute'), meerkat: K('earth', 'brute'), hyena: K('wind', 'brute'), ram: K('earth', 'brute'), hawk: K('wind', 'brute'), otter: K('water', 'brute'), armadillo: K('fire', 'brute'), crow: K('fire', 'brute'), charwood: K('fire', 'plant'),
  lampghost: K('fire', 'undead'), frogman: K('water', 'human'), jadelizard: K('earth', 'dragon'), jadelion: K('holy', 'stone'), vulture: K('wind', 'brute'), cocoon: K('venom', 'undead'), scarab: K('holy', 'insect'), sandguard: K('earth', 'undead'),
  legion: K('holy', 'human'), skyspear: K('holy', 'human'), skybow: K('holy', 'human'), seraph: K('holy', 'demon'), warden: K('holy', 'human'),
  acolyte: K('holy', 'stone'), arbiter: K('holy', 'human'),
  // the lands of the hordes
  orcaxe: K('earth', 'human'), orcbow: K('wind', 'human'), orcseer: K('shadow', 'human'), orcbrute: K('earth', 'human'), warchief: K('earth', 'human'),
  evileye: K('shadow', 'demon'), icefiend: K('water', 'demon'), hellbow: K('fire', 'demon'), gorgon: K('venom', 'demon'), helmace: K('shadow', 'demon'), demonking: K('shadow', 'demon'),
};
/** quick on their feet or wings: harder to hit (asks in bout.js) */
export const NIMBLE = new Set(['wasp', 'steed', 'wolf', 'imp', 'ghost', 'bat', 'mare', 'monkey', 'tigerling', 'eel', 'moth', 'mantis', 'shark', 'bonehound', 'reaper', 'skyspear', 'hare', 'hawk', 'crow']);
const NONE = K('plain', 'stone');
export const kindOf = k => Object.hasOwn(KIND, k) ? KIND[k] : NONE;

/** who beats whom, and the pair of light and dark, which beat each other */
export const BEATS = { water: 'fire', fire: 'earth', earth: 'wind', wind: 'water', holy: 'shadow', shadow: 'holy' };
export const STRONG = 1.35, SAME = 0.8, WEAK = 0.85, VENOM = 1.12 /* what lives does not like poison */, LIVES = ['brute', 'plant', 'fish', 'human'];
/** how much of a blow of element a gets through to a creature k = { el, race } */
export function against(a, k) { const b = k.el; return a === 'plain' || b === 'plain' && a !== 'venom' ? 1 : a === b ? SAME : BEATS[a] === b ? STRONG : a === 'venom' ? (LIVES.includes(k.race) ? VENOM : k.race === 'undead' || k.race === 'stone' ? WEAK : 1) : BEATS[b] === a ? WEAK : 1; }
/** the elements that hurt it more than others */
export const fears = k => ELEMENT.filter(a => against(a, k) > 1.2);

/** how big a creature is, by the metres it takes up (K.size in beasts.js) */
export const SIZES = { small: 'ตัวเล็ก', mid: 'ตัวกลาง', big: 'ตัวใหญ่' }, sizeOf = m => m < 0.5 ? 'small' : m < 0.75 ? 'mid' : 'big';

/** in stats() of items.js: r_fire = less damage from creatures of fire (below nothing = more), t_fire and g_undead = less from ordinary creatures of fire, from ordinary dead ones: bosses and mini-bosses go through that, or one man in the right dress could stand up to them alone, v_undead = more damage to the dead, e_fire = to creatures of fire, z_big = to big ones */
export const GUARDS = [...ELEMENT.slice(1).map(e => 'r_' + e), ...ELEMENT.slice(1).map(e => 't_' + e), ...RACE.map(r => 'g_' + r)], FEUDS = [...RACE.map(r => 'v_' + r), ...ELEMENT.slice(1).map(e => 'e_' + e), ...Object.keys(SIZES).map(z => 'z_' + z)];
const TELL = { r: k => [`ดาเมจที่รับจากธาตุ${ELEMENTS[k].name}`, '-'], t: k => [`ดาเมจที่รับจากมอนสเตอร์ธรรมดาธาตุ${ELEMENTS[k].name}`, '-'], g: k => [`ดาเมจที่รับจากมอนสเตอร์ธรรมดาเผ่า${RACES[k]}`, '-'], v: k => [`ดาเมจใส่${RACES[k]}`, '+'], e: k => [`ดาเมจใส่ศัตรูธาตุ${ELEMENTS[k].name}`, '+'], z: k => [`ดาเมจใส่ศัตรู${SIZES[k]}`, '+'] };
/** [name, how it reads] of such a value, or null */
export const sayKind = k => GUARDS.includes(k) || FEUDS.includes(k) ? TELL[k[0]](k.slice(2)) : null;
/** what somebody with these numbers (stats) does more to a creature, and what he takes of its blows: times the usual. size = its metres */
export const feud = (s, K, size) => 1 + (s['v_' + K.race] || 0) + (s['e_' + K.el] || 0) + (s['z_' + sizeOf(size)] || 0), ward = (s, K, great = false) => (1 - (s['r_' + K.el] || 0)) * (great ? 1 : (1 - (s['t_' + K.el] || 0)) * (1 - (s['g_' + K.race] || 0)));

// ---- coats for a weapon: for a while every blow has this element, whatever the weapon is made of
export const COAT_SECS = 600, COATS = { coatfire: 'fire', coatwater: 'water', coatwind: 'wind', coatearth: 'earth', coatholy: 'holy' };

/** the lights: of an element, of a weapon, of a foe. c = its colour, hot = its heart (vfx.js draws with them) */
export const AURA = {
  fire: { id: 'fire', i: 0, name: 'เพลิง', c: [2.8, 0.36, 0.03], hot: [2.7, 1.15, 0.24], css: '#ff8b3d' },
  frost: { id: 'frost', i: 1, name: 'วารี', c: [0.06, 0.92, 2.9], hot: [0.75, 2.0, 2.8], css: '#5fcbff' },
  storm: { id: 'storm', i: 2, name: 'อัสนี', c: [1.15, 0.20, 3.0], hot: [1.9, 1.2, 3.0], css: '#b78cff' },
  foe: { id: 'foe', i: 3, c: [2.6, 0.10, 0.30], hot: [2.6, 1.0, 0.9], css: '#ff4a63' },
  gold: { id: 'gold', i: 4, c: [2.5, 1.45, 0.28], hot: [2.7, 2.3, 1.3], css: '#ffd76a' },
  heal: { id: 'heal', i: 5, c: [0.35, 2.3, 0.75], hot: [1.4, 2.7, 1.6], css: '#7dffa8' },
  wind: { id: 'wind', i: 8, name: 'วายุ', c: [0.16, 2.0, 0.95], hot: [1.3, 2.7, 1.7], css: '#7df0b0' },
  holy: { id: 'holy', i: 9, name: 'แสงเทพ', c: [2.5, 1.18, 0.14], hot: [2.7, 1.95, 0.80], css: '#ffd76a' },
  shadow: { id: 'shadow', i: 10, name: 'เงา', c: [1.5, 0.08, 1.42], hot: [2.5, 0.75, 2.2], css: '#ee84e4' },
  // what only monsters use: poison, stones and roots, threads and bandages
  venom: { id: 'venom', name: 'พิษ', i: 12, c: [1.05, 1.75, 0.08], hot: [2.0, 2.5, 0.7], css: '#cde84a' },
  earth: { id: 'earth', name: 'ดิน', i: 6, dull: true, c: [1.45, 0.86, 0.34], hot: [2.0, 1.55, 0.85], css: '#f0c078' },
  wood: { id: 'wood', i: 6, dull: true /* no element: leaves no mark on a foe */, c: [1.25, 0.92, 0.50], hot: [1.8, 1.6, 1.2], css: '#ffd9a0' },
  silk: { id: 'silk', i: 7, c: [0.95, 1.05, 1.15], hot: [1.5, 1.6, 1.7], css: '#e6f0ff' },
};
