/** sprite sheets load on demand (scenes/sheets.ts); the DOM portraits read one atlas (art/portrait_atlas.py) */
import { describe, expect, test } from 'vitest';
import manifest from '../public/assets/sprites.json';
import atlas from '../src/ui/portraits.json';
import { MINIONS } from '../src/core/data';
import { isCoreSheet } from '../src/scenes/sheets';

const M = manifest as unknown as Record<string, { cell: number; anims: Record<string, unknown> }>;

describe('sprite memory', () => {
  test('the portrait atlas lists every 96 px unit sheet, each once', () => {
    const want = Object.keys(M).filter(k => M[k].cell === atlas.cell && M[k].anims.idle);
    expect(Object.keys(atlas.index).sort()).toEqual(want.sort());
    expect(new Set(Object.values(atlas.index)).size).toBe(want.length);
  });
  test('whatever can appear mid-fight is always in memory; the rest loads per scene', () => {
    for (const m of Object.values(MINIONS)) expect(isCoreSheet(m.sprite)).toBe(true);
    expect(isCoreSheet('fx') && isCoreSheet('fxl')).toBe(true);
    const core = Object.keys(M).filter(isCoreSheet);
    expect(core.length).toBeLessThan(15);
    expect(core.some(k => k.startsWith('b_'))).toBe(false);
  });
});
