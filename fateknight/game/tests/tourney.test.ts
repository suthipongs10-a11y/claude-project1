/**
 * งานประลองของราชา (core/tourney.ts, game/tourney.ts): the King's tournament, offline.
 * The calendar's state machine, the bracket (deterministic, the right size, houses to fill, seeds apart), the frozen
 * sign-up snapshot, injuries only from the player's last match (never a death), prizes claimed once and capped,
 * champions and their titles rolling over, the hall of fame.
 */
import { describe, expect, it } from 'vitest';
import { botSnap, snapOf } from '../src/core/arena';
import { fieldSimulate } from '../src/core/field/field';
import { rollKnight } from '../src/core/knight';
import {
  bracketSize, buildBracket, championOf, complete, decide, focusN, houseOf, lastFallen, lastFinishedN, matchSeed, nextMatch, placeOf, PRIZE_CAP, PRIZES,
  prizeFor, refPower, revealAt, revealed, roundName, roundPairs, roundsOf, scaleAt, seedOrder, tidOf, tourneyHouses, tourneyMeta, tourneyState, TOURNEY,
  type MatchRes, type Place, type TEntrant, type Tier,
} from '../src/core/tourney';
import { arenaParty, type Sheet } from '../src/game/arena';
import {
  ME, myHouse, myTitles, payPrize, tourneyClaim, tourneyHome, tourneyMatch, tourneyNormalize, tourneySave, tourneySignup, tourneyView, tourneyWithdraw,
} from '../src/game/tourney';
import { commitRng, newProfile, nextId, rng, toRec, type KnightRec, type Profile } from '../src/game/profile';
import { ISO_PVP } from '../src/core/isoPvp';

const MIN = 6e4, H = 36e5;
// a royal tournament week and a daily one inside it (all times from the schedule itself)
const RN = focusN('royal', Date.UTC(2026, 11, 7, 5));
const RM = tourneyMeta('royal', RN);
const DN = focusN('daily', RM.startAt - 3 * H);
const DM = tourneyMeta('daily', DN);
const play = (s: Parameters<typeof fieldSimulate>[0]) => { fieldSimulate(s, ISO_PVP.fight.limit + 5); return s; };
const thai = (ms: number) => new Date(ms + 7 * H).toISOString().slice(0, 16).replace('T', ' ');

function add(p: Profile, classId: string, level: number, rarity: number): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  return k;
}
function player(seed = 'tourney', level = 20, rarity = 2): { p: Profile; sheet: Sheet; spare: KnightRec[] } {
  const p = newProfile(seed);
  p.stats.highestFloor = 30;
  p.roster = [];
  p.formation = [null, null, null, null, null];
  const ks = ['K003', 'K001', 'K031', 'K021', 'K062'].map(c => add(p, c, level, rarity));
  const spare = ['K019', 'K042'].map(c => add(p, c, level, rarity));
  p.res.arenaTicket = 5; p.res.arenaCoin = 100; p.res.gold = 1000;
  return { p, sheet: ks.map(k => k.uuid), spare };
}
const teamPower = (w: { p: Profile; sheet: Sheet }) => snapOf(arenaParty(w.p, w.sheet)).power;
const people = (n: number, tid: string): TEntrant[] => Array.from({ length: n }, (_, i) => {
  const h = tourneyHouses(tid + '|x', 32)[i % 32];
  return { id: `p${i}`, name: `ผู้เล่น ${i}`, power: h.power, house: h.house, snap: botSnap(h.bot!.key, h.bot!.rating) };
});

