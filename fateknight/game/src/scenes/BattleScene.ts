import Phaser from 'phaser';
import { advance, createBattle, type BattleEvent, type BattleState, type Unit } from '../core/battle';
import { SKILLS } from '../core/data';
import { encounterFor, FLOOR_NAMES_TH, newRun, partyFor, settle, className, type RunState } from '../game/run';
import { SPRITES } from './BootScene';

const ZOOM = 2; // world authored at 640x360, rendered at integer scale
const FONT = 'Kanit, sans-serif';
const SAVE_KEY = 'fateknight_rt_save';

interface View {
  unit: Unit;
  spr: Phaser.GameObjects.Sprite;
  anim: string;
  lockUntil: number; // sim time until which a one-shot anim (hit) keeps playing
  dustT: number;
  dead: boolean;
}

interface ProjView { id: number; spr: Phaser.GameObjects.Sprite; from: [number, number]; to: string; start: number; dur: number }

const STATUS_TH: Record<string, string> = { poison: 'พิษ', burn: 'ไฟลุก', slow: 'ช้าลง', mark: 'ถูกหมาย', stun: 'มึนงง', weaken: 'อ่อนแรง' };
const STATUS_COL: Record<string, number> = { poison: 0x7cd04a, burn: 0xff7a30, slow: 0x6a8cff, mark: 0xff4a8a, stun: 0xffe060, weaken: 0xa070d0 };

export class BattleScene extends Phaser.Scene {
  private run!: RunState;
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
  private header!: Phaser.GameObjects.Text;
  private partyPanel!: Phaser.GameObjects.Text;
  private speedBtns: Phaser.GameObjects.Text[] = [];
  private panelT = 0;

  constructor() {
    super('battle');
  }

  create() {
    this.world = this.add.layer();
    this.ui = this.add.layer();
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.setBounds(0, 0, 640, 360);
    cam.centerOn(320, 180);
    cam.ignore(this.ui);
    const uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    uiCam.ignore(this.world);

    this.world.add(this.add.image(0, 0, 'bg_woods').setOrigin(0).setDepth(-1000));
    this.shadows = this.add.graphics().setDepth(-10);
    this.dim = this.add.rectangle(320, 180, 640, 360, 0x05040a, 0).setDepth(-5);
    this.bars = this.add.graphics().setDepth(5000);
    this.world.add([this.shadows, this.dim, this.bars]);
    this.buildHud();
    this.input.keyboard?.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard?.on('keydown-ONE', () => this.setSpeed(1));
    this.input.keyboard?.on('keydown-TWO', () => this.setSpeed(2));
    this.input.keyboard?.on('keydown-THREE', () => this.setSpeed(3));

    const saved = this.loadSave();
    if (saved) {
      this.run = saved.run;
      this.st = saved.battle;
      this.spawnViews();
      this.fighting = true;
    } else {
      this.run = newRun();
      this.startFloor();
    }
  }

  // ------------------------------------------------------------------ flow
  private startFloor() {
    this.st = createBattle(partyFor(this.run), encounterFor(this.run.floor), this.run.floor, `${this.run.seed}-f${this.run.floor}-${this.run.battles}`);
    this.carry = { acc: 0 };
    this.spawnViews();
    this.banner(`ชั้น ${this.run.floor}`, FLOOR_NAMES_TH[this.run.floor] ?? '');
    this.fighting = false;
    this.time.delayedCall(1100, () => (this.fighting = true));
  }

  update(_t: number, deltaMs: number) {
    if (!this.st) return;
    const now = this.time.now;
    const factor = now < this.hitstopUntil ? 0.04 : now < this.slowUntil ? 0.3 : 1;
    const scale = this.speed * factor;
    this.anims.globalTimeScale = scale;
    this.tweens.timeScale = this.speed * (factor < 1 ? Math.max(0.3, factor) : 1);
    if (this.fighting && !this.paused && this.st.phase !== 'done') {
      const dt = Math.min(0.1, deltaMs / 1000) * scale;
      const ev = advance(this.st, dt, this.carry);
      for (const e of ev) this.handle(e);
      this.panelT -= deltaMs;
      if (this.panelT <= 0) { this.panelT = 400; this.refreshParty(); this.persist(); }
      if ((this.st.phase as string) === 'done') {
        this.fighting = false;
        this.refreshParty();
        this.time.delayedCall(1300, () => this.finish());
      }
    }
    this.sync();
  }

