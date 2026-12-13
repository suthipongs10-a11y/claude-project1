/**
 * Tower depth (HANDOFF 9.12): what makes floors past the level cap real content. Pure numbers and tiny functions, no
 * rng, no time, no drawing; core/battle.ts reads them when a tower fight is built (EncounterDef.deep = the floor).
 *
 *  - depth scale   normal foes, chiefs and bosses grow past DEPTH_FROM on top of the floor scale (enemyStatFactor):
 *                  HP, attack and (a little) armour / resist, so gear, Fate and skills decide how deep a party goes
 *  - retinue       every big boss starts with minions (2 at floor 10-40, up to 6 deep) and its calls can bring the
 *                  total alive up to a cap
 *  - ward          a big boss's magic resistance, damage reflect (capped per blow by the attacker's max HP) and the
 *                  crowd rule (damage taken drops with every attacker past two), all rising in steps with its floor
 *  - chief         the large strong foe of every normal floor from 41 (game/depth.ts places them; their stat steps
 *                  every 5 floors live here)
 *
 * Every table below is the one place to tune that rule. A new boss needs none of this code: its EnemyDef carries
 * `retinue`, `element` and its signature move (HANDOFF 9.12).
 */

/** floors up to and including this are untouched by the depth scale and have no chiefs */
export const DEPTH_FROM = 40;

/**
 * Depth scale: a foe's HP, attack and armour / resist on floor f are multiplied by these on top of enemyStatFactor.
 * Piecewise linear in the floor between the rows `[floor, hp, atk, def]`, flat past the last row (the floor scale itself
 * keeps climbing there). The rows are the one place to tune how hard normal floors get once knights stop levelling
 * (`npm run depth`, HANDOFF 9.12): the floor scale alone grows 2.7x between floors 100 and 190, so past 100 the rows
 * fall to leave the net growth the owner-like party can climb with gear, Fate and skills. `def` (armour and resist) stays
 * small on purpose: it is what makes armour penetration, magic and big hits worth having deep down.
 */
export const DEPTH_CURVE: [floor: number, hp: number, atk: number, def: number][] = [
  [40, 1, 1, 1], [60, 1, 1, 1], [80, 1, 1, 1], [100, 1.8, 1.8, 1], [120, 2.2, 2.2, 1], [150, 1.25, 1.25, 1], [190, 1, 1, 1], [400, 1, 1, 1],
];
/**
 * The depth scale of the regular foes and the chiefs (HANDOFF 9.14): one HP and attack multiplier per 10-floor stretch,
 * starting with floors 41-50 (index 0), flat inside the stretch and flat past the last. Fitted with `npm run depth`
 * (owner party, Lv.100, owner gear) on the eighth floor of each stretch so the win rate falls smoothly whatever the zone
 * (the old curve left the hollows hard and the crypt easy): 78 ~98% (a sixth of its HP lost), 98 ~95%, 118 ~87%,
 * 133 ~70%, 148 ~50%, 168 ~25%, 188 ~8%. Bosses keep DEPTH_CURVE and BOSS_DEPTH. Refitted for the regular-foe skills of
 * core/mobs.ts (HANDOFF 9.15) together with NORMAL_TILT; blocks 0-2 keep their old effective HP/attack (v^0.76 / v^1.24).
 *
 * The tilt of each block between toughness and threat: HP = v / T, attack = v * T (v = NORMAL_BLOCK). 1 keeps the two
 * equal; a larger T makes the foes squishier and harder-hitting (fewer fights lost to the 150 s limit, more to a wipe).
 */
/** the last floor with a flat stretch value (the eighth floor of block 3); see depthScale */
export const NORMAL_GLIDE_FROM = 78;
export const NORMAL_TILT: number[] = [1, 1.15, 1.43, 1.9, 1.9, 2.0, 1.4, 1.4, 1.4, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5];
export const NORMAL_BLOCK: number[] = [1, 1.8, 4.4, 4.0, 2.6, 2.45, 2.4, 2.1, 1.95, 1.6, 1.47, 1.34, 1.164, 1.17, 1.058, 1.09, 1.05, 1.0, 1.0, 1.0];
/** extra scale on the first seven floors of a stretch (index as NORMAL_BLOCK): where a stretch's packs before its eighth floor are light, those
 *  floors would otherwise be easier than the floors before them */
