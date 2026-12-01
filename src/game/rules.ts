import {
  ACHIEVEMENTS,
  CHARACTERS,
  PASSIVE_LIST,
  PASSIVES,
  PERMANENT_UPGRADES,
  STALL_EVOLUTION_LEVELS,
  WEAPON_LIST,
  WEAPONS,
} from './data/catalog';
import type {
  AchievementId,
  ActivePassiveState,
  ActiveWeaponState,
  CharacterId,
  ChestRarity,
  ChestReward,
  EffectiveStats,
  EnemyId,
  LevelUpOption,
  PassiveId,
  PermanentUpgradeId,
  SaveData,
  WeaponId,
} from './types';

export const MAX_WEAPON_SLOTS = 6;
export const MAX_PASSIVE_SLOTS = 6;

export function createDefaultSaveData(): SaveData {
  const upgrades = {} as Record<PermanentUpgradeId, number>;
  for (const u of PERMANENT_UPGRADES) {
    upgrades[u.id] = 0;
  }
  return {
    version: 1,
    coins: 80, // Starter coins so player can experience the Upgrade Shop right away if desired
    lastCharacter: 'marcelo',
    upgrades,
    discoveredWeapons: ['tomate', 'lechuga'],
    evolvedWeapons: [],
    discoveredPassives: [],
    unlockedAchievements: [],
    stats: {
      totalRuns: 0,
      totalKills: 0,
      totalCoinsEarned: 0,
      totalBossesDefeated: 0,
      tomatoKills: 0,
      cumbiaKills: 0,
      bestTimeSeconds: 0,
      bestLevel: 1,
      bestKills: 0,
      completedWithMarcelo: false,
      completedWithLili: false,
    },
    settings: {
      musicVolume: 0.45,
      sfxVolume: 0.7,
      muted: false,
      screenShake: true,
      damageNumbers: true,
    },
  };
}

export function sanitizeSaveData(raw: unknown): SaveData {
  const fallback = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const safeNum = (v: unknown, def: number, min = 0, max = 1e9): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;

  const lastCharacter: CharacterId =
    obj.lastCharacter === 'lili' || obj.lastCharacter === 'marcelo'
      ? obj.lastCharacter
      : fallback.lastCharacter;

  const upgrades = { ...fallback.upgrades };
  if (obj.upgrades && typeof obj.upgrades === 'object') {
    const rawUpgrades = obj.upgrades as Record<string, unknown>;
    for (const def of PERMANENT_UPGRADES) {
      upgrades[def.id] = Math.floor(safeNum(rawUpgrades[def.id], 0, 0, def.maxLevel));
    }
  }

  const validWeapons = new Set<string>(WEAPON_LIST.map((w) => w.id));
  const validPassives = new Set<string>(PASSIVE_LIST.map((p) => p.id));
  const validAchievements = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

  const filterList = <T extends string>(arr: unknown, valid: Set<string>, def: T[]): T[] => {
    if (!Array.isArray(arr)) return [...def];
    const out = new Set<T>();
    for (const item of arr) {
      if (typeof item === 'string' && valid.has(item)) out.add(item as T);
    }
    return Array.from(out);
  };

  const rawStats = (obj.stats && typeof obj.stats === 'object' ? obj.stats : {}) as Record<string, unknown>;
  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<string, unknown>;

  return {
    version: 1,
    coins: Math.floor(safeNum(obj.coins, fallback.coins, 0, 9999999)),
    lastCharacter,
    upgrades,
    discoveredWeapons: filterList<WeaponId>(obj.discoveredWeapons, validWeapons, fallback.discoveredWeapons),
    evolvedWeapons: filterList<WeaponId>(obj.evolvedWeapons, validWeapons, []),
    discoveredPassives: filterList<PassiveId>(obj.discoveredPassives, validPassives, []),
    unlockedAchievements: filterList<AchievementId>(obj.unlockedAchievements, validAchievements, []),
    stats: {
      totalRuns: Math.floor(safeNum(rawStats.totalRuns, 0)),
      totalKills: Math.floor(safeNum(rawStats.totalKills, 0)),
      totalCoinsEarned: Math.floor(safeNum(rawStats.totalCoinsEarned, 0)),
      totalBossesDefeated: Math.floor(safeNum(rawStats.totalBossesDefeated, 0)),
      tomatoKills: Math.floor(safeNum(rawStats.tomatoKills, 0)),
      cumbiaKills: Math.floor(safeNum(rawStats.cumbiaKills, 0)),
      bestTimeSeconds: Math.floor(safeNum(rawStats.bestTimeSeconds, 0)),
      bestLevel: Math.floor(safeNum(rawStats.bestLevel, 1, 1)),
      bestKills: Math.floor(safeNum(rawStats.bestKills, 0)),
      completedWithMarcelo: Boolean(rawStats.completedWithMarcelo),
      completedWithLili: Boolean(rawStats.completedWithLili),
    },
    settings: {
      musicVolume: safeNum(rawSettings.musicVolume, fallback.settings.musicVolume, 0, 1),
      sfxVolume: safeNum(rawSettings.sfxVolume, fallback.settings.sfxVolume, 0, 1),
      muted: Boolean(rawSettings.muted),
      screenShake: rawSettings.screenShake === undefined ? true : Boolean(rawSettings.screenShake),
      damageNumbers: rawSettings.damageNumbers === undefined ? true : Boolean(rawSettings.damageNumbers),
    },
  };
}

