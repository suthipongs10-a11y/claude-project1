// The lands beyond the island (those from level 53 on stand in files of their own, see FAR below): their shape, light, colours, paths, who lives there and how strong they are.
// Written in local metres (x = east, z = south, 0,0 = the middle of the land); `S` moves them onto the shared height grid.
import { curve, noise, fbm, smooth } from './util.js';
import bamboo from './far_bamboo.js';
import webs from './far_webs.js';
import ossuary from './far_ossuary.js';
import crimson from './far_crimson.js';
import pantheon from './far_pantheon.js';
import sanctum from './far_sanctum.js';
import orcfort from './far_orcfort.js';
import demonrealm from './far_demonrealm.js';
import reef from './far_reef.js';
import wreck from './far_wreck.js';
import sunken from './far_sunken.js';
import trench from './far_trench.js';
import abyss from './far_abyss.js';
import meadow from './mid_meadow.js';
import savanna from './mid_savanna.js';
import steppe from './mid_steppe.js';
import hotspring from './mid_hotspring.js';
import cinder from './mid_cinder.js';
import lantern from './mid_lantern.js';
import jade from './mid_jade.js';
import remains from './mid_remains.js';
import bonedune from './mid_bonedune.js';

// The lands from level 53 on. Each is a pack in a file of its own: its shape, its light, what grows and stands there, who lives there,
// what falls from them, and how they fight. realms.js, themes.js, wilds.js, scenery.js, beasts.js, bestiary.js and tales.js take
// their part out of it. A pack imports nothing (the floors under the sea only undersea.js and
// undersea_foes.js, those between two lands only middle_foes.js, the temple of the scales only sanctum_foes.js, the lands of the hordes only horde_foes.js, which import nothing either): what it needs is handed to its functions, so a server can read the tables as well.
//
//   id (2 to 12 small letters), name, lv [from, to], css, note, stone (the foot of its crystals), dust (colour of the dust)
//   who: { kind: [level, name, drops (see bestiary.js), boss] }      kinds(k): { kind: the rest of its line in beasts.js }
//   realm(k): coast, regions, ramps, paths, camp, warps, zones ... as in realms.js      theme: as in themes.js
//   grow(k): model, big, small as in wilds.js      ladders, folk, scene(k): as in scenery.js      tale(k): an errand as in tales.js
//   the lands between two others are packs, too: MID, below
//   floor: its number, when it is one floor of the dungeon under the sea. realm(k) may leave out the boss, and may have
//   gates: [{ land, name, at, to }] = ways on foot into another land (gates.js), to = where one stands who comes back through it
// The lands between the lands (mid_*.js) are packs like the others, without a boss: MID says behind which land each of them comes
export const MID = { meadow: 'home', savanna: 'forest', steppe: 'desert', hotspring: 'snow', cinder: 'volcano', lantern: 'graveyard', jade: 'bamboo', remains: 'webs', bonedune: 'ossuary' };
export const FAR = [bamboo, webs, ossuary, crimson, pantheon, reef, wreck, sunken, trench, abyss, meadow, savanna, steppe, hotspring, cinder, lantern, jade, remains, bonedune, sanctum, orcfort, demonrealm];
export const farOf = id => FAR.find(p => p.id === id);

export const S = -51;
const pts = s => s.trim().split(/\s+/).map(p => { const [x, z, ...r] = p.split(',').map(Number); return [x + S, z, ...r]; });
const road = (w, s) => ({ w, p: curve(pts(s)) });
const box = [S - 74, -60, S + 74, 60];
const near = (x, z, a, b, r) => Math.hypot(x - S - a, z - b) < r;

