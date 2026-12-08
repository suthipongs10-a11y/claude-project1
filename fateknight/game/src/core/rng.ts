/**
 * Seedable, serialisable PRNG (sfc32). State is a plain 4-int tuple so it can be
 * stored in save files; resuming restores the exact same sequence (GDD ch.03/22).
 */
export type RngState = [number, number, number, number];

export function seedState(seed: number | string): RngState {
  // xmur3 string hash -> 4 seeds
  const str = String(seed);
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  const next = () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
  const s: RngState = [next(), next(), next(), next()];
  const r = new Rng(s);
  for (let i = 0; i < 12; i++) r.next(); // warm up
  return r.state;
}

export class Rng {
  state: RngState;
  constructor(state: RngState) {
    this.state = [...state] as RngState;
  }
  /** float in [0,1) */
  next(): number {
    let [a, b, c, d] = this.state;
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    this.state = [a, b, c, d];
    return (t >>> 0) / 4294967296;
  }
  int(min: number, maxIncl: number): number {
    return min + Math.floor(this.next() * (maxIncl - min + 1));
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
}
