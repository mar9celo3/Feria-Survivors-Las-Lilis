import Phaser from 'phaser';
import type { CharacterId, EffectiveStats } from '../types';

export interface ObstacleRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class PlayerController {
  private scene: Phaser.Scene;
  public characterId: CharacterId;
  public sprite: Phaser.GameObjects.Image;
  public x: number;
  public y: number;
  public facingX = 1;
  public facingY = 0;
  public hp: number;
  public maxHp: number;
  public invulnTimer = 0;
  public hitFlashTimer = 0;
  public slowTimer = 0;
  public squashX = 1;
  public squashY = 1;
  public dead = false;

  private walkDist = 0;
  private knockVx = 0;
  private knockVy = 0;
  private joyX = 0;
  private joyY = 0;
  private keysPressed = new Set<string>();
  private keyDownHandler: (e: KeyboardEvent) => void;
  private keyUpHandler: (e: KeyboardEvent) => void;
  private blurHandler: () => void;

  constructor(scene: Phaser.Scene, characterId: CharacterId, x: number, y: number, maxHp: number) {
    this.scene = scene;
    this.characterId = characterId;
    this.x = x;
    this.y = y;
    this.hp = maxHp;
    this.maxHp = maxHp;

    this.sprite = scene.add
      .image(x, y, `${characterId}_0`)
      .setScale(2.15)
      .setDepth(10);

    // Unified window keyboard listener (focus-safe)
    this.keyDownHandler = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        this.keysPressed.add(code);
      }
    };
    this.keyUpHandler = (e: KeyboardEvent) => {
      this.keysPressed.delete(e.code);
    };
    this.blurHandler = () => {
      this.keysPressed.clear();
      this.joyX = 0;
      this.joyY = 0;
    };

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('blur', this.blurHandler);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    window.removeEventListener('blur', this.blurHandler);
  }

  clearInputs(): void {
    this.keysPressed.clear();
    this.joyX = 0;
    this.joyY = 0;
  }

  setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  syncMaxHp(newMaxHp: number): void {
    if (newMaxHp > this.maxHp) {
      this.hp += newMaxHp - this.maxHp;
    }
    this.maxHp = newMaxHp;
    this.hp = Math.min(this.hp, this.maxHp);
  }

  heal(amount: number): void {
    if (this.dead) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  applySlow(duration: number): void {
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  takeDamage(rawDamage: number, armor: number, fromX: number, fromY: number): number {
    if (this.dead || this.invulnTimer > 0) return 0;
    const dmg = Math.max(1, Math.round(rawDamage - armor * 0.85));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.42;
    this.hitFlashTimer = 0.12;
    this.squashX = 1.24;
    this.squashY = 0.78;

    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.knockVx = (dx / len) * 210;
    this.knockVy = (dy / len) * 210;

    if (this.hp <= 0) {
      this.dead = true;
      this.sprite.setTexture(`${this.characterId}_defeat`);
    }
    return dmg;
  }

  pulseSquash(sx = 1.22, sy = 0.82): void {
    this.squashX = sx;
    this.squashY = sy;
  }

  update(
    dt: number,
    stats: EffectiveStats,
    worldW: number,
    worldH: number,
    obstacles: ObstacleRect[],
  ): void {
    if (this.dead) return;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);

    // Passive HP regeneration
    if (stats.regen > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + stats.regen * dt);
    }

    // Gather 8-direction input
    let ix = this.joyX;
    let iy = this.joyY;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) ix -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) ix += 1;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) iy -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) iy += 1;

    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    const slowFactor = this.slowTimer > 0 ? 0.65 : 1.0;
    const speed = stats.moveSpeed * slowFactor;
    const vx = ix * speed + this.knockVx;
    const vy = iy * speed + this.knockVy;

    this.knockVx *= Math.exp(-10 * dt);
    this.knockVy *= Math.exp(-10 * dt);

    // Move & resolve axis-separated solid obstacle collisions
    const r = 15;
    let nx = Phaser.Math.Clamp(this.x + vx * dt, 70, worldW - 70);
    for (const ob of obstacles) {
      if (nx + r > ob.x && nx - r < ob.x + ob.w && this.y + r > ob.y && this.y - r < ob.y + ob.h) {
        if (vx > 0) nx = ob.x - r;
        else if (vx < 0) nx = ob.x + ob.w + r;
      }
    }
    this.x = nx;

    let ny = Phaser.Math.Clamp(this.y + vy * dt, 155, worldH - 70);
    for (const ob of obstacles) {
      if (this.x + r > ob.x && this.x - r < ob.x + ob.w && ny + r > ob.y && ny - r < ob.y + ob.h) {
        if (vy > 0) ny = ob.y - r;
        else if (vy < 0) ny = ob.y + ob.h + r;
      }
    }
    this.y = ny;

    // Facing & gait-synced walk animation
    const moved = Math.hypot(ix, iy);
    if (moved > 0.08) {
      this.facingX = ix / moved;
      this.facingY = iy / moved;
      this.walkDist += speed * moved * dt;
      if (Math.abs(ix) > 0.05) {
        this.sprite.setFlipX(ix < 0);
      }
    }

    // Damped squash & stretch back to (1, 1)
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    if (this.hitFlashTimer > 0) {
      this.sprite.setTexture(`${this.characterId}_hit`);
    } else if (moved > 0.08) {
      const frame = Math.floor(this.walkDist / 24) % 4;
      this.sprite.setTexture(`${this.characterId}_${frame}`);
    } else {
      this.sprite.setTexture(`${this.characterId}_0`);
    }

    this.sprite.setAlpha(this.invulnTimer > 0 && Math.floor(this.invulnTimer * 20) % 2 === 0 ? 0.55 : 1);
    this.sprite.setScale(2.15 * this.squashX, 2.15 * this.squashY);
    this.sprite.setPosition(this.x, this.y);
    this.sprite.setDepth(10 + Math.floor(this.y * 0.01));
  }
}
