/**
 * Summoner creatures and legends, drawn (presentation only: nothing here is read by the simulation).
 *
 * Creatures (MINIONS C_*, sheets `cr_<id>` from art/summon_beasts.py) are ordinary units in the engine. Here they get
 * their look: a slightly see-through body (88%) with a thin crisp rim of light in the creature's colour (four 1 px
 * offset copies, no soft glow), they rise out of the bind circle when called and sink back into it when their time
 * runs out, and the motion is code-driven on their two poses (idle / attack): a bob or hover, a hop while walking,
 * a lunge and squash on each blow.
 *
 * Legends (Effect 'legend', sheets `cl_<id>`) are never units: LegendShow forms one during its caster's ultimate
 * wind-up and plays its one move when the engine's `legend` event arrives, then lets it fade. The shade (shadow
 * self) is the painted shadow knight stepping out of the caster (SHADE_LOOK; the older dark copy of the caster's own
 * sprite is kept as the other choice).
 *
 * Both battle scenes use this module (BattleScene: lane, world px; IsoBattleScene: projected floor px). Callers
 * hand positions already in their layer's coordinates and a size factor.
 */
import Phaser from 'phaser';
import creatures from '../../public/assets/creatures.json';
import { MINIONS, type LegendId, type SkillDef } from '../core/data';
import { skillOf, type Unit } from '../core/battle';

interface CMeta { file: string; cell: number; pivot: [number, number]; tier?: string; h?: number; w?: number; standin?: boolean }
export const CREATURE_SHEETS = creatures as unknown as Record<string, CMeta>;

/** each creature's light (its rim and its call) */
export const CREATURE_COL: Record<string, number> = {
  cr_wolf_dark: 0xa27cff, cr_wolf_frost: 0x9fe4ff, cr_storm_hawk: 0xc8ecff, cr_bone_archer: 0xe0e8c8, cr_fire_imp: 0xff8a3a,
  cr_clockwork_doll: 0xffd27a, cr_ghost_pirate: 0x7ff0d0, cr_spirit_legionary: 0xffd890, cr_stone_bear: 0xc0e878,
  cr_lava_golem: 0xff7a2a, cr_headless_rider: 0x8affc0, cr_bog_witch: 0xe0d868, cr_ancient_warrior: 0xffc878,
  cr_hydra_small: 0x7cf0a0, cr_ghost_captain: 0x7ff0e0,
};
export const LEGEND_COL: Record<LegendId, number> = {
  ice_dragon: 0x9fe4ff, hellfire_lord: 0xff5a2a, fate_meteor: 0xc07cff, cave_titan: 0x7cf0c0, bone_king: 0xb48cff,
  moon_goddess: 0xf4f0ff, kraken: 0x5ad8d0, phoenix_small: 0xffb040, shadow_self: 0x8a6cff,
};
/** Thai names shown when a legend appears */
export const LEGEND_TH: Record<LegendId, string> = {
  ice_dragon: 'มังกรน้ำแข็ง', hellfire_lord: 'เจ้าไฟนรก', fate_meteor: 'อุกกาบาตชะตา', cave_titan: 'ยักษ์ถ้ำ', bone_king: 'จักรพรรดิกระดูก',
  moon_goddess: 'เทพีจันทรา', kraken: 'หมึกยักษ์ทะเลลึก', phoenix_small: 'ลูกนกเพลิง', shadow_self: 'เงาตัวตน',
};
/** creatures that hover off the floor (the hawk flies; spirits float a little) */
const HOVER: Record<string, number> = { cr_storm_hawk: 7, cr_ghost_pirate: 2, cr_ghost_captain: 2, cr_spirit_legionary: 1 };

export const isCreature = (sprite: string) => sprite.startsWith('cr_');
export const creatureTier = (sprite: string) => CREATURE_SHEETS[sprite]?.tier;
export const legendSheet = (l: LegendId) => `cl_${l}`;
/** how the shade (shadow self) looks: 'painted' = the owner's shadow knight (cl_shadow_self) steps out of the caster and
 *  lunges; 'copy' = a dark copy of the caster's own sprite, wrapped in the painted shadow's smoke. Painted was chosen
 *  from fight screenshots: the copy lies exactly over the caster and vanishes under the ultimate's effect, the shadow
 *  knight keeps its own outline, smoke and lunge pose. */
const SHADE_LOOK = 'painted' as 'painted' | 'copy';
/** the legend an ultimate calls, if any */
export function legendOf(sk: SkillDef | undefined): LegendId | undefined {
  const e = sk?.effects.find(x => x.kind === 'legend');
  return e && e.kind === 'legend' ? e.legend : undefined;
}

