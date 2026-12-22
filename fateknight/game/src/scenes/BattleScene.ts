import Phaser from 'phaser';
import { audio } from '../audio/sfx';
import { isSpell, spellElement } from './spellElement';
import { advance, skillOf, type BattleEvent, type BattleState, type Unit } from '../core/battle';
import { timeoutText } from '../core/arena';
import { ENEMIES, SKILLS, type KitFx, type SkillDef, type SkillMotion } from '../core/data';
import { CLASSES } from '../core/data';
import { isQuestBattle, questAdvance, questGoal } from '../core/questBattle';
import { QUALITY_COL } from '../core/items';

/** what the battle scene needs: a live engine state (mutated in place; the caller saves it) */
export interface BattleInit { state: BattleState; title: string; sub: string; banner?: boolean; bg?: string;
  /** colour laid over the painted arena (a stretch's own light, game/stretches.ts) */
  tint?: number;
  /** recolours the arena's ambient fires, mist and motes (a stretch's own light) */
  glow?: number;
  /** training grounds (ลานฝึก): nobody can die here, so a knight at 0 HP is shown as exhausted, not fallen */
  safe?: boolean;
  /** skill preview (core/preview.ts): `unit` performs `skill`; the scene ends itself a moment after it lands
   *  and emits 'preview-done' (never 'battle-done' / 'battle-persist': nothing is saved or rewarded) */
  preview?: { unit: string; skill: string;
    /** sim seconds the preview runs at most (default 9; the tester's creature gallery runs longer) */
    until?: number } }
import { SPRITES } from './BootScene';
import { walkTimeScale } from './walkGait';
import { COL, Vfx, type AuraHandle } from './Vfx';
import { bossSigilKey } from './CrispTex';
import { SkillFx, type FxUnit } from './SkillFx';
import { BossFx } from './BossFx';
import { FxKit, KIT_PAL, asFamily, loadKits, type KitFamily, type KitLook, type KitPos } from './FxKit';
import { kitVar } from './kitVar';
import { sheetScale } from './sheets';
import { KnightAura } from './KnightAura';
import { DRAGON_AURA, DragonAura } from './DragonAura';
import { BranchFx } from './BranchFx';
import { SigFx, TRAVEL_MS, type SigPos } from './sig/SigFx';
import { KNIGHT_SIG, sigOf } from './sig/table';
import { emblemTex, emblemUrl, skillEmblems } from './branchMap';
import { LEGEND_COL, LEGEND_TH, LegendShow, crApply, crAttach, crDestroy, crDismiss, crForm, crStrike, creatureTier, isCreature, legendOf, type CrBody } from './Creatures';
import { BARKS, pick, SKILL_TH, surgeLine, ULT_SHOUT, type BarkKey } from './barks';
import { BattleHud } from './BattleHud';
import { placeLabel, spreadTargets, type Rect } from './layout';
import { UI_FONT_STACK } from '../ui/font';
import bossArt from './boss-art.json';
import { bossIntroFaces } from './bossArt';

/** painted boss portraits delivered so far (art/item_pack.py --boss): sprite b_<name> -> assets/boss/<name>.webp */
const BOSS_ART = new Set<string>(bossArt.files);

const ZOOM = 2; // world authored at 640x360, rendered at integer scale
/** ultimate punch-in: a hard cut to the next integer scale (no zoom tween, so pixels never shimmer) */
const ZOOM_FOCUS = 3;
const FONT = UI_FONT_STACK;

interface View {
  unit: Unit;
  /** the orbiting light motes every knight wears (KnightAura.ts) */
  aura?: KnightAura | DragonAura;
  spr: Phaser.GameObjects.Sprite;
  anim: string;
  lockUntil: number; // sim time until which a one-shot anim (hit) keeps playing
  dead: boolean;
  /** visual-only offset (lunge, recoil, knock-back); the simulation position is untouched */
  ox: number; oy: number;
  /** presentation-only nudge apart from an overlapping same-side unit (never fed back to the sim) */
  sx: number; sy: number;
  /** drawn over this boss (y) because it stands hidden behind its body (presentation only) */
  over?: number;
  barkAt: number; saidLow?: boolean;
  callout?: Phaser.GameObjects.Container;
  /** magic circle under the feet: a flattened container whose layers spin inside it */
  circle?: { box: Phaser.GameObjects.Container; glow: Phaser.GameObjects.Image; seal: Phaser.GameObjects.Image; crown?: Phaser.GameObjects.Image; size: number; col: number };
  /** gear aura (presentation only): weapon glow, set aura ring, and spawn timers for sparkles / streaks / embers */
  gear?: { glow?: Phaser.GameObjects.Image; hand?: Phaser.GameObjects.Image; ring?: Phaser.GameObjects.Image; body?: Phaser.GameObjects.Image; col: number; sparkT: number; streakT: number; emberT: number };
  /** basics alternate between the two attack animations */
  alt: boolean;
  /** the action being performed: its release animation plays from the contact frame on `strike` */
  act?: { anim: string; leap: boolean; skill: string };
  /** jump arc in simulation time (so it lands exactly on the contact frame at any speed) */
  leapArc?: { t0: number; dur: number; H: number; F: number };
  won?: boolean;
  /** tint kept under hit flashes (boss telegraph glow) */
  baseTint?: number;
  /** the telegraph aura while a patterned move winds up (follows the body; stopped on interrupt / death) */
  tele?: AuraHandle;
  /** turned to stone (boss gimmick): the pose freezes grey until the stone ends or shatters */
  stone?: boolean;
  /** PvP freeze (status freeze): the body stops, ice-blue */
  frozen?: boolean;
  /** phoenix egg (core/battle.ts rebirth): frozen ember-dark, with its flame ring */
  egged?: boolean;
  egg?: Phaser.GameObjects.Image;
  /** enraged boss (Unit.enraged): red flame tongues rising behind the body, a pulsing ring at the feet, embers */
  rage?: { body: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; t: number };
  /** walk cadence (presentation only): last sim position / time, smoothed ground speed (px/s), last walk frame */
  gait?: { x: number; y: number; t: number; v: number; f: number };
  /** a summoner creature's look (scenes/Creatures.ts) */
  cr?: CrBody;
}

const FX_COL: Record<string, number> = { heavy: 0xffc850, slash: 0xcfe0ff, arrow: 0xb8f08a, rune: 0xb47cff, holy: 0xfff2b0, shield: 0x7ff3ff,
  dark: 0xff2a48, poison: 0x7cf04a, bite: 0xff6a5a };
/** per-skill overrides of FX_COL where the knight's card aura differs from its fx family */
const SKILL_COL: Record<string, number> = { SK_RUNE_01: 0xffc850, SK_RUNE_U: 0xffc850, SK_DEATH_01: 0x5ff0c8, SK_DEATH_U: 0x5ff0c8,
  SK_DUAL_01: 0xc38cff, SK_DUAL_U: 0xc38cff, SK_AEGIS_01: 0x5ff0c8, SK_AEGIS_U: 0x5ff0c8 };
const skillCol = (id: string): number | undefined => SKILL_COL[id] ?? FX_COL[SKILLS[id]?.fx];
/** sprites whose plain ranged basic is a spell, not an arrow (presentation only): the rune knight's gold rune bolt */
const RUNE_BASIC = new Set(['knight_k062_base']);
const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
/** aura colour per summon rarity 0..7 (matches the --r0..--r7 UI colours) */
const RARITY_COL = [0xb9b4c4, 0x7cd98a, 0x6aa8ff, 0xc07cff, 0xffb040, 0xff5a8a, 0xfff2a0, 0x7ff3ff];
/** gear set aura colour (full set +3 / +5) */
const SET_COL = 0xffe6a0;
/** magic-circle colour per class: the aura colour on its card */
const CLASS_COL: Record<string, number> = { K001: 0xffb840, K003: 0x4a9cff, K004: 0xb070ff, K019: 0x40e0c0, K021: 0xffc850, K022: 0xff8a3a,
  K031: 0xffd870, K038: 0xffc890, K042: 0xff3a5a, K043: 0x40e8c8, K062: 0xffc040, K064: 0xc070ff,
  K081: 0xff6a2a, K082: 0xd0d050, K083: 0x5ff0c8, K084: 0xff5a1a, K085: 0x9fe4ff, K086: 0xffe060, K087: 0xc070ff,
  K088: 0xd0b070, K089: 0xfff2c0, K090: 0xff9a40, M_BONE_WYRM: 0x5ff0c8,
  K011: 0x7ad060, K012: 0xffb040, K013: 0xe0e8ff, K014: 0x5a7aff, K015: 0xffa040, K016: 0xb070ff, K017: 0x8ce060, K018: 0xc8a8ff, K020: 0xff4a3a,
  K023: 0x6ab8ff, K024: 0xff4a4a, K025: 0xb070ff, K026: 0x5a9aff, K027: 0xffa040, K028: 0xd070ff, K029: 0xff4a3a, K030: 0x40f0c0,
  K032: 0xff8a3a, K033: 0xb070ff, K034: 0xffc060, K035: 0xffe070, K036: 0xffd060, K037: 0xc070ff, K039: 0x8ce060, K040: 0x6ab8ff,
  K041: 0x9a7cff, K044: 0xff3a4a, K045: 0xffb030, K046: 0xb050ff, K047: 0xff7a30, K048: 0xd0c8b0, K049: 0x7ae070, K050: 0xff5040,
  K061: 0x60a8ff, K063: 0x70c8ff, K065: 0xc8e040, K066: 0xffc850, K067: 0xa070ff, K068: 0xc060ff, K069: 0x40e0c0, K070: 0xffd070,
  K051: 0xff7030, K052: 0x8cd8ff, K053: 0x40d0c0, K054: 0xa0b0ff, K055: 0xffe040, K056: 0xd8a060, K057: 0x8ce060,
  K058: 0xff5020, K059: 0xe080ff, K060: 0xe8c070,
  K071: 0x6070ff, K072: 0xffa040, K073: 0xc0a0ff, K074: 0x60e0d0, K075: 0x8090ff, K076: 0x9cf06a, K077: 0x9080c0,
  K078: 0xff4070, K079: 0x60c8ff, K080: 0xd8e0f0,
  K091: 0xffc040, K092: 0x8cc8ff, K093: 0xff9030, K094: 0xd09060, K095: 0xf0e0a0, K096: 0x60e090, K097: 0xc080ff,
  K098: 0xffc860, K099: 0xff7030, K100: 0x50e0a0,
  K101: 0x90d0ff, K102: 0xc070ff, K103: 0xe0d8b0, K104: 0xff5040, K105: 0x60f0d0, K106: 0x80ff80, K107: 0xff4060,
  K108: 0x70f0e0, K109: 0xc8c8d0, K110: 0x90e050, M_BONE_SERVANT: 0xe0d8b0,
  K111: 0x70d0ff, K112: 0xe080ff, K113: 0xffa040, K114: 0x80f080, K115: 0xff7090, K116: 0xffa030, K117: 0xff4040,
  K118: 0xb080ff, K119: 0xffd060, K120: 0x60f0c0,
  M_SPIRIT: 0x80d0ff, M_FOX: 0xffa040, M_PUPPET: 0xffc080, M_GOLEM: 0xffa030, M_IMP: 0xff4040, M_ECHO: 0xb080ff,
  M_LEGIONARY: 0xffd060, M_ANCESTOR: 0x60f0c0,
  K121: 0x90e060, K122: 0xffc040, K123: 0xa0c8ff, K124: 0xffd070, K125: 0xff3050, K126: 0xb0d8ff, K127: 0xff9030,
  K128: 0xffd060, K129: 0xe0a0ff, K130: 0x40e0c0,
  K131: 0x80a8ff, K132: 0xff9040, K133: 0xff5030, K134: 0xffd050, K135: 0x60e890, K136: 0xff6040, K137: 0xffe070,
  K138: 0xc090ff, K139: 0xff90c0, K140: 0xffa030,
  K141: 0xd8e4ff, K142: 0xff9a40, K143: 0xffd060, K144: 0x50f0c8, K145: 0xff5ad8, K146: 0xffb040, K147: 0xffc860,
  K148: 0x70f0d0, K149: 0x90d8ff, K150: 0xff6a20,
  K151: 0xffc040, K152: 0xc8d4ff, K153: 0xffe080, K154: 0xc070ff, K155: 0xffd860, K156: 0xe070ff, K157: 0x90e0ff,
  K158: 0xb080ff, K159: 0xff8a30, K160: 0x9cf06a,
  K161: 0x80b0ff, K162: 0xff6060, K163: 0xffa040, K164: 0x60e0b0, K165: 0x9cf06a, K166: 0x9fe4ff, K167: 0xff9a3a,
  K168: 0xff7090, K169: 0xc38cff, K170: 0x90e070,
  K171: 0xff5ad8, K172: 0xffd86a, K173: 0x9cf06a, K174: 0xff4a4a, K175: 0xff9a3a, K176: 0x80b0ff, K177: 0xc38cff,
  K178: 0xff7030, K179: 0xd0a0ff, K180: 0xffe080 };
/** foes keep to hostile hues (reds, sickly greens, grave violet) so the side still reads at a glance */
const FOE_COL: Record<string, number> = { E_HOLLOW_SQUIRE: 0xff5a4a, E_THORN_BEAST: 0xff7a3a, E_GRAVE_ARCHER: 0xc060ff, E_BONE_GUARD: 0xff4a7a,
  E_BRIAR_WOLF: 0xff8a3a, E_MOSS_DRUID: 0x8cd050, E_SPORE_SHAMAN: 0xa8e040, E_THORN_SENTINEL: 0xff6a4a, B_THORN_KNIGHT: 0xff3040, B_BRIAR_WARDEN: 0x8cff5a,
  // Grayfang Wilds
  E_GRAY_WOLF: 0xff7a5a, E_TUSK_BOAR: 0xd86a3a, E_MOON_HOWLER: 0xb08cff, E_WILD_HUNTER: 0xe0a050, M_WOLF_PUP: 0xff8a6a,
  B_IRONHIDE: 0xff6a2a, B_GRAYFANG: 0xa8b8ff,
  // Ember Hollows
  E_IMP: 0xff7a2a, E_HELLHOUND: 0xff5a1a, E_ASH_CULTIST: 0xff4a6a, E_ASH_GUARD: 0xd8603a, M_BROOD_IMP: 0xff8a3a,
  B_GARGOYLE: 0xc8c0b0, B_BROODMOTHER: 0xff4a2a,
  // Moonlit Crypt
  E_GHOUL: 0x9ac87a, E_SHADE_WOLF: 0x8a7aff, E_CRYPT_ARCHER: 0xc8d0ff, E_MOON_ACOLYTE: 0xa8c8ff,
  B_LUNAR_FANG: 0xd8e4ff, B_UMBRAL_FANG: 0x9a6aff, B_CONTRACT_FIEND: 0xff3a6a,
  // legend bosses (floors 45-80) and their summons
  B_HEADLESS_KNIGHT: 0x6aff9a, B_MEDUSA: 0x8ae070, B_DEATH_REAPER: 0xc8dcf0, B_BONE_KING: 0xa070ff, B_VAMPIRE_LORD: 0xff2a48,
  B_FALLEN_ANGEL: 0xb070ff, B_PHOENIX: 0xff8a2a, B_BLACK_DRAGON: 0xa060ff, B_FIRE_DRAGON: 0xff6a1a, B_ICE_DRAGON: 0x7ad8ff, M_SKELETON: 0xece0c0, M_THRALL: 0xff5a6a,
  M_BRIAR_WOLF: 0xff8a3a, M_THORN_BEAST: 0x9ad070, M_GHOUL: 0x9ac87a, M_HELLHOUND: 0xff5a1a, M_SHADE_WOLF: 0x8a7aff };
const DMG_CHARS = '0123456789+-!', DMG_ROWS = ['white', 'crit', 'hurt', 'heal'];
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
/** a knight (ours, or an arena opponent's) rather than a tower monster or a summoned creature */
const isKnightUnit = (u: Unit) => !u.minion && !u.boss && !!CLASSES[u.defId];

interface ProjView { id: number; obj: Phaser.GameObjects.Image; done: () => void; from: [number, number]; to: string; start: number; dur: number }

const STATUS_TH: Record<string, string> = { poison: 'พิษ', burn: 'ไฟลุก', slow: 'ช้าลง', mark: 'ถูกหมาย', stun: 'มึนงง', weaken: 'อ่อนแรง',
  curse: 'คำสาป', stagger: 'เซ', sunder: 'เกราะแตก', silence: 'ผนึกเวท', doom: 'ตราหายนะ', blind: 'ตาพร่า', fear: 'หวาดกลัว', rot: 'เน่าสลาย',
  chill: 'หนาวเหน็บ', freeze: 'แช่แข็ง!' };
const STATUS_COL: Record<string, number> = { poison: 0x7cd04a, burn: 0xff7a30, slow: 0x6a8cff, mark: 0xff4a8a, stun: 0xffe060, weaken: 0xa070d0,
  curse: 0x9a3ae0, stagger: 0xfff0a0, sunder: 0xd8a070, silence: 0xc8a0ff, doom: 0xffb030, blind: 0xe0c080, fear: 0x9080c0, rot: 0x80c050,
  chill: 0x8fdcff, freeze: 0xc8f4ff };
/** statuses drawn as a lasting kit bind seal under the target while they last */
const BIND_STATUS = new Set(['stun', 'slow', 'curse', 'stagger', 'weaken', 'mark', 'sunder', 'silence', 'doom', 'blind', 'fear', 'rot', 'freeze']);
const BUFF_TH: Record<string, string> = { guard: 'เกราะป้องกัน', atk: 'พลังโจมตี ↑', ward: 'ม่านพร', reflect: 'กระจกสะท้อน', shelter: 'โล่กันระยะไกล', undying: 'ไม่มีวันล้ม', vigil: 'เฝ้าระวัง', regen: 'ฟื้นฟู', riposte: 'ปฏิญาณสวนกลับ', crystal: 'เปลือกผลึก', phase: 'ร่างเงา' };

