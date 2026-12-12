/**
 * PvP balance round 5 (docs/BALANCE_RULES_TH.md 7.3, docs/BALANCE_AUDIT_TH.md "รอบ 5"): the PvP tempo by level (top-end
 * fights cut max HP and start the rage sooner, so the server's one core re-runs shorter fights) and the per-class skill
 * growth (the owner's idea: a weak class's skill grows more as it is levelled, a strong one's less). Both are PvP only:
 * the tower and quests keep everything as written.
 */
import { describe, expect, it } from 'vitest';
import {
  createBattle, emptyBonus, PVP_RULES, PVP_SKILL_GROWTH, pvpGrowthOf, skillOf, tick, type BattleState, type PartyMember,
} from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { hasTree, lvMul, resolveSkill } from '../src/core/skilltree';
import { pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r5', level = 20, rarity = 2, skLv = 1): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => {
    const knight = rollKnight(r, c, `u${slot}`, rarity, level);
    if (skLv > 1) knight.sk = { s: { lv: skLv, b3: 'A', b5: 'A' }, u: { lv: skLv, b3: 'A', b5: 'A' } };
    return { knight, slot, bonus: emptyBonus() };
  });
}
const spar = (a: PartyMember[], b: PartyMember[], seed = 'r5') => createSpar(a, b, seed);
const unit = (s: BattleState, defId: string, side: 'p' | 'e' = 'p') => s.units.find(u => u.defId === defId && u.side === side)!;
/** run `fn` with PVP_RULES.tempo / pull set to `t` / `p`, then put them back */
function withRules<T>(t: { hp: number }, p: { rage: number; sd: number }, fn: () => T): T {
  const t0 = { ...PVP_RULES.tempo }, p0 = { ...PVP_RULES.pull };
  Object.assign(PVP_RULES.tempo, t); Object.assign(PVP_RULES.pull, p);
  try { return fn(); } finally { Object.assign(PVP_RULES.tempo, t0); Object.assign(PVP_RULES.pull, p0); }
}

describe('PvP tempo by level', () => {
  it('a Lv.100 fight cuts every knight\'s max HP by tempo.hp; a Lv.8 fight keeps it', () => {
    expect(PVP_RULES.tempo.hp).toBeGreaterThan(0);
    for (const lv of [100, 8]) {
      const off = withRules({ hp: 0 }, { rage: 0, sd: 0 }, () => spar(team(['K001', 'K031'], 'ta', lv), team(['K003'], 'tb', lv)));
      const on = spar(team(['K001', 'K031'], 'ta', lv), team(['K003'], 'tb', lv));
      for (const id of ['K001', 'K031']) {
        const f = lv === 100 ? 1 - PVP_RULES.tempo.hp : 1;
        expect(unit(on, id).maxHp).toBe(Math.max(1, Math.floor(unit(off, id).maxHp * f)));
      }
      expect(on.hpKeep ?? 1).toBeCloseTo(lv === 100 ? 1 / (1 - PVP_RULES.tempo.hp) : 1);
    }
  });

  it('the rage starts pull.rage s sooner in a Lv.100 fight; the tower keeps 45 s', () => {
    const s = spar(team(['K003'], 'ra', 100), team(['K003'], 'rb', 100));
    expect(s.ragePull).toBeCloseTo(PVP_RULES.pull.rage);
    let at = 0;
    for (let i = 0; i < 80 * 60 && !at && s.phase !== 'done'; i++) if (tick(s).some(e => e.t === 'rage')) at = s.time;
    if (at) expect(at).toBeLessThan(45 - PVP_RULES.pull.rage + 0.5);
    const p = createBattle(team(['K003'], 'pv', 100), ENCOUNTERS[0], 1, 'pve-r5');
    expect(p.ragePull).toBeUndefined();
    expect(p.hpKeep).toBeUndefined();
    const k = p.units.find(u => u.side === 'p')!;
    expect(k.maxHp).toBe(createBattle(team(['K003'], 'pv', 100), ENCOUNTERS[0], 1, 'pve-r5b').units.find(u => u.side === 'p')!.maxHp);
  });
});

describe('PvP skill growth', () => {
  const grown = Object.keys(PVP_SKILL_GROWTH).filter(c => hasTree(c) && pvpGrowthOf(c) !== 0);

  it('the table stays within -1..+1 and names real classes', () => {
    for (const [c, g] of Object.entries(PVP_SKILL_GROWTH)) {
      expect(CLASSES[c]).toBeDefined();
      expect(Math.abs(g)).toBeLessThanOrEqual(1);
    }
    expect(grown.length).toBeGreaterThan(0);
  });

  it('scales the rarity share and each skill level step by 1 + g in PvP; the tower keeps the written skill', () => {
    const c = grown[0], g = pvpGrowthOf(c);
    const m = team([c], 'sg', 60, 4, 5);
    const u = unit(spar(m, team(['K003'], 'sg2', 60)), c);
    expect(u.mod.skill).toBeCloseTo(0.05 * 4 * (1 + g));
    const id = CLASSES[c].skills[0];
    const pve = createBattle(m, ENCOUNTERS[0], 1, 'pve-sg').units.find(x => x.defId === c)!;
    expect(pve.mod.skill).toBeCloseTo(0.2);
    const base = resolveSkill(c, 's', { lv: 5, b3: 'A', b5: 'A' });
    expect(skillOf(pve, id)).toEqual(base);
    const f = (1 + (lvMul(5) - 1) * (1 + g)) / lvMul(5);
    // the sizes a skill level scales (core/skilltree.ts scaleDef): damage / heal coefficients, barriers, buffs
    const coef = (d: typeof base) => d.effects.map(e => (e.kind === 'damage' || e.kind === 'heal' ? e.coef : e.kind === 'barrier' ? e.pctMaxHp : e.kind === 'buff' ? e.pct ?? 0 : 0));
    const want = coef(base).map(x => Math.round(x * f * 1000) / 1000);
    expect(coef(skillOf(u, id))).toEqual(want);
  });

  it('a Common knight at skill level 1 has no growth to scale', () => {
    const c = grown[0];
    const u = unit(spar(team([c], 'cm', 60, 0, 1), team(['K003'], 'cm2', 60)), c);
    expect(u.mod.skill ?? 0).toBe(0);
    expect(skillOf(u, CLASSES[c].skills[0])).toBe(SKILLS[CLASSES[c].skills[0]]);
  });

  it('the knight guide names the growth', () => {
    const c = Object.keys(PVP_SKILL_GROWTH)[0];
    expect(pvpLines(c).some(l => l.includes('การเติบโตของสกิล PvP'))).toBe(true);
    expect(pvpLines('K051').some(l => l.includes('การเติบโตของสกิล PvP'))).toBe(pvpGrowthOf('K051') !== 0);
  });
});
