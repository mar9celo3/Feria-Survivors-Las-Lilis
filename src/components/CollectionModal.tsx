import React, { useState } from 'react';
import { ACHIEVEMENTS, PASSIVE_LIST, PASSIVES, WEAPON_LIST } from '../game/data/catalog';
import { AudioManager } from '../game/managers/AudioManager';
import type { SaveData } from '../game/types';
import { CoinIcon, PassiveIcon, WeaponIcon } from './PixelIcons';

interface CollectionModalProps {
  save: SaveData;
  onBack: () => void;
}

export function CollectionModal({ save, onBack }: CollectionModalProps) {
  const [tab, setTab] = useState<'armas' | 'pasivos' | 'logros'>('armas');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#0b100d]/88 overflow-y-auto">
      <div className="feria-panel w-full max-w-4xl p-4 sm:p-6 my-auto flex flex-col gap-4 max-h-[90vh]">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#324739] pb-3">
          <div>
            <h1 className="font-pixel text-base sm:text-xl text-[#f2b705]">
              COLECCIÓN DE LA FERIA
            </h1>
            <p className="text-xs sm:text-sm text-[#b9c7bd]">
              Armas vegetales ({save.discoveredWeapons.length}/12) · Evoluciones ({save.evolvedWeapons.length}/12) · Logros ({save.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </p>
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

        <div className="flex gap-2" role="tablist">
          {(
            [
              ['armas', 'Armas y Evoluciones (12)'],
              ['pasivos', 'Objetos Pasivos (8)'],
              ['logros', 'Logros (8)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                AudioManager.playSfx('click');
                setTab(id);
              }}
              className={`px-3 py-1.5 text-xs font-bold uppercase cursor-pointer whitespace-nowrap ${
                tab === id
                  ? 'bg-[#2d8a4e] text-[#fffef5] border-2 border-[#f2b705]'
                  : 'bg-[#19241d] text-[#b4c4b9] border-2 border-[#394f40]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto pr-1 flex-1">
          {tab === 'armas' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {WEAPON_LIST.map((w) => {
                const seen = save.discoveredWeapons.includes(w.id);
                const evolved = save.evolvedWeapons.includes(w.id);
                const passive = PASSIVES[w.evolutionPassive];
                return (
                  <div key={w.id} className={`feria-card p-3 flex gap-3 ${!seen ? 'opacity-70' : ''}`}>
                    <div className="w-12 h-12 shrink-0 bg-[#141d17] border border-[#3e5747] flex items-center justify-center">
                      <WeaponIcon id={w.id} evolved={evolved} size={30} />
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-pixel text-xs text-[#fffef5]">{w.name}</h3>
                        <span className="text-[11px] font-bold text-[#8ed1a4]">
                          {evolved ? 'EVOLUCIONADA' : seen ? 'DESCUBIERTA' : 'POR DESCUBRIR'}
                        </span>
                      </div>
                      <p className="text-[#c2d1c6] mt-0.5">{w.description}</p>
                      <div className="mt-1.5 pt-1.5 border-t border-[#314538] text-[#f2b705]">
                        Nv 8 + {passive.name} → <strong>{w.evolvedName}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'pasivos' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PASSIVE_LIST.map((p) => {
                const seen = save.discoveredPassives.includes(p.id);
                return (
                  <div key={p.id} className={`feria-card p-3 flex gap-3 ${!seen ? 'opacity-75' : ''}`}>
                    <div className="w-12 h-12 shrink-0 bg-[#141d17] border border-[#3e5747] flex items-center justify-center">
                      <PassiveIcon id={p.id} size={28} />
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-pixel text-xs text-[#fffef5]">{p.name}</h3>
                        <span className="text-[#8ed1a4] font-bold">{p.shortBonus}</span>
                      </div>
                      <p className="text-[#c2d1c6] mt-1">{p.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'logros' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((a) => {
                const done = save.unlockedAchievements.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`p-3 flex items-center justify-between gap-3 ${
                      done
                        ? 'bg-[#22382a] border-2 border-[#f2b705]'
                        : 'feria-card opacity-80'
                    }`}
                  >
                    <div className="text-xs min-w-0">
                      <div className="font-pixel text-xs text-[#fffef5]">{a.name}</div>
                      <p className="text-[#c2d1c6] mt-0.5">{a.description}</p>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span
                        className={`font-pixel text-[10px] ${
                          done ? 'text-[#8ed1a4]' : 'text-[#8c9c92]'
                        }`}
                      >
                        {done ? 'LOGRADO' : 'PENDIENTE'}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-bold text-[#f2b705] tabular-nums">
                        <CoinIcon size={14} />+{a.rewardCoins}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