interface Backdrop { fires: [number, number][]; fireCol: number; mist: number; mistCol: number; clouds?: { y: number; a: number }; motes: number; moteY: [number, number]; moteCol: number; drift: boolean }
/** where the painted fires are (world px, 640x360) and what drifts in each arena */
const BACKDROP: Record<string, Backdrop> = {
  battle_hall: { fires: [[30, 80], [602, 80]], fireCol: 0xff9a3a, mist: 0.5, mistCol: 0x9ab0e0, motes: 10, moteY: [150, 330], moteCol: 0xffd9a0, drift: true },
  // the arena: two braziers on the side plinths, warm dust in the evening light
  battle_arena: { fires: [[27, 150], [612, 150]], fireCol: 0xff8a2a, mist: 0.25, mistCol: 0xe0b890, motes: 14, moteY: [170, 330], moteCol: 0xffe0a8, drift: true },
  // ห้องประลอง: the royal colosseum seen from the sand (cut from the iso painting); its torches are small and far away
  battle_colosseum: { fires: [], fireCol: 0xffb040, mist: 0.2, mistCol: 0xe0b890, motes: 16, moteY: [110, 330], moteCol: 0xffe0a8, drift: true },
  battle_deep: { fires: [[22, 132], [618, 132]], fireCol: 0x4dff9a, mist: 1.2, mistCol: 0x7dffb0, motes: 14, moteY: [120, 330], moteCol: 0x7dffb0, drift: true },
  battle_top: { fires: [[31, 26], [609, 26]], fireCol: 0xff8a2a, mist: 0.6, mistCol: 0xa0a8ff, clouds: { y: 120, a: 0.55 }, motes: 16, moteY: [8, 110], moteCol: 0xffffff, drift: false },
  battle_throne: { fires: [[28, 150], [612, 150]], fireCol: 0x5dff8a, mist: 1, mistCol: 0x9dffc0, clouds: { y: 50, a: 0.4 }, motes: 12, moteY: [200, 340], moteCol: 0xb0ffb0, drift: true },
};

export class BattleScene extends Phaser.Scene {
  private init0!: BattleInit;
  private static speedPref = 1;
  private st!: BattleState;
  private world!: Phaser.GameObjects.Layer;
  private ui!: Phaser.GameObjects.Layer;
  private views = new Map<string, View>();
  private projs: ProjView[] = [];
  private bars!: Phaser.GameObjects.Graphics;
  private shadows!: Phaser.GameObjects.Graphics;
  private dim!: Phaser.GameObjects.Rectangle;
  private carry = { acc: 0 };
  private speed = 1;
  private paused = false;
  private fighting = false;
  private hitstopUntil = 0; // real ms
  private slowUntil = 0; // real ms
  private hud!: BattleHud;
  /** transient labels on screen (skill plates, speech bubbles, ult cut-ins): new ones keep clear of them */
  private labels: { r: Rect; o: Phaser.GameObjects.GameObject; kind: 'callout' | 'say' | 'cut' | 'banner' }[] = [];
  /** big centre banners play one at a time */
  private bannerQ: [string, string][] = [];
  private goalT?: Phaser.GameObjects.Text;
  private bannerUntil = 0;
  /** PvP sudden death (BattleEvent 'sudden'): the line under the top HUD while it lasts */
  private sdT?: Phaser.GameObjects.Text;
  private panelT = 0;
  private vfx!: Vfx;
  private skillFx!: SkillFx;
  private bossFx!: BossFx;
  /** family FX kits (painted or procedural) for every knight skill */
  private kit!: FxKit;
  /** skill-branch emblems on top of the kit FX (BranchFx.ts) */
  private branch!: BranchFx;
  /** per-knight skill signatures (sig/SigFx.ts): emblem, travel shape, hit shape, rhythm, accent */
  private sig!: SigFx;
  /** summoner legends: formed over the ultimate's wind-up, one move, gone (scenes/Creatures.ts) */
  private legends!: LegendShow;
  /** family of the last knight kit skill that hit / buffed a unit (colours the status seal / guard it leaves) */
  private kitMark = new Map<string, KitFamily>();
  private lastBark = -9999;
  /** camera framing: follows the fight, with a short punch-in for ultimates */
  private camX = 320; private camY = 180;
  private camFocus?: { x: number; y: number; zoom: number; until: number };
  /** preview mode: sim time the preview stops at (set once the previewed skill lands) */
  private previewEnd = 9;

  constructor() {
    super('battle');
  }

  init(data: BattleInit) {
    this.init0 = data;
    this.labels = []; this.bannerQ = []; this.bannerUntil = 0; this.sdT = undefined;
    this.previewEnd = data.preview?.until ?? 9;
  }

