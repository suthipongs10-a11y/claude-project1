/**
 * Sprite sheets on demand. All 219 sheets together are ~930 MB once decoded, which no phone (and few
 * laptops) can keep as textures: the browser starts throwing images away and characters blink out. So
 * only the small always-needed sheets load at boot; each scene asks for the units it is about to show,
 * and sheets nobody needs any more are released.
 *
 * Every unit also has two optional 3/4 facing sheets (docs/ISO_FACINGS.md): `f` (front, facing the camera
 * toward screen-right-down; flip for left-down) and `b` (back, facing away toward right-up; flip for
 * left-up). They live in the manifest under `faces`, load as their own textures `<key>@f` / `<key>@b`
 * and register their animations as `<key>@f:<anim>` / `<key>@b:<anim>`. The side sheet stays `<key>`.
 */
import type Phaser from 'phaser';
import { ENEMIES, MINIONS } from '../core/data';
import manifest from '../../public/assets/sprites.json';
// summoner creatures and legends (art/summon_beasts.py) keep their own manifest, merged in here
import creatures from '../../public/assets/creatures.json';

export type Facing = 'f' | 'b';
export const FACINGS: readonly Facing[] = ['f', 'b'];
type Box = [number, number, number, number, number, number];
interface AnimMeta { row: number; frames: number; fps: number; at?: Box; each?: Box[] }
/** `res`: sheet px per world px (2 = drawn at half scale; the high detail knights, art/hd_puppet.py). `size` + `anims.*.at`: a
 *  packed sheet, [x, y, w, h, dx, dy] = where the row starts, the size of one frame in it, and where that sits in the cell; or
 *  `anims.*.each`: the same box for every frame on its own (the painted bosses, art/boss_hd.py; the older foes, bosses and minions, art/enemy_hd.py, whose
 *  `tall` is the height of the head over the feet, world px) */
export interface SheetBlock { file: string; cell: number; pivot?: [number, number]; res?: number; size?: [number, number]; tall?: number; anims: Record<string, AnimMeta> }
/** scale that brings a unit's sheet to world size */
export const sheetScale = (key: string) => 1 / (SPRITES[key]?.res ?? 1);
type Entry = SheetBlock & { faces?: Partial<Record<Facing, SheetBlock & { yaw?: number; tilt?: number }>> };
const SPRITES = { ...manifest, ...creatures } as unknown as Record<string, Entry>;

const LOOP = new Set(['idle', 'walk', 'victory', 'fall']);
/** always in memory: effects and the minions a skill can call in mid-fight (side sheets only). The summoner
 *  family's creatures (tiered) are not: a fight loads the ones its summoners can call (scenes/Creatures.ts), and
 *  a big boss's called beasts (MinionDef.byBoss) load with its fight (ui/app.ts switchScene) */
const CORE = new Set(['fx', 'fxl', ...Object.values(MINIONS).filter(m => !m.tier && !m.byBoss).map(m => m.sprite)]);
export const isCoreSheet = (key: string) => CORE.has(key);
/** the beasts the big bosses among these foes call at their phases (core/data.ts EnemyDef.phases `call`,
 *  MinionDef.byBoss; HANDOFF 9.8): loaded with the fight (ui/app.ts switchScene), by unit or by enemy id */
export function bossCallSheets(foes: readonly ({ defId?: string; phases?: { call?: { minion: string } }[]; retinue?: { minion: string }[] } | undefined)[]): string[] {
  const out = new Set<string>();
  for (const f of foes) for (const ph of f?.phases ?? []) if (ph.call && MINIONS[ph.call.minion]) out.add(MINIONS[ph.call.minion].sprite);
  // a big boss's standing retinue (EnemyDef.retinue, core/depth.ts): standing beside it from the first second
  for (const f of foes) for (const r of f?.retinue ?? (f?.defId ? ENEMIES[f.defId]?.retinue : undefined) ?? []) if (MINIONS[r.minion]) out.add(MINIONS[r.minion].sprite);
  return [...out];
}
/** unit sheets (textures, facing sheets included) kept before old ones are released */
const KEEP = 24;

/** texture key of a unit's facing sheet */
export const faceKey = (key: string, f: Facing) => `${key}@${f}`;
/** animation key on a facing sheet, e.g. `knight_k001_base@f:idle` */
export const faceAnim = (key: string, f: Facing, anim: string) => `${key}@${f}:${anim}`;
/** the unit a texture key belongs to (`k@f` -> `k`) */
export const baseKey = (texKey: string) => texKey.split('@')[0];
export const hasFace = (key: string, f: Facing) => !!SPRITES[key]?.faces?.[f];
export const faceMeta = (key: string, f: Facing) => SPRITES[key]?.faces?.[f];
/** manifest block of a texture key: the side sheet for `k`, the facing block for `k@f` / `k@b` */
export function sheetMeta(texKey: string): SheetBlock | undefined {
  const at = texKey.indexOf('@');
  if (at < 0) return SPRITES[texKey];
  return SPRITES[texKey.slice(0, at)]?.faces?.[texKey.slice(at + 1) as Facing];
}

const pending = new Map<string, Promise<void>>();
/** most recently asked-for last */
const recent: string[] = [];

