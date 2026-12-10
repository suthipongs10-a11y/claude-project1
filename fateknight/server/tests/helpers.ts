import { buildApp } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';

export async function makeServer(over: Partial<Config> = {}, rate: Partial<Config['rate']> = {}) {
  const base = loadConfig({ NODE_ENV: 'test', PUBLIC_DIR: '' });
  const cfg: Config = { ...base, ...over, rate: { ...base.rate, ...rate } };
  const { app, db } = await buildApp(cfg);
  await app.ready();
  let ipN = 1;
  /** each guest from its own IP unless told otherwise, so IP rate limits do not interfere */
  const guest = async (ip = `10.0.0.${ipN++}`) => {
    const r = await app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-real-ip': ip } });
    if (r.statusCode !== 201) throw new Error(`guest failed: ${r.statusCode} ${r.body}`);
    return r.json() as { accountId: string; token: string; expiresAt: number };
  };
  const auth = (token: string) => ({ authorization: `Bearer ${token}` });
  return { app, db, cfg, guest, auth };
}

/** the smallest save the validator accepts (mirrors game/src/game/profile.ts newProfile) */
export function profile(over: Record<string, unknown> = {}) {
  return {
    v: 1, seed: 'fk-test', rng: [1, 2, 3, 4], uid: 5,
    res: { gold: 400, shards: 200, crystals: 0, expCrystals: 3, ore: 8, legacy: 0, recallSeals: 1, fateStones: 0, bossCore: 0 },
    roster: [{ uuid: 'k1', classId: 'K003', level: 1 }], rosterCap: 12, items: [], formation: ['k1', null, null, null, null],
    pity: { sinceEpic: 0, sinceLegend: 0 }, research: {}, fallen: [], caches: [],
    stats: { runs: 0, clears: 0, highestFloor: 0, summons: 0, bossFirstClear: false, wipes: 0 },
    train: { tokens: 3, sparA: [], sparB: [], trialTeam: [], trials: {}, fights: 0 },
    ...over,
  };
}
