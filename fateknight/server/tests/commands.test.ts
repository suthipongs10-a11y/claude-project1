import { afterEach, describe, expect, it } from 'vitest';
import { edit, ledgerRows, makeServer, signalsOf } from './helpers.js';
import { COMMANDS } from '../src/commands.js';
import { ITEMS, KN, P, RNG, SKT, ST } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };

const rich = (p: Profile) => { p.res.shards = 5000; p.res.gold = 50_000; p.res.ore = 500; p.res.expCrystals = 20; p.res.fateStones = 20; p.res.bossCore = 5; p.rosterCap = 40; };
const newItem = (id: string, slot: 'main' | 'armor' = 'armor', quality = 0) => ITEMS.rollItem(new RNG.Rng(RNG.seedState(id)), id, 5, 'normal', slot, quality as never);

describe('online profile lifecycle', () => {
  it('creates a fresh server-side game once; the view hides the secret seed and the rng', async () => {
    const { app, guest, auth, db } = await setup();
    const g = await guest();
    const h = auth(g.token);
    expect((await app.inject({ url: '/api/v1/state', headers: h })).statusCode).toBe(404);
    const r = await app.inject({ method: 'POST', url: '/api/v1/state/new', headers: h, payload: {} });
    expect(r.statusCode).toBe(201);
    const view = r.json();
    expect(view.rev).toBe(1);
    expect(view.profile.roster).toHaveLength(3);
    expect(view.profile.rng).toEqual([0, 0, 0, 0]);
    const secret = JSON.parse((db.prepare('SELECT data FROM profiles WHERE account_id = ?').get(g.accountId) as { data: string }).data).seed as string;
    expect(secret).toMatch(/^srv-/);
    expect(r.body).not.toContain(secret);
    expect(view.profile.seed).toMatch(/^pub-/);
    expect((await app.inject({ method: 'POST', url: '/api/v1/state/new', headers: h, payload: {} })).statusCode).toBe(409);
    expect((await app.inject({ url: '/api/v1/me', headers: h })).json().online).toEqual({ rev: 1, origin: 'new' });
    expect(ledgerRows(db, g.accountId).map(r => r.cmd)).toEqual(['new']);
  });

  it('a whole-save upload can no longer overwrite an online account', async () => {
    const { app, player } = await setup();
    const pl = await player();
    const put = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: pl.h, payload: { baseRev: 0, schema: 1, data: P.newProfile('x') } });
    expect(put.statusCode).toBe(409);
    expect(put.json().error).toBe('authoritative');
  });
});