declare const __SHEET_VER__: Record<string, string>;
/** sheet address with its content hash, so a changed sheet is never served from an old browser cache */
export function sheetUrl(file: string): string {
  const v = typeof __SHEET_VER__ !== 'undefined' ? __SHEET_VER__[file] : undefined;
  return `assets/${file}${v ? `?v=${v}` : ''}`;
}

/** register the animations of a loaded sheet: `k:<anim>` for a side sheet, `k@f:<anim>` for a facing sheet */
export function registerAnims(game: Phaser.Game, key: string) {
  const m = sheetMeta(key);
  if (!m) return;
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

/** the frames of a packed sheet, numbered and sized as if it were the full grid (row * columns + i, trimmed) */
function addPacked(game: Phaser.Game, key: string, im: HTMLImageElement, m: SheetBlock) {
  const t = game.textures.addImage(key, im);
  if (t) packFrames(t, m);
}

/** the same for a texture the scene loader made (scenes/BootScene.ts: the minions kept in memory) */
export function packFrames(t: Phaser.Textures.Texture, m: SheetBlock) {
  const cols = Math.max(...Object.values(m.anims).map(a => a.frames));
  for (const a of Object.values(m.anims).sort((p, q) => p.row - q.row)) {
    for (let i = 0; i < a.frames; i++) {
      const b = a.each?.[i] ?? a.at;
      if (!b) continue;
      const [x0, y, w, h, dx, dy] = b, x = a.each ? x0 : x0 + i * w;
      t.add(String(a.row * cols + i), 0, x, y, w, h)?.setTrim(m.cell, m.cell, dx, dy, w, h);
    }
  }
}

function loadOne(game: Phaser.Game, key: string): Promise<void> {
  const m = sheetMeta(key);
  if (!m || game.textures.exists(key)) return Promise.resolve();
  let p = pending.get(key);
  if (p) return p;
  p = new Promise<void>(done => {
    const im = new Image();
    const finish = () => { pending.delete(key); done(); };
    im.onload = () => {
      if (!game.textures.exists(key)) { if (m.size) addPacked(game, key, im, m); else game.textures.addSpriteSheet(key, im, { frameWidth: m.cell, frameHeight: m.cell }); registerAnims(game, key); }
      finish();
    };
    im.onerror = finish; // a missing sheet must not hang the game; the scene falls back to what exists
    im.src = sheetUrl(m.file);
  });
  pending.set(key, p);
  return p;
}

/** make sure these sheets are textures (with their animations) before a scene draws them.
 *  Keys may be side sheets (`k`) or facing sheets (`k@f`, `k@b`). */
export function ensureSheets(game: Phaser.Game, keys: Iterable<string>): Promise<void> {
  const need = [...new Set(keys)].filter(k => sheetMeta(k));
  for (const k of need) { const i = recent.indexOf(k); if (i >= 0) recent.splice(i, 1); recent.push(k); }
  return Promise.all(need.map(k => loadOne(game, k))).then(() => undefined);
}

/** load the facing sheets of these units (units without that facing are skipped) */
export function ensureFaces(game: Phaser.Game, keys: Iterable<string>, faces: readonly Facing[] = FACINGS): Promise<void> {
  const want: string[] = [];
  for (const k of keys) for (const f of faces) if (hasFace(k, f)) want.push(faceKey(k, f));
  return ensureSheets(game, want);
}

function drop(game: Phaser.Game, k: string) {
  const m = sheetMeta(k);
  if (m) for (const name of Object.keys(m.anims)) game.anims.remove(`${k}:${name}`);
  game.textures.remove(k);
  const i = recent.indexOf(k);
  if (i >= 0) recent.splice(i, 1);
}

/** drop the unit sheets used longest ago, never one in `keep`. Call only while no scene is showing them.
 *  Keeping a unit (`k`) keeps its facing sheets too; `k@f` keeps just that facing. */
export function releaseSheets(game: Phaser.Game, keep: Iterable<string>) {
  const hold = new Set(keep);
  const loaded = recent.filter(k => game.textures.exists(k) && !isCoreSheet(k));
  // a knight's high detail sheet is about twice the memory of an old one; a painted boss's can be ten times
  const cost = (k: string) => { const s = sheetMeta(k)?.size; return s ? Math.max(2, Math.round(s[0] * s[1] / 1.1e6)) : 1; };
  let over = loaded.reduce((n, k) => n + cost(k), 0) - KEEP;
  for (const k of loaded) {
    if (over <= 0) break;
    if (hold.has(k) || hold.has(baseKey(k)) || pending.has(k)) continue;
    over -= cost(k);
    drop(game, k);
  }
}

/** drop the facing sheets of these units now (e.g. when a scene that showed them closes) */
export function releaseFaces(game: Phaser.Game, keys: Iterable<string>, faces: readonly Facing[] = FACINGS) {
  for (const k of keys) for (const f of faces) {
    const t = faceKey(k, f);
    if (game.textures.exists(t) && !pending.has(t)) drop(game, t);
  }
}

/** every loaded unit texture: side keys and facing keys (`k@f`) */
export const loadedSheets = (game: Phaser.Game) =>
  Object.keys(SPRITES).flatMap(k => [k, ...FACINGS.map(f => faceKey(k, f))]).filter(k => game.textures.exists(k));