export function getUpgradeCost(upgradeId: PermanentUpgradeId, currentLevel: number): number {
  const def = PERMANENT_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return 9999;
  return def.baseCost + currentLevel * def.costStep;
}

export function getTotalUpgradeLevels(upgrades: Record<PermanentUpgradeId, number>): number {
  let total = 0;
  for (const def of PERMANENT_UPGRADES) {
    total += upgrades[def.id] || 0;
  }
  return total;
}

export function computeStallLevel(upgrades: Record<PermanentUpgradeId, number>): number {
  const total = getTotalUpgradeLevels(upgrades);
  let level = 1;
  for (const tier of STALL_EVOLUTION_LEVELS) {
    if (total >= tier.minUpgrades) {
      level = tier.level;
    }
  }
  return level;
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 18;
  return Math.round(18 + (level - 1) * 14 + Math.pow(level - 1, 1.48) * 4);
}

export function computeEffectiveStats(
  characterId: CharacterId,
  upgrades: Record<PermanentUpgradeId, number>,
  passives: ActivePassiveState[],
): EffectiveStats {
  const char = CHARACTERS[characterId];
  const stallLevel = computeStallLevel(upgrades);

  const passiveLevel = (id: PassiveId): number =>
    passives.find((p) => p.id === id)?.level ?? 0;

  const stallHpBonus = stallLevel >= 5 ? 25 : stallLevel >= 4 ? 15 : stallLevel >= 3 ? 10 : 0;
  const stallCoinBonus =
    stallLevel >= 5 ? 0.25 : stallLevel >= 4 ? 0.15 : stallLevel >= 3 ? 0.1 : stallLevel >= 2 ? 0.05 : 0;
  const stallCumbiaBonus = stallLevel >= 5 ? 0.15 : stallLevel >= 4 ? 0.1 : 0;
  const stallProjectileBonus = stallLevel >= 5 ? 1 : 0;

  const maxHp = Math.round(
    char.baseHp +
      (upgrades.max_hp || 0) * 18 +
      passiveLevel('cajon_madera') * 22 +
      stallHpBonus,
  );
  const regen = (upgrades.regen || 0) * 0.4 + passiveLevel('termo_te') * 0.7;
  const armor = char.baseArmor + (upgrades.armor || 0) + passiveLevel('delantal_reforzado');
  const damageMult = 1 + (upgrades.damage || 0) * 0.1 + passiveLevel('guantes_carga') * 0.12;
  const attackSpeedMult = char.attackSpeedMult + (upgrades.attack_speed || 0) * 0.08;
  const critChance = 0.06 + (upgrades.crit_chance || 0) * 0.05;
  const areaMult = 1 + (upgrades.area || 0) * 0.08 + passiveLevel('parlante_portatil') * 0.12;
  const moveSpeed = Math.round(
    char.baseSpeed * (1 + (upgrades.move_speed || 0) * 0.06 + passiveLevel('zapatillas_feriante') * 0.08),
  );
  const pickupRange = Math.round(
    78 * (1 + (upgrades.pickup_range || 0) * 0.18 + passiveLevel('bolsa_grande') * 0.24),
  );
  const coinMult =
    char.coinMult + (upgrades.coin_gain || 0) * 0.15 + passiveLevel('monedero_lili') * 0.2 + stallCoinBonus;
  const xpMult = char.xpMult + (upgrades.xp_gain || 0) * 0.1;
  const chestLuck = 1 + (upgrades.chest_luck || 0) * 0.12;
  const skillCooldownMult = Math.max(0.5, 1 - (upgrades.skill_cooldown || 0) * 0.08);
  const skillPowerMult = 1 + (upgrades.skill_power || 0) * 0.15;
  const cumbiaChargeMult =
    1 + (upgrades.cumbia_charge || 0) * 0.15 + passiveLevel('parlante_portatil') * 0.18 + stallCumbiaBonus;

  return {
    maxHp,
    regen,
    armor,
    damageMult,
    attackSpeedMult,
    critChance,
    areaMult,
    moveSpeed,
    pickupRange,
    coinMult,
    xpMult,
    chestLuck,
    skillCooldownMult,
    skillPowerMult,
    cumbiaChargeMult,
    bonusProjectiles: stallProjectileBonus,
  };
}

