/**
 * สนามโคลอสเซียม (core/colosseum.ts, game/colosseum.ts): ten gladiators on one side against one big boss.
 * Deterministic from (snapshots, seed); the end is the field's own wave end (boss dead / every gladiator down / limit);
 * the boss scales with the gladiators' power; the rewards are fixed by the outcome; the offline flow (gold fee, daily limit,
 * settle, injuries never deaths, abandon forfeits the fee, log, replay). Nothing here touches the shared rules: the pins of every
 * other mode are in their own files and stay as they were.
 */
import { describe, expect, it } from 'vitest';
import { towerGold } from '../src/core/arena';
import { DT } from '../src/core/battle';
import { bossOf, bossScale, coloBots, coloFee, coloInjured, coloReward, coloResult, coloSimulate, coloTick, COLO_BOSSES, COLO_ITEMS, COLO_TIERS, COLOSSEUM, createColosseum, gladiatorId, itemValue, type ColoMatchInit,
  type Gladiator } from '../src/core/colosseum';
import { FIRE_DRAGON, ICE_DRAGON } from '../src/core/dragons';
import { ENEMIES, isBigBoss } from '../src/core/data';
import { fieldSimulate, type FieldState } from '../src/core/field/field';
import { rollKnight } from '../src/core/knight';
import { colosseumFinish, colosseumHome, colosseumLog, colosseumReplay, colosseumStart } from '../src/game/colosseum';
import { commitRng, newProfile, nextId, rng, toRec, type KnightRec, type Profile } from '../src/game/profile';

const T0 = Date.UTC(2026, 11, 10, 5);
const DAY = 864e5;

