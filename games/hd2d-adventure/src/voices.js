// Who sounds like what: the voice of every creature, the steel of every class, the noise of every light. The sounds themselves are cut in sounds.js.

/** creature: the voice it has. 'horse' and 'elephant' are made in audio.js, there is no recording of them */
const SAY = {
  slime: 'slime king medusa', pig: 'boar darkboar hedgehog mole ram', big: 'yeti bear mammoth oni minotaur headsman panda walrus warden orcaxe orcbow orcbrute warchief demonking', dog: 'wolf alpha cerberus bonehound anubis ninetail hyena', cat: 'tigerling tiger sphinx jadelion',
  bug: 'wasp crab spider scorpion brood moth mantis beetle arachne emperor antlion centipede hermit lobster scarab', bird: 'crane roc phoenix hawk crow vulture', bat: 'bat', gob: 'goblin imp orcseer', dead: 'mummy dread dullahan warlock legion skyspear pirate triton tidelord cocoon sandguard arbiter hellbow helmace', bone: 'skeleton bonebow boneking',
  ghost: 'shade ghost frost reaper lich djinn fallen skybow seraph siren lampghost acolyte evileye icefiend', dragon: 'dragon drake loong wyrm worm sobek gargoyle zenith shark seadrake leviathan', snake: 'cobra salamander lizard eel jadelizard gorgon', leaf: 'stump treant cactus scarecrow maneater charwood', cute: 'shroom puffer seahorse hare otter armadillo', frog: 'toad angler kraken frogman', stone: 'golem monolith turtle titan nautilus', monkey: 'monkey meerkat', horse: 'steed mare', elephant: 'elephant' };
export const FAMILY = Object.fromEntries(Object.entries(SAY).flatMap(([f, L]) => L.split(' ').map(k => [k, f])));
/** how high a creature speaks: the small ones high, the great ones low */
export const pitch = tall => Math.min(1.18, Math.max(0.72, (0.75 / (tall || 0.75)) ** 0.3));

/** class: [a blow through the air, a great one, it lands, it lands hard] ; null = the sound of the light it is made of */
export const ARMS = {
  knight: ['sword', 'swordbig', 'cut', 'cutbig'], assassin: ['knife', 'sword', 'stab', 'cutbig'], archer: ['bow', 'bowbig', 'arrow', 'arrow'], mage: ['gust', 'gust', null, null], priest: ['swing', 'swingbig', null, null],
  merchant: ['swingbig', 'swordbig', 'blunt', 'cutbig'], traveller: ['swing', 'swingbig', 'punch', 'punchbig'] };

/** land: what lies under the feet there, where it is not what it seems. The keys are what player.js stands on, the values cuts of sounds.js */
const SAND = { grass: 'sand', dirt: 'sand' }, ROCK = { grass: 'gravel', dirt: 'gravel' };
export const GROUND = { forest: { grass: 'leaves' }, bamboo: { grass: 'leaves' }, desert: SAND, crimson: SAND, snow: { grass: 'snow', dirt: 'snow' }, volcano: ROCK, webs: ROCK, ossuary: ROCK, graveyard: { dirt: 'gravel' }, pantheon: { dirt: 'tile', stone: 'tile' }, reef: SAND, wreck: SAND, sunken: { ...SAND, stone: 'tile' }, trench: SAND, abyss: { ...SAND, stone: 'tile' },
  meadow: {}, savanna: {}, steppe: {}, hotspring: { grass: 'snow' }, cinder: ROCK, lantern: {}, jade: { dirt: 'gravel' }, remains: ROCK, bonedune: SAND, sanctum: { dirt: 'tile', stone: 'tile' }, orcfort: {}, demonrealm: ROCK };
/** where ravens and owls are heard instead of songbirds */
export const GLOOM = new Set(['graveyard', 'ossuary']);
/** who has which voice: two men, two women; the hair decides, so that he keeps his own */
export const toneOf = q => (q.sex === 'f' ? 'f' : 'm') + (1 + [...String(q.hair ?? '')].reduce((s, c) => s + c.charCodeAt(0), 0) % 2);

/** who fights with a sword or a knife, whichever way he has learned */
export const BLADES = new Set(['knight', 'assassin']);

/** light: [a small blow of it, a great one] */
export const LIGHTS = { fire: ['fire', 'bigfire'], frost: ['frost', 'bigfrost', 'tide', 'bigtide'], storm: ['storm', 'bigstorm'], wind: ['wind', 'bigwind'], holy: ['holy', 'bigholy'], heal: ['holy', 'bigholy'], gold: ['holy', 'bigblast'], shadow: ['shadow', 'bigshadow'], foe: ['shadow', 'bigblast'], venom: ['venom', 'bigvenom'], earth: ['earth', 'bigearth'], wood: ['earth', 'bigearth'], silk: ['wind', 'bigwind'] };