export function getAvailableEvolutions(
  weapons: ActiveWeaponState[],
  passives: ActivePassiveState[],
): WeaponId[] {
  const passiveIds = new Set(passives.map((p) => p.id));
  const ready: WeaponId[] = [];
  for (const w of weapons) {
    const def = WEAPONS[w.id];
    if (!w.evolved && w.level >= def.maxLevel && passiveIds.has(def.evolutionPassive)) {
      ready.push(w.id);
    }
  }
  return ready;
}

export function generateLevelUpChoices(
  weapons: ActiveWeaponState[],
  passives: ActivePassiveState[],
  count = 3,
  rng: () => number = Math.random,
): LevelUpOption[] {
  const pool: LevelUpOption[] = [];
  const ownedWeaponMap = new Map(weapons.map((w) => [w.id, w]));
  const ownedPassiveMap = new Map(passives.map((p) => [p.id, p]));

  for (const def of WEAPON_LIST) {
    const owned = ownedWeaponMap.get(def.id);
    const evoPassiveName = PASSIVES[def.evolutionPassive].name;
    if (owned) {
      if (owned.level < def.maxLevel && !owned.evolved) {
        pool.push({
          kind: 'weapon_upgrade',
          id: def.id,
          title: def.name,
          subtitle: `Arma · Nivel ${owned.level} → ${owned.level + 1}`,
          description:
            owned.level + 1 === def.maxLevel
              ? `¡Nivel máximo! Combina con ${evoPassiveName} en un cofre para evolucionar a ${def.evolvedName}.`
              : '+22% daño, mejor cadencia y proyectiles mejorados.',
          badge: `NV ${owned.level + 1}`,
          color: def.color,
          evolutionHint: `Evoluciona con ${evoPassiveName}`,
        });
      }
    } else if (weapons.length < MAX_WEAPON_SLOTS) {
      pool.push({
        kind: 'weapon_new',
        id: def.id,
        title: def.name,
        subtitle: 'Nueva Arma Vegetal',
        description: def.description,
        badge: 'NUEVA',
        color: def.color,
        evolutionHint: `Sinergia: ${evoPassiveName}`,
      });
    }
  }

  for (const pdef of PASSIVE_LIST) {
    const owned = ownedPassiveMap.get(pdef.id);
    if (owned) {
      if (owned.level < pdef.maxLevel) {
        pool.push({
          kind: 'passive_upgrade',
          id: pdef.id,
          title: pdef.name,
          subtitle: `Objeto Pasivo · Nivel ${owned.level} → ${owned.level + 1}`,
          description: pdef.shortBonus,
          badge: `NV ${owned.level + 1}`,
          color: pdef.color,
        });
      }
    } else if (passives.length < MAX_PASSIVE_SLOTS) {
      // Slightly highlight passives that match owned weapons
      const matchingWeapon = weapons.find((w) => WEAPONS[w.id].evolutionPassive === pdef.id);
      pool.push({
        kind: 'passive_new',
        id: pdef.id,
        title: pdef.name,
        subtitle: matchingWeapon ? `Sinergia con ${WEAPONS[matchingWeapon.id].name}` : 'Objeto de Feria',
        description: pdef.description,
        badge: 'PASIVO',
        color: pdef.color,
      });
    }
  }

  // Fisher-Yates shuffle with provided rng
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const chosen = pool.slice(0, count);

  if (chosen.length < count) {
    chosen.push({
      kind: 'bonus_heal',
      id: 'empanada_caliente',
      title: 'Empanada de Pino Caliente',
      subtitle: 'Recuperación Instantánea',
      description: 'Recupera +35% de tu vida máxima al instante.',
      badge: 'CURA',
      color: '#43a047',
    });
  }
  if (chosen.length < count) {
    chosen.push({
      kind: 'bonus_coins',
      id: 'propina_casero',
      title: 'Bolsa de Monedas de Feria',
      subtitle: 'Tesoro de Avenida Argentina',
      description: 'Recibe +45 monedas de feria adicionales.',
      badge: 'ORO',
      color: '#f2b705',
    });
  }

  return chosen.slice(0, count);
}

