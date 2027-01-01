// Soul crystals: every creature has one of its own, and hardly ever leaves it behind. Set into something that is worn, it
// adds what is written here for as long as it sits there, and it never comes out again. Numbers only.
//
// In a bag a crystal is 'soul' + the kind of the creature. Set into a thing it stands at the end of the key of that thing:
//   iron.2+3~slime~king = a rare sword, refined three times, with the crystals of a slime and of the king of slimes in it.
// A thing without a hole says so: iron.2+3_ . Whatever was found before there were two kinds has no such mark and keeps its place for a crystal.
export const SOUL_RATE = 0.0002 /* two in ten thousand, for every creature, and no luck changes that */, SOCKETS = { arm: 1, hat: 1, mask: 1, mouth: 1, armor: 1, shield: 1, cape: 1, shoes: 1, ring: 1 };
/** Of ten things to wear that a foe leaves behind, or a blacksmith makes, one has a hole for a crystal. All others have none until the smith bores one (bore in refine.js) */
export const HOLE = 0.1;
/** things that take two crystals: ids of ITEMS. There are none yet; whatever is written here has a second place at once, in every window */
export const TWO = [];
/** weapons had two places once: what was set then stays valid, though nothing can be added */
export const ONCE = { arm: 2 };
const at = slot => (o, was) => ({ slot, ...(was ? { was } : {}), ...o }), arm = at('arm'), hat = at('hat'), mask = at('mask'), mouth = at('mouth'), armor = at('armor'), shield = at('shield'), cape = at('cape'), shoes = at('shoes'), ring = at('ring');
/** slot = where it fits, was = where it went before there was a place of its own for it: there it goes on working; atk = attack added as it is; st = attributes; hearts, crit and the like as in stats() of items.js.
 *  giant = more damage to bosses and mini-bosses, holy = to ghosts and demons, bulwark = less damage from bosses, leech = the share of damage that comes
 *  back as life, feast = SP for every foe that falls, exp = more experience, again = the chance of a second blow, r_ t_ g_ v_ e_ z_ see kinds.js, n_ see ills.js. el = it makes the armour of this element: its own kind hurts far less,
 *  the one that beats it hurts more */
