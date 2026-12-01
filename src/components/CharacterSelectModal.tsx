import React, { useState } from 'react';
import { CHARACTERS, WEAPONS } from '../game/data/catalog';
import { AudioManager } from '../game/managers/AudioManager';
import type { CharacterId } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';
import { WeaponIcon } from './PixelIcons';

interface CharacterSelectModalProps {
  selected: CharacterId;
  onSelect: (id: CharacterId) => void;
  onPlay: (id: CharacterId) => void;
  onBack: () => void;
}

export function CharacterSelectModal({
  selected,
  onSelect,
  onPlay,
  onBack,
}: CharacterSelectModalProps) {
  const [inspectSheet, setInspectSheet] = useState<CharacterId | null>(null);
  const chars: CharacterId[] = ['marcelo', 'lili'];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#0b100d]/85 overflow-y-auto">
      <div className="feria-panel w-full max-w-4xl p-4 sm:p-6 my-auto">
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#324739] pb-3 mb-4">
          <div>
            <h1 className="font-pixel text-base sm:text-xl text-[#f2b705]">
              ELIGE TU FERIANTE
            </h1>
            <p className="text-xs sm:text-sm text-[#b9c7bd]">
              Marcelo y Lili juegan diferente: escoge tu estilo para defender Las Lilis.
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {chars.map((id) => {
            const c = CHARACTERS[id];
            const weapon = WEAPONS[c.startingWeapon];
            const isSelected = selected === id;
            return (
              <div
                key={id}
                className={`p-4 flex flex-col gap-3 transition-colors ${
                  isSelected
                    ? 'bg-[#253a2d] border-3 border-[#f2b705] shadow-[0_4px_0_#0e1510]'
                    : 'feria-card hover:border-[#789c84]'
                }`}
              >
                <div className="flex gap-3.5 items-start">
                  <button
                    type="button"
                    onClick={() => {
                      AudioManager.playSfx('click');
                      onSelect(id);
                    }}
                    aria-label={`Seleccionar a ${c.name}`}
                    className="w-24 sm:w-28 shrink-0 border-2 border-[#d4a84f] bg-[#13221a] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b705]"
                  >
                    <CharacterPortrait characterId={id} variant="full" className="w-full" />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-pixel text-base sm:text-lg text-[#fffef5]">
                        {c.name}
                      </h2>
                      {isSelected && (
                        <span className="font-pixel text-[10px] text-[#f2b705]">
                          ACTIVO
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#8ed1a4] mb-1.5">
                      {c.subtitle}
                    </p>
                    <p className="text-xs italic text-[#cdd8d0] mb-2.5">
                      "{c.quote}"
                    </p>

                    {/* Starting Weapon */}
                    <div className="flex items-center gap-2 text-xs text-[#edf2e9] mb-2">
                      <WeaponIcon id={weapon.id} size={20} />
                      <span className="font-semibold">Arma inicial: {weapon.name}</span>
                    </div>

                    {/* Stat Bars */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                      {(
                        [
                          ['Vida', c.statBars.vida, '#43a047'],
                          ['Veloc.', c.statBars.velocidad, '#29b6f6'],
                          ['Ataque', c.statBars.ataque, '#e53935'],
                          ['Fortuna', c.statBars.fortuna, '#f2b705'],
                        ] as const
                      ).map(([label, val, color]) => (
                        <div key={label} className="flex items-center gap-1.5">
                          <span className="w-12 text-[#a7b8ad]">{label}</span>
                          <div className="flex gap-0.5 flex-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <span
                                key={n}
                                className="h-2 flex-1"
                                style={{
                                  backgroundColor: n <= val ? color : '#141c17',
                                  border: '1px solid #2b3c31',
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Passive & Special breakdown */}
                <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#364d3e] text-xs">
                  <div>
                    <span className="font-bold text-[#8ed1a4]">Pasiva · {c.passiveName}: </span>
                    <span className="text-[#dce5de]">{c.passiveDesc}</span>
                  </div>
                  <div>
                    <span className="font-bold text-[#f2b705]">Especial · {c.specialName}: </span>
                    <span className="text-[#dce5de]">{c.specialDesc}</span>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex items-center gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      AudioManager.playSfx('click');
                      onSelect(id);
                    }}
                    className={`flex-1 py-2 px-3 font-pixel text-xs cursor-pointer ${
                      isSelected ? 'feria-btn-primary' : 'feria-btn-secondary'
                    }`}
                  >
                    {isSelected ? 'SELECCIONADO' : `ELEGIR A ${c.name.toUpperCase()}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      AudioManager.playSfx('click');
                      setInspectSheet(id);
                    }}
                    className="feria-btn-secondary py-2 px-3 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Ver Ficha
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              AudioManager.playSfx('click');
              onPlay(selected);
            }}
            className="feria-btn-primary py-3 px-8 font-pixel text-sm sm:text-base cursor-pointer"
          >
            ¡A DEFENDER CON {CHARACTERS[selected].name.toUpperCase()}!
          </button>
        </div>
      </div>

      {/* Full Original Reference Sheet Viewer */}
      {inspectSheet && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/88"
          onClick={() => setInspectSheet(null)}
        >
          <div
            className="feria-panel p-3 max-w-2xl w-full flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm text-[#f2b705]">
                FICHA ORIGINAL · {CHARACTERS[inspectSheet].name.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setInspectSheet(null)}
                className="feria-btn-secondary px-3 py-1 text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <img
              src={CHARACTERS[inspectSheet].imagePath}
              alt={`Ficha pixel art completa de ${CHARACTERS[inspectSheet].name}`}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain pixelated bg-[#0e1510]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