describe('commands: happy path, refusal, ledger', () => {
  it('summon x1 / x10 spends shards on the server and returns the pulls', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: rich });
    const r1 = await pl.cmd('summon', { n: 1 });
    expect(r1.status).toBe(200);
    expect(r1.body.ok).toBe(true);
    expect(r1.body.ret.got).toHaveLength(1);
    expect(r1.body.delta.set.res.shards).toBe(4900);
    const r10 = await pl.cmd('summon', { n: 10 });
    expect(r10.body.ret.got).toHaveLength(10);
    const sp = pl.server();
    expect(sp.res.shards).toBe(3900);
    expect(sp.roster).toHaveLength(14);
    const led = ledgerRows(db, pl.accountId).filter(r => r.cmd === 'summon');
    expect(led).toHaveLength(2);
    expect(JSON.parse(led[1].knights_in as string)).toHaveLength(10);
    expect(JSON.parse(led[1].res_before as string).res.shards).toBe(4900);
    expect(JSON.parse(led[1].res_after as string).res.shards).toBe(3900);
  });

  it('insufficient funds: refused by the game rule, nothing changes, the refusal is in the ledger', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { p.res.shards = 50; } });
    const before = pl.rev;
    const r = await pl.cmd('summon', { n: 1 });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toMatch(/หินวิญญาณไม่พอ/);
    expect(r.body.rev).toBe(before);
    expect(pl.server().res.shards).toBe(50);
    const last = ledgerRows(db, pl.accountId).at(-1)!;
    expect(last.ok).toBe(0);
    expect(last.cmd).toBe('summon');
  });

  it('family stone and rarity stone summons', async () => {
    const { player, db } = await setup();
    const pl = await player();
    const fam = ST.stoneFamilies()[0].id;
    expect((await pl.cmd('summonStone', { family: fam })).body.ok).toBe(false);
    edit(db, pl.accountId, p => { p.stones = { [fam]: 2 }; p.rarityStones = { 4: 1 }; });
    await pl.state();
    const s = await pl.cmd('summonStone', { family: fam });
    expect(s.body.ok).toBe(true);
    expect(pl.server().stones[fam]).toBe(1);
    const r = await pl.cmd('summonRarityStone', { rarity: 4 });
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.got[0].knight.rarity).toBe(4);
    expect((await pl.cmd('summonRarityStone', { rarity: 4 })).body.ok).toBe(false);
  });

  it('forge: enhance, salvage, salvageMany, fuse', async () => {
    const { player } = await setup();
    const pl = await player({ profile: p => { rich(p); p.items.push(newItem('ta'), newItem('tb'), newItem('tc'), newItem('td'), newItem('te', 'armor', 0)); } });
    const e = await pl.cmd('enhance', { itemId: 'ta' });
    expect(e.body.ok).toBe(true);
    expect(P.item(pl.server(), 'ta')!.plus).toBe(1);
    const s = await pl.cmd('salvage', { itemId: 'tb' });
    expect(s.body.ok).toBe(true);
    expect(P.item(pl.server(), 'tb')).toBeUndefined();
    // fusion needs 2 materials of the same quality, slot and tier
    const f = await pl.cmd('fuse', { mainId: 'ta', a: 'tc', b: 'td' });
    expect(f.body.ok).toBe(true);
    expect(P.item(pl.server(), 'ta')!.quality).toBe(1);
    expect((await pl.cmd('salvageMany', { ids: ['te', 'nope'] })).body.ok).toBe(false);
    expect((await pl.cmd('salvageMany', { ids: ['te'] })).body.ok).toBe(true);
    // unknown item
    expect((await pl.cmd('enhance', { itemId: 'zzz' })).body.ok).toBe(false);
  });

  it('enhance with no gold is refused', async () => {
    const { player } = await setup();
    const pl = await player({ profile: p => { p.res.gold = 0; p.items.push(newItem('ta')); } });
    const r = await pl.cmd('enhance', { itemId: 'ta' });
    expect(r.body.ok).toBe(false);
    expect(P.item(pl.server(), 'ta')!.plus).toBe(0);
  });

  it('barracks, formation, equip, training, healing, fate, research, retire', async () => {
    const { player } = await setup();
    const pl = await player({ profile: p => { rich(p); p.rosterCap = 12; p.stats.highestFloor = 5; p.res.legacy = 100; p.items.push(newItem('ia')); } });
    const sp = pl.server();
    const [k1, k2, k3] = sp.roster.map(k => k.uuid);
    expect((await pl.cmd('expandBarracks')).body.ok).toBe(true);
    expect(pl.server().rosterCap).toBe(18);
    expect((await pl.cmd('setFormation', { slot: 4, uuid: k1 })).body.ok).toBe(true);
    // saved teams: save the formation, clear a slot, load it back
    expect((await pl.cmd('teamSave', { idx: 0, name: 'ทีมบอส' })).body.ok).toBe(true);
    expect((await pl.cmd('teamSave', { idx: 3 })).body.ok).toBe(false);
    expect((await pl.cmd('teamSave', { idx: 0, name: 'x'.repeat(200) })).status).toBe(400);
    expect((await pl.cmd('setFormation', { slot: 4, uuid: null })).body.ok).toBe(true);
    expect((await pl.cmd('teamLoad', { idx: 0 })).body.ok).toBe(true);
    expect((await pl.cmd('teamDelete', { idx: 0 })).body.ok).toBe(true);
    expect((await pl.cmd('teamLoad', { idx: 0 })).body.ok).toBe(false);
    const eq = await pl.cmd('equip', { uuid: k2, itemId: 'ia' });
    expect(eq.body.ok).toBe(P.knight(sp, k2) ? ITEMS.canEquip(P.knight(sp, k2)!.classId, P.item(sp, 'ia')!) : false);
    expect((await pl.cmd('train', { uuid: k3 })).body.ok).toBe(true);
    expect((await pl.cmd('heal', { uuid: k3 })).body.ok).toBe(false); // not injured
    expect((await pl.cmd('research', { id: 'sword_memory' })).body.ok).toBe(true);
    expect((await pl.cmd('learn', { uuid: k3, node: 'nope' })).body.ok).toBe(false);
    // names that live on Object.prototype are not nodes (they used to pass as a free, broken node)
    for (const node of ['__defineGetter__', 'toLocaleString', 'isPrototypeOf']) expect((await pl.cmd('learn', { uuid: k3, node })).body.ok ?? false).toBe(false);
    expect(P.knight(pl.server(), k3)!.fate.some(n => n.startsWith('__') || n === 'toLocaleString')).toBe(false);
    // free text may not carry the account's alias (it would be stored as the secret seed)
    const alias = (await pl.state()).profile.seed as string;
    expect(alias.startsWith('pub-')).toBe(true);
    expect((await pl.cmd('teamSave', { idx: 1, name: alias })).status).toBe(400);
    expect((await pl.cmd('retire', { uuid: k1 })).body.ok).toBe(true);
    expect(pl.server().roster.map(k => k.uuid)).not.toContain(k1);
  });

  it('skill levels and branches for a knight of the families opened last (K061-K180): upgrade, pick, reset', async () => {
    const { player } = await setup();
    // one knight of each of the twelve later families, and a summoner whose Legendary ultimate is another skill
    const ids = ['K061', 'K075', 'K081', 'K092', 'K101', 'K111', 'K121', 'K131', 'K141', 'K151', 'K161', 'K180'];
    const pl = await player({ profile: p => {
      rich(p); p.rosterCap = 40; p.res.gold = 2_000_000; p.res.fateStones = 400; p.res.bossCore = 400;
      for (const f of ST.stoneFamilies()) p.stones[f.id] = 4;
      ids.forEach((id, i) => p.roster.push(P.toRec(p, KN.rollKnight(new RNG.Rng(RNG.seedState(`late${i}`)), id, `late${i}`, id === 'K111' ? 4 : 2, 12))));
    } });
    for (const [i, id] of ids.entries()) {
      const uuid = `late${i}`;
      for (const t of ['s', 'u'] as const) {
        expect((await pl.cmd('skillUpgrade', { uuid, track: t })).body.ok, `${id} ${t} lv2`).toBe(true);
        expect((await pl.cmd('skillUpgrade', { uuid, track: t })).body.ok, `${id} ${t} lv3`).toBe(true);
        expect((await pl.cmd('skillUpgrade', { uuid, track: t })).body.ok, `${id} ${t} lv4 before the pick`).toBe(false);
        expect((await pl.cmd('skillPick', { uuid, track: t, node: 3, branch: t === 's' ? 'A' : 'B' })).body.ok, `${id} ${t} pick 3`).toBe(true);
        expect((await pl.cmd('skillUpgrade', { uuid, track: t })).body.ok, `${id} ${t} lv4`).toBe(true);
        expect((await pl.cmd('skillUpgrade', { uuid, track: t })).body.ok, `${id} ${t} lv5`).toBe(true);
        expect((await pl.cmd('skillPick', { uuid, track: t, node: 5, branch: 'B' })).body.ok, `${id} ${t} pick 5`).toBe(true);
      }
      const k = P.knight(pl.server(), uuid)!;
      expect(k.sk, id).toEqual({ s: { lv: 5, b3: 'A', b5: 'B' }, u: { lv: 5, b3: 'B', b5: 'B' } });
      // the server's battle uses the branched skills (the Legendary summoner's legend ultimate included)
      const vars = SKT.skillVariants(id, k.sk)!;
      expect(Object.keys(vars).length, id).toBe(id === 'K111' ? 3 : 2);
      expect((await pl.cmd('skillReset', { uuid })).body.ok, `${id} reset`).toBe(true);
      expect(P.knight(pl.server(), uuid)!.sk, id).toEqual({ s: { lv: 5 }, u: { lv: 5 } });
    }
  });

  it('every command in the table rejects bad or extra arguments before touching state', async () => {
    const { player, db } = await setup();
    const pl = await player();
    for (const name of Object.keys(COMMANDS)) {
      const r = await pl.cmd(name, { __proto__x: 1, seed: 'mine' });
      expect(r.status, name).toBe(400);
      expect(r.body.error).toBe('bad_args');
    }
    expect((await pl.cmd('nope', {})).body.error).toBe('unknown_command');
    // prototype keys never reach the game functions (exchangeStones(['__proto__', ...]) would mint a stone)
    expect((await pl.cmd('exchangeStones', { give: ['__proto__', '__proto__', '__proto__'], target: 'x' })).status).toBe(400);
    expect(signalsOf(db, pl.accountId, 'bad_args').length).toBeGreaterThan(10);
  });
});