export function rollChestReward(
  weapons: ActiveWeaponState[],
  passives: ActivePassiveState[],
  luck: number,
  guaranteedEvolution = false,
  rng: () => number = Math.random,
): ChestReward {
  const readyEvos = getAvailableEvolutions(weapons, passives);
  const roll = rng() * luck;
  let rarity: ChestRarity = 'comun';
  let itemSlots = 1;

  if (readyEvos.length > 0 && (guaranteedEvolution || roll > 0.35)) {
    rarity = 'legendario';
    itemSlots = 3;
  } else if (roll > 0.92) {
    rarity = 'legendario';
    itemSlots = 3;
  } else if (roll > 0.68) {
    rarity = 'epico';
    itemSlots = 2;
  } else if (roll > 0.36) {
    rarity = 'poco_comun';
    itemSlots = 1;
  }

  const rarityCoins: Record<ChestRarity, number> = {
    comun: 25,
    poco_comun: 45,
    epico: 85,
    legendario: 150,
  };

  const items: ChestReward['items'] = [];
  const usedEvo = new Set<WeaponId>();

  if (readyEvos.length > 0) {
    const evoId = readyEvos[0];
    usedEvo.add(evoId);
    const def = WEAPONS[evoId];
    items.push({
      kind: 'evolution',
      id: evoId,
      title: def.evolvedName,
      subtitle: `¡EVOLUCIÓN DE ${def.name.toUpperCase()}!`,
      color: def.evolvedColor,
    });
  }

  const upgradableWeapons = weapons.filter(
    (w) => !w.evolved && !usedEvo.has(w.id) && w.level < WEAPONS[w.id].maxLevel,
  );
  const upgradablePassives = passives.filter((p) => p.level < PASSIVES[p.id].maxLevel);

  while (items.length < itemSlots) {
    if (upgradableWeapons.length > 0 && (rng() < 0.65 || upgradablePassives.length === 0)) {
      const idx = Math.floor(rng() * upgradableWeapons.length);
      const w = upgradableWeapons.splice(idx, 1)[0];
      const def = WEAPONS[w.id];
      items.push({
        kind: 'weapon_upgrade',
        id: w.id,
        title: def.name,
        subtitle: `Subida de Nivel (${w.level} → ${w.level + 1})`,
        color: def.color,
      });
    } else if (upgradablePassives.length > 0) {
      const idx = Math.floor(rng() * upgradablePassives.length);
      const p = upgradablePassives.splice(idx, 1)[0];
      const def = PASSIVES[p.id];
      items.push({
        kind: 'passive_upgrade',
        id: p.id,
        title: def.name,
        subtitle: `Pasivo (${p.level} → ${p.level + 1})`,
        color: def.color,
      });
    } else {
      items.push({
        kind: 'coins',
        id: 'bolsa_oro',
        title: 'Yapa de Monedas',
        subtitle: '+40 Monedas de Feria',
        color: '#f2b705',
      });
    }
  }

  return {
    rarity,
    coins: rarityCoins[rarity],
    items,
  };
}

