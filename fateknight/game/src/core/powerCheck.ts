/**
 * แถบเตือนพลัง (power-vs-requirement bar, docs/HUB_FEATURES_TH.md): before a team is sent into a fight that can
 * kill, the team's power is set against a recommended power for that fight, as a traffic light.
 *
 * Both numbers come from the game's one power formula (`unitPower`, the same per-unit sum the arena shows as
 * "พลังรบ", core/arena.ts snapPower), applied to the units of the battle the fight would actually create
 * (createBattle with the real party, bonuses, synergies, run boons, current HP and the encounter at its tier).
 * The enemy side's power times the green ratio is the "recommended power".
 *
 * The band thresholds are not guesses: `npm run power-calib` (scripts/powerCalib.ts) runs thousands of seeded
 * fights over sample floors and fight kinds with teams of every strength and measures win and death rates by
 * ratio. The table it printed when these numbers were set is in docs/HUB_FEATURES_TH.md.
 *
 * Pure: reads a BattleState, never runs or changes one.
 */
import { TUNE, type BattleState, type Unit } from './battle';

export type Band = 'green' | 'yellow' | 'orange' | 'red';
export type CheckKind = 'tower' | 'quest' | 'arena';

/**
 * team power ÷ enemy power at which each band starts (green ≥ green, yellow ≥ yellow, orange ≥ orange, else red).
 * Calibrated by scripts/powerCalib.ts (4,600 seeded fights, floors 1-80, every fight kind), measured per band:
 *   green  ≥ 1.6   win 100%, a knight died in 3% of fights
 *   yellow ≥ 1.05  win 99%,  a knight died in 32%
 *   orange ≥ 0.7   win 76%,  a knight died in 64%
 *   red    < 0.7   win 16%,  a knight died in 94% (a loss is a wipe)
 */
export const POWER_BANDS = { green: 1.6, yellow: 1.05, orange: 0.7 } as const;

/** the arena compares two snapshots (attacker ÷ defender power, nobody dies): its own calibration, information only.
 *  Measured (1,000 fights): green 98% attacker wins, yellow 71%, orange 40%, red 6% */
export const ARENA_BANDS = { green: 1.3, yellow: 1.0, orange: 0.9 } as const;

/**
 * Power of one unit: the arena's formula (core/arena.ts snapPower sums exactly this over a team at full HP).
 * `current`: count the unit's HP as it stands (a climber carrying damage between floors) instead of its maximum.
 */
export function unitPower(u: Unit, current = false): number {
  const mul = 1 + (u.mod.skill ?? 0) + (u.mod.ult ?? 0) * 0.5 + u.crit * (1 + u.mod.critDmg) + u.mod.lifesteal + u.mod.cdr + u.mod.evade + (u.mod.trueDmg ?? 0);
  const hp = current ? Math.max(0, Math.min(u.hp, u.maxHp)) : u.maxHp;
  return ((hp / TUNE.hpScale) * 0.4 + Math.max(u.patk, u.matk) * 2.2 + (u.armor + u.resist) * 0.6 + u.barrier * 0.1) * mul * (1 + (u.speed - 50) / 200);
}

/** a side's power in a battle state (living units, minions and training dummies left out), current HP */
export function sidePower(s: BattleState, side: 'p' | 'e'): number {
  let sum = 0;
  for (const u of s.units) if (u.side === side && u.alive && !u.minion && !u.dummy) sum += unitPower(u, true);
  return Math.round(sum);
}

export function bandOf(ratio: number, bands: { green: number; yellow: number; orange: number } = POWER_BANDS): Band {
  return ratio >= bands.green ? 'green' : ratio >= bands.yellow ? 'yellow' : ratio >= bands.orange ? 'orange' : 'red';
}

export interface PowerCheck {
  /** the team's power as it would enter the fight */
  team: number;
  /** recommended power: the enemy side's power × the green ratio */
  need: number;
  /** team ÷ enemy power */
  ratio: number;
  band: Band;
  kind: CheckKind;
  /** the one plain Thai line under the bar */
  line: string;
}

export const BAND_TH: Record<Band, string> = { green: 'ปลอดภัย', yellow: 'พอไหว', orange: 'เสี่ยง', red: 'เสี่ยงสูง' };

/** the plain line per band and fight kind (tower fights kill for good; quests only injure; the arena hurts nobody) */
export function bandLine(band: Band, kind: CheckKind): string {
  if (kind === 'quest') {
    return { green: 'ปลอดภัย — ทีมแข็งพอสำหรับภารกิจนี้', yellow: 'พอไหว — อาจมีอัศวินล้ม (บาดเจ็บ ไม่ตาย)',
      orange: 'เสี่ยง — อาจทำภารกิจไม่สำเร็จ อัศวินที่ล้มจะบาดเจ็บ', red: 'เสี่ยงสูง — น่าจะล้มเหลว (ภารกิจไม่มีใครตาย แต่บาดเจ็บได้)' }[band];
  }
  if (kind === 'arena') {
    return { green: 'พลังทีมเหนือกว่าชัดเจน (ข้อมูลเท่านั้น — อารีน่าไม่มีใครตาย)', yellow: 'พลังใกล้เคียงหรือสูงกว่าเล็กน้อย — องค์ประกอบทีมตัดสิน',
      orange: 'พลังต่ำกว่าเล็กน้อย — ยังชนะได้ถ้าจัดทีมดี', red: 'พลังต่ำกว่ามาก — น่าจะแพ้ (ข้อมูลเท่านั้น)' }[band];
  }
  return { green: 'ปลอดภัย — ทีมแข็งพอ ไม่น่ามีใครล้ม', yellow: 'พอไหว — น่าจะชนะ แต่อาจมีอัศวินล้มและตายถาวร',
    orange: 'เสี่ยง — แพ้ได้ราว 1 ใน 4 ครั้ง อัศวินที่ล้มจะตายถาวร', red: 'เสี่ยงสูง — อัศวินอาจตายถาวร' }[band];
}

/** the check for a battle that is about to start (its state built but not run) */
export function checkBattle(s: BattleState, kind: CheckKind = 'tower'): PowerCheck {
  const team = sidePower(s, 'p');
  const foe = Math.max(1, sidePower(s, 'e'));
  return checkPowers(team, foe, kind);
}

/** the check from two powers (the arena: attacker vs defender snapshot power) */
export function checkPowers(team: number, foe: number, kind: CheckKind = 'tower'): PowerCheck {
  const bands = kind === 'arena' ? ARENA_BANDS : POWER_BANDS;
  const ratio = team / Math.max(1, foe);
  const band = bandOf(ratio, bands);
  return { team: Math.round(team), need: Math.ceil(Math.max(1, foe) * bands.green), ratio, band, kind, line: bandLine(band, kind) };
}

/** the worst of several checks (lowest ratio): a block of the tower is as risky as its hardest fight */
export const worstCheck = (cs: PowerCheck[]): PowerCheck | undefined => cs.reduce<PowerCheck | undefined>((a, c) => (!a || c.ratio < a.ratio ? c : a), undefined);

/** red needs an explicit confirm where knights can die for good (the tower) */
export const needsConfirm = (c: PowerCheck | undefined) => !!c && c.kind === 'tower' && c.band === 'red';
