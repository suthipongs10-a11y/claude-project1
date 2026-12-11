import Phaser from 'phaser';
import sigManifest from '../../../public/assets/vfx/sig/sig.json';
import { EMBLEMS, emblemOf } from './emblems';
import { circ, ellipse, HI, LO, MID, ngon, type Op, Pen, poly, quad, rect, ring, star, stroke } from './geo';

/**
 * Skill-signature textures (presentation only), drawn by code once and cached for the whole game:
 *   - 'sig_emblems': one canvas atlas of 64 px cells (16 x 12) holding the knights' emblems, frame name = class id.
 *     A cell is drawn the first time a fight (or the gallery) needs that knight, so a lane fight draws five.
 *   - 'sig_pieces': one canvas atlas of the shape pieces the travel / hit shapes are built from (arrow, saw disc,
 *     thrown blade, shard, spike, petal, feather, chain link, chevron, bar, spear tip, wedge, shield face).
 * Both are greyscale ramps drawn for ADD blend + OVERLAY tint, like the crisp pieces in CrispTex.ts.
 *
 * Painted upgrades: a file listed in public/assets/vfx/sig/sig.json is loaded at boot as `sigp_<name>` and used in
 * place of the code-drawn piece (`<name>` = a piece name, or `emblem_<classId>` for one knight's emblem). See
 * docs/SKILL_FX_SIGNATURES_TH.md.
 */
export const CELL = 64;
const COLS = 16, ROWS = 12;
export const EMBLEM_TEX = 'sig_emblems';
export const PIECE_TEX = 'sig_pieces';

export const PIECES = ['bar', 'tip', 'arrow', 'disc', 'blade', 'shard', 'spike', 'petal', 'feather', 'link', 'chevron', 'wedge', 'hexshield', 'seal'] as const;
export type PieceName = (typeof PIECES)[number];

/** painted files to load at boot: [texture key, url] (sig.json: { name: [w, h] }) */
const PAINTED = sigManifest as unknown as Record<string, [number, number]>;
export const SIG_FILES: [string, string][] = Object.keys(PAINTED).filter(n => /^[a-z]+$/.test(n) || /^emblem_K\d{3}$/.test(n))
  .map(n => [`sigp_${n}`, `assets/vfx/sig/${n}.webp`]);

/** the shape pieces, in the 100 x 100 design box (pieces that travel point to the right) */
const PIECE_OPS: Record<PieceName, () => Op[]> = {
  bar: () => new Pen().M(poly(0, 50, 6, 40, 94, 40, 100, 50, 94, 60, 6, 60)).F(poly(4, 50, 10, 46, 90, 46, 96, 50, 90, 54, 10, 54)).ops,
  tip: () => new Pen().M(poly(0, 28, 100, 50, 0, 72, 14, 50)).F(poly(18, 42, 88, 50, 18, 58, 26, 50)).ops,
  arrow: () => new Pen().M(rect(8, 46, 64, 8)).F(poly(62, 32, 100, 50, 62, 68, 70, 50)).M(poly(0, 34, 22, 46, 22, 54, 0, 66, 8, 50)).ops,
  disc: () => new Pen().F(star(50, 50, 48, 36, 12)).X(circ(50, 50, 14)).M(...ring(50, 50, 26, 6)).ops,
  blade: () => new Pen().F(stroke(quad(50, 44, 26, 20, 4, 40), 16, true), stroke(quad(50, 44, 74, 20, 96, 40), 16, true)).M(circ(50, 48, 9)).ops,
  shard: () => new Pen().F(poly(50, 0, 70, 56, 50, 100, 34, 48)).M(poly(50, 0, 50, 100, 34, 48)).ops,
  spike: () => new Pen().M(poly(50, 0, 72, 100, 28, 100)).F(poly(50, 4, 58, 100, 42, 100)).ops,
  petal: () => new Pen().M([...quad(50, 2, 92, 52, 50, 98), ...quad(50, 98, 8, 52, 50, 2).slice(2)]).F(poly(50, 14, 58, 50, 50, 88, 42, 50)).ops,
  feather: () => new Pen().M([...quad(50, 0, 84, 40, 54, 100), ...quad(54, 100, 20, 46, 50, 0).slice(2)]).X(poly(70, 40, 84, 36, 76, 48), poly(30, 56, 18, 52, 26, 64)).F(rect(48, 8, 5, 92)).ops,
  link: () => new Pen().F(ellipse(50, 50, 46, 26), ellipse(50, 50, 32, 13)).ops,
  chevron: () => new Pen().F(poly(6, 8, 42, 8, 94, 50, 42, 92, 6, 92, 58, 50)).ops,
  wedge: () => new Pen().M(poly(0, 46, 100, 6, 100, 94, 0, 54)).F(poly(0, 49, 100, 30, 100, 70, 0, 51)).ops,
  hexshield: () => new Pen().M(ngon(50, 50, 48, 6), ngon(50, 50, 40, 6)).D(ngon(50, 50, 40, 6)).F(ngon(50, 50, 30, 6), ngon(50, 50, 25, 6)).ops,
  seal: () => new Pen().M(...ring(50, 50, 48, 4)).F(...ring(50, 50, 40, 3)).M(poly(50, 12, 88, 50, 50, 88, 12, 50), poly(50, 18, 82, 50, 50, 82, 18, 50))
    .M(poly(23, 23, 77, 23, 77, 77, 23, 77), poly(28, 28, 72, 28, 72, 72, 28, 72)).F(...ring(50, 50, 10, 3)).ops,
};

