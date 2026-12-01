import Phaser from 'phaser';
import { BOSS_ORDER, BOSSES, ENEMIES } from '../data/catalog';
import { getWaveConfig } from '../rules';
import type { BossId, EnemyId } from '../types';
import { AudioManager } from './AudioManager';

export interface ActiveEnemy {
  active: boolean;
  dying: boolean;
  deathTimer: number;
  isBoss: boolean;
  isElite: boolean;
  id: EnemyId;
  bossId?: BossId;
  bossPhase: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  xpValue: number;
  coinChance: number;
  hitFlash: number;
  slowTimer: number;
  freezeTimer: number;
  poisonTimer: number;
  poisonDps: number;
  poisonTickAcc: number;
  aiTimer: number;
  aiState: 'normal' | 'telegraph' | 'charge' | 'recover';
  chargeDirX: number;
  chargeDirY: number;
  animPhase: number;
  sprite: Phaser.GameObjects.Image;
}

export interface EnemyProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  sprite: Phaser.GameObjects.Image;
}

const MAX_ENEMIES = 165;
const MAX_ENEMY_PROJ = 48;

export class EnemyManager {
  private scene: Phaser.Scene;
  public enemies: ActiveEnemy[] = [];
  public enemyProjectiles: EnemyProjectile[] = [];
  private telegraphGfx: Phaser.GameObjects.Graphics;
  private spawnAccMs = 0;
  private nextEliteTime = 75; // First elite mini-boss at 1:15 for exciting early chest!
  private spawnedBosses = new Set<BossId>();
  private frameCounter = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.telegraphGfx = scene.add.graphics().setDepth(4);

    for (let i = 0; i < MAX_ENEMIES; i++) {
      const sprite = scene.add.image(-9999, -9999, 'enemy_cliente_apurado_0').setVisible(false).setDepth(9);
      this.enemies.push({
        active: false,
        dying: false,
        deathTimer: 0,
        isBoss: false,
        isElite: false,
        id: 'cliente_apurado',
        bossPhase: 1,
        x: -9999,
        y: -9999,
        vx: 0,
        vy: 0,
        knockVx: 0,
        knockVy: 0,
        hp: 10,
        maxHp: 10,
        speed: 80,
        damage: 8,
        radius: 14,
        xpValue: 5,
        coinChance: 0.15,
        hitFlash: 0,
        slowTimer: 0,
        freezeTimer: 0,
        poisonTimer: 0,
        poisonDps: 0,
        poisonTickAcc: 0,
        aiTimer: 0,
        aiState: 'normal',
        chargeDirX: 1,
        chargeDirY: 0,
        animPhase: Math.random() * 6,
        sprite,
      });
    }

