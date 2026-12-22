/** sprite sheets load on demand (scenes/sheets.ts); the DOM portraits read one atlas (art/portrait_atlas.py) */
import { describe, expect, test } from 'vitest';
// @ts-ignore -- the game has no @types/node; vitest runs in node
import { existsSync, readFileSync } from 'node:fs';
const readBytes = (u: URL) => readFileSync(u) as Uint8Array;
import manifest from '../public/assets/sprites.json';
import atlas from '../src/ui/portraits.json';
import portraitsHd from '../src/ui/portraitsHd.json';
import { ENEMIES, MINIONS } from '../src/core/data';
import { baseKey, faceAnim, faceKey, faceMeta, hasFace, isCoreSheet, registerAnims, sheetMeta, sheetUrl } from '../src/scenes/sheets';

type Anim = { row: number; frames: number; fps: number; at?: number[]; each?: number[][]; contact?: number };
type Block = { file: string; cell: number; pivot: [number, number]; res?: number; size?: [number, number]; anims: Record<string, Anim> };
const M = manifest as unknown as Record<string, Block & { faces?: Record<'f' | 'b', Block & { yaw: number; tilt: number }> }>;
// the owner's painted bosses (b_new01-60, core/roster.ts) are one sheet each, no front / back facing sheets: tinted when facing away
const PAINTED = (k: string) => /^b_new\d\d$/.test(k);
const UNITS = Object.keys(M).filter(k => M[k].anims.idle && k !== 'fx' && k !== 'fxl' && !PAINTED(k) && !M[k].res);
// the 180 knights: packed high detail side sheets (art/hd_puppet.py), no facing sheets
const HD = Object.keys(M).filter(k => M[k].res && !PAINTED(k));
const SPR = new URL('../public/assets/', import.meta.url);

/** width/height of a lossless (VP8L) or lossy (VP8 / VP8X) webp, read from its header */
function webpSize(buf: Uint8Array): [number, number] {
  const d = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const fourcc = String.fromCharCode(...buf.slice(12, 16));
  const u24 = (o: number) => d.getUint8(o) | (d.getUint8(o + 1) << 8) | (d.getUint8(o + 2) << 16);
  if (fourcc === 'VP8L') {
    const b = d.getUint32(21, true);
    return [(b & 0x3fff) + 1, ((b >>> 14) & 0x3fff) + 1];
  }
  if (fourcc === 'VP8X') return [u24(24) + 1, u24(27) + 1];
  return [d.getUint16(26, true) & 0x3fff, d.getUint16(28, true) & 0x3fff];
}

/** just enough of Phaser.Game for registerAnims */
function fakeGame(texKey: string, frameCount: number) {
  const made: Record<string, { start: number; end: number; repeat: number }> = {};
  const game = {
    textures: { get: (k: string) => ({ has: (f: string) => k === texKey && Number(f) < frameCount }) },
    anims: {
      exists: (k: string) => k in made,
      generateFrameNumbers: (_k: string, o: { start: number; end: number }) => o,
      create: (c: { key: string; frames: { start: number; end: number }; repeat: number }) => { made[c.key] = { ...c.frames, repeat: c.repeat }; },
    },
  };
  return { game: game as never, made };
}

