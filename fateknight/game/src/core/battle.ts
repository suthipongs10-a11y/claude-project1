/**
 * Deterministic turn-based BattleEngine (GDD ch.11-14).
 *
 * The state is plain JSON (save/resume friendly). `step()` advances one beat
 * (round start, one actor's action, or round end) and returns events that the
 * presentation layer animates. Presentation never mutates battle state.
 */
import { ENEMIES, SKILLS, CLASSES, type EncounterDef, type SkillDef, type StatusId, type Effect } from './data';
import { derive, type KnightInstance } from './knight';
import { Rng, seedState, type RngState } from './rng';

export type Side = 'p' | 'e';

export interface Status { id: StatusId; turns: number; stacks: number; power: number }

export interface Unit {
  id: string;
  side: Side;
  slot: number; // 0-1 front, 2-4 back
  defId: string;
  name: string;
  sprite: string;
  knightUuid?: string;
  maxHp: number; hp: number;
  patk: number; matk: number; armor: number; resist: number;
  speed: number; crit: number; dex: number; agi: number; wis: number;
  energy: number;
  cd: Record<string, number>;
  basic: string;
  skills: string[];
  ultimate?: string;
  autoUlt: boolean;
  statuses: Status[];
  barrier: number;
  guardedBy?: string;
  alive: boolean;
  deathsDoor: boolean;
  ddCharges: number;
  boss: boolean;
  breakMeter: number;
  tally: { dmg: number; heal: number; kills: number; guarded: number };
}

export interface Intent { skill: string; target: string }

export interface BattleState {
  version: 1;
  rng: RngState;
  floor: number;
  round: number;
  phase: 'round_start' | 'acting' | 'round_end' | 'done';
  queue: string[];
  units: Unit[];
  intents: Record<string, Intent>;
  result?: 'win' | 'loss' | 'retreat';
  log: number; // events emitted so far (for replay hashes)
}

export type BattleEvent =
  | { t: 'round'; n: number }
  | { t: 'intent'; unit: string; skill: string; target: string }
  | { t: 'turn'; unit: string }
  | { t: 'skip'; unit: string; reason: 'stun' }
  | { t: 'act'; unit: string; skill: string; targets: string[]; ultimate: boolean }
  | { t: 'damage'; unit: string; source: string; amount: number; absorbed: number; crit: boolean; hp: number; dot?: StatusId }
  | { t: 'miss'; unit: string; source: string }
  | { t: 'heal'; unit: string; amount: number; hp: number }
  | { t: 'barrier'; unit: string; amount: number; total: number }
  | { t: 'guard'; unit: string; by: string }
  | { t: 'intercept'; unit: string; by: string }
  | { t: 'status'; unit: string; status: StatusId; on: boolean; stacks: number }
  | { t: 'selfcost'; unit: string; amount: number; hp: number }
  | { t: 'deathsdoor'; unit: string }
  | { t: 'death'; unit: string; killer?: string }
  | { t: 'energy'; unit: string; value: number }
  | { t: 'rage'; pct: number }
  | { t: 'end'; result: 'win' | 'loss' };

const ROUND_LIMIT = 30;
/** Playtest tuning knobs on top of GDD appendix C baselines (raw values made P1 fights trivial). */
export const TUNE = { enemyHp: 2.0, enemyAtk: 1.9, bossHp: 2.6 };
const RAGE_START = 12;

// ------------------------------------------------------------------ setup
export interface PartyMember { knight: KnightInstance; slot: number; deathsDoorUsed?: boolean; hp?: number }

export function enemyStatFactor(floor: number): number {
  const f = floor - 1;
  return 1 + 0.045 * f + 0.0007 * f * f;
}

