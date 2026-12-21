/**
 * Citadel + tower UI (HTML overlay above the Phaser canvas). Owns the Profile, saves after every
 * action, and switches the Phaser side between the hub backdrop and live battles.
 */
import { activeSynergies, SYNERGIES } from '../core/synergy';
import { audio } from '../audio/sfx';
import { lang, setLang } from '../i18n';
import Phaser from 'phaser';
import './ui.css';
import type { BattleState, Unit } from '../core/battle';
import { CLASSES, ENEMIES, type StatKey } from '../core/data';
import { canLearn, FATE_NODES, fatePoints, pathInvested, PATHS, respecCost } from '../core/fate';
import { accMul, isAccessory, AFFIX_COUNT, canEquip, CLASS_WEAPON, TWO_HANDED, itemLines, itemScore, itemTypeTh, PLUS_CAP, powerText, QUALITY_MAX, QUALITY_TH, SLOT_POWERS, SLOT_TH, SLOTS, SETS, setCounts, type Item, type ItemPower, type Slot } from '../core/items';
import type { Role } from '../core/data';
import { classGuide, ROLE_INFO, STAT_INFO, statWeight } from '../core/guide';
import { SKILL_TH } from '../scenes/barks';
import { ico } from './icons';
import { derive, RARITIES, RARITY_TH, STAT_KEYS } from '../core/knight';
import { expToNext, LEVEL_CAP, PITY_EPIC, PITY_LEGEND, RARITY_ODDS, RESEARCH, SUMMON_COST, trainGold, type SummonResult } from '../core/meta';
import { DEX, DEX_FAMILIES, type DexEntry } from '../core/dex';
import {
  autoEquip, dexOf, barracksLevel, barracksNext, expandBarracks, bonusFor, canFight, gearUpgrades, upgradeCount, enhance, equip, equippedBy, fateFree, heal, healCost, item, knight, learn, loadProfile, mentorBonus,
  fuse, fusionBlock, fusionCost, gearFxFor, salvageMany, salvageValue, salvageStarChance, type RefineResult, type RefineRoll,
  campCap, campSplit, newProfile, research, respec, retire, retireMany, retireReward, salvage, saveProfile, setFormation, setLocked, summon, train, unequip, wipeSave,
  summonStone, summonPickStone, retroStoneGrants, clearRetroStoneGrants, summonRarityStone, retroRarityStoneGrants,
  type KnightRec, type Profile, type Resources, type Result,
} from '../game/profile';
import {
  chooseNode, closeRun, finishBattle, runKnight, floorName, floorNodes, localFloor, maxStartBase, SEGMENT, leaveShop, NODE_TH, retreat, canChangeGear, closeShop, retreatPreview, SEAL_PRICE, shopBuy, shopPrice,
  startRun, TOP_FLOOR, CAMP_FLOOR, bossPreview, zoneName, arenaFor, type BattleReport,
} from '../game/tower';
import type { BattleInit } from '../scenes/BattleScene';
import { tierOf, type SummonIdleState, type SummonPull, type SummonScene } from '../scenes/SummonScene';
import { awakenBadge, awakenView, initTrainingUi, showTrainingReport, viewTraining } from './trainingUi';
import { finishTraining } from '../game/training';
import { initQuestUi, questDot, setQuestMode, showQuestReport, viewQuests } from './questUi';
import { STRETCHES } from '../game/stretches';
import { dropQuestBattle, finishQuest, MYSTERY, questNow, questSave } from '../game/quests';
import { initSkillUi, refKnight, skillBadge, skillsView } from './skillUi';
import { initStonesUi, rarityStoneGain, stoneButton, stoneChip, stoneGain } from './stonesUi';
import { boonRow, initEventUi, nodeArt, nodeHint, showEvent } from './eventUi';
import { stoneName } from '../game/stones';
import { rarityStoneName } from '../game/rarityStones';
import { previewBattle, previewSkillId, type PreviewWhich } from '../core/preview';
import { skillOf, type PartyMember } from '../core/battle';
import { towerSky } from './towerSky';
import { onlineBadge } from '../net/ui';
import { apiRoot, bindGame, getAuthority } from '../net';
import { battleClaim } from '../net/authority';
import { hasArt, itemImg } from './forgeArt';
import { gainsSince, playGains } from './gainFx';
import { charmUseful, failText, glowTier, plusMulOf, REFINE, refineCost, refineStep, safeCap, type RefineOre } from '../core/refine';
import { itemDescEl, powerEl, QCSS } from './itemUi';
import { whoCanUseEl } from './whoCanUse';
import { teamPowerEl, teamsRow } from './teamsUi';
import { knightPower, teamPower } from '../game/teams';
import { portraitEl } from './portrait';
import { bossCallSheets, ensureFaces, ensureSheets, releaseSheets } from '../scenes/sheets';
import { creatureSheets } from '../scenes/Creatures';
import { floorBossFaces } from './bossFace';
import { describeItem, itemPlain, tierRoman } from '../core/itemDesc';
import { countUp, forgeStage, showTimes, strikesForRefine, type ForgeShow, type ShowTimes } from './forgeStage';
import { autoFuseMats, enhanceReason, fuseMatCount, fuseNeedText, fuseReason, fuseScan, refineShort, shortLines, tierTh, type FuseScan } from '../game/forgeHelp';

import { arenaEnter, arenaFightEnded, initArenaUi, viewArena } from './arenaUi';
import { roomFightEnded } from './roomUi';
import { attackerOf, roomFight, type RoomReplay } from '../core/duelRoom';
import { arenaUnlocked } from '../game/arena';
import { campKick, campView, type CampHost } from './camp';
import { installTester } from './tester';
import { dropTourneyWarp } from '../game/tourney';
import { ARENA, createPvp, type MatchInit } from '../core/arena';
// hub features (docs/HUB_FEATURES_TH.md): power bar, summary card + sweep, guide, board + chat
import './hub.css';
import { initHubUi } from './hubKit';
import { chainConfirm, gatePower, guardClimb, guardNode, nodePower } from './powerUi';
import { nodeCheck } from '../game/powerGate';
import { CHAIN, CHAIN_STOP_TH, chainStop, type ChainStop } from '../game/chain';
import { farmNote, farmRow, fightCard, sweepRow } from './summaryUi';
import { sideCut } from '../game/farm';
import { execFailed } from './execFail';
import { sideNote } from './eventUi';
import { guideButton } from './guideUi';
import { loginButton, maybeAutoLogin } from './loginUi';
import { passButton } from './passUi';
import { passRecord } from '../game/pass';
import { boardButton, mountChatDock } from './socialUi';
import { profileButton } from './profileUi';
import { mailButton, marketButton } from './marketUi';
import { shopButton } from './shopUi';
import { campBuyBox, campLine, openRetireWindow } from './campUi';
import { summarizeFight, type FightSummary } from '../game/battleSummary';
import { initIsoUi, isoFromLink, isoResultPanel } from './isoUi';
import { isoTrialBattle } from '../game/isoTrial';
import { createIsoPvp, ISO_PVP, type IsoMatchInit } from '../core/isoPvp';
import { isoArenaFightEnded } from './isoArenaUi';
import { brawlFightEnded } from './brawlUi';
import { createGrandMelee, GRAND_MELEE, type BrawlMatchInit } from '../core/brawl';
import { colosseumFightEnded } from './colosseumUi';
import { bossOf, COLOSSEUM, createColosseum, type ColoMatchInit } from '../core/colosseum';
import { tourneyWatched, towerFront } from './tourneyUi';
import { castleFront, guildFightEnded } from './guildUi';
import { warMatchState, type WarMatchInit } from '../core/guildWar';
import { gwWinner } from '../core/field/guildwar';
import { fieldSimulate } from '../core/field/field';
import { matchState, roundName, TOURNEY, type TMatchInit } from '../core/tourney';
import type { FieldState } from '../core/field/field';
import type { IsoInit } from '../scenes/IsoBattleScene';

type Tab = 'tower' | 'summon' | 'barracks' | 'smith' | 'fallen' | 'dex' | 'train' | 'quest' | 'arena';
const TABS: [Tab, string, string][] = [['tower', 'หอคอย', 'tab_tower'], ['summon', 'อัญเชิญ', 'tab_summon'], ['barracks', 'ค่ายอัศวิน', 'tab_barracks'],
  ['smith', 'ช่างตีเหล็ก', 'tab_forge'], ['fallen', 'สุสาน', 'tab_crypt'], ['dex', 'สมุดอัศวิน', 'crest_fateknight']];
TABS.splice(1, 0, ['train', 'ลานฝึก', 'node_battle']);
TABS.splice(1, 0, ['quest', 'ภารกิจ', 'quest_seal_city']);
// อารีน่า after ลานฝึก (the rail had room: 9 tabs x 40 px fit a 390 px phone held sideways). Own icon once delivered
// (art/prompts/Arena-Prompts.md: tab_arena), until then the elite-fight node
TABS.splice(3, 0, ['arena', 'อารีน่า', hasArt('tab_arena') ? 'tab_arena' : 'node_elite']);
/** illustrated UI art lives under /ui-art (served from its own host in production; never import it through Vite) */
const ART = '/ui-art/';
type ResKey = keyof Resources;
/** boss core icon: placeholder = the crystal with a red hue filter (.bcore). When the owner's art lands, change this one
 *  line to 'res_boss_core' and the filter switches itself off */
const BOSS_CORE_IMG = 'res_boss_core';
/** refine ores and the charm: their own icons once delivered (prompts: art/prompts/Refine-Prompts.md), until then
 *  the common ore / the recall seal with a tint (.t-rare / .t-star / .t-charm in items.css) */
const REFINE_IMG: Record<'oreRare' | 'oreStar' | 'smithCharm', [own: string, stand: string]> = {
  oreRare: ['res_ore_oridian', 'res_ore'], oreStar: ['res_ore_meteor', 'res_ore'], smithCharm: ['res_smith_charm', 'res_seal'],
};
const refineImg = (k: keyof typeof REFINE_IMG) => (hasArt(REFINE_IMG[k][0]) ? REFINE_IMG[k][0] : REFINE_IMG[k][1]);
/** arena coin / ticket: own icons once delivered (art/prompts/Arena-Prompts.md); until then the gold coin / the recall seal
 *  with a tint (.t-acoin / .t-aticket in arena.css) */
const ARENA_IMG: Record<'arenaCoin' | 'arenaTicket', [own: string, stand: string]> = {
  arenaCoin: ['res_arena_coin', 'res_gold'], arenaTicket: ['res_arena_ticket', 'res_seal'],
};
const arenaImg = (k: keyof typeof ARENA_IMG) => (hasArt(ARENA_IMG[k][0]) ? ARENA_IMG[k][0] : ARENA_IMG[k][1]);
const RES_IMG: Record<ResKey, string> = { gold: 'res_gold', shards: 'res_soulstone', expCrystals: 'res_crystal', crystals: 'res_crystal', ore: 'res_ore', legacy: 'res_legacy', recallSeals: 'res_seal', fateStones: 'res_fate', bossCore: BOSS_CORE_IMG,
  oreRare: refineImg('oreRare'), oreStar: refineImg('oreStar'), smithCharm: refineImg('smithCharm'), arenaCoin: arenaImg('arenaCoin'), arenaTicket: arenaImg('arenaTicket') };
