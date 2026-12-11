/**
 * The owner's painted boss portraits (art/boss_src -> public/assets/boss/<name>.webp, 256x256, cut round the face by
 * art/item_pack.py --boss; list in boss-art.json). Presentation only.
 *
 * Loaded per fight, only for the bosses in it (never at boot). The lane HUD's boss plate draws them through
 * BattleHud.portrait (texture `boss_<name>`, loaded by BattleScene.preload); this module adds the framed portrait
 * that rides on the fight banners (the floor intro in the lane, the boss's arrival on the iso field) and the iso
 * boss plate's portrait. A boss without a painting keeps the old look (no portrait on its banner).
 */
import Phaser from 'phaser';
import { ENEMIES } from '../core/data';
import type { Unit } from '../core/battle';
import { UI_FONT_STACK } from '../ui/font';
import bossArt from './boss-art.json';

const BOSS_ART = new Set<string>(bossArt.files);

/** the painting's name for a sprite `b_<name>`, if one was delivered */
export const bossArtName = (sprite: string | undefined) =>
  sprite?.startsWith('b_') && BOSS_ART.has(sprite.slice(2)) ? sprite.slice(2) : undefined;
export const bossTex = (name: string) => `boss_${name}`;

/** queue the portraits of the bosses among these enemy ids (scene preload); returns the texture keys */
export function loadBossArt(scene: Phaser.Scene, defIds: Iterable<string>): string[] {
  const keys: string[] = [];
  for (const id of new Set(defIds)) {
    const d = ENEMIES[id];
    const n = d?.boss ? bossArtName(d.sprite) : undefined;
    if (!n) continue;
    const k = bossTex(n);
    keys.push(k);
    if (!scene.textures.exists(k)) scene.load.image(k, `assets/boss/${n}.webp`);
  }
  if (keys.length) scene.load.once('complete', () => { for (const k of keys) if (scene.textures.exists(k)) scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR); });
  return keys;
}

/** the loaded portrait texture of a unit, if it is a boss with one */
export function bossFaceKey(scene: Phaser.Scene, u: Pick<Unit, 'boss' | 'sprite'> | undefined): string | undefined {
  const n = u?.boss ? bossArtName(u.sprite) : undefined;
  return n && scene.textures.exists(bossTex(n)) ? bossTex(n) : undefined;
}

/** a square portrait in a dark well with a gold-and-crimson rim, centred on (x, y); the pieces, to add to a layer */
export function bossBadge(scene: Phaser.Scene, key: string, x: number, y: number, size: number): Phaser.GameObjects.GameObject[] {
  const h = size / 2;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.5).fillRect(x - h + 3, y - h + 4, size, size);
  g.fillStyle(0x04060e, 1).fillRect(x - h - 3, y - h - 3, size + 6, size + 6);
  const img = scene.add.image(x, y, key).setDisplaySize(size, size);
  const rim = scene.add.graphics();
  rim.lineStyle(3, 0xc79a3e, 1).strokeRect(x - h - 1.5, y - h - 1.5, size + 3, size + 3);
  rim.lineStyle(1, 0xff5a4a, 0.85).strokeRect(x - h + 1, y - h + 1, size - 2, size - 2);
  return [g, img, rim];
}

/** the widest of a banner's lines as drawn: [text, font px, weight] */
export function bannerWidth(scene: Phaser.Scene, lines: [string, number, string][]): number {
  let w = 0;
  for (const [t, px, wt] of lines) {
    if (!t) continue;
    const m = scene.add.text(0, 0, t, { fontFamily: UI_FONT_STACK, fontSize: `${px}px`, fontStyle: wt });
    w = Math.max(w, m.width);
    m.destroy();
  }
  return w;
}

/** the portraits of the bosses standing in a fight (loaded ones only; twins give two) */
export const fightFaces = (scene: Phaser.Scene, units: readonly Unit[]) =>
  [...new Set(units.filter(u => u.boss && u.side === 'e').map(u => bossFaceKey(scene, u)).filter((k): k is string => !!k))];

/**
 * The bosses' portraits beside a centre banner (title text centred at (cx, cy)): one on the left of the title, a
 * second (twins) on the right. They slide in a little and fade with the banner (`holdMs` on screen, then `fadeMs`).
 */
export function bannerFaces(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer | Phaser.GameObjects.Container, keys: string[],
  cx: number, cy: number, titleW: number, size: number, holdMs: number, fadeMs: number): Phaser.GameObjects.GameObject[] {
  const out: Phaser.GameObjects.GameObject[] = [];
  keys.slice(0, 2).forEach((k, i) => {
    const side = i === 0 ? -1 : 1;
    const x = cx + side * (titleW / 2 + size / 2 + 26);
    const parts = bossBadge(scene, k, x, cy, size) as (Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.Components.Transform)[];
    for (const p of parts) {
      p.setAlpha(0);
      p.x += side * 18;
      scene.tweens.add({ targets: p, alpha: 1, x: p.x - side * 18, duration: 220, ease: 'Quad.easeOut' });
      scene.tweens.add({ targets: p, alpha: 0, delay: holdMs, duration: fadeMs, onComplete: () => p.destroy() });
    }
    layer.add(parts);
    out.push(...parts);
  });
  return out;
}

/** the lane fight's floor-intro banner (centre line at y): the bosses' portraits beside it, on its timing (0.9 s + 0.4 s) */
export function bossIntroFaces(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, units: readonly Unit[], y: number, lines: [string, number, string][]) {
  const keys = fightFaces(scene, units);
  if (keys.length) bannerFaces(scene, layer, keys, scene.scale.width / 2, y, bannerWidth(scene, lines), 112, 900, 400);
}
