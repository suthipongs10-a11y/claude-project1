/**
 * PvP balance round 4 (docs/BALANCE_RULES_TH.md, docs/BALANCE_AUDIT_TH.md "รอบ 4"): heft (heavy armour blunts critical
 * hits), creatures and gear life steal by the knight's level, the lane rage, energy spill, the kit fixes of the classes
 * the tuning table had pinned at its cap, the lane / field tuning and guild-battle boons kept to the caster's squad.
 * Every one is PvP only: the tower and quests keep none.
 */
import { describe, expect, it } from 'vitest';
import {
  CAPS, createBattle, critMul, emptyBonus, HEFT, PVP_KIT, PVP_MODE_TUNE, PVP_RULES, pvpTuneAt, skillOf, summonNow, teamOf, tick,
  type BattleState, type PartyMember,
} from '../src/core/battle';
import { ENCOUNTERS, SKILLS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { createDuel } from '../src/core/field/duel';
import { botSnap, partyOfSnap } from '../src/core/arena';
import { createGuildBattle, gwPrefix } from '../src/core/field/guildwar';
import { pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r4', level = 20, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
const spar = (a: string[], b: string[], seed = 'r4', level = 20) => createSpar(team(a, seed + 'a', level), team(b, seed + 'b', level), seed);
const unit = (s: BattleState, defId: string, side?: 'p' | 'e') => s.units.find(u => u.defId === defId && (!side || u.side === side))!;

describe('PvP heft', () => {
  it('defence beyond the cap blunts the crit bonus, at most HEFT.max; PvE crits are untouched', () => {
    const s = spar(['K001'], ['K003']);
    const a = unit(s, 'K001', 'p'), t = unit(s, 'K003', 'e');
    a.mod.critDmg = 1;
    const m = 1.5 + 1;
    t.armor = CAPS.def; expect(critMul(s, a, t, 'physical')).toBeCloseTo(m);
    t.armor = CAPS.def + HEFT.per * 0.2; expect(critMul(s, a, t, 'physical')).toBeCloseTo(1 + (m - 1) * 0.8);
    t.armor = CAPS.def + HEFT.per * 10; expect(critMul(s, a, t, 'physical')).toBeCloseTo(1 + (m - 1) * (1 - HEFT.max));
    // a magic blow reads resist, not armour
    t.resist = 0; expect(critMul(s, a, t, 'magic')).toBeCloseTo(m);
    const p = createBattle(team(['K001']), ENCOUNTERS[0], 1, 'pve-r4');
    const pa = p.units.find(u => u.side === 'p')!, pt = p.units.find(u => u.side === 'e')!;
    pt.armor = 5000; pa.mod.critDmg = 1;
    expect(critMul(p, pa, pt, 'physical')).toBeCloseTo(m);
  });
});

describe('PvP crit damage cap', () => {
  it('gear crit damage counts up to CAPS.critDmg in PvP; the tower keeps all of it', () => {
    const m = team(['K002'], 'cd', 100);
    m[0].bonus!.critDmg = CAPS.critDmg + 0.5;
    const u = unit(createSpar(m, team(['K003'], 'cd2', 100), 'cd'), 'K002', 'p');
    expect(u.mod.critDmg).toBeCloseTo(CAPS.critDmg);
    const p = createBattle(m, ENCOUNTERS[0], 1, 'pve-cd').units.find(x => x.defId === 'K002')!;
    expect(p.mod.critDmg).toBeGreaterThan(CAPS.critDmg);
  });
});

describe('PvP level-scaled tools', () => {
  it('skill heals are worth PVP_RULES.mend.healLo at Lv.8 and mend.heal at Lv.100', () => {
    const M = PVP_RULES.mend;
    expect(M.healLo).toBeGreaterThanOrEqual(M.heal);
    const lo = unit(spar(['K031'], ['K003'], 'mh', 8), 'K031', 'p'), hi = unit(spar(['K031'], ['K003'], 'mh', 100), 'K031', 'p');
    expect(lo.lvX).toBe(0);
    expect(hi.lvX).toBe(1);
  });

  it('gear life steal counts at PVP_RULES.lsLv by level (and never above the cap)', () => {
    const L = PVP_RULES.lsLv;
    for (const lv of [8, 100]) {
      const m = team(['K001'], 'ls', lv);
      m[0].bonus!.lifesteal = 0.15;
      const s = createSpar(m, team(['K003'], 'ls2', lv), 'ls');
      const u = unit(s, 'K001', 'p');
      const pve = createBattle(m, ENCOUNTERS[0], 1, 'pve-ls').units.find(x => x.defId === 'K001')!;
      expect(u.lvX).toBe(lv === 8 ? 0 : 1);
      const share = L.lo + (L.hi - L.lo) * u.lvX!;
      expect(u.mod.lifesteal).toBeCloseTo(Math.min(CAPS.lifesteal, pve.mod.lifesteal * share), 5);
    }
  });

  it('the lane rage runs at PVP_RULES.rage; the tower keeps +10% steps to +50%', () => {
    const s = spar(['K001'], ['K003']);
    expect(PVP_RULES.rage.max).toBeGreaterThan(0.5);
    s.clock0 = -500;
    tick(s);
    expect(s.rage).toBeCloseTo(PVP_RULES.rage.max);
    const p = createBattle(team(['K001']), ENCOUNTERS[0], 1, 'pve-rage');
    p.clock0 = -500;
    tick(p);
    expect(p.rage).toBeCloseTo(0.5);
  });

  it('a creature is sturdier at the summoner\'s higher level (PVP_RULES.creature)', () => {
    const C = PVP_RULES.creature;
    const lo = spar(['K111'], ['K003'], 'cr', 8), hi = spar(['K111'], ['K003'], 'cr', 100);
    const ol = unit(lo, 'K111', 'p'), oh = unit(hi, 'K111', 'p');
    const ml = summonNow(lo, ol.id, 'M_SKELETON', 10), mh = summonNow(hi, oh.id, 'M_SKELETON', 10);
    expect(ml.maxHp).toBe(Math.max(1, Math.floor(ol.maxHp * 0.5 * C.lo)));
    expect(mh.maxHp).toBe(Math.max(1, Math.floor(oh.maxHp * 0.5 * C.hp)));
  });
});

describe('PvP kit fixes', () => {
  it('every kit edit names a real skill of its class and changes it in PvP only', () => {
    for (const [cid, edits] of Object.entries(PVP_KIT)) {
      const s = spar([cid], ['K003']);
      const u = unit(s, cid, 'p');
      for (const id of Object.keys(edits)) {
        expect(SKILLS[id]).toBeDefined();
        const pvp = skillOf(u, id)!;
        expect(JSON.stringify(pvp.effects)).not.toBe(JSON.stringify(SKILLS[id].effects));
      }
      const p = createBattle(team([cid]), ENCOUNTERS[0], 1, 'pve-kit');
      const pu = p.units.find(x => x.defId === cid)!;
      for (const id of Object.keys(edits)) expect(JSON.stringify(skillOf(pu, id).effects)).toBe(JSON.stringify(SKILLS[id].effects));
    }
  });

  it('the lane / field tuning: the lane takes the lane share, the iso duel the field share', () => {
    for (const [cid, [lane, field]] of Object.entries(PVP_MODE_TUNE)) {
      const a = team([cid], 'mt'), b = team(['K003'], 'mt2');
      const l = unit(createSpar(a, b, 'mt'), cid, 'p');
      const d = createDuel(a, b, 'mt').units.find(u => u.defId === cid && u.side === 'p')!;
      const t = pvpTuneAt(cid, 20);
      // attack scales with 1 + tune: compare the two arenas against each other
      expect(d.patk / l.patk).toBeCloseTo((1 + t + field) / (1 + t + lane), 1);
    }
  });

  it('the knight guide names the round 4 tools', () => {
    for (const cid of Object.keys(PVP_KIT)) expect(pvpLines(cid).length).toBeGreaterThan(0);
  });
});

describe('guild battle boons stay in the squad', () => {
  it('a whole-team boon reaches the caster\'s squad only; in the lane the whole side', () => {
    const squads = (k: string, al: 0 | 1) => [0, 1, 2].map(j => partyOfSnap(botSnap(`${k}|${j}`, 1200), gwPrefix(al, j)));
    const s = createGuildBattle(squads('x', 0), squads('y', 1), 'squad');
    const u = s.units.find(x => x.squad && !x.minion)!;
    const reach = teamOf(s, u);
    expect(reach.length).toBe(5);
    expect(reach.every(a => a.squad === u.squad && a.side === u.side)).toBe(true);
    const lane = spar(['K001', 'K002'], ['K003']);
    expect(teamOf(lane, unit(lane, 'K001', 'p')).length).toBe(2);
  });
});
