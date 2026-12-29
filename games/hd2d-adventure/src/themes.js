// The light, the ground colours, the water and the weather of each land. Numbers are linear light.
// `home` holds the values the island has always had; the others start from it.
import { FAR } from './realms.js';
const home = {
  day: { uSunCol: [3.55, 2.72, 1.72], uSky: [0.42, 0.56, 0.78], uBounce: [0.32, 0.30, 0.17], uFog: [0.52, 0.66, 0.74] },
  night: { uSunCol: [0.36, 0.58, 1.18], uSky: [0.085, 0.14, 0.31], uBounce: [0.04, 0.06, 0.11], uFog: [0.035, 0.07, 0.15] }, dusk: 0,
  uZenith: [0.16, 0.36, 0.72], uCloudC: [1.25, 1.12, 0.98], uFogK: 1,
  uCover: [0, 0, 0, 0], uCoverK: 0, uDirtT: [1, 1, 1], uRockT: [1, 1, 1], uIce: 0, uVein: 0, uRipple: 0, uSea: 0 /* how strong the net of light is that the waves above draw on the ground */,
  uBlade0: [0.046, 0.066, 0.015], uBlade1: [0.118, 0.158, 0.026], uBlade2: [0.262, 0.312, 0.052], grass: 1,
  uLiq: 0, uDeep: [0.010, 0.082, 0.115], uShallow: [0.075, 0.33, 0.30], uFoamC: [0.62, 0.78, 0.84],
  // what drifts in the air: velocity, colour + strength, size, how many, falling leaves, how it glows at night
  motes: { v: [0.35, 0.06, 0.22], c: [1.7, 1.5, 0.9, 0.75], s: 0.026, n: 1, leaf: [[0.55, 0.75, 0.12], [0.95, 0.5, 0.1]], glow: [1.2, 2.6, 0.5], em: 0 },
  map: { land: [98, 134, 58], path: [98, 26, 52], rock: [104, 90, 76], water: [[70, 142, 158], [36, 90, 124]], back: '#245a68' }, birds: 1, root: 0,
};
const make = o => ({ ...home, ...o, day: { ...home.day, ...o.day }, night: { ...home.night, ...o.night }, motes: { ...home.motes, ...o.motes }, map: { ...home.map, ...o.map } });
export const THEMES = {
  home,
  forest: make({
    day: { uSunCol: [3.05, 2.62, 1.50], uSky: [0.36, 0.60, 0.56], uBounce: [0.20, 0.30, 0.13], uFog: [0.34, 0.54, 0.46] }, uZenith: [0.13, 0.36, 0.50], uFogK: 1.45,
    uCover: [0.050, 0.150, 0.045, 0.62], uCoverK: 0.9, uDirtT: [0.72, 0.74, 0.70], uRockT: [0.74, 0.86, 0.72],
    uBlade0: [0.022, 0.062, 0.022], uBlade1: [0.060, 0.158, 0.040], uBlade2: [0.170, 0.330, 0.070], grass: 1,
    uDeep: [0.012, 0.075, 0.070], uShallow: [0.060, 0.270, 0.190], motes: { c: [1.1, 2.3, 0.8, 0.9], glow: [1.0, 3.0, 0.8], s: 0.030, n: 1.4 }, map: { land: [62, 116, 62], path: [98, 34, 40], rock: [84, 92, 74], back: '#1f5148' },
  }),
  desert: make({
    day: { uSunCol: [3.70, 2.66, 1.50], uSky: [0.38, 0.50, 0.70], uBounce: [0.34, 0.24, 0.13], uFog: [0.72, 0.58, 0.44] }, night: { uFog: [0.07, 0.075, 0.14] }, uZenith: [0.22, 0.42, 0.72], uCloudC: [1.35, 1.16, 0.92], uFogK: 0.95,
    uCover: [0.420, 0.238, 0.100, 1], uCoverK: 0.16, uDirtT: [1.18, 0.98, 0.78], uRockT: [1.34, 0.86, 0.54], uRipple: 1,
    uBlade0: [0.120, 0.090, 0.030], uBlade1: [0.300, 0.240, 0.070], uBlade2: [0.560, 0.460, 0.160], grass: 0.10,
    uLiq: 2, uDeep: [0.010, 0.130, 0.150], uShallow: [0.120, 0.480, 0.400], motes: { v: [2.6, 0.02, 1.1], c: [1.5, 1.05, 0.55, 0.55], s: 0.020, n: 1.6, leaf: null, glow: [0.5, 0.4, 0.2] }, map: { land: [196, 158, 96], path: [32, 18, 14], rock: [156, 106, 66], tree: ['#7d9a48', '#6b8a40'], pave: [206, 182, 140], back: '#b8925a' }, birds: 0.1, root: -2,
  }),
  snow: make({
    day: { uSunCol: [2.75, 2.36, 1.90], uSky: [0.42, 0.58, 0.88], uBounce: [0.30, 0.38, 0.52], uFog: [0.66, 0.78, 0.90] }, night: { uFog: [0.05, 0.085, 0.17] }, uZenith: [0.22, 0.44, 0.78], uCloudC: [1.15, 1.18, 1.24], uFogK: 1.25,
    uCover: [0.400, 0.470, 0.600, 1], uCoverK: 0.10, uDirtT: [0.92, 1.10, 1.60], uRockT: [0.74, 0.92, 1.30], uIce: 1,
    uBlade0: [0.120, 0.130, 0.120], uBlade1: [0.280, 0.290, 0.240], uBlade2: [0.560, 0.580, 0.520], grass: 0.08,
    uLiq: 3, uDeep: [0.012, 0.070, 0.140], uShallow: [0.080, 0.300, 0.400], uFoamC: [0.80, 0.90, 1.00], motes: { v: [0.55, -1.15, 0.3], c: [2.3, 2.5, 2.8, 0.95], s: 0.040, n: 4, leaf: null, glow: [0.6, 0.8, 1.2] }, map: { land: [198, 214, 232], path: [-34, -26, -14], rock: [104, 118, 146], water: [[92, 150, 184], [44, 84, 124]], tree: ['#8fa6b8', '#6f8c9c'], pave: [150, 200, 226], back: '#3c6c8c' }, birds: 0, root: 2,
  }),
  volcano: make({
    day: { uSunCol: [2.75, 1.72, 1.02], uSky: [0.40, 0.33, 0.38], uBounce: [0.46, 0.20, 0.10], uFog: [0.36, 0.20, 0.16] }, night: { uSunCol: [0.50, 0.42, 0.72], uSky: [0.14, 0.10, 0.18], uBounce: [0.24, 0.08, 0.04], uFog: [0.11, 0.045, 0.05] }, uZenith: [0.16, 0.10, 0.14], uCloudC: [0.42, 0.26, 0.22], uFogK: 1.3,
    uCover: [0.105, 0.088, 0.086, 1], uCoverK: 0.60, uDirtT: [0.42, 0.36, 0.42], uRockT: [0.31, 0.27, 0.34], uVein: 1,
    uBlade0: [0.050, 0.030, 0.020], uBlade1: [0.130, 0.080, 0.045], uBlade2: [0.300, 0.190, 0.090], grass: 0.05,
    uLiq: 1, motes: { v: [0.3, 0.85, 0.2], c: [4.2, 1.25, 0.20, 1], s: 0.028, n: 1.8, leaf: null, glow: [2.4, 0.7, 0.1], em: 1 }, map: { land: [74, 66, 68], path: [36, 30, 28], rock: [48, 42, 48], water: [[255, 150, 50], [214, 74, 26]], tree: ['#2a2224', '#221c20'], back: '#8a2f14' }, birds: 0, root: -5,
  }),
  graveyard: make({
    day: { uSunCol: [0.92, 1.02, 1.75], uSky: [0.24, 0.25, 0.44], uBounce: [0.13, 0.12, 0.21], uFog: [0.155, 0.150, 0.265] }, night: { uFog: [0.05, 0.05, 0.11] }, dusk: 0.62, uZenith: [0.09, 0.09, 0.22], uCloudC: [0.46, 0.42, 0.66], uFogK: 1.35,
    uCover: [0.110, 0.125, 0.085, 0.85], uCoverK: 0.85, uDirtT: [0.80, 0.80, 0.96], uRockT: [0.84, 0.84, 1.02],
    uBlade0: [0.040, 0.046, 0.036], uBlade1: [0.120, 0.130, 0.085], uBlade2: [0.260, 0.270, 0.170], grass: 0.75,
    uDeep: [0.020, 0.040, 0.060], uShallow: [0.090, 0.170, 0.160], uFoamC: [0.46, 0.56, 0.66], motes: { v: [0.22, 0.16, 0.16], c: [0.7, 1.9, 1.7, 0.9], s: 0.034, n: 1.2, leaf: [[0.35, 0.22, 0.42], [0.5, 0.35, 0.2]], glow: [0.6, 2.4, 2.0], em: 0.5 }, map: { land: [92, 96, 84], path: [44, 36, 44], rock: [70, 66, 86], water: [[62, 96, 104], [32, 52, 72]], tree: ['#443c4e', '#33423e'], pave: [128, 122, 142], back: '#1d2c3c' }, birds: 0, root: -4,
  }),
};
for (const p of FAR) THEMES[p.id] = make(p.theme);