  private finish() {
    this.clearSave();
    const won = this.st.result === 'win';
    const fell = settle(this.run, this.st);
    const lastFloor = this.run.floor >= 5;
    const lines: string[] = [];
    if (fell.length) lines.push(`ผู้ล่วงลับ: ${fell.join(', ')}`);
    const survivors = this.run.members.filter(m => !m.fallen).length;
    const mvp = this.st.units.filter(u => u.side === 'p').sort((a, b) => b.tally.dmg - a.tally.dmg)[0];
    if (mvp) lines.push(`MVP: ${mvp.name} — ดาเมจ ${mvp.tally.dmg} • เวลา ${this.st.time.toFixed(0)} วินาที`);
    let title: string;
    const buttons: [string, () => void][] = [];
    if (won && !lastFloor) {
      title = 'ชนะ';
      lines.push(`อัศวินรอด ${survivors}/5 • ฟื้นฟู HP 20% ระหว่างชั้น`);
      buttons.push([`ขึ้นชั้น ${this.run.floor + 1}`, () => { this.run.floor++; this.reset(); this.startFloor(); }]);
      buttons.push(['ถอนตัวกลับฐาน (เริ่มใหม่)', () => this.newRunInPlace()]);
    } else if (won) {
      title = 'พิชิต Thorn Knight!';
      lines.push(`ผ่านป่ากระซิบ 5 ชั้น • อัศวินรอด ${survivors}/5`);
      buttons.push(['เริ่ม run ใหม่', () => this.newRunInPlace()]);
    } else {
      title = 'ทีมถูกกวาดล้าง';
      lines.push('ของที่ยังไม่ bank สูญหาย • ทีมใหม่จะถูกอัญเชิญ');
      buttons.push(['เริ่ม run ใหม่', () => this.newRunInPlace()]);
    }
    if (this.run.fallen.length) {
      lines.push('', 'สุสานอัศวิน:');
      for (const f of this.run.fallen.slice(-6)) lines.push(`✝ ${f.name} — ${className(f.classId)} Lv.${f.level} • ชั้น ${f.floor}`);
    }
    this.panel(title, lines, buttons, won);
  }

  private newRunInPlace() {
    this.clearSave();
    this.reset();
    this.run = newRun();
    this.startFloor();
  }

  private reset() {
    for (const v of this.views.values()) v.spr.destroy();
    this.views.clear();
    for (const p of this.projs) p.spr.destroy();
    this.projs = [];
    this.bars.clear();
    this.shadows.clear();
  }

  // ------------------------------------------------------------------ views
  private spawnViews() {
    for (const u of this.st.units) {
      if (!u.alive) continue;
      const spr = this.add.sprite(u.x, u.y, u.sprite, 0);
      this.world.add(spr);
      const v: View = { unit: u, spr, anim: '', lockUntil: 0, dustT: 0, dead: false };
      this.views.set(u.id, v);
      this.play(v, 'walk');
    }
    this.refreshParty();
  }

  private play(v: View, anim: string, force = false) {
    if (!force && v.anim === anim) return;
    v.anim = anim;
    v.spr.play(`${v.unit.sprite}:${anim}`);
  }

