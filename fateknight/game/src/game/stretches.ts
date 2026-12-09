/** Tower stretches (10 floors each): which encounters, bosses, names and arena each one uses. */
export interface StretchDef { id: string; miniBoss: string; bigBoss: string }
export const STRETCHES: StretchDef[] = [{ id: 'woods', miniBoss: 'F5_BOSS', bigBoss: 'F10_BOSS' }];
export const stretchIndex = (f: number) => Math.floor((Math.max(1, f) - 1) / 10);
export const stretchOf = (f: number): StretchDef => STRETCHES[stretchIndex(f) % STRETCHES.length];
