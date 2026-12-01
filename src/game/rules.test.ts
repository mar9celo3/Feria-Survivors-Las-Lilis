import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRunCoins,
  computeEffectiveStats,
  computeStallLevel,
  createDefaultSaveData,
  evaluateAchievements,
  formatTimeMMSS,
  generateLevelUpChoices,
  getAvailableEvolutions,
  getUpgradeCost,
  getWaveConfig,
  rollChestReward,
  sanitizeSaveData,
  xpForLevel,
} from './rules';
import { WEAPON_LIST } from './data/catalog';

test('XP curve increases monotonically across levels', () => {
  let prev = xpForLevel(1);
  for (let lv = 2; lv <= 25; lv++) {
    const next = xpForLevel(lv);
    assert.ok(next > prev, `Level ${lv} XP (${next}) should exceed level ${lv - 1} (${prev})`);
    prev = next;
  }
});

test('Marcelo and Lili have distinct effective stats matching their passives', () => {
  const save = createDefaultSaveData();
  const marceloStats = computeEffectiveStats('marcelo', save.upgrades, []);
  const liliStats = computeEffectiveStats('lili', save.upgrades, []);

  assert.ok(marceloStats.attackSpeedMult > liliStats.attackSpeedMult, 'Marcelo should attack faster');
  assert.ok(marceloStats.moveSpeed > liliStats.moveSpeed, 'Marcelo should move faster');
  assert.ok(liliStats.coinMult > marceloStats.coinMult, 'Lili should earn more coins');
  assert.ok(liliStats.xpMult > marceloStats.xpMult, 'Lili should gain more XP');
});

test('Las Lilis Stall evolves from Level 1 to Level 5 as permanent upgrades are bought', () => {
  const save = createDefaultSaveData();
  assert.equal(computeStallLevel(save.upgrades), 1);

  save.upgrades.max_hp = 3;
  assert.equal(computeStallLevel(save.upgrades), 2);

  save.upgrades.damage = 4;
  assert.equal(computeStallLevel(save.upgrades), 3);

  save.upgrades.move_speed = 5;
  assert.equal(computeStallLevel(save.upgrades), 4);

  save.upgrades.coin_gain = 5;
  save.upgrades.area = 1;
  assert.equal(computeStallLevel(save.upgrades), 5);

  const lv5Stats = computeEffectiveStats('marcelo', save.upgrades, []);
  assert.equal(lv5Stats.bonusProjectiles, 1, 'Stall Level 5 grants +1 bonus projectile');
});

test('Weapon evolution unlocks at Lv 8 with matching passive and is guaranteed in chest', () => {
  const weapons = [{ id: 'tomate' as const, level: 8, evolved: false }];
  const passivesWithout = [{ id: 'termo_te' as const, level: 1 }];
  assert.deepEqual(getAvailableEvolutions(weapons, passivesWithout), []);

  const passivesWith = [{ id: 'guantes_carga' as const, level: 1 }];
  assert.deepEqual(getAvailableEvolutions(weapons, passivesWith), ['tomate']);

  const chest = rollChestReward(weapons, passivesWith, 1, true, () => 0.5);
  assert.equal(chest.rarity, 'legendario');
  assert.equal(chest.items[0].kind, 'evolution');
  assert.equal(chest.items[0].id, 'tomate');
});

test('Level-up generator never offers maxed weapons and falls back cleanly when full', () => {
  const maxWeapons = WEAPON_LIST.slice(0, 6).map((w) => ({ id: w.id, level: 8, evolved: true }));
  const maxPassives = [
    { id: 'delantal_reforzado' as const, level: 5 },
    { id: 'zapatillas_feriante' as const, level: 5 },
    { id: 'guantes_carga' as const, level: 5 },
    { id: 'bolsa_grande' as const, level: 5 },
    { id: 'termo_te' as const, level: 5 },
    { id: 'parlante_portatil' as const, level: 5 },
  ];
  const choices = generateLevelUpChoices(maxWeapons, maxPassives, 3, () => 0.25);
  assert.ok(choices.length >= 2);
  assert.ok(choices.every((c) => c.kind === 'bonus_heal' || c.kind === 'bonus_coins'));
});

test('Wave progression escalates difficulty and enters Infinite Mode after 20 minutes', () => {
  const early = getWaveConfig(30);
  const mid = getWaveConfig(420);
  const infinite = getWaveConfig(1300);

  assert.ok(mid.hpMultiplier > early.hpMultiplier);
  assert.ok(mid.maxEnemies > early.maxEnemies);
  assert.equal(infinite.label, 'Supervivencia Infinita');
  assert.ok(infinite.hpMultiplier > mid.hpMultiplier);
});

test('Save sanitization recovers gracefully from corrupt or partial JSON', () => {
  const recovered = sanitizeSaveData({
    coins: -500,
    lastCharacter: 'invalid_char',
    upgrades: { max_hp: 999, damage: 'nan' },
    discoveredWeapons: ['tomate', 'not_a_weapon'],
  });

  assert.equal(recovered.coins, 0);
  assert.equal(recovered.lastCharacter, 'marcelo');
  assert.equal(recovered.upgrades.max_hp, 5);
  assert.equal(recovered.upgrades.damage, 0);
  assert.deepEqual(recovered.discoveredWeapons, ['tomate']);
});

test('Run coins, upgrade costs, achievements, and MM:SS formatting work accurately', () => {
  assert.equal(formatTimeMMSS(0), '00:00');
  assert.equal(formatTimeMMSS(125), '02:05');
  assert.ok(getUpgradeCost('damage', 2) > getUpgradeCost('damage', 0));

  const coins = calculateRunCoins({
    elapsedSeconds: 300,
    kills: 150,
    bossesDefeated: 1,
    chestsOpened: 2,
    coinsCollected: 40,
    coinMult: 1.2,
  });
  assert.ok(coins.bonusCoins > 0);
  assert.equal(coins.totalCoins, 40 + coins.bonusCoins);

  const save = createDefaultSaveData();
  const unlocked = evaluateAchievements(save, {
    characterId: 'lili',
    elapsedSeconds: 610,
    bossesDefeated: 1,
    totalCoinsAfterRun: 600,
    tomatoKillsTotal: 520,
    cumbiaKillsTotal: 110,
    discoveredWeaponsCount: 12,
  });
  assert.equal(unlocked.includes('primer_dia'), true);
  assert.equal(unlocked.includes('casero_frecuente'), true);
  assert.equal(unlocked.includes('feriante_legendario'), true);
  assert.equal(unlocked.includes('rey_tomates'), true);
  assert.equal(unlocked.includes('reina_puesto'), true);
  assert.equal(unlocked.includes('cumbia_total'), true);
  assert.equal(unlocked.includes('feria_completa'), true);
});
