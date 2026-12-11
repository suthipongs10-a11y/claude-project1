import { afterEach, describe, expect, it } from 'vitest';
import { ledgerRows, makeServer, serverProfile, signalsOf } from './helpers.js';
import { veteran } from './fixtures.js';
import { checkImport } from '../src/importSave.js';
import { P, Q, T } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000, importPerHour: 1000 }); close = () => s.app.close(); return s; };

/** a believable local save: floor 18, 6 runs, some currencies (as the offline game would leave it) */
function localSave(seed = 'fk-local1'): Profile {
  const p = veteran(seed, 18);
  p.stats.runs = 6; p.stats.clears = 1;
  p.res.gold = 6000; p.res.shards = 900; p.res.crystals = 3; p.res.fateStones = 2;
  return JSON.parse(JSON.stringify(p));
}
const errsOf = (p: unknown) => checkImport(p, 1).errors;

describe('import validation (pure)', () => {
  it('accepts a played save and re-keys it (new secret seed, fresh rng)', () => {
    const p = localSave();
    const r = checkImport(p, 1);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.profile!.seed).toMatch(/^srv-/);
    expect(JSON.stringify(r.profile)).not.toContain('fk-local1');
    expect(r.profile!.rng).not.toEqual(p.rng);
    expect(r.profile!.roster.map(k => k.uuid)).toEqual(p.roster.map(k => k.uuid));
    expect(r.fingerprints).toHaveLength(2);
  });

  it('rejects impossible states', () => {
    const cases: [string, (p: Profile) => void, RegExp][] = [
      ['gold far over progress', p => { p.res.gold = 50_000_000; }, /res\.gold/],
      ['soul crystals over progress', p => { p.res.crystals = 5000; }, /res\.crystals/],
      ['negative ore', p => { p.res.ore = -5; }, /res\.ore/],
      ['unknown class', p => { p.roster[0].classId = 'K999'; }, /unknown class/],
      ['level past cap for progress', p => { p.roster[0].level = 100; }, /level/],
      ['forged stat rolls', p => { p.roster[0].rolls.STR = 3; }, /rolls/],
      ['plus over the cap', p => { p.items[0].plus = 15; }, /plus/],
      ['affix outside its roll', p => { p.items[0].affixes = [{ key: p.items[0].affixes[0]?.key ?? 'STR', value: 9999 } as never]; }, /affix/],
      ['tier deeper than reached', p => { p.items[0].tier = 8; }, /tier/],
      ['gear on two knights', p => { const id = p.items[0].id; p.roster[1].gear = { [p.items[0].slot]: id }; p.roster[0].gear = { [p.items[0].slot]: id }; }, /worn twice|cannot wear/],
      ['floor without clears', p => { p.stats.highestFloor = 60; }, /cleared climbs/],
      ['roster over barracks', p => { p.rosterCap = 12; }, /more knights than barracks/],
      ['fake barracks size', p => { p.rosterCap = 999; }, /barracks size/],
      ['stone hoard', p => { p.stones = { [Object.keys(p.stones)[0] ?? 'x']: 900 }; }, /stones/],
      ['fate points not earned', p => { p.roster[0].level = 1; p.roster[0].fate = ['x1', 'x2']; }, /fate/],
      // what JSON.parse makes of {"__proto__": 1}: an own property, not the prototype
      ['prototype key', p => { p.stones = {}; (p as unknown as { __raw: string }).__raw = JSON.stringify(p).replace('"stones":{}', '"stones":{"__proto__":1}'); }, /stones\.__proto__/],
    ];
    for (const [name, mut, re] of cases) {
      const p = localSave();
      mut(p);
      const raw = (p as unknown as { __raw?: string }).__raw;
      const e = errsOf(raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(p)));
      expect(e.length, name).toBeGreaterThan(0);
      expect(e.join(' | '), name).toMatch(re);
    }
  });

  it('in-flight state must be finished first; unclaimed rewards claimed first; held writs are dropped', () => {
    const p = localSave();
    expect(T.startRun(p, 0)).toBeUndefined();
    expect(errsOf(p)[0]).toMatch(/ปีนหอคอย/);
    const q = localSave('fk-q');
    Q.refreshQuests(q, Date.now());
    const w = Q.questSave(q).board!.writs[0];
    expect(Q.acceptWrit(q, w.id, Date.now()).ok).toBe(true);
    const ok = checkImport(JSON.parse(JSON.stringify(q)), 1);
    expect(ok.ok).toBe(true);
    expect(ok.dropped.writs).toBe(1);
    expect(Q.questSave(ok.profile!).held).toEqual([]);
    Q.questSave(q).held[0].status = 'done';
    expect(errsOf(JSON.parse(JSON.stringify(q)))[0]).toMatch(/ยังไม่รับรางวัล/);
  });

  it('a fresh starting save imports', () => {
    expect(checkImport(JSON.parse(JSON.stringify(P.newProfile('fk-new'))), 1).ok).toBe(true);
  });
});

