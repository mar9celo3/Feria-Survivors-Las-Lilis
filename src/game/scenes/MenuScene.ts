import Phaser from 'phaser';
import { EventBus } from '../managers/EventBus';
import { SaveManager } from '../managers/SaveManager';

interface AmbientWalker {
  sprite: Phaser.GameObjects.Image;
  texPrefix: string;
  vx: number;
  baseY: number;
  phase: number;
}

export class MenuScene extends Phaser.Scene {
  private groundTile!: Phaser.GameObjects.TileSprite;
  private stallSprite!: Phaser.GameObjects.Image;
  private marceloSprite!: Phaser.GameObjects.Image;
  private liliSprite!: Phaser.GameObjects.Image;
  private walkers: AmbientWalker[] = [];
  private timeAcc = 0;
  private unsubStall?: () => void;
  private unsubStart?: () => void;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    this.walkers = [];
    this.timeAcc = 0;

    const worldW = 1600;
    const worldH = 1000;
    this.cameras.main.setBounds(0, 0, worldW, worldH);

    // Viewport-sized scroll-synced cobblestone street (5x faster Canvas2D perf)
    this.groundTile = this.add
      .tileSprite(0, 0, this.scale.width + 64, this.scale.height + 64, 'tile_street')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      if (this.groundTile && this.groundTile.active) {
        this.groundTile.setSize(gameSize.width + 64, gameSize.height + 64);
      }
    };
    this.scale.on('resize', onResize);

    // Harbor/Valparaíso hillside strip at top
    const topStrip = this.add.graphics().setDepth(1);
    topStrip.fillStyle(0x1b3347, 1);
    topStrip.fillRect(0, 0, worldW, 130);
    topStrip.fillStyle(0x284735, 1);
    topStrip.fillRect(0, 95, worldW, 45);
    topStrip.fillStyle(0x525d56, 1);
    topStrip.fillRect(0, 135, worldW, 14);

    // Colorful Valparaíso houses along northern hillside
    for (let x = 60; x < worldW; x += 110) {
      const idx = Math.floor(x / 110) % 4;
      this.add.image(x, 82, `prop_valpo_house_${idx}`).setScale(1.45).setDepth(2);
    }

    // Yellow dashed central feria aisle markings
    const laneGfx = this.add.graphics().setDepth(1);
    laneGfx.fillStyle(0xf2b705, 0.38);
    for (let x = 40; x < worldW; x += 90) {
      laneGfx.fillRect(x, 505, 48, 8);
    }

    // Neighboring feria stalls framing Avenida Argentina
    const stallStyles = ['red', 'blue', 'yellow', 'teal'];
    for (let i = 0; i < 10; i++) {
      const sx = 120 + i * 150;
      if (Math.abs(sx - worldW / 2) < 175) continue;
      this.add
        .image(sx, 285, `prop_stall_${stallStyles[i % 4]}`)
        .setScale(1.7)
        .setDepth(4);
      this.add
        .image(sx + 30, 720, `prop_stall_${stallStyles[(i + 2) % 4]}`)
        .setScale(1.7)
        .setDepth(8);
    }

    // Crates & produce accents
    this.add.image(worldW / 2 - 205, 360, 'prop_crates').setScale(1.6).setDepth(5);
    this.add.image(worldW / 2 + 205, 360, 'prop_crates').setScale(1.6).setDepth(5);
    this.add.image(worldW / 2 + 370, 585, 'prop_truck').setScale(1.55).setDepth(7);

    // Central evolving Las Lilis Stall!
    const stallLv = SaveManager.getStallLevel();
    this.stallSprite = this.add
      .image(worldW / 2, 320, `stall_lilis_${stallLv}`)
      .setScale(1.85)
      .setDepth(5);

    // Marcelo & Lili proudly standing in front of Las Lilis stall
    this.marceloSprite = this.add
      .image(worldW / 2 - 64, 425, 'marcelo_0')
      .setScale(2.5)
      .setDepth(6);
    this.liliSprite = this.add
      .image(worldW / 2 + 64, 425, 'lili_0')
      .setScale(2.5)
      .setDepth(6);

    // Ambient bustling shoppers & seagulls walking past
    const ambientTypes = [
      'enemy_cliente_apurado',
      'enemy_casero_desesperado',
      'enemy_perro_callejero',
      'enemy_gaviota_ladrona',
      'enemy_nino_corredor',
    ];
    for (let i = 0; i < 14; i++) {
      const texPrefix = ambientTypes[i % ambientTypes.length];
      const goRight = i % 2 === 0;
      const y = 495 + (i % 4) * 44;
      const x = Phaser.Math.Between(120, worldW - 120);
      const sprite = this.add
        .image(x, y, `${texPrefix}_0`)
        .setScale(1.9)
        .setFlipX(!goRight)
        .setDepth(6 + (i % 2));
      this.walkers.push({
        sprite,
        texPrefix,
        vx: (goRight ? 1 : -1) * Phaser.Math.Between(36, 76),
        baseY: y,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Center camera around Las Lilis stall
    this.cameras.main.centerOn(worldW / 2, 435);

    // React to Stall Evolution updates from the Upgrade Shop
    this.unsubStall = EventBus.on('ui:stall-updated', (lv) => {
      if (this.stallSprite && this.stallSprite.active) {
        this.stallSprite.setTexture(`stall_lilis_${Math.min(5, Math.max(1, lv))}`);
      }
    });

    this.unsubStart = EventBus.on('ui:start-run', ({ characterId }) => {
      this.scene.start('GameScene', { characterId });
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
      this.unsubStall?.();
      this.unsubStart?.();
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.timeAcc += dt;

    // Gentle camera tour sway around Las Lilis
    const camX = 800 + Math.sin(this.timeAcc * 0.3) * 85;
    const camY = 435 + Math.cos(this.timeAcc * 0.22) * 18;
    this.cameras.main.centerOn(camX, camY);
    this.groundTile.tilePositionX = this.cameras.main.scrollX;
    this.groundTile.tilePositionY = this.cameras.main.scrollY;

    // Marcelo & Lili cheerful idle animation
    const frame = Math.floor(this.timeAcc * 3.5) % 4;
    this.marceloSprite.setTexture(`marcelo_${frame}`);
    this.liliSprite.setTexture(`lili_${(frame + 2) % 4}`);
    this.marceloSprite.y = 425 + Math.sin(this.timeAcc * 4) * 2.5;
    this.liliSprite.y = 425 + Math.cos(this.timeAcc * 4) * 2.5;

    // Ambient feria shoppers
    const walkFrame = Math.floor(this.timeAcc * 5) % 2;
    for (const w of this.walkers) {
      w.sprite.x += w.vx * dt;
      w.sprite.y = w.baseY + Math.sin(this.timeAcc * 6 + w.phase) * 2;
      w.sprite.setTexture(`${w.texPrefix}_${walkFrame}`);
      if (w.sprite.x > 1640) w.sprite.x = -40;
      if (w.sprite.x < -40) w.sprite.x = 1640;
    }
  }
}
