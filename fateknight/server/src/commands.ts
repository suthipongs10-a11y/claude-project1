/**
 * The command table: every way an online client may change its profile. Each command calls the game's
 * own function (fateknight/game/src) on the server copy of the profile; nothing about the outcome comes
 * from the client. The return value is exactly what the offline game function returns, so the client UI
 * handles a server answer the same way it handles a local call.
 *
 * `guard` adds the checks the offline UI does before calling (e.g. no gear swap in the middle of a climb,
 * nothing else while a battle is pending). A guard tripping means the request did not come from the
 * normal UI: it is rejected and logged as an abuse signal ('impossible_sequence').
 */
import { AW, B, ITEMS, P, Q, ST, T, TM, TR } from './shared.js';
import type { BattleState, Profile, Result } from './shared.js';
import { arr, bool, either, freeText, id, int, none, nullable, obj, oneOf, type Check } from './schema.js';
import type { BattleKind, Claim } from './verify.js';
import type { DB } from './db.js';
import type { SignalKind } from './ledger.js';
import { ARENA_COMMANDS } from './arena.js';
import { ROOM_COMMANDS } from './rooms.js';
import { ISO_COMMANDS } from './isoArena.js';
import { TOURNEY_COMMANDS } from './tourney.js';
import { BRAWL_COMMANDS } from './brawl.js';
import { COLOSSEUM_COMMANDS } from './colosseum.js';
import { SWEEP_COMMANDS } from './sweep.js';
import { LOGIN_COMMANDS } from './login.js';
import { PASS_COMMANDS } from './pass.js';
import { GUILD_COMMANDS } from './guild.js';
import { MAIL_COMMANDS } from './mail.js';
import { MARKET_COMMANDS } from './market.js';
import { ORDER_COMMANDS } from './orders.js';
import { SHOP_COMMANDS } from './shop.js';
import { HIRE_COMMANDS, hireFinish } from './hire.js';
import { battleClaim } from './schema.js';

export interface CmdCtx {
  now: number;
  /** battle-finish commands: the server's own end state of the pending battle (verify.ts) */
  final?: BattleState;
  /** commands that keep state outside the profile (the arena): the database, inside the command's transaction */
  db: DB;
  account: string;
  /** an abuse signal for this account / request */
  signal: (kind: SignalKind, detail: unknown) => void;
  /** what the command's `pre` step returned (run outside the transaction) */
  pre?: unknown;
  /** battle-finish commands: the fight was settled sooner than a person could watch it (engine.ts MAX_SPEED); the tower pays nothing for it */
  tooFast?: boolean;
  /** HMAC of the request's IP (the market's same-IP signal) */
  ipHash?: string;
  /** the shop takes orders from every player (Config.shopOpen) */
  shopOpen?: boolean;
}
/** what a `pre` step may use: runs before the transaction (e.g. re-simulating an arena fight on the worker pool) */
export interface PreCtx { db: DB; account: string; now: number; verify: (s: BattleState) => Promise<BattleState> }
export interface Outcome {
  ok: boolean; ret: unknown;
  /** a ledger note the command writes itself (e.g. an arena fight's verification) */
  note?: string;
}
export interface CmdDef {
  args: Check;
  /** a game-rule precondition the offline UI enforces before calling (undefined = fine) */
  guard?: (p: Profile, a: never) => string | undefined;
  /** this command settles the pending battle of that kind (needs verification first) */
  finish?: BattleKind;
  run: (p: Profile, a: never, x: CmdCtx) => Outcome;
  /** a line for the ledger row of an accepted command (e.g. a refine roll and its outcome) */
  note?: (ret: unknown) => string | undefined;
  /** slow work before the transaction (its result reaches `run` as x.pre; `run` must re-check what it relied on) */
  pre?: (x: PreCtx, a: never) => Promise<unknown>;
  /** an accepted command that left the profile as it was does not write a new revision (reads such as the arena board) */
  mayNoop?: boolean;
}