  /** Per-frame: sprites follow simulation positions; pick idle / run / action anims. */
  private sync() {
    this.bars.clear();
    this.shadows.clear();
    for (const v of this.views.values()) {
      const u = v.unit = this.st.units.find(x => x.id === v.unit.id)!;
      const meta = SPRITES[u.sprite];
      const ox = meta.pivot[0] / meta.cell;
      // art faces right; flip when facing left
      const flip = u.face < 0;
      v.spr.setFlipX(flip).setOrigin(flip ? 1 - ox : ox, meta.pivot[1] / meta.cell);
      v.spr.setPosition(Math.round(u.x), Math.round(u.y)).setDepth(u.y);
      if (v.dead) continue;
      this.shadows.fillStyle(0x000000, 0.35).fillEllipse(u.x, u.y + 1, u.boss ? 34 : 20, 5);
      if (!u.action && this.st.time >= v.lockUntil) {
        if (u.moving) {
          this.play(v, 'walk');
          v.dustT -= 1 / 60;
          if (v.dustT <= 0) { v.dustT = 0.22; this.fx('fx', 'dust', u.x - u.face * 6, u.y - 6, 0xffffff, 1, u.face); }
        } else this.play(v, 'idle');
      }
      this.drawBars(u);
    }
    // projectiles follow sim time
    this.projs = this.projs.filter(p => {
      const alive = this.st.projectiles.some(q => q.id === p.id);
      const tgt = this.st.units.find(x => x.id === p.to)!;
      const k = Math.min(1, (this.st.time - p.start) / p.dur);
      const tx = tgt.x, ty = tgt.y - (tgt.boss ? 34 : 22);
      const x = p.from[0] + (tx - p.from[0]) * k;
      const y = p.from[1] + (ty - p.from[1]) * k - Math.sin(k * Math.PI) * 10;
      p.spr.setRotation(Math.atan2(ty - p.spr.y, tx - p.spr.x));
      p.spr.setPosition(x, y);
      if (!alive) { p.spr.destroy(); return false; }
      return true;
    });
  }

  private drawBars(u: Unit) {
    const g = this.bars;
    const w = u.boss ? 44 : 22;
    const x = Math.round(u.x - w / 2);
    const y = Math.round(u.y - (u.boss ? 92 : 60));
    g.fillStyle(0x0d0a12).fillRect(x - 1, y - 1, w + 2, 5);
    const pct = Math.max(0, u.hp / u.maxHp);
    const col = u.side === 'e' ? 0xc8394a : pct > 0.5 ? 0x5fcf6a : pct > 0.25 ? 0xe0b040 : 0xe04a3a;
    g.fillStyle(0x3a2030).fillRect(x, y, w, 3);
    g.fillStyle(col).fillRect(x, y, Math.ceil(w * pct), 3);
    if (u.barrier > 0) g.fillStyle(0x7ff3ff).fillRect(x, y, Math.min(w, Math.ceil(w * u.barrier / u.maxHp)), 1);
    if (u.side === 'p') {
      g.fillStyle(0x0d0a12).fillRect(x - 1, y + 4, w + 2, 2);
      g.fillStyle(u.energy >= 100 ? 0xfff2b0 : 0xb08a3e).fillRect(x, y + 4, Math.floor(w * u.energy / 100), 1);
    }
    if (u.deathsDoor) g.fillStyle(0xff3040).fillRect(x - 4, y - 1, 2, 5);
    let sx = x;
    for (const s of u.statuses) {
      g.fillStyle(0x0d0a12).fillRect(sx, y - 5, 4, 4);
      g.fillStyle(STATUS_COL[s.id] ?? 0xffffff).fillRect(sx + 1, y - 4, 2, 2);
      sx += 5;
    }
  }

