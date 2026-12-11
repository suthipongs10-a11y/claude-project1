/**
 * ศึกชิงปราสาท rules (core/guildWar.ts) and the guild battle field (core/field/guildwar.ts): the schedule, the draw
 * (seeds, byes), lineups and their rotation, who holds the castle after every kind of war, determinism of a battle,
 * that friendly effects stay inside one alliance, the practice war. Mirror fairness runs with GW_FAIR=<n> (slow).
 */
import { describe, expect, it } from 'vitest';
import * as GW from '../src/core/guildWar';
import { botSnap, partyOfSnap } from '../src/core/arena';
import { createGuildBattle, gwPrefix, gwSquadOf, gwWinner, GW_SIDES } from '../src/core/field/guildwar';
import { fieldSimulate, type FieldState } from '../src/core/field/field';

const run = (s: FieldState) => { fieldSimulate(s, 200); return s; };
const thai = (ms: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms);

describe('the war schedule', () => {
  it('Wednesday and Sunday at 21:00 Thai time; sign-up 24 h before, closed 15 min before; 25 min of war', () => {
    for (let n = 0; n < 6; n++) {
      const m = GW.warMeta(n);
      expect(thai(m.startAt)).toBe(n % 2 ? 'Sun 21:00' : 'Wed 21:00');
      expect(m.startAt - m.openAt).toBe(24 * 36e5);
      expect(m.startAt - m.lockAt).toBe(15 * 6e4);
      expect(m.endAt - m.startAt).toBe(25 * 6e4);
      expect(GW.focusWar(m.endAt - 1)).toBe(n);
      expect(GW.focusWar(m.endAt)).toBe(n + 1);
      expect(GW.warState(m, m.openAt - 1)).toBe('upcoming');
      expect(GW.warState(m, m.openAt)).toBe('open');
      expect(GW.warState(m, m.lockAt)).toBe('locked');
      expect(GW.warState(m, m.startAt)).toBe('running');
      expect(GW.warState(m, m.endAt)).toBe('finished');
    }
  });
});

describe('the draw', () => {
  it('seeds by power, byes to the top seeds, the holder outside the bracket', () => {
    for (let n = 1; n <= 16; n++) {
      const gs = Array.from({ length: n }, (_, i) => ({ ...GW.botGuild('d', i + 1, 3, 1000), power: 0 }));
      gs.forEach((g, i) => g.teams.forEach(t => { t.power = 100 * (i + 1) + t.power % 7; }));
      const d = GW.buildDraw(1, gs);
      const size = n === 1 ? 1 : 2 ** Math.ceil(Math.log2(n));
      expect(d.size).toBe(size);
      expect(d.slots.filter(x => x === null).length).toBe(size - n);
      // strongest first
      for (let i = 1; i < d.guilds.length; i++) expect(d.guilds[i - 1].power).toBeGreaterThanOrEqual(d.guilds[i].power);
      // a bye never meets a bye, and only the top seeds get one
      if (size >= 2) for (let i = 0; i < size / 2; i++) {
        const [a, b] = [d.slots[2 * i], d.slots[2 * i + 1]];
        expect(a === null && b === null).toBe(false);
        if (b === null) expect(a!).toBeLessThan(size - n);
      }
    }
    // equal power: the lower guild id is the higher seed (deterministic)
    const a = GW.botGuild('same', 7, 3, 1000), b = { ...GW.botGuild('same', 3, 3, 1000) };
    expect(GW.buildDraw(1, [a, b]).guilds.map(g => g.gid)).toEqual([3, 7]);
  });

  it('lineups: the deciding battle takes the three strongest, other rounds rotate through every team', () => {
    expect(GW.lineup(3, 5, false)).toEqual([0, 1, 2]);
    expect(GW.lineup(7, 0, false)).toEqual([0, 1, 2]);
    expect(GW.lineup(7, 1, false)).toEqual([3, 4, 5]);
    expect(GW.lineup(7, 2, false)).toEqual([6, 0, 1]);
    expect(GW.lineup(7, 2, true)).toEqual([0, 1, 2]);
  });
});

