// Soul crystals: every creature has one of its own, and hardly ever leaves it behind. Set into a weapon, a hat, a mask or something for the
// mouth, it adds what is written here for as long as it sits there. Numbers only.
//
// In a bag a crystal is 'soul' + the kind of the creature. Set into a thing it stands at the end of the key of that thing:
//   iron.2+3~slime~king = a rare sword, refined three times, with the crystals of a slime and of the king of slimes in it.
export const SOUL_RATE = 0.0002 /* two in ten thousand, for every creature, and no luck changes that */, SOCKETS = { arm: 2, hat: 1, mask: 1, mouth: 1 };
const arm = o => ({ slot: 'arm', ...o }), hat = o => ({ slot: 'hat', ...o }), mask = o => ({ slot: 'mask', ...o }), mouth = o => ({ slot: 'mouth', ...o });
/** slot = where it fits; atk = attack added as it is; st = attributes; hearts, crit and the like as in stats() of items.js.
 *  giant = more damage to bosses and mini-bosses, holy = to ghosts and demons, bulwark = less damage from bosses, leech = the share of damage that comes
 *  back as life, feast = SP for every foe that falls, exp = more experience, again = the chance of a second blow */
export const SOULS = {
  // the cliffs of the stream
  slime: arm({ atk: 5, crit: 0.02 }), boar: hat({ hearts: 0.4, st: { vit: 1 } }), wasp: arm({ atk: 3, haste: 0.03 }), crab: hat({ def: 0.02, st: { vit: 1 } }), goblin: mask({ luck: 0.1, gold: 0.05 }), shade: arm({ atk: 6, holy: 0.1 }),
  king: hat({ hearts: 1, sp: 30, vigor: 0.3 }), golem: hat({ def: 0.06, hearts: 0.6 }), darkboar: arm({ atk: 10, cdmg: 0.08 }), roc: mouth({ speed: 0.06, flee: 0.03 }),
  // the wood
  shroom: mouth({ regen: 0.12, sp: 10 }), spider: mask({ flee: 0.02, st: { dex: 2 } }), steed: mouth({ speed: 0.04, st: { agi: 2 } }), stump: hat({ def: 0.025, vigor: 0.2 }),
  treant: hat({ hearts: 1.2, vigor: 0.6, regen: 0.2 }), bear: hat({ hearts: 0.9, def: 0.03 }), toad: mouth({ sp: 40, feast: 2 }),
  // the desert
  scorpion: arm({ atk: 9, crit: 0.03 }), mummy: mask({ hearts: 0.4, holy: 0.08 }), cactus: hat({ def: 0.03, st: { vit: 2 } }), elephant: hat({ hearts: 0.8 }),
  worm: arm({ atk: 18, giant: 0.12 }), antlion: arm({ atk: 13, crit: 0.05 }), lizard: hat({ def: 0.05, bulwark: 0.06 }),
  // the snow
  wolf: arm({ atk: 10, haste: 0.03 }), frost: mask({ sp: 25, cdr: 0.02 }), yeti: hat({ hearts: 0.7, st: { str: 2 } }),
  mammoth: hat({ hearts: 1.8, def: 0.04 }), alpha: arm({ atk: 14, haste: 0.05, st: { agi: 2 } }), walrus: mouth({ hearts: 0.9, bulwark: 0.08 }),
  // the volcano
  salamander: arm({ atk: 13, might: 0.02 }), imp: mask({ st: { int: 3 }, sp: 15 }), turtle: hat({ def: 0.04, bulwark: 0.05 }), dragon: arm({ atk: 16, might: 0.03 }),
  drake: arm({ atk: 26, might: 0.08, giant: 0.1 }), cerberus: arm({ atk: 18, again: 0.05 }), titan: hat({ hearts: 1.4, def: 0.05 }), phoenix: mouth({ vigor: 0.8, regen: 0.35, heal: 0.12 }),
  // the graveyard
  skeleton: arm({ atk: 15, cdmg: 0.08 }), ghost: mask({ flee: 0.04, st: { agi: 2 } }), bat: arm({ atk: 8, leech: 0.01 }), mare: mouth({ speed: 0.05, flee: 0.02 }), warlock: mask({ might: 0.03, cdr: 0.02 }),
  lich: mask({ might: 0.07, sp: 60, cdr: 0.06 }), scarecrow: mask({ luck: 0.25, exp: 0.05 }), gargoyle: hat({ def: 0.06, flee: 0.02 }), dullahan: arm({ atk: 24, cdmg: 0.2 }),
  // the bamboo
  monkey: mask({ luck: 0.15, st: { luk: 3 } }), panda: hat({ hearts: 1.1, st: { vit: 3 } }), crane: mouth({ speed: 0.05, cdr: 0.03 }), tigerling: arm({ atk: 19, crit: 0.04 }),
  tiger: arm({ atk: 34, crit: 0.08, haste: 0.06 }), oni: arm({ atk: 26, st: { str: 5 } }), ninetail: mask({ might: 0.05, sp: 50, st: { int: 4 } }), loong: mouth({ sp: 60, regen: 0.4, cdr: 0.05 }),
  // the webs
  brood: mask({ crit: 0.03, st: { dex: 3 } }), moth: mouth({ feast: 3, regen: 0.15 }), mantis: arm({ atk: 21, haste: 0.04 }), beetle: hat({ def: 0.05, st: { vit: 3 } }),
  arachne: mask({ crit: 0.08, cdr: 0.06, st: { dex: 5 } }), centipede: hat({ def: 0.06, hearts: 1.2, bulwark: 0.08 }), maneater: arm({ atk: 26, leech: 0.02 }),
  // the ossuary
  bonehound: arm({ atk: 22, holy: 0.1 }), reaper: arm({ atk: 20, leech: 0.012, crit: 0.02 }), bonebow: mask({ cdmg: 0.12, st: { dex: 3 } }), dread: hat({ def: 0.05, might: 0.03 }),
  boneking: hat({ hearts: 2.4, might: 0.08, def: 0.06 }), wyrm: arm({ atk: 34, giant: 0.15 }), headsman: arm({ atk: 28, cdmg: 0.3 }),
  // the crimson sand
  cobra: arm({ atk: 25, crit: 0.05 }), sphinx: mask({ exp: 0.06, st: { int: 4 } }), djinn: mouth({ sp: 45, might: 0.04 }), anubis: hat({ hearts: 1.2, holy: 0.15 }),
  emperor: arm({ atk: 50, might: 0.1, giant: 0.2 }), minotaur: arm({ atk: 36, might: 0.06, st: { str: 5 } }), sobek: mouth({ hearts: 1.8, leech: 0.02 }), fallen: mask({ might: 0.08, crit: 0.06, st: { luk: 6 } }),
};
export const SOUL = Object.keys(SOULS), soul = kind => 'soul' + kind, isSoul = kind => Object.prototype.hasOwnProperty.call(SOULS, kind);
