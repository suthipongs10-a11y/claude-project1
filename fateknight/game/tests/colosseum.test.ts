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
import { bossOf, bossScale, coloBots, coloFee, coloInjured, coloReward, coloResult, COLO_BOSSES, COLOSSEUM, createColosseum, gladiatorId, type ColoMatchInit,
  type Gladiator } from '../src/core/colosseum';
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
function init(seed: string, power = 1500): ColoMatchInit {
  const first = coloBots(seed, power, 1, COLOSSEUM.size, i => `${seed}|you${i}`);
  const others = coloBots(seed, power, COLOSSEUM.size - 1, COLOSSEUM.size, i => `${seed}|b${i}`);
  const gl: Gladiator[] = [{ name: 'ฉัน', kind: 'you', power: first[0].snap.power, snap: first[0].snap },
    ...others.map(o => ({ name: o.name, kind: 'bot' as const, power: o.snap.power, snap: o.snap, rating: o.rating }))];
  return { id: 'c1', seed, gladiators: gl };
}
const play = (m: ColoMatchInit): FieldState => { const s = createColosseum(m); fieldSimulate(s, COLOSSEUM.fight.limit + 5); return s; };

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

  it('the boss is a tower big boss drawn from the seed; all thirty-eight are reachable', () => {
    expect(COLO_BOSSES.length).toBe(38);
    for (const id of COLO_BOSSES) expect(isBigBoss(ENEMIES[id])).toBe(true);
    const seen = new Set(Array.from({ length: 400 }, (_, i) => bossOf(`s${i}`)));
    expect(seen.size).toBeGreaterThan(30);
  });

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
      expect(r.reward).toEqual(coloReward({ survived: r.survived, bossKilled: r.bossKilled, top: r.top === 0 }, 30));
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

describe('colosseum: fee and rewards', () => {
  it('the fee is a multiple of one tower battle\'s gold; rewards depend only on the outcome', () => {
    for (const f of [20, 60, 120]) expect(coloFee(f)).toBeGreaterThan(0);
    expect(Math.abs(coloFee(60) - towerGold(60) * COLOSSEUM.fee)).toBeLessThanOrEqual(3);
    const R = (survived: boolean, bossKilled: boolean, top: boolean) => coloReward({ survived, bossKilled, top }, 60);
    expect(R(true, true, false).arenaCoin).toBe(COLOSSEUM.reward.survive.coin + COLOSSEUM.reward.boss.coin);
    expect(R(true, false, false).arenaCoin).toBe(COLOSSEUM.reward.survive.coin);
    expect(R(true, true, false).gold).toBeGreaterThan(R(true, false, false).gold);
    expect(R(true, false, false).gold).toBeGreaterThan(R(false, false, false).gold);
    expect(R(false, true, false)).toEqual(R(false, false, false));          // the boss dying does nothing for a fallen knight
    expect(R(false, false, true).gold).toBeGreaterThan(R(false, false, false).gold); // top damage pays even if fallen
    expect(R(false, false, false).arenaCoin).toBe(COLOSSEUM.reward.fallen.coin);
    expect(R(false, false, false).gold).toBe(0);
    // the reward has coins and gold only: never shards or crystals
    expect(Object.keys(R(true, true, true)).sort()).toEqual(['arenaCoin', 'gold', 'parts']);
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
    expect(p.res.shards).toBe(shards);
    expect(p.res.crystals).toBe(crystals);
    expect(p.roster).toHaveLength(2);
    expect(p.roster.find(k => k.uuid === knight)!.life).toBe(res.survived ? 'healthy' : 'injured');
    expect(p.roster.every(k => k.life === 'healthy' || k.life === 'injured')).toBe(true);
    // finishing again is refused; the log and the replay hold it
    expect(colosseumFinish(p, m.id, T0 + 4 * 6e4).ok).toBe(false);
    const log = colosseumLog(p, T0 + 5 * 6e4).rows!;
    expect(log[0]).toMatchObject({ id: m.id, survived: res.survived, bossKilled: res.bossKilled, survivors: res.survivors, fee, coin: res.reward.arenaCoin, gold: res.reward.gold });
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
    expect(colosseumStart(p, knight, T0 + DAY).ok).toBe(true);
    // an abandoned fight (never reported) is settled when stale: the fee is gone, no reward, no injury
    const coin = p.res.arenaCoin, g1 = p.res.gold;
    const log = colosseumLog(p, T0 + 2 * DAY).rows!;
    expect(log[0]).toMatchObject({ abandoned: true, survived: false, coin: 0, gold: 0 });
    expect(p.res.arenaCoin).toBe(coin);
    expect(p.res.gold).toBe(g1);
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