export function createBattle(party: PartyMember[], enc: EncounterDef, floor: number, seed: number | string): BattleState {
  const units: Unit[] = [];
  for (const m of party) {
    const k = m.knight;
    const c = CLASSES[k.classId];
    const d = derive(k);
    units.push({
      id: `p${m.slot}`, side: 'p', slot: m.slot, defId: c.id, name: k.name, sprite: c.sprite, knightUuid: k.uuid,
      maxHp: d.maxHp, hp: Math.max(1, Math.min(d.maxHp, m.hp ?? d.maxHp)), patk: d.patk, matk: d.matk, armor: d.armor, resist: d.resist,
      speed: d.speed, crit: d.crit, dex: d.stats.DEX, agi: d.stats.AGI, wis: d.stats.WIS,
      energy: 0, cd: {}, basic: c.range === 'melee' ? 'BASIC_MELEE' : c.id === 'K062' ? 'BASIC_MAGIC' : 'BASIC_RANGED',
      skills: [c.skills[0]], ultimate: c.skills[1], autoUlt: true, statuses: [], barrier: 0,
      alive: true, deathsDoor: !!m.deathsDoorUsed, ddCharges: m.deathsDoorUsed ? 0 : 1, boss: false, breakMeter: 0,
      tally: { dmg: 0, heal: 0, kills: 0, guarded: 0 },
    });
  }
  const fac = enemyStatFactor(floor);
  enc.slots.forEach((eid, slot) => {
    if (!eid) return;
    const e = ENEMIES[eid];
    const hp = Math.floor(e.hp * fac * (e.boss ? TUNE.bossHp : TUNE.enemyHp));
    units.push({
      id: `e${slot}`, side: 'e', slot, defId: e.id, name: e.name, sprite: e.sprite,
      maxHp: hp, hp, patk: Math.floor(e.atk * fac * TUNE.enemyAtk), matk: Math.floor(e.atk * fac * TUNE.enemyAtk), armor: e.armor, resist: e.resist,
      speed: e.speed, crit: 0.05, dex: e.dex, agi: e.agi, wis: 5,
      energy: 0, cd: {}, basic: e.basic, skills: [...e.skills], autoUlt: false, statuses: [], barrier: 0,
      alive: true, deathsDoor: false, ddCharges: 0, boss: !!e.boss, breakMeter: 0,
      tally: { dmg: 0, heal: 0, kills: 0, guarded: 0 },
    });
  });
  return { version: 1, rng: seedState(seed), floor, round: 0, phase: 'round_start', queue: [], units, intents: {}, log: 0 };
}

// ------------------------------------------------------------------ helpers
const byId = (s: BattleState, id: string) => s.units.find(u => u.id === id)!;
const alive = (s: BattleState, side: Side) => s.units.filter(u => u.alive && u.side === side);
const foe = (side: Side): Side => (side === 'p' ? 'e' : 'p');
const hasStatus = (u: Unit, id: StatusId) => u.statuses.some(x => x.id === id);
const hpPct = (u: Unit) => u.hp / u.maxHp;
const effSpeed = (u: Unit) => Math.floor(u.speed * (hasStatus(u, 'slow') ? 0.8 : 1));

export function peekActor(s: BattleState): Unit | undefined {
  if (s.phase !== 'acting') return undefined;
  for (const id of s.queue) {
    const u = byId(s, id);
    if (u.alive) return u;
  }
  return undefined;
}

// ------------------------------------------------------------------ targeting
function pickTargets(s: BattleState, rng: Rng, actor: Unit, sk: SkillDef, forced?: string): Unit[] {
  const enemies = alive(s, foe(actor.side));
  const allies = alive(s, actor.side);
  if (sk.target === 'self') return [actor];
  if (sk.target === 'ally_all') return allies;
  if (sk.target === 'ally_lowest') {
    const pool = sk.effects.some(e => e.kind === 'guard') ? allies.filter(a => a.id !== actor.id) : allies;
    const list = (pool.length ? pool : allies).slice().sort((a, b) => hpPct(a) - hpPct(b) || a.id.localeCompare(b.id));
    return [list[0]];
  }
  if (!enemies.length) return [];
  if (forced) {
    const f = enemies.find(e => e.id === forced);
    if (f) return [f];
  }
  if (sk.target === 'enemy_all') return enemies;
  const front = enemies.filter(e => e.slot < 2);
  const back = enemies.filter(e => e.slot >= 2);
  if (sk.target === 'enemy_any_lowest') {
    return [enemies.slice().sort((a, b) => hpPct(a) - hpPct(b) || a.id.localeCompare(b.id))[0]];
  }
  if (sk.target === 'enemy_back') return [rng.pick(back.length ? back : front)];
  const primary = rng.pick(front.length ? front : back);
  if (sk.target === 'enemy_line2') {
    const lane = primary.slot === 0 ? [2, 3] : primary.slot === 1 ? [3, 4] : [];
    const second = back.find(b => lane.includes(b.slot) && b.id !== primary.id);
    return second ? [primary, second] : [primary];
  }
  return [primary];
}

