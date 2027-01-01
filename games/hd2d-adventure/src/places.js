// Where everything stands that belongs to a place and not to a player: who lives where, where one arrives, which foes are at home in which spot and when they
// are back. Numbers and names only: the pages build the world from it, and the game's own server (server/) looks up in the same tables who is close to whom.
import { REALMS, FAR, S } from './realms.js';
import { spotsOf } from './minis.js';
import { KINDS } from './beasts.js';

export const SPAWN = [-109.8, -10.5]; // on the road, facing the city gate
export const SQUARE = [-114.4, -36.2]; // by the fountain, where the teachers are
// the river land, 1 to 10: the field before the city first, then west and south, then the island. [kind, x, z, how many, level]
export const CAMPS = [['slime', -97, -1, 4, 1], ['slime', -119, 5, 4, 1], ['slime', -107, 13, 4, 2], ['slime', -88, 13, 4, 2], ['slime', -95, 26, 4, 4], ['slime', -116, 21, 4, 4] /* green, orange, purple: hues.js */, ['boar', -80, 30, 3], ['boar', -102, 41, 2], ['wasp', -131, -5, 3], ['wasp', -76, 4, 3], ['goblin', -149, 2, 3], ['goblin', -118, 33, 3, 6],
  ['slime', 3, 0, 3, 2], ['slime', 0, 24, 3, 2], ['wasp', -8, -9, 3], ['crab', -6, 47, 4], ['goblin', -26, -29, 3], ['shade', 3, -10, 2], ['shade', -29, -3, 3], ['shade', -14, 32, 3], ['shade', 30, -4, 2], ['shade', -4, -32, 3], ['shade', -34, -48, 3]], KING = { kind: 'king', x: -144, z: 32 }, MONOLITH = { kind: 'monolith', x: -47, z: -26 } /* in its ring of stones, props.js */, GOLEM = [[1, -4], [-25, 41]] /* away from the field where everybody begins */;

