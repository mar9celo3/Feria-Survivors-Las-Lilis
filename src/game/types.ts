export type CharacterId = 'marcelo' | 'lili';

export type WeaponId =
  | 'tomate'
  | 'lechuga'
  | 'ajo'
  | 'limon'
  | 'papa'
  | 'zanahoria'
  | 'pimenton'
  | 'cilantro'
  | 'champinon'
  | 'brocoli'
  | 'alcachofa'
  | 'bolsa';

export type PassiveId =
  | 'delantal_reforzado'
  | 'zapatillas_feriante'
  | 'guantes_carga'
  | 'bolsa_grande'
  | 'termo_te'
  | 'parlante_portatil'
  | 'monedero_lili'
  | 'cajon_madera';

export type EnemyId =
  | 'cliente_apurado'
  | 'casero_desesperado'
  | 'carro_descontrolado'
  | 'gaviota_ladrona'
  | 'nino_corredor'
  | 'feriante_rival'
  | 'perro_callejero'
  | 'cliente_regateador'
  | 'carro_carga';

export type BossId =
  | 'gaviota_gigante'
  | 'carro_caos'
  | 'cliente_domingo'
  | 'rey_regateo';

export type UpgradeCategory =
  | 'resistencia'
  | 'ataque'
  | 'movilidad'
  | 'economia'
  | 'habilidades';

export type PermanentUpgradeId =
  | 'max_hp'
  | 'regen'
  | 'armor'
  | 'damage'
  | 'attack_speed'
  | 'crit_chance'
  | 'area'
  | 'move_speed'
  | 'pickup_range'
  | 'coin_gain'
  | 'xp_gain'
  | 'chest_luck'
  | 'skill_cooldown'
  | 'skill_power'
  | 'cumbia_charge';

export type ChestRarity = 'comun' | 'poco_comun' | 'epico' | 'legendario';

export type AchievementId =
  | 'primer_dia'
  | 'casero_frecuente'
  | 'feriante_legendario'
  | 'rey_tomates'
  | 'reina_puesto'
  | 'marcelo_imparable'
  | 'cumbia_total'
  | 'feria_completa';

export type FairEventId = 'oferta_tomates' | 'camion_monedas' | 'bandada_gaviotas' | 'ola_clientes';

export type AppScreen =
  | 'title'
  | 'character-select'
  | 'upgrades'
  | 'collection'
  | 'stats'
  | 'options'
  | 'playing'
  | 'levelup'
  | 'chest'
  | 'paused'
  | 'gameover';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  subtitle: string;
  quote: string;
  imagePath: string;
  accentColor: string;
  startingWeapon: WeaponId;
  baseHp: number;
  baseSpeed: number;
  baseArmor: number;
  attackSpeedMult: number;
  coinMult: number;
  xpMult: number;
  passiveName: string;
  passiveDesc: string;
  specialName: string;
  specialDesc: string;
  specialCooldown: number;
  statBars: {
    vida: number;
    velocidad: number;
    ataque: number;
    fortuna: number;
  };
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  evolvedName: string;
  description: string;
  evolvedDescription: string;
  evolutionPassive: PassiveId;
  color: string;
  evolvedColor: string;
  baseDamage: number;
  baseCooldown: number;
  baseSpeed: number;
  baseArea: number;
  baseCount: number;
  maxLevel: number;
  pattern:
    | 'aimed_splash'
    | 'orbit_shield'
    | 'lob_bomb'
    | 'bounce_acid'
    | 'orbit_meteor'
    | 'pierce_line'
    | 'tricolor_pepper'
    | 'spin_tornado'
    | 'poison_zone'
    | 'sky_barrage'
    | 'boomerang_spin'
    | 'trap_bag';
}

export interface PassiveDef {
  id: PassiveId;
  name: string;
  description: string;
  shortBonus: string;
  color: string;
  maxLevel: number;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  xpValue: number;
  coinChance: number;
  radius: number;
  behavior:
    | 'chaser'
    | 'erratic'
    | 'charger'
    | 'swooper'
    | 'dasher'
    | 'ranged'
    | 'zigzag'
    | 'slow_tank'
    | 'heavy_plow';
}

export interface BossDef {
  id: BossId;
  name: string;
  title: string;
  spawnMinute: number;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  coinReward: number;
  xpReward: number;
  isFinalBoss?: boolean;
}

export interface PermanentUpgradeDef {
  id: PermanentUpgradeId;
  category: UpgradeCategory;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  perLevelLabel: string;
}

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  rewardCoins: number;
}

export interface ActiveWeaponState {
  id: WeaponId;
  level: number;
  evolved: boolean;
}

export interface ActivePassiveState {
  id: PassiveId;
  level: number;
}

export interface LevelUpOption {
  kind: 'weapon_new' | 'weapon_upgrade' | 'passive_new' | 'passive_upgrade' | 'bonus_heal' | 'bonus_coins';
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  color: string;
  evolutionHint?: string;
}

export interface ChestReward {
  rarity: ChestRarity;
  coins: number;
  items: {
    kind: 'evolution' | 'weapon_upgrade' | 'passive_upgrade' | 'coins';
    id: string;
    title: string;
    subtitle: string;
    color: string;
  }[];
}

export interface EffectiveStats {
  maxHp: number;
  regen: number;
  armor: number;
  damageMult: number;
  attackSpeedMult: number;
  critChance: number;
  areaMult: number;
  moveSpeed: number;
  pickupRange: number;
  coinMult: number;
  xpMult: number;
  chestLuck: number;
  skillCooldownMult: number;
  skillPowerMult: number;
  cumbiaChargeMult: number;
  bonusProjectiles: number;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  screenShake: boolean;
  damageNumbers: boolean;
}

export interface SaveData {
  version: number;
  coins: number;
  lastCharacter: CharacterId;
  upgrades: Record<PermanentUpgradeId, number>;
  discoveredWeapons: WeaponId[];
  evolvedWeapons: WeaponId[];
  discoveredPassives: PassiveId[];
  unlockedAchievements: AchievementId[];
  stats: {
    totalRuns: number;
    totalKills: number;
    totalCoinsEarned: number;
    totalBossesDefeated: number;
    tomatoKills: number;
    cumbiaKills: number;
    bestTimeSeconds: number;
    bestLevel: number;
    bestKills: number;
    completedWithMarcelo: boolean;
    completedWithLili: boolean;
  };
  settings: AudioSettings;
}

export interface HUDState {
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  elapsedSeconds: number;
  kills: number;
  coins: number;
  characterId: CharacterId;
  weapons: ActiveWeaponState[];
  passives: ActivePassiveState[];
  specialCooldown: number;
  specialMaxCooldown: number;
  cumbiaCharge: number; // 0..100
  cumbiaActive: boolean;
  activeBoss: {
    id: BossId;
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  banner: {
    text: string;
    subtext?: string;
    tone: 'gold' | 'red' | 'green' | 'purple';
    id: number;
  } | null;
  infiniteMode: boolean;
  stallLevel: number;
}

export interface RunSummary {
  characterId: CharacterId;
  victory: boolean;
  elapsedSeconds: number;
  kills: number;
  level: number;
  bossesDefeated: number;
  chestsOpened: number;
  coinsCollected: number;
  bonusCoins: number;
  totalCoinsAwarded: number;
  isNewBestTime: boolean;
  bestTimeSeconds: number;
  defeatMessage: string;
  weapons: ActiveWeaponState[];
  newAchievements: AchievementId[];
  tomatoKills: number;
  cumbiaKills: number;
}
