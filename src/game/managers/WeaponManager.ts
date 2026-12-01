import Phaser from 'phaser';
import { WEAPONS } from '../data/catalog';
import type { ActiveWeaponState, EffectiveStats, WeaponId } from '../types';
import { AudioManager } from './AudioManager';
import type { ActiveEnemy, EnemyManager } from './EnemyManager';

interface Projectile {
  active: boolean;
  weaponId: WeaponId;
  evolved: boolean;
  behavior:
    | 'linear_splash'
    | 'lob_bomb'
    | 'bounce_acid'
    | 'pierce_line'
    | 'pepper'
    | 'tornado'
    | 'sky_drop'
    | 'boomerang'
    | 'trap_bag'
    | 'meteor';
  pepperColor?: 'red' | 'green' | 'yellow' | 'tricolor';
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  damage: number;
  radius: number;
  areaRadius: number;
  life: number;
  maxLife: number;
  pierceLeft: number;
  bouncesLeft: number;
  hitSet: Set<ActiveEnemy>;
  sprite: Phaser.GameObjects.Image;
}

interface HazardZone {
  active: boolean;
  weaponId: WeaponId;
  x: number;
  y: number;
  radius: number;
  dps: number;
  life: number;
  maxLife: number;
  tickAcc: number;
  color: number;
}

interface OrbitItem {
  sprite: Phaser.GameObjects.Image;
  weaponId: WeaponId;
  hitCooldowns: Map<ActiveEnemy, number>;
}

const MAX_PROJECTILES = 160;
const MAX_ZONES = 28;