// ------------------------------------------------------------------ helpers
const res = (r: Result): Outcome => ({ ok: r.ok, ret: r });
const err = (e: string | undefined): Outcome => ({ ok: !e, ret: e });
const pulls = (r: { res: Result }): Outcome => ({ ok: r.res.ok, ret: r });

/** the battle a finish command settles */
export function pendingBattle(p: Profile, kind: BattleKind): BattleState | undefined {
  if (kind === 'tower') return p.run?.battle?.state;
  if (kind === 'quest') return p.quests?.battle?.state;
  return p.train?.battle?.state;
}
function setBattle(p: Profile, kind: BattleKind, s: BattleState) {
  if (kind === 'tower') p.run!.battle!.state = s;
  else if (kind === 'quest') p.quests!.battle!.state = s as never;
  else p.train.battle!.state = s;
}
export const anyBattle = (p: Profile): BattleKind | undefined =>
  p.run?.battle ? 'tower' : p.quests?.battle ? 'quest' : p.train?.battle ? 'training' : undefined;

const needRun = (p: Profile) => (!p.run ? 'ไม่ได้อยู่ในหอคอย' : p.run.done ? 'การปีนจบแล้ว' : undefined);
/** between floors: no fight, no event or shop dialog decides anything right now */
const atMap = (p: Profile) => needRun(p) ?? (p.run!.event ? 'มีเหตุการณ์ค้างอยู่' : undefined);
const gearOk = (p: Profile) => (p.run && !T.canChangeGear(p.run) ? 'เปลี่ยนอุปกรณ์ได้เฉพาะที่แคมป์ จุดพัก หรือร้านค้า' : undefined);

const uuid = id;
const teamNameArg: Check = freeText(64);
const sheet5 = arr(nullable(id), 5, 5);
const claim = battleClaim;

/** settle a pending battle with the server's own end state */
function finishWith(kind: BattleKind, settle: (p: Profile, x: CmdCtx) => unknown) {
  return (p: Profile, _a: { claim: Claim }, x: CmdCtx): Outcome => {
    if (!pendingBattle(p, kind) || !x.final) return { ok: false, ret: undefined };
    setBattle(p, kind, x.final);
    const ret = settle(p, x);
    return { ok: ret !== undefined, ret };
  };
}