function chooseSkill(s: BattleState, u: Unit): string {
  if (u.ultimate && u.autoUlt && u.energy >= 100) return u.ultimate;
  const def = u.side === 'e' ? ENEMIES[u.defId] : undefined;
  if (def?.pattern) {
    const p = def.pattern;
    if (s.round >= p.first && (s.round - p.first) % p.every === 0) return p.skill;
  }
  for (const id of u.skills) {
    if ((u.cd[id] ?? 0) > 0) continue;
    const sk = SKILLS[id];
    if (sk.when === 'ally_hurt') {
      const guard = sk.effects.some(e => e.kind === 'guard');
      const hurt = alive(s, u.side).some(a => (!guard || a.id !== u.id) && hpPct(a) < 0.7 && !(guard && a.guardedBy));
      if (!hurt) continue;
    }
    return id;
  }
  return u.basic;
}

// ------------------------------------------------------------------ core resolution
function addStatus(u: Unit, id: StatusId, turns: number, stacks: number, power: number, ev: BattleEvent[]) {
  if (id === 'stun' && u.boss) {
    u.breakMeter += 30;
    if (u.breakMeter < 100) return;
    u.breakMeter = 0;
  }
  const ex = u.statuses.find(x => x.id === id);
  if (ex) {
    ex.turns = Math.max(ex.turns, turns);
    if (id === 'poison' || id === 'burn') ex.stacks = Math.min(3, ex.stacks + stacks);
    ex.power = Math.max(ex.power, power);
  } else {
    u.statuses.push({ id, turns, stacks: Math.max(1, stacks), power });
  }
  ev.push({ t: 'status', unit: u.id, status: id, on: true, stacks: u.statuses.find(x => x.id === id)!.stacks });
}

function rageMul(s: BattleState, u: Unit): number {
  if (u.side !== 'e' || s.round <= RAGE_START) return 1;
  return 1 + Math.min(0.5, Math.floor((s.round - RAGE_START) / 3 + 1) * 0.1);
}

function applyLethal(s: BattleState, target: Unit, ev: BattleEvent[], killer?: Unit) {
  if (target.hp > 0) return;
  if (target.side === 'p' && target.ddCharges > 0) {
    target.ddCharges--;
    target.deathsDoor = true;
    target.hp = 1;
    ev.push({ t: 'deathsdoor', unit: target.id });
    return;
  }
  target.hp = 0;
  target.alive = false;
  target.statuses = [];
  target.barrier = 0;
  for (const u of s.units) if (u.guardedBy === target.id) u.guardedBy = undefined;
  if (killer) killer.tally.kills++;
  ev.push({ t: 'death', unit: target.id, killer: killer?.id });
}

function dealDamage(s: BattleState, rng: Rng, src: Unit, tgt0: Unit, e: Extract<Effect, { kind: 'damage' }>, ev: BattleEvent[], hitOnce: Set<string>) {
  let tgt = tgt0;
  if (tgt.guardedBy) {
    const g = byId(s, tgt.guardedBy);
    tgt.guardedBy = undefined;
    if (g.alive && g.id !== src.id) {
      ev.push({ t: 'intercept', unit: tgt.id, by: g.id });
      g.tally.guarded++;
      tgt = g;
    }
  }
  if (e.type === 'physical') {
    const hit = Math.min(1, Math.max(0.6, 0.9 + (src.dex - tgt.agi) * 0.005));
    if (!rng.chance(hit)) {
      ev.push({ t: 'miss', unit: tgt.id, source: src.id });
      return;
    }
  }
  const atk = (e.type === 'physical' ? src.patk : src.matk) * (hasStatus(src, 'weaken') ? 0.8 : 1);
  const def = e.type === 'physical' ? tgt.armor * (1 - (e.ignoreArmor ?? 0)) : tgt.resist;
  const crit = rng.chance(src.crit);
  let mods = rageMul(s, src) * (0.95 + rng.next() * 0.1);
  if (hasStatus(tgt, 'mark')) mods *= 1.15 + (e.markBonus ?? 0);
  const raw = Math.max(1, Math.floor((atk * e.coef * 100) / (100 + def) * (crit ? 1.5 : 1) * mods));
  const absorbed = Math.min(tgt.barrier, raw);
  tgt.barrier -= absorbed;
  const dmg = raw - absorbed;
  tgt.hp -= dmg;
  src.tally.dmg += dmg;
  ev.push({ t: 'damage', unit: tgt.id, source: src.id, amount: dmg, absorbed, crit, hp: Math.max(0, tgt.hp) });
  if (tgt.hp > 0 && !hitOnce.has(tgt.id)) {
    hitOnce.add(tgt.id);
    tgt.energy = Math.min(100, tgt.energy + 5);
  }
  applyLethal(s, tgt, ev, src);
}