export class WeaponManager {
  private scene: Phaser.Scene;
  private projectiles: Projectile[] = [];
  private zones: HazardZone[] = [];
  private orbiters: OrbitItem[] = [];
  private cooldowns = new Map<WeaponId, number>();
  private fxGfx: Phaser.GameObjects.Graphics;
  private orbitAngle = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.fxGfx = scene.add.graphics().setDepth(8);

    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const sprite = scene.add.image(-9999, -9999, 'proj_tomate').setVisible(false).setDepth(11);
      this.projectiles.push({
        active: false,
        weaponId: 'tomate',
        evolved: false,
        behavior: 'linear_splash',
        x: -9999,
        y: -9999,
        vx: 0,
        vy: 0,
        targetX: 0,
        targetY: 0,
        damage: 10,
        radius: 12,
        areaRadius: 40,
        life: 0,
        maxLife: 1,
        pierceLeft: 1,
        bouncesLeft: 0,
        hitSet: new Set(),
        sprite,
      });
    }

    for (let i = 0; i < MAX_ZONES; i++) {
      this.zones.push({
        active: false,
        weaponId: 'champinon',
        x: 0,
        y: 0,
        radius: 60,
        dps: 12,
        life: 0,
        maxLife: 3,
        tickAcc: 0,
        color: 0xab47bc,
      });
    }
  }

  private acquireProjectile(): Projectile | null {
    return this.projectiles.find((p) => !p.active) || null;
  }

  private spawnZone(weaponId: WeaponId, x: number, y: number, radius: number, dps: number, duration: number, color: number): void {
    let slot = this.zones.find((z) => !z.active);
    if (!slot) slot = this.zones[0];
    slot.active = true;
    slot.weaponId = weaponId;
    slot.x = x;
    slot.y = y;
    slot.radius = radius;
    slot.dps = dps;
    slot.life = duration;
    slot.maxLife = duration;
    slot.tickAcc = 0;
    slot.color = color;
  }

  update(
    dt: number,
    playerX: number,
    playerY: number,
    facingX: number,
    facingY: number,
    weapons: ActiveWeaponState[],
    stats: EffectiveStats,
    enemyMgr: EnemyManager,
    callbacks: {
      onHitEnemy: (
        enemy: ActiveEnemy,
        damage: number,
        isCrit: boolean,
        weaponId: WeaponId,
        knockX: number,
        knockY: number,
        knockForce: number,
        status?: { slow?: number; freeze?: number; poisonDps?: number; poisonDur?: number },
      ) => void;
      onExplosionFx: (x: number, y: number, radius: number, color: number) => void;
    },
  ): void {
    this.fxGfx.clear();
    this.orbitAngle += dt;

    // 1. Update Continuous Orbiting Weapons (Escudo de Lechugas, Papa Voladora [non-evo], Cilantro Giratorio [non-evo])
    this.updateOrbiters(dt, playerX, playerY, weapons, stats, enemyMgr, callbacks);

    // 2. Fire Timed Weapons
    for (const w of weapons) {
      const def = WEAPONS[w.id];
      // Pure orbital weapons don't fire projectiles unless evolved (Papa -> Meteorito, Cilantro -> Huracán)
      if (w.id === 'lechuga') continue;
      if (w.id === 'papa' && !w.evolved) continue;
      if (w.id === 'cilantro' && !w.evolved) continue;

      const cdLeft = (this.cooldowns.get(w.id) ?? 0.25) - dt;
      if (cdLeft > 0) {
        this.cooldowns.set(w.id, cdLeft);
        continue;
      }

      const levelCdFactor = Math.max(0.45, 1 - (w.level - 1) * 0.065) * (w.evolved ? 0.65 : 1);
      const nextCd = Math.max(0.18, (def.baseCooldown * levelCdFactor) / stats.attackSpeedMult);
      this.cooldowns.set(w.id, nextCd);

      this.fireWeapon(w, playerX, playerY, facingX, facingY, stats, enemyMgr);
    }

    // 3. Update Active Projectiles
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;

      if (p.behavior === 'sky_drop' || p.behavior === 'meteor') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.sprite.setPosition(p.x, p.y);
        p.sprite.rotation += dt * 5;
        // Draw landing shadow ring
        this.fxGfx.lineStyle(2, p.behavior === 'meteor' ? 0xff6d00 : 0x76ff03, 0.7);
        this.fxGfx.strokeCircle(p.targetX, p.targetY, p.areaRadius * 0.45);

        if (p.y >= p.targetY || p.life <= 0) {
          this.detonateArea(p.targetX, p.targetY, p.areaRadius, p.damage, p.weaponId, stats, enemyMgr, callbacks, {
            knock: p.behavior === 'meteor' ? 280 : 120,
            color: p.behavior === 'meteor' ? 0xff9100 : 0x66bb6a,
          });
          this.releaseProj(p);
        }
        continue;
      }

      if (p.behavior === 'lob_bomb') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-2.4 * dt);
        p.vy *= Math.exp(-2.4 * dt);
        p.sprite.setPosition(p.x, p.y);
        p.sprite.rotation += dt * 7;

        if (p.life <= 0) {
          const isGarlic = p.weaponId === 'ajo';
          this.detonateArea(p.x, p.y, p.areaRadius, p.damage, p.weaponId, stats, enemyMgr, callbacks, {
            knock: 140,
            color: isGarlic ? 0xdce775 : 0xab47bc,
            status: { poisonDps: p.damage * 0.45, poisonDur: 3.0 },
          });
          if (!isGarlic || p.evolved) {
            this.spawnZone(
              p.weaponId,
              p.x,
              p.y,
              p.areaRadius * (p.evolved ? 1.15 : 0.9),
              p.damage * (p.evolved ? 0.65 : 0.45),
              p.evolved ? 4.8 : 3.2,
              isGarlic ? 0xb9f6ca : 0xba68c8,
            );
          }
          this.releaseProj(p);
        }
        continue;
      }

      if (p.behavior === 'boomerang') {
        const progress = 1 - p.life / p.maxLife;
        if (progress > 0.45) {
          // Pull back toward player
          const dx = playerX - p.x;
          const dy = playerY - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx += (dx / d) * 980 * dt;
          p.vy += (dy / d) * 980 * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.sprite.setPosition(p.x, p.y);
        p.sprite.rotation += dt * (p.evolved ? 20 : 12);
      } else if (p.behavior === 'tornado') {
        // Huracán Verde: seeks nearby enemy
        const target = enemyMgr.findNearest(p.x, p.y, 320);
        if (target) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx += ((dx / d) * 260 - p.vx) * dt * 4;
          p.vy += ((dy / d) * 260 - p.vy) * dt * 4;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.sprite.setPosition(p.x, p.y);
        p.sprite.rotation += dt * 18;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.sprite.setPosition(p.x, p.y);
        if (p.behavior === 'pierce_line') {
          p.sprite.rotation = Math.atan2(p.vy, p.vx);
        } else {
          p.sprite.rotation += dt * 9;
        }
      }

      if (p.life <= 0) {
        this.releaseProj(p);
        continue;
      }

      // Check collision against active enemies
      for (const e of enemyMgr.enemies) {
        if (!e.active || e.dying) continue;
        if (p.hitSet.has(e)) continue;
        const hitR = p.radius + e.radius;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy > hitR * hitR) continue;

        p.hitSet.add(e);
        const isCrit = Math.random() < stats.critChance;
        const dmg = Math.round(p.damage * (isCrit ? 1.8 : 1));
        const len = Math.hypot(p.vx, p.vy) || 1;

        if (p.behavior === 'linear_splash') {
          // Tomato splash explosion
          this.detonateArea(p.x, p.y, p.areaRadius, p.damage, p.weaponId, stats, enemyMgr, callbacks, {
            knock: 90,
            color: 0xe53935,
          });
          this.releaseProj(p);
          break;
        } else if (p.behavior === 'pepper') {
          const c = p.pepperColor || 'red';
          if (c === 'red' || c === 'tricolor') {
            this.detonateArea(p.x, p.y, p.areaRadius, p.damage, p.weaponId, stats, enemyMgr, callbacks, {
              knock: 120,
              color: 0xff5722,
            });
          }
          if (c === 'green' || c === 'tricolor') {
            callbacks.onHitEnemy(e, dmg, isCrit, p.weaponId, p.vx / len, p.vy / len, 70, { slow: 2.8 });
          }
          if (c === 'yellow' || c === 'tricolor') {
            callbacks.onHitEnemy(e, dmg, isCrit, p.weaponId, p.vx / len, p.vy / len, 60);
            // Chain lightning to 2 nearby enemies!
            let chainFrom = e;
            const visited = new Set<ActiveEnemy>([e]);
            for (let k = 0; k < (c === 'tricolor' ? 4 : 2); k++) {
              const next = enemyMgr.findNearest(chainFrom.x, chainFrom.y, 170, visited);
              if (!next) break;
              visited.add(next);
              this.fxGfx.lineStyle(3, 0xffea00, 0.95);
              this.fxGfx.beginPath();
              this.fxGfx.moveTo(chainFrom.x, chainFrom.y);
              this.fxGfx.lineTo(next.x, next.y);
              this.fxGfx.strokePath();
              callbacks.onHitEnemy(next, Math.round(dmg * 0.8), false, p.weaponId, 0, 0, 40);
              chainFrom = next;
            }
          }
          this.releaseProj(p);
          break;
        } else if (p.behavior === 'bounce_acid') {
          callbacks.onHitEnemy(e, dmg, isCrit, p.weaponId, p.vx / len, p.vy / len, 65, {
            poisonDps: p.damage * 0.3,
            poisonDur: 2.2,
          });
          if (p.bouncesLeft > 0) {
            p.bouncesLeft--;
            const next = enemyMgr.findNearest(p.x, p.y, 260, p.hitSet);
            if (next) {
              const spd = Math.hypot(p.vx, p.vy) || 360;
              const ndx = next.x - p.x;
              const ndy = next.y - p.y;
              const nd = Math.hypot(ndx, ndy) || 1;
              p.vx = (ndx / nd) * spd;
              p.vy = (ndy / nd) * spd;
            } else {
              p.vx = -p.vx;
            }
          } else {
            this.releaseProj(p);
            break;
          }
        } else if (p.behavior === 'trap_bag') {
          callbacks.onHitEnemy(e, dmg, isCrit, p.weaponId, p.vx / len, p.vy / len, 40, {
            freeze: p.evolved ? 2.2 : 1.4,
            slow: 2.5,
          });
          p.pierceLeft--;
          if (p.pierceLeft <= 0) {
            this.releaseProj(p);
            break;
          }
        } else {
          callbacks.onHitEnemy(e, dmg, isCrit, p.weaponId, p.vx / len, p.vy / len, 95);
          p.pierceLeft--;
          if (p.pierceLeft <= 0) {
            this.releaseProj(p);
            break;
          }
        }
      }
    }

    // 4. Update Persistent Hazard Zones (Champiñón Tóxico / Apocalipsis de Ajo)
    for (const z of this.zones) {
      if (!z.active) continue;
      z.life -= dt;
      if (z.life <= 0) {
        z.active = false;
        continue;
      }

      const alpha = Math.min(0.38, (z.life / z.maxLife) * 0.45);
      this.fxGfx.fillStyle(z.color, alpha);
      this.fxGfx.fillCircle(z.x, z.y, z.radius);
      this.fxGfx.lineStyle(2, z.color, alpha + 0.2);
      this.fxGfx.strokeCircle(z.x, z.y, z.radius);

      z.tickAcc += dt;
      if (z.tickAcc >= 0.42) {
        z.tickAcc = 0;
        const r2 = z.radius * z.radius;
        for (const e of enemyMgr.enemies) {
          if (!e.active || e.dying) continue;
          const dx = e.x - z.x;
          const dy = e.y - z.y;
          if (dx * dx + dy * dy <= r2 + e.radius * e.radius) {
            callbacks.onHitEnemy(e, Math.round(z.dps * 0.42), false, z.weaponId, 0, 0, 0, { slow: 0.7 });
          }
        }
      }
    }
  }

  private updateOrbiters(
    dt: number,
    playerX: number,
    playerY: number,
    weapons: ActiveWeaponState[],
    stats: EffectiveStats,
    enemyMgr: EnemyManager,
    callbacks: {
      onHitEnemy: (
        enemy: ActiveEnemy,
        damage: number,
        isCrit: boolean,
        weaponId: WeaponId,
        knockX: number,
        knockY: number,
        knockForce: number,
      ) => void;
    },
  ): void {
    const desired: { weaponId: WeaponId; evolved: boolean; level: number; idx: number; total: number }[] = [];

    for (const w of weapons) {
      if (w.id === 'lechuga' || (w.id === 'papa' && !w.evolved) || (w.id === 'cilantro' && !w.evolved)) {
        const def = WEAPONS[w.id];
        const count =
          def.baseCount + Math.floor(w.level / 2) + stats.bonusProjectiles + (w.evolved ? 3 : 0);
        for (let i = 0; i < count; i++) {
          desired.push({ weaponId: w.id, evolved: w.evolved, level: w.level, idx: i, total: count });
        }
      }
    }

    while (this.orbiters.length < desired.length) {
      const sprite = this.scene.add.image(-9999, -9999, 'proj_lechuga').setDepth(11);
      this.orbiters.push({ sprite, weaponId: 'lechuga', hitCooldowns: new Map() });
    }

    for (let i = 0; i < this.orbiters.length; i++) {
      const orb = this.orbiters[i];
      if (i >= desired.length) {
        orb.sprite.setVisible(false);
        continue;
      }

      const d = desired[i];
      const def = WEAPONS[d.weaponId];
      const radius = def.baseArea * stats.areaMult * (d.evolved ? 1.32 : 1 + (d.level - 1) * 0.04);
      const speed = def.baseSpeed * (d.evolved ? 1.45 : 1 + (d.level - 1) * 0.06);
      const angle = this.orbitAngle * speed + (Math.PI * 2 * d.idx) / d.total;
      const ox = playerX + Math.cos(angle) * radius;
      const oy = playerY + Math.sin(angle) * radius;

      orb.weaponId = d.weaponId;
      orb.sprite
        .setTexture(d.evolved ? `proj_${d.weaponId}_evo` : `proj_${d.weaponId}`)
        .setPosition(ox, oy)
        .setScale(d.evolved ? 1.9 : 1.45)
        .setRotation(angle * 2)
        .setVisible(true);

      // Tick per-enemy hit cooldowns
      for (const [enemy, cd] of orb.hitCooldowns.entries()) {
        if (cd - dt <= 0 || !enemy.active) orb.hitCooldowns.delete(enemy);
        else orb.hitCooldowns.set(enemy, cd - dt);
      }

      const dmgBase = def.baseDamage * (1 + (d.level - 1) * 0.24) * (d.evolved ? 1.7 : 1) * stats.damageMult;
      const hitRad = d.evolved ? 26 : 18;
      for (const e of enemyMgr.enemies) {
        if (!e.active || e.dying) continue;
        if (orb.hitCooldowns.has(e)) continue;
        const dx = e.x - ox;
        const dy = e.y - oy;
        const rSum = hitRad + e.radius;
        if (dx * dx + dy * dy <= rSum * rSum) {
          orb.hitCooldowns.set(e, 0.36);
          const isCrit = Math.random() < stats.critChance;
          const dist = Math.hypot(e.x - playerX, e.y - playerY) || 1;
          callbacks.onHitEnemy(
            e,
            Math.round(dmgBase * (isCrit ? 1.8 : 1)),
            isCrit,
            d.weaponId,
            (e.x - playerX) / dist,
            (e.y - playerY) / dist,
            d.weaponId === 'lechuga' ? 210 : 120,
          );
        }
      }
    }
  }

  private fireWeapon(
    w: ActiveWeaponState,
    px: number,
    py: number,
    facingX: number,
    facingY: number,
    stats: EffectiveStats,
    enemyMgr: EnemyManager,
  ): void {
    const def = WEAPONS[w.id];
    const dmg = def.baseDamage * (1 + (w.level - 1) * 0.24) * (w.evolved ? 1.75 : 1) * stats.damageMult;
    const count = def.baseCount + Math.floor((w.level - 1) / 2) + stats.bonusProjectiles + (w.evolved ? 2 : 0);
    const area = def.baseArea * stats.areaMult * (w.evolved ? 1.35 : 1 + (w.level - 1) * 0.05);
    const tex = w.evolved ? `proj_${w.id}_evo` : `proj_${w.id}`;

    const nearest = enemyMgr.findNearest(px, py, 560);
    const baseAngle = nearest
      ? Math.atan2(nearest.y - py, nearest.x - px)
      : Math.atan2(facingY || 0, facingX || 1);

    AudioManager.playSfx('shoot');

    switch (def.pattern) {
      case 'aimed_splash': {
        // Tomate -> Tormenta de Tomates (all directions burst when evolved!)
        const shots = w.evolved ? count + 5 : count;
        for (let i = 0; i < shots; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = w.evolved
            ? baseAngle + (Math.PI * 2 * i) / shots
            : baseAngle + (i - (shots - 1) / 2) * 0.16;
          this.initProj(p, w.id, w.evolved, 'linear_splash', tex, px, py, Math.cos(ang) * def.baseSpeed, Math.sin(ang) * def.baseSpeed, dmg, 13, area, 1.4, 1, 0);
        }
        break;
      }

      case 'lob_bomb':
      case 'poison_zone': {
        const shots = w.evolved ? count + 2 : count;
        for (let i = 0; i < shots; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = baseAngle + (Math.random() - 0.5) * 1.8;
          const spd = def.baseSpeed * (0.75 + Math.random() * 0.55);
          this.initProj(p, w.id, w.evolved, 'lob_bomb', tex, px, py, Math.cos(ang) * spd, Math.sin(ang) * spd, dmg, 14, area, 0.78, 1, 0);
        }
        break;
      }

      case 'bounce_acid': {
        const shots = w.evolved ? count + 3 : count;
        for (let i = 0; i < shots; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = baseAngle + (i - (shots - 1) / 2) * 0.28;
          this.initProj(p, w.id, w.evolved, 'bounce_acid', tex, px, py, Math.cos(ang) * def.baseSpeed, Math.sin(ang) * def.baseSpeed, dmg, 12, area, 2.2, 1, 2 + Math.floor(w.level / 2) + (w.evolved ? 3 : 0));
        }
        break;
      }

      case 'orbit_meteor': {
        // Evolved Papa -> Giant Falling Meteorito de Papa!
        for (let i = 0; i < Math.max(2, count); i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const tx = nearest && i === 0 ? nearest.x : px + Phaser.Math.Between(-240, 240);
          const ty = nearest && i === 0 ? nearest.y : py + Phaser.Math.Between(-180, 180);
          this.initProj(p, w.id, true, 'meteor', tex, tx - 90, ty - 340, 140, 520, dmg * 2.2, 22, area * 1.3, 0.72, 99, 0);
          p.targetX = tx;
          p.targetY = ty;
          p.sprite.setScale(2.5);
        }
        break;
      }

      case 'pierce_line': {
        // Zanahoria Perforadora -> Taladro Naranja
        for (let i = 0; i < count; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = baseAngle + (i - (count - 1) / 2) * 0.14;
          const spd = def.baseSpeed * (w.evolved ? 1.35 : 1);
          this.initProj(p, w.id, w.evolved, 'pierce_line', tex, px, py, Math.cos(ang) * spd, Math.sin(ang) * spd, dmg, 14, area, 1.5, w.evolved ? 99 : 3 + w.level, 0);
        }
        break;
      }

      case 'tricolor_pepper': {
        const colors: ('red' | 'green' | 'yellow')[] = ['red', 'green', 'yellow'];
        for (let i = 0; i < count; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = baseAngle + (i - (count - 1) / 2) * 0.24;
          this.initProj(p, w.id, w.evolved, 'pepper', tex, px, py, Math.cos(ang) * def.baseSpeed, Math.sin(ang) * def.baseSpeed, dmg, 14, area, 1.6, 1, 0);
          p.pepperColor = w.evolved ? 'tricolor' : colors[(i + Math.floor(this.orbitAngle * 3)) % 3];
        }
        break;
      }

      case 'spin_tornado': {
        // Evolved Cilantro -> Huracán Verde seeking tornadoes!
        for (let i = 0; i < Math.min(4, count); i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = (Math.PI * 2 * i) / Math.min(4, count) + this.orbitAngle;
          this.initProj(p, w.id, true, 'tornado', tex, px, py, Math.cos(ang) * 180, Math.sin(ang) * 180, dmg * 0.9, 24, area, 3.8, 99, 0);
          p.sprite.setScale(2.3);
        }
        break;
      }

      case 'sky_barrage': {
        // Brócoli Artillero -> Lluvia de Brócoli
        const drops = w.evolved ? count + 4 : count;
        for (let i = 0; i < drops; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const tx = px + Phaser.Math.Between(-260, 260);
          const ty = py + Phaser.Math.Between(-180, 180);
          this.initProj(p, w.id, w.evolved, 'sky_drop', tex, tx, ty - 310, 0, 520, dmg, 16, area, 0.65, 99, 0);
          p.targetX = tx;
          p.targetY = ty;
        }
        break;
      }

      case 'boomerang_spin': {
        // Alcachofa Giratoria -> Alcachofa Supersónica
        for (let i = 0; i < count; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = baseAngle + (i - (count - 1) / 2) * 0.35;
          const spd = def.baseSpeed * (w.evolved ? 1.45 : 1);
          this.initProj(p, w.id, w.evolved, 'boomerang', tex, px, py, Math.cos(ang) * spd, Math.sin(ang) * spd, dmg, 18, area, 1.9, 99, 0);
        }
        break;
      }

      case 'trap_bag': {
        // Bolsa de Feria -> Tormenta de Bolsas
        const bags = w.evolved ? count + 4 : count;
        for (let i = 0; i < bags; i++) {
          const p = this.acquireProjectile();
          if (!p) break;
          const ang = w.evolved
            ? (Math.PI * 2 * i) / bags + this.orbitAngle
            : baseAngle + (i - (bags - 1) / 2) * 0.25;
          this.initProj(p, w.id, w.evolved, 'trap_bag', tex, px, py, Math.cos(ang) * def.baseSpeed, Math.sin(ang) * def.baseSpeed, dmg, 16, area, 1.8, w.evolved ? 8 : 2, 0);
        }
        break;
      }
    }
  }

  private initProj(
    p: Projectile,
    weaponId: WeaponId,
    evolved: boolean,
    behavior: Projectile['behavior'],
    tex: string,
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    radius: number,
    areaRadius: number,
    life: number,
    pierceLeft: number,
    bouncesLeft: number,
  ): void {
    p.active = true;
    p.weaponId = weaponId;
    p.evolved = evolved;
    p.behavior = behavior;
    p.pepperColor = undefined;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.targetX = x;
    p.targetY = y;
    p.damage = damage;
    p.radius = radius;
    p.areaRadius = areaRadius;
    p.life = life;
    p.maxLife = life;
    p.pierceLeft = pierceLeft;
    p.bouncesLeft = bouncesLeft;
    p.hitSet.clear();
    p.sprite
      .setTexture(tex)
      .setPosition(x, y)
      .setScale(evolved ? 1.85 : 1.45)
      .setRotation(0)
      .setVisible(true);
  }

  private releaseProj(p: Projectile): void {
    p.active = false;
    p.sprite.setVisible(false).setPosition(-9999, -9999);
  }

  private detonateArea(
    x: number,
    y: number,
    radius: number,
    damage: number,
    weaponId: WeaponId,
    stats: EffectiveStats,
    enemyMgr: EnemyManager,
    callbacks: {
      onHitEnemy: (
        enemy: ActiveEnemy,
        damage: number,
        isCrit: boolean,
        weaponId: WeaponId,
        knockX: number,
        knockY: number,
        knockForce: number,
        status?: { slow?: number; freeze?: number; poisonDps?: number; poisonDur?: number },
      ) => void;
      onExplosionFx: (x: number, y: number, radius: number, color: number) => void;
    },
    opts: {
      knock: number;
      color: number;
      status?: { slow?: number; freeze?: number; poisonDps?: number; poisonDur?: number };
    },
  ): void {
    callbacks.onExplosionFx(x, y, radius, opts.color);
    AudioManager.playSfx('explosion');

    const r2 = radius * radius;
    for (const e of enemyMgr.enemies) {
      if (!e.active || e.dying) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 + e.radius * e.radius) {
        const d = Math.sqrt(d2) || 1;
        const isCrit = Math.random() < stats.critChance;
        callbacks.onHitEnemy(
          e,
          Math.round(damage * (isCrit ? 1.8 : 1)),
          isCrit,
          weaponId,
          dx / d,
          dy / d,
          opts.knock,
          opts.status,
        );
      }
    }
  }
}
