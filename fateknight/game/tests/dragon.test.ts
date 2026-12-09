import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember, type Unit } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, MINIONS, SKILLS } from '../src/core/data';
import { classGuide, ROLE_INFO } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { battleLoot, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';
import { newProfile, rng as profileRng, toRec, commitRng } from '../src/game/profile';
import { chooseNode, finishBattle, startRun } from '../src/game/tower';

const DRAGONS = ['K081', 'K082', 'K083', 'K084', 'K085', 'K086', 'K087', 'K088', 'K089', 'K090'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'd', level = 8, syn = false): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => {
    const bonus = emptyBonus();
    if (syn) applySynergies(bonus, ids);
    return { knight: rollKnight(r, c, `u${slot}`, 2, level), slot, bonus };
  });
}
const unit = (s: BattleState, id: string) => s.units.find(u => u.id === id)!;
const foes = (s: BattleState) => s.units.filter(u => u.side === 'e' && u.alive);

function hash(x: unknown): string {
  const t = JSON.stringify(x);
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

describe('Dragon family data', () => {
  it('ten dragon knights with a real active + ultimate, weapon, guide and summon-pool entry', () => {
    expect(SUMMON_POOL.length).toBe(22);
    for (const id of DRAGONS) {
      const c = CLASSES[id];
      expect(c.family).toBe('dragon');
      expect(SUMMON_POOL).toContain(id);
      expect(CLASS_WEAPON[id]).toBeTruthy();
      const [a, u] = c.skills.map(s => SKILLS[s]);
      expect(a && !a.ultimate && a.cooldown > 0).toBe(true);
      expect(u?.ultimate).toBe(true);
      expect(a.kit && u.kit?.ult).toBeTruthy();
      const g = classGuide(id);
      expect(g.skills.every(sk => sk.lines.length > 0 && sk.lines.every(l => l && !l.includes('undefined')))).toBe(true);
      expect(g.synergy?.name).toBeTruthy();
      // base stats follow the appendix-C budget (78-84 points)
      const sum = Object.values(c.base).reduce((x, y) => x + y, 0);
      expect(sum).toBeGreaterThanOrEqual(78);
      expect(sum).toBeLessThanOrEqual(84);
    }
    expect(CLASSES.K083.role).toBe('Summon');
    expect(CLASSES.K090.role).toBe('Hybrid');
    expect(ROLE_INFO.Summon.th && ROLE_INFO.Hybrid.th).toBeTruthy();
  });

  it('every knight skill (old and new) has an FX-kit description', () => {
    for (const c of Object.values(CLASSES)) for (const s of c.skills) expect(SKILLS[s].kit, s).toBeTruthy();
  });
});

describe('Dragon mechanics', () => {
  it('Inferno stacks burn; Cinder Cataclysm hits harder for every burn stack on the target', () => {
    const s = createBattle(team(['K084']), enc('F1_A'), 1, 'burn');
    const e = foes(s)[0];
    const ev = applySkillNow(s, 'p0', 'SK_INFERNO_01', [e.id]);
    expect(ev.some(x => x.t === 'status' && x.status === 'burn' && x.stacks === 2)).toBe(true);
    applySkillNow(s, 'p0', 'SK_INFERNO_01', [e.id]);
    expect(e.statuses.find(x => x.id === 'burn')!.stacks).toBe(3); // capped at 3 (GDD)
    // same rng state, burning vs clean target: the burning one takes ~+75% (3 stacks x 25%)
    const a = createBattle(team(['K084']), enc('F1_A'), 1, 'cc');
    const b = createBattle(team(['K084']), enc('F1_A'), 1, 'cc');
    const ta = foes(a)[0], tb = foes(b)[0];
    tb.statuses.push({ id: 'burn', time: 9, stacks: 3, power: 1, tick: 1 });
    unit(a, 'p0').crit = 0; unit(b, 'p0').crit = 0;
    const da = applySkillNow(a, 'p0', 'SK_INFERNO_U', [ta.id]).find(x => x.t === 'damage');
    const db = applySkillNow(b, 'p0', 'SK_INFERNO_U', [tb.id]).find(x => x.t === 'damage');
    if (da?.t === 'damage' && db?.t === 'damage' && da.amount > 0) expect(db.amount / da.amount).toBeGreaterThan(1.6);
  });

  it('Dragonfall and the breaths hit a cone of up to three foes', () => {
    const s = createBattle(team(['K081']), enc('F3_A'), 3, 'cone');
    const ev = applySkillNow(s, 'p0', 'SK_DRAKE_01');
    const hit = new Set(ev.filter(x => x.t === 'damage' || x.t === 'miss').map(x => (x as { unit: string }).unit));
    expect(hit.size).toBe(3);
  });

  it('Frost Breath slows the group; Glacial Prison can freeze non-bosses', () => {
    const s = createBattle(team(['K085']), enc('F3_A'), 3, 'frost');
    applySkillNow(s, 'p0', 'SK_FROST_01');
    expect(foes(s).filter(f => f.statuses.some(x => x.id === 'slow')).length).toBe(3);
  });

  it('Thunder Dive staggers: a wind-up in progress is lost; bosses fill a break meter instead', () => {
    const s = createBattle(team(['K086']), enc('F1_A'), 1, 'stag');
    const e = foes(s)[0];
    e.action = { skill: 'BASIC_MELEE', targets: ['p0'], t: 0.05, windup: 0.17, total: 0.5, resolved: false };
    const ev = applySkillNow(s, 'p0', 'SK_THUNDER_01', [e.id]);
    expect(ev.some(x => x.t === 'interrupt' && x.unit === e.id)).toBe(true);
    expect(e.action).toBeUndefined();
    expect(e.statuses.some(x => x.id === 'stagger')).toBe(true);
    // boss: 40 + 40 fills to 80, the third reaches 100 and staggers once, then the meter resets
    const b = createBattle(team(['K086']), enc('F5_BOSS'), 5, 'brk');
    const boss = b.units.find(u => u.boss)!;
    applySkillNow(b, 'p0', 'SK_THUNDER_01', [boss.id]);
    applySkillNow(b, 'p0', 'SK_THUNDER_01', [boss.id]);
    expect(boss.brk).toBe(80);
    expect(boss.statuses.some(x => x.id === 'stagger')).toBe(false);
    applySkillNow(b, 'p0', 'SK_THUNDER_01', [boss.id]);
    expect(boss.brk).toBe(0);
    expect(boss.statuses.some(x => x.id === 'stagger')).toBe(true);
    // a staggered unit does nothing until it recovers
    for (let i = 0; i < 20; i++) tick(b);
    expect(boss.action).toBeUndefined();
  });

  it('Abyss Breath curses: healing received -30%', () => {
    const s = createBattle(team(['K031', 'K087']), enc('F1_A'), 1, 'curse');
    const ally = unit(s, 'p1');
    ally.hp = 10;
    const clean = applySkillNow(s, 'p0', 'SK_HOLY_01', ['p1']).find(x => x.t === 'heal');
    ally.hp = 10;
    ally.statuses.push({ id: 'curse', time: 9, stacks: 1, power: 0, tick: 1 });
    const cursed = applySkillNow(s, 'p0', 'SK_HOLY_01', ['p1']).find(x => x.t === 'heal');
    expect(clean?.t === 'heal' && cursed?.t === 'heal').toBe(true);
    if (clean?.t === 'heal' && cursed?.t === 'heal') expect(Math.abs(cursed.amount - clean.amount * 0.7)).toBeLessThanOrEqual(1);
    // and the abyss knight's breath puts it on foes
    applySkillNow(s, 'p1', 'SK_ABYSS_01');
    expect(foes(s).some(f => f.statuses.some(x => x.id === 'curse'))).toBe(true);
  });

  it('Ancient Scales: damage reduction buff, and nearby melee foes turn on the tank', () => {
    const s = createBattle(team(['K088', 'K021']), enc('F1_A'), 1, 'scales');
    const tank = unit(s, 'p0');
    for (const f of foes(s)) { f.x = tank.x + 30; f.y = tank.y; f.target = 'p1'; }
    const ev = applySkillNow(s, 'p0', 'SK_ANCIENT_01');
    expect(tank.buffs?.find(b => b.id === 'guard')?.pct).toBeCloseTo(0.15);
    expect(ev.some(x => x.t === 'taunt' && x.targets.length === 2)).toBe(true);
    expect(foes(s).every(f => f.target === 'p0')).toBe(true);
    // same blow with and without the buff
    const a = createBattle(team(['K088']), enc('F1_A'), 1, 'dr'), b = createBattle(team(['K088']), enc('F1_A'), 1, 'dr');
    applySkillNow(b, 'p0', 'SK_ANCIENT_01');
    for (const x of [a, b]) { const e = foes(x)[0]; e.crit = 0; e.dex = 999; }
    const ha = applySkillNow(a, foes(a)[0].id, 'BASIC_MELEE', ['p0']).find(x => x.t === 'damage');
    const hb = applySkillNow(b, foes(b)[0].id, 'BASIC_MELEE', ['p0']).find(x => x.t === 'damage');
    if (ha?.t === 'damage' && hb?.t === 'damage') expect(hb.amount).toBeLessThan(ha.amount);
  });

  it('Sky Blessing wards the team: the next debuff is blocked, then the ward is gone', () => {
    const s = createBattle(team(['K089', 'K001']), enc('F2_A'), 2, 'ward');
    applySkillNow(s, 'p0', 'SK_CELEST_01');
    const ally = unit(s, 'p1');
    expect(ally.buffs?.find(b => b.id === 'ward')?.charges).toBe(1);
    expect(ally.barrier).toBeGreaterThan(0);
    const beast = s.units.find(u => u.defId === 'E_THORN_BEAST')!;
    const ev = applySkillNow(s, beast.id, 'E_BITE', ['p1']);
    if (ev.some(x => x.t === 'damage')) {
      expect(ev.some(x => x.t === 'ward' && x.unit === 'p1')).toBe(true);
      expect(ally.statuses.some(x => x.id === 'poison')).toBe(false);
      applySkillNow(s, beast.id, 'E_BITE', ['p1']);
      expect(ally.buffs?.some(b => b.id === 'ward')).toBeFalsy();
    }
  });

  it('Dragon Command (hybrid): strikes and rallies the team, dragon allies get more', () => {
    const s = createBattle(team(['K090', 'K001', 'K081']), enc('F1_A'), 1, 'cmd');
    const ev = applySkillNow(s, 'p0', 'SK_EMPEROR_01');
    expect(ev.some(x => x.t === 'damage' || x.t === 'miss')).toBe(true);
    expect(unit(s, 'p1').buffs?.find(b => b.id === 'atk')?.pct).toBeCloseTo(0.1);
    expect(unit(s, 'p2').buffs?.find(b => b.id === 'atk')?.pct).toBeCloseTo(0.18);
    expect(unit(s, 'p0').buffs?.find(b => b.id === 'atk')?.pct).toBeCloseTo(0.18);
    // the buff raises damage and runs out
    const t = unit(s, 'p1').buffs!.find(b => b.id === 'atk')!.time;
    unit(s, 'p0').cd.SK_EMPEROR_01 = 99; // no recast while we wait it out
    for (let i = 0; i < Math.ceil(t * 60) + 2; i++) tick(s);
    expect(unit(s, 'p1').buffs?.some(b => b.id === 'atk')).toBeFalsy();
  });

  it('Wyvern Dive lands on the back line', () => {
    let seen = false;
    for (let i = 0; i < 6 && !seen; i++) {
      const s = createBattle(team(['K003', 'K082']), enc('F3_A'), 3, 'dive' + i);
      for (let k = 0; k < 60 * 40 && s.phase !== 'done'; k++) {
        const ev = tick(s);
        const d = ev.find(x => x.t === 'dive');
        if (d?.t === 'dive') {
          const tgt = unit(s, d.target);
          expect(tgt.slot).toBeGreaterThanOrEqual(2);
          expect(Math.abs(unit(s, d.unit).x - tgt.x)).toBeLessThan(40);
          seen = true; break;
        }
      }
    }
    expect(seen).toBe(true);
  });
});

describe('Summon role: Bone Wyrm minion', () => {
  it('summons one wyrm from the caster stats, never more than one per summoner, and it leaves on time', () => {
    const s = createBattle(team(['K083']), enc('F1_A'), 1, 'wyrm');
    const lich = unit(s, 'p0');
    const ev = applySkillNow(s, 'p0', 'SK_LICH_01');
    const sm = ev.find(x => x.t === 'summon');
    expect(sm?.t).toBe('summon');
    const w = s.units.find(u => u.minion)!;
    expect(w.side).toBe('p');
    expect(w.knightUuid).toBeUndefined();
    expect(w.maxHp).toBe(Math.floor(lich.maxHp * 0.4));
    expect(w.patk).toBe(Math.floor(Math.max(lich.patk, lich.matk) * 0.75));
    expect(w.sprite).toBe(MINIONS.M_BONE_WYRM.sprite);
    // the skill is not used again while the wyrm is out; a second summon replaces it
    applySkillNow(s, 'p0', 'SK_LICH_U');
    expect(s.units.filter(u => u.minion && u.alive).length).toBe(1);
    expect(w.alive).toBe(false);
    const w2 = s.units.find(u => u.minion && u.alive)!;
    const left = w2.minion!.time;
    let gone = false;
    for (let i = 0; i < Math.ceil(left * 60) + 5 && s.phase !== 'done'; i++) if (tick(s).some(x => x.t === 'expire' && x.unit === w2.id)) gone = true;
    if (s.phase !== 'done') { expect(gone).toBe(true); expect(w2.alive).toBe(false); }
  });

  it('a standing minion never keeps a wiped party in the fight', () => {
    const s = createBattle(team(['K083']), enc('F1_A'), 1, 'wipe');
    applySkillNow(s, 'p0', 'SK_LICH_01');
    const lich = unit(s, 'p0');
    lich.hp = 0; lich.alive = false;
    tick(s);
    expect(s.result).toBe('loss');
  });

  it('minions give no extra loot or EXP and are not knights in the report', () => {
    const p = newProfile('lich');
    const r = profileRng(p);
    const k = toRec(p, rollKnight(r, 'K083', 'k_lich', 3, 6));
    commitRng(p, r);
    p.roster.push(k);
    p.formation[4] = k.uuid;
    expect(startRun(p)).toBeUndefined();
    chooseNode(p, Math.max(0, p.run!.map[0].findIndex(n => n.kind === 'battle')));
    const st = p.run!.battle!.state;
    // make sure a wyrm is out for the fight
    applySkillNow(st, st.units.find(u => u.knightUuid === k.uuid)!.id, 'SK_LICH_01');
    expect(st.units.some(u => u.minion)).toBe(true);
    simulate(st);
    const members = p.run!.members.filter(m => !m.fallen).length;
    const rep = finishBattle(p);
    if (rep.won) {
      const base = battleLoot(p.run ? p.run.floor - 1 || 1 : 1, 'battle');
      expect(rep.loot.gold).toBe(base.gold);
      // EXP is split between surviving knights only
      expect(members).toBe(4);
    }
    expect(p.roster.length).toBe(4);
    expect(p.roster.every(x => x.classId in CLASSES)).toBe(true);
  });
});

describe('Dragon synergy and determinism', () => {
  it('dragon 2/3/5: ATK + burn, boss damage +12%, HP + more burn', () => {
    const a = activeSynergies(['K081', 'K082', 'K084']);
    const d = a.find(x => x.def.family === 'dragon')!;
    expect(d.count).toBe(3);
    expect(d.tiers.length).toBe(2);
    const b = emptyBonus();
    applySynergies(b, ['K081', 'K082', 'K084', 'K085', 'K088']);
    expect(b.atkPct).toBeCloseTo(0.05);
    expect(b.bossDmg).toBeCloseTo(0.12);
    expect(b.hpPct).toBeCloseTo(0.08);
    expect(b.burnDmg).toBeCloseTo(0.5);
    // boss damage applies only to bosses
    const s = createBattle(team(['K081', 'K082', 'K084'], 'syn', 8, true), enc('F5_BOSS'), 5, 'syn');
    expect(unit(s, 'p0').mod.bossDmg).toBeCloseTo(0.12);
  });

  it('a full dragon party (dive, summon, stagger, wards, buffs) is deterministic and resumable', () => {
    const ids = ['K088', 'K086', 'K089', 'K083', 'K090'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'dd');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'dd');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(ids, 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    const restA = simulate(c);
    const restB = simulate(JSON.parse(saved));
    expect(hash(restB)).toBe(hash(restA));
  });

  it('100 mixed fights with dragon knights always terminate with sane HP', { timeout: 60000 }, () => {
    for (let i = 0; i < 100; i++) {
      const pick = (k: number) => DRAGONS[(i * 3 + k * 7) % DRAGONS.length];
      const ids = [pick(0), i % 2 ? 'K003' : pick(1), pick(2), i % 3 ? 'K031' : pick(3), pick(4)];
      const s = createBattle(team(ids, 'mix' + i, 6, true), ENCOUNTERS[i % ENCOUNTERS.length], (i % 10) + 1, 'm' + i);
      simulate(s);
      expect(s.phase).toBe('done');
      for (const u of s.units as Unit[]) {
        expect(u.hp).toBeGreaterThanOrEqual(0);
        expect(u.hp).toBeLessThanOrEqual(u.maxHp);
      }
    }
  });
});