export interface WaveConfig {
  spawnIntervalMs: number;
  maxEnemies: number;
  hpMultiplier: number;
  speedMultiplier: number;
  pool: { id: EnemyId; weight: number }[];
  label: string;
}

export function getWaveConfig(elapsedSeconds: number): WaveConfig {
  const min = elapsedSeconds / 60;

  if (min < 2) {
    // Approachable opening: gentle ramp in first 2 min
    return {
      spawnIntervalMs: Math.max(620, 1250 - elapsedSeconds * 4.5),
      maxEnemies: Math.min(42, 16 + Math.floor(elapsedSeconds / 5)),
      hpMultiplier: 1 + min * 0.12,
      speedMultiplier: 1,
      pool: [
        { id: 'cliente_apurado', weight: 6 },
        { id: 'casero_desesperado', weight: 3 },
        { id: 'nino_corredor', weight: min > 0.6 ? 2 : 0 },
        { id: 'gaviota_ladrona', weight: min > 1.0 ? 2 : 0 },
      ],
      label: 'Mañana en la Feria',
    };
  }
  if (min < 5) {
    return {
      spawnIntervalMs: 560,
      maxEnemies: 68,
      hpMultiplier: 1.35 + (min - 2) * 0.22,
      speedMultiplier: 1.04,
      pool: [
        { id: 'cliente_apurado', weight: 4 },
        { id: 'casero_desesperado', weight: 4 },
        { id: 'gaviota_ladrona', weight: 3 },
        { id: 'perro_callejero', weight: 3 },
        { id: 'carro_descontrolado', weight: 2 },
        { id: 'feriante_rival', weight: min > 3 ? 2 : 0 },
      ],
      label: 'Hora Punta de Caseros',
    };
  }
  if (min < 10) {
    return {
      spawnIntervalMs: 420,
      maxEnemies: 96,
      hpMultiplier: 2.1 + (min - 5) * 0.3,
      speedMultiplier: 1.08,
      pool: [
        { id: 'casero_desesperado', weight: 3 },
        { id: 'carro_descontrolado', weight: 3 },
        { id: 'gaviota_ladrona', weight: 3 },
        { id: 'nino_corredor', weight: 3 },
        { id: 'feriante_rival', weight: 3 },
        { id: 'perro_callejero', weight: 3 },
        { id: 'cliente_regateador', weight: 2 },
        { id: 'carro_carga', weight: min > 7 ? 2 : 0 },
      ],
      label: 'Caos de Mediodía',
    };
  }
  if (min < 15) {
    return {
      spawnIntervalMs: 330,
      maxEnemies: 122,
      hpMultiplier: 3.7 + (min - 10) * 0.42,
      speedMultiplier: 1.13,
      pool: [
        { id: 'carro_descontrolado', weight: 4 },
        { id: 'gaviota_ladrona', weight: 3 },
        { id: 'nino_corredor', weight: 3 },
        { id: 'feriante_rival', weight: 4 },
        { id: 'perro_callejero', weight: 3 },
        { id: 'cliente_regateador', weight: 4 },
        { id: 'carro_carga', weight: 3 },
      ],
      label: 'Estampida de Domingo',
    };
  }
  if (min < 20) {
    return {
      spawnIntervalMs: 260,
      maxEnemies: 145,
      hpMultiplier: 5.9 + (min - 15) * 0.55,
      speedMultiplier: 1.18,
      pool: [
        { id: 'carro_descontrolado', weight: 4 },
        { id: 'feriante_rival', weight: 4 },
        { id: 'cliente_regateador', weight: 5 },
        { id: 'carro_carga', weight: 4 },
        { id: 'gaviota_ladrona', weight: 3 },
        { id: 'perro_callejero', weight: 3 },
      ],
      label: 'Furia de Avenida Argentina',
    };
  }

  // 20+ minutes: Infinite Survival Mode
  const extraMin = min - 20;
  return {
    spawnIntervalMs: Math.max(180, 240 - extraMin * 6),
    maxEnemies: 160,
    hpMultiplier: 8.8 + extraMin * 0.9,
    speedMultiplier: Math.min(1.4, 1.2 + extraMin * 0.015),
    pool: [
      { id: 'carro_descontrolado', weight: 4 },
      { id: 'feriante_rival', weight: 4 },
      { id: 'cliente_regateador', weight: 5 },
      { id: 'carro_carga', weight: 5 },
      { id: 'gaviota_ladrona', weight: 4 },
      { id: 'perro_callejero', weight: 3 },
    ],
    label: 'Supervivencia Infinita',
  };
}

