/**
 * The commands the game screens send in online-only mode (skills, awakening, stone exchange, team sheets, the training
 * grounds, the knight lock): exactly the argument shapes game/src/ui sends, and the same end state the offline game
 * functions produce.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { veteran } from './fixtures.js';
import { runToEnd, summarize } from '../src/verify.js';
import { CLASSES, KN, P, RNG, ST, TR } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';
import { trialFamilies } from '../../game/src/core/trials';
import { SUMMON_POOL } from '../../game/src/core/meta';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };
const honest = (s: BattleState) => { const end = summarize(runToEnd(s)); return { result: end.result, time: end.time, units: end.units }; };
const strong = (floor: number) => (p: Profile) => { Object.assign(p, veteran(p.seed, floor)); };
const rec = (p: Profile, id: string, classId: string, rarity = 2, level = 10) => P.toRec(p, KN.rollKnight(new RNG.Rng(RNG.seedState(id)), classId, id, rarity, level));

describe('awakening and the knight lock', () => {
  it('awaken absorbs a duplicate; a locked duplicate is refused until it is unlocked', async () => {
    const { player } = await setup();
    const pl = await player({ profile: p => { p.res.gold = 500_000; p.res.fateStones = 50; p.rosterCap = 40; p.roster.push(rec(p, 'dupA', p.roster[0].classId), rec(p, 'dupB', p.roster[0].classId)); } });
    const main = pl.server().roster[0].uuid;
    expect((await pl.cmd('knightLock', { uuid: 'dupA', locked: true })).body.ok).toBe(true);
    expect(P.knight(pl.server(), 'dupA')!.locked).toBe(true);
    const refused = await pl.cmd('awaken', { uuid: main, mat: 'dupA' });
    expect(refused.body.ok).toBe(false);
    expect(refused.body.ret.msg).toMatch(/ล็อก/);
    expect((await pl.cmd('retire', { uuid: 'dupA' })).body.ok).toBe(false); // a locked knight cannot be retired either
    expect((await pl.cmd('knightLock', { uuid: 'dupA', locked: false })).body.ok).toBe(true);
    const gold = pl.server().res.gold;
    const r = await pl.cmd('awaken', { uuid: main, mat: 'dupA' });
    expect(r.body.ok).toBe(true);
    const sp = pl.server();
    expect(P.knight(sp, main)!.awaken).toBe(1);
    expect(P.knight(sp, 'dupA')).toBeUndefined();
    expect(sp.res.gold).toBeLessThan(gold);
  });

  it('knightLock: a stranger uuid or a bad shape is refused', async () => {
    const { player } = await setup();
    const pl = await player({});
    expect((await pl.cmd('knightLock', { uuid: 'nobody', locked: true })).body.ok).toBe(false);
    expect((await pl.cmd('knightLock', { uuid: pl.server().roster[0].uuid, locked: 'yes' })).status).toBe(400);
  });
});

describe('stone exchange', () => {
  it('exchangeStones gives the same result as the offline function', async () => {
    const { player } = await setup();
    const fams = ST.stoneFamilies().map(f => f.id);
    const pl = await player({ profile: p => { p.stones = { [fams[0]]: 2, [fams[1]]: 1 }; } });
    const give = [fams[0], fams[0], fams[1]];
    const local = P.newProfile('x'); local.stones = { [fams[0]]: 2, [fams[1]]: 1 };
    expect(ST.exchangeStones(local, give, fams[2]).ok).toBe(true);
    expect((await pl.cmd('exchangeStones', { give, target: fams[2] })).body.ok).toBe(true);
    expect(pl.server().stones).toEqual(local.stones);
  });
});

describe('training grounds as the screen drives them', () => {
  it('trainSheet with the scratch result of sheetAfter ends in the state the offline functions produce', async () => {
    const { player } = await setup();
    const pl = await player({ profile: strong(8) });
    const ids = pl.server().roster.map(k => k.uuid);
    // the screen sets sparB first, then moves a knight of sparB over to sparA slot 2
    const edits: [('sparA' | 'sparB' | 'trialTeam'), (q: Profile) => unknown][] = [
      ['sparB', q => TR.setSheet(q, 'sparB', 0, ids[1])],
      ['sparB', q => TR.setSheet(q, 'sparB', 3, ids[2])],
      ['sparA', q => TR.setSheet(q, 'sparA', 2, ids[1])],
      ['sparA', q => { TR.sheetFromFormation(q, 'sparA'); }],
      ['trialTeam', q => { q.train.trialTeam = [null, null, null, null, null]; }],
    ];
    const local = JSON.parse(JSON.stringify(pl.server())) as Profile;
    for (const [sheet, edit] of edits) {
      const slots = TR.sheetAfter(pl.server(), sheet, edit);
      expect((await pl.cmd('trainSheet', { sheet, slots })).body.ok).toBe(true);
      edit(local);
    }
    const sp = pl.server();
    expect(sp.train.sparA).toEqual(local.train.sparA);
    expect(sp.train.sparB).toEqual(local.train.sparB);
    expect(sp.train.trialTeam).toEqual(local.train.trialTeam);
  });

  it('a real spar (token) and a family trial start, are finished with an honest claim, and the pay comes from the server', async () => {
    const { player } = await setup();
    const fam = trialFamilies()[0];
    const classes = Object.values(CLASSES).filter(c => c.family === fam.id && SUMMON_POOL.includes(c.id)).slice(0, 3).map(c => c.id);
    const pl = await player({ profile: p => { strong(30)(p); p.rosterCap = 60; classes.forEach((c, i) => p.roster.push(rec(p, `fam${i}`, c, 2, 30))); p.train.tokens = 3; } });
    const r = pl.server().roster.map(k => k.uuid);
    // spar with a token
    await pl.cmd('trainSheet', { sheet: 'sparA', slots: [r[0], r[1], null, null, null] });
    await pl.cmd('trainSheet', { sheet: 'sparB', slots: [r[2], r[3], null, null, null] });
    expect((await pl.cmd('sparStart', { practice: false })).body.ok).toBe(true);
    expect(pl.server().train.tokens).toBe(2);
    const fin = await pl.cmd('trainingFinish', { claim: honest(pl.server().train.battle!.state) });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.match).toBe(true);
    expect(pl.server().train.battle).toBeUndefined();
    // trial stage 1 with the family team
    const team = [0, 1, 2].map(i => `fam${i}`);
    expect((await pl.cmd('trainSheet', { sheet: 'trialTeam', slots: [team[0], team[1], team[2], null, null] })).body.ok).toBe(true);
    const start = await pl.cmd('trialStart', { family: fam.id, n: 1 });
    expect(start.body.ok).toBe(true);
    expect(pl.server().train.battle?.kind).toBe('trial');
    expect(pl.server().train.trialFamily).toBe(fam.id); // set by the server when the trial starts (the screen never writes it online)
    // dropping it needs no claim and leaves nothing pending
    expect((await pl.cmd('trainingDrop', {})).body.ok).toBe(true);
    expect(pl.server().train.battle).toBeUndefined();
    expect((await pl.cmd('trainingDrop', {})).body.ok).toBe(false);
  });
});

describe('skills through the screen', () => {
  it('skillUpgrade / skillPick / skillReset with the screen argument shapes', async () => {
    const { player } = await setup();
    const tree = Object.keys(CLASSES).find(c => hasTree(c))!;
    const pl = await player({ profile: p => {
      p.res.gold = 2_000_000; p.res.fateStones = 400; p.res.bossCore = 400; p.rosterCap = 40;
      for (const f of ST.stoneFamilies()) p.stones[f.id] = 6;
      p.roster.push(rec(p, 'treeK', tree, 2, 12));
    } });
    expect((await pl.cmd('skillUpgrade', { uuid: 'treeK', track: 's' })).body.ok).toBe(true);
    expect((await pl.cmd('skillUpgrade', { uuid: 'treeK', track: 's' })).body.ok).toBe(true);
    expect((await pl.cmd('skillPick', { uuid: 'treeK', track: 's', node: 3, branch: 'A' })).body.ok).toBe(true);
    expect(P.knight(pl.server(), 'treeK')!.sk).toEqual({ s: { lv: 3, b3: 'A' } });
    expect((await pl.cmd('skillReset', { uuid: 'treeK' })).body.ok).toBe(true);
    expect(P.knight(pl.server(), 'treeK')!.sk?.s?.b3).toBeUndefined();
  });
});
import { hasTree } from '../../game/src/core/skilltree';
