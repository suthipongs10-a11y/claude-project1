import Phaser from 'phaser';
import manifest from '../../public/assets/sprites.json';
import creatures from '../../public/assets/creatures.json';
import { GLOW_KEYS, Vfx } from './Vfx';
import { CRISP_FILES } from './CrispTex';
import { SIG_FILES } from './sig/tex';
import { isCoreSheet, packFrames, registerAnims, sheetUrl } from './sheets';

export interface SheetMeta {
  file: string;
  cell: number;
  pivot: [number, number];
  /** contact: frame the action lands on (the scene aligns it with the engine's strike); air: airborne frames;
   *  walk only: stride = sheet px covered per cycle, plant = foot-strike frames, hz = cadence range (cycles/s) */
  /** packed high detail sheet: px per world px, sheet size (scenes/sheets.ts) */
  res?: number; size?: [number, number]; /** head over feet, world px */ tall?: number;
  anims: Record<string, { row: number; frames: number; fps: number; at?: [number, number, number, number, number, number]; each?: [number, number, number, number, number, number][]; contact?: number; air?: number[]; stride?: number; plant?: number[]; hz?: [number, number] }>;
  /** 3/4 facing sheets (front `f`, back `b`), loaded on demand as `<key>@f` / `<key>@b` (scenes/sheets.ts, docs/ISO_FACINGS.md) */
  faces?: Partial<Record<'f' | 'b', Omit<SheetMeta, 'faces'> & { yaw: number; tilt: number }>>;
}
/** every sheet: units, effects, and the summoner family's creatures / legends (their own manifest, scenes/Creatures.ts) */
export const SPRITES = { ...manifest, ...creatures } as unknown as Record<string, SheetMeta>;

const BATTLE_BG = ['battle_hall', 'battle_deep', 'battle_top', 'battle_throne', 'battle_arena', 'battle_colosseum', 'fx_clouds', 'fx_mist'];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 200, height / 2, 0, 8, 0x7ff3ff).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 404, 12).setStrokeStyle(2, 0x3a3648);
    this.load.on('progress', (p: number) => (bar.width = 400 * p));
    // only the always-needed sheets; unit sheets load per scene (scenes/sheets.ts)
    for (const [key, m] of Object.entries(SPRITES)) {
      if (isCoreSheet(key) && m.size) this.load.image(key, sheetUrl(m.file)); // packed: its frames are cut in create()
      else if (isCoreSheet(key)) this.load.spritesheet(key, sheetUrl(m.file), { frameWidth: m.cell, frameHeight: m.cell });
    }
    for (const k of GLOW_KEYS) this.load.image(`g_${k}`, `assets/glow/${k}.png`);
    for (const k of ['mc_knight', 'mc_crown', 'mc_foe', 'mc_boss']) this.load.image(`g_${k}`, `assets/glow/${k}.png`);
    this.load.spritesheet('dmgfont', 'assets/ui/dmgfont.png', { frameWidth: 12, frameHeight: 13 });
    // painted family FX kits load per fight, only the families in it (FxKit.loadKits from the battle scenes' preload)
    // painted aura / crisp FX pieces: whatever assets/vfx/aura/aura.json lists (art/vfx_aura.py); the rest are drawn by code
    for (const [key, url] of CRISP_FILES) this.load.image(key, url);
    for (const [key, url] of SIG_FILES) this.load.image(key, url);
    this.load.image('bg_woods', 'assets/bg/bg_whispering_woods.png');
    for (const k of BATTLE_BG) this.load.image(k, `assets/bg/${k}.webp`);
    // the summoning temple is the owner's illustration under /ui-art (absolute: served from its own host)
    this.load.image('bg_summon', '/ui-art/bg_summon_temple.webp');
  }

  create() {
    Vfx.prepareTextures(this);
    for (const k of ['mc_knight', 'mc_crown', 'mc_foe', 'mc_boss']) this.textures.get(`g_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const k of BATTLE_BG) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (this.textures.exists('bg_summon')) this.textures.get('bg_summon').setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const [key, m] of Object.entries(SPRITES)) {
      if (!this.textures.exists(key)) continue;
      if (m.size && isCoreSheet(key)) packFrames(this.textures.get(key), m);
      registerAnims(this.game, key);
    }
    this.game.events.emit('assets-ready');
  }
}
