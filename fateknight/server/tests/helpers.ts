import { buildApp } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';
import { priceFloor } from '../src/market.js';
import type { DB } from '../src/db.js';
import type { Profile } from '../src/shared.js';

export async function makeServer(over: Partial<Config> = {}, rate: Partial<Config['rate']> = {}) {
  priceFloor.on = false; // tests of other market rules use small prices; tests/marketFloor.test.ts turns it on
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
  let keyN = 0;
  /** a guest with a fresh online profile, and a command sender that tracks the revision like the client */
  const player = async (opts: { ip?: string; profile?: (p: Profile) => void } = {}) => {
    const ip = opts.ip ?? `10.0.0.${ipN++}`;
    const g = await guest(ip);
    const h = auth(g.token);
    const r = await app.inject({ method: 'POST', url: '/api/v1/state/new', headers: h, payload: {} });
    if (r.statusCode !== 201) throw new Error(`state/new failed: ${r.statusCode} ${r.body}`);
    if (opts.profile) edit(db, g.accountId, opts.profile);
    let rev = (await app.inject({ url: '/api/v1/state', headers: h })).json().rev as number;
    const cmd = async (name: string, args: Record<string, unknown> = {}, o: { key?: string; baseRev?: number } = {}) => {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/cmd', headers: { ...h, 'x-real-ip': ip, 'idempotency-key': o.key ?? `k${Date.now().toString(36)}x${++keyN}` },
        payload: { cmd: name, args, baseRev: o.baseRev ?? rev },
      });
      const body = res.json();
      if (res.statusCode === 200 && typeof body.rev === 'number') rev = body.rev;
      return { status: res.statusCode, body, headers: res.headers };
    };
    const state = async () => { const s = (await app.inject({ url: '/api/v1/state', headers: h })).json(); rev = s.rev; return s as { rev: number; profile: Profile }; };
    return { ...g, h, cmd, state, get rev() { return rev; }, set rev(v: number) { rev = v; }, server: () => serverProfile(db, g.accountId) };
  };
  return { app, db, cfg, guest, auth, player };
}

/** the stored (secret) server profile of an account */
export const serverProfile = (db: DB, account: string) => JSON.parse((db.prepare('SELECT data FROM profiles WHERE account_id = ?').get(account) as { data: string }).data) as Profile;
/** change a stored profile directly (test setup only), bumping its revision */
export function edit(db: DB, account: string, fn: (p: Profile) => void) {
  const row = db.prepare('SELECT rev, data FROM profiles WHERE account_id = ?').get(account) as { rev: number; data: string };
  const p = JSON.parse(row.data) as Profile;
  fn(p);
  db.prepare('UPDATE profiles SET data = ?, rev = rev + 1 WHERE account_id = ?').run(JSON.stringify(p), account);
}
export const signalsOf = (db: DB, account: string, kind?: string) =>
  db.prepare(`SELECT kind, detail FROM signals WHERE account_id = ?${kind ? ' AND kind = ?' : ''}`).all(...(kind ? [account, kind] : [account])) as { kind: string; detail: string }[];
export const ledgerRows = (db: DB, account: string) =>
  db.prepare('SELECT * FROM ledger WHERE account_id = ? ORDER BY id').all(account) as Record<string, unknown>[];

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
