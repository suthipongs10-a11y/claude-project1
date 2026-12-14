/**
 * ลานประลองกลาดิเอเตอร์ (core/isoPvp.ts, core/field/duel.ts, game/isoArena.ts): the iso field's PvP form.
 * Deterministic duels, a fair start (mirror image positions, no side advantage over many mirror matches), the time
 * limit's HP-share tiebreak, the offline settle (rating, reward, wager, injuries, never a death), the wager caps,
 * and the lane arena left exactly as it was.
 */
import { describe, expect, it } from 'vitest';
import { ARENA, botSnap, createPvp, partyOfSnap, snapOf } from '../src/core/arena';
import { DT, emptyBonus, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { createDuel, DUEL, duelSpot } from '../src/core/field/duel';
import { FIELD, fieldSimulate, fieldTick } from '../src/core/field/field';
import { attackerFallen, createIsoPvp, ISO_PVP, isoReward, stakeBlock, stakePayout, wagerCap } from '../src/core/isoPvp';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { teamSnap, type Sheet } from '../src/game/arena';
import { applyInjuries, isoFinish, isoHome, isoLog, isoOpponents, isoReplay, isoSave, isoStart } from '../src/game/isoArena';
import { commitRng, heal, newProfile, nextId, rng, toRec, type KnightRec, type Profile } from '../src/game/profile';

const T0 = Date.UTC(2026, 11, 10, 5);
const MIN = 6e4;

function digest(s: BattleState): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time / DT)}/${(h >>> 0).toString(16)}`;
}
function team(tag: string, level: number, rarity: number): PartyMember[] {
  const r = new Rng(seedState('isopvp-' + tag));
  const ids = Array.from({ length: 5 }, () => r.pick(SUMMON_POOL));
  const front = [0, 1], back = [2, 3, 4];
  const out = ids.map((c, i) => ({ knight: rollKnight(r, c, `${tag}${i}`, rarity, level), slot: (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}
function add(p: Profile, classId: string, level = 14, rarity = 2): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  return k;
}
function player(seed = 'isopvp', level = 14): { p: Profile; sheet: Sheet; spare: KnightRec[] } {
  const p = newProfile(seed);
  p.stats.highestFloor = 12;
  p.roster = [];
  p.formation = [null, null, null, null, null];
  const ks = ['K003', 'K001', 'K031', 'K021', 'K062'].map(c => add(p, c, level));
  const spare = ['K019', 'K042', 'K004', 'K064', 'K083'].map(c => add(p, c, level));
  p.res.arenaTicket = 20; p.res.arenaCoin = 400; p.res.gold = 50_000;
  return { p, sheet: ks.map(k => k.uuid), spare };
}

describe('iso PvP: the duel', () => {
  it('is deterministic and every fight ends by the time limit', () => {
    const a = snapOf(team('a', 20, 2)), b = snapOf(team('b', 20, 2));
    const run = (seed: string) => { const s = createIsoPvp(a, b, seed); fieldSimulate(s, 200); return digest(s); };
    const x = run('det-1');
    expect(run('det-1')).toBe(x);
    expect(run('det-2')).not.toBe(x);
    for (let i = 0; i < 6; i++) {
      const s = createIsoPvp(snapOf(team('t' + i, 10 + i * 8, i % 4)), snapOf(team('u' + i, 10 + i * 8, (i + 1) % 4)), 'end-' + i);
      let n = 0;
      while (s.phase !== 'done' && n < (ISO_PVP.fight.limit + 1) / DT) { fieldTick(s); n++; }
      expect(s.phase).toBe('done');
      expect(s.time).toBeLessThanOrEqual(ISO_PVP.fight.limit + DT * 2);
      expect(s.pvp!.end).toMatch(/^(ko|time)$/);
      for (const u of s.units) { expect(u.x).toBeGreaterThanOrEqual(0); expect(u.x).toBeLessThanOrEqual(FIELD.L); expect(u.y).toBeGreaterThanOrEqual(0); expect(u.y).toBeLessThanOrEqual(FIELD.L); }
    }
  }, 60_000);

  it('starts both sides as mirror images: front slots nearer the middle, side A on the left facing SE, side B on the right facing SW', () => {
    const t = team('pos', 20, 2);
    const s = createDuel(t, t, 'pos');
    const c = FIELD.L / 2;
    for (const u of s.units) {
      const twin = s.units.find(v => v.side !== u.side && v.slot === u.slot)!;
      expect(twin.x).toBeCloseTo(u.y, 6);
      expect(twin.y).toBeCloseTo(u.x, 6);
      // screen x is (x - y): side A left of the middle, side B right
      expect(Math.sign(u.x - u.y)).toBe(u.side === 'p' ? -1 : 1);
      expect(u.dir).toBe(u.side === 'p' ? 'SE' : 'SW');
    }
    const dist = (slot: number) => Math.abs(duelSpot(slot)[0] - duelSpot(slot)[1]);
    for (const f of [0, 1]) for (const b of [2, 3, 4]) expect(dist(f)).toBeLessThan(dist(b));
    expect(Math.hypot(duelSpot(0)[0] - c, duelSpot(0)[1] - c)).toBeLessThan(DUEL.back);
  });

  it('gives no side an advantage: mirror matches split about evenly, and swapping sides keeps the stronger team winning', () => {
    let a = 0;
    const N = 200;
    for (let i = 0; i < N; i++) {
      // every match a different team (the 40 teams of 120 matches before PvP round 3 came out at 67.5% there: a
      // few lopsided mirrors repeated three times; 600 mirrors measure 50.3%)
      const t = team('m' + i, 10 + (i % 7) * 6, i % 4);
      const s = createDuel(t, t, 'mirror-' + i);
      fieldSimulate(s, 200);
      if (s.result === 'win') a++;
    }
    // measured over 1000 mirror matches: 48.3 % (round 3: 600 matches 50.3 %, these 200 53.5 %); a sample only has to stay well inside
    expect(a / N).toBeGreaterThan(0.38);
    expect(a / N).toBeLessThan(0.62);
    let same = 0;
    for (let i = 0; i < 30; i++) {
      const x = team('x' + i, 20, 2), y = team('y' + i, 20, 2);
      const s1 = createDuel(x, y, 'swap-' + i), s2 = createDuel(y, x, 'swap-' + i);
      fieldSimulate(s1, 200); fieldSimulate(s2, 200);
      if ((s1.result === 'win') !== (s2.result === 'win')) same++;
    }
    // measured over 200 swaps: 89.5 % before the summoner creatures, 86 % with them, 75.5 % after PvP balance round 2
    // (the per-class tuning brings random teams closer, so more of them are near a coin toss; 600 distinct mirror
    // matches: 51.2 % attacker). A team that wins should keep winning on the other side; the 30 here only have to
    // stay clear of a coin toss (15). PvP balance round 4: 200 swaps 74% (148), these 30 give 18
    expect(same).toBeGreaterThanOrEqual(18);
  }, 120_000);

  it('a time-out is decided on the HP shares left (an exact tie goes to the defender), with rage on both sides', () => {
    const t = team('tb', 30, 3);
    const s = createDuel(t, team('tb2', 30, 3), 'tie', { limit: 6, rageAt: 2 });
    fieldSimulate(s, 30);
    expect(s.pvp!.end).toBe('time');
    expect(s.time).toBeGreaterThanOrEqual(6);
    expect(s.time).toBeLessThan(6 + DT * 2);
    expect(s.result).toBe(s.pvp!.a! > s.pvp!.b! ? 'win' : 'loss');
    expect(s.rage).toBeGreaterThan(0);
    // an exact tie: nobody has struck yet when the clock runs out
    const q = createDuel(t, t, 'tie0', { limit: 0.05 });
    fieldSimulate(q, 5);
    expect(q.pvp!.a).toBe(q.pvp!.b);
    expect(q.result).toBe('loss');
  });

  it('leaves the lane arena untouched (same lane fight before and after iso duels)', () => {
    const a = botSnap('lane-a', 1200), b = botSnap('lane-b', 1250);
    const lane = () => { const s = createPvp(a, b, 'lane-seed'); simulate(s, ARENA.fight.limit + 5); return digest(s); };
    const before = lane();
    const s = createIsoPvp(a, b, 'iso-seed');
    fieldSimulate(s, 200);
    expect(lane()).toBe(before);
    // and the snapshot parties are shared, unchanged
    expect(partyOfSnap(a).length).toBe(5);
  }, 60_000);
});

describe('iso PvP: wagers', () => {
  it('caps the stake by league, tower progress, coins held and fights per day', () => {
    const W = ISO_PVP.wager;
    expect(wagerCap({ league: 0, highestFloor: 12, coins: 1000, wagersToday: 0 })).toBe(20);
    expect(wagerCap({ league: 6, highestFloor: 200, coins: 10_000, wagersToday: 0 })).toBe(120);
    // a new player: the floor term (2 x floor, at least the unlock floor) holds it down
    expect(wagerCap({ league: 6, highestFloor: 12, coins: 10_000, wagersToday: 0 })).toBe(20);
    // never more than a quarter of the coins held, in steps of 5
    expect(wagerCap({ league: 3, highestFloor: 80, coins: 70, wagersToday: 0 })).toBe(15);
    expect(wagerCap({ league: 3, highestFloor: 80, coins: 0, wagersToday: 0 })).toBe(0);
    expect(wagerCap({ league: 3, highestFloor: 80, coins: 1000, wagersToday: W.perDay })).toBe(0);
    expect(stakeBlock(0, 0)).toBeUndefined();
    expect(stakeBlock(25, 20)).toContain('สูงสุด');
    expect(stakeBlock(7, 20)).toContain('ทีละ');
    expect(stakeBlock(-5, 20)).toBeDefined();
    expect(stakeBlock(10, 0)).toBeDefined();
    expect(stakeBlock(20, 20)).toBeUndefined();
    expect(stakePayout(20, true)).toBe(40);
    expect(stakePayout(20, false)).toBe(0);
    expect(isoReward(true, 30).arenaCoin).toBeGreaterThan(isoReward(false, 30).arenaCoin);
  });
});

describe('iso PvP: the offline form', () => {
  it('runs a fight: ticket, wager taken then settled, rating, reward, injuries for who went down, never a death', () => {
    const { p, sheet } = player('off-1');
    const home = isoHome(p, T0);
    expect(home.ok).toBe(true);
    expect(home.view!.rating).toBe(ARENA.rating.start);
    const cap = home.view!.wagerCap;
    expect(cap).toBe(20);
    const opps = isoOpponents(p, false, T0).opps!;
    expect(opps).toHaveLength(3);
    expect(isoStart(p, opps[0].id, sheet, cap + 5, T0).ok).toBe(false);
    const coins0 = p.res.arenaCoin, tickets0 = p.res.arenaTicket, roster0 = p.roster.map(k => k.uuid);
    const st = isoStart(p, opps[0].id, sheet, cap, T0);
    expect(st.ok).toBe(true);
    expect(p.res.arenaCoin).toBe(coins0 - cap);
    expect(p.res.arenaTicket).toBe(tickets0 - 1);
    expect(isoStart(p, opps[1].id, sheet, 0, T0).msg).toContain('ยังไม่จบ');
    // the same fight the screen shows
    const m = st.match!;
    const shown = createIsoPvp(m.att, m.def, m.seed);
    fieldSimulate(shown, 200);
    const fin = isoFinish(p, m.id, T0 + 2 * MIN);
    expect(fin.ok).toBe(true);
    const r = fin.result!;
    expect(r.won).toBe(shown.result === 'win');
    expect(r.payout).toBe(r.won ? cap * 2 : 0);
    expect(p.res.arenaCoin).toBe(coins0 - cap + r.payout + r.reward.arenaCoin);
    expect(p.res.arenaCoin).toBeGreaterThanOrEqual(0);
    expect(r.after).toBe(isoSave(p).rating);
    // injuries: exactly the attacker's knights that went down, nobody dead, nobody gone
    const down = attackerFallen(shown);
    expect(r.injured.map(x => x.uuid).sort()).toEqual([...down].sort());
    for (const k of p.roster) expect(k.life).toBe(down.includes(k.uuid) ? 'injured' : 'healthy');
    expect(p.roster.map(k => k.uuid)).toEqual(roster0);
    expect(p.fallen).toEqual([]);
    expect(p.roster.some(k => k.life === 'fallen' || k.life === 'severe')).toBe(false);
    const log = isoLog(p, T0 + 3 * MIN).rows!;
    expect(log[0]).toMatchObject({ id: m.id, won: r.won, stake: cap, injured: down.length });
    expect(isoReplay(p, m.id, T0 + 3 * MIN).match!.seed).toBe(m.seed);
  }, 60_000);

  it('an injured knight must be treated (the camp heal) before it fights here again', () => {
    const { p, sheet } = player('off-2');
    const k0 = sheet[0]!;
    isoHome(p, T0);
    const opps = isoOpponents(p, false, T0).opps!;
    applyInjuries(p, [k0]);
    expect(p.roster.find(k => k.uuid === k0)!.life).toBe('injured');
    const no = isoStart(p, opps[0].id, sheet, 0, T0);
    expect(no.ok).toBe(false);
    expect(no.msg).toContain('รักษา');
    expect(heal(p, k0).ok).toBe(true);
    expect(isoStart(p, opps[0].id, sheet, 0, T0).ok).toBe(true);
  });

  it('wins pay the stake back doubled and losses keep nothing; balances never go negative; knights are never a stake', () => {
    // a strong team against the lowest offered opponent (wins), a weak team against the highest (losses)
    const strong = player('off-3', 60);
    const weak = player('off-4', 2);
    for (const [who, pick, want] of [[strong, 0, true], [weak, 2, false]] as const) {
      const { p, sheet } = who;
      isoHome(p, T0);
      p.res.arenaCoin = 80;
      const cap = isoHome(p, T0).view!.wagerCap;
      expect(cap).toBe(20);
      const opps = isoOpponents(p, false, T0).opps!;
      const k0 = p.roster.length;
      const m = isoStart(p, opps[pick].id, sheet, cap, T0).match!;
      expect(p.res.arenaCoin).toBe(60);
      const r = isoFinish(p, m.id, T0 + MIN).result!;
      expect(r.won).toBe(want);
      expect(p.res.arenaCoin).toBe(60 + (want ? 40 : 0) + r.reward.arenaCoin);
      expect(p.roster.length).toBe(k0);
    }
    // nothing to stake: refused, the balance stays at zero
    const { p, sheet } = player('off-5');
    isoHome(p, T0);
    p.res.arenaCoin = 0;
    const opps = isoOpponents(p, false, T0).opps!;
    expect(isoStart(p, opps[0].id, sheet, 5, T0).ok).toBe(false);
    expect(p.res.arenaCoin).toBe(0);
  }, 60_000);

  it('an abandoned fight is a loss: the stake is lost, and the knights the real fight hurts are hurt', () => {
    const { p, sheet } = player('off-6');
    isoHome(p, T0);
    const opps = isoOpponents(p, false, T0).opps!;
    const coins = p.res.arenaCoin;
    const m = isoStart(p, opps[1].id, sheet, 10, T0).match!;
    const real = createIsoPvp(m.att, m.def, m.seed);
    fieldSimulate(real, ISO_PVP.fight.limit + 5);
    const hurt = attackerFallen(real);
    isoHome(p, T0 + (ARENA.pendingMin + 1) * MIN);
    const a = isoSave(p);
    expect(a.pending).toBeUndefined();
    expect(a.log[0]).toMatchObject({ abandoned: true, won: false, stake: 10, injured: hurt.length });
    expect(p.res.arenaCoin).toBe(coins - 10);
    expect(p.roster.filter(k => k.life === 'injured').map(k => k.uuid).sort()).toEqual([...hurt].sort());
    // once: healed, the next look does not hurt them again
    for (const k of p.roster) k.life = 'healthy';
    isoHome(p, T0 + (ARENA.pendingMin + 2) * MIN);
    expect(p.roster.every(k => k.life === 'healthy')).toBe(true);
  });

  it('an abandoned fight the real run would have WON pays nothing (no reward, no payout) and counts as a loss, but its injuries land', () => {
    const { p, sheet } = player('off-win');
    isoHome(p, T0);
    const opps = isoOpponents(p, false, T0).opps!;
    let found = false;
    for (let i = 0; i < opps.length && !found; i++) {
      const coins = p.res.arenaCoin, gold = p.res.gold, rating = isoSave(p).rating;
      const m = isoStart(p, opps[i].id, sheet, 10, T0 + i * 1000).match!;
      const real = createIsoPvp(m.att, m.def, m.seed);
      fieldSimulate(real, ISO_PVP.fight.limit + 5);
      if (real.result !== 'win') { isoFinish(p, m.id, T0 + i * 1000 + 500); for (const k of p.roster) k.life = 'healthy'; continue; }
      found = true;
      const hurt = attackerFallen(real);
      isoHome(p, T0 + i * 1000 + (ARENA.pendingMin + 1) * MIN);
      const a = isoSave(p);
      expect(a.log[0]).toMatchObject({ abandoned: true, won: false, stake: 10, injured: hurt.length });
      expect(p.res.arenaCoin).toBe(coins - 10);
      expect(p.res.gold).toBe(gold);
      expect(a.rating).toBeLessThan(rating);
      expect(p.roster.filter(k => k.life === 'injured').map(k => k.uuid).sort()).toEqual([...hurt].sort());
    }
    expect(found).toBe(true);
  });

  it('keeps its own rating and leaves the lane arena save alone, sharing only tickets', () => {
    const { p, sheet } = player('off-7');
    isoHome(p, T0);
    const lane0 = JSON.stringify({ ...p.arena, iso: undefined }), laneRating = p.arena!.rating;
    const opps = isoOpponents(p, false, T0).opps!;
    const m = isoStart(p, opps[0].id, sheet, 0, T0).match!;
    isoFinish(p, m.id, T0 + MIN);
    expect(JSON.stringify({ ...p.arena, iso: undefined })).toBe(lane0);
    expect(p.arena!.rating).toBe(laneRating);
    expect(isoSave(p).rating).not.toBe(ARENA.rating.start);
    expect(teamSnap(p, sheet).m.length).toBe(5);
  });
});
