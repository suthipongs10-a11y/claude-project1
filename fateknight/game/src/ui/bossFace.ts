/**
 * The owner's painted boss portraits on DOM screens (public/assets/boss/<name>.webp, 256x256 cut round the face by
 * art/item_pack.py --boss; list in scenes/boss-art.json): the climb's "boss ahead" panel and the boss floors of the
 * tower spine. A boss without a painting keeps the old icon. Presentation only.
 */
import { ENCOUNTERS, ENEMIES } from '../core/data';
import { stretchOf } from '../game/stretches';
import bossArt from '../scenes/boss-art.json';

const HAVE = new Set<string>(bossArt.files);
const local = (f: number) => ((f - 1) % 10) + 1;

export interface BossFace { url: string; name: string }

/** the painted portraits of the boss(es) met on or after floor f in its stretch: the mini-boss up to local floor 5,
 *  the big boss after (as bossPreview); twins give two */
export function floorBossFaces(f: number): BossFace[] {
  const st = stretchOf(f);
  const enc = ENCOUNTERS.find(e => e.id === (local(f) <= 5 ? st.miniBoss : st.bigBoss));
  const out: BossFace[] = [];
  for (const id of enc?.slots ?? []) {
    const d = id ? ENEMIES[id] : undefined;
    if (!d?.boss || !d.sprite.startsWith('b_')) continue;
    const n = d.sprite.slice(2);
    if (HAVE.has(n) && !out.some(o => o.url.endsWith(`/${n}.webp`))) out.push({ url: `/assets/boss/${n}.webp`, name: d.nameTh ?? d.name });
  }
  return out;
}
