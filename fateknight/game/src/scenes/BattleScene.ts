import Phaser from 'phaser';
import { createBattle, step, type BattleEvent, type BattleState, type Unit } from '../core/battle';
import { CLASSES, ENEMIES, SKILLS } from '../core/data';
import { encounterFor, FLOOR_NAMES_TH, newRun, partyFor, settle, className, type RunState } from '../game/run';
import { SPRITES } from './BootScene';

const ZOOM = 2; // world is authored at 640x360 and rendered at integer scale
const FONT = 'Kanit, sans-serif';
const SAVE_KEY = 'fateknight_p1_save';

// feet positions (world px) for player slots 0-4; enemies are mirrored
const SLOT_POS: [number, number][] = [[240, 262], [258, 296], [164, 252], [136, 279], [168, 306]];

interface View {
  unit: Unit;
  spr: Phaser.GameObjects.Sprite;
  bars: Phaser.GameObjects.Graphics;
  home: [number, number];
  dir: 1 | -1;
  intent?: Phaser.GameObjects.Text;
  shownHp: number;
}

const STATUS_TH: Record<string, string> = { poison: 'พิษ', burn: 'ไฟลุก', slow: 'ช้าลง', mark: 'ถูกหมาย', stun: 'มึนงง', weaken: 'อ่อนแรง' };

