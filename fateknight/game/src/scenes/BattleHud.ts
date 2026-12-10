import Phaser from 'phaser';
import { BREAK, type BattleState, type Unit } from '../core/battle';
import { CLASSES, ENEMIES } from '../core/data';
import { GLYPH } from '../ui/icons';
import { UI_FONT_STACK } from '../ui/font';
import { SPRITES } from './BootScene';
import type { Rect } from './layout';

/**
 * Battle HUD (presentation only; reads the live BattleState, never writes it): a top bar with the floor
 * title, clock and speed controls, one compact card per knight (portrait, HP, ultimate energy, statuses,
 * front / back row, fallen state), and a boss plate per boss (HP with phase markers, break meter, blood
 * contract, buffs and debuffs). Your side is on the left, the foe's on the right, as on the field.
 * Drawn in UI-camera pixels (1280x720), sized to stay legible when the canvas is scaled to a phone.
 */

const FONT = UI_FONT_STACK;
const W = 1280;
export const TOP_H = 44;
const ROW_Y = TOP_H + 6;

// the hub's palette (ui/ui.css): navy stone, gold filigree, steel
const NAVY = 0x0b1226, NAVY2 = 0x141d38, GOLD = 0xc79a3e, GOLD_HI = 0xf0c860;
const CRIMSON_HI = 0xff5a6a;
const RARITY_COL = [0xb9b4c4, 0x7cd98a, 0x6aa8ff, 0xc07cff, 0xffb040, 0xff5a8a, 0xfff2a0, 0x7ff3ff];

const STATUS_ICON: Record<string, [glyph: string, col: number, th: string]> = {
  poison: ['drop', 0x7cd04a, 'พิษ'], burn: ['flame', 0xff7a30, 'ไฟลุก'], slow: ['clock', 0x6a8cff, 'ช้าลง'], mark: ['target', 0xff4a8a, 'ถูกหมาย'],
  stun: ['spark', 0xffe060, 'มึนงง'], weaken: ['str', 0xa070d0, 'อ่อนแรง'], curse: ['sigil', 0x9a3ae0, 'คำสาป'], stagger: ['vortex', 0xfff0a0, 'เซ'],
  sunder: ['pierce', 0xd8a070, 'เกราะแตก'], silence: ['lock', 0xc8a0ff, 'ผนึกเวท'], doom: ['hourglass', 0xffb030, 'ตราหายนะ'],
  blind: ['eye', 0xe0c080, 'ตาพร่า'], fear: ['ghost', 0x9080c0, 'หวาดกลัว'], rot: ['grave', 0x80c050, 'เน่าสลาย'],
};
const BUFF_ICON: Record<string, [glyph: string, col: number]> = {
  guard: ['shield', 0x7fd0ff], atk: ['sword', 0xffb050], ward: ['dome', 0xbfe8ff], reflect: ['mirror', 0x9fe4ff], shelter: ['castle', 0x7fd0ff],
  undying: ['heart', 0xff8a7a], vigil: ['eye', 0xffd060], regen: ['plus', 0x7cf08a], riposte: ['swords', 0xfff2b0], crystal: ['gem', 0x9fe4ff],
  phase: ['moon', 0xc8a8ff], stone: ['castle', 0xc8c8d8],
};

/** draws a ui/icons.ts glyph onto a small canvas texture: navy disc, coloured ring (gold = boon, red = bane), coloured glyph */
function iconTexture(scene: Phaser.Scene, glyph: string, col: number, good: boolean): string {
  const key = `hico_${glyph}_${col.toString(16)}_${good ? 'g' : 'b'}`;
  if (scene.textures.exists(key)) return key;
  const S = 40;
  const tex = scene.textures.createCanvas(key, S, S);
  if (!tex) return key;
  const ctx = tex.getContext();
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  ctx.fillStyle = '#0b1226';
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = good ? '#d8b04e' : '#d0394a';
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2.5, 0, Math.PI * 2); ctx.stroke();
  const src = GLYPH[glyph] ?? GLYPH.spark;
  ctx.save();
  ctx.translate(S / 2 - 12 * 1.15, S / 2 - 12 * 1.15); ctx.scale(1.15, 1.15);
  ctx.strokeStyle = hex(col); ctx.fillStyle = hex(col); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const m of src.matchAll(/<path d="([^"]+)"(?: stroke-width="([\d.]+)")?/g)) {
    ctx.lineWidth = m[2] ? Number(m[2]) : 2.4;
    ctx.stroke(new Path2D(m[1]));
  }
  for (const m of src.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"( fill)?/g)) {
    ctx.beginPath(); ctx.arc(Number(m[1]), Number(m[2]), Number(m[3]), 0, Math.PI * 2);
    if (m[4]) ctx.fill(); else { ctx.lineWidth = 2.4; ctx.stroke(); }
  }
  ctx.restore();
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}

