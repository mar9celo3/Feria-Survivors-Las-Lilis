import React, { useState } from 'react';
import {
  PERMANENT_UPGRADES,
  STALL_EVOLUTION_LEVELS,
  UPGRADE_CATEGORY_LABELS,
} from '../game/data/catalog';
import { AudioManager } from '../game/managers/AudioManager';
import { computeStallLevel, getTotalUpgradeLevels, getUpgradeCost } from '../game/rules';
import type { PermanentUpgradeId, SaveData, UpgradeCategory } from '../game/types';
import { CoinIcon, StallPreviewSvg } from './PixelIcons';

interface UpgradeShopModalProps {
  save: SaveData;
  onBuyUpgrade: (id: PermanentUpgradeId) => void;
  onBack: () => void;
}

const CATEGORIES: UpgradeCategory[] = [
  'resistencia',
  'ataque',
  'movilidad',
  'economia',
  'habilidades',
];

export function UpgradeShopModal({ save, onBuyUpgrade, onBack }: UpgradeShopModalProps) {
  const [activeCat, setActiveCat] = useState<UpgradeCategory>('ataque');
  const stallLevel = computeStallLevel(save.upgrades);
  const totalLevels = getTotalUpgradeLevels(save.upgrades);
  const currentStall = STALL_EVOLUTION_LEVELS[stallLevel - 1];
  const nextStall = STALL_EVOLUTION_LEVELS[stallLevel] || null;

  const filtered = PERMANENT_UPGRADES.filter((u) => u.category === activeCat);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#0b100d]/88 overflow-y-auto">
      <div className="feria-panel w-full max-w-5xl p-4 sm:p-6 my-auto flex flex-col gap-4 max-h-[92vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#324739] pb-3">
          <div>
            <h1 className="font-pixel text-base sm:text-xl text-[#f2b705]">
              MEJORAS DEL PUESTO LAS LILIS
            </h1>
            <p className="text-xs sm:text-sm text-[#b9c7bd]">
              Cada mejora permanente fortalece a tus feriantes y hace crecer visualmente el puesto.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-[#131c16] border-2 border-[#d4a84f] px-3 py-1.5">
              <CoinIcon size={20} />
              <span className="font-pixel text-base text-[#f2b705] tabular-nums" data-testid="shop-coins">
                {save.coins}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                AudioManager.playSfx('click');
                onBack();
              }}
              className="feria-btn-secondary px-3 py-2 font-pixel text-xs cursor-pointer whitespace-nowrap"
            >
              VOLVER
            </button>
          </div>
        </div>

        {/* Main 2-column content: Left = Visual Stall Evolution, Right = 5-Category Upgrade Tree */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto pr-1">
          {/* Left: El Puesto Evoluciona Contigo */}
          <div className="lg:col-span-5 feria-card p-4 flex flex-col items-center text-center gap-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#8ed1a4]">
              Evolución del Puesto · Nivel {stallLevel} / 5
            </div>

            <div className="w-full py-2 px-3 bg-[#152019] border-2 border-[#314738] flex items-center justify-center">
              <StallPreviewSvg level={stallLevel} />
            </div>

            <div>
              <h2 className="font-pixel text-sm sm:text-base text-[#fff9e2]">
                {currentStall.name}
              </h2>
              <p className="text-xs text-[#bfd0c4] mt-1">{currentStall.desc}</p>
            </div>

            <div className="w-full bg-[#152019] border border-[#3a5443] p-2.5 text-xs">
              <div className="text-[#f2b705] font-bold">Bonificación activa</div>
              <div className="text-[#eef5ef] mt-0.5">{currentStall.bonus}</div>
            </div>

            {nextStall ? (
              <div className="w-full text-left text-xs">
                <div className="flex justify-between text-[#a7b8ad] mb-1">
                  <span>Próximo nivel: {nextStall.name}</span>
                  <span className="tabular-nums font-bold text-[#f2b705]">
                    {totalLevels}/{nextStall.minUpgrades} mejoras
                  </span>
                </div>
                <div className="h-2.5 bg-[#101812] border border-[#3a5443] overflow-hidden">
                  <div
                    className="h-full bg-[#2d8a4e] transition-all duration-200"
                    style={{
                      width: `${Math.min(100, Math.round((totalLevels / nextStall.minUpgrades) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="font-pixel text-xs text-[#f2b705]">
                ¡PUESTO LEGENDARIO AL MÁXIMO!
              </div>
            )}
          </div>

          {/* Right: 5 Category Tabs + Upgrade Cards */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Categorías de mejoras">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCat === cat}
                  onClick={() => {
                    AudioManager.playSfx('click');
                    setActiveCat(cat);
                  }}
                  className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap transition-colors ${
                    activeCat === cat
                      ? 'bg-[#2d8a4e] text-[#fffef5] border-2 border-[#f2b705]'
                      : 'bg-[#19241d] text-[#b4c4b9] border-2 border-[#394f40] hover:border-[#6c8f77]'
                  }`}
                >
                  {UPGRADE_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              {filtered.map((u) => {
                const level = save.upgrades[u.id] || 0;
                const maxed = level >= u.maxLevel;
                const cost = getUpgradeCost(u.id, level);
                const canAfford = !maxed && save.coins >= cost;

                return (
                  <div
                    key={u.id}
                    className="feria-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-pixel text-xs sm:text-sm text-[#fffef5]">
                          {u.name}
                        </h3>
                        <span className="text-xs font-bold text-[#8ed1a4]">
                          {u.perLevelLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#b7c7bc] mt-0.5">{u.description}</p>
                      <div className="flex items-center gap-1 mt-2">
                        {Array.from({ length: u.maxLevel }).map((_, i) => (
                          <span
                            key={i}
                            className="h-2 w-7"
                            style={{
                              backgroundColor: i < level ? '#f2b705' : '#141d17',
                              border: '1px solid #3c5444',
                            }}
                          />
                        ))}
                        <span className="text-[11px] text-[#a7b8ad] ml-1.5 tabular-nums">
                          Nv {level}/{u.maxLevel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        AudioManager.playSfx('buy');
                        onBuyUpgrade(u.id);
                      }}
                      className={`px-4 py-2 font-pixel text-xs whitespace-nowrap flex items-center justify-center gap-1.5 min-w-[116px] ${
                        maxed
                          ? 'bg-[#1a241e] border-2 border-[#3c5444] text-[#7c9484] cursor-default'
                          : canAfford
                            ? 'feria-btn-primary cursor-pointer'
                            : 'bg-[#1e2721] border-2 border-[#3c4d41] text-[#7c8c81] cursor-not-allowed'
                      }`}
                    >
                      {maxed ? (
                        <span>MÁXIMO</span>
                      ) : (
                        <>
                          <CoinIcon size={15} />
                          <span className="tabular-nums">{cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