describe('idempotency and concurrency', () => {
  it('a retried request (same key) returns the stored answer and is applied once', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: rich });
    const base = pl.rev;
    const a = await pl.cmd('summon', { n: 10 }, { key: 'retry-key-1', baseRev: base });
    const b = await pl.cmd('summon', { n: 10 }, { key: 'retry-key-1', baseRev: base });
    expect(b.status).toBe(200);
    expect(b.headers['idempotent-replay']).toBe('true');
    expect(b.body).toEqual(a.body);
    expect(pl.server().res.shards).toBe(4000);
    expect(ledgerRows(db, pl.accountId).filter(r => r.cmd === 'summon')).toHaveLength(1);
    // the same key for a different request is refused
    const c = await pl.cmd('summon', { n: 1 }, { key: 'retry-key-1', baseRev: base });
    expect(c.status).toBe(409);
    expect(c.body.error).toBe('idempotency_conflict');
  });

  it('a stale view (baseRev) is refused with out_of_sync and the current revision', async () => {
    const { player } = await setup();
    const pl = await player({ profile: rich });
    const base = pl.rev;
    await pl.cmd('summon', { n: 1 });
    const r = await pl.cmd('summon', { n: 1 }, { baseRev: base });
    expect(r.status).toBe(409);
    expect(r.body.error).toBe('out_of_sync');
    expect(r.body.rev).toBe(base + 1);
  });

  it('concurrent requests: one wins, the rest are out of sync; never double-spent', async () => {
    const { player } = await setup();
    const pl = await player({ profile: p => { p.res.shards = 1000; p.rosterCap = 40; } });
    const base = pl.rev;
    const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => pl.cmd('summon', { n: 10 }, { key: `conc-${i}-xxxxxxxx`, baseRev: base })));
    expect(rs.filter(r => r.status === 200 && r.body.ok)).toHaveLength(1);
    expect(rs.filter(r => r.status === 409 && r.body.error === 'out_of_sync')).toHaveLength(7);
    expect(pl.server().res.shards).toBe(0);
    // the same request sent twice at once with one key: applied once, both get the same answer
    pl.rev = (await pl.state()).rev;
    const pl2 = await player({ profile: p => { p.res.shards = 1000; p.rosterCap = 40; } });
    const same = await Promise.all([pl2.cmd('summon', { n: 10 }, { key: 'same-key-xyz1' }), pl2.cmd('summon', { n: 10 }, { key: 'same-key-xyz1' })]);
    expect(same[0].body).toEqual(same[1].body);
    expect(pl2.server().res.shards).toBe(0);
  });

  it('per-account command rate limit answers 429 and logs a flood signal', async () => {
    const s = await makeServer({}, { global: 100_000, cmdPerMin: 3 });
    close = () => s.app.close();
    const pl = await s.player();
    const rs = [];
    for (let i = 0; i < 6; i++) rs.push((await pl.cmd('setFormation', { slot: 0, uuid: null })).status);
    expect(rs.filter(x => x === 429).length).toBeGreaterThanOrEqual(2);
    expect(signalsOf(s.db, pl.accountId, 'flood')).toHaveLength(1);
  });
});