/** where the crystals stand, and where you arrive */
export const WARPS = [{ id: 'gate', name: 'หน้าประตูเมือง', x: -114.4, z: -9.6, to: [-111.6, -8.6] }, { id: 'square', name: 'ลานน้ำพุ', x: -116.2, z: -36.6, to: [-114.4, -36.2] }, { id: 'isle', name: 'แดนผาสายน้ำ', x: -4.6, z: 5.2, to: [-2.6, 5.6] }];
/** the way round something, as a loop of points */
const ring = (x, z, r, a0) => Array.from({ length: 10 }, (_, i) => [x + Math.cos(a0 + i * Math.PI / 5) * r, z + Math.sin(a0 + i * Math.PI / 5) * r]);
export const FOLK = [
  // six teachers behind the fountain, one for every class a traveller can grow into
  { x: -115.0, z: -47.6, h: 0.35, name: 'ครูนักดาบ', sheet: 'hero', au: 'frost', show: ['slashA', 'slashB', 'slashC'], say: 'นักดาบฟันต่อเนื่องระยะประชิด HP สูงที่สุด เลือกอาชีพกับพวกเราได้ตั้งแต่เลเวล 10' },
  { x: -112.6, z: -49.3, h: 0.15, name: 'ครูนักเวทย์', sheet: 'mage', au: 'fire', far: 'cast', show: ['castA', 'castB', 'castC'], say: 'นักเวทย์ร่ายจากระยะไกล ระเบิดเป็นวงกว้าง ใช้ได้ทั้งไฟ น้ำแข็ง และสายฟ้า' },
  { x: -110.0, z: -50.0, h: 0, name: 'ครูนักบวช', sheet: 'priest', au: 'holy', far: 'beam', show: ['castA', 'castB', 'castC'], say: 'นักบวชเรียกแสงลงใส่ศัตรู รักษาและกางโล่ให้ทั้งทีม ไปไหนใครก็อยากได้ไปด้วย' },
  { x: -107.4, z: -49.3, h: -0.15, name: 'ครูนักธนู', sheet: 'archer', au: 'wind', far: 'dart', show: ['shoot'], say: 'นักธนูยิงไวและยิงไกลที่สุด ศัตรูยังไม่ทันถึงตัวก็ล้มแล้ว' },
  { x: -102.7, z: -45.0, h: -0.55, name: 'ครูพ่อค้า', sheet: 'merchant', au: 'fire', show: ['slashA', 'slashB', 'slashC'], say: 'พ่อค้าทุบหนักและตั้งร้านขายของได้ ถึงขั้นแบล็กสมิธเมื่อไหร่ก็สร้างอาวุธเองได้เลย' },
  { x: -105.0, z: -47.6, h: -0.35, name: 'ครูนักฆ่า', sheet: 'assassin', au: 'shadow', show: ['stabA', 'stabB', 'stabC'], say: 'นักฆ่าแทงรัว แล้ววาร์ปไปโผล่ข้างหลัง ถ้าใจร้อนอาชีพนี้เหมาะกับเจ้า' },
  { x: -112.35, z: -23.3, h: 0, name: 'ทหารยาม', sheet: 'folk', who: 'guard', say: 'ยินดีต้อนรับสู่เมืองธารศิลา ในกำแพงไม่มีมอนสเตอร์ พักให้เต็มที่' },
  { x: -107.65, z: -23.3, h: 0, name: 'ทหารยาม', sheet: 'folk', who: 'guard', say: 'บันไดด้านในประตูขึ้นไปบนกำแพงได้ เห็นทั้งทุ่งเลย' },
  { x: -119.5, z: -34.2, h: 3.14, name: 'แม่ค้าผลไม้', sheet: 'mage', say: 'แอปเปิลจากทุ่งกังหันวันนี้หวานมาก ร้านยังไม่เปิดขายนะ' },
  { x: -105.4, z: -39.6, h: 0.6, name: 'นักบวชประจำเมือง', sheet: 'priest', say: 'SP หมดเมื่อไร ตีธรรมดาหรือกลับมาพักในเมือง จะฟื้นเร็วขึ้น' },
  { x: -112.6, z: -54.6, h: 0.2, name: 'ยามประตูใน', sheet: 'hero', dress: { tunic: [0.30, 0.42, 1.1], scarf: [0.9, 0.72, 0.25], hair: [0.3, 0.3, 0.34] }, say: 'เขตปราสาทยังไม่เปิดให้เข้า' },
  { x: -100.3, z: -42.2, h: -1.4, name: 'พรานป่า', sheet: 'archer', say: 'ฝูงก๊อบลินอยู่ทางตะวันตกของทุ่ง ไปกันหลายคนจะปลอดภัยกว่า' },
  { x: -118.4, z: -38.7, h: 0.5, name: 'ปราชญ์นักเดินทาง', sheet: 'folk', who: 'elder', say: 'ข้ารับของจากมอนสเตอร์ทุกแดน มีใบสั่งใหม่ทุกวันจันทร์ ส่งครบแล้วได้แร่ดี ๆ กลับไป' },
  { x: -100.6, z: -34.3, h: 3.14, name: 'ช่างตีเหล็ก', sheet: 'folk', who: 'smith', say: 'เลขเลเวลมอนสเตอร์สีส้มคือเก่งกว่าเรา สีแดงคืออย่าเพิ่งไปแหย่' },
  { x: -99.6, z: -47.5, h: -0.35, name: 'ช่างเสื้อแพรพลอย', sheet: 'stylist', say: 'หมวกแฟชั่นครบ 20 ใบ ลองสวมฟรีได้ทุกใบเลยค่ะ' },
  { x: -117.4, z: -44.3, h: 0.5, name: 'ป้าขายผัก', sheet: 'folk', who: 'lady', say: 'เห็นวงแดงบนพื้นเมื่อไร กดพุ่งหลบออกมาก่อนนะลูก' },
  { x: -114.8, z: -42, h: 0, name: 'เจ้าหนูต้นน้ำ', sheet: 'folk', who: 'kid', route: ring(-110, -42, 4.9, 0), say: 'ราชาสไลม์ตัวเบ้อเริ่มอยู่ทุ่งตะวันตก หนูเห็นมากับตา' },
  { x: -113.6, z: -38.4, h: 0, name: 'น้องใบบัว', sheet: 'folk', who: 'girl', route: ring(-110, -42, 4.9, 1.1), say: 'เจ้าขนฟูวิ่งเร็วกว่าพี่ชายอีก' },
  { x: -104, z: -46, h: 0, name: 'เจ้าขนฟู', sheet: 'folk', who: 'dog', route: [[-104, -46], [-103.6, -39.6], [-106.4, -36.2], [-103.4, -41.8]], say: 'โฮ่ง' },
  { x: -104.8, z: -12.3, h: -0.6, name: 'ลุงชื่น', sheet: 'folk', who: 'farmer', say: 'ขี่สัตว์ได้ทุกอาชีพนะ ขอแค่มันไว้ใจเรา' },
  { x: -108.4, z: -12.6, h: 0, name: 'ยามเดินตรวจ', sheet: 'folk', who: 'guard', route: [[-108.5, -12.4], [-108.5, -21], [-111.4, -21], [-111.4, -12.4]], say: 'หมูป่าถูขาหน้าเมื่อไร มันจะพุ่งชน หลบให้มันชนหินมันจะมึน' },
  { x: -88.2, z: 26.6, h: -0.6, name: 'ลุงชาวไร่', sheet: 'folk', who: 'farmer', act: 'work', say: 'หมูป่าลงมากินไร่อีกแล้ว ช่วยไล่ไปที' },
  { x: -91.6, z: 25.4, h: 1, name: 'แม่ไก่', sheet: 'folk', who: 'hen', route: [[-91.6, 25.4], [-92.6, 27.2], [-90.8, 28]], say: 'กุ๊ก กุ๊ก' },
  { x: -87.4, z: 28.9, h: 2, name: 'ไก่น้อย', sheet: 'folk', who: 'hen', route: [[-87.4, 28.9], [-89.2, 29.4], [-88.4, 27.9]], say: 'จิ๊บ' },
  { x: -97.0, z: -42.9, h: -0.5, name: 'ผู้ดูแลคลัง', sheet: 'keeper', say: 'ฝากของไว้กับเราได้ทุกแมพ ของในคลังไม่หายและไม่ถูกขายพลาดแน่นอน' },
  { x: -121.5, z: -43.9, h: 0.3, name: 'เสมียนตลาดกลาง', sheet: 'folk', who: 'lady', say: 'ฝากของขายไว้ที่ตลาดกลางได้เลยค่ะ ออกจากเกมไปนอนแล้วของก็ยังขายอยู่' },
  { x: -122.2, z: -38.3, h: 0.5, name: 'นายทะเบียนกิลด์', sheet: 'folk', who: 'guard', say: 'อยากตั้งกิลด์ต้องเลเวล 15 ขึ้นไป และนำผลึกพันธสัญญามา 3 ชิ้น มินิบอสกับบอสมักมีติดตัว ตราของกิลด์จะขึ้นบนผืนธงด้านหลังข้านี่แหละ' },
  { x: -117.6, z: -41.7, h: 0, name: 'เจ๊ทองใบ', sheet: 'folk', who: 'lady', say: 'อยากเปิดร้านของตัวเองไหมจ๊ะ ทุกอาชีพเรียนกับเจ๊ได้ ลองกดป้ายดูของที่แผงก่อนก็ได้' },
  { x: -114.1, z: -45.4, h: 0.3, name: 'น้องแก้วใส', sheet: 'gemmy', say: 'คริสตัลผุดขึ้นตามที่ต่าง ๆ ทั้งวัน อยู่ที่ละชั่วโมงก็หายไปนะ เก็บมาแลกของกับหนูได้ทุกวันเลย' },
  { x: -7.6, z: 7.6, h: 0.9, name: 'หมอยาสมุนไพร', sheet: 'folk', who: 'lady', say: 'ปูที่ชายหาดใต้หดกระดองเมื่อไร ตีไปก็แทบไม่เข้า รอให้มันโผล่ก่อน' },
];