/** sheets a fight may need for its summoners' creatures and legends (loaded with the fight, not at boot) */
export function creatureSheets(units: readonly Unit[]): string[] {
  const out = new Set<string>();
  for (const u of units) {
    if (isCreature(u.sprite)) out.add(u.sprite);
    for (const id of [...(u.skills ?? []), u.ultimate ?? '']) {
      if (!id) continue;
      const sk = skillOf(u, id);
      for (const e of sk?.effects ?? []) {
        if (e.kind === 'summon' && MINIONS[e.minion] && isCreature(MINIONS[e.minion].sprite)) out.add(MINIONS[e.minion].sprite);
        if (e.kind === 'legend') { const k = legendSheet(e.legend); if (k) out.add(k); if (e.legend === 'bone_king') out.add(MINIONS.C_SKELETON.sprite); }
      }
    }
  }
  return [...out];
}

// ------------------------------------------------------------------ creature bodies
export interface CrBody {
  sheet: string;
  col: number;
  tier: string;
  /** 1 px rim copies (left, right, up, down) */
  rim: Phaser.GameObjects.Sprite[];
  /** 0..1 risen out of the circle; 1..0 sinking back */
  form: number;
  /** body opacity factor (fades on dismissal) */
  fade: number;
  squash: number;
  lunge: number;
  phase: number;
  hover: number;
}

const BODY_ALPHA = 0.88;
const RIM_ALPHA = 0.5;
const OFF: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** a creature's look on its sprite: rim copies in the layer, risen at once (call crForm for the entrance) */
export function crAttach(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, sheet: string): CrBody {
  const col = CREATURE_COL[sheet] ?? 0xbfe8ff;
  const rim = OFF.map(() => {
    const r = scene.add.sprite(0, 0, sheet, 0).setTint(col).setTintMode(Phaser.TintModes.FILL).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    layer.add(r);
    return r;
  });
  return { sheet, col, tier: creatureTier(sheet) ?? 'A', rim, form: 1, fade: 1, squash: 0, lunge: 0, phase: Math.random() * 6.28, hover: HOVER[sheet] ?? 0 };
}

/** rise out of the bind circle */
export function crForm(scene: Phaser.Scene, b: CrBody, ms = 420) {
  b.form = 0;
  scene.tweens.add({ targets: b, form: 1, duration: ms, ease: 'Quad.easeOut' });
}

/** a blow: a short lunge toward the foe and a squash, back to rest */
export function crStrike(scene: Phaser.Scene, b: CrBody) {
  scene.tweens.killTweensOf(b);
  b.form = Math.max(b.form, 1);
  b.squash = 1; b.lunge = b.tier === 'B' ? 5 : 4;
  scene.tweens.add({ targets: b, squash: 0, lunge: 0, duration: 220, ease: 'Quad.easeOut' });
}

/** time is up (or it fell): sink back into the floor and fade */
export function crDismiss(scene: Phaser.Scene, b: CrBody, ms = 450) {
  scene.tweens.killTweensOf(b);
  scene.tweens.add({ targets: b, form: 0, fade: 0, duration: ms, ease: 'Quad.easeIn' });
}

export function crDestroy(b: CrBody) {
  for (const r of b.rim) r.destroy();
  b.rim.length = 0;
}

/**
 * Per frame, after the scene has placed the sprite (position at the feet, origin, flip, base scale, frame):
 * bob / hover / hop, lunge, squash, the rising crop, opacity and the rim copies. `px` = one source pixel in the
 * layer's units (the sprite's scale); `face` = the side the creature looks to.
 */
