/** Family FX palette (presentation only, no Phaser: shared by FxKit.ts and the skill signatures in sig/). */
export const KIT_FAMILIES = ['dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane',
  'elemental', 'assassin', 'beast', 'spirit', 'summoner', 'mounted', 'eastern', 'mechanical', 'cosmic', 'strategic', 'mythical'] as const;
export type KitFamily = (typeof KIT_FAMILIES)[number];

/** a = main colour, b = accent (also used for motes / flashes) */
export const KIT_PAL: Record<KitFamily, { a: number; b: number }> = {
  dragon: { a: 0xff5a1e, b: 0xffc850 },     // molten orange-red + gold
  martial: { a: 0xd8e2f4, b: 0xff2a48 },    // steel silver + crimson
  guardian: { a: 0xffd060, b: 0xf4efe2 },   // gold + stone white
  ranged: { a: 0x3ad890, b: 0xfff0a0 },     // emerald + pale gold
  holy: { a: 0xfff2c0, b: 0x7fc8ff },       // white-gold + sky blue
  dark: { a: 0x9a3ae0, b: 0xff2040 },       // violet-black + blood red
  arcane: { a: 0x4aa8ff, b: 0xb47cff },     // electric blue + violet
  elemental: { a: 0xff8a30, b: 0x6ad8ff },  // fire orange + frost cyan
  assassin: { a: 0x5a4aff, b: 0xd0e0ff },   // indigo shadow + pale moonlight
  beast: { a: 0xc88a40, b: 0x90e060 },      // amber fur + wild green
  spirit: { a: 0x6af0d8, b: 0xd8c8ff },     // spectral teal + pale lilac
  summoner: { a: 0xb060ff, b: 0x60f0c0 },   // violet sigil + jade
  mounted: { a: 0xe8c070, b: 0xff6040 },    // banner gold + charge red
  eastern: { a: 0xff4050, b: 0xf0e0b0 },    // lacquer red + rice-paper cream
  mechanical: { a: 0xffa030, b: 0x60d0ff },  // brass + electric blue
  cosmic: { a: 0x6a60ff, b: 0xfff0ff },     // nebula violet + starlight
  strategic: { a: 0x60a0ff, b: 0xffd870 },  // command blue + gold
  mythical: { a: 0xff60c0, b: 0xffe080 },   // prismatic rose + gold
};