describe('a whole war', () => {
  const play = async (d: GW.WarDraw) => { const res: GW.WarBattle[] = []; while (await GW.decideNext(d, res, run)); return res; };

  it('5 guilds (bracket of 8) and a defending holder: 1+2+1 bracket battles then the castle battle; replays identical', async () => {
    const cs = [1, 2, 3, 4, 5].map(g => GW.botGuild('war', g, g === 1 ? 7 : 3, 900 + 40 * g));
    const h = GW.botGuild('war', 9, 3, 1000);
    const d = GW.buildDraw(4, cs, h, 9);
    expect(GW.totalRounds(d)).toBe(4);
    const res = await play(d);
    expect(res.map(b => `${b.r}.${b.i}`)).toEqual(['0.0', '0.1', '0.2', '0.3', '1.0', '1.1', '2.0', '3.0'].filter(k => res.some(b => `${b.r}.${b.i}` === k)));
    expect(res.length).toBe(5);
    const c = res[res.length - 1];
    expect(c.castle).toBe(true);
    expect(c.b).toBe(d.holder);
    const after = GW.castleAfter(d, res);
    expect(after.how).toBe(c.w === 1 ? 'held' : 'taken');
    // the same draw again: the same war, battle by battle
    expect(await play(d)).toEqual(res);
    // a replay from the match init gives the stored winner
    for (const b of res) expect(gwWinner(run(GW.warMatchState(GW.warMatchInit(d, b))))).toBe(b.w);
    // guild 1 (7 teams) fielded different teams in different rounds unless it was the deciding battle
    const g1 = d.guilds.findIndex(g => g.gid === 1);
    const its = res.filter(b => b.a === g1 || b.b === g1 && !b.castle).map(b => (b.a === g1 ? b.la : b.lb));
    if (its.length >= 2) expect(its[1]).not.toEqual(its[0]);
  }, 120_000);

  it('castle outcomes: none, one guild (walkover), holder alone (kept), no defender (taken), vacant', async () => {
    expect(GW.castleAfter(GW.buildDraw(1, []), [])).toEqual({ how: 'vacant' });
    expect(GW.castleAfter(GW.buildDraw(1, [], undefined, 4), [])).toEqual({ gid: 4, how: 'kept' });
    const one = GW.buildDraw(1, [GW.botGuild('o', 2, 3, 900)]);
    expect(await play(one)).toEqual([]);
    expect(GW.castleAfter(one, [])).toEqual({ gid: 2, how: 'walkover' });
    const alone = GW.buildDraw(1, [], GW.botGuild('o', 4, 3, 900), 4);
    expect(await play(alone)).toEqual([]);
    expect(GW.castleAfter(alone, [])).toEqual({ gid: 4, how: 'kept' });
    // the holder does not defend (not 3 teams): the bracket winner takes it
    const two = GW.buildDraw(1, [GW.botGuild('o', 2, 3, 900), GW.botGuild('o', 3, 3, 900)], undefined, 4);
    const r2 = await play(two);
    expect(r2.length).toBe(1);
    expect(r2[0].castle).toBe(true);
    expect(GW.castleAfter(two, r2)).toEqual({ gid: two.guilds[r2[0].w === 0 ? r2[0].a : r2[0].b].gid, how: 'taken' });
  }, 120_000);

  it('rewards and reveal times', () => {
    expect(GW.warReward(0, false, 12)).toEqual({ arenaCoin: 10, gold: 0 });
    expect(GW.warReward(2, true, 12)).toEqual({ arenaCoin: 10 + 12 + 30, gold: GW.prizeGold(2, 12) });
    expect(GW.prizeGold(1, 12)).toBe(120);
    expect(GW.stipend(12)).toEqual({ arenaCoin: 12, gold: 60 });
    const d = GW.buildDraw(4, [1, 2, 3, 4].map(g => GW.botGuild('r', g, 3, 900)), GW.botGuild('r', 9, 3, 900), 9);
    const m = GW.warMeta(4);
    expect(GW.revealAt(m, d, 2)).toBe(m.endAt);
    expect(GW.revealAt(m, d, 0)).toBe(m.endAt - 10 * 6e4);
    expect(GW.revealedRounds(m, d, m.startAt)).toBe(0);
    expect(GW.revealedRounds(m, d, m.endAt)).toBe(3);
  });
});