describe('RNG is the server\'s', () => {
  it('the client cannot pass a seed; identical command sequences on two accounts give different pulls', async () => {
    const { player } = await setup();
    const a = await player({ profile: rich });
    const b = await player({ profile: rich });
    const ra = await a.cmd('summon', { n: 10 });
    const rb = await b.cmd('summon', { n: 10 });
    const sig = (r: { body: { ret: { got: { knight: { classId: string; rarity: number; rolls: unknown } }[] } } }) => JSON.stringify(r.body.ret.got.map(g => [g.knight.classId, g.knight.rarity, g.knight.rolls]));
    expect(sig(ra)).not.toEqual(sig(rb));
    // a forged rng / seed in the args is refused outright
    expect((await a.cmd('summon', { n: 1, rng: [1, 2, 3, 4] })).status).toBe(400);
  });

  it('the stored rng is replaced from the OS CSPRNG before every command (a leaked state predicts nothing)', async () => {
    const { player } = await setup();
    const pl = await player({ profile: rich });
    const leaked = pl.server().rng;
    // what the next pull would be if the leaked state were used
    const predicted = P.summon({ ...structuredClone(pl.server()), rng: leaked }, 1).got[0].knight;
    const real = (await pl.cmd('summon', { n: 1 })).body.ret.got[0].knight;
    expect([real.classId, real.rolls]).not.toEqual([predicted.classId, predicted.rolls]);
  });
});