/** user-perceived characters (Thai vowels and tone marks stay on their consonant) */
const graphemes = (t: string): string[] => {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? Array.from(new Seg('th', { granularity: 'grapheme' }).segment(t), x => x.segment) : Array.from(t);
};

/** fit a one-line label into maxW: shrink 1 px at a time down to minPx, then cut it with an ellipsis */
function fitText(t: Phaser.GameObjects.Text, maxW: number, startPx: number, minPx: number) {
  const full = t.text;
  let fs = startPx;
  t.setFontSize(fs);
  while (t.width > maxW && fs > minPx) t.setFontSize(--fs);
  if (t.width <= maxW) return;
  const g = graphemes(full.trim());
  let n = g.length - 1;
  while (n > 1) {
    t.setText(g.slice(0, n).join('').trimEnd() + '…');
    if (t.width <= maxW) return;
    n--;
  }
}

/** the opaque bounds of a sprite's first idle frame, for a head-and-shoulders crop (cached per sheet) */
const BOUNDS = new Map<string, { x: number; y: number; w: number; h: number }>();
function spriteBounds(scene: Phaser.Scene, sheet: string): { x: number; y: number; w: number; h: number } {
  const hit = BOUNDS.get(sheet);
  if (hit) return hit;
  const m = SPRITES[sheet];
  const full = { x: 0, y: 0, w: m?.cell ?? 64, h: m?.cell ?? 64 };
  try {
    const fr = scene.textures.getFrame(sheet, 0);
    const img = fr.source.image as CanvasImageSource;
    const c = document.createElement('canvas');
    c.width = fr.cutWidth; c.height = fr.cutHeight;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const r = x1 < 0 ? full : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    BOUNDS.set(sheet, r);
    return r;
  } catch { BOUNDS.set(sheet, full); return full; }
}

/** a portrait cropped into a square box: card art for knights, the idle sprite's head for everyone else */
function portrait(scene: Phaser.Scene, u: Unit, x: number, y: number, size: number, faceLeft: boolean): Phaser.GameObjects.Image {
  const dex = `dex_${u.defId}`;
  const art = scene.textures.exists(dex);
  const key = `por_${art ? dex : u.sprite}_${size}_${faceLeft ? 'l' : 'r'}`;
  if (!scene.textures.exists(key)) {
    const fr = art ? scene.textures.getFrame(dex) : scene.textures.getFrame(u.sprite, 0);
    let cx: number, cy: number, side: number;
    if (art) {
      // card art (144x170): head and shoulders sit in the upper middle
      side = fr.cutWidth * 0.68; cx = (fr.cutWidth - side) / 2; cy = fr.cutHeight * 0.01;
    } else {
      // humanoids: the top square of the body; beasts (wider than tall): the head end (art faces right)
      const b = spriteBounds(scene, u.sprite);
      side = Math.min(b.w, b.h, Math.max(28, b.h * 0.62));
      cx = b.w > b.h ? b.x + b.w - side : b.x + (b.w - side) / 2; cy = b.y;
    }
    // drawn once into its own small texture at display size (no runtime crop / flip maths)
    const tex = scene.textures.createCanvas(key, size, size);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = art; // painted card art scales smoothly; pixel sprites stay crisp
      if (faceLeft) { ctx.translate(size, 0); ctx.scale(-1, 1); }
      ctx.drawImage(fr.source.image as CanvasImageSource, fr.cutX + cx, fr.cutY + cy, side, side, 0, 0, size, size);
      tex.refresh();
    }
  }
  return scene.add.image(x, y, key).setOrigin(0);
}

interface Card {
  u: Unit; x: number; y: number; w: number; h: number; p: number; side: 'p' | 'e';
  frame: Phaser.GameObjects.Graphics; face: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; hpT: Phaser.GameObjects.Text;
  tag: Phaser.GameObjects.Text; stamp: Phaser.GameObjects.Text; icons: Phaser.GameObjects.Image[]; more: Phaser.GameObjects.Text;
  ghost: number; lastHp: number; flashT: number; flashCol: number; dead: boolean; iconSig: string; hpS: string;
}

interface BossPlate {
  u: Unit; x: number; y: number; w: number; h: number; at: number[];
  name: Phaser.GameObjects.Text; pct: Phaser.GameObjects.Text; hpT: Phaser.GameObjects.Text; brkT: Phaser.GameObjects.Text;
  phaseT: Phaser.GameObjects.Text; face: Phaser.GameObjects.Image; icons: Phaser.GameObjects.Image[]; more: Phaser.GameObjects.Text;
  /** the open blood contract's starting seconds (the meter drains from full) */
  plMax: number;
  ghost: number; lastHp: number; flashT: number; iconSig: string; pctS: string; hpS: string; brkS: string; phS: string;
  frame: Phaser.GameObjects.Graphics; dead: boolean;
}

export interface HudOpts { title: string; sub: string; safe?: boolean; onPause: () => void; onSpeed: (n: number) => void }

