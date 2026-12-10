import Phaser from 'phaser';
import type { SkillDef } from '../core/data';
import { KIT_PAL, type KitFamily, type KitPos } from './FxKit';
import { AURA_TEAM, emblemTex, skillEmblems, type SkillEmblem } from './branchMap';

/**
 * Skill-branch emblems in battle (presentation only, never touches the simulation or its rng).
 *
 * When a knight casts a skill with a chosen branch, the branch's painted emblem (branchMap.ts) plays as its
 * own layer above the family kit FX: travel emblems fly or flash along the attack, impact emblems burst on
 * the struck target, aura emblems land on the caster or the allies the branch helps, control marks stamp
 * on the afflicted enemies. The Lv3 and Lv5 picks of one skill play one after the other and side by side,
 * so both read. Emblems are drawn with normal alpha blend (the files are un-multiplied light, see
 * art/vfx_branch.py) plus a faint additive copy, untinted so the owner's pictures stay recognisable; the
 * family colour shows only as a thin ring behind them. The camera is never moved and no text is added, so
 * the label / float placement is untouched; at most CAP emblems are alive at once.
 *
 * Durations are simulation ms (the scene keeps the tween clock at game speed).
 */
const ADD = Phaser.BlendModes.ADD;
const DEPTH = 4400; // above the kit FX (4300), under the overhead bars (5000)
const CAP = 6;
/** most allies an aura emblem lands on per cast, besides the caster */
const FAN = 3;
/** most enemies an impact / mark emblem lands on per cast */
const FAN_HIT = 2;
/** impact / mark emblems start once the kit's own hit flash has peaked, so the two never fight for the spot */
const AFTER_FLASH = 90;
/** the Lv3 and Lv5 picks of one skill on one spot: the second starts as the first starts to fade (the first
 *  holds for HOLD_PAIR of its usual time), shifted sideways, so the two pictures never sit on each other at full strength */
const SEQ = 440, SIDE = 16, HOLD_PAIR = 0.5;

export interface BranchHost {
  pos(id: string): KitPos | undefined;
  /** living, non-minion allies of a unit (itself included) */
  team(id: string): string[];
}

type Box = Phaser.GameObjects.Container;

