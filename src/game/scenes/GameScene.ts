import Phaser from 'phaser';
import {
  BOSSES,
  CHARACTERS,
  DEFEAT_MESSAGES,
  PASSIVES,
  VICTORY_MESSAGES,
  WEAPONS,
} from '../data/catalog';
import { AudioManager } from '../managers/AudioManager';
import { DropManager } from '../managers/DropManager';
import { EnemyManager, type ActiveEnemy } from '../managers/EnemyManager';
import { EventBus } from '../managers/EventBus';
import { PlayerController, type ObstacleRect } from '../managers/PlayerController';
import { SaveManager } from '../managers/SaveManager';
import { WeaponManager } from '../managers/WeaponManager';
import {
  calculateRunCoins,
  computeEffectiveStats,
  generateLevelUpChoices,
  rollChestReward,
  xpForLevel,
} from '../rules';
import type {
  ActivePassiveState,
  ActiveWeaponState,
  BossId,
  CharacterId,
  ChestRarity,
  ChestReward,
  EffectiveStats,
  HUDState,
  LevelUpOption,
  PassiveId,
  RunSummary,
  WeaponId,
} from '../types';

interface RingFx {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

interface ParticleFx {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

interface DamageNum {
  active: boolean;
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
}

const WORLD_W = 2400;
const WORLD_H = 2400;

export class GameScene extends Phaser.Scene {
  private characterId: CharacterId = 'marcelo';
  private player!: PlayerController;
  private enemyMgr!: EnemyManager;
  private weaponMgr!: WeaponManager;
  private dropMgr!: DropManager;
  private obstacles: ObstacleRect[] = [];

  private weapons: ActiveWeaponState[] = [];
  private passives: ActivePassiveState[] = [];
  private stats!: EffectiveStats;

  private elapsedSeconds = 0;
  private level = 1;
  private xp = 0;
  private xpToNext = 18;
  private kills = 0;
  private tomatoKills = 0;
  private cumbiaKills = 0;
  private bossesDefeated = 0;
  private chestsOpened = 0;
  private coinsCollected = 0;
  private specialCooldown = 0;
  private cumbiaCharge = 35; // Start partially charged so player experiences Cumbia early!
  private cumbiaTimer = 0;
  private cumbiaWaveAcc = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private paused = false;
  private gameEnded = false;
  private deathDelay = 0;
  private nextEventTime = 50;
  private hudAcc = 0;
  private bannerId = 0;
  private currentBanner: HUDState['banner'] = null;
  private bannerTimer = 0;
  private stallLevel = 1;

  private groundTile!: Phaser.GameObjects.TileSprite;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private cumbiaDimOverlay!: Phaser.GameObjects.Rectangle;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private cumbiaSpeakers: Phaser.GameObjects.Image[] = [];
  private cumbiaNotes: { sprite: Phaser.GameObjects.Image; vx: number; vy: number; life: number }[] = [];
  private rings: RingFx[] = [];
  private particles: ParticleFx[] = [];
  private damageNums: DamageNum[] = [];
  private pendingChestReward: ChestReward | null = null;
  private unsubs: (() => void)[] = [];
  private keyHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { characterId?: CharacterId }): void {
    const save = SaveManager.getData();
    this.characterId = data?.characterId || save.lastCharacter || 'marcelo';
    SaveManager.setLastCharacter(this.characterId);
  }

  create(): void {
    this.resetRunState();
    this.buildAvenidaArgentinaWorld();

    // Initialize managers
    this.player = new PlayerController(this, this.characterId, 1200, 1220, this.stats.maxHp);
    this.enemyMgr = new EnemyManager(this);
    this.weaponMgr = new WeaponManager(this);
    this.dropMgr = new DropManager(this);

    // Pooled visual effects
    this.fxGfx = this.add.graphics().setDepth(15);
    this.cumbiaDimOverlay = this.add
      .rectangle(0, 0, 2600, 2600, 0x160728, 0)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(13);

    this.cumbiaSpeakers = [];
    for (let i = 0; i < 4; i++) {
      this.cumbiaSpeakers.push(
        this.add.image(-9999, -9999, 'fx_speaker').setScale(1.8).setVisible(false).setDepth(16),
      );
    }
    this.cumbiaNotes = [];
    for (let i = 0; i < 20; i++) {
      this.cumbiaNotes.push({
        sprite: this.add.image(-9999, -9999, 'fx_note').setScale(1.5).setVisible(false).setDepth(16),
        vx: 0,
        vy: 0,
        life: 0,
      });
    }

    this.rings = Array.from({ length: 32 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      maxRadius: 80,
      color: 0xffffff,
      life: 0,
      maxLife: 0.3,
    }));

    this.particles = Array.from({ length: 140 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: 0xffffff,
      life: 0,
      maxLife: 0.4,
    }));

