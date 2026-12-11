/**
 * Sprite sheets on demand. All 219 sheets together are ~930 MB once decoded, which no phone (and few
 * laptops) can keep as textures: the browser starts throwing images away and characters blink out. So
 * only the small always-needed sheets load at boot; each scene asks for the units it is about to show,
 * and sheets nobody needs any more are released.
 */
import type Phaser from 'phaser';
import { MINIONS } from '../core/data';
import manifest from '../../public/assets/sprites.json';

const SPRITES = manifest as unknown as Record<string, { file: string; cell: number; anims: Record<string, { row: number; frames: number; fps: number }> }>;

const LOOP = new Set(['idle', 'walk', 'victory', 'fall']);
/** always in memory: effects and the minions a skill can call in mid-fight */
const CORE = new Set(['fx', 'fxl', ...Object.values(MINIONS).map(m => m.sprite)]);
export const isCoreSheet = (key: string) => CORE.has(key);
/** unit sheets kept before old ones are released */
const KEEP = 24;

const pending = new Map<string, Promise<void>>();
/** most recently asked-for last */
const recent: string[] = [];

declare const __SHEET_VER__: Record<string, string>;
/** sheet address with its content hash, so a changed sheet is never served from an old browser cache */
export function sheetUrl(file: string): string {
  const v = typeof __SHEET_VER__ !== 'undefined' ? __SHEET_VER__[file] : undefined;
  return `assets/${file}${v ? `?v=${v}` : ''}`;
}

export function registerAnims(game: Phaser.Game, key: string) {
  const m = SPRITES[key];
  const cols = Math.max(...Object.values(m.anims).map(a => a.frames));
  for (const [name, a] of Object.entries(m.anims)) {
    const k = `${key}:${name}`;
    if (game.anims.exists(k)) continue;
    const start = a.row * cols;
    // a sheet with fewer rows than the manifest (stale copy) must not leave an animation with no frames:
    // playing one throws inside the scene and the battle freezes. Fall back to the first row instead.
    const tex = game.textures.get(key);
    const ok = tex.has(String(start + a.frames - 1));
    const frames = game.anims.generateFrameNumbers(key, ok ? { start, end: start + a.frames - 1 } : { start: 0, end: 0 });
    game.anims.create({ key: k, frames, frameRate: a.fps, repeat: LOOP.has(name) ? -1 : 0 });
  }
}

function loadOne(game: Phaser.Game, key: string): Promise<void> {
  const m = SPRITES[key];
  if (!m || game.textures.exists(key)) return Promise.resolve();
  let p = pending.get(key);
  if (p) return p;
  p = new Promise<void>(done => {
    const im = new Image();
    const finish = () => { pending.delete(key); done(); };
    im.onload = () => {
      if (!game.textures.exists(key)) { game.textures.addSpriteSheet(key, im, { frameWidth: m.cell, frameHeight: m.cell }); registerAnims(game, key); }
      finish();
    };
    im.onerror = finish; // a missing sheet must not hang the game; the scene falls back to what exists
    im.src = sheetUrl(m.file);
  });
  pending.set(key, p);
  return p;
}

/** make sure these sheets are textures (with their animations) before a scene draws them */
export function ensureSheets(game: Phaser.Game, keys: Iterable<string>): Promise<void> {
  const need = [...new Set(keys)].filter(k => SPRITES[k]);
  for (const k of need) { const i = recent.indexOf(k); if (i >= 0) recent.splice(i, 1); recent.push(k); }
  return Promise.all(need.map(k => loadOne(game, k))).then(() => undefined);
}

/** drop the unit sheets used longest ago, never one in `keep`. Call only while no scene is showing them. */
export function releaseSheets(game: Phaser.Game, keep: Iterable<string>) {
  const hold = new Set(keep);
  const loaded = recent.filter(k => game.textures.exists(k) && !isCoreSheet(k));
  let over = loaded.length - KEEP;
  for (const k of loaded) {
    if (over <= 0) break;
    if (hold.has(k) || pending.has(k)) continue;
    for (const name of Object.keys(SPRITES[k].anims)) game.anims.remove(`${k}:${name}`);
    game.textures.remove(k);
    recent.splice(recent.indexOf(k), 1);
    over--;
  }
}

export const loadedSheets = (game: Phaser.Game) => Object.keys(SPRITES).filter(k => game.textures.exists(k));