// ------------------------------------------------------------------ the table
export const COMMANDS: Record<string, CmdDef> = {
  // summoning hall
  summon: { args: obj({ n: oneOf(1, 10) }), run: (p, a: { n: 1 | 10 }, x) => pulls(P.summon(p, a.n, x.now)) },
  summonStone: { args: obj({ family: id }), run: (p, a: { family: string }, x) => pulls(P.summonStone(p, a.family, x.now)) },
  summonRarityStone: { args: obj({ rarity: int(0, 7) }), run: (p, a: { rarity: number }, x) => pulls(P.summonRarityStone(p, a.rarity, x.now)) },
  // หินเลือกตระกูล (game/pickStones.ts): from the Battle Pass only, never tradeable
  summonPickStone: { args: obj({ rarity: oneOf(5, 6), family: id }), run: (p, a: { rarity: number; family: string }, x) => pulls(P.summonPickStone(p, a.rarity, a.family, x.now)) },
  exchangeStones: { args: obj({ give: arr(id, 3, 3), target: id }), run: (p, a: { give: string[]; target: string }) => res(ST.exchangeStones(p, a.give, a.target)) },
  // barracks / infirmary / training ground
  expandBarracks: { args: none, run: p => res(P.expandBarracks(p)) },
  retire: { args: obj({ uuid }), run: (p, a: { uuid: string }) => res(P.retire(p, a.uuid)) },
  retireMany: { args: obj({ uuids: arr(uuid, 180, 1) }), run: (p, a: { uuids: string[] }) => res(P.retireMany(p, a.uuids)) },
  train: { args: obj({ uuid }), run: (p, a: { uuid: string }) => res(P.train(p, a.uuid)) },
  knightLock: { args: obj({ uuid, locked: bool }), run: (p, a: { uuid: string; locked: boolean }) => res(P.setLocked(p, a.uuid, a.locked)) },
  heal: { args: obj({ uuid }), run: (p, a: { uuid: string }) => res(P.heal(p, a.uuid)) },
  setFormation: { args: obj({ slot: int(0, 4), uuid: nullable(uuid) }), run: (p, a: { slot: number; uuid: string | null }) => res(P.setFormation(p, a.slot, a.uuid)) },
  // saved teams (game/teams.ts): the name is cleaned by the game function; only its owner ever sees it
  teamSave: { args: obj({ idx: int(0, TM.TEAM_MAX - 1), name: teamNameArg }, ['name']), run: (p, a: { idx: number; name?: string }) => res(TM.teamSave(p, a.idx, a.name)) },
  teamLoad: { args: obj({ idx: int(0, TM.TEAM_MAX - 1) }), run: (p, a: { idx: number }) => res(TM.teamLoad(p, a.idx)) },
  teamDelete: { args: obj({ idx: int(0, TM.TEAM_MAX - 1) }), run: (p, a: { idx: number }) => res(TM.teamDelete(p, a.idx)) },
  awaken: { args: obj({ uuid, mat: uuid }), run: (p, a: { uuid: string; mat: string }) => res(AW.awaken(p, a.uuid, a.mat)) },
  // gear
  equip: { args: obj({ uuid, itemId: id }), guard: gearOk, run: (p, a: { uuid: string; itemId: string }) => res(P.equip(p, a.uuid, a.itemId)) },
  unequip: { args: obj({ uuid, slot: oneOf(...ITEMS.SLOTS) }), guard: gearOk, run: (p, a: { uuid: string; slot: never }) => res(P.unequip(p, a.uuid, a.slot)) },
  autoEquip: { args: obj({ uuid }), guard: gearOk, run: (p, a: { uuid: string }) => res(P.autoEquip(p, a.uuid)) },
  // forge
  // ตีบวก: the roll is the server's (fresh CSPRNG state per command); ore / gold / charm spent are in the ledger's
  // balances, the roll and its outcome in its note
  enhance: {
    args: obj({ itemId: id, charm: bool }, ['charm']),
    run: (p, a: { itemId: string; charm?: boolean }) => res(P.enhance(p, a.itemId, !!a.charm)),
    note: ret => {
      const r = (ret as P.RefineResult | undefined)?.refine;
      return r && `refine ${r.itemId} +${r.from}->+${r.to} ${r.outcome} after=${r.after ?? 'destroyed'} p=${r.chance} charm=${r.charm ? 1 : 0} gold=${r.gold} ${r.ore}=${r.oreN}`;
    },
  },
  salvage: { args: obj({ itemId: id }), run: (p, a: { itemId: string }) => res(P.salvage(p, a.itemId)) },
  salvageMany: { args: obj({ ids: arr(id, 500, 1) }), run: (p, a: { ids: string[] }) => res(P.salvageMany(p, a.ids)) },
  fuse: { args: obj({ mainId: id, a: id, b: id }), run: (p, a: { mainId: string; a: string; b: string }) => res(P.fuse(p, a.mainId, a.a, a.b)) },
  // fate / skills / research
  learn: { args: obj({ uuid, node: id }), run: (p, a: { uuid: string; node: string }) => res(P.learn(p, a.uuid, a.node)) },
  respec: { args: obj({ uuid }), run: (p, a: { uuid: string }) => res(P.respec(p, a.uuid)) },
  skillUpgrade: { args: obj({ uuid, track: oneOf('s', 'u') }), run: (p, a: { uuid: string; track: 's' | 'u' }) => res(P.skillUpgrade(p, a.uuid, a.track)) },
  skillPick: {
    args: obj({ uuid, track: oneOf('s', 'u'), node: oneOf(3, 5), branch: oneOf('A', 'B') }),
    run: (p, a: { uuid: string; track: 's' | 'u'; node: 3 | 5; branch: 'A' | 'B' }) => res(P.skillPick(p, a.uuid, a.track, a.node, a.branch)),
  },
  skillReset: { args: obj({ uuid }), run: (p, a: { uuid: string }) => res(P.skillReset(p, a.uuid)) },
  research: { args: obj({ id }), run: (p, a: { id: string }) => res(P.research(p, a.id)) },

  // tower
  // สู้ต่อเนื่อง: the optional `chain` flag starts the one-fight-per-floor climb (game/chain.ts); its foes are built by the shared rules
  startRun: { args: obj({ base: int(0, 1_000_000), chain: bool }, ['chain']), run: (p, a: { base: number; chain?: boolean }) => err(T.startRun(p, a.base, !!a.chain)) },
  chooseNode: {
    args: obj({ idx: int(0, 9) }), guard: p => atMap(p) ?? (p.run!.shop && !p.run!.shop.closed && p.run!.shop.floor === p.run!.floor ? 'ร้านค้ายังเปิดอยู่' : undefined),
    run: (p, a: { idx: number }) => err(T.chooseNode(p, a.idx)),
  },
  shopBuy: {
    args: obj({ which: either(int(0, 2), oneOf('seal')) }), guard: p => atMap(p) ?? (!p.run!.shop || p.run!.shop.floor !== p.run!.floor ? 'ไม่ได้อยู่ที่ร้านค้า' : undefined),
    run: (p, a: { which: number | 'seal' }) => err(T.shopBuy(p, a.which)),
  },
  closeShop: { args: none, guard: atMap, run: p => err(T.closeShop(p)) },
  leaveShop: {
    args: none, guard: p => atMap(p) ?? (!p.run!.shop || p.run!.shop.floor !== p.run!.floor ? 'ไม่ได้อยู่ที่ร้านค้า' : undefined),
    run: p => { T.leaveShop(p); return { ok: true, ret: undefined }; },
  },
  eventChoose: {
    args: obj({ idx: int(0, 9) }), guard: p => needRun(p) ?? (!p.run!.event ? 'ไม่มีเหตุการณ์' : undefined),
    run: (p, a: { idx: number }) => { const msg = T.eventChoose(p, a.idx); return { ok: !p.run?.event, ret: msg }; },
  },
  closeEvent: { args: none, guard: p => needRun(p) ?? (!p.run!.event ? 'ไม่มีเหตุการณ์' : undefined), run: p => { T.closeEvent(p); return { ok: true, ret: undefined }; } },
  retreat: { args: obj({ useSeal: bool }), guard: atMap, run: (p, a: { useSeal: boolean }) => ({ ok: true, ret: T.retreat(p, a.useSeal) }) },
  battleFinish: { args: obj({ claim }), finish: 'tower', run: finishWith('tower', (p, x) => T.finishBattle(p, { noReward: x.tooFast, now: x.now })) },
  closeRun: { args: none, guard: p => (!p.run ? 'ไม่ได้อยู่ในหอคอย' : !p.run.done ? 'การปีนยังไม่จบ' : undefined), run: p => ({ ok: true, ret: T.closeRun(p) }) },

  // quests
  questAccept: { args: obj({ id }), run: (p, a: { id: string }, x) => res(Q.acceptWrit(p, a.id, x.now)) },
  questAbandon: { args: obj({ id }), run: (p, a: { id: string }) => res(Q.abandonWrit(p, a.id)) },
  questTask: { args: obj({ id }), run: (p, a: { id: string }) => res(Q.claimTask(p, a.id)) },
  questChest: { args: obj({ i: int(0, 9) }), run: (p, a: { i: number }) => res(Q.claimChest(p, a.i)) },
  questClaim: { args: obj({ id }), run: (p, a: { id: string }) => res(Q.claimWrit(p, a.id)) },
  questStart: {
    args: obj({ writId: id, sheet: sheet5 }),
    run: (p, a: { writId: string; sheet: (string | null)[] }, x) => {
      const r = Q.startQuest(p, p, a.writId, x.now, a.sheet);
      if (r.ok) Q.questSave(p).team = [...a.sheet];
      return res(r);
    },
  },
  // a hired fight (src/hire.ts) settles the job: the wage only on the server's own verified win
  questFinish: { args: obj({ claim }), finish: 'quest', run: finishWith('quest', (p, x) => (p.quests?.battle?.hire ? hireFinish(p, x) : Q.finishQuest(p))) },
  // offline this abandons a battle the client cannot show (a lost attempt, no injuries); online it is settled
  // exactly like questFinish, so dropping a fight you know you will lose saves nothing
  questDrop: {
    args: none, finish: 'quest',
    run: finishWith('quest', (p, x) => (p.quests?.battle?.hire ? hireFinish(p, x) : Q.finishQuest(p) ?? (Q.dropQuestBattle(p), { dropped: true }))),
  },

  // training grounds
  trainSheet: {
    args: obj({ sheet: oneOf('sparA', 'sparB', 'trialTeam'), slots: sheet5 }),
    run: (p, a: { sheet: 'sparA' | 'sparB' | 'trialTeam'; slots: (string | null)[] }) => {
      p.train[a.sheet] = [null, null, null, null, null];
      for (let i = 0; i < 5; i++) if (a.slots[i]) { const r = TR.setSheet(p, a.sheet, i, a.slots[i]); if (!r.ok) return res(r); }
      return { ok: true, ret: { ok: true } };
    },
  },
  sparStart: { args: obj({ practice: bool }), run: (p, a: { practice: boolean }) => res(TR.startSpar(p, a.practice)) },
  trialStart: { args: obj({ family: id, n: int(1, 100) }), run: (p, a: { family: string; n: number }) => res(TR.startTrial(p, a.family, a.n)) },
  trainingFinish: { args: obj({ claim }), finish: 'training', run: finishWith('training', p => TR.finishTraining(p)) },
  trainingDrop: { args: none, guard: p => (!p.train.battle ? 'ไม่มีการต่อสู้ในลานฝึก' : undefined), run: p => { TR.dropTraining(p); return { ok: true, ret: undefined }; } },

  // arena (src/arena.ts)
  ...ARENA_COMMANDS,
  ...ROOM_COMMANDS,
  ...ISO_COMMANDS,
  // งานประลองของราชา (src/tourney.ts)
  ...TOURNEY_COMMANDS,
  // ศึกตะลุมบอน (src/brawl.ts)
  ...BRAWL_COMMANDS,
  // สนามโคลอสเซียม (src/colosseum.ts)
  ...COLOSSEUM_COMMANDS,
  // กวาดชั้น (src/sweep.ts): a whole cleared block, every fight run by the server
  ...SWEEP_COMMANDS,
  // รางวัลล็อกอินรายวัน (src/login.ts)
  ...LOGIN_COMMANDS,
  // บัตรศึก (src/pass.ts)
  ...PASS_COMMANDS,
  // ภาคี and ศึกชิงปราสาท (src/guild.ts)
  ...GUILD_COMMANDS,
  // กล่องจดหมาย (src/mail.ts)
  ...MAIL_COMMANDS,
  // ตลาดกลาง (src/market.ts)
  ...MARKET_COMMANDS,
  ...ORDER_COMMANDS,
  ...HIRE_COMMANDS,
  // ร้านค้า (src/shop.ts)
  ...SHOP_COMMANDS,
};

/** during a climb the UI shows only the run screen: these are the only commands it can send */
export const DURING_RUN = new Set(['chooseNode', 'shopBuy', 'closeShop', 'leaveShop', 'eventChoose', 'closeEvent', 'retreat', 'battleFinish', 'closeRun',
  'equip', 'unequip', 'autoEquip', 'learn', 'skillUpgrade', 'skillPick', 'skillReset', 'knightLock']);

/** commands allowed while a battle of that kind is pending (everything else waits for the result) */
export const DURING_BATTLE: Record<BattleKind, string[]> = {
  tower: ['battleFinish'],
  quest: ['questFinish', 'questDrop'],
  training: ['trainingFinish', 'trainingDrop'],
};

/** sanity: a tick constant the server and the client must agree on (part of /api/v1/state) */
export const SIM = { dt: B.DT, fightLimit: B.FIGHT_LIMIT };