  /** knight card portraits for the HUD (the dex art, ~9 KB each; only the knights in this fight) */
  preload() {
    const ids = new Set(this.init0.state.units.filter(u => !u.minion && CLASSES[u.defId]).map(u => u.defId));
    for (const id of ids) if (!this.textures.exists(`dex_${id}`)) this.load.image(`dex_${id}`, `assets/dex/${id}.webp`);
    // the painted family kits of the knights in this fight (only theirs: the rest are dropped from the GPU, FxKit.loadKits)
    loadKits(this, [...ids].map(id => asFamily(CLASSES[id].family)));
    // the branch emblems of the knights' chosen skill branches (~10 KB each; only the ones this fight shows)
    const ems = new Set(this.init0.state.units.filter(u => u.sv && CLASSES[u.defId]).flatMap(u => Object.values(u.sv!).flatMap(sk => skillEmblems(u.defId, sk).map(e => e.key))));
    for (const k of ems) if (!this.textures.exists(emblemTex(k))) this.load.image(emblemTex(k), emblemUrl(k));
    // painted boss portraits for the boss plates (~10 KB each; a boss without one keeps its sprite crop)
    const bosses = new Set(this.init0.state.units.filter(u => u.boss && u.sprite.startsWith('b_') && BOSS_ART.has(u.sprite.slice(2))).map(u => u.sprite.slice(2)));
    for (const b of bosses) if (!this.textures.exists(`boss_${b}`)) this.load.image(`boss_${b}`, `assets/boss/${b}.webp`);
    this.load.once('complete', () => {
      for (const id of ids) if (this.textures.exists(`dex_${id}`)) this.textures.get(`dex_${id}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
      for (const b of bosses) if (this.textures.exists(`boss_${b}`)) this.textures.get(`boss_${b}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
      for (const k of ems) if (this.textures.exists(emblemTex(k))) this.textures.get(emblemTex(k)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    });
  }

  /** painted arena + slow ambient life (fire glow, embers, mist, clouds, fireflies); purely decorative */
  private buildBackdrop(key: string, tint?: number, glow?: number) {
    const ADD = Phaser.BlendModes.ADD;
    const put = <T extends Phaser.GameObjects.GameObject>(o: T) => { this.world.add(o); return o; };
    const bgImg = put(this.add.image(0, 0, key).setOrigin(0).setDisplaySize(640, 360).setDepth(-1000));
    if (tint !== undefined) bgImg.setTint(tint);
    const base = BACKDROP[key] ?? BACKDROP.battle_hall;
    const amb = glow === undefined ? base : { ...base, fireCol: glow, mistCol: glow, moteCol: glow };
    if (amb.clouds) {
      const c = put(this.add.tileSprite(320, amb.clouds.y, 640, 128, 'fx_clouds').setTileScale(0.5).setBlendMode(ADD).setAlpha(amb.clouds.a).setDepth(-990));
      this.tweens.add({ targets: c, tilePositionX: 1024, duration: 240000, repeat: -1 });
    }
    for (const [i, a] of [0.2, 0.13].entries()) {
      const m = put(this.add.tileSprite(320, 232 + i * 60, 640, 128, 'fx_mist').setTileScale(0.5 + i * 0.25).setBlendMode(ADD).setAlpha(a * amb.mist).setTint(amb.mistCol).setDepth(-980 + i));
      this.tweens.add({ targets: m, tilePositionX: i ? -1024 : 1024, duration: 150000 + i * 60000, repeat: -1 });
    }
    for (const [x, y] of amb.fires) {
      const g = put(this.add.image(x, y, 'g_flare').setBlendMode(ADD).setTint(amb.fireCol).setScale(0.9).setAlpha(0.24).setDepth(-970));
      this.tweens.add({ targets: g, alpha: 0.14, scale: 0.8, duration: 420 + (x % 7) * 40, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const ember = () => {
        const e = put(this.add.image(x + Phaser.Math.Between(-6, 6), y, 'g_orb').setBlendMode(ADD).setTint(amb.fireCol).setScale(0.05).setAlpha(0.9).setDepth(-960));
        this.tweens.add({ targets: e, y: y - Phaser.Math.Between(26, 54), x: e.x + Phaser.Math.Between(-12, 12), alpha: 0, duration: Phaser.Math.Between(1800, 3200), onComplete: () => e.destroy() });
      };
      this.time.addEvent({ delay: 700 + (x % 5) * 90, loop: true, callback: ember });
    }
    for (let i = 0; i < amb.motes; i++) {
      const o = put(this.add.image(Phaser.Math.Between(20, 620), Phaser.Math.Between(amb.moteY[0], amb.moteY[1]), 'g_orb').setBlendMode(ADD).setTint(amb.moteCol).setScale(Phaser.Math.FloatBetween(0.03, 0.06)).setAlpha(0).setDepth(-950));
      this.tweens.add({ targets: o, alpha: { from: 0, to: Phaser.Math.FloatBetween(0.35, 0.8) }, duration: Phaser.Math.Between(1600, 3600), yoyo: true, repeat: -1, delay: i * 370, ease: 'Sine.easeInOut' });
      if (amb.drift) this.tweens.add({ targets: o, x: o.x + Phaser.Math.Between(-30, 30), y: o.y + Phaser.Math.Between(-14, 14), duration: Phaser.Math.Between(7000, 12000), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  create() {
    this.world = this.add.layer();
    this.vfx = new Vfx(this, this.world);
    this.skillFx = new SkillFx(this, this.vfx);
    this.bossFx = new BossFx(this, this.world, { pos: id => this.fxu(id) });
    this.kit = new FxKit(this, this.world);
    this.branch = new BranchFx(this, this.world, {
      pos: id => this.kpos(id),
      team: id => { const me = this.st.units.find(x => x.id === id); return me ? this.st.units.filter(x => x.alive && x.side === me.side && !x.minion).map(x => x.id) : []; },
    });
    this.sig = new SigFx(this, this.world, { pos: id => this.spos(id) }, { up: () => 4350, flat: () => -8 });
    this.legends = new LegendShow(this, this.world, 1, (x, y, col, big) => {
      this.vfx.shock(x, y - 20, col, big ? 26 : 18, 280);
      this.vfx.ring(x, y, col, big ? 30 : 22, 360);
    }, 4300);
    this.kitMark.clear();
    this.ui = this.add.layer();
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.setBounds(0, 0, 640, 360);
    cam.centerOn(320, 180);
    this.camX = 320; this.camY = 180; this.camFocus = undefined;
    cam.ignore(this.ui);
    const uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    uiCam.ignore(this.world);

    const bossFloor = this.init0.state.units.some(u => u.boss);
    audio.music(bossFloor ? 'boss' : 'battle');
    this.buildBackdrop(this.init0.bg ?? (bossFloor ? 'battle_top' : 'battle_hall'), this.init0.tint, this.init0.glow);
    this.shadows = this.add.graphics().setDepth(-10);
    this.dim = this.add.rectangle(320, 180, 640, 360, 0x05040a, 0).setDepth(-5);
    this.bars = this.add.graphics().setDepth(5000);
    this.world.add([this.shadows, this.dim, this.bars]);
    this.st = this.init0.state;
    this.hud = new BattleHud(this, this.ui, this.st, { title: this.init0.title, sub: this.init0.sub, safe: this.init0.safe,
      onPause: () => this.togglePause(), onSpeed: n => this.setSpeed(n), foeCol: u => this.bossCol(u) });
    this.input.keyboard?.on('keydown-M', () => audio.setPrefs({ muted: !audio.prefs.muted }));
    this.input.keyboard?.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard?.on('keydown-ONE', () => this.setSpeed(1));
    this.input.keyboard?.on('keydown-TWO', () => this.setSpeed(2));
    this.input.keyboard?.on('keydown-THREE', () => this.setSpeed(3));

    this.events.once('shutdown', () => this.reset());
    this.st = this.init0.state;
    this.carry = { acc: 0 };
    this.views.clear(); this.projs = [];
    this.spawnViews();
    this.sig.prepare(this.st.units.filter(u => !u.minion && KNIGHT_SIG[u.defId]).map(u => u.defId));
    // quest objective line (wave, kills, ward HP, time left), bottom centre of the UI camera
    this.goalT = isQuestBattle(this.st)
      ? this.add.text(this.scale.width / 2, this.scale.height - 22, questGoal(this.st), { fontFamily: FONT, fontSize: '20px', color: '#f6dc94', stroke: '#04060e', strokeThickness: 4 }).setOrigin(0.5, 1)
      : undefined;
    if (this.goalT) this.ui.add(this.goalT);
    this.setSpeed(BattleScene.speedPref);
    this.paused = false;
    if (this.init0.banner !== false && this.st.time === 0) {
      this.banner(this.init0.title, this.init0.sub);
      bossIntroFaces(this, this.ui, this.st.units, 236, [[this.init0.title, 40, '600'], [this.init0.sub, 19, '']]);
      this.fighting = false;
      this.time.delayedCall(1100, () => { this.fighting = true; this.sayAny('p', 'start', 1); });
      // an enemy knight (arena) answers the taunt
      this.time.delayedCall(2300, () => this.sayAny('e', 'start', 0.7, true));
    } else this.fighting = true;
  }

  // ------------------------------------------------------------------ flow
  update(_t: number, deltaMs: number) {
    if (!this.st) return;
    const now = this.time.now;
    const factor = now < this.hitstopUntil ? 0.04 : now < this.slowUntil ? 0.3 : 1;
    const scale = this.speed * factor;
    this.anims.globalTimeScale = scale;
    this.tweens.timeScale = scale;
    this.vfx.update(this.paused ? 0 : scale);
    this.sig.update(this.paused ? 0 : Math.min(100, deltaMs) * scale);
    this.legends.update(now / 1000);
    if (this.fighting && !this.paused && this.st.phase !== 'done') {
      const dt = Math.min(0.1, deltaMs / 1000) * scale;
      // a quest battle runs its own rules on the same ticks (core/questBattle.ts)
      const ev = isQuestBattle(this.st) ? questAdvance(this.st, dt, this.carry) : advance(this.st, dt, this.carry);
      for (const e of ev) this.handle(e);
      const pv = this.init0.preview;
      if (pv) {
        for (const e of ev) if (e.t === 'strike' && e.unit === pv.unit && e.skill === pv.skill) this.previewEnd = Math.min(this.previewEnd, this.st.time + 2.4);
        if (this.st.time >= this.previewEnd) { this.fighting = false; this.time.delayedCall(250, () => this.game.events.emit('preview-done')); }
        this.sync(); this.hud.update(this.st); this.pumpBanners(); this.frameCamera(deltaMs);
        return;
      }
      this.panelT -= deltaMs;
      if (this.panelT <= 0) { this.panelT = 400; this.game.events.emit('battle-persist'); }
      if ((this.st.phase as string) === 'done') {
        this.fighting = false;
        audio.result(this.st.result === 'win');
        if (this.st.result === 'win') this.time.delayedCall(250, () => this.sayAny('p', 'win', 1));
        this.time.delayedCall(380, () => this.celebrate(this.st.result === 'win' ? 'p' : 'e'));
        // a PvP time-out: how it was settled stays on screen a moment (HP shares, the damage tiebreak)
        const pv = this.st.mirror && this.st.pvp?.end === 'time' ? this.st.pvp : undefined;
        if (pv) this.timeoutPlate(pv);
        this.time.delayedCall(pv ? 2600 : 1300, () => this.game.events.emit('battle-done', this.st));
      }
    }
    this.sync();
    this.hud.update(this.st);
    if (this.goalT && isQuestBattle(this.st)) this.goalT.setText(questGoal(this.st));
    this.pumpBanners();
    this.frameCamera(deltaMs);
  }

  private reset() {
    this.legends?.clear();
    for (const v of this.views.values()) { if (v.cr) crDestroy(v.cr); v.spr.destroy(); v.callout?.destroy(); v.circle?.box.destroy(); v.gear?.glow?.destroy(); v.gear?.hand?.destroy(); v.gear?.ring?.destroy(); v.gear?.body?.destroy(); v.aura?.destroy(); v.rage?.body.destroy(); v.rage?.ring.destroy(); }
    this.views.clear();
    for (const p of this.projs) p.done();
    this.vfx.clear();
    this.kit?.clear();
    this.branch?.clear();
    this.sig?.clear();
    this.projs = [];
    this.bars.clear();
    this.shadows.clear();
  }

  // ------------------------------------------------------------------ views
  private spawnViews() {
    for (const u of this.st.units) if (u.alive) this.spawnView(u);
  }

  private spawnView(u: Unit): View {
    {
      const spr = this.add.sprite(u.x, u.y, u.sprite, 0);
      this.world.add(spr);
      const v: View = { unit: u, spr, anim: '', lockUntil: 0, dead: false, ox: 0, oy: 0, sx: 0, sy: 0, barkAt: -9999, alt: false };
      const r = u.side === 'p' ? u.rarity ?? 0 : 0;
      const col = u.side === 'p' ? CLASS_COL[u.defId] ?? 0x7ff3ff : FOE_COL[u.defId] ?? 0xff5a4a;
      const tier = isCreature(u.sprite) ? creatureTier(u.sprite) : undefined;
      const size = u.boss ? 104 : tier === 'B' ? 62 : tier ? 40 : u.side === 'p' ? 46 + r * 2 : 42;
      const ADD = Phaser.BlendModes.ADD;
      const glow = this.add.image(0, 0, 'g_flare').setBlendMode(ADD).setTint(col);
      const seal = this.add.image(0, 0, u.boss ? 'g_mc_boss' : u.side === 'p' ? 'g_mc_knight' : 'g_mc_foe').setBlendMode(ADD).setTint(col);
      const crown = r >= 3 ? this.add.image(0, 0, 'g_mc_crown').setBlendMode(ADD).setTint(RARITY_COL[r]) : undefined;
      const box = this.add.container(u.x, u.y, crown ? [glow, seal, crown] : [glow, seal]).setDepth(-9).setScale(1, 0.36);
      this.world.add(box);
      v.circle = { box, glow, seal, crown, size, col };
      this.spawnGear(v);
      // every knight (either side of a mirror fight; never a summon or a foe) wears its family's orbiting motes
      if (u.knightUuid && !u.minion && CLASSES[u.defId]) v.aura = new KnightAura(this, this.world, asFamily(CLASSES[u.defId].family), u.rarity ?? 0, 1, u.slot * 1.3 + (u.side === 'p' ? 0 : 0.7));
      // the Fire / Ice Dragon's embers or frost (DragonAura.ts: drawing only; the burn and chill are core's own aura)
      if (u.boss && DRAGON_AURA[u.defId]) v.aura = new DragonAura(this, this.world, DRAGON_AURA[u.defId], 1, u.slot * 1.3);
      if (tier) v.cr = crAttach(this, this.world, u.sprite);
      this.views.set(u.id, v);
      // a floor chief (EnemyDef.look): the same sprite drawn bigger and tinted; drawing only
      v.spr.setScale((u.look?.scale ?? 1) * sheetScale(u.sprite));
      // a painted boss's sheet is made for its own size on screen; as a retinue beast it is drawn at half that, and it breathes: smooth, or its lines crawl
      if (u.look && SPRITES[u.sprite]?.res) this.textures.get(u.sprite).setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.resetTint(v);
      this.play(v, 'walk');
      return v;
    }
  }

  /** back to the unit's resting tint: none, or a chief's own colour */
  private resetTint(v: View) {
    const t = v.unit.look?.tint;
    v.baseTint = t;
    if (t === undefined) v.spr.clearTint();
    else v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(t);
  }

  // ------------------------------------------------------------------ family FX kits
  /** the kit a skill is drawn with: knights' skills only (enemies / basics keep SkillFx) */
  private kitOf(u: Unit, skillId?: string): { fam: KitFamily; k: KitFx; sk: SkillDef } | undefined {
    if (!skillId || u.side !== 'p' || u.minion) return undefined;
    const sk = skillOf(u, skillId);
    if (!sk?.kit) return undefined;
    return { fam: asFamily(CLASSES[u.defId]?.family), k: sk.kit, sk };
  }

  /** the skill signature of a knight's own skill (players' knights and mirror-duel knights; never summons) */
  private sigSkill(u: Unit | undefined, skillId?: string) {
    return u && skillId && !u.minion ? sigOf(u.defId, skillId) : undefined;
  }
  private spos(id: string): SigPos | undefined {
    const p = this.kpos(id);
    return p && { x: p.x, y: p.y, h: p.boss ? 68 : 44, face: p.face, boss: p.boss };
  }
  /** how this knight uses its family's paintings for this skill (kitVar.ts) plus the skill-tree branch's tint / size */
  private kitLook(u: Unit, kk: { k: KitFx; sk: SkillDef }): KitLook {
    return { tint: kk.k.tint, size: kk.k.size, v: kitVar(u.defId, kk.sk.id) };
  }

  private kpos(id: string): KitPos | undefined {
    const u = this.st.units.find(x => x.id === id);
    const v = this.views.get(id);
    if (!u || !u.alive || !v || v.dead) return undefined;
    return { x: u.x + v.ox + v.sx, y: u.y + v.sy, face: u.face, boss: u.boss };
  }

  /** guard pose (presentation only): blocks, heavy hits survived, guard skills, defensive buffs */
  private brace(v: View, hold = 0.35) {
    if (v.dead || v.unit.action || v.won || !this.hasAnim(v, 'guard')) return false;
    const m = this.meta(v, 'guard');
    this.play(v, 'guard', true, { startFrame: Math.min(m.frames - 1, m.contact ?? 1) });
    v.lockUntil = this.st.time + hold;
    return true;
  }

  /** a knight kit skill resolving: travel parts fly, ally parts land on the allies */
  private kitStrike(v: View, kk: { fam: KitFamily; k: KitFx; sk: SkillDef }, targets: string[]) {
    const { fam, k, sk } = kk, u = v.unit;
    if (sk.target.startsWith('ally') || sk.target === 'self') {
      const buff = sk.effects.find(x => x.kind === 'buff');
      const hold = buff && buff.kind === 'buff' ? buff.turns * 3000 : 1200;
      for (const id of targets) {
        const p = this.kpos(id);
        if (!p) continue;
        this.kitMark.set(id, fam);
        if (k.hit === 'guard' || (k.cast === 'guard' && id === u.id)) this.kit.guard(fam, id, p, hold);
        if (k.hit === 'bless' || (k.cast === 'bless' && id !== u.id && !k.hit)) this.kit.bless(fam, p);
      }
      if (k.cast === 'guard') {
        // taunt pulse: a ring rolling out from the guardian
        this.vfx.ring(u.x, u.y, KIT_PAL[fam].a, 60, 420);
        this.vfx.shock(u.x, u.y - 22, KIT_PAL[fam].b, 34, 300);
      }
      return;
    }
    // ally rally riding on an attack (Dragon Command): the allies it buffs are blessed by the buff events
    if (!k.travel || !u.melee) return; // ranged travel = the projectile
    const tg = targets.map(id => this.kpos(id)).filter((x): x is KitPos => !!x);
    if (!tg.length) return;
    const mouth: [number, number] = [u.x + u.face * 14 + v.ox, u.y - 30];
    if (k.breath) {
      const cx = tg.reduce((a, t) => a + t.x, 0) / tg.length, cy = tg.reduce((a, t) => a + t.y, 0) / tg.length - 22;
      this.kit.strike(fam, mouth, [cx, cy], 150, sk.ultimate ? 1.5 : 1.1, true, sk.ultimate ? 520 : 340);
    } else {
      for (const t of tg.slice(0, 4)) this.kit.strike(fam, [u.x + v.ox, u.y - 24], [t.x - u.face * 6, t.y - (t.boss ? 34 : 22)], 130, t.boss ? 1.3 : 1);
    }
  }

  /**
   * Walk cadence (presentation only): play the walk at the rate that keeps the planted foot still for the unit's
   * actual ground speed (clamped to the sheet's cadence range: brisk for people, slow and heavy for big bosses),
   * and puff dust where a foot strikes. Speed is measured from the simulation positions in sim time, so the
   * battle speed setting (x1 / x2) needs no special case: the global anim time scale covers it.
   */
  private stride(v: View, u: Unit) {
    const m = this.meta(v, 'walk');
    const now = this.st.time;
    // (re)start the measurement after a pause in the walk (an action, a stun) instead of averaging across it
    if (!v.gait || now - v.gait.t > 0.25) v.gait = { x: u.x, y: u.y, t: now, v: v.gait?.v ?? -1, f: -1 };
    const g = v.gait;
    const dt = now - g.t;
    if (dt > 0) {
      const sp = Math.hypot(u.x - g.x, u.y - g.y) / dt;
      g.v = g.v < 0 ? sp : g.v + (sp - g.v) * Math.min(1, dt / 0.15);
      g.x = u.x; g.y = u.y; g.t = now;
    }
    if (g.v >= 0) v.spr.anims.timeScale = walkTimeScale(m, g.v);
    const f = (v.spr.anims.currentFrame?.index ?? 1) - 1;
    if (f !== g.f) {
      g.f = f;
      if (m.plant?.includes(f)) {
        // the striking foot lands about a quarter stride ahead of the pivot
        const reach = (m.stride ?? 40) / 4, big = u.boss;
        this.fx('fx', 'dust', u.x + u.face * reach * 0.8, u.y - (big ? 4 : 6), 0xffffff, big ? 1.5 : 0.9, u.face);
      }
    }
  }

  private play(v: View, anim: string, force = false, cfg?: { frameRate?: number; startFrame?: number }) {
    if (!force && v.anim === anim) return;
    v.anim = anim;
    if (anim !== 'walk') v.spr.anims.timeScale = 1; // only the walk is rate-matched to the ground speed
    const key = `${v.unit.sprite}:${anim}`;
    if (cfg) v.spr.play({ key, ...cfg });
    else v.spr.play(key);
  }

  private meta(v: View, anim: string) {
    return SPRITES[v.unit.sprite].anims[anim];
  }

  private hasAnim(v: View, anim: string) {
    return !!SPRITES[v.unit.sprite].anims[anim];
  }

  /** which animation performs a skill motion on this sprite (falls back to the basic attack) */
  private releaseAnim(v: View, motion: SkillMotion): string {
    switch (motion) {
      case 'leap': case 'power': return this.hasAnim(v, 'skill') ? 'skill' : 'attack';
      case 'cast': return this.hasAnim(v, 'cast') ? 'cast' : 'attack';
      case 'guard': return 'guard';
      case 'combo': return 'attack';
      default:
        if (!this.hasAnim(v, 'attack2')) return 'attack';
        v.alt = !v.alt;
        return v.alt ? 'attack' : 'attack2';
    }
  }

  /**
   * Wind-up body language, timed off the engine's wind-up so the contact frame lands on `strike`:
   * the frames before contact are stretched over the wind-up; ultimates and boss telegraphs hold
   * the power stance instead. Leaps lift the sprite (visual offset only) during airborne frames.
   */
  private windUp(v: View, e: Extract<BattleEvent, { t: 'cast' }>) {
    const sk = skillOf(v.unit, e.skill);
    const u = v.unit;
    const telegraphed = !e.ultimate && !!u.pattern && e.windup >= 1;
    // boss-kit pose (BossFx): stomp / roar / howl rows; a charge row crouches first, then the leap takes over
    // (a beast's bellow row is 'howl': the medusa and the black dragon roar with it)
    const want = sk.pose === 'roar' && !this.hasAnim(v, 'roar') ? 'howl' : sk.pose;
    const pose = telegraphed && want && this.hasAnim(v, want) ? want : undefined;
    if (pose === 'charge' && sk.leapTo) { this.chargeUp(v, e); return; }
    const rel = pose ?? this.releaseAnim(v, sk.anim);
    const hold = !pose && (e.ultimate || (telegraphed && sk.anim !== 'cast')) && this.hasAnim(v, 'ult') ? 'ult' : undefined;
    const m = this.meta(v, rel);
    const contact = m.contact ?? 0;
    v.act = { anim: rel, leap: false, skill: e.skill };
    v.leapArc = undefined;
    if (hold) this.play(v, hold, true, { frameRate: this.meta(v, hold).frames / Math.max(0.2, e.windup) });
    else if (contact > 0) this.play(v, rel, true, { frameRate: contact / Math.max(0.05, e.windup) });
    else if (pose) this.play(v, rel, true, { frameRate: m.frames / Math.max(0.2, e.windup) });
    else this.play(v, rel, true);
    v.lockUntil = this.st.time + e.windup + 0.1;
    const air = m.air ?? [];
    if (!hold && sk.anim === 'leap' && air.length && contact > 0) {
      v.act.leap = true;
      // crouch on frame 0, airborne from the take-off frame until the landing (= contact) frame
      const t0 = e.windup * air[0] / contact;
      const dur = Math.max(0.05, e.windup - t0);
      // high enough to read as a jump at x1 and still visible at x2/x3
      let H = u.boss ? 34 : 30, F = u.face * 3; // already at striking distance: jump up, not into the foe
      if (sk.leapTo) {
        // dive: the arc carries the body to beside its target (the engine moves it there on resolve)
        const tu = this.st.units.find(x => x.id === e.targets[0]);
        if (tu) { F = tu.x - u.face * 18 - u.x; H = 44 + Math.min(30, Math.abs(F) * 0.15); }
      }
      this.tweens.killTweensOf(v);
      v.ox = 0; v.oy = 0;
      v.leapArc = { t0: this.st.time + t0, dur, H, F };
    }
  }

  /** a leaping charge with a charge row: paw the ground for half the wind-up, then the usual leap */
  private chargeUp(v: View, e: Extract<BattleEvent, { t: 'cast' }>) {
    const half = e.windup * 0.5;
    this.play(v, 'charge', true, { frameRate: this.meta(v, 'charge').frames / Math.max(0.2, half) });
    v.act = { anim: 'charge', leap: false, skill: e.skill };
    v.lockUntil = this.st.time + e.windup + 0.1;
    const at = this.st.time + half;
    this.tweens.addCounter({ from: 0, to: 1, duration: half * 1000, onComplete: () => {
      if (!v.dead && v.act?.skill === e.skill && v.act.anim === 'charge' && Math.abs(this.st.time - at) < 0.5) this.windUp(v, { ...e, windup: Math.max(0.2, e.windup - half - (this.st.time - at)) });
    } });
  }

  /** `strike`: play the action from its contact frame at native speed */
  private release(v: View): { leap: boolean } | undefined {
    const a = v.act;
    if (!a) return undefined;
    v.act = undefined;
    const m = this.meta(v, a.anim);
    const c = m.contact ?? 0;
    this.play(v, a.anim, true, { startFrame: c });
    v.lockUntil = this.st.time + (m.frames - c) / m.fps;
    if (a.leap) {
      v.leapArc = undefined;
      v.oy = 0;
      const u = v.unit;
      this.fx('fx', 'dust', u.x + v.ox - 7, u.y - 6, 0xffffff, 1.1, -1);
      this.fx('fx', 'dust', u.x + v.ox + 7, u.y - 6, 0xffffff, 1.1);
      this.cameras.main.shake(70, 0.0025);
      this.tweens.killTweensOf(v);
      this.tweens.add({ targets: v, ox: 0, delay: 140, duration: 220, ease: 'Quad.easeInOut' });
    }
    if (a.skill === 'SK_DUAL_01' && this.hasAnim(v, 'attack2')) {
      this.time.delayedCall(90, () => { if (!v.dead) this.play(v, 'attack2', true, { startFrame: this.meta(v, 'attack2').contact ?? 0 }); });
    }
    return a;
  }

  /**
   * Magic circle under every unit. Knights: an ordered rune seal in the class's aura colour (from its
   * card); foes: a thorned, broken seal; bosses: a wide hexagram. Rarity makes a knight's circle larger
   * and brighter, Epic and above add a counter-rotating crown in the rarity colour (the motes circling a knight
   * and rising off its feet are its KnightAura). The circle flares while its owner acts.
   */
  private drawCircle(v: View) {
    const c = v.circle;
    if (!c) return;
    const u = v.unit, r = u.side === 'p' ? u.rarity ?? 0 : 0;
    if (v.dead) { c.box.setVisible(false); return; }
    const t = this.time.now / 1000, pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + u.slot * 1.7);
    const act = u.action ? 1 : 0;
    c.box.setPosition(Math.round(u.x + v.sx), Math.round(u.y + v.sy) + 1);
    const dir = u.side === 'p' ? 1 : -1, spin = t * (u.boss ? 0.25 : 0.5) * dir;
    const base = u.side === 'p' ? 0.5 + r * 0.05 : u.boss ? 0.75 : 0.5;
    c.seal.setRotation(spin).setDisplaySize(c.size, c.size).setAlpha(Math.min(1, base + pulse * 0.12 + act * 0.3));
    c.glow.setDisplaySize(c.size * 0.8, c.size * 0.8).setAlpha(Math.min(0.45, 0.1 + r * 0.025 + pulse * 0.05 + act * 0.15));
    c.crown?.setRotation(-spin * 1.6).setDisplaySize(c.size * 1.22, c.size * 1.22).setAlpha(Math.min(1, 0.55 + (r - 3) * 0.1 + pulse * 0.15));
  }

  /**
   * Gear aura (presentation only, from Unit.gearFx): a weapon +3 glows faintly in the weapon's quality
   * colour, +5 glows clearly and sheds sparkles; a full set at +3 draws a thin ring aura, at +5 a full
   * body aura with light streaks rising from the ground; a divine (red) weapon always sheds embers.
   */
  private spawnGear(v: View) {
    const g = v.unit.side === 'p' || this.st.mirror ? v.unit.gearFx : undefined;
    if (!g) return;
    const ADD = Phaser.BlendModes.ADD;
    const col = g.wQuality <= 0 ? 0xe6ecff : QUALITY_COL[g.wQuality] ?? 0xe6ecff;
    const set = g.setFull ? g.setMin : -1;
    // crisp pieces only (CrispTex.ts): nothing soft is laid over the body
    const img = (key: string, tint: number) => { const o = this.add.image(0, 0, key).setBlendMode(ADD).setTint(tint).setTintMode(Phaser.TintModes.OVERLAY); this.world.add(o); return o; };
    v.gear = {
      col, sparkT: 0, streakT: 0, emberT: 0,
      glow: g.wPlus >= 3 ? img('x_ring', col) : undefined,   // a ring of light on the floor in the weapon's colour
      hand: g.wPlus >= 3 ? img('x_spark', col) : undefined,  // a small turning glint on the weapon hand
      body: set >= 5 ? img('x_auraring', SET_COL) : undefined, // flame tongues rising behind the body
      ring: set >= 3 ? img('x_ring', SET_COL) : undefined,
    };
  }

  /** an enraged boss's aura (presentation only, while Unit.enraged): crisp flame tongues rising behind the body,
   *  a pulsing ring on the floor and embers drifting up, all in rage red */
  private drawRage(v: View) {
    const u = v.unit;
    if (!u.boss || !u.enraged) return;
    if (!v.rage) {
      const img = (key: string) => { const o = this.add.image(0, 0, key).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3a2a).setTintMode(Phaser.TintModes.OVERLAY); this.world.add(o); return o; };
      v.rage = { body: img('x_auraring'), ring: img('x_ring'), t: 0 };
    }
    const r = v.rage, vis = !v.dead && v.spr.visible && !(u.egg && u.egg.time > 0);
    r.body.setVisible(vis); r.ring.setVisible(vis);
    if (!vis) return;
    const t = this.time.now / 1000, pulse = 0.5 + 0.5 * Math.sin(t * 5.5);
    const x = v.spr.x, feet = v.spr.y, d = v.spr.depth, w = Math.max(60, u.bw * 3.4);
    r.body.setOrigin(0.5, 1).setPosition(x, feet + 4).setDisplaySize(w, w * 0.95 + pulse * 10).setAlpha(0.55 + pulse * 0.3).setDepth(d - 0.04);
    r.ring.setPosition(x, feet).setDisplaySize(w * 1.25, w * 0.42).setAlpha(0.5 + pulse * 0.35).setDepth(d - 0.05);
    if (this.time.now < r.t) return;
    r.t = this.time.now + 110;
    const px = x + (Math.random() - 0.5) * w * 0.8, py = feet - 6 - Math.random() * 30;
    const m = this.add.image(px, py, 'x_tongue').setBlendMode(Phaser.BlendModes.ADD).setTint(Math.random() < 0.5 ? 0xff3a2a : 0xffa040)
      .setTintMode(Phaser.TintModes.OVERLAY).setDisplaySize(5, 10).setAlpha(0.95).setDepth(d + 0.02);
    this.world.add(m);
    this.tweens.add({ targets: m, y: py - 40 - Math.random() * 30, alpha: 0, duration: 700, onComplete: () => m.destroy() });
  }

  private drawGear(v: View) {
    const gr = v.gear, g = v.unit.gearFx;
    if (!gr || !g) return;
    const parts = [gr.glow, gr.hand, gr.ring, gr.body];
    if (v.dead || !v.spr.visible) { for (const o of parts) o?.setVisible(false); return; }
    const u = v.unit, t = this.time.now / 1000, pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + u.slot);
    const x = v.spr.x, feet = v.spr.y, cy = feet - 17, d = v.spr.depth;
    const w2 = g.wPlus >= 5;
    gr.glow?.setPosition(x, feet).setDisplaySize(w2 ? 34 : 28, w2 ? 11 : 9).setAlpha((w2 ? 0.75 : 0.5) + pulse * 0.2).setDepth(d - 0.05);
    gr.hand?.setPosition(x + u.face * 9, cy + 4).setDisplaySize(w2 ? 11 : 8, w2 ? 11 : 8).setRotation(t * 1.5).setAlpha((w2 ? 0.85 : 0.65) + pulse * 0.15).setDepth(d + 0.03);
    gr.body?.setOrigin(0.5, 1).setPosition(x, feet + 3).setDisplaySize(40, 30 + pulse * 4).setAlpha(0.55 + pulse * 0.2).setDepth(d - 0.04);
    gr.ring?.setPosition(x, cy - 1).setDisplaySize(g.setMin >= 5 ? 38 : 32, g.setMin >= 5 ? 54 : 46).setAlpha((g.setMin >= 5 ? 0.4 : 0.25) + pulse * 0.12).setDepth(d - 0.02);
    const spawn = (key: string, px: number, py: number, tint: number, w: number, h: number, a: number, dy: number, dx: number, ms: number, depth: number) => {
      const m = this.add.image(px, py, key).setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setDisplaySize(w, h).setAlpha(a).setDepth(depth);
      this.world.add(m);
      this.tweens.add({ targets: m, y: py - dy, x: px + dx, alpha: 0, duration: ms, onComplete: () => m.destroy() });
    };
    // a few particles at a time: one spawn per effect per interval, short lives
    if (w2 && t >= gr.sparkT) {
      gr.sparkT = t + 0.45;
      spawn('g_star', x + u.face * 4 + Phaser.Math.Between(-9, 9), cy + Phaser.Math.Between(-10, 8), gr.col, 7, 7, 0.95, 14, Phaser.Math.Between(-4, 4), 800, d - 0.01);
    }
    if (g.setFull && g.setMin >= 5 && t >= gr.streakT) {
      gr.streakT = t + 0.32;
      spawn('g_streak', x + Phaser.Math.Between(-12, 12), feet - 4, SET_COL, 18, 3, 0.8, 30, 0, 900, d - 0.05);
    }
    if (g.wQuality >= 5 && t >= gr.emberT) {
      gr.emberT = t + 0.15;
      spawn('x_mote', x + u.face * 7 + Phaser.Math.Between(-4, 4), cy + Phaser.Math.Between(-2, 8), Phaser.Math.RND.pick([0xff3a1a, 0xff6a20, 0xff2040]), 5, 7, 1, Phaser.Math.Between(18, 28), Phaser.Math.Between(-6, 6), 950, d + 0.02);
    }
  }

  private fxu(id: string): FxUnit | undefined {
    const u = this.st.units.find(x => x.id === id);
    const v = this.views.get(id);
    return u ? { x: u.x + (v?.ox ?? 0) + (v?.sx ?? 0), y: u.y + (v?.sy ?? 0), face: u.face, boss: u.boss, side: u.side as 'p' | 'e' } : undefined;
  }

  /** where a unit is drawn (simulation position + the crowd-spreading offset), world px */
  private dx(v: View) { return v.unit.x + v.sx; }
  private dy(v: View) { return v.unit.y + v.sy; }

  /** world -> UI-camera coordinates (the world camera pans and zooms to frame the fight) */
  private scr(x: number, y: number): [number, number] {
    const cam = this.cameras.main, wv = cam.worldView;
    if (!wv.width) return [x * ZOOM, y * ZOOM];
    return [(x - wv.x) * cam.zoom, (y - wv.y) * cam.zoom];
  }

  /**
   * Presentation only: units whose bodies would be drawn on top of each other (a front line around a
   * boss, a brood of minions, summons) are spread into depth rows (layout.ts spreadTargets), eased in /
   * out. The simulation positions are only read (copied), never written.
   */
  private declutter() {
    const vs = [...this.views.values()].filter(v => !v.dead && v.unit.alive);
    const want = spreadTargets(vs.map(v => ({ id: v.unit.id, x: v.unit.x, y: v.unit.y, boss: v.unit.boss, bw: v.unit.bw, side: v.unit.side })));
    for (const v of this.views.values()) {
      const w = want.get(v.unit.id);
      v.sx += ((w?.ox ?? 0) - v.sx) * 0.14;
      v.sy += ((w?.oy ?? 0) - v.sy) * 0.14;
      v.over = w?.over;
    }
  }

  /** Per-frame: sprites follow simulation positions; pick idle / run / action anims. */
  private sync() {
    this.bars.clear();
    this.shadows.clear();
    this.declutter();
    for (const v of this.views.values()) {
      const u = v.unit = this.st.units.find(x => x.id === v.unit.id)!;
      const meta = SPRITES[u.sprite];
      const ox = meta.pivot[0] / meta.cell;
      // art faces right; flip when facing left
      const flip = u.face < 0;
      v.spr.setFlipX(flip).setOrigin(flip ? 1 - ox : ox, meta.pivot[1] / meta.cell);
      if (v.leapArc) {
        const a = v.leapArc, k = Phaser.Math.Clamp((this.st.time - a.t0) / a.dur, 0, 1);
        v.ox = a.F * k; v.oy = -a.H * 4 * k * (1 - k);
        if (k >= 1) v.leapArc = undefined;
      }
      // depth follows the feet (not the jump); the unit mid-action draws over a foe on the same line
      // (a unit hidden behind a boss's body is drawn just over that boss, keeping its order among the others)
      const feet = v.over !== undefined ? v.over + 0.6 + (u.y + v.sy) / 1000 : u.y + v.sy;
      v.spr.setPosition(Math.round(u.x + v.ox + v.sx), Math.round(u.y + v.oy + v.sy)).setDepth(feet + (v.oy < -4 ? 16 : u.action ? 0.5 : 0)); // airborne: over neighbours
      // the owner's painted bosses (b_new*, core/roster.ts) idle with a few pixels of motion: a slow breath (a little taller, a little wider)
      // and a bob, so a standing figure never freezes; drawing only
      if (u.sprite.startsWith('b_new') && u.look && !v.dead && !u.action && !u.moving) {
        const ph = (u.id.charCodeAt(u.id.length - 1) % 7) * 0.9, k = Math.sin(this.time.now / 1000 * 2.4 + ph);
        const s = u.look.scale * sheetScale(u.sprite);
        v.spr.setScale(s * (1 - 0.006 * k), s * (1 + 0.016 * k)).setY(Math.round(u.y + v.oy + v.sy - 1.5 * (k + 1) / 2));
      } else if (u.sprite.startsWith('b_new') && u.look && !v.dead) v.spr.setScale(u.look.scale * sheetScale(u.sprite));
      // a creature: bob / hover, lunge and squash, the rise out of its circle, see-through body and rim
      if (v.cr) crApply(v.cr, v.spr, this.time.now / 1000, u.moving && !v.dead, 1, u.face);
      this.drawCircle(v);
      this.drawGear(v);
      this.drawRage(v);
      v.aura?.update(this.time.now / 1000, { x: v.spr.x, y: v.spr.y, h: u.boss ? 68 : SPRITES[u.sprite].res ? 56 : 44, depth: v.spr.depth,
        visible: !v.dead && v.spr.visible && !u.buffs?.some(b => b.id === 'stone') && !(u.egg && u.egg.time > 0) });
      v.tele?.follow(this.dx(v) + v.ox, this.dy(v));
      if (v.dead) continue;
      // ground shadow (shrinks while airborne)
      const gx = u.x + v.ox + v.sx, gy = u.y + v.sy, air = Phaser.Math.Clamp(1 + v.oy / 50, 0.45, 1);
      const w = u.boss ? Math.max(34, u.bw * 1.7) : 20;
      this.shadows.fillStyle(0x000000, 0.35 * air).fillEllipse(gx, gy + 1, w * air, 5 * air);
      // stone form: the body freezes grey in whatever pose it was in
      const stone = !!u.buffs?.some(b => b.id === 'stone');
      if (stone !== !!v.stone) {
        v.stone = stone;
        if (stone) { v.spr.anims.pause(); v.baseTint = 0x9a98a8; v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(v.baseTint); }
        else { v.spr.anims.resume(); this.resetTint(v); }
      }
      if (stone) { if (!u.boss) this.drawBars(u, v.sx, v.sy); continue; }
      // freeze (PvP spell rider): the body stops in its pose, tinted ice-blue, until the status ends
      const frozen = u.statuses.some(x => x.id === 'freeze');
      if (frozen !== !!v.frozen) {
        v.frozen = frozen;
        if (frozen) { v.spr.anims.pause(); v.baseTint = 0x8fd8ff; v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(v.baseTint); }
        else { v.spr.anims.resume(); this.resetTint(v); }
      }
      // phoenix egg: the body curls up still, ember-dark, until it hatches (the egg flames come from the gimmick)
      const egg = !!(u.egg && u.egg.time > 0);
      if (egg !== !!v.egged) {
        v.egged = egg;
        if (egg) { this.play(v, 'hit'); v.spr.anims.pause(); v.baseTint = 0xc0602a; v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(v.baseTint); }
        else { v.spr.anims.resume(); this.resetTint(v); }
      }
      if (egg) { v.egg?.setPosition(Math.round(u.x), Math.round(u.y + 4)); continue; }
      if (!u.action && this.st.time >= v.lockUntil) {
        if (v.act) { // the action was cancelled (stun, target gone): settle back
          v.act = undefined; v.leapArc = undefined;
          this.nudge(v, 0, 0, 120, 0, false);
        }
        if (u.moving) {
          this.play(v, 'walk');
          this.stride(v, u);
        } else { this.play(v, 'idle'); v.gait = undefined; }
      }
      if (!u.boss) this.drawBars(u, v.sx, v.sy);
    }
    this.kit.follow(id => this.kpos(id));
    // projectiles follow sim time
    this.projs = this.projs.filter(p => {
      const alive = this.st.projectiles.some(q => q.id === p.id);
      const tgt = this.st.units.find(x => x.id === p.to)!;
      const tv = this.views.get(p.to);
      const k = Math.min(1, (this.st.time - p.start) / p.dur);
      const tx = tgt.x + (tv?.sx ?? 0), ty = tgt.y + (tv?.sy ?? 0) - (tgt.boss ? 34 : 22);
      const x = p.from[0] + (tx - p.from[0]) * k;
      const y = p.from[1] + (ty - p.from[1]) * k - Math.sin(k * Math.PI) * 10;
      p.obj.setRotation(Math.atan2(y - p.obj.y, x - p.obj.x) || p.obj.rotation);
      p.obj.setPosition(x, y);
      if (!alive) { p.done(); return false; }
      return true;
    });
  }

  /**
   * The arena is authored for exactly 640x360 at x2, so the battle camera stays at integer zoom:
   * the whole fight is always in view, and an ultimate cuts (no zoom tween) to x3 on the caster
   * for its stance, then cuts back. Integer scales keep every pixel square and steady.
   */
  private frameCamera(_deltaMs: number) {
    const cam = this.cameras?.main;
    if (!cam || !this.sys.isActive()) return; // scene shutting down
    const f = this.camFocus && this.time.now < this.camFocus.until ? this.camFocus : undefined;
    const z = f ? ZOOM_FOCUS : ZOOM;
    if (cam.zoom !== z) cam.setZoom(z);
    const hw = 320 * ZOOM / z, hh = 180 * ZOOM / z;
    this.camX = Math.round(Phaser.Math.Clamp(f ? f.x : 320, hw, 640 - hw));
    this.camY = Math.round(Phaser.Math.Clamp(f ? f.y : 180, hh, 360 - hh));
    cam.centerOn(this.camX, this.camY);
  }

  /**
   * Small overhead bars (world px). Bosses have their plate in the HUD and knights their card, so a
   * knight only keeps a slim HP line here (for finding it in the crowd); foes and summons keep HP and
   * status pips, plus the blood-contract strip.
   */
  private drawBars(u: Unit, ox = 0, oy = 0) {
    const g = this.bars;
    const carded = !u.minion && (u.side === 'p' || this.st.mirror);
    const w = carded ? 18 : 20, hh = carded ? 2 : 3;
    const x = Math.round(u.x + ox - w / 2);
    const tall = SPRITES[u.sprite]?.tall; // the older foes and minions: just over the head, a wolf's lower than a golem's
    const y = Math.round(u.y + oy - (carded || !tall ? 60 : tall * (u.look?.scale ?? 1) + 6));
    g.fillStyle(0x0d0a12).fillRect(x - 1, y - 1, w + 2, hh + 2);
    const pct = Math.max(0, u.hp / u.maxHp);
    const foe = u.side === 'e' && !this.st.mirror;
    const col = u.side === 'e' ? 0xc8394a : u.minion ? 0x6ad8c0 : pct > 0.5 ? 0x5fcf6a : pct > 0.25 ? 0xe0b040 : 0xe04a3a;
    g.fillStyle(0x3a2030).fillRect(x, y, w, hh);
    g.fillStyle(col).fillRect(x, y, Math.ceil(w * pct), hh);
    if (u.barrier > 0) g.fillStyle(0x7ff3ff).fillRect(x, y, Math.min(w, Math.ceil(w * u.barrier / u.maxHp)), 1);
    if (u.pledge) {
      // blood contract countdown: the crimson strip runs out as the contract comes due
      g.fillStyle(0x0d0a12).fillRect(x - 1, y - 5, w + 2, 3);
      g.fillStyle(0xff2a48).fillRect(x, y - 4, Math.ceil(w * Math.min(1, u.pledge.time / 8)), 1);
    }
    if (u.deathsDoor) g.fillStyle(0xff3040).fillRect(x - 4, y - 1, 2, hh + 2);
    if (carded || !foe && !u.minion) return;
    let sx = x;
    for (const s of u.statuses.slice(0, 4)) {
      g.fillStyle(0x0d0a12).fillRect(sx, y - 5, 4, 4);
      g.fillStyle(STATUS_COL[s.id] ?? 0xffffff).fillRect(sx + 1, y - 4, 2, 2);
      sx += 5;
    }
  }

  // ------------------------------------------------------------------ events -> juice
  private handle(e: BattleEvent) {
    const v = 'unit' in e && e.unit ? this.views.get(e.unit) : undefined;
    switch (e.t) {
      case 'cast': {
        if (!v) return;
        const sk = skillOf(v.unit, e.skill);
        const u = v.unit;
        this.windUp(v, e);
        // a spell sounds like its element (fire, ice, lightning ...) when it has one; an ultimate keeps its sting on top
        const el = isSpell(sk) ? spellElement(u, sk) : undefined;
        if (e.ultimate) { audio.play('ultimate'); if (el) audio.spell(el, 0.12, 0.8); }
        else if (el) audio.spell(el, 0, 0.7);
        else if (sk.fx === 'rune') audio.play('magic', 0, 0.6);
        else if (sk.fx === 'holy') audio.play('holy', 0, 0.6);
        const kk = this.kitOf(u, e.skill);
        if (e.ultimate) {
          this.ultimateCutIn(v, sk.nameTh ?? SKILL_TH[e.skill] ?? sk.name, sk.name);
          if (kk?.k.ult) {
            const ts = e.targets.map(id => this.st.units.find(x => x.id === id)).filter((x): x is Unit => !!x);
            const c: [number, number] | undefined = ts.length ? [ts.reduce((a, t) => a + t.x, 0) / ts.length, ts.reduce((a, t) => a + t.y, 0) / ts.length] : undefined;
            this.kit.styled(this.kitLook(u, kk), () => this.kit.ult(kk.fam, { x: this.dx(v), y: this.dy(v), face: u.face, boss: u.boss }, e.windup * 1000, sk.target.startsWith('enemy') ? c : undefined));
          } else this.summon(v, e.skill, e.targets, e.windup * 1000);
        }
        else if (!e.skill.startsWith('BASIC') && !e.skill.startsWith('CB_') && e.skill !== 'E_BACKSHOT' && e.skill !== 'E_SPORE_BOLT') this.callout(v, e.skill);
        // a summoner's legend forms over the ultimate's wind-up (scenes/Creatures.ts)
        const lg = e.ultimate ? legendOf(sk) : undefined;
        if (lg) this.legends.cast(u.id, lg, this.legends.stage(lg, { x: this.dx(v), y: this.dy(v) }, u.face, e.targets.map(id => this.views.get(id)).filter((t): t is View => !!t).map(t => ({ x: this.dx(t), y: this.dy(t) }))), u.face, e.windup * 1000);
        const allySkill = sk.target.startsWith('ally');
        if (e.ultimate) { if (u.side === 'p' && ULT_SHOUT[u.defId]) this.say(v, ULT_SHOUT[u.defId], true); }
        else if (!e.skill.startsWith('BASIC') && u.side === 'p') {
          if (allySkill) this.bark(v, sk.fx === 'shield' ? (sk.target === 'ally_all' ? 'buff' : 'guard') : 'heal', 0.6);
          else this.bark(v, 'attack', 0.3);
        }
        // wind-up pose: melee pulls back before the swing, casters rise slightly
        if (!allySkill && u.melee && !u.pattern && (sk.anim === 'attack' || sk.anim === 'combo')) this.nudge(v, -u.face * (e.skill.startsWith('BASIC') ? 2 : 4), 0, Math.max(60, e.windup * 700), 0, false);
        else if (sk.anim === 'guard' && !e.ultimate) {
          // the guardian steps toward the ally it is covering (and back), shield first
          const tv = this.views.get(e.targets[0]);
          if (tv && tv !== v) this.nudge(v, Phaser.Math.Clamp(this.dx(tv) - this.dx(v), -14, 14), Phaser.Math.Clamp(this.dy(tv) - this.dy(v), -8, 8), Math.max(80, e.windup * 900), 320);
        }
        else if (sk.fx === 'rune' || sk.fx === 'holy') this.nudge(v, 0, -3, 120, 260);
        const sg = this.sigSkill(u, e.skill);
        if (sg && e.ultimate) {
          const ts = e.targets.map(id => this.st.units.find(x => x.id === id)).filter((x): x is Unit => !!x);
          const c: [number, number] | undefined = ts.length && sk.target.startsWith('enemy') ? [ts.reduce((a, t) => a + t.x, 0) / ts.length, ts.reduce((a, t) => a + t.y, 0) / ts.length] : undefined;
          this.sig.ult(u.defId, e.skill, u.id, e.windup * 1000, c);
        } else if (sg) this.sig.cast(u.defId, e.skill, u.id, e.windup * 1000);
        if (kk?.k.cast && !e.ultimate) {
          // cast part on the caster during the wind-up
          const p = this.kpos(u.id)!;
          this.kit.styled(this.kitLook(u, kk), () => {
            if (kk.k.cast === 'bless') this.kit.bless(kk.fam, p, Math.max(300, e.windup * 1000 + 200));
            else if (kk.k.cast === 'guard') { this.kit.guard(kk.fam, u.id, p, e.windup * 1000 + 300); }
            else this.kit.bind(kk.fam, u.id, p, e.windup * 1000 + 250, 'cast');
          });
        }
        if (kk && !e.ultimate) {
          if (kk.sk.fx === 'rune' || kk.sk.fx === 'dark') this.vfx.runes(this.dx(v), this.dy(v), KIT_PAL[kk.fam].a, 14, 500, 1.2);
        } else if (!e.ultimate) {
          const tg = e.targets.map(id => this.fxu(id)).filter((x): x is FxUnit => !!x);
          const own = !e.skill.startsWith('BASIC') && this.skillFx.windup(e.skill, this.fxu(u.id)!, tg, e.windup * 1000);
          if (!own && sk.fx === 'rune') this.vfx.runes(this.dx(v), this.dy(v), COL.arcane, 14, 500, 1.2);
          if (!own && sk.fx === 'holy') this.vfx.burst(this.dx(v), this.dy(v) - 10, { n: 5, tint: [COL.gold, 0xffffff], speed: [10, 30], angle: [250, 290], gravity: -100, life: [300, 500], spread: 6, scale: [0.35, 0] });
        }
        break;
      }
      case 'telegraph': {
        const tv = this.views.get(e.target);
        if (!v || !tv) return;
        this.bossFx.telegraph(e);
        if (e.hop) this.windUp(v, { t: 'cast', unit: e.unit, skill: e.skill, targets: [e.target], ultimate: false, windup: e.dur });
        audio.play('telegraph');
        this.float(v, `⚠ ${SKILL_TH[e.skill] ?? SKILLS[e.skill].name}`, '#ff6a5a', 20);
        if (v.unit.boss) this.bark(v, 'bossTaunt', 0.7);
        this.time.delayedCall(350, () => this.sayAny('p', 'warn', 0.8));
        const t = this.add.sprite(this.dx(tv), this.dy(tv) + 2, 'fxl').setDepth(-4).setOrigin(0.5, 50 / 64);
        this.world.add(t);
        t.play({ key: 'fxl:telegraph', repeat: -1 });
        this.time.delayedCall(e.dur * 1000 / this.speed, () => t.destroy());
        this.vfx.runes(this.dx(tv), this.dy(tv), COL.red, 30, e.dur * 1000, -1, undefined, 'c');
        // the caster's own aura: a thorned rune circle that fills as the wind-up runs, flame tongues rising
        // around the silhouette (behind it), a crisp flash on release (Vfx.telegraph)
        v.tele?.stop();
        v.tele = this.vfx.telegraph(this.dx(v), this.dy(v), v.unit.boss ? this.bossCol(v.unit) : FOE_COL[v.unit.defId] ?? COL.red, e.dur * 1000, v.unit.boss ? 1 : 0.6, bossSigilKey(v.unit.defId));
        v.baseTint = 0xff8a7a; v.spr.setTint(v.baseTint);
        this.time.delayedCall(e.dur * 1000 / this.speed, () => { this.resetTint(v); });
        break;
      }
      case 'dash':
        if (!v) return;
        audio.play('dash');
        for (let i = 0; i < 5; i++) {
          const x = e.fromX + (e.toX - e.fromX) * (i / 5);
          const ghost = this.add.sprite(x, this.dy(v), v.unit.sprite, v.spr.frame.name).setAlpha(0.45 - i * 0.07)
            .setFlipX(v.spr.flipX).setOrigin(v.spr.originX, v.spr.originY).setScale(v.spr.scaleX, v.spr.scaleY).setTint(0xff4a4a).setDepth(this.dy(v) - 1);
          this.world.add(ghost);
          this.tweens.add({ targets: ghost, alpha: 0, duration: 300, onComplete: () => ghost.destroy() });
          this.fx('fx', 'dust', x, this.dy(v) - 6, 0xffffff, 1.3);
          this.vfx.burst(x, this.dy(v) - 8, { tex: 'tongue', n: 3, tint: [COL.red, 0xff9a5a], speed: [10, 40], angle: [250, 290], life: [200, 450], scale: [0.45, 0.1] });
        }
        this.vfx.ring(e.toX, this.dy(v), COL.red, 60, 400);
        this.vfx.shock(e.toX, this.dy(v) - 30, COL.red, 40, 300);
        this.cameras.main.shake(160, 0.008);
        break;
      case 'strike': {
        if (!v) return;
        const sk = skillOf(v.unit, e.skill);
        if (v.cr) crStrike(this, v.cr);
        const done = this.release(v);
        const kk = this.kitOf(v.unit, e.skill);
        const sg = this.sigSkill(v.unit, e.skill);
        if (sg?.kind === 'attack' && v.unit.melee) this.sig.travel(v.unit.defId, e.skill, v.unit.id, e.targets);
        if (sg?.kind === 'attack' && !sk.effects.some(x => x.kind === 'damage')) this.sig.land(v.unit.defId, e.skill, v.unit.id, e.targets, v.unit.melee ? TRAVEL_MS : 60);
        else if (sg && sg.kind !== 'attack') this.sig.support(v.unit.defId, e.skill, v.unit.id, e.targets);
        if (kk) {
          this.kit.styled(this.kitLook(v.unit, kk), () => this.kitStrike(v, kk, e.targets));
          this.branch.strike(v.unit.defId, kk.fam, sk, v.unit.id, e.targets, v.unit.melee, !!this.init0.preview);
          if (sk.target.startsWith('enemy') && v.unit.melee) {
            if (!done?.leap) this.nudge(v, v.unit.face * 8, 0, 60, 220);
            this.afterimage(v, 2);
            if (sk.fx === 'rune') audio.spell(spellElement(v.unit, sk), 0, 0.9); else audio.play(sk.fx === 'dark' ? 'magic' : 'heavy', 0, 0.9);
          }
          break;
        }
        if (sk.ultimate) break; // summons handle their own impact
        const basic = e.skill.startsWith('BASIC') || e.skill.startsWith('CB_') || e.skill === 'E_BACKSHOT' || e.skill === 'E_SPORE_BOLT';
        const tg = e.targets.map(id => this.fxu(id)).filter((x): x is FxUnit => !!x);
        // every non-basic skill has its own look (SkillFx); the generic effects below are the fallback
        const own = !basic && (this.bossFx.strike(e.skill, this.fxu(v.unit.id)!, tg) || this.skillFx.strike(e.skill, this.fxu(v.unit.id)!, tg));
        if (sk.target.startsWith('ally')) {
          // support link: light flows from the caster to everyone it helps
          const c = sk.fx === 'shield' ? COL.holy : COL.heal;
          for (const id of e.targets) {
            const tv = this.views.get(id);
            if (tv && tv !== v) this.link(this.dx(v), this.dy(v) - 26, this.dx(tv), this.dy(tv) - 22, c, own ? 4 : 6);
          }
          if (!own) this.vfx.ring(this.dx(v), this.dy(v), c, 28, 360);
        }
        if (!v.unit.melee && sk.target.startsWith('enemy')) break; // projectiles handle ranged
        if (sk.target.startsWith('enemy') && v.unit.melee) {
          // lunge into the hit, then settle back
          const big = !basic;
          if (!done?.leap) this.nudge(v, v.unit.face * (big ? 8 : 5), 0, 60, big ? 220 : 150);
          if (big && !v.unit.pattern) this.afterimage(v, 2);
        }
        if (own) break;
        const enemySide = v.unit.side === 'e';
        audio.play(sk.fx === 'bite' ? 'bite' : sk.fx === 'heavy' || sk.fx === 'dark' ? 'heavy' : sk.fx === 'poison' ? 'poison'
          : sk.fx === 'holy' ? 'holy' : sk.fx === 'shield' ? 'barrier' : 'slash', 0, enemySide ? 0.8 : 1);
        for (const id of e.targets) {
          const tv = this.views.get(id);
          if (!tv) continue;
          const tu = tv.unit;
          const hy = tu.y - (tu.boss ? 34 : 22);
          const f = v.unit.face;
          const cx = tu.x - f * (tu.boss ? 12 : 6); // contact point: the side of the body facing the attacker
          if (sk.fx === 'holy') { this.vfx.beam(tu.x, tu.y, COL.holy, 90, 0.7, 500); }
          else if (sk.fx === 'shield') { this.vfx.shock(tu.x, tu.y - 20, COL.holy, 20, 280); }
          else if (sk.fx === 'poison') { this.vfx.ring(tu.x, tu.y, COL.poison, 26, 380); this.vfx.flare(tu.x, hy, COL.poison, 0.4, 260); }
          else if (sk.fx === 'bite') this.vfx.claw(cx, hy, COL.blood, 0.7, f);
          // basic swings: a light, small trail at the contact point so skills stand out
          else this.vfx.slash(cx, hy, enemySide ? 0xff9a7a : COL.steel, tu.boss ? 0.75 : 0.6, f, 0.1 * (tu.y % 3 - 1), 180);
        }
        break;
      }
      case 'proj': {
        if (!v) return;
        const sk = skillOf(v.unit, e.skill);
        const runeBasic = e.skill === 'BASIC_RANGED' && RUNE_BASIC.has(v.unit.sprite);
        const kind = sk.fx === 'rune' ? 'rune' : sk.fx === 'poison' ? 'poison' : sk.fx === 'holy' || e.skill === 'SK_BOW_01' || runeBasic ? 'gold' : 'arrow';
        const from: [number, number] = [this.dx(v) + v.unit.face * 12, this.dy(v) - 30];
        if (kind === 'rune' || runeBasic) audio.spell(spellElement(v.unit, sk), 0, 0.7); else audio.play(kind === 'poison' ? 'poison' : 'bow', 0, 0.7);
        this.nudge(v, -v.unit.face * 3, 0, 50, 180);
        this.vfx.flare(from[0], from[1], runeBasic ? 0xffc850 : skillCol(e.skill) ?? COL.steel, e.skill.startsWith('BASIC') ? 0.22 : 0.35, 140);
        const kp = this.kitOf(v.unit, e.skill);
        const sp = this.sigSkill(v.unit, e.skill);
        const pr = kp?.k.travel ? this.kit.styled(this.kitLook(v.unit, kp), () => this.kit.projectile(kp.fam, from[0], from[1], kp.sk.ultimate ? 1.3 : 1))
          : this.skillFx.projectile(e.skill, from[0], from[1]) ?? this.vfx.projectile(kind, from[0], from[1]);
        // the knight's travel shape rides the projectile (it ends with it)
        const spDone = sp ? this.sig.ride(v.unit.defId, e.skill, v.unit.id, pr.obj, e.target, e.dur * 1000) : undefined;
        this.projs.push({ id: e.id, obj: pr.obj, done: spDone ? () => { spDone(); pr.done(); } : pr.done, from, to: e.target, start: this.st.time, dur: e.dur });
        if (kp) this.branch.proj(v.unit.defId, kp.fam, kp.sk, v.unit.id, e.target, from, e.dur * 1000, this.projs.filter(q => q.start === this.st.time).length - 1, !!this.init0.preview);
        break;
      }
      case 'damage': {
        if (!v) return;
        const u = v.unit;
        const hy = this.dy(v) - (u.boss ? 34 : 22);
        if (e.dot === 'doom') {
          // the doom mark runs out: one big amber blow out of nowhere
          this.number(v, e.amount, 'white', { tint: STATUS_COL.doom, dir: 0 });
          this.vfx.hit(this.dx(v), hy, STATUS_COL.doom, true, false, u.boss ? 1.3 : 1, 0);
          this.vfx.star(this.dx(v), hy, STATUS_COL.doom, 0.7, 260);
          return;
        }
        if (e.dot) {
          this.number(v, e.amount, 'white', { tint: e.dot === 'poison' ? 0x9cf06a : 0xff9a50, small: true, dir: 0 });
          this.vfx.burst(this.dx(v), hy, { tex: 'orb', n: 5, tint: e.dot === 'poison' ? COL.poison : COL.fire, speed: [10, 30], angle: [250, 290], gravity: -60, life: [300, 600], spread: 8, scale: [0.5, 0] });
          return;
        }
        const src = this.views.get(e.source);
        const sk = e.skill ? (src ? skillOf(src.unit, e.skill) : SKILLS[e.skill]) : undefined;
        const tint = !sk ? COL.white : SKILL_COL[sk.id] && !sk.ultimate ? SKILL_COL[sk.id] : sk.fx === 'rune' ? COL.arcane : sk.fx === 'dark' ? COL.blood : sk.fx === 'heavy' || sk.ultimate ? COL.gold
          : sk.fx === 'bite' ? COL.red : sk.fx === 'poison' ? COL.poison : src?.unit.side === 'e' ? 0xffa080 : COL.steel;
        // spark at the contact point (side of the body facing the source), sized to the struck unit
        const dir = src ? Math.sign(this.dx(v) - this.dx(src)) || 1 : 0;
        const ranged = !!src && !src.unit.melee && !!sk && !sk.ultimate;
        const kd = src ? this.kitOf(src.unit, e.skill) : undefined;
        if (kd) {
          // the kit's hit part lands on each target (bigger on bosses and for ultimates)
          this.kitMark.set(u.id, kd.fam);
          const cx = this.dx(v) - dir * (u.boss ? 12 : 6), size = (u.boss ? 1.5 : 1) * (sk?.ultimate ? 1.25 : 1);
          this.kit.styled(this.kitLook(src!.unit, kd), () => {
            if (kd.k.hit === 'bind') { this.kit.bind(kd.fam, u.id, this.kpos(u.id) ?? { x: this.dx(v), y: this.dy(v), face: u.face }, 700, 'hit'); this.kit.burst(kd.fam, cx, hy, size * 0.55, 240, dir < 0 ? -1 : 1); }
            else this.kit.burst(kd.fam, cx, hy, size, 320, dir < 0 ? -1 : 1);
          });
          if (e.crit) this.vfx.star(cx, hy, 0xfff2b0, 0.45, 220);
          if (sk) this.branch.hit(src!.unit.defId, kd.fam, sk, src!.unit.id, u.id, !!this.init0.preview);
        } else if (!(ranged && this.skillFx.arrive(e.skill!, this.fxu(u.id)!, this.fxu(src!.unit.id)!)))
          this.vfx.hit(this.dx(v) - dir * (u.boss ? 12 : 6), hy, tint, !!e.heavy || !!sk?.ultimate, !!e.crit, u.boss ? 1.3 : 1, dir);
        if (src && e.skill && this.sigSkill(src.unit, e.skill)) this.sig.hit(src.unit.defId, e.skill, src.unit.id, u.id, { crit: e.crit });
        if (e.absorbed) this.kit.pulse(u.id);
        // steel: a melee blade or shield blow rings on armour and weapons (claws, fangs, spells and arrows do not)
        const steel = !!src && src.unit.melee && !!sk && (sk.fx === 'slash' || sk.fx === 'heavy' || sk.fx === 'shield');
        if (steel) audio.play('clash', 0, e.absorbed ? 1 : e.crit ? 0.95 : 0.75, sk?.ultimate || e.heavy ? 1 : e.crit || e.absorbed ? 0.55 : Math.random() * 0.35);
        audio.play(sk?.ultimate ? 'boom' : e.crit ? 'crit' : 'hit', 0, (sk?.ultimate ? 0.8 : e.heavy ? 1 : 0.7) * (steel ? 0.6 : 1));
        this.number(v, e.amount, e.crit ? 'crit' : u.side === 'p' ? 'hurt' : 'white', { big: !!e.heavy || !!sk?.ultimate, dir: dir || (Math.random() < 0.5 ? -1 : 1) });
        if (e.absorbed) this.number(v, e.absorbed, 'white', { tint: 0x7ff3ff, small: true, dir: 0 });
        if (src && src !== v) {
          const away = Math.sign(this.dx(v) - this.dx(src)) || -u.face;
          if (!u.boss) this.nudge(v, away * (e.heavy || sk?.ultimate ? 6 : 3), 0, 50, 200);
          if (e.crit && src.unit.side === 'p') this.bark(src, 'crit', 0.25);
          if (sk?.effects.some(x => x.kind === 'damage' && x.drain)) this.link(this.dx(v), hy, this.dx(src), this.dy(src) - 24, COL.blood, 5);
        }
        if (u.side === 'p' && !v.saidLow && e.hp > 0 && e.hp < u.maxHp * 0.3) { v.saidLow = true; this.bark(v, 'low', 0.9); }
        if (u.boss && e.crit) this.bark(v, 'bossHurt', 0.3);
        this.flash(v, !!e.heavy || !!e.crit);
        // a heavy blow the unit survives is braced (guard row); lighter ones flinch
        if (!u.action && !((e.heavy || e.amount > u.maxHp * 0.18) && e.hp > 0 && this.brace(v, 0.32))) { this.play(v, 'hit', true); v.lockUntil = this.st.time + 0.3; }
        if (e.heavy || sk?.ultimate) {
          this.hitstopUntil = this.time.now + (e.crit ? 90 : 60);
          this.cameras.main.shake(110, e.crit || sk?.ultimate ? 0.007 : 0.004);
        }
        break;
      }
      case 'miss':
        audio.play('miss');
        if (v) { this.float(v, 'หลบ', '#a8b8d0', 16); this.vfx.burst(this.dx(v), this.dy(v) - 20, { tex: 'streak', n: 3, tint: COL.steel, speed: [60, 90], angle: [160, 200], life: [150, 250], scale: [0.3, 0] }); }
        break;
      case 'heal':
        if (!v || e.amount <= 0) return;
        this.number(v, e.amount, 'heal', { prefix: '+', dir: 0 });
        audio.play('heal', 0, 0.6);
        if (v.unit.side === 'p' && e.amount > v.unit.maxHp * 0.12) this.bark(v, 'thanks', 0.25);
        this.vfx.heal(this.dx(v), this.dy(v));
        break;
      case 'barrier':
        audio.play('barrier', 0, 0.7);
        if (v) { this.vfx.shock(this.dx(v), this.dy(v) - 20, COL.holy, 24, 360); this.vfx.burst(this.dx(v), this.dy(v) - 20, { n: 6, tint: [COL.holy, 0xffffff], speed: [20, 60], spread: 10 }); }
        break;
      case 'guard': {
        const by = this.views.get(e.by);
        if (v && by) {
          this.float(v, `🛡 ${by.unit.name.split(' ')[0]}`, '#7ff3ff', 13);
          this.link(this.dx(by), this.dy(by) - 24, this.dx(v), this.dy(v) - 22, COL.holy, 5);
          this.vfx.shock(this.dx(v), this.dy(v) - 20, COL.holy, 22, 320);
        }
        break;
      }
      case 'intercept': {
        const by = this.views.get(e.by);
        if (by) {
          this.float(by, 'รับแทน!', '#7ff3ff', 17);
          this.brace(by, 0.4);
          this.kit.pulse(by.unit.id);
          if (by.unit.side === 'p') this.bark(by, 'guard', 0.6);
          this.nudge(by, by.unit.face * 4, 0, 50, 200);
          this.vfx.shock(this.dx(by), this.dy(by) - 20, COL.holy, 30, 300);
          this.vfx.flare(this.dx(by) + by.unit.face * 8, this.dy(by) - 22, COL.holy, 0.8, 260);
        }
        break;
      }
      case 'status': {
        if (!v) return;
        if (!e.on) { this.kit.release(v.unit.id, `st_${e.status}`); return; }
        const fam = this.kitMark.get(v.unit.id);
        if (fam && BIND_STATUS.has(e.status)) {
          // lasting seal under the target for as long as the status holds (released on `status off`)
          const st = v.unit.statuses.find(x => x.id === e.status);
          const p = this.kpos(v.unit.id);
          if (p && st) this.kit.bind(fam, v.unit.id, p, st.time * 1000, `st_${e.status}`);
        }
        this.float(v, STATUS_TH[e.status] ?? e.status, hex(STATUS_COL[e.status] ?? 0xd0a0ff), e.status === 'freeze' ? 17 : 13);
        if (e.status === 'poison') this.vfx.burst(this.dx(v), this.dy(v) - 24, { tex: 'orb', n: 8, tint: COL.poison, speed: [10, 40], gravity: -40, life: [400, 700], spread: 8, scale: [0.5, 0] });
        if (e.status === 'freeze') { this.vfx.shock(this.dx(v), this.dy(v) - 20, 0xc8f4ff, 24, 300); this.vfx.star(this.dx(v), this.dy(v) - 26, 0xc8f4ff, 0.6, 240); }
        if (e.status === 'chill') this.vfx.runes(this.dx(v), this.dy(v), 0x8fdcff, 14, 700, -1);
        if (e.status === 'slow') this.vfx.runes(this.dx(v), this.dy(v), 0x6a8cff, 16, 900, -1);
        if (e.status === 'mark') this.vfx.runes(this.dx(v), this.dy(v), COL.arcane, 18, 1200, 2);
        if (e.status === 'weaken') this.vfx.burst(this.dx(v), this.dy(v) - 24, { tex: 'flame', n: 6, tint: COL.dark, speed: [5, 20], gravity: -40, life: [400, 700], spread: 8, scale: [0.4, 0] });
        if (e.status === 'burn' && e.stacks > 1) this.vfx.burst(this.dx(v), this.dy(v) - 24, { tex: 'flame', n: 4 + e.stacks * 2, tint: [COL.fire, 0xffc850], speed: [10, 40], angle: [240, 300], gravity: -90, life: [300, 600], spread: 8, scale: [0.5, 0] });
        break;
      }
      case 'buff': {
        if (!v) return;
        const fam = this.kitMark.get(v.unit.id) ?? asFamily(CLASSES[v.unit.defId]?.family);
        const p = this.kpos(v.unit.id);
        if (!e.on) { if (e.buff !== 'atk') this.kit.endGuard(v.unit.id); return; }
        if (e.buff !== 'atk' || v.unit.id === [...this.views.values()].find(o => o.unit.side === v.unit.side && !o.dead)?.unit.id)
          this.float(v, `${e.buff === 'guard' && fam === 'dragon' ? 'เกราะมังกร' : BUFF_TH[e.buff] ?? e.buff}${e.pct ? ` +${Math.round(e.pct * 100)}%` : ''}`, hex(KIT_PAL[fam].b), 12);
        const b = v.unit.buffs?.find(x => x.id === e.buff);
        if (p && e.buff !== 'atk') this.kit.guard(fam, v.unit.id, p, (b?.time ?? 3) * 1000);
        if (p && e.buff === 'atk') this.kit.bless(fam, p);
        // the first moment of a defensive buff reads as a brace
        if (e.buff !== 'atk') this.brace(v, 0.3);
        break;
      }
      case 'boon':
        if (!v) return;
        // presentation only: a small rising label on each ally that got mana or time
        if (e.boon === 'energy') this.float(v, `พลัง +${e.amount}`, '#9fd8ff', 12);
        else this.float(v, `เร่งเวลา ${e.amount.toFixed(1)} วิ`, '#ffe08a', 12);
        break;
      case 'ward':
        if (!v) return;
        this.float(v, `กัน${STATUS_TH[e.status] ?? ''}!`, '#bfe8ff', 14);
        if (!this.kit.pulse(v.unit.id)) this.vfx.shock(this.dx(v), this.dy(v) - 22, COL.holy, 20, 260);
        this.brace(v, 0.3);
        break;
      case 'resist': {
        if (!v) return;
        this.float(v, `ต้านทาน${STATUS_TH[e.status] ?? ''}`, '#bfe8ff', 14);
        this.bossFx.resist(this.fxu(e.unit)!);
        break;
      }
      case 'push': {
        const f = this.fxu(e.unit), b = this.fxu(e.by);
        if (f && b) this.bossFx.push(f, b);
        break;
      }
      case 'break':
        if (!v) return;
        if (e.pct >= 100) {
          this.float(v, 'BREAK!', '#fff0a0', 24, true);
          this.cameras.main.shake(180, 0.006);
          this.vfx.impact(this.dx(v), this.dy(v), 0xfff0a0, 1.2);
        } else if (!v.unit.boss) this.float(v, `เกราะร้าว ${e.pct}%`, '#fff0a0', 12);
        break;
      case 'interrupt':
        if (!v) return;
        this.float(v, 'ขัดจังหวะ!', '#fff0a0', 16, true);
        v.act = undefined; v.leapArc = undefined;
        this.nudge(v, 0, 0, 120, 0, false);
        v.tele?.stop(); v.tele = undefined;
        break;
      case 'taunt':
        if (!v) return;
        this.float(v, 'ยั่วยุ!', '#ffd060', 15);
        for (const id of e.targets) {
          const tv = this.views.get(id);
          if (tv) this.link(this.dx(tv), this.dy(tv) - 26, this.dx(v), this.dy(v) - 26, 0xffd060, 3);
        }
        break;
      case 'dive':
        if (!v) return;
        // the engine just moved the body beside its target: keep the sprite where the arc put it and settle
        v.leapArc = undefined;
        v.ox -= e.toX - e.fromX;
        this.tweens.killTweensOf(v);
        this.tweens.add({ targets: v, ox: 0, oy: 0, duration: 90, ease: 'Quad.easeIn' });
        break;
      case 'pull':
        if (!v) return;
        // hooked: the engine moved the body; the sprite is yanked across from where it stood
        v.leapArc = undefined;
        v.ox -= e.toX - e.fromX; v.oy = (v.oy ?? 0) - (e.toY - e.fromY);
        this.tweens.killTweensOf(v);
        this.tweens.add({ targets: v, ox: 0, oy: 0, duration: 160, ease: 'Back.easeOut' });
        this.float(v, 'ถูกเกี่ยว!', '#ffd27a', 16);
        audio.play('heavy', 0, 0.6);
        break;
      case 'undying':
        if (!v) return;
        this.float(v, 'ไม่ล้ม!', '#ff8a7a', 18);
        this.kit.pulse(v.unit.id);
        this.vfx.shock(this.dx(v), this.dy(v) - 22, 0xff5a4a, 30, 320);
        this.brace(v, 0.4);
        audio.play('heavy', 0, 0.7);
        break;
      case 'counter': {
        if (!v) return;
        // vigil: a quick jab from the watcher at whoever hit its ally
        const t = this.kpos(e.target);
        if (!t) return;
        const fam = asFamily(CLASSES[v.unit.defId]?.family);
        this.kit.strike(fam, [this.dx(v) + v.ox, this.dy(v) - 24], [t.x, t.y - (t.boss ? 34 : 22)], 130, 0.8);
        if (!v.unit.action && !v.won && this.hasAnim(v, 'attack')) {
          const m = this.meta(v, 'attack');
          this.play(v, 'attack', true, { startFrame: Math.min(m.frames - 1, m.contact ?? 1) });
          v.lockUntil = this.st.time + 0.25;
        }
        this.float(v, 'สวนกลับ!', hex(KIT_PAL[fam].b), 13);
        audio.play('heavy', 0, 0.5);
        break;
      }
      case 'gearHp':
        // PvP (battle.ts PVP_RULES.gearHp): at low levels the HP a knight's gear adds counts in part, said at the start
        for (const [i, id] of e.units.entries()) { const w = this.views.get(id); if (w) this.float(w, `HP อุปกรณ์ ${e.pct[i]}%`, '#ffd27a', 13); }
        break;
      case 'cover':
        // PvP (battle.ts PVP_RULES.cover): back-liners behind a melee team-mate cast softer, said at the start
        for (const id of e.units) { const w = this.views.get(id); if (w) this.float(w, `เวทแนวหลัง -${e.pct}%`, '#c9b8ff', 13); }
        break;
      case 'repel':
        if (!v) return;
        // PvP: a back-liner's repel (battle.ts ARCH.repel) throws the melee foes at it back: a frost ring and its word
        this.vfx.shock(this.dx(v), this.dy(v) - 18, 0xbfeaff, 44, 320);
        this.vfx.ring(this.dx(v), this.dy(v), 0xbfeaff, 46, 360);
        this.float(v, 'ผลักถอย!', '#bfeaff', 16);
        audio.play('heavy', 0, 0.5);
        break;
      case 'strip':
        if (!v) return;
        this.kit.endGuard(v.unit.id);
        this.vfx.shock(this.dx(v), this.dy(v) - (v.unit.boss ? 34 : 22), 0xd8e2f4, 26, 260);
        this.float(v, e.barrier > 0 && v.unit.barrier > 0 ? 'ทลายโล่!' : 'โล่แตก!', '#d8e2f4', 16);
        break;
      case 'summon': {
        const u = this.st.units.find(x => x.id === e.unit);
        if (!u || this.views.has(u.id)) return;
        const nv = this.spawnView(u);
        const owner = this.st.units.find(x => x.id === e.owner);
        const fam = owner ? asFamily(CLASSES[owner.defId]?.family) : 'dark';
        // materialise inside a bind circle: a creature rises out of it, crisp; others fade in from a bright silhouette
        // (a boss's brood answers its call in a hostile red light)
        if (nv.cr) crForm(this, nv.cr, nv.cr.tier === 'B' ? 520 : 420);
        else {
          nv.spr.setAlpha(0).setTint(u.side === 'e' ? 0xff5a4a : 0x5ff0c8).setTintMode(Phaser.TintModes.ADD);
          this.tweens.add({ targets: nv.spr, alpha: 1, duration: 420, onComplete: () => { if (!nv.dead) nv.spr.clearTint(); } });
        }
        this.kit.bind(fam, u.id, { x: u.x, y: u.y, face: u.face }, 900, 'summon');
        if (owner && !owner.minion && KNIGHT_SIG[owner.defId]) { this.sig.prepare([owner.defId]); this.sig.summoned(owner.defId, { x: u.x, y: u.y, h: 40, face: u.face }); }
        this.vfx.burst(u.x, u.y - 14, { tex: 'flame', n: 10, tint: [0x5ff0c8, 0xe0fff4], speed: [10, 50], angle: [240, 300], gravity: -90, life: [300, 700], spread: 12, scale: [0.5, 0] });
        audio.play('magic', 0, 0.7);
        break;
      }
      case 'legend': {
        // the legend's one move (its targets answer with a crisp burst), then it fades
        if (!v) return;
        const tg = e.targets.map(id => this.views.get(id)).filter((t): t is View => !!t).map(t => ({ x: this.dx(t), y: this.dy(t) }));
        this.legends.move(v.unit.id, e.legend, { x: this.dx(v), y: this.dy(v) }, v.unit.face, tg, v.spr);
        this.float(v, LEGEND_TH[e.legend], '#' + LEGEND_COL[e.legend].toString(16).padStart(6, '0'), 15);
        audio.play(e.legend === 'moon_goddess' || e.legend === 'phoenix_small' ? 'holy' : 'heavy', 0, 0.8);
        break;
      }
      case 'revive': {
        // a fallen knight stands up again (phoenix): its body comes back (or appears: it fell before the scene
        // opened), a ring of fire at its feet
        const ru = this.st.units.find(x => x.id === e.unit);
        const v = this.views.get(e.unit) ?? (ru ? this.spawnView(ru) : undefined);
        if (!v) return;
        v.dead = false; v.act = undefined; v.leapArc = undefined; v.lockUntil = 0;
        this.tweens.killTweensOf(v.spr);
        v.spr.setAlpha(1).clearTint();
        this.play(v, 'idle', true);
        this.vfx.ring(this.dx(v), this.dy(v), LEGEND_COL.phoenix_small, 30, 520);
        this.vfx.pillar(this.dx(v), this.dy(v), LEGEND_COL.phoenix_small, 14, 60, 520);
        this.float(v, 'คืนชีพ!', '#ffc860', 18);
        break;
      }
      case 'expire':
        if (!v || v.dead) return;
        v.dead = true; v.act = undefined; v.leapArc = undefined;
        this.kit.release(v.unit.id, 'summon');
        this.vfx.burst(this.dx(v), this.dy(v) - 16, { tex: 'orb', n: 8, tint: [0x5ff0c8, 0xe0fff4], speed: [10, 40], gravity: -60, life: [300, 600], spread: 10, scale: [0.4, 0] });
        // a creature sinks back into its circle; others fade
        if (v.cr) { crDismiss(this, v.cr); this.vfx.ring(this.dx(v), this.dy(v), v.cr.col, v.cr.tier === 'B' ? 30 : 20, 420); }
        else this.tweens.add({ targets: v.spr, alpha: 0, duration: 450 });
        break;
      case 'selfcost':
        if (v) { this.float(v, `-${e.amount}`, '#ff5a6a', 15); this.vfx.burst(this.dx(v), this.dy(v) - 22, { n: 8, tint: COL.blood, speed: [20, 70] }); this.vfx.flare(this.dx(v), this.dy(v) - 22, COL.blood, 0.6); }
        break;
      case 'deathsdoor':
        if (!v) return;
        this.cameras.main.flash(300, 160, 0, 20);
        this.slowUntil = this.time.now + 700;
        this.float(v, 'ประตูมรณะ — HP 1', '#ff3040', 20);
        this.say(v, pick(BARKS.deathsdoor), true);
        break;
      case 'death':
        if (v) {
          this.die(v); audio.play('death');
          const killer = e.killer ? this.views.get(e.killer) : undefined;
          if (v.unit.side === 'e') {
            if (killer && killer.unit.side === 'p') this.bark(killer, 'kill', 0.5);
            // finishing blow on the last enemy: brief slow motion
            if (!this.st.units.some(x => x.side === 'e' && x.alive && x.id !== v.unit.id)) { this.slowUntil = this.time.now + 700; this.cameras.main.flash(180, 255, 244, 210); }
          } else if (!v.unit.minion) {
            // an enemy knight gloats over the kill, or one of ours answers for the fallen
            if (killer && killer.unit.side === 'e' && isKnightUnit(killer.unit) && Math.random() < 0.4) this.bark(killer, 'kill');
            else this.time.delayedCall(200, () => this.sayAny('p', 'allyDown', 0.85));
          }
        }
        break;
      case 'phase':
        if (v) {
          audio.play('phase');
          this.say(v, pick(BARKS.bossPhase), true);
          // enrage (the big boss's last phase): its Thai name, how much harder it hits; the aura comes from drawRage
          const surge = surgeLine(v.unit.defId, e.name);
          if (e.enrage) {
            this.banner(`${ENEMIES[v.unit.defId]?.nameTh ?? v.unit.name} คลั่ง!`, `${e.name} — พลังโจมตี +${e.enrage}% ท่าถี่ขึ้น${surge ? ` • ${surge}` : ''} ระวังท่าใหญ่!`);
            this.cameras.main.flash(260, 255, 40, 30);
            this.vfx.auraRing(this.dx(v), this.dy(v), 0xff3a2a, 96, 90, 1600);
          } else this.banner(`${v.unit.name}: ${e.name}`, `บอสเข้าสู่ช่วงใหม่ — ท่าโจมตีถี่ขึ้น${surge ? ` • ${surge}` : ''}`);
          this.slowUntil = this.time.now + 700;
          // the boss's own colour (the woods bosses keep their poison green)
          const c = this.bossCol(v.unit);
          const woods = v.unit.defId === 'B_BRIAR_WARDEN' || v.unit.defId === 'B_THORN_KNIGHT';
          this.cameras.main.flash(200, (c >> 16) & 255, (c >> 8) & 255, c & 255);
          this.cameras.main.shake(300, 0.01);
          const px = this.dx(v), py = this.dy(v);
          this.vfx.runes(px, py, c, 46, 1400, 2, undefined, 'c');
          this.vfx.auraRing(px, py, c, 78, 74, 1300);
          // everything rises behind the boss (depth under its feet line): the silhouette stays readable
          this.vfx.pillar(px, py, c, 22, 150, 700);
          this.vfx.rays(px, py - 44, c, 1.5, 520, py - 0.7);
          this.vfx.ring(px, py, c, 90, 600);
          this.vfx.shock(px, py - 44, c, 64, 420, py - 0.7);
          this.vfx.burst(px, py - 6, { tex: 'tongue', n: 14, tint: woods ? [COL.poison, 0x2a6a1a, 0xd0ff90] : [c, 0xffffff], speed: [40, 110], angle: [235, 305], gravity: -40, life: [400, 800], spread: 22, scale: [0.6, 0.1] });
        }
        break;
      case 'gimmick':
        this.gimmick(e);
        break;
      case 'quest':
        this.questFx(e, v);
        break;
      case 'rage':
        audio.play('telegraph');
        if (this.st.mirror) { this.banner('ศึกเดือด!', `ความเสียหายทั้งสองทีม +${e.pct}%`); break; }
        this.banner('ศัตรูคลั่ง!', `ความเสียหายศัตรู +${e.pct}%`);
        break;
      case 'sudden':
        this.sudden(e);
        break;
    }
  }

  /** a boss's own colour (phase flash, HUD portrait aura); the woods bosses keep their poison green */
  private bossCol(u: Unit): number {
    return u.defId === 'B_BRIAR_WARDEN' || u.defId === 'B_THORN_KNIGHT' ? COL.poison : FOE_COL[u.defId] ?? COL.poison;
  }

  /** a quest rule fired (core/questBattle.ts; presentation only) */
  private questFx(e: Extract<BattleEvent, { t: 'quest' }>, v: View | undefined) {
    if (e.kind === 'wave') {
      // the next wave walks in: views for the newcomers, fading in out of a red ring
      for (const u of this.st.units) {
        if (!u.alive || this.views.has(u.id)) continue;
        const nv = this.spawnView(u);
        nv.spr.setAlpha(0);
        this.tweens.add({ targets: nv.spr, alpha: 1, duration: 500 });
        this.vfx.ring(u.x, u.y, 0xff5a4a, 30, 600);
      }
      audio.play('telegraph');
      this.banner(e.text, e.sub ?? '');
      return;
    }
    if (e.kind === 'bolt' && v) {
      this.vfx.beam(this.dx(v), this.dy(v), 0xbfe8ff, 220, 0.6, 380);
      this.vfx.flare(this.dx(v), this.dy(v) - 22, 0xffffff, 1.2, 260);
      this.cameras.main.shake(160, 0.006);
      this.float(v, e.text, '#bfe8ff', 18, true);
      audio.play('heavy', 0, 0.7);
      return;
    }
    if (v) { this.float(v, e.text, e.kind === 'flee' ? '#ffd27a' : e.kind === 'fog' ? '#e0c080' : '#ff9a8a', 15); return; }
    if (e.kind === 'ritual' || e.kind === 'frenzy') audio.play('phase', 0, 0.6);
    if (e.kind === 'miasma') { audio.play('telegraph', 0, 0.5); return; }
    this.banner(e.text, e.sub ?? '');
  }

  /** a boss gimmick (presentation only): a label and a burst that name what just happened */
  private gimmick(e: Extract<BattleEvent, { t: 'gimmick' }>) {
    const v = this.views.get(e.unit);
    if (!v) return;
    const u = v.unit;
    const top = this.dy(v) - (u.boss ? 40 : 22);
    switch (e.kind) {
      case 'block': {
        const by = e.by ? this.views.get(e.by) : undefined;
        if (by) {
          this.float(by, 'ขวางไว้!', '#7ff3ff', 20, true);
          this.brace(by, 0.5);
          this.vfx.shock(this.dx(by) + by.unit.face * 8, this.dy(by) - 22, COL.holy, 40, 360);
          this.vfx.flare(this.dx(by) + by.unit.face * 10, this.dy(by) - 22, COL.holy, 1, 300);
          if (by.unit.side === 'p') this.bark(by, 'guard', 0.9);
        }
        this.float(v, 'ชนโล่!', '#fff0a0', 18);
        this.cameras.main.shake(200, 0.009);
        audio.play('heavy');
        break;
      }
      case 'howl':
        this.float(v, `หอนฝูง! พลังโจมตี +${e.amount ?? 0}%`, '#ff8a7a', 18, true);
        this.vfx.ring(this.dx(v), this.dy(v), 0xff6a5a, 110, 700);
        this.vfx.shock(this.dx(v), top, 0xffb0a0, 60, 500);
        for (const o of this.views.values()) if (!o.dead && o.unit.side === u.side && o !== v) this.link(this.dx(v), top, o.unit.x, o.unit.y - 22, 0xff6a5a, 3);
        audio.play('phase', 0, 0.6);
        break;
      case 'stone':
        this.float(v, 'ร่างศิลา! ทุบให้แตก', '#c8c8d8', 18, true);
        this.vfx.burst(this.dx(v), top, { tex: 'shard', n: 14, tint: [0x9a98a8, 0xd8d8e0], speed: [20, 70], gravity: 60, life: [400, 800], spread: 18, scale: [0.45, 0.1], rotate: true });
        this.vfx.runes(this.dx(v), this.dy(v), 0xc8c8d8, 34, 900, 0.6, undefined, 'b');
        this.vfx.ring(this.dx(v), this.dy(v), 0xc8c8d8, 70, 500);
        audio.play('barrier');
        break;
      case 'shatter':
        this.float(v, 'หินแตก!', '#fff0a0', 26, true);
        this.vfx.impact(this.dx(v), this.dy(v), 0xd8d8e0, 1.4);
        this.vfx.burst(this.dx(v), top, { tex: 'shard', n: 22, tint: [0x9a98a8, 0xd8d8e0, 0x5a5868], speed: [60, 160], gravity: 260, life: [400, 900], spread: 14, scale: [0.6, 0.2], rotate: true });
        this.cameras.main.shake(260, 0.012);
        audio.play('boom');
        break;
      case 'explode':
        this.float(v, 'ระเบิด!', '#ffb050', 18);
        this.vfx.impact(this.dx(v), this.dy(v), COL.fire, 1.1);
        this.vfx.burst(this.dx(v), this.dy(v) - 14, { tex: 'flame', n: 22, tint: [COL.fire, 0xffd060, 0xff3a2a], speed: [40, 140], gravity: -40, life: [300, 700], spread: 10, scale: [0.7, 0] });
        this.vfx.ring(this.dx(v), this.dy(v), COL.fire, 70, 400);
        this.cameras.main.shake(180, 0.008);
        audio.play('boom', 0, 0.8);
        break;
      case 'twin':
        this.banner(`${u.name}: แค้นคู่แฝด`, 'อีกร่างล้ม — คลั่งแค้น แรงขึ้นทุกท่าที่ใช้ ฟื้น HP และท่าถี่ขึ้น');
        this.cameras.main.flash(220, 200, 210, 255);
        this.vfx.runes(this.dx(v), this.dy(v), FOE_COL[u.defId] ?? COL.red, 46, 1400, 2);
        this.say(v, pick(BARKS.bossPhase), true);
        audio.play('phase');
        break;
      case 'pledge':
        this.float(v, 'สัญญาเลือด! ทำลายโล่ให้ทัน', '#ff5a6a', 18, true);
        this.vfx.runes(this.dx(v), this.dy(v), 0xff2a48, 40, 1600, 2);
        this.vfx.ring(this.dx(v), this.dy(v), 0xff2a48, 80, 600);
        audio.play('magic');
        break;
      case 'torn':
        this.float(v, 'สัญญาขาด!', '#fff0a0', 26, true);
        this.vfx.impact(this.dx(v), this.dy(v), 0xff2a48, 1.3);
        this.cameras.main.shake(220, 0.01);
        audio.play('boom', 0, 0.8);
        break;
      case 'egg':
        this.banner(`${u.name}: ฟื้นจากเถ้าถ่าน`, 'ร่างกลายเป็นไข่เพลิง — ตีไข่ให้แตกก่อนฟักออกมา (ฟื้นได้ครั้งเดียว)');
        v.egg?.destroy();
        v.egg = this.bossFx.egg(this.fxu(u.id)!, false);
        audio.play('phase');
        break;
      case 'hatch':
        v.egg?.destroy(); v.egg = undefined;
        this.bossFx.egg(this.fxu(u.id)!, true);
        this.float(v, 'ฟักออกมาแล้ว!', '#ffe060', 24, true);
        audio.play('boom', 0, 0.8);
        break;
      case 'reform': {
        const by = e.by ? this.fxu(e.by) : undefined, me = this.fxu(u.id);
        if (by && me) this.bossFx.reform(me, by);
        break;
      }
      case 'forfeit':
        this.banner(`${u.name}: ลงทัณฑ์`, 'สัญญาครบกำหนด — บอสฟื้น HP และกำลังใช้ท่าลงทัณฑ์');
        this.cameras.main.flash(240, 255, 40, 70);
        this.vfx.ring(this.dx(v), this.dy(v), 0xff2a48, 120, 700);
        audio.play('telegraph');
        break;
    }
  }

  /** the winning side strikes its victory pose (looping) */
  private celebrate(side: 'p' | 'e') {
    for (const v of this.views.values()) {
      if (v.dead || !v.unit.alive || v.unit.side !== side || !this.hasAnim(v, 'victory')) continue;
      v.won = true; v.act = undefined; v.lockUntil = Infinity;
      v.leapArc = undefined; this.nudge(v, 0, 0, 150, 0, false);
      this.play(v, 'victory', true, { startFrame: v.unit.slot % 2 });
    }
  }

  private ultimateCutIn(v: View, name: string, en: string) {
    this.slowUntil = this.time.now + 650;
    this.vfx.ring(v.unit.x, v.unit.y, 0xfff2b0, 40, 500);
    this.vfx.auraRing(v.unit.x, v.unit.y, 0xffd870, 50, 42, 650);
    this.vfx.star(v.unit.x + v.unit.face * 6, v.unit.y - 46, 0xfff2b0, 0.5, 360);
    this.dim.setFillStyle(0x05040a, 0.55);
    this.tweens.add({ targets: this.dim, fillAlpha: 0, delay: 350, duration: 400 });
    // punch the camera in on the caster while they hold the ultimate stance
    // the camera stays fixed on the whole arena: cutting to the caster on every ultimate was disorienting
    // cut-in strip
    const W = this.scale.width;
    const left = v.unit.side === 'p';
    const live = this.labels.filter(l => l.kind === 'cut' && l.o.active).length;
    if (live >= 2) return; // a third at once would only be noise: the fx and the caster's shout still play
    const sy = this.labels.some(l => l.kind === 'banner' && l.o.active) || live ? 356 : 260;
    const strip = this.add.rectangle(W / 2, sy, W, 70, left ? 0x16204a : 0x55142a, 0.86);
    const edge = this.add.graphics();
    edge.fillStyle(0xc79a3e, 0.85).fillRect(0, sy - 35, W, 1).fillRect(0, sy + 34, W, 1);
    const t1 = this.add.text(left ? -400 : W + 400, sy - 14, name, { fontFamily: FONT, fontSize: '38px', fontStyle: '600', color: '#fff2b0', stroke: '#0d0a12', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = this.add.text(left ? -400 : W + 400, sy + 22, `${en.toUpperCase()}  •  ${v.unit.name}`, { fontFamily: FONT, fontSize: '16px', color: '#cfc8dc' }).setOrigin(0.5);
    this.ui.add([strip, edge, t1, t2]);
    this.labels.push({ kind: 'cut', o: strip, r: { x: 0, y: sy - 35, w: W, h: 70 } });
    this.tweens.add({ targets: [t1, t2], x: W / 2, duration: 220, ease: 'Back.easeOut' });
    [strip, edge, t1, t2].forEach(o => this.tweens.add({ targets: o, alpha: 0, delay: 650, duration: 250, onComplete: () => o.destroy() }));
  }

  /** an ultimate with no family kit (none today: every knight ultimate has one, tests/dragon.test.ts): a plain aura + impact */
  private summon(v: View, _skill: string, targetIds: string[], land: number) {
    const u = v.unit;
    const t0 = targetIds.map(id => this.st.units.find(x => x.id === id)).find(Boolean);
    this.vfx.aura(u.x, u.y, u.side === 'e' ? COL.red : COL.gold, land);
    if (t0) this.vfx.after(land, () => this.vfx.impact(t0.x, t0.y, u.side === 'e' ? COL.red : COL.gold, 1));
  }

  private die(v: View) {
    v.dead = true;
    v.tele?.stop(); v.tele = undefined;
    if (v.egged) { v.egged = false; this.resetTint(v); }
    v.egg?.destroy(); v.egg = undefined;
    v.act = undefined; v.leapArc = undefined;
    this.tweens.killTweensOf(v);
    this.tweens.add({ targets: v, oy: 0, ox: 0, duration: 160 });
    this.play(v, 'death', true);
    const u = v.unit;
    if (v.cr) { crDismiss(this, v.cr, 520); return; }
    this.time.delayedCall(450 / this.speed, () => {
      this.vfx.soul(this.dx(v), this.dy(v) - 20);
      this.tweens.add({ targets: v.spr, alpha: 0, duration: 600, delay: 200 });
    });
    if (this.init0.safe && u.knightUuid) { this.float(v, `${u.name} หมดแรง`, '#9fc2c4', 16); return; }
    if (u.side === 'p' && !u.minion) this.float(v, `${u.name} ล่วงลับ`, '#9fc2c4', 16);
    else if (u.boss) { this.slowUntil = this.time.now + 900; this.cameras.main.flash(250, 255, 240, 200); this.vfx.impact(this.dx(v), this.dy(v), COL.gold, 1.6); }
  }

  // ------------------------------------------------------------------ hud
  private setSpeed(n: number) {
    this.speed = n;
    BattleScene.speedPref = n;
    this.time.timeScale = n;
    this.hud?.setSpeed(n);
  }

  private togglePause() {
    this.paused = !this.paused;
    this.hud?.setPaused(this.paused);
    this.anims.pauseAll && (this.paused ? this.anims.pauseAll() : this.anims.resumeAll());
  }

  // ------------------------------------------------------------------ label traffic (presentation only)
  /** drop labels that have finished; the rest are what a new label must keep clear of */
  private liveLabels(): Rect[] {
    this.labels = this.labels.filter(l => l.o.active);
    return [...this.hud.rects(), ...this.labels.map(l => l.r)];
  }

  /**
   * Reserve a spot for a transient label near (cx, cy) in UI px: it slides up / down until it clears
   * the HUD and every other live label. Low-priority labels (barks) are dropped when nothing is free.
   */
  private reserve(kind: 'callout' | 'say' | 'cut' | 'banner', cx: number, cy: number, w: number, h: number, must: boolean, step = h + 6): { x: number; y: number } | undefined {
    const W = this.scale.width;
    const x = Phaser.Math.Clamp(cx, w / 2 + 8, W - w / 2 - 8);
    const top = this.hud.floorAt(x) + 6;
    const want = { x: x - w / 2, y: cy - h / 2, w, h };
    // speech bubbles stay up longest, so they also keep off the numbers already rising
    const now = this.time.now;
    const taken = kind === 'say' ? [...this.liveLabels(), ...this.pops.filter(p => p.until > now).map(p => p.r)] : this.liveLabels();
    // at most three skill plates and two speech bubbles at once: the oldest plate makes way
    const same = this.labels.filter(l => l.kind === kind);
    if (kind === 'say' && same.length >= 2 && !must) return undefined;
    if (kind === 'callout' && same.length >= 3) { const old = same[0]; this.labels = this.labels.filter(l => l !== old); (old.o as Phaser.GameObjects.Container).destroy(); }
    const r = placeLabel(want, kind === 'callout' && same.length >= 3 ? this.liveLabels() : taken, top, 470, step, 5)
      ?? (must ? { ...want, y: Math.max(top, want.y) } : undefined);
    if (!r) return undefined;
    return { x: r.x + w / 2, y: r.y + h / 2 };
  }

  private hold(kind: 'callout' | 'say' | 'cut' | 'banner', o: Phaser.GameObjects.GameObject, x: number, y: number, w: number, h: number) {
    this.labels.push({ kind, o, r: { x: x - w / 2, y: y - h / 2, w, h } });
  }

  /** the next queued banner, once the last one has gone */
  private pumpBanners() {
    if (!this.bannerQ.length || this.time.now < this.bannerUntil) return;
    const [t, s] = this.bannerQ.shift()!;
    this.showBanner(t, s);
  }

  // ------------------------------------------------------------------ fx helpers
  private fx(sheet: 'fx' | 'fxl', anim: string, x: number, y: number, tint: number, scale = 1, dir = 1) {
    const s = this.add.sprite(x, y, sheet).setDepth(sheet === 'fxl' && ['runecircle', 'shock', 'telegraph', 'ultaura'].includes(anim) ? y - 2 : 4200)
      .setScale(scale).setTint(tint).setFlipX(dir < 0);
    if (sheet === 'fxl' && ['runecircle', 'shock', 'pillar', 'fire', 'telegraph', 'ultaura'].includes(anim)) s.setOrigin(0.5, 50 / 64);
    this.world.add(s);
    s.play(`${sheet}:${anim}`);
    s.once('animationcomplete', () => s.destroy());
  }

  /**
   * Damage / heal number in the pixel font (assets/ui/dmgfont.png). Normal hits pop and arc away from the
   * attacker; crits are larger, in gold, burst a star behind them and carry a "CRITICAL" tag.
   */
  /** popups that land on one unit together stack upward instead of overlapping (presentation only) */
  private popLanes = new Map<string, number[]>();
  /** screen boxes of the numbers / floating words still rising (they keep out of each other's way) */
  private pops: { r: Rect; until: number }[] = [];

  /** a free spot for a rising number / word: off the HUD, the plates and bubbles, and the other pops */
  private popSpot(cx: number, cy: number, w: number, h: number, life: number): [number, number] {
    const now = this.time.now;
    this.pops = this.pops.filter(p => p.until > now);
    const top = this.hud.floorAt(cx) + 4;
    const want = { x: cx - w / 2, y: Math.max(top, cy - h / 2), w, h };
    const taken = [...this.liveLabels(), ...this.pops.map(p => p.r)];
    const r = placeLabel(want, taken, top, 640, Math.round(h * 0.75), 4) ?? want;
    this.pops.push({ r, until: now + life });
    return [r.x + w / 2, r.y + h / 2];
  }
  private lane(key: string, windowMs: number): number {
    const now = this.time.now;
    const live = (this.popLanes.get(key) ?? []).filter(t => now - t < windowMs);
    live.push(now);
    this.popLanes.set(key, live);
    return live.length - 1;
  }

  private number(v: View, amount: number, row: 'white' | 'crit' | 'hurt' | 'heal', o: { big?: boolean; small?: boolean; tint?: number; prefix?: string; dir?: number } = {}) {
    const u = v.unit, crit = row === 'crit';
    const text = `${o.prefix ?? ''}${amount}${crit ? '!' : ''}`;
    const n = this.lane('n:' + u.id, 260) % 4;
    const [sx0, sy0] = this.scr(this.dx(v) + (n % 2 ? 10 : -4) * Math.sign(n), this.dy(v) - (u.boss ? 92 : 58) - n * 16);
    const ri = DMG_ROWS.indexOf(row), step = 9;
    const s = crit ? (o.big ? 4 : 3.4) : o.small ? 1.8 : o.big ? 3.2 : 2.6;
    const [sx, sy] = this.popSpot(sx0 + (Math.random() - 0.5) * 18, sy0, text.length * step * s, 13 * s + (crit ? 14 : 0), crit ? 520 : 380);
    const box = this.add.container(sx, sy);
    const w = (text.length - 1) * step;
    [...text].forEach((ch, i) => {
      const g = this.add.image(i * step - w / 2, 0, 'dmgfont', ri * DMG_CHARS.length + DMG_CHARS.indexOf(ch));
      if (o.tint) g.setTint(o.tint);
      box.add(g);
    });
    this.ui.add(box);
    if (crit) {
      const star = this.add.image(0, 0, 'g_star').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb030).setScale(0.1).setAlpha(0.95);
      const tag = this.add.text(0, -8.5, 'CRITICAL', { fontFamily: FONT, fontSize: '11px', fontStyle: '700', color: '#fff2b0', stroke: '#601008', strokeThickness: 3 })
        .setOrigin(0.5, 1).setScale(1 / s).setLetterSpacing(2);
      box.addAt(star, 0); box.add(tag);
      this.tweens.add({ targets: star, scale: 0.34, alpha: 0, angle: 40, duration: 420, ease: 'Cubic.easeOut' });
      box.setScale(s * 2).setAngle(-8);
      this.tweens.add({ targets: box, scale: s, angle: 0, duration: 190, ease: 'Back.easeOut' });
      this.tweens.add({ targets: box, y: box.y - 26, delay: 190, duration: 950, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: box, alpha: 0, delay: 780, duration: 360, onComplete: () => box.destroy() });
      return;
    }
    const dx = (o.dir ?? 0) * (18 + Math.random() * 14);
    box.setScale(s * 1.5);
    this.tweens.add({ targets: box, scale: s, duration: 110, ease: 'Back.easeOut' });
    this.tweens.add({ targets: box, x: box.x + dx, duration: 700, ease: 'Sine.easeOut' });
    // up fast, then settle back a little: a short hop
    this.tweens.add({ targets: box, y: box.y - (o.small ? 18 : 30), duration: 300, ease: 'Quad.easeOut', yoyo: !!o.dir, hold: 60 });
    this.tweens.add({ targets: box, alpha: 0, delay: 480, duration: 260, onComplete: () => box.destroy() });
  }

  private float(v: View, text: string, color: string, size = 16, bounce = false) {
    const u = v.unit;
    const n = this.lane('f:' + u.id, 420) % 4;
    const jitter = n ? 0 : (Math.random() - 0.5) * 22;
    const [sx0, sy0] = this.scr(this.dx(v), this.dy(v) - (u.boss ? 96 : 64) - n * (size + 4));
    const t = this.add.text(0, 0, text, {
      fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#0d0a12', strokeThickness: 5, fontStyle: '600',
    }).setOrigin(0.5, 1);
    const h = t.height * (bounce ? 1.2 : 1);
    const [sx, sy] = this.popSpot(sx0 + jitter, sy0 - h / 2, t.width, h, 600);
    t.setPosition(sx, sy + h / 2);
    this.ui.add(t);
    if (bounce) { t.setScale(1.5); this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' }); }
    this.tweens.add({ targets: t, y: t.y - 36, alpha: 0, delay: 420, duration: 600, onComplete: () => t.destroy() });
  }

  /** stylised skill-name plate that slides in beside the caster */
  private callout(v: View, skillId: string) {
    const u = v.unit, sk = skillOf(v.unit, skillId);
    const enemy = u.side === 'e';
    const ally = sk.target.startsWith('ally');
    const col = enemy ? 0xff5a4a : skillCol(skillId) ?? 0xcfe0ff;
    const icon = sk.fx === 'shield' ? '🛡' : ally ? '✚' : ['rune', 'holy', 'poison', 'dark'].includes(sk.fx) ? '✦' : sk.fx === 'arrow' ? '➶' : '⚔';
    if (v.callout?.active) { this.labels = this.labels.filter(l => l.o !== v.callout); v.callout.destroy(); }
    const t = this.add.text(0, -2, `${icon} ${sk.nameTh ?? SKILL_TH[skillId] ?? sk.name}`, { fontFamily: FONT, fontSize: '21px', fontStyle: '700', color: '#ffffff', stroke: '#0d0a12', strokeThickness: 5 }).setOrigin(0.5);
    const sub = this.add.text(0, 15, sk.name.toUpperCase(), { fontFamily: FONT, fontSize: '10px', color: hex(col) }).setOrigin(0.5).setLetterSpacing(2);
    const w = Math.max(t.width, sub.width) + 34, hh = 21, sl = 10;
    const g = this.add.graphics();
    g.fillStyle(enemy ? 0x2a0c12 : 0x0d0a12, 0.88).fillPoints([V(-w / 2 + sl, -hh), V(w / 2 + sl, -hh), V(w / 2 - sl, hh + 4), V(-w / 2 - sl, hh + 4)], true);
    g.fillStyle(col, 1).fillPoints([V(-w / 2 + sl, -hh), V(-w / 2 + sl + 5, -hh), V(-w / 2 - sl + 5, hh + 4), V(-w / 2 - sl, hh + 4)], true);
    g.lineStyle(2, col, 0.9).lineBetween(-w / 2 - sl + 6, hh + 4, w / 2 - sl, hh + 4);
    const [px, py] = this.scr(this.dx(v) - u.face * 26, this.dy(v) - (u.boss ? 124 : 100));
    // a free spot: slides up / down past the HUD, other plates and bubbles (the oldest plate makes way)
    const spot = this.reserve('callout', px, py, w + 2 * sl, 2 * hh + 6, true, 2 * hh + 10)!;
    const x = spot.x, y = spot.y;
    const c = this.add.container(x - u.face * 60, y, [g, t, sub]).setAlpha(0).setScale(0.7, 1);
    this.ui.add(c);
    this.hold('callout', c, x, y, w + 2 * sl, 2 * hh + 6);
    v.callout = c;
    this.tweens.add({ targets: c, x, alpha: 1, scaleX: 1, duration: 150, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, y: y - 14, delay: 850, duration: 260, onComplete: () => { if (v.callout === c) v.callout = undefined; c.destroy(); } });
    this.vfx.ring(u.x, u.y, col, 22, 300);
  }

  /** speech bubble above a unit */
  private say(v: View, text: string, force = false) {
    const now = this.time.now;
    if (v.dead && !force) return;
    if (!force && (now - this.lastBark < 900 || now - v.barkAt < 4000)) return;
    const u = v.unit, enemy = u.side === 'e';
    const t = this.add.text(0, 0, text, { fontFamily: FONT, fontSize: '15px', fontStyle: '600', color: enemy ? '#ffb0a8' : '#1a1420' }).setOrigin(0.5);
    const w = t.width + 18, hh = 13;
    const g = this.add.graphics();
    g.fillStyle(enemy ? 0x2a0c12 : 0xf4efe2, 0.96).fillRoundedRect(-w / 2, -hh, w, hh * 2, 8);
    g.lineStyle(2, enemy ? 0xff5a4a : 0x0d0a12, 1).strokeRoundedRect(-w / 2, -hh, w, hh * 2, 8);
    g.fillStyle(enemy ? 0x2a0c12 : 0xf4efe2, 1).fillTriangle(-5, hh - 1, 5, hh - 1, u.face * 4, hh + 9);
    const [px, py] = this.scr(this.dx(v) - u.face * 30, this.dy(v) - (u.boss ? 136 : 108));
    const spot = this.reserve('say', px, py, w, hh * 2 + 10, force, hh * 2 + 8);
    if (!spot) { t.destroy(); g.destroy(); return; }
    this.lastBark = now; v.barkAt = now;
    const { x, y } = spot;
    const c = this.add.container(x, y, [g, t]).setScale(0.3).setAlpha(0);
    this.ui.add(c);
    this.hold('say', c, x, y, w, hh * 2 + 10);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, y: y - 10, delay: 1300, duration: 250, onComplete: () => c.destroy() });
  }

  private bark(v: View, key: BarkKey, chance = 1) {
    if (v.unit.minion) return;   // summoned creatures do not talk
    if (Math.random() < chance) this.say(v, pick(BARKS[key]));
  }

  /** let a random living unit of a side speak */
  private sayAny(side: 'p' | 'e', key: BarkKey, chance = 1, knightsOnly = false) {
    const vs = [...this.views.values()].filter(v => !v.dead && v.unit.side === side && v.unit.alive && !v.unit.minion && (!knightsOnly || isKnightUnit(v.unit)));
    if (vs.length) this.bark(pick(vs), key, chance);
  }

  /**
   * Hit flash: brighten (additive tint) for ~2 frames instead of filling the sprite white, so the
   * silhouette's interior and the attacker's contact pose stay readable. Real-time, not sim-time.
   */
  private flash(v: View, strong: boolean) {
    v.spr.setTint(strong ? 0x8a8a8a : 0x5a5a5a).setTintMode(Phaser.TintModes.ADD);
    this.time.delayedCall(34 * this.speed, () => {
      if (v.dead) return;
      v.spr.clearTint();
      if (v.baseTint !== undefined) v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(v.baseTint);
    });
  }

  /** visual-only body motion: move to an offset, then (optionally) spring back */
  private nudge(v: View, dx: number, dy: number, out: number, back: number, ret = true) {
    // a hit reaction must not flatten a jump in progress (the arc owns ox/oy while airborne)
    if (ret && v.leapArc) return;
    this.tweens.killTweensOf(v);
    this.tweens.add({ targets: v, ox: dx, oy: dy, duration: out, ease: 'Quad.easeOut',
      onComplete: () => { if (ret) this.tweens.add({ targets: v, ox: 0, oy: 0, duration: back, ease: 'Quad.easeInOut' }); } });
  }

  /** fading silhouettes trailing a fast move */
  private afterimage(v: View, n: number) {
    const u = v.unit;
    for (let i = 1; i <= n; i++) {
      const gs = this.add.sprite(u.x - u.face * i * 5, u.y, u.sprite, v.spr.frame.name).setAlpha(0.4 - i * 0.09)
        .setFlipX(v.spr.flipX).setOrigin(v.spr.originX, v.spr.originY).setScale(v.spr.scaleX, v.spr.scaleY).setTint(u.side === 'e' ? 0xff6a5a : 0x9fd8ff).setDepth(u.y - 1);
      this.world.add(gs);
      this.tweens.add({ targets: gs, alpha: 0, duration: 260, onComplete: () => gs.destroy() });
    }
  }

  /** motes of light travelling from one point to another (heal, guard, drain) */
  private link(x0: number, y0: number, x1: number, y1: number, tint: number, n = 6) {
    for (let i = 0; i < n; i++) {
      const o = this.vfx.x('mote', x0, y0, 8, { tint });
      const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 30, my = Math.min(y0, y1) - 14 - Math.random() * 18;
      const k = { t: 0 };
      this.tweens.add({ targets: k, t: 1, delay: i * 45, duration: 320, ease: 'Sine.easeInOut',
        onUpdate: () => { const a = 1 - k.t; o.setPosition(a * a * x0 + 2 * a * k.t * mx + k.t * k.t * x1, a * a * y0 + 2 * a * k.t * my + k.t * k.t * y1); },
        onComplete: () => { o.destroy(); if (i === n - 1) this.vfx.flare(x1, y1, tint, 0.45, 220); } });
    }
  }

  /** a centre banner (floor intro, boss phase, rage): queued, so two never sit on top of each other */
  /** the PvP time-out verdict plate (presentation only) */
  private timeoutPlate(pv: NonNullable<BattleState['pvp']>) {
    const W = this.scale.width, H = this.scale.height, cy = H * 0.42;
    const g = this.add.graphics();
    g.fillStyle(0x04060e, 0.82).fillRect(0, cy - 50, W, 100);
    g.fillStyle(0xc79a3e, 0.8).fillRect(0, cy - 50, W, 2).fillRect(0, cy + 48, W, 2);
    const t1 = this.add.text(W / 2, cy - 20, this.st.result === 'win' ? 'ฝั่งซ้ายชนะ' : 'ฝั่งขวาชนะ', { fontFamily: FONT, fontSize: '34px', fontStyle: '700', color: '#f6dc94', stroke: '#04060e', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = this.add.text(W / 2, cy + 22, timeoutText(Math.round(pv.limit), pv), { fontFamily: FONT, fontSize: '19px', color: '#d8dcea', stroke: '#04060e', strokeThickness: 4, align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5);
    this.ui.add([g, t1, t2]);
  }

  /** PvP sudden death: a banner at each step and a standing line (presentation only) */
  private sudden(e: Extract<BattleEvent, { t: 'sudden' }>) {
    audio.play('telegraph');
    this.banner(e.step === 1 ? 'ช่วงชี้ขาด!' : `ช่วงชี้ขาด ขั้น ${e.step}`, `เกราะเหลือ ${e.def}% • ฮีลและโล่เหลือ ${e.heal}%`);
    const txt = `ช่วงชี้ขาด ขั้น ${e.step} — เกราะ ${e.def}% • ฮีล/โล่ ${e.heal}%`;
    if (!this.sdT) {
      this.sdT = this.add.text(this.scale.width / 2, 142, txt, { fontFamily: FONT, fontSize: '17px', color: '#ffb08a', fontStyle: '600', stroke: '#04060e', strokeThickness: 4 }).setOrigin(0.5);
      this.ui.add(this.sdT);
    } else this.sdT.setText(txt);
  }

  private banner(title: string, sub: string) {
    if (this.time.now < this.bannerUntil || this.bannerQ.length) { if (this.bannerQ.length < 3) this.bannerQ.push([title, sub]); return; }
    this.showBanner(title, sub);
  }

  private showBanner(title: string, sub: string) {
    const W = this.scale.width, y = 236;
    // a navy band with gold hairlines (the hub's panels), text in gold over it
    const g = this.add.graphics();
    g.fillGradientStyle(0x04060e, 0x04060e, 0x0e1630, 0x0e1630, 0, 0.85, 0, 0.85).fillRect(0, y - 46, W / 2, 92);
    g.fillGradientStyle(0x0e1630, 0x0e1630, 0x04060e, 0x04060e, 0.85, 0, 0.85, 0).fillRect(W / 2, y - 46, W / 2, 92);
    g.fillStyle(0xc79a3e, 0.8).fillRect(W * 0.15, y - 46, W * 0.7, 1).fillRect(W * 0.15, y + 45, W * 0.7, 1);
    const t1 = this.add.text(W / 2, y - 14, title, { fontFamily: FONT, fontSize: '40px', color: '#f6dc94', fontStyle: '600', stroke: '#04060e', strokeThickness: 5 }).setOrigin(0.5);
    const t2 = this.add.text(W / 2, y + 24, sub, { fontFamily: FONT, fontSize: '19px', color: '#bfe8ff', stroke: '#04060e', strokeThickness: 3 }).setOrigin(0.5);
    this.ui.add([g, t1, t2]);
    const box = { active: true } as unknown as Phaser.GameObjects.GameObject;
    this.labels.push({ kind: 'banner', o: box, r: { x: 0, y: y - 46, w: W, h: 92 } });
    // 1.3 s (scene time) on screen, then the next one
    this.bannerUntil = this.time.now + 1350;
    [g, t1, t2].forEach(o => this.tweens.add({ targets: o, alpha: 0, delay: 900, duration: 400, onComplete: () => { o.destroy(); (box as { active: boolean }).active = false; } }));
  }

}
