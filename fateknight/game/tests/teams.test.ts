/** saved teams (game/teams.ts) and the team power number shown on the formation panel */
import { describe, expect, test } from 'vitest';
import { blockCheck } from '../src/game/powerGate';
import { newProfile, retire } from '../src/game/profile';
import { activeTeam, knightPower, savedTeams, TEAM_MAX, teamDelete, teamLoad, teamName, teamPower, teamSave } from '../src/game/teams';
import { rollItem } from '../src/core/items';
import { Rng, seedState } from '../src/core/rng';
import { equip } from '../src/game/profile';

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

describe('knight power (every knight card)', () => {
  test('positive, repeatable, read-only, and it follows level and gear', () => {
    const p = newProfile('teams-f');
    const k = p.roster[0];
    const before = JSON.stringify(p);
    const v = knightPower(p, k);
    expect(v).toBeGreaterThan(0);
    expect(knightPower(p, k)).toBe(v);
    expect(JSON.stringify(p)).toBe(before);
    k.level += 5;
    const lv = knightPower(p, k);
    expect(lv).toBeGreaterThan(v);
    const rng = new Rng(seedState(3));
    let worn = false;
    for (let i = 0; i < 60 && !worn; i++) { const it = rollItem(rng, 'kp' + i, 30, 'boss', 'armor'); p.items.push(it); worn = equip(p, k.uuid, it.id).ok; }
    expect(worn).toBe(true);
    expect(knightPower(p, k)).toBeGreaterThan(lv);
  });
  test('an injured knight keeps its number', () => {
    const p = newProfile('teams-g');
    const k = p.roster[0];
    const v = knightPower(p, k);
    k.life = 'severe';
    expect(knightPower(p, k)).toBe(v);
  });
  test('180 knights are measured fast enough for a list', () => {
    const p = newProfile('teams-h');
    const base = p.roster[0];
    const t0 = performance.now();
    for (let i = 0; i < 180; i++) knightPower(p, { ...base, uuid: 'x' + i, level: 1 + (i % 40) });
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});