  // ------------------------------------------------------------------ events -> juice
  private handle(e: BattleEvent) {
    const v = 'unit' in e ? this.views.get(e.unit) : undefined;
    switch (e.t) {
      case 'cast': {
        if (!v) return;
        const sk = SKILLS[e.skill];
        this.play(v, sk.anim === 'guard' ? 'guard' : 'attack', true);
        v.lockUntil = this.st.time + 0.4;
        if (e.ultimate) this.ultimateCutIn(v, sk.name);
        else if (!e.skill.startsWith('BASIC') && e.skill !== 'E_BACKSHOT') this.float(v, sk.name, '#cfe8ff', 14);
        if (sk.fx === 'rune') this.fx('fxl', 'runecircle', v.unit.x, v.unit.y + 2, 0xffffff, 1);
        if (sk.fx === 'holy') this.fx('fx', 'buff', v.unit.x, v.unit.y - 30, 0xffffff, 1);
        break;
      }
      case 'telegraph': {
        const tv = this.views.get(e.target);
        if (!v || !tv) return;
        this.float(v, `⚠ ${SKILLS[e.skill].name}`, '#ff6a5a', 20);
        const t = this.add.sprite(tv.unit.x, tv.unit.y + 2, 'fxl').setDepth(-4).setOrigin(0.5, 50 / 64);
        this.world.add(t);
        t.play({ key: 'fxl:telegraph', repeat: -1 });
        this.time.delayedCall(e.dur * 1000 / this.speed, () => t.destroy());
        v.spr.setTint(0xff6a6a);
        this.time.delayedCall(e.dur * 1000 / this.speed, () => v.spr.clearTint());
        break;
      }
      case 'dash':
        if (!v) return;
        for (let i = 0; i < 5; i++) {
          const x = e.fromX + (e.toX - e.fromX) * (i / 5);
          const ghost = this.add.sprite(x, v.unit.y, v.unit.sprite, v.spr.frame.name).setAlpha(0.45 - i * 0.07)
            .setFlipX(v.spr.flipX).setOrigin(v.spr.originX, v.spr.originY).setTint(0xff4a4a).setDepth(v.unit.y - 1);
          this.world.add(ghost);
          this.tweens.add({ targets: ghost, alpha: 0, duration: 300, onComplete: () => ghost.destroy() });
          this.fx('fx', 'dust', x, v.unit.y - 6, 0xffffff, 1.3);
        }
        this.fx('fxl', 'shock', e.toX, v.unit.y + 2, 0xff9a9a, 1.4);
        this.cameras.main.shake(160, 0.008);
        break;
      case 'strike': {
        if (!v) return;
        const sk = SKILLS[e.skill];
        if (!v.unit.melee && sk.target.startsWith('enemy')) break; // projectiles handle ranged
        for (const id of e.targets) {
          const tv = this.views.get(id);
          if (!tv) continue;
          const tu = tv.unit;
          const hy = tu.y - (tu.boss ? 34 : 22);
          if (sk.fx === 'holy') this.fx('fxl', 'pillar', tu.x, tu.y + 2, 0xffffff, 1);
          else if (sk.fx === 'shield') this.fx('fx', 'ring', tu.x, tu.y - 6, 0xffffff, 2);
          else if (sk.fx === 'bite') this.fx('fx', 'claw', tu.x, hy, 0xffffff, 1.3);
          else if (sk.fx === 'dark') this.fx('fxl', 'darkslash', tu.x, hy, 0xffffff, 1, v.unit.face);
          else if (sk.fx === 'heavy') { this.fx('fxl', 'impact', tu.x, hy, 0xffffff, 0.9); this.fx('fxl', 'shock', tu.x, tu.y + 2, 0xffffff, 1); }
          else this.fx('fx', 'slash', tu.x - v.unit.face * 2, hy, 0xffffff, 1.4, v.unit.face);
        }
        if (sk.ultimate && sk.target === 'ally_all') for (const tv of this.views.values()) if (tv.unit.side === v.unit.side && !tv.dead) this.fx('fx', 'buff', tv.unit.x, tv.unit.y - 30, 0xffffff, 1.2);
        break;
      }
      case 'proj': {
        if (!v) return;
        const sk = SKILLS[e.skill];
        const kind = sk.fx === 'arrow' ? 'arrow' : 'bolt';
        const from: [number, number] = [v.unit.x + v.unit.face * 12, v.unit.y - 30];
        const spr = this.add.sprite(from[0], from[1], 'fx').setDepth(4000).setTint(sk.fx === 'rune' ? 0xd8b0ff : 0xffffff);
        if (sk.ultimate) spr.setScale(1.4);
        this.world.add(spr);
        spr.play(`fx:${kind}`);
        this.projs.push({ id: e.id, spr, from, to: e.target, start: this.st.time, dur: e.dur });
        break;
      }
      case 'damage': {
        if (!v) return;
        const u = v.unit;
        const hy = u.y - (u.boss ? 34 : 22);
        if (e.dot) {
          this.float(v, `${e.amount}`, e.dot === 'poison' ? '#9cf06a' : '#ff9a50', 14);
          this.fx('fx', 'poison', u.x, hy, 0xffffff, 1);
          return;
        }
        const src = this.views.get(e.source);
        const sk = e.skill ? SKILLS[e.skill] : undefined;
        if (sk && src && !src.unit.melee && sk.target.startsWith('enemy')) {
          this.fx('fx', 'spark', u.x, hy, sk.fx === 'rune' ? 0xd8b0ff : 0xffffff, sk.ultimate ? 2 : 1.2);
          if (sk.fx === 'rune' && sk.ultimate) this.fx('fxl', 'impact', u.x, hy, 0xd8b0ff, 0.8);
        }
        this.float(v, `${e.amount}${e.crit ? '!' : ''}`, e.crit ? '#ffe060' : u.side === 'p' ? '#ff8a8a' : '#ffffff', e.crit ? 28 : e.heavy ? 24 : 19, true);
        if (e.absorbed) this.float(v, `(${e.absorbed})`, '#7ff3ff', 14);
        v.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(60, () => !v.dead && v.spr.clearTint());
        if (!u.action) { this.play(v, 'hit', true); v.lockUntil = this.st.time + 0.3; }
        if (e.heavy) {
          this.hitstopUntil = this.time.now + (e.crit ? 90 : 60);
          this.cameras.main.shake(110, e.crit ? 0.007 : 0.004);
          this.fx('fx', 'spark', u.x, hy, 0xffffff, 1.6);
        }
        break;
      }
      case 'miss':
        if (v) this.float(v, 'หลบ', '#a8b8d0', 16);
        break;
      case 'heal':
        if (!v || e.amount <= 0) return;
        this.float(v, `+${e.amount}`, '#7cf08a', 20, true);
        this.fx('fx', 'holy', v.unit.x, v.unit.y - 18, 0xffffff, 1.4);
        break;
      case 'barrier':
        if (v) this.fx('fx', 'ring', v.unit.x, v.unit.y - 6, 0xffffff, 1.8);
        break;
      case 'guard': {
        const by = this.views.get(e.by);
        if (v && by) this.float(v, `🛡 ${by.unit.name.split(' ')[0]}`, '#7ff3ff', 13);
        break;
      }
      case 'intercept': {
        const by = this.views.get(e.by);
        if (by) { this.float(by, 'รับแทน!', '#7ff3ff', 17); this.fx('fx', 'ring', by.unit.x, by.unit.y - 6, 0xffffff, 2.2); }
        break;
      }
      case 'status':
        if (!v || !e.on) return;
        this.float(v, STATUS_TH[e.status] ?? e.status, '#d0a0ff', 13);
        if (e.status === 'poison') this.fx('fx', 'poison', v.unit.x, v.unit.y - 24, 0xffffff, 1.2);
        if (e.status === 'slow') this.fx('fx', 'ring', v.unit.x, v.unit.y - 2, 0x8aa0ff, 1.5);
        if (e.status === 'mark') this.fx('fx', 'claw', v.unit.x, v.unit.y - 30, 0xff8ab0, 0.8);
        break;
      case 'selfcost':
        if (v) { this.float(v, `-${e.amount}`, '#ff5a6a', 15); this.fx('fx', 'spark', v.unit.x, v.unit.y - 22, 0xff4a5a, 1); }
        break;
      case 'deathsdoor':
        if (!v) return;
        this.cameras.main.flash(300, 160, 0, 20);
        this.slowUntil = this.time.now + 700;
        this.float(v, 'ประตูมรณะ — HP 1', '#ff3040', 20);
        break;
      case 'death':
        if (v) this.die(v);
        break;
      case 'rage':
        this.banner('ศัตรูคลั่ง!', `ความเสียหายศัตรู +${e.pct}%`);
        break;
    }
  }

