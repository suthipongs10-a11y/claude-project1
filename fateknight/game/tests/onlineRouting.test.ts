/**
 * Online profile changes: every UI call of a profile-changing game function is a `local` thunk handed to App.exec / host.exec
 * (offline it runs here, online the server runs the same function as a command). A bare call would change the profile
 * behind the server's back (and trip Authority.guard). Also: the tester hooks stay out of player builds.
 */
import { describe, expect, it } from 'vitest';
import { newProfile, setLocked } from '../src/game/profile';
import { setSheet, sheetAfter, sheetFromFormation } from '../src/game/training';

// @ts-ignore -- the game has no @types/node; vitest runs in node
import { readdirSync, readFileSync } from 'node:fs';
const UI = new URL('../src/ui/', import.meta.url);
const files = (readdirSync(UI) as string[]).filter(f => f.endsWith('.ts') && f !== 'tester.ts');
const src = (f: string): string => readFileSync(new URL(f, UI), 'utf8');
const mainRaw: string = readFileSync(new URL('../main.ts', UI), 'utf8');

/** the profile-changing functions the screens call (each has a server command) */
const MUTATORS = [
  'skillUpgrade', 'skillPick', 'skillReset', 'awaken', 'exchangeStones', 'setSheet', 'sheetFromFormation', 'startSpar', 'startTrial', 'finishTraining',
  'setLocked', 'summon', 'summonStone', 'summonRarityStone', 'summonPickStone', 'train', 'heal', 'retire', 'retireMany', 'expandBarracks', 'respec', 'learn',
  'research', 'equip', 'unequip', 'autoEquip', 'salvage', 'salvageMany', 'enhance', 'fuse', 'setFormation', 'startRun', 'chooseNode', 'shopBuy', 'closeShop',
  'leaveShop', 'eventChoose', 'closeEvent', 'retreat', 'closeRun', 'finishBattle', 'finishQuest', 'acceptWrit', 'abandonWrit', 'claimWrit', 'startQuest',
  'teamSave', 'teamLoad', 'teamDelete', 'dropQuestBattle',
];

describe('every profile-changing call in the screens goes through exec / call', () => {
  for (const name of MUTATORS) {
    it(name, () => {
      const bare: string[] = [];
      for (const f of files) {
        src(f).split('\n').forEach((line: string, i: number) => {
          if (/^\s*(import|export)\b/.test(line) || /^\s*\/\/|^\s*\*/.test(line)) return;
          for (const m of line.matchAll(new RegExp(`(?<![\\w.'])${name}\\(`, 'g'))) {
            // a thunk: `() => name(` (the local function of exec / call), never a bare call
            if (!/=>\s*(\{\s*)?(\(\s*)?$/.test(line.slice(0, m.index).trimEnd())) bare.push(`${f}:${i + 1}`);
          }
        });
      }
      expect(bare).toEqual([]);
    });
  }
});

describe('tester hooks stay out of player builds', () => {
  it('the tester module is reached only behind __TESTER__, and the console handles are not exposed in a server build', () => {
    const app = src('app.ts');
    expect(app).toMatch(/if \(__TESTER__\) installTester\(/);
    expect(app).toMatch(/if \(__TESTER__ \|\| !apiRoot\(\)\) \(window as unknown as \{ __app: App \}\)\.__app = this;/);
    expect(mainRaw).toMatch(/if \(__TESTER__ \|\| !apiRoot\(\)\) \(window as unknown as \{ __fk/);
    expect(app).toMatch(/__TESTER__ && isoFromLink\(this\)/);
    // nothing but tester.ts reads the gift / iso / gallery links
    for (const f of files) {
      const s = src(f);
      if (f === 'skillGallery.ts' || f === 'creatureGallery.ts' || f === 'isoUi.ts') continue; // reached only through tester.ts / the guarded call above
      expect(s.includes("get('gift')"), f).toBe(false);
    }
  });
  it('a gift link never touches an online profile', () => {
    const t = src('tester.ts');
    expect(t).toMatch(/if \(app\.online\) \{\s*u\.searchParams\.delete\('gift'\)/);
  });
});

describe('team sheets online', () => {
  it('sheetAfter gives the sheet the game function would produce, and does not touch the profile', () => {
    const p = newProfile('sheets-1');
    const ids = p.roster.map(k => k.uuid);
    const before = JSON.stringify(p.train);
    const a = sheetAfter(p, 'sparA', q => setSheet(q, 'sparA', 0, ids[0]));
    expect(a).toEqual([ids[0], null, null, null, null]);
    expect(JSON.stringify(p.train)).toBe(before);
    // a knight already on the other side moves over
    p.train.sparB = [ids[1], null, null, null, null];
    expect(sheetAfter(p, 'sparA', q => setSheet(q, 'sparA', 2, ids[1]))[2]).toBe(ids[1]);
    expect(sheetAfter(p, 'sparA', q => { sheetFromFormation(q, 'sparA'); })).toEqual(p.formation.map(u => (u && ids.includes(u) ? u : null)));
  });
  it('setLocked flips the flag', () => {
    const p = newProfile('lock-1');
    const u = p.roster[0].uuid;
    expect(setLocked(p, u, true).ok).toBe(true);
    expect(p.roster[0].locked).toBe(true);
    expect(setLocked(p, 'nobody', true).ok).toBe(false);
  });
});