    for (let i = 0; i < MAX_ENEMY_PROJ; i++) {
      const sprite = scene.add.image(-9999, -9999, 'enemy_proj_crate').setVisible(false).setDepth(12);
      this.enemyProjectiles.push({
        active: false,
        x: -9999,
        y: -9999,
        vx: 0,
        vy: 0,
        damage: 10,
        life: 0,
        sprite,
      });
    }
  }

  getActiveCount(): number {
    let c = 0;
    for (const e of this.enemies) {
      if (e.active && !e.dying) c++;
    }
    return c;
  }

  getActiveBoss(): ActiveEnemy | null {
    for (const e of this.enemies) {
      if (e.active && !e.dying && e.isBoss) return e;
    }
    return null;
  }

  findNearest(x: number, y: number, maxRange = 540, exclude?: Set<ActiveEnemy>): ActiveEnemy | null {
    let best: ActiveEnemy | null = null;
    let bestDistSq = maxRange * maxRange;
    for (const e of this.enemies) {
      if (!e.active || e.dying) continue;
      if (exclude && exclude.has(e)) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = e;
      }
    }
    return best;
  }

  spawnWaveBurst(count: number, enemyId: EnemyId, px: number, py: number, elapsedSeconds: number): void {
    const wave = getWaveConfig(elapsedSeconds);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const dist = Phaser.Math.Between(360, 500);
      this.spawnNormal(enemyId, px + Math.cos(angle) * dist, py + Math.sin(angle) * dist, wave.hpMultiplier, wave.speedMultiplier, false);
    }
  }

  spawnNormal(
    id: EnemyId,
    x: number,
    y: number,
    hpMult: number,
    speedMult: number,
    isElite: boolean,
  ): ActiveEnemy | null {
    const slot = this.enemies.find((e) => !e.active);
    if (!slot) return null;

    const def = ENEMIES[id];
    slot.active = true;
    slot.dying = false;
    slot.deathTimer = 0;
    slot.isBoss = false;
    slot.isElite = isElite;
    slot.id = id;
    slot.bossId = undefined;
    slot.bossPhase = 1;
    slot.x = Phaser.Math.Clamp(x, 80, 2320);
    slot.y = Phaser.Math.Clamp(y, 165, 2320);
    slot.vx = 0;
    slot.vy = 0;
    slot.knockVx = 0;
    slot.knockVy = 0;
    slot.maxHp = Math.round(def.hp * hpMult * (isElite ? 4.5 : 1));
    slot.hp = slot.maxHp;
    slot.speed = def.speed * speedMult * (isElite ? 1.08 : 1);
    slot.damage = Math.round(def.damage * (isElite ? 1.35 : 1));
    slot.radius = def.radius * (isElite ? 1.35 : 1);
    slot.xpValue = def.xpValue * (isElite ? 4 : 1);
    slot.coinChance = isElite ? 1.0 : def.coinChance;
    slot.hitFlash = 0;
    slot.slowTimer = 0;
    slot.freezeTimer = 0;
    slot.poisonTimer = 0;
    slot.poisonDps = 0;
    slot.poisonTickAcc = 0;
    slot.aiTimer = 1.2 + Math.random() * 1.4;
    slot.aiState = 'normal';
    slot.animPhase = Math.random() * 10;

    slot.sprite
      .setTexture(`enemy_${id}_0`)
      .setPosition(slot.x, slot.y)
      .setScale(isElite ? 2.45 : 1.9)
      .setAlpha(1)
      .setRotation(0)
      .setVisible(true);

    return slot;
  }

  spawnBoss(bossId: BossId, px: number, py: number, elapsedSeconds: number): ActiveEnemy | null {
    let slot = this.enemies.find((e) => !e.active);
    if (!slot) {
      slot = this.enemies.find((e) => !e.isBoss && !e.isElite) || this.enemies[0];
    }
    const def = BOSSES[bossId];
    const angle = Math.random() * Math.PI * 2;
    const dist = 420;
    const scaleMult = elapsedSeconds > 1250 ? 1 + (elapsedSeconds - 1200) / 360 : 1;

    slot.active = true;
    slot.dying = false;
    slot.deathTimer = 0;
    slot.isBoss = true;
    slot.isElite = false;
    slot.id = 'carro_carga';
    slot.bossId = bossId;
    slot.bossPhase = 1;
    slot.x = Phaser.Math.Clamp(px + Math.cos(angle) * dist, 140, 2260);
    slot.y = Phaser.Math.Clamp(py + Math.sin(angle) * dist, 200, 2260);
    slot.vx = 0;
    slot.vy = 0;
    slot.knockVx = 0;
    slot.knockVy = 0;
    slot.maxHp = Math.round(def.hp * scaleMult);
    slot.hp = slot.maxHp;
    slot.speed = def.speed;
    slot.damage = def.damage;
    slot.radius = def.radius;
    slot.xpValue = def.xpReward;
    slot.coinChance = 1;
    slot.hitFlash = 0;
    slot.slowTimer = 0;
    slot.freezeTimer = 0;
    slot.poisonTimer = 0;
    slot.poisonDps = 0;
    slot.poisonTickAcc = 0;
    slot.aiTimer = 2.4;
    slot.aiState = 'normal';

    slot.sprite
      .setTexture(`boss_${bossId}_0`)
      .setPosition(slot.x, slot.y)
      .setScale(2.1)
      .setAlpha(1)
      .setRotation(0)
      .setVisible(true)
      .setDepth(14);

    AudioManager.playSfx('boss');
    return slot;
  }

  private fireEnemyProjectile(x: number, y: number, vx: number, vy: number, damage: number): void {
    const slot = this.enemyProjectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.damage = damage;
    slot.life = 3.2;
    slot.sprite.setPosition(x, y).setScale(1.6).setVisible(true);
  }

  damageEnemy(
    e: ActiveEnemy,
    amount: number,
    knockX: number,
    knockY: number,
    knockForce: number,
    onKill: (enemy: ActiveEnemy) => void,
    source?: { slow?: number; freeze?: number; poisonDps?: number; poisonDur?: number },
  ): boolean {
    if (!e.active || e.dying) return false;
    e.hp -= amount;
    e.hitFlash = 0.075;

    const resist = e.isBoss ? 0.12 : e.isElite ? 0.4 : 1.0;
    if (knockForce > 0) {
      e.knockVx += knockX * knockForce * resist;
      e.knockVy += knockY * knockForce * resist;
    }

    if (source?.slow) e.slowTimer = Math.max(e.slowTimer, source.slow * (e.isBoss ? 0.4 : 1));
    if (source?.freeze) e.freezeTimer = Math.max(e.freezeTimer, source.freeze * (e.isBoss ? 0.25 : 1));
    if (source?.poisonDps && source?.poisonDur) {
      e.poisonDps = Math.max(e.poisonDps, source.poisonDps);
      e.poisonTimer = Math.max(e.poisonTimer, source.poisonDur);
    }

    // Multi-phase transitions for Final Boss (El Rey del Regateo)
    if (e.isBoss && e.bossId === 'rey_regateo') {
      const ratio = e.hp / e.maxHp;
      if (ratio <= 0.33 && e.bossPhase < 3) {
        e.bossPhase = 3;
        e.speed *= 1.25;
      } else if (ratio <= 0.66 && e.bossPhase < 2) {
        e.bossPhase = 2;
        e.speed *= 1.15;
      }
    }

    if (e.hp <= 0) {
      e.hp = 0;
      e.dying = true;
      e.deathTimer = e.isBoss ? 0.45 : 0.24;
      e.knockVx = knockX * 140;
      e.knockVy = knockY * 140;
      onKill(e);
      return true;
    }
    return false;
  }

  update(
    dt: number,
    elapsedSeconds: number,
    playerX: number,
    playerY: number,
    callbacks: {
      onPlayerHit: (damage: number, fromX: number, fromY: number, applySlow?: boolean) => void;
      onBossSpawn: (bossId: BossId) => void;
      onEliteSpawn: () => void;
      onEnemyKill: (enemy: ActiveEnemy, fromPoison?: boolean) => void;
      onStealCoin: (x: number, y: number) => void;
    },
  ): void {
    this.frameCounter++;
    this.telegraphGfx.clear();

    // 1. Check Timed Boss Spawns (5m, 10m, 15m, 20m)
    const minutes = elapsedSeconds / 60;
    for (const bId of BOSS_ORDER) {
      const def = BOSSES[bId];
      if (!this.spawnedBosses.has(bId) && minutes >= def.spawnMinute) {
        this.spawnedBosses.add(bId);
        this.spawnBoss(bId, playerX, playerY, elapsedSeconds);
        callbacks.onBossSpawn(bId);
      }
    }

    // 2. Check Periodic Elite Mini-Boss Spawns (every 75-90s so chests drop regularly!)
    if (elapsedSeconds >= this.nextEliteTime) {
      this.nextEliteTime += 85;
      const wave = getWaveConfig(elapsedSeconds);
      const elitePool: EnemyId[] = ['carro_descontrolado', 'cliente_regateador', 'feriante_rival', 'carro_carga'];
      const chosen = elitePool[Math.floor(Math.random() * elitePool.length)];
      const angle = Math.random() * Math.PI * 2;
      this.spawnNormal(
        chosen,
        playerX + Math.cos(angle) * 400,
        playerY + Math.sin(angle) * 400,
        wave.hpMultiplier,
        wave.speedMultiplier,
        true,
      );
      callbacks.onEliteSpawn();
    }

    // 3. Regular Wave Spawning
    const wave = getWaveConfig(elapsedSeconds);
    this.spawnAccMs += dt * 1000;
    if (this.spawnAccMs >= wave.spawnIntervalMs) {
      this.spawnAccMs -= wave.spawnIntervalMs;
      if (this.getActiveCount() < wave.maxEnemies) {
        const totalWeight = wave.pool.reduce((acc, p) => acc + p.weight, 0);
        let r = Math.random() * totalWeight;
        let chosen: EnemyId = 'cliente_apurado';
        for (const entry of wave.pool) {
          r -= entry.weight;
          if (r <= 0) {
            chosen = entry.id;
            break;
          }
        }
        const angle = Math.random() * Math.PI * 2;
        const dist = Phaser.Math.Between(390, 520);
        this.spawnNormal(
          chosen,
          playerX + Math.cos(angle) * dist,
          playerY + Math.sin(angle) * dist,
          wave.hpMultiplier,
          wave.speedMultiplier,
          false,
        );
      }
    }

    // 4. Update Active Enemies (with smart far-enemy throttling + distinct behavior policies)
    let contactAttackBudget = 3; // Crowd fairness token cap per frame

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;

      if (e.dying) {
        e.deathTimer -= dt;
        e.x += e.knockVx * dt;
        e.y += e.knockVy * dt;
        e.knockVx *= Math.exp(-8 * dt);
        e.knockVy *= Math.exp(-8 * dt);
        e.sprite.setPosition(e.x, e.y);
        e.sprite.setRotation(e.sprite.rotation + dt * 7);
        e.sprite.setAlpha(Math.max(0, e.deathTimer / (e.isBoss ? 0.45 : 0.24)));
        if (e.deathTimer <= 0) {
          e.active = false;
          e.dying = false;
          e.sprite.setVisible(false).setPosition(-9999, -9999);
        }
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);

      // Poison DoT
      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.poisonTickAcc += dt;
        if (e.poisonTickAcc >= 0.45) {
          e.poisonTickAcc = 0;
          this.damageEnemy(e, e.poisonDps * 0.45, 0, 0, 0, (killed) => callbacks.onEnemyKill(killed, true));
          if (e.dying) continue;
        }
      }

      const dx = playerX - e.x;
      const dy = playerY - e.y;
      const distSq = dx * dx + dy * dy;

      // Smart far-enemy throttling (> 760px away updated every other frame)
      if (!e.isBoss && distSq > 760 * 760 && (i + this.frameCounter) % 2 === 0) {
        continue;
      }

      // Despawn & recycle stragglers extremely far off-screen
      if (!e.isBoss && !e.isElite && distSq > 1200 * 1200) {
        e.active = false;
        e.sprite.setVisible(false).setPosition(-9999, -9999);
        continue;
      }

      const dist = Math.sqrt(distSq) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;
      const moveMult = e.freezeTimer > 0 ? 0.08 : e.slowTimer > 0 ? 0.52 : 1.0;

      if (e.isBoss && e.bossId) {
        this.updateBossAI(e, dt, dirX, dirY, dist, moveMult, elapsedSeconds, playerX, playerY);
      } else {
        this.updateNormalAI(e, dt, dirX, dirY, dist, moveMult, callbacks.onStealCoin);
      }

      e.x = Phaser.Math.Clamp(e.x + (e.vx + e.knockVx) * dt, 70, 2330);
      e.y = Phaser.Math.Clamp(e.y + (e.vy + e.knockVy) * dt, 155, 2330);
      e.knockVx *= Math.exp(-9 * dt);
      e.knockVy *= Math.exp(-9 * dt);

      // Update sprite visuals
      e.animPhase += dt * (e.isBoss ? 4.5 : 6);
      const frame = Math.floor(e.animPhase) % 2;
      if (e.isBoss && e.bossId) {
        e.sprite.setTexture(e.hitFlash > 0 ? `boss_${e.bossId}_hit` : `boss_${e.bossId}_${frame}`);
      } else {
        e.sprite.setTexture(e.hitFlash > 0 ? `enemy_${e.id}_hit` : `enemy_${e.id}_${frame}`);
      }
      e.sprite.setPosition(e.x, e.y);
      e.sprite.setFlipX(e.vx < -4);
      e.sprite.setDepth(9 + Math.floor(e.y * 0.01));

      // Elite visual halo
      if (e.isElite) {
        this.telegraphGfx.lineStyle(2, 0xf2b705, 0.75);
        this.telegraphGfx.strokeCircle(e.x, e.y + 10, e.radius * 0.9);
      }

      // Player contact damage check
      const hitDist = e.radius + 13;
      if (distSq <= hitDist * hitDist && contactAttackBudget > 0) {
        contactAttackBudget--;
        const shouldSlow = e.id === 'cliente_regateador';
        callbacks.onPlayerHit(e.damage, e.x, e.y, shouldSlow);
      }
    }

    // 5. Update Enemy Projectiles
    for (const p of this.enemyProjectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.sprite.setPosition(p.x, p.y);
      p.sprite.rotation += dt * 7;

      const d2 = (playerX - p.x) ** 2 + (playerY - p.y) ** 2;
      if (d2 <= 22 * 22) {
        p.active = false;
        p.sprite.setVisible(false).setPosition(-9999, -9999);
        callbacks.onPlayerHit(p.damage, p.x, p.y, false);
        continue;
      }

      if (p.life <= 0) {
        p.active = false;
        p.sprite.setVisible(false).setPosition(-9999, -9999);
      }
    }
  }

  private updateNormalAI(
    e: ActiveEnemy,
    dt: number,
    dirX: number,
    dirY: number,
    dist: number,
    moveMult: number,
    onStealCoin: (x: number, y: number) => void,
  ): void {
    const behavior = ENEMIES[e.id].behavior;
    e.aiTimer -= dt;

    switch (behavior) {
      case 'chaser':
        e.vx = dirX * e.speed * moveMult;
        e.vy = dirY * e.speed * moveMult;
        break;

      case 'erratic': {
        if (e.aiTimer <= 0) {
          e.aiTimer = 0.75 + Math.random() * 0.6;
          const jitter = (Math.random() - 0.5) * 1.45;
          const ang = Math.atan2(dirY, dirX) + jitter;
          e.chargeDirX = Math.cos(ang);
          e.chargeDirY = Math.sin(ang);
        }
        e.vx = e.chargeDirX * e.speed * 1.2 * moveMult;
        e.vy = e.chargeDirY * e.speed * 1.2 * moveMult;
        break;
      }

      case 'charger': {
        // Carro Descontrolado: telegraphed line-of-sight dash!
        if (e.aiState === 'normal') {
          e.vx = dirX * e.speed * moveMult;
          e.vy = dirY * e.speed * moveMult;
          if (dist < 260 && e.aiTimer <= 0) {
            e.aiState = 'telegraph';
            e.aiTimer = 0.55;
            e.chargeDirX = dirX;
            e.chargeDirY = dirY;
          }
        } else if (e.aiState === 'telegraph') {
          e.vx = 0;
          e.vy = 0;
          // Draw bright red telegraph sightline
          this.telegraphGfx.lineStyle(3, 0xff5252, 0.72);
          this.telegraphGfx.beginPath();
          this.telegraphGfx.moveTo(e.x, e.y);
          this.telegraphGfx.lineTo(e.x + e.chargeDirX * 220, e.y + e.chargeDirY * 220);
          this.telegraphGfx.strokePath();
          if (e.aiTimer <= 0) {
            e.aiState = 'charge';
            e.aiTimer = 0.7;
          }
        } else if (e.aiState === 'charge') {
          e.vx = e.chargeDirX * e.speed * 3.4 * moveMult;
          e.vy = e.chargeDirY * e.speed * 3.4 * moveMult;
          if (e.aiTimer <= 0) {
            e.aiState = 'recover';
            e.aiTimer = 0.85;
          }
        } else {
          e.vx *= 0.9;
          e.vy *= 0.9;
          if (e.aiTimer <= 0) {
            e.aiState = 'normal';
            e.aiTimer = 2.0;
          }
        }
        break;
      }

      case 'swooper': {
        // Gaviota Ladrona: curves in fast and can swipe coins/xp
        const perpX = -dirY;
        const perpY = dirX;
        const sway = Math.sin(e.animPhase * 0.9) * 0.45;
        e.vx = (dirX + perpX * sway) * e.speed * moveMult;
        e.vy = (dirY + perpY * sway) * e.speed * moveMult;
        if (e.aiTimer <= 0 && dist < 110) {
          e.aiTimer = 3.5;
          AudioManager.playSfx('seagull');
          onStealCoin(e.x, e.y);
        }
        break;
      }

      case 'dasher': {
        // Niño Corredor: sprints in quick zig-bursts
        const burst = e.aiTimer < 0.35 ? 1.55 : 0.85;
        if (e.aiTimer <= 0) e.aiTimer = 1.1;
        e.vx = dirX * e.speed * burst * moveMult;
        e.vy = dirY * e.speed * burst * moveMult;
        break;
      }

      case 'ranged': {
        // Feriante Rival: kites at ~210px and throws vegetable crates!
        if (dist > 220) {
          e.vx = dirX * e.speed * moveMult;
          e.vy = dirY * e.speed * moveMult;
        } else if (dist < 130) {
          e.vx = -dirX * e.speed * 0.7 * moveMult;
          e.vy = -dirY * e.speed * 0.7 * moveMult;
        } else {
          e.vx = -dirY * e.speed * 0.5 * moveMult;
          e.vy = dirX * e.speed * 0.5 * moveMult;
        }
        if (e.aiTimer <= 0 && dist < 340) {
          e.aiTimer = 2.6;
          this.fireEnemyProjectile(e.x, e.y, dirX * 215, dirY * 215, e.damage);
        }
        break;
      }

      case 'zigzag': {
        // Perro Callejero: brisk sine zigzag pursuit
        const zig = Math.sin(e.animPhase * 1.4) * 0.72;
        e.vx = (dirX - dirY * zig) * e.speed * moveMult;
        e.vy = (dirY + dirX * zig) * e.speed * moveMult;
        break;
      }

      case 'slow_tank':
      case 'heavy_plow':
      default:
        e.vx = dirX * e.speed * moveMult;
        e.vy = dirY * e.speed * moveMult;
        break;
    }
  }

  private updateBossAI(
    e: ActiveEnemy,
    dt: number,
    dirX: number,
    dirY: number,
    _dist: number,
    moveMult: number,
    elapsedSeconds: number,
    playerX: number,
    playerY: number,
  ): void {
    e.aiTimer -= dt;

    if (e.aiState === 'telegraph') {
      e.vx = 0;
      e.vy = 0;
      // Visible telegraph ring & line
      this.telegraphGfx.lineStyle(4, 0xffca28, 0.85);
      this.telegraphGfx.strokeCircle(e.x, e.y, e.radius + 26 + Math.sin(e.animPhase * 3) * 6);
      this.telegraphGfx.lineStyle(4, 0xff5252, 0.8);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.moveTo(e.x, e.y);
      this.telegraphGfx.lineTo(e.x + e.chargeDirX * 280, e.y + e.chargeDirY * 280);
      this.telegraphGfx.strokePath();

      if (e.aiTimer <= 0) {
        e.aiState = 'charge';
        e.aiTimer = 0.85;
        // Fire radial projectile burst based on boss & phase
        const projCount = e.bossId === 'rey_regateo' ? 6 + e.bossPhase * 3 : 6;
        for (let i = 0; i < projCount; i++) {
          const ang = (Math.PI * 2 * i) / projCount + e.animPhase;
          this.fireEnemyProjectile(e.x, e.y, Math.cos(ang) * 200, Math.sin(ang) * 200, Math.round(e.damage * 0.7));
        }
        // Summon helper minions for Carro del Caos / Cliente del Domingo / Rey del Regateo
        if (e.bossId === 'carro_caos') {
          this.spawnWaveBurst(3, 'carro_descontrolado', playerX, playerY, elapsedSeconds);
        } else if (e.bossId === 'cliente_domingo') {
          this.spawnWaveBurst(4, 'cliente_apurado', playerX, playerY, elapsedSeconds);
        } else if (e.bossId === 'rey_regateo' && e.bossPhase >= 2) {
          this.spawnWaveBurst(4, 'cliente_regateador', playerX, playerY, elapsedSeconds);
        }
      }
      return;
    }

    if (e.aiState === 'charge') {
      e.vx = e.chargeDirX * e.speed * 2.75 * moveMult;
      e.vy = e.chargeDirY * e.speed * 2.75 * moveMult;
      if (e.aiTimer <= 0) {
        e.aiState = 'normal';
        e.aiTimer = e.bossId === 'rey_regateo' ? Math.max(1.8, 3.4 - e.bossPhase * 0.5) : 3.4;
      }
      return;
    }

    // Normal boss pursuit
    e.vx = dirX * e.speed * moveMult;
    e.vy = dirY * e.speed * moveMult;
    if (e.aiTimer <= 0) {
      e.aiState = 'telegraph';
      e.aiTimer = 0.75;
      e.chargeDirX = dirX;
      e.chargeDirY = dirY;
    }
  }
}