  private ultimateCutIn(v: View, name: string) {
    this.slowUntil = this.time.now + 650;
    this.fx('fxl', 'ultaura', v.unit.x, v.unit.y + 4, 0xffffff, 1.2);
    this.fx('fxl', 'shock', v.unit.x, v.unit.y + 2, 0xfff2b0, 1.2);
    this.dim.setFillStyle(0x05040a, 0.55);
    this.tweens.add({ targets: this.dim, fillAlpha: 0, delay: 350, duration: 400 });
    const cam = this.cameras.main;
    cam.setZoom(ZOOM * 1.08);
    cam.centerOn(Phaser.Math.Clamp(v.unit.x, 320 - 24, 320 + 24), 180);
    this.tweens.add({ targets: cam, zoom: ZOOM, duration: 500, delay: 250, ease: 'Quad.easeOut', onComplete: () => cam.centerOn(320, 180) });
    // cut-in strip
    const W = this.scale.width;
    const left = v.unit.side === 'p';
    const strip = this.add.rectangle(W / 2, 250, W, 70, left ? 0x2f1a4c : 0x55142a, 0.85);
    const t1 = this.add.text(left ? -400 : W + 400, 236, name, { fontFamily: FONT, fontSize: '38px', fontStyle: '600', color: '#fff2b0', stroke: '#0d0a12', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = this.add.text(left ? -400 : W + 400, 272, v.unit.name, { fontFamily: FONT, fontSize: '16px', color: '#cfc8dc' }).setOrigin(0.5);
    this.ui.add([strip, t1, t2]);
    this.tweens.add({ targets: [t1, t2], x: W / 2, duration: 220, ease: 'Back.easeOut' });
    [strip, t1, t2].forEach(o => this.tweens.add({ targets: o, alpha: 0, delay: 650, duration: 250, onComplete: () => o.destroy() }));
  }

  private die(v: View) {
    v.dead = true;
    this.play(v, 'death', true);
    const u = v.unit;
    this.time.delayedCall(450 / this.speed, () => {
      const s = this.add.sprite(u.x, u.y - 20, 'fx').setDepth(4500);
      this.world.add(s);
      s.play('fx:soul');
      this.tweens.add({ targets: s, y: s.y - 40, alpha: 0, duration: 900, onComplete: () => s.destroy() });
      this.tweens.add({ targets: v.spr, alpha: 0, duration: 600, delay: 200 });
    });
    if (u.side === 'p') this.float(v, `${u.name} ล่วงลับ`, '#9fc2c4', 16);
    else if (u.boss) { this.slowUntil = this.time.now + 900; this.cameras.main.flash(250, 255, 240, 200); this.fx('fxl', 'impact', u.x, u.y - 40, 0xffffff, 1.5); }
  }

  // ------------------------------------------------------------------ hud
  private buildHud() {
    const W = this.scale.width;
    const top = this.add.rectangle(0, 0, W, 44, 0x0d0a12, 0.7).setOrigin(0);
    this.header = this.add.text(20, 8, '', { fontFamily: FONT, fontSize: '22px', color: '#d8d2e6', fontStyle: '600' });
    this.ui.add([top, this.header]);
    ['❚❚', 'x1', 'x2', 'x3'].forEach((l, i) => {
      const t = this.add.text(W - 220 + i * 52, 8, l, { fontFamily: FONT, fontSize: '20px', color: '#d8d2e6', backgroundColor: '#24212e', padding: { x: 10, y: 3 } })
        .setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => (i === 0 ? this.togglePause() : this.setSpeed(i)));
      this.speedBtns.push(t);
      this.ui.add(t);
    });
    this.partyPanel = this.add.text(20, 54, '', { fontFamily: FONT, fontSize: '14px', color: '#cfc8dc', lineSpacing: 1,
      backgroundColor: '#0d0a12aa', padding: { x: 10, y: 6 } });
    this.ui.add(this.partyPanel);
    this.setSpeed(1);
  }

  private refreshParty() {
    if (!this.st) return;
    const rows = this.st.units.filter(u => u.side === 'p').sort((a, b) => a.slot - b.slot).map(u => {
      const m = this.run.members.find(x => x.knight.uuid === u.knightUuid)!;
      const state = !u.alive ? '✝ ล่วงลับ' : u.deathsDoor ? `${u.hp}/${u.maxHp}  ☠ ประตูมรณะ` : `${u.hp}/${u.maxHp}`;
      const ult = u.alive && u.energy >= 100 ? '  ★' : '';
      return `${u.slot < 2 ? 'หน้า' : 'หลัง'}  ${m.knight.name.padEnd(18)} ${className(u.defId)}  Lv.${m.knight.level} ${m.knight.growth}   HP ${state}${ult}`;
    });
    this.partyPanel.setText(rows.join('\n'));
    this.header.setText(`FATEKNIGHT  •  ชั้น ${this.run.floor} ${FLOOR_NAMES_TH[this.run.floor] ?? ''}  •  ${Math.floor(this.st.time)} วิ`);
  }

  private setSpeed(n: number) {
    this.speed = n;
    this.time.timeScale = n;
    this.speedBtns.forEach((b, i) => i > 0 && b.setBackgroundColor(i === n ? '#4c2c77' : '#24212e'));
  }

  private togglePause() {
    this.paused = !this.paused;
    this.speedBtns[0].setBackgroundColor(this.paused ? '#86213a' : '#24212e');
    this.speedBtns[0].setText(this.paused ? '▶' : '❚❚');
    this.anims.pauseAll && (this.paused ? this.anims.pauseAll() : this.anims.resumeAll());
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

  private float(v: View, text: string, color: string, size = 16, bounce = false) {
    const u = v.unit;
    const jitter = (Math.random() - 0.5) * 22;
    const t = this.add.text(u.x * ZOOM + jitter, (u.y - (u.boss ? 96 : 64)) * ZOOM, text, {
      fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#0d0a12', strokeThickness: 5, fontStyle: '600',
    }).setOrigin(0.5, 1);
    this.ui.add(t);
    if (bounce) { t.setScale(1.5); this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' }); }
    this.tweens.add({ targets: t, y: t.y - 36, alpha: 0, delay: 420, duration: 600, onComplete: () => t.destroy() });
  }

  private banner(title: string, sub: string) {
    const W = this.scale.width;
    const bg = this.add.rectangle(W / 2, 200, W, 92, 0x0d0a12, 0.75);
    const t1 = this.add.text(W / 2, 182, title, { fontFamily: FONT, fontSize: '40px', color: '#e8dcc0', fontStyle: '600', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const t2 = this.add.text(W / 2, 222, sub, { fontFamily: FONT, fontSize: '18px', color: '#7ff3ff' }).setOrigin(0.5);
    this.ui.add([bg, t1, t2]);
    [bg, t1, t2].forEach(o => this.tweens.add({ targets: o, alpha: 0, delay: 900, duration: 400, onComplete: () => o.destroy() }));
  }

  private panel(title: string, lines: string[], buttons: [string, () => void][], good: boolean) {
    const W = this.scale.width, H = this.scale.height;
    const objs: Phaser.GameObjects.GameObject[] = [];
    const h = 160 + lines.length * 24 + buttons.length * 56;
    objs.push(this.add.rectangle(W / 2, H / 2, 660, h, 0x0d0a12, 0.92).setStrokeStyle(2, good ? 0xb08a3e : 0x86213a));
    let y = H / 2 - h / 2 + 46;
    objs.push(this.add.text(W / 2, y, title, { fontFamily: FONT, fontSize: '36px', fontStyle: '600', color: good ? '#f4dc8e' : '#ff7a6a' }).setOrigin(0.5));
    y += 48;
    for (const l of lines) {
      objs.push(this.add.text(W / 2, y, l, { fontFamily: FONT, fontSize: '17px', color: '#cfc8dc' }).setOrigin(0.5));
      y += 24;
    }
    y += 26;
    for (const [label, fn] of buttons) {
      const b = this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '20px', color: '#e8dcc0', backgroundColor: '#2f1a4c', padding: { x: 18, y: 8 } })
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setBackgroundColor('#4c2c77'));
      b.on('pointerout', () => b.setBackgroundColor('#2f1a4c'));
      b.on('pointerdown', () => { objs.forEach(o => o.destroy()); fn(); });
      objs.push(b);
      y += 56;
    }
    this.ui.add(objs);
  }

  // ------------------------------------------------------------------ save
  private persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 2, run: this.run, battle: this.st })); } catch { /* storage unavailable */ }
  }
  private loadSave(): { run: RunState; battle: BattleState } | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d.v === 2 && d.battle?.phase !== 'done' ? d : null;
    } catch { return null; }
  }
  private clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  }
}