export function calculateRunCoins(params: {
  elapsedSeconds: number;
  kills: number;
  bossesDefeated: number;
  chestsOpened: number;
  coinsCollected: number;
  coinMult: number;
}): { bonusCoins: number; totalCoins: number } {
  const timeBonus = Math.floor(params.elapsedSeconds / 15) * 3;
  const killBonus = Math.floor(params.kills / 10) * 2;
  const bossBonus = params.bossesDefeated * 60;
  const chestBonus = params.chestsOpened * 12;
  const rawBonus = timeBonus + killBonus + bossBonus + chestBonus;
  const bonusCoins = Math.round(rawBonus * params.coinMult);
  return {
    bonusCoins,
    totalCoins: params.coinsCollected + bonusCoins,
  };
}

export function evaluateAchievements(
  save: SaveData,
  run: {
    characterId: CharacterId;
    elapsedSeconds: number;
    bossesDefeated: number;
    totalCoinsAfterRun: number;
    tomatoKillsTotal: number;
    cumbiaKillsTotal: number;
    discoveredWeaponsCount: number;
  },
): AchievementId[] {
  const already = new Set(save.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];

  const check = (id: AchievementId, condition: boolean) => {
    if (!already.has(id) && condition) {
      newlyUnlocked.push(id);
    }
  };

  check('primer_dia', run.elapsedSeconds >= 120);
  check('casero_frecuente', run.totalCoinsAfterRun >= 500);
  check('feriante_legendario', run.elapsedSeconds >= 600);
  check('rey_tomates', run.tomatoKillsTotal >= 500);
  check('reina_puesto', run.characterId === 'lili' && (run.bossesDefeated >= 1 || run.elapsedSeconds >= 300));
  check('marcelo_imparable', run.characterId === 'marcelo' && (run.bossesDefeated >= 1 || run.elapsedSeconds >= 300));
  check('cumbia_total', run.cumbiaKillsTotal >= 100);
  check('feria_completa', run.discoveredWeaponsCount >= WEAPON_LIST.length);

  return newlyUnlocked;
}

export function formatTimeMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