describe('POST /api/v1/state/import', () => {
  it('imports once into a fresh account, flags it in the ledger, then the account is authoritative', async () => {
    const { app, guest, auth, db } = await setup();
    const g = await guest();
    const h = auth(g.token);
    const save = localSave('fk-route1');
    const r = await app.inject({ method: 'POST', url: '/api/v1/state/import', headers: h, payload: { schema: 1, data: save } });
    expect(r.statusCode).toBe(201);
    const body = r.json();
    expect(body.rev).toBe(1);
    expect(body.profile.res.gold).toBe(6000);
    expect(r.body).not.toContain('fk-route1');
    const led = ledgerRows(db, g.accountId);
    expect(led.map(x => x.cmd)).toEqual(['import']);
    expect(JSON.parse(led[0].res_before as string ?? 'null')).toBeNull();
    expect(serverProfile(db, g.accountId).seed).toMatch(/^srv-/);
    // a second import into the same account, or the same save into another account: refused
    expect((await app.inject({ method: 'POST', url: '/api/v1/state/import', headers: h, payload: { schema: 1, data: save } })).statusCode).toBe(409);
    const g2 = await guest();
    const dup = await app.inject({ method: 'POST', url: '/api/v1/state/import', headers: auth(g2.token), payload: { schema: 1, data: save } });
    expect(dup.statusCode).toBe(409);
    expect(dup.json().error).toBe('already_imported');
    // a copy with a changed seed is still the same knights
    const copy = { ...save, seed: 'fk-renamed' };
    expect((await app.inject({ method: 'POST', url: '/api/v1/state/import', headers: auth((await guest()).token), payload: { schema: 1, data: copy } })).json().error).toBe('already_imported');
    // and the stage-1 whole-save upload cannot touch it any more
    expect((await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 0, schema: 1, data: save } })).statusCode).toBe(409);
  });

  it('a tampered save is rejected with the reason and logged', async () => {
    const { app, guest, auth, db } = await setup();
    const g = await guest();
    const save = localSave('fk-bad');
    save.res.crystals = 99_999;
    const r = await app.inject({ method: 'POST', url: '/api/v1/state/import', headers: auth(g.token), payload: { schema: 1, data: save } });
    expect(r.statusCode).toBe(422);
    expect(r.json().details.join(' ')).toMatch(/crystals/);
    expect(signalsOf(db, g.accountId, 'import_rejected')).toHaveLength(1);
    expect(ledgerRows(db, g.accountId)[0].ok).toBe(0);
    expect((await app.inject({ url: '/api/v1/state', headers: auth(g.token) })).statusCode).toBe(404);
  });
});

describe('import switch', () => {
  it('is refused when the server has it switched off', async () => {
    const s = await makeServer({ allowImport: false });
    close = () => s.app.close();
    const g = await s.guest();
    const r = await s.app.inject({ method: 'POST', url: '/api/v1/state/import', headers: s.auth(g.token), payload: { schema: 1, data: {} } });
    expect(r.statusCode).toBe(403);
    expect(r.json().error).toBe('import_closed');
  });
});