describe('sprite memory', () => {
  test('the portrait atlas lists every 96 px unit sheet, each once', () => {
    const want = Object.keys(M).filter(k => M[k].cell === atlas.cell && M[k].anims.idle);
    expect(Object.keys(atlas.index).sort()).toEqual(want.sort());
    expect(new Set(Object.values(atlas.index)).size).toBe(want.length);
  });
  test('whatever can appear mid-fight is always in memory; the rest loads per scene', () => {
    // plain minions are always in memory; the summoners' tiered creatures load with the fight that can call them
    // (Creatures.creatureSheets, checked in summonBeasts.test.ts)
    // (a big boss's called beasts, MinionDef.byBoss, load with its fight: checked in bossEnrage.test.ts)
    for (const m of Object.values(MINIONS)) if (!m.tier && !m.byBoss) expect(isCoreSheet(m.sprite), m.sprite).toBe(true);
    expect(Object.values(MINIONS).filter(m => m.tier && m.sprite.startsWith('cr_')).some(m => isCoreSheet(m.sprite))).toBe(false);
    expect(isCoreSheet('fx') && isCoreSheet('fxl')).toBe(true);
    const core = Object.keys(M).filter(isCoreSheet);
    expect(core.length).toBeLessThan(15);
    expect(core.some(k => k.startsWith('b_'))).toBe(false);
    expect(isCoreSheet(faceKey(Object.values(MINIONS)[0].sprite, 'f'))).toBe(false);
  });
});

describe('3/4 facing sheets (docs/ISO_FACINGS.md)', () => {
  const BASIC = ['idle', 'walk', 'attack', 'cast', 'hit', 'death'];
  test('every unit has a front and a back sheet with its basic animations', () => {
    expect(UNITS.length).toBeGreaterThan(20);
    for (const k of UNITS) for (const f of ['f', 'b'] as const) {
      expect(hasFace(k, f), `${k}@${f}`).toBe(true);
      const b = faceMeta(k, f)!;
      expect(b.file).toBe(M[k].file.replace(/\.webp$/, `_${f}.webp`));
      expect(b.pivot?.length).toBe(2);
      for (const a of BASIC) if (M[k].anims[a]) expect(b.anims[a], `${k}@${f}:${a}`).toBeTruthy();
      for (const a of ['stomp', 'roar']) if (M[k].anims[a]) expect(b.anims[a], `${k}@${f}:${a}`).toBeTruthy();
    }
  });
  test('each facing file exists, is sized for its manifest rows, and is versioned by content', () => {
    for (const k of UNITS) for (const f of ['f', 'b'] as const) {
      const b = faceMeta(k, f)!;
      const url = new URL(b.file, SPR);
      expect(existsSync(url), b.file).toBe(true);
      const [w, h] = webpSize(readBytes(url));
      const cols = Math.max(...Object.values(b.anims).map(a => a.frames));
      const rows = Math.max(...Object.values(b.anims).map(a => a.row)) + 1;
      expect([w, h], b.file).toEqual([cols * b.cell, rows * b.cell]);
      expect(sheetUrl(b.file)).toMatch(new RegExp(`^assets/${b.file}\\?v=[0-9a-f]{8}$`));
    }
  });
  test('facing keys resolve to their manifest blocks', () => {
    const k = 'e_bone_guard';
    expect(faceKey(k, 'b')).toBe('e_bone_guard@b');
    expect(faceAnim(k, 'f', 'idle')).toBe('e_bone_guard@f:idle');
    expect(baseKey(faceKey(k, 'f'))).toBe(k);
    expect(sheetMeta(k)).toBe(M[k]);
    expect(sheetMeta(faceKey(k, 'f'))).toBe(M[k].faces!.f);
    expect(sheetMeta('nope@f')).toBeUndefined();
  });
  test('facing animations register as <key>@f:<anim>, and a short (stale) sheet falls back to frame 0', () => {
    const k = 'e_bone_guard', t = faceKey(k, 'f'), b = faceMeta(k, 'f')!;
    const cols = Math.max(...Object.values(b.anims).map(a => a.frames));
    const full = fakeGame(t, 99 * cols);
    registerAnims(full.game, t);
    expect(Object.keys(full.made).sort()).toEqual(Object.keys(b.anims).map(a => faceAnim(k, 'f', a)).sort());
    expect(full.made[faceAnim(k, 'f', 'walk')]).toEqual({ start: b.anims.walk.row * cols, end: b.anims.walk.row * cols + b.anims.walk.frames - 1, repeat: -1 });
    const short = fakeGame(t, 2 * cols);
    registerAnims(short.game, t);
    expect(short.made[faceAnim(k, 'f', 'death')]).toEqual({ start: 0, end: 0, repeat: 0 });
    expect(short.made[faceAnim(k, 'f', 'idle')].end).toBe(b.anims.idle.frames - 1);
  });
});

