/**
 * แถบเตือนพลัง for the tower (core/powerCheck.ts has the formula and the bands): the checks the climb screen and
 * the tower gate show. Every check builds the battle the fight would really start (tower.ts nodeBattle: the same
 * party, HP, bonuses, synergies, run boons and encounter tier) and reads it; nothing is stored or simulated.
 */
import { CAMP_FLOOR, nodeBattle, TOP_FLOOR, floorNodes, type MapNode, type RunMember, type RunState } from './tower';
import { canFight, knight, type Profile } from './profile';
import { checkBattle, checkPowers, sidePower, worstCheck, type PowerCheck } from '../core/powerCheck';
import { stretchOf } from './stretches';
import { questParty, writOf } from './quests';
import { createQuestBattle, isFieldQuest } from '../core/questBattle';
import { ESCORT, escortFoePower } from '../core/field/escort';

const FIGHTS = new Set(['battle', 'elite', 'boss', 'recovery']);
export const isFight = (n: MapNode | undefined) => !!n && FIGHTS.has(n.kind);

/** the check for fight node `idx` of the current floor (undefined: not a fight) */
export function nodeCheck(p: Profile, idx: number): PowerCheck | undefined {
  const run = p.run;
  if (!run || run.done) return undefined;
  const node = floorNodes(run)[idx];
  if (!isFight(node)) return undefined;
  return checkBattle(nodeBattle(p, run, node));
}

/** one fight of a block, as the block check measured it */
export interface BlockFight { floor: number; kind: 'battle' | 'boss'; enc: string; check: PowerCheck }
export interface BlockCheck {
  /** the first fight of the block (what the "climb" button sends the team into first) */
  first?: BlockFight;
  /** the hardest fight on the sweep's path (regular fights and both bosses; elites are never taken by the sweep) */
  worst?: BlockFight;
  fights: BlockFight[];
}

/** the climbers startRun would take: the formation's fighters at full HP, nobody's Death's Door used */
function freshMembers(p: Profile): RunMember[] {
  const out: RunMember[] = [];
  p.formation.forEach((uuid, slot) => {
    const k = uuid ? knight(p, uuid) : undefined;
    if (k && canFight(k)) out.push({ uuid: k.uuid, slot, ddUsed: false, fallen: false });
  });
  return out;
}

/**
 * The block starting at `base` checked against the formation as it stands, at full HP: every regular encounter
 * a floor may roll (local floors 1-3 and 6-8) and both bosses. HP lost along the way is not counted here; the
 * sweep checks again, with the real HP, before every fight.
 * `chain` (สู้ต่อเนื่อง, game/chain.ts): the block as a chain climb fights it: floors 4 and 9 are fights too and every foe is
 * built stronger, exactly as the run builds them (the fake run below carries the flag to nodeBattle).
 */
export function blockCheck(p: Profile, base: number, chain = false): BlockCheck {
  const members = freshMembers(p);
  if (!members.length) return { fights: [] };
  const st = stretchOf(base + 1);
  const fights: BlockFight[] = [];
  for (let l = 1; l <= TOP_FLOOR; l++) {
    const floor = base + l;
    const run = { seed: 'check', floor, base, map: [], members, loot: undefined as never, items: [], log: [], boons: [], ...(chain ? { chain: true } : {}) } as unknown as RunState;
    const encs = l === CAMP_FLOOR ? [st.miniBoss] : l === TOP_FLOOR ? [st.bigBoss] : !chain && (l === 4 || l === 9) ? [] : st.enc[l] ?? [];
    const kind = l === CAMP_FLOOR || l === TOP_FLOOR ? 'boss' : 'battle';
    for (const enc of encs) fights.push({ floor, kind, enc, check: checkBattle(nodeBattle(p, run, { kind, enc })) });
  }
  const worst = worstCheck(fights.map(f => f.check));
  return { first: fights[0], worst: fights.find(f => f.check === worst), fights };
}

/**
 * The check for a quest the sheet would start (information only: quests never kill). It reads the battle
 * createQuestBattle would build for this sheet; foes that join later in the fight (waves, a twin's second boss)
 * are not on the field at the start and are not counted. An escort on the iso field (แบบลาน) starts with no foe at
 * all: its check sets the team against every foe of every wave as it would come in, times ESCORT.power (calibrated so
 * the bands mean what they mean for a lane quest; the cart does not count on either side).
 */
export function questCheck(p: Profile, writId: string, sheet: (string | null)[]): PowerCheck | undefined {
  const w = writOf(p, writId);
  if (!w) return undefined;
  const party = questParty(p, w.spec, sheet);
  if (!party.length) return undefined;
  return questStateCheck(createQuestBattle(w.spec, party, 'check'));
}

/** the power check of a quest battle about to start (lane or field) */
export function questStateCheck(s: ReturnType<typeof createQuestBattle>): PowerCheck {
  if (isFieldQuest(s)) return checkPowers(sidePower(s, 'p'), escortFoePower(s) * ESCORT.power, 'quest');
  return checkBattle(s as never, 'quest');
}
