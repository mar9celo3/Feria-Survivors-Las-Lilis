import Phaser from 'phaser';
import type { ChestRarity } from '../types';

export type DropKind = 'xp_small' | 'xp_med' | 'xp_large' | 'coin' | 'empanada' | 'magnet' | 'chest';

export interface ActiveDrop {
  active: boolean;
  kind: DropKind;
  value: number;
  chestRarity?: ChestRarity;
  guaranteedEvo?: boolean;
  x: number;
  y: number;
  magnetized: boolean;
  age: number;
  sprite: Phaser.GameObjects.Image;
}

const MAX_DROPS = 260;

export class DropManager {
  private scene: Phaser.Scene;
  private pool: ActiveDrop[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    for (let i = 0; i < MAX_DROPS; i++) {
      const sprite = scene.add.image(-9999, -9999, 'xp_small').setVisible(false).setDepth(5);
      this.pool.push({
        active: false,
        kind: 'xp_small',
        value: 0,
        x: -9999,
        y: -9999,
        magnetized: false,
        age: 0,
        sprite,
      });
    }
  }

  spawnXp(x: number, y: number, value: number): void {
    const kind: DropKind = value >= 22 ? 'xp_large' : value >= 11 ? 'xp_med' : 'xp_small';
    this.acquire(kind, x, y, value, kind, 1.5);
  }

  spawnCoin(x: number, y: number, value = 2): void {
    this.acquire('coin', x, y, value, 'pickup_coin', 1.45);
  }

  spawnEmpanada(x: number, y: number): void {
    this.acquire('empanada', x, y, 30, 'pickup_empanada', 1.7);
  }

  spawnMagnet(x: number, y: number): void {
    this.acquire('magnet', x, y, 1, 'pickup_magnet', 1.6);
  }

  spawnChest(x: number, y: number, rarity: ChestRarity = 'poco_comun', guaranteedEvo = false): void {
    const drop = this.acquire('chest', x, y, 1, `chest_${rarity}`, 1.85);
    if (drop) {
      drop.chestRarity = rarity;
      drop.guaranteedEvo = guaranteedEvo;
      drop.sprite.setDepth(7);
    }
  }

  magnetizeAllXp(): void {
    for (const d of this.pool) {
      if (d.active && (d.kind === 'xp_small' || d.kind === 'xp_med' || d.kind === 'xp_large' || d.kind === 'coin')) {
        d.magnetized = true;
      }
    }
  }

  stealNearestXp(x: number, y: number, radius: number): boolean {
    const r2 = radius * radius;
    for (const d of this.pool) {
      if (!d.active || d.kind === 'chest' || d.kind === 'magnet' || d.kind === 'empanada') continue;
      const dx = d.x - x;
      const dy = d.y - y;
      if (dx * dx + dy * dy <= r2) {
        this.release(d);
        return true;
      }
    }
    return false;
  }

  private acquire(
    kind: DropKind,
    x: number,
    y: number,
    value: number,
    texture: string,
    scale: number,
  ): ActiveDrop | null {
    let slot = this.pool.find((d) => !d.active);
    if (!slot) {
      // Recycle oldest small XP gem if full (never recycle chests)
      slot = this.pool.find((d) => d.kind === 'xp_small') || this.pool[0];
    }
    slot.active = true;
    slot.kind = kind;
    slot.value = value;
    slot.x = x + Phaser.Math.Between(-10, 10);
    slot.y = y + Phaser.Math.Between(-10, 10);
    slot.magnetized = false;
    slot.age = 0;
    slot.chestRarity = undefined;
    slot.guaranteedEvo = false;
    slot.sprite
      .setTexture(texture)
      .setPosition(slot.x, slot.y)
      .setScale(scale)
      .setVisible(true)
      .setDepth(kind === 'chest' ? 7 : 5);
    return slot;
  }

  private release(drop: ActiveDrop): void {
    drop.active = false;
    drop.sprite.setVisible(false).setPosition(-9999, -9999);
  }

  update(
    dt: number,
    playerX: number,
    playerY: number,
    pickupRange: number,
    callbacks: {
      onXp: (amount: number) => void;
      onCoin: (amount: number) => void;
      onHeal: (amount: number) => void;
      onMagnet: () => void;
      onChest: (rarity: ChestRarity, guaranteedEvo: boolean) => void;
    },
  ): void {
    const rangeSq = pickupRange * pickupRange;
    const collectSq = 24 * 24;

    for (const d of this.pool) {
      if (!d.active) continue;
      d.age += dt;

      const dx = playerX - d.x;
      const dy = playerY - d.y;
      const distSq = dx * dx + dy * dy;

      if (d.kind === 'chest') {
        // Gentle bobbing glow on chests; collected on direct touch
        d.sprite.y = d.y + Math.sin(d.age * 4.5) * 3;
        if (distSq <= 34 * 34) {
          const rarity = d.chestRarity || 'poco_comun';
          const evo = Boolean(d.guaranteedEvo);
          this.release(d);
          callbacks.onChest(rarity, evo);
        }
        continue;
      }

      if (!d.magnetized && distSq <= rangeSq) {
        d.magnetized = true;
      }

      if (d.magnetized) {
        const dist = Math.sqrt(distSq) || 1;
        const speed = 440;
        d.x += (dx / dist) * speed * dt;
        d.y += (dy / dist) * speed * dt;
        d.sprite.setPosition(d.x, d.y);
      } else {
        d.sprite.y = d.y + Math.sin(d.age * 4 + d.x * 0.05) * 2;
      }

      if (distSq <= collectSq) {
        const kind = d.kind;
        const val = d.value;
        this.release(d);
        if (kind === 'xp_small' || kind === 'xp_med' || kind === 'xp_large') {
          callbacks.onXp(val);
        } else if (kind === 'coin') {
          callbacks.onCoin(val);
        } else if (kind === 'empanada') {
          callbacks.onHeal(val);
        } else if (kind === 'magnet') {
          callbacks.onMagnet();
        }
      }
    }
  }
}