export const NORMAL_EARLY: number[] = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1, 1.1, 1, 1.05, 1, 1, 1, 1];
function curve(floor: number, T: [number, number, number, number][] = DEPTH_CURVE): [number, number, number] {
  if (floor <= T[0][0]) return [T[0][1], T[0][2], T[0][3]];
  for (let i = 1; i < T.length; i++) {
    if (floor <= T[i][0]) {
      const k = (floor - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
      return [1, 2, 3].map(j => T[i - 1][j] + (T[i][j] - T[i - 1][j]) * k) as [number, number, number];
    }
  }
  const l = T[T.length - 1];
  return [l[1], l[2], l[3]];
}
export function depthScale(floor: number, kind: 'boss' | 'normal' = 'boss'): { hp: number; atk: number; def: number } {
  if (floor <= DEPTH_FROM) return { hp: 1, atk: 1, def: 1 };
  if (kind === 'normal') {
    const at = (b: number) => { const i = Math.min(NORMAL_BLOCK.length - 1, Math.max(0, b)), v = NORMAL_BLOCK[i], t = NORMAL_TILT[Math.min(i, NORMAL_TILT.length - 1)]; return { hp: v / t, atk: v * t }; };
    const b = Math.floor((floor - 41) / 10);
    // up to floor 78 each stretch is flat (as fitted and pinned). Past it the block values are anchors on the eighth floor of
    // their stretch and the floors between glide from one anchor to the next: a flat step made the first floors of a stretch
    // easier than the last floors of the one before (161 was won 80% of the time, 148 only 55%)
    if (floor <= NORMAL_GLIDE_FROM) { const x = at(b); return { hp: x.hp, atk: x.atk, def: 1 }; }
    const k = Math.floor((floor - NORMAL_GLIDE_FROM - 1) / 10), w = (floor - NORMAL_GLIDE_FROM - k * 10) / 10;
    const lo = at(3 + k), hi = at(4 + k);
    const early = (floor - 1) % 10 < 7 ? NORMAL_EARLY[Math.min(NORMAL_EARLY.length - 1, b)] ?? 1 : 1;
    return { hp: Math.pow(lo.hp, 1 - w) * Math.pow(hi.hp, w) * early, atk: Math.pow(lo.atk, 1 - w) * Math.pow(hi.atk, w) * early, def: 1 };
  }
  const [hp, atk, def] = curve(floor);
  return { hp, atk, def };
}

/**
 * Extra HP / attack of a big boss by the floor it stands on, over BOSS_WALL (and not over the depth scale): piecewise
 * linear in floor between these points (`[floor, hp, atk]`), flat after the last. Tuned with `npm run depth` so the
 * owner-like party (Lv.100, skills Lv.5, fair gear) meets HANDOFF 9.12's targets; floors up to 80 stay as BOSS_WALL tuned them.
 */
export const BOSS_DEPTH: [floor: number, hp: number, atk: number][] = [
  [10, 0.97, 0.97], [20, 0.98, 0.98], [30, 0.9, 0.9], [40, 0.9, 0.9], [80, 1, 1], [100, 0.57, 0.57], [120, 0.3, 0.3], [150, 0.52, 0.52], [190, 0.47, 0.47], [400, 0.47, 0.47],
];
export function bossDepth(floor: number): { hp: number; atk: number } {
  const T = BOSS_DEPTH;
  if (floor <= T[0][0]) return { hp: T[0][1], atk: T[0][2] };
  for (let i = 1; i < T.length; i++) {
    if (floor <= T[i][0]) {
      const k = (floor - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
      return { hp: T[i - 1][1] + (T[i][1] - T[i - 1][1]) * k, atk: T[i - 1][2] + (T[i][2] - T[i - 1][2]) * k };
    }
  }
  return { hp: T[T.length - 1][1], atk: T[T.length - 1][2] };
}

/**
 * Retinue: minions a big boss fights with. `start` stand beside it from the first second; its calls (EnemyDef.phases
 * `call`) bring more but never past `cap` alive. Steps by floor (first row whose `from` is not above the floor).
 */
export const RETINUE_STEPS: { from: number; start: number; cap: number }[] = [
  { from: 1, start: 2, cap: 4 },
  { from: 41, start: 3, cap: 5 },
  { from: 61, start: 4, cap: 6 },
  { from: 81, start: 5, cap: 6 },
  { from: 101, start: 6, cap: 6 },
];
export function retinueFor(floor: number): { start: number; cap: number } {
  let r = RETINUE_STEPS[0];
  for (const x of RETINUE_STEPS) if (floor >= x.from) r = x;
  return { start: r.start, cap: r.cap };
}

/**
 * Boss ward by the floor the boss stands on (steps; the first row whose `from` is not above the floor):
 *   mres      share of every magic blow the boss shrugs off
 *   reflect   share of each blow's damage returned to the attacker, at most `cap` of the attacker's max HP per blow
 *             (so nothing is felled by it), never from damage over time or a reflected blow
 *   crowd     damage the boss takes falls by this much for each attacker past two that hit it in the last `CROWD.window`
 *             seconds, down to at most `1 - CROWD.max`
 */
export const WARD_STEPS: { from: number; mres: number; reflect: number; cap: number; crowd: number }[] = [
  { from: 1, mres: 0, reflect: 0, cap: 0, crowd: 0 },
  { from: 11, mres: 0.03, reflect: 0.01, cap: 0.02, crowd: 0.01 },
  { from: 31, mres: 0.1, reflect: 0.04, cap: 0.04, crowd: 0.04 },
  { from: 51, mres: 0.16, reflect: 0.06, cap: 0.05, crowd: 0.05 },
  { from: 71, mres: 0.22, reflect: 0.08, cap: 0.06, crowd: 0.06 },
  { from: 101, mres: 0.3, reflect: 0.1, cap: 0.07, crowd: 0.07 },
  { from: 141, mres: 0.38, reflect: 0.12, cap: 0.08, crowd: 0.08 },
  { from: 181, mres: 0.45, reflect: 0.14, cap: 0.09, crowd: 0.09 },
];
export const CROWD = { free: 2, window: 3, max: 0.3 };
export interface Ward { mres: number; reflect: number; cap: number; crowd: number }
export function wardFor(floor: number): Ward {
  let w = WARD_STEPS[0];
  for (const x of WARD_STEPS) if (floor >= x.from) w = x;
  return { mres: w.mres, reflect: w.reflect, cap: w.cap, crowd: w.crowd };
}

/**
 * Floor chiefs (หัวหน้าฝูง): from floor 41 every normal floor holds `chiefCount` of them, one more every 20 floors
 * (41-60: 1, 61-80: 2, 81-100: 3, 101+: CHIEF.max). Their strength steps up every `CHIEF.step` floors.
 */
export const CHIEF = { from: DEPTH_FROM + 1, per: 20, max: 4, step: 5, hp: 1.8, atk: 1.25, def: 1.5, hpStep: 0.04, atkStep: 0.03 };
export function chiefCount(floor: number): number {
  if (floor < CHIEF.from) return 0;
  return Math.min(CHIEF.max, 1 + Math.floor((floor - CHIEF.from) / CHIEF.per));
}
/** how many 5-floor steps a chief on this floor has climbed (0 on floors 41-45) */
export const chiefStep = (floor: number) => Math.max(0, Math.floor((floor - CHIEF.from) / CHIEF.step));
/** a chief's multipliers over its base enemy (before the floor scale and depth scale every foe gets) */
export function chiefMul(floor: number): { hp: number; atk: number; def: number } {
  const n = chiefStep(floor);
  return { hp: CHIEF.hp * (1 + CHIEF.hpStep * n), atk: CHIEF.atk * (1 + CHIEF.atkStep * n), def: CHIEF.def };
}