const RES_NAME: Record<ResKey, string> = { gold: 'Gold', shards: 'หินวิญญาณ', expCrystals: 'EXP Crystal', crystals: 'Soul Crystal', ore: 'แร่', legacy: 'Legacy Soul', recallSeals: 'Recall Seal', fateStones: 'Fate Stone', bossCore: 'แก่นจ้าวหนาม',
  oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก', arenaCoin: 'เหรียญอารีน่า', arenaTicket: 'ตั๋วอารีน่า' };
/** tint class of a refine icon while it is a stand-in */
const RES_TINT: Partial<Record<ResKey, string>> = { oreRare: '.t-rare', oreStar: '.t-star', smithCharm: '.t-charm', arenaCoin: '.t-acoin', arenaTicket: '.t-aticket' };
/** the special power block of an item (gold name, warm description; red edge at divine) */
const powerLine = (pw: ItemPower | undefined, _q: number, guide = false, mul = 1) => powerEl(pw, guide, mul);
const NODE_IMG: Record<string, string> = { battle: 'node_battle', elite: 'node_elite', boss: 'node_boss', rest: 'node_rest', event: 'node_event', shop: 'node_shop', recovery: 'node_treasure' };
const ROLES: Role[] = ['Tank', 'DPS', 'Support', 'Control', 'Summon', 'Hybrid'];
const STAT_TH: Record<StatKey, string> = { STR: 'STR', VIT: 'VIT', DEF: 'DEF', AGI: 'AGI', INT: 'INT', WIS: 'WIS', DEX: 'DEX', LUK: 'LUK' };
const LIFE_TH: Record<string, string> = { healthy: 'พร้อมรบ', injured: 'บาดเจ็บ', severe: 'บาดเจ็บสาหัส', fallen: 'ล่วงลับ' };

// ------------------------------------------------------------------ tiny DOM helper
type Child = Node | string | number | false | null | undefined;
function h(tag: string, attrs: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const [t, ...cls] = tag.split('.');
  const el = document.createElement(t || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') el.setAttribute('style', String(v));
    else if (k === 'class') el.className += ' ' + v;
    else if (k.includes('-')) el.setAttribute(k, String(v)); // data-guide (guideUi.ts spotlight), aria-*
    else (el as unknown as Record<string, unknown>)[k] = v;
  }
  for (const c of kids) if (c !== false && c !== null && c !== undefined) el.append(c instanceof Node ? c : String(c));
  return el;
}

function portrait(sprite: string, scale = 1, size = 48): HTMLElement { return portraitEl(sprite, scale, size); }

/** small resource icon (replaces the old emoji labels) */
function res(k: ResKey, size = 18): HTMLElement {
  const stand = (REFINE_IMG as Record<string, [string, string]>)[k] ?? (ARENA_IMG as Record<string, [string, string]>)[k];
  const tint = RES_TINT[k] && stand && RES_IMG[k] === stand[1] ? RES_TINT[k] : '';
  return h('img.resi' + (k === 'crystals' ? '.soulc' : k === 'bossCore' && RES_IMG.bossCore === 'res_crystal' ? '.bcore' : tint ?? ''), { src: `${ART}${RES_IMG[k]}.webp`, alt: RES_NAME[k], title: RES_NAME[k], style: `width:${size}px;height:${size}px` });
}
/** icon + amount */
const amt = (k: ResKey, n: Child, size = 18) => h('span.amt', {}, res(k, size), h('b', {}, n));
/** page title on the red ribbon */
const banner = (text: string) => h('div.banner', {}, h('span', {}, text));
/** gold/ore price chip that turns red when short */
const cost = (k: ResKey, need: number, have: number) => h('span.cost' + (have >= need ? '' : '.short'), { title: `${RES_NAME[k]}: มี ${have}` }, res(k, 20), h('b', {}, need));
/** a price chip with what the player owns: "[icon] 3 / มี 12" */
const costHave = (k: ResKey, need: number, have: number) => h('span.cost.rf-have' + (have >= need ? '' : '.short'), { title: `${RES_NAME[k]}: ต้องใช้ ${need} มี ${have}` },
  res(k, 20), h('b', {}, need.toLocaleString('en-US')), h('i', {}, `มี ${have.toLocaleString('en-US')}`));
/** the colour step of a success chance: green 100%, yellow, orange, red as it falls */
const chanceTone = (c: number) => (c >= 1 ? 'c100' : c >= 0.65 ? 'c-hi' : c >= 0.5 ? 'c-mid' : 'c-lo');
/** "+7" with its glow tier (presentation only) */
const plusCls = (plus: number) => (glowTier(plus) ? `.pg${glowTier(plus)}` : '');

/** filter chip */
const fchip = (on: boolean, label: Child | Child[], onclick: () => void, cls = '') =>
  h('button.fchip' + (on ? '.on' : '') + cls, { onclick }, ...(Array.isArray(label) ? label : [label]));

const rar = (r: number) => h(`span.rar.r${r}`, {}, RARITY_TH[r]);
/** role + range badges, e.g. [⚔ โจมตี] [ประชิด] */
function roleTag(classId: string, withRange = true): HTMLElement {
  const c = CLASSES[classId];
  return h('span.roles', {},
    h(`span.role.role-${c.role}`, { title: ROLE_INFO[c.role].desc }, ico(c.role, 14), ROLE_INFO[c.role].th),
    withRange ? h('span.role.role-range', {}, ico(c.range, 14), c.range === 'melee' ? 'ประชิด' : 'ยิงไกล') : null);
}
/** rarity as stars: Common ★ … Primordial ★×8 */
const stars = (r: number) => h(`span.stars.r${r}`, { title: RARITY_TH[r] }, '★'.repeat(r + 1));
/** the class hero's card art inside a frame and aura that follow the knight's rarity */
function art(classId: string, rarity: number, w = 56): HTMLElement {
  return h(`div.art.au-r${rarity}`, { style: `width:${w}px;height:${Math.round(w * 1.18)}px` },
    h('img', { src: `assets/cards/${classId}.webp`, alt: '', loading: 'lazy', draggable: 'false' }));
}

initTrainingUi({ h, res, amt, banner, cost, fchip, art });
initSkillUi({ h, res, cost });
initStonesUi({ h });
initEventUi({ h });
initQuestUi({ h, amt, banner });
initArenaUi({ h, amt, res, banner, art });
initIsoUi({ h });
initHubUi({ h, res, amt });

/** the battle gear aura, echoed as a CSS glow around the knight's portrait (knight modal) */
function gearAura(el: HTMLElement, g: { wPlus: number; wQuality: number; setMin: number; setFull: boolean }): HTMLElement {
  const wrap = h('div.gaura', { style: `--wc:${QCSS[Math.max(0, g.wQuality)]}` }, el);
  if (g.wPlus >= 5) wrap.classList.add('gw2'); else if (g.wPlus >= 3) wrap.classList.add('gw1');
  if (g.setFull && g.setMin >= 5) wrap.classList.add('gs2'); else if (g.setFull && g.setMin >= 3) wrap.classList.add('gs1');
  if (g.wQuality >= 5) wrap.classList.add('gred');
  return wrap;
}

// ------------------------------------------------------------------ app
/** rarity aura behind a revealed card: a burst on reveal and a pulsing halo (rare+), rays (5+), sparkles (6+) */
function auraFx(r: number): HTMLElement | null {
  if (r < 2) return null;
  return h(`div.sm-aura.a${r}`, {},
    r >= 5 ? h('div.sm-rays') : null,
    r >= 6 ? h('div.sm-spk', {}, ...Array.from({ length: r === 7 ? 10 : 6 }, (_, i) =>
      h('i', { style: `left:${(i * 41 + 7) % 100}%;top:${(i * 59 + 13) % 100}%;animation-delay:${(i * 0.37) % 1.8}s` }))) : null);
}

export class App {
  p: Profile;
  root: HTMLElement;
  tab: Tab = 'tower';
  modal?: HTMLElement;
  private report?: BattleReport;
  /** the summary card's numbers of the fight the report is about (summaryUi.ts) */
  private fight?: FightSummary;
  /** stretch of the tower shown at the gate; follows the player's progress until they browse back */
  private towerBase?: number;
  private towerMax = -1;
  private lastSummon: SummonResult[] = [];
  /** summon cinematic overlay (skip / reveal card / ten-pull summary) */
  private smOv?: HTMLElement;
  private smWait?: () => void;
  private saveT = 0;

  constructor(private game: Phaser.Game) {
    this.root = document.getElementById('ui')!;
    this.root.classList.add('fk');
    this.p = loadProfile() ?? newProfile();
    bindGame(() => this.p, (m, bad) => this.toast(m, bad), () => this.afterResync());
    // tester shortcuts (?gift= links, __app.debugSummon / tourneyWarp / debugSky): only in a VITE_TESTER build
    if (__TESTER__) installTester(this, { openSmith: id => { this.tab = 'smith'; this.smithMode = 'enhance'; this.smithSel = id; }, playMadeUp: pulls => this.playMadeUp(pulls) });
    // a save from a tester build may carry the tournament tester clock: a player build runs on the real one
    else if (dropTourneyWarp(this.p)) saveProfile(this.p);
    // หินตระกูล paid retroactively for trials / big bosses cleared before the stones existed (once)
    // (and หินระดับ for the floor-40 big boss, the same way)
    if (retroStoneGrants.length || retroRarityStoneGrants.length) {
      const got = [...retroStoneGrants.map(f => stoneName(f)), ...retroRarityStoneGrants.map(r => rarityStoneName(r))];
      const what = retroStoneGrants.length && retroRarityStoneGrants.length ? 'หินตระกูลและหินระดับ' : retroStoneGrants.length ? 'หินตระกูล' : 'หินระดับ';
      clearRetroStoneGrants();
      saveProfile(this.p);
      setTimeout(() => this.toast(`ได้รับ${what}ย้อนหลังจากด่านที่เคยผ่าน: ${got.join(', ')}`), 1500);
    }
    game.events.on('battle-persist', () => {
      const now = performance.now();
      if (now - this.saveT > 900) { this.saveT = now; saveProfile(this.p); }
    });
    game.events.on('battle-done', (_s: BattleState) => this.onBattleDone());
    game.events.on('iso-done', () => this.onIsoDone());
    game.events.on('summon-tap', (n: 1 | 10, idx: number) => this.doSummon(n, idx));
    game.events.on('summon-reveal', (pulls: SummonPull[]) => this.showReveal(pulls));
    game.events.on('summon-deity', (ds: { name: string; title: string; col: number }[]) => this.showDeities(ds));
    // the console handle (tests drive the UI through it): tester builds, and builds without a server. A server build for players has none
    if (__TESTER__ || !apiRoot()) (window as unknown as { __app: App }).__app = this;
    mountChatDock(this);
    // UI click sound for every button
    this.root.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) audio.play('click'); }, true);
    document.addEventListener('click', e => { if (!this.root.contains(e.target as Node) && (e.target as HTMLElement).closest('.modal button')) audio.play('click'); }, true);
  }

  start() {
    const qb = this.p.quests?.battle;
    if (qb) return qb.state.phase === 'done' ? this.onQuestDone() : this.launchQuest();
    if (this.p.train.battle) return this.p.train.battle.state.phase === 'done' ? this.onTrainingDone() : this.launchTraining();
    const run = this.p.run;
    if (run?.battle) {
      if (run.battle.state.phase === 'done') this.onBattleDone();
      else this.launchBattle();
    } else if (!(__TESTER__ && isoFromLink(this))) this.showHub(); // ?mode=iso&floor=N&boss=1: tester builds only
  }

  save() { saveProfile(this.p); }

  /** online mode: the profile runs on the server (src/net/authority.ts); offline: the game functions run here */
  get online() { return !!getAuthority(); }

  /**
   * Change the profile: offline `local()` runs right here (synchronously, as before); online the server runs
   * the same game function as command `cmd` and its answer (same shape as `local()`'s) goes to `then` once the
   * profile has been patched. A failed request has already been explained to the player: `then` is not called.
   */
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then: (r: T) => void = r => this.act(r as Result | string | undefined)): void {
    const a = getAuthority();
    if (!a) { const r = local(); this.passCount(cmd, r); return then(r); }
    void a.run(cmd, args).then(r => { if (r) then(r.ret as T); else execFailed(); });
  }

  /** the same as exec, awaited (async UI flows) */
  async call<T>(cmd: string, args: Record<string, unknown>, local: () => T): Promise<T | undefined> {
    const a = getAuthority();
    if (!a) { const r = local(); this.passCount(cmd, r); return r; }
    const r = await a.run(cmd, args);
    return r ? (r.ret as T) : undefined;
  }

  /** บัตรศึก, offline save: count the pass points of a command that just ran locally (online the server counts them) */
  passCount(cmd: string, ret: unknown) {
    if (passRecord(this.p, cmd, ret, questNow()) > 0) this.save();
  }

  /** the server's copy replaced the screen's (resync or a reverted local change): show whatever is current */
  private afterResync() {
    if (!this.root.classList.contains('hidden')) { this.closeModal(); this.render(); return; }
    // a battle screen whose fight the server has already settled (or never had): back to the hub
    if (!this.p.run?.battle && !this.p.quests?.battle && !this.p.train.battle && !this.arenaFight && !this.roomFight && !this.isoPvp && !this.tourneyFight && !this.brawlFight && !this.coloFight) this.showHub();
  }

  toast(msg: string, bad = false) {
    // a caller handed over something that is not text (a refusal object where a message was expected): never crash on it
    if (typeof msg !== 'string') { const m = (msg as { msg?: unknown } | undefined)?.msg; msg = typeof m === 'string' ? m : ''; bad = true; }
    if (!msg) return;
    // a writ found on a tower event (game/tower.ts adds "พบใบภารกิจ" to the message): the courier's scroll beside it
    const writ = !bad && msg.includes('พบใบภารกิจ');
    const t = h('div.toast.fk' + (bad ? '.bad' : '') + (writ ? '.q-writtoast' : ''), {}, writ ? h('img', { src: `${ART}writ_found.webp`, alt: '' }) : null, msg);
    document.body.append(t);
    setTimeout(() => t.remove(), 2200);
  }

  /** the camp's one-tap heal: every hurt knight, the current team first, then the cheapest; stops when gold runs out */
  private healAllBtn(): HTMLElement | null {
    const p = this.p;
    const hurt = p.roster.filter(k => k.life === 'injured' || k.life === 'severe');
    if (!hurt.length) return null;
    const total = hurt.reduce((n, k) => n + healCost(k), 0);
    const inTeam = (k: KnightRec) => (p.formation.includes(k.uuid) ? 0 : 1);
    const order = hurt.slice().sort((a, b) => inTeam(a) - inTeam(b) || healCost(a) - healCost(b));
    return h('button.heal-btn.heal-all', { onclick: async (e: Event) => {
      const btn = e.currentTarget as HTMLButtonElement;
      if (btn.disabled) return;
      btn.disabled = true;
      let done = 0;
      for (const k of order) {
        if (p.res.gold < healCost(k)) break;
        const r = await this.call('heal', { uuid: k.uuid }, () => heal(p, k.uuid));
        if (!r || !r.ok) break;
        done++;
      }
      if (done) audio.play('heal', 0, 0.6);
      const left = order.length - done;
      this.act(done ? undefined : 'Gold ไม่พอรักษา', done ? (left ? `รักษาแล้ว ${done} คน • Gold ไม่พอสำหรับอีก ${left} คน` : `รักษาอัศวินครบทั้ง ${done} คนแล้ว`) : undefined);
    } }, h('span.heal-plus', {}, '✚'), `รักษาอัศวินทุกคน (${hurt.length} คน • `, res('gold', 16), `${total})`);
  }

  /** run an action, toast its message, save, re-render */
  act(r: Result | string | undefined, okMsg?: string) {
    if (typeof r === 'string') this.toast(r, true);
    else if (r && !r.ok) this.toast(r.msg, true);
    else if (r?.msg || okMsg) this.toast(r?.msg ?? okMsg!);
    this.save();
    this.render();
  }

  // ------------------------------------------------------------------ phaser bridge
  private sceneSeq = 0;
  /** stops the running scene, loads the sprite sheets the next one draws (scenes/sheets.ts), then starts it */
  private switchScene(key: 'hub' | 'battle' | 'summon' | 'iso', data: object) {
    for (const k of ['hub', 'battle', 'summon', 'iso']) if (this.game.scene.isActive(k) || this.game.scene.isPaused(k)) this.game.scene.stop(k);
    const d = data as { party?: { sprite: string }[]; state?: { units: { sprite: string }[] }; sheets?: string[] };
    const need = [...[...(d.party ?? []), ...(d.state?.units ?? [])].map(u => u.sprite), ...(d.sheets ?? [])];
    // the creatures and legends the fight's summoners can call (loaded with the fight, scenes/Creatures.ts)
    if (d.state?.units) need.push(...creatureSheets(d.state.units as Unit[]));
    // a quest's later waves walk in mid-fight (core/questBattle.ts): their sheets must be in memory by then,
    // or the newcomers are drawn as the engine's missing-texture box
    const waves = (d.state as { quest?: { spec?: { waves?: (string | null)[][] } } } | undefined)?.quest?.spec?.waves;
    for (const id of waves?.flat() ?? []) { const s = id ? ENEMIES[id]?.sprite : undefined; if (s) need.push(s); }
    // the beasts a big boss calls at its phases, in this wave or a later one (scenes/sheets.ts, HANDOFF 9.8)
    need.push(...bossCallSheets([...(d.state?.units ?? []) as Unit[], ...(waves?.flat() ?? []).map(id => (id ? ENEMIES[id] : undefined))]));
    // the iso arena draws units from the front and from behind (facing sheets, scenes/sheets.ts)
    if (key === 'iso') for (const k of [...need]) need.push(`${k}@f`, `${k}@b`);
    const seq = ++this.sceneSeq;
    releaseSheets(this.game, need);
    void ensureSheets(this.game, need).then(() => {
      if (seq !== this.sceneSeq) return; // a newer switch took over while these were loading
      for (const k of ['hub', 'battle', 'summon', 'iso']) if (this.game.scene.isActive(k) || this.game.scene.isPaused(k)) this.game.scene.stop(k);
      this.game.scene.start(key, data);
    });
  }

  showHub() {
    this.closeSummonOverlay();
    if (this.tab === 'summon' && !this.p.run) this.switchScene('summon', { idle: this.summonIdle() });
    else {
      const party = this.p.formation.map((u, slot) => ({ u, slot })).filter(x => x.u && knight(this.p, x.u))
        .map(x => ({ slot: x.slot, sprite: CLASSES[knight(this.p, x.u!)!.classId].sprite }));
      this.switchScene('hub', { party });
    }
    audio.music(this.tab === 'summon' && !this.p.run ? 'summon' : 'hub');
    this.root.classList.remove('hidden');
    this.render();
    queueMicrotask(() => maybeAutoLogin(this)); // รางวัลล็อกอินรายวัน: once per game day while a claim waits
  }

  launchBattle() {
    const run = this.p.run!;
    const b = run.battle!;
    const kind = b.node.kind;
    const init: BattleInit = {
      state: b.state,
      title: `ชั้น ${b.floor}${kind === 'elite' ? ' • ศัตรูชั้นยอด' : kind === 'recovery' ? ' • กู้ของผู้ล่วงลับ' : kind === 'boss' ? ' • บอส' : ''}`,
      sub: floorName(b.floor),
      ...arenaFor(b.floor, kind === 'boss'),
    };
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('battle', init);
  }

  /** ลานประลอง (ทดลอง): the iso arena prototype with the current formation (ui/isoUi.ts). Read only: the fight
   *  lives on the screen, nothing is saved, nobody dies for real */
  private isoFight?: { st: FieldState; floor: number; boss: boolean };
  launchIso(floor: number, boss: boolean) {
    const st = isoTrialBattle(this.p, floor, { boss });
    this.isoFight = { st, floor, boss };
    const sheets = [...new Set(st.field.waves.flatMap(w => w.groups.flatMap(g => g.ids.map(id => ENEMIES[id].sprite))))];
    const init: IsoInit = { state: st, sheets, title: `ลานประลอง (ทดลอง) • ชั้น ${floor}`, sub: `${zoneName(floor)} • ไม่มีผลกับเซฟ` };
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('iso', init);
  }
  /** ลานประลองกลาดิเอเตอร์: a PvP fight (or a replay) in the iso scene; like the lane arena the fight lives on the screen
   *  only, the save (offline p.arena.iso / the server) keeps the match it came from (ui/isoArenaUi.ts) */
  private isoPvp?: { m: IsoMatchInit; replay: boolean; st: FieldState };
  launchIsoPvp(m: IsoMatchInit, replay: boolean) {
    const st = createIsoPvp(m.att, m.def, m.seed);
    this.isoPvp = { m, replay, st };
    const init: IsoInit = {
      state: st, title: `${m.a.name} ปะทะ ${m.d.name}`,
      sub: replay ? `${ISO_PVP.th} • ภาพย้อนหลัง` : `${ISO_PVP.th} • ${ISO_PVP.fight.limit} วินาที`,
      pvp: { a: m.a, d: m.d, replay, stake: m.stake },
    };
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('iso', init);
  }
  /** งานประลองของราชา: a revealed match of the bracket in the iso scene, the colosseum with the King's box. Watch only:
   *  the result is already in the save / on the server (ui/tourneyUi.ts) */
  private tourneyFight?: TMatchInit;
  launchTourney(m: TMatchInit) {
    const st = matchState(m);
    this.tourneyFight = m;
    const tier = m.tid.startsWith('royal') ? 'royal' : 'daily';
    const T = TOURNEY.tiers[tier];
    const round = roundName(m.rounds, m.r);
    const side = (x: TMatchInit['a']) => ({ name: x.name, rating: 0, league: 0, power: x.power, tag: `มือวาง ${x.seed}${x.you ? " • คุณ" : ""}` });
    const init: IsoInit = {
      state: st, title: round, sub: `${T.th} • ${m.a.name} ปะทะ ${m.b.name}`,
      pvp: { a: side(m.a), d: side(m.b), replay: true, tourney: { round, royal: tier === 'royal', final: m.r === m.rounds - 1 } },
    };
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('iso', init);
  }
  /** ศึกตะลุมบอน: a brawl (or a replay) in the iso scene; the fight lives on the screen only, the save (offline
   *  p.arena.brawl / the server) keeps the brawl it came from (ui/brawlUi.ts) */
  private brawlFight?: { m: BrawlMatchInit; replay: boolean; st: FieldState };
  launchBrawl(m: BrawlMatchInit, replay: boolean) {
    const st = createGrandMelee(m);
    this.brawlFight = { m, replay, st };
    const init: IsoInit = {
      state: st, title: GRAND_MELEE.th, sub: replay ? `${m.teams.length} ทีม • ภาพย้อนหลัง` : `${m.teams.length} ทีม • ทุกทีมเป็นศัตรูกัน`,
      brawl: { teams: m.teams.map(t => ({ name: t.name, kind: t.kind, power: t.power })), replay },
    };
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('iso', init);
  }
  /** สนามโคลอสเซียม: a fight (or a replay) in the iso scene; the fight lives on the screen only, the save
   *  (offline p.arena.colosseum / the server) keeps the one it came from (ui/colosseumUi.ts) */
  private coloFight?: { m: ColoMatchInit; replay: boolean; st: FieldState };
  launchColosseum(m: ColoMatchInit, replay: boolean) {
    const st = createColosseum(m);
    this.coloFight = { m, replay, st };
    const bossName = ENEMIES[bossOf(m.seed, m.tier)]?.nameTh ?? 'บอส';
    const init: IsoInit = {
      state: st, title: COLOSSEUM.th, sub: replay ? `${m.gladiators.length} นักสู้ • ภาพย้อนหลัง` : `${m.gladiators.length} นักสู้ สู้บอสตัวเดียว • ใครยืนอยู่ตอนจบคือผู้รอด`,
      colo: { gladiators: m.gladiators.map(g => ({ name: g.name, kind: g.kind, power: g.power })), bossName, replay },
    };
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('iso', init);
  }
  /** ศึกชิงปราสาท: a stored battle (replay) or a practice in the iso scene; nothing is reported (ui/guildUi.ts) */
  private guildFight?: { m: WarMatchInit; st: FieldState };
  launchGuildWar(m: WarMatchInit) {
    const st = warMatchState(m);
    this.guildFight = { m, st };
    const side = (x: WarMatchInit['a']) => ({ name: x.name, tag: x.tag, mine: !!x.mine, squads: x.squads.map(q => ({ name: q.name, you: !!q.you })) });
    const init: IsoInit = { state: st, title: m.title, sub: m.sub, guild: { a: side(m.a), b: side(m.b), replay: !!m.replay, practice: !!m.practice, castle: !!m.castle } };
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('iso', init);
  }
  private onIsoDone() {
    // an iso escort quest (แบบลาน): settled like any quest battle
    if (this.p.quests?.battle) return this.onQuestDone();
    if (this.guildFight) {
      const f = this.guildFight;
      this.guildFight = undefined;
      this.tab = 'arena';
      this.showHub();
      if (f.st.phase !== 'done') fieldSimulate(f.st, 200);
      guildFightEnded(this, f.m, gwWinner(f.st));
      return;
    }
    if (this.tourneyFight) {
      const m = this.tourneyFight;
      this.tourneyFight = undefined;
      this.tab = 'arena';
      this.showHub();
      tourneyWatched(this, m);
      return;
    }
    if (this.brawlFight) {
      const f = this.brawlFight;
      this.brawlFight = undefined;
      this.tab = 'arena';
      this.showHub();
      brawlFightEnded(this, f.m, f.replay, f.st);
      return;
    }
    if (this.coloFight) {
      const f = this.coloFight;
      this.coloFight = undefined;
      this.tab = 'arena';
      this.showHub();
      colosseumFightEnded(this, f.m, f.replay, f.st);
      return;
    }
    if (this.isoPvp) {
      const f = this.isoPvp;
      this.isoPvp = undefined;
      this.tab = 'arena';
      this.showHub();
      isoArenaFightEnded(this, f.m, f.replay, f.st);
      return;
    }
    const f = this.isoFight;
    this.isoFight = undefined;
    this.showHub();
    if (f) isoResultPanel(this, f.st, f.floor, f.boss);
  }

  /** อารีน่า: an attack (or a replay) in the normal battle scene; the fight lives on the screen only, the save
   *  (offline p.arena / the server) keeps the match it came from */
  private arenaFight?: { m: MatchInit; replay: boolean; state: BattleState };
  launchArena(m: MatchInit, replay: boolean) {
    const state = createPvp(m.att, m.def, m.seed);
    this.arenaFight = { m, replay, state };
    const init: BattleInit = {
      state, safe: true, bg: 'battle_arena',
      title: `${m.a.name} ปะทะ ${m.d.name}`,
      sub: replay ? 'อารีน่า • ภาพย้อนหลัง' : `อารีน่า • ${ARENA.fight.limit} วินาที`,
    };
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('battle', init);
  }
  /** ห้องประลอง: watch a stored room fight (the server ran it; nothing is reported at the end) */
  private roomFight?: RoomReplay;
  launchRoom(r: RoomReplay) {
    const state = roomFight(r.a, r.b, r.seed, r.ix);
    const left = attackerOf(r.seed, r.ix) === 'a' ? [r.an, r.bn] : [r.bn, r.an];
    this.roomFight = r;
    this.tab = 'arena';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('battle', { state, safe: true, bg: 'battle_colosseum', title: `${left[0]} ปะทะ ${left[1]}`, sub: `ห้องประลอง #${r.room}${r.of > 1 ? ` • คู่ที่ ${r.ix + 1}/${r.of}` : ''} • ภาพย้อนหลัง` });
  }
  private onArenaDone() {
    const f = this.arenaFight!;
    this.arenaFight = undefined;
    this.tab = 'arena';
    this.showHub();
    arenaFightEnded(this, f.m, f.replay, f.state);
  }

  private onBattleDone() {
    if (this.roomFight) { this.roomFight = undefined; this.tab = 'arena'; this.showHub(); return roomFightEnded(this); }
    if (this.arenaFight) return this.onArenaDone();
    if (this.p.quests?.battle) return this.onQuestDone();
    if (this.p.train.battle) return this.onTrainingDone();
    const b = this.p.run?.battle;
    if (!b) return;
    // the summary card reads the finished fight's counters now, before the result is settled (read only)
    this.fight = summarizeFight(b.state, b.floor, b.node.kind);
    // online: the server re-runs the fight from the state it issued and pays from its own result
    this.exec('battleFinish', { claim: this.online ? battleClaim(b.state) : {} }, () => finishBattle(this.p), rep => {
      this.report = rep;
      this.save();
      this.showHub();
      this.showReport();
    });
    if (this.online) this.retryLater(() => this.onBattleDone(), () => !!this.p.run?.battle);
  }

  /** online: a finished fight whose result could not be sent stays on screen with a retry button */
  private retryLater(again: () => void, pending: () => boolean) {
    const a = getAuthority()!;
    const off = a.onStatus(s => {
      if (s === 'busy') return;
      off();
      if (pending()) this.openModal(() => h('div', {}, h('h2', {}, 'ส่งผลการต่อสู้ไม่สำเร็จ'),
        h('p', {}, 'ผลการต่อสู้ยังไม่ถึงเซิร์ฟเวอร์ (ไม่มีอะไรหาย — เซิร์ฟเวอร์จะคำนวณผลเองเมื่อได้รับ)'),
        h('button.primary.big', { onclick: () => { this.closeModal(); again(); } }, 'ส่งอีกครั้ง')), false);
    });
  }

  /** ลานฝึก: a spar or trial in the normal battle scene (safe: nobody dies) */
  launchTraining() {
    const b = this.p.train.battle!;
    const init: BattleInit = {
      state: b.state, safe: true, bg: b.kind === 'spar' ? 'battle_hall' : 'battle_deep',
      title: b.kind === 'spar' ? `ประลองในค่าย${b.practice ? ' (ซ้อมเปล่า)' : ''}` : `ทดสอบประจำตระกูล • ด่าน ${b.stage}`,
      sub: b.kind === 'spar' ? 'ทีมทอง (ซ้าย) ปะทะ ทีมแดง (ขวา)' : 'ลานฝึก • ไม่มีใครตาย',
    };
    this.tab = 'train';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('battle', init);
  }

  /** ภารกิจ: a quest battle in the normal battle scene (knights who fall are only injured) */
  launchQuest() {
    const b = questSave(this.p).battle!;
    // a hired fight (กระดานรับจ้าง) carries the owner's public writ: the mercenary never holds the writ itself
    const w = questSave(this.p).held.find(x => x.id === b.writ) ?? b.pub;
    if (!w) return this.exec('questDrop', {}, () => dropQuestBattle(this.p), () => { this.save(); this.showHub(); });
    // an escort on the iso field (แบบลาน): the iso scene, with the front / back facing sheets of every foe it will bring
    if (b.state.field) {
      const st = b.state as unknown as FieldState;
      const sheets = [...new Set(st.field.waves.flatMap(x => x.groups.flatMap(g => g.ids.map(id => ENEMIES[id].sprite))))];
      const iso: IsoInit = { state: st, sheets, title: `ภารกิจ ${w.rank} • ${w.title}`, sub: 'คุ้มกัน แบบลาน • ผู้ที่ล้มจะบาดเจ็บ ไม่ตาย' };
      this.tab = 'quest';
      this.save();
      this.closeModal();
      this.root.classList.add('hidden');
      this.switchScene('iso', iso);
      return;
    }
    const boss = w.type === 'boss' || w.type === 'twin' || w.type === 'duel';
    const init: BattleInit = {
      // the arena of the writ's zone (its boss arena for boss fights)
      state: b.state, safe: true, ...arenaFor(Math.max(0, STRETCHES.findIndex(z => z.id === w.spec.zone)) * 10 + (boss ? 10 : 7), boss),
      title: `ภารกิจ ${w.rank} • ${w.title}`,
      sub: 'ผู้ที่ล้มในภารกิจจะบาดเจ็บ ไม่ตาย',
    };
    this.tab = 'quest';
    this.save();
    this.closeModal();
    this.root.classList.add('hidden');
    this.switchScene('battle', init);
  }

  private onQuestDone() {
    const b = this.p.quests?.battle;
    if (!b) return;
    this.exec('questFinish', { claim: this.online ? battleClaim(b.state) : {} }, () => finishQuest(this.p), rep => {
      this.save();
      this.tab = 'quest';
      setQuestMode(rep?.hire ? 'merc' : 'file');
      this.showHub();
      if (rep) showQuestReport(this, rep);
    });
    if (this.online) this.retryLater(() => this.onQuestDone(), () => !!this.p.quests?.battle);
  }

  private onTrainingDone() {
    const b = this.p.train.battle;
    if (!b) return;
    // online: the server re-runs the fight from the state it issued and pays from its own result
    this.exec('trainingFinish', { claim: this.online ? battleClaim(b.state) : {} }, () => finishTraining(this.p), rep => {
      this.save();
      this.tab = 'train';
      this.showHub();
      if (rep) showTrainingReport(this, rep);
    });
    if (this.online) this.retryLater(() => this.onTrainingDone(), () => !!this.p.train.battle);
  }

  // ------------------------------------------------------------------ render root
  render() {
    const p = this.p;
    const r = p.res;
    const chip = (k: ResKey, title: string) => h('span.chip', { title, 'data-res': k }, res(k, 20), h('b', {}, r[k]));
    const top = h('div.top', {},
      h('span.logo', {}, h('img', { src: `${ART}crest_fateknight.webp`, alt: '' }), h('span', {}, 'FATEKNIGHT')),
      h('div.res', {},
        chip('gold', 'Gold'),
        chip('shards', 'หินวิญญาณ (อัญเชิญ)'),
        chip('expCrystals', 'EXP Crystal (ฝึก)'),
        chip('ore', 'แร่ (ตีบวก)'),
        chip('recallSeals', 'Recall Seal (ถอนตัวปลอดภัย)'),
        chip('legacy', 'Legacy Soul (มรดกผู้ล่วงลับ)'),
        r.crystals ? chip('crystals', 'Soul Crystal') : null,
        r.fateStones ? chip('fateStones', 'Fate Stone') : null,
        r.bossCore ? chip('bossCore', 'แก่นจ้าวหนาม (หลอมรวมระดับทิพย์) • ได้จากบอสใหญ่ชั้น 10') : null,
        r.oreRare ? chip('oreRare', 'แร่โอริเดียน (ตีบวก +6 ถึง +8)') : null,
        r.oreStar ? chip('oreStar', 'แร่ดาวตก (ตีบวก +9 ถึง +10)') : null,
        r.smithCharm ? chip('smithCharm', 'ยันต์ช่างตีเหล็ก (กันไอเทมลดขั้นเมื่อตีไม่ติด)') : null,
        r.arenaCoin ? chip('arenaCoin', 'เหรียญอารีน่า (ร้านค้าอารีน่า)') : null,
        this.tab === 'arena' && r.arenaTicket ? chip('arenaTicket', 'ตั๋วอารีน่า (ท้าประลอง 1 ครั้ง)') : null,
        stoneChip(this),
      ),
      guideButton(this),
      profileButton(this),
      boardButton(this),
      marketButton(this),
      shopButton(this),
      mailButton(this),
      loginButton(this),
      passButton(this),
      onlineBadge(),
      this.audioCtl(),
    );
    let body: HTMLElement;
    let tabs: HTMLElement | null = null;
    const inRun = !!(p.run && !p.run.battle);
    if (inRun) body = this.viewRun();
    else {
      const upKnights = p.roster.filter(k => upgradeCount(p, k) > 0).length;
      const qDot = questDot(p);
      tabs = h('nav.tabs', {}, ...TABS.map(([id, label, icon]) =>
        h('button.tab' + (this.tab === id ? '.on' : ''), { 'data-guide': `tab-${id}`, onclick: () => this.setTab(id) },
          h('img', { src: `${ART}${icon}.webp`, alt: '' }), h('span', {}, label),
          id === 'barracks' && upKnights ? h('span.dot', {}, upKnights) : null,
          id === 'quest' && qDot ? h('span.dot.qd', {}, qDot) : null)));
      body = this.tab === 'arena' ? viewArena(this) : this.tab === 'quest' ? viewQuests(this) :this.tab === 'train' ? viewTraining(this) : this.tab === 'tower' ? this.viewTower() : this.tab === 'summon' ? this.viewSummon() : this.tab === 'barracks' ? this.viewBarracks()
        : this.tab === 'smith' ? this.viewSmith() : this.tab === 'dex' ? this.viewDex() : this.viewFallen();
    }
    this.root.dataset.scene = inRun ? 'run' : this.tab;
    this.root.classList.toggle('sm-mode', this.tab === 'summon' && !p.run);
    const scroll = this.root.querySelector('.body')?.scrollTop ?? 0;
    this.root.replaceChildren(top, ...(tabs ? [tabs] : []), h('div.body', {}, body));
    this.root.querySelector('.body')!.scrollTop = scroll;
    if (this.modal) this.refreshModal?.();
    // whatever the profile gained since the hub was last drawn pops up and runs to the header (ui/gainFx.ts)
    if (!this.root.classList.contains('hidden')) playGains(gainsSince(p, k => (RES_NAME as Record<string, string>)[k]), top, (k, size) => res(k as ResKey, size));
  }

  /** sound toggle + volume sliders in the top bar */
  private audioCtl(): HTMLElement {
    const pr = audio.prefs;
    const slider = (label: string, key: 'sfx' | 'music') => h('label.vol', { title: label }, label,
      h('input', { type: 'range', min: '0', max: '100', value: String(Math.round(pr[key] * 100)),
        oninput: (e: Event) => audio.setPrefs({ [key]: +(e.target as HTMLInputElement).value / 100 }),
        onchange: () => key === 'sfx' && audio.play('hit') }));
    return h('div.audio', {},
      h('button.mute', { title: 'เปิด/ปิดเสียง (M ระหว่างต่อสู้)', onclick: () => { audio.setPrefs({ muted: !pr.muted }); this.render(); } }, pr.muted ? '🔇' : '🔊'),
      pr.muted ? null : slider('เอฟเฟกต์', 'sfx'),
      pr.muted ? null : slider('เพลง', 'music'),
      h('button.mute.langbtn', { title: 'ภาษา / Language', onclick: () => setLang(lang === 'th' ? 'en' : 'th') }, lang === 'th' ? 'EN' : 'ไทย'));
  }

  // ------------------------------------------------------------------ cards
  knightCard(k: KnightRec, onclick?: () => void, extra?: Child): HTMLElement {
    const c = CLASSES[k.classId];
    return h(`div.card.bd-r${k.rarity}`, { onclick },
      art(k.classId, k.rarity, 52),
      h('div', {},
        h('div.nm', {}, k.name),
        h('div.sub', {}, `${c.nameTh} • Lv.${k.level} • ${k.growth} `, rar(k.rarity)),
        h('div', {}, stars(k.rarity), ' ', roleTag(k.classId, false), h('span.kpow', { title: 'พลังของอัศวินคนนี้ (เลเวล ระดับ อุปกรณ์ แต้ม Fate) ไม่รวมโบนัสทีม' }, '⚔ ', h('b', {}, knightPower(this.p, k).toLocaleString('en-US')))),
        k.life !== 'healthy' ? h('span.tag', {}, LIFE_TH[k.life]) : null,
        k.locked ? h('span.tag.ok', {}, '🔒') : null,
        awakenBadge(k),
        skillBadge(k),
        this.upBadge(k),
        extra,
      ));
  }

  /** "better gear available" badge; tapping it jumps straight to the knight's equipment (at base) */
  upBadge(k: KnightRec): HTMLElement | null {
    const n = upgradeCount(this.p, k);
    if (!n) return null;
    const atBase = !this.p.run;
    return h('span.tag.up', {
      title: 'มีอุปกรณ์ในคลังที่ดีกว่าที่ใส่อยู่',
      onclick: atBase ? (e: Event) => { e.stopPropagation(); this.openKnight(k.uuid); } : undefined,
    }, `⬆ อุปกรณ์ใหม่ ${n} ช่อง`);
  }

  /** item card: icon + the shared description (core/itemDesc + ui/itemUi); `compare` = the equipped item to diff against (null = empty slot) */
  itemCard(it: Item, onclick?: () => void, extra?: Child, compare?: Item | null, ranges = true): HTMLElement {
    const who = equippedBy(this.p, it.id);
    // set pieces: count what the wearer has on (unworn: just this piece)
    const sc = it.set && who ? setCounts(SLOTS.map(s => (who.gear[s] ? item(this.p, who.gear[s]!) : undefined))).get(it.set) : undefined;
    return h(`div.item.q${it.quality}`, { onclick },
      h('div.ii', {}, h('img', { src: itemImg(it), alt: '', loading: 'lazy' }), it.plus ? h('span.ip', {}, `+${it.plus}`) : null),
      h('div.ib', {},
        itemDescEl(it, { compare, setWorn: sc?.n, setTier: sc?.tier, ranges }),
        who ? h('div.dim', {}, `ใส่อยู่: ${who.name}`) : null,
        extra,
        // not in a knight's own slot picker (compare given): there the knight is already chosen
        compare === undefined ? whoCanUseEl(this, it, (sp, size) => portrait(sp, 1, size), () => { if (this.modal) this.refreshModal?.(); else this.render(); }) : null));
  }

  // ------------------------------------------------------------------ tower gate + formation
  viewTower(): HTMLElement {
    const p = this.p;
    const tp = teamPower(p);
    const slot = (i: number) => {
      const k = p.formation[i] ? knight(p, p.formation[i]!) : undefined;
      if (!k) return h('div.card.empty', { onclick: () => this.pickForSlot(i) }, '+ เลือกอัศวิน');
      return this.knightCard(k, () => this.pickForSlot(i), !canFight(k) ? h('div.red', {}, 'ออกรบไม่ได้ — รักษาที่ค่าย') : null);
    };
    const ready = p.formation.filter(u => u && canFight(knight(p, u)!)).length;
    const hi = p.stats.highestFloor;
    // the tower has no top: it is climbed one 10-floor stretch at a time, each opened by beating the boss below it
    const maxBase = maxStartBase(p);
    if (this.towerBase === undefined || maxBase !== this.towerMax) { this.towerBase = maxBase; this.towerMax = maxBase; }
    const base = this.towerBase;
    const top = base + SEGMENT;
    const zone = zoneName(base + 1);
    const range = `${zone} ชั้น ${base + 1}–${top}`;
    const seg = h('div.segpick', {},
      h('button', { disabled: base <= 0, onclick: () => { this.towerBase = base - SEGMENT; this.render(); } }, '‹'),
      h('b', {}, `ชั้น ${base + 1}–${top}`),
      h('button', { disabled: base >= maxBase, title: base >= maxBase ? `ชนะบอสชั้น ${top} เพื่อเปิดช่วงถัดไป` : '', onclick: () => { this.towerBase = base + SEGMENT; this.render(); } }, '›'));
    // the tower spine: top floor first; cleared floors lit in gold, the next one pulsing, bosses crowned
    const track = h('div.ftrack', {}, ...Array.from({ length: SEGMENT }, (_, i) => top - i).map(f => {
      const st = f <= hi ? '.clr' : f === hi + 1 ? '.next' : '.lock';
      const boss = localFloor(f) === CAMP_FLOOR || localFloor(f) === TOP_FLOOR;
      const face = boss ? floorBossFaces(f)[0] : undefined; // the boss's painted face where it has one
      return h(`div.fl${st}${boss ? '.boss' : ''}${face ? '.face' : ''}`, { title: floorName(f) },
        h('i', {}, boss ? h('img', { src: face?.url ?? `${ART}node_boss.webp`, alt: '' }) : f),
        h('span', {}, boss ? `ชั้น ${f} • บอส` : `ชั้น ${f}`));
    }));
    return h('div.page', {},
      (() => { const b = banner('หอคอยวิญญาณ'); b.append(towerSky().bannerFires()); return b; })(),
      h('div.tower-grid', {},
        h('div.tg-main', {},
          h('div.hero-tower', {},
            h('div.ht-win', {},
              towerSky().mount(),
              track,
              ...towerFront(this),
              ...castleFront(this),
              h('div.ht-cap', {},
                seg,
                h('b', {}, zone),
                h('span', {}, hi ? `ชั้นสูงสุดที่เคยไปถึง ${hi}` : 'ยังไม่เคยปีน'),
                hi >= top ? h('span.gold', {}, '♛ พิชิตช่วงนี้แล้ว') : null)),
            h('img.ht-frame', { src: `${ART}frame_panel.webp`, alt: '' }),
            towerSky().frameFires()),
          h('div.panel.gate', {},
            h('h3', {}, `ประตูหอคอย: ${range}`),
            h('div.dim', {}, `แต่ละชั้นเลือกเส้นทาง • ชั้น ${base + 5} มินิบอส + แคมป์ (กลับฐานฟรี) • ชั้น ${top} บอสใหญ่ — ชนะแล้วเปิดช่วงถัดไป หอคอยไม่มีชั้นสุดท้าย ยิ่งสูงศัตรูยิ่งแกร่งและของยิ่งดี • ตายแล้วตายเลย (ประตูมรณะช่วยได้ 1 ครั้งต่อการปีน) • ของที่หาได้จะเข้าคลังเมื่อกลับฐานเท่านั้น`),
            ready < 5 && p.res.shards >= 100 ? h('div.gold.tip', { onclick: () => this.setTab('summon') },
              `💡 ทีมยังไม่เต็ม 5 ตำแหน่ง — มีหินวิญญาณ `, res('shards', 16), `${p.res.shards} อัญเชิญได้ ${Math.floor(p.res.shards / 100)} ครั้ง (แตะเพื่อไปอัญเชิญ) แล้วฝึกด้วยคริสตัล EXP ก่อนปีน`) : null,
            p.caches.length ? h('div.cyan', { style: 'margin-top:6px' }, `✝ อุปกรณ์ผู้ล่วงลับรอกู้: ${p.caches.map(c => `${c.owner} (${c.items.length} ชิ้น, ล้มที่ชั้น ${c.floor}, เหลืออีก ${c.runsLeft} การปีน)`).join(', ')} — เลือกเส้นทาง ✝ กู้ของผู้ล่วงลับ ในการปีนแบบปกติ (สู้ต่อเนื่องไม่มีเส้นทางนี้) • ดูกติกาเต็มที่คู่มือ`) : null,
            gatePower(this, base),
            h('div.gate-go', {},
              h('button.primary.big.plate', { 'data-guide': 'climb', disabled: !ready, onclick: () => guardClimb(this, base, () => this.exec('startRun', { base }, () => startRun(p, base), e => { this.act(e); if (!e) this.showHub(); })) }, `ปีนชั้น ${base + 1}–${top} (${ready} อัศวิน)`),
              h('button.big.plate.chain-btn', { disabled: !ready, onclick: () => chainConfirm(this, base, () => this.startChain(base)) }, 'สู้ต่อเนื่อง'),
              h('span.dim', {}, `สถิติ: ปีน ${p.stats.runs} ครั้ง • พิชิต ${p.stats.clears} • ล้มทั้งทีม ${p.stats.wipes}`)),
            farmRow(p),
            sweepRow(this, base),
          ),
        ),
        h('div.panel.formation', { 'data-guide': 'formation' },
          h('h3', {}, 'จัดทัพ (5 ตำแหน่ง)'),
          teamPowerEl(tp),
          teamsRow(this, (sp, size) => portrait(sp, 1, size)),
          h('div.form', {},
            h('div.lane', {}, h('h4', {}, 'แนวหน้า — รับดาเมจก่อน'), h('div.slots', {}, slot(0), slot(1))),
            h('div.lane', {}, h('h4', {}, 'แนวหลัง — ปลอดภัยกว่า ยกเว้นโดนนักธนูเล็ง'), h('div.slots', {}, slot(2), slot(3), slot(4))),
          ),
          this.synergyRow(),
        ),
      ),
      h('div.panel', {},
        h('h3', {}, 'คู่มือย่อ'),
        h('div.dim', {}, '1) อัญเชิญอัศวินเพิ่มที่แท็บอัญเชิญ  2) ฝึกเลเวล ใส่อุปกรณ์ และลงแต้ม Fate ที่แท็บค่ายอัศวิน  3) ตีบวกอาวุธที่แท็บช่างตีเหล็ก  4) ผู้ล่วงลับให้ Legacy Soul ใช้วิจัยที่แท็บสุสาน'),
        // wiping the save exists only in a build without a server: an online profile belongs to the server and is never reset from the page
        this.online ? null : h('div.row', { style: 'margin-top:8px' }, h('button.danger', { onclick: () => this.confirm('ลบเซฟทั้งหมดและเริ่มใหม่?', () => { wipeSave(); this.p = newProfile(); this.save(); this.showHub(); }) }, 'เริ่มเกมใหม่')),
      ),
    );
  }

  synergyRow(): HTMLElement {
    const p = this.p;
    const ids = p.formation.map(u => (u ? knight(p, u) : undefined)).filter((k): k is NonNullable<typeof k> => !!k && canFight(k)).map(k => k.classId);
    const act = activeSynergies(ids);
    return h('div.syn', {},
      h('h4', {}, 'Synergy ตระกูล (2 / 3 / 5 ตัว)'),
      act.length ? h('div.row', { style: 'flex-wrap:wrap;gap:6px' }, ...act.map(a => h('div.synchip' + (a.tiers.length ? '.on' : ''), { title: a.def.tiers.map(t => `${t.n}: ${t.text}`).join('\n') },
        h('b', {}, `${a.def.icon} ${a.def.name} ${a.count}`),
        h('span', {}, a.tiers.length ? a.tiers.map(t => t.text).join(' • ') : `ต้องมี ${a.next!.n} ตัว: ${a.next!.text}`))))
        : h('div.dim', {}, 'จัดอัศวินตระกูลเดียวกัน 2 ตัวขึ้นไปเพื่อเปิดโบนัส')); 
  }

  pickForSlot(i: number) {
    const p = this.p;
    const list = p.roster.slice().sort((a, b) => knightPower(p, b) - knightPower(p, a) || b.level - a.level || b.rarity - a.rarity);
    this.openModal(() => h('div', {},
      h('h2', {}, `เลือกอัศวินตำแหน่ง ${i < 2 ? 'แนวหน้า' : 'แนวหลัง'}`),
      h('div.grid', {},
        h('div.card.empty', { onclick: () => { this.closeModal(); this.exec('setFormation', { slot: i, uuid: null }, () => setFormation(p, i, null), r => { this.act(r); this.showHub(); }); } }, '— ว่าง —'),
        ...list.map(k => this.knightCard(k, () => {
          if (!canFight(k)) return this.toast('อัศวินบาดเจ็บสาหัส ต้องรักษาก่อน', true);
          this.closeModal(); this.exec('setFormation', { slot: i, uuid: k.uuid }, () => setFormation(p, i, k.uuid), r => { this.act(r); this.showHub(); });
        }, p.formation.includes(k.uuid) ? h('span.tag.ok', {}, `ตำแหน่ง ${p.formation.indexOf(k.uuid) + 1}`) : null)),
      )));
  }

  // ------------------------------------------------------------------ summoning altar (SummonScene + overlays)
  setTab(id: Tab) {
    const was = this.tab;
    this.tab = id;
    if (id === 'arena' && was !== 'arena') arenaEnter();
    if ((was === 'summon') !== (id === 'summon') && !this.p.run) this.showHub();
    else this.render();
  }

  private summonScene(): SummonScene | undefined {
    const s = this.game.scene.getScene('summon') as SummonScene | null;
    return s && this.game.scene.isActive('summon') ? s : undefined;
  }

  /** what the altar can offer right now: stones on screen and whether x1 / x10 are possible */
  summonIdle(): SummonIdleState {
    const p = this.p;
    const free = campCap(p, Date.now()) - p.roster.length;
    return {
      stones: Math.min(10, Math.floor(p.res.shards / SUMMON_COST)),
      oneOk: p.res.shards >= SUMMON_COST && free >= 1,
      tenOk: p.res.shards >= SUMMON_COST * 10 && free >= 10,
    };
  }

  /** why a summon button is greyed out (undefined = available) */
  private summonWhy(n: 1 | 10): string | undefined {
    const p = this.p;
    const cap = campCap(p, Date.now()), cost = SUMMON_COST * n, free = cap - p.roster.length;
    if (p.res.shards < cost) return n === 1 ? `หินวิญญาณไม่พอ (มี ${p.res.shards} ต้องใช้ ${cost}) — ได้จากการต่อสู้ในหอคอย` : `x10 ต้องใช้หินวิญญาณ ${cost} (มี ${p.res.shards})`;
    if (free < n) return free <= 0 ? `ค่ายอัศวินเต็ม (${p.roster.length}/${cap}) — ปลดประจำการก่อน` : `x10 ต้องมีที่ว่างในค่าย 10 ช่อง (ว่าง ${free})`;
    return undefined;
  }

  /** the summon tab: the altar is the Phaser scene; this is only a thin strip of info over it */
  viewSummon(): HTMLElement {
    const p = this.p;
    const w1 = this.summonWhy(1), w10 = this.summonWhy(10);
    const cap = campCap(p, Date.now());
    return h('div.sm-hud', {},
      h('button.sm-odds', { onclick: () => this.showOdds(), title: 'อัตราออกและการันตี' }, '📜 อัตราออก • การันตี'),
      h('div.sm-strip', {},
        h('div.sm-line', {},
          h('b.cyan', {}, res('shards', 18), `หินวิญญาณ ${p.res.shards}`),
          h('span.dim', {}, ` • แตะหิน 1 ก้อน = อัญเชิญ 1 ครั้ง (${SUMMON_COST}) • แตะคริสตัลกลาง = อัญเชิญ 10 ครั้ง (${SUMMON_COST * 10})`)),
        h('div.sm-line', {},
          h('span', { title: campLine(p, Date.now()) }, `ค่ายอัศวิน ${p.roster.length}/${cap}`),
          h('span.dim', {}, ` • การันตีมหากาพย์ขึ้นไปใน `), h('b.gold', {}, PITY_EPIC + 1 - p.pity.sinceEpic),
          h('span.dim', {}, ` ครั้ง • ตำนานขึ้นไปใน `), h('b.gold', {}, PITY_LEGEND + 1 - p.pity.sinceLegend), h('span.dim', {}, ' ครั้ง')),
        w1 || w10 ? h('div.sm-line.sm-why', {}, w1 ?? w10) : null,
        h('div.sm-line.sm-btns', {},
          // on phones the words in .sm-long drop out so the 4 buttons keep to one row (ui.css)
          h('button.primary', { 'data-guide': 'summon-1', disabled: !!w1, title: w1 ?? `อัญเชิญ 1 ครั้ง (${SUMMON_COST})`, onclick: () => this.doSummon(1, 0) }, res('shards', 18), h('span.sm-long', {}, 'อัญเชิญ '), 'x1'),
          h('button.primary', { disabled: !!w10, title: w10 ?? `อัญเชิญ 10 ครั้ง (${SUMMON_COST * 10})`, onclick: () => this.doSummon(10, -1) }, res('shards', 18), h('span.sm-long', {}, 'อัญเชิญ '), 'x10'),
          stoneButton(this),
          // the camp is full, or x10 has no room: retire knights right here (a window over the altar, no tab change)
          cap - p.roster.length < 10 ? h('button.danger.sm-camp', { title: p.run ? 'ปลดประจำการระหว่างปีนหอคอยไม่ได้' : 'ปลดประจำการอัศวินที่ไม่ใช้เพื่อเพิ่มที่ว่าง', disabled: !!p.run, onclick: () => openRetireWindow(this) }, 'ปลดประจำการ') : null,
          cap - p.roster.length < 10 ? h('button.steel.sm-camp', { title: 'เพิ่มที่ว่างในค่ายอัศวิน', onclick: () => this.setTab('barracks') }, 'ขยายค่าย') : null),
      ));
  }

  /** odds table + pity, as required before pressing */
  showOdds() {
    const p = this.p;
    this.openModal(() => h('div', {},
      h('h2', {}, 'อัตราออก (ประกาศก่อนกด)'),
      h('table.odds', {}, ...RARITIES.map((_, i) => h('tr', {}, h('td', {}, rar(i)), h('td', {}, stars(i)), h('td', {}, `${RARITY_ODDS[i]}%`)))),
      h('div', { style: 'margin-top:8px' }, `การันตี: มหากาพย์ขึ้นไปภายใน `, h('b.gold', {}, PITY_EPIC + 1 - p.pity.sinceEpic), ' ครั้ง • ตำนานขึ้นไปภายใน ',
        h('b.gold', {}, PITY_LEGEND + 1 - p.pity.sinceLegend), ' ครั้ง'),
      h('div.dim', { style: 'margin-top:6px' }, `${SUMMON_COST} หินวิญญาณต่อครั้ง • x10 จ่ายครั้งเดียว • ได้จากการต่อสู้เท่านั้น ไม่มีการซื้อด้วยเงินจริง`),
      h('div.dim', { style: 'margin-top:4px' }, `คลาสที่อัญเชิญได้: ${Object.values(CLASSES).map(c => c.nameTh).join(', ')} • Growth แยกสุ่ม: D 10% C 30% B 35% A 20% S 5%`),
      this.lastSummon.length ? h('div', { style: 'margin-top:10px' }, h('button', { onclick: () => { this.closeModal(); this.showSummary(this.pullsOf(this.lastSummon), false); } }, 'ดูผลการอัญเชิญล่าสุด')) : null,
    ));
  }

  private pullsOf(got: SummonResult[]): SummonPull[] {
    return got.map(g => {
      const k = knight(this.p, g.knight.uuid) ?? g.knight;
      return { uuid: k.uuid, classId: k.classId, sprite: CLASSES[k.classId].sprite, name: k.name, rarity: k.rarity, growth: k.growth, pity: g.pity, real: !!knight(this.p, k.uuid) };
    });
  }

  /** stone (x1) or crystal (x10) tapped: the results are decided and saved before anything plays */
  doSummon(n: 1 | 10, idx: number) {
    if (this.smOv) return;
    this.exec('summon', { n }, () => summon(this.p, n), ({ res, got }) => {
      if (!res.ok) return this.toast(res.msg, true);
      this.lastSummon = got;
      this.save();
      this.playSummon(this.pullsOf(got), idx);
    });
  }

  /** หินตระกูล: use one stone of `family` (the result is decided and saved first), then the ceremony on the altar */
  async stoneSummon(family: string): Promise<void> {
    if (this.smOv) return;
    const out = await this.call('summonStone', { family }, () => summonStone(this.p, family));
    if (!out) return;
    const { res, got } = out;
    if (!res.ok) return this.toast(res.msg, true);
    this.lastSummon = got;
    this.save();
    this.closeModal();
    const pulls = this.pullsOf(got).map(x => ({ ...x, stone: family }));
    if (!this.summonScene()) {
      const ready = new Promise<void>(r => this.game.events.once('summon-ready', () => r()));
      this.tab = 'summon';
      this.showHub();
      await ready;
    }
    this.playSummon(pulls, -1);
  }

  /** หินระดับ: use one stone of `rarity` (decided and saved first), then the normal ceremony of that rarity */
  async rarityStoneSummon(rarity: number): Promise<void> {
    if (this.smOv) return;
    const out = await this.call('summonRarityStone', { rarity }, () => summonRarityStone(this.p, rarity));
    if (!out) return;
    const { res, got } = out;
    if (!res.ok) return this.toast(res.msg, true);
    this.lastSummon = got;
    this.save();
    this.closeModal();
    const pulls = this.pullsOf(got).map(x => ({ ...x, rstone: true }));
    if (!this.summonScene()) {
      const ready = new Promise<void>(r => this.game.events.once('summon-ready', () => r()));
      this.tab = 'summon';
      this.showHub();
      await ready;
    }
    this.playSummon(pulls, -1);
  }

  /** หินเลือกตระกูล: use one stone of `rarity` on `family` (decided and saved first), then the normal ceremony of that rarity */
  async pickStoneSummon(rarity: number, family: string): Promise<void> {
    if (this.smOv) return;
    const out = await this.call('summonPickStone', { rarity, family }, () => summonPickStone(this.p, rarity, family));
    if (!out) return;
    const { res, got } = out;
    if (!res.ok) return this.toast(res.msg, true);
    this.lastSummon = got;
    this.save();
    this.closeModal();
    const pulls = this.pullsOf(got).map(x => ({ ...x, rstone: true }));
    if (!this.summonScene()) {
      const ready = new Promise<void>(r => this.game.events.once('summon-ready', () => r()));
      this.tab = 'summon';
      this.showHub();
      await ready;
    }
    this.playSummon(pulls, -1);
  }

  /**
   * Play the summon cinematic with made-up results (ui/tester.ts `__app.debugSummon`, tester builds only).
   * Never touches the profile or its RNG. Resolves once the reveal card is on screen.
   */
  private async playMadeUp(pulls: SummonPull[]): Promise<void> {
    this.closeModal();
    this.closeSummonOverlay();
    if (!this.summonScene()) {
      const ready = new Promise<void>(res => this.game.events.once('summon-ready', () => res()));
      this.tab = 'summon';
      this.showHub();
      await ready;
    }
    const shown = new Promise<void>(res => { this.smWait = res; });
    this.playSummon(pulls, pulls.length > 1 ? -1 : 0);
    return shown;
  }

  private playSummon(pulls: SummonPull[], idx: number) {
    const sc = this.summonScene();
    if (!sc) { this.showReveal(pulls); return; }
    this.closeModal();
    this.root.classList.add('hidden');
    const skip = h('button.sm-skip', { onclick: (e: Event) => { e.stopPropagation(); this.summonScene()?.skip(); } }, 'ข้าม ⏭');
    const hint = h('div.sm-hint', {}, 'แตะหน้าจอเพื่อเร่ง');
    this.smOv = h('div.sm-ov.fk.anim', {
      onpointerdown: (e: Event) => {
        if ((e.target as HTMLElement).closest('button')) return;
        this.summonScene()?.speedUp();
        hint.textContent = '▶▶ x3';
      },
    }, skip, hint);
    document.body.append(this.smOv);
    // the summoned knights' sheets are not in memory until now (scenes/sheets.ts); the cinematic shows each
    // knight from the front (its `@f` sheet), with the side sheet as the fallback
    const sprites = pulls.map(x => x.sprite);
    void Promise.all([ensureSheets(this.game, sprites), ensureFaces(this.game, sprites, ['f'])]).then(() => {
      const now = this.summonScene();
      if (now) now.play(pulls, idx); else { this.closeSummonOverlay(); this.showReveal(pulls); }
    });
  }

  /** the name of the knight-deity giving its blessing (and of those standing with it) over the cinematic */
  private showDeities(ds: { name: string; title: string; col: number }[]) {
    const ov = this.smOv;
    if (!ov) return;
    ov.querySelector('.sm-deity')?.remove();
    if (!ds.length || ov.classList.contains('reveal')) return;
    const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
    const [p, ...rest] = ds;
    ov.append(h('div.sm-deity', { style: `--dc: ${hex(p.col)}` },
      h('div.sm-dt', {}, 'เทพอัศวินเสด็จลงมาประทานพร'),
      h('div.sm-dn', {}, p.name),
      h('div.sm-dtl', {}, p.title),
      rest.length ? h('div.sm-dx', {}, 'ร่วมประทานพร: ', ...rest.flatMap((d, i) => [i ? ' • ' : '', h('span', { style: `color:${hex(d.col)}` }, d.name)])) : null));
  }

  private closeSummonOverlay() {
    this.smOv?.remove();
    this.smOv = undefined;
  }

  /** back from a reveal / summary to the altar with the stones updated */
  backToAltar() {
    this.closeSummonOverlay();
    this.closeModal();
    this.root.classList.remove('hidden');
    this.render();
    const sc = this.summonScene();
    if (sc) sc.toIdle(this.summonIdle());
    else this.showHub();
  }

  /** the card slams in: big art, hero name, stars and rarity in its colour, role, family, growth, pity */
  showReveal(pulls: SummonPull[]) {
    if (!pulls.length) return;
    const best = pulls.reduce((a, b) => (b.rarity > a.rarity ? b : a), pulls[0]);
    const tier = tierOf(best.rarity);
    const ten = pulls.length > 1;
    const c = CLASSES[best.classId];
    const fam = SYNERGIES.find(s => s.family === c.family);
    const motes = tier === 'C' ? h('div.sm-motes', {}, ...Array.from({ length: 22 }, (_, i) =>
      h('i', { style: `left:${(i * 37) % 100}%;animation-delay:${(i * 0.23) % 2.6}s;animation-duration:${2.2 + (i % 5) * 0.4}s` }))) : null;
    const bolts = tier === 'C' ? h('div.sm-bolts', {}, ...[0, 1, 2, 3].map(i => {
      const el = h('i', { className: `b${i}` });
      el.innerHTML = '<svg viewBox="0 0 40 160" preserveAspectRatio="none"><path d="M22 0 L12 52 L24 58 L8 110 L20 114 L6 160" /></svg>';
      return el;
    })) : null;
    const card = h(`div.sm-card.au-r${best.rarity}`, {},
      auraFx(best.rarity),
      h('img', { src: `assets/cards/${best.classId}.webp`, alt: '', draggable: 'false' }),
      h('div.sm-shine'),
      h('div.sm-corner.tl'), h('div.sm-corner.tr'), h('div.sm-corner.bl'), h('div.sm-corner.br'));
    const btns = h('div.sm-actions', {},
      best.real ? h('button', { onclick: () => this.openKnight(best.uuid) }, 'ดูรายละเอียด') : null,
      ten ? h('button.primary.big', { onclick: () => this.showSummary(pulls, true) }, 'ดูผลทั้ง 10 ➜')
        : h('button.primary.big', { onclick: () => this.backToAltar() }, 'กลับแท่นอัญเชิญ'));
    const box = h(`div.sm-reveal.t${tier}.r${best.rarity}`, { style: `--rc: var(--r${best.rarity})` },
      h('div.sm-burst'), bolts, motes,
      h('div.sm-stage', {},
        card,
        h('div.sm-info', {},
          h('div.sm-rar', {}, stars(best.rarity), h('span', {}, RARITY_TH[best.rarity])),
          h('div.sm-name', {}, best.name),
          h('div.sm-cls', {}, `${c.nameTh} • ${c.name}`),
          h('div.sm-tags', {},
            roleTag(best.classId),
            fam ? h('span.sm-fam', { title: fam.tiers.map(t => `${t.n}: ${t.text}`).join('\n') }, `${fam.icon} ตระกูล ${fam.name}`) : null,
            h(`span.sm-growth.g${best.growth}`, {}, 'Growth ', h('b', {}, best.growth)),
            best.pity ? h('span.sm-pity', {}, 'การันตี') : null),
          btns)));
    this.root.classList.add('hidden');
    if (!this.smOv) { this.smOv = h('div.sm-ov.fk'); document.body.append(this.smOv); }
    this.smOv.className = 'sm-ov fk reveal';
    this.smOv.onpointerdown = null;
    this.smOv.replaceChildren(box);
    audio.play('sm_reveal', 0, 1, tier === 'A' ? 0 : tier === 'B' ? 1 : 2);
    const w = this.smWait;
    this.smWait = undefined;
    w?.();
  }

  /**
   * ten-pull: every card face down; they turn over one after another (~1 s each: a 0.55 s flip, then a
   * beat), rare+ cards burst and keep a pulsing halo in their rarity colour. Tapping the overlay or
   * "เปิดทั้งหมด" turns the rest over at once. Stays until dismissed.
   */
  showSummary(pulls: SummonPull[], flip: boolean) {
    const best = pulls.reduce((a, b) => (b.rarity > a.rarity ? b : a), pulls[0]);
    const timers: number[] = [];
    const turn = (el: HTMLElement, g: SummonPull, sound: boolean) => {
      if (el.classList.contains('on')) return;
      el.classList.add('on');
      if (sound) audio.play('sm_flip', 0, 1, g.rarity);
    };
    const cards = pulls.map(g => {
      const c = CLASSES[g.classId];
      const inner = h('div.sm-fin', {},
        h('div.sm-back', {}, h('span', {}, '✦')),
        h(`div.sm-front.bd-r${g.rarity}`, {},
          art(g.classId, g.rarity, 96),
          stars(g.rarity),
          h('div.nm', {}, g.name.split(' ')[0]),
          h('div.sub', {}, c.nameTh),
          h('div.sm-rl', {}, rar(g.rarity), g.pity ? h('span.tag.ok', {}, 'การันตี') : null),
          h('div.sub', {}, `Growth ${g.growth}`)));
      const el = h(`div.sm-flip.r${g.rarity}` + (g === best ? '.best' : ''), {
        style: `--rc: var(--r${g.rarity})`,
        onclick: () => { if (el.classList.contains('on') && g.real && knight(this.p, g.uuid)) this.openKnight(g.uuid); },
      }, auraFx(g.rarity), inner);
      return { el, g };
    });
    const allBtn = h('button', {}, 'เปิดทั้งหมด');
    const revealAll = () => {
      for (const t of timers) clearTimeout(t);
      timers.length = 0;
      let loud = -1;
      for (const { el, g } of cards) if (!el.classList.contains('on')) { el.classList.add('on', 'quick'); loud = Math.max(loud, g.rarity); }
      if (loud >= 0) audio.play('sm_flip', 0, 1, loud);
      allBtn.remove();
    };
    allBtn.onclick = (e: Event) => { e.stopPropagation(); revealAll(); };
    // the best card was already shown by the reveal: it stays face up; the rest turn in grid order
    const order = cards.filter(x => !flip || x.g !== best);
    if (!flip) for (const { el } of cards) el.classList.add('on', 'quick');
    else {
      cards.find(x => x.g === best)?.el.classList.add('on', 'quick');
      order.forEach(({ el, g }, k) => timers.push(window.setTimeout(() => {
        turn(el, g, true);
        if (k === order.length - 1) allBtn.remove();
      }, 450 + k * 1000)));
    }
    const box = h('div.sm-summary', {},
      h('h2', {}, `ผลการอัญเชิญ x${pulls.length}`),
      h('div.sm-grid', {}, ...cards.map(x => x.el)),
      h('div.sm-actions', {}, h('span.dim', {}, pulls.some(g => g.real) ? 'แตะการ์ดเพื่อดูอัศวิน' : ''),
        flip && order.length ? allBtn : null,
        h('button.primary.big', { onclick: () => { revealAll(); this.backToAltar(); } }, 'กลับแท่นอัญเชิญ')));
    this.root.classList.add('hidden');
    if (!this.smOv) { this.smOv = h('div.sm-ov.fk'); document.body.append(this.smOv); }
    this.smOv.className = 'sm-ov fk summary';
    // tapping anywhere outside a card or button turns the rest over at once
    this.smOv.onpointerdown = (e: Event) => { if (!(e.target as HTMLElement).closest('button, .sm-flip.on')) revealAll(); };
    this.smOv.replaceChildren(box);
  }

  // ------------------------------------------------------------------ barracks
  /** barracks filters: role, rarity (-1 = all) and sort order */
  private bk: { role: Role | 'all'; rar: number; sort: 'level' | 'rarity' | 'role' | 'power'; team?: boolean } = { role: 'all', rar: -1, sort: 'level' };
  /** barracks multi-select (undefined = normal mode) */
  private bkSel?: Set<string>;

  private retireBar(list: KnightRec[]): HTMLElement {
    const p = this.p, sel = this.bkSel!;
    for (const u of [...sel]) if (!knight(p, u)) sel.delete(u);
    const ks = [...sel].map(u => knight(p, u)!);
    const gold = ks.reduce((a, k) => a + retireReward(k).gold, 0), shards = ks.reduce((a, k) => a + retireReward(k).shards, 0);
    const pickable = list.filter(k => !k.locked && !p.formation.includes(k.uuid));
    const high = ks.filter(k => k.rarity >= 3).length, inArmy = ks.filter(k => p.formation.includes(k.uuid)).length;
    const go = () => this.confirm(
      `ปลดประจำการอัศวิน ${ks.length} คน? (ได้ ${gold} Gold, หินวิญญาณ ${shards}) อุปกรณ์ที่ใส่อยู่จะกลับเข้าคลัง`
      + (high ? ` ⚠ มีระดับ${RARITY_TH[3]}ขึ้นไป ${high} คน` : '') + (inArmy ? ` ⚠ อยู่ในทัพ ${inArmy} คน` : '') + ' — ย้อนกลับไม่ได้',
      () => this.exec('retireMany', { uuids: [...sel] }, () => retireMany(p, [...sel]), r => { if (r.ok) this.bkSel = undefined; this.act(r); }));
    return h('div.selbar', {},
      h('div.sel-info', {}, h('b', {}, `เลือกแล้ว ${ks.length} คน`), ks.length ? h('span', {}, ' • จะได้ ', res('gold', 16), ` ${gold} `, res('shards', 16), ` ${shards}`) : h('span.dim', {}, ' • แตะการ์ดเพื่อเลือก (ตัวที่ล็อกไว้เลือกไม่ได้)')),
      h('div.sel-btns', {},
        h('button', { onclick: () => { for (const k of pickable) sel.add(k.uuid); this.render(); }, title: 'ทุกตัวที่ตรงกับตัวกรอง ยกเว้นตัวที่ล็อกหรืออยู่ในทัพ' }, `เลือกทั้งหมด (${pickable.length})`),
        h('button', { disabled: !ks.length, onclick: () => { sel.clear(); this.render(); } }, 'ล้าง'),
        h('button.danger', { disabled: !ks.length || !!p.run, title: p.run ? 'ปลดประจำการระหว่างปีนหอคอยไม่ได้' : '', onclick: go }, `ปลดประจำการ ${ks.length} คน`),
        h('button', { onclick: () => { this.bkSel = undefined; this.render(); } }, 'ยกเลิก')));
  }

  viewBarracks(): HTMLElement {
    const p = this.p;
    const f = this.bk;
    const inTeam = (k: KnightRec) => p.formation.includes(k.uuid);
    const list = p.roster.filter(k => (f.role === 'all' || CLASSES[k.classId].role === f.role) && (f.rar < 0 || k.rarity === f.rar) && (!f.team || inTeam(k)));
    const byLv = (a: KnightRec, b: KnightRec) => b.level - a.level || b.rarity - a.rarity;
    list.sort(f.sort === 'power' ? (a, b) => knightPower(p, b) - knightPower(p, a) || byLv(a, b)
      : f.sort === 'rarity' ? (a, b) => b.rarity - a.rarity || b.level - a.level
      : f.sort === 'role' ? (a, b) => ROLES.indexOf(CLASSES[a.classId].role) - ROLES.indexOf(CLASSES[b.classId].role) || byLv(a, b) : byLv);
    const chip = (on: boolean, label: Child | Child[], pick: () => void, cls = '') => fchip(on, label, () => { pick(); this.render(); }, cls);
    const rars = [...new Set(p.roster.map(k => k.rarity))].sort((a, b) => a - b);
    const cap = campCap(p, Date.now()), n = p.roster.length;
    return h('div.page', {},
      banner('ค่ายอัศวิน'),
      campView(this.campHost).mount(p),
      h('div.panel.bk-head', {},
        h('div.bk-cap', {},
          h('h3', {}, `ค่ายอัศวิน ระดับ ${barracksLevel(p)} • ${n}/${cap} คน`),
          h('div.camp-line', {}, campLine(p, Date.now())),
          campBuyBox(this),
          h('div.bk-beds', { title: `${n}/${cap}` }, ...Array.from({ length: cap }, (_, i) => h('i' + (i < n ? '.on' : '')))),
          h('div.dim', {}, 'แตะที่อัศวินเพื่อฝึก ใส่อุปกรณ์ ลงแต้ม Fate รักษา หรือปลดประจำการ'),
          this.healAllBtn()),
        this.expandBox()),
      h('div.panel', {},
        h('div.filters', {},
          h('div.fgroup', {}, chip(f.role === 'all', 'ทุกบทบาท', () => { f.role = 'all'; }),
            ...ROLES.map(r => chip(f.role === r, [ico(r, 16), ROLE_INFO[r].th], () => { f.role = r; }))),
          h('div.fgroup', {}, chip(f.rar < 0, 'ทุกระดับ', () => { f.rar = -1; }),
            ...rars.map(r => chip(f.rar === r, RARITY_TH[r], () => { f.rar = r; }, `.r${r}`))),
          h('div.fgroup', {}, chip(!!f.team, `⚑ เฉพาะในทีม (${p.roster.filter(inTeam).length})`, () => { f.team = !f.team; }, '.team')),
          h('label.fsort', {}, 'เรียงตาม ',
            h('select', { onchange: (e: Event) => { f.sort = (e.target as HTMLSelectElement).value as typeof f.sort; this.render(); } },
              ...([['level', 'เลเวล'], ['power', 'พลัง'], ['rarity', 'ความหายาก'], ['role', 'บทบาท']] as const).map(([v, t]) => h('option', { value: v, selected: f.sort === v }, t))))),
        this.bkSel ? this.retireBar(list)
          : h('div.sel-open', {}, h('button', { disabled: !p.roster.length, onclick: () => { this.bkSel = new Set(); this.render(); } }, '☑ เลือกหลายตัวเพื่อปลดประจำการ')),
        list.length ? h('div.pgrid', {}, ...list.map(k => this.portraitCard(k)))
          : h('div.dim.empty-note', {}, p.roster.length ? 'ไม่มีอัศวินตรงกับตัวกรอง' : 'ยังไม่มีอัศวิน — ไปอัญเชิญที่แท่นอัญเชิญ'),
      ),
    );
  }

  /** what the living camp strip (ui/camp.ts) may ask of the hub: presentation only, it never changes the profile */
  private campHost: CampHost = {
    openKnight: uuid => { if (knight(this.p, uuid)) this.openKnight(uuid); },
    goTab: t => this.setTab(t),
    arenaOpen: () => arenaUnlocked(this.p),
    sheet: key => (this.game.textures.exists(key) ? (this.game.textures.get(key).getSourceImage() as CanvasImageSource) : undefined),
    sky: () => towerSky().current(),
    covered: () => !!this.modal,
  };

  /** large portrait card for the barracks grid */
  portraitCard(k: KnightRec): HTMLElement {
    const c = CLASSES[k.classId];
    const slot = this.p.formation.indexOf(k.uuid);
    const sel = this.bkSel, on = !!sel?.has(k.uuid);
    const tap = !sel ? () => this.openKnight(k.uuid)
      : () => { if (k.locked) return this.toast('อัศวินถูกล็อกไว้ — ปลดล็อกก่อน', true); if (on) sel.delete(k.uuid); else sel.add(k.uuid); this.render(); };
    return h(`div.pcard.pr${k.rarity}` + (slot >= 0 ? '.inteam' : '') + (on ? '.sel' : '') + (sel && k.locked ? '.nosel' : ''), { style: `--rc: var(--r${k.rarity})`, onclick: tap },
      h('div.pc-art', {},
        sel ? h('span.pc-check' + (on ? '.on' : ''), {}, on ? '✓' : '') : null,
        art(k.classId, k.rarity, 150),
        h('span.pc-lv', {}, `Lv.${k.level}`),
        slot >= 0 ? h('span.pc-team', { title: 'อยู่ในทีมปัจจุบัน' }, `⚑ ในทีม • ตำแหน่ง ${slot + 1}`) : null,
        k.locked ? h('span.pc-lock', { title: 'ล็อกอยู่' }, '🔒') : null,
        awakenBadge(k, '.pc-awk'),
        skillBadge(k, '.pc-skb'),
        k.life !== 'healthy' ? h('span.pc-life', {}, LIFE_TH[k.life]) : null),
      h('div.pc-plate', {},
        stars(k.rarity),
        h('div.nm', {}, k.name),
        h('div.sub', {}, `${c.nameTh} • Growth ${k.growth}`),
        h('div.pc-pow', { title: 'พลังของอัศวินคนนี้ (เลเวล ระดับ อุปกรณ์ แต้ม Fate) ไม่รวมโบนัสทีม' }, '⚔ พลัง ', h('b', {}, knightPower(this.p, k).toLocaleString('en-US'))),
        h('div.pc-tags', {}, rar(k.rarity), roleTag(k.classId, false)),
        h('div.bar.xp', { title: `EXP ${k.xp}/${expToNext(k.level)}` }, h('i', { style: `width:${Math.min(100, (k.xp / expToNext(k.level)) * 100)}%` })),
        fateFree(k) > 0 || upgradeCount(this.p, k) ? h('div.pc-tags', {},
          fateFree(k) > 0 ? h('span.tag.ok', {}, `Fate ${fateFree(k)} แต้ม`) : null,
          this.upBadge(k)) : null));
  }

  /** barracks building level: price, resulting slots and floor requirement shown before pressing */
  expandBox(): HTMLElement {
    const p = this.p;
    const n = barracksNext(p);
    if (p.campFull) return h('div.bk-exp.max', {}, h('div.bk-t', {}, 'ค่ายนักสะสม'), h('div.dim', {}, `ค่ายรับอัศวินได้ ${p.rosterCap} คน (สูงสุด) • ระดับค่ายฟรีที่ไปถึง: ${barracksLevel(p)}`));
    if (!n) return h('div.bk-exp.max', {}, h('div.bk-t', {}, 'ขยายเต็มที่แล้ว'), h('div.dim', {}, `ค่ายระดับสูงสุด • รับอัศวินได้ ${campSplit(p, Date.now()).free} คน (ไม่รวมช่องที่ซื้อเพิ่ม)`));
    const nx = n.next;
    const floorOk = p.stats.highestFloor >= nx.floor;
    return h('div.bk-exp' + (n.why ? '.no' : '.yes'), {},
      h('div.bk-t', {}, `ขยายค่าย → ระดับ ${nx.level}`),
      h('div.bk-row', {}, h('span.dim', {}, 'ราคา'), cost('gold', nx.gold, p.res.gold), cost('ore', nx.ore, p.res.ore)),
      h('div.bk-row', {}, h('span.dim', {}, 'รับอัศวินได้'), h('span', {}, `${campSplit(p, Date.now()).free} → `, h('b.gold', {}, nx.cap), ' คน (ช่องฟรีของค่าย)')),
      h('div.bk-row' + (floorOk ? '.green' : '.red'), {}, floorOk ? '✓ ' : '🔒 ', `ต้องผ่านหอคอยชั้น ${nx.floor}`),
      h('button.primary', { disabled: !!n.why, title: n.why ?? '', onclick: () => this.exec('expandBarracks', {}, () => expandBarracks(p)) }, 'ขยายค่าย'),
      n.why ? h('div.why', {}, n.why) : null);
  }

  private knightTab: 'gear' | 'fate' | 'history' | 'guide' | 'awaken' | 'skills' = 'gear';

  /** last shown stat values of the open knight, to flash an arrow on whatever an upgrade changed */
  private statSnap: Record<string, number> = {};
  private statSnapFor = '';

  openKnight(uuid: string) {
    this.knightTab = 'gear';
    this.openModal(() => this.knightView(uuid));
  }

  knightView(uuid: string): HTMLElement {
    const p = this.p;
    const k = knight(p, uuid);
    if (!k) { setTimeout(() => this.closeModal()); return h('div', {}, 'ไม่พบ'); }
    const c = CLASSES[k.classId];
    const b = bonusFor(p, k);
    const base = derive(k);
    const full = derive(k, b.stats);
    if (this.statSnapFor !== uuid) { this.statSnapFor = uuid; this.statSnap = {}; }
    const snap = this.statSnap, next: Record<string, number> = {};
    this.statSnap = next;
    const delta = (label: string, v: number) => {
      next[label] = v;
      const d = snap[label] === undefined ? 0 : v - snap[label];
      return d ? h('span.chg' + (d > 0 ? '.upv' : '.dnv'), {}, h('i', {}, d > 0 ? '▲' : '▼'), `${d > 0 ? '+' : ''}${d}`) : null;
    };
    const stat = (label: string, v: number, plus = 0, suffix = '', icon?: string) =>
      h('div' + (snap[label] !== undefined && snap[label] !== v ? (v > snap[label] ? '.flash-up' : '.flash-dn') : '') + (icon && icon === icon.toUpperCase() && statWeight(k.classId, icon as StatKey) > 1 ? '.main' : ''), { title: icon && STAT_INFO[icon as StatKey]?.desc },
        h('span.dim', {}, icon ? ico(icon, 16) : null, label), h('span', {}, delta(label, v), `${v}${suffix}`, plus ? h('span.plus', {}, `+${plus}`) : null));
    const hpFull = Math.floor(full.maxHp * (1 + b.hpPct));
    const gold = trainGold(k.level);
    const tabBtn = (id: typeof this.knightTab, label: string) => h('button' + (this.knightTab === id ? '.on' : ''), { onclick: () => { this.knightTab = id; this.refreshModal!(); } }, label);
    return h('div', {},
      h('div.row', {},
        gearAura(art(k.classId, k.rarity, 132), gearFxFor(p, k)),
        h('div', {},
          h('h2', {}, k.name, ' ', stars(k.rarity), ' ', awakenBadge(k), ' ', skillBadge(k)),
          h('div', {}, `${c.nameTh} `, roleTag(k.classId)),
          h('div', {}, rar(k.rarity), ` • Growth ${k.growth} • `, h('span' + (k.life === 'healthy' ? '.green' : '.red'), {}, LIFE_TH[k.life])),
          h('div', {}, `Lv.${k.level}${k.level >= LEVEL_CAP ? ' (สูงสุด)' : ''} • EXP ${k.xp}/${expToNext(k.level)}`),
          h('div.bar.xp', { style: 'width:220px;margin:3px 0' }, h('i', { style: `width:${Math.min(100, (k.xp / expToNext(k.level)) * 100)}%` })),
          h('div.row', {},
            h('button.primary', { disabled: k.level >= LEVEL_CAP, onclick: () => this.exec('train', { uuid }, () => train(p, uuid)) }, 'ฝึก (', res('expCrystals', 16), '1 + ', res('gold', 16), `${gold})${mentorBonus(p, k) ? ' +20% ครูฝึก' : ''}`),
            k.life !== 'healthy' ? h('button.heal-btn', { onclick: () => { audio.play('heal', 0, 0.6); this.exec('heal', { uuid }, () => heal(p, uuid)); } }, h('span.heal-plus', {}, '✚'), 'รักษา (', res('gold', 16), `${healCost(k)})`) : null,
            h('button', { onclick: () => this.exec('knightLock', { uuid, locked: !k.locked }, () => setLocked(p, uuid, !k.locked), () => this.act(undefined)) }, k.locked ? '🔓 ปลดล็อก' : '🔒 ล็อก'),
            h('button.danger', { onclick: () => this.confirm(`ปลดประจำการ ${k.name}? (ไม่ได้ Legacy Soul)`, () => { this.closeModal(); this.exec('retire', { uuid }, () => retire(p, uuid)); }) }, 'ปลดประจำการ'),
          ),
        ),
      ),
      h('div.stats', { style: 'margin-top:10px' },
        stat('HP', hpFull, hpFull - base.maxHp, '', 'hp'),
        stat('โจมตี', Math.floor(full.patk * (1 + b.atkPct)), Math.floor(full.patk * (1 + b.atkPct)) - base.patk, '', 'atk'),
        stat('เวท', Math.floor(full.matk * (1 + b.atkPct)), Math.floor(full.matk * (1 + b.atkPct)) - base.matk, '', 'matk'),
        stat('เกราะ', Math.floor(full.armor * (1 + b.armorPct)), Math.floor(full.armor * (1 + b.armorPct)) - base.armor, '', 'armor'),
        stat('ต้านเวท', Math.floor(full.resist * (1 + b.resistPct)), Math.floor(full.resist * (1 + b.resistPct)) - base.resist, '', 'resist'),
        stat('ความเร็ว', full.speed, full.speed - base.speed, '', 'speed'),
        stat('คริติคอล', Math.round(Math.min(0.5, full.crit + b.critAdd) * 100), Math.round((Math.min(0.5, full.crit + b.critAdd) - base.crit) * 100), '%', 'crit'),
        b.evade ? stat('หลบหลีก', Math.round(b.evade * 100), 0, '%') : stat('ระยะ', c.range === 'melee' ? 0 : 1, 0, c.range === 'melee' ? ' ประชิด' : ' ไกล'),
        ...STAT_KEYS.map(s => stat(STAT_TH[s], full.stats[s], full.stats[s] - base.stats[s], '', s)),
      ),
      h('div.sub-tabs', {}, tabBtn('guide', '📖 แนวทางการเล่น'), tabBtn('skills', '✦ สกิล'), tabBtn('gear', upgradeCount(p, k) ? `อุปกรณ์ ⬆${upgradeCount(p, k)}` : 'อุปกรณ์'), tabBtn('fate', `Fate Tree (${fateFree(k)} แต้ม)`), tabBtn('history', 'ประวัติ'), tabBtn('awaken', `✦ ตื่นพลัง ${k.awaken ?? 0}/5`)),
      this.knightTab === 'awaken' ? awakenView(this, k) : this.knightTab === 'skills' ? skillsView(this, k, () => { this.knightTab = 'skills'; this.openModal(() => this.knightView(uuid)); }) : this.knightTab === 'guide' ? this.guideView(k) : this.knightTab === 'gear' ? this.gearView(k) : this.knightTab === 'fate' ? this.fateView(k) : this.historyView(k),
    );
  }

  /** ดูตัวอย่าง: the skill played on training dummies in the real battle scene, then back to `back` */
  previewSkill(m: PartyMember, which: PreviewWhich, back: () => void, label?: string) {
    const state = previewBattle(m, which);
    // the ultimate the knight really casts (a Legendary / ★3 summoner's carries its legend: ClassDef.ultX)
    const skill = which === 'ult' ? state.units.find(u => u.id === 'p0')?.ultimate ?? previewSkillId(m.knight.classId, which) : previewSkillId(m.knight.classId, which);
    let over = false;
    const done = () => {
      if (over) return;
      over = true;
      this.game.events.off('preview-done', done);
      bar.remove();
      this.showHub();
      back();
    };
    const name = label ?? skillOf(state.units.find(u => u.id === 'p0')!, skill).nameTh ?? SKILL_TH[skill] ?? skill;
    const bar = h('div.pv-bar.fk', {}, h('span', {}, ico(m.knight.classId, 22, which === 'ult' ? 'ult' : 'sk'), h('b', {}, name), h('span.dim', {}, ` • ตัวอย่าง${which === 'ult' ? 'ท่าไม้ตาย' : 'สกิล'} (ไม่มีผลกับเกม)`)),
      h('button', { onclick: done }, 'กลับ ✕'));
    this.closeModal();
    this.root.classList.add('hidden');
    document.body.append(bar);
    this.game.events.on('preview-done', done);
    this.switchScene('battle', { state, title: 'ลานซ้อมสกิล', sub: name, banner: false, safe: true, bg: 'battle_hall', preview: { unit: 'p0', skill } } as BattleInit);
  }

  /** "What is this knight good at and what should I upgrade?" — all derived from class data. */
  guideView(k: KnightRec): HTMLElement {
    const g = classGuide(k.classId);
    const statRow = (s: StatKey, tag: string) => h('div.grow', {}, ico(s, 22), h('div', {},
      h('div', {}, h('b', {}, `${s} ${STAT_INFO[s].th}`), ' ', h('span.tag.ok', {}, tag)), h('div.dim', {}, STAT_INFO[s].desc)));
    return h('div.guide', {},
      h('div.gbox', {},
        h('h4', {}, ico(g.role, 20), `บทบาท: ${g.roleTh}`, ' ', h('span.role.role-range', {}, ico(g.range, 14), g.range === 'melee' ? 'ประชิด' : 'ยิงไกล'), ' ', h('span.dim', {}, `ยืน${g.position}`)),
        h('div', {}, g.roleDesc)),
      h('div.gbox', {},
        h('h4', {}, 'จุดเด่น (ค่าที่โตเร็วเมื่อเลเวลขึ้น)'),
        ...g.primary.map(s => statRow(s, 'ค่าหลัก โตเร็วสุด')),
        ...g.secondary.map(s => statRow(s, 'ค่ารอง'))),
      h('div.gbox', {},
        h('h4', {}, 'ควรอัพอะไร'),
        h('div.grow', {}, h('span.gi', {}, '⚒'), h('div', {}, h('b', {}, 'อุปกรณ์'), ...g.gear.map(t => h('div', {}, t)),
          h('div.dim', {}, 'ปุ่ม "ใส่ของที่ดีที่สุด" เลือกตามค่าหลักของอัศวินตัวนี้ให้แล้ว'))),
        h('div.grow', {}, h('span.gi', {}, '✧'), h('div', {}, h('b', {}, 'Fate Tree ที่แนะนำ'),
          ...g.fate.map((f, i) => h('div', {}, `${i + 1}. `, h('b', { style: `color:${f.color}` }, f.name), ` — ${f.why}`))))),
      h('div.gbox', {},
        h('h4', {}, 'สกิล'),
        ...g.skills.map(s => h('div.grow', {}, ico(k.classId, 30, s.def.ultimate ? 'ult' : 'sk'), h('div', {},
          h('div', {}, h('b', {}, SKILL_TH[s.def.id] ?? s.def.name), ' ', h('span.dim', {}, s.def.name), ' ',
            h('span.tag' + (s.def.ultimate ? '' : '.ok'), {}, s.def.ultimate ? 'ท่าไม้ตาย • ใช้เมื่อพลังเต็ม' : `คูลดาวน์ ${s.def.cooldown} รอบ`)),
          h('div', {}, `เป้าหมาย: ${s.target}`),
          ...s.lines.map(l => h('div.dim', {}, `• ${l}`)),
          s.scales.length ? h('div.scl', {}, 'แรงขึ้นตาม ', ...s.scales.map(x => h('span', {}, ico(x, 14), x))) : null)))),
      g.synergy ? h('div.gbox', {},
        h('h4', {}, `${g.synergy.icon} เข้าทีมกับตระกูลเดียวกัน: ${g.synergy.name}`),
        ...g.synergy.tiers.map(t => h('div', {}, h('b', {}, `${t.n} ตัว`), ` — ${t.text}`))) : null,
      g.pvp.length ? h('div.gbox', {},
        h('h4', {}, '⚔ เฉพาะศึก PvP'),
        ...g.pvp.map(t => h('div.dim', {}, `• ${t}`))) : null,
    );
  }

  gearView(k: KnightRec, backTo?: () => void): HTMLElement {
    const p = this.p;
    const w = CLASS_WEAPON[k.classId];
    const up = gearUpgrades(p, k);
    const nUp = Object.keys(up).length;
    return h('div', {},
      nUp ? h('div.upbar', {},
        h('span', {}, `⬆ มีอุปกรณ์ว่างในคลัง (ยังไม่มีใครใส่) ที่ดีกว่า ${nUp} ช่อง`),
        h('button.primary', { onclick: () => this.exec('autoEquip', { uuid: k.uuid }, () => autoEquip(p, k.uuid)) }, '⚡ ใส่ของที่ดีที่สุด')) : null,
      h('div.slots6', {}, ...SLOTS.map(slot => {
      const id = k.gear[slot];
      const it = id ? item(p, id) : undefined;
      const locked = slot === 'off' && !w.shield;
      if (locked) return h('div.item.eslot', { style: 'opacity:.4;cursor:default' }, h('div.ib', {}, h('div.t', {}, ico(`slot_${slot}`, 20), SLOT_TH[slot]), h('div.dim', {}, TWO_HANDED.includes(w.main) ? 'ล็อก (อาวุธสองมือ)' : 'คลาสนี้ไม่ใช้โล่')));
      const better = up[slot]?.length ?? 0;
      if (it) {
        // the gear grid is narrow on phones: no roll ranges here (the picker and the smith show them)
        const card = this.itemCard(it, () => this.pickItem(k, slot, backTo), h('div', {},
          better ? h('div.upnote', {}, `⬆ มีของดีกว่า ${better} ชิ้น — แตะเพื่อเปลี่ยน`) : null,
          h('div.row', { style: 'margin-top:4px;gap:6px;flex-wrap:wrap' },
            // refine right here, on the piece this knight wears (the smith and anvil come up in a window)
            p.run ? null : h('button.primary', { onclick: (e: Event) => { e.stopPropagation(); this.anvilModal(it.id, backTo ?? (() => this.openModal(() => this.knightView(k.uuid)))); } },
              it.plus < PLUS_CAP ? `⚒ ตีบวก +${it.plus + 1}` : `⚒ +${it.plus} สูงสุด`),
            h('button', { onclick: (e: Event) => { e.stopPropagation(); this.exec('unequip', { uuid: k.uuid, slot }, () => unequip(p, k.uuid, slot)); } }, 'ถอด'))), undefined, false);
        if (better) card.classList.add('hasup');
        return card;
      }
      return h('div.item.eslot' + (better ? '.hasup' : ''), { onclick: () => this.pickItem(k, slot, backTo) }, h('div.ib', {}, h('div.t', {}, ico(`slot_${slot}`, 20), SLOT_TH[slot]),
        better ? h('div.upnote', {}, `⬆ มี ${better} ชิ้นที่ใส่ได้ — แตะเพื่อเลือก`) : h('div.dim', {}, 'ว่าง')));
    })));
  }

  /** equipment-only view used during a climb (safe spots); `done` returns to where it was opened from */
  runGear(uuid: string, done: () => void) {
    const p = this.p;
    const again = () => this.runGear(uuid, done);
    this.openModal(() => {
      const k = knight(p, uuid);
      if (!k) return h('div', {}, 'ไม่พบ');
      const c = CLASSES[k.classId];
      return h('div', {},
        h('div.row', {}, portrait(c.sprite, 1, 64), h('div', {}, h('h2', {}, k.name), h('div.dim', {}, `${c.nameTh} • Lv.${k.level} • อุปกรณ์มีผลตั้งแต่การต่อสู้ครั้งถัดไป`))),
        this.gearView(k, again),
        h('div.row', { style: 'margin-top:10px' }, h('button.primary', { onclick: done }, '← เสร็จ')));
    }, false);
  }

  pickItem(k: KnightRec, slot: Slot, backTo?: () => void) {
    const p = this.p;
    const cur = k.gear[slot] ? item(p, k.gear[slot]!) : undefined;
    const curScore = cur ? itemScore(cur, k.classId) : -1;
    const list = p.items.filter(i => i.slot === slot && canEquip(k.classId, i) && k.gear[slot] !== i.id)
      .sort((a, b) => (equippedBy(p, a.id) ? 1 : 0) - (equippedBy(p, b.id) ? 1 : 0) || itemScore(b, k.classId) - itemScore(a, k.classId));
    const cmp = (it: Item) => itemScore(it, k.classId) > curScore ? h('div.upnote', {}, cur ? '⬆ ดีกว่าที่ใส่อยู่โดยรวม' : '⬆ ใส่ได้เลย') : h('div.dim', {}, '▼ ด้อยกว่าที่ใส่อยู่โดยรวม');
    const back = backTo ?? (() => this.openModal(() => this.knightView(k.uuid)));
    this.openModal(() => h('div', {},
      h('h2', {}, `${SLOT_TH[slot]} สำหรับ ${k.name}`),
      cur ? h('div', { style: 'margin-bottom:8px' }, h('div.dim', {}, 'ใส่อยู่ตอนนี้:'), this.itemCard(cur)) : null,
      list.length ? h('div.grid', {}, ...list.map(it => this.itemCard(it, () => this.exec('equip', { uuid: k.uuid, itemId: it.id }, () => equip(p, k.uuid, it.id), r => { this.act(r); back(); }), cmp(it), cur ?? null))) : h('div.dim', {}, 'ยังไม่มีไอเทมที่ใส่ได้ — หาได้จากหอคอยหรือพ่อค้าวิญญาณ'),
      h('div.row', { style: 'margin-top:10px' }, h('button', { onclick: back }, '← กลับ')),
    ));
  }

  fateView(k: KnightRec): HTMLElement {
    const p = this.p;
    const cost = respecCost(k.fate, k.respecs);
    const free = fateFree(k), total = fatePoints(k.level);
    const rec = classGuide(k.classId).fate.map(f => f.path);
    return h('div', {},
      h('div.fate-head', {},
        h('div.pts', {}, ...Array.from({ length: total }, (_, i) => ico('gem', 22, i < free ? 'on' : 'spent')),
          h('b', {}, `${free}`), h('span.dim', {}, ` / ${total} แต้มเหลือใช้`)),
        h('div.dim', {}, `ได้ +1 แต้มทุก 5 เลเวล • แตะช่องที่มีกรอบเขียวเพื่อเรียน`),
        h('button', { disabled: !k.fate.length, onclick: () => this.exec('respec', { uuid: k.uuid }, () => respec(p, k.uuid)) }, '↺ คืนแต้มทั้งหมด (', cost ? res('gold', 16) : null, `${cost ? cost : 'ฟรีครั้งแรก'})`)),
      h('div.fate', {}, ...PATHS.map(path => {
        const spent = pathInvested(k.fate, path.id);
        return h('div.col' + (rec.includes(path.id) ? '.rec' : ''), { style: `--pc:${path.color}` },
          h('div.phead', {}, ico(path.id, 30), h('div', {}, h('b', {}, path.name), h('div.dim', {}, `ลงแล้ว ${spent} แต้ม`)),
            rec.includes(path.id) ? h('span.recm', { title: 'เหมาะกับคลาสนี้' }, '★ แนะนำ') : null),
          ...FATE_NODES.filter(n => n.path === path.id).map(n => {
            const have = k.fate.includes(n.id);
            const can = canLearn(k.level, k.fate, n.id);
            const st = have ? 'have' : can.ok ? 'can' : 'no';
            return h(`div.node.${st}.t${n.tier}`, {
              title: can.why ?? '',
              onclick: () => { if (!have && can.ok) { audio.play('heal', 0, 0.6); this.exec('learn', { uuid: k.uuid, node: n.id }, () => learn(p, k.uuid, n.id)); } else if (!have) this.toast(can.why ?? 'ยังเรียนไม่ได้', true); },
            },
              h('div.nrow', {}, ico(n.id, 28), h('div', {}, h('div.n', {}, n.name), h('div.eff', {}, n.desc))),
              h('div.foot', {},
                h('span.tier', {}, '◆'.repeat(n.tier), h('i', {}, '◆'.repeat(3 - n.tier))),
                have ? h('span.st', {}, ico('check', 14), 'เรียนแล้ว')
                  : can.ok ? h('span.st', {}, `เรียน • ${n.cost} แต้ม`)
                  : h('span.st', {}, ico('lock', 14), n.need > spent ? `ลงสายนี้อีก ${n.need - spent}` : `ต้องมี ${n.cost} แต้ม`)));
          }));
      })),
    );
  }

  historyView(k: KnightRec): HTMLElement {
    const c = k.career;
    return h('div.list', {},
      h('div', {}, `อัญเชิญเป็นลำดับที่ ${k.summonedAt + 1} • ชั้นสูงสุด ${c.highestFloor || '-'}`),
      h('div', {}, `ร่วมรบ ${c.encounters} ครั้ง • สังหาร ${c.kills} • ล้มบอส ${c.bossKills}`),
      h('div', {}, `ดาเมจรวม ${c.dmg} • รักษารวม ${c.heal} • รับแทนเพื่อน ${c.guarded} ครั้ง`),
      h('div.dim', {}, 'หากล่วงลับ ประวัตินี้จะถูกจารึกในสุสาน และแปลงเป็น Legacy Soul ครั้งเดียว'),
    );
  }

  // ------------------------------------------------------------------ blacksmith
  private smithSel?: string;
  private sf: { slot: Slot | 'all'; q: number; eq: 'all' | 'on' | 'free'; sort: 'score' | 'quality' | 'plus' } = { slot: 'all', q: -1, eq: 'all', sort: 'score' };
  /** refine show in progress: the result is already applied; this only replays it (survives re-renders).
   *  `roll` is the outcome (from the server online); `ghost` = the item as it was, if the attempt destroyed it */
  private forgeFx?: { id: string; before: string[]; show: ForgeShow; timer: number; roll: RefineRoll; msg: string; ghost?: Item };
  /** the last refine result, kept under the anvil until another item or attempt */
  private lastRefine?: { id: string; roll: RefineRoll; msg: string };
  /** the blacksmith charm tick box */
  private refineCharm = false;
  /** smith mode: enhance (ตีบวก) or fusion (หลอมรวม) */
  private smithMode: 'enhance' | 'fuse' = 'enhance';
  /** fusion: the two ticked material ids */
  private fuseMats: string[] = [];
  /** fusion show (already applied): the materials are gone, so their icons are kept here */
  private fuseFx?: { id: string; affBefore: number; powerBefore?: ItemPower; show: ForgeShow; timer: number };
  /** multi-select salvage (enhance mode) */
  private multi = false;
  private multiSel = new Set<string>();

  /** items matching the inventory filters, sorted */
  private smithList(): Item[] {
    const p = this.p, f = this.sf;
    const list = p.items.filter(it => (f.slot === 'all' || it.slot === f.slot) && (f.q < 0 || it.quality === f.q)
      && (f.eq === 'all' || (f.eq === 'on') === !!equippedBy(p, it.id)));
    const bySlot = (a: Item, b: Item) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot);
    return list.sort(f.sort === 'quality' ? (a, b) => b.quality - a.quality || b.plus - a.plus || bySlot(a, b)
      : f.sort === 'plus' ? (a, b) => b.plus - a.plus || b.quality - a.quality || bySlot(a, b)
      : (a, b) => itemScore(b) - itemScore(a) || bySlot(a, b));
  }

  /** the show still playing for this item (undefined when over) */
  private liveShow<T extends { id: string; show: ForgeShow }>(fx: T | undefined, id: string): T | undefined {
    return fx && fx.id === id && performance.now() - fx.show.t0 < showTimes(fx.show).end ? fx : undefined;
  }
  /** narrow screens: the anvil sits above the list */
  private smithTop() {
    // short landscape screens: the banner alone fills the screen, so bring the stage itself into view
    if (window.innerHeight < 520) return this.forgeIntoView();
    if (window.matchMedia('(max-width: 860px)').matches) this.root.querySelector('.body')?.scrollTo({ top: 0, behavior: 'smooth' });
  }
  private smithToList() {
    this.root.querySelector('.smith .inv')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  viewSmith(): HTMLElement {
    const p = this.p;
    let sel = this.smithSel ? this.smithItem(this.smithSel) : undefined;
    if (!sel) this.smithSel = undefined;
    const f = this.sf;
    const fuseMode = this.smithMode === 'fuse';
    // materials that vanished (salvaged, equipped elsewhere) drop out of the selection
    const scan = fuseMode && sel && sel.quality < QUALITY_MAX ? fuseScan(p, sel.id) : { ok: [], near: [] };
    this.fuseMats = this.fuseMats.filter(id => scan.ok.some(c => c.id === id));
    for (const id of [...this.multiSel]) if (!item(p, id) || equippedBy(p, id)) this.multiSel.delete(id);
    const picking = fuseMode && sel && sel.quality < QUALITY_MAX && !this.liveShow(this.fuseFx, sel.id); // grid = materials for the chosen main piece
    let list = picking ? scan.ok : this.smithList();
    if (fuseMode && !picking) {
      // workable main pieces first (keeps the chosen order inside each group)
      const n = new Map(list.map(it => [it.id, fuseMatCount(p, it) >= 2 ? 0 : 1]));
      list = [...list].sort((a, b) => n.get(a.id)! - n.get(b.id)!);
    }
    const chip = (on: boolean, label: Child | Child[], pick: () => void, cls = '') => fchip(on, label, () => { pick(); this.render(); }, cls);
    const mode = h('div.smode', {},
      h('button' + (!fuseMode ? '.on' : ''), { onclick: () => { this.smithMode = 'enhance'; this.fuseMats = []; this.render(); } }, '⚒ ตีบวก'),
      h('button' + (fuseMode ? '.on' : ''), { onclick: () => { this.smithMode = 'fuse'; this.multi = false; this.multiSel.clear(); this.fuseMats = []; this.render(); } }, '✦ หลอมรวม'));
    const filters = h('div.filters', {},
      h('div.fgroup', {}, chip(f.slot === 'all', 'ทุกช่อง', () => { f.slot = 'all'; }),
        ...SLOTS.map(sl => chip(f.slot === sl, [ico(`slot_${sl}`, 16), SLOT_TH[sl]], () => { f.slot = sl; }))),
      h('div.fgroup', {}, chip(f.q < 0, 'ทุกคุณภาพ', () => { f.q = -1; }),
        ...QUALITY_TH.map((t, q) => chip(f.q === q, t, () => { f.q = q; }, `.q${q}`)),
      ),
      h('div.fgroup', {}, chip(f.eq === 'all', 'ทั้งหมด', () => { f.eq = 'all'; }), chip(f.eq === 'on', 'ใส่อยู่', () => { f.eq = 'on'; }), chip(f.eq === 'free', 'ยังไม่ใส่', () => { f.eq = 'free'; })),
      h('label.fsort', {}, 'เรียงตาม ',
        h('select', { onchange: (e: Event) => { f.sort = (e.target as HTMLSelectElement).value as typeof f.sort; this.render(); } },
          ...([['score', 'พลัง'], ['quality', 'คุณภาพ'], ['plus', 'ระดับตีบวก']] as const).map(([v, t]) => h('option', { value: v, selected: f.sort === v }, t)))));
    let head: HTMLElement, tools: HTMLElement | null = null;
    if (picking) {
      const m = sel!;
      head = h('h3', {}, `วัตถุดิบ ${this.fuseMats.length}/2 ชิ้น`);
      const why = fuseReason(p, m.id, this.fuseMats);
      tools = h('div.fu-pickhead', {},
        h('span.dim', {}, `สำหรับ ${m.name} • ต้องเป็น ${fuseNeedText(m)} • จะถูกทำลายเมื่อหลอม`),
        h('div.fq-btnrow', {},
          h('button', { onclick: () => { this.smithSel = undefined; this.fuseMats = []; this.render(); this.smithTop(); } }, '← เปลี่ยนชิ้นหลัก'),
          h('button', { disabled: scan.ok.length < 2, onclick: () => this.autoMats(m) }, '⚡ เลือกอัตโนมัติ'),
          h('button.primary', { disabled: !!why, onclick: () => this.confirmFuse(m) }, '✦ หลอมรวม'),
          why ? h('div.fq-why', {}, why) : null));
    } else if (fuseMode) {
      head = h('h3', {}, 'เลือกชิ้นหลักที่จะหลอมรวม');
      tools = h('div', {}, filters, h('div.dim.fu-hint', {}, 'ป้ายสีเขียว “หลอมได้” = มีวัตถุดิบพอแล้ว • ชิ้นหลักสวมอยู่ก็ได้ ขึ้นคุณภาพ 1 ขั้นโดยใช้วัตถุดิบอีก 2 ชิ้น'));
    } else {
      head = h('h3', {}, `คลังอุปกรณ์ (${p.items.length})`);
      tools = h('div', {}, filters, this.multiBar(list));
    }
    const tile = (it: Item) => {
      if (picking) {
        const on = this.fuseMats.includes(it.id);
        return this.itemTile(it, on, () => {
          if (on) this.fuseMats = this.fuseMats.filter(x => x !== it.id);
          else if (this.fuseMats.length < 2) this.fuseMats.push(it.id);
          else this.fuseMats = [this.fuseMats[1], it.id];
          this.render();
        }, on ? '.tick' : '');
      }
      if (this.multi) {
        const eq = !!equippedBy(p, it.id), on = this.multiSel.has(it.id);
        return this.itemTile(it, on, () => {
          if (eq) return this.toast('ไอเทมที่สวมอยู่เลือกย่อยสลายไม่ได้', true);
          if (on) this.multiSel.delete(it.id); else this.multiSel.add(it.id);
          this.render();
        }, eq ? '.locked' : on ? '.tick' : '');
      }
      let badge: HTMLElement | undefined;
      if (fuseMode) {
        const n = fuseMatCount(p, it);
        badge = it.quality >= QUALITY_MAX ? h('span.fz.no', {}, 'สูงสุดแล้ว')
          : n >= 2 ? h('span.fz.ok', { title: `มีวัตถุดิบที่ใช้ได้ ${n} ชิ้น` }, '✦ หลอมได้') : h('span.fz.no', { title: 'วัตถุดิบที่ใช้ได้' }, `วัตถุดิบ ${n}/2`);
      }
      return this.itemTile(it, it.id === this.smithSel, () => {
        if (this.smithSel !== it.id) this.fuseMats = [];
        this.smithSel = it.id;
        this.render();
        this.smithTop();
      }, '', badge);
    };
    const empty = picking ? `ยังไม่มีวัตถุดิบที่ใช้ได้ — ต้องเป็น ${fuseNeedText(sel!)}`
      : p.items.length ? 'ไม่มีอุปกรณ์ตรงกับตัวกรอง' : 'ยังไม่มีอุปกรณ์';
    const nearTiles = picking && scan.near.length ? [
      h('div.fq-sub', {}, `ใช้เป็นวัตถุดิบไม่ได้ (${scan.near.length}) `, h('span.dim', {}, '— ติดเงื่อนไขข้อเดียว')),
      h('div.igrid', {}, ...scan.near.map(x => this.itemTile(x.it, false, () => this.toast(`${x.it.name}: ${x.why}`, true), '.miss', undefined, x.why))),
    ] : [];
    const inv = h('div.panel.inv', {}, head, tools,
      list.length ? h('div.igrid', {}, ...list.map(tile)) : h('div.dim.empty-note', {}, empty), ...nearTiles);
    sel = this.smithSel ? this.smithItem(this.smithSel) : undefined;
    return h('div.page', {},
      banner('ช่างตีเหล็ก'),
      mode,
      h('div.smith' + (sel ? '.has' : ''), {}, fuseMode ? this.fusePanel(sel, scan) : this.anvilPanel(sel), inv));
  }

  /** the item on the anvil: the stash copy, or the destroyed one while its show plays */
  private smithItem(id: string): Item | undefined {
    return item(this.p, id) ?? this.liveShow(this.forgeFx, id)?.ghost;
  }

  /** one tap: the two cheapest usable materials, and say which */
  private autoMats(m: Item) {
    const ids = autoFuseMats(this.p, m.id);
    if (ids.length < 2) return this.toast(fuseReason(this.p, m.id, []) ?? 'วัตถุดิบไม่พอ', true);
    this.fuseMats = ids;
    const names = ids.map(id => item(this.p, id)!).map(x => `${x.name}${x.plus ? ` +${x.plus}` : ''}`);
    this.toast(`เลือกอัตโนมัติ: ${names.join(' และ ')} (ชิ้นที่มีค่าน้อยที่สุด)`);
    this.render();
    this.smithTop();
  }

  /** multi-select salvage toolbar (enhance mode) */
  private multiBar(list: Item[]): HTMLElement {
    const p = this.p;
    if (!this.multi) return h('div.mbar', {}, h('button', { onclick: () => { this.multi = true; this.multiSel.clear(); this.render(); } }, '☑ เลือกหลายชิ้น'));
    const its = [...this.multiSel].map(id => item(p, id)).filter((x): x is Item => !!x);
    const gold = its.reduce((s, it) => s + salvageValue(it).gold, 0);
    const ore = its.reduce((s, it) => s + salvageValue(it).ore, 0);
    const rare = its.reduce((s, it) => s + salvageValue(it).oreRare, 0);
    return h('div.mbar.on', {},
      h('span.dim', {}, `เลือกแล้ว ${its.length} ชิ้น`),
      h('button', { onclick: () => { for (const it of list) if (!equippedBy(p, it.id)) this.multiSel.add(it.id); this.render(); } }, 'เลือกทั้งหมด'),
      h('button', { onclick: () => { this.multiSel.clear(); this.render(); } }, 'ล้าง'),
      h('button', { onclick: () => { this.multi = false; this.multiSel.clear(); this.render(); } }, 'ยกเลิก'),
      h('button.danger', { disabled: !its.length, onclick: () => this.confirmSalvageMany(its) },
        `ย่อยสลาย ${its.length} ชิ้น `, h('span.mgain', {}, '+', res('gold', 16), gold, ' +', res('ore', 16), ore, rare ? ' +' : '', rare ? res('oreRare', 16) : null, rare || '')));
  }

  private confirmSalvageMany(its: Item[]) {
    const byQ = QUALITY_TH.map((t, q) => ({ t, q, n: its.filter(i => i.quality === q).length })).filter(x => x.n);
    const precious = its.filter(i => i.quality >= 2 || i.plus > 0);
    const gold = its.reduce((s, it) => s + salvageValue(it).gold, 0);
    const ore = its.reduce((s, it) => s + salvageValue(it).ore, 0);
    const rare = its.reduce((s, it) => s + salvageValue(it).oreRare, 0);
    const star = its.some(it => salvageStarChance(it) > 0);
    this.openModal(() => h('div', {},
      h('h2', {}, `ย่อยสลาย ${its.length} ชิ้น?`),
      h('div.mq', {}, ...byQ.map(x => h(`span.qtag.q${x.q}`, {}, `${x.t} ${x.n}`))),
      precious.length ? h('div.red', { style: 'margin:6px 0' }, `⚠ มีของระดับหายากขึ้นไปหรือของที่ตีบวกแล้ว ${precious.length} ชิ้น: `,
        precious.slice(0, 6).map(i => `${i.name}${i.plus ? ` +${i.plus}` : ''}`).join(', '), precious.length > 6 ? ' …' : '') : null,
      h('div', { style: 'margin:6px 0' }, 'จะได้รับ ', amt('gold', gold), ' ', amt('ore', ore), rare ? amt('oreRare', rare) : null,
        star ? h('span.dim', {}, ' • ของระดับตำนานขึ้นไปมีโอกาสได้แร่ดาวตก') : null, h('span.dim', {}, ' • ย้อนกลับไม่ได้')),
      h('div.row', {},
        h('button.danger', { onclick: () => { this.closeModal(); const ids = its.map(i => i.id); this.exec('salvageMany', { ids }, () => salvageMany(this.p, ids), r => { if (r.ok) { this.multiSel.clear(); this.multi = false; if (this.smithSel && !item(this.p, this.smithSel)) this.smithSel = undefined; } this.act(r); }); } }, 'ยืนยันย่อยสลาย'),
        h('button', { onclick: () => this.closeModal() }, 'ยกเลิก'))));
  }

  /** inventory tile: icon, quality border, +N, who wears it (or why it cannot be used) */
  itemTile(it: Item, on: boolean, onclick: () => void, cls = '', badge?: HTMLElement, note?: string): HTMLElement {
    const who = equippedBy(this.p, it.id);
    // a forge show still playing: the tile keeps the old +N / quality until it ends
    const ffx = this.liveShow(this.forgeFx, it.id);
    if (ffx) it = { ...it, plus: ffx.roll.from };
    else if (this.liveShow(this.fuseFx, it.id)) it = { ...it, quality: (it.quality - 1) as Item['quality'] };
    return h(`div.itile.q${it.quality}` + (on ? '.sel' : '') + cls, {
      title: itemPlain(it),
      onclick,
    },
      badge ?? null,
      h('div.ti', {}, h('img', { src: itemImg(it), alt: '', loading: 'lazy' }), it.plus ? h('span.plus' + plusCls(it.plus), {}, `+${it.plus}`) : null, h('span.tier', {}, tierRoman(it.tier)),
        it.power ? h('span.pw', { title: powerText(it.power).name }, '✦') : null, it.set ? h('span.stm', { title: `ชุด${SETS[it.set].name}` }, '◈') : null, cls === '.tick' ? h('span.ck', {}, '✓') : null),
      h('div.nm' + plusCls(it.plus), {}, it.name),
      note ? h('div.who', {}, note) : who ? h('div.who', {}, `ใส่โดย ${who.name.split(' ')[0]}`) : h('div.who.free', {}, `${SLOT_TH[it.slot]} • ${QUALITY_TH[it.quality]}`));
  }

  /** the anvil in a window, for one piece (opened from a knight's gear): the same panel and strike show as the smith tab */
  anvilModal(id: string, back: () => void) {
    const again = () => this.anvilModal(id, back);
    this.openModal(() => {
      const sel = this.smithItem(id);
      return h('div.anvil-win', {},
        sel ? this.anvilPanel(sel, again) : h('div.dim', { style: 'text-align:center;margin:16px 0' }, 'ชิ้นนี้ไม่อยู่แล้ว'),
        h('div.row', { style: 'justify-content:center;margin-top:8px' }, h('button', { onclick: back }, '← กลับไปหน้าอัศวิน')));
    });
  }

  /** the selected item on the anvil: stats, refine odds / failure / cost / charm, refine / salvage (+ the strike show).
   *  `inWin` = the panel sits in a window (anvilModal): it reopens that window after a confirm step */
  anvilPanel(sel?: Item, inWin?: () => void): HTMLElement {
    const p = this.p;
    if (!sel) return h('div.panel.anvil.idle', {},
      h('h3', {}, 'ทั่งตีเหล็ก'),
      forgeStage({ qc: QCSS[0], caption: 'เลือกอุปกรณ์จากคลัง แล้วช่างจะวางลงบนทั่งให้' }),
      h('div.fq-facts', {}, h('div', {}, h('b', {}, 'ตีบวก'), ` ของธรรมดาตีถึง +${safeCap()} สำเร็จ 100% • ของระดับสูงขึ้นปลอดภัยน้อยลงและติดยากขึ้น • สูงสุด +${PLUS_CAP}`), this.refineOdds()));
    const fx = this.liveShow(this.forgeFx, sel.id);
    const gone = !item(p, sel.id); // destroyed by this attempt (its show is still playing)
    const T = fx ? showTimes(fx.show) : undefined;
    const t = fx ? `--t:${Math.round(T!.reveal - (performance.now() - fx.show.t0) - 900)}ms` : '';
    const who = gone ? undefined : equippedBy(p, sel.id);
    const desc = describeItem(sel);
    const lines = [...desc.base, ...desc.affixes];
    const num = (l?: string) => Number(/(-?\d+(?:\.\d+)?)%?$/.exec(l ?? '')?.[1] ?? NaN);
    const r1 = (n: number) => Math.round(n * 10) / 10;
    // during the show the values stay at their old numbers, then count to the new ones on the reveal
    const stats = h('div.fg-stats', {}, ...lines.map((l, i) => {
      const isBase = i < desc.base.length;
      const d = fx ? r1(l.value - num(fx.before[i])) : 0;
      const v = h('span', {}, `+${l.value}${l.pct ? '%' : ''}`);
      if (fx && d) countUp(v, num(fx.before[i]) * 10, l.value * 10, fx.show.t0 + T!.reveal, 650, n => `${n < 0 ? '' : '+'}${n / 10}${l.pct ? '%' : ''}`);
      const tail = l.enh ? h('span.id-enh', {}, `(+${l.enh})`) : !isBase && l.range ? h('span.id-rng', {}, `(${l.range[0]}–${l.range[1]})`) : null;
      return h('div' + (isBase ? '.fs-base' : '.fs-aff') + (d > 0 ? '.upd' : ''), { style: t }, h('span', {}, l.label, tail, l.max ? h('span.id-max', {}, '★') : null),
        h('b', {}, d > 0 ? h('span.chg.upv.fx-up', { style: t }, h('i', {}, '▲'), `+${d}`) : d < 0 ? h('span.chg.dnv.fx-up', { style: t }, h('i', {}, '▼'), `${d}`) : null, v));
    }));
    const salvWhy = who ? `${who.name.split(' ')[0]} สวมอยู่ — ถอดออกก่อนจึงย่อยสลายได้` : '';
    const roll = fx?.roll;
    // the name: during the show the old +N stays until the reveal
    const nameLine = fx && roll && roll.after !== roll.from
      ? h(`div.fg-name.fswap.q${sel.quality}`, { style: t }, `${sel.name} `, roll.from ? h('span.fg-was', {}, `+${roll.from}`) : null,
        h('span.fg-now' + plusCls(roll.after ?? 0) + (roll.success ? '' : '.down'), {}, roll.after === undefined ? '✖' : roll.after ? `+${roll.after}` : ''))
      : h(`div.fg-name.q${sel.quality}` + plusCls(sel.plus), {}, `${sel.name}${sel.plus ? ` +${sel.plus}` : ''}`);
    // the result line: appears with the reveal, stays until another item or attempt
    const last = fx ? { roll: fx.roll, msg: fx.msg } : this.lastRefine?.id === sel.id ? this.lastRefine : undefined;
    const result = last ? h('div.rf-result' + (last.roll.success ? '.ok' : '.bad') + (fx ? '.fq-later' : ''), { style: t },
      h('b', {}, last.roll.success ? `+${last.roll.to} สำเร็จ!` : last.msg),
      h('span.dim', {}, `โอกาส ${Math.round(last.roll.chance * 100)}% • ใช้ ${last.roll.gold.toLocaleString('en-US')} Gold + ${RES_NAME[last.roll.ore]} ${last.roll.oreN}${last.roll.charm ? ' + ยันต์ 1' : ''}`)) : null;
    const later = fx ? '.fq-later' : '';
    return h('div.panel.anvil', {},
      h('h3', {}, 'ทั่งตีเหล็ก'),
      forgeStage({ item: sel, qc: QCSS[sel.quality], show: fx?.show, onSkip: () => this.skipForge() }),
      nameLine,
      h('div.dim', { style: 'text-align:center' }, h(`span.qn.q${sel.quality}`, {}, QUALITY_TH[sel.quality]), ` • ${itemTypeTh(sel)} • Tier ${tierRoman(sel.tier)}`, who ? ` • ใส่โดย ${who.name}` : ''),
      result,
      gone ? null : stats,
      gone ? null : powerLine(sel.power, sel.quality, true, accMul(sel)),
      gone ? null : whoCanUseEl(this, sel, (sp, size) => portrait(sp, 1, size), () => this.render()),
      gone ? null : this.refineBox(sel, later, t),
      gone ? null : h('div.fg-btns' + later, { style: t },
        sel.plus < PLUS_CAP ? h('button.primary.big', { disabled: !!enhanceReason(p, sel, this.refineCharm) || !!fx, onclick: () => this.doEnhance(sel, inWin) }, `⚒ ตีบวก +${sel.plus + 1}`) : null,
        h('button.danger', { disabled: !!who || !!fx, title: salvWhy, onclick: () => this.confirm(`ย่อยสลาย ${sel.name}?`, () => this.exec('salvage', { itemId: sel.id }, () => salvage(p, sel.id), r => { if (r.ok) this.smithSel = undefined; this.act(r); })) }, 'ย่อยสลาย')),
      salvWhy ? h('div.dim', { style: 'text-align:center;font-size:12px;margin-top:4px' }, `ย่อยสลายไม่ได้: ${salvWhy}`) : null,
      h('div.fq-facts' + later, { style: t },
        h('div', {}, `พลังค่าพื้นฐาน ×${plusMulOf(sel.plus).toFixed(2)}${sel.plus < PLUS_CAP ? ` ➜ ×${plusMulOf(sel.plus + 1).toFixed(2)}` : ''} (อย่างน้อย +1 ต่อระดับ)`),
        isAccessory(sel) ? h('div', {}, `เครื่องประดับ: ค่าเสริมและพร ×${accMul(sel).toFixed(2)}${sel.plus < PLUS_CAP ? ` ➜ ×${accMul({ slot: sel.slot, plus: sel.plus + 1 }).toFixed(2)}` : ''}`) : null,
        this.refineOdds(sel.plus, sel.quality)),
    );
  }

  /** the next attempt: +N -> +N+1, success %, what a failure does, ore / gold with what is owned, the charm */
  private refineBox(sel: Item, later: string, t: string): HTMLElement {
    const p = this.p;
    const c = refineCost(sel);
    if (!c) return h('div.fg-cost.gold' + later, { style: t }, `ตีบวกสูงสุดแล้ว (+${PLUS_CAP})`);
    const useful = charmUseful(sel.plus, sel.quality);
    if (!useful) this.refineCharm = false;
    const charm = useful && this.refineCharm;
    const short = refineShort(p, sel, charm);
    const pct = Math.round(c.chance * 100);
    const tone = chanceTone(c.chance);
    const charms = p.res.smithCharm ?? 0;
    return h('div.rf-box' + later, { style: t },
      h('div.rf-head', {},
        h('span.rf-step', {}, h('b' + plusCls(sel.plus), {}, `+${sel.plus}`), ' ➜ ', h('b' + plusCls(sel.plus + 1), {}, `+${sel.plus + 1}`)),
        h(`span.rf-pct.${tone}`, {}, `โอกาสสำเร็จ ${pct}%`)),
      h(`div.rf-fail.${tone}`, {}, failText(sel.plus, charm, sel.quality)),
      h('div.fg-cost', {}, costHave('gold', c.gold, p.res.gold), costHave(c.ore as ResKey, c.oreN, p.res[c.ore as RefineOre] ?? 0), charm ? costHave('smithCharm', 1, charms) : null),
      useful ? h('label.rf-charm' + (charms ? '' : '.none'), {},
        h('input', { type: 'checkbox', checked: charm, disabled: !charms, onchange: (e: Event) => { this.refineCharm = (e.target as HTMLInputElement).checked; this.render(); } }),
        res('smithCharm', 22),
        h('span', {}, `ใช้ยันต์ช่างตีเหล็ก (มี ${charms})`, h('i', {}, charms ? 'ตีไม่ติดแล้วไม่ลดขั้น • ไม่เพิ่มโอกาส • ใช้แล้วหมดไป' : 'ยังไม่มียันต์ — ได้จากภารกิจระดับ A ขึ้นไป และบอสใหญ่ครั้งแรก'))) : null,
      short.length ? h('div.fq-box.bad', {}, ...short.map(x => h('div', {}, x)),
        h('span.dim', {}, c.ore === 'ore' ? 'Gold และแร่ได้จากการปีนหอคอย หรือย่อยสลายอุปกรณ์ที่ไม่ใช้' : c.ore === 'oreRare'
          ? 'แร่โอริเดียน: ศัตรูชั้นยอด/บอสตั้งแต่ชั้น 11, บอสใหญ่, ย่อยของมหากาพย์ขึ้นไป, ภารกิจระดับ B ขึ้นไป'
          : 'แร่ดาวตก: บอสใหญ่ (ครั้งแรกได้แน่นอน), ภารกิจระดับ S/SS, ย่อยของตำนาน/ทิพย์ (มีโอกาส)')) : null);
  }

  /** the odds ladder, the current step highlighted */
  private refineOdds(plus = -1, quality = 0): HTMLElement {
    const safe = safeCap(quality);
    return h('div.rf-odds', {},
      h('span.rf-key', {}, `${QUALITY_TH[quality]}:`),
      h('span.c100' + (plus >= 0 && plus < safe ? '.on' : ''), {}, safe > 1 ? `+1–+${safe} 100%` : `+${safe} 100%`),
      ...REFINE.steps.slice(safe).map(st => refineStep(st.to - 1, quality)!).map(s => h(`span.${chanceTone(s.chance)}` + (plus === s.to - 1 ? '.on' : ''), {},
        `+${s.to} ${Math.round(s.chance * 100)}%${s.fail === 'downgrade' ? '↓' : s.fail === 'destroy' ? '✖' : ''}`)),
      REFINE.steps.some(s => s.fail === 'downgrade') ? h('span.rf-key', {}, '↓ ตีไม่ติดแล้วลด 1 ขั้น') : null,
      REFINE.steps.some(s => s.fail === 'destroy') ? h('span.rf-key', {}, '✖ ตีไม่ติดแล้วไอเทมแตก') : null);
  }

  /** one refine attempt (a confirm step first when it can fail), then replay the strikes on the result */
  doEnhance(sel: Item, inWin?: () => void) {
    if (this.forgeFx && this.liveShow(this.forgeFx, this.forgeFx.id)) return; // still hammering: ignore double taps
    const c = refineCost(sel);
    if (!c) return;
    const charm = this.refineCharm && charmUseful(sel.plus, sel.quality);
    const go = () => {
      const before = itemLines(sel);
      const ghost: Item = JSON.parse(JSON.stringify(sel));
      this.exec('enhance', charm ? { itemId: sel.id, charm: true } : { itemId: sel.id }, () => enhance(this.p, sel.id, charm), (r: RefineResult) => {
        const roll = r.ok ? r.refine : undefined;
        if (!roll) return this.act(r);
        clearTimeout(this.forgeFx?.timer);
        const show: ForgeShow = { kind: 'enhance', t0: performance.now(), strikes: strikesForRefine(roll.to), label: roll.success ? `+${roll.to}` : 'ตีไม่ติด', qc: QCSS[sel.quality], fail: !roll.success };
        const T = showTimes(show);
        const msg = r.msg ?? '';
        this.forgeFx = { id: sel.id, before, show, timer: window.setTimeout(() => this.skipForge(), T.end), roll, msg, ghost: roll.after === undefined ? ghost : undefined };
        this.lastRefine = { id: sel.id, roll, msg };
        this.forgeSfx(T, !roll.success);
        // the toast would tell the result before the reveal: it waits for it
        this.act({ ...r, msg: '' });
        if (msg) window.setTimeout(() => this.toast(msg, !roll.success), T.reveal + 250);
        this.forgeIntoView();
      });
    };
    if (c.chance >= 1) return go();
    // under 100%: say plainly what is at stake before the hammer falls
    const tone = chanceTone(c.chance);
    this.openModal(() => h('div.rf-confirm', {},
      h('h2', {}, `ตีบวก ${sel.name} +${sel.plus} ➜ +${sel.plus + 1}?`),
      h(`div.rf-pct.big.${tone}`, {}, `โอกาสสำเร็จ ${Math.round(c.chance * 100)}%`),
      h(`div.rf-fail.${tone}`, {}, failText(sel.plus, charm, sel.quality)),
      h('div.fg-cost', {}, costHave('gold', c.gold, this.p.res.gold), costHave(c.ore as ResKey, c.oreN, this.p.res[c.ore as RefineOre] ?? 0), charm ? costHave('smithCharm', 1, this.p.res.smithCharm ?? 0) : null),
      h('div.dim', { style: 'text-align:center;margin-bottom:8px' }, 'แร่และ Gold ถูกใช้ทุกครั้ง ไม่ว่าจะสำเร็จหรือไม่'),
      h('div.row', { style: 'justify-content:center' },
        h('button.primary', { onclick: () => { if (inWin) inWin(); else this.closeModal(); go(); } }, '⚒ ตีเลย'),
        h('button', { onclick: () => (inWin ? inWin() : this.closeModal()) }, 'ยกเลิก'))));
  }

  /** a show starts: bring the whole stage into view (short landscape screens scroll it; nothing moves when it is already visible) */
  private forgeIntoView() {
    const win = this.modal?.querySelector<HTMLElement>('.anvil-win .fstage');
    if (win) return win.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const st = this.root.querySelector<HTMLElement>('.smith .fstage');
    const body = this.root.querySelector<HTMLElement>('.body');
    if (!st || !body) return;
    const s = st.getBoundingClientRect(), b = body.getBoundingClientRect();
    const top = Math.max(b.top, 0), bottom = Math.min(b.bottom, window.innerHeight);
    if (s.top >= top && s.bottom <= bottom) return;
    // centre it when it fits; otherwise put its lower part (the anvil and the item) in view
    const fit = s.height <= bottom - top;
    const dy = fit ? s.top - top - (bottom - top - s.height) / 2 : s.bottom - bottom + 4;
    body.scrollBy({ top: dy, behavior: 'smooth' });
  }
  /** the existing forge sounds on the show's beats: a heavy blow per strike, the holy chime on the reveal (a miss on a failure) */
  private forgeSfx(T: ShowTimes, failed = false) {
    for (const t of T.impacts) audio.play('heavy', t / 1000, 0.8);
    audio.play(failed ? 'miss' : 'holy', T.reveal / 1000);
  }

  skipForge() {
    if (!this.forgeFx) return;
    clearTimeout(this.forgeFx.timer);
    if (this.forgeFx.ghost && this.smithSel === this.forgeFx.id) this.smithSel = undefined; // destroyed: the anvil is empty now
    this.forgeFx = undefined;
    if (this.tab === 'smith' && !this.p.run) this.render();
    else if (this.modal) this.refreshModal?.();
  }

  /** fusion: main piece + 2 materials -> the rule, progress, reasons, preview, cost and the show */
  fusePanel(sel: Item | undefined, scan: FuseScan): HTMLElement {
    const p = this.p;
    if (!sel) {
      const ready = p.items.filter(it => fuseMatCount(p, it) >= 2).length;
      return h('div.panel.anvil.fuse.idle', {},
        h('h3', {}, 'หลอมรวม'),
        forgeStage({ qc: QCSS[0], caption: 'เลือกชิ้นหลักจากคลัง แล้วช่างจะวางลงบนทั่ง' }),
        h('div.fq-box.info', {}, h('b', {}, 'ชิ้นหลัก + วัตถุดิบ 2 ชิ้น ➜ ชิ้นหลักขึ้นคุณภาพ 1 ขั้น'),
          h('span.dim', {}, 'วัตถุดิบต้องเป็น คุณภาพเดียวกัน • ช่องเดียวกัน • Tier เดียวกัน กับชิ้นหลัก และไม่มีใครสวมอยู่ (ชิ้นหลักสวมอยู่ได้)')),
        ready ? h('div.fq-box.ok', {}, `ตอนนี้มีชิ้นหลักที่หลอมได้ ${ready} ชิ้น — ดูป้าย “✦ หลอมได้” ในคลัง`)
          : h('div.fq-box.bad', {}, 'ตอนนี้ยังไม่มีชิ้นไหนหลอมได้', h('span.dim', {}, 'ต้องมีของคุณภาพ ช่อง และ Tier เดียวกัน 3 ชิ้น โดย 2 ชิ้นที่เป็นวัตถุดิบต้องไม่มีใครสวม')),
        h('div.fu-rules', {}, ...[0, 1, 2, 3, 4].map(q => h('div', {}, h(`span.qn.q${q}`, {}, QUALITY_TH[q]), ' ×3 ➜ ', h(`span.qn.q${q + 1}`, {}, QUALITY_TH[q + 1]),
          q === 3 ? ' + พลังพิเศษ' : q === 4 ? ' • พลังขั้น 2 (ใช้แก่นจ้าวหนาม)' : ''))));
    }
    const fx = this.liveShow(this.fuseFx, sel.id);
    const T = fx ? showTimes(fx.show) : undefined;
    const t = fx ? `--t:${Math.round(T!.reveal - (performance.now() - fx.show.t0) - 1250)}ms` : '';
    const who = equippedBy(p, sel.id);
    const mats = this.fuseMats.map(id => item(p, id)).filter((x): x is Item => !!x);
    const nq = Math.min(QUALITY_MAX, sel.quality + 1);
    const stage = forgeStage({ item: sel, qc: QCSS[sel.quality], show: fx?.show, onSkip: () => this.skipFuse(),
      hover: mats.map(m => ({ img: itemImg(m), qc: QCSS[m.quality] })) });
    // stat lines; after a fusion the new affixes (and power) light up
    const desc = describeItem(sel);
    const nBase = desc.base.length;
    const stats = h('div.fg-stats', {}, ...[...desc.base, ...desc.affixes].map((l, i) => {
      const fresh = fx && i >= nBase + fx.affBefore;
      const tail = l.enh ? h('span.id-enh', {}, `(+${l.enh})`) : i >= nBase && l.range ? h('span.id-rng', {}, `(${l.range[0]}–${l.range[1]})`) : null;
      return h('div' + (i < nBase ? '.fs-base' : '.fs-aff') + (fresh ? '.upd.fu-new' : ''), { style: t }, h('span', {}, fresh ? '✦ ' : '', l.label, tail, l.max ? h('span.id-max', {}, '★') : null),
        h('b', {}, `+${l.value}${l.pct ? '%' : ''}`));
    }));
    const powerNew = fx && sel.power && (!fx.powerBefore || fx.powerBefore.lvl !== sel.power.lvl);
    const pl = powerLine(sel.power, sel.quality, true, accMul(sel));
    if (pl && powerNew) { pl.classList.add('fu-new'); pl.setAttribute('style', t); }
    // during the show the name colour and quality stay the old ones until the reveal
    const full = `${sel.name}${sel.plus ? ` +${sel.plus}` : ''}`, oq = sel.quality - 1;
    const head = [
      h('h3', {}, 'หลอมรวม'),
      stage,
      fx ? h('div.fg-name.fswap.fq', { style: t }, h(`span.fg-was.qn.q${oq}`, {}, full), h(`span.fg-now.qn.q${sel.quality}`, {}, full))
        : h(`div.fg-name.q${sel.quality}`, {}, full),
      h('div.dim' + (fx ? '.fswap.fq' : ''), { style: `text-align:center;${t}` }, `${itemTypeTh(sel)} • Tier ${tierRoman(sel.tier)} •\u00a0`,
        fx ? h('span.fg-was', {}, QUALITY_TH[oq]) : null, fx ? h('span.fg-now', {}, QUALITY_TH[sel.quality]) : QUALITY_TH[sel.quality], who ? ` • ใส่โดย ${who.name}` : ''),
    ];
    if (fx) return h('div.panel.anvil.fuse', {}, ...head, stats, pl, h('div.fu-done', { style: t }, `หลอมรวมสำเร็จ — กลายเป็น${QUALITY_TH[sel.quality]}`));
    if (sel.quality >= QUALITY_MAX) return h('div.panel.anvil.fuse', {}, ...head, stats, pl,
      h('div.fq-box.info', {}, `${QUALITY_TH[QUALITY_MAX]}คือคุณภาพสูงสุดแล้ว หลอมต่อไม่ได้ — ตีบวกได้ที่โหมด ⚒ ตีบวก`),
      h('div.fg-btns', {}, h('button', { onclick: () => { this.smithSel = undefined; this.render(); } }, '← เลือกชิ้นอื่น')));
    // the recipe: [main] + [mat] + [mat] -> quality, with filled / empty slots
    const slot = (m: Item | undefined, i: number) => m
      ? h(`div.fq-slot.mat`, { style: `--qc:${QCSS[m.quality]}`, title: m.name }, h('img', { src: itemImg(m), alt: '' }),
        h('button.x', { title: 'เอาออก', onclick: () => { this.fuseMats = this.fuseMats.filter(x => x !== m.id); this.render(); } }, '×'))
      : h('div.fq-slot.mat.open', { onclick: () => this.smithToList(), title: 'เลือกจากคลังด้านล่าง' }, `ว่าง ${i + 1}`);
    const eq = h('div.fq-eq', {},
      h('div.fq-slot.main', { style: `--qc:${QCSS[sel.quality]}` }, h('img', { src: itemImg(sel), alt: '' })),
      h('span.fq-op', {}, '+'), slot(mats[0], 0), h('span.fq-op', {}, '+'), slot(mats[1], 1), h('span.fq-op', {}, '➜'),
      h(`span.fq-res.qn.q${nq}`, {}, QUALITY_TH[nq]));
    const have = scan.ok.length;
    const need = h('div.fq-need', {}, h('span', {}, QUALITY_TH[sel.quality]), h('span', {}, SLOT_TH[sel.slot]), h('span', {}, tierTh(sel.tier)), h('span', {}, 'ไม่มีใครสวม'));
    let status: HTMLElement;
    if (have < 2) status = h('div.fq-box.bad', {}, h('b', {}, `มีวัตถุดิบที่ใช้ได้ ${have} ชิ้น ต้องการ 2`), ` — ต้องเป็น ${fuseNeedText(sel)}`,
      h('span.dim', {}, scan.near.length ? `ในคลังมี ${scan.near.length} ชิ้นที่เกือบใช้ได้ ดูเหตุผลทีละชิ้นที่ “ใช้เป็นวัตถุดิบไม่ได้” ด้านล่าง` : 'หาเพิ่มจากหอคอย หรือถอดชิ้นที่สวมอยู่ออกก่อน'));
    else if (mats.length < 2) status = h('div.fq-box.info', {}, `มีวัตถุดิบที่ใช้ได้ ${have} ชิ้น — แตะเลือกในคลังอีก ${2 - mats.length} ชิ้น หรือกด “เลือกอัตโนมัติ”`);
    else {
      const plusLost = mats.filter(m => m.plus > 0);
      status = h('div.fq-box.ok', {}, 'พร้อมหลอม — ', h('b', {}, mats.map(m => `${m.name}${m.plus ? ` +${m.plus}` : ''}`).join(' และ ')), ' จะถูกทำลาย',
        plusLost.length ? h('span.dim', { style: 'color:#ffcf8a' }, `⚠ ระดับตีบวกของวัตถุดิบ (${plusLost.map(m => `+${m.plus}`).join(', ')}) จะหายไปด้วย`) : null);
    }
    const c = fusionCost(sel)!;
    const addAff = AFFIX_COUNT[nq] - AFFIX_COUNT[sel.quality];
    const gain: HTMLElement[] = [];
    if (addAff > 0) gain.push(h('div', {}, `+${addAff} ออปชันสุ่ม`));
    if (nq === 4) {
      const ids = SLOT_POWERS[sel.slot];
      gain.push(h('div.fu-pd', {}, h('b.id-pn', { style: 'color:var(--id-pow)' }, `✦ พลังพิเศษ${ids.length > 1 ? ` (สุ่ม 1 ใน ${ids.length})` : ''}`)),
        ...ids.map(id => powerEl({ id, lvl: 1 })!));
    }
    if (nq === 5 && sel.power) gain.push(powerEl({ ...sel.power, lvl: 2 }, false, accMul(sel))!);
    const why = fuseReason(p, sel.id, this.fuseMats);
    const short = shortLines(p.res, c);
    return h('div.panel.anvil.fuse', {}, ...head,
      eq,
      h('div.fq-count', {}, 'วัตถุดิบ ', h('b', {}, `${mats.length}/2`), h('span.dim', {}, ` • ใช้ได้ในคลัง ${have} ชิ้น`)),
      need,
      status,
      h('div.fu-gain', {}, ...gain),
      h('div.fg-cost', {}, h('span.dim', {}, 'ค่าหลอม'), cost('gold', c.gold, p.res.gold), cost('ore', c.ore, p.res.ore), c.bossCore ? cost('bossCore', c.bossCore, p.res.bossCore ?? 0) : null),
      short.length ? h('div.fq-box.bad', {}, ...short.map(s => h('div', {}, s))) : null,
      h('div.fg-btns', {},
        h('button', { disabled: have < 2, onclick: () => this.autoMats(sel) }, '⚡ เลือกอัตโนมัติ'),
        h('button.primary.big', { disabled: !!why, onclick: () => this.confirmFuse(sel) }, '✦ หลอมรวม')),
      why ? h('div.fq-why', { style: 'text-align:center' }, `หลอมไม่ได้: ${why}`) : null,
      stats, pl,
      h('div.fq-facts', {},
        h('div', {}, h('b', {}, 'สำเร็จแน่นอน 100%'), ' • วัตถุดิบ 2 ชิ้นถูกทำลาย'),
        h('div', {}, `ชิ้นหลักคงชื่อ ค่าพื้นฐาน ระดับตีบวก${sel.plus ? ` (+${sel.plus})` : ''} และออปชันเดิมไว้`)));
  }

  confirmFuse(sel: Item) {
    const p = this.p;
    const mats = this.fuseMats.map(id => item(p, id)).filter((x): x is Item => !!x);
    const why = fusionBlock(p, sel.id, this.fuseMats);
    if (why) return this.toast(why, true);
    const nq = sel.quality + 1;
    this.confirm(`หลอม ${sel.name} เป็น${QUALITY_TH[nq]}? ${mats.map(m => `${m.name}${m.plus ? ` +${m.plus}` : ''}`).join(' และ ')} จะถูกทำลาย`, () => this.doFuse(sel.id));
  }

  /** fuse exactly once, then replay the show on the result */
  doFuse(mainId: string) {
    if (this.fuseFx && this.liveShow(this.fuseFx, this.fuseFx.id)) return; // still playing: ignore double taps
    const p = this.p;
    const sel = item(p, mainId);
    if (!sel || this.fuseMats.length !== 2) return;
    const [a, b] = this.fuseMats;
    const mats = [a, b].map(id => item(p, id)).filter((x): x is Item => !!x).map(m => ({ img: itemImg(m), qc: QCSS[m.quality] }));
    const affBefore = sel.affixes.length, powerBefore = sel.power ? { ...sel.power } : undefined;
    this.exec('fuse', { mainId, a, b }, () => fuse(p, mainId, a, b), r => {
    if (r.ok) {
      this.fuseMats = [];
      clearTimeout(this.fuseFx?.timer);
      const show: ForgeShow = { kind: 'fuse', t0: performance.now(), strikes: sel.quality >= 4 ? 3 : 2, label: QUALITY_TH[sel.quality], qc: QCSS[sel.quality], qcFrom: QCSS[sel.quality - 1], mats };
      const T = showTimes(show);
      this.fuseFx = { id: mainId, affBefore, powerBefore, show, timer: window.setTimeout(() => this.skipFuse(), T.end) };
      if (T.flyEnd) audio.play('magic', 0.1, 0.7);
      this.forgeSfx(T);
      // the toast would tell the result before the reveal: it waits for it
      this.act({ ...r, msg: '' });
      if (r.msg) window.setTimeout(() => this.toast(r.msg!), T.reveal + 250);
      // once the show has ended, the new piece comes up on its own card so the player sees what they got
      window.setTimeout(() => {
        const got = item(this.p, mainId);
        if (!got || this.tab !== 'smith' || this.p.run || this.modal) return;
        this.openModal(() => h('div.fu-got', {},
          h('h2', {}, 'หลอมรวมสำเร็จ!'),
          h('div.dim', {}, `ได้อุปกรณ์คุณภาพ${QUALITY_TH[got.quality]}`),
          h('div.fu-got-card', {}, this.itemCard(got)),
          h('div', { style: 'text-align:center' }, h('button.primary', { onclick: () => this.closeModal() }, 'ตกลง'))));
      }, T.end + 150);
      this.forgeIntoView();
      return;
    }
    this.act(r);
    });
  }

  skipFuse() {
    if (!this.fuseFx) return;
    clearTimeout(this.fuseFx.timer);
    this.fuseFx = undefined;
    if (this.tab === 'smith' && !this.p.run) this.render();
  }

  // ------------------------------------------------------------------ hall of the fallen
  // ------------------------------------------------------------------ collection book
  private dexFam = 'all';
  private dexShow: 'all' | 'owned' | 'missing' = 'all';

  viewDex(): HTMLElement {
    const own = dexOf(this.p);
    const live = (id: string) => !!CLASSES[id];
    const got = DEX.filter(d => own[d.id] !== undefined).length, inGame = DEX.filter(d => live(d.id)).length;
    const chip = (on: boolean, label: Child | Child[], pick: () => void) => fchip(on, label, () => { pick(); this.render(); });
    const fams = DEX_FAMILIES.filter(([f]) => this.dexFam === 'all' || this.dexFam === f);
    const tile = (d: DexEntry) => {
      const r = own[d.id], has = r !== undefined, on = live(d.id);
      return h('div.dx' + (has ? `.has.dr${r}` : on ? '.miss' : '.soon'), { style: has ? `--rc: var(--r${r})` : '', onclick: () => this.dexInfo(d) },
        h('div.dx-art', {}, h('img', { src: `assets/dex/${d.id}.webp`, alt: '', loading: 'lazy', draggable: 'false' }),
          has ? awakenBadge({ awaken: Math.max(0, ...this.p.roster.filter(k => k.classId === d.id).map(k => k.awaken ?? 0)) }, '.dx-awk') : null,
          !on ? h('span.dx-soon', {}, 'เร็วๆ นี้') : null),
        h('div.dx-no', {}, d.id.replace('K', 'No.')),
        h('div.dx-nm', {}, has || on ? d.hero : '???'),
        h('div.dx-cl', {}, has ? stars(r) : d.name));
    };
    return h('div.page', {},
      banner('สมุดอัศวิน'),
      h('div.panel', {},
        h('div.dx-head', {},
          h('h3', {}, `สะสมแล้ว ${got} / ${DEX.length} อัศวิน`),
          h('div.bar.dx-bar', {}, h('i', { style: `width:${(got / DEX.length) * 100}%` })),
          h('div.dim', {}, `ตอนนี้อัญเชิญได้ ${inGame} อัศวิน (ได้แล้ว ${DEX.filter(d => live(d.id) && own[d.id] !== undefined).length}/${inGame}) • อีก ${DEX.length - inGame} อัศวินจะทยอยเปิดให้อัญเชิญ • ดาวคือระดับสูงสุดที่เคยได้`)),
        h('div.filters', {},
          h('div.fgroup', {}, chip(this.dexShow === 'all', 'ทั้งหมด', () => { this.dexShow = 'all'; }), chip(this.dexShow === 'owned', 'ได้แล้ว', () => { this.dexShow = 'owned'; }),
            chip(this.dexShow === 'missing', 'ยังไม่ได้', () => { this.dexShow = 'missing'; })),
          h('div.fgroup', {}, chip(this.dexFam === 'all', 'ทุกตระกูล', () => { this.dexFam = 'all'; }),
            ...DEX_FAMILIES.map(([f, th]) => chip(this.dexFam === f, th, () => { this.dexFam = f; })))),
        ...fams.map(([f, th]) => {
          const all = DEX.filter(d => d.family === f);
          const list = all.filter(d => this.dexShow === 'all' || (own[d.id] !== undefined) === (this.dexShow === 'owned'));
          if (!list.length) return null;
          return h('div.dx-fam', {},
            h('div.dx-ft', {}, h('b', {}, `ตระกูล${th}`), h('span.dim', {}, ` ${all.filter(d => own[d.id] !== undefined).length}/${all.length}`)),
            h('div.dx-grid', {}, ...list.map(tile)));
        })));
  }

  private dexInfo(d: DexEntry) {
    const r = dexOf(this.p)[d.id], c = CLASSES[d.id];
    const fam = DEX_FAMILIES.find(([f]) => f === d.family)![1];
    this.openModal(() => h('div', {},
      h('div.dx-info', {},
        h('div.dx' + (r !== undefined ? `.has.dr${r}` : c ? '.miss' : '.soon'), { style: r !== undefined ? `--rc: var(--r${r})` : '' }, h('div.dx-art', {}, h('img', { src: `assets/dex/${d.id}.webp`, alt: '' }))),
        h('div', {},
          h('div.dim', {}, d.id.replace('K', 'No.')),
          h('h2', {}, c || r !== undefined ? d.hero : '???'),
          h('div', {}, c ? `${c.nameTh} • ` : '', d.name),
          h('div.dim', {}, `ตระกูล${fam}`),
          c ? h('div', { style: 'margin-top:6px' }, roleTag(d.id)) : null,
          h('div', { style: 'margin-top:10px' },
            r !== undefined ? h('span', {}, 'ระดับสูงสุดที่เคยได้: ', rar(r), ' ', stars(r))
              : c ? h('span.dim', {}, 'ยังไม่เคยได้ — อัญเชิญได้ที่แท่นอัญเชิญ') : h('span.dim', {}, 'ยังไม่เปิดให้อัญเชิญ — จะมาในอัปเดตถัดไป')))),
      c ? this.dexSkills(d) : null,
      h('div.row', { style: 'margin-top:12px' }, h('button', { onclick: () => this.closeModal() }, 'ปิด'))));
  }

  /** the collection book's skill section: the strongest owned knight of the class, else a reference knight */
  private dexSkills(d: DexEntry): HTMLElement {
    const best = this.p.roster.filter(k => k.classId === d.id).sort((a, b) => b.rarity - a.rarity || b.level - a.level)[0];
    return h('div.dx-skills', {}, h('h3', {}, 'สกิล', best ? h('span.dim', {}, ` • ของ ${best.name} Lv.${best.level}`) : null),
      skillsView(this, best ?? refKnight(d.id), () => this.dexInfo(d), !!best));
  }

  viewFallen(): HTMLElement {
    const p = this.p;
    return h('div.page', {},
      banner('สุสานอัศวิน'),
      h('div.panel', {},
        h('h3', {}, 'วิจัยมรดก — Legacy Soul ', amt('legacy', p.res.legacy, 20)),
        h('div.dim', { style: 'margin-bottom:8px;text-align:center' }, 'Legacy Soul ได้จากอัศวินที่ล่วงลับเท่านั้น (ครั้งเดียวต่อคน) • โบนัสถาวรขนาดเล็ก ไม่เพิ่มโอกาสกาชา'),
        h('div.grid.rsch', {}, ...RESEARCH.map(r => {
          const lvl = p.research[r.id] ?? 0;
          return h('div.rcard', {},
            h('div.t', {}, r.name, ' ', h('span.gold', {}, `${'★'.repeat(lvl)}${'☆'.repeat(r.max - lvl)}`)),
            h('div.rd', {}, r.desc),
            h('button', { disabled: lvl >= r.max || p.res.legacy < r.cost(lvl), onclick: () => this.exec('research', { id: r.id }, () => research(p, r.id)) },
              ...(lvl >= r.max ? ['สูงสุด'] : ['วิจัย (', res('legacy', 16), `${r.cost(lvl)})`])));
        })),
      ),
      h('div.panel.crypt', {},
        h('h3', {}, `สุสานอัศวิน (${p.fallen.length})`),
        p.fallen.length ? h('div.tombs', {}, ...p.fallen.slice().reverse().map(f => h(`div.tomb.tr${f.rarity}`, {},
          h('div.tomb-x', {}, '✝'),
          h('div.tomb-nm', {}, f.name),
          h('div.tomb-cls', {}, `${CLASSES[f.classId]?.nameTh ?? ''} • Lv.${f.level}`),
          h('div', {}, rar(f.rarity)),
          h('div.tomb-ep', {}, `ล่วงลับที่ชั้น ${f.floor}`, h('br'), `โดย ${f.cause}`),
          h('div.tomb-dim', {}, `การปีนครั้งที่ ${f.run} • ร่วมรบ ${f.career.encounters} • สังหาร ${f.career.kills} • ดาเมจ ${f.career.dmg}`),
          h('div.tomb-leg', {}, amt('legacy', `+${f.legacy}`, 16)),
          f.cacheId ? h('div.tomb-cache', {}, (c => c ? `อุปกรณ์ ${c.items.length} ชิ้นรอกู้ในหอคอย • เหลืออีก ${c.runsLeft} การปีน` : 'อุปกรณ์ถูกกู้/หมดอายุแล้ว')(p.caches.find(c => c.id === f.cacheId))) : null,
        ))) : h('div.dim.empty-note', {}, 'ยังไม่มีผู้ล่วงลับ ขอให้เป็นเช่นนั้นไปนาน ๆ'),
      ),
    );
  }

  // ------------------------------------------------------------------ the climb
  viewRun(): HTMLElement {
    const p = this.p;
    const run = p.run!;
    if (run.done) return h('div.panel', {}, h('h3', {}, 'การปีนจบแล้ว'), h('button.primary', { onclick: () => this.endRun() }, 'กลับฐาน'));
    const rb = run.base ?? 0;
    const floors = h('div.floors', {}, ...Array.from({ length: SEGMENT }, (_, i) => rb + i + 1).map(f =>
      h('span' + (f < run.floor ? '.done' : f === run.floor ? '.cur' : '') + (localFloor(f) === CAMP_FLOOR || localFloor(f) === TOP_FLOOR ? '.boss' : ''), { title: floorName(f) }, f)));
    const members = run.members.map(m => {
      const k = runKnight(p, m.uuid);
      const pct = m.fallen ? 0 : m.hp !== undefined && m.maxHp ? m.hp / m.maxHp : 1;
      const gearOk = canChangeGear(run) && k && !m.fallen && !m.guest;
      return h('div.card' + (gearOk ? '.gearable' : ''), { style: 'min-height:0', onclick: gearOk ? () => this.runGear(k.uuid, () => { this.closeModal(); this.render(); }) : undefined },
        k ? portrait(CLASSES[k.classId].sprite, 1, 40) : h('div', { style: 'width:40px;text-align:center' }, '✝'),
        h('div', { style: 'flex:1' },
          h('div.nm', {}, k?.name ?? 'ล่วงลับ', m.guest ? h('span.tag.ok.guest-tag', {}, m.fallen ? 'ผู้ร่วมทาง (ล้มแล้ว)' : 'ผู้ร่วมทาง') : null, m.ddUsed ? h('span.tag', {}, '☠ ประตูมรณะใช้แล้ว') : null),
          h('div.bar', {}, h('i', { style: `width:${pct * 100}%;background:${pct > 0.5 ? 'var(--green)' : pct > 0.25 ? '#e0c050' : 'var(--red)'}` }))));
    });
    const l = run.loot;
    const nodes = floorNodes(run);
    return h('div.page.climb', {},
      h('div.panel.run-head', {},
        h('div.rh-floor', {}, h('div.rh-t', {}, `ชั้น ${run.floor}`), h('div.rh-n', {}, floorName(run.floor)), floors),
        h('div.rh-loot', {},
          h('div.dim', {}, 'ของที่ยังไม่ได้นำกลับฐาน:'),
          h('div.loot', {}, amt('gold', l.gold), amt('shards', l.shards), amt('expCrystals', l.expCrystals), amt('ore', l.ore), l.fateStones ? amt('fateStones', l.fateStones) : null, l.bossCore ? amt('bossCore', l.bossCore) : null,
            l.oreRare ? amt('oreRare', l.oreRare) : null, l.oreStar ? amt('oreStar', l.oreStar) : null, l.smithCharm ? amt('smithCharm', l.smithCharm) : null, h('span', {}, `อุปกรณ์ ${run.items.length} ชิ้น`)),
          boonRow(this, run)),
      ),
      ((l0: number) => l0 === CAMP_FLOOR - 1 || l0 === CAMP_FLOOR || l0 >= TOP_FLOOR - 1)(localFloor(run.floor)) ? ((bp, faces) => h('div.panel.preview' + (faces.length ? '.faced' : ''), {},
        faces.length ? h('div.bp-faces', {}, ...faces.map(f => h('img.bp-face', { src: f.url, alt: f.name, title: f.name }))) : null,
        h('h3', {}, `♛ บอสข้างหน้า: ${bp.name}`),
        ...bp.moves.map(m => h('div', {}, '• ' + m)),
        h('div.cyan', { style: 'margin-top:6px' }, '💡 ' + bp.counter)))(bossPreview(run.floor), floorBossFaces(run.floor)) : null,
      h('div.panel', {}, h('h3', {}, run.chain ? 'สู้ต่อเนื่อง' : 'เลือกเส้นทาง'),
        run.chain ? h('div.row', { style: 'margin-bottom:8px' },
          h('button.primary.big', { onclick: () => guardNode(this, 0, () => { this.chainAuto = true; this.pickNode(0); }) }, `สู้ต่อเนื่องต่อ → ชั้น ${run.floor}`)) : null,
        h('div.nodes', {}, ...nodes.map((n, i) => h(`button.nodec.${n.kind}`, { onclick: () => guardNode(this, i, () => this.pickNode(i)) },
          h('img.hex', { src: `${ART}${nodeArt(n) ?? NODE_IMG[n.kind] ?? 'node_battle'}.webp`, alt: NODE_TH[n.kind].icon }), h('div.nn', {}, NODE_TH[n.kind].name), h('div.nd', {}, NODE_TH[n.kind].desc),
          n.kind === 'recovery' ? h('div.cyan', {}, `ของ ${p.caches.find(c => c.id === n.cacheId)?.owner ?? ''}`) : null, nodeHint(n), nodePower(this, i))))),
      h('div.panel', {}, h('h3', {}, 'ทีม'),
        h('div.dim', { style: 'margin:-4px 0 6px' }, canChangeGear(run) ? '⚙ แตะอัศวินเพื่อเปลี่ยนอุปกรณ์ (จุดปลอดภัย)' : 'เปลี่ยนอุปกรณ์ได้ที่จุดพัก • พ่อค้าวิญญาณ • แคมป์หลังบอส'),
        h('div.grid', {}, ...members)),
      h('div.row.retreat-row', {},
        h('button.danger', { onclick: () => this.confirmRetreat() }, 'ถอนตัวกลับฐาน'),
        h('span.dim', {}, run.camp ? '⛺ อยู่ที่แคมป์ — ถอนตัวฟรี' : p.res.recallSeals ? `มี Recall Seal ${p.res.recallSeals} — ถอนได้โดยไม่เสียของ` : 'ไม่มี Recall Seal — ถอนตัวจะเสียของที่ยังไม่ได้นำกลับฐาน 30%')),
    );
  }

  /** สู้ต่อเนื่อง (game/chain.ts): the confirmed start: open the climb with the chain flag, then the first fight at once */
  private chainAuto = false;
  private chainTimer?: number;
  private stopChainTimer() { if (this.chainTimer !== undefined) { clearInterval(this.chainTimer); this.chainTimer = undefined; } }
  startChain(base: number) {
    const p = this.p;
    this.exec('startRun', { base, chain: true }, () => startRun(p, base, true), e => {
      if (e) return this.act(e);
      this.chainAuto = true;
      this.save();
      this.render();
      this.pickNode(0);
    });
  }

  pickNode(i: number) {
    const p = this.p;
    // something of this floor is still open (its window was lost to a reload or a resync): go back to it instead of
    // sending a choice the server must refuse, which would leave the player with no way forward
    const run = p.run;
    if (run?.battle) return this.launchBattle();
    if (run?.event) return this.showEvent();
    if (run?.shop && !run.shop.closed && run.shop.floor === run.floor) return this.showShop();
    this.exec('chooseNode', { idx: i }, () => chooseNode(p, i), err => this.afterNode(err));
  }

  private afterNode(err: string | undefined) {
    if (err) return this.act(err);
    const run = this.p.run!;
    if (run.battle) return this.launchBattle();
    this.save();
    if (run.event) return this.showEvent();
    if (run.shop && !run.shop.closed) return this.showShop();
    this.toast('ฟื้นฟู HP ทีม 40% ที่จุดพัก');
    this.render();
  }

  showEvent() { showEvent(this); }

  showShop() {
    const p = this.p;
    this.openModal(() => {
      const shop = p.run!.shop;
      if (!shop) return h('div', {});
      return h('div', {},
        h('h2', {}, 'พ่อค้าวิญญาณ'),
        h('div.dim', {}, 'จ่ายด้วย Gold ในคลัง (มี ', res('gold', 14), `${p.res.gold}) • ของที่ซื้อเข้าคลังทันที`),
        (() => { const cut = sideCut(p, shop.floor, questNow()); return cut ? h('div.dim', { style: 'margin-top:4px' }, sideNote(cut, 'shop')) : null; })(),
        h('div.grid', { style: 'margin:8px 0' }, ...shop.stock.map((it, i) => it
          ? this.itemCard(it, undefined, (() => {
            const who = p.run!.members.filter(m => !m.fallen).map(m => knight(p, m.uuid)).filter((k): k is KnightRec => !!k && canEquip(k.classId, it));
            return h('div', {},
              h('div' + (who.length ? '.green' : '.red'), { style: 'font-size:12px' }, who.length ? `ใส่ได้: ${who.map(k => k.name.split(' ')[0]).join(', ')}` : 'ทีมนี้ใส่ไม่ได้'),
              h('button.primary', { style: 'margin-top:4px', onclick: () => this.exec('shopBuy', { which: i }, () => shopBuy(p, i), e => this.act(e, `ซื้อ ${it.name} — แตะอัศวินด้านล่างเพื่อใส่`)) }, 'ซื้อ ', res('gold', 16), shopPrice(it)));
          })())
          : h('div.item.dim', {}, 'ขายแล้ว'))),
        h('h3', { style: 'margin:10px 0 4px' }, '⚙ ใส่อุปกรณ์ให้ทีม'),
        h('div.grid', {}, ...p.run!.members.filter(m => !m.fallen && knight(p, m.uuid)).map(m => {
          const k = knight(p, m.uuid)!;
          const n = Object.values(k.gear).filter(Boolean).length;
          return h('div.card.gearable', { style: 'min-height:0', onclick: () => this.runGear(k.uuid, () => this.showShop()) },
            portrait(CLASSES[k.classId].sprite, 1, 40),
            h('div', {}, h('div.nm', {}, k.name), h('div.dim', {}, `อุปกรณ์ ${n}/6 • แตะเพื่อเปลี่ยน`)));
        })),
        h('div.row', { style: 'margin-top:10px' },
          h('button', {
            disabled: !!shop.bought, title: shop.bought ? 'ซื้อของแล้ว ต้องเดินทางต่อ' : '',
            onclick: () => this.exec('closeShop', {}, () => closeShop(p), e => { if (e) return this.toast(e, true); this.closeModal(); this.act(undefined); }),
          }, '← กลับไปเลือกทาง'),
          h('button', { onclick: () => this.exec('shopBuy', { which: 'seal' }, () => shopBuy(p, 'seal'), e => this.act(e, 'ได้ Recall Seal')) }, res('recallSeals', 18), 'Recall Seal ', res('gold', 16), SEAL_PRICE),
          h('button.primary', { onclick: () => this.exec('leaveShop', {}, () => leaveShop(p), () => { this.closeModal(); this.act(undefined); }) }, 'เดินทางต่อ →')),
        shop.bought ? h('div.dim', { style: 'margin-top:4px' }, 'ซื้อของแล้ว — เลือกเส้นทางอื่นบนชั้นนี้ไม่ได้') : h('div.dim', { style: 'margin-top:4px' }, 'ยังไม่ซื้อ: กลับไปเลือกเส้นทางอื่นได้'),
      );
    }, false);
  }

  confirmRetreat() {
    const p = this.p;
    const seal = p.res.recallSeals > 0;
    if (p.run?.camp) {
      return this.openModal(() => h('div', {},
        h('h2', {}, 'กลับฐานจากแคมป์?'),
        h('p', {}, 'อยู่ที่แคมป์หลังบอส: ถอนตัวฟรี ของทั้งหมดเข้าคลัง'),
        h('div.row', {},
          h('button.primary', { onclick: () => this.exec('retreat', { useSeal: false }, () => retreat(p, false), m => { this.closeModal(); this.toast(m); this.endRun(); }) }, 'กลับฐาน (ฟรี)'),
          h('button', { onclick: () => this.closeModal() }, 'ปีนต่อ'))));
    }
    this.openModal(() => h('div', {},
      h('h2', {}, 'ถอนตัวกลับฐาน?'),
      h('p', {}, seal ? 'ใช้ Recall Seal 1 ชิ้น: ของทั้งหมดเข้าคลังปลอดภัย' : 'ไม่มี Recall Seal: ของที่ยังไม่ได้นำกลับฐานหาย 30% และอุปกรณ์ที่พบหายราว 1 ใน 3'),
      (() => {
        const run = p.run!, pv = retreatPreview(p), l = run.loot, q = pv.loot;
        const cell = (ic: Child, a: number, b: number) => h('span.amt', {}, ic, h('b', {}, a), a !== b ? h('span.red', {}, ` → ${b}`) : null);
        return h('div.panel', { style: 'margin:6px 0' },
          h('div.dim', {}, 'ถ้าถอนตอนนี้ จะได้กลับฐาน:'),
          h('div.row', {}, cell(res('gold'), l.gold, q.gold), cell(res('shards'), l.shards, q.shards), cell(res('expCrystals'), l.expCrystals, q.expCrystals), cell(res('ore'), l.ore, q.ore),
            l.oreRare ? cell(res('oreRare'), l.oreRare, q.oreRare) : null, l.oreStar ? cell(res('oreStar'), l.oreStar, q.oreStar) : null,
            cell('อุปกรณ์ ', run.items.length, pv.items)),
          h('div.dim', { style: 'margin-top:4px' }, 'ของที่ซื้อจากพ่อค้าอยู่ในคลังแล้ว ไม่หาย • ชนะบอสชั้น 5 แล้วกลับจากแคมป์ได้ฟรี'));
      })(),
      h('div.row', {},
        h('button.danger', { onclick: () => this.exec('retreat', { useSeal: seal }, () => retreat(p, seal), m => { this.closeModal(); this.toast(m); this.endRun(); }) }, seal ? 'ใช้ Recall Seal ถอนตัว' : 'ถอนตัว (เสีย 30%)'),
        h('button', { onclick: () => this.closeModal() }, 'ปีนต่อ')),
    ));
  }

  endRun() {
    this.chainAuto = false;
    this.stopChainTimer();
    this.exec('closeRun', {}, () => closeRun(this.p), relief => {
      this.save();
      this.tab = 'tower';
      this.showHub();
      if (relief) this.toast(relief);
    });
  }

  showReport() {
    const rep = this.report;
    if (!rep) return;
    const p = this.p;
    const l = rep.loot;
    const fight = this.fight;
    // สู้ต่อเนื่อง: after a won fight the next floor opens by itself unless something needs the player's say
    const run = p.run;
    const chain = !!run?.chain && !rep.runOver;
    const stop: ChainStop | undefined = chain ? chainStop(run, rep) ?? (nodeCheck(p, 0)?.band === 'red' ? 'risk' : undefined) : undefined;
    const auto = chain && this.chainAuto && !stop;
    const go = () => { this.report = undefined; this.fight = undefined; this.closeModal(); this.pickNode(0); };
    const pause = () => { this.chainAuto = false; this.report = undefined; this.fight = undefined; this.closeModal(); this.render(); };
    this.openModal(() => h('div.loot-report', {},
      fight ? fightCard(fight, rep) : null,
      // with the card on top a plain win needs no second title; boss clears, the camp and a wipe keep theirs
      fight && rep.won && !rep.runOver && !rep.camp ? null : h('h2', { style: `color:${rep.won ? 'var(--gold)' : 'var(--red)'}` },
        rep.runOver === 'cleared' ? '♛ พิชิต Briar Warden — ผ่านป่ากระซิบ!' : rep.camp ? '♛ ล้ม Thorn Knight! ตั้งแคมป์' : rep.won ? 'ชนะ' : 'ทีมถูกกวาดล้าง'),
      rep.won ? h('div.loot', {}, 'ได้: ', amt('gold', l.gold), amt('shards', l.shards), l.expCrystals ? amt('expCrystals', l.expCrystals) : null, amt('ore', l.ore), l.crystals ? amt('crystals', l.crystals) : null,
        l.bossCore ? h('span.amt.bcore-gain', { title: 'แก่นจ้าวหนาม — ใช้หลอมรวมอุปกรณ์ระดับทิพย์' }, res('bossCore', 18), h('b', {}, `แก่นจ้าวหนาม +${l.bossCore}`)) : null,
        ...(['oreRare', 'oreStar', 'smithCharm'] as const).map(k => (l[k] ? h('span.amt.rf-gain', { title: `${RES_NAME[k]} — ใช้ตีบวก` }, res(k, 18), h('b', {}, `${RES_NAME[k]} +${l[k]}`)) : null)),
        rep.runOver === 'cleared' ? null : h('span.dim', {}, '(ยังไม่ได้นำกลับฐาน)')) : h('div.red', {}, 'ของที่ยังไม่ได้นำกลับฐานสูญหายทั้งหมด • ของในคลังปลอดภัย'),
      rep.exp ? h('div', {}, `EXP +${rep.exp} ต่อคน`) : null,
      farmNote(rep),
      rep.token ? h('div.cyan', {}, `⚔ ได้ตราประลอง +1 (${p.train.tokens}/5) — ใช้ที่ลานฝึก`) : null,
      ...(rep.writs ?? []).map(w => w.mystery ? h('div.gold.q-writline.hot.q-mysteryline', {}, h('img', { src: `${ART}writ_found.webp`, alt: '' }),
        h('span', {}, `พบ${MYSTERY.title}! ${MYSTERY.lore} — อยู่ในแฟ้มภารกิจ (หน้าภารกิจ)`)) : h('div.gold.q-writline' + (w.tier === 'empire' || w.rank === 'A' || w.rank === 'S' || w.rank === 'SS' ? '.hot' : ''), {}, h('img', { src: `${ART}${w.source.startsWith('drop:') ? 'writ_found' : w.tier === 'empire' ? 'writ_empire' : 'writ_city'}.webp`, alt: '' }),
        h('span', {}, `พบใบภารกิจ${w.tier === 'empire' ? 'จักรวรรดิ' : 'เมือง'} ระดับ ${w.rank}: "${w.title}" — อยู่ในแฟ้มภารกิจ (หน้าภารกิจ)`))),
      ...rep.levelUps.map(s => h('div.green', {}, `▲ ${s}`)),
      ...rep.items.map(it => this.itemCard(it)),
      rep.recovered ? h('div.cyan', {}, `กู้อุปกรณ์ผู้ล่วงลับคืน ${rep.recovered} ชิ้น เข้าคลังแล้ว`) : null,
      rep.firstClear ? h('div.gold', {}, 'รางวัลพิชิตครั้งแรก: Soul Crystal 1 + Fate Stone 1') : null,
      stoneGain(rep.stone, rep.firstClear ? '— รางวัลพิชิตบอสใหญ่ชั้นนี้ครั้งแรก' : '— โชคดี! ชนะบอสใหญ่ซ้ำ'),
      rarityStoneGain(rep.rstone, '— รางวัลพิชิตบอสใหญ่ชั้น 40 ครั้งแรก'),
      ...rep.fallen.map(f => h('div.red', {}, `✝ ${f.name} ล่วงลับ • `, res('legacy', 16), `Legacy Soul +${f.legacy}${f.cache ? ` • อุปกรณ์ ${f.cache} ชิ้นรอกู้ในหอคอย` : ''}`)),
      rep.camp ? h('div.cyan', {}, '⛺ แคมป์: ฟื้น HP เพิ่ม 25% • จะกลับฐานฟรี (ของเข้าคลังทั้งหมด) หรือปีนต่อสู่ชั้น 6–10 ก็ได้') : null,
      rep.runOver === 'cleared' ? h('div.green', {}, 'ของทั้งหมดถูกนำเข้าคลังแล้ว • ผู้รอดชีวิตที่ HP ต่ำอาจบาดเจ็บ — รักษาได้ที่ค่ายอัศวิน') : null,
      chain && stop && stop !== 'camp' ? h('div.cyan.chain-stop', {}, CHAIN_STOP_TH[stop]) : null,
      chain ? h('div.chain-next', {}, h('div.dim', {}, `ศึกถัดไป • ชั้น ${run?.floor}`), nodePower(this, 0)) : null,
      auto ? h('div.chain-count.gold', { style: 'margin-top:8px;text-align:center;font-weight:700' }, `ไปชั้นถัดไปใน ${CHAIN.countdownSec}…`) : null,
      chain
        ? h('div.row', { style: 'margin-top:12px' },
          auto
            ? h('button.primary.big', { onclick: () => go() }, 'ไปต่อเลย')
            : h('button.primary.big', { onclick: () => guardNode(this, 0, () => { this.chainAuto = true; go(); }) }, `สู้ต่อเนื่องต่อ → ชั้น ${run?.floor}`),
          h('button.big', { onclick: () => pause() }, 'หยุดพักก่อน'),
          !auto ? (rep.camp
            ? h('button.big', { onclick: () => this.exec('retreat', { useSeal: false }, () => retreat(p, false), m => { this.report = undefined; this.fight = undefined; this.closeModal(); this.toast(m); this.endRun(); }) }, 'กลับค่าย (ฟรี)')
            : h('button.big', { onclick: () => { this.report = undefined; this.fight = undefined; this.closeModal(); this.confirmRetreat(); } }, 'กลับค่าย…')) : null)
        : h('div.row', { style: 'margin-top:12px' },
        rep.runOver ? h('button.primary.big', { onclick: () => { this.report = undefined; this.fight = undefined; this.closeModal(); this.endRun(); } }, 'กลับค่าย')
          : h('button.primary.big', { onclick: () => { this.report = undefined; this.fight = undefined; this.closeModal(); this.render(); } }, `ไปต่อ → ชั้น ${p.run?.floor}`),
        rep.camp ? h('button.big', { onclick: () => this.exec('retreat', { useSeal: false }, () => retreat(p, false), m => { this.report = undefined; this.fight = undefined; this.closeModal(); this.toast(m); this.endRun(); }) }, 'กลับค่าย (ฟรี)')
          : rep.runOver ? null : h('button.big', { onclick: () => { this.report = undefined; this.fight = undefined; this.closeModal(); this.confirmRetreat(); } }, 'กลับค่าย…')),
    ), false);
    if (auto) {
      let n = CHAIN.countdownSec;
      this.chainTimer = window.setInterval(() => {
        n--;
        if (n <= 0) return go();
        const el = this.modal?.querySelector('.chain-count');
        if (el) el.textContent = `ไปชั้นถัดไปใน ${n}…`;
      }, 1000);
    }
  }

  // ------------------------------------------------------------------ modal plumbing
  private refreshModal?: () => void;
  openModal(build: () => HTMLElement, closable = true) {
    this.closeModal();
    const box = h('div.modal');
    const bg = h('div.modal-bg.fk', { onclick: (e: Event) => { if (closable && e.target === bg) this.closeModal(); } },
      h('div.mframe', {}, h('img.mcrest', { src: `${ART}crest_fateknight.webp`, alt: '' }), box));
    this.refreshModal = () => {
      const st = box.scrollTop;
      box.replaceChildren(...(closable ? [h('button.x', { onclick: () => this.closeModal() }, '✕')] : []), build());
      box.scrollTop = st;
    };
    this.refreshModal();
    this.modal = bg;
    document.body.append(bg);
  }
  closeModal() {
    this.stopChainTimer();
    const was = !!this.modal;
    this.modal?.remove();
    this.modal = undefined;
    this.refreshModal = undefined;
    if (was) campKick(); // the camp strip pauses under a panel
  }
  confirm(text: string, yes: () => void) {
    this.openModal(() => h('div', {}, h('h2', {}, 'ยืนยัน'), h('p', {}, text),
      h('div.row', {}, h('button.danger', { onclick: () => { this.closeModal(); yes(); } }, 'ยืนยัน'), h('button', { onclick: () => this.closeModal() }, 'ยกเลิก'))));
  }
}