/** who lives there. x, z are local metres; who = which figure of the folk sheet; route = where they walk */
export const CAMPERS = {
  forest: [{ x: -13.6, z: 40.4, h: 0.6, name: 'พรานเฒ่า', sheet: 'folk', who: 'elder', say: 'เห็ดเดินได้จะพ่นสปอร์พิษ เห็นวงแดงให้รีบเดินออก อย่ายืนแช่' }, { x: -7.2, z: 43.4, h: -0.6, name: 'คนเก็บเห็ด', sheet: 'folk', who: 'lady', say: 'แมงมุมชอบอยู่บนชั้นผาทางเหนือ ใยของมันทำให้เดินช้าลง' }, { x: -8, z: 36.4, h: 0, name: 'ทหารลาดตระเวน', sheet: 'folk', who: 'guard', route: [[-14, 35.6], [-4.4, 35.4], [-2.6, 40]], say: 'ผู้เฒ่าแห่งพงไพรอยู่บนลานเหนือน้ำตก เลเวลสัก 18 ค่อยขึ้นไป' }, { x: -11, z: 45.6, h: 0.4, name: 'เจ้าด่าง', sheet: 'folk', who: 'dog', route: [[-13, 45.4], [-6, 46], [-4.6, 42.4]], say: 'โฮ่ง!' }],
  desert: [{ x: -32.4, z: 43.6, h: 0.3, name: 'พ่อค้าคาราวาน', sheet: 'folk', who: 'smith', say: 'แมงป่องชูหางเมื่อไร พุ่งหลบไปด้านข้างได้เลย' }, { x: -26.6, z: 41.8, h: -0.5, name: 'หญิงโอเอซิส', sheet: 'folk', who: 'lady', say: 'ในวิหารมีมัมมี่เฝ้าหีบสมบัติอยู่ ผ้าพันของมันเหวี่ยงได้ไกลมาก' }, { x: -34.8, z: 37.4, h: 0.9, name: 'นักโบราณคดี', sheet: 'folk', who: 'elder', say: 'หลุมทรายทางตะวันออกคือรังของราชันหนอน พื้นสั่นเมื่อไรให้วิ่ง' }, { x: -25, z: 45, h: 0, name: 'ไก่ทะเลทราย', sheet: 'folk', who: 'hen', route: [[-27, 46], [-23.6, 44], [-24, 47]], say: 'กุ๊ก กุ๊ก' }],
  snow: [{ x: -2.6, z: 43.4, h: 0.9, name: 'ผู้ใหญ่บ้าน', sheet: 'folk', who: 'elder', say: 'เส้นทางไต่ขึ้นสี่ชั้น หมาป่าอยู่ล่างสุด แมมมอธอยู่บนยอด' }, { x: 6, z: 47.4, h: -0.4, name: 'ช่างไม้', sheet: 'folk', who: 'farmer', act: 'work', say: 'เวลาหมาป่าหอน มันกำลังเรียกพวก จัดการตัวที่หอนก่อน' }, { x: 1, z: 46.4, h: 0, name: 'หนูน้ำแข็ง', sheet: 'folk', who: 'girl', route: [[-1, 47.4], [4, 46.6], [5.4, 42], [0, 40.6]], say: 'บนทะเลสาบน้ำแข็งเดินได้นะ หนูลองมาแล้ว!' }, { x: 4.6, z: 38.4, h: 0, name: 'ยามหมู่บ้าน', sheet: 'folk', who: 'guard', route: [[-3, 37.6], [6, 37.8]], say: 'เยติขว้างก้อนหิมะไกลมาก เข้าไปใกล้ ๆ จะปลอดภัยกว่า' }],
  volcano: [{ x: 23.4, z: 45.4, h: 0.5, name: 'ช่างตีเหล็ก', sheet: 'folk', who: 'smith', act: 'work', say: 'ไฟของที่นี่ตีเหล็กได้ดีที่สุดในแผ่นดิน แต่อย่าตกลาวาล่ะ' }, { x: 28.6, z: 38.2, h: -0.3, name: 'นักสำรวจ', sheet: 'folk', who: 'lady', say: 'เต่าภูเขาไฟหดหัวเมื่อไร ตีไปก็ไม่เข้า รอให้มันโผล่ก่อน' }, { x: 22.6, z: 36.4, h: 0, name: 'ทหารหน้าด่าน', sheet: 'folk', who: 'guard', route: [[19.6, 38], [24, 34.6], [29.4, 35.4]], say: 'มังกรบินขึ้นเมื่อไร ดูวงแดงบนพื้นให้ดี มันจะทิ้งตัวลงตรงนั้น' }],
  graveyard: [{ x: 3, z: 45.2, h: 0.6, name: 'คนเฝ้าสุสาน', sheet: 'folk', who: 'elder', say: 'โครงกระดูกล้มแล้วลุกได้อีกครั้งหนึ่ง อย่าเพิ่งหันหลังให้มัน' }, { x: 9, z: 40, h: -0.4, name: 'แม่ชีจันทร์', sheet: 'priest', say: 'วิญญาณจะหายตัวไปโผล่ด้านหลัง ฟังเสียงกรีดร้องให้ดี' }, { x: 1.6, z: 37.4, h: 0, name: 'อัศวินผู้รอดชีวิต', sheet: 'folk', who: 'guard', say: 'ราชาลิชเรียกกองทัพได้ไม่จบสิ้น ถ้าเลเวลไม่ถึง 50 อย่าเพิ่งเข้าไป' }],
};
for (const p of FAR) CAMPERS[p.id] = p.folk;
/** the storehouse has somebody in every camp: where he stands */
export const KEEPER = { forest: [-61.8, 33.7], desert: [-71.9, 33.5], snow: [-50.6, 35.1], volcano: [-31, 35], graveyard: [-44.7, 35.1], bamboo: [-93.1, 30.5], webs: [-60.6, 33.9], ossuary: [-47.9, 34.1], crimson: [-79.8, 39.5], pantheon: [-47.2, 34], ...Object.fromEntries(FAR.filter(p => REALMS[p.id].keeper).map(p => [p.id, REALMS[p.id].keeper])) };