describe('high detail knight sheets (art/hd_puppet.py)', () => {
  const ROWS: Record<string, [number, number?]> = { idle: [6], walk: [8], attack: [6, 2], hit: [4], guard: [5, 1], death: [6], attack2: [6, 2], skill: [8, 4], cast: [8, 4], ult: [6], victory: [4], kneel: [4], rise: [8], fall: [3] };
  test('all 180 knights have one, with every row, and a portrait', () => {
    expect(HD.length).toBe(180);
    for (const k of HD) {
      expect(k).toMatch(/^knight_k\d{3}_base$/);
      expect(hasFace(k, 'f') || hasFace(k, 'b'), k).toBe(false);
      const shot = M[k].anims.cast?.frames === 6;   // archers cast with their shot
      if (shot) expect(M[k].anims.cast.at, k).toEqual(M[k].anims.attack.at);
      for (const [n, [frames, contact]] of Object.entries(shot ? { ...ROWS, cast: ROWS.attack } : ROWS)) { expect(M[k].anims[n]?.frames, `${k}:${n}`).toBe(frames); expect(M[k].anims[n].contact, `${k}:${n}`).toBe(contact); }
    }
    expect(Object.keys(portraitsHd.index).sort()).toEqual([...HD].sort());
  });
  test('each file has the size its manifest says and holds every frame box; no texture is too large', () => {
    for (const k of HD) {
      const m = M[k], [w, h] = webpSize(readBytes(new URL(m.file, SPR)));
      expect([w, h], k).toEqual(m.size);
      expect(w * h * 4, k).toBeLessThan(20e6);
      expect(Math.max(w, h), k).toBeLessThanOrEqual(4096);
      for (const [n, a] of Object.entries(m.anims)) {
        const [x, y, fw, fh, dx, dy] = a.at!;
        expect(x + fw * a.frames <= w && y + fh <= h, `${k}:${n}`).toBe(true);
        expect(dx >= 0 && dy >= 0 && dx + fw <= m.cell + 2 && dy + fh <= m.cell + 2, `${k}:${n}`).toBe(true);
      }
    }
  });
});

describe('the painted bosses in high detail (art/boss_hd.py)', () => {
  const BOSSES = Object.keys(M).filter(PAINTED);
  test('all 60 are packed sheets made for the size they are drawn at, one screen pixel per sheet pixel', () => {
    expect(BOSSES.length).toBe(60);
    const look: Record<string, number> = {};
    for (const e of Object.values(ENEMIES)) if (PAINTED(e.sprite)) look[e.sprite] = Math.max(look[e.sprite] ?? 0, e.look!.scale);
    for (const k of BOSSES) expect(M[k].res, k).toBeCloseTo(2 * look[k], 3);
  });
  test('each file has the size its manifest says and holds every frame box; no texture is too large', () => {
    for (const k of BOSSES) {
      const m = M[k], [w, h] = webpSize(readBytes(new URL(m.file, SPR)));
      expect([w, h], k).toEqual(m.size);
      expect(w * h * 4, k).toBeLessThan(36e6);
      expect(Math.max(w, h), k).toBeLessThanOrEqual(4096);
      for (const [n, a] of Object.entries(m.anims)) {
        expect(a.each?.length, `${k}:${n}`).toBe(a.frames);
        for (const [x, y, fw, fh, dx, dy] of a.each!) {
          expect(x >= 0 && y >= 0 && x + fw <= w && y + fh <= h, `${k}:${n}`).toBe(true);
          expect(dx >= 0 && dy >= 0 && dx + fw <= m.cell && dy + fh <= m.cell, `${k}:${n}`).toBe(true);
        }
      }
    }
  });
});
