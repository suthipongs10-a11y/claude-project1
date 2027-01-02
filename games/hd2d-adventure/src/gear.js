// What is worn on the body: armour, shields, cloaks, shoes, and trinkets, of which two fit. Everybody may wear everything here, whatever his
// class. Tables only; wares.js takes them into its list, bestiary.js lets them fall. Cloaks and shields are seen on the figure (look.js).
import { SMITHY, DRESS } from './trophies.js';

const put = slot => (name, lv, o, four, drops, shop) => ({ slot, name, lv, gear: true, four, drops, shop, ...o }), armor = put('armor'), shield = put('shield'), cape = put('cape'), shoes = put('shoes'), ring = put('ring');

/** name, level, what it gives (as in stats() of items.js), its bonus attributes in the better grades, and who carries it:
 *  [creature, chance, sure after so many] before bestiary.js makes it rarer. shop = the smith or the fashion house sells it, or the guild for guild coins (bond.js): that one has
 *  pact = its picture stands at the end of assets/wear/souls.png */
// what is found in one land only: a piece for every land between the lands (own = where), carried by the creatures that live nowhere else. Whoever has no luck takes the spoils
// of that land to the smith (SPOILS in wares.js, BLEND in refine.js). The last one is the judge's own. Their pictures stand at the very end of assets/wear/souls.png, in the order of their levels
const FOUND = {
  tunic: armor('เสื้อผ้าฝ้ายนักเดินทาง', 1, { hearts: 0.3 }, 'vit agi luk int', [['slime', 0.05]], 'smith'),
  hideplate: armor('เกราะหนังหมูป่า', 8, { hearts: 0.5, def: 0.01 }, 'vit str agi luk', [['boar', 0.05], ['hedgehog', 0.05], ['darkboar', 0.3, 4]]),
  chainmail: armor('เสื้อเกราะห่วงเหล็ก', 18, { hearts: 0.7, def: 0.015 }, 'vit str dex luk', [['stump', 0.05], ['meerkat', 0.05], ['bear', 0.25, 5]]),
  sagerobe: armor('เสื้อคลุมนักปราชญ์', 24, { sp: 30, regen: 0.08 }, 'int dex vit luk', [['mummy', 0.05], ['antlion', 0.2]]),
  furmail: armor('เกราะขนแมมมอธ', 33, { hearts: 1, r_water: 0.1 }, 'vit str luk agi', [['yeti', 0.05], ['otter', 0.05], ['mammoth', 0.35, 3]]),
  sulfurmail: armor('เกราะเกล็ดถ่านน้ำพุร้อน', 36, { own: 'hotspring', hearts: 1, def: 0.008, r_fire: 0.1 }, 'vit str dex int', [['otter', 0.04], ['armadillo', 0.04]]),
  drakemail: armor('เกราะเกล็ดมังกรเพลิง', 41, { hearts: 1, def: 0.022, r_fire: 0.12 }, 'str vit dex agi', [['dragon', 0.04], ['drake', 0.35, 3]]),
  nightsuit: armor('ชุดเงาราตรี', 48, { flee: 0.02, haste: 0.02 }, 'agi luk str dex', [['warlock', 0.04], ['frogman', 0.04], ['dullahan', 0.22, 5]]),
  tigermail: armor('เกราะนักรบไผ่พยัคฆ์', 65, { hearts: 1.3, def: 0.028 }, 'str vit agi dex', [['tigerling', 0.04], ['jadelion', 0.04], ['tiger', 0.35, 3]]),
  jademail: armor('เกราะเกล็ดหยกบริสุทธิ์', 70, { own: 'jade', hearts: 1.35, def: 0.029, r_earth: 0.1 }, 'vit int str dex', [['jadelizard', 0.04], ['jadelion', 0.04]]),
  tritonmail: armor('เกราะเกล็ดไทรทัน', 75, { hearts: 1.4, def: 0.031, r_water: 0.12 }, 'vit str dex agi', [['triton', 0.04], ['kraken', 0.22, 5]]),
  shellmail: armor('เกราะกระดองราตรี', 83, { hearts: 1.5, def: 0.034, r_venom: 0.12 }, 'vit str dex int', [['beetle', 0.04], ['cocoon', 0.04], ['centipede', 0.22, 5]]),
  bonemail: armor('เกราะราชันอัฐิ', 100, { hearts: 1.9, def: 0.038, r_shadow: 0.12 }, 'vit str int dex', [['dread', 0.03], ['sandguard', 0.03], ['boneking', 0.35, 3]]),
  sunmail: armor('เกราะสุริยคราส', 116, { hearts: 2.2, def: 0.042, might: 0.03 }, 'str vit int agi', [['anubis', 0.03], ['warden', 0.04], ['emperor', 0.35, 3]]),

  buckler: shield('โล่ไม้กลม', 3, { def: 0.01 }, 'vit str luk agi', [['goblin', 0.05]], 'smith'),
  crabguard: shield('โล่กระดองปู', 12, { def: 0.014, r_water: 0.08 }, 'vit str agi dex', [['crab', 0.04], ['golem', 0.15, 5], ['monolith', 0.4, 3]]),
  spotguard: shield('โล่หนังลายสะวันนา', 17, { own: 'savanna', def: 0.016, r_wind: 0.08 }, 'vit str agi luk', [['meerkat', 0.04], ['hyena', 0.04]]),
  sunguard: shield('โล่สุริยันทะเลทราย', 25, { def: 0.018, r_earth: 0.1 }, 'vit luk str int', [['cactus', 0.05], ['lizard', 0.25, 5], ['worm', 0.35, 3]]),
  rimeguard: shield('โล่ผลึกเหมันต์', 33, { def: 0.021, r_water: 0.12 }, 'vit int str dex', [['frost', 0.05], ['armadillo', 0.05], ['walrus', 0.25, 5]]),
  skullguard: shield('โล่หน้ากะโหลก', 48, { def: 0.025, r_shadow: 0.12 }, 'vit luk str int', [['skeleton', 0.04], ['charwood', 0.04], ['gargoyle', 0.22, 5], ['lich', 0.3, 3]]),
  tigerguard: shield('โล่ลายพยัคฆ์', 68, { def: 0.029, crit: 0.015 }, 'str agi vit luk', [['panda', 0.04], ['oni', 0.22, 5], ['tiger', 0.25]]),
  deathguard: shield('โล่อัศวินมรณะ', 99, { def: 0.036, bulwark: 0.04 }, 'vit str dex luk', [['dread', 0.035], ['headsman', 0.22, 5]]),
  suncrust: shield('โล่ด้วงทองสุริยะ', 107, { own: 'bonedune', def: 0.038, r_holy: 0.12, r_shadow: 0.06 }, 'vit luk str int', [['scarab', 0.04], ['sandguard', 0.04]]),
  goldguard: shield('โล่ตะวันโลหิต', 115, { def: 0.041, r_fire: 0.1, r_holy: 0.1 }, 'vit str int luk', [['sphinx', 0.03], ['legion', 0.03], ['sobek', 0.22, 5], ['emperor', 0.3, 4]]),

  roadcape: cape('ผ้าคลุมนักเดินทาง', 5, { speed: 0.01 }, 'agi vit luk dex', [['wasp', 0.04]], 'house'),
  leafcape: cape('ผ้าคลุมใบไม้พงไพร', 14, { flee: 0.012, r_earth: 0.08 }, 'agi int vit luk', [['shroom', 0.05], ['treant', 0.35, 3]]),
  guildcape: cape('ผ้าคลุมธงกิลด์', 20, { pact: true, bound: true, speed: 0.015, hearts: 0.4 }, 'vit agi str int', [], 'guild'),
  sandcape: cape('ผ้าคลุมพายุทราย', 23, { flee: 0.015, r_wind: 0.1 }, 'agi dex luk vit', [['scorpion', 0.05], ['hyena', 0.05], ['antlion', 0.22, 5]]),
  furcape: cape('ผ้าคลุมขนหมาป่า', 30, { hearts: 0.4, r_water: 0.1 }, 'vit agi str luk', [['wolf', 0.05], ['ram', 0.05], ['alpha', 0.25, 5]]),
  embercape: cape('ผ้าคลุมเถ้าเพลิง', 40, { flee: 0.02, r_fire: 0.12 }, 'agi str int dex', [['imp', 0.04], ['crow', 0.04], ['phoenix', 0.22, 5]]),
  ashcape: cape('ผ้าคลุมขนกาเถ้าถ่าน', 44, { own: 'cinder', flee: 0.022, crit: 0.008 }, 'agi luk dex str', [['crow', 0.04], ['charwood', 0.04]]),
  duskcape: cape('ผ้าคลุมราตรีกาล', 50, { flee: 0.024, r_shadow: 0.12 }, 'agi luk int str', [['ghost', 0.04], ['lampghost', 0.04], ['lich', 0.35, 3]]),
  pactcape: cape('ผ้าคลุมพันธสัญญา', 70, { pact: true, bound: true, flee: 0.02, might: 0.02, hearts: 0.5 }, 'str int agi vit', [], 'guild'),
  silkcape: cape('ผ้าคลุมไหมแมงมุม', 75, { flee: 0.028, r_venom: 0.12 }, 'agi dex int luk', [['brood', 0.03], ['arachne', 0.35, 3]]),
  whitesilk: cape('ผ้าคลุมไหมมังกรขาว', 88, { own: 'remains', flee: 0.03, hearts: 0.3, r_venom: 0.1 }, 'agi dex vit int', [['vulture', 0.04], ['cocoon', 0.04]]),
  kingcape: cape('ผ้าคลุมราชันอมตะ', 104, { flee: 0.032, might: 0.03 }, 'str int agi vit', [['reaper', 0.025], ['seraph', 0.025], ['boneking', 0.25, 4], ['fallen', 0.2, 6]]),

  sandals: shoes('รองเท้าสานหญ้า', 1, { speed: 0.01 }, 'agi vit luk dex', [['boar', 0.05]], 'smith'),
  trailboots: shoes('รองเท้าหนังลุยป่า', 10, { speed: 0.015, hearts: 0.2 }, 'agi vit str luk', [['goblin', 0.04], ['hare', 0.04], ['roc', 0.25, 5]]),
  duneboots: shoes('รองเท้าลุยทราย', 21, { speed: 0.02, regen: 0.04 }, 'agi dex vit luk', [['elephant', 0.05], ['worm', 0.3, 3]]),
  cliffshoes: shoes('รองเท้าปุยขนไต่ผา', 26, { own: 'steppe', speed: 0.02, hearts: 0.3 }, 'vit agi luk dex', [['ram', 0.04], ['hawk', 0.04]]),
  snowboots: shoes('รองเท้าขนหิมะ', 31, { speed: 0.02, hearts: 0.4 }, 'vit agi luk str', [['wolf', 0.04], ['yeti', 0.04], ['mammoth', 0.3, 3]]),
  lavaboots: shoes('รองเท้าเหยียบลาวา', 39, { speed: 0.024, hearts: 0.4, r_fire: 0.06 }, 'vit str agi dex', [['turtle', 0.04], ['titan', 0.22, 5]]),
  lotusshoes: shoes('รองเท้ากลีบบัวลอยน้ำ', 52, { own: 'lantern', speed: 0.029, r_water: 0.1 }, 'agi int dex luk', [['lampghost', 0.04], ['frogman', 0.04]]),
  craneshoes: shoes('รองเท้ากระเรียนวายุ', 61, { speed: 0.034, flee: 0.01 }, 'agi dex luk int', [['crane', 0.04], ['jadelizard', 0.04], ['ninetail', 0.2, 6]]),
  mothshoes: shoes('รองเท้าปีกผีเสื้อ', 75, { speed: 0.034, sp: 30 }, 'agi int luk dex', [['moth', 0.03], ['maneater', 0.22, 5]]),
  tideshoes: shoes('รองเท้าคลื่นสมุทร', 84, { speed: 0.036, hearts: 0.5 }, 'vit agi str int', [['shark', 0.03], ['kraken', 0.2, 6]]),
  reapershoes: shoes('รองเท้ายมทูต', 92, { speed: 0.038, haste: 0.02 }, 'agi luk str dex', [['reaper', 0.03], ['vulture', 0.03], ['wyrm', 0.2, 6]]),
  goldshoes: shoes('รองเท้าทองคำจักรพรรดิ', 113, { speed: 0.042, hearts: 0.8 }, 'vit agi str int', [['djinn', 0.03], ['skyspear', 0.03], ['minotaur', 0.2, 6]]),

  beads: ring('สร้อยลูกปัดไม้', 5, { sp: 8 }, 'int vit luk dex', [['crab', 0.03]], 'house'),
  honeycharm: ring('จี้น้ำผึ้งดอกไม้ป่า', 9, { own: 'meadow', hearts: 0.12, luck: 0.02 }, 'luk vit agi dex', [['hare', 0.04], ['hedgehog', 0.04], ['mole', 0.04]]),
  clover: ring('เข็มกลัดใบโคลเวอร์', 11, { luck: 0.04 }, 'luk agi dex int', [['spider', 0.03], ['mole', 0.03], ['toad', 0.2, 6]]),
  powerring: ring('แหวนพลังทมิฬ', 20, { atk: 4 }, 'str vit agi luk', [['elephant', 0.03], ['mummy', 0.025], ['lizard', 0.18, 6]]),
  guildring: ring('แหวนภราดร', 25, { pact: true, bound: true, hearts: 0.3, regen: 0.06 }, 'vit int luk dex', [], 'guild'),
  galering: ring('แหวนวายุ', 27, { haste: 0.018 }, 'agi dex luk str', [['wolf', 0.025], ['hawk', 0.025], ['alpha', 0.18, 6]]),
  sagering: ring('แหวนปัญญาเหมันต์', 29, { sp: 20, regen: 0.06 }, 'int dex vit luk', [['frost', 0.03], ['walrus', 0.18, 6]]),
  fangring: ring('ต่างหูเขี้ยวแดง', 37, { crit: 0.018 }, 'luk str agi dex', [['salamander', 0.025], ['cerberus', 0.18, 6]]),
  spiritring: ring('จี้วิญญาณ', 45, { flee: 0.012, cdr: 0.015 }, 'dex int agi luk', [['ghost', 0.025], ['mare', 0.025], ['scarecrow', 0.18, 6]]),
  pearlring: ring('สร้อยไข่มุกปะการัง', 52, { sp: 20, regen: 0.1 }, 'int vit dex luk', [['seahorse', 0.025]]),
  jadebeads: ring('ลูกประคำหยก', 57, { hearts: 0.5, heal: 0.05 }, 'int vit dex luk', [['panda', 0.025], ['monkey', 0.02], ['loong', 0.18, 6]]),
  pactring: ring('จี้พันธสัญญา', 70, { pact: true, bound: true, might: 0.018, hearts: 0.4 }, 'str int dex vit', [], 'guild'),
  webring: ring('แหวนเนตรแมงมุม', 80, { crit: 0.02, cdmg: 0.05 }, 'dex luk agi str', [['mantis', 0.02], ['arachne', 0.25, 4]]),
  deepring: ring('แหวนมุกเลเวียธาน', 97, { might: 0.026, cdr: 0.02 }, 'int str dex vit', [['tidelord', 0.02], ['leviathan', 0.25, 4]]),
  skullring: ring('แหวนกะโหลกราชัน', 98, { might: 0.028, hearts: 0.5 }, 'str int vit dex', [['bonebow', 0.02], ['boneking', 0.25, 4]]),
  scarab: ring('จี้สคารับทองคำ', 108, { luck: 0.08, gold: 0.05 }, 'luk vit dex agi', [['cobra', 0.02], ['scarab', 0.02], ['minotaur', 0.18, 6]]),
  scalecharm: ring('จี้ตราชั่งทอง', 112, { own: 'sanctum', might: 0.03, cdr: 0.02, hearts: 0.3 }, 'int str vit dex', [['arbiter', 0.25, 4]]),
  eclipsering: ring('แหวนสุริยคราส', 118, { might: 0.035, crit: 0.018 }, 'str int dex luk', [['anubis', 0.02], ['skybow', 0.02], ['emperor', 0.2, 5], ['fallen', 0.18, 6]]),
  // what only Zenith carries, and only a God can bear (bestiary.js: never less than rare)
  godmail: armor('เกราะปฐมเทพ', 120, { god: true, hearts: 4, def: 0.055, might: 0.05 }, 'vit str int agi', [['zenith', 0.2, 4]]),
  godshoes: shoes('รองเท้าก้าวข้ามสวรรค์', 120, { god: true, speed: 0.06, hearts: 1.6, haste: 0.03 }, 'agi vit dex luk', [['zenith', 0.2, 4]]),
  godring: ring('แหวนปฐมเทพ', 120, { god: true, might: 0.07, crit: 0.03, cdmg: 0.08 }, 'str int dex luk', [['zenith', 0.16, 5]]),
  godeye: ring('ดวงเนตรเซนิธ', 120, { god: true, giant: 0.1, bulwark: 0.05, hearts: 1 }, 'vit int str dex', [['zenith', 0.16, 5]]),
};
/** and behind it what came later: what the smith keeps for beginners, and the dress of the bosses (trophies.js). Cloaks and shields stand in the sheets in this order */
export const GEAR = { ...FOUND, ...SMITHY, ...DRESS };
export const GEAR_IDS = Object.keys(GEAR), CAPES = GEAR_IDS.filter(i => GEAR[i].slot === 'cape'), SHIELDS = GEAR_IDS.filter(i => GEAR[i].slot === 'shield');
