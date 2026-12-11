import { describe, expect, it } from 'vitest';
import {
  applyDelta, ARENA, arenaDay, arenaName, arenaWeek, botSnap, createPvp, dayStart, expected, fightReward, leagueFloor, leagueIx, LEAGUES,
  ratingDeltas, seasonEnd, seasonOf, seasonReward, SHOP, snapPower, softReset, partyOfSnap,
} from '../src/core/arena';
import { DT, simulate, tick, type BattleState } from '../src/core/battle';
import { rollKnight } from '../src/core/knight';
import {
  arenaBoard, arenaDaily, arenaFinish, arenaHome, arenaLog, arenaOpponents, arenaReplay, arenaSave, arenaSeasonClaim, arenaSetDefence,
  arenaShop, arenaStart, giftArena, strongestSheet, teamSnap, type Sheet,
} from '../src/game/arena';
import { commitRng, migrateProfile, newProfile, nextId, rng, toRec, type KnightRec, type Profile } from '../src/game/profile';

const H = 36e5, DAY = 864e5;
/** 2026-12-10 12:00 Thai (05:00Z) */
const T0 = Date.UTC(2026, 11, 10, 5);

function digest(s: BattleState): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time / DT)}/${(h >>> 0).toString(16)}`;
}
function add(p: Profile, classId: string, level = 14, rarity = 2): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  return k;
}
/** an unlocked offline arena player with a five-knight team */
function player(seed = 'arena'): { p: Profile; sheet: Sheet } {
  const p = newProfile(seed);
  p.stats.highestFloor = 12;
  p.roster = [];
  p.formation = [null, null, null, null, null];
  const ks = ['K003', 'K001', 'K031', 'K021', 'K062'].map(c => add(p, c));
  return { p, sheet: ks.map(k => k.uuid) };
}

describe('arena fight (core/arena.ts + BattleState.pvp)', () => {
  it('is deterministic from (attacker snapshot, defender snapshot, seed)', () => {
    const a = botSnap('det-a', 1200), b = botSnap('det-b', 1250);
    const s1 = createPvp(a, b, 'seed-1'); simulate(s1);
    const s2 = createPvp(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), 'seed-1'); simulate(s2);
    expect(digest(s1)).toBe(digest(s2));
    const s3 = createPvp(a, b, 'seed-2'); simulate(s3);
    expect(digest(s3)).not.toBe(digest(s1));
    expect(s1.phase).toBe('done');
    expect(s1.time).toBeLessThanOrEqual(ARENA.fight.limit + DT);
    expect(s1.pvp?.end).toMatch(/ko|time/);
  });

  it('puts the attacker left and the defender mirrored right, no Death\'s Door, rage on both sides', () => {
    const s = createPvp(botSnap('l', 1100), botSnap('r', 1100), 'x');
    expect(s.units.filter(u => u.side === 'p').length).toBe(5);
    expect(s.units.filter(u => u.side === 'e').every(u => u.id.startsWith('e') && u.face === -1 && u.knightUuid?.startsWith('d:'))).toBe(true);
    expect(s.units.every(u => u.ddCharges === 0)).toBe(true);
    expect(s.mirror).toBe(true);
  });

  it('identical teams on both sides come out near even over many seeds (side symmetry sanity)', () => {
    let att = 0;
    const N = 40;
    for (let i = 0; i < N; i++) {
      const t = botSnap('sym' + i, 1000 + (i % 4) * 150);
      const s = createPvp(t, t, 'sym-seed' + i);
      simulate(s);
      if (s.result === 'win') att++;
    }
    // the full measurement (thousands of fights) is `npm run balance -- arena`; this only guards against a gross bias
    expect(att / N).toBeGreaterThan(0.3);
    expect(att / N).toBeLessThan(0.7);
  }, 60000);

  it('time-out: the larger HP share wins; an exact tie goes to the defender', () => {
    // nobody acts: both sides stand untouched until the limit
    const s = createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'timeout');
    for (const u of s.units) u.dummy = true;
    s.time = ARENA.fight.limit - DT / 2;
    tick(s);
    expect(s.phase).toBe('done');
    expect(s.pvp?.end).toBe('time');
    expect(s.pvp?.a).toBe(1);
    expect(s.pvp?.b).toBe(1);
    expect(s.result).toBe('loss');
    expect(s.pvp?.by).toBe('tie');
    // the attacker clearly healthier (beyond PVP_RULES.margin): the attacker wins on HP
    const w = createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'timeout');
    for (const u of w.units) u.dummy = true;
    const hurt = w.units.find(u => u.side === 'e')!;
    hurt.hp -= Math.ceil(hurt.maxHp * 0.5);
    w.time = ARENA.fight.limit - DT / 2;
    tick(w);
    expect(w.result).toBe('win');
    expect(w.pvp!.a!).toBeGreaterThan(w.pvp!.b!);
    expect(w.pvp!.by).toBeUndefined();
  });

  it('both sides falling on the same tick is a tie: the defender keeps it', () => {
    const s = createPvp(botSnap('k1', 1000), botSnap('k2', 1000), 'ko');
    for (const u of s.units) { u.alive = false; u.hp = 0; }
    tick(s);
    expect(s.pvp?.end).toBe('ko');
    expect(s.result).toBe('loss');
  });

  it('uses no more than the time limit and stops on a knock-out', () => {
    const strong = botSnap('st', 2200), weak = botSnap('wk', 700);
    const s = createPvp(strong, weak, 'ko2');
    simulate(s);
    expect(s.result).toBe('win');
    expect(s.pvp?.end).toBe('ko');
    expect(s.pvp?.b).toBe(0);
  });
});

describe('rating and leagues', () => {
  it('Elo with cheap losses for attackers and reduced stakes for defenders', () => {
    expect(expected(1000, 1000)).toBeCloseTo(0.5);
    expect(ratingDeltas(1000, 1000, true)).toEqual({ att: 16, def: -8 });
    expect(ratingDeltas(1000, 1000, false)).toEqual({ att: -5, def: 4 });
    // beating a much stronger player pays more, losing to them costs less
    const up = ratingDeltas(1000, 1400, true), down = ratingDeltas(1000, 1400, false);
    expect(up.att).toBeGreaterThan(25);
    expect(-down.att).toBeLessThanOrEqual(1);
    // a win always moves the rating
    expect(ratingDeltas(2000, 800, true).att).toBe(ARENA.rating.minWin);
  });

  it('a defence result never drops a player below their league floor; an attack can', () => {
    expect(leagueFloor(1260)).toBe(1250);
    expect(applyDelta(1260, -30, true)).toBe(1250);
    expect(applyDelta(1240, -30, true)).toBe(1210);
    expect(applyDelta(1260, -30, false)).toBe(1230);
    expect(applyDelta(5, -30, false)).toBe(0);
    expect(applyDelta(1260, 12, true)).toBe(1272);
  });

  it('leagues by rating; the top league also needs a top rank', () => {
    expect(LEAGUES.map(l => l.th)).toEqual(['ทองแดง', 'เงิน', 'ทอง', 'แพลทินัม', 'เพชร', 'ตำนาน', 'เทพอัศวิน']);
    expect(leagueIx(1000)).toBe(0);
    expect(leagueIx(1100)).toBe(1);
    expect(leagueIx(1849)).toBe(4);
    expect(leagueIx(2500)).toBe(5);
    expect(leagueIx(2500, 3)).toBe(6);
    expect(leagueIx(2500, 999)).toBe(5);
    expect(leagueIx(2000, 1)).toBe(5);
  });

  it('soft reset pulls toward the start rating', () => {
    expect(softReset(1800)).toBe(1400);
    expect(softReset(600)).toBe(800);
    expect(softReset(1000)).toBe(1000);
  });

  it('season rewards: rarity stones only in the top two leagues and never above rarity 5', () => {
    for (let i = 0; i < LEAGUES.length; i++) {
      const r = seasonReward(i);
      if (i < LEAGUES.length - 2) expect(r.rarity).toBeUndefined();
      else expect(r.rarity).toBeLessThanOrEqual(5);
    }
    expect(fightReward(true, 20)).toEqual({ arenaCoin: 20, gold: 95 });
    expect(fightReward(false, 20)).toEqual({ arenaCoin: 6, gold: 0 });
  });
});

describe('arena calendar', () => {
  it('days turn at 06:00 Thai (23:00 UTC), seasons last 28 days, weeks start on Monday', () => {
    const before = Date.UTC(2026, 11, 9, 22, 59), after = Date.UTC(2026, 11, 9, 23, 0);
    expect(arenaDay(after) - arenaDay(before)).toBe(1);
    expect(dayStart(arenaDay(after))).toBe(after);
    expect(seasonOf(dayStart(ARENA.season.epochDay))).toBe(1);
    expect(seasonOf(dayStart(ARENA.season.epochDay + 28) - 1)).toBe(1);
    expect(seasonOf(dayStart(ARENA.season.epochDay + 28))).toBe(2);
    expect(seasonEnd(1)).toBe(dayStart(ARENA.season.epochDay + 28));
    const mon = dayStart(ARENA.season.epochDay + 7 * 50);
    expect(new Date(mon + 7 * H).getUTCDay()).toBe(1);
    expect(arenaWeek(mon) - arenaWeek(mon - 1)).toBe(1);
  });
});

describe('generated opponents', () => {
  it('are deterministic and scale with rating', () => {
    const a = botSnap('same', 1300), b = botSnap('same', 1300);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(arenaName('x')).toBe(arenaName('x'));
    expect(arenaName('x')).toMatch(/[฀-๿]/);
    const lo = botSnap('scale', 800), hi = botSnap('scale', 2000);
    expect(hi.power).toBeGreaterThan(lo.power * 2);
    expect(hi.m[0].k.level).toBeGreaterThan(lo.m[0].k.level);
    expect(snapPower(hi)).toBe(hi.power);
    expect(partyOfSnap(hi).length).toBe(5);
  });
});

describe('offline arena (game/arena.ts)', () => {
  it('is locked before the unlock floor; ?gift=arena opens it and gives a team', () => {
    const p = newProfile('lock');
    expect(arenaHome(p, T0).view!.unlocked).toBe(false);
    expect(arenaOpponents(p, false, T0).ok).toBe(false);
    const before = p.roster.length;
    const g = giftArena(p);
    expect(p.roster.length).toBe(before + 5);
    expect(g.knights.every(k => Object.keys(k.gear).length > 0)).toBe(true);
    const h = arenaHome(p, T0);
    expect(h.view!.unlocked).toBe(true);
    expect(p.res.arenaTicket).toBeGreaterThanOrEqual(10);
  });

  it('tickets: 5 a day, unused ones kept up to 10, spent at the start of an attack', () => {
    const { p, sheet } = player('tix');
    arenaHome(p, T0);
    expect(p.res.arenaTicket).toBe(5);
    arenaHome(p, T0 + DAY);
    expect(p.res.arenaTicket).toBe(10);
    arenaHome(p, T0 + 2 * DAY);
    expect(p.res.arenaTicket).toBe(10);
    const o = arenaOpponents(p, false, T0 + 2 * DAY).opps!;
    expect(o.map(x => x.band)).toEqual(['below', 'near', 'above']);
    const r = arenaStart(p, o[1].id, sheet, T0 + 2 * DAY);
    expect(r.ok).toBe(true);
    expect(p.res.arenaTicket).toBe(9);
    // one attack at a time
    expect(arenaStart(p, o[0].id, sheet, T0 + 2 * DAY).ok).toBe(false);
    p.res.arenaTicket = 0;
    arenaFinish(p, r.match!.id, T0 + 2 * DAY);
    expect(arenaStart(p, o[0].id, sheet, T0 + 2 * DAY).msg).toContain('ตั๋ว');
  });

  it('finishing applies the rating change and the reward, logs it and can be replayed to the same end', () => {
    const { p, sheet } = player('fin');
    arenaHome(p, T0);
    const o = arenaOpponents(p, false, T0).opps!;
    const st = arenaStart(p, o[0].id, sheet, T0);
    const m = st.match!;
    const coins = p.res.arenaCoin, gold = p.res.gold, r0 = arenaSave(p).rating;
    const s = createPvp(m.att, m.def, m.seed); simulate(s);
    const fin = arenaFinish(p, m.id, T0 + 60_000);
    expect(fin.ok).toBe(true);
    expect(fin.result!.won).toBe(s.result === 'win');
    expect(arenaSave(p).rating - r0).toBe(fin.result!.delta);
    expect(p.res.arenaCoin - coins).toBe(fin.result!.reward.arenaCoin);
    expect(p.res.gold - gold).toBe(fin.result!.reward.gold);
    const log = arenaLog(p, T0 + 60_000).rows!;
    expect(log[0].kind).toBe('att');
    const rep = arenaReplay(p, log[0].id, T0 + 60_000).match!;
    const s2 = createPvp(rep.att, rep.def, rep.seed); simulate(s2);
    expect(digest(s2)).toBe(digest(s));
    // a finished match cannot be reported twice
    expect(arenaFinish(p, m.id, T0 + 60_000).ok).toBe(false);
  });

  it('the same opponent at most twice a day', () => {
    const { p, sheet } = player('pair');
    arenaHome(p, T0);
    const o = arenaOpponents(p, false, T0).opps![1];
    for (let i = 0; i < 2; i++) {
      const st = arenaStart(p, o.id, sheet, T0 + i);
      expect(st.ok).toBe(true);
      arenaFinish(p, st.match!.id, T0 + i);
    }
    const again = arenaStart(p, o.id, sheet, T0 + 5);
    expect(again.ok).toBe(false);
    expect(again.msg).toContain('วันละ');
    // refreshing never offers them again today
    for (let i = 0; i < 3; i++) expect(arenaOpponents(p, true, T0 + 10).opps!.some(x => x.id === o.id)).toBe(false);
  });

  it('an attack not reported in time is a loss (no reward), the ticket stays spent', () => {
    const { p, sheet } = player('abandon');
    arenaHome(p, T0);
    const o = arenaOpponents(p, false, T0).opps!;
    const st = arenaStart(p, o[1].id, sheet, T0);
    const r0 = arenaSave(p).rating, coins = p.res.arenaCoin;
    arenaHome(p, T0 + (ARENA.pendingMin + 1) * 60_000);
    expect(arenaSave(p).pending).toBeUndefined();
    expect(arenaSave(p).rating).toBeLessThan(r0);
    expect(p.res.arenaCoin).toBe(coins);
    expect(arenaFinish(p, st.match!.id, T0 + (ARENA.pendingMin + 2) * 60_000).ok).toBe(false);
    expect(arenaReplay(p, st.match!.id, T0 + (ARENA.pendingMin + 2) * 60_000).ok).toBe(false);
  });

  it('refresh: a few free a day, then gold', () => {
    const { p } = player('refresh');
    arenaHome(p, T0);
    p.res.gold = 1000;
    for (let i = 0; i < ARENA.refresh.free; i++) arenaOpponents(p, true, T0);
    expect(p.res.gold).toBe(1000);
    arenaOpponents(p, true, T0);
    expect(p.res.gold).toBe(1000 - ARENA.refresh.gold);
    p.res.gold = 0;
    expect(arenaOpponents(p, true, T0).ok).toBe(false);
    arenaHome(p, T0 + DAY);
    p.res.gold = 100;
    arenaOpponents(p, true, T0 + DAY);
    expect(p.res.gold).toBe(100);
  });

  it('daily chest once a day after a fight', () => {
    const { p, sheet } = player('chest');
    arenaHome(p, T0);
    expect(arenaDaily(p, T0).ok).toBe(false);
    const st = arenaStart(p, arenaOpponents(p, false, T0).opps![0].id, sheet, T0);
    arenaFinish(p, st.match!.id, T0);
    const c = p.res.arenaCoin;
    expect(arenaDaily(p, T0).ok).toBe(true);
    expect(p.res.arenaCoin).toBeGreaterThan(c);
    expect(arenaDaily(p, T0).ok).toBe(false);
    expect(arenaHome(p, T0 + DAY).view!.chestClaimed).toBe(false);
  });

  it('season roll-over: reward by the best league, rating soft reset', () => {
    const { p, sheet } = player('season');
    arenaHome(p, T0);
    const a = arenaSave(p);
    p.res.arenaTicket = 20;
    for (let i = 0; i < ARENA.season.minFights; i++) {
      const o = arenaOpponents(p, true, T0 + i).opps![0];
      const st = arenaStart(p, o.id, sheet, T0 + i);
      arenaFinish(p, st.match!.id, T0 + i);
    }
    a.rating = 1700;
    a.best = leagueIx(1700);
    const next = seasonEnd(a.season) + H;
    const v = arenaHome(p, next).view!;
    expect(v.season).toBe(a.season);
    expect(a.rating).toBe(softReset(1700));
    expect(v.seasonClaim).toEqual({ season: a.season - 1, league: leagueIx(1700) });
    const sh = p.res.shards;
    const c = arenaSeasonClaim(p, next);
    expect(c.ok).toBe(true);
    expect(p.res.shards - sh).toBe(seasonReward(leagueIx(1700)).shards);
    expect(arenaSeasonClaim(p, next).ok).toBe(false);
  });

  it('a season with too few fights pays nothing', () => {
    const { p } = player('idle');
    arenaHome(p, T0);
    const s = arenaSave(p).season;
    expect(arenaHome(p, seasonEnd(s) + H).view!.seasonClaim).toBeUndefined();
  });

  it('shop: weekly limits, coins spent, family stone of choice', () => {
    const { p } = player('shop');
    arenaHome(p, T0);
    p.res.arenaCoin = 5000;
    const charm = SHOP.find(x => x.id === 'charm')!;
    const c0 = p.res.smithCharm;
    expect(arenaShop(p, 'charm', undefined, T0).ok).toBe(true);
    expect(p.res.smithCharm).toBe(c0 + 1);
    expect(p.res.arenaCoin).toBe(5000 - charm.price);
    expect(arenaShop(p, 'charm', undefined, T0).ok).toBe(false);
    expect(arenaShop(p, 'stone', undefined, T0).ok).toBe(false);
    expect(arenaShop(p, 'stone', 'martial', T0).ok).toBe(true);
    expect(p.stones.martial).toBe(1);
    expect(arenaShop(p, 'nope', undefined, T0).ok).toBe(false);
    // next week the limit is back
    expect(arenaShop(p, 'charm', undefined, T0 + 7 * DAY).ok).toBe(true);
    p.res.arenaCoin = 10;
    expect(arenaShop(p, 'gold', undefined, T0 + 7 * DAY).msg).toContain('ไม่พอ');
  });

  it('defence: defaults to the strongest team, a set defence is frozen as it was', () => {
    const { p, sheet } = player('def');
    const v = arenaHome(p, T0).view!;
    expect(v.defence.set).toBe(false);
    expect(v.defence.faces.length).toBe(5);
    expect(strongestSheet(p).filter(Boolean).length).toBe(5);
    expect(arenaSetDefence(p, [sheet[0], null, null, null, null], T0).ok).toBe(true);
    const frozen = teamSnap(p, [sheet[0], null, null, null, null]);
    p.roster.find(k => k.uuid === sheet[0])!.level = 60;
    const after = arenaHome(p, T0).view!;
    expect(after.defence.set).toBe(true);
    expect(after.defence.power).toBe(frozen.power);
    expect(arenaSetDefence(p, [null, null, null, null, null], T0).ok).toBe(false);
  });

  it('generated attacks on the defence show up in the log and a lost one can be avenged once', () => {
    const { p, sheet } = player('revenge');
    arenaHome(p, T0 - 12 * H);
    // a weak defence so the generated attackers win
    arenaSetDefence(p, [sheet[4], null, null, null, null], T0 - 12 * H);
    const log = arenaLog(p, T0 + 2 * DAY).rows!;
    const lost = log.find(x => x.kind === 'def' && !x.won);
    expect(lost).toBeDefined();
    expect(lost!.canRevenge).toBe(true);
    const st = arenaStart(p, '', sheet, T0 + 2 * DAY, lost!.id);
    expect(st.ok).toBe(true);
    expect(st.match!.revenge).toBe(true);
    arenaFinish(p, st.match!.id, T0 + 2 * DAY);
    const again = arenaLog(p, T0 + 2 * DAY).rows!.find(x => x.id === lost!.id)!;
    expect(again.revenged).toBe(true);
    expect(again.canRevenge).toBeUndefined();
    expect(arenaStart(p, '', sheet, T0 + 2 * DAY, lost!.id).ok).toBe(false);
  });

  it('leaderboard: top 50 with the player\'s own rank', () => {
    const { p } = player('board');
    const b = arenaBoard(p, T0);
    expect(b.board!.length).toBe(50);
    expect(b.board!.every((r, i) => i === 0 || b.board![i - 1].rating >= r.rating)).toBe(true);
    expect(b.me!.you).toBe(true);
    expect(b.me!.rank).toBe(arenaHome(p, T0).view!.rank);
  });

  it('old saves load: new resources default to 0, the arena is created on first use', () => {
    const p = newProfile('old') as Profile & { res: Record<string, number> };
    delete (p.res as Record<string, number>).arenaCoin;
    delete (p.res as Record<string, number>).arenaTicket;
    delete p.arena;
    const old = JSON.parse(JSON.stringify(p)) as Profile;
    migrateProfile(old);
    expect(old.res.arenaCoin).toBe(0);
    expect(old.res.arenaTicket).toBe(0);
    expect(old.arena).toBeUndefined();
    old.stats.highestFloor = 10;
    const v = arenaHome(old, T0).view!;
    expect(v.rating).toBe(ARENA.rating.start);
    expect(old.res.arenaTicket).toBe(ARENA.tickets.daily);
  });
});
