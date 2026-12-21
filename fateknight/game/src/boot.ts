import Phaser from 'phaser';
import { uiFontReady } from './ui/font';
import { BootScene } from './scenes/BootScene';
import { BattleScene } from './scenes/BattleScene';
import { IsoBattleScene } from './scenes/IsoBattleScene';
import { HubScene } from './scenes/HubScene';
import { SummonScene } from './scenes/SummonScene';
import { App } from './ui/app';
import './ui/pwa'; // home-screen app: safe areas, compact landscape layout (after ui.css so its overrides win)
import { apiRoot, bootCloud } from './net';
import { installErrorBox } from './errorBox';
import { installArtVer } from './artVer';
import { keepRunningInBackground } from './background';
import { showTitle } from './ui/titleScreen';
import { installScreenHooks } from './i18n';

installErrorBox();
installScreenHooks(Phaser.GameObjects.Text.prototype); // English: text from the rules and the server is translated as it is shown
installArtVer(); // before any image or texture is requested

async function start() {
  // หน้าแรก: the key art covers the page from the first frame while the game connects and loads under it.
  // Test links (any query in a tester build, or ?notitle) go straight in, as before.
  const q = location.search;
  const title = showTitle({ online: !!apiRoot(), skip: /[?&]notitle\b/.test(q) || (__TESTER__ && q.length > 1 && !/[?&]title\b/.test(q)),
    facebook: __TESTER__ ? new URLSearchParams(q).get('fb') ?? undefined : undefined, // test builds only: try the button with any link
  });
  const cloud = bootCloud(); // no-op unless an online server is configured (src/net/index.ts)
  // make sure the Thai/Latin UI font is ready before any Text is rasterised
  try {
    await uiFontReady();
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
    scene: [BootScene, HubScene, BattleScene, SummonScene, IsoBattleScene],
  });
  // the game handle for tests: tester builds and builds without a server only (a player's server build exposes none)
  if (__TESTER__ || !apiRoot()) (window as unknown as { __fk: Phaser.Game }).__fk = game;
  keepRunningInBackground(game); // a hidden tab keeps fighting and climbing (src/background.ts)
  game.events.once('assets-ready', () => {
    new App(game).start();
    title.ready();
    // "บัญชี / Google": the profile-and-account window opens once the hub is on screen
    void title.entered.then(r => { if (r.openAccount) setTimeout(() => document.querySelector<HTMLElement>('.pf-btn')?.click(), 600); });
  });
}

start();
