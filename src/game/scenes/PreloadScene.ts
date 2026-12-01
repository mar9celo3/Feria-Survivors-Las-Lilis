import Phaser from 'phaser';
import { generateAllPixelTextures } from '../graphics/PixelArtGenerator';
import { SaveManager } from '../managers/SaveManager';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  create(): void {
    generateAllPixelTextures(this);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const charId = SaveManager.getData().lastCharacter;
      this.scene.start('GameScene', { characterId: charId });
    } else {
      this.scene.start('MenuScene');
    }
  }
}
