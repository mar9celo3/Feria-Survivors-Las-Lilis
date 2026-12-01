import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PreloadScene } from './scenes/PreloadScene';

export function createFeriaGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    // Phaser.CANVAS guarantees razor-sharp 16-bit pixel art and 60fps on both
    // mid-range Android devices and CPU-rendered Chromium environments without SwiftShader stalls.
    type: Phaser.CANVAS,
    parent,
    width: parent.clientWidth || window.innerWidth,
    height: parent.clientHeight || window.innerHeight,
    backgroundColor: '#121814',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, PreloadScene, MenuScene, GameScene],
  });
}