function act(s: BattleState, rng: Rng, u: Unit, skillId: string, forcedTarget: string | undefined, ev: BattleEvent[]) {
  const sk = SKILLS[skillId];
  const targets = pickTargets(s, rng, u, sk, forcedTarget);
  if (!targets.length) return;
  ev.push({ t: 'act', unit: u.id, skill: sk.id, targets: targets.map(t => t.id), ultimate: !!sk.ultimate });
  if (sk.ultimate) u.energy = 0;
  else if (sk.cooldown > 0) u.cd[sk.id] = sk.cooldown;
  const hitOnce = new Set<string>();
  for (const e of sk.effects) {
    if (!u.alive) break;
    switch (e.kind) {
      case 'selfCost': {
        const amt = Math.max(1, Math.floor(u.maxHp * e.pctMaxHp));
        // self-cost never kills (GDD: explicit sacrifice is separate)
        const take = Math.min(amt, u.hp - 1);
        u.hp -= take;
        ev.push({ t: 'selfcost', unit: u.id, amount: take, hp: u.hp });
        break;
      }
      case 'damage':
        for (const t of targets) if (t.alive) dealDamage(s, rng, u, t, e, ev, hitOnce);
        break;
      case 'heal':
        for (const t of targets) {
          if (!t.alive) continue;
          const amt = Math.floor((10 + 2 * u.wis) * e.coef);
          const real = Math.min(amt, t.maxHp - t.hp);
          t.hp += real;
          u.tally.heal += real;
          ev.push({ t: 'heal', unit: t.id, amount: real, hp: t.hp });
        }
        break;
      case 'status':
        for (const t of targets) {
          if (!t.alive) continue;
          if (e.chance !== undefined && !rng.chance(e.chance)) continue;
          addStatus(t, e.status, e.turns, e.stacks ?? 1, Math.floor(u.patk * 0.25), ev);
        }
        break;
      case 'barrier':
        for (const t of targets) {
          if (!t.alive) continue;
          const base = e.ofCaster ? u.maxHp : t.maxHp;
          const amt = Math.floor(base * e.pctMaxHp);
          t.barrier += amt;
          ev.push({ t: 'barrier', unit: t.id, amount: amt, total: t.barrier });
        }
        break;
      case 'guard':
        for (const t of targets) {
          if (!t.alive || t.id === u.id) continue;
          t.guardedBy = u.id;
          ev.push({ t: 'guard', unit: t.id, by: u.id });
        }
        break;
      case 'cleanse':
        for (const t of targets) {
          let n = e.count;
          t.statuses = t.statuses.filter(st => {
            if (n > 0 && ['poison', 'burn', 'slow', 'mark', 'weaken', 'stun'].includes(st.id)) {
              n--;
              ev.push({ t: 'status', unit: t.id, status: st.id, on: false, stacks: 0 });
              return false;
            }
            return true;
          });
        }
        break;
    }
  }
  if (skillId === u.basic && u.alive) u.energy = Math.min(100, u.energy + 10);
  if (u.alive) ev.push({ t: 'energy', unit: u.id, value: u.energy });
}

function checkEnd(s: BattleState, ev: BattleEvent[]): boolean {
  if (!alive(s, 'e').length) { s.result = 'win'; }
  else if (!alive(s, 'p').length || s.round >= ROUND_LIMIT) { s.result = 'loss'; }
  if (s.result) {
    s.phase = 'done';
    ev.push({ t: 'end', result: s.result as 'win' | 'loss' });
    return true;
  }
  return false;
}