describe('tournament calendar', () => {
  it('royal: shown Monday 06:00, sign-up Thursday 06:00 to Saturday 20:45, rounds 21:00-21:40 Thai, then the next week', () => {
    expect(thai(RM.showAt)).toMatch(/06:00$/);
    expect(new Date(RM.showAt + 7 * H).getUTCDay()).toBe(1);
    expect(new Date(RM.openAt + 7 * H).getUTCDay()).toBe(4);
    expect(thai(RM.openAt)).toMatch(/06:00$/);
    expect(new Date(RM.lockAt + 7 * H).getUTCDay()).toBe(6);
    expect(thai(RM.lockAt)).toMatch(/20:45$/);
    expect(thai(RM.startAt)).toMatch(/21:00$/);
    expect(thai(RM.endAt)).toMatch(/21:40$/);
    const st = (t: number) => tourneyState(RM, t);
    expect(st(RM.showAt)).toBe('upcoming');
    expect(st(RM.openAt - 1)).toBe('upcoming');
    expect(st(RM.openAt)).toBe('open');
    expect(st(RM.lockAt - 1)).toBe('open');
    expect(st(RM.lockAt)).toBe('locked');
    expect(st(RM.startAt)).toBe('running');
    expect(st(RM.endAt - 1)).toBe('running');
    expect(st(RM.endAt)).toBe('finished');
    // the focus moves on at the next Monday 06:00, not before
    expect(focusN('royal', RM.endAt + 30 * H)).toBe(RN);
    const next = tourneyMeta('royal', RN + 1);
    expect(next.showAt - RM.showAt).toBe(7 * 24 * H);
    expect(focusN('royal', next.showAt)).toBe(RN + 1);
    expect(focusN('royal', next.showAt - 1)).toBe(RN);
    expect(lastFinishedN('royal', RM.endAt - 1)).toBe(RN - 1);
    expect(lastFinishedN('royal', RM.endAt)).toBe(RN);
    // a 32 bracket shows a round every 10 minutes, the final at the end
    const rounds = roundsOf(32);
    expect(rounds).toBe(5);
    expect(revealAt(RM, rounds, 0)).toBe(RM.startAt);
    expect(revealAt(RM, rounds, 4)).toBe(RM.endAt);
    expect(revealed(RM, rounds, RM.startAt - 1)).toBe(0);
    expect(revealed(RM, rounds, RM.startAt + 10 * MIN)).toBe(2);
    expect(revealed(RM, rounds, RM.endAt)).toBe(5);
    expect([0, 1, 2, 3, 4].map(r => roundName(5, r))).toEqual(['รอบ 32 ทีม', 'รอบ 16 ทีม', 'รอบ 8 ทีม', 'รอบรองชนะเลิศ', 'รอบชิงชนะเลิศ']);
  });

  it('daily: sign-up all day to 19:30, a 16 bracket from 20:10, the final at 20:40; the next day opens at 06:00', () => {
    expect(thai(DM.openAt)).toMatch(/06:00$/);
    expect(thai(DM.lockAt)).toMatch(/19:30$/);
    expect(thai(DM.endAt)).toMatch(/20:40$/);
    expect(thai(revealAt(DM, 4, 0))).toMatch(/20:10$/);
    expect(tourneyState(DM, DM.openAt)).toBe('open');
    expect(tourneyState(DM, DM.endAt + H)).toBe('finished');
    expect(focusN('daily', DM.endAt + 9 * H)).toBe(DN);
    expect(focusN('daily', DM.endAt + 9.5 * H)).toBe(DN + 1);
    expect(tourneyState(tourneyMeta('daily', DN + 1), DM.endAt + 9.5 * H)).toBe('open');
    // Saturday: the daily is over before the royal tournament locks
    expect(DM.endAt).toBeLessThan(RM.lockAt);
  });
});

