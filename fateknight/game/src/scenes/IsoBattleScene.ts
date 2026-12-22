import { isSpell, spellElement } from './spellElement';
import Phaser from 'phaser';
import { audio } from '../audio/sfx';
import { hpShare, skillOf, type Side, type Unit } from '../core/battle';
import { BRAWL_COLS, type TeamCol } from '../ui/brawlCols';
import { rimAngle } from '../core/field/brawl';
import { gwSquadOf } from '../core/field/guildwar';
import { CLASSES, ENEMIES, SKILLS, type SkillMotion } from '../core/data';
import { brawlOrder, FIELD, fieldAdvance, fieldSimulate, type FieldEvent, type FieldState, type Zone } from '../core/field/field';
import { LEAGUES, timeoutText } from '../core/arena';
import { colosseumTorches, paintColosseum, paintRoyalBox } from './colosseum';
import type { Shape } from '../core/field/shapes';
import { UI_FONT_STACK } from '../ui/font';
import { BattleHud } from './BattleHud';
import { SPRITES } from './BootScene';
import { crispKey, crispScale, type CrispName } from './CrispTex';
import { FxKit, KIT_PAL, asFamily, loadKits, type KitFamily, type KitLook, type KitPos } from './FxKit';
import { kitVar } from './kitVar';
import { KnightAura } from './KnightAura';
import { DRAGON_AURA, DragonAura } from './DragonAura';
import { COL, Vfx } from './Vfx';
import type { KitFx, SkillDef } from '../core/data';
import { SigFx, TRAVEL_MS, type SigPos } from './sig/SigFx';
import { KNIGHT_SIG, sigOf } from './sig/table';
import { SKILL_TH, surgeLine } from './barks';
import { facingAnim, type Facing } from './isoFacing';
import { sheetMeta } from './sheets';
import { LEGEND_COL, LEGEND_TH, LegendShow, crApply, crAttach, crDestroy, crDismiss, crForm, crStrike, isCreature, legendOf, type CrBody } from './Creatures';
import { cartOf, isEscort, type EscortState } from '../core/field/escort';
import { isFieldQuest, questAdvance, type QuestBattle } from '../core/questBattle';
import { ESCORT_GRADE_TH, escortGrade } from '../game/quests';
import { paintCitySquare, paintEscortRoad, paintFloorMarks, type FloorMarks } from './isoBackdrops';
import { CART_ART, cartKey, paintCart, type CartCargo } from './isoCart';
import { hasPainted, hasProp, paintedFile, paintedKey, propFile, type IsoBackdrop, type IsoProp } from './isoArt';
import { bannerWidth, bossBadge, bossFaceKey, bannerFaces, loadBossArt } from './bossArt';

/**
 * The iso arena (stage-1 prototype; the sim is core/field/field.ts). A fixed camera over a diamond floor drawn by code
 * in the game's dark gothic palette, braziers on the corners; units sorted by depth with shadows, HP bars, damage numbers
 * and status words; boss telegraphs and ground zones drawn as flat shapes on the floor; crisp effect pieces only
 * (scenes/CrispTex.ts), never soft glow blobs. Presentation only: it reads the state and never writes it.
 *
 * PvP (ลานประลองกลาดิเอเตอร์, `pvp` set): two knight teams, side A ('p') on the left in gold, side B ('e') on the right
 * in crimson: foot rings and HP bars in the team colours, the HUD's two rows of cards (gold / crimson frames), a plate
 * at the bottom with both names and a tug-of-war bar of the HP shares (who is winning), the colosseum backdrop
 * (scenes/colosseum.ts), a winner banner, and a skip button (the result is already fixed by the seed).
 *
 * Quest (an iso escort, core/field/escort.ts; the state is a field quest): the cart drawn by code (scenes/isoCart.ts)
 * with live crisp lantern flames and its own HP plate, the convoy's road ahead marked with arrows to the exit, the
 * objective and the wave / kill plate, the forest-road or city-gate backdrop (scenes/isoBackdrops.ts), the quest's
 * own result (why it ended, the cart's HP left and its grade). Watch only: no exit, no skip; the knights who fall are
 * injured (the HUD says so). Any backdrop may be a painted file instead (scenes/isoArt.ts).
 *
 * Brawl (ศึกตะลุมบอน, `brawl` set; the state is a free-for-all, core/field/brawl.ts): every team in its own colour
 * (ui/brawlCols.ts; the player's always gold) on foot rings, HP bars and a name tag floating over the team, the player's
 * knights with a gold chevron over their bars; a pennant per team at its start on the rim; the closing ring drawn as a
 * hard line on the floor; a standings plate (each team's knights standing and HP share, its place once it is out); the
 * damage numbers thinned (small hits merged, other teams' fights only show crits and big blows).
 *
 * Guild war (ศึกชิงปราสาท, `guild` set; core/field/guildwar.ts: two alliances of up to three teams, one side each):
 * drawn as a brawl of two sides, with alliance A in cool hues and B in warm ones, one hue per team (foot rings, HP
 * bars, the standings plate), a name tag per team carrying its guild's tag, the player's own knights chevroned.
 */
export interface IsoSide { name: string; rating: number; league: number; power: number; /** replaces the league line (tournament: house and seed) */ tag?: string }
export interface IsoInit {
  state: FieldState; title: string; sub: string;
  /** sprite sheets the fight will show (the app loads them before the scene starts) */
  sheets?: string[];
  /** a PvP fight: the two sides as the arena shows them */
  pvp?: { a: IsoSide; d: IsoSide; replay?: boolean; stake?: number;
    /** งานประลองของราชา (ui/tourneyUi.ts): the round's name on the plate, the King's box in the colosseum, the winner goes through / is crowned */
    tourney?: { round: string; royal: boolean; final: boolean } };
  /** a brawl (ศึกตะลุมบอน, ui/brawlUi.ts): the teams in the order the fight has them (team 0 = the player's, side 'p') */
  brawl?: { teams: { name: string; kind: 'you' | 'player' | 'bot'; power: number }[]; replay?: boolean };
  /** the colosseum (สนามโคลอสเซียม, ui/colosseumUi.ts): ten gladiators on side 'p' (g0 = the player's) against one boss; `bossName` for the intro */
  colo?: { gladiators: { name: string; kind: 'you' | 'player' | 'bot' | 'guild'; power: number }[]; bossName: string; replay?: boolean };
  /** a guild war battle (ui/guildUi.ts): the two alliances, side A = 'p', side B = 'f1'; `mine` = the player's guild */
  guild?: { a: GwSide; b: GwSide; replay?: boolean; practice?: boolean; castle?: boolean };
}
export interface GwSide { name: string; tag: string; squads: { name: string; you?: boolean }[]; mine?: boolean }
/** guild war: alliance A cool, alliance B warm, a hue per team (presentation only) */
const GW_COLS: TeamCol[][] = [
  [{ hex: 0x4f9cff, lo: 0x1d3f80, css: '#4f9cff', th: 'ฟ้า' }, { hex: 0x3fd8d0, lo: 0x166a66, css: '#3fd8d0', th: 'เขียวน้ำทะเล' }, { hex: 0xa88aff, lo: 0x4a2a8a, css: '#a88aff', th: 'ม่วง' }],
  [{ hex: 0xff4a5a, lo: 0x8a1a2a, css: '#ff4a5a', th: 'แดง' }, { hex: 0xff9a2a, lo: 0x8a4a10, css: '#ff9a2a', th: 'ส้ม' }, { hex: 0xff6ad0, lo: 0x8a2a6e, css: '#ff6ad0', th: 'ชมพู' }],
];
/** team colours of a PvP fight: side A gold, side B crimson (the HUD's card frames use the same two) */
const TEAM = { p: 0xf0c860, e: 0xff5a6a } as const;
const TEAM_LO = { p: 0x8a6526, e: 0x8a1a2a } as const;

const ZOOM = 2;
const FONT = UI_FONT_STACK;
/** floor projection: floor (x, y) -> world (sx, sy), a 2:1 diamond; HALF = half the diamond's width in world px */
const L = FIELD.L, HALF = 262, A = HALF / L, CX = 320, TOP = 86;
const SX = (x: number, y: number) => CX + (x - y) * A;
const SY = (x: number, y: number) => TOP + (x + y) * A / 2;
/** a floor circle of radius r drawn on screen: half-width / half-height of its ellipse */
const RX = (r: number) => r * A * Math.SQRT2, RY = (r: number) => r * A * Math.SQRT1_2;
const SLAB = 9;

const DMG_CHARS = '0123456789+-!', DMG_ROWS = ['white', 'crit', 'hurt', 'heal'];
const STATUS_TH: Record<string, [string, string]> = {
  poison: ['พิษ', '#8cf06a'], burn: ['ไฟลุก', '#ff9a4a'], slow: ['ช้าลง', '#8cb8ff'], mark: ['ถูกหมาย', '#ff6aa0'], stun: ['มึน!', '#ffe060'],
  weaken: ['อ่อนแรง', '#c090f0'], curse: ['คำสาป', '#c070ff'], stagger: ['เซ!', '#fff0a0'], sunder: ['เกราะแตก', '#e0b080'],
  silence: ['ผนึกเวท', '#d0b0ff'], doom: ['ตราหายนะ', '#ffc040'], blind: ['ตาพร่า', '#e8d090'], fear: ['หวาดกลัว', '#a898e0'], rot: ['เน่า', '#a0d070'],
  chill: ['หนาวเหน็บ', '#9fe0ff'], freeze: ['แช่แข็ง!', '#d0f6ff'],
};
const ZONE_COL: Record<string, number> = { poison: 0x6cf04a, burn: 0xff7a2a, slow: 0x7fc8ff };
const FX_COL: Record<string, number> = { heavy: 0xffc850, slash: 0xcfe0ff, arrow: 0xb8f08a, rune: 0xb47cff, holy: 0xfff2b0, shield: 0x7ff3ff,
  dark: 0xff2a48, poison: 0x7cf04a, bite: 0xff6a5a };
const TELE = 0xff3a3a, TELE_HI = 0xffb070;
/** the field's bodies against the lane battle's knights (the kit parts and their offsets shrink by this) */
const ISO_BODY = 0.56;
/** legends on the field: the knights' scale (their art is sized against a knight, art/summon_beasts.py) */
const ISO_LEGEND = 0.64;
/** statuses a knight kit leaves as a lasting seal under the target (as in the lane battle) */
const BIND_STATUS = new Set(['stun', 'slow', 'curse', 'stagger', 'weaken', 'mark', 'sunder', 'silence', 'doom', 'blind', 'fear', 'rot', 'freeze']);

interface View {
  id: string;
  /** the orbiting light motes every knight wears (KnightAura.ts) */
  aura?: KnightAura | DragonAura;
  spr: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Image;
  sheet: string;
  anim: string; key: string;
  /** one-shot animation (hit, attack) keeps playing until this scene time */
  lockUntil: number;
  dead: boolean; deadAt: number;
  scale: number;
  /** HP bar height above the feet (world px) */
  h: number;
  act?: object;
  alt: boolean;
  /** a jump (dive, hook, charge) is eased in from where the unit was drawn: offset in world px */
  jx: number; jy: number;
  /** presentation-only motion (lunge, wind-up, knock-back: ox / oy; a leap's height: lift; a stagger: tilt in degrees) */
  ox: number; oy: number; lift: number; tilt: number;
  /** the wind-up was a leap: the strike lands it */
  leaping?: boolean;
  flashUntil: number;
  /** last frame stamp the unit was seen in the state (views of units gone from it are let go) */
  seen: number;
  /** the damage number over it still counting up (a brawl merges small hits into it) */
  pop?: Pop;
  /** last world position drawn */
  x: number; y: number;
  side: Side; boss: boolean; elite: boolean; minion: boolean;
  /** a knight (either side): HP bar, calls, ultimate names */
  knight: boolean;
  words: Record<string, number>;
  /** ailments the unit carries (status words pop only when one lands fresh) */
  on: Set<string>;
  /** the escort's cart (drawn by code, no animation) and the crisp pieces riding on it: [image, dx, dy] */
  cart?: { cargo: CartCargo; bits: [Phaser.GameObjects.Image, number, number][]; ghost: Phaser.GameObjects.Image };
  /** a summoner creature's look (scenes/Creatures.ts) */
  cr?: CrBody;
}

interface Burst { img: Phaser.GameObjects.Image; free: boolean }
interface Pop { box: Phaser.GameObjects.Container; glyphs: Phaser.GameObjects.Image[]; free: boolean; t0: number; dur: number; x: number; y: number; dx: number; rise: number; s: number;
  /** what it shows (a brawl merges a quick run of small hits on one unit into one number) */
  amt: number; row: string; owner?: View }
interface Word { t: Phaser.GameObjects.Text; free: boolean; t0: number; dur: number; x: number; y: number }


/** a name cut to about `n` characters with an ellipsis, never splitting a Thai vowel or tone mark from its consonant */
function clip(s: string, n: number): string {
  if (s.length <= n + 1) return s;
  let k = n;
  while (k < s.length && /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(s[k])) k++;
  return s.slice(0, k) + '…';
}

export class IsoBattleScene extends Phaser.Scene {
  private init0!: IsoInit;
  private st!: FieldState;
  private world!: Phaser.GameObjects.Layer;
  private ui!: Phaser.GameObjects.Layer;
  private hud!: BattleHud;
  private views = new Map<string, View>();
  private freeViews: View[] = [];
  private gnd!: Phaser.GameObjects.Graphics;
  private fxg!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private bursts: Burst[] = [];
  private pops: Pop[] = [];
  private words: Word[] = [];
  private projs = new Map<number, Phaser.GameObjects.Image>();
  /** per-knight skill signatures (sig/SigFx.ts) and the travel shapes riding the projectiles */
  private sig!: SigFx;
  /** the lane battle's effects, brought to the field: family kits (sized to the field's smaller bodies) and the crisp
   *  Vfx library (slashes, hits, heals, runes); a knight-kit projectile riding each orb */
  private vfx!: Vfx;
  private kit!: FxKit;
  private kitMark = new Map<string, KitFamily>();
  private kprojs = new Map<number, { obj: Phaser.GameObjects.Image; done: () => void }>();
  /** hit-stop / slow-motion windows (real ms) and the last shake, as in the lane battle */
  private hitstopUntil = 0; private slowUntil = 0; private shakeAt = 0;
  private projSig = new Map<number, () => void>();
  private flashes: { shape: Shape; col: number; t0: number; dur: number }[] = [];
  private bolts: { pts: number[]; col: number; t0: number; dur: number }[] = [];
  private carry = { acc: 0 };
  private speed = 1;
  private static speedPref = 1;
  private paused = false;
  private fighting = false;
  private frame = 0;
  private waveT!: Phaser.GameObjects.Text;
  private killT!: Phaser.GameObjects.Text;
  private waveS = '';
  private killS = '';
  private plate!: Phaser.GameObjects.Graphics;
  private bossT?: Phaser.GameObjects.Text;
  /** the boss plate's painted portrait (scenes/bossArt.ts) and whose it is */
  private bossF?: { id: string; parts: Phaser.GameObjects.GameObject[] };
  private bannerQ: [string, string, string, string?][] = [];
  private bannerUntil = 0;
  /** PvP sudden death (BattleEvent 'sudden'): the line under the top HUD while it lasts */
  private sdT?: Phaser.GameObjects.Text;
  private leaving = false;
  private pvp = false;
  /** a brawl: each side's colour and team index; the name tags, the standings plate */
  private brawl = false;
  /** the colosseum: the name tags (one per gladiator, by unit id) */
  private colo = false;
  private ctags: { id: string; t: Phaser.GameObjects.Text; y: number }[] = [];
  private bcol = new Map<Side, TeamCol & { ix: number }>();
  /** guild war: the init, the side the player's guild is on (a brawl: 'p') */
  private gw?: NonNullable<IsoInit['guild']>;
  private mySide: Side = 'p';
  private tags: { side: Side; t: Phaser.GameObjects.Text; y: number; sq?: number }[] = [];
  private stand?: { rows: Phaser.GameObjects.Text[]; sig: string[] };
  private ringWarned = false;
  private tug?: { names: Phaser.GameObjects.Text[]; pct: Phaser.GameObjects.Text[] };
  /** an iso escort quest (null otherwise) */
  private esc: (EscortState & QuestBattle) | null = null;
  private goalT?: Phaser.GameObjects.Text;
  private cartT?: Phaser.GameObjects.Text;
  private cartS = '';

  constructor() { super('iso'); }

  init(data: IsoInit) {
    this.init0 = data;
    this.bannerQ = []; this.bannerUntil = 0; this.leaving = false; this.sdT = undefined;
    this.gw = data.guild && data.state.field.brawl ? data.guild : undefined;
    this.brawl = (!!data.brawl || !!this.gw) && !!data.state.field.brawl;
    this.mySide = this.gw ? (this.gw.b.mine ? 'f1' : this.gw.a.mine ? 'p' : 'none' as Side) : 'p';
    this.pvp = !!data.pvp || this.brawl;
    this.colo = !!data.colo && !this.pvp;
    this.ctags = [];
    this.tug = undefined;
    this.bcol.clear(); this.tags = []; this.stand = undefined; this.ringWarned = false;
    if (this.gw) data.state.field.brawl!.sides.forEach((sd, ix) => this.bcol.set(sd, { ...GW_COLS[ix][0], ix }));
    else if (this.brawl) data.state.field.brawl!.sides.forEach((sd, ix) => this.bcol.set(sd, { ...BRAWL_COLS[ix % BRAWL_COLS.length], ix }));
    this.esc = isEscort(data.state) && isFieldQuest(data.state) ? (data.state as unknown as EscortState & QuestBattle) : null;
    // text objects of a previous run were destroyed with its scene: never write to them again
    this.goalT = undefined; this.cartT = undefined; this.roadT = undefined; this.bossT = undefined; this.bossF = undefined;
    this.cartS = ''; this.waveS = ''; this.killS = '';
  }

  /** a side's colour (PvP: gold / crimson; a brawl: its team's) and the darker one for minions and frames */
  private tc(side: Side): number { return this.brawl ? this.bcol.get(side)?.hex ?? 0xffffff : TEAM[side as 'p' | 'e'] ?? 0xffffff; }
  private tlo(side: Side): number { return this.brawl ? this.bcol.get(side)?.lo ?? 0x808080 : TEAM_LO[side as 'p' | 'e'] ?? 0x808080; }
  private tcss(side: Side): string { return this.brawl ? this.bcol.get(side)?.css ?? '#ffffff' : side === 'p' ? '#ffe080' : '#ffa0aa'; }
  /** guild war: the team (alliance, index) a unit belongs to (a minion: its owner's) */
  private squadOf(u: { id: string; minion?: { owner: string } }): { a: 0 | 1; j: number } | undefined { return gwSquadOf(u.minion ? u.minion.owner : u.id); }
  private squadCol(u: { id: string; minion?: { owner: string } }): TeamCol | undefined { const q = this.gw ? this.squadOf(u) : undefined; return q ? GW_COLS[q.a][q.j % 3] : undefined; }
  private squadYou(u: { id: string; minion?: { owner: string } }): boolean {
    if (!this.gw) return false;
    const q = this.squadOf(u);
    return !!q && !!(q.a ? this.gw.b : this.gw.a).squads[q.j]?.you;
  }

  /** the painted props this fight may use: the escort's wagon and the convoy's exit gate; on a painted backdrop the team
   *  banners beside a duel's two sides and braziers at the corners of the trial hall / city square */
  private props(): IsoProp[] {
    const out: IsoProp[] = [];
    if (this.esc) { out.push('iso_prop_wagon'); if (this.esc.escort.mode === 'convoy') out.push('iso_prop_gate'); }
    const b = this.backdrop();
    if (hasPainted(b)) {
      if (this.pvp && !this.brawl) out.push('iso_prop_banner_gold', 'iso_prop_banner_crimson');
      if (b === 'iso_trial_hall' || b === 'iso_city_square') out.push('iso_prop_brazier');
    }
    return out.filter(hasProp);
  }
  private prop(n: IsoProp) { return hasProp(n) && this.textures.exists(n); }

  /** which backdrop this fight stands on (a painted file may replace the code painting: scenes/isoArt.ts) */
  private backdrop(): IsoBackdrop {
    if (this.esc) return this.esc.quest.spec.field?.backdrop === 'gate' ? 'iso_city_square' : 'iso_escort_road';
    const t = this.init0.pvp?.tourney;
    if (t) return t.final ? 'iso_colosseum_final' : 'iso_colosseum_royal';
    return this.pvp || this.colo ? 'iso_colosseum_night' : 'iso_trial_hall';
  }