export class BattleHud {
  private g: Phaser.GameObjects.Graphics;
  private cards: Card[] = [];
  private bosses: BossPlate[] = [];
  private btns: { bg: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; x: number; y: number; w: number; h: number }[] = [];
  private clock: Phaser.GameObjects.Text;
  private foes?: Phaser.GameObjects.Text;
  private speed = 1; private paused = false;
  private clockS = ''; private foesS = '';
  /** card scale: 1 on desktop, larger on phones (see the constructor) */
  private k = 1;
  private rectList: Rect[] = [];
  private mirror: boolean;

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer, st: BattleState, private o: HudOpts) {
    this.mirror = !!st.mirror;
    const add = <T extends Phaser.GameObjects.GameObject>(x: T) => { layer.add(x); return x; };
    // ---- top bar: a dark navy band with a gold hairline (the hub's .top)
    const bar = add(scene.add.graphics());
    bar.fillGradientStyle(0x04060e, 0x04060e, 0x0e1630, 0x0e1630, 0.92, 0.92, 0.86, 0.86).fillRect(0, 0, W, TOP_H);
    bar.fillStyle(GOLD, 0.75).fillRect(0, TOP_H - 1, W, 1);
    bar.fillStyle(0x000000, 0.5).fillRect(0, TOP_H, W, 2);
    const title = add(scene.add.text(16, TOP_H / 2, o.title, { fontFamily: FONT, fontSize: '22px', fontStyle: '600', color: '#f6dc94', stroke: '#04060e', strokeThickness: 3 }).setOrigin(0, 0.5));
    const sub = add(scene.add.text(title.x + title.width + 14, TOP_H / 2 + 1, o.sub, { fontFamily: FONT, fontSize: '17px', color: '#a9b0c4' }).setOrigin(0, 0.5));
    const right = W - 4 * 64 - 12;
    if (sub.x + sub.width > right - 150) sub.setText(o.sub.length > 40 ? o.sub.slice(0, 38) + '…' : o.sub);
    this.clock = add(scene.add.text(right - 14, TOP_H / 2, '', { fontFamily: FONT, fontSize: '20px', fontStyle: '600', color: '#ece6d6' }).setOrigin(1, 0.5));
    if (!this.mirror && !st.units.some(u => u.boss)) this.foes = add(scene.add.text(right - 92, TOP_H / 2, '', { fontFamily: FONT, fontSize: '17px', color: '#ff9a8a' }).setOrigin(1, 0.5));
    this.rectList.push({ x: 0, y: 0, w: W, h: TOP_H + 2 });
    ['❚❚', 'x1', 'x2', 'x3'].forEach((l, i) => {
      const x = right + i * 64, y = 5, w = 58, h = TOP_H - 10;
      const bg = add(scene.add.graphics());
      const t = add(scene.add.text(x + w / 2, y + h / 2, l, { fontFamily: FONT, fontSize: '19px', fontStyle: '600', color: '#e9edf6' }).setOrigin(0.5));
      const hit = add(scene.add.rectangle(x + w / 2, y + h / 2, w, h + 8, 0, 0).setInteractive({ useHandCursor: true }));
      hit.on('pointerdown', () => (i === 0 ? o.onPause() : o.onSpeed(i)));
      this.btns.push({ bg, t, x, y, w, h });
    });
    this.drawButtons();

    // ---- knight cards: the player's side on the left; in a camp spar the red team mirrors it on the right
    const left = st.units.filter(u => u.side === 'p' && !u.minion).sort((a, b) => a.slot - b.slot);
    const rightTeam = this.mirror ? st.units.filter(u => u.side === 'e' && !u.minion).sort((a, b) => a.slot - b.slot) : [];
    const n = Math.max(5, left.length);
    // on a phone the 1280x720 canvas shows at about half size (896x414 landscape: 0.575), so the tower cards
    // grow by a fifth there; the boss plate takes the room that is left. The spar's two rows already fill the width.
    const shown = scene.scale.displaySize?.width ? scene.scale.displaySize.width / W : 1;
    this.k = this.mirror || shown >= 0.8 ? 1 : 1.2;
    const cw = this.mirror ? 120 : Math.round(150 * this.k), gap = this.mirror ? 4 : 6;
    left.forEach((u, i) => this.cards.push(this.card(u, 8 + i * (cw + gap), ROW_Y, cw, 'p')));
    rightTeam.forEach((u, i) => this.cards.push(this.card(u, W - 8 - (i + 1) * cw - i * gap, ROW_Y, cw, 'e')));
    if (left.length) this.rectList.push({ x: 0, y: ROW_Y, w: 8 + n * (cw + gap), h: this.cards[0].h + 4 });
    if (rightTeam.length) this.rectList.push({ x: W - 8 - 5 * (cw + gap), y: ROW_Y, w: 8 + 5 * (cw + gap), h: this.cards[0].h + 4 });

    // ---- boss plates (twin bosses get one each), on the foe's side
    const bosses = st.units.filter(u => u.boss);
    const bx = 8 + 5 * (cw + gap) + 10, bw = W - 8 - bx;
    const bh = bosses.length > 1 ? 66 : 80;
    bosses.forEach((u, i) => this.bosses.push(this.plate(u, bx, ROW_Y + i * (bh + 6), bw, bh)));
    if (bosses.length) this.rectList.push({ x: bx, y: ROW_Y, w: bw, h: bosses.length * (bh + 6) });

    this.g = add(scene.add.graphics());
    // the frames and portraits sit under the live bars; the texts on top
    for (const c of this.cards) { layer.bringToTop(c.name); layer.bringToTop(c.hpT); layer.bringToTop(c.tag); for (const ic of c.icons) layer.bringToTop(ic); layer.bringToTop(c.more); layer.bringToTop(c.stamp); }
    for (const b of this.bosses) { for (const t of [b.name, b.pct, b.hpT, b.brkT, b.phaseT, b.more, ...b.icons]) layer.bringToTop(t); }
  }

  /** the screen rectangles the HUD covers: floating labels keep out of them */
  rects(): readonly Rect[] { return this.rectList; }

  /** the HUD's lowest edge above screen column x (labels and numbers stay below it) */
  floorAt(x: number): number {
    let y = TOP_H + 2;
    for (const r of this.rectList) if (x >= r.x && x <= r.x + r.w) y = Math.max(y, r.y + r.h);
    return y;
  }

  setSpeed(n: number) { this.speed = n; this.drawButtons(); }
  setPaused(p: boolean) { this.paused = p; this.btns[0]?.t.setText(p ? '▶' : '❚❚'); this.drawButtons(); }

  private drawButtons() {
    this.btns.forEach((b, i) => {
      const on = i === 0 ? this.paused : i === this.speed;
      const g = b.bg.clear();
      // steel plate; the active speed is a gold plate (the hub's button.primary), pause turns crimson
      if (on && i > 0) g.fillGradientStyle(0xfff2b8, 0xfff2b8, 0xa87522, 0xa87522, 1, 1, 1, 1);
      else if (on) g.fillGradientStyle(0xa03644, 0xa03644, 0x4a0f18, 0x4a0f18, 1, 1, 1, 1);
      else g.fillGradientStyle(0x5d677c, 0x5d677c, 0x252b3b, 0x252b3b, 1, 1, 1, 1);
      g.fillRoundedRect(b.x, b.y, b.w, b.h, 4);
      g.lineStyle(1, on && i > 0 ? 0x8a6526 : 0x6d5a32, 1).strokeRoundedRect(b.x - 0.5, b.y - 0.5, b.w + 1, b.h + 1, 4);
      b.t.setColor(on && i > 0 ? '#2a1704' : '#e9edf6');
    });
  }

  private card(u: Unit, x: number, y: number, w: number, side: 'p' | 'e'): Card {
    const s = this.scene, L = this.layer;
    const spar = this.mirror, k = this.k;
    const px = (n: number) => `${Math.round(n * k)}px`;
    const p = Math.round((spar ? 50 : 58) * k);
    const h = p + Math.round(26 * k);
    const frame = s.add.graphics();
    L.add(frame);
    const face = portrait(s, u, x + 5, y + 5, p, side === 'e');
    L.add(face);
    const ix = x + p + 11, iw = w - p - 16;
    const tagTxt = u.slot < 2 ? 'แนวหน้า' : 'แนวหลัง';
    const tag = s.add.text(x + 5 + p / 2, y + p + 7 + Math.round(8.5 * k), tagTxt, { fontFamily: FONT, fontSize: px(14), fontStyle: '600', color: u.slot < 2 ? '#ffd9a0' : '#b8e0ff' }).setOrigin(0.5);
    const label = u.name || CLASSES[u.defId]?.nameTh || u.defId;
    const name = s.add.text(ix, y + 2, label, { fontFamily: FONT, fontSize: px(spar ? 17 : 19), fontStyle: '600', color: '#ece6d6', stroke: '#04060e', strokeThickness: 2 });
    // long names ("Talren of the Vale") shrink to fit their column, then end in an ellipsis
    fitText(name, iw, Math.round((spar ? 17 : 19) * k), Math.round((spar ? 13 : 14) * k));
    const by = y + Math.round(28 * k), bh = Math.round(15 * k);
    const hpT = s.add.text(ix + iw / 2, by + bh / 2, '', { fontFamily: FONT, fontSize: px(14), fontStyle: '600', color: '#ffffff', stroke: '#04060e', strokeThickness: 3 }).setOrigin(0.5);
    const icons: Phaser.GameObjects.Image[] = [];
    const isz = Math.round(20 * k), per = Math.max(1, Math.floor((iw + 2) / (isz + 2)));
    for (let i = 0; i < per; i++) icons.push(s.add.image(ix + i * (isz + 2) + isz / 2, y + h - 2 - isz / 2, '__DEFAULT').setDisplaySize(isz, isz).setData('size', isz).setVisible(false));
    const more = s.add.text(ix + iw, y + h - 2 - isz / 2, '', { fontFamily: FONT, fontSize: px(13), fontStyle: '600', color: '#ece6d6', stroke: '#04060e', strokeThickness: 3 }).setOrigin(1, 0.5);
    const stamp = s.add.text(x + w / 2, y + h / 2, this.o.safe ? 'หมดแรง' : 'ล่วงลับ', { fontFamily: FONT, fontSize: px(spar ? 22 : 26), fontStyle: '600', color: this.o.safe ? '#9fc2c4' : '#ff6a6a', stroke: '#04060e', strokeThickness: 5 })
      .setOrigin(0.5).setAngle(-8).setVisible(false);
    L.add([tag, name, hpT, ...icons, more, stamp]);
    const c: Card = { u, x, y, w, h, p, side, frame, face, name, hpT, tag, stamp, icons, more, ghost: u.hp / u.maxHp, lastHp: u.hp, flashT: 0, flashCol: 0, dead: false, iconSig: '', hpS: '' };
    this.drawCardFrame(c);
    return c;
  }

  private drawCardFrame(c: Card) {
    const g = c.frame.clear();
    const team = c.side === 'e' ? CRIMSON_HI : GOLD;
    g.fillStyle(0x000000, 0.45).fillRoundedRect(c.x + 2, c.y + 3, c.w, c.h, 6);
    g.fillGradientStyle(NAVY2, NAVY2, NAVY, NAVY, 0.94, 0.94, 0.94, 0.94).fillRoundedRect(c.x, c.y, c.w, c.h, 6);
    g.lineStyle(1.5, team, c.dead ? 0.35 : 0.9).strokeRoundedRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1, 6);
    g.lineStyle(1, 0xffffff, 0.06).lineBetween(c.x + 6, c.y + 2, c.x + c.w - 6, c.y + 2);
    // portrait well with a rarity-coloured rim
    const r = c.u.rarity ?? 0;
    g.fillStyle(0x04060e, 1).fillRect(c.x + 4, c.y + 4, c.p + 2, c.p + 2);
    g.lineStyle(2, RARITY_COL[r] ?? 0xb9b4c4, c.dead ? 0.3 : 0.95).strokeRect(c.x + 4, c.y + 4, c.p + 2, c.p + 2);
    // row tag plate under the portrait
    const front = c.u.slot < 2;
    const th = Math.round(17 * this.k);
    g.fillStyle(front ? 0x3a2a12 : 0x13283a, 1).fillRoundedRect(c.x + 4, c.y + c.p + 7, c.p + 2, th, 3);
    g.lineStyle(1, front ? 0x8a6526 : 0x3a6a8a, 1).strokeRoundedRect(c.x + 4, c.y + c.p + 7, c.p + 2, th, 3);
  }

  private plate(u: Unit, x: number, y: number, w: number, h: number): BossPlate {
    const s = this.scene, L = this.layer;
    const frame = s.add.graphics();
    L.add(frame);
    const ps = h - 12;
    const face = portrait(s, u, x + 6, y + 6, ps, true);
    L.add(face);
    const def = ENEMIES[u.defId];
    const at = (def?.phases ?? []).map(p => p.at);
    const ix = x + ps + 16;
    const big = h >= 76;
    const name = s.add.text(ix, y + 2, def?.nameTh ?? u.name, { fontFamily: FONT, fontSize: big ? '21px' : '19px', fontStyle: '600', color: '#f6dc94', stroke: '#04060e', strokeThickness: 3 });
    // keep clear of the % at the right edge (a narrower plate beside the phone-size cards)
    fitText(name, x + w - 10 - 64 - ix, big ? 21 : 19, 15);
    const phaseT = s.add.text(ix + name.width + 10, y + (big ? 7 : 6), '', { fontFamily: FONT, fontSize: '15px', fontStyle: '600', color: '#ff8a7a', stroke: '#04060e', strokeThickness: 3 });
    const pct = s.add.text(x + w - 10, y + 3, '', { fontFamily: FONT, fontSize: big ? '20px' : '18px', fontStyle: '600', color: '#ece6d6', stroke: '#04060e', strokeThickness: 3 }).setOrigin(1, 0);
    const barY = y + (big ? 32 : 28), barH = big ? 18 : 15;
    const hpT = s.add.text(ix + (x + w - 10 - ix) / 2, barY + barH / 2, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '600', color: '#ffffff', stroke: '#04060e', strokeThickness: 3 }).setOrigin(0.5);
    const rowY = barY + barH + 5;
    const brkT = s.add.text(ix, rowY + 7, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '600', color: '#ffe9a0', stroke: '#04060e', strokeThickness: 3 }).setOrigin(0, 0.5);
    const icons: Phaser.GameObjects.Image[] = [];
    const isz = big ? 22 : 20;
    for (let i = 0; i < 6; i++) icons.push(s.add.image(x + w - 10 - isz / 2 - i * (isz + 3), rowY + isz / 2 - 3, '__DEFAULT').setDisplaySize(isz, isz).setData('size', isz).setVisible(false));
    const more = s.add.text(x + w - 10 - 6 * (isz + 3), rowY + 7, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '600', color: '#ece6d6', stroke: '#04060e', strokeThickness: 3 }).setOrigin(1, 0.5);
    L.add([name, phaseT, pct, hpT, brkT, ...icons, more]);
    const b: BossPlate = { u, x, y, w, h, at, name, pct, hpT, brkT, phaseT, face, icons, more, ghost: u.hp / u.maxHp, lastHp: u.hp, flashT: 0, iconSig: '', pctS: '', hpS: '', brkS: '', phS: '', frame, dead: false, plMax: 0 };
    this.drawPlateFrame(b);
    return b;
  }

  private drawPlateFrame(b: BossPlate) {
    const g = b.frame.clear();
    const ps = b.h - 12;
    g.fillStyle(0x000000, 0.45).fillRoundedRect(b.x + 2, b.y + 3, b.w, b.h, 6);
    g.fillGradientStyle(0x2a0c16, 0x2a0c16, NAVY, NAVY, 0.94, 0.94, 0.94, 0.94).fillRoundedRect(b.x, b.y, b.w, b.h, 6);
    g.lineStyle(1.5, GOLD, b.dead ? 0.35 : 0.9).strokeRoundedRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 6);
    g.lineStyle(1, CRIMSON_HI, 0.25).strokeRoundedRect(b.x + 3.5, b.y + 3.5, b.w - 7, b.h - 7, 4);
    g.fillStyle(0x04060e, 1).fillRect(b.x + 5, b.y + 5, ps + 2, ps + 2);
    g.lineStyle(2, CRIMSON_HI, b.dead ? 0.3 : 0.9).strokeRect(b.x + 5, b.y + 5, ps + 2, ps + 2);
  }

  /** statuses (banes) then buffs (boons), as icon keys, newest last */
  private iconsOf(u: Unit): string[] {
    const out: string[] = [];
    for (const st of u.statuses) { const d = STATUS_ICON[st.id]; out.push(iconTexture(this.scene, d?.[0] ?? 'spark', d?.[1] ?? 0xd0a0ff, false)); }
    for (const b of u.buffs ?? []) { const d = BUFF_ICON[b.id]; out.push(iconTexture(this.scene, d?.[0] ?? 'spark', d?.[1] ?? 0xfff2b0, true)); }
    return out;
  }

  private setIcons(list: Phaser.GameObjects.Image[], more: Phaser.GameObjects.Text, keys: string[], sig: string, prev: string): string {
    if (sig === prev) return prev;
    const shown = keys.length > list.length ? list.length - 1 : list.length;
    list.forEach((im, i) => {
      const size = im.getData('size') as number;
      if (i < keys.length && i < shown) im.setTexture(keys[i]).setDisplaySize(size, size).setVisible(true); else im.setVisible(false);
    });
    more.setText(keys.length > shown ? `+${keys.length - shown}` : '');
    return sig;
  }

  /** per frame: bars ease, numbers and icons refresh when they change */
  update(st: BattleState) {
    const g = this.g.clear();
    const now = this.scene.time.now, dt = Math.min(0.1, this.scene.game.loop.delta / 1000);
    // an arena fight counts down to its time limit (core/arena.ts); everything else counts up
    const t = st.pvp ? Math.max(0, Math.ceil(st.pvp.limit - st.time)) : Math.floor(st.time);
    const clk = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    if (clk !== this.clockS) { this.clockS = clk; this.clock.setText(`⏱ ${clk}`); }
    if (this.foes) {
      const n = st.units.filter(u => u.side === 'e' && u.alive && !u.minion).length;
      const s = `ศัตรู ${n}`;
      if (s !== this.foesS) { this.foesS = s; this.foes.setText(s); }
    }
    const byId = new Map(st.units.map(u => [u.id, u]));
    for (const c of this.cards) {
      const u = c.u = byId.get(c.u.id) ?? c.u;
      const dead = !u.alive;
      if (dead !== c.dead) {
        c.dead = dead;
        c.face.setTint(dead ? 0x4a4a52 : 0xffffff).setAlpha(dead ? 0.7 : 1);
        c.name.setAlpha(dead ? 0.5 : 1); c.tag.setAlpha(dead ? 0.4 : 1);
        c.stamp.setVisible(dead);
        this.drawCardFrame(c);
      }
      const pct = Math.max(0, u.hp / u.maxHp);
      if (u.hp < c.lastHp) { c.flashT = now + 220; c.flashCol = 0xff4a4a; }
      else if (u.hp > c.lastHp + u.maxHp * 0.02) { c.flashT = now + 260; c.flashCol = 0x7cf08a; }
      c.lastHp = u.hp;
      c.ghost = c.ghost > pct ? Math.max(pct, c.ghost - dt * 0.35) : pct;
      const k = this.mirror ? 1 : this.k;
      const ix = c.x + c.p + 11, iw = c.w - c.p - 16, by = c.y + Math.round(28 * k), bh = Math.round(15 * k);
      // HP: dark well, trailing damage, then the fill (green > amber > red), a cyan line for barrier
      g.fillStyle(0x04060e, 1).fillRoundedRect(ix - 1, by - 1, iw + 2, bh + 2, 3);
      g.fillStyle(0x2a1620, 1).fillRect(ix, by, iw, bh);
      if (!dead) {
        g.fillStyle(0xffe0c0, 0.75).fillRect(ix, by, Math.round(iw * c.ghost), bh);
        const col = pct > 0.5 ? 0x4fbf5c : pct > 0.25 ? 0xe0a830 : 0xd8403a;
        const hi = pct > 0.5 ? 0x8ee88a : pct > 0.25 ? 0xffd870 : 0xff8a70;
        const fw = Math.max(pct > 0 ? 1 : 0, Math.round(iw * pct));
        g.fillStyle(col, 1).fillRect(ix, by, fw, bh);
        g.fillStyle(hi, 0.55).fillRect(ix, by, fw, 4);
        if (u.barrier > 0) g.fillStyle(0x7ff3ff, 0.95).fillRect(ix, by + bh - 3, Math.min(iw, Math.ceil(iw * u.barrier / u.maxHp)), 3);
      }
      const hs = dead ? '' : `${u.hp}`;
      if (hs !== c.hpS) { c.hpS = hs; c.hpT.setText(hs); }
      // ultimate energy: gold, glowing and pulsing when ready
      const ey = by + bh + Math.round(4 * k), eh = Math.round(7 * k), ready = !dead && u.energy >= 100;
      g.fillStyle(0x04060e, 1).fillRoundedRect(ix - 1, ey - 1, iw + 2, eh + 2, 2);
      g.fillStyle(0x2a2414, 1).fillRect(ix, ey, iw, eh);
      if (!dead) {
        const pulse = 0.5 + 0.5 * Math.sin(now / 160);
        g.fillStyle(ready ? 0xfff2b0 : 0xc8962e, 1).fillRect(ix, ey, Math.round(iw * Math.min(100, u.energy) / 100), eh);
        if (ready) g.lineStyle(2, GOLD_HI, 0.5 + pulse * 0.5).strokeRoundedRect(ix - 2, ey - 2, iw + 4, eh + 4, 3);
      }
      // death's door: a red pulse around the card; hit / heal: a brief border flash
      if (!dead && u.deathsDoor) g.lineStyle(3, 0xff3040, 0.5 + 0.5 * Math.sin(now / 120)).strokeRoundedRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2, 7);
      else if (!dead && now < c.flashT) g.lineStyle(3, c.flashCol, (c.flashT - now) / 260).strokeRoundedRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2, 7);
      else if (ready) g.lineStyle(2, GOLD_HI, 0.35 + 0.35 * Math.sin(now / 160)).strokeRoundedRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2, 7);
      if (dead) g.fillStyle(0x04060e, 0.45).fillRoundedRect(c.x, c.y, c.w, c.h, 6);
      const keys = dead ? [] : this.iconsOf(u);
      c.iconSig = this.setIcons(c.icons, c.more, keys, keys.join(','), c.iconSig);
    }
    for (const b of this.bosses) {
      const u = b.u = byId.get(b.u.id) ?? b.u;
      const dead = !u.alive;
      if (dead !== b.dead) { b.dead = dead; b.face.setTint(dead ? 0x4a4a52 : 0xffffff).setAlpha(dead ? 0.6 : 1); b.name.setAlpha(dead ? 0.5 : 1); this.drawPlateFrame(b); }
      const pct = Math.max(0, u.hp / u.maxHp);
      if (u.hp < b.lastHp) b.flashT = now + 160;
      b.lastHp = u.hp;
      b.ghost = b.ghost > pct ? Math.max(pct, b.ghost - dt * 0.25) : pct;
      const big = b.h >= 76;
      const ix = b.x + b.h - 12 + 16, iw = b.x + b.w - 10 - ix, by = b.y + (big ? 32 : 28), bh = big ? 18 : 15;
      g.fillStyle(0x04060e, 1).fillRoundedRect(ix - 2, by - 2, iw + 4, bh + 4, 3);
      g.fillStyle(0x2a0c12, 1).fillRect(ix, by, iw, bh);
      g.fillStyle(0xffe0c0, 0.8).fillRect(ix, by, Math.round(iw * b.ghost), bh);
      const fw = Math.round(iw * pct);
      g.fillStyle(now < b.flashT ? 0xff7a7a : 0xc8263c, 1).fillRect(ix, by, fw, bh);
      g.fillStyle(0xff6a6a, 0.6).fillRect(ix, by, fw, Math.round(bh * 0.3));
      g.fillStyle(0x5a0a18, 0.6).fillRect(ix, by + bh - 3, fw, 3);
      if (u.barrier > 0) g.fillStyle(0x7ff3ff, 0.95).fillRect(ix, by, Math.min(iw, Math.ceil(iw * u.barrier / u.maxHp)), 3);
      // phase markers at the thresholds: gold diamonds still to come, dim once crossed
      const left = new Set((u.phases ?? []).map(p => p.at));
      let phase = '';
      for (const a of b.at) {
        const px = Math.round(ix + iw * a), pend = left.has(a);
        g.fillStyle(pend ? 0xfff0b0 : 0x6a5a40, 1).fillRect(px - 1, by - 2, 2, bh + 4);
        g.fillStyle(pend ? GOLD_HI : 0x4a4038, 1).fillPoints([new Phaser.Math.Vector2(px, by - 9), new Phaser.Math.Vector2(px + 5, by - 4), new Phaser.Math.Vector2(px, by + 1), new Phaser.Math.Vector2(px - 5, by - 4)], true);
        g.lineStyle(1, 0x04060e, 1).strokePoints([new Phaser.Math.Vector2(px, by - 9), new Phaser.Math.Vector2(px + 5, by - 4), new Phaser.Math.Vector2(px, by + 1), new Phaser.Math.Vector2(px - 5, by - 4)], true, true);
        if (!pend) phase = ENEMIES[u.defId]?.phases?.find(p => p.at === a)?.name ?? phase;
      }
      if (phase !== b.phS) { b.phS = phase; b.phaseT.setText(phase ? `• ${phase}` : ''); }
      const ps = dead ? 'ล้มแล้ว' : `${Math.ceil(pct * 100)}%`;
      if (ps !== b.pctS) { b.pctS = ps; b.pct.setText(ps); }
      const hs = dead ? '' : `${u.hp.toLocaleString('en-US')} / ${u.maxHp.toLocaleString('en-US')}`;
      if (hs !== b.hpS) { b.hpS = hs; b.hpT.setText(hs); }
      // break meter (control fills it; after a break it is locked and recovers), then the blood contract
      const ry = by + bh + 6, mw = Math.min(170, iw * 0.42), mh = 8;
      let label = '';
      if (!dead) {
        const locked = (u.brkLock ?? 0) > 0;
        g.fillStyle(0x04060e, 1).fillRoundedRect(ix + 74, ry - 1, mw + 2, mh + 2, 2);
        g.fillStyle(locked ? 0x2a2838 : 0x2a2414, 1).fillRect(ix + 75, ry, mw, mh);
        if (locked) {
          g.fillStyle(0x8a84a8, 1).fillRect(ix + 75, ry, Math.round(mw * (1 - (u.brkLock ?? 0) / (BREAK.sec + BREAK.lock))), mh);
          label = 'แตกแล้ว';
        } else {
          g.fillStyle(0xffd860, 1).fillRect(ix + 75, ry, Math.round(mw * Math.min(100, u.brk ?? 0) / 100), mh);
          label = 'เกราะร้าว';
        }
        // the blood contract: a pulsing crimson countdown right under the break meter, the same width (it used to sit
        // beside it, where the status icons leave no room on any plate width, so it never drew)
        if (u.pledge) {
          b.plMax = Math.max(b.plMax, u.pledge.time);
          const py = ry + mh + (big ? 3 : 2), ph = big ? 5 : 4, pulse = 0.5 + 0.5 * Math.sin(now / 110);
          g.fillStyle(0x04060e, 1).fillRoundedRect(ix + 74, py - 1, mw + 2, ph + 2, 2);
          g.fillStyle(0x3a0c14, 1).fillRect(ix + 75, py, mw, ph);
          g.fillStyle(0xff2a48, 0.7 + 0.3 * pulse).fillRect(ix + 75, py, Math.round(mw * Math.min(1, u.pledge.time / Math.max(1, b.plMax))), ph);
          g.lineStyle(1, 0xff2a48, 0.25 + 0.35 * pulse).strokeRoundedRect(ix + 73.5, py - 1.5, mw + 3, ph + 3, 2);
          label = 'สัญญาเลือด';
        } else b.plMax = 0;
      }
      if (label !== b.brkS) {
        b.brkS = label; b.brkT.setText(label).setScale(1);
        b.brkT.setScale(Math.min(1, 70 / Math.max(1, b.brkT.width))); // the meters start 75 px in
        b.brkT.setColor(label === 'แตกแล้ว' ? '#b8b0d8' : label === 'สัญญาเลือด' ? '#ff8a9a' : '#ffe9a0');
      }
      const keys = dead ? [] : this.iconsOf(u);
      b.iconSig = this.setIcons(b.icons, b.more, keys, keys.join(','), b.iconSig);
    }
  }
}
