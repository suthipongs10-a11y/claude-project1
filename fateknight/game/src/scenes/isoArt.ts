import isoManifest from '../../public/assets/iso/iso.json';

/**
 * Painted backdrops for the iso scene (scenes/IsoBattleScene.ts): optional upgrades of the code-painted floors, like the
 * painted aura pieces of scenes/CrispTex.ts. A file `public/assets/iso/<name>.webp` is used only when
 * `public/assets/iso/iso.json` lists it (art/iso_backdrops.py packs art/iso_src/<name>.png and writes both); otherwise
 * the code painting is drawn as before. Where the files go and the geometry they must match: docs/ISO_QUEST_TH.md.
 *
 *   iso_trial_hall        the PvE trial (ลานประลอง ทดลอง)                       code: IsoBattleScene.buildFloor
 *   iso_colosseum_night   the gladiator arena (PvP)                             code: scenes/colosseum.ts
 *   iso_colosseum_royal   the King's Tournament, its rounds                     code: colosseum + paintRoyalBox
 *   iso_colosseum_final   the King's Tournament final                           code: colosseum + paintRoyalBox
 *   iso_escort_road       an escort quest on the move (convoy)                  code: scenes/isoBackdrops.ts
 *   iso_city_square       an escort quest standing at the city gate (hold)      code: scenes/isoBackdrops.ts
 *
 * A painted file covers the whole canvas (1920x1080 packed, drawn over the scene's 640x360 world) with the floor diamond
 * where the code puts it, so units stand on it; its own lights are painted in (the code's live flames are not added over
 * it); the scene draws the diamond kerb, rings and team arcs over it by code (scenes/isoBackdrops.ts paintFloorMarks).
 * Props (iso_prop_*) are listed the same way and set on the floor where they add something the painting lacks.
 */
export const ISO_BACKDROPS = ['iso_trial_hall', 'iso_colosseum_night', 'iso_colosseum_royal', 'iso_colosseum_final', 'iso_escort_road', 'iso_city_square'] as const;
export type IsoBackdrop = typeof ISO_BACKDROPS[number];

/** what iso.json lists (art/iso_backdrops.py): { backdrops: { name: [w, h] }, props: { name: [w, h] } } */
const LIST = isoManifest as unknown as { backdrops?: Record<string, [number, number]>; props?: Record<string, [number, number]> };
export const paintedKey = (n: IsoBackdrop) => `paint_${n}`;
/** is there a painted file for this backdrop */
export const hasPainted = (n: IsoBackdrop) => (ISO_BACKDROPS as readonly string[]).includes(n) && !!LIST.backdrops?.[n];
/** [texture key, url] to load for a backdrop, if it has a painted file (only the one the fight stands on is loaded) */
export const paintedFile = (n: IsoBackdrop): [string, string] | undefined => (hasPainted(n) ? [paintedKey(n), `assets/iso/${n}.webp`] : undefined);

/** painted props set on the floor (bottom-centre anchored): the escort's wagon, the convoy's exit gate, braziers, banners */
export type IsoProp = 'iso_prop_wagon' | 'iso_prop_gate' | 'iso_prop_brazier' | 'iso_prop_banner_gold' | 'iso_prop_banner_crimson' | 'iso_prop_royal_box';
export const hasProp = (n: IsoProp) => !!LIST.props?.[n];
export const propSize = (n: IsoProp): [number, number] => LIST.props?.[n] ?? [1, 1];
export const propFile = (n: IsoProp): [string, string] | undefined => (hasProp(n) ? [n, `assets/iso/${n}.webp`] : undefined);