export const SOULS = {
  // the cliffs of the stream
  slime: arm({ atk: 5, crit: 0.02 }), boar: hat({ hearts: 0.4, st: { vit: 1 } }), wasp: arm({ atk: 3, haste: 0.03, v_plant: 0.06 }), crab: shield({ def: 0.02, st: { vit: 1 }, r_water: 0.08 }, 'hat'), goblin: ring({ luck: 0.1, gold: 0.05, hit: 5 }, 'mask'), shade: arm({ atk: 6, holy: 0.1 }),
  king: armor({ hearts: 1, sp: 30, vigor: 0.3 }, 'hat'), golem: shield({ def: 0.06, hearts: 0.6, r_earth: 0.12 }, 'hat'), darkboar: arm({ atk: 10, cdmg: 0.08 }), roc: cape({ speed: 0.06, flee: 0.03, r_wind: 0.12 }, 'mouth'),
  // the wood
  shroom: mouth({ regen: 0.12, sp: 10 }), spider: cape({ flee: 0.02, st: { dex: 2 }, r_venom: 0.08 }, 'mask'), steed: shoes({ speed: 0.04, st: { agi: 2 } }, 'mouth'), stump: hat({ def: 0.025, vigor: 0.2 }),
  treant: armor({ hearts: 1.2, vigor: 0.6, regen: 0.2 }, 'hat'), bear: armor({ hearts: 0.9, def: 0.03 }, 'hat'), toad: mouth({ sp: 40, feast: 2 }),
  // the desert
  scorpion: arm({ atk: 9, crit: 0.03, v_brute: 0.05 }), mummy: mask({ hearts: 0.4, holy: 0.08, hit: 10 }), cactus: shield({ def: 0.03, st: { vit: 2 }, r_venom: 0.1, g_plant: 0.15 }, 'hat'), elephant: armor({ hearts: 0.8, t_earth: 0.3, t_fire: -0.25, el: 'earth' }, 'hat'),
  worm: arm({ atk: 18, giant: 0.12 }), antlion: arm({ atk: 13, crit: 0.05, v_insect: 0.1 }), lizard: shield({ def: 0.05, bulwark: 0.06, r_earth: 0.12 }, 'hat'),
  // the snow
  wolf: arm({ atk: 10, haste: 0.03 }), frost: cape({ sp: 25, cdr: 0.02, r_water: 0.12 }, 'mask'), yeti: armor({ hearts: 0.7, st: { str: 2 }, r_water: 0.08 }, 'hat'),
  mammoth: armor({ hearts: 1.8, def: 0.04 }, 'hat'), alpha: arm({ atk: 14, haste: 0.05, st: { agi: 2 } }), walrus: cape({ hearts: 0.9, bulwark: 0.08, r_water: 0.12 }, 'mouth'),
  // the volcano
  salamander: arm({ atk: 13, might: 0.02, v_plant: 0.08 }), imp: ring({ st: { int: 3 }, sp: 15 }, 'mask'), turtle: shield({ def: 0.04, bulwark: 0.05, r_fire: 0.12, g_dragon: 0.15 }, 'hat'), dragon: arm({ atk: 16, might: 0.03, v_dragon: 0.08 }),
  drake: arm({ atk: 26, might: 0.08, giant: 0.1, v_dragon: 0.12 }), cerberus: arm({ atk: 18, again: 0.05 }), titan: armor({ hearts: 1.4, def: 0.05, r_fire: 0.12 }, 'hat'), phoenix: ring({ vigor: 0.8, regen: 0.35, heal: 0.12 }, 'mouth'),
  // the graveyard
  skeleton: arm({ atk: 15, cdmg: 0.08, v_undead: 0.06 }), ghost: cape({ flee: 0.04, st: { agi: 2 }, r_shadow: 0.08 }, 'mask'), bat: arm({ atk: 8, leech: 0.01 }), mare: shoes({ speed: 0.05, flee: 0.02 }, 'mouth'), warlock: mask({ might: 0.03, cdr: 0.02 }),
  lich: hat({ might: 0.07, sp: 60, cdr: 0.06 }, 'mask'), scarecrow: ring({ luck: 0.25, exp: 0.05 }, 'mask'), gargoyle: shield({ def: 0.06, flee: 0.02, r_wind: 0.12 }, 'hat'), dullahan: arm({ atk: 24, cdmg: 0.2, v_human: 0.1 }),
  // the bamboo
  monkey: ring({ luck: 0.15, st: { luk: 3 } }, 'mask'), panda: armor({ hearts: 1.1, st: { vit: 3 }, t_wind: 0.3, t_earth: -0.25, el: 'wind' }, 'hat'), crane: shoes({ speed: 0.05, cdr: 0.03 }, 'mouth'), tigerling: arm({ atk: 19, crit: 0.04, v_brute: 0.06 }),
  tiger: arm({ atk: 34, crit: 0.08, haste: 0.06 }), oni: arm({ atk: 26, st: { str: 5 } }), ninetail: hat({ might: 0.05, sp: 50, st: { int: 4 } }, 'mask'), loong: mouth({ sp: 60, regen: 0.4, cdr: 0.05 }),
  // the webs
  brood: mask({ crit: 0.03, st: { dex: 3 } }), moth: cape({ feast: 3, regen: 0.15, r_venom: 0.12 }, 'mouth'), mantis: arm({ atk: 21, haste: 0.04, v_insect: 0.08 }), beetle: shield({ def: 0.05, st: { vit: 3 }, r_venom: 0.12, g_insect: 0.15 }, 'hat'),
  arachne: mask({ crit: 0.08, cdr: 0.06, st: { dex: 5 } }), centipede: armor({ def: 0.06, hearts: 1.2, bulwark: 0.08 }, 'hat'), maneater: arm({ atk: 26, leech: 0.02 }),
  // the ossuary
  bonehound: arm({ atk: 22, holy: 0.1, e_shadow: 0.12 }), reaper: arm({ atk: 20, leech: 0.012, crit: 0.02 }), bonebow: ring({ cdmg: 0.12, hit: 15, st: { dex: 3 } }, 'mask'), dread: shield({ def: 0.05, might: 0.03, r_shadow: 0.12, g_undead: 0.15 }, 'hat'),
  boneking: armor({ hearts: 2.4, might: 0.08, def: 0.06 }, 'hat'), wyrm: arm({ atk: 34, giant: 0.15, v_dragon: 0.12 }), headsman: arm({ atk: 28, cdmg: 0.3, v_human: 0.12 }),
  // the crimson sand
  cobra: arm({ atk: 25, crit: 0.05, v_human: 0.07 }), sphinx: hat({ exp: 0.06, st: { int: 4 } }, 'mask'), djinn: shoes({ sp: 45, might: 0.04 }, 'mouth'), anubis: hat({ hearts: 1.2, holy: 0.15 }),
  emperor: arm({ atk: 50, might: 0.1, giant: 0.2 }), minotaur: arm({ atk: 36, might: 0.06, st: { str: 5 }, v_brute: 0.1 }), sobek: mouth({ hearts: 1.8, leech: 0.02 }), fallen: mask({ might: 0.08, crit: 0.06, st: { luk: 6 } }),
  // the fallen pantheon
  zenith: arm({ atk: 70, might: 0.14, giant: 0.25 }),
  legion: shield({ def: 0.05, bulwark: 0.05, r_holy: 0.12, g_human: 0.15 }), skyspear: arm({ atk: 27, cdmg: 0.1, v_demon: 0.08 }), skybow: ring({ crit: 0.04, haste: 0.03, st: { dex: 3 } }), seraph: mouth({ heal: 0.08, sp: 45, regen: 0.25 }), warden: armor({ hearts: 1.5, might: 0.03, st: { str: 4 }, t_holy: 0.3, t_shadow: -0.25, el: 'holy' }),
  // the ring of stones above the stream. The pictures stand in this order: what is new comes last
  monolith: armor({ hearts: 1, def: 0.04, bulwark: 0.04, r_earth: 0.1 }),
  // the five floors under the sea
  medusa: mouth({ regen: 0.15, sp: 20 }), puffer: armor({ hearts: 0.7, r_venom: 0.08 }), seahorse: shoes({ speed: 0.03, r_water: 0.08 }), eel: arm({ atk: 14, v_fish: 0.1 }), pirate: hat({ gold: 0.08, luck: 0.05, crit: 0.02 }), hermit: shield({ def: 0.04, gold: 0.06, g_fish: 0.15 }),
  lobster: arm({ atk: 17, giant: 0.05, z_big: 0.08 }), siren: mouth({ heal: 0.07, sp: 35, cdr: 0.02 }), triton: arm({ atk: 19, st: { str: 3 }, v_dragon: 0.06, e_water: 0.12 }), angler: mask({ luck: 0.08, crit: 0.03, hit: 12 }), shark: arm({ atk: 21, leech: 0.01 }), nautilus: shield({ def: 0.05, r_water: 0.14 }),
  kraken: ring({ might: 0.05, cdr: 0.05, sp: 40 }), tidelord: armor({ hearts: 1.2, def: 0.03, r_water: 0.1, t_water: 0.25, t_wind: -0.25, el: 'water' }), seadrake: cape({ might: 0.03, flee: 0.02, r_water: 0.12 }), leviathan: arm({ atk: 40, might: 0.08, v_fish: 0.15 }),
  // the lands between the lands
  hare: shoes({ speed: 0.03, st: { agi: 1 } }), hedgehog: armor({ hearts: 0.4, r_earth: 0.06 }), mole: ring({ gold: 0.06, st: { dex: 1 } }), meerkat: arm({ atk: 8, hit: 6, z_small: 0.08 }), hyena: arm({ atk: 8, crit: 0.02, v_brute: 0.05, z_mid: 0.08 }), ram: hat({ hearts: 0.5, st: { str: 2 } }), hawk: cape({ flee: 0.02, r_wind: 0.1 }),
  otter: arm({ atk: 11, v_fish: 0.08, e_fire: 0.12 }), armadillo: shield({ def: 0.035, r_fire: 0.1, g_brute: 0.15 }), crow: mask({ crit: 0.025, luck: 0.05 }), charwood: armor({ hearts: 0.8, r_fire: 0.1, t_fire: 0.25, t_water: -0.25, el: 'fire' }), lampghost: ring({ st: { int: 3 }, sp: 20 }), frogman: arm({ atk: 17, cdmg: 0.08, v_insect: 0.06, e_venom: 0.12 }),
  jadelizard: arm({ atk: 19, crit: 0.03, v_stone: 0.08, e_wind: 0.12 }), jadelion: shield({ def: 0.045, hearts: 0.4, r_shadow: 0.1, g_demon: 0.15 }), vulture: shoes({ speed: 0.04, feast: 2 }), cocoon: armor({ hearts: 1.1, def: 0.02, r_venom: 0.12, t_shadow: 0.3, t_holy: -0.25, el: 'shadow' }), scarab: ring({ gold: 0.1, luck: 0.08, st: { luk: 3 } }), sandguard: arm({ atk: 25, cdmg: 0.1, v_undead: 0.08, e_earth: 0.12 }),
  // the temple of the golden scales
  acolyte: ring({ st: { int: 3 }, heal: 0.04 }), arbiter: arm({ atk: 46, might: 0.07, v_demon: 0.15 }),
  // the lands of the hordes
  orcaxe: arm({ atk: 18, v_human: 0.06 }), orcbow: ring({ hit: 12, n_venom: 0.35 }), orcseer: mask({ sp: 30, n_curse: 0.5 }), orcbrute: armor({ hearts: 1, n_stun: 0.4 }), warchief: hat({ hearts: 1.4, might: 0.05, v_human: 0.12 }),
  evileye: mask({ hit: 15, n_blind: 0.6 }), icefiend: armor({ hearts: 0.8, n_freeze: 0.5 }), hellbow: ring({ cdmg: 0.08, n_hush: 0.4 }), gorgon: shield({ def: 0.04, n_stone: 0.5, g_stone: 0.15 }), helmace: arm({ atk: 21, v_demon: 0.08, e_holy: 0.12 }), demonking: shield({ def: 0.07, might: 0.05, r_shadow: 0.14 }),
};
export const SOUL = Object.keys(SOULS), soul = kind => 'soul' + kind, isSoul = kind => Object.prototype.hasOwnProperty.call(SOULS, kind);