    this.damageNums = Array.from({ length: 42 }, () => ({
      active: false,
      text: this.add
        .text(-9999, -9999, '', {
          fontFamily: '"Chakra Petch", monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#0b100d',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(20),
      vy: -42,
      life: 0,
    }));

    // Smooth camera follow
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.player.sprite, true, 0.14, 0.14);
    this.cameras.main.centerOn(this.player.x, this.player.y);

    // Spawn a friendly opening group so action begins within 3 seconds
    this.enemyMgr.spawnWaveBurst(6, 'cliente_apurado', this.player.x, this.player.y, 0);

    // Wire EventBus listeners
    this.wireEvents();

    // Start music & announce opening
    AudioManager.unlock();
    AudioManager.startMusic();
    this.showBanner('¡DOMINGO EN AV. ARGENTINA!', 'Defiende el puesto Las Lilis', 'gold', 3.2);
    this.emitHud();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
  }

  private resetRunState(): void {
    const save = SaveManager.getData();
    const char = CHARACTERS[this.characterId];
    this.stallLevel = SaveManager.getStallLevel();
    this.weapons = [{ id: char.startingWeapon, level: 1, evolved: false }];
    this.passives = [];
    this.stats = computeEffectiveStats(this.characterId, save.upgrades, this.passives);
    SaveManager.discoverWeapon(char.startingWeapon);

    this.elapsedSeconds = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = xpForLevel(1);
    this.kills = 0;
    this.tomatoKills = 0;
    this.cumbiaKills = 0;
    this.bossesDefeated = 0;
    this.chestsOpened = 0;
    this.coinsCollected = 0;
    this.specialCooldown = 0;
    this.cumbiaCharge = 35;
    this.cumbiaTimer = 0;
    this.cumbiaWaveAcc = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.paused = false;
    this.gameEnded = false;
    this.deathDelay = 0;
    this.nextEventTime = 50;
    this.hudAcc = 0;
    this.currentBanner = null;
    this.bannerTimer = 0;
    this.pendingChestReward = null;
    this.obstacles = [];
  }

  private buildAvenidaArgentinaWorld(): void {
    // 1. Viewport-sized scroll-synced Cobblestone Feria Street Surface (high FPS on mobile & Canvas2D)
    this.groundTile = this.add
      .tileSprite(0, 0, this.scale.width + 64, this.scale.height + 64, 'tile_street')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      if (this.groundTile && this.groundTile.active) {
        this.groundTile.setSize(gameSize.width + 64, gameSize.height + 64);
      }
    };
    this.scale.on('resize', this.resizeHandler);

    // 2. Northern Valparaíso Hillside & Colorful Houses
    const borderGfx = this.add.graphics().setDepth(1);
    borderGfx.fillStyle(0x1b3347, 1);
    borderGfx.fillRect(0, 0, WORLD_W, 130);
    borderGfx.fillStyle(0x2d4f3a, 1);
    borderGfx.fillRect(0, 95, WORLD_W, 45);
    borderGfx.fillStyle(0x56615a, 1);
    borderGfx.fillRect(0, 134, WORLD_W, 14);

    // Southern Valparaíso Harbor Edge
    borderGfx.fillStyle(0x133c55, 1);
    borderGfx.fillRect(0, WORLD_H - 54, WORLD_W, 54);
    borderGfx.fillStyle(0x2c6e91, 0.6);
    borderGfx.fillRect(0, WORLD_H - 44, WORLD_W, 8);

    // Yellow Avenida Argentina lane stripes
    borderGfx.fillStyle(0xd4a84f, 0.32);
    for (let x = 100; x < WORLD_W - 100; x += 110) {
      borderGfx.fillRect(x, 1218, 56, 8);
      borderGfx.fillRect(x, 680, 56, 6);
      borderGfx.fillRect(x, 1740, 56, 6);
    }

    for (let x = 70; x < WORLD_W - 60; x += 112) {
      const idx = Math.floor(x / 112) % 4;
      this.add.image(x, 82, `prop_valpo_house_${idx}`).setScale(1.4).setDepth(2);
    }

    // 3. Central Iconic Las Lilis Stall (north of player spawn plaza)
    const lilisX = 1200;
    const lilisY = 1070;
    this.add.image(lilisX, lilisY, `stall_lilis_${this.stallLevel}`).setScale(1.6).setDepth(6);
    this.obstacles.push({ x: lilisX - 96, y: lilisY - 38, w: 192, h: 72 });

    // 4. Organized Market Aisles (tactical solid obstacles, generous spacing so no passage is ever blocked)
    const stallStyles = ['red', 'blue', 'yellow', 'teal'];
    const rowYs = [420, 880, 1480, 1980];
    let idx = 0;
    for (const ry of rowYs) {
      for (let rx = 280; rx <= WORLD_W - 280; rx += 360) {
        // Keep central Las Lilis plaza wide open
        if (Math.hypot(rx - 1200, ry - 1160) < 330) continue;
        const style = stallStyles[idx % 4];
        idx++;
        this.add.image(rx, ry, `prop_stall_${style}`).setScale(1.5).setDepth(5 + Math.floor(ry * 0.01));
        this.obstacles.push({ x: rx - 56, y: ry - 26, w: 112, h: 52 });
      }
    }