/**
 * paint ops into a canvas cell: every part gets a 1 px darker rim (so stacked parts stay apart), cuts erase.
 * `gain` scales the grey tones (emblems are drawn at 0.8 so the OVERLAY tint shows the accent instead of white).
 */
export function paintOps(ctx: CanvasRenderingContext2D, ops: Op[], x: number, y: number, w: number, h = w, gain = 1) {
  const sx = w / 100, sy = h / 100;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.lineJoin = 'round';
  for (const op of ops) {
    ctx.beginPath();
    for (const c of op.c) {
      for (let i = 0; i < c.length; i += 2) { const px = x + c[i] * sx, py = y + c[i + 1] * sy; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath();
    }
    if (op.cut) { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fill('evenodd'); ctx.globalCompositeOperation = 'source-over'; continue; }
    const g = (v: number) => `rgb(${v},${v},${v})`;
    ctx.strokeStyle = g(Math.round(op.tone * 0.42 * gain)); ctx.lineWidth = Math.max(1, w / 48);
    ctx.stroke();
    ctx.fillStyle = g(Math.round(op.tone * gain)); ctx.fill('evenodd');
  }
  ctx.restore();
}

const emblemSlot = (classId: string) => Object.keys(EMBLEMS).indexOf(classId);

/** the texture key + frame an emblem is drawn with (a painted file when one is loaded) */
export function emblemFrame(scene: Phaser.Scene, classId: string): [string, string | undefined] {
  const painted = `sigp_emblem_${classId}`;
  if (scene.textures.exists(painted)) return [painted, undefined];
  return [EMBLEM_TEX, emblemSlot(classId) >= 0 ? classId : '_'];
}
/** the texture key + frame of a piece */
export function pieceFrame(scene: Phaser.Scene, n: PieceName): [string, string | undefined] {
  const painted = `sigp_${n}`;
  return scene.textures.exists(painted) ? [painted, undefined] : [PIECE_TEX, n];
}

/** build the piece atlas (once per game) and draw the emblems of `classIds` that are not drawn yet */
export function ensureSigTextures(scene: Phaser.Scene, classIds: Iterable<string>) {
  const tm = scene.textures;
  if (!tm.exists(PIECE_TEX)) {
    const t = tm.createCanvas(PIECE_TEX, CELL * 8, CELL * 2)!;
    const ctx = t.getContext();
    PIECES.forEach((n, i) => {
      const x = (i % 8) * CELL, y = Math.floor(i / 8) * CELL;
      paintOps(ctx, PIECE_OPS[n](), x + 1, y + 1, CELL - 2);
      t.add(n, 0, x, y, CELL, CELL);
    });
    t.refresh();
    t.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  let t = tm.exists(EMBLEM_TEX) ? (tm.get(EMBLEM_TEX) as Phaser.Textures.CanvasTexture) : undefined;
  if (!t) {
    t = tm.createCanvas(EMBLEM_TEX, CELL * COLS, CELL * ROWS)!;
    t.setFilter(Phaser.Textures.FilterMode.LINEAR);
    // a fallback cell (a plain star) for anything without an emblem
    paintOps(t.getContext(), new Pen().F(star(50, 50, 46, 20, 5)).ops, (COLS - 1) * CELL + 2, (ROWS - 1) * CELL + 2, CELL - 4);
    t.add('_', 0, (COLS - 1) * CELL, (ROWS - 1) * CELL, CELL, CELL);
  }
  let dirty = !t.has('_');
  for (const id of classIds) {
    const i = emblemSlot(id);
    if (i < 0 || t.has(id)) continue;
    const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL;
    paintOps(t.getContext(), emblemOf(id), x + 2, y + 2, CELL - 4, CELL - 4, 0.8);
    t.add(id, 0, x, y, CELL, CELL);
    dirty = true;
  }
  if (dirty || !t.has('_')) t.refresh();
}

/** texture memory the signature atlases take on the GPU (RGBA bytes) */
export const SIG_TEX_BYTES = CELL * COLS * CELL * ROWS * 4 + CELL * 8 * CELL * 2 * 4;
export { HI, LO, MID };
