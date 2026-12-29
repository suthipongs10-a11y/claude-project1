// ใต้ทะเลชั้น 4 เหวไร้แสง
import { SEA, foes } from './undersea_foes.js';

export default {
  id: 'trench', name: 'ใต้ทะเลชั้น 4 เหวไร้แสง', lv: [76, 87], css: '#b0a0ff', note: 'รอยแยกที่แสงลงไม่ถึง คราเคนซ่อนตัวอยู่ในความมืด', floor: 4, dust: '#5c6478', stone: '#8c98b0',
  who: SEA.trench, kinds: foes.trench,
  realm: k => { const { pts, road, near, S } = k; return {
    bounds: k.box, base: 1.4, roll: 0.5, coast: pts('-74,-54 74,-54 74,54 -74,54'), regions: [], ramps: [], cuts: [], paths: [road(1.3, '0,42 0,20 0,0 0,-20 20,-36 40,-46')], clearings: [[S, 41, 5]],
    camp: { x: S, z: 41, r: 9 }, keeper: [5, 40],
    warps: [{ id: 'in', name: 'ค่ายฟองอากาศ', at: [-4.5, 38], to: [-2.6, 38.8] }, { id: 'deep', name: 'ทางลึก', at: [6, -14], to: [7.6, -12.6] }],
    gates: [{ land: 'sunken', name: 'ขึ้นชั้น 3', at: [-7, 47], to: [-7, 43] }, { land: 'abyss', name: 'ลงชั้น 5', at: [40, -48], to: [40, -44] }],
    zones: [{ id: 'camp', name: 'ค่ายฟองอากาศ', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 0, 41, 9) }, { id: 'all', name: 'ใต้ทะเลชั้น 4 เหวไร้แสง', note: 'รอยแยกที่แสงลงไม่ถึง คราเคนซ่อนตัวอยู่ในความมืด', css: '#b0a0ff', at: () => true }],
    labels: [['ค่ายฟองอากาศ', 0, 49]], mobs: [['triton', -26, 28, 3, 76], ['angler', 24, 28, 4], ['angler', -46, 10, 4], ['angler', 4, 10, 3], ['shark', 34, 2, 3], ['shark', -22, -12, 4], ['lobster', 50, -22, 3, 78], ['nautilus', -52, -32, 3], ['nautilus', 8, -28, 3], ['shark', 30, -44, 3]], chest: [-58, -46], gems: [] }; },
  theme: { day: { uSunCol: [1.2, 1.9, 2.1], uSky: [0.20, 0.44, 0.58], uBounce: [0.10, 0.22, 0.26], uFog: [0.06, 0.26, 0.38] }, night: { uSunCol: [0.3, 0.6, 1.0], uSky: [0.08, 0.18, 0.30], uBounce: [0.04, 0.08, 0.12], uFog: [0.02, 0.09, 0.18] }, uZenith: [0.05, 0.30, 0.46], uFogK: 1.6, uSea: 1, grass: 0.2, uLiq: 2,
    motes: { v: [0.05, 0.5, 0.04], c: [1.2, 1.7, 1.9, 0.6], s: 0.04, n: 1.2, leaf: null, glow: [0.8, 1.6, 1.9], em: 0.2 }, birds: 0, root: -3 },
  grow: k => ({ model: { stone: () => k.stones(80, '#8f9a98', 0) }, big: [[['stone'], [], 0.1, 5, 0.3, [1, 1.6]]].map(q => [q[0], q[1], () => q[2], ...q.slice(3)]), small: [[['stone'], [], 0.3, [0.8, 2], 1400]] }),
  ladders: [], folk: [], scene: k => { void k; },
};
