import Phaser from 'phaser';
import manifest from '../../public/assets/sprites.json';
import plK001 from './pl_k001.json';
import { GLOW_KEYS, Vfx } from './Vfx';
import { KIT_FILES } from './FxKit';

export interface SheetMeta {
  file: string;
  cell: number;
  pivot: [number, number];
  /** contact: frame the action lands on (the scene aligns it with the engine's strike); air: airborne frames;
   *  walk only: stride = sheet px covered per cycle, plant = foot-strike frames, hz = cadence range (cycles/s) */
  anims: Record<string, { row: number; frames: number; fps: number; contact?: number; air?: number[]; stride?: number; plant?: number[]; hz?: [number, number] }>;
}
export const SPRITES = manifest as unknown as Record<string, SheetMeta>;
// Art test (?pl=1): show the PixelLab-made Aldric in place of the code-drawn K001 sheet, to compare in real fights.
// Presentation only. Remove with src/scenes/pl_k001.json and public/assets/sprites/pl_k001.webp when decided.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('pl') === '1') {
  SPRITES['knight_k001_base'] = { file: 'sprites/pl_k001.webp', ...(plK001 as unknown as Omit<SheetMeta, 'file'>) };
}

const LOOP = new Set(['idle', 'walk', 'victory', 'fall']);

const BATTLE_BG = ['battle_hall', 'battle_deep', 'battle_top', 'battle_throne', 'fx_clouds', 'fx_mist'];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 200, height / 2, 0, 8, 0x7ff3ff).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 404, 12).setStrokeStyle(2, 0x3a3648);
    this.load.on('progress', (p: number) => (bar.width = 400 * p));
    for (const [key, m] of Object.entries(SPRITES)) {
      this.load.spritesheet(key, `assets/${m.file}`, { frameWidth: m.cell, frameHeight: m.cell });
    }
    for (const k of GLOW_KEYS) this.load.image(`g_${k}`, `assets/glow/${k}.png`);
    for (const k of ['mc_knight', 'mc_crown', 'mc_foe', 'mc_boss']) this.load.image(`g_${k}`, `assets/glow/${k}.png`);
    this.load.spritesheet('dmgfont', 'assets/ui/dmgfont.png', { frameWidth: 12, frameHeight: 13 });
    // painted family FX kits: whatever assets/vfx/kits/kits.json lists (art/vfx_kit.py); missing parts are procedural.
    // (The earlier one-off painted ultimates in assets/vfx are no longer referenced, so they are not loaded.)
    for (const [key, url] of KIT_FILES) this.load.image(key, url);
    this.load.image('bg_woods', 'assets/bg/bg_whispering_woods.png');
    for (const k of BATTLE_BG) this.load.image(k, `assets/bg/${k}.webp`);
    // the summoning temple is the owner's illustration under /ui-art (absolute: served from its own host)
    this.load.image('bg_summon', '/ui-art/bg_summon_temple.webp');
  }

  create() {
    Vfx.prepareTextures(this);
    for (const [key] of KIT_FILES) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const k of ['mc_knight', 'mc_crown', 'mc_foe', 'mc_boss']) this.textures.get(`g_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const k of BATTLE_BG) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (this.textures.exists('bg_summon')) this.textures.get('bg_summon').setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const [key, m] of Object.entries(SPRITES)) {
      const cols = Math.max(...Object.values(m.anims).map(a => a.frames));
      for (const [name, a] of Object.entries(m.anims)) {
        const start = a.row * cols;
        this.anims.create({
          key: `${key}:${name}`,
          frames: this.anims.generateFrameNumbers(key, { start, end: start + a.frames - 1 }),
          frameRate: a.fps,
          repeat: LOOP.has(name) ? -1 : 0,
        });
      }
    }
    this.game.events.emit('assets-ready');
  }
}
