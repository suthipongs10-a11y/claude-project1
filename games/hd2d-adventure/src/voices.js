// Who sounds like what: the voice of every creature, the steel of every class, the noise of every light. The sounds themselves are cut in sounds.js.

/** creature: the voice it has. 'horse' and 'elephant' are made in audio.js, there is no recording of them */
const SAY = {
  slime: 'slime king medusa', pig: 'boar darkboar', big: 'yeti bear mammoth oni minotaur headsman panda walrus warden', dog: 'wolf alpha cerberus bonehound anubis ninetail', cat: 'tigerling tiger sphinx',
  bug: 'wasp crab spider scorpion brood moth mantis beetle arachne emperor antlion centipede hermit lobster', bird: 'crane roc phoenix', bat: 'bat', gob: 'goblin imp', dead: 'mummy dread dullahan warlock legion skyspear pirate triton tidelord', bone: 'skeleton bonebow boneking',
  ghost: 'shade ghost frost reaper lich djinn fallen skybow seraph siren', dragon: 'dragon drake loong wyrm worm sobek gargoyle zenith shark seadrake leviathan', snake: 'cobra salamander lizard eel', leaf: 'stump treant cactus scarecrow maneater', cute: 'shroom puffer seahorse', frog: 'toad angler kraken', stone: 'golem monolith turtle titan nautilus', monkey: 'monkey', horse: 'steed mare', elephant: 'elephant' };
export const FAMILY = Object.fromEntries(Object.entries(SAY).flatMap(([f, L]) => L.split(' ').map(k => [k, f])));
/** how high a creature speaks: the small ones high, the great ones low */
export const pitch = tall => Math.min(1.18, Math.max(0.72, (0.75 / (tall || 0.75)) ** 0.3));

/** class: [a blow through the air, a great one, it lands, it lands hard] ; null = the sound of the light it is made of */
export const ARMS = {
  knight: ['sword', 'swordbig', 'cut', 'cutbig'], assassin: ['knife', 'sword', 'stab', 'cutbig'], archer: ['bow', 'bowbig', 'arrow', 'arrow'], mage: ['gust', 'gust', null, null], priest: ['swing', 'swingbig', null, null],
  merchant: ['swingbig', 'swordbig', 'blunt', 'cutbig'], traveller: ['swing', 'swingbig', 'punch', 'punchbig'] };

/** who fights with a sword or a knife, whichever way he has learned */
export const BLADES = new Set(['knight', 'assassin']);

/** light: [a small blow of it, a great one] */
export const LIGHTS = { fire: ['fire', 'bigfire'], frost: ['frost', 'bigfrost', 'tide', 'bigtide'], storm: ['storm', 'bigstorm'], wind: ['wind', 'bigwind'], holy: ['holy', 'bigholy'], heal: ['holy', 'bigholy'], gold: ['holy', 'bigblast'], shadow: ['shadow', 'bigshadow'], foe: ['shadow', 'bigblast'], venom: ['venom', 'bigvenom'], earth: ['earth', 'bigearth'], wood: ['earth', 'bigearth'], silk: ['wind', 'bigwind'] };