describe('bracket', () => {
  it('is deterministic, the right size, filled with houses, top seeds apart', () => {
    const tid = tidOf('royal', RN);
    const a = buildBracket(tid, []), b = buildBracket(tid, []);
    expect(a.size).toBe(32);
    expect(a.slots.map(e => e.id)).toEqual(b.slots.map(e => e.id));
    expect(new Set(a.slots.map(e => e.id)).size).toBe(32);
    expect(a.slots.every(e => e.bot && e.name.startsWith('ตระกูล'))).toBe(true);
    // seed 1 and 2 in different halves, powers descending by seed
    const order = seedOrder(32);
    expect(order.indexOf(1) < 16).not.toBe(order.indexOf(2) < 16);
    const bySeed = [...a.slots.keys()].sort((x, y) => order[x] - order[y]).map(i => a.slots[i].power);
    expect(bySeed).toEqual([...bySeed].sort((x, y) => y - x));
    // another tournament draws other houses / strengths
    expect(buildBracket(tidOf('royal', RN + 1), []).slots.map(e => e.id + e.power).join()).not.toBe(a.slots.map(e => e.id + e.power).join());
    // daily: 16, and 32 once more than 16 players sign up; houses fill whatever is left
    const d = tidOf('daily', DN);
    expect(buildBracket(d, []).size).toBe(16);
    expect(buildBracket(d, people(5, d)).slots.filter(e => e.bot).length).toBe(11);
    expect(bracketSize('daily', 16)).toBe(16);
    const big = buildBracket(d, people(17, d));
    expect(big.size).toBe(32);
    expect(big.slots.filter(e => !e.bot).length).toBe(17);
    expect(big.slots.filter(e => e.bot).length).toBe(15);
    expect(buildBracket(d, people(40, d)).slots.filter(e => !e.bot).length).toBe(32);
  });

  it('with real teams, scales the houses around the median real team: weaker to stronger, the strongest on top, never below a legal team', () => {
    const tid = tidOf('royal', RN);
    // the shape: 0.6x .. 1.2x, rising
    expect(scaleAt(0)).toBeCloseTo(0.6);
    expect(scaleAt(1)).toBeCloseTo(1.2);
    for (let u = 0; u < 1; u += 0.05) expect(scaleAt(u + 0.05)).toBeGreaterThanOrEqual(scaleAt(u));
    for (const who of [player('scale-weak', 8, 1), player('scale-mid', 30, 2), player('scale-strong', 70, 4)]) {
      const me: TEntrant = { id: ME, name: 'me', power: teamPower(who), house: houseOf('me'), snap: snapOf(arenaParty(who.p, who.sheet)) };
      const br = buildBracket(tid, [me]);
      expect(JSON.stringify(buildBracket(tid, [me]))).toBe(JSON.stringify(br)); // deterministic
      const houses = br.slots.filter(e => e.bot);
      expect(houses.length).toBe(31);
      expect(new Set(houses.map(e => e.id)).size).toBe(31);
      const m = houses.map(e => e.power / me.power).sort((a, b) => a - b);
      // spread from clearly weaker to stronger (each house's team is measured, so allow a little slack)
      expect(m[0]).toBeGreaterThan(0.45); expect(m[0]).toBeLessThan(0.75);
      expect(m[30]).toBeGreaterThan(1.1); expect(m[30]).toBeLessThan(1.4);
      expect(m[15]).toBeGreaterThan(0.85); expect(m[15]).toBeLessThan(1.1);
      // seeds by power: the top two are houses, the strongest of all
      const order = seedOrder(32);
      const bySeed = [...br.slots.keys()].sort((x, y) => order[x] - order[y]).map(i => br.slots[i]);
      expect(bySeed[0].bot && bySeed[1].bot).toBeTruthy();
      expect(houses.every(e => e.bot!.rating >= TOURNEY.scale.rating[0] && e.bot!.rating <= TOURNEY.scale.rating[1])).toBe(true);
    }
    // a team far weaker than the weakest house there is: every house at the floor rating, still a legal team of five
    const tiny: TEntrant = { ...people(1, tid)[0], power: 50 };
    const low = buildBracket(tid, [tiny]).slots.filter(e => e.bot);
    expect(low.every(e => e.bot!.rating === TOURNEY.scale.rating[0])).toBe(true);
    expect(low.every(e => botSnap(e.bot!.key, e.bot!.rating).m.length === 5)).toBe(true);
    // several real teams: the reference is their median; the same entrants (in order) give the same bracket
    const ps = people(5, tid);
    expect(refPower(ps)).toBe([...ps.map(e => e.power)].sort((a, b) => a - b)[2]);
    expect(refPower(ps.slice(0, 4))).toBe(Math.round(([...ps.slice(0, 4).map(e => e.power)].sort((a, b) => a - b)[1] + [...ps.slice(0, 4).map(e => e.power)].sort((a, b) => a - b)[2]) / 2));
    expect(JSON.stringify(buildBracket(tid, ps))).toBe(JSON.stringify(buildBracket(tid, ps)));
    // and with nobody signed up the houses are the tier's fixed range, as before
    expect(JSON.stringify(buildBracket(tid, []))).toBe(JSON.stringify(buildBracket(tid, [], true)));
  }, 60_000);

  it('decides every match from its seed: the same bracket and the same champion every time; placements add up', () => {
    const tid = tidOf('daily', DN);
    const run = () => { const br = buildBracket(tid, []); const res: MatchRes[][] = []; while (decide(br, res, play)); return { br, res }; };
    const x = run(), y = run();
    expect(complete(x.br, x.res)).toBe(true);
    expect(JSON.stringify(x.res)).toBe(JSON.stringify(y.res));
    expect(championOf(x.br, x.res)!.id).toBe(championOf(y.br, y.res)!.id);
    expect(x.res.map(r => r.length)).toEqual([8, 4, 2, 1]);
    expect(matchSeed(tid, 0, 0)).not.toBe(matchSeed(tid, 0, 1));
    const places = x.br.slots.map((_, i) => placeOf(x.br, x.res, i)!.place);
    const count = (p: Place) => places.filter(q => q === p).length;
    expect([count('champion'), count('final'), count('semi'), count('quarter'), count('r16')]).toEqual([1, 1, 2, 4, 8]);
    // round 1 pairs the winners of neighbouring matches
    const r1 = roundPairs(x.br, x.res, 1)!;
    expect(r1.length).toBe(4);
    expect([0, 1]).toContain(r1[0][0]);
    expect(nextMatch(x.br, x.res)).toBeUndefined();
  }, 60_000);
});

