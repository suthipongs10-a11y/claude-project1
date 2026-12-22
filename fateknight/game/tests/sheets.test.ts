/** sprite sheets load on demand (scenes/sheets.ts); the knights' DOM portraits read one atlas (art/hd_install.py) */
import { describe, expect, test } from 'vitest';
// @ts-ignore -- the game has no @types/node; vitest runs in node
import { existsSync, readFileSync } from 'node:fs';
const readBytes = (u: URL) => readFileSync(u) as Uint8Array;
import manifest from '../public/assets/sprites.json';
import portraitsHd from '../src/ui/portraitsHd.json';
import { ENEMIES, MINIONS } from '../src/core/data';
import { baseKey, faceAnim, faceKey, faceMeta, hasFace, isCoreSheet, packFrames, registerAnims, sheetMeta } from '../src/scenes/sheets';

type Anim = { row: number; frames: number; fps: number; at?: number[]; each?: number[][]; contact?: number };
type Block = { file: string; cell: number; pivot: [number, number]; res?: number; size?: [number, number]; tall?: number; anims: Record<string, Anim> };
const M = manifest as unknown as Record<string, Block & { faces?: Record<'f' | 'b', Block & { yaw: number; tilt: number }> }>;
// the owner's painted bosses (b_new01-60, core/roster.ts) are one sheet each, no front / back facing sheets: tinted when facing away
const PAINTED = (k: string) => /^b_new\d\d$/.test(k);
// the 180 knights: packed high detail side sheets (art/hd_puppet.py); the 47 older foes, bosses and minions (art/enemy_hd.py). No facing sheets
const HD = Object.keys(M).filter(k => M[k].res && k.startsWith('knight_'));
const FOES = Object.keys(M).filter(k => M[k].res && !PAINTED(k) && !k.startsWith('knight_'));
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

describe('facing sheets (docs/ISO_FACINGS.md)', () => {
  test('every unit is drawn from its one high detail side sheet: no front / back sheets left', () => {
    for (const k of Object.keys(M)) expect(hasFace(k, 'f') || hasFace(k, 'b'), k).toBe(false);
    for (const k of Object.keys(M)) if (M[k].anims.idle) expect(M[k].res, k).toBeTruthy();
  });
  test('texture keys resolve to their manifest blocks', () => {
    const k = 'e_bone_guard';
    expect(faceKey(k, 'b')).toBe('e_bone_guard@b');
    expect(faceAnim(k, 'f', 'idle')).toBe('e_bone_guard@f:idle');
    expect(baseKey(faceKey(k, 'f'))).toBe(k);
    expect(sheetMeta(k)).toBe(M[k]);
    expect(faceMeta(k, 'f')).toBeUndefined();
    expect(sheetMeta(faceKey(k, 'f'))).toBeUndefined();
    expect(sheetMeta('nope@f')).toBeUndefined();
  });
  test('animations register as <key>:<anim>, and a short (stale) sheet falls back to frame 0', () => {
    const k = 'e_bone_guard', b = M[k], cols = Math.max(...Object.values(b.anims).map(a => a.frames));
    const full = fakeGame(k, 99 * cols);
    registerAnims(full.game, k);
    expect(Object.keys(full.made).sort()).toEqual(Object.keys(b.anims).map(a => `${k}:${a}`).sort());
    expect(full.made[`${k}:walk`]).toEqual({ start: b.anims.walk.row * cols, end: b.anims.walk.row * cols + b.anims.walk.frames - 1, repeat: -1 });
    const short = fakeGame(k, 2 * cols);
    registerAnims(short.game, k);
    expect(short.made[`${k}:death`]).toEqual({ start: 0, end: 0, repeat: 0 });
    expect(short.made[`${k}:idle`].end).toBe(b.anims.idle.frames - 1);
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
      expect(w * h * 4, k).toBeLessThan(40e6);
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

describe('the older foes, bosses and minions in high detail (art/enemy_hd.py)', () => {
  test('all 47 are packed at two sheet pixels per world pixel, know their height, and keep their walk', () => {
    expect(FOES.length).toBe(47);
    for (const k of FOES) {
      expect(M[k].res, k).toBe(2);
      const boss = k.startsWith('b_');
      expect(M[k].tall! >= (boss ? 80 : 35) && M[k].tall! <= (boss ? 200 : 66), `${k} ${M[k].tall}`).toBe(true);
      expect((M[k].anims.walk as { stride?: number }).stride, k).toBeGreaterThan(0);
      for (const n of ['idle', 'walk', 'attack', 'hit', 'death']) expect(M[k].anims[n], `${k}:${n}`).toBeTruthy();
    }
  });
  test('each file has the size its manifest says and holds every frame box; no texture is too large', () => {
    for (const k of FOES) {
      const m = M[k], [w, h] = webpSize(readBytes(new URL(m.file, SPR)));
      expect([w, h], k).toEqual(m.size);
      expect(w * h * 4, k).toBeLessThan(40e6);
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
  test('a packed sheet that loads at boot gets the frame numbers its animations ask for', () => {
    const m = M.minion_spirit, made = new Set<string>(), cols = Math.max(...Object.values(m.anims).map(a => a.frames));
    packFrames({ add: (n: string) => { made.add(n); return { setTrim: () => undefined }; } } as never, m as never);
    for (const [n, a] of Object.entries(m.anims)) for (let i = 0; i < a.frames; i++) expect(made.has(String(a.row * cols + i)), `${n}:${i}`).toBe(true);
  });
});
