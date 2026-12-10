import { describe, expect, it } from 'vitest';
import { applySkillNow, tick, type BattleEvent } from '../src/core/battle';
import { CLASSES, type Effect } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { previewBattle, previewSkillId } from '../src/core/preview';
import { Rng, seedState } from '../src/core/rng';
import { effectNumbers, sheetUnit, skillSheet } from '../src/core/skillsheet';

const knightOf = (id: string, level = 12, rarity = 3) => rollKnight(new Rng(seedState(`sp-${id}`)), id, 'u0', rarity, level);
/** damage effects whose size depends on the fight's situation (time, HP, allies, ailments): not a fixed range */
const situational = (e: Extract<Effect, { kind: 'damage' }>) => !!(e.charge || e.lone || e.ramp || e.gravity || e.exploit || e.surge || e.execute || e.rage
  || e.pack || e.avenge || e.stackBonus || e.markBonus);
const nums = (t: string) => (t.match(/[\d,]+/g) ?? []).map(x => Number(x.replace(/,/g, '')));

describe('Skill page (core/skillsheet.ts)', () => {
  it('every knight has a sheet for its skill and ultimate: Thai name, timing, a line per effect, no undefined', () => {
    for (const id of Object.keys(CLASSES)) {
      const u = sheetUnit({ knight: knightOf(id), slot: 0 });
      const [s, ul] = CLASSES[id].skills.map(x => skillSheet(u, x));
      for (const sh of [s, ul]) {
        expect(sh.nameTh).toBeTruthy();
        expect(sh.timing.length).toBeGreaterThan(0);
        expect(sh.lines.length).toBe(sh.def.effects.length);
        for (const l of sh.lines) expect(`${l.text} ${l.num ?? ''}`).not.toMatch(/undefined|NaN/);
      }
      expect(s.timing[0]).toMatch(/คูลดาวน์ [\d.]+ วิ/);
      expect(ul.ultimate).toBe(true);
    }
  });

  it('damage, heal and barrier numbers are what the engine deals (every knight, both skills)', () => {
    let checked = 0;
    for (const id of Object.keys(CLASSES)) for (const which of ['skill', 'ult'] as const) {
      const sk = previewSkillId(id, which);
      const s = previewBattle({ knight: knightOf(id), slot: 0 }, which, `num-${id}`);
      const me = s.units.find(x => x.id === 'p0')!;
      me.crit = 0; // the sheet's plain range (crits are listed separately)
      const sheet = skillSheet(me, sk);
      const first = sheet.def.effects.find(e => e.kind === 'damage') as Extract<Effect, { kind: 'damage' }> | undefined;
      const before = sheet.def.effects.slice(0, first ? sheet.def.effects.indexOf(first) : 0);
      const ev: BattleEvent[] = applySkillNow(s, 'p0', sk, ['e0']);
      if (first && !situational(first) && !before.some(e => e.kind === 'status' || e.kind === 'strip')) {
        const [lo, hi] = nums(effectNumbers(me, sheet.def, first)!);
        const hit = ev.find(e => e.t === 'damage' && e.source === 'p0' && e.unit === 'e0' && !e.crit);
        if (hit && hit.t === 'damage') { expect(hit.amount).toBeGreaterThanOrEqual(lo); expect(hit.amount).toBeLessThanOrEqual(hi); checked++; }
      }
      const bar = sheet.def.effects.find(e => e.kind === 'barrier' && e.ofCaster);
      if (bar) {
        const [amt] = nums(effectNumbers(me, sheet.def, bar)!);
        const got = ev.filter(e => e.t === 'barrier').map(e => (e.t === 'barrier' ? e.amount : 0));
        if (got.length) expect(got).toContain(amt);
      }
    }
    expect(checked).toBeGreaterThan(150);
  });

  it('heal numbers match the engine on a wounded ally', () => {
    for (const id of ['K031', 'K038', 'K016', 'K028']) {
      const which = 'skill';
      const s = previewBattle({ knight: knightOf(id), slot: 0 }, which, 'heal');
      const me = s.units.find(x => x.id === 'p0')!;
      const mate = s.units.find(x => x.id === 'p2')!;
      mate.hp = 1;
      const sk = previewSkillId(id, which);
      const sheet = skillSheet(me, sk);
      const he = sheet.def.effects.find(e => e.kind === 'heal')!;
      const [amt] = nums(effectNumbers(me, sheet.def, he)!);
      const ev = applySkillNow(s, 'p0', sk, he.kind === 'heal' && he.to ? ['e0'] : ['p2']);
      expect(ev.some(e => e.t === 'heal' && e.unit === 'p2' && e.amount === amt)).toBe(true);
    }
  });
});

describe('Skill preview (core/preview.ts)', () => {
  it('every knight performs the previewed skill and ultimate within two seconds; dummies never act', () => {
    for (const id of Object.keys(CLASSES)) for (const which of ['skill', 'ult'] as const) {
      const s = previewBattle({ knight: knightOf(id, 10, 2), slot: 0 }, which);
      const sk = previewSkillId(id, which);
      let at = -1;
      for (let i = 0; i < 60 * 3 && at < 0; i++) for (const e of tick(s)) {
        if (e.t === 'strike' && e.unit === 'p0' && e.skill === sk) at = s.time;
        if ((e.t === 'cast' || e.t === 'strike') && e.unit !== 'p0') throw new Error(`${e.unit} acted in a preview`);
      }
      expect(at, `${id} ${which}`).toBeGreaterThan(0);
      expect(at).toBeLessThan(2);
    }
  });
});