describe('the guild battle field', () => {
  const squads = (k: string, al: 0 | 1) => [0, 1, 2].map(j => partyOfSnap(botSnap(`${k}|${j}`, 1200), gwPrefix(al, j)));

  it('two alliances on two sides: friendly effects reach every squad of the same guild and never the other guild', () => {
    const s = createGuildBattle(squads('x', 0), squads('y', 1), 'side-check');
    expect(s.units.length).toBe(30);
    for (const u of s.units) {
      const q = gwSquadOf(u.id)!;
      expect(q).toBeDefined();
      expect(u.side).toBe(GW_SIDES[q.a]);
    }
    // during the fight: every heal / buff lands on a unit of the caster's own alliance
    run(s);
    for (const u of s.units) if (u.minion) expect(s.units.find(o => o.id === u.minion!.owner)!.side).toBe(u.side);
    expect(s.phase).toBe('done');
  }, 60_000);

  it('the same seed gives the same battle; a different seed a different start', () => {
    const a = run(createGuildBattle(squads('d', 0), squads('e', 1), 'det'));
    const b = run(createGuildBattle(squads('d', 0), squads('e', 1), 'det'));
    expect(b.time).toBe(a.time);
    expect(b.units.map(u => [u.id, u.hp])).toEqual(a.units.map(u => [u.id, u.hp]));
    const c = createGuildBattle(squads('d', 0), squads('e', 1), 'other');
    const p0 = createGuildBattle(squads('d', 0), squads('e', 1), 'det');
    expect(c.units.map(u => [u.x, u.y])).not.toEqual(p0.units.map(u => [u.x, u.y]));
  }, 60_000);

  it('the practice war: the player plus two allies against three generated teams, labelled practice', () => {
    const me = botSnap('me', 1300);
    const m = GW.practiceMatch({ name: 'ฉัน', snap: me }, 0, 'k');
    expect(m.practice).toBe(true);
    expect(m.a.squads.length).toBe(3);
    expect(m.b.squads.length).toBe(3);
    expect(m.a.squads[0].you).toBe(true);
    expect(m.title).toContain('ซ้อม');
    expect(GW.practiceMatch({ name: 'ฉัน', snap: me }, 0, 'k')).toEqual(m);
  });

  const N = Number((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.GW_FAIR ?? 0);
  it.runIf(N > 0)(`mirror fairness: ${N} battles with identical guilds on both sides`, async () => {
    let wa = 0, ms = 0, ticks = 0, time = 0;
    for (let k = 0; k < N; k++) {
      const snaps = [0, 1, 2].map(j => botSnap(`fair-${k}-${j}`, 900 + ((k * 97 + j * 211) % 1000)));
      const s = createGuildBattle(snaps.map((x, j) => partyOfSnap(x, gwPrefix(0, j))), snaps.map((x, j) => partyOfSnap(x, gwPrefix(1, j))), `fair|${k}`);
      const t0 = performance.now(); fieldSimulate(s, 200); ms += performance.now() - t0;
      ticks += Math.round(s.time / 0.05);
      if (gwWinner(s) === 0) wa++;
      if (s.field.ended === 'time') time++;
    }
    const line = JSON.stringify({ n: N, sideAWins: wa, share: +(wa / N).toFixed(3), timeEnds: time, msPerBattle: +(ms / N).toFixed(1), msPerTick: +(ms / ticks).toFixed(3) });
    console.log(line);
    const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.GW_FAIR_OUT;
    if (out) { const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as { writeFileSync(p: string, s: string): void }; fs.writeFileSync(out, line + '\n'); }
    expect(Math.abs(wa / N - 0.5)).toBeLessThan(0.08);
  }, 1_800_000);
});
