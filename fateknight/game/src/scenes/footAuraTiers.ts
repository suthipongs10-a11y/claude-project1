/** the light under a high knight's feet, per rarity (drawn by scenes/FootAura.ts and ui/camp.ts; presentation only) */
export interface FootTier {
  /** main and second colour */ a: number; b: number;
  /** radius on the ground and height of the crown, in body heights */ radius: number; tall: number;
  bursts: number; seal: boolean; waves: number; leaves: number; outer: number; sparks: number;
  /** height of the light column in body heights (0 = none) */ column: number;
  helix: boolean; drift: boolean;
}
/** Legendary, Mythic, Divine, Primordial */
export const FOOT_AURA: readonly FootTier[] = [
  { a: 0xff9c1c, b: 0xffd25a, radius: 0.44, tall: 0.62, bursts: 1, seal: false, waves: 1, leaves: 10, outer: 0, sparks: 0, column: 0, helix: false, drift: false },
  { a: 0xff1f55, b: 0xff7ab0, radius: 0.52, tall: 0.82, bursts: 1, seal: true, waves: 2, leaves: 13, outer: 0, sparks: 6, column: 0, helix: false, drift: false },
  { a: 0xffe27a, b: 0x6fa8ff, radius: 0.6, tall: 1.0, bursts: 2, seal: true, waves: 2, leaves: 16, outer: 0, sparks: 8, column: 1.55, helix: false, drift: false },
  { a: 0x1fdcff, b: 0x9a4dff, radius: 0.7, tall: 1.2, bursts: 2, seal: true, waves: 3, leaves: 18, outer: 14, sparks: 14, column: 1.95, helix: true, drift: true },
];