export const REALMS = {
  forest: {
    id: 'forest', name: 'ป่าเห็ดพันปี', lv: [11, 18], css: '#b6e07a', note: 'ป่าทึบสามชั้น ต้นไม้ยักษ์เฝ้าลานน้ำตก', bounds: box, base: 1.25, roll: 0.6,
    coast: pts('-64,-44 -30,-54 10,-54 44,-52 62,-36 67,-4 61,28 44,46 8,53 -30,51 -57,42 -68,14 -66,-18'),
    regions: [
      { k: 'shelf', h: 4.9, poly: pts('-84,-66 -18,-66 -14,-40 -10,-26 -16,-12 -28,-4 -42,2 -56,0 -84,4') },
      { k: 'step', h: 5.0, poly: pts('30,-24 40,-34 60,-40 76,-24 68,-6 50,-2 36,-8') },
      { k: 'grove', h: 9.2, poly: pts('-20,-66 62,-66 57,-46 46,-34 31,-27 16,-23 0,-23 -10,-28 -16,-42') },
      { k: 'hill', h: 4.1, poly: pts('-48,30 -38,26 -29,31 -32,40 -43,42') }],
    ramps: [{ r: 'shelf', x: -34, z: -1.5, dx: 0, dz: 1, half: 2.1, w: 3.6 }, { r: 'step', x: 50, z: -2.6, dx: 0, dz: 1, half: 2.2, w: 3.8 }, { r: 'grove', x: 45.5, z: -34.5, dx: 0.6, dz: 0.8, half: 2.2, w: 4.6 }],
    streams: [{ on: 'grove', level: 8.55, hw: 1.8, line: curve(pts('6,-48 3,-40 8,-32 8,-20'), 6), pool: [6 + S, -48, 4.3], width: 4.0 }],
    cuts: [{ hw: 2.7, line: curve(pts('8,-20 10,-10 17,0 14,11 22,22 30,32 40,46 50,62'), 6), pools: [[8 + S, -18.6, 5.2]], fords: [[14.6 + S, 7.4, 3.4], [23.4 + S, 23.6, 2.6]] }],
    paths: [road(1.3, '-10,43 -11,32 -20,21 -31,11 -34,0 -33,-14 -30,-26 -37,-40'), road(1.2, '-20,21 -6,13 6,8 14.6,7.4 26,7 39,8 49,4 50,-4 51,-14 50,-26 45,-35 38,-42 28,-43'), road(1.0, '-11,32 4,32 16,28 23.4,23.6 34,18 39,8'), road(1.0, '-33,-14 -46,-18 -57,-22')],
    clearings: pts('28,-43,7 -37,-40,3.4 -10,41,4'),
    camp: { x: -10 + S, z: 41, r: 9.5 },
    warps: [{ id: 'in', name: 'ค่ายชายป่า', at: [-14, 38], to: [-11.6, 38.6] }, { id: 'deep', name: 'ทางขึ้นลานน้ำตก', at: [43, 1.4], to: [45, 3.0] }],
    zones: [{ id: 'camp', name: 'ค่ายชายป่า', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, -10, 41, 9.5) }, { id: 'lair', name: 'ลานต้นไม้โบราณ', note: 'ผู้เฒ่าแห่งพงไพร เลเวล 18', css: '#ff9a7a', at: (x, z) => near(x, z, 28, -43, 12) }, { id: 'wood', name: 'ป่าเห็ดพันปี', note: 'เห็ดเดินได้ แมงมุม และตอไม้ผีสิง เลเวล 11 ถึง 15', css: '#b6e07a', at: () => true }],
    labels: [['ค่ายชายป่า', -10, 47], ['ทุ่งเห็ด', -30, 22], ['รังแมงมุม', -44, -30], ['ดงตอผี', 42, 14], ['ลานต้นไม้โบราณ', 28, -50], ['น้ำตกพงไพร', 3, -15]],
    mobs: [['shroom', -26, 27, 3], ['shroom', -46, 18, 3], ['shroom', 1, 24, 3], ['shroom', -2, 6, 3], ['spider', -28, -16, 3], ['spider', -43, -30, 4], ['spider', -57, -12, 3], ['spider', -28, -45, 3], ['stump', 29, 13, 3], ['stump', 46, 14, 3], ['stump', 55, -16, 3], ['stump', 28, 37, 2], ['steed', 21, -17, 2], ['steed', 55, 26, 1]],
    boss: { kind: 'treant', x: 28, z: -43 }, chest: [12, -51], gems: pts('-38,34,0 -56,-24 -22,-52 -8,-32 -6,-16 38,-22 62,-14 34,26 8,44 -58,34 14,-51 50,-48'),
  },

  desert: {
    id: 'desert', name: 'ทะเลทรายสุริยัน', lv: [19, 26], css: '#ffd27a', note: 'วิหารจมทรายและหนอนยักษ์ใต้เนิน', bounds: box, base: 1.5, roll: 0.7,
    dunes: (x, z) => { const a = noise(x * 0.035 + 7, z * 0.075), b = noise(x * 0.09 + 3, z * 0.16); return Math.max(0, 1 - Math.abs(a) * 3.2) * 1.5 + b * 0.35; },
    out: () => 1.5,
    regions: [
      { k: 'rimn', h: 10, poly: pts('-120,-90 120,-90 120,-46 62,-49 50,-54 30,-54 14,-50 0,-45 -20,-43 -44,-47 -64,-41 -120,-36') },
      { k: 'rime', h: 8.4, poly: pts('45,-47 80,-54 130,-50 130,60 78,52 64,38 58,20 58,2 49,-10 46,-26') },
      { k: 'rimw', h: 8.8, poly: pts('-130,-50 -66,-50 -70,-20 -64,0 -69,22 -62,44 -70,64 -130,64') },
      { k: 'mesal', h: 4.7, poly: pts('-36,-22 -20,-22 -13,-11 -19,-2 -38,-3') },
      { k: 'mesa', h: 8.0, poly: pts('-61,-25 -46,-34 -31,-30 -28,-17 -35,-7 -52,-7 -62,-15') },
      { k: 'temple', h: 4.0, poly: pts('2,-29 36,-30 40,-15 36,0 6,0 1,-14'), flat: 1, pave: 1 },
      { k: 'lip', h: 3.9, down: 1, flat: 0.5, poly: pts('49,-13 74,-13 79,-4 76,8 64,12 55,9 52,0') }, /* low in front of the pit, so the fight is seen from the south */
      { k: 'bowl', h: 1.7, down: 1, flat: 0.5, poly: pts('53,-27 61,-33 71,-30 77,-19 72,-8 61,-5 52,-11') },
      { k: 'gap', h: 1.7, down: 1, flat: 0.5, poly: pts('41,-21 56,-22 56,-13 41,-11') }],
    ramps: [{ r: 'mesal', x: -25, z: -2.4, dx: 0, dz: 1, half: 2.1, w: 3.6 }, { r: 'mesa', x: -31.5, z: -13, dx: 1, dz: 0, half: 2.0, w: 3.8 }, { r: 'temple', x: 20, z: 0, dx: 0, dz: 1, half: 3.6, w: 3.4 }],
    cuts: [{ hw: 0, line: pts('-15,24 -9,29'), pools: [[-15 + S, 24, 7.4], [-7 + S, 29, 5.2]] }],
    paths: [road(1.2, '-30,42 -24,38 -8,38 6,32 16,20 20,8 20,-2 20,-10'), road(1.1, '20,8 32,6 42,2 45,-10 50,-17 61,-18'), road(1.1, '6,32 -1,16 -12,8 -24,4 -25,-6 -28,-12 -36,-14 -46,-18'), road(1.0, '-24,38 -40,26 -50,10')],
    clearings: pts('62,-19,8 -30,40,4 -46,-19,3'),
    camp: { x: -30 + S, z: 39, r: 9.5 },
    warps: [{ id: 'in', name: 'โอเอซิสพักแรม', at: [-26, 35], to: [-24.4, 37] }, { id: 'deep', name: 'บันไดวิหาร', at: [14, 5.2], to: [16, 6.4] }],
    zones: [{ id: 'camp', name: 'โอเอซิสพักแรม', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, -30, 39, 9.5) }, { id: 'lair', name: 'หลุมทรายดูด', note: 'ราชันหนอนทราย เลเวล 26', css: '#ff9a7a', at: (x, z) => near(x, z, 62, -18, 14) }, { id: 'ruin', name: 'วิหารจมทราย', note: 'มัมมี่เลเวล 21 เดินอยู่ในซากเสา', css: '#f2dfae', at: (x, z) => x - S > 1 && x - S < 41 && z > -31 && z < 1 }, { id: 'dune', name: 'ทะเลทรายสุริยัน', note: 'แมงป่อง มัมมี่ และกระบองเพชร เลเวล 19 ถึง 23', css: '#ffd27a', at: () => true }],
    labels: [['โอเอซิสพักแรม', -30, 47], ['เนินแมงป่อง', 34, 24], ['วิหารจมทราย', 20, -16], ['ผาตะบองเพชร', -45, -22], ['หลุมทรายดูด', 60, -20]],
    mobs: [['scorpion', 6, 24, 3], ['scorpion', 34, 22, 3], ['scorpion', 22, 40, 3], ['scorpion', -46, 24, 3], ['mummy', 11, -10, 3], ['mummy', 30, -10, 3], ['mummy', 20, -22, 3], ['cactus', -22, -12, 3], ['cactus', -47, -19, 3], ['cactus', -52, 4, 3], ['cactus', -6, -22, 3], ['cactus', 46, 6, 2], ['elephant', -28, 11, 2], ['elephant', 7, 8, 1]],
    boss: { kind: 'worm', x: 62, z: -19 }, chest: [33, -25], gems: pts('-14,36,0 -56,-18 -36,-27 -12,-15 6,-26 36,-4 55,-13 52,30 0,46 -58,40 -30,-39 28,-46'),
  },

  snow: {
    id: 'snow', name: 'ยอดเขาหิมะนิรันดร์', lv: [27, 34], css: '#cfe9ff', note: 'ไต่ขึ้นสี่ชั้นไปหาแมมมอธบนยอดเขา', bounds: box, base: 1.35, roll: 0.6,
    coast: pts('-58,-40 -36,-54 -4,-56 30,-55 56,-46 67,-22 62,6 67,30 46,48 16,54 -16,50 -46,53 -65,30 -60,4 -67,-18'),
    regions: [
      { k: 'step1', h: 4.9, poly: pts('-86,-66 86,-66 86,-6 52,2 30,8 8,4 -14,10 -36,6 -52,12 -86,8') },
      { k: 'step2', h: 9.0, poly: pts('-86,-66 86,-66 86,-31 48,-23 26,-21 6,-27 -14,-21 -34,-25 -86,-19') },
      { k: 'summit', h: 13.6, poly: pts('-32,-68 46,-68 43,-45 29,-37 8,-36 -13,-39 -28,-47') }],
    ramps: [{ r: 'step1', x: 0, z: 6.4, dx: 0, dz: 1, half: 2.4, w: 3.8 }, { r: 'step1', x: -45, z: 9, dx: 0.2, dz: 1, half: 2.0, w: 3.8 }, { r: 'step2', x: 38, z: -21.6, dx: 0, dz: 1, half: 2.2, w: 4.4 }, { r: 'step2', x: -24, z: -23, dx: 0, dz: 1, half: 2.2, w: 4.4 }, { r: 'summit', x: 18, z: -36.4, dx: 0, dz: 1, half: 2.4, w: 4.8 }],
    ice: [[24 + S, -7, 8.5, 4.7], [-27 + S, 32, 9, 1.05]],
    paths: [road(1.3, '2,45 2,34 0,22 0,8 -2,-4 -12,-10 -22,-14 -24,-23 -22,-31'), road(1.2, '-2,-4 10,-5 28,-13 37,-16 38,-23 36,-31 26,-32 18,-33 18,-38 12,-46'), road(1.0, '0,22 -16,20 -34,20 -45,14 -45,8 -44,-2 -38,-10 -22,-14'), road(1.0, '2,34 20,30 38,24 50,16'), road(1.0, '38,-23 50,-30 56,-36')],
    clearings: pts('8,-49,8 2,44,4 -44,-34,3'),
    camp: { x: 2 + S, z: 44, r: 9.5 },
    warps: [{ id: 'in', name: 'หมู่บ้านตีนเขา', at: [-1.8, 41], to: [0.4, 41.6] }, { id: 'deep', name: 'ทางขึ้นยอดเขา', at: [23.4, -31.4], to: [21.6, -30.4] }],
    zones: [{ id: 'camp', name: 'หมู่บ้านตีนเขา', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 2, 44, 9.5) }, { id: 'lair', name: 'ยอดเขาแมมมอธ', note: 'แมมมอธศึก เลเวล 34', css: '#ff9a7a', at: (x, z) => near(x, z, 8, -50, 15) }, { id: 'snow', name: 'ยอดเขาหิมะนิรันดร์', note: 'หมาป่า ภูตเหมันต์ และเยติ เลเวล 27 ถึง 31', css: '#cfe9ff', at: () => true }],
    labels: [['หมู่บ้านตีนเขา', 2, 50], ['ลานหมาป่า', 34, 28], ['ทะเลสาบน้ำแข็ง', 24, -5], ['ถิ่นเยติ', -46, -36], ['ยอดเขาแมมมอธ', 8, -52]],
    mobs: [['wolf', 14, 25, 3], ['wolf', 40, 29, 4], ['wolf', -30, 30, 3], ['wolf', -52, 24, 3], ['frost', 24, -7, 3], ['frost', -14, -3, 3], ['frost', -46, -4, 3], ['frost', 55, -12, 3], ['yeti', -44, -35, 3], ['yeti', -26, -34, 2], ['yeti', 55, -38, 3]],
    boss: { kind: 'mammoth', x: 8, z: -50 }, chest: [-14, -50], gems: pts('-27,32,0.3 -54,34 -58,-10 -50,-40 -34,-50 0,-24 34,-6 60,-4 54,34 28,42 36,-48 58,-26'),
  },

  volcano: {
    id: 'volcano', name: 'หุบเขาไฟอเวจี', lv: [35, 42], css: '#ff9c5a', note: 'ลาวารอบทิศ มังกรไฟเฝ้าบัลลังก์หิน', bounds: box, base: 1.6, roll: 0.75, lava: true,
    coast: pts('-62,-34 -44,-52 -14,-57 20,-56 52,-53 67,-30 64,2 54,30 30,50 -4,54 -36,48 -60,28 -67,-4'),
    regions: [
      { k: 'ledge', h: 5.4, poly: pts('-90,-44 -44,-40 -33,-27 -35,-10 -47,-1 -90,2') },
      { k: 'throne', h: 6.6, poly: pts('22,-68 86,-68 86,-20 57,-15 40,-17 28,-25 22,-42') },
      { k: 'cone', h: 14.5, poly: pts('-34,-70 19,-70 17,-48 8,-39 -8,-36 -23,-42 -30,-54') }],
    ramps: [{ r: 'ledge', x: -34, z: -17, dx: 1, dz: 0, half: 2.1, w: 3.8 }, { r: 'throne', x: 45, z: -16, dx: 0, dz: 1, half: 2.4, w: 4.0 }],
    streams: [{ on: 'cone', level: 13.8, hw: 1.9, line: curve(pts('-6,-51 -5,-44 -1,-40 0,-32'), 6), pool: [-6 + S, -52, 5.2], width: 4.4 }],
    cuts: [{ hw: 3.0, line: curve(pts('0,-35 -2,-22 -10,-9 -3,6 4,19 -5,33 -13,47 -16,64'), 6), pools: [[0 + S, -32.4, 5.0]], fords: [[-10 + S, -5.4, 4.6, 0.75], [-0.4 + S, 26, 4.6, 0.75]] }, { hw: 0, line: pts('38,30 40,30'), pools: [[39 + S, 31, 4.6]] }, { hw: 0, line: pts('-44,12 -43,12'), pools: [[-44 + S, 12, 3.8]] }],
    paths: [road(1.3, '26,42 24,32 16,27 1.4,26 -12,26 -24,20 -28,8 -22,-2 -8.6,-5 6,-6 20,-8 34,-6 44,-9 45,-17 46,-28 50,-38'), road(1.1, '24,32 34,20 42,8 44,-9'), road(1.0, '-22,-2 -29,-14 -36,-17 -46,-18 -54,-26'), road(1.0, '-24,20 -40,24 -50,20')],
    clearings: pts('50,-41,8.5 26,42,4 -52,-20,3.4'),
    camp: { x: 26 + S, z: 41, r: 9 },
    warps: [{ id: 'in', name: 'ค่ายช่างตีเหล็ก', at: [21.6, 38.4], to: [23.6, 37.6] }, { id: 'deep', name: 'หน้าบัลลังก์มังกร', at: [36.6, -8.6], to: [38, -6.8] }],
    zones: [{ id: 'camp', name: 'ค่ายช่างตีเหล็ก', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 26, 41, 9) }, { id: 'lair', name: 'บัลลังก์มังกร', note: 'มังกรเพลิงนิรันดร์ เลเวล 42', css: '#ff9a7a', at: (x, z) => near(x, z, 50, -42, 15) }, { id: 'ash', name: 'หุบเขาไฟอเวจี', note: 'อย่าตกลาวา ซาลาแมนเดอร์ ภูตเพลิง และเต่าภูเขาไฟ เลเวล 35 ถึง 39', css: '#ff9c5a', at: () => true }],
    labels: [['ค่ายช่างตีเหล็ก', 26, 48], ['ทุ่งเถ้าถ่าน', 42, 12], ['ลานภูตเพลิง', -34, 24], ['ชั้นเต่าไฟ', -54, -22], ['ปล่องภูเขาไฟ', -6, -52], ['บัลลังก์มังกร', 50, -46]],
    mobs: [['salamander', 40, 14, 3], ['salamander', 20, 10, 3], ['salamander', 54, 0, 3], ['salamander', 6, 42, 2], ['imp', -26, 26, 3], ['imp', -44, 26, 3], ['imp', -26, 4, 3], ['imp', 16, -16, 3], ['turtle', -52, -21, 3], ['turtle', -60, -8, 2], ['turtle', 36, -28, 2], ['turtle', 62, -26, 2], ['dragon', -20, -22, 1], ['dragon', -55, 9, 1]],
    boss: { kind: 'drake', x: 50, z: -42 }, chest: [-24, -28], gems: pts('56,18 46,-1 12,-26 -18,-22 -58,-34 -58,16 -30,40 14,48 -16,16 30,-34 58,-42 -22,-50'),
  },

  graveyard: {
    id: 'graveyard', name: 'สุสานจันทร์ดับ', lv: [43, 52], css: '#d3b4ff', note: 'กลางคืนไม่สิ้นสุด ราชาลิชรออยู่ในวิหารร้าง', bounds: box, base: 1.15, roll: 0.5,
    coast: pts('-60,-46 -30,-55 0,-58 34,-55 60,-42 67,-10 59,16 65,38 40,50 10,50 -18,55 -48,48 -65,26 -62,-8'),
    regions: [
      { k: 'yard', h: 4.4, poly: pts('-90,-68 90,-68 90,-8 50,-2 26,2 0,-2 -26,4 -50,0 -90,4') },
      { k: 'abbey', h: 8.2, flat: 1, pave: 1, poly: pts('-24,-68 34,-68 35,-36 24,-25 -8,-25 -23,-33') }],
    ramps: [{ r: 'yard', x: 8, z: 0.4, dx: 0, dz: 1, half: 2.8, w: 3.6 }, { r: 'yard', x: -40, z: 2.4, dx: 0, dz: 1, half: 2.0, w: 3.6 }, { r: 'abbey', x: 6, z: -25, dx: 0, dz: 1, half: 3.4, w: 4.2 }],
    cuts: [{ hw: 2.3, line: curve(pts('-80,20 -56,21 -34,18 -14,23 6,21 26,17 46,23 80,20'), 6), pools: [[-26 + S, 20, 4.6], [38 + S, 20, 4.4]], fords: [[6 + S, 21, 3.4], [-42 + S, 19, 2.8]] }],
    paths: [road(1.4, '6,44 6,32 6,21 7,10 8,0 7,-12 6,-24 5,-34'), road(1.1, '7,-12 24,-12 40,-16 50,-28 51,-42'), road(1.1, '7,-12 -10,-13 -28,-12 -44,-16 -48,-32'), road(1.0, '6,32 -14,34 -32,34 -42,26 -42,18 -40,2 -44,-16'), road(1.0, '6,32 24,35 42,36')],
    clearings: pts('4,-45,8 6,43,4 7,-12,3'),
    camp: { x: 6 + S, z: 43, r: 9 },
    warps: [{ id: 'in', name: 'กระท่อมคนเฝ้าสุสาน', at: [2, 40.4], to: [4, 39.6] }, { id: 'deep', name: 'หน้าวิหารร้าง', at: [1.4, -17.6], to: [3.4, -16.4] }],
    zones: [{ id: 'camp', name: 'กระท่อมคนเฝ้าสุสาน', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 6, 43, 9) }, { id: 'lair', name: 'วิหารร้าง', note: 'ราชาลิช เลเวล 52', css: '#ff9a7a', at: (x, z) => near(x, z, 4, -45, 17) }, { id: 'grave', name: 'สุสานจันทร์ดับ', note: 'โครงกระดูก วิญญาณ ค้างคาว และนักเวทเงา เลเวล 43 ถึง 48', css: '#d3b4ff', at: () => true }],
    labels: [['กระท่อมคนเฝ้าสุสาน', 6, 50], ['บึงวิญญาณ', -30, 22], ['ลานหลุมศพ', -30, -10], ['ดงค้างคาว', 40, -12], ['ลานนักเวทเงา', -48, -36], ['วิหารร้าง', 4, -48]],
    mobs: [['skeleton', -22, 36, 3], ['skeleton', 34, 36, 3], ['skeleton', 18, 9, 3], ['skeleton', -20, 11, 3], ['ghost', -44, -10, 3], ['ghost', -22, -12, 3], ['ghost', 24, -14, 3], ['bat', 46, -16, 4], ['bat', 58, -4, 3], ['warlock', -48, -36, 3], ['warlock', 50, -42, 3], ['skeleton', -40, -28, 2], ['mare', 12, -20, 1], ['mare', -32, -2, 1]],
    boss: { kind: 'lich', x: 4, z: -46 }, chest: [28, -50], gems: pts('-20,24 -56,30 -58,-22 -32,-46 -12,-34 26,-30 44,-50 62,-20 52,34 22,46 -36,46 44,24'),
  },
};
/** the hand-written spots, moved onto the grid */
const place = D => {
  const on = q => [q[0] + S, q[1]]; for (const w of D.warps) { [w.x, w.z] = on(w.at); w.to = on(w.to); w.realm = D.id; } D.mobs = D.mobs.map(([k, x, z, ...r]) => [k, x + S, z, ...r]); if (D.boss) D.boss.x += S; /* a floor of a dungeon may have none */ for (const g of D.gates || []) { [g.x, g.z] = on(g.at); g.to = on(g.to); } if (D.keeper) D.keeper = on(D.keeper); D.chest = on(D.chest); D.labels = D.labels.map(([t, x, z]) => [t, x + S, z]);
};
for (const D of Object.values(REALMS)) place(D);
/** what a pack (realms.js) needs to write down its shape */
const kit = { pts, road, box, near, S, curve, noise, fbm, smooth, like: id => REALMS[id] };
for (const p of FAR) { const D = REALMS[p.id] = { ...p.realm(kit), id: p.id, name: p.name, lv: p.lv, css: p.css, note: p.note, dust: typeof p.dust === 'string' ? [1, 3, 5].map(i => parseInt(p.dust.slice(i, i + 2), 16) / 255) : p.dust, stone: p.stone, ...(p.floor ? { floor: p.floor } : {}) }; if (D.warps[0].x === undefined) place(D); /* some packs have done it themselves */ }
/** in the order in which one grows into them: those between stand between */
for (const id of Object.keys(REALMS)) { if (MID[id]) continue; if (id === 'forest') again('home'); const D = REALMS[id]; delete REALMS[id]; REALMS[id] = D; again(id); }
function again(was) { for (const id in MID) if (MID[id] === was) { const D = REALMS[id]; delete REALMS[id]; REALMS[id] = { ...D, mid: true }; } }
