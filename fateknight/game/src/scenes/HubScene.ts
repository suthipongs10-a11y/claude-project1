import Phaser from 'phaser';
import { SLOT_POS } from '../core/battle';
import { SPRITES } from './BootScene';

/** Backdrop behind the Citadel / tower map UI: the forest with the current formation idling. */
export interface HubInit { party: { slot: number; sprite: string }[] }

export class HubScene extends Phaser.Scene {
  private party: HubInit['party'] = [];

  constructor() {
    super('hub');
  }

  init(data: HubInit) {
    this.party = data?.party ?? [];
  }

  create() {
    const cam = this.cameras.main;
    cam.setZoom(2);
    cam.centerOn(320, 180);
    this.add.image(0, 0, 'bg_woods').setOrigin(0).setDepth(-1000);
    const g = this.add.graphics().setDepth(-10);
    for (const m of this.party) {
      const [x, y] = SLOT_POS[m.slot];
      const meta = SPRITES[m.sprite];
      g.fillStyle(0x000000, 0.35).fillEllipse(x + 60, y, 22, 6);
      const s = this.add.sprite(x + 60, y, m.sprite, 0).setOrigin(meta.pivot[0] / meta.cell, meta.pivot[1] / meta.cell).setScale(1 / (meta.res ?? 1)).setDepth(y);
      s.play({ key: `${m.sprite}:idle`, startFrame: m.slot % 3 });
    }
    // drifting soul motes
    if (this.textures.exists('x_mote')) {
      this.add.particles(0, 0, 'x_mote', {
        x: { min: 0, max: 640 }, y: { min: 180, max: 340 }, lifespan: 4000, speedY: { min: -12, max: -4 }, speedX: { min: -4, max: 4 },
        scale: { start: 0.6, end: 0 }, alpha: { start: 0.8, end: 0 }, tint: [0x7ff3ff, 0xfff2b0], frequency: 260, blendMode: Phaser.BlendModes.ADD,
      }).setDepth(500);
    }
  }
}