/** the rhythm of the wild, in seconds and metres: how long after its own fall each one of a camp is back (whatever happens to the others of it), a boss, the golem; from how near and up to how far they are there;
 *  crowd: nobody comes back closer than this to a traveller, if there is a place further off; more: so many are added to every small camp of a far land; high, full: where nobody is below this level, so many more in every camp (6 is the most one alone can stand among: with 7 those with little blood fall, and nobody fells more, S/r86); less: lands where five is already the most, for the foes there cost more bottles than anywhere else */
export const WILD = { camp: 9, boss: 90, golem: 130, first: 60, kills: 55, kills0: 12, see: 52, lose: 64, seeGreat: 56, loseGreat: 78, crowd: 3.5, wake: 20, more: 1, small: 3, high: 25, full: 2, less: { webs: 1 } };
/** those who are to be ridden (rare) stay as few as they are */
const crowded = (L, id) => { const full = Math.min(...L.filter(c => !KINDS[c[0]].rare).map(c => c[4] || KINDS[c[0]].lv)) >= WILD.high ? WILD.less[id] ?? WILD.full : 0; return L.map(([kind, x, z, n, lv]) => [kind, x, z, KINDS[kind].rare ? n : n + (n <= WILD.small ? WILD.more : 0) + full, ...(lv ? [lv] : [])]); };
/** a place for somebody who comes back to his camp: the first of a few which is not under a traveller's feet, else the one furthest from them. spot(): a place in the camp; near(x, z): metres to the nearest traveller */
export const quietSpot = (spot, near) => { let b = null, bd = -1; for (let i = 0; i < 6; i++) { const q = spot(), d = near(...q); if (d >= WILD.crowd) return q; if (d > bd) { bd = d; b = q; } } return b; };
/** the foes of a land: camps [[kind, x, z, how many, level?]], the lairs of the great ones, the places of the golem */
export const wildOf = id => { const R = REALMS[id]; return { camps: R ? R.more ||= crowded(R.mobs, id) : CAMPS, lairs: [...(!R ? [KING] : R.boss ? [R.boss] : []), ...spotsOf(id), ...(R ? [] : [MONOLITH])] /* the server knows them by their number: new ones at the end */, ...(R ? {} : { golemAt: GOLEM }) }; };
export const isLand = id => id === 'home' || Object.hasOwn(REALMS, id);
export const warpsOf = id => REALMS[id]?.warps || WARPS;
/** the whirlpools that lead into another land (gates.js): [{ land, name, x, z, to, down }] */
const HOME_GATES = [{ land: 'reef', name: 'ดำลงใต้ทะเล ชั้น 1', x: 15, z: 50.6, to: [15, 46.8] }], deep = id => id === 'home' ? 0 : REALMS[id].floor || 0;
export const gatesOf = id => (id === 'home' ? HOME_GATES : REALMS[id]?.gates || []).map(g => ({ ...g, down: deep(g.land) > deep(id) }));
/** where one arrives who comes from another land */
export const arrive = id => id === 'home' ? SPAWN : REALMS[id].warps[0].to;
/** the chest of a land */
export const chestOf = id => id === 'home' ? [-22.8, -3.4] : REALMS[id].chest;
/** where one can cook: [[x, z, how far from there one may stand]]. The corner by the vegetable stall, the fire in the middle of every camp, and fires elsewhere that burn low enough for a pan (far_crimson.js) */
export const HEARTH = [-123.4, -46.35], hearthOf = id => id === 'home' ? [...HEARTH, 5] : Object.hasOwn(REALMS, id) ? [REALMS[id].camp.x, REALMS[id].camp.z, 6.5] : null, hearths = id => [hearthOf(id), ...(id === 'crimson' ? [[-96.1, -27.8, 3], [-89.9, -27.8, 3], [-3.1, -30.8, 3], [3.1, -30.8, 3]] : [])].filter(Boolean);
const lists = new Map();
/** everybody who lives in a land: [{ name, x, z, route? }] in the metres of the world */
export const folkOf = id => { let L = lists.get(id); if (!L) lists.set(id, L = id === 'home' ? FOLK : !Object.hasOwn(REALMS, id) ? [] : [...(KEEPER[id] ? [{ name: 'ผู้ดูแลคลัง', x: KEEPER[id][0], z: KEEPER[id][1] }] : []), ...CAMPERS[id].map(f => ({ ...f, x: f.x + S, route: f.route?.map(([x, z]) => [x + S, z]) }))]); return L; };
/** from a point to the line between two others */
const off = (x, z, [a, b], [c, e]) => { const u = c - a, v = e - b, k = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * k - x, b + v * k - z); };
/** how far (x, z) is from the townsman of that name (whoever walks about may be anywhere on his way), or from the nearest one whose name fits; 1e9 = he does not live here */
export const farFrom = (id, name, x, z) => { let d = 1e9; for (const f of folkOf(id)) if (typeof name === 'string' ? f.name === name : name.test(f.name)) { d = Math.min(d, Math.hypot(f.x - x, f.z - z)); const R = f.route; if (R) for (let i = 0; i < R.length; i++) d = Math.min(d, off(x, z, i ? R[i - 1] : R.at(-1), R[i])); } return d; };