  preload() {
    const ids = new Set(this.init0.state.units.filter(u => !u.minion && CLASSES[u.defId]).map(u => u.defId));
    for (const id of ids) if (!this.textures.exists(`dex_${id}`)) this.load.image(`dex_${id}`, `assets/dex/${id}.webp`);
    // the painted family kits of the knights in this fight (only theirs: the rest are dropped from the GPU, FxKit.loadKits)
    loadKits(this, [...ids].map(id => asFamily(CLASSES[id].family)));
    // the painted backdrop this fight stands on (only that one) and the props it sets on the floor (scenes/isoArt.ts)
    const art = paintedFile(this.backdrop());
    if (art && !this.textures.exists(art[0])) this.load.image(art[0], art[1]);
    for (const n of this.props()) { const f = propFile(n); if (f && !this.textures.exists(f[0])) this.load.image(f[0], f[1]); }
    // the painted portraits of the bosses on this field (now or in a later wave; scenes/bossArt.ts)
    loadBossArt(this, [...this.init0.state.units.map(u => u.defId), ...(this.init0.state.field?.waves ?? []).flatMap(w => w.groups.flatMap(g => g.ids))]);
    this.load.once('complete', () => {
      for (const id of ids) if (this.textures.exists(`dex_${id}`)) this.textures.get(`dex_${id}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    });
  }

  /** summoner legends (scenes/Creatures.ts) */
  private legends!: LegendShow;

  create() {
    this.st = this.init0.state;
    this.world = this.add.layer();
    this.ui = this.add.layer();
    const cam = this.cameras.main;
    cam.setZoom(ZOOM).setBounds(0, 0, 640, 360).centerOn(320, 180);
    cam.ignore(this.ui);
    const uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    uiCam.ignore(this.world);

    this.buildFloor();
    this.gnd = this.add.graphics().setDepth(-500);
    this.fxg = this.add.graphics().setDepth(9000);
    this.bars = this.add.graphics().setDepth(9500);
    this.world.add([this.gnd, this.fxg, this.bars]);
    this.shadowTexture();
    this.vfx = new Vfx(this, this.world);
    this.kit = new FxKit(this, this.world);
    this.kit.body = ISO_BODY;
    this.kitMark.clear();
    this.hitstopUntil = 0; this.slowUntil = 0; this.shakeAt = 0;
    this.sig = new SigFx(this, this.world, { pos: id => this.spos(id) }, { up: y => y + 30, flat: () => -390, max: this.brawl ? 120 : 96 });
    this.sig.prepare(this.st.units.filter(u => !u.minion && KNIGHT_SIG[u.defId]).map(u => u.defId));
    this.legends = new LegendShow(this, this.world, ISO_LEGEND, (x, y, col, big) => {
      this.burst('ring', x, y, col, big ? 26 : 18, 380, 1);
      this.burst('spark', x, y - 12, col, big ? 18 : 12, 260, 0);
    }, 8000);

    const cargoId = this.esc?.escort.cargo;
    this.hud = new BattleHud(this, this.ui, this.st, { title: this.init0.title, sub: this.init0.sub, ...(this.pvp || this.esc || this.colo ? { safe: true, fallenWord: 'บาดเจ็บ' } : {}),
      ...(cargoId ? { skip: (u: Unit) => u.id === cargoId } : this.colo ? { skip: (u: Unit) => u.id !== 'g0' } : {}),
      onPause: () => this.togglePause(), onSpeed: n => this.setSpeed(n) });
    this.buildPlates();
    this.input.keyboard?.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard?.on('keydown-ONE', () => this.setSpeed(1));
    this.input.keyboard?.on('keydown-TWO', () => this.setSpeed(2));
    this.input.keyboard?.on('keydown-THREE', () => this.setSpeed(3));
    this.events.once('shutdown', () => this.reset());
    this.carry = { acc: 0 };
    this.setSpeed(IsoBattleScene.speedPref);
    this.paused = false;
    audio.music(this.init0.colo || this.st.units.some(u => u.boss && u.side !== 'p') ? 'boss' : 'battle');
    for (const u of this.st.units) if (u.alive) this.view(u);
    this.banner(this.init0.title, this.init0.sub, '#f6dc94');
    if (this.init0.colo) this.banner(this.init0.colo.bossName, 'บอสสุดโหดถูกปล่อยลงสนาม — ทั้งสิบรวมกันสู้!', '#ff9a8a');
    if (this.esc) this.banner(this.goal(), this.esc.escort.mode === 'convoy' ? 'ศัตรูจะซุ่มโจมตีจากข้างทาง' : `ศัตรูบุก ${this.st.field.waves.length} ระลอก`, '#ffe9a0');
    this.fighting = false;
    this.time.delayedCall(900, () => { this.fighting = true; });
  }

  private reset() {
    // the scene's display list is torn down with it: only forget the pooled objects
    this.legends?.clear();
    for (const v of [...this.views.values(), ...this.freeViews]) if (v.cr) { crDestroy(v.cr); v.cr = undefined; }
    this.views.clear();
    this.freeViews = [];
    this.bursts = []; this.pops = []; this.words = [];
    this.projs.clear();
    this.projSig.clear();
    this.sig?.clear();
    this.vfx?.clear();
    this.kit?.clear();
    this.kprojs.clear();
    this.flashes = []; this.bolts = [];
  }

  // ------------------------------------------------------------------ flow
  private togglePause() { this.paused = !this.paused; this.hud.setPaused(this.paused); }
  private setSpeed(n: number) { this.speed = n; IsoBattleScene.speedPref = n; this.hud.setSpeed(n); }

  /** hand back to the app outside this frame (the app stops the scene; nothing may draw after that) */
  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.fighting = false;
    setTimeout(() => this.game.events.emit('iso-done', this.st), 0);
  }

  update(_t: number, deltaMs: number) {
    if (!this.st || this.leaving) return;
    const now0 = this.time.now;
    const factor = now0 < this.hitstopUntil ? 0.05 : now0 < this.slowUntil ? 0.35 : 1;
    const scale = this.paused ? 0 : this.speed * factor;
    this.anims.globalTimeScale = scale || 0.0001;
    this.tweens.timeScale = scale || 0.0001;
    this.vfx.update(scale);
    if (this.fighting && !this.paused && this.st.phase !== 'done') {
      const step = Math.min(0.1, deltaMs / 1000) * this.speed * factor;
      const ev = this.esc ? (questAdvance(this.esc, step, this.carry) as FieldEvent[]) : fieldAdvance(this.st, step, this.carry);
      for (const e of ev) this.handle(e);
      if ((this.st.phase as string) === 'done') {
        this.fighting = false;
        const win = this.st.result === 'win';
        audio.result(win);
        const f = this.st.field;
        if (this.esc) { this.questResult(); this.time.delayedCall(3400, () => this.leave()); return; }
        if (this.gw) this.gwBanner();
        else if (this.brawl) this.brawlBanner();
        else if (this.colo) this.coloBanner();
        else if (this.pvp) this.winnerBanner();
        else this.banner(win ? 'ชนะ! เคลียร์ทุกคลื่น' : f.ended === 'time' ? 'หมดเวลา' : 'ทีมล้มทั้งหมด', `ล้มศัตรู ${f.kills}/${f.total} • ${Math.floor(this.st.time)} วินาที`, win ? '#ffe9a0' : '#ff8a8a');
        this.time.delayedCall(this.pvp ? 3200 : 2600, () => this.leave());
      }
    }
    this.frame++;
    const dt = this.paused ? 0 : Math.min(0.1, deltaMs / 1000) * this.speed * factor;
    this.sync();
    this.kit.follow(id => this.kpos(id));
    this.drawGround();
    this.drawProjectiles();
    this.sig.update(dt * 1000);
    this.legends.update(this.time.now / 1000);
    this.tickFx(dt);
    this.hud.update(this.st);
    this.updatePlates();
    this.pumpBanner();
  }

  // ------------------------------------------------------------------ floor
  /** the floor, its slab and the corner braziers, painted once onto a canvas at screen resolution (crisp at zoom 2) */
  private buildFloor() {
    const name = this.backdrop();
    if (hasPainted(name) && this.textures.exists(paintedKey(name))) {
      // a painted backdrop (scenes/isoArt.ts): the whole canvas, its lights painted in; the game's own floor marks over it
      this.textures.get(paintedKey(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.world.add(this.add.image(0, 0, paintedKey(name)).setOrigin(0).setDisplaySize(640, 360).setDepth(-1000));
      const kind: FloorMarks = this.esc ? (this.esc.escort.mode === 'convoy' ? 'road' : 'gate') : this.brawl ? 'brawl' : this.pvp ? 'pvp' : 'trial';
      const k = 2, geo = { W: 1280, H: 720, L, P: (x: number, y: number): [number, number] => [SX(x, y) * k, SY(x, y) * k], rx: (r: number) => RX(r) * k, ry: (r: number) => RY(r) * k };
      const cv = document.createElement('canvas');
      cv.width = geo.W; cv.height = geo.H;
      paintFloorMarks(cv.getContext('2d')!, geo, kind, this.esc?.escort.path, this.brawlStarts());
      const mk = 'iso_marks';
      if (this.textures.exists(mk)) this.textures.remove(mk);
      this.textures.addCanvas(mk, cv);
      this.world.add(this.add.image(0, 0, mk).setOrigin(0).setScale(0.5).setDepth(-999));
      this.floorProps();
      return;
    }
    if (this.esc) return this.buildEscortFloor();
    if (this.pvp || this.colo) return this.buildColosseum();
    const key = 'iso_floor';
    if (!this.textures.exists(key)) {
      const W = 1280, H = 720, k = 2;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const g = cv.getContext('2d')!;
      // night: a deep violet-black backdrop with a cold haze toward the top
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0d0b16'); bg.addColorStop(0.55, '#0a0910'); bg.addColorStop(1, '#060509');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // far wall: ranks of dark arches behind the floor
      g.fillStyle = '#100e18';
      for (let i = 0; i < 9; i++) {
        const x = 40 + i * 150, w = 90;
        g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 150); g.arc(x + w / 2, 150, w / 2, Math.PI, 0); g.lineTo(x + w, 330); g.closePath(); g.fill();
      }
      g.strokeStyle = '#1a1726'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const x = 40 + i * 150, w = 90; g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 150); g.arc(x + w / 2, 150, w / 2, Math.PI, 0); g.lineTo(x + w, 330); g.stroke(); }
      const P = (x: number, y: number): [number, number] => [SX(x, y) * k, SY(x, y) * k];
      // slab: the two near faces of the floor, stone courses
      const [lx, ly] = P(0, L), [bx, by] = P(L, L), [rx, ry] = P(L, 0), [tx, ty] = P(0, 0);
      const s = SLAB * k;
      const face = (ax: number, ay: number, cx: number, cy: number, col: string) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(ax, ay); g.lineTo(cx, cy); g.lineTo(cx, cy + s); g.lineTo(ax, ay + s); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.5;
        for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(ax, ay + s * i / 3); g.lineTo(cx, cy + s * i / 3); g.stroke(); }
        for (let i = 0; i <= 20; i++) { const t = i / 20, x = ax + (cx - ax) * t, y = ay + (cy - ay) * t; const o = (i % 2) * s / 3; g.beginPath(); g.moveTo(x, y + o); g.lineTo(x, y + o + s / 3); g.stroke(); }
      };
      face(lx, ly, bx, by, '#1b1824');
      face(bx, by, rx, ry, '#141119');
      // tiles: 10 x 10 flagstones, two stone tones, a lit north-west bevel and a dark south-east one
      const N = 10, T = L / N;
      let h = 2166136261;
      const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const c = [P(i * T, j * T), P((i + 1) * T, j * T), P((i + 1) * T, (j + 1) * T), P(i * T, (j + 1) * T)];
        const edge = i === 0 || j === 0 || i === N - 1 || j === N - 1;
        const ring = Math.max(Math.abs(i - 4.5), Math.abs(j - 4.5));
        const base = edge ? [40, 34, 50] : (i + j) % 2 ? [46, 42, 58] : [52, 47, 64];
        const n = (rnd() - 0.5) * 10 - ring * 1.2;
        g.fillStyle = `rgb(${base[0] + n | 0},${base[1] + n | 0},${base[2] + n | 0})`;
        g.beginPath(); g.moveTo(c[0][0], c[0][1]); for (let q = 1; q < 4; q++) g.lineTo(c[q][0], c[q][1]); g.closePath(); g.fill();
        // grout
        g.strokeStyle = '#100d16'; g.lineWidth = 2; g.stroke();
        // bevel: light on the two far edges, shadow on the two near ones
        g.strokeStyle = 'rgba(150,140,180,0.16)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(c[3][0] + 1, c[3][1]); g.lineTo(c[0][0], c[0][1] + 1.5); g.lineTo(c[1][0] - 1, c[1][1]); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        g.beginPath(); g.moveTo(c[1][0] - 1, c[1][1]); g.lineTo(c[2][0], c[2][1] - 1.5); g.lineTo(c[3][0] + 1, c[3][1]); g.stroke();
        // cracks on a few stones
        if (rnd() < 0.22) {
          const [ax, ay] = c[Math.floor(rnd() * 4)];
          const [mx, my] = P((i + 0.5) * T, (j + 0.5) * T);
          g.strokeStyle = 'rgba(8,6,12,0.75)'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(ax + (mx - ax) * 0.15, ay + (my - ay) * 0.15);
          let px = ax, py = ay;
          for (let q = 1; q <= 4; q++) { px = ax + (mx - ax) * q * 0.22 + (rnd() - 0.5) * 10; py = ay + (my - ay) * q * 0.22 + (rnd() - 0.5) * 5; g.lineTo(px, py); }
          g.stroke();
        }
      }
      // the arena's seal in the middle: thin dim-gold rings and spokes cut into the stone
      g.strokeStyle = 'rgba(199,154,62,0.22)'; g.lineWidth = 2;
      const [mx, my] = P(L / 2, L / 2);
      for (const r of [70, 110]) { g.beginPath(); g.ellipse(mx, my, RX(r) * k, RY(r) * k, 0, 0, Math.PI * 2); g.stroke(); }
      for (let a = 0; a < 8; a++) {
        const ang = a / 8 * Math.PI * 2;
        const [ax, ay] = P(L / 2 + Math.cos(ang) * 70, L / 2 + Math.sin(ang) * 70), [cx2, cy2] = P(L / 2 + Math.cos(ang) * 110, L / 2 + Math.sin(ang) * 110);
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(cx2, cy2); g.stroke();
      }
      // rim: a raised kerb along the floor's edge
      g.strokeStyle = '#4a4058'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(rx, ry); g.lineTo(bx, by); g.lineTo(lx, ly); g.closePath(); g.stroke();
      g.strokeStyle = 'rgba(199,154,62,0.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(tx, ty + 3); g.lineTo(rx - 5, ry); g.lineTo(bx, by - 3); g.lineTo(lx + 5, ly); g.closePath(); g.stroke();
      // braziers on the left, right and far corners: a stone post with an iron bowl
      for (const [px, py] of [[lx - 6, ly], [rx + 6, ry], [tx, ty - 4]]) {
        g.fillStyle = '#211c2b'; g.fillRect(px - 9, py - 44, 18, 44);
        g.fillStyle = '#2d2739'; g.fillRect(px - 9, py - 44, 18, 4);
        g.fillStyle = '#16121d'; g.fillRect(px + 3, py - 40, 6, 40);
        g.fillStyle = '#3a3140'; g.beginPath(); g.moveTo(px - 15, py - 50); g.lineTo(px + 15, py - 50); g.lineTo(px + 9, py - 42); g.lineTo(px - 9, py - 42); g.closePath(); g.fill();
        g.fillStyle = '#c79a3e'; g.fillRect(px - 15, py - 51, 30, 2);
      }
      this.textures.addCanvas(key, cv);
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    this.world.add(this.add.image(0, 0, key).setOrigin(0).setScale(0.5).setDepth(-1000));
    // live flames on the braziers: crisp tongues, flickering (no soft glow)
    const ADD = Phaser.BlendModes.ADD;
    for (const [px, py] of [[SX(0, L) - 3, SY(0, L)], [SX(L, 0) + 3, SY(L, 0)], [SX(0, 0), SY(0, 0) - 2]]) {
      for (let i = 0; i < 3; i++) {
        const tg = this.add.image(px + (i - 1) * 3.5, py - 25, crispKey('tongue')).setOrigin(0.5, 1).setBlendMode(ADD)
          .setTint(i === 1 ? 0xffb050 : 0xff6a20).setScale(crispScale(this, 'tongue', i === 1 ? 9 : 6)).setDepth(SY(L / 2, L / 2) - 400);
        this.world.add(tg);
        this.tweens.add({ targets: tg, scaleY: tg.scaleY * (1.25 + i * 0.1), scaleX: tg.scaleX * 0.85, duration: 180 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
  }

  /** the PvP backdrop: the colosseum painted once (scenes/colosseum.ts), live crisp flames on its torches */
  private buildColosseum() {
    const royal = !!this.init0.pvp?.tourney;
    const key = royal ? 'iso_colosseum_royal' : 'iso_colosseum';
    const k = 2;
    const geo = { W: 1280, H: 720, L, P: (x: number, y: number): [number, number] => [SX(x, y) * k, SY(x, y) * k], rx: (r: number) => RX(r) * k, ry: (r: number) => RY(r) * k };
    if (!this.textures.exists(key)) {
      const cv = document.createElement('canvas');
      cv.width = geo.W; cv.height = geo.H;
      paintColosseum(cv.getContext('2d')!, geo);
      if (royal) paintRoyalBox(cv.getContext('2d')!, geo);
      this.textures.addCanvas(key, cv);
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    this.world.add(this.add.image(0, 0, key).setOrigin(0).setScale(0.5).setDepth(-1000));
    const ADD = Phaser.BlendModes.ADD;
    for (const [px, py] of colosseumTorches(geo)) {
      for (let i = 0; i < 3; i++) {
        const tg = this.add.image(px / k + (i - 1) * 2.5, py / k + 2, crispKey('tongue')).setOrigin(0.5, 1).setBlendMode(ADD)
          .setTint(i === 1 ? 0xffb050 : 0xff6a20).setScale(crispScale(this, 'tongue', i === 1 ? 7 : 5)).setDepth(-900);
        this.world.add(tg);
        this.tweens.add({ targets: tg, scaleY: tg.scaleY * (1.25 + i * 0.1), scaleX: tg.scaleX * 0.85, duration: 170 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
  }

  /** painted props on the floor: the convoy's exit gate, team banners by a duel's two sides, braziers at the corners */
  private floorProps() {
    const put = (n: IsoProp, x: number, y: number, h: number, depth = y) => {
      if (!this.prop(n)) return;
      const img = this.add.image(x, y, n).setOrigin(0.5, 1);
      img.setScale(h / img.height).setDepth(depth);
      this.world.add(img);
    };
    const e = this.esc?.escort;
    if (e?.mode === 'convoy' && e.path) {
      const end = e.path[e.path.length - 1];
      put('iso_prop_gate', SX(end[0], end[1]) + 34, SY(end[0], end[1]) + 14, 78);
    }
    if (!hasPainted(this.backdrop())) return;
    const lx = SX(0, L), rx = SX(L, 0), y = SY(0, L);
    if (this.brawl) this.pennants();
    else if (this.pvp) { put('iso_prop_banner_gold', lx + 14, y - 20, 50, -950); put('iso_prop_banner_crimson', rx - 14, y - 20, 50, -950); }
    else if (!this.esc || e?.mode === 'hold') { put('iso_prop_brazier', lx + 4, y + 6, 46); put('iso_prop_brazier', rx - 4, y + 6, 46); }
  }

  /** an escort's backdrop: the forest road (convoy) or the city gate square (hold), painted once; live crisp flames on
   *  its lanterns and torches */
  private buildEscortFloor() {
    const esc = this.esc!;
    const road = esc.escort.mode === 'convoy' && esc.escort.path ? esc.escort.path : undefined;
    const key = road ? 'iso_escort_road' : 'iso_city_square';
    const k = 2;
    const geo = { W: 1280, H: 720, L, P: (x: number, y: number): [number, number] => [SX(x, y) * k, SY(x, y) * k], rx: (r: number) => RX(r) * k, ry: (r: number) => RY(r) * k };
    const cv = document.createElement('canvas');
    cv.width = geo.W; cv.height = geo.H;
    // the road follows this fight's own path, so it is painted for each fight (a few ms)
    const flames = road ? paintEscortRoad(cv.getContext('2d')!, geo, road) : paintCitySquare(cv.getContext('2d')!, geo);
    if (this.textures.exists(key)) this.textures.remove(key);
    this.textures.addCanvas(key, cv);
    this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.world.add(this.add.image(0, 0, key).setOrigin(0).setScale(0.5).setDepth(-1000));
    const ADD = Phaser.BlendModes.ADD;
    for (const [px, py] of flames) {
      for (let i = 0; i < 2; i++) {
        const tg = this.add.image(px / k + (i ? 0 : 0.6), py / k + 1, crispKey('tongue')).setOrigin(0.5, 1).setBlendMode(ADD)
          .setTint(i ? 0xffc060 : 0xff7a28).setScale(crispScale(this, 'tongue', i ? 3.5 : 5)).setDepth(-900);
        this.world.add(tg);
        this.tweens.add({ targets: tg, scaleY: tg.scaleY * (1.25 + i * 0.1), scaleX: tg.scaleX * 0.85, duration: 170 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
  }

  /** the escort's cart: its texture drawn by code once per cargo (scenes/isoCart.ts) */
  private cartView(v: View, u: Unit) {
    void u;
    const cargo = (this.esc!.quest.spec.field?.cargo ?? 'wagon') as CartCargo;
    // the painted wagon (iso_prop_wagon) when packed, else the code-drawn cart of this cargo (scenes/isoCart.ts)
    const painted = this.prop('iso_prop_wagon');
    const key = painted ? 'iso_prop_wagon' : cartKey(cargo), art = painted ? { w: 256, h: 256, ax: 128, ay: 250, flames: [] as [number, number][], gems: undefined } : CART_ART[cargo];
    if (!this.textures.exists(key)) { this.textures.addCanvas(key, paintCart(cargo)); this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR); }
    const sc = painted ? 0.27 : 0.5;
    v.sheet = key; v.scale = sc; v.h = art.ay * sc + 4;
    v.spr.stop();
    v.spr.setTexture(key).setScale(sc).setAlpha(1).setVisible(true).setFlipX(false).setAngle(0).setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    v.spr.setOrigin(art.ax / art.w, art.ay / art.h);
    v.shadow.setVisible(true).setAlpha(1).setScale(RX(34) / 30, RY(26) / 14);
    v.ring.setVisible(true).setTint(0xffd060).setAlpha(0.9).setScale(RX(38) / 29, RY(38) / 13);
    const ADD = Phaser.BlendModes.ADD;
    const bits: [Phaser.GameObjects.Image, number, number][] = [];
    for (const [dx, dy] of art.flames) {
      for (let i = 0; i < 2; i++) {
        const tg = this.add.image(0, 0, crispKey('tongue')).setOrigin(0.5, 1).setBlendMode(ADD).setTint(i ? 0xffd070 : 0xff8a30)
          .setScale(crispScale(this, 'tongue', i ? 2.2 : 3.2));
        this.world.add(tg);
        this.tweens.add({ targets: tg, scaleY: tg.scaleY * (1.3 + i * 0.1), scaleX: tg.scaleX * 0.8, duration: 150 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        bits.push([tg, dx, dy]);
      }
    }
    for (const [dx, dy] of art.gems ?? []) {
      const sp = this.add.image(0, 0, crispKey('spark')).setBlendMode(ADD).setTint(0x9ff0ff).setScale(crispScale(this, 'spark', 5)).setAlpha(0);
      this.world.add(sp);
      this.tweens.add({ targets: sp, alpha: 1, angle: 45, duration: 380, yoyo: true, repeat: -1, repeatDelay: 900 + dx * 40, delay: (dx + 20) * 50 });
      bits.push([sp, dx, dy]);
    }
    // a silhouette over the crowd when bodies in front hide the cart (it stays readable in a melee round it)
    const ghost = this.add.image(0, 0, key).setScale(sc).setOrigin(art.ax / art.w, art.ay / art.h).setTintMode(Phaser.TintModes.FILL).setTint(0xffe9a0).setAlpha(0).setDepth(9400);
    this.world.add(ghost);
    v.cart = { cargo, bits, ghost };
  }

  private shadowTexture() {
    if (this.textures.exists('iso_shadow')) return;
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 32;
    const g = cv.getContext('2d')!;
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.beginPath(); g.ellipse(32, 16, 30, 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath(); g.ellipse(32, 16, 31.5, 15.5, 0, 0, Math.PI * 2); g.fill();
    this.textures.addCanvas('iso_shadow', cv);
    // a crisp foot ring (team colour under knights, gold under elites, red under bosses)
    const rc = document.createElement('canvas');
    rc.width = 64; rc.height = 32;
    const r = rc.getContext('2d')!;
    r.strokeStyle = '#ffffff'; r.lineWidth = 2.5;
    r.beginPath(); r.ellipse(32, 16, 29, 13, 0, 0, Math.PI * 2); r.stroke();
    r.globalAlpha = 0.35; r.lineWidth = 1.2;
    r.beginPath(); r.ellipse(32, 16, 24, 10.5, 0, 0, Math.PI * 2); r.stroke();
    this.textures.addCanvas('iso_ring', rc);
  }

  // ------------------------------------------------------------------ units
  private sheetOf(u: Unit): string {
    return this.textures.exists(u.sprite) && SPRITES[u.sprite] ? u.sprite : 'e_bone_guard';
  }

  private view(u: Unit): View {
    let v = this.freeViews.pop();
    const sheet = this.sheetOf(u);
    if (!v) {
      const spr = this.add.sprite(0, 0, sheet, 0);
      const shadow = this.add.image(0, 0, 'iso_shadow');
      const ring = this.add.image(0, 0, 'iso_ring');
      this.world.add([shadow, ring, spr]);
      v = { id: '', spr, shadow, ring, sheet, anim: '', key: '', lockUntil: 0, dead: false, deadAt: 0, scale: 1, h: 30, alt: false, jx: 0, jy: 0, ox: 0, oy: 0, lift: 0, tilt: 0,
        flashUntil: 0, seen: 0, x: 0, y: 0, side: 'e', boss: false, elite: false, minion: false, knight: false, words: {}, on: new Set() };
    }
    const meta = SPRITES[sheet];
    v.id = u.id; v.sheet = sheet; v.anim = ''; v.key = ''; v.lockUntil = 0; v.dead = false; v.deadAt = 0; v.act = undefined; v.jx = 0; v.jy = 0;
    this.tweens.killTweensOf(v); v.ox = 0; v.oy = 0; v.lift = 0; v.tilt = 0; v.leaping = false; v.spr.setAngle(0);
    v.side = u.side; v.boss = u.boss; v.elite = !!u.elite; v.minion = !!u.minion; v.words = {}; v.on.clear();
    v.knight = !!u.knightUuid && !u.minion;
    v.cart = undefined;
    if (this.esc && u.id === this.esc.escort.cargo) {
      this.cartView(v, u);
      this.views.set(u.id, v);
      return v;
    }
    // a summoner creature is drawn at the knights' scale (its sheet is sized against a knight, art/summon_beasts.py)
    const cr = isCreature(sheet);
    v.scale = u.boss ? 0.62 : u.elite ? 0.78 : v.knight || cr ? 0.64 : 0.56;
    v.h = v.knight && meta.res ? 60 * v.scale : meta.tall ? Math.max(20, (meta.tall + 5) * v.scale) : Math.max(20, (meta.pivot[1] - meta.cell * (u.boss ? 0.22 : 0.3)) * v.scale / (meta.res ?? 1));
    // high detail sheets are drawn far below their size here: smooth, or the fine lines crawl
    if (meta.res) { v.scale /= meta.res; this.textures.get(sheet).setFilter(Phaser.Textures.FilterMode.LINEAR); }
    v.spr.setTexture(sheet, 0).setScale(v.scale).setAlpha(1).setVisible(true).setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    v.spr.setOrigin(meta.pivot[0] / meta.cell, meta.pivot[1] / meta.cell);
    const bw = Math.max(9, u.bw) * (u.boss ? 1.6 : 1.25);
    v.shadow.setVisible(true).setAlpha(1).setScale(RX(bw) / 30, RY(bw) / 14);
    // PvP: every unit wears its team's colour at its feet (a minion a darker one)
    const sqc = this.squadCol(u);
    const col = sqc ? (u.minion ? sqc.lo : sqc.hex) : this.pvp ? (u.minion ? this.tlo(u.side) : this.tc(u.side))
      : u.boss ? 0xff3a48 : u.elite ? 0xffc040 : u.side === 'p' && !u.minion ? KIT_PAL[asFamily(CLASSES[u.defId]?.family)].a : u.side === 'p' ? 0x7fd0ff : 0;
    v.ring.setVisible(!!col).setTint(col || 0xffffff).setAlpha(this.pvp ? 1 : u.side === 'p' ? 0.85 : 0.9).setScale(RX(bw + 2) / 29, RY(bw + 2) / 13);
    if (u.elite) v.spr.setTint(0xffe8c0);
    if (v.cr) { crDestroy(v.cr); v.cr = undefined; }
    if (cr) v.cr = crAttach(this, this.world, sheet);
    v.aura?.destroy(); v.aura = undefined;
    if (v.knight && CLASSES[u.defId]) {
      // every knight wears its family's orbiting motes; in a brawl another team's are reduced (two ring motes), and
      // dropped when the floor is crowded, so eight teams stay readable and cheap
      const other = this.brawl && u.side !== this.mySide;
      if (!other || this.st.units.filter(x => x.alive && !x.minion).length <= 22)
        v.aura = new KnightAura(this, this.world, asFamily(CLASSES[u.defId].family), u.rarity ?? 0, ISO_BODY, (u.x * 0.37 + u.y * 0.21) % 6.28, other, true);
    }
    // the Fire / Ice Dragon's embers or frost (DragonAura.ts: drawing only)
    if (u.boss && DRAGON_AURA[u.defId]) v.aura = new DragonAura(this, this.world, DRAGON_AURA[u.defId], ISO_BODY * (v.scale || 1) * 1.6, (u.x * 0.37) % 6.28, true);
    this.views.set(u.id, v);
    this.playAnim(v, u, 'idle', true);
    return v;
  }

  private dropView(v: View) {
    v.spr.setVisible(false).stop();
    v.shadow.setVisible(false);
    v.ring.setVisible(false);
  }

  private release(v: View) {
    if (v.cr) { crDestroy(v.cr); v.cr = undefined; }
    v.aura?.destroy(); v.aura = undefined;
    this.dropView(v);
    this.views.delete(v.id);
    this.freeViews.push(v);
  }

  private hasAnim(v: View, anim: string) { return !!SPRITES[v.sheet]?.anims[anim]; }

  private playAnim(v: View, u: Unit, anim: string, force = false) {
    if (v.cart) return;
    if (!this.hasAnim(v, anim)) anim = anim === 'attack2' || anim === 'skill' || anim === 'cast' || anim === 'ult' ? 'attack' : 'idle';
    const fa = facingAnim(this.anims, v.sheet, anim, (u.dir ?? 'SE') as Facing);
    v.spr.setFlipX(fa.flip);
    // a facing sheet has its own cell and pivot (scenes/sheets.ts)
    const meta = (fa.art === 'side' ? undefined : sheetMeta(`${v.sheet}@${fa.art === 'back' ? 'b' : 'f'}`)) ?? SPRITES[v.sheet];
    const pv = meta.pivot ?? SPRITES[v.sheet].pivot;
    const ox = pv[0] / meta.cell;
    v.spr.setOrigin(fa.flip ? 1 - ox : ox, pv[1] / meta.cell);
    if (!force && v.anim === anim && v.key === fa.key) return;
    v.anim = anim; v.key = fa.key;
    if (this.anims.exists(fa.key)) v.spr.play(fa.key);
  }

  private motionAnim(v: View, m: SkillMotion | undefined, basic: boolean): string {
    switch (m) {
      case 'leap': case 'power': return this.hasAnim(v, 'skill') ? 'skill' : 'attack';
      case 'cast': return this.hasAnim(v, 'cast') ? 'cast' : 'attack';
      case 'guard': return 'guard';
      default:
        if (basic) { v.alt = !v.alt; return v.alt && this.hasAnim(v, 'attack2') ? 'attack2' : 'attack'; }
        return 'attack';
    }
  }

  /** per frame: sprites follow the floor, sorted by depth; animations by what each unit is doing */
  private sync() {
    const now = this.time.now;
    const fr = this.frame;
    const bars = this.bars.clear();
    for (const u of this.st.units) {
      let v = this.views.get(u.id);
      if (!v) { if (!u.alive) continue; v = this.view(u); }
      v.seen = fr;
      if (!v.dead) { v.x = SX(u.x, u.y); v.y = SY(u.x, u.y); }
      if (!u.alive && !v.dead) {
        v.dead = true; v.deadAt = now;
        this.playAnim(v, u, 'death', true);
        v.ring.setVisible(false);
        if (v.cr) crDismiss(this, v.cr);
        // the cart is wrecked where it stands: darkened, tipped, its lanterns out
        if (v.cart) { v.spr.setTint(0x5a4a44).setAngle(-9); for (const [b] of v.cart.bits) b.setVisible(false); }
      }
      // jumps ease in from where the unit was drawn
      v.jx *= 0.82; v.jy *= 0.82;
      const x = v.x + v.jx + v.ox, y = v.y + v.jy + v.oy;
      v.spr.setPosition(x, y - v.lift).setDepth(y + (v.boss ? 0.5 : 0) + (v.lift > 4 ? 12 : 0));
      if (!v.cart && !v.dead) v.spr.setAngle(v.tilt);
      // a creature: bob / hover, lunge and squash, the rise out of its circle, see-through body and rim
      if (v.cr) crApply(v.cr, v.spr, now / 1000, u.moving && !v.dead, v.scale, (v.spr.flipX ? -1 : 1));
      v.shadow.setPosition(x, y).setDepth(-400);
      v.ring.setPosition(x, y).setDepth(-399);
      // an enraged boss: its red foot ring throbs (presentation only, from Unit.enraged)
      if (v.boss && u.enraged && !v.dead) v.ring.setTint(0xff2a1a).setAlpha(0.65 + 0.35 * Math.sin(now / 90));
      v.aura?.update(now / 1000, { x: v.spr.x, y: v.spr.y, h: v.h, depth: v.spr.depth, visible: !v.dead && v.spr.visible });
      if (v.cart) { this.syncCart(v, u, x, y, now); continue; }
      if (v.dead) continue;
      // a hit flashes a foe white for a blink; a knight reddens (it stays readable while it is being hit)
      const flash = now < v.flashUntil;
      if (flash && !v.knight && v.side === 'e' && !v.boss) v.spr.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
      // the painted bosses (core/roster.ts) have no back sheet: facing away, the front art is darkened the way the old back sheets were
      else v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(flash ? 0xff9a8a : v.on.has('freeze') ? 0x8fd8ff : v.elite ? 0xffe8c0 : v.boss && u.enraged ? 0xffb4a4
        : v.sheet.startsWith('b_new') && (u.dir === 'NE' || u.dir === 'NW') ? 0x808aa6 : 0xffffff);
      // freeze (PvP spell rider): the body holds its pose while the status lasts
      if (v.on.has('freeze') !== v.spr.anims.isPaused) { if (v.on.has('freeze')) v.spr.anims.pause(); else v.spr.anims.resume(); }
      // animation
      const a = u.action;
      if (a && a !== v.act) {
        v.act = a;
        const sk = skillOf(u, a.skill);
        const anim = a.pattern || sk?.ultimate ? (this.hasAnim(v, 'ult') && sk?.ultimate ? 'ult' : this.motionAnim(v, sk?.anim, false)) : this.motionAnim(v, sk?.anim, a.skill === u.basic);
        this.playAnim(v, u, anim, true);
        v.lockUntil = now + a.total * 1000 / Math.max(0.5, this.speed);
      } else if (!a) {
        v.act = undefined;
        if (now >= v.lockUntil) this.playAnim(v, u, u.moving ? 'walk' : 'idle');
        else this.playAnim(v, u, v.anim); // a facing change keeps the one-shot
      }
      // HP bar over the head (bosses have the plate; elites a gold frame)
      if (v.boss) continue;
      const pct = Math.max(0, u.hp / u.maxHp);
      const knight = v.knight;
      if (!knight && pct >= 1 && !v.elite) continue;
      const w = knight ? 18 : v.elite ? 20 : 12, hh = knight ? 2.5 : 2;
      const bx = Math.round(x - w / 2), by = Math.round(y - v.h - 4);
      bars.fillStyle(0x05040a, 0.9).fillRect(bx - 0.5, by - 0.5, w + 1, hh + 1);
      // PvP: the bar is the team's colour (gold / crimson), framed in it, so a glance tells the sides apart
      const sqc = this.gw ? this.squadCol(u) : undefined;
      const fill = sqc ? sqc.hex : this.pvp ? this.tc(v.side) : knight ? (pct > 0.5 ? 0x4fbf5c : pct > 0.25 ? 0xe0a830 : 0xd8403a) : v.elite ? 0xffb030 : 0xd8403a;
      bars.fillStyle(fill, 1).fillRect(bx, by, Math.max(pct > 0 ? 0.5 : 0, w * pct), hh);
      if (this.pvp) bars.lineStyle(0.5, this.tlo(v.side), 1).strokeRect(bx - 1, by - 1, w + 2, hh + 2);
      // a brawl: the player's own knights carry a gold chevron over the bar (found at a glance in the crowd)
      if (((this.brawl && (this.gw ? this.squadYou(u) : v.side === 'p')) || (this.colo && u.id === 'g0')) && knight) bars.fillStyle(0xffe080, 1).fillTriangle(x - 2.5, by - 4.5, x + 2.5, by - 4.5, x, by - 1.5).lineStyle(0.5, 0x2a1a06, 1).strokeTriangle(x - 2.5, by - 4.5, x + 2.5, by - 4.5, x, by - 1.5);
      if (u.barrier > 0) bars.fillStyle(0x7ff3ff, 1).fillRect(bx, by + hh - 0.5, Math.min(w, w * u.barrier / u.maxHp), 0.5);
      if (v.elite) bars.lineStyle(0.5, 0xffd060, 1).strokeRect(bx - 1, by - 1, w + 2, hh + 2);
      if (knight && u.energy >= 100) bars.fillStyle(0xffd860, 1).fillRect(bx, by + hh + 0.5, w, 0.75);
    }
    // views whose unit is gone (or long fallen) are let go
    for (const v of this.views.values()) {
      if (v.cart) continue;
      if (v.seen !== fr && !v.dead) { v.dead = true; v.deadAt = now; }
      if (!v.dead) continue;
      const age = now - v.deadAt;
      if (age > 650) { const k = 1 - (age - 650) / 450; v.spr.setAlpha(Math.max(0, k)); v.shadow.setAlpha(Math.max(0, k)); }
      if (age > 1100) this.release(v);
    }
  }

  /** the cart: its riding pieces, a hit blush, and a wide HP bar with a gold frame over it */
  private syncCart(v: View, u: Unit, x: number, y: number, now: number) {
    for (const [b, dx, dy] of v.cart!.bits) b.setPosition(x + dx, y + dy).setDepth(y + 1);
    // hidden by bodies standing in front of it: show the silhouette over them
    let cover = 0;
    for (const o of this.views.values()) if (o !== v && !o.dead && o.y > y && o.y - o.h < y - 6 && Math.abs(o.x - x) < 30) cover++;
    const ga = v.dead ? 0 : cover >= 2 ? 0.34 : 0;
    const gh = v.cart!.ghost;
    gh.setPosition(x, y).setAlpha(gh.alpha + (ga - gh.alpha) * 0.15);
    if (v.dead) return;
    const flash = now < v.flashUntil;
    v.spr.setTint(flash ? 0xffb0a0 : 0xffffff);
    const pct = Math.max(0, u.hp / u.maxHp);
    const w = 40, hh = 3.5, bx = Math.round(x - w / 2), by = Math.round(y - v.h - 6);
    const g = this.bars;
    g.fillStyle(0x05040a, 0.92).fillRect(bx - 1, by - 1, w + 2, hh + 2);
    g.fillStyle(pct > 0.5 ? 0x4fbf5c : pct > 0.25 ? 0xe0a830 : 0xd8403a, 1).fillRect(bx, by, w * pct, hh);
    g.fillStyle(0xffffff, 0.25).fillRect(bx, by, w * pct, 1);
    if (u.barrier > 0) g.fillStyle(0x7ff3ff, 1).fillRect(bx, by + hh - 0.75, Math.min(w, w * u.barrier / u.maxHp), 0.75);
    g.lineStyle(0.75, 0xffd060, 1).strokeRect(bx - 1.5, by - 1.5, w + 3, hh + 3);
    // ticks at the grade marks (80% / 50%)
    g.fillStyle(0x05040a, 0.9).fillRect(bx + w * 0.8, by, 0.6, hh).fillRect(bx + w * 0.5, by, 0.6, hh);
  }

  // ------------------------------------------------------------------ floor shapes
  private shapePath(g: Phaser.GameObjects.Graphics, sh: Shape, k = 1): Phaser.Math.Vector2[] | undefined {
    void g;
    const pts: Phaser.Math.Vector2[] = [];
    if (sh.k === 'cone') {
      pts.push(new Phaser.Math.Vector2(SX(sh.x, sh.y), SY(sh.x, sh.y)));
      for (let i = 0; i <= 12; i++) {
        const a = sh.ang - sh.half + (sh.half * 2) * i / 12;
        const x = sh.x + Math.cos(a) * sh.r * k, y = sh.y + Math.sin(a) * sh.r * k;
        pts.push(new Phaser.Math.Vector2(SX(x, y), SY(x, y)));
      }
      return pts;
    }
    if (sh.k === 'line') {
      const dx = sh.x2 - sh.x, dy = sh.y2 - sh.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d * sh.w / 2, ny = dx / d * sh.w / 2;
      const ex = sh.x + dx * k, ey = sh.y + dy * k;
      for (const [x, y] of [[sh.x + nx, sh.y + ny], [ex + nx, ey + ny], [ex - nx, ey - ny], [sh.x - nx, sh.y - ny]]) pts.push(new Phaser.Math.Vector2(SX(x, y), SY(x, y)));
      return pts;
    }
    return undefined;
  }

  /** fill + edge of a floor shape (circles as flat ellipses, wedges and bands as projected polygons) */
  private drawShape(g: Phaser.GameObjects.Graphics, sh: Shape, fill: number, fa: number, edge: number, ea: number, k = 1, lw = 1) {
    if (sh.k === 'chain') return;
    if (sh.k === 'circle') {
      const x = SX(sh.x, sh.y), y = SY(sh.x, sh.y);
      if (fa > 0) {
        g.fillStyle(fill, fa).fillEllipse(x, y, RX(sh.r * k) * 2, RY(sh.r * k) * 2, 48);
        if (sh.r0) g.fillStyle(0x0b0a10, Math.min(0.85, fa * 2)).fillEllipse(x, y, RX(sh.r0 * k) * 2, RY(sh.r0 * k) * 2, 40);
      }
      if (ea > 0) {
        g.lineStyle(lw, edge, ea).strokeEllipse(x, y, RX(sh.r * k) * 2, RY(sh.r * k) * 2, 48);
        if (sh.r0) g.strokeEllipse(x, y, RX(sh.r0 * k) * 2, RY(sh.r0 * k) * 2, 40);
      }
      return;
    }
    const pts = this.shapePath(g, sh, k)!;
    if (fa > 0) g.fillStyle(fill, fa).fillPoints(pts, true);
    if (ea > 0) g.lineStyle(lw, edge, ea).strokePoints(pts, true);
  }

  private drawGround() {
    const g = this.gnd.clear();
    const now = this.time.now;
    if (this.esc) this.drawRoute(g, now);
    if (this.brawl) this.drawRing(g);
    if (this.colo) this.drawYou(g, now);
    // ground zones: a foe's are hazards (red rim), a knight's are the team's (gold rim)
    for (const z of this.st.field.zones) this.drawZone(g, z, now);
    for (const u of this.st.units) {
      const a = u.action;
      if (!u.alive || !a || a.resolved) continue;
      if (a.pattern) {
        // a boss's marked move: a hard red edge, the fill grows to the edge as the blow comes
        const p = Math.min(1, a.t / Math.max(0.01, a.windup));
        if (a.shape && a.shape.k !== 'chain') {
          this.drawShape(g, a.shape, TELE, 0.13, TELE, 0.95, 1, 1.25);
          this.drawShape(g, a.shape, TELE_HI, 0.18 + 0.22 * p, TELE_HI, 0.55, p, 0.75);
        } else {
          // a single-target move: a ring closing on its mark
          const t = this.st.units.find(x => x.id === a.targets[0]);
          if (t?.alive) {
            const sh: Shape = { k: 'circle', x: t.x, y: t.y, r: 26 };
            this.drawShape(g, sh, TELE, 0, TELE, 0.95, 1, 1.25);
            this.drawShape(g, sh, TELE_HI, 0.25, TELE_HI, 0.6, 1.8 - 0.8 * p, 0.75);
          }
        }
      } else if (a.shape && a.shape.k !== 'chain' && (u.side === 'p' || this.pvp)) {
        // a knight's area skill winding up: a thin outline in its family colour
        const col = this.pvp ? this.tc(u.side) : KIT_PAL[asFamily(CLASSES[u.defId]?.family)].a;
        this.drawShape(g, a.shape, col, 0.08, col, 0.55, 1, 0.75);
      }
    }
    // area bursts fading on the floor
    this.flashes = this.flashes.filter(f => now - f.t0 < f.dur);
    for (const f of this.flashes) {
      const k = (now - f.t0) / f.dur;
      this.drawShape(g, f.shape, f.col, 0.32 * (1 - k), 0xffffff, 0.8 * (1 - k), 0.85 + 0.15 * k, 1);
    }
    // chain lightning: jagged bolts, white core inside a coloured stroke
    const fx = this.fxg.clear();
    this.bolts = this.bolts.filter(b => now - b.t0 < b.dur);
    for (const b of this.bolts) {
      const k = 1 - (now - b.t0) / b.dur;
      fx.lineStyle(2.2, b.col, 0.9 * k).beginPath();
      fx.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) fx.lineTo(b.pts[i], b.pts[i + 1]);
      fx.strokePath();
      fx.lineStyle(0.8, 0xffffff, k).beginPath();
      fx.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) fx.lineTo(b.pts[i], b.pts[i + 1]);
      fx.strokePath();
    }
  }

  /** the convoy's road ahead: gold chevrons from the cart to the exit, marching forward, and the exit's ring; a hold
   *  marks the ground the cart stands on */
  private drawRoute(g: Phaser.GameObjects.Graphics, now: number) {
    const e = this.esc!.escort, c = cartOf(this.esc!);
    if (e.mode !== 'convoy' || !e.path || !e.len) {
      if (c?.alive) { const x = SX(c.x, c.y), y = SY(c.x, c.y); g.lineStyle(1, 0xffd060, 0.35 + 0.15 * Math.sin(now / 300)).strokeEllipse(x, y, RX(62) * 2, RY(62) * 2, 48); }
      return;
    }
    const along = e.along ?? 0, step = 26, phase = (now / 1000 * 18) % step;
    for (let d = along + 34 + phase; d < e.len - 6; d += step) {
      const p = this.pointOn(e.path, d), k = Math.min(1, (d - along) / 60);
      const [dx, dy] = p.dir, nx = -dy, ny = dx;
      const tip = [p.x + dx * 7, p.y + dy * 7], l = [p.x - dx * 3 + nx * 7, p.y - dy * 3 + ny * 7], r = [p.x - dx * 3 - nx * 7, p.y - dy * 3 - ny * 7];
      g.lineStyle(1.5, 0xffd060, 0.75 * k);
      g.beginPath(); g.moveTo(SX(l[0], l[1]), SY(l[0], l[1])); g.lineTo(SX(tip[0], tip[1]), SY(tip[0], tip[1])); g.lineTo(SX(r[0], r[1]), SY(r[0], r[1])); g.strokePath();
    }
    const end = e.path[e.path.length - 1], ex = SX(end[0], end[1]), ey = SY(end[0], end[1]);
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    g.fillStyle(0xffd060, 0.12 + 0.08 * pulse).fillEllipse(ex, ey, RX(30) * 2, RY(30) * 2, 40);
    g.lineStyle(1.25, 0xffe9a0, 0.9).strokeEllipse(ex, ey, RX(30) * 2, RY(30) * 2, 40);
    g.lineStyle(0.75, 0xffe9a0, 0.6).strokeEllipse(ex, ey, RX(30 + 8 * pulse) * 2, RY(30 + 8 * pulse) * 2, 40);
  }
  private pointOn(p: [number, number][], d: number) {
    let left = d;
    for (let i = 0; i < p.length - 1; i++) {
      const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      if (left <= l || i === p.length - 2) {
        const k = l ? Math.min(1, left / l) : 0;
        return { x: p[i][0] + (p[i + 1][0] - p[i][0]) * k, y: p[i][1] + (p[i + 1][1] - p[i][1]) * k, dir: [(p[i + 1][0] - p[i][0]) / (l || 1), (p[i + 1][1] - p[i][1]) / (l || 1)] as [number, number] };
      }
      left -= l;
    }
    const n = p[p.length - 1];
    return { x: n[0], y: n[1], dir: [1, 0] as [number, number] };
  }

  private drawZone(g: Phaser.GameObjects.Graphics, z: Zone, now: number) {
    const col = ZONE_COL[z.status] ?? 0xc070ff;
    const life = Math.min(1, z.time / 0.6, (z.dur - z.time) / 0.25 + 0.2);
    const x = SX(z.x, z.y), y = SY(z.x, z.y);
    const rim = z.side === 'e' ? 0xff4a4a : 0xffd060;
    g.fillStyle(col, 0.22 * life).fillEllipse(x, y, RX(z.r) * 2, RY(z.r) * 2, 40);
    if (z.r0) g.fillStyle(0x0b0a10, 0.5 * life).fillEllipse(x, y, RX(z.r0) * 2, RY(z.r0) * 2, 32);
    g.lineStyle(1, rim, 0.75 * life).strokeEllipse(x, y, RX(z.r) * 2, RY(z.r) * 2, 40);
    g.lineStyle(0.75, col, 0.9 * life).strokeEllipse(x, y, RX(z.r - 3) * 2, RY(z.r - 3) * 2, 40);
    if (z.kind === 'ring') {
      // spikes standing up around the ring
      const n = 14;
      g.fillStyle(col, 0.9 * life);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + z.id;
        const rr = (z.r + z.r0) / 2;
        const px = SX(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr), py = SY(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr);
        const hgt = 5 + ((i * 7 + z.id) % 3) * 1.5;
        g.fillTriangle(px - 1.6, py, px + 1.6, py, px, py - hgt);
      }
    } else {
      // bubbles rising and popping in a pool
      g.lineStyle(0.6, col, 0.9 * life);
      for (let i = 0; i < 6; i++) {
        const ph = ((now / 900 + i * 0.37 + z.id * 0.11) % 1);
        const a = i * 2.4 + z.id, rr = z.r * (0.2 + (i % 3) * 0.22);
        const px = SX(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr), py = SY(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr);
        g.strokeCircle(px, py - ph * 2, 0.6 + ph * 1.4);
      }
    }
  }

  private drawProjectiles() {
    const seen = this.frame;
    for (const p of this.st.projectiles) {
      let img = this.projs.get(p.id);
      const src = this.views.get(p.src), tgt = this.views.get(p.tgt);
      if (!src || !tgt) continue;
      if (!img) {
        const sk = SKILLS[p.skill];
        img = this.add.image(0, 0, crispKey('orb')).setBlendMode(Phaser.BlendModes.ADD).setTint(FX_COL[sk?.fx ?? 'arrow'] ?? 0xffffff).setScale(crispScale(this, 'orb', 6));
        this.world.add(img);
        this.projs.set(p.id, img);
        const u = this.unit(p.src);
        const kp = u ? this.kitOf(u, p.skill) : undefined;
        if (u && kp?.k.travel && this.loud(p.src, p.tgt)) {
          const pr = this.kit.styled(this.kitLook(u, kp), () => this.kit.projectile(kp.fam, src.x, src.y - src.h * 0.55, kp.sk.ultimate ? 1.3 : 1));
          this.kprojs.set(p.id, pr);
          img.setScale(crispScale(this, 'orb', 4));
          this.vfx.flare(src.x, src.y - src.h * 0.55, KIT_PAL[kp.fam].a, 0.25, 140);
        }
        if (this.sigSkill(u, p.skill)) this.projSig.set(p.id, this.sig.ride(u!.defId, p.skill, p.src, img, p.tgt, p.dur * 1000, this.lite(u!)));
      }
      const k = Math.min(1, p.t / p.dur);
      const x = src.x + (tgt.x - src.x) * k, y = src.y - src.h * 0.55 + (tgt.y - tgt.h * 0.5 - (src.y - src.h * 0.55)) * k - Math.sin(k * Math.PI) * 10;
      const prev = img.getData('px') as [number, number] | undefined;
      img.setPosition(x, y).setDepth(y + 40).setData('seen', seen).setData('px', [x, y]);
      const kp = this.kprojs.get(p.id);
      if (kp) kp.obj.setPosition(x, y).setRotation(prev ? Math.atan2(y - prev[1], x - prev[0]) || kp.obj.rotation : Math.atan2(tgt.y - src.y, tgt.x - src.x));
    }
    for (const [id, img] of this.projs) if (img.getData('seen') !== seen) { img.destroy(); this.projs.delete(id); this.projSig.get(id)?.(); this.projSig.delete(id); this.kprojs.get(id)?.done(); this.kprojs.delete(id); }
  }

  // ------------------------------------------------------------------ events
  private handle(e: FieldEvent) {
    const now = this.time.now;
    switch (e.t) {
      case 'damage': {
        const v = this.views.get(e.unit);
        if (!v || e.amount <= 0) break;
        // a foe blinks white on a heavy blow only (a crowd under fire must not strobe); a knight reddens on every hit
        if (v.knight || v.cart || e.crit || e.heavy) v.flashUntil = now + (v.knight || v.cart ? 110 : 60);
        const u = this.unit(e.unit);
        if (u && !u.action && now >= v.lockUntil && this.hasAnim(v, 'hit') && (v.knight || v.elite || Math.random() < 0.35)) { this.playAnim(v, u, 'hit', true); v.lockUntil = now + 220; }
        const knight = v.knight || !!v.cart;
        this.isoHit(v, e);
        const src = e.skill && !e.dot ? this.unit(e.source) : undefined;
        if (src && this.sigSkill(src, e.skill)) this.sig.hit(src.defId, e.skill!, src.id, v.id, { crit: e.crit, lite: this.lite(src) });
        if (this.brawl) {
          // a brawl: the player's own fights show every blow (small ones merged into a running number); the other
          // teams' fights only their crits and big blows, so forty knights never bury the floor in numbers
          const mine = v.side === this.mySide || this.unit(e.source)?.side === this.mySide;
          const big = e.crit || !!e.heavy || (!!u && e.amount >= u.maxHp * 0.08);
          if (!mine && !big) break;
          this.number(v, e.amount, e.dot || v.side === this.mySide ? 'hurt' : e.crit ? 'crit' : 'white', big, !big, '', !big);
          if (!e.dot && (big || v.side === this.mySide)) this.burst('spark', v.x, v.y - v.h * 0.5, this.tc(v.side), e.crit ? 14 : 9, 140, 0);
          if (mine || big) this.hitSound(e, mine ? 0.8 : 0.5);
          break;
        }
        // PvP: blows on side A in red (your team hurting), on side B in white (yours landing)
        const row = e.dot ? 'hurt' : this.pvp ? (v.side === 'p' ? 'hurt' : e.crit ? 'crit' : 'white') : knight ? 'hurt' : e.crit ? 'crit' : 'white';
        this.number(v, e.amount, row, e.crit || !!e.heavy, !knight && !e.crit && !e.heavy);
        if (!e.dot) this.burst('spark', v.x, v.y - v.h * 0.5, knight ? 0xff6a5a : 0xfff0c0, e.crit ? 14 : 9, 140, 0);
        this.hitSound(e, 0.85);
        break;
      }
      case 'heal': {
        const v = this.views.get(e.unit), u = this.unit(e.unit);
        if (v && u && e.amount >= u.maxHp * 0.03 && this.loud(e.unit) && !v.cart) this.snd('heal', 0.6, undefined, 160);
        if (v && u && e.amount >= u.maxHp * 0.03 && this.loud(e.unit) && !v.cart) { const [x, y] = this.feet(v); this.vfx.pillar(x, y, COL.heal, 7, 30, 460); this.burst('ring', x, y, COL.heal, 16, 380, 1); }
        if (v && u && v.knight && e.amount >= u.maxHp * 0.03 && (!this.brawl || v.side === this.mySide)) this.number(v, e.amount, 'heal', false, true, '+', this.brawl);
        break;
      }
      case 'status': {
        // the word pops when the ailment lands, not each time it is refreshed
        const v = this.views.get(e.unit);
        if (!v) break;
        const was = v.on.has(e.status);
        if (e.on) v.on.add(e.status); else v.on.delete(e.status);
        if (!e.on) this.kit.release(v.id, `st_${e.status}`);
        else if (!was && BIND_STATUS.has(e.status) && this.kitMark.has(v.id) && this.loud(e.unit)) {
          const st = this.unit(e.unit)?.statuses.find(x => x.id === e.status), p = this.kpos(v.id);
          if (st && p) this.kit.bind(this.kitMark.get(v.id)!, v.id, p, st.time * 1000, `st_${e.status}`);
        }
        const w = STATUS_TH[e.status];
        const loud = this.brawl ? v.side === this.mySide : v.knight || v.boss || v.elite || e.status === 'stun' || Math.random() < 0.5;
        if (e.on && !was && w && loud) this.say(v, e.status, w[0], w[1], e.status === 'freeze');
        break;
      }
      case 'resist': { const v = this.views.get(e.unit); if (v) this.say(v, 'resist', 'ต้านทาน', '#bfe8ff'); break; }
      case 'gearHp':
        // PvP (battle.ts PVP_RULES.gearHp): at low levels the HP a knight's gear adds counts in part, said at the start
        for (const [i, id] of e.units.entries()) { const w = this.views.get(id); if (w && !w.cart && this.loud(id)) this.say(w, 'gearHp', `HP อุปกรณ์ ${e.pct[i]}%`, '#ffd27a'); }
        break;
      case 'cover':
        // PvP (battle.ts PVP_RULES.cover): back-liners behind a melee team-mate cast softer, said at the start
        for (const id of e.units) { const w = this.views.get(id); if (w && !w.cart && this.loud(id)) this.say(w, 'cover', `เวทแนวหลัง -${e.pct}%`, '#c9b8ff'); }
        break;
      case 'repel': {
        // PvP: a back-liner's repel (battle.ts ARCH.repel) throws the melee foes at it back
        const v = this.views.get(e.unit);
        if (v && !v.cart && this.loud(e.unit)) { const [x, y] = this.feet(v); this.vfx.shock(x, y - v.h * 0.4, 0xbfeaff, 30, 320); this.vfx.ring(x, y, 0xbfeaff, 40, 360); this.say(v, 'repel', 'ผลักถอย!', '#bfeaff'); }
        break;
      }
      case 'strip': {
        // a barrier knocked away or burnt down (strip skills, the arcane PvP rider)
        const v = this.views.get(e.unit);
        if (v && !v.cart && this.loud(e.unit)) { const [x, y] = this.feet(v); this.vfx.shock(x, y - v.h * 0.5, 0xd8e2f4, 16, 260); this.say(v, 'strip', 'ทลายโล่!', '#d8e2f4'); }
        break;
      }
      case 'buff': {
        // guard / ward buffs raise the family shield in front of the unit; an attack buff blesses it
        const v = this.views.get(e.unit), u = this.unit(e.unit), p = this.kpos(e.unit);
        if (!e.on) { if (e.buff !== 'atk') this.kit.endGuard(e.unit); break; }
        if (!v || !u || !p || !this.loud(e.unit)) break;
        const fam = this.kitMark.get(e.unit) ?? (u.knightUuid ? asFamily(CLASSES[u.defId]?.family) : 'guardian');
        const b = u.buffs?.find(x => x.id === e.buff);
        if (e.buff === 'atk') this.kit.bless(fam, p); else this.kit.guard(fam, e.unit, p, (b?.time ?? 3) * 1000);
        break;
      }
      case 'barrier': {
        const v = this.views.get(e.unit);
        if (v && !v.cart && this.loud(e.unit)) this.snd('barrier', 0.7, undefined, 160);
        if (v && !v.cart && this.loud(e.unit)) { const [x, y] = this.feet(v); this.vfx.shock(x, y - v.h * 0.5, COL.holy, 14, 340); }
        break;
      }
      case 'guard': case 'intercept': {
        // a guardian takes the blow for an ally: a shield flash between them
        const by = this.views.get(e.by), v = this.views.get(e.unit);
        if (!by || !this.loud(e.by, e.unit)) break;
        const [x, y] = this.feet(by);
        this.vfx.shock(x, y - by.h * 0.5, COL.holy, 16, 300);
        if (!this.kit.pulse(e.by) && v && v !== by) this.vfx.flare(x, y - by.h * 0.5, COL.holy, 0.5, 220);
        if (e.t === 'intercept') { this.say(by, 'icpt', 'รับแทน!', '#7ff3ff'); if (v && v !== by) { const [dx, dy] = this.dirTo(v, by); this.nudge(by, dx * 3, dy * 3, 50, 200); } }
        break;
      }
      case 'miss': { const v = this.views.get(e.unit); if (v && v.knight && (!this.brawl || v.side === this.mySide)) { this.say(v, 'miss', 'หลบ', '#d8e0f0'); this.snd('miss', 0.8, undefined, 120); } break; }
      case 'deathsdoor': { const v = this.views.get(e.unit); if (v) this.say(v, 'dd', 'ประตูมรณะ!', '#ffd060', true); break; }
      case 'undying': { const v = this.views.get(e.unit); if (v) this.say(v, 'ud', 'ไม่ยอมล้ม!', '#ffb0a0', true); break; }
      case 'break': if (e.pct >= 100) { const v = this.views.get(e.unit); if (v) this.say(v, 'brk', 'แตก!', '#fff0a0', true); } break;
      case 'death': {
        const v = this.views.get(e.unit);
        if (v && v.side === 'e' && !v.knight) this.burst('ring', v.x, v.y, 0xff5a4a, v.boss ? 60 : 18, 320, 1);
        if (v?.knight) {
          // PvP: a knight down is injured, not dead; the ring in its team's colour
          if (this.pvp) this.burst('ring', v.x, v.y, this.tc(v.side), 26, 420, 1);
          this.say(v, 'down', (this.pvp && (!this.brawl || v.side === this.mySide)) || (this.colo && v.id === 'g0') ? 'ล้ม! (บาดเจ็บ)' : 'ล้ม!', this.brawl ? this.tcss(v.side) : this.pvp ? (v.side === 'p' ? '#ffd27a' : '#ff8a96') : '#ff6a6a', !this.brawl || v.side === this.mySide);
          audio.play('death');
        }
        if (v?.boss) { this.cameras.main.shake(220, 0.008); audio.play('boom'); }
        if (v?.cart) { this.cameras.main.shake(260, 0.01); audio.play('boom'); this.burst('ring', v.x, v.y, 0xff5a3a, 60, 480, 1); }
        break;
      }
      case 'quest': {
        // the quest's own calls (core/questBattle.ts): foes running from a convoy that got through, modifier strikes
        const v = e.unit ? this.views.get(e.unit) : undefined;
        if (e.kind === 'flee') { if (v) { this.say(v, 'flee', e.text, '#d8e0f0'); v.dead = true; v.deadAt = now - 300; } break; }
        if (e.kind === 'info' || e.kind === 'fail') break; // the result plate says it
        if (v) this.say(v, e.kind, e.text, '#ffd27a', true);
        else this.banner(e.text, e.sub ?? '', '#ffb070');
        break;
      }
      case 'cast': {
        const u = this.unit(e.unit), v = this.views.get(e.unit);
        if (!u || !v) break;
        const sk = skillOf(u, e.skill);
        this.isoWindUp(v, u, e);
        // a spell sounds like its element when it has one (scenes/spellElement.ts), as in the lane scene
        const el = sk && isSpell(sk) ? spellElement(u, sk) : undefined;
        if (this.loud(e.unit) && e.skill !== u.basic) {
          if (el) this.sndSpell(el, e.ultimate ? 0.8 : 0.7, e.ultimate ? 0.12 : 0);
          else if (sk?.fx === 'rune') this.snd('magic', 0.6, undefined, 120);
          else if (sk?.fx === 'holy') this.snd('holy', 0.6, undefined, 120);
        }
        // a summoner's legend forms over the ultimate's wind-up (scenes/Creatures.ts)
        const lg = e.ultimate ? legendOf(sk) : undefined;
        if (lg && !this.lite(u)) {
          const ts = e.targets.map(id => this.views.get(id)).filter((t): t is View => !!t).map(t => ({ x: t.x, y: t.y }));
          this.legends.cast(u.id, lg, this.legends.stage(lg, { x: v.x, y: v.y }, v.spr.flipX ? -1 : 1, ts), v.spr.flipX ? -1 : 1, e.windup * 1000);
        }
        if (this.sigSkill(u, e.skill)) {
          if (e.ultimate) {
            const ts = e.targets.map(id => this.views.get(id)).filter((x): x is View => !!x);
            const c: [number, number] | undefined = ts.length && sk?.target.startsWith('enemy') ? [ts.reduce((a, t) => a + t.x, 0) / ts.length, ts.reduce((a, t) => a + t.y, 0) / ts.length] : undefined;
            this.sig.ult(u.defId, e.skill, u.id, e.windup * 1000, c, this.lite(u));
          } else this.sig.cast(u.defId, e.skill, u.id, e.windup * 1000, this.lite(u));
        }
        if (e.ultimate && v.knight) {
          this.say(v, 'ult', SKILL_TH[e.skill] ?? sk?.nameTh ?? sk?.name ?? '', this.pvp ? this.tcss(v.side) : '#ffe080', !this.brawl || v.side === this.mySide);
          this.burst('shock', v.x, v.y, this.pvp ? this.tc(v.side) : KIT_PAL[asFamily(CLASSES[u.defId]?.family)].a, 46, 520, 1);
          audio.play('ultimate', 0, 0.6);
        } else if (e.skill !== u.basic && v.knight && sk && (!this.brawl || v.side === this.mySide)) {
          if (Math.random() < 0.5) this.say(v, 'sk', SKILL_TH[e.skill] ?? sk.nameTh ?? sk.name, '#cfe0ff');
        }
        break;
      }
      case 'strike': {
        const u = this.unit(e.unit), sg = this.sigSkill(u, e.skill), sv = this.views.get(e.unit);
        if (u && sv) this.isoStrike(sv, u, e);
        if (u && sv && this.loud(e.unit)) {
          // the weapon's own sound: a blade, a bow, fangs, a thrown spell
          const sk = skillOf(u, e.skill), enemy = this.pvp || this.brawl ? sv.side !== this.mySide : !sv.knight;
          const vol = enemy ? 0.6 : 0.85;
          if (sk && !u.melee) { if (sk.fx === 'rune') { const el = spellElement(u, sk); if (el) this.sndSpell(el, vol * 0.8); else this.snd('magic', vol * 0.7, undefined, 110); } else this.snd(sk.fx === 'poison' ? 'poison' : 'bow', vol * 0.8, undefined, 90); }
          else if (sk) this.snd(sk.fx === 'bite' ? 'bite' : sk.fx === 'heavy' || sk.fx === 'dark' ? 'heavy' : sk.fx === 'poison' ? 'poison' : sk.fx === 'holy' ? 'holy' : sk.fx === 'shield' ? 'barrier' : 'slash', vol, undefined, 80);
        }
        if (sv?.cr) crStrike(this, sv.cr);
        if (!u || !sg) break;
        if (sg.kind === 'attack' && u.melee) this.sig.travel(u.defId, e.skill, u.id, e.targets, this.lite(u));
        if (sg.kind === 'attack' && !skillOf(u, e.skill)?.effects.some(x => x.kind === 'damage')) this.sig.land(u.defId, e.skill, u.id, e.targets, u.melee ? TRAVEL_MS : 60, this.lite(u));
        else if (sg.kind !== 'attack') this.sig.support(u.defId, e.skill, u.id, e.targets, this.lite(u));
        break;
      }
      case 'legend': {
        const u = this.unit(e.unit), v = this.views.get(e.unit);
        if (!u || !v) break;
        const face = v.spr.flipX ? -1 : 1;
        const ts = e.targets.map(id => this.views.get(id)).filter((t): t is View => !!t).map(t => ({ x: t.x, y: t.y }));
        if (this.lite(u)) { this.legends.drop(u.id); for (const t of ts) this.burst('ring', t.x, t.y, LEGEND_COL[e.legend], 18, 320, 1); break; }
        this.legends.move(u.id, e.legend, { x: v.x, y: v.y }, face, ts, v.spr);
        this.say(v, 'legend', LEGEND_TH[e.legend], '#' + LEGEND_COL[e.legend].toString(16).padStart(6, '0'), true);
        audio.play(e.legend === 'moon_goddess' || e.legend === 'phoenix_small' ? 'holy' : 'heavy', 0, 0.7);
        break;
      }
      case 'revive': {
        // a fallen knight stands up again (phoenix): a fresh view where it lies
        const u = this.unit(e.unit);
        if (!u) break;
        const old = this.views.get(u.id);
        if (old) this.release(old);
        const v = this.view(u);
        this.burst('ring', v.x, v.y, LEGEND_COL.phoenix_small, 30, 520, 1);
        this.burst('spark', v.x, v.y - 14, LEGEND_COL.phoenix_small, 20, 400, 0);
        this.say(v, 'revive', 'คืนชีพ!', '#ffc860', true);
        break;
      }
      case 'summon': {
        const o = this.unit(e.owner), v = this.views.get(e.unit) ?? (this.unit(e.unit) ? this.view(this.unit(e.unit)!) : undefined);
        if (v?.cr) crForm(this, v.cr, 480);
        if (o && v && !this.lite(o)) { const p = this.kpos(v.id); if (p) this.kit.bind(o.knightUuid ? asFamily(CLASSES[o.defId]?.family) : 'dark', v.id, p, 900, 'summon'); }
        if (o && v && !o.minion && KNIGHT_SIG[o.defId] && !this.lite(o)) this.sig.summoned(o.defId, { x: v.x, y: v.y, h: Math.max(18, v.h - 4), face: 1 });
        break;
      }
      case 'telegraph': {
        const v = this.views.get(e.unit);
        if (v && !e.hop) { const sk = SKILLS[e.skill]; this.say(v, 'tele', `⚠ ${SKILL_TH[e.skill] ?? sk?.nameTh ?? sk?.name ?? ''}`, '#ff9a7a', true); }
        audio.play('telegraph', 0, 0.5);
        break;
      }
      case 'area': {
        const u = this.unit(e.unit);
        const sk = u ? skillOf(u, e.skill) : SKILLS[e.skill];
        const col = u?.boss ? 0xff5a3a : this.pvp && u ? this.tc(u.side) : u?.side === 'p' && !u.minion ? KIT_PAL[asFamily(CLASSES[u.defId]?.family)].a : FX_COL[sk?.fx ?? 'slash'] ?? 0xffffff;
        if (e.shape.k === 'chain') {
          let px = this.views.get(e.unit)?.x ?? SX(e.shape.x, e.shape.y), py = (this.views.get(e.unit)?.y ?? SY(e.shape.x, e.shape.y)) - 14;
          for (const id of e.shape.ids) {
            const t = this.views.get(id);
            if (!t) continue;
            const tx = t.x, ty = t.y - t.h * 0.5;
            const pts = [px, py];
            for (let i = 1; i < 6; i++) { const k = i / 6; pts.push(px + (tx - px) * k + (Math.random() - 0.5) * 7, py + (ty - py) * k + (Math.random() - 0.5) * 7); }
            pts.push(tx, ty);
            this.bolts.push({ pts, col: 0x9fd8ff, t0: now, dur: 280 });
            this.burst('spark', tx, ty, 0xbfe8ff, 14, 220, 0);
            px = tx; py = ty;
          }
          audio.play('magic', 0, 0.5);
          break;
        }
        this.flashes.push({ shape: e.shape, col, t0: now, dur: u?.boss ? 420 : 300 });
        if (e.shape.k === 'circle') this.burst('shock', SX(e.shape.x, e.shape.y), SY(e.shape.x, e.shape.y), col, RX(e.shape.r) * 2, 360, 1);
        if (u?.boss) { this.cameras.main.shake(160, 0.006); audio.play('boom', 0, 0.7); }
        else if (e.hit.length >= 3) audio.play('heavy', 0, 0.4);
        break;
      }
      case 'zone': if (e.on) { const z = this.st.field.zones.find(x => x.id === e.id); if (z) this.burst('ring', SX(z.x, z.y), SY(z.x, z.y), ZONE_COL[z.status] ?? 0xffffff, RX(z.r) * 2, 300, 1); } break;
      case 'wave':
        if (this.esc) this.banner(e.boss ? 'ระลอกสุดท้าย — หัวหน้ามาแล้ว!' : this.esc.escort.mode === 'convoy' ? `ซุ่มโจมตี! ระลอก ${e.n} / ${e.of}` : `ระลอก ${e.n} / ${e.of}`,
          this.esc.escort.mode === 'convoy' ? 'ศัตรูโผล่จากข้างทาง — ปกป้องขบวน!' : 'ศัตรูบุกเข้ามาจากขอบลาน', e.boss ? '#ff8a7a' : '#f6dc94');
        else this.banner(e.boss ? 'คลื่นสุดท้าย — บอสมาแล้ว!' : `คลื่นที่ ${e.n} / ${e.of}`, e.boss ? '' : 'ศัตรูบุกเข้ามาจากขอบลาน', e.boss ? '#ff8a7a' : '#f6dc94');
        audio.play(e.boss ? 'phase' : 'telegraph', 0, 0.6);
        break;
      case 'spawn': {
        const u = this.unit(e.unit);
        const v = u ? this.views.get(e.unit) ?? this.view(u) : undefined;
        if (!v || !u) break;
        this.burst('ring', v.x, v.y, e.boss ? 0xff3a48 : e.elite ? 0xffc040 : 0x9a8cc0, e.boss ? 56 : e.elite ? 30 : 16, 380, 1);
        if (e.elite) this.say(v, 'elite', 'ศัตรูชั้นยอด!', '#ffc860', true);
        if (e.boss) this.banner(ENEMIES[u.defId]?.nameTh ?? u.name, 'บอส', '#ff8a7a', bossFaceKey(this, u));
        break;
      }
      case 'phase': {
        // enrage (a big boss's last phase): its Thai name and how much harder it hits; the red ring pulses from then on
        const pu = this.unit(e.unit), u = e.enrage ? pu : undefined;
        const surge = pu ? surgeLine(pu.defId, e.name) : '';
        if (u) { this.banner(`${ENEMIES[u.defId]?.nameTh ?? u.name} คลั่ง!`, `${e.name} — พลังโจมตี +${e.enrage}% ท่าถี่ขึ้น${surge ? ` • ${surge}` : ''}`, '#ff6a5a', bossFaceKey(this, u)); this.cameras.main.flash(240, 255, 40, 30); }
        else this.banner(e.name, surge ? `บอสเปลี่ยนท่า! • ${surge}` : 'บอสเปลี่ยนท่า!', '#ffb070');
        audio.play('phase');
        break;
      }
      case 'rage':
        // a brawl's bloodlust: called out when it starts and when it peaks
        if (this.brawl && (e.pct <= 15 || e.pct >= 150)) { this.banner(`คลั่งเลือด +${e.pct}%`, e.pct >= 150 ? 'ถึงขีดสุดแล้ว' : 'ทุกทีมตีแรงขึ้นเรื่อย ๆ', '#ff7a6a'); audio.play('phase', 0, 0.5); }
        break;
      case 'sudden': {
        // PvP sudden death: a banner at each step and a standing line (presentation only)
        this.banner(e.step === 1 ? 'ช่วงชี้ขาด!' : `ช่วงชี้ขาด ขั้น ${e.step}`, `เกราะเหลือ ${e.def}% • ฮีลและโล่เหลือ ${e.heal}%`, '#ffb08a');
        const txt = `ช่วงชี้ขาด ขั้น ${e.step} — เกราะ ${e.def}% • ฮีล/โล่ ${e.heal}%`;
        if (!this.sdT) {
          this.sdT = this.add.text(this.scale.width / 2, 142, txt, { fontFamily: FONT, fontSize: '17px', color: '#ffb08a', fontStyle: '600', stroke: '#04060e', strokeThickness: 4 }).setOrigin(0.5);
          this.ui.add(this.sdT);
        } else this.sdT.setText(txt);
        break;
      }
      case 'dive': case 'pull': {
        const v = this.views.get(e.unit);
        if (v) { const nx = SX(e.toX, e.toY), ny = SY(e.toX, e.toY); v.jx += SX(e.fromX, e.fromY) - nx; v.jy += SY(e.fromX, e.fromY) - ny; v.x = nx; v.y = ny; }
        break;
      }
      case 'dash': {
        const v = this.views.get(e.unit);
        if (v && e.toY !== undefined && e.fromY !== undefined) { const nx = SX(e.toX, e.toY), ny = SY(e.toX, e.toY); v.jx += SX(e.fromX, e.fromY) - nx; v.jy += SY(e.fromX, e.fromY) - ny; v.x = nx; v.y = ny; }
        audio.play('dash', 0, 0.6);
        break;
      }
      default: break;
    }
  }

  private unit(id: string): Unit | undefined { return this.st.units.find(x => x.id === id); }

  // ------------------------------------------------------------------ skill signatures
  /** the signature of a knight's own skill (either side; never a summon's) */
  private sigSkill(u: Unit | undefined, skillId?: string) {
    return u && skillId && !u.minion ? sigOf(u.defId, skillId) : undefined;
  }
  /** a brawl draws the other teams' signatures in their light form (one travel piece, one hit beat, no circles) */
  private lite(u: Unit) { return this.brawl && u.side !== this.mySide; }
  // ------------------------------------------------------------------ lane-battle effects on the field
  /** a unit's drawn feet (sim position + jump ease + lunge / knock-back) */
  private feet(v: View): [number, number] { return [v.x + v.jx + v.ox, v.y + v.jy + v.oy]; }
  private kpos(id: string): KitPos | undefined {
    const v = this.views.get(id), u = this.unit(id);
    if (!v || !u || v.dead || v.cart) return undefined;
    const [x, y] = this.feet(v);
    return { x, y, face: (u.dir ?? 'SE').endsWith('E') ? 1 : -1, boss: v.boss };
  }
  /** screen direction from one unit to another (unit vector; works for all four facings) */
  private dirTo(a: View, b: View): [number, number] {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    return d > 0.5 ? [dx / d, dy / d] : [0, 0];
  }
  /**
   * Full effects for this event? Everything that touches the player's side (all of a trial / escort, both teams of a
   * duel); in a brawl the other teams' fights keep their light form so forty knights never bury the floor.
   */
  /**
   * A battle sound with a per-name gap: ten to forty units trade blows at once here, so the same sound never stacks
   * on itself (the lane scene needs no gap: five a side). Presentation only.
   */
  private sndAt = new Map<string, number>();
  private snd(name: Parameters<typeof audio.play>[0], vol = 1, variant?: number, gap = 70) {
    const now = this.time.now;
    if (now - (this.sndAt.get(name) ?? -1e9) < gap) return;
    this.sndAt.set(name, now);
    audio.play(name, 0, vol, variant);
  }
  private sndSpell(el: NonNullable<ReturnType<typeof spellElement>>, vol: number, delay = 0) {
    const now = this.time.now, k = `spell:${el}`;
    if (now - (this.sndAt.get(k) ?? -1e9) < 120) return;
    this.sndAt.set(k, now);
    audio.spell(el, delay, vol);
  }
  /** the blow's own sound, as in the lane scene: steel rings on steel, then the hit / crit / ultimate thud */
  private hitSound(e: { crit?: boolean; heavy?: boolean; absorbed?: number | boolean; skill?: string; source?: string; dot?: unknown }, vol = 1) {
    if (e.dot) return;
    const src = e.source ? this.unit(e.source) : undefined, sk = src && e.skill ? skillOf(src, e.skill) : undefined;
    const steel = !!src && src.melee && !!sk && (sk.fx === 'slash' || sk.fx === 'heavy' || sk.fx === 'shield');
    if (steel) this.snd('clash', (e.absorbed ? 1 : e.crit ? 0.95 : 0.75) * vol, sk?.ultimate || e.heavy ? 1 : e.crit || e.absorbed ? 0.55 : Math.random() * 0.35, 60);
    this.snd(sk?.ultimate ? 'boom' : e.crit ? 'crit' : e.heavy ? 'heavy' : 'hit', (sk?.ultimate ? 0.8 : e.heavy ? 0.9 : 0.6) * (steel ? 0.6 : 1) * vol, undefined, e.crit || e.heavy || sk?.ultimate ? 50 : 90);
  }
  private loud(...ids: (string | undefined)[]) {
    if (!this.brawl) return true;
    return ids.some(id => !!id && this.unit(id)?.side === this.mySide);
  }
  /** a crowded floor thins the small stuff (basic-attack slashes on foes, minor sparks) */
  private crowded() { return this.views.size > 22; }
  private kitOf(u: Unit, skillId?: string): { fam: KitFamily; k: KitFx; sk: SkillDef } | undefined {
    if (!skillId || u.minion || !u.knightUuid) return undefined;
    const sk = skillOf(u, skillId);
    if (!sk?.kit) return undefined;
    return { fam: asFamily(CLASSES[u.defId]?.family), k: sk.kit, sk };
  }
  /** how this knight uses its family's paintings for this skill (kitVar.ts) plus the skill-tree branch's tint / size */
  private kitLook(u: Unit, kk: { k: KitFx; sk: SkillDef }): KitLook {
    return { tint: kk.k.tint, size: kk.k.size, v: kitVar(u.defId, kk.sk.id), quiet: this.lite(u) || (this.crowded() && u.side !== this.mySide) };
  }
  private shake(ms: number, amt: number) {
    const now = this.time.now;
    if (now < this.shakeAt) return;
    this.shakeAt = now + 260;
    this.cameras.main.shake(ms, amt);
  }
  /** move the drawn body by (dx, dy) over `ms`, then back over `back` (presentation only) */
  private nudge(v: View, dx: number, dy: number, ms: number, back: number) {
    if (v.cart) return;
    this.tweens.killTweensOf(v);
    this.tweens.add({ targets: v, ox: dx, oy: dy, lift: 0, duration: ms, ease: 'Quad.easeOut',
      onComplete: () => { if (back > 0) this.tweens.add({ targets: v, ox: 0, oy: 0, duration: back, ease: 'Quad.easeInOut' }); } });
  }
  private stagger(v: View, dir: number) {
    if (v.cart || v.boss) return;
    this.tweens.add({ targets: v, tilt: 9 * (dir || 1), duration: 70, yoyo: true, ease: 'Quad.easeOut', onComplete: () => { v.tilt = 0; } });
  }

  /** wind-up: the body's pose (leap, pull-back, rise, step to the ally) and the kit's cast part / ultimate image */
  private isoWindUp(v: View, u: Unit, e: Extract<FieldEvent, { t: 'cast' }>) {
    const sk = skillOf(u, e.skill);
    if (!sk || v.cart) return;
    const wind = Math.max(80, e.windup * 1000);
    const tv = this.views.get(e.targets[0]);
    const [dx, dy] = tv && tv !== v ? this.dirTo(v, tv) : [0, 0];
    const basic = e.skill === u.basic;
    const lo = this.loud(u.id, e.targets[0]);
    this.tweens.killTweensOf(v);
    v.leaping = false;
    if (!basic && sk.anim === 'leap' && !v.boss) {
      // crouch back, then an arc toward the target that lands on the strike
      const dist = tv ? Math.hypot(tv.x - v.x, tv.y - v.y) : 0, F = Math.min(22, Math.max(0, dist - 8) * 0.55);
      v.leaping = true;
      this.tweens.add({ targets: v, ox: -dx * 2, oy: -dy * 2, duration: wind * 0.3, ease: 'Quad.easeOut', onComplete: () => {
        this.tweens.add({ targets: v, ox: dx * F, oy: dy * F, duration: wind * 0.7, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: v, lift: e.ultimate ? 22 : 16, duration: wind * 0.35, ease: 'Quad.easeOut', yoyo: true });
      } });
    } else if (sk.anim === 'guard' && tv && tv !== v) {
      this.tweens.add({ targets: v, ox: dx * 7, oy: dy * 7, duration: Math.max(80, wind * 0.9), ease: 'Quad.easeOut' });
    } else if (sk.anim === 'cast' || sk.fx === 'rune' || sk.fx === 'holy') {
      this.tweens.add({ targets: v, lift: 3, duration: wind * 0.6, ease: 'Quad.easeOut' });
      if (lo && !basic && (!this.crowded() || u.side === this.mySide)) {
        const [x, y] = this.feet(v);
        this.vfx.runes(x, y, sk.fx === 'holy' ? COL.holy : u.knightUuid ? KIT_PAL[asFamily(CLASSES[u.defId]?.family)].a : FX_COL[sk.fx] ?? COL.arcane, v.boss ? 22 : 12, wind + 200, 1.2);
      }
    } else if (u.melee && tv && tv !== v) {
      this.tweens.add({ targets: v, ox: -dx * (basic ? 1.5 : 3), oy: -dy * (basic ? 1.5 : 3), duration: wind * 0.7, ease: 'Quad.easeOut' });
    }
    // knight kit: the cast part on the caster, or the family image of an ultimate
    const kk = this.kitOf(u, e.skill);
    const p = this.kpos(u.id);
    if (!kk || !p || !lo) return;
    if (e.ultimate && kk.k.ult) {
      const ts = e.targets.map(id => this.views.get(id)).filter((x): x is View => !!x);
      const c: [number, number] | undefined = ts.length && sk.target.startsWith('enemy') ? [ts.reduce((a, t) => a + this.feet(t)[0], 0) / ts.length, ts.reduce((a, t) => a + this.feet(t)[1], 0) / ts.length] : undefined;
      this.kit.styled(this.kitLook(u, kk), () => this.kit.ult(kk.fam, p, wind, c));
      this.burst('shock', p.x, p.y, KNIGHT_SIG[u.defId]?.accent[0] ?? KIT_PAL[kk.fam].a, 40, wind * 0.8, 1);
      // the ultimate's moment: the field slows for a breath
      if (u.side === this.mySide || !this.brawl) this.slowUntil = this.time.now + 380;
    } else if (kk.k.cast) {
      this.kit.styled(this.kitLook(u, kk), () => {
        if (kk.k.cast === 'bless') this.kit.bless(kk.fam, p, Math.max(300, wind + 200));
        else if (kk.k.cast === 'guard') this.kit.guard(kk.fam, u.id, p, wind + 300);
        else this.kit.bind(kk.fam, u.id, p, wind + 250, 'cast');
      });
    }
  }

  /** the release: the leap lands, melee lunges, the kit's travel / ally parts, a basic swing's slash */
  private isoStrike(v: View, u: Unit, e: Extract<FieldEvent, { t: 'strike' }>) {
    const sk = skillOf(u, e.skill);
    if (!sk || v.cart) return;
    const lo = this.loud(u.id, e.targets[0]);
    const tv = this.views.get(e.targets[0]);
    const [dx, dy] = tv && tv !== v ? this.dirTo(v, tv) : [0, 0];
    const basic = e.skill === u.basic;
    const enemy = sk.target.startsWith('enemy');
    if (v.leaping) {
      v.leaping = false;
      this.tweens.killTweensOf(v);
      v.lift = 0;
      const [x, y] = this.feet(v);
      if (lo) { this.burst('shock', x, y, 0xe8dcc0, 26, 300, 1); this.vfx.burst(x, y - 2, { tex: 'shard', n: 5, tint: [0xd8c8a8, 0xffffff], speed: [20, 50], angle: [200, 340], life: [150, 300], scale: [0.25, 0] }); this.shake(70, 0.0025); }
      this.tweens.add({ targets: v, ox: 0, oy: 0, delay: 140, duration: 220, ease: 'Quad.easeInOut' });
    } else if (enemy && u.melee && tv) {
      this.nudge(v, dx * (basic ? 4 : 7), dy * (basic ? 4 : 7), 60, basic ? 150 : 220);
    } else if (v.lift > 0 || v.ox || v.oy) {
      this.tweens.killTweensOf(v);
      this.tweens.add({ targets: v, ox: 0, oy: 0, lift: 0, duration: 180, ease: 'Quad.easeInOut' });
    }
    if (!lo) return;
    const kk = this.kitOf(u, e.skill);
    if (kk) return this.kit.styled(this.kitLook(u, kk), () => this.kitStrike(v, u, kk, e.targets));
    // no kit: a basic swing / a foe's skill reads as a slash (or bite) at the contact point
    if (!enemy || !u.melee) {
      if (sk.target.startsWith('ally')) for (const id of e.targets) { const t = this.views.get(id); if (t && t !== v) this.burst('ring', ...this.feet(t), sk.fx === 'shield' ? COL.holy : COL.heal, 22, 360, 1); }
      return;
    }
    if (this.crowded() && u.side !== this.mySide && !this.views.get(e.targets[0])?.knight && Math.random() < 0.5) return;
    for (const id of e.targets.slice(0, 3)) {
      const t = this.views.get(id);
      if (!t) continue;
      const [tx, ty] = this.feet(t), [ddx] = this.dirTo(v, t);
      const cx = tx - ddx * 4, cy = ty - t.h * 0.55, dir = ddx >= 0 ? 1 : -1, sz = Math.max(0.42, Math.min(1, t.h / 40)) * (basic ? 0.9 : 1.15);
      const col = FX_COL[sk.fx] ?? (u.side === 'e' && !u.knightUuid ? 0xff9a7a : COL.steel);
      if (sk.fx === 'bite') this.vfx.claw(cx, cy, COL.blood, sz * 0.8, dir);
      else if (sk.fx === 'holy') this.vfx.pillar(tx, ty, COL.holy, 8, 40, 420);
      else if (sk.fx === 'poison') this.burst('ring', tx, ty, COL.poison, 20, 360, 1);
      else this.vfx.slash(cx, cy, col, sz, dir, 0.12 * ((t.y | 0) % 3 - 1), 180);
    }
  }

  /** a knight kit skill resolving on the field (the lane battle's kitStrike, sized to the field) */
  private kitStrike(v: View, u: Unit, kk: { fam: KitFamily; k: KitFx; sk: SkillDef }, targets: string[]) {
    const { fam, k, sk } = kk;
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
      if (k.cast === 'guard') { const [x, y] = this.feet(v); this.vfx.ring(x, y, KIT_PAL[fam].a, 34, 420); }
      return;
    }
    if (!k.travel || !u.melee) return; // ranged travel = the projectile
    const tg = targets.map(id => this.views.get(id)).filter((x): x is View => !!x);
    if (!tg.length) return;
    const [x, y] = this.feet(v);
    const pts = tg.map(t => { const [tx, ty] = this.feet(t); return [tx, ty - t.h * 0.5] as [number, number]; });
    const from: [number, number] = [x, y - v.h * 0.55];
    if (k.breath) {
      const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
      this.kit.strike(fam, from, [cx, cy], 150, sk.ultimate ? 1.5 : 1.1, true, sk.ultimate ? 520 : 340);
    } else for (const q of pts.slice(0, 4)) this.kit.strike(fam, from, q, 130, 1);
  }

  /** a blow lands: knock-back, stagger, the kit's hit part (or a crisp hit), hit-stop and a small shake on big ones */
  private isoHit(v: View, e: Extract<FieldEvent, { t: 'damage' }>) {
    if (e.dot || v.cart) return;
    const src = this.unit(e.source), sv = this.views.get(e.source);
    const sk = e.skill && src ? skillOf(src, e.skill) : undefined;
    const ult = !!sk?.ultimate, big = !!e.heavy || ult;
    const lo = this.loud(e.unit, e.source);
    const [dx, dy] = sv && sv !== v ? this.dirTo(sv, v) : [0, 0];
    // knock-back (every blow nudges, a heavy one slides), stagger on heavy / crit
    if (!v.boss && (dx || dy)) this.nudge(v, dx * (big ? 6 : e.crit ? 4 : 2), dy * (big ? 4 : e.crit ? 3 : 1.5), 50, big ? 260 : 180);
    if (big || e.crit) this.stagger(v, dx >= 0 ? 1 : -1);
    if (!lo) return;
    const [x, y] = this.feet(v);
    const hx = x - dx * (v.boss ? 6 : 3), hy = y - v.h * 0.5, sz = Math.max(0.42, Math.min(1.2, v.h / 40));
    const kd = src ? this.kitOf(src, e.skill) : undefined;
    if (kd) {
      this.kitMark.set(v.id, kd.fam);
      const size = (v.boss ? 1.5 : 1) * (ult ? 1.25 : 1);
      this.kit.styled(this.kitLook(src!, kd), () => {
        if (kd.k.hit === 'bind') { const p = this.kpos(v.id); if (p) this.kit.bind(kd.fam, v.id, p, 700, 'hit'); this.kit.burst(kd.fam, hx, hy, size * 0.55, 240, dx < 0 ? -1 : 1); }
        else this.kit.burst(kd.fam, hx, hy, size, 320, dx < 0 ? -1 : 1);
      });
      if (e.crit) this.vfx.star(hx, hy, 0xfff2b0, 0.3, 200);
    } else if (big || e.crit || !this.crowded() || v.side === this.mySide) {
      const col = !sk ? COL.white : FX_COL[sk.fx] ?? COL.steel;
      this.vfx.hit(hx, hy, col, big, !!e.crit, sz * (big ? 0.8 : 0.6), dx > 0 ? 1 : dx < 0 ? -1 : 0);
    }
    if (e.absorbed) this.kit.pulse(v.id);
    if (big && this.time.now > this.hitstopUntil + 200) {
      this.hitstopUntil = this.time.now + (e.crit ? 80 : 55);
      this.shake(110, ult || e.crit ? 0.006 : 0.0035);
    }
  }

  private spos(id: string): SigPos | undefined {
    const v = this.views.get(id), u = this.unit(id);
    if (!v || !u || v.dead) return undefined;
    const d = u.dir ?? 'SE';
    return { x: v.x + v.jx, y: v.y + v.jy, h: Math.max(18, v.h - 4), face: d.endsWith('E') ? 1 : -1, boss: v.boss };
  }

  // ------------------------------------------------------------------ pooled effects
  /** a crisp piece flat on the floor (ring / shock, `flat` 1) or upright (spark, `flat` 0), growing and fading */
  private burst(n: CrispName, x: number, y: number, col: number, size: number, ms: number, flat: number) {
    let b = this.bursts.find(q => q.free);
    if (!b) {
      if (this.bursts.length >= 64) return;
      const img = this.add.image(0, 0, crispKey(n)).setBlendMode(Phaser.BlendModes.ADD);
      this.world.add(img);
      b = { img, free: true };
      this.bursts.push(b);
    }
    b.free = false;
    const s = crispScale(this, n, size);
    const img = b.img.setTexture(crispKey(n)).setPosition(x, y).setTint(col).setAlpha(1).setVisible(true).setAngle(flat ? 0 : Math.random() * 90)
      .setScale(s * 0.55, s * 0.55 * (flat ? 0.5 : 1)).setDepth(flat ? -390 : y + 30);
    const bb = b;
    this.tweens.add({ targets: img, scaleX: s, scaleY: s * (flat ? 0.5 : 1), alpha: 0, duration: ms, ease: 'Cubic.easeOut', onComplete: () => { img.setVisible(false); bb.free = true; } });
  }

  /** a damage / heal number in the pixel font, popping and rising (pooled) */
  private number(v: View, amount: number, row: string, big: boolean, small: boolean, prefix = '', merge = false) {
    // merge into the number still rising over this unit (same kind, under a quarter second old): one count, not a stack
    const last = v.pop;
    if (merge && last && !last.free && last.owner === v && last.row === row && this.time.now - last.t0 < 260) {
      last.amt += amount;
      this.glyphText(last, `${prefix}${last.amt}`, row);
      return;
    }
    const text = `${prefix}${amount}${row === 'crit' ? '!' : ''}`;
    if (text.length > 8) return;
    let p = this.pops.find(q => q.free);
    if (!p) {
      if (this.pops.length >= 48) return;
      const glyphs = Array.from({ length: 8 }, () => this.add.image(0, 0, 'dmgfont', 0));
      const box = this.add.container(0, 0, glyphs).setDepth(9800);
      this.world.add(box);
      p = { box, glyphs, free: true, t0: 0, dur: 0, x: 0, y: 0, dx: 0, rise: 0, s: 1, amt: 0, row: '' };
      this.pops.push(p);
    }
    p.free = false;
    p.amt = amount; p.row = row; p.owner = v; v.pop = p;
    this.glyphText(p, text, row);
    p.s = row === 'crit' ? 0.9 : big ? 0.8 : small ? 0.42 : 0.6;
    p.t0 = this.time.now; p.dur = big ? 900 : 650;
    p.x = v.x + (Math.random() - 0.5) * 10; p.y = v.y - v.h - 6; p.dx = (Math.random() - 0.5) * 14; p.rise = big ? 16 : 11;
    p.box.setVisible(true).setAlpha(1).setScale(p.s * 1.5).setPosition(p.x, p.y);
  }

  private glyphText(p: Pop, text: string, row: string) {
    if (text.length > 8) return;
    const ri = DMG_ROWS.indexOf(row), step = 9, w = (text.length - 1) * step;
    p.glyphs.forEach((g, i) => {
      if (i >= text.length) { g.setVisible(false); return; }
      g.setVisible(true).setFrame(ri * DMG_CHARS.length + DMG_CHARS.indexOf(text[i])).setPosition(i * step - w / 2, 0);
    });
  }

  /** a status word / short call over a unit (pooled; the same word on the same unit is not repeated for a moment) */
  private say(v: View, tag: string, text: string, color: string, strong = false) {
    const now = this.time.now;
    if (!text || (v.words[tag] ?? 0) > now) return;
    v.words[tag] = now + 1400;
    let w = this.words.find(q => q.free);
    if (!w) {
      if (this.words.length >= 28) return;
      const t = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: '#ffffff', stroke: '#0a0810', strokeThickness: 5 })
        .setOrigin(0.5, 1).setDepth(9900).setResolution(1);
      this.world.add(t);
      w = { t, free: true, t0: 0, dur: 0, x: 0, y: 0 };
      this.words.push(w);
    }
    // find a free line over the unit: no live word may sit within a word's width and a line's height (a crowd
    // drops minor words rather than piling them into an unreadable smear)
    const x = v.x, y0 = v.y - v.h - 10;
    let y = y0, ok = false;
    for (let step = 0; step < (strong ? 5 : 3) && !ok; step++) {
      y = y0 - step * 10;
      ok = true;
      for (const o of this.words) {
        if (o.free || o === w) continue;
        if (Math.abs(o.x - x) < 34 && Math.abs(o.y - 10 * Math.min(1, (now - o.t0) / o.dur) - y) < 9) { ok = false; break; }
      }
    }
    if (!ok) { if (!strong) return; y = y0 - 50; }
    w.free = false;
    w.t.setText(text).setColor(color).setScale(strong ? 0.5 : 0.4).setAlpha(1).setVisible(true);
    w.t0 = now; w.dur = strong ? 1300 : 950;
    w.x = x; w.y = y;
    w.t.setPosition(w.x, w.y);
  }

  private tickFx(_dt: number) {
    const now = this.time.now;
    for (const p of this.pops) {
      if (p.free) continue;
      const k = (now - p.t0) / p.dur;
      if (k >= 1) { p.free = true; p.box.setVisible(false); continue; }
      const pop = Math.min(1, k * 6);
      p.box.setScale(p.s * (1.5 - 0.5 * pop)).setPosition(p.x + p.dx * k, p.y - p.rise * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2)).setAlpha(k > 0.65 ? (1 - k) / 0.35 : 1);
    }
    for (const w of this.words) {
      if (w.free) continue;
      const k = (now - w.t0) / w.dur;
      if (k >= 1) { w.free = true; w.t.setVisible(false); continue; }
      w.t.setPosition(w.x, w.y - 10 * k).setAlpha(k > 0.7 ? (1 - k) / 0.3 : 1);
    }
  }

  // ------------------------------------------------------------------ plates and banners (UI camera, 1280x720)
  private buildPlates() {
    if (this.gw) return this.buildGwStandings();
    if (this.colo) return this.buildColoPlates();
    if (this.brawl) return this.buildStandings();
    if (this.pvp) return this.buildTug();
    if (this.esc) return this.buildQuestPlates();
    const H = this.scale.height;
    this.plate = this.add.graphics();
    this.ui.add(this.plate);
    this.waveT = this.add.text(22, H - 80, '', { fontFamily: FONT, fontSize: '24px', fontStyle: '700', color: '#f6dc94', stroke: '#04060e', strokeThickness: 4 });
    this.killT = this.add.text(22, H - 48, '', { fontFamily: FONT, fontSize: '20px', color: '#ece6d6', stroke: '#04060e', strokeThickness: 4 });
    const exit = this.add.text(this.scale.width - 18, H - 18, '✕ ออกจากลานประลอง', { fontFamily: FONT, fontSize: '18px', color: '#c8cede', backgroundColor: '#141d38', padding: { x: 10, y: 6 } })
      .setOrigin(1, 1).setInteractive({ useHandCursor: true });
    exit.on('pointerdown', () => this.leave());
    this.ui.add([this.waveT, this.killT, exit]);
  }

  private updatePlates() {
    if (this.gw) return this.updateGwStandings();
    if (this.colo) return this.updateColoPlates();
    if (this.brawl) return this.updateStandings();
    if (this.pvp) return this.updateTug();
    if (this.esc) return this.updateQuestPlates();
    const f = this.st.field;
    const wave = f.wave < 0 ? 'เตรียมพร้อม' : `คลื่น ${f.wave + 1} / ${f.waves.length}${f.waves[f.wave]?.boss ? ' • บอส' : ''}`;
    if (wave !== this.waveS) { this.waveS = wave; this.waveT.setText(wave); }
    let alive = 0;
    for (const u of this.st.units) if (u.alive && u.side === 'e' && !u.minion) alive++;
    const kills = `☠ ล้มศัตรู ${f.kills} / ${f.total}   •   บนลาน ${alive}`;
    if (kills !== this.killS) { this.killS = kills; this.killT.setText(kills); }
    const g = this.plate.clear();
    const H = this.scale.height;
    g.fillStyle(0x04060e, 0.72).fillRoundedRect(10, H - 86, 360, 78, 6);
    g.lineStyle(1, 0xc79a3e, 0.6).strokeRoundedRect(10, H - 86, 360, 78, 6);
    // wave progress
    g.fillStyle(0x2a2436, 1).fillRect(20, H - 19, 340, 5);
    g.fillStyle(0xc79a3e, 1).fillRect(20, H - 19, 340 * (f.total ? f.kills / f.total : 0), 4);
    this.bossPlate(g, H - 112);
  }

  /** the boss's plate, bottom right (above the cart's plate on an escort), while one stands */
  private bossPlate(g: Phaser.GameObjects.Graphics, by: number) {
    const boss = this.st.units.find(u => u.boss && u.alive);
    if (boss) {
      const W = this.scale.width, bw = 420, bx = W - bw - 16;
      // its painted portrait, a square on the plate's left (made once per boss)
      if (this.bossF?.id !== boss.id) {
        this.bossF?.parts.forEach(o => o.destroy());
        const k = bossFaceKey(this, boss);
        this.bossF = { id: boss.id, parts: k ? bossBadge(this, k, bx - 40, by + 31, 62) : [] };
        this.ui.add(this.bossF.parts);
      }
      for (const o of this.bossF.parts) (o as Phaser.GameObjects.Image).setVisible(true);
      if (!this.bossT) { this.bossT = this.add.text(bx + 12, by + 8, '', { fontFamily: FONT, fontSize: '20px', fontStyle: '700', color: '#ffb0a0', stroke: '#04060e', strokeThickness: 4 }); this.ui.add(this.bossT); }
      const name = ENEMIES[boss.defId]?.nameTh ?? boss.name;
      if (this.bossT.text !== name) this.bossT.setText(name);
      this.bossT.setVisible(true);
      g.fillStyle(0x04060e, 0.78).fillRoundedRect(bx, by, bw, 62, 6);
      g.lineStyle(1, 0xff4a4a, 0.7).strokeRoundedRect(bx, by, bw, 62, 6);
      const pct = Math.max(0, boss.hp / boss.maxHp);
      g.fillStyle(0x2a1620, 1).fillRect(bx + 12, by + 36, bw - 24, 12);
      g.fillStyle(0xd8403a, 1).fillRect(bx + 12, by + 36, (bw - 24) * pct, 12);
      g.fillStyle(0xff8a70, 0.5).fillRect(bx + 12, by + 36, (bw - 24) * pct, 4);
      if (boss.barrier > 0) g.fillStyle(0x7ff3ff, 1).fillRect(bx + 12, by + 46, Math.min(bw - 24, (bw - 24) * boss.barrier / boss.maxHp), 2);
      g.fillStyle(0x3a3020, 1).fillRect(bx + 12, by + 52, bw - 24, 4);
      g.fillStyle(0xfff0a0, 1).fillRect(bx + 12, by + 52, (bw - 24) * (boss.brk ?? 0) / 100, 4);
    } else { this.bossT?.setVisible(false); this.bossF?.parts.forEach(o => (o as Phaser.GameObjects.Image).setVisible(false)); }
  }

  // ------------------------------------------------------------------ escort quest: objective, waves, the cart, result
  /** the objective line: get the cart to the gate (convoy) / keep it whole till the last wave (hold) */
  private goal(): string {
    const sp = this.esc!.quest.spec, name = sp.field?.name ?? 'เกวียน';
    return this.esc!.escort.mode === 'convoy' ? `คุ้มกัน${name}ให้ถึงประตู` : `ปกป้อง${name}จนศัตรูหมดทุกระลอก`;
  }

  /** bottom left: the objective, the wave and the kills; bottom right: the cart's plate (HP, the road left) */
  private buildQuestPlates() {
    const W = this.scale.width, H = this.scale.height;
    this.plate = this.add.graphics();
    this.ui.add(this.plate);
    const st = (col: string, size: number, bold = true) => ({ fontFamily: FONT, fontSize: `${size}px`, fontStyle: bold ? '700' : '400', color: col, stroke: '#04060e', strokeThickness: 4 });
    this.goalT = this.add.text(22, H - 112, `🎯 ${this.goal()}`, st('#ffe9a0', 22));
    this.waveT = this.add.text(22, H - 80, '', st('#f6dc94', 22));
    this.killT = this.add.text(22, H - 50, '', st('#ece6d6', 19, false));
    this.cartT = this.add.text(W - 424, H - 112, '', st('#ffe9a0', 21));
    this.ui.add([this.goalT, this.waveT, this.killT, this.cartT]);
    // conditions of the writ under the objective, if any (e.g. no falls)
    if (this.esc!.quest.spec.cond.noDeaths) { const c = this.add.text(22, H - 140, '⚠ ห้ามมีผู้ล้ม', st('#ff9a8a', 18)); this.ui.add(c); }
  }

  private updateQuestPlates() {
    const esc = this.esc!, f = this.st.field, e = esc.escort;
    const W = this.scale.width, H = this.scale.height;
    const wave = f.wave < 0 ? 'เตรียมพร้อม — ศัตรูกำลังมา' : `ระลอก ${f.wave + 1} / ${f.waves.length}${f.waves[f.wave]?.boss ? ' • หัวหน้า' : ''}`;
    if (wave !== this.waveS) { this.waveS = wave; this.waveT.setText(wave); }
    let alive = 0;
    for (const u of this.st.units) if (u.alive && u.side === 'e' && !u.minion) alive++;
    const kills = `☠ ล้มศัตรู ${f.kills} / ${f.total}   •   บนลาน ${alive}`;
    if (kills !== this.killS) { this.killS = kills; this.killT.setText(kills); }
    const c = cartOf(esc), pct = c?.alive ? Math.max(0, c.hp / c.maxHp) : 0;
    const road = e.mode === 'convoy' && e.len ? Math.min(1, (e.along ?? 0) / e.len) : -1;
    const cs = `${esc.quest.spec.field?.name ?? ''}  ${Math.round(pct * 100)}%`;
    if (cs !== this.cartS) { this.cartS = cs; this.cartT!.setText(cs); }
    const g = this.plate.clear();
    // left: objective + waves
    g.fillStyle(0x04060e, 0.74).fillRoundedRect(10, H - 120, 400, 112, 6);
    g.lineStyle(1, 0xc79a3e, 0.6).strokeRoundedRect(10, H - 120, 400, 112, 6);
    g.fillStyle(0x2a2436, 1).fillRect(20, H - 19, 380, 5);
    g.fillStyle(0xc79a3e, 1).fillRect(20, H - 19, 380 * (f.total ? f.kills / f.total : 0), 4);
    // right: the cart's plate
    const bw = 420, bx = W - bw - 16, by = H - 120;
    g.fillStyle(0x04060e, 0.8).fillRoundedRect(bx, by, bw, 112, 6);
    g.lineStyle(1.5, 0xffd060, 0.8).strokeRoundedRect(bx, by, bw, 112, 6);
    g.fillStyle(0x1a1420, 1).fillRect(bx + 12, by + 40, bw - 24, 16);
    g.fillStyle(pct > 0.5 ? 0x4fbf5c : pct > 0.25 ? 0xe0a830 : 0xd8403a, 1).fillRect(bx + 12, by + 40, (bw - 24) * pct, 16);
    g.fillStyle(0xffffff, 0.22).fillRect(bx + 12, by + 40, (bw - 24) * pct, 4);
    // grade marks on the cart's bar (80% clean / 50% fair)
    g.fillStyle(0xffe9a0, 0.9).fillRect(bx + 12 + (bw - 24) * 0.8 - 1, by + 36, 2, 24).fillRect(bx + 12 + (bw - 24) * 0.5 - 1, by + 36, 2, 24);
    if (road >= 0) {
      // the road: how far the convoy has come, the gate at the end
      g.fillStyle(0x2a2436, 1).fillRect(bx + 12, by + 80, bw - 60, 8);
      g.fillStyle(0xc79a3e, 1).fillRect(bx + 12, by + 80, (bw - 60) * road, 8);
      g.fillStyle(0xffe9a0, 1).fillTriangle(bx + 12 + (bw - 60) * road - 5, by + 74, bx + 12 + (bw - 60) * road + 5, by + 74, bx + 12 + (bw - 60) * road, by + 80);
      g.lineStyle(2, 0xffe9a0, 1).strokeRect(bx + bw - 40, by + 72, 22, 22);
      g.fillStyle(0xffe9a0, 1).fillRect(bx + bw - 33, by + 80, 8, 14);
    }
    this.roadLabel(road, bx, by);
    this.bossPlate(g, by - 70);
  }
  private roadT?: Phaser.GameObjects.Text;
  private roadLabel(road: number, bx: number, by: number) {
    const s = road >= 0 ? `เส้นทาง ${Math.round(road * 100)}% → ประตู` : `ยืนหยัดรอบ${this.esc!.quest.spec.field?.name ?? ''}`;
    if (!this.roadT) { this.roadT = this.add.text(bx + 12, by + 62, '', { fontFamily: FONT, fontSize: '15px', color: '#d8cfae', stroke: '#04060e', strokeThickness: 3 }); this.ui.add(this.roadT); }
    if (this.roadT.text !== s) this.roadT.setText(s);
    this.roadT.setPosition(bx + 12, road >= 0 ? by + 58 : by + 66);
  }

  /** the quest's result: won / failed, why, the cart's HP left and the grade it earned; stays till the scene hands over */
  private questResult() {
    const esc = this.esc!, done = esc.quest.done;
    const win = this.st.result === 'win';
    const left = done?.left ?? 0;
    const grade = win ? escortGrade(left) : undefined;
    this.bannerQ = [];
    const W = this.scale.width, H = this.scale.height, cy = H * 0.42;
    const g = this.add.graphics();
    g.fillStyle(0x04060e, 0.84).fillRect(0, cy - 62, W, 130);
    g.fillStyle(win ? 0xf0c860 : 0xd8403a, 1).fillRect(0, cy - 62, W, 3).fillRect(0, cy + 65, W, 3);
    const t = this.add.text(W / 2, cy - 22, win ? 'ภารกิจสำเร็จ!' : 'ภารกิจล้มเหลว', { fontFamily: FONT, fontSize: '44px', fontStyle: '700', color: win ? '#ffe9a0' : '#ff9a9a', stroke: '#04060e', strokeThickness: 7 }).setOrigin(0.5);
    const name = esc.quest.spec.field?.name ?? '';
    const sub = `${done?.why ?? ''} • ${name}เหลือ ${Math.round(left * 100)}%`;
    const s = this.add.text(W / 2, cy + 20, sub, { fontFamily: FONT, fontSize: '22px', color: '#e8e2d0', stroke: '#04060e', strokeThickness: 5 }).setOrigin(0.5);
    const third = grade ? `★ ${ESCORT_GRADE_TH[grade]} — ได้โบนัสรางวัล` : win ? 'ขบวนบอบช้ำหนัก ไม่ได้โบนัส' : 'ผู้ที่ล้มบาดเจ็บ ไม่มีใครตาย';
    const s2 = this.add.text(W / 2, cy + 50, third, { fontFamily: FONT, fontSize: '19px', color: grade ? '#ffd860' : '#c8cede', stroke: '#04060e', strokeThickness: 5 }).setOrigin(0.5);
    const objs = [g, t, s, s2];
    this.ui.add(objs);
    for (const o of objs) o.setAlpha(0);
    this.tweens.add({ targets: objs, alpha: 1, duration: 200 / Math.max(1, this.speed) });
  }

  // ------------------------------------------------------------------ PvP: the tug-of-war plate, the winner, skip
  /** bottom plate: both sides' names (in their colours), and a bar split by the HP shares left: who is winning */
  private buildTug() {
    const W = this.scale.width, H = this.scale.height, pv = this.init0.pvp!;
    this.plate = this.add.graphics();
    this.ui.add(this.plate);
    const st = (col: string, size: number, bold = true) => ({ fontFamily: FONT, fontSize: `${size}px`, fontStyle: bold ? '700' : '400', color: col, stroke: '#04060e', strokeThickness: 4 });
    const lg = (ix: number) => LEAGUES[Math.max(0, Math.min(LEAGUES.length - 1, ix))].th;
    const nA = this.add.text(232, H - 84, pv.a.name, st('#f6dc94', 24)).setOrigin(0, 0);
    const nD = this.add.text(W - 232, H - 84, pv.d.name, st('#ffb0b8', 24)).setOrigin(1, 0);
    const sA = this.add.text(232, H - 56, `${pv.a.tag ?? `ลีก${lg(pv.a.league)} ${pv.a.rating}`} • ⚔ ${pv.a.power.toLocaleString('en-US')}`, st('#d8cfae', 16, false)).setOrigin(0, 0);
    const sD = this.add.text(W - 232, H - 56, `${pv.d.tag ?? `ลีก${lg(pv.d.league)} ${pv.d.rating}`} • ⚔ ${pv.d.power.toLocaleString('en-US')}`, st('#e0c0c4', 16, false)).setOrigin(1, 0);
    const pA = this.add.text(W / 2 - 22, H - 52, '', st('#fff0c8', 22)).setOrigin(1, 0.5);
    const pD = this.add.text(W / 2 + 22, H - 52, '', st('#ffd0d6', 22)).setOrigin(0, 0.5);
    const vs = this.add.text(W / 2, H - 88, pv.tourney ? `♛ ${pv.tourney.round}` : pv.stake ? `เดิมพัน ${pv.stake}` : 'VS', st(pv.tourney ? '#f6dc94' : '#c8cede', 15)).setOrigin(0.5, 0);
    this.ui.add([nA, nD, sA, sD, pA, pD, vs]);
    this.tug = { names: [nA, nD], pct: [pA, pD] };
    const label = pv.tourney ? '✕ กลับสู่สายการแข่ง' : pv.replay ? '✕ ออกจากภาพย้อนหลัง' : '⏭ ข้ามไปดูผล';
    const skip = this.add.text(W - 14, 56 + 92, label, { fontFamily: FONT, fontSize: '18px', color: '#f0e6c8', backgroundColor: '#141d38', padding: { x: 10, y: 6 } })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.skip());
    this.ui.add(skip);
  }

  private updateTug() {
    const t = this.tug;
    if (!t) return;
    const W = this.scale.width, H = this.scale.height;
    const share = (side: 'p' | 'e') => { let hp = 0, max = 0; for (const u of this.st.units) if (u.side === side && !u.minion && u.knightUuid) { max += u.maxHp; if (u.alive) hp += Math.max(0, u.hp); } return max ? hp / max : 0; };
    const a = share('p'), b = share('e');
    const sa = `${Math.round(a * 100)}%`, sb = `${Math.round(b * 100)}%`;
    if (t.pct[0].text !== sa) t.pct[0].setText(sa);
    if (t.pct[1].text !== sb) t.pct[1].setText(sb);
    const g = this.plate.clear();
    const x0 = 220, x1 = W - 220, w = x1 - x0;
    g.fillStyle(0x04060e, 0.8).fillRoundedRect(x0, H - 92, w, 84, 8);
    g.lineStyle(1.5, 0xc79a3e, 0.7).strokeRoundedRect(x0, H - 92, w, 84, 8);
    // the side colour along each end of the plate
    g.fillStyle(TEAM.p, 1).fillRect(x0 + 2, H - 88, 5, 76);
    g.fillStyle(TEAM.e, 1).fillRect(x1 - 7, H - 88, 5, 76);
    // the tug-of-war: each side's HP share pushes from its end; the split point is where they meet
    const bx = x0 + 16, bw = w - 32, by = H - 32, bh = 16;
    const tot = a + b, split = tot > 0 ? a / tot : 0.5;
    g.fillStyle(0x1a1420, 1).fillRect(bx, by, bw, bh);
    g.fillStyle(TEAM.p, 1).fillRect(bx, by, Math.round(bw * split), bh);
    g.fillStyle(TEAM.e, 1).fillRect(bx + Math.round(bw * split), by, bw - Math.round(bw * split), bh);
    g.fillStyle(0xffffff, 0.25).fillRect(bx, by, bw, 4);
    g.fillStyle(0xffffff, 1).fillRect(bx + Math.round(bw * split) - 1.5, by - 4, 3, bh + 8);
    g.lineStyle(1, 0xffffff, 0.35).lineBetween(bx + bw / 2, by - 6, bx + bw / 2, by + bh + 6);
    g.lineStyle(1.5, 0x04060e, 1).strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
  }

  /** the winner's name in its team colour, and how it was won */
  private winnerBanner() {
    const pv = this.init0.pvp!, p = this.st.pvp;
    const win = this.st.result === 'win';
    const who = win ? pv.a.name : pv.d.name;
    const how = p?.end === 'ko' ? 'โค่นอีกฝ่ายล้มทั้งทีม' : timeoutText(Math.round(this.st.field.limit), p ?? {});
    // a plate that stays until the scene hands over (the queued banners fade too fast to read at x3)
    this.bannerQ = [];
    const W = this.scale.width, H = this.scale.height, cy = H * 0.42;
    const col = win ? TEAM.p : TEAM.e;
    const g = this.add.graphics();
    g.fillStyle(0x04060e, 0.82).fillRect(0, cy - 52, W, 104);
    g.fillStyle(col, 1).fillRect(0, cy - 52, W, 3).fillRect(0, cy + 49, W, 3);
    const tn = pv.tourney;
    const head = tn ? (tn.final ? `♛ ${who} คว้าแชมป์!` : `${who} ผ่านเข้ารอบต่อไป!`) : `🏆 ${who} ชนะ!`;
    if (tn?.final) g.fillStyle(0xf0c860, 1).fillRect(0, cy - 46, W, 1).fillRect(0, cy + 45, W, 1);
    const t = this.add.text(W / 2, cy - 14, head, { fontFamily: FONT, fontSize: '42px', fontStyle: '700', color: win ? '#ffe9a0' : '#ffb0b8', stroke: '#04060e', strokeThickness: 7 }).setOrigin(0.5);
    const s = this.add.text(W / 2, cy + 28, `${how} • ผู้ที่ล้มบาดเจ็บ ไม่มีใครตาย`, { fontFamily: FONT, fontSize: '20px', color: '#d8dcea', stroke: '#04060e', strokeThickness: 5, align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5, 0.3);
    const objs = [g, t, s];
    this.ui.add(objs);
    for (const o of objs) o.setAlpha(0);
    this.tweens.add({ targets: objs, alpha: 1, duration: 200 / Math.max(1, this.speed) });
  }

  /** the result is already fixed by the seed: run it to the end now and hand over */
  private skip() {
    if (this.leaving) return;
    if (!this.init0.pvp?.replay && !this.init0.brawl?.replay && !this.init0.guild?.replay && !this.init0.colo?.replay && this.st.phase !== 'done') fieldSimulate(this.st, FIELD.limit + 10);
    this.leave();
  }

  // ------------------------------------------------------------------ colosseum: name tags, the player's mark, plates, result
  /** the player's gladiator: a gold ring pulsing under its feet (found at a glance among ten) */
  private drawYou(g: Phaser.GameObjects.Graphics, now: number) {
    const u = this.st.units.find(x => x.id === 'g0');
    const v = u && u.alive ? this.views.get(u.id) : undefined;
    if (!v) return;
    const pulse = 0.5 + 0.5 * Math.sin(now / 240);
    g.lineStyle(1.5, 0x2a1a06, 0.8).strokeEllipse(v.x, v.y, 27, 13.5);
    g.lineStyle(1.25, 0xffe080, 0.7 + 0.3 * pulse).strokeEllipse(v.x, v.y, 25, 12.5);
  }

  /** a name tag over every gladiator (the owner's name; the player's gold with a star), the boss plate, the survivors count, the skip button */
  private buildColoPlates() {
    const W = this.scale.width, H = this.scale.height, gl = this.init0.colo!.gladiators;
    this.plate = this.add.graphics();
    this.ui.add(this.plate);
    const st = (col: string, size: number) => ({ fontFamily: FONT, fontSize: `${size}px`, fontStyle: '700', color: col, stroke: '#04060e', strokeThickness: 4 });
    gl.forEach((g, i) => {
      const you = i === 0;
      const t = this.add.text(0, 0, you ? `★ ${g.name} (คุณ)` : g.name, { ...st(you ? '#ffe080' : g.kind === 'player' ? '#bfe0ff' : '#e6e0d0', you ? 17 : 13), ...(you ? { backgroundColor: '#1a1208d0', padding: { x: 6, y: 2 } } : {}) })
        .setOrigin(0.5, 1).setVisible(false);
      this.ui.add(t);
      this.ctags.push({ id: `g${i}`, t, y: 0 });
    });
    this.waveT = this.add.text(22, H - 80, '', st('#f6dc94', 24));
    this.killT = this.add.text(22, H - 48, '', { fontFamily: FONT, fontSize: '20px', color: '#ece6d6', stroke: '#04060e', strokeThickness: 4 });
    const label = this.init0.colo!.replay ? '✕ ออกจากภาพย้อนหลัง' : '⏭ ข้ามไปดูผล';
    const skip = this.add.text(W - 14, 56 + 92, label, { fontFamily: FONT, fontSize: '18px', color: '#f0e6c8', backgroundColor: '#141d38', padding: { x: 10, y: 6 } })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.skip());
    this.ui.add([this.waveT, this.killT, skip]);
  }

  private updateColoPlates() {
    const n = this.init0.colo!.gladiators.length;
    let up = 0;
    for (const u of this.st.units) if (u.alive && u.side === 'p' && !u.minion) up++;
    const me = this.st.units.find(u => u.id === 'g0');
    const wave = `ยังยืนอยู่ ${up} / ${n} • ${Math.floor(this.st.time)} วิ`;
    if (wave !== this.waveS) { this.waveS = wave; this.waveT.setText(wave); }
    const kills = me?.alive ? '★ อัศวินของคุณยังสู้อยู่' : '★ อัศวินของคุณล้มแล้ว (บาดเจ็บ ไม่ตายถาวร)';
    if (kills !== this.killS) { this.killS = kills; this.killT.setText(kills); this.killT.setColor(me?.alive ? '#ffe080' : '#ff9a8a'); }
    const g = this.plate.clear();
    const H = this.scale.height;
    g.fillStyle(0x04060e, 0.72).fillRoundedRect(10, H - 86, 460, 78, 6);
    g.lineStyle(1, 0xc79a3e, 0.6).strokeRoundedRect(10, H - 86, 460, 78, 6);
    // (the boss's own card is in the top HUD)
    // the name tags: over each standing gladiator's head, pushed apart so they never overlap
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    const want = this.ctags.map(tag => {
      const v = this.views.get(tag.id), u = this.st.units.find(x => x.id === tag.id);
      return { tag, ok: !!v && !v.dead && !!u?.alive, x: v ? v.x * ZOOM : 0, y: v ? (v.y - v.h - 12) * ZOOM : 0 };
    }).sort((a, b) => b.y - a.y);
    for (const w of want) {
      const t = w.tag.t;
      if (!w.ok || this.st.phase === 'done') { t.setVisible(false); continue; }
      const tw = t.width, th = t.height;
      let y = w.y;
      for (let guard = 0; guard < 8; guard++) {
        const hit = placed.find(p => Math.abs(p.x - w.x) < (p.w + tw) / 2 + 4 && Math.abs(p.y - y) < (p.h + th) / 2);
        if (!hit) break;
        y = hit.y - (hit.h + th) / 2 - 1;
      }
      y = Math.max(th + 120, y);
      w.tag.y = w.tag.y ? w.tag.y + (y - w.tag.y) * 0.25 : y;
      const x = Math.max(tw / 2 + 4, Math.min(this.scale.width - tw / 2 - 4, w.x));
      t.setVisible(true).setPosition(Math.round(x), Math.round(w.tag.y));
      placed.push({ x, y: w.tag.y - th / 2, w: tw, h: th });
    }
  }

  /** the colosseum's end: did the player's knight survive, did the boss fall, how many are standing */
  private coloBanner() {
    for (const tg of this.ctags) tg.t.setVisible(false);
    const me = this.st.units.find(u => u.id === 'g0');
    const win = this.st.result === 'win';
    let up = 0;
    for (const u of this.st.units) if (u.alive && u.side === 'p' && !u.minion) up++;
    const n = this.init0.colo!.gladiators.length;
    this.bannerQ = [];
    if (me?.alive) this.banner(win ? 'คุณรอด และโค่นบอสได้!' : 'คุณรอดชีวิต!', `รอด ${up} จาก ${n} • ${Math.floor(this.st.time)} วินาที`, win ? '#ffe9a0' : '#bfe8a0');
    else this.banner('อัศวินของคุณล้ม', `บาดเจ็บ ไม่ตายถาวร • รอด ${up} จาก ${n}`, '#ff8a8a');
  }

  // ------------------------------------------------------------------ brawl: starts, pennants, name tags, standings, ring, result
  /** each team's start on the rim (floor angle) and colour, for the floor marks */
  private brawlStarts(): { a: number; col: string }[] | undefined {
    const b = this.st.field.brawl;
    if (!this.brawl || !b) return undefined;
    return b.sides.map((sd, i) => ({ a: rimAngle(b.slots[i], b.sides.length, b.rot), col: this.tcss(sd) }));
  }

  /** a pennant per team at its start on the rim: a dark pole, a swallow-tailed flag in the team's colour (the player's bigger) */
  private pennants() {
    const b = this.st.field.brawl!, c = L / 2;
    const g = this.add.graphics();
    this.world.add(g);
    b.sides.forEach((sd, i) => {
      const a = rimAngle(b.slots[i], b.sides.length, b.rot);
      const fx = c + Math.cos(a) * 246, fy = c + Math.sin(a) * 246;
      const x = Math.round(SX(fx, fy)), y = Math.round(SY(fx, fy));
      const big = sd === this.mySide, h = big ? 30 : 24, fw = big ? 13 : 10, fh = big ? 9 : 7;
      g.fillStyle(0x000000, 0.35).fillEllipse(x, y, 8, 3);
      g.fillStyle(0x1a1410, 1).fillRect(x - 1, y - h, 2, h);
      g.fillStyle(0xc79a3e, 1).fillRect(x - 1.5, y - h - 2, 3, 2);
      g.fillStyle(this.tc(sd), 1).fillPoints([{ x: x + 1, y: y - h }, { x: x + 1 + fw, y: y - h }, { x: x + 1 + fw - 3, y: y - h + fh / 2 }, { x: x + 1 + fw, y: y - h + fh }, { x: x + 1, y: y - h + fh }] as Phaser.Math.Vector2[], true);
      g.lineStyle(0.75, this.tlo(sd), 1).strokePoints([{ x: x + 1, y: y - h }, { x: x + 1 + fw, y: y - h }, { x: x + 1 + fw - 3, y: y - h + fh / 2 }, { x: x + 1 + fw, y: y - h + fh }, { x: x + 1, y: y - h + fh }] as Phaser.Math.Vector2[], true);
      if (big && !this.gw) g.fillStyle(0x2a1a06, 1).fillTriangle(x + 4, y - h + fh / 2 + 1.5, x + 8, y - h + fh / 2 + 1.5, x + 6, y - h + 1.5);
    });
    g.setDepth(-950);
  }

  /** the team name tags (UI layer, crisp) and the standings plate along the bottom: four teams a row */
  private buildStandings() {
    const W = this.scale.width, H = this.scale.height, teams = this.init0.brawl!.teams, b = this.st.field.brawl!;
    const st = (col: string, size: number, bold = true) => ({ fontFamily: FONT, fontSize: `${size}px`, fontStyle: bold ? '700' : '400', color: col, stroke: '#04060e', strokeThickness: 4 });
    for (const sd of b.sides) {
      const ix = this.bcol.get(sd)!.ix, you = sd === 'p';
      const name = teams[ix]?.name ?? '';
      const t = this.add.text(0, 0, you ? `★ ${name} (คุณ)` : name, { ...st(this.tcss(sd), you ? 17 : 14), ...(you ? { backgroundColor: '#1a1208d0', padding: { x: 6, y: 2 } } : {}) })
        .setOrigin(0.5, 1).setVisible(false);
      this.ui.add(t);
      this.tags.push({ side: sd, t, y: 0 });
    }
    this.plate = this.add.graphics();
    this.ui.add(this.plate);
    const rows: Phaser.GameObjects.Text[] = [];
    const cols = 4, cw = Math.min(250, (W - 240) / cols), x0 = (W - cw * cols) / 2;
    b.sides.forEach((sd, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const t = this.add.text(x0 + c * cw + 22, H - (b.sides.length > cols ? 86 : 50) + r * 40, '', st(this.tcss(sd), 15)).setOrigin(0, 0);
      rows.push(t);
    });
    this.ui.add(rows);
    this.stand = { rows, sig: rows.map(() => '') };
    const label = this.init0.brawl!.replay ? '✕ ออกจากภาพย้อนหลัง' : '⏭ ข้ามไปดูผล';
    const skip = this.add.text(W - 14, 56 + 92, label, { fontFamily: FONT, fontSize: '18px', color: '#f0e6c8', backgroundColor: '#141d38', padding: { x: 10, y: 6 } })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.skip());
    this.ui.add(skip);
  }

  private updateStandings() {
    const b = this.st.field.brawl!, teams = this.init0.brawl!.teams;
    const W = this.scale.width, H = this.scale.height, n = b.sides.length;
    const cols = 4, cw = Math.min(250, (W - 240) / cols), x0 = (W - cw * cols) / 2, rowsN = Math.ceil(n / cols);
    const top = H - (rowsN > 1 ? 92 : 56);
    const g = this.plate.clear();
    g.fillStyle(0x04060e, 0.8).fillRoundedRect(x0 - 10, top, cw * cols + 20, H - top - 6, 8);
    g.lineStyle(1.5, 0xc79a3e, 0.7).strokeRoundedRect(x0 - 10, top, cw * cols + 20, H - top - 6, 8);
    b.sides.forEach((sd, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const x = x0 + c * cw, y = top + 6 + r * 40;
      let up = 0, all = 0;
      for (const u of this.st.units) if (u.side === sd && !u.minion && u.knightUuid) { all++; if (u.alive) up++; }
      const k = b.out.findIndex(o => o.side === sd);
      const done = this.st.phase === 'done';
      const place = k >= 0 && (done || !up) ? n - k : 0;
      const ix = this.bcol.get(sd)!.ix;
      const name = clip(teams[ix]?.name ?? '', 11);
      const s = place ? `${name}  ${place === 1 ? '🏆' : '#' + place}` : `${name}  ${up}/${all}`;
      const t = this.stand!.rows[i];
      if (this.stand!.sig[i] !== s) { this.stand!.sig[i] = s; t.setText(s); }
      t.setAlpha(up || place === 1 ? 1 : 0.55);
      if (sd === 'p') g.fillStyle(0xf0c860, 0.16).fillRect(x - 4, y - 2, cw - 4, 38);
      g.fillStyle(this.tc(sd), up ? 1 : 0.4).fillRect(x + 4, y + 4, 10, 16);
      const hp = hpShare(this.st, sd);
      g.fillStyle(0x1a1420, 1).fillRect(x + 22, y + 26, cw - 40, 5);
      g.fillStyle(this.tc(sd), 1).fillRect(x + 22, y + 26, (cw - 40) * hp, 5);
    });
    this.updateTags();
  }

  /** each standing team's name over its knights (the highest head, the middle of the team), pushed apart so they never overlap */
  private updateTags() {
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    const want = this.tags.map(tag => {
      let sx = 0, n = 0, top = Infinity;
      for (const u of this.st.units) {
        if (u.side !== tag.side || !u.alive || u.minion) continue;
        if (tag.sq !== undefined && this.squadOf(u)?.j !== tag.sq) continue;
        const v = this.views.get(u.id);
        if (!v || v.dead) continue;
        sx += v.x; n++; top = Math.min(top, v.y - v.h - 12);
      }
      return { tag, n, x: n ? sx / n * ZOOM : 0, y: top * ZOOM };
    }).sort((a, b) => b.y - a.y);
    for (const w of want) {
      const t = w.tag.t;
      if (!w.n || this.st.phase === 'done') { t.setVisible(false); continue; }
      const tw = t.width, th = t.height;
      let y = w.y;
      for (let guard = 0; guard < 8; guard++) {
        const hit = placed.find(p => Math.abs(p.x - w.x) < (p.w + tw) / 2 + 4 && Math.abs(p.y - y) < (p.h + th) / 2);
        if (!hit) break;
        y = hit.y - (hit.h + th) / 2 - 1;
      }
      y = Math.max(th + 120, y);
      w.tag.y = w.tag.y ? w.tag.y + (y - w.tag.y) * 0.25 : y;
      const x = Math.max(tw / 2 + 4, Math.min(this.scale.width - tw / 2 - 4, w.x));
      t.setVisible(true).setPosition(Math.round(x), Math.round(w.tag.y));
      placed.push({ x, y: w.tag.y - th / 2, w: tw, h: th });
    }
  }

  /** the closing ring: a hard line in red-orange as it closes (none before), its start called out once */
  private drawRing(g: Phaser.GameObjects.Graphics) {
    const b = this.st.field.brawl!;
    if (this.st.time < b.at - 4) return;
    const x = SX(L / 2, L / 2), y = SY(L / 2, L / 2);
    const closing = this.st.time >= b.at;
    if (closing && !this.ringWarned) { this.ringWarned = true; this.banner('วงลานบีบเข้า!', 'ทุกทีมถูกต้อนเข้ากลางลาน', '#ff9a6a'); audio.play('telegraph', 0, 0.5); }
    const pulse = 0.5 + 0.5 * Math.sin(this.time.now / 220);
    g.lineStyle(2.5, 0x140a08, 0.7).strokeEllipse(x, y, RX(b.r) * 2 + 2, RY(b.r) * 2 + 1, 64);
    g.lineStyle(1.25, closing ? 0xff6a3a : 0xffc070, closing ? 0.95 : 0.5 + 0.3 * pulse).strokeEllipse(x, y, RX(b.r) * 2, RY(b.r) * 2, 64);
    if (closing && b.r > b.r1 + 1) g.lineStyle(0.75, 0xffd0a0, 0.5).strokeEllipse(x, y, RX(b.r1) * 2, RY(b.r1) * 2, 48);
  }

  /** the brawl's end: the winner in its colour, the player's own placing */
  private brawlBanner() {
    const teams = this.init0.brawl!.teams;
    const order = brawlOrder(this.st);
    const win = order[0], ix = this.bcol.get(win)?.ix ?? 0, mine = order.indexOf('p') + 1;
    this.bannerQ = [];
    for (const tg of this.tags) tg.t.setVisible(false);
    const W = this.scale.width, cy = 176; // above the middle of the floor, where the last team stands
    const col = this.tc(win);
    const g = this.add.graphics();
    g.fillStyle(0x04060e, 0.84).fillRect(0, cy - 56, W, 112);
    g.fillStyle(col, 1).fillRect(0, cy - 56, W, 3).fillRect(0, cy + 53, W, 3);
    const t = this.add.text(W / 2, cy - 16, `🏆 ${teams[ix]?.name ?? ''} ชนะศึกตะลุมบอน!`, { fontFamily: FONT, fontSize: '40px', fontStyle: '700', color: this.tcss(win), stroke: '#04060e', strokeThickness: 7 }).setOrigin(0.5);
    const how = this.st.field.ended === 'time' ? `หมดเวลา — จัดอันดับตามพลังชีวิต` : 'ทีมสุดท้ายที่ยืนอยู่';
    const s = this.add.text(W / 2, cy + 28, `${how} • คุณได้อันดับ ${mine} จาก ${order.length} • ผู้ที่ล้มบาดเจ็บ ไม่มีใครตาย`, { fontFamily: FONT, fontSize: '20px', color: '#d8dcea', stroke: '#04060e', strokeThickness: 5 }).setOrigin(0.5);
    const objs = [g, t, s];
    this.ui.add(objs);
    for (const o of objs) o.setAlpha(0);
    this.tweens.add({ targets: objs, alpha: 1, duration: 200 / Math.max(1, this.speed) });
  }

  // ------------------------------------------------------------------ guild war: team tags, the standings plate, the result
  /** a tag over each team ("[TAG] name"), the plate: alliance A on the top row, B below, three teams each */
  private buildGwStandings() {
    const W = this.scale.width, H = this.scale.height, gw = this.gw!;
    const st = (col: string, size: number, bold = true) => ({ fontFamily: FONT, fontSize: `${size}px`, fontStyle: bold ? '700' : '400', color: col, stroke: '#04060e', strokeThickness: 4 });
    const rows: Phaser.GameObjects.Text[] = [];
    const cw = Math.min(250, (W - 300) / 3), x0 = (W - cw * 3) / 2 + 60;
    ([gw.a, gw.b] as GwSide[]).forEach((al, a) => {
      const sd: Side = a ? 'f1' : 'p';
      al.squads.forEach((q, j) => {
        const c = GW_COLS[a][j % 3];
        const t = this.add.text(0, 0, `${q.you ? '★ ' : ''}[${al.tag}] ${clip(q.name, 12)}`, { ...st(c.css, q.you ? 16 : 13), ...(q.you ? { backgroundColor: '#1a1208d0', padding: { x: 5, y: 2 } } : {}) })
          .setOrigin(0.5, 1).setVisible(false);
        this.ui.add(t);
        this.tags.push({ side: sd, t, y: 0, sq: j });
        rows.push(this.add.text(x0 + j * cw + 22, H - 86 + a * 40, '', st(c.css, 14)).setOrigin(0, 0));
      });
      rows.push(this.add.text(x0 - 12, H - 84 + a * 40, `[${al.tag}]`, st(GW_COLS[a][0].css, 16)).setOrigin(1, 0));
    });
    this.plate = this.add.graphics();
    this.ui.add(this.plate);
    this.ui.add(rows);
    this.stand = { rows, sig: rows.map(() => '') };
    const label = gw.replay ? '✕ ออกจากภาพย้อนหลัง' : '⏭ ข้ามไปดูผล';
    const skip = this.add.text(W - 14, 56 + 92, label, { fontFamily: FONT, fontSize: '18px', color: '#f0e6c8', backgroundColor: '#141d38', padding: { x: 10, y: 6 } })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.skip());
    this.ui.add(skip);
  }
  private updateGwStandings() {
    const W = this.scale.width, H = this.scale.height, gw = this.gw!;
    const cw = Math.min(250, (W - 300) / 3), x0 = (W - cw * 3) / 2 + 60;
    const g = this.plate.clear();
    const left = x0 - 90, top = H - 92;
    g.fillStyle(0x04060e, 0.8).fillRoundedRect(left, top, cw * 3 + 110, 86, 8);
    g.lineStyle(1.5, 0xc79a3e, 0.7).strokeRoundedRect(left, top, cw * 3 + 110, 86, 8);
    let k = 0;
    ([gw.a, gw.b] as GwSide[]).forEach((al, a) => {
      al.squads.forEach((q, j) => {
        let up = 0, all = 0, hp = 0, max = 0;
        for (const u of this.st.units) {
          if (u.minion || !u.knightUuid) continue;
          const s = gwSquadOf(u.id);
          if (!s || s.a !== a || s.j !== j) continue;
          all++; if (u.alive) up++; hp += Math.max(0, u.hp); max += u.maxHp;
        }
        const c = GW_COLS[a][j % 3];
        const x = x0 + j * cw, y = top + 6 + a * 40;
        const s = `${clip(q.name, 10)}  ${up}/${all}`;
        const t = this.stand!.rows[k];
        if (this.stand!.sig[k] !== s) { this.stand!.sig[k] = s; t.setText(s); }
        t.setAlpha(up ? 1 : 0.5);
        k++;
        if (q.you) g.fillStyle(0xf0c860, 0.16).fillRect(x - 4, y - 2, cw - 4, 38);
        g.fillStyle(c.hex, up ? 1 : 0.4).fillRect(x + 4, y + 4, 10, 16);
        g.fillStyle(0x1a1420, 1).fillRect(x + 22, y + 26, cw - 40, 5);
        g.fillStyle(c.hex, 1).fillRect(x + 22, y + 26, (cw - 40) * (max ? hp / max : 0), 5);
      });
      k++; // the alliance's tag label
    });
    this.updateTags();
  }
  /** the end: the winning guild in its alliance colour, how, and what it means (the castle / practice) */
  private gwBanner() {
    const gw = this.gw!;
    const order = brawlOrder(this.st);
    const wa = order[0] === 'p' ? 0 : 1, al = wa ? gw.b : gw.a;
    this.bannerQ = [];
    for (const tg of this.tags) tg.t.setVisible(false);
    const W = this.scale.width, cy = 176;
    const c = GW_COLS[wa][0];
    const g = this.add.graphics();
    g.fillStyle(0x04060e, 0.84).fillRect(0, cy - 56, W, 112);
    g.fillStyle(c.hex, 1).fillRect(0, cy - 56, W, 3).fillRect(0, cy + 53, W, 3);
    const mine = al.mine ? ' (ภาคีของคุณ)' : '';
    const t = this.add.text(W / 2, cy - 16, `🏆 [${al.tag}] ${al.name} ชนะ!${mine}`, { fontFamily: FONT, fontSize: '38px', fontStyle: '700', color: c.css, stroke: '#04060e', strokeThickness: 7 }).setOrigin(0.5);
    const how = this.st.field.ended === 'time' ? 'หมดเวลา — ตัดสินด้วยพลังชีวิตที่เหลือ' : 'อีกฝ่ายล้มทั้งหมด';
    const what = gw.practice ? 'ศึกซ้อม: ไม่มีรางวัล ไม่มีบาดเจ็บ' : gw.castle ? 'ศึกตัดสินปราสาท • ผู้ที่ล้มบาดเจ็บ ไม่มีใครตาย' : 'ผู้ที่ล้มบาดเจ็บ ไม่มีใครตาย';
    const s = this.add.text(W / 2, cy + 28, `${how} • ${what}`, { fontFamily: FONT, fontSize: '20px', color: '#d8dcea', stroke: '#04060e', strokeThickness: 5 }).setOrigin(0.5);
    const objs = [g, t, s];
    this.ui.add(objs);
    for (const o of objs) o.setAlpha(0);
    this.tweens.add({ targets: objs, alpha: 1, duration: 200 / Math.max(1, this.speed) });
  }

  private banner(title: string, sub: string, color: string, face?: string) { this.bannerQ.push([title, sub, color, face]); }

  private pumpBanner() {
    if (!this.bannerQ.length || this.time.now < this.bannerUntil) return;
    const [title, sub, color, face] = this.bannerQ.shift()!;
    const W = this.scale.width, H = this.scale.height;
    const t = this.add.text(W / 2, H * 0.42, title, { fontFamily: FONT, fontSize: '44px', fontStyle: '700', color, stroke: '#04060e', strokeThickness: 7 }).setOrigin(0.5);
    const s = sub ? this.add.text(W / 2, H * 0.42 + 40, sub, { fontFamily: FONT, fontSize: '22px', color: '#d8dcea', stroke: '#04060e', strokeThickness: 5 }).setOrigin(0.5) : undefined;
    const objs = s ? [t, s] : [t];
    this.ui.add(objs);
    for (const o of objs) o.setAlpha(0);
    this.tweens.add({ targets: objs, alpha: 1, duration: 160 });
    this.tweens.add({ targets: objs, alpha: 0, delay: 1150, duration: 320, onComplete: () => objs.forEach(o => o.destroy()) });
    if (face) bannerFaces(this, this.ui, [face], W / 2, H * 0.42 + 18, bannerWidth(this, [[title, 44, '700'], [sub, 22, '']]), 104, 1150, 320);
    this.bannerUntil = this.time.now + 1350 * Math.max(1, this.speed) / Math.max(1, this.speed);
  }
}