export class BattleScene extends Phaser.Scene {
  private run!: RunState;
  private st!: BattleState;
  private world!: Phaser.GameObjects.Layer;
  private ui!: Phaser.GameObjects.Layer;
  private views = new Map<string, View>();
  private paused = false;
  private header!: Phaser.GameObjects.Text;
  private partyPanel!: Phaser.GameObjects.Text;
  private speedBtns: Phaser.GameObjects.Text[] = [];
  private markers: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('battle');
  }

  create() {
    this.world = this.add.layer();
    this.ui = this.add.layer();
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.centerOn(320, 180);
    cam.ignore(this.ui);
    const uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    uiCam.ignore(this.world);

    this.world.add(this.add.image(0, 0, 'bg_woods').setOrigin(0).setDepth(-1000));
    this.buildHud();
    this.input.keyboard?.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard?.on('keydown-ONE', () => this.setSpeed(1));
    this.input.keyboard?.on('keydown-TWO', () => this.setSpeed(2));
    this.input.keyboard?.on('keydown-THREE', () => this.setSpeed(3));

    // resume a saved battle if one exists (GDD ch.03: resume restores exact state + RNG)
    const saved = this.loadSave();
    if (saved) {
      this.run = saved.run;
      this.st = saved.battle;
    } else {
      this.run = newRun();
      this.startFloor();
      return;
    }
    this.spawnViews();
    this.loop();
  }

  // ------------------------------------------------------------------ flow
  private startFloor() {
    this.st = createBattle(partyFor(this.run), encounterFor(this.run.floor), this.run.floor, `${this.run.seed}-f${this.run.floor}-${this.run.battles}`);
    this.spawnViews();
    this.banner(`ชั้น ${this.run.floor}`, FLOOR_NAMES_TH[this.run.floor] ?? '');
    this.time.delayedCall(900, () => this.loop());
  }

  private async loop() {
    while (this.st.phase !== 'done') {
      while (this.paused) await this.wait(100);
      const ev = step(this.st);
      this.persist();
      await this.play(ev);
    }
    this.finish();
  }

  private finish() {
    this.clearMarkers();
    for (const v of this.views.values()) { v.intent?.destroy(); v.intent = undefined; }
    const result = this.st.result!;
    const fell = settle(this.run, this.st);
    const won = result === 'win';
    const lastFloor = this.run.floor >= 5;
    const lines: string[] = [];
    if (fell.length) lines.push(`ผู้ล่วงลับ: ${fell.join(', ')}`);
    const survivors = this.run.members.filter(m => !m.fallen).length;
    let title: string;
    const buttons: [string, () => void][] = [];
    if (won && !lastFloor) {
      title = 'ชนะ';
      lines.push(`อัศวินรอด ${survivors}/5 • ฟื้นฟู HP 20% ระหว่างชั้น`);
      buttons.push([`ขึ้นชั้น ${this.run.floor + 1}`, () => { this.run.floor++; this.clearSave(); this.reset(); this.startFloor(); }]);
      buttons.push(['ถอนตัวกลับฐาน (เริ่มใหม่)', () => { this.newRunInPlace(); }]);
    } else if (won) {
      title = 'พิชิต Thorn Knight!';
      lines.push(`ผ่านป่ากระซิบ 5 ชั้น • อัศวินรอด ${survivors}/5`);
      buttons.push(['เริ่ม run ใหม่', () => { this.newRunInPlace(); }]);
    } else {
      title = 'ทีมถูกกวาดล้าง';
      lines.push('ของที่ยังไม่ bank สูญหาย • ทีมใหม่จะถูกอัญเชิญ');
      buttons.push(['เริ่ม run ใหม่', () => { this.newRunInPlace(); }]);
    }
    if (this.run.fallen.length) {
      lines.push('', 'สุสานอัศวิน:');
      for (const f of this.run.fallen) lines.push(`✝ ${f.name} — ${className(f.classId)} Lv.${f.level} • ชั้น ${f.floor}`);
    }
    this.clearSave();
    this.panel(title, lines, buttons, won);
  }

  private newRunInPlace() {
    this.clearSave();
    this.reset();
    this.run = newRun();
    this.startFloor();
  }

  private reset() {
    for (const v of this.views.values()) { v.spr.destroy(); v.bars.destroy(); v.intent?.destroy(); }
    this.views.clear();
    this.clearMarkers();
  }

  // ------------------------------------------------------------------ views
  private spawnViews() {
    for (const u of this.st.units) {
      if (!u.alive) continue;
      const [px, py] = SLOT_POS[u.slot];
      const x = u.side === 'p' ? px : 640 - px;
      const meta = SPRITES[u.sprite];
      const spr = this.add.sprite(x, py, u.sprite, 0);
      const ox = meta.pivot[0] / meta.cell;
      spr.setOrigin(u.side === 'p' ? ox : 1 - ox, meta.pivot[1] / meta.cell);
      spr.setFlipX(u.side === 'e');
      spr.setDepth(py);
      spr.play({ key: `${u.sprite}:idle`, startFrame: (u.slot * 2) % 6 });
      const bars = this.add.graphics().setDepth(1000);
      this.world.add([spr, bars]);
      const v: View = { unit: u, spr, bars, home: [x, py], dir: u.side === 'p' ? 1 : -1, shownHp: u.hp };
      this.views.set(u.id, v);
      this.drawBars(v);
    }
    this.refreshParty();
  }

  private headY(v: View) {
    const meta = SPRITES[v.unit.sprite];
    return v.home[1] - (meta.cell > 96 ? 86 : 58);
  }

  private drawBars(v: View) {
    const u = v.unit;
    const g = v.bars;
    g.clear();
    if (!u.alive) return;
    const w = u.boss ? 44 : 24;
    const x = Math.round(v.home[0] - w / 2);
    const y = this.headY(v);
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
      const c = { poison: 0x7cd04a, burn: 0xff7a30, slow: 0x6a8cff, mark: 0xff4a8a, stun: 0xffe060, weaken: 0xa070d0 }[s.id];
      g.fillStyle(0x0d0a12).fillRect(sx, y - 5, 4, 4);
      g.fillStyle(c ?? 0xffffff).fillRect(sx + 1, y - 4, 2, 2);
      sx += 5;
    }
  }

  // ------------------------------------------------------------------ hud
  private buildHud() {
    const W = this.scale.width;
    const top = this.add.rectangle(0, 0, W, 44, 0x0d0a12, 0.7).setOrigin(0);
    this.header = this.add.text(20, 8, '', { fontFamily: FONT, fontSize: '22px', color: '#d8d2e6', fontStyle: '600' });
    this.ui.add([top, this.header]);
    const labels = ['❚❚', 'x1', 'x2', 'x3'];
    labels.forEach((l, i) => {
      const t = this.add.text(W - 220 + i * 52, 8, l, { fontFamily: FONT, fontSize: '20px', color: '#d8d2e6', backgroundColor: '#24212e', padding: { x: 10, y: 3 } })
        .setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => (i === 0 ? this.togglePause() : this.setSpeed(i)));
      this.speedBtns.push(t);
      this.ui.add(t);
    });
    this.partyPanel = this.add.text(20, 54, '', { fontFamily: FONT, fontSize: '14px', color: '#cfc8dc', lineSpacing: 1,
      backgroundColor: '#0d0a12aa', padding: { x: 10, y: 6 } }).setOrigin(0, 0);
    this.ui.add(this.partyPanel);
    this.setSpeed(1);
  }

  private refreshParty() {
    const rows = this.st.units.filter(u => u.side === 'p').sort((a, b) => a.slot - b.slot).map(u => {
      const m = this.run.members.find(x => x.knight.uuid === u.knightUuid)!;
      const state = !u.alive ? '✝ ล่วงลับ' : u.deathsDoor ? `${u.hp}/${u.maxHp}  ☠ ประตูมรณะ` : `${u.hp}/${u.maxHp}`;
      const row = u.slot < 2 ? 'หน้า' : 'หลัง';
      return `${row}  ${m.knight.name.padEnd(18)} ${className(u.defId)}  Lv.${m.knight.level} ${m.knight.growth}   HP ${state}`;
    });
    this.partyPanel.setText(rows.join('\n'));
    this.header.setText(`FATEKNIGHT  •  ชั้น ${this.run.floor} ${FLOOR_NAMES_TH[this.run.floor] ?? ''}  •  รอบ ${this.st.round}`);
  }

  private setSpeed(n: number) {
    this.time.timeScale = n;
    this.tweens.timeScale = n;
    this.anims.globalTimeScale = n;
    this.speedBtns.forEach((b, i) => i > 0 && b.setBackgroundColor(i === n ? '#4c2c77' : '#24212e'));
  }

  private togglePause() {
    this.paused = !this.paused;
    this.speedBtns[0].setBackgroundColor(this.paused ? '#86213a' : '#24212e');
    this.speedBtns[0].setText(this.paused ? '▶' : '❚❚');
  }

  // ------------------------------------------------------------------ event playback
  private async play(events: BattleEvent[]) {
    let i = 0;
    while (i < events.length) {
      const e = events[i];
      if (e.t === 'act') {
        let j = i + 1;
        while (j < events.length && !['act', 'turn', 'round', 'end'].includes(events[j].t)) j++;
        await this.playAction(e, events.slice(i + 1, j));
        i = j;
        continue;
      }
      await this.playSimple(e);
      i++;
    }
    this.refreshParty();
  }

  private async playSimple(e: BattleEvent) {
    switch (e.t) {
      case 'round':
        this.clearMarkers();
        this.refreshParty();
        for (const v of this.views.values()) this.drawBars(v);
        await this.wait(120);
        break;
      case 'intent': {
        const v = this.views.get(e.unit);
        const tv = this.views.get(e.target);
        if (!v || !tv) break;
        const sk = SKILLS[e.skill];
        const heavy = sk.effects.some(x => x.kind === 'damage' && x.coef >= 1.5);
        const label = (heavy ? '⚠ ' : '') + (e.skill.startsWith('BASIC') || e.skill === 'E_BACKSHOT' ? '⚔' : sk.name);
        v.intent?.destroy();
        v.intent = this.add.text(v.home[0] * ZOOM, (this.headY(v) - 8) * ZOOM, label, {
          fontFamily: FONT, fontSize: heavy ? '15px' : '13px', color: heavy ? '#ff7a6a' : '#e8c8a0', stroke: '#0d0a12', strokeThickness: 4,
        }).setOrigin(0.5, 1);
        this.ui.add(v.intent);
        if (heavy) {
          const m = this.add.text(tv.home[0] * ZOOM, (this.headY(tv) - 6) * ZOOM, '▼', { fontFamily: FONT, fontSize: '16px', color: '#ff4a4a', stroke: '#0d0a12', strokeThickness: 3 }).setOrigin(0.5, 1);
          this.ui.add(m);
          this.markers.push(m);
          this.tweens.add({ targets: m, y: m.y - 6, yoyo: true, repeat: -1, duration: 300 });
        }
        break;
      }
      case 'turn': {
        const v = this.views.get(e.unit);
        if (v?.unit.side === 'e') { v.intent?.destroy(); v.intent = undefined; }
        break;
      }
      case 'skip':
        this.float(e.unit, 'มึนงง', '#ffe060');
        await this.wait(350);
        break;
      case 'rage':
        this.banner('ศัตรูคลั่ง!', `ความเสียหายศัตรู +${e.pct}%`);
        await this.wait(600);
        break;
      default:
        await this.applyEffect(e);
    }
  }

  private async playAction(e: Extract<BattleEvent, { t: 'act' }>, effects: BattleEvent[]) {
    const v = this.views.get(e.unit);
    if (!v) return;
    const sk = SKILLS[e.skill];
    const targets = e.targets.map(id => this.views.get(id)).filter(Boolean) as View[];
    const key = v.unit.sprite;
    const melee = (v.unit.side === 'p' ? CLASSES[v.unit.defId]?.range : ENEMIES[v.unit.defId]?.range) === 'melee'
      && sk.anim === 'attack' && sk.target.startsWith('enemy') && sk.fx !== 'holy';
    if (e.ultimate) {
      this.float(e.unit, sk.name, '#fff2b0', 18);
      this.cameras.main.flash(120, 255, 240, 200);
      await this.wait(300);
    } else if (sk.id.startsWith('SK_') || sk.id.startsWith('E_') && !sk.id.includes('BACKSHOT')) {
      this.float(e.unit, sk.name, '#cfe8ff', 14);
    }

    if (sk.anim === 'guard') {
      v.spr.play(`${key}:guard`);
      for (const t of targets) this.fx('ring', t.home[0], t.home[1] - 6, 0xffffff, 2);
      await this.wait(260);
      for (const fx of effects) await this.applyEffect(fx);
      await this.wait(200);
      v.spr.play(`${key}:idle`);
      return;
    }

    if (melee && targets[0]) {
      const t = targets[0];
      const destX = t.home[0] - v.dir * (t.unit.boss ? 46 : 30);
      v.spr.play(`${key}:walk`);
      v.spr.setDepth(t.home[1] + 1);
      await this.tween({ targets: v.spr, x: destX, y: t.home[1], duration: 240, ease: 'Quad.easeOut' });
      v.spr.play(`${key}:attack`);
      await this.wait(190); // wind-up frames
      const fxKey = sk.fx === 'bite' ? 'spark' : 'slash';
      const tint = sk.fx === 'dark' ? 0xff4a5a : sk.fx === 'heavy' ? 0xfff2b0 : 0xffffff;
      for (const tt of targets) this.fx(fxKey, tt.home[0] - v.dir * 2, tt.home[1] - 22, tint, sk.fx === 'heavy' || e.ultimate ? 2 : 1.4, v.dir);
      for (const fx of effects) await this.applyEffect(fx);
      await this.wait(260);
      v.spr.play(`${key}:walk`);
      await this.tween({ targets: v.spr, x: v.home[0], y: v.home[1], duration: 220, ease: 'Quad.easeIn' });
      v.spr.setDepth(v.home[1]);
      if (v.unit.alive) v.spr.play(`${key}:idle`);
      return;
    }

    // ranged / spells / heals
    v.spr.play(`${key}:attack`);
    await this.wait(sk.fx === 'arrow' ? 240 : 260);
    if (sk.fx === 'holy') {
      for (const t of targets) this.fx('holy', t.home[0], t.home[1] - 16, 0xffffff, 1.5);
      await this.wait(150);
    } else if (targets.length) {
      const proj = sk.fx === 'arrow' ? 'arrow' : 'bolt';
      await Promise.all(targets.map(t => this.projectile(proj, v, t, sk.fx === 'rune' ? 0xc38cff : 0xffffff)));
      for (const t of targets) this.fx('spark', t.home[0], t.home[1] - 20, sk.fx === 'rune' ? 0xc38cff : 0xffffff, 1);
    }
    for (const fx of effects) await this.applyEffect(fx);
    await this.wait(240);
    if (v.unit.alive) v.spr.play(`${key}:idle`);
  }

  private async applyEffect(e: BattleEvent) {
    const v = 'unit' in e ? this.views.get(e.unit) : undefined;
    switch (e.t) {
      case 'damage': {
        if (!v) return;
        const color = e.dot === 'poison' ? '#9cf06a' : e.dot === 'burn' ? '#ff9a50' : e.crit ? '#ffe060' : '#ffffff';
        this.float(e.unit, `${e.amount}${e.crit ? '!' : ''}`, color, e.crit ? 26 : 20, true);
        if (e.absorbed) this.float(e.unit, `(${e.absorbed})`, '#7ff3ff', 14);
        if (!e.dot) {
          v.spr.play(`${v.unit.sprite}:hit`);
          v.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
          this.time.delayedCall(70, () => v.spr.clearTint());
          v.spr.once('animationcomplete', () => v.unit.alive && v.spr.play(`${v.unit.sprite}:idle`));
          if (e.crit) { this.cameras.main.shake(90, 0.004); await this.wait(60); }
        }
        this.drawBars(v);
        await this.wait(e.dot ? 220 : 90);
        break;
      }
      case 'miss':
        this.float(e.unit, 'หลบ', '#a8b8d0', 16);
        await this.wait(80);
        break;
      case 'heal':
        if (!v) return;
        this.float(e.unit, `+${e.amount}`, '#7cf08a', 20, true);
        this.drawBars(v);
        await this.wait(90);
        break;
      case 'barrier':
        if (!v) return;
        this.fx('ring', v.home[0], v.home[1] - 6, 0xffffff, 1.6);
        this.drawBars(v);
        break;
      case 'guard': {
        const by = this.views.get(e.by);
        if (v && by) {
          this.float(e.unit, `🛡 ${by.unit.name.split(' ')[0]}`, '#7ff3ff', 13);
        }
        break;
      }
      case 'intercept': {
        const by = this.views.get(e.by);
        if (by) { this.float(e.by, 'รับแทน!', '#7ff3ff', 16); this.fx('ring', by.home[0], by.home[1] - 6, 0xffffff, 2); }
        await this.wait(120);
        break;
      }
      case 'status':
        if (!v) return;
        if (e.on) this.float(e.unit, STATUS_TH[e.status] ?? e.status, '#d0a0ff', 13);
        this.drawBars(v);
        break;
      case 'selfcost':
        if (!v) return;
        this.float(e.unit, `-${e.amount}`, '#ff5a6a', 15);
        this.drawBars(v);
        break;
      case 'energy':
        if (v) this.drawBars(v);
        break;
      case 'deathsdoor':
        if (!v) return;
        this.cameras.main.flash(260, 160, 0, 20);
        this.float(e.unit, 'ประตูมรณะ — HP 1', '#ff3040', 18);
        this.drawBars(v);
        this.paused = this.paused; // GDD: pause warning (auto-pause option later)
        await this.wait(700);
        break;
      case 'death':
        if (!v) return;
        await this.die(v);
        break;
      case 'end':
        break;
    }
  }

  private async die(v: View) {
    v.intent?.destroy();
    v.bars.clear();
    v.spr.play(`${v.unit.sprite}:death`);
    await this.wait(520);
    const s = this.add.sprite(v.home[0], v.home[1] - 20, 'fx').setDepth(1500);
    this.world.add(s);
    s.play('fx:soul');
    this.tweens.add({ targets: s, y: s.y - 40, alpha: 0, duration: 900, onComplete: () => s.destroy() });
    this.tweens.add({ targets: v.spr, alpha: 0, duration: 600, delay: 200 });
    if (v.unit.side === 'p') {
      this.float(v.unit.id, `${v.unit.name} ล่วงลับ`, '#9fc2c4', 16);
      await this.wait(500);
    }
  }

  // ------------------------------------------------------------------ fx helpers
  private fx(anim: string, x: number, y: number, tint: number, scale = 1, dir: 1 | -1 = 1) {
    const s = this.add.sprite(x, y, 'fx').setDepth(1200).setScale(scale).setTint(tint);
    s.setFlipX(dir < 0);
    this.world.add(s);
    s.play(`fx:${anim}`);
    s.once('animationcomplete', () => s.destroy());
  }

  private projectile(kind: 'arrow' | 'bolt', from: View, to: View, tint: number) {
    const sx = from.home[0] + from.dir * 14;
    const sy = from.home[1] - 30;
    const s = this.add.sprite(sx, sy, 'fx').setDepth(1200).setTint(tint).setFlipX(from.dir < 0);
    this.world.add(s);
    s.play(`fx:${kind}`);
    const tx = to.home[0];
    const ty = to.home[1] - 22;
    s.setRotation(Math.atan2(ty - sy, tx - sx) + (from.dir < 0 ? Math.PI : 0));
    return this.tween({ targets: s, x: tx, y: ty, duration: 220 }).then(() => s.destroy());
  }

  private float(unitId: string, text: string, color: string, size = 16, bounce = false) {
    const v = this.views.get(unitId);
    if (!v) return;
    const jitter = (Math.random() - 0.5) * 16;
    const t = this.add.text(v.home[0] * ZOOM + jitter, (this.headY(v) - 4) * ZOOM, text, {
      fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#0d0a12', strokeThickness: 5, fontStyle: '600',
    }).setOrigin(0.5, 1);
    this.ui.add(t);
    if (bounce) t.setScale(1.4);
    this.tweens.add({ targets: t, scale: 1, duration: 120 });
    this.tweens.add({ targets: t, y: t.y - 34, alpha: 0, delay: 380, duration: 600, onComplete: () => t.destroy() });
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
    const h = 150 + lines.length * 24 + buttons.length * 52;
    objs.push(this.add.rectangle(W / 2, H / 2, 640, h, 0x0d0a12, 0.92).setStrokeStyle(2, good ? 0xb08a3e : 0x86213a));
    let y = H / 2 - h / 2 + 46;
    objs.push(this.add.text(W / 2, y, title, { fontFamily: FONT, fontSize: '36px', fontStyle: '600', color: good ? '#f4dc8e' : '#ff7a6a' }).setOrigin(0.5));
    y += 48;
    for (const l of lines) {
      objs.push(this.add.text(W / 2, y, l, { fontFamily: FONT, fontSize: '17px', color: '#cfc8dc' }).setOrigin(0.5));
      y += 24;
    }
    y += 16;
    for (const [label, fn] of buttons) {
      const b = this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '20px', color: '#e8dcc0', backgroundColor: '#2f1a4c', padding: { x: 18, y: 8 } })
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setBackgroundColor('#4c2c77'));
      b.on('pointerout', () => b.setBackgroundColor('#2f1a4c'));
      b.on('pointerdown', () => { objs.forEach(o => o.destroy()); fn(); });
      objs.push(b);
      y += 52;
    }
    this.ui.add(objs);
  }

  private clearMarkers() {
    this.markers.forEach(m => m.destroy());
    this.markers = [];
  }

  // ------------------------------------------------------------------ async utils
  private wait(ms: number) {
    return new Promise<void>(r => this.time.delayedCall(ms, r));
  }

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>(r => this.tweens.add({ ...cfg, onComplete: () => r() }));
  }

  // ------------------------------------------------------------------ save
  private persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, run: this.run, battle: this.st })); } catch { /* storage unavailable */ }
  }
  private loadSave(): { run: RunState; battle: BattleState } | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d.v === 1 && d.battle?.phase !== 'done' ? d : null;
    } catch { return null; }
  }
  private clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  }
}
