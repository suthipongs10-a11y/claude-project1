/**
 * Walk cadence (presentation only): the walk cycle is played at the rate that keeps a planted foot still on
 * the ground for the unit's actual ground speed (speed / stride = cycles per second), clamped to the sheet's
 * cadence range so a fast unit does not patter and a slow one does not freeze mid-step. Big bosses carry a
 * low range (slow, long, heavy steps). Never feeds back into the simulation.
 */
export interface WalkMeta { frames: number; fps: number; stride?: number; hz?: [number, number] }

/** cycles per second the walk should play at for `speed` sim px/s */
export function walkHz(m: WalkMeta, speed: number): number {
  const [lo, hi] = m.hz ?? [m.fps / m.frames, m.fps / m.frames];
  if (!m.stride || !(speed > 0)) return lo;
  return Math.min(hi, Math.max(lo, speed / m.stride));
}

/** timeScale for the walk animation (its authored fps stays in the anim; this scales it per sprite) */
export function walkTimeScale(m: WalkMeta, speed: number): number {
  return (walkHz(m, speed) * m.frames) / m.fps;
}
