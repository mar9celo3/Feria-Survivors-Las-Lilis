import { ACHIEVEMENTS, PERMANENT_UPGRADES } from '../data/catalog';
import {
  computeStallLevel,
  createDefaultSaveData,
  evaluateAchievements,
  getUpgradeCost,
  sanitizeSaveData,
} from '../rules';
import type {
  AchievementId,
  AudioSettings,
  CharacterId,
  PassiveId,
  PermanentUpgradeId,
  SaveData,
  WeaponId,
} from '../types';

const STORAGE_KEY = 'feria_survivors_las_lilis_save_v1';

class SaveManagerImpl {
  private data: SaveData;
  private listeners = new Set<(save: SaveData) => void>();

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return createDefaultSaveData();
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSaveData();
      return sanitizeSaveData(JSON.parse(raw));
    } catch {
      return createDefaultSaveData();
    }
  }

  private persist(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      }
    } catch {
      // Ignore quota errors gracefully
    }
    const snapshot = this.getData();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  subscribe(listener: (save: SaveData) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getData(): SaveData {
    return {
      ...this.data,
      upgrades: { ...this.data.upgrades },
      discoveredWeapons: [...this.data.discoveredWeapons],
      evolvedWeapons: [...this.data.evolvedWeapons],
      discoveredPassives: [...this.data.discoveredPassives],
      unlockedAchievements: [...this.data.unlockedAchievements],
      stats: { ...this.data.stats },
      settings: { ...this.data.settings },
    };
  }

  getStallLevel(): number {
    return computeStallLevel(this.data.upgrades);
  }

  setLastCharacter(id: CharacterId): void {
    this.data.lastCharacter = id;
    this.persist();
  }

  updateSettings(partial: Partial<AudioSettings>): void {
    this.data.settings = { ...this.data.settings, ...partial };
    this.persist();
  }

  buyUpgrade(id: PermanentUpgradeId): boolean {
    const def = PERMANENT_UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    const current = this.data.upgrades[id] || 0;
    if (current >= def.maxLevel) return false;
    const cost = getUpgradeCost(id, current);
    if (this.data.coins < cost) return false;

    this.data.coins -= cost;
    this.data.upgrades[id] = current + 1;
    this.persist();
    return true;
  }

  discoverWeapon(id: WeaponId): void {
    if (!this.data.discoveredWeapons.includes(id)) {
      this.data.discoveredWeapons.push(id);
      this.persist();
    }
  }

  discoverEvolution(id: WeaponId): void {
    if (!this.data.evolvedWeapons.includes(id)) {
      this.data.evolvedWeapons.push(id);
      this.persist();
    }
  }

  discoverPassive(id: PassiveId): void {
    if (!this.data.discoveredPassives.includes(id)) {
      this.data.discoveredPassives.push(id);
      this.persist();
    }
  }

  recordRunEnd(params: {
    characterId: CharacterId;
    elapsedSeconds: number;
    kills: number;
    level: number;
    bossesDefeated: number;
    totalCoinsAwarded: number;
    tomatoKills: number;
    cumbiaKills: number;
  }): { isNewBestTime: boolean; newAchievements: AchievementId[] } {
    const prevBest = this.data.stats.bestTimeSeconds;
    const isNewBestTime = params.elapsedSeconds > prevBest;

    this.data.coins += params.totalCoinsAwarded;
    this.data.stats.totalRuns += 1;
    this.data.stats.totalKills += params.kills;
    this.data.stats.totalCoinsEarned += params.totalCoinsAwarded;
    this.data.stats.totalBossesDefeated += params.bossesDefeated;
    this.data.stats.tomatoKills += params.tomatoKills;
    this.data.stats.cumbiaKills += params.cumbiaKills;
    this.data.stats.bestTimeSeconds = Math.max(prevBest, Math.floor(params.elapsedSeconds));
    this.data.stats.bestLevel = Math.max(this.data.stats.bestLevel, params.level);
    this.data.stats.bestKills = Math.max(this.data.stats.bestKills, params.kills);

    if (params.characterId === 'marcelo' && (params.bossesDefeated >= 1 || params.elapsedSeconds >= 300)) {
      this.data.stats.completedWithMarcelo = true;
    }
    if (params.characterId === 'lili' && (params.bossesDefeated >= 1 || params.elapsedSeconds >= 300)) {
      this.data.stats.completedWithLili = true;
    }

    const newAchievements = evaluateAchievements(this.data, {
      characterId: params.characterId,
      elapsedSeconds: params.elapsedSeconds,
      bossesDefeated: params.bossesDefeated,
      totalCoinsAfterRun: this.data.stats.totalCoinsEarned,
      tomatoKillsTotal: this.data.stats.tomatoKills,
      cumbiaKillsTotal: this.data.stats.cumbiaKills,
      discoveredWeaponsCount: this.data.discoveredWeapons.length,
    });

    for (const achId of newAchievements) {
      this.data.unlockedAchievements.push(achId);
      const def = ACHIEVEMENTS.find((a) => a.id === achId);
      if (def) {
        this.data.coins += def.rewardCoins;
      }
    }

    this.persist();
    return { isNewBestTime, newAchievements };
  }

  unlockAchievementLive(achId: AchievementId): boolean {
    if (this.data.unlockedAchievements.includes(achId)) return false;
    this.data.unlockedAchievements.push(achId);
    const def = ACHIEVEMENTS.find((a) => a.id === achId);
    if (def) {
      this.data.coins += def.rewardCoins;
    }
    this.persist();
    return true;
  }

  resetProgress(): void {
    this.data = createDefaultSaveData();
    this.persist();
  }
}

export const SaveManager = new SaveManagerImpl();