export function crApply(b: CrBody, spr: Phaser.GameObjects.Sprite, tSec: number, moving: boolean, base: number, face: number) {
  const big = b.tier === 'B';
  let dy = b.hover ? -b.hover - Math.sin(tSec * 4 + b.phase) * 1.5
    : moving ? -Math.abs(Math.sin(tSec * (big ? 6 : 9) + b.phase)) * (big ? 1 : 2)
    : -Math.max(0, Math.sin(tSec * 2.2 + b.phase)) * 0.8;
  dy *= base;
  const breath = big && !moving ? Math.sin(tSec * 2 + b.phase) * 0.015 : 0;
  const sx = base * (1 + b.squash * 0.08 - breath * 0.5), sy = base * (1 - b.squash * 0.08 + breath);
  spr.setPosition(Math.round(spr.x + face * b.lunge * base), Math.round(spr.y + dy)).setScale(sx, sy);
  const fw = spr.frame.realWidth, fh = spr.frame.realHeight;
  const y0 = Math.round(fh * (1 - Phaser.Math.Clamp(b.form, 0, 1)));
  if (y0 > 0) spr.setCrop(0, y0, fw, fh - y0); else if (spr.isCropped) spr.setCrop();
  const vis = spr.visible && b.form > 0.01;
  spr.setAlpha(BODY_ALPHA * b.fade);
  b.rim.forEach((r, i) => {
    r.setVisible(vis);
    if (!vis) return;
    if (r.texture.key !== spr.texture.key) r.setTexture(spr.texture.key);
    r.setFrame(spr.frame.name).setFlipX(spr.flipX).setOrigin(spr.originX, spr.originY).setScale(sx, sy)
      .setPosition(spr.x + OFF[i][0] * Math.max(1, base), spr.y + OFF[i][1] * Math.max(1, base))
      .setAlpha(RIM_ALPHA * b.fade * Math.min(1, b.form * 1.5)).setDepth(spr.depth - 0.02);
    if (y0 > 0) r.setCrop(0, y0, fw, fh - y0); else if (r.isCropped) r.setCrop();
  });
}

// ------------------------------------------------------------------ legends
/** a formed legend whose move has not come by then sinks away (ultimate wind-ups are well under this) */
const LEGEND_WAIT_MS = 2600;
export interface LPos { x: number; y: number }
interface Show { legend: LegendId; spr?: Phaser.GameObjects.Sprite; body?: CrBody; ground: LPos; t0: number; done?: boolean }

/**
 * The legends of one scene. `k`: size factor (lane 1, iso smaller), `hit(x, y, col, big)`: the scene's crisp burst
 * at a target, `depth`: the depth a legend is drawn at (over the units of the field).
 */