export class BranchFx {
  private live = 0;
  /** hold multiplier for the emblem being built (HOLD_PAIR for the first of two picks on one spot) */
  private hk = 1;
  private cache = new Map<string, SkillEmblem[]>();
  /** last time (sim ms, scene clock) an impact / mark played per caster:skill:target (multi-hit skills play once) */
  private seen = new Map<string, number>();

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer, private host: BranchHost) {}

  private get tw() { return this.scene.tweens; }

  /** the emblems of a knight's skill (cached per class + skill + picks) */
  of(classId: string, sk: SkillDef): SkillEmblem[] {
    if (!sk.variant) return [];
    const k = `${classId}:${sk.id}:${sk.variant.b3 ?? ''}${sk.variant.b5 ?? ''}`;
    let e = this.cache.get(k);
    if (!e) { e = skillEmblems(classId, sk).filter(x => this.scene.textures.exists(emblemTex(x.key))); this.cache.set(k, e); }
    return e;
  }

  /** one emblem: halo + the picture + a faint additive glow copy, normalised so its longest side is `size` world px */
  private make(em: SkillEmblem, fam: KitFamily, size: number, mirror: boolean, force = false): Box | undefined {
    if (!force && this.live >= CAP) return undefined;
    const sc = this.scene, key = emblemTex(em.key);
    if (!sc.textures.exists(key)) return undefined;
    const src = sc.textures.get(key).getSourceImage() as { width: number; height: number };
    const k = size / Math.max(src.width, src.height);
    const w = src.width * k, h = src.height * k;
    // the family colour as a thin crisp ring behind the picture (a soft halo here used to fog the emblem);
    // OVERLAY = 5 when Phaser is stubbed (tests/presentation.test.ts)
    const d = Math.max(w, h) * 1.02;
    const halo = sc.add.image(0, 0, 'x_ring').setBlendMode(ADD).setTint(KIT_PAL[fam].a).setTintMode(Phaser.TintModes?.OVERLAY ?? 5).setAlpha(0.55).setDisplaySize(d, d);
    // a soft dark silhouette of the picture just behind it: keeps grey steel / smoke / chains readable over a
    // busy fight or the kit's own light
    const shade = sc.add.image(0, 0, key).setTint(0x000000).setAlpha(0.5).setDisplaySize(w * 1.08, h * 1.08);
    const pic = sc.add.image(0, 0, key).setDisplaySize(w, h);
    const glow = sc.add.image(0, 0, key).setBlendMode(ADD).setAlpha(0.3).setDisplaySize(w, h);
    if (mirror) { shade.setFlipX(true); pic.setFlipX(true); glow.setFlipX(true); }
    const box = sc.add.container(0, 0, [halo, shade, pic, glow]).setDepth(DEPTH + em.node);
    this.layer.add(box);
    this.live++;
    box.once('destroy', () => { this.live--; });
    return box;
  }

  private kill(box: Box) { if (box.active) box.destroy(); }
  /** fade out (optionally growing / drifting) after `hold` ms */
  private out(box: Box, hold: number, dur = 240, grow = 1.15, dx = 0, dy = 0) {
    this.tw.add({ targets: box, alpha: 0, scaleX: box.scaleX * grow, scaleY: box.scaleY * grow, x: box.x + dx, y: box.y + dy, delay: hold * this.hk, duration: dur, ease: 'Quad.easeIn', onComplete: () => this.kill(box) });
  }
  private later(ms: number, fn: () => void) {
    if (ms <= 0) fn();
    else this.scene.tweens.addCounter({ from: 0, to: 1, duration: ms, onComplete: fn });
  }

  // ------------------------------------------------------------------ entry points (battle events)
  /**
   * A branched skill resolves (`strike`): travel emblems of melee attacks and ultimates fly to the targets
   * (ranged ones ride the projectile, proj()); aura emblems land on the caster / helped allies; a skill that
   * deals no damage stamps its impact / mark emblems on its enemy targets here.
   */
  strike(classId: string, fam: KitFamily, sk: SkillDef, caster: string, targets: string[], melee: boolean, force = false) {
    const ems = this.of(classId, sk);
    if (!ems.length) return;
    const me = this.host.pos(caster);
    if (!me) return;
    const hostile = sk.target.startsWith('enemy');
    const tg = hostile ? targets.map(id => this.host.pos(id)).filter((p): p is KitPos => !!p) : [];
    const travel = ems.filter(e => e.spec.role === 'travel' && e.spec.motion === 'fly');
    // melee / ultimate: one emblem sweeping through the targets' centre (one per target turns a cleave into mush)
    const c = tg.length ? { x: tg.reduce((a, t) => a + t.x, 0) / tg.length, y: tg.reduce((a, t) => a + t.y, 0) / tg.length, face: tg[0].face, boss: tg.some(t => t.boss) } : undefined;
    if (melee || sk.ultimate || !hostile) travel.forEach((e, i) => this.fly(e, fam, me, c ? [c] : [], i, travel.length, undefined, force));
    const auras = ems.filter(e => e.spec.role === 'aura');
    auras.forEach((e, i) => {
      const ids = AURA_TEAM.has(e.branch) ? this.host.team(caster) : !hostile && sk.target !== 'self' && !['mirror', 'riposte', 'regen', 'undying', 'stance'].includes(e.branch) ? targets : [caster];
      // the caster first, then the allies (a team aura reads on the whole line without covering it)
      const ps = [caster, ...ids.filter(id => id !== caster)].filter(id => ids.includes(id)).slice(0, FAN + 1)
        .map(id => this.host.pos(id)).filter((p): p is KitPos => !!p);
      ps.forEach((p, j) => this.later(AFTER_FLASH + i * SEQ + j * 60, () => this.aura(e, fam, p, i, auras.length, force && j === 0)));
    });
    if (!sk.effects.some(x => x.kind === 'damage')) {
      const hits = ems.filter(e => e.spec.role === 'impact' || e.spec.role === 'mark' || e.spec.motion !== 'fly' && e.spec.role === 'travel');
      if (hits.length) for (const id of targets.slice(0, FAN_HIT)) this.hit(classId, fam, sk, caster, id, force, hits);
    }
  }

  /** a ranged branched skill's projectile leaves: its travel emblems ride along to the target */
  proj(classId: string, fam: KitFamily, sk: SkillDef, caster: string, target: string, from: [number, number], durMs: number, n: number, force = false) {
    if (n >= 1) return; // the first projectile of a volley carries it (copies on every arrow pile up)
    const travel = this.of(classId, sk).filter(e => e.spec.role === 'travel' && e.spec.motion === 'fly');
    const me = this.host.pos(caster), t = this.host.pos(target);
    if (!me || !t) return;
    travel.forEach((e, i) => this.fly(e, fam, me, [t], i, travel.length, { from, dur: durMs }, force));
  }

  /** a branched skill lands on `target`: impact bursts, control marks, the execute drop and the echo double */
  hit(classId: string, fam: KitFamily, sk: SkillDef, caster: string, target: string, force = false, only?: SkillEmblem[]) {
    const ems = (only ?? this.of(classId, sk)).filter(e => e.spec.role === 'impact' || e.spec.role === 'mark' || (e.spec.role === 'travel' && e.spec.motion !== 'fly'));
    if (!ems.length) return;
    const now = this.scene.time.now, key = `${caster}:${sk.id}:${target}`;
    // multi-hit skills (echo) and repeated ticks play the emblem once per cast; a fan-out stops at FAN_HIT targets
    if ((this.seen.get(key) ?? -1e9) > now - 700) return;
    const cast = `${caster}:${sk.id}`;
    const fresh = [...this.seen.entries()].filter(([k, t]) => k.startsWith(cast + ':') && t > now - 400).length;
    if (fresh >= FAN_HIT) return;
    this.seen.set(key, now);
    if (this.seen.size > 200) for (const [k, t] of this.seen) if (t < now - 3000) this.seen.delete(k);
    const p = this.host.pos(target), src = this.host.pos(caster);
    if (!p) return;
    const dir: 1 | -1 = src ? (p.x >= src.x ? 1 : -1) : (p.face === 1 ? -1 : 1);
    ems.forEach((e, i) => this.later(AFTER_FLASH + i * SEQ, () => { const q = this.host.pos(target) ?? p; this.land(e, fam, q, dir, i, ems.length, force); }));
  }

  clear() { this.seen.clear(); this.cache.clear(); }

  // ------------------------------------------------------------------ choreography
  /** sideways offset of pick i of n sharing one spot */
  private side(i: number, n: number) { return n > 1 ? (i - (n - 1) / 2) * 2 * SIDE : 0; }

  private fly(e: SkillEmblem, fam: KitFamily, me: KitPos, tg: KitPos[], i: number, n: number, ride?: { from: [number, number]; dur: number }, force = false) {
    const lift = n > 1 ? (i - (n - 1) / 2) * 2 * SIDE : 0;
    const go = () => {
      // no enemy to fly at (a counter stance on a self skill): a thrust out in front of the caster
      const dests = tg.length ? tg : [undefined];
      for (const t of dests) {
        // a melee sweep starts behind the caster so it visibly travels through the blow
        const from: [number, number] = ride ? [...ride.from] : [me.x - me.face * 22, me.y - 26];
        const to: [number, number] = t ? [t.x - (t.x >= from[0] ? 1 : -1) * (t.boss ? 14 : 6), t.y - (t.boss ? 34 : 22)] : [me.x + me.face * 40, me.y - 26];
        from[1] += lift; to[1] += lift;
        const dx = to[0] - from[0], dy = to[1] - from[1];
        const flip = dx < 0;
        const size = e.spec.size * (t?.boss ? 1.2 : 1);
        const box = this.make(e, fam, size, flip, force && t === dests[0]);
        if (!box) return;
        const ang = Math.atan2(dy, Math.abs(dx)) * (flip ? -1 : 1) * 0.6;
        box.setPosition(from[0], from[1]).setRotation(ang).setScale(0.55, 0.7).setAlpha(0);
        const dur = ride ? Math.max(80, ride.dur) : 230;
        this.tw.add({ targets: box, alpha: 1, scaleX: 1, scaleY: 1, duration: Math.min(90, dur * 0.4) });
        this.tw.add({ targets: box, x: to[0], y: to[1], duration: dur, ease: ride ? 'Linear' : 'Cubic.easeIn',
          onComplete: () => {
            // arrives: a punch forward, a short hold at the target, then it fades on through
            if (!box.active) return;
            this.tw.add({ targets: box, scaleX: 1.18, scaleY: 1.18, duration: 70, yoyo: true });
            this.hk = n > 1 && i < n - 1 ? HOLD_PAIR : 1;
            this.out(box, 420, 260, 1.25, (flip ? -1 : 1) * 18, 0);
            this.hk = 1;
          } });
      }
    };
    this.later(i * SEQ * 0.7, go);
  }

  private aura(e: SkillEmblem, fam: KitFamily, p: KitPos, i: number, n: number, force: boolean) {
    const s = e.spec, b = p.boss ? 1.4 : 1;
    const box = this.make(e, fam, s.size * b, !!s.dir && p.face < 0, force);
    if (!box) return;
    const x = p.x + this.side(i, n), body = p.y - (s.at ?? 24) * b;
    this.hk = n > 1 && i < n - 1 ? HOLD_PAIR : 1;
    switch (s.motion) {
      case 'front': // a shield face snapping up in front of the unit, toward its foes
        box.setPosition(x + p.face * 12 * b, body).setScale(1.5).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 140, ease: 'Back.easeOut' });
        this.out(box, 620, 260, 1.1);
        break;
      case 'dome': // a shelter rising over the unit from the floor
        box.setPosition(x, p.y - 12 * b).setScale(1, 0).setAlpha(0);
        this.tw.add({ targets: box, scaleY: 1, alpha: 0.95, y: p.y - 20 * b, duration: 220, ease: 'Back.easeOut' });
        this.out(box, 640, 300, 1.08);
        break;
      case 'rise': // grows up out of the feet and drifts upward
        box.setPosition(x, p.y - 8 * b).setScale(0.6).setAlpha(0);
        this.tw.add({ targets: box, y: body, scale: 1, alpha: 1, duration: 260, ease: 'Cubic.easeOut' });
        this.out(box, 560, 300, 1.05, 0, -12);
        break;
      case 'pulse': // a heartbeat over the unit
        box.setPosition(x, body).setScale(0.4).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 160, ease: 'Back.easeOut' });
        this.tw.add({ targets: box, scale: 1.14, duration: 110, delay: 260, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
        this.out(box, 760, 260, 1.15);
        break;
      case 'fall': // pours down onto the unit
        box.setPosition(x, body - 26 * b).setAlpha(0);
        this.tw.add({ targets: box, y: body, alpha: 1, duration: 240, ease: 'Cubic.easeOut' });
        this.out(box, 560, 280, 1.05, 0, 8);
        break;
      case 'bloom': // opens at the feet
        box.setPosition(x, p.y - 18 * b).setScale(0.25).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 280, ease: 'Back.easeOut' });
        this.out(box, 560, 300, 1.1, 0, -6);
        break;
      default: // slide: sweeps in from behind the unit and settles in front of it
        box.setPosition(x - p.face * 18, body).setAlpha(0);
        this.tw.add({ targets: box, x: x + p.face * 4, alpha: 1, duration: 220, ease: 'Cubic.easeOut' });
        this.out(box, 620, 260, 1.08);
    }
    this.hk = 1;
  }

  private land(e: SkillEmblem, fam: KitFamily, p: KitPos, dir: 1 | -1, i: number, n: number, force: boolean) {
    const s = e.spec, b = p.boss ? 1.45 : 1;
    const box = this.make(e, fam, s.size * b, !!s.dir && dir < 0, force);
    if (!box) return;
    const x = p.x - dir * (p.boss ? 8 : 3) + this.side(i, n), body = p.y - (s.at ?? 24) * b;
    this.hk = n > 1 && i < n - 1 ? HOLD_PAIR : 1;
    switch (s.motion) {
      case 'drop': // execute: the blade falls on the target from above
        box.setPosition(x, body - 46 * b).setScale(0.8, 1.3).setAlpha(0);
        this.tw.add({ targets: box, y: body - 4 * b, scaleX: 1, scaleY: 1, alpha: 1, duration: 170, ease: 'Quad.easeIn',
          onComplete: () => { if (box.active) this.tw.add({ targets: box, scaleX: 1.15, scaleY: 0.9, duration: 70, yoyo: true }); } });
        this.out(box, 520, 260, 1.12);
        break;
      case 'double': { // echo: the cross flashes, then a second ghost cuts through after it
        box.setPosition(x, body).setScale(1.4).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 100, ease: 'Cubic.easeOut' });
        this.out(box, 420, 240, 1.2);
        this.later(150, () => {
          const g = this.make(e, fam, s.size * b, dir < 0, force);
          if (!g) return;
          g.setPosition(x + dir * 8, body - 5).setScale(1.5).setAlpha(0).setRotation(0.25 * dir);
          this.tw.add({ targets: g, scale: 1.05, alpha: 0.85, duration: 100, ease: 'Cubic.easeOut' });
          this.out(g, 320, 240, 1.2, dir * 8);
        });
        break;
      }
      case 'ring': // a shockwave expanding on the floor around the target
        box.setPosition(x, p.y - (s.at ?? 0) * b).setScale(0.3).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 260, ease: 'Cubic.easeOut' });
        this.out(box, 420, 300, 1.25);
        break;
      case 'spin': // stagger stars over the head / a curse sigil turning on the body
        box.setPosition(x, body).setScale(0.4).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 170, ease: 'Back.easeOut' });
        this.tw.add({ targets: box, rotation: dir * (s.role === 'mark' ? 0.6 : 0.9), duration: 1100, ease: 'Sine.easeInOut' });
        this.out(box, s.role === 'mark' ? 820 : 600, 280, 1.08);
        break;
      case 'lock': // exploit: the reticle closes in on the target and locks
        box.setPosition(x, body).setScale(2.2).setAlpha(0).setRotation(-0.5);
        this.tw.add({ targets: box, scale: 1, alpha: 1, rotation: 0, duration: 200, ease: 'Cubic.easeOut' });
        this.tw.add({ targets: box, scale: 0.9, duration: 90, delay: 220, yoyo: true });
        this.out(box, 620, 240, 0.7);
        break;
      case 'squeeze': // bind: the chains close in around the body
        box.setPosition(x, body).setScale(1.6, 1.2).setAlpha(0);
        this.tw.add({ targets: box, scaleX: 1, scaleY: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
        this.tw.add({ targets: box, scaleX: 0.9, duration: 260, delay: 260, yoyo: true, ease: 'Sine.easeInOut' });
        this.out(box, 860, 260, 1.1);
        break;
      case 'stamp': // silence / doom: a seal slammed onto the target
        box.setPosition(x, body).setScale(1.9).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, duration: 130, ease: 'Quad.easeIn',
          onComplete: () => { if (box.active) this.tw.add({ targets: box, scale: 1.08, duration: 60, yoyo: true }); } });
        this.out(box, 880, 260, 1.1);
        break;
      case 'vortex': // gather: a whirl that turns and pulls inward
        box.setPosition(x, body).setScale(1.3).setAlpha(0);
        this.tw.add({ targets: box, alpha: 1, duration: 140 });
        this.tw.add({ targets: box, rotation: -dir * Math.PI * 1.4, scale: 0.8, duration: 1100, ease: 'Sine.easeIn' });
        this.out(box, 860, 220, 0.6);
        break;
      case 'drift': // blind: the cloud settles over the eyes and hangs there
        box.setPosition(x - dir * 10, body - 4).setScale(0.7).setAlpha(0);
        this.tw.add({ targets: box, x, y: body, scale: 1, alpha: 1, duration: 260, ease: 'Cubic.easeOut' });
        this.tw.add({ targets: box, x: x + dir * 4, duration: 600, delay: 260, yoyo: true, ease: 'Sine.easeInOut' });
        this.out(box, 860, 300, 1.15);
        break;
      case 'flee': // fear: a phantom tears out of the target, away from the attacker
        box.setPosition(x - dir * 4, body).setScale(0.6).setAlpha(0);
        this.tw.add({ targets: box, scale: 1, alpha: 1, x: x + dir * 10, duration: 220, ease: 'Cubic.easeOut' });
        this.out(box, 620, 360, 1.2, dir * 22, -8);
        break;
      default: // pop: impact burst at the contact point, along the blow
        box.setPosition(x - dir * 6, body).setScale(0.5).setAlpha(0);
        this.tw.add({ targets: box, x, scale: 1, alpha: 1, duration: 110, ease: 'Back.easeOut' });
        this.out(box, 480, 260, 1.18, dir * 6);
    }
    this.hk = 1;
  }
}
