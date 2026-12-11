/**
 * Facing adapter of the iso arena (presentation only): "play animation X for this unit facing D".
 *
 * Four facings: SE / SW face the viewer, NE / NW face away. A sheet may come with facing sheets registered beside its
 * side sheet (scenes/sheets.ts, animation keys `<key>@f:<anim>` = front, drawn facing SE, and `<key>@b:<anim>` = back,
 * drawn facing NE); the west facings are those mirrored. A sheet without them (every sheet today) falls back to its
 * side sheet (`<key>:<anim>`, drawn facing right), mirrored for the west facings, so the arena works before the facing
 * art exists and picks it up the moment it is registered, with no change here.
 */
export type Facing = 'SE' | 'SW' | 'NE' | 'NW';

/** what the adapter needs from Phaser's animation manager */
export interface AnimLookup { exists(key: string): boolean }

export interface FacingAnim {
  /** animation key to play */
  key: string;
  /** mirror the sprite */
  flip: boolean;
  /** which art it is: a front / back facing sheet, or the side sheet */
  art: 'front' | 'back' | 'side';
}

export function facingAnim(anims: AnimLookup, sheet: string, anim: string, dir: Facing): FacingAnim {
  const west = dir === 'SW' || dir === 'NW';
  const north = dir === 'NE' || dir === 'NW';
  const faced = `${sheet}${north ? '@b' : '@f'}:${anim}`;
  if (anims.exists(faced)) return { key: faced, flip: west, art: north ? 'back' : 'front' };
  return { key: `${sheet}:${anim}`, flip: west, art: 'side' };
}
