import { describe, expect, it } from 'vitest';
import manifest from '../public/assets/sprites.json';
import { walkHz, walkTimeScale, type WalkMeta } from '../src/scenes/walkGait';

type Sheet = { anims: Record<string, WalkMeta & { row: number; plant?: number[] }> };
const SHEETS = Object.entries(manifest as unknown as Record<string, Sheet>).filter(([, m]) => m.anims.walk);

describe('walk gait (presentation)', () => {
  it('every walking sheet carries a stride, foot-strike frames and a cadence range', () => {
    expect(SHEETS.length).toBeGreaterThan(200);
    for (const [key, m] of SHEETS) {
      const w = m.anims.walk;
      expect(w.frames, key).toBe(8);
      expect(w.stride, key).toBeGreaterThan(20);
      expect(w.hz?.[0], key).toBeLessThanOrEqual(w.hz![1]);
      for (const f of w.plant ?? []) expect(f, key).toBeLessThan(w.frames);
      expect(w.plant?.length, key).toBeGreaterThan(0);
    }
  });

  it('big bosses step slower and farther than anyone else', () => {
    const get = (k: string) => (manifest as unknown as Record<string, Sheet>)[k].anims.walk;
    const knight = get('knight_k001_base'), boss = get('b_thorn_knight'), beastBoss = get('b_grayfang');
    expect(boss.stride!).toBeGreaterThan(knight.stride! * 1.4);
    expect(boss.hz![1]).toBeLessThan(knight.hz![0]);
    expect(beastBoss.hz![1]).toBeLessThan(knight.hz![0]);
  });

  it('cadence follows ground speed inside the range, so a planted foot does not skate', () => {
    const m: WalkMeta = { frames: 8, fps: 12, stride: 42, hz: [1.3, 1.8] };
    expect(walkHz(m, 63)).toBeCloseTo(1.5);         // in range: exactly speed / stride
    expect(walkHz(m, 10)).toBe(1.3);                // crawling: floor
    expect(walkHz(m, 400)).toBe(1.8);               // sprinting: ceiling, never a patter
    expect(walkTimeScale(m, 63)).toBeCloseTo((1.5 * 8) / 12);
    expect(walkHz({ frames: 6, fps: 14 }, 90)).toBeCloseTo(14 / 6); // old sheets: authored rate
  });
});