    // Crate clusters & supply trucks in outer sectors
    const crateSpots = [
      [520, 650], [1860, 650], [640, 1220], [1760, 1220],
      [480, 1740], [1920, 1740], [920, 1740], [1480, 1740],
    ];
    for (const [cx, cy] of crateSpots) {
      this.add.image(cx, cy, 'prop_crates').setScale(1.45).setDepth(5 + Math.floor(cy * 0.01));
      this.obstacles.push({ x: cx - 28, y: cy - 20, w: 56, h: 40 });
    }

    const truckSpots = [
      [280, 1220],
      [2120, 1220],
      [1200, 300],
      [1200, 2140],
    ];
    for (const [tx, ty] of truckSpots) {
      this.add.image(tx, ty, 'prop_truck').setScale(1.5).setDepth(5 + Math.floor(ty * 0.01));
      this.obstacles.push({ x: tx - 72, y: ty - 30, w: 144, h: 60 });
    }
  }

  private wireEvents(): void {
    this.unsubs.push(
      EventBus.on('input:joystick', ({ x, y }) => {
        this.player?.setJoystick(x, y);
      }),
      EventBus.on('input:special', () => {
        if (!this.paused && !this.gameEnded) this.triggerSpecial();
      }),
      EventBus.on('input:cumbia', () => {
        if (!this.paused && !this.gameEnded) this.triggerCumbiaUltimate();
      }),
      EventBus.on('ui:choose-levelup', (option) => {
        this.applyLevelUpOption(option);
      }),
      EventBus.on('ui:close-chest', () => {
        this.applyPendingChestAndResume();
      }),
      EventBus.on('ui:toggle-pause', (forceState) => {
        if (this.gameEnded) return;
        const next = forceState === undefined ? !this.paused : forceState;
        this.setPaused(next);
      }),
      EventBus.on('ui:return-menu', () => {
        AudioManager.stopMusicLoop();
        this.scene.start('MenuScene');
      }),
      EventBus.on('ui:start-run', ({ characterId }) => {
        this.scene.restart({ characterId });
      }),
    );

    this.keyHandler = (e: KeyboardEvent) => {
      if (this.gameEnded) return;
      if (e.code === 'Space' && !this.paused) {
        e.preventDefault();
        this.triggerSpecial();
      } else if ((e.code === 'KeyQ' || e.code === 'KeyE') && !this.paused) {
        e.preventDefault();
        this.triggerCumbiaUltimate();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.pendingChestReward) return;
        e.preventDefault();
        this.setPaused(!this.paused);
      }
    };
    window.addEventListener('keydown', this.keyHandler);
  }

  private cleanup(): void {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = undefined;
    }
    if (this.resizeHandler) {
      this.scale.off('resize', this.resizeHandler);
      this.resizeHandler = undefined;
    }
    this.player?.destroy();
  }

  private setPaused(next: boolean): void {
    this.paused = next;
    if (next) {
      this.player.clearInputs();
      AudioManager.stopMusicLoop();
    } else {
      AudioManager.startMusic();
    }
    EventBus.emit('game:paused', next);
  }

  private showBanner(text: string, subtext: string | undefined, tone: 'gold' | 'red' | 'green' | 'purple', duration = 2.8): void {
    this.bannerId++;
    this.currentBanner = { text, subtext, tone, id: this.bannerId };
    this.bannerTimer = duration;
    this.emitHud();
  }

  private addTrauma(amount: number): void {
    if (!SaveManager.getData().settings.screenShake) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  private spawnRing(x: number, y: number, maxRadius: number, color: number, maxLife = 0.34): void {
    const slot = this.rings.find((r) => !r.active) || this.rings[0];
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 12;
    slot.maxRadius = maxRadius;
    slot.color = color;
    slot.life = maxLife;
    slot.maxLife = maxLife;
  }

  private spawnParticles(x: number, y: number, color: number, count = 8, speed = 150): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.size = Phaser.Math.Between(3, 6);
      p.color = color;
      p.life = 0.25 + Math.random() * 0.22;
      p.maxLife = p.life;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnDamageNum(x: number, y: number, amount: number, isCrit: boolean, isPlayer = false): void {
    if (!SaveManager.getData().settings.damageNumbers) return;
    const slot = this.damageNums.find((d) => !d.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0.55;
    slot.vy = isCrit ? -68 : -48;
    slot.text
      .setText(isPlayer ? `-${amount}` : `${amount}`)
      .setColor(isPlayer ? '#ff5252' : isCrit ? '#ffeb3b' : '#ffffff')
      .setFontSize(isCrit ? '19px' : '14px')
      .setPosition(x + Phaser.Math.Between(-8, 8), y - 14)
      .setAlpha(1)
      .setVisible(true);
  }

  private triggerSpecial(): void {
    if (this.specialCooldown > 0) return;
    const char = CHARACTERS[this.characterId];
    this.specialCooldown = char.specialCooldown * this.stats.skillCooldownMult;
    this.player.pulseSquash(1.28, 0.78);
    AudioManager.playSfx('special');
    this.addTrauma(0.5);
    this.hitstopTimer = 0.05;

    const power = 110 * this.stats.damageMult * this.stats.skillPowerMult;
    const radius = 250 * this.stats.areaMult;

    if (this.characterId === 'marcelo') {
      // ¡OFERTA IMPERDIBLE!: pulls nearby enemies inward, then explodes veggies radially!
      this.showBanner('¡OFERTA IMPERDIBLE!', 'Explosión masiva de verduras frescas', 'gold', 2.4);
      this.spawnRing(this.player.x, this.player.y, radius, 0xf2b705, 0.45);
      this.spawnRing(this.player.x, this.player.y, radius * 0.65, 0xe53935, 0.32);
      this.spawnParticles(this.player.x, this.player.y, 0x43a047, 16, 260);
      this.spawnParticles(this.player.x, this.player.y, 0xe53935, 16, 260);

      for (const e of this.enemyMgr.enemies) {
        if (!e.active || e.dying) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= radius) {
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          // Pull slightly then blast outward
          this.enemyMgr.damageEnemy(e, Math.round(power), nx, ny, 280, (killed) => this.handleEnemyKill(killed));
        }
      }
    } else {
      // Lili: ¡CASERITOS, A COMPRAR!: sweeping shopping-bag wave + heavy slow + bonus coins!
      this.showBanner('¡CASERITOS, A COMPRAR!', 'Oleada de bolsas ralentizadoras', 'green', 2.4);
      this.spawnRing(this.player.x, this.player.y, radius * 1.15, 0x29b6f6, 0.5);
      this.spawnRing(this.player.x, this.player.y, radius * 0.75, 0xf2b705, 0.35);
      this.spawnParticles(this.player.x, this.player.y, 0x29b6f6, 24, 240);

      for (const e of this.enemyMgr.enemies) {
        if (!e.active || e.dying) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= radius * 1.15) {
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          this.enemyMgr.damageEnemy(
            e,
            Math.round(power * 0.85),
            nx,
            ny,
            240,
            (killed) => {
              this.handleEnemyKill(killed);
              this.dropMgr.spawnCoin(killed.x, killed.y, 2);
            },
            { slow: 5.0, freeze: 1.2 },
          );
        }
      }
    }
    this.emitHud();
  }

  private triggerCumbiaUltimate(): void {
    if (this.cumbiaCharge < 100 || this.cumbiaTimer > 0) return;
    this.cumbiaCharge = 0;
    this.cumbiaTimer = 4.6;
    this.cumbiaWaveAcc = 0;
    this.hitstopTimer = 0.07;
    this.addTrauma(0.75);
    AudioManager.triggerCumbiaBoost(5000);
    this.showBanner('¡CUMBIA A TODO VOLUMEN!', 'Onda musical arrasadora en la feria', 'purple', 3.4);

    // Burst musical notes outward
    for (const n of this.cumbiaNotes) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 140 + Math.random() * 190;
      n.vx = Math.cos(ang) * spd;
      n.vy = Math.sin(ang) * spd;
      n.life = 1.4 + Math.random() * 1.0;
      n.sprite.setPosition(this.player.x, this.player.y).setVisible(true).setAlpha(1);
    }
    this.emitHud();
  }

  private updateCumbiaUltimate(dt: number): void {
    if (this.cumbiaTimer <= 0) {
      if (this.cumbiaDimOverlay.alpha > 0) {
        this.cumbiaDimOverlay.setAlpha(Math.max(0, this.cumbiaDimOverlay.alpha - dt * 1.2));
      }
      for (const sp of this.cumbiaSpeakers) sp.setVisible(false);
      return;
    }

    this.cumbiaTimer = Math.max(0, this.cumbiaTimer - dt);
    this.cumbiaDimOverlay.setPosition(this.cameras.main.width / 2, this.cameras.main.height / 2);
    this.cumbiaDimOverlay.setAlpha(0.28 + Math.sin(this.elapsedSeconds * 14) * 0.06);

    // Orbit 4 boomboxes around player
    for (let i = 0; i < this.cumbiaSpeakers.length; i++) {
      const ang = this.elapsedSeconds * 3.8 + (Math.PI * 2 * i) / 4;
      const r = 74 + Math.sin(this.elapsedSeconds * 16 + i) * 8;
      this.cumbiaSpeakers[i]
        .setPosition(this.player.x + Math.cos(ang) * r, this.player.y + Math.sin(ang) * r)
        .setScale(1.75 + Math.sin(this.elapsedSeconds * 18) * 0.2)
        .setVisible(true);
    }

    // Emit colorful shockwaves every 0.72s that paralyze & blast the whole screen!
    this.cumbiaWaveAcc -= dt;
    if (this.cumbiaWaveAcc <= 0) {
      this.cumbiaWaveAcc = 0.72;
      const waveColors = [0xff4081, 0xffeb3b, 0x00e5ff, 0x76ff03];
      const col = waveColors[Math.floor(this.elapsedSeconds * 3) % waveColors.length];
      this.spawnRing(this.player.x, this.player.y, 460 * this.stats.areaMult, col, 0.55);
      this.addTrauma(0.28);

      const pulseDmg = Math.round(115 * this.stats.damageMult * this.stats.skillPowerMult);
      const waveR = 460 * this.stats.areaMult;
      for (const e of this.enemyMgr.enemies) {
        if (!e.active || e.dying) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d <= waveR) {
          // Bosses take meaningful chunk damage without dying instantaneously
          const dmg = e.isBoss ? Math.min(Math.round(e.maxHp * 0.075), pulseDmg * 2) : pulseDmg;
          this.enemyMgr.damageEnemy(
            e,
            dmg,
            dx / (d || 1),
            dy / (d || 1),
            130,
            (killed) => this.handleEnemyKill(killed, false, 'cumbia'),
            { freeze: 0.9 },
          );
        }
      }
    }

    // Animate musical notes
    for (const n of this.cumbiaNotes) {
      if (n.life <= 0) {
        if (this.cumbiaTimer > 0.6) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 120 + Math.random() * 170;
          n.vx = Math.cos(ang) * spd;
          n.vy = Math.sin(ang) * spd;
          n.life = 1.0;
          n.sprite.setPosition(this.player.x, this.player.y).setVisible(true).setAlpha(1);
        } else {
          n.sprite.setVisible(false);
        }
        continue;
      }
      n.life -= dt;
      n.sprite.x += n.vx * dt;
      n.sprite.y += n.vy * dt;
      n.sprite.setAlpha(Math.max(0, n.life));
    }
  }

  private triggerRandomFeriaEvent(): void {
    const roll = Math.floor(Math.random() * 4);
    if (roll === 0) {
      // ¡OFERTA DE TOMATES! Tomato rain damages enemies all around
      this.showBanner('¡OFERTA DE TOMATES!', 'Lluvia de tomates a $500 el kilo', 'red', 3.0);
      for (let i = 0; i < 9; i++) {
        const rx = this.player.x + Phaser.Math.Between(-280, 280);
        const ry = this.player.y + Phaser.Math.Between(-200, 200);
        this.spawnRing(rx, ry, 66, 0xe53935, 0.4);
        this.spawnParticles(rx, ry, 0xe53935, 8, 170);
        for (const e of this.enemyMgr.enemies) {
          if (!e.active || e.dying) continue;
          if (Math.hypot(e.x - rx, e.y - ry) <= 75) {
            this.enemyMgr.damageEnemy(e, Math.round(45 * this.stats.damageMult), 0, 0, 80, (k) =>
              this.handleEnemyKill(k, false, 'tomate'),
            );
          }
        }
      }
      AudioManager.playSfx('explosion');
    } else if (roll === 1) {
      // ¡CAMIÓN DE MONEDAS! Drops glittering coins & a magnet nearby
      this.showBanner('¡CAMIÓN DE ABASTECIMIENTO!', '¡Recoge las monedas de feria!', 'gold', 3.0);
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        const r = 120 + (i % 3) * 45;
        this.dropMgr.spawnCoin(this.player.x + Math.cos(ang) * r, this.player.y + Math.sin(ang) * r, 3);
      }
      this.dropMgr.spawnMagnet(this.player.x + 110, this.player.y);
      AudioManager.playSfx('coin');
    } else if (roll === 2) {
      // ¡BANDADA DE GAVIOTAS!
      this.showBanner('¡BANDADA DE GAVIOTAS!', '¡Cuidado con tus monedas, caserito!', 'gold', 2.8);
      this.enemyMgr.spawnWaveBurst(8, 'gaviota_ladrona', this.player.x, this.player.y, this.elapsedSeconds);
      AudioManager.playSfx('seagull');
    } else {
      // ¡OLA DE CLIENTES!
      this.showBanner('¡OLA DE CLIENTES!', '¡Llegó la micro repleta a la feria!', 'red', 2.8);
      this.enemyMgr.spawnWaveBurst(12, 'cliente_apurado', this.player.x, this.player.y, this.elapsedSeconds);
    }
  }

  private handleEnemyKill(enemy: ActiveEnemy, _fromPoison = false, weaponTag?: WeaponId | 'cumbia'): void {
    this.kills++;
    if (weaponTag === 'tomate') this.tomatoKills++;
    if (weaponTag === 'cumbia') this.cumbiaKills++;

    // Charge Cumbia Ultimate
    this.cumbiaCharge = Math.min(100, this.cumbiaCharge + (enemy.isBoss ? 25 : enemy.isElite ? 8 : 1.55) * this.stats.cumbiaChargeMult);

    this.spawnParticles(enemy.x, enemy.y, enemy.isBoss ? 0xf2b705 : 0x8bc34a, enemy.isBoss ? 26 : 7, enemy.isBoss ? 260 : 140);

    if (enemy.isBoss && enemy.bossId) {
      this.bossesDefeated++;
      const bDef = BOSSES[enemy.bossId];
      this.hitstopTimer = 0.08;
      this.addTrauma(0.75);
      this.dropMgr.spawnChest(enemy.x, enemy.y, 'legendario', true);
      for (let i = 0; i < 8; i++) {
        this.dropMgr.spawnCoin(enemy.x + Phaser.Math.Between(-35, 35), enemy.y + Phaser.Math.Between(-35, 35), Math.round(bDef.coinReward / 12));
      }
      this.showBanner(`¡${bDef.name.toUpperCase()} DERROTADO!`, '¡Recoge el Cofre Legendario!', 'gold', 3.6);
      if (bDef.isFinalBoss) {
        this.showBanner('¡MODO SUPERVIVENCIA INFINITA!', '¡Venciste al Rey del Regateo! Sigue rompiendo tu récord.', 'purple', 4.5);
      }
      return;
    }

    if (enemy.isElite) {
      this.dropMgr.spawnChest(enemy.x, enemy.y, 'epico', false);
      this.dropMgr.spawnXp(enemy.x, enemy.y, enemy.xpValue);
      return;
    }

    this.dropMgr.spawnXp(enemy.x, enemy.y, enemy.xpValue);
    if (Math.random() < enemy.coinChance * this.stats.chestLuck) {
      this.dropMgr.spawnCoin(enemy.x, enemy.y, 2);
    }
    const bonusRoll = Math.random();
    if (bonusRoll < 0.014 * this.stats.chestLuck) {
      this.dropMgr.spawnEmpanada(enemy.x, enemy.y);
    } else if (bonusRoll < 0.019 * this.stats.chestLuck) {
      this.dropMgr.spawnMagnet(enemy.x, enemy.y);
    }
  }

  private gainXp(rawAmount: number): void {
    AudioManager.playSfx('xp');
    this.xp += Math.round(rawAmount * this.stats.xpMult);
    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = xpForLevel(this.level);
      this.openLevelUpModal();
    }
  }

  private openLevelUpModal(): void {
    this.paused = true;
    this.player.clearInputs();
    AudioManager.playSfx('levelup');
    const options = generateLevelUpChoices(this.weapons, this.passives, 3);
    EventBus.emit('game:levelup', options);
    this.emitHud();
  }

  private applyLevelUpOption(option: LevelUpOption): void {
    if (option.kind === 'weapon_new') {
      const id = option.id as WeaponId;
      this.weapons.push({ id, level: 1, evolved: false });
      SaveManager.discoverWeapon(id);
      this.showBanner('¡NUEVA ARMA!', WEAPONS[id].name, 'green', 2.2);
    } else if (option.kind === 'weapon_upgrade') {
      const w = this.weapons.find((item) => item.id === option.id);
      if (w) w.level = Math.min(WEAPONS[w.id].maxLevel, w.level + 1);
    } else if (option.kind === 'passive_new') {
      const id = option.id as PassiveId;
      this.passives.push({ id, level: 1 });
      SaveManager.discoverPassive(id);
    } else if (option.kind === 'passive_upgrade') {
      const p = this.passives.find((item) => item.id === option.id);
      if (p) p.level = Math.min(PASSIVES[p.id].maxLevel, p.level + 1);
    } else if (option.kind === 'bonus_heal') {
      this.player.heal(Math.round(this.stats.maxHp * 0.35));
    } else if (option.kind === 'bonus_coins') {
      this.coinsCollected += 45;
    }

    this.recomputeStats();
    this.paused = false;
    this.emitHud();
  }

  private openChest(_rarity: ChestRarity, guaranteedEvo: boolean): void {
    this.paused = true;
    this.player.clearInputs();
    this.chestsOpened++;
    AudioManager.playSfx('chest');
    const reward = rollChestReward(this.weapons, this.passives, this.stats.chestLuck, guaranteedEvo);
    this.pendingChestReward = reward;
    EventBus.emit('game:chest', reward);
  }

  private applyPendingChestAndResume(): void {
    const reward = this.pendingChestReward;
    this.pendingChestReward = null;
    if (reward) {
      this.coinsCollected += Math.round(reward.coins * this.stats.coinMult);
      for (const item of reward.items) {
        if (item.kind === 'evolution') {
          const w = this.weapons.find((x) => x.id === item.id);
          if (w) {
            w.evolved = true;
            SaveManager.discoverEvolution(w.id);
            this.showBanner('¡EVOLUCIÓN DESBLOQUEADA!', WEAPONS[w.id].evolvedName, 'gold', 3.4);
          }
        } else if (item.kind === 'weapon_upgrade') {
          const w = this.weapons.find((x) => x.id === item.id);
          if (w) w.level = Math.min(WEAPONS[w.id].maxLevel, w.level + 1);
        } else if (item.kind === 'passive_upgrade') {
          const p = this.passives.find((x) => x.id === item.id);
          if (p) p.level = Math.min(PASSIVES[p.id].maxLevel, p.level + 1);
        } else if (item.kind === 'coins') {
          this.coinsCollected += 40;
        }
      }
      this.recomputeStats();
    }
    this.paused = false;
    this.emitHud();
  }

  private recomputeStats(): void {
    const save = SaveManager.getData();
    this.stats = computeEffectiveStats(this.characterId, save.upgrades, this.passives);
    this.player.syncMaxHp(this.stats.maxHp);
  }

  private finishRun(victory: boolean): void {
    this.gameEnded = true;
    this.paused = true;
    this.player.clearInputs();
    AudioManager.stopMusicLoop();
    AudioManager.playSfx('gameover');

    const { bonusCoins, totalCoins } = calculateRunCoins({
      elapsedSeconds: this.elapsedSeconds,
      kills: this.kills,
      bossesDefeated: this.bossesDefeated,
      chestsOpened: this.chestsOpened,
      coinsCollected: this.coinsCollected,
      coinMult: this.stats.coinMult,
    });

    const { isNewBestTime, newAchievements } = SaveManager.recordRunEnd({
      characterId: this.characterId,
      elapsedSeconds: this.elapsedSeconds,
      kills: this.kills,
      level: this.level,
      bossesDefeated: this.bossesDefeated,
      totalCoinsAwarded: totalCoins,
      tomatoKills: this.tomatoKills,
      cumbiaKills: this.cumbiaKills,
    });

    const pool = victory ? VICTORY_MESSAGES : DEFEAT_MESSAGES;
    const msg = pool[Math.floor(Math.random() * pool.length)];

    const summary: RunSummary = {
      characterId: this.characterId,
      victory,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      kills: this.kills,
      level: this.level,
      bossesDefeated: this.bossesDefeated,
      chestsOpened: this.chestsOpened,
      coinsCollected: this.coinsCollected,
      bonusCoins,
      totalCoinsAwarded: totalCoins,
      isNewBestTime,
      bestTimeSeconds: SaveManager.getData().stats.bestTimeSeconds,
      defeatMessage: msg,
      weapons: this.weapons.map((w) => ({ ...w })),
      newAchievements,
      tomatoKills: this.tomatoKills,
      cumbiaKills: this.cumbiaKills,
    };

    EventBus.emit('game:gameover', summary);
  }

  private emitHud(): void {
    const char = CHARACTERS[this.characterId];
    const boss = this.enemyMgr.getActiveBoss();
    const bossDef = boss?.bossId ? BOSSES[boss.bossId] : null;

    EventBus.emit('hud:update', {
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      elapsedSeconds: this.elapsedSeconds,
      kills: this.kills,
      coins: this.coinsCollected,
      characterId: this.characterId,
      weapons: this.weapons.map((w) => ({ ...w })),
      passives: this.passives.map((p) => ({ ...p })),
      specialCooldown: this.specialCooldown,
      specialMaxCooldown: char.specialCooldown * this.stats.skillCooldownMult,
      cumbiaCharge: Math.min(100, Math.round(this.cumbiaCharge)),
      cumbiaActive: this.cumbiaTimer > 0,
      activeBoss:
        boss && bossDef
          ? {
              id: bossDef.id,
              name: bossDef.name,
              title: bossDef.title,
              hp: Math.max(0, Math.ceil(boss.hp)),
              maxHp: boss.maxHp,
              phase: boss.bossPhase,
            }
          : null,
      banner: this.currentBanner,
      infiniteMode: this.elapsedSeconds >= 1200,
      stallLevel: this.stallLevel,
    });
  }

  update(_time: number, delta: number): void {
    const rawDt = Math.min(delta / 1000, 0.05);

    // Camera shake decays in real dt
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - rawDt * 1.9);
      const shake = this.trauma * this.trauma * 10;
      this.cameras.main.setFollowOffset(
        (Math.random() * 2 - 1) * shake,
        (Math.random() * 2 - 1) * shake,
      );
    } else {
      this.cameras.main.setFollowOffset(0, 0);
    }

    // Sync viewport-sized ground tile to camera scroll
    if (this.groundTile && this.groundTile.active) {
      this.groundTile.tilePositionX = this.cameras.main.scrollX;
      this.groundTile.tilePositionY = this.cameras.main.scrollY;
    }

    if (this.paused) return;

    // Brief 0.55s beat on defeat before showing Game Over modal
    if (this.player.dead) {
      this.deathDelay -= rawDt;
      if (this.deathDelay <= 0 && !this.gameEnded) {
        this.finishRun(false);
      }
      return;
    }

    // Sim-level hitstop freezes gameplay physics briefly on heavy impacts while rendering FX
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this.renderPooledFx(rawDt);
      return;
    }

    const dt = rawDt;
    this.elapsedSeconds += dt;
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);

    // Passive slow Cumbia charge over time
    if (this.cumbiaTimer <= 0 && this.cumbiaCharge < 100) {
      this.cumbiaCharge = Math.min(100, this.cumbiaCharge + dt * 1.15 * this.stats.cumbiaChargeMult);
    }

    // Random Feria Events every ~55s
    if (this.elapsedSeconds >= this.nextEventTime) {
      this.nextEventTime += 55;
      this.triggerRandomFeriaEvent();
    }

    // Live achievement check: 2 min survival
    if (this.elapsedSeconds >= 120 && SaveManager.unlockAchievementLive('primer_dia')) {
      EventBus.emit('game:achievement', 'primer_dia');
    }

    // Banner decay
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.currentBanner = null;
      }
    }

    // 1. Update Player
    this.player.update(dt, this.stats, WORLD_W, WORLD_H, this.obstacles);

    // 2. Update Cumbia Ultimate
    this.updateCumbiaUltimate(dt);

    // 3. Update Weapons & Projectiles
    this.weaponMgr.update(
      dt,
      this.player.x,
      this.player.y,
      this.player.facingX,
      this.player.facingY,
      this.weapons,
      this.stats,
      this.enemyMgr,
      {
        onHitEnemy: (enemy, damage, isCrit, weaponId, kx, ky, kForce, status) => {
          AudioManager.playSfx('hit');
          this.spawnDamageNum(enemy.x, enemy.y, damage, isCrit);
          this.enemyMgr.damageEnemy(
            enemy,
            damage,
            kx,
            ky,
            kForce,
            (killed) => this.handleEnemyKill(killed, false, weaponId),
            status,
          );
        },
        onExplosionFx: (x, y, radius, color) => {
          this.spawnRing(x, y, radius, color, 0.28);
          this.spawnParticles(x, y, color, 10, 180);
        },
      },
    );

    // 4. Update Enemies & Bosses
    this.enemyMgr.update(dt, this.elapsedSeconds, this.player.x, this.player.y, {
      onPlayerHit: (rawDmg, fromX, fromY, applySlow) => {
        const dealt = this.player.takeDamage(rawDmg, this.stats.armor, fromX, fromY);
        if (dealt > 0) {
          AudioManager.playSfx('hurt');
          this.addTrauma(0.42);
          this.spawnDamageNum(this.player.x, this.player.y, dealt, false, true);
          this.spawnParticles(this.player.x, this.player.y, 0xff5252, 8, 160);
          if (applySlow) this.player.applySlow(1.8);
          if (this.player.dead) {
            this.deathDelay = 0.55;
            this.addTrauma(0.8);
          }
          this.emitHud();
        }
      },
      onBossSpawn: (bossId: BossId) => {
        const def = BOSSES[bossId];
        this.showBanner('¡JEFE EN CAMINO!', `${def.name} — ${def.title}`, 'red', 3.6);
        this.addTrauma(0.5);
      },
      onEliteSpawn: () => {
        this.showBanner('¡ENEMIGO ÉLITE EN LA FERIA!', 'Derrótalo para conseguir un Cofre', 'gold', 2.6);
      },
      onEnemyKill: (killed, fromPoison) => {
        this.handleEnemyKill(killed, fromPoison);
      },
      onStealCoin: (gx, gy) => {
        // Mischievous Valparaíso seagull swipes a nearby crystal or 1 coin
        if (!this.dropMgr.stealNearestXp(gx, gy, 90) && this.coinsCollected > 0) {
          this.coinsCollected = Math.max(0, this.coinsCollected - 1);
        }
      },
    });

    // 5. Update Pickups & Chests
    this.dropMgr.update(dt, this.player.x, this.player.y, this.stats.pickupRange, {
      onXp: (amount) => this.gainXp(amount),
      onCoin: (amount) => {
        AudioManager.playSfx('coin');
        this.coinsCollected += Math.max(1, Math.round(amount * this.stats.coinMult));
      },
      onHeal: (amount) => {
        AudioManager.playSfx('buy');
        this.player.heal(amount);
        this.spawnParticles(this.player.x, this.player.y, 0x69f0ae, 10, 120);
      },
      onMagnet: () => {
        AudioManager.playSfx('chest');
        this.dropMgr.magnetizeAllXp();
        this.showBanner('¡IMÁN DE FERIA!', 'Recogiendo toda la experiencia', 'green', 1.8);
      },
      onChest: (rarity, guaranteedEvo) => {
        this.openChest(rarity, guaranteedEvo);
      },
    });

    // 6. Render Pooled FX & Damage Numbers
    this.renderPooledFx(dt);

    // 7. Throttled HUD updates (~10Hz) so React never reconciles at 60Hz
    this.hudAcc += dt;
    if (this.hudAcc >= 0.1) {
      this.hudAcc = 0;
      this.emitHud();
    }
  }

  private renderPooledFx(dt: number): void {
    this.fxGfx.clear();

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = 12 + (r.maxRadius - 12) * t;
      const alpha = (1 - t) * 0.85;
      this.fxGfx.lineStyle(4 * (1 - t) + 1.5, r.color, alpha);
      this.fxGfx.strokeCircle(r.x, r.y, r.radius);
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-5 * dt);
      p.vy *= Math.exp(-5 * dt);
      const alpha = p.life / p.maxLife;
      this.fxGfx.fillStyle(p.color, alpha);
      this.fxGfx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }

    for (const d of this.damageNums) {
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        d.text.setVisible(false);
        continue;
      }
      d.text.y += d.vy * dt;
      d.vy *= 0.94;
      d.text.setAlpha(Math.min(1, d.life * 2.2));
    }
  }
}