export class LegendShow {
  private shows = new Map<string, Show>();
  private extra: Phaser.GameObjects.Sprite[] = [];

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer, private k: number,
    private hit: (x: number, y: number, col: number, big: boolean) => void, private depth = 2000) {}

  /** the ultimate starts its wind-up: the legend forms over its spot (rising out of a circle there) */
  cast(caster: string, legend: LegendId, at: LPos, face: number, windupMs: number) {
    this.drop(caster);
    const key = legendSheet(legend);
    const sh: Show = { legend, ground: at, t0: this.scene.time.now };
    this.shows.set(caster, sh);
    // the shade does not form ahead: it steps out of the caster when the move lands (shade below)
    if (legend === 'shadow_self' || !this.scene.textures.exists(key)) return;
    const meta = CREATURE_SHEETS[key];
    const spr = this.scene.add.sprite(at.x, at.y, key, 0).setOrigin(meta.pivot[0] / meta.cell, meta.pivot[1] / meta.cell)
      .setFlipX(face < 0).setScale(this.k).setDepth(this.depth);
    this.layer.add(spr);
    const body = crAttach(this.scene, this.layer, key);
    body.col = LEGEND_COL[legend];
    for (const r of body.rim) r.setTint(body.col).setTintMode(Phaser.TintModes.FILL);
    body.tier = 'L';
    sh.spr = spr; sh.body = body;
    crForm(this.scene, body, Math.max(250, windupMs * 0.7));
  }

  /** the move lands: `from` = the caster, `targets` = where it strikes (or helps) */
  move(caster: string, legend: LegendId, from: LPos, face: number, targets: LPos[], casterSpr?: Phaser.GameObjects.Sprite) {
    if (legend === 'shadow_self') { this.shade(casterSpr, from, face, targets); return; }
    let sh = this.shows.get(caster);
    if (!sh || sh.legend !== legend || !sh.spr) { this.cast(caster, legend, this.stage(legend, from, face, targets), face, 1); sh = this.shows.get(caster); }
    if (!sh?.spr || !sh.body) { for (const t of targets) this.hit(t.x, t.y, LEGEND_COL[legend], true); return; }
    const spr = sh.spr, body = sh.body, k = this.k, col = LEGEND_COL[legend], tw = this.scene.tweens;
    sh.done = true;
    body.form = 1;
    const cx = targets.length ? targets.reduce((a, t) => a + t.x, 0) / targets.length : from.x + face * 80 * k;
    const cy = targets.length ? targets.reduce((a, t) => a + t.y, 0) / targets.length : from.y;
    const strikeAll = (delay: number) => this.scene.time.delayedCall(delay, () => { for (const t of targets) this.hit(t.x, t.y, col, true); });
    const end = (delay: number) => this.scene.time.delayedCall(delay, () => { crDismiss(this.scene, body, 380); this.scene.time.delayedCall(420, () => this.dropShow(sh!)); });
    spr.setFrame(1);
    switch (legend) {
      case 'ice_dragon': {
        // flies low along the foes' line, breathing frost on each as it passes
        const y = cy - 46 * k, x0 = Math.min(...targets.map(t => t.x), cx) - 90 * k, x1 = Math.max(...targets.map(t => t.x), cx) + 90 * k;
        const [a, b] = face > 0 ? [x0, x1] : [x1, x0];
        sh.ground.x = a; sh.ground.y = y;
        tw.add({ targets: sh.ground, x: b, duration: 760, ease: 'Sine.easeInOut' });
        targets.forEach(t => this.scene.time.delayedCall(80 + 600 * Math.abs(t.x - a) / Math.max(1, Math.abs(b - a)), () => this.hit(t.x, t.y, col, true)));
        end(700);
        break;
      }
      case 'fate_meteor': {
        // falls on the middle of the foes' formation and bursts there
        spr.setFrame(0);
        sh.ground.x = cx - face * 120 * k; sh.ground.y = cy - 150 * k;
        tw.add({ targets: sh.ground, x: cx, y: cy, duration: 330, ease: 'Quad.easeIn', onComplete: () => { spr.setFrame(1); } });
        strikeAll(330);
        end(560);
        break;
      }
      case 'hellfire_lord': case 'kraken': case 'cave_titan': case 'bone_king': case 'moon_goddess': {
        // a heavy blow from where it stands (a lunge and squash), every target answering
        body.squash = 1; body.lunge = 10;
        tw.add({ targets: body, squash: 0, lunge: 0, duration: 320, ease: 'Quad.easeOut' });
        strikeAll(legend === 'moon_goddess' || legend === 'bone_king' ? 80 : 140);
        end(legend === 'cave_titan' ? 620 : 520);
        break;
      }
      case 'phoenix_small': {
        // swoops onto the one it raises (or heals)
        const t = targets[0] ?? from;
        tw.add({ targets: sh.ground, x: t.x, y: t.y - 30 * k, duration: 360, ease: 'Sine.easeInOut' });
        strikeAll(360);
        end(620);
        break;
      }
    }
  }

  /** where a legend appears for an ultimate (the caster's side, over the targets, or high above the field) */
  stage(legend: LegendId, from: LPos, face: number, targets: LPos[]): LPos {
    const k = this.k;
    const cx = targets.length ? targets.reduce((a, t) => a + t.x, 0) / targets.length : from.x + face * 90 * k;
    const cy = targets.length ? targets.reduce((a, t) => a + t.y, 0) / targets.length : from.y;
    switch (legend) {
      case 'ice_dragon': return { x: from.x - face * 40 * k, y: from.y - 40 * k };
      case 'fate_meteor': return { x: cx - face * 120 * k, y: cy - 150 * k };
      case 'hellfire_lord': return { x: from.x - face * 26 * k, y: from.y + 2 };
      case 'cave_titan': return { x: (from.x + cx) / 2, y: (from.y + cy) / 2 + 4 };
      case 'kraken': return { x: cx, y: cy + 6 };
      case 'moon_goddess': return { x: from.x - face * 20 * k, y: from.y - 30 * k };
      case 'phoenix_small': return { x: from.x - face * 10 * k, y: from.y - 46 * k };
      default: return { x: from.x - face * 30 * k, y: from.y + 2 };
    }
  }

  /** the shade steps out of the caster, strikes the targets and dissolves (SHADE_LOOK) */
  private shade(src: Phaser.GameObjects.Sprite | undefined, from: LPos, face: number, targets: LPos[]) {
    const col = LEGEND_COL.shadow_self;
    if (!src) { for (const t of targets) this.hit(t.x, t.y, col, false); return; }
    const t = targets[0] ?? { x: from.x + face * 40, y: from.y };
    const sc = this.scene, key = 'cl_shadow_self', meta = CREATURE_SHEETS[key];
    const art = !!meta && sc.textures.exists(key);
    // the painted shadow at the caster's own size (its sheet is drawn ~1.25x a knight's body)
    const ps = Math.abs(src.scaleY) * (src.frame.realHeight * 0.66) / Math.max(1, meta?.h ?? 78) * 1.15;
    const objs: Phaser.GameObjects.Sprite[] = [];
    let body: Phaser.GameObjects.Sprite, smoke: Phaser.GameObjects.Sprite | undefined;
    if (SHADE_LOOK === 'painted' && art) {
      const org = (o: Phaser.GameObjects.Sprite) => o.setOrigin(meta.pivot[0] / meta.cell, meta.pivot[1] / meta.cell).setFlipX(face < 0);
      body = org(sc.add.sprite(src.x - face * 12 * this.k, src.y, key, 0)).setScale(ps).setAlpha(0).setDepth(src.depth + 0.3);
      const rim = org(sc.add.sprite(body.x, body.y, key, 0)).setScale(ps * 1.05).setTint(col).setTintMode(Phaser.TintModes.FILL)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(src.depth + 0.29);
      objs.push(rim, body);
    } else {
      body = sc.add.sprite(src.x, src.y, src.texture.key, src.frame.name).setOrigin(src.originX, src.originY).setFlipX(src.flipX)
        .setScale(src.scaleX, src.scaleY).setTint(0x1a1030).setTintMode(Phaser.TintModes.FILL).setAlpha(0).setDepth(src.depth + 0.3);
      const rim = sc.add.sprite(src.x, src.y, src.texture.key, src.frame.name).setOrigin(src.originX, src.originY).setFlipX(src.flipX)
        .setScale(src.scaleX * 1.06, src.scaleY * 1.03).setTint(col).setTintMode(Phaser.TintModes.FILL).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(src.depth + 0.29);
      objs.push(rim, body);
      if (art) {
        // the painted shadow's smoke round the copy: its standing frame, a little larger, dark and see-through
        smoke = sc.add.sprite(src.x, src.y, key, 0).setOrigin(meta.pivot[0] / meta.cell, meta.pivot[1] / meta.cell).setFlipX(face < 0)
          .setScale(ps * 1.2).setAlpha(0).setDepth(src.depth + 0.28);
        objs.unshift(smoke);
      }
    }
    this.layer.add(objs);
    this.extra.push(...objs);
    const tx = t.x - face * 14 * this.k, ty = t.y;
    const peak = (o: Phaser.GameObjects.Sprite) => (o === body ? 0.85 : o === smoke ? 0.55 : 0.5);
    for (const o of objs) sc.tweens.add({ targets: o, alpha: peak(o), duration: 120 });
    sc.tweens.add({ targets: objs, x: tx, y: ty, delay: 140, duration: 180, ease: 'Quad.easeIn',
      onStart: () => { if (SHADE_LOOK === 'painted' && art) for (const o of objs) o.setFrame(1); },
      onComplete: () => {
        for (const p of targets) this.hit(p.x, p.y, col, false);
        sc.tweens.add({ targets: objs, alpha: 0, delay: 220, duration: 320, onComplete: () => { for (const o of objs) o.destroy(); } });
      } });
  }

  /** per frame: the legends follow their spot (crisp body, rim, rising crop) */
  update(tSec: number) {
    const now = this.scene.time.now;
    for (const [id, sh] of [...this.shows]) {
      // a wind-up whose move never came (the ultimate was cut short, the caster fell, the scene skipped the move)
      if (!sh.done && now - sh.t0 > LEGEND_WAIT_MS) { this.drop(id); continue; }
      if (!sh.spr || !sh.body) continue;
      sh.spr.setPosition(sh.ground.x, sh.ground.y).setScale(this.k).setDepth(this.depth);
      crApply(sh.body, sh.spr, tSec, false, this.k, sh.spr.flipX ? -1 : 1);
      sh.spr.setAlpha(0.9 * sh.body.fade);
    }
  }

  private dropShow(sh: Show) {
    for (const [id, s] of this.shows) if (s === sh) this.shows.delete(id);
    sh.spr?.destroy();
    if (sh.body) crDestroy(sh.body);
  }

  /** a wind-up that never landed (interrupted, caster fell) */
  drop(caster: string) {
    const sh = this.shows.get(caster);
    if (!sh || sh.done) return;
    sh.done = true;
    if (sh.body) { crDismiss(this.scene, sh.body, 250); this.scene.time.delayedCall(280, () => this.dropShow(sh)); }
    else this.shows.delete(caster);
  }

  clear() {
    for (const sh of [...this.shows.values()]) this.dropShow(sh);
    this.shows.clear();
    for (const s of this.extra) s.destroy();
    this.extra = [];
  }
}