// ------------------------------------------------------------------ public step
export interface Command { skill?: string; target?: string }

export function step(s: BattleState, cmd?: Command): BattleEvent[] {
  const ev: BattleEvent[] = [];
  if (s.phase === 'done') return ev;
  const rng = new Rng(s.rng);

  if (s.phase === 'round_start') {
    s.round++;
    ev.push({ t: 'round', n: s.round });
    if (s.round > RAGE_START && (s.round - RAGE_START - 1) % 3 === 0) ev.push({ t: 'rage', pct: Math.round((rageMul(s, { side: 'e' } as Unit) - 1) * 100) });
    for (const u of s.units) {
      if (!u.alive) continue;
      for (const k of Object.keys(u.cd)) u.cd[k] = Math.max(0, u.cd[k] - 1);
      u.energy = Math.min(100, u.energy + 10);
    }
    s.intents = {};
    for (const u of alive(s, 'e')) {
      const sk = chooseSkill(s, u);
      const tg = pickTargets(s, rng, u, SKILLS[sk]);
      if (tg.length) {
        s.intents[u.id] = { skill: sk, target: tg[0].id };
        ev.push({ t: 'intent', unit: u.id, skill: sk, target: tg[0].id });
      }
    }
    s.queue = s.units.filter(u => u.alive)
      .sort((a, b) => effSpeed(b) - effSpeed(a) || a.id.localeCompare(b.id))
      .map(u => u.id);
    s.phase = 'acting';
  } else if (s.phase === 'acting') {
    let u: Unit | undefined;
    while (s.queue.length) {
      const c = byId(s, s.queue.shift()!);
      if (c.alive) { u = c; break; }
    }
    if (!u) {
      s.phase = 'round_end';
    } else {
      ev.push({ t: 'turn', unit: u.id });
      if (hasStatus(u, 'stun')) {
        u.statuses = u.statuses.filter(x => x.id !== 'stun');
        ev.push({ t: 'skip', unit: u.id, reason: 'stun' });
        ev.push({ t: 'status', unit: u.id, status: 'stun', on: false, stacks: 0 });
      } else {
        let skill: string;
        let target: string | undefined;
        if (u.side === 'p' && cmd?.skill && canUse(u, cmd.skill)) {
          skill = cmd.skill;
          target = cmd.target;
        } else if (u.side === 'e' && s.intents[u.id]) {
          skill = s.intents[u.id].skill;
          target = s.intents[u.id].target;
        } else {
          skill = chooseSkill(s, u);
        }
        act(s, rng, u, skill, target, ev);
      }
      if (!s.queue.some(id => byId(s, id).alive)) s.phase = 'round_end';
      checkEnd(s, ev);
    }
  } else if (s.phase === 'round_end') {
    for (const u of s.units) {
      if (!u.alive) continue;
      for (const st of u.statuses) {
        if ((st.id === 'poison' || st.id === 'burn') && u.alive) {
          const dmg = Math.max(1, st.power * st.stacks);
          u.hp -= dmg;
          ev.push({ t: 'damage', unit: u.id, source: u.id, amount: dmg, absorbed: 0, crit: false, hp: Math.max(0, u.hp), dot: st.id });
          applyLethal(s, u, ev);
        }
      }
      if (!u.alive) continue;
      u.statuses = u.statuses.filter(st => {
        st.turns--;
        if (st.turns <= 0) {
          ev.push({ t: 'status', unit: u.id, status: st.id, on: false, stacks: 0 });
          return false;
        }
        return true;
      });
    }
    if (!checkEnd(s, ev)) s.phase = 'round_start';
  }
  s.rng = rng.state;
  s.log += ev.length;
  return ev;
}

export function canUse(u: Unit, skill: string): boolean {
  if (skill === u.basic) return true;
  if (skill === u.ultimate) return u.energy >= 100;
  return u.skills.includes(skill) && (u.cd[skill] ?? 0) === 0;
}

/** Run to completion (tests, balance sims). */
export function simulate(s: BattleState, maxSteps = 5000): BattleEvent[] {
  const all: BattleEvent[] = [];
  for (let i = 0; i < maxSteps && s.phase !== 'done'; i++) all.push(...step(s));
  return all;
}
