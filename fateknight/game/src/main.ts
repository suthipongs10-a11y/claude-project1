import Phaser from 'phaser';
import '@fontsource/kanit/thai-400.css';
import '@fontsource/kanit/latin-400.css';
import '@fontsource/kanit/thai-600.css';
import '@fontsource/kanit/latin-600.css';
import { BootScene } from './scenes/BootScene';
import { BattleScene } from './scenes/BattleScene';
import { HubScene } from './scenes/HubScene';
import { SummonScene } from './scenes/SummonScene';
import { App } from './ui/app';
import './ui/pwa'; // home-screen app: safe areas, compact landscape layout (after ui.css so its overrides win)
import { bootCloud } from './net';

async function start() {
  const cloud = bootCloud(); // no-op unless an online server is configured (src/net/index.ts)
  // make sure the Thai/Latin UI font is ready before any Text is rasterised
  try {
    await Promise.all([
      document.fonts.load('400 20px Kanit', 'อัศวิน Knight 0123'),
      document.fonts.load('600 20px Kanit', 'อัศวิน Knight 0123'),
    ]);
  } catch { /* fall back to system font */ }
  await cloud;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 1280,
    height: 720,
    backgroundColor: '#0b0a10',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, HubScene, BattleScene, SummonScene],
  });
  (window as unknown as { __fk: Phaser.Game }).__fk = game;
  game.events.once('assets-ready', () => new App(game).start());
}

start();
