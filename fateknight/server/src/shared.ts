/**
 * The game's own rules, imported from the client source tree (fateknight/game/src) so the server runs
 * exactly the same code: no copy, no port. Only pure modules (core/*, game/*) may be reached from here,
 * never anything that touches the DOM or Phaser (tests/shared.test.ts checks the import graph).
 * esbuild bundles them into dist/ (scripts/build.mjs), so a release needs no game sources on the VPS.
 */
export * as P from '../../game/src/game/profile';
export * as T from '../../game/src/game/tower';
export * as Q from '../../game/src/game/quests';
export * as TR from '../../game/src/game/training';
export * as ST from '../../game/src/game/stones';
export * as RS from '../../game/src/game/rarityStones';
export * as BD from '../../game/src/game/bound';
export * as AW from '../../game/src/game/awaken';
export * as SW from '../../game/src/game/sweep';
export * as LG from '../../game/src/game/login';
export * as PS from '../../game/src/game/pass';
export * as PK from '../../game/src/game/pickStones';
export * as TM from '../../game/src/game/teams';
export * as GA from '../../game/src/game/arena';
export * as A from '../../game/src/core/arena';
export * as GI from '../../game/src/game/isoArena';
export * as IP from '../../game/src/core/isoPvp';
export * as GB from '../../game/src/game/brawl';
export * as BR from '../../game/src/core/brawl';
export * as GC from '../../game/src/game/colosseum';
export * as CO from '../../game/src/core/colosseum';
export * as GT from '../../game/src/game/tourney';
export * as TN from '../../game/src/core/tourney';
export * as DR from '../../game/src/core/duelRoom';
export * as GW from '../../game/src/core/guildWar';
export * as FF from '../../game/src/core/field/field';
export * as B from '../../game/src/core/battle';
export * as QB from '../../game/src/core/questBattle';
export * as META from '../../game/src/core/meta';
export * as SHOP from '../../game/src/core/shop';
export * as ITEMS from '../../game/src/core/items';
export * as MF from '../../game/src/core/marketFloor';
export * as REF from '../../game/src/core/refine';
export * as KN from '../../game/src/core/knight';
export * as FATE from '../../game/src/core/fate';
export * as SKT from '../../game/src/core/skilltree';
export * as RNG from '../../game/src/core/rng';
export { CLASSES } from '../../game/src/core/data';
export { AWAKEN_MAX } from '../../game/src/core/awakening';
export type { Profile, KnightRec, Result, Resources } from '../../game/src/game/profile';
export type { Item } from '../../game/src/core/items';
export type { Writ, PublicWrit, QuestReport } from '../../game/src/game/quests';
export type { BattleState } from '../../game/src/core/battle';
export type { ArenaSnap, MatchInit, OppCard, LogRow, BoardRow, ArenaView, FightResult } from '../../game/src/core/arena';
export type { ArenaRet, Sheet } from '../../game/src/game/arena';
export type { RoomCard, RoomDone, RoomFightResult, RoomRet, RoomView } from '../../game/src/core/duelRoom';