describe('offline tournament', () => {
  it('signs up with 5 healthy knights (royal: one ticket), replaces the team for free, withdraws with a refund; closed outside sign-up', () => {
    const { p, sheet, spare } = player();
    expect(tourneySignup(p, 'royal', sheet, RM.openAt - MIN).ok).toBe(false);
    expect(tourneySignup(p, 'royal', [sheet[0], sheet[1], null, null, null], RM.openAt + H).msg).toMatch(/ครบ 5/);
    p.roster.find(k => k.uuid === sheet[0])!.life = 'injured';
    expect(tourneySignup(p, 'royal', sheet, RM.openAt + H).msg).toMatch(/บาดเจ็บ/);
    p.roster.find(k => k.uuid === sheet[0])!.life = 'healthy';
    const r = tourneySignup(p, 'royal', sheet, RM.openAt + H);
    expect(r.ok).toBe(true);
    expect(p.res.arenaTicket).toBe(4);
    const card = r.view!.cards.find(c => c.tier === 'royal')!;
    expect(card.state).toBe('open');
    expect(card.me?.faces.length).toBe(5);
    expect(tourneySignup(p, 'royal', [spare[0].uuid, ...sheet.slice(1)], RM.openAt + 2 * H).ok).toBe(true);
    expect(p.res.arenaTicket).toBe(4);
    expect(tourneyWithdraw(p, 'royal', RM.openAt + 3 * H).ok).toBe(true);
    expect(p.res.arenaTicket).toBe(5);
    // the daily is free
    expect(tourneySignup(p, 'daily', sheet, DM.openAt + H).ok).toBe(true);
    expect(p.res.arenaTicket).toBe(5);
    expect(tourneySignup(p, 'royal', sheet, RM.lockAt).msg).toBe('ปิดรับสมัครแล้ว');
    expect(tourneyWithdraw(p, 'daily', DM.lockAt + 1).ok).toBe(false);
  });

  it('fights the team as it was signed up: changing the knights after the lock changes nothing', () => {
    const results = (change: boolean) => {
      const { p, sheet, spare } = player('iso-snap', 26, 3);
      tourneySignup(p, 'daily', sheet, DM.openAt + H);
      if (change) {
        // after sign-up: knights trained, one retired, the formation swapped
        for (const k of p.roster) k.level = 1;
        p.roster = p.roster.filter(k => k.uuid !== sheet[4]);
        p.formation = [spare[0].uuid, null, null, null, null];
      }
      tourneyNormalize(p, DM.endAt + MIN);
      const run = tourneySave(p).runs[tidOf('daily', DN)];
      return JSON.stringify({ slots: run.br!.slots.map(e => e.id + e.power), res: run.res, place: run.result?.place });
    };
    expect(results(true)).toBe(results(false));
  }, 60_000);

  it('reveals rounds as time passes, settles once at the end: injuries only from the last match, never a death; prize claimed once', () => {
    const { p, sheet } = player('reveal', 24, 3);
    tourneySignup(p, 'daily', sheet, DM.openAt + H);
    const before = p.roster.map(k => k.uuid).join();
    let v = tourneyHome(p, DM.lockAt + MIN).view!;
    let c = v.cards.find(x => x.tier === 'daily')!;
    expect(c.state).toBe('locked');
    expect(c.bracket!.entrants.filter(e => e.you).length).toBe(1);
    expect(c.bracket!.matches.length).toBe(1);
    expect(c.bracket!.matches[0].every(m => m.w === undefined)).toBe(true);
    expect(tourneyMatch(p, c.tid, 0, 0, DM.lockAt + MIN).ok).toBe(false);
    v = tourneyHome(p, revealAt(DM, 4, 1) + MIN).view!;
    c = v.cards.find(x => x.tier === 'daily')!;
    expect(c.state).toBe('running');
    expect(c.bracket!.revealed).toBe(2);
    expect(c.bracket!.matches[0].every(m => m.w !== undefined)).toBe(true);
    expect(c.bracket!.matches[2]?.every(m => m.w === undefined) ?? true).toBe(true);
    expect(c.result).toBeUndefined();
    expect(p.roster.every(k => k.life === 'healthy')).toBe(true); // nothing applied mid-tournament
    expect(tourneyMatch(p, c.tid, 0, 3, revealAt(DM, 4, 1) + MIN).match?.a.snap.m.length).toBe(5);
    // the end: the result, the injuries of the last match only
    v = tourneyHome(p, DM.endAt + MIN).view!;
    c = v.cards.find(x => x.tier === 'daily')!;
    expect(c.state).toBe('finished');
    const run = tourneySave(p).runs[c.tid];
    const slot = run.br!.slots.findIndex(e => e.id === ME);
    const pl = placeOf(run.br!, run.res, slot)!;
    expect(c.result!.place).toBe(pl.place);
    const fell = lastFallen(run.res, pl.last);
    expect(c.result!.injured.map(k => k.uuid).sort()).toEqual([...fell].sort());
    for (const k of p.roster) expect(k.life).toBe(fell.includes(k.uuid) ? 'injured' : 'healthy');
    expect(p.roster.map(k => k.uuid).join()).toBe(before);
    expect(p.roster.some(k => k.life === 'fallen' || k.life === 'severe')).toBe(false);
    // knights that fell in earlier rounds (and got up for the next one) are not hurt for it
    const earlier = run.res.flatMap((r, ri) => r.flatMap((m, mi) => (ri === pl.last.r && mi === pl.last.i ? [] : [...(m.fa ?? []), ...(m.fb ?? [])])));
    for (const u of earlier.filter(u => !fell.includes(u))) expect(p.roster.find(k => k.uuid === u)?.life ?? 'healthy').toBe('healthy');
    // settled once: coming back does not hurt anyone again
    for (const k of p.roster) k.life = 'healthy';
    tourneyHome(p, DM.endAt + 2 * H);
    expect(p.roster.every(k => k.life === 'healthy')).toBe(true);
    // the prize: once
    const coins = p.res.arenaCoin, gold = p.res.gold, items = p.items.length;
    const cl = tourneyClaim(p, c.tid, DM.endAt + 2 * H);
    expect(cl.ok).toBe(true);
    const prize = prizeFor('daily', pl.place, p.stats.highestFloor);
    expect(p.res.arenaCoin - coins).toBe(prize.arenaCoin);
    expect(p.res.gold - gold).toBe(prize.gold);
    expect(p.items.length - items).toBe(prize.item ? 1 : 0);
    expect(tourneyClaim(p, c.tid, DM.endAt + 3 * H).ok).toBe(false);
    expect(p.res.arenaCoin - coins).toBe(prize.arenaCoin);
  }, 120_000);

  it('keeps an unclaimed result after the tournament moves on, then lets it go once claimed', () => {
    const { p, sheet } = player('later', 20, 2);
    tourneySignup(p, 'daily', sheet, DM.openAt + H);
    const v = tourneyHome(p, DM.endAt + 3 * 24 * H).view!;
    const old = v.cards.find(c => c.tid === tidOf('daily', DN))!;
    expect(old.result).toBeDefined();
    expect(tourneyClaim(p, old.tid, DM.endAt + 3 * 24 * H).ok).toBe(true);
    tourneyHome(p, DM.endAt + 3 * 24 * H + MIN);
    expect(tourneySave(p).runs[old.tid]).toBeUndefined();
  }, 120_000);

  it('prizes are fixed by placement, capped (gold counts the floor up to 80), no top rarity anywhere', () => {
    for (const tier of ['royal', 'daily'] as Tier[]) {
      for (const pl of Object.keys(PRIZES[tier]) as Place[]) {
        const a = prizeFor(tier, pl, 10), b = prizeFor(tier, pl, 5000);
        expect(b.gold).toBe(prizeFor(tier, pl, TOURNEY.prizeFloorCap).gold);
        for (const x of [a, b]) {
          expect(x.arenaCoin).toBeLessThanOrEqual(PRIZE_CAP.arenaCoin);
          expect(x.gold).toBeLessThanOrEqual(PRIZE_CAP.gold);
          expect(x.shards).toBeLessThanOrEqual(PRIZE_CAP.shards);
          expect(x.item ?? 0).toBeLessThanOrEqual(3);
        }
      }
      // better placements never pay less
      const order: Place[] = ['champion', 'final', 'semi', 'quarter', 'r16', 'entry'];
      for (let i = 1; i < order.length; i++) expect(PRIZES[tier][order[i - 1]].coin).toBeGreaterThanOrEqual(PRIZES[tier][order[i]].coin);
    }
    expect(PRIZE_CAP.gold).toBe(8 * (25 + 8 * 80));
    // summon odds and pity untouched by a payout
    const { p } = player('pity');
    const pity = JSON.stringify(p.pity);
    payPrize(p, prizeFor('royal', 'champion', 99), 'k');
    expect(JSON.stringify(p.pity)).toBe(pity);
    expect(p.items.at(-1)!.quality).toBe(3);
  });

  it('crowns a champion at the end; the title rolls over to the next champion of the tier; the hall of fame keeps them', () => {
    // a strong team wins the daily trial and holds the title until the next day's champion. Its bracket is one drawn
    // before the houses were scaled to the field (the tier's fixed range, kept in the save as drawn): such a bracket
    // plays on unchanged (and against the fixed houses this team is far too strong to lose)
    const { p, sheet } = player('champ', 90, 6);
    tourneySignup(p, 'daily', sheet, DM.openAt + H);
    const run = tourneySave(p).runs[tidOf('daily', DN)];
    const old = buildBracket(run.tid, [{ id: ME, name: run.me!.name, power: run.me!.snap.power, house: myHouse(p), snap: run.me!.snap }], true);
    run.br = JSON.parse(JSON.stringify(old)) as typeof old;
    let v = tourneyHome(p, DM.endAt - MIN).view!;
    expect(v.champs.find(c => c.tier === 'daily')?.n).not.toBe(DN);
    v = tourneyHome(p, DM.endAt + MIN).view!;
    expect(run.br.slots.map(e => e.id + e.power)).toEqual(old.slots.map(e => e.id + e.power));
    expect(v.cards.find(c => c.tier === 'daily')!.result?.place).toBe('champion');
    const ch = v.champs.find(c => c.tier === 'daily')!;
    expect(ch.n).toBe(DN);
    expect(ch.you).toBe(true);
    expect(ch.title).toBe(TOURNEY.tiers.daily.title);
    expect(ch.lead?.classId).toBeTruthy();
    expect(v.herald.some(c => c.tid === ch.tid)).toBe(true);
    expect(myTitles(p)).toEqual([TOURNEY.tiers.daily.title]);
    expect(v.cards.find(c => c.tier === 'daily')!.bracket!.entrants.find(e => e.you)!.title).toBe(TOURNEY.tiers.daily.title);
    // next day, no sign-up: a house wins and takes the title
    const D2 = tourneyMeta('daily', DN + 1);
    v = tourneyHome(p, D2.endAt + MIN).view!;
    const ch2 = v.champs.find(c => c.tier === 'daily')!;
    expect(ch2.n).toBe(DN + 1);
    expect(ch2.bot).toBe(true);
    expect(myTitles(p)).toEqual([]);
    const days = v.hall.filter(h => h.tier === 'daily').map(h => h.tid);
    expect(days.slice(0, 2)).toEqual([tidOf('daily', DN + 1), tidOf('daily', DN)]);
    expect(v.hall.map(h => h.at)).toEqual([...v.hall.map(h => h.at)].sort((x, y) => y - x));
    expect(v.hall.find(h => h.tid === tidOf('daily', DN))?.you).toBe(true);
    // a day later the herald is quiet
    expect(tourneyView(p, D2.endAt + 25 * H).herald.some(c => c.tid === ch2.tid)).toBe(false);
  }, 180_000);

  it('a house-only bracket is the same whoever computes it (the server draws the same one)', () => {
    const a = player('one').p, b = player('two').p;
    const t = tidOf('daily', DN);
    tourneyNormalize(a, DM.endAt + MIN); tourneyNormalize(b, DM.endAt + MIN);
    expect(JSON.stringify(tourneySave(a).runs[t].res)).toBe(JSON.stringify(tourneySave(b).runs[t].res));
    expect(tourneySave(a).champs.daily!.id).toBe(tourneySave(b).champs.daily!.id);
  }, 120_000);

  it('a time budget spreads the work: busy until every due match is decided', () => {
    const { p } = player('budget');
    const r = tourneyHome(p, RM.endAt + MIN, 0);
    expect(r.view!.busy).toBe(true);
    let n = 0;
    while (tourneyHome(p, RM.endAt + MIN, 30).view!.busy && n < 500) n++;
    expect(tourneyView(p, RM.endAt + MIN).champs.find(c => c.tier === 'royal')?.n).toBe(RN);
  }, 120_000);

  it('snapshots carry the real team (gear, synergies) like the arena', () => {
    const { p, sheet } = player('snap');
    tourneySignup(p, 'daily', sheet, DM.openAt + H);
    const run = tourneySave(p).runs[tidOf('daily', DN)];
    expect(run.me!.snap.power).toBe(snapOf(arenaParty(p, sheet)).power);
  });
});