function digest(s: FieldState): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time / DT)}/${(h >>> 0).toString(16)}`;
}

/** ten generated gladiators round `power` (the first is "the player's") */
function init(seed: string, power = 1500, tier = 1): ColoMatchInit {
  const first = coloBots(seed, power, 1, COLOSSEUM.size, i => `${seed}|you${i}`);
  const others = coloBots(seed, power, COLOSSEUM.size - 1, COLOSSEUM.size, i => `${seed}|b${i}`);
  const gl: Gladiator[] = [{ name: 'ฉัน', kind: 'you', power: first[0].snap.power, snap: first[0].snap },
    ...others.map(o => ({ name: o.name, kind: 'bot' as const, power: o.snap.power, snap: o.snap, rating: o.rating }))];
  return { id: 'c1', seed, gladiators: gl, tier };
}
const play = (m: ColoMatchInit): FieldState => { const s = createColosseum(m); coloSimulate(s, COLOSSEUM.fight.limit + 5); return s; };

function add(p: Profile, classId: string, level = 20, rarity = 2): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  return k;
}
function player(seed = 'colo', level = 20): { p: Profile; knight: string; spare: string } {
  const p = newProfile(seed);
  p.stats.highestFloor = 30;
  p.roster = [];
  p.formation = [null, null, null, null, null];
  const a = add(p, 'K003', level), b = add(p, 'K031', level);
  p.res.arenaCoin = 100; p.res.gold = 100_000;
  return { p, knight: a.uuid, spare: b.uuid };
}

describe('colosseum: the fight', () => {
  it('is deterministic: same snapshots and seed, same fight; another seed, another fight', () => {
    const m = init('det-1');
    expect(digest(play(m))).toBe(digest(play(m)));
    expect(digest(play(init('det-2')))).not.toBe(digest(play(m)));
    expect(bossOf('det-1')).toBe(bossOf('det-1'));
  }, 60_000);

  it('tiers 1-3 draw a tower big boss from the seed (all thirty-eight old ones, no dragon); tier 4 is the Ice Dragon, tier 5 the Fire Dragon', () => {
    expect(COLO_BOSSES.length).toBe(38);
    for (const id of COLO_BOSSES) expect(isBigBoss(ENEMIES[id])).toBe(true);
    expect(COLO_BOSSES).not.toContain(FIRE_DRAGON);
    expect(COLO_BOSSES).not.toContain(ICE_DRAGON);
    for (const t of [1, 2, 3]) {
      const seen = new Set(Array.from({ length: 400 }, (_, i) => bossOf(`s${i}`, t)));
      expect(seen.size).toBeGreaterThan(30);
      expect(seen.has(FIRE_DRAGON) || seen.has(ICE_DRAGON)).toBe(false);
    }
    expect(bossOf('x', 4)).toBe(ICE_DRAGON);
    expect(bossOf('y', 5)).toBe(FIRE_DRAGON);
    expect(createColosseum(init('dr-1', 7000, 4)).units.some(u => u.side === 'e' && u.defId === ICE_DRAGON)).toBe(true);
    expect(createColosseum(init('dr-2', 15000, 5)).units.some(u => u.side === 'e' && u.defId === FIRE_DRAGON)).toBe(true);
  });

  it('the bookkeeping only writes s.colo: the fight is exactly the field\'s own (same state as fieldTick without it)', () => {
    const m = init('book-1', 1500, 2);
    const a = createColosseum(m), b = createColosseum(m);
    delete (b as { colo?: unknown }).colo;
    coloSimulate(a, COLOSSEUM.fight.limit + 5);
    fieldSimulate(b, COLOSSEUM.fight.limit + 5);
    const { colo: _c, ...rest } = a as unknown as Record<string, unknown>;
    expect(JSON.stringify(rest)).toBe(JSON.stringify(b));
    expect(coloTick).toBeTypeOf('function');
  }, 60_000);

  it('ten gladiators on side p (g0..g9, the first the player\'s), the boss and its retinue on side e, inside the limit', () => {
    const m = init('end-1');
    const s = play(m);
    expect(s.phase).toBe('done');
    expect(s.time).toBeLessThanOrEqual(COLOSSEUM.fight.limit + DT * 2);
    expect(s.field.ended).toMatch(/^(clear|wipe|time)$/);
    const gl = s.units.filter(u => u.side === 'p' && !u.minion);
    expect(gl.map(u => u.id).sort()).toEqual(Array.from({ length: 10 }, (_, i) => gladiatorId(i)).sort());
    expect(s.units.some(u => u.side === 'e' && u.boss)).toBe(true);
    expect(s.units.every(u => u.x >= -1 && u.x <= 521 && u.y >= -1 && u.y <= 521)).toBe(true);
  }, 60_000);

  it('the result card reads the end: survivors, the player\'s fate, the boss, one top damage dealer', () => {
    for (const seed of ['res-1', 'res-2', 'res-3', 'res-4']) {
      const m = init(seed, 700);
      const s = play(m);
      const r = coloResult(m, s, 30);
      expect(r.n).toBe(10);
      expect(r.survivors).toBe(s.units.filter(u => u.side === 'p' && !u.minion && u.alive).length);
      expect(r.survived).toBe(s.units.find(u => u.id === 'g0')!.alive);
      expect(r.bossKilled).toBe(s.result === 'win');
      expect(r.end).toBe(r.bossKilled ? 'boss' : s.field.ended === 'time' ? 'time' : 'wipe');
      if (r.end === 'wipe') expect(r.survivors).toBe(0);
      expect(r.rows.every((x, i) => x.dmg <= r.rows[r.top].dmg || i === r.top)).toBe(true);
      expect(r.rows.every(x => x.alive === (x.out === undefined))).toBe(true);
      expect(r.reward).toEqual(coloReward({ survived: r.survived, bossKilled: r.bossKilled, rank: r.rows[0].rank }, 30, 1));
      // only the player's own knight can be injured, and only if it went down
      expect(coloInjured(s).length).toBe(r.survived ? 0 : 1);
    }
  }, 120_000);

  it('the boss grows with the gladiators: more power, more HP and attack; the same numbers for the same powers', () => {
    const lo = bossScale(Array(10).fill(500)), mid = bossScale(Array(10).fill(3000)), hi = bossScale(Array(10).fill(15000));
    expect(mid.hp).toBeGreaterThan(lo.hp);
    expect(hi.hp).toBeGreaterThan(mid.hp);
    expect(mid.atk).toBeGreaterThan(lo.atk);
    expect(bossScale(Array(10).fill(3000))).toEqual(mid);
    // and a fight built from stronger gladiators meets a stronger boss
    const hp = (m: ColoMatchInit) => createColosseum(m).units.find(u => u.side === 'e' && u.boss)!.maxHp;
    const a = init('pw-1', 500), b = init('pw-1', 3000);
    expect(hp(b)).toBeGreaterThan(hp(a));
  });

  it('nothing in the rules uses chance outside the seed, the clock or rendering', () => {
    const files = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> })
      .glob('../src/core/colosseum.ts', { query: '?raw', import: 'default', eager: true });
    const src = Object.values(files)[0];
    expect(src.length).toBeGreaterThan(1000);
    expect(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now|phaser/i);
  });
});

describe('colosseum: role scores', () => {
  it('every gladiator gets a role, a 0..100 score, a rank 1..10 (survivors first) and a Thai reason', () => {
    for (const [seed, tier] of [['rs-1', 1], ['rs-2', 2], ['rs-3', 3]] as const) {
      const m = init(seed, [500, 1500, 3200][tier - 1], tier);
      const s = play(m);
      const r = coloResult(m, s, 60);
      expect(r.rows.map(x => x.rank).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      for (const x of r.rows) {
        expect(['DPS', 'Tank', 'Support', 'Control', 'Hybrid', 'Summon']).toContain(x.role);
        expect(x.score).toBeGreaterThanOrEqual(0);
        expect(x.score).toBeLessThanOrEqual(100);
        expect(x.reason.length).toBeGreaterThan(3);
      }
      const byRank = r.rows.slice().sort((a, b) => a.rank - b.rank);
      let seenFallen = false;
      for (const x of byRank) { if (!x.alive) seenFallen = true; else expect(seenFallen).toBe(false); }
      // the same fight scores the same
      expect(JSON.stringify(coloResult(m, play(m), 60).rows)).toBe(JSON.stringify(r.rows));
      // the counters read something: somebody dealt damage, somebody took some
      expect(r.rows.some(x => x.raw.d > 0)).toBe(true);
      expect(r.rows.some(x => x.raw.t > 0)).toBe(true);
    }
  }, 120_000);
});

describe('colosseum: fee and rewards', () => {
  it('the fee is a multiple of one tower battle\'s gold and rises with the tier; rewards depend only on outcome, tier and rank', () => {
    for (const f of [20, 60, 120]) expect(coloFee(f)).toBeGreaterThan(0);
    for (let t = 1; t < COLO_TIERS; t++) expect(coloFee(60, t + 1)).toBeGreaterThan(coloFee(60, t));
    expect(Math.abs(coloFee(60, 3) - towerGold(60) * COLOSSEUM.tiers[2].fee)).toBeLessThanOrEqual(3);
    const R = (survived: boolean, bossKilled: boolean, rank: number, tier = 2) => coloReward({ survived, bossKilled, rank }, 60, tier);
    // a fallen gladiator gets nothing at all, whatever else happened
    for (const t of [1, 2, 3, 4, 5]) { expect(R(false, true, 1, t)).toEqual({ arenaCoin: 0, gold: 0, items: {}, parts: { survive: false, boss: false, rank: 0, fallen: true } }); }
    for (let t = 1; t <= COLO_TIERS; t++) {
      expect(R(true, true, 9, t).gold).toBeGreaterThan(R(true, false, 9, t).gold);
      expect(itemValue(R(true, true, 9, t).items, R(true, true, 9, t).arenaCoin)).toBeGreaterThan(itemValue(R(true, false, 9, t).items, R(true, false, 9, t).arenaCoin));
      expect(R(true, false, 1, t).gold).toBeGreaterThan(R(true, false, 2, t).gold);
      expect(R(true, false, 2, t).gold).toBeGreaterThan(R(true, false, 3, t).gold);
      expect(R(true, false, 3, t).gold).toBeGreaterThan(R(true, false, 4, t).gold);
      expect(R(true, false, 4, t)).toEqual(R(true, false, 10, t));
      if (t > 1) expect(R(true, false, 5, t).gold).toBeGreaterThan(R(true, false, 5, t - 1).gold);
      // fixed rewards: same inputs, same output
      expect(R(true, true, 2, t)).toEqual(R(true, true, 2, t));
    }
    // items are p.res keys of the allowed kinds only: never shards or crystals, nothing that touches the summon odds
    for (let t = 1; t <= COLO_TIERS; t++) for (const kill of [false, true]) {
      const r = R(true, kill, 1, t);
      expect(Object.keys(r).sort()).toEqual(['arenaCoin', 'gold', 'items', 'parts']);
      for (const k of Object.keys(r.items)) expect(COLO_ITEMS as string[]).toContain(k);
    }
    expect(COLO_ITEMS).toEqual(['fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm']);
  });
});

describe('colosseum: the offline flow', () => {
  it('enters for a gold fee, settles from its own run, injures (never kills), logs, replays', () => {
    const { p, knight } = player();
    expect(colosseumHome(p, T0).view!.unlocked).toBe(true);
    const gold0 = p.res.gold, shards = p.res.shards, crystals = p.res.crystals;
    const fee = coloFee(p.stats.highestFloor);
    const r = colosseumStart(p, knight, T0);
    expect(r.ok).toBe(true);
    expect(p.res.gold).toBe(gold0 - fee);
    const m = r.match!;
    expect(m.gladiators).toHaveLength(10);
    expect(m.gladiators[0].kind).toBe('you');
    for (const g of m.gladiators.slice(1)) {
      expect(g.kind).toBe('bot');
      expect(g.power).toBeGreaterThan(m.gladiators[0].power * 0.55);
      expect(g.power).toBeLessThan(m.gladiators[0].power * 1.5);
    }
    // a second entry while one is pending is refused (and charges nothing)
    expect(colosseumStart(p, knight, T0).ok).toBe(false);
    expect(p.res.gold).toBe(gold0 - fee);
    const s = play(m);
    const coin0 = p.res.arenaCoin;
    const f = colosseumFinish(p, m.id, T0 + 3 * 6e4);
    expect(f.ok).toBe(true);
    const res = f.result!;
    expect(res.survived).toBe(s.units.find(u => u.id === 'g0')!.alive);
    expect(res.fee).toBe(fee);
    expect(p.res.gold).toBe(gold0 - fee + res.reward.gold);
    expect(p.res.arenaCoin - coin0).toBe(res.reward.arenaCoin);
    if (!res.survived) expect(res.reward).toMatchObject({ gold: 0, arenaCoin: 0, items: {} });
    expect(p.res.shards).toBe(shards);
    expect(p.res.crystals).toBe(crystals);
    expect(p.roster).toHaveLength(2);
    expect(p.roster.find(k => k.uuid === knight)!.life).toBe(res.survived ? 'healthy' : 'injured');
    expect(p.roster.every(k => k.life === 'healthy' || k.life === 'injured')).toBe(true);
    // finishing again is refused; the log and the replay hold it
    expect(colosseumFinish(p, m.id, T0 + 4 * 6e4).ok).toBe(false);
    const log = colosseumLog(p, T0 + 5 * 6e4).rows!;
    expect(log[0]).toMatchObject({ id: m.id, tier: 1, survived: res.survived, bossKilled: res.bossKilled, survivors: res.survivors, fee, coin: res.reward.arenaCoin, gold: res.reward.gold, rank: res.rows[0].rank, score: res.rows[0].score });
    for (const k of COLO_ITEMS) expect(p.res[k]).toBe(res.reward.items[k] ?? 0);
    const rp = colosseumReplay(p, m.id, T0 + 5 * 6e4);
    expect(rp.ok).toBe(true);
    expect(digest(play(rp.match!))).toBe(digest(s));
  }, 120_000);

  it(`allows ${COLOSSEUM.perDay} entries a day, a new day resets it; an injured knight, a run or too little gold block`, () => {
    const { p, knight } = player('colo-limit');
    for (let i = 0; i < COLOSSEUM.perDay; i++) {
      const r = colosseumStart(p, knight, T0 + i * 1000);
      expect(r.ok).toBe(true);
      expect(colosseumFinish(p, r.match!.id, T0 + i * 1000 + 500).ok).toBe(true);
      for (const k of p.roster) k.life = 'healthy';
    }
    const gold = p.res.gold;
    const no = colosseumStart(p, knight, T0 + 10_000);
    expect(no.ok).toBe(false);
    expect(no.msg).toContain(String(COLOSSEUM.perDay));
    expect(p.res.gold).toBe(gold);
    expect(colosseumHome(p, T0 + 10_000).view!.fightsToday).toBe(COLOSSEUM.perDay);
    const pend = colosseumStart(p, knight, T0 + DAY).match!;
    // an abandoned fight (never reported) is settled when stale: the fee is gone, no reward, and the knight is hurt exactly
    // as the real fight (run from its snapshots and seed, as colosseumFinish runs it) would have hurt it
    const real = createColosseum(pend);
    coloSimulate(real, COLOSSEUM.fight.limit + 5);
    const hurt = coloInjured(real);
    const coin = p.res.arenaCoin, g1 = p.res.gold;
    const log = colosseumLog(p, T0 + 2 * DAY).rows!;
    expect(log[0]).toMatchObject({ abandoned: true, survived: false, coin: 0, gold: 0, injured: hurt.length > 0 });
    expect(p.res.arenaCoin).toBe(coin);
    expect(p.res.gold).toBe(g1);
    expect(p.roster.filter(k => k.life === 'injured').map(k => k.uuid).sort()).toEqual([...hurt].sort());
    for (const k of p.roster) k.life = 'healthy';
    colosseumLog(p, T0 + 2 * DAY + 1000);
    expect(p.roster.every(k => k.life === 'healthy')).toBe(true);
    // hurt knight / wrong knight / a climb in progress / no gold
    const q = player('colo-block');
    q.p.roster.find(k => k.uuid === q.spare)!.life = 'injured';
    expect(colosseumStart(q.p, q.spare, T0).ok).toBe(false);
    expect(colosseumStart(q.p, 'nobody', T0).ok).toBe(false);
    q.p.res.gold = coloFee(30) - 1;
    expect(colosseumStart(q.p, q.knight, T0).ok).toBe(false);
    expect(q.p.res.gold).toBe(coloFee(30) - 1);
  }, 120_000);
});

describe('colosseum: tiers and unlocking (offline)', () => {
  it('tier 1 is open, the rest are locked until the tier before is survived; the fee and the boss follow the tier', () => {
    const { p, knight } = player('colo-tiers');
    expect(colosseumHome(p, T0).view!.tierOpen).toBe(1);
    const gold = p.res.gold;
    for (const t of [2, 3, 4, 5]) expect(colosseumStart(p, knight, T0, t).ok).toBe(false);
    expect(colosseumStart(p, knight, T0, 0).ok).toBe(false);
    expect(colosseumStart(p, knight, T0, 1.5).ok).toBe(false);
    expect(p.res.gold).toBe(gold);
    // survive a tier-1 fight (any seed that ends with the knight standing) to open tier 2: play until one does
    let opened = false;
    for (let i = 0; i < 6 && !opened; i++) {
      for (const k of p.roster) k.life = 'healthy';
      const day = T0 + i * DAY;
      const r = colosseumStart(p, knight, day, 1);
      expect(r.ok).toBe(true);
      expect(r.match!.tier).toBe(1);
      const f = colosseumFinish(p, r.match!.id, day + 1000);
      expect(f.result!.tier).toBe(1);
      if (f.result!.survived) { opened = true; expect(f.view!.tierOpen).toBe(2); }
      else expect(f.view!.tierOpen).toBe(1);
    }
    if (opened) {
      for (const k of p.roster) k.life = 'healthy';
      const day = T0 + 8 * DAY;
      const r = colosseumStart(p, knight, day, 2);
      expect(r.ok).toBe(true);
      expect(r.match!.tier).toBe(2);
      expect(p.res.gold).toBeLessThan(gold + 1e9);
      expect(colosseumStart(p, knight, day, 3).ok).toBe(false);
    }
  }, 240_000);
});
