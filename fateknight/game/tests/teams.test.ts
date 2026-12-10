/** saved teams (game/teams.ts) and the team power number shown on the formation panel */
import { describe, expect, test } from 'vitest';
import { blockCheck } from '../src/game/powerGate';
import { newProfile, retire } from '../src/game/profile';
import { activeTeam, savedTeams, TEAM_MAX, teamDelete, teamLoad, teamName, teamPower, teamSave } from '../src/game/teams';

describe('saved teams', () => {
  test('save, change the formation, load it back', () => {
    const p = newProfile('teams-a');
    const was = [...p.formation];
    expect(teamSave(p, 0, '  ทีม<b>บอส</b>\n ').ok).toBe(true);
    expect(savedTeams(p)[0].name).toBe('ทีมbบอส/b');
    expect(activeTeam(p)).toBe(0);
    p.formation = [was[1], was[0], null, null, was[3] ?? null];
    expect(activeTeam(p)).toBe(-1);
    expect(teamLoad(p, 0).ok).toBe(true);
    expect(p.formation.slice(0, 5)).toEqual(was.slice(0, 5));
  });

  test('limits: six teams, no gaps, no empty team, not during a climb', () => {
    const p = newProfile('teams-b');
    expect(teamSave(p, 1).ok).toBe(false); // slot 0 must exist first
    for (let i = 0; i < TEAM_MAX; i++) expect(teamSave(p, i).ok).toBe(true);
    expect(teamSave(p, TEAM_MAX).ok).toBe(false);
    expect(savedTeams(p).map(t => t.name)).toEqual(['ทีม 1', 'ทีม 2', 'ทีม 3', 'ทีม 4', 'ทีม 5', 'ทีม 6']);
    expect(teamDelete(p, 2).ok).toBe(true);
    expect(savedTeams(p).length).toBe(TEAM_MAX - 1);
    expect(teamDelete(p, 9).ok).toBe(false);
    p.run = {} as never;
    expect(teamLoad(p, 0).ok).toBe(false);
    p.run = undefined;
    p.formation = [null, null, null, null, null];
    expect(teamSave(p, 0).ok).toBe(false);
  });

  test('a knight who left the roster is skipped on load, and the message says so', () => {
    const p = newProfile('teams-c');
    const gone = p.formation.find(Boolean)!;
    teamSave(p, 0, 'เดิม');
    expect(retire(p, gone).ok).toBe(true);
    const r = teamLoad(p, 0);
    expect(r.ok).toBe(true);
    expect(r.msg).toContain('1 คน');
    expect(p.formation.includes(gone)).toBe(false);
    expect(p.formation.filter(Boolean).length).toBe(p.roster.length);
  });

  test('names are plain, short and never empty', () => {
    expect(teamName('', 3)).toBe('ทีม 4');
    expect(teamName(42, 0)).toBe('ทีม 1');
    expect([...teamName('ก'.repeat(80), 0)].length).toBe(16);
  });
});

describe('team power', () => {
  test('is the number the power bar shows, split per knight, and reads nothing into the profile', () => {
    const p = newProfile('teams-d');
    const before = JSON.stringify(p);
    const tp = teamPower(p);
    expect(JSON.stringify(p)).toBe(before);
    expect(tp.fighters).toBe(p.formation.filter(Boolean).length);
    expect(Object.values(tp.by).reduce((a, b) => a + b, 0)).toBe(tp.total);
    const bar = blockCheck(p, 0).first!.check.team;
    expect(Math.abs(tp.total - bar)).toBeLessThanOrEqual(tp.fighters); // per-knight rounding only
  });
  test('an empty team is 0 and a saved team can be measured without loading it', () => {
    const p = newProfile('teams-e');
    expect(teamPower(p, [null, null, null, null, null]).total).toBe(0);
    const one = p.formation.find(Boolean)!;
    const solo = teamPower(p, [one, null, null, null, null]);
    expect(solo.fighters).toBe(1);
    expect(solo.total).toBeGreaterThan(0);
    expect(solo.total).toBeLessThan(teamPower(p).total);
  });
});
