// ใต้ทะเลชั้น 5 บัลลังก์สมุทร
import { SEA, foes } from './undersea_foes.js';

export default {
  id: 'abyss', name: 'ใต้ทะเลชั้น 5 บัลลังก์สมุทร', lv: [88, 99], css: '#ffd98a', note: 'ก้นสมุทรที่ทองคำยังส่องแสง บัลลังก์ของเลเวียธานเลเวล 99', floor: 5, dust: '#6c6a80', stone: '#a8a4c0',
  who: SEA.abyss, kinds: foes.abyss,
  realm: k => { const { pts, road, near, S } = k; return {
    bounds: k.box, base: 1.4, roll: 0.5, coast: pts('-74,-54 74,-54 74,54 -74,54'), regions: [], ramps: [], cuts: [], paths: [road(1.3, '0,42 0,20 0,0 0,-20 20,-36 40,-46')], clearings: [[S, 41, 5]],
    camp: { x: S, z: 41, r: 9 }, keeper: [5, 40],
    warps: [{ id: 'in', name: 'ค่ายฟองอากาศ', at: [-4.5, 38], to: [-2.6, 38.8] }, { id: 'deep', name: 'ทางลึก', at: [6, -14], to: [7.6, -12.6] }],
    gates: [{ land: 'trench', name: 'ขึ้นชั้น 4', at: [-7, 47], to: [-7, 43] }],
    zones: [{ id: 'camp', name: 'ค่ายฟองอากาศ', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 0, 41, 9) }, { id: 'all', name: 'ใต้ทะเลชั้น 5 บัลลังก์สมุทร', note: 'ก้นสมุทรที่ทองคำยังส่องแสง บัลลังก์ของเลเวียธานเลเวล 99', css: '#ffd98a', at: () => true }],
    labels: [['ค่ายฟองอากาศ', 0, 49]], mobs: [['nautilus', -28, 28, 3, 88], ['shark', 26, 28, 3, 89], ['tidelord', -46, 8, 3], ['tidelord', 44, 6, 3], ['tidelord', -14, 8, 3], ['seadrake', -48, -24, 3], ['seadrake', 48, -24, 3], ['tidelord', 20, -2, 3]], boss: { kind: 'leviathan', x: 0, z: -38 }, chest: [-58, -46], gems: [] }; },
  theme: { day: { uSunCol: [1.2, 1.9, 2.1], uSky: [0.20, 0.44, 0.58], uBounce: [0.10, 0.22, 0.26], uFog: [0.06, 0.26, 0.38] }, night: { uSunCol: [0.3, 0.6, 1.0], uSky: [0.08, 0.18, 0.30], uBounce: [0.04, 0.08, 0.12], uFog: [0.02, 0.09, 0.18] }, uZenith: [0.05, 0.30, 0.46], uFogK: 1.6, uSea: 1, grass: 0.2, uLiq: 2,
    motes: { v: [0.05, 0.5, 0.04], c: [1.2, 1.7, 1.9, 0.6], s: 0.04, n: 1.2, leaf: null, glow: [0.8, 1.6, 1.9], em: 0.2 }, birds: 0, root: -3 },
  grow: k => ({ model: { stone: () => k.stones(80, '#8f9a98', 0) }, big: [[['stone'], [], 0.1, 5, 0.3, [1, 1.6]]].map(q => [q[0], q[1], () => q[2], ...q.slice(3)]), small: [[['stone'], [], 0.3, [0.8, 2], 1400]] }),
  ladders: [], folk: [], scene: k => { void k; },
};
