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
  slime: K('water', 'stone'), boar: K('earth', 'brute'), wasp: K('wind', 'insect'), crab: K('water', 'fish'), goblin: K('plain', 'human'), shade: K('shadow', 'demon'), king: K('water', 'stone'), golem: K('earth', 'stone'), darkboar: K('shadow', 'brute'), roc: K('wind', 'brute'),
  shroom: K('venom', 'plant'), spider: K('venom', 'insect'), steed: K('wind', 'dragon'), stump: K('earth', 'plant'), treant: K('earth', 'plant'), bear: K('earth', 'brute'), toad: K('venom', 'fish'),
  scorpion: K('fire', 'insect'), mummy: K('shadow', 'undead'), cactus: K('earth', 'plant'), elephant: K('earth', 'brute'), worm: K('earth', 'insect'), antlion: K('earth', 'insect'), lizard: K('earth', 'brute'),
  wolf: K('water', 'brute'), frost: K('water', 'stone'), yeti: K('water', 'human'), mammoth: K('water', 'brute'), alpha: K('water', 'brute'), walrus: K('water', 'fish'),
  salamander: K('fire', 'brute'), imp: K('fire', 'demon'), turtle: K('fire', 'brute'), dragon: K('fire', 'dragon'), drake: K('fire', 'dragon'), cerberus: K('fire', 'demon'), titan: K('fire', 'stone'), phoenix: K('fire', 'brute'),
  skeleton: K('shadow', 'undead'), ghost: K('shadow', 'undead'), bat: K('shadow', 'brute'), mare: K('shadow', 'demon'), warlock: K('shadow', 'human'), lich: K('shadow', 'undead'), scarecrow: K('fire', 'plant'), gargoyle: K('wind', 'demon'), dullahan: K('shadow', 'undead'),
  monkey: K('earth', 'brute'), panda: K('earth', 'brute'), crane: K('wind', 'brute'), tigerling: K('wind', 'brute'), tiger: K('wind', 'brute'), oni: K('fire', 'demon'), ninetail: K('fire', 'demon'), loong: K('water', 'dragon'),
  brood: K('venom', 'insect'), moth: K('venom', 'insect'), mantis: K('wind', 'insect'), beetle: K('earth', 'insect'), arachne: K('venom', 'insect'), centipede: K('venom', 'insect'), maneater: K('earth', 'plant'),
  bonehound: K('shadow', 'undead'), reaper: K('shadow', 'demon'), bonebow: K('plain', 'undead'), dread: K('shadow', 'undead'), boneking: K('shadow', 'undead'), wyrm: K('shadow', 'dragon'), headsman: K('fire', 'human'),
  cobra: K('venom', 'brute'), sphinx: K('earth', 'stone'), djinn: K('wind', 'demon'), anubis: K('holy', 'human'), emperor: K('fire', 'insect'), minotaur: K('earth', 'brute'), sobek: K('water', 'human'), fallen: K('shadow', 'demon'),
};
const NONE = K('plain', 'stone');
export const kindOf = k => Object.hasOwn(KIND, k) ? KIND[k] : NONE;

/** who beats whom, and the pair of light and dark, which beat each other */
export const BEATS = { water: 'fire', fire: 'earth', earth: 'wind', wind: 'water', holy: 'shadow', shadow: 'holy' };
export const STRONG = 1.35, SAME = 0.8, WEAK = 0.85, VENOM = 1.12 /* what lives does not like poison */, LIVES = ['brute', 'plant', 'fish', 'human'];
/** how much of a blow of element a gets through to a creature k = { el, race } */
export function against(a, k) { const b = k.el; return a === 'plain' || b === 'plain' && a !== 'venom' ? 1 : a === b ? SAME : BEATS[a] === b ? STRONG : a === 'venom' ? (LIVES.includes(k.race) ? VENOM : k.race === 'undead' || k.race === 'stone' ? WEAK : 1) : BEATS[b] === a ? WEAK : 1; }
/** the elements that hurt it more than others */
export const fears = k => ELEMENT.filter(a => against(a, k) > 1.2);

/** in stats() of items.js: r_fire = less damage from creatures of fire, v_undead = more damage to the dead */
export const GUARDS = ELEMENT.slice(1).map(e => 'r_' + e), FEUDS = RACE.map(r => 'v_' + r);
/** [name, how it reads] of such a value, or null */
export const sayKind = k => GUARDS.includes(k) ? [`ดาเมจที่รับจากธาตุ${ELEMENTS[k.slice(2)].name}`, '-'] : FEUDS.includes(k) ? [`ดาเมจใส่${RACES[k.slice(2)]}`, '+'] : null;

// ---- coats for a weapon: for a while every blow has this element, whatever the weapon is made of
export const COAT_SECS = 600, COATS = { coatfire: 'fire', coatwater: 'water', coatwind: 'wind', coatearth: 'earth', coatholy: 'holy' };
