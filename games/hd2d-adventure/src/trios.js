// Soul crystals that belong together: three creatures of one place or one kind. Whoever wears all three, each in the thing it fits into, gets something on top;
// with two of them there is nothing yet. Where a mini-boss or a boss has to be in it, it is far harder to get, and it gives far more.
// Every crystal of the game is in one of them at least (test/trios.mjs), and a crystal may count in several. Only the kind counts, never the thing it sits in.
import { SLOTS, souls, mute } from './wares.js';
import { SOULS } from './souls.js';

const trio = (name, of, give) => ({ name, of: of.split(' '), give });
/** { id: { name, of: three kinds (SOULS), give: in the words of stats() (items.js) } }. Each of the three has a place of its own on the body; only rings have two */
export const TRIOS = {
  // the stream and the meadow
  brook: trio('สหายริมธาร', 'slime boar crab', { atk: 4, hearts: 0.25 }),
  hive: trio('ฝูงต่อทุ่งหญ้า', 'wasp hare hedgehog', { haste: 0.025, speed: 0.015 }),
  bandit: trio('โจรราตรี', 'shade goblin mole', { luck: 0.05, gold: 0.08, atk: 4 }),
  tusk: trio('เจ้าป่าเขี้ยวตัน', 'darkboar boar hedgehog', { atk: 8, hearts: 0.4 }),
  jelly: trio('ราชสำนักสไลม์', 'king slime goblin', { hearts: 0.6, sp: 20, vigor: 0.3 }),
  cliff: trio('ผู้พิทักษ์หน้าผา', 'monolith golem roc', { hearts: 0.7, bulwark: 0.04 }),
  // the wood
  wood: trio('ป่าอาถรรพ์', 'shroom spider stump', { sp: 15, flee: 0.015 }),
  bark: trio('หมีเฒ่ากับม้านิล', 'bear steed stump', { hearts: 0.5, speed: 0.025 }),
  elder: trio('ราชันพงไพร', 'treant toad spider', { hearts: 0.6, vigor: 0.5, regen: 0.2 }),
  // the desert, the savanna and the steppe
  caravan: trio('ขบวนทะเลทราย', 'scorpion mummy cactus', { crit: 0.02, hearts: 0.3 }),
  plains: trio('ทุ่งสะวันนา', 'hyena elephant cactus', { atk: 7, def: 0.015 }),
  spears: trio('หอกไม้กับเขาเกลียว', 'meerkat ram hawk', { hit: 10, haste: 0.02 }),
  pit: trio('นักล่าใต้ทราย', 'antlion lizard mummy', { crit: 0.03, giant: 0.05 }),
  dune: trio('ราชันหนอนทราย', 'worm lizard elephant', { atk: 14, hearts: 0.5, giant: 0.06 }),
  // the snow
  blizzard: trio('พายุเหมันต์', 'wolf frost yeti', { atk: 8, r_water: 0.1 }),
  pack: trio('จ่าฝูงเหมันต์', 'alpha ram frost', { haste: 0.04, atk: 8 }),
  ivory: trio('ราชันเหมันต์', 'mammoth walrus wolf', { hearts: 0.9, def: 0.03 }),
  // the hot springs, the cinders and the volcano
  spring: trio('บ่อน้ำพุร้อน', 'otter armadillo charwood', { hearts: 0.5, r_fire: 0.08 }),
  ember: trio('เปลวไฟใต้พิภพ', 'salamander imp turtle', { might: 0.02, sp: 25 }),
  ash: trio('ปีกเพลิงเถ้าถ่าน', 'dragon crow imp', { crit: 0.025, might: 0.015 }),
  gate: trio('ผู้เฝ้าธารลาวา', 'cerberus titan turtle', { again: 0.04, hearts: 0.6 }),
  rebirth: trio('เพลิงอมตะ', 'phoenix charwood crow', { vigor: 0.6, regen: 0.2, hearts: 0.5 }),
  dragons: trio('วงศ์มังกร', 'drake loong seadrake', { might: 0.055, cdr: 0.03, r_fire: 0.1 }),
  // the graveyard and the lantern fen
  riders: trio('ทหารม้าวิญญาณ', 'skeleton mare ghost', { cdmg: 0.1, flee: 0.015 }),
  blood: trio('ราตรีโลหิต', 'bat warlock lampghost', { leech: 0.007, sp: 25 }),
  lantern: trio('บึงหมอกโคมกระดาษ', 'frogman lampghost ghost', { cdmg: 0.1, crit: 0.015 }),
  harvest: trio('หุ่นไล่กาหอระฆัง', 'scarecrow gargoyle warlock', { luck: 0.1, cdr: 0.025, flee: 0.015 }),
  tomb: trio('ราชันสุสาน', 'lich dullahan mare', { might: 0.045, cdmg: 0.16 }),
  // the bamboo and the jade cliffs
  grove: trio('สหายป่าไผ่', 'tigerling monkey panda', { crit: 0.025, hearts: 0.45 }),
  jade: trio('ผาหยกลายเมฆ', 'jadelizard jadelion crane', { haste: 0.025, def: 0.02 }),
  revel: trio('งานเลี้ยงภูตเขา', 'oni ninetail monkey', { might: 0.035, crit: 0.03 }),
  thunder: trio('พยัคฆ์เก้าฟ้า', 'tiger loong crane', { haste: 0.05, crit: 0.035, speed: 0.02 }),
  // the webs and the remains
  silk: trio('รังใยราตรี', 'mantis brood moth', { haste: 0.025, crit: 0.02 }),
  husk: trio('ซากรังไหม', 'cocoon vulture beetle', { hearts: 0.6, def: 0.02 }),
  petals: trio('สวนกลืนวิญญาณ', 'maneater moth beetle', { leech: 0.01, r_venom: 0.1 }),
  legs: trio('ราชินีร้อยขา', 'arachne centipede moth', { crit: 0.045, cdr: 0.03, hearts: 0.7 }),
  // the ossuary
  hounds: trio('หมาล่ายามวิกาล', 'bonehound bonebow dread', { cdmg: 0.12, might: 0.015 }),
  scythe: trio('อาชามรณะ', 'reaper dread mare', { leech: 0.008, crit: 0.02 }),
  block: trio('แดนประหาร', 'headsman bonebow dread', { cdmg: 0.22, might: 0.025 }),
  bones: trio('บัลลังก์กระดูก', 'boneking wyrm bonebow', { might: 0.045, hearts: 1, cdmg: 0.12 }),
  // the dune of bones and the crimson sand
  curse: trio('คำสาปฟาโรห์', 'cobra sphinx djinn', { might: 0.025, crit: 0.02 }),
  hoard: trio('สุสานทรายทอง', 'sandguard scarab anubis', { cdmg: 0.12, luck: 0.06, hearts: 0.3 }),
  labyrinth: trio('เทพสัตว์ทองคำ', 'minotaur sobek anubis', { might: 0.045, hearts: 0.8 }),
  blight: trio('จักรพรรดิโลหิต', 'emperor sobek djinn', { might: 0.06, giant: 0.08, leech: 0.01 }),
  // the sea
  reef: trio('สวนปะการัง', 'medusa puffer seahorse', { regen: 0.15, hearts: 0.4 }),
  crew: trio('ลูกเรือผีสิง', 'eel pirate hermit', { gold: 0.1, luck: 0.07, atk: 6 }),
  palace: trio('นครบาดาล', 'triton siren seahorse', { might: 0.02, sp: 30 }),
  claws: trio('ก้ามเหล็กใต้ทะเล', 'lobster hermit puffer', { giant: 0.05, def: 0.02 }),
  deep: trio('นักล่าห้วงอเวจี', 'shark angler nautilus', { leech: 0.007, crit: 0.02 }),
  tides: trio('จ้าวเจ็ดสมุทร', 'leviathan kraken tidelord', { might: 0.055, cdr: 0.03, hearts: 0.7 }),
  // those who came from above
  // the lands of the hordes
  warband: trio('กองกำลังออร์ค', 'orcaxe orcbow orcbrute', { atk: 8, hit: 8, n_stun: 0.15 }),
  warcry: trio('ธงศึกเขี้ยวออร์ค', 'warchief orcaxe orcseer', { might: 0.04, hearts: 0.7, n_stun: 0.2 }),
  coven: trio('พันธะอสูร', 'evileye hellbow helmace', { crit: 0.025, cdmg: 0.08 }),
  nightfort: trio('ราชสำนักทมิฬ', 'demonking icefiend hellbow', { might: 0.045, hearts: 0.8, n_stun: 0.3 }),
  gaze: trio('เนตรต้องสาป', 'gorgon evileye icefiend', { def: 0.02, n_curse: 0.2, n_hush: 0.2 }),
  legion: trio('กองทัพสวรรค์', 'skyspear legion skybow', { might: 0.025, crit: 0.03 }),
  verdict: trio('ตุลาการแสง', 'arbiter acolyte seraph', { might: 0.045, heal: 0.08, holy: 0.1 }),
  throne: trio('บัลลังก์สวรรค์', 'zenith fallen warden', { might: 0.07, crit: 0.04, hearts: 1.2 }),
};
export const TRIO_IDS = Object.keys(TRIOS), /** { kind: the sets its crystal counts in } */ triosOf = {};
for (const s of TRIO_IDS) for (const k of TRIOS[s].of) (triosOf[k] ||= []).push(s);

/** the kinds whose crystals he wears now */
export function soulsOn(t) { const o = new Set(); for (const s of SLOTS) if (t?.[s] && !mute(t, s)) for (const k of souls(t[s]) || []) if (Object.hasOwn(SOULS, k)) o.add(k); return o; }
/** how many of each set are worn: { set: 1 to 3 }, only what there is */
export function wornTrios(t) { const o = {}; for (const k of soulsOn(t)) for (const s of triosOf[k] || []) o[s] = (o[s] || 0) + 1; return o; }
/** what the whole ones give altogether */
export function trioGives(t) { const W = wornTrios(t), o = {}; for (const s in W) if (W[s] === TRIOS[s].of.length) for (const k in TRIOS[s].give) o[k] = (o[k] || 0) + TRIOS[s].give[k]; return o; }
