import React from 'react';
import { CHARACTERS, STALL_EVOLUTION_LEVELS } from '../game/data/catalog';
import type { AppScreen, SaveData } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';
import { CoinIcon } from './PixelIcons';

interface TitleOverlayProps {
  save: SaveData;
  stallLevel: number;
  onPlay: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function TitleOverlay({ save, stallLevel, onPlay, onNavigate }: TitleOverlayProps) {
  const selectedChar = CHARACTERS[save.lastCharacter];
  const stallInfo = STALL_EVOLUTION_LEVELS[Math.min(4, Math.max(0, stallLevel - 1))];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
      {/* Subtle edge framing scrims leaving the center Las Lilis showcase bright and clear */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,16,12,0.72) 0%, rgba(10,16,12,0.06) 30%, rgba(10,16,12,0.06) 58%, rgba(10,16,12,0.82) 100%)',
        }}
      />

      {/* Top Section: Utility bar + Custom Inline SVG Valparaíso Feria Plaque */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-5xl w-full mx-auto">
        <div className="flex items-center justify-between gap-4 w-full">
          <div className="flex items-center gap-2.5 bg-[#162019]/92 border-2 border-[#4e6b57] px-3 py-1.5 pointer-events-auto">
            <CoinIcon size={20} />
            <span className="font-pixel text-sm sm:text-base text-[#f2b705] tabular-nums">
              {save.coins}
            </span>
            <span className="text-xs text-[#b5c4b9] hidden sm:inline">Monedas</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('upgrades')}
            className="flex items-center gap-2 bg-[#162019]/92 border-2 border-[#d4a84f] px-3 py-1.5 text-left hover:bg-[#223327] transition-colors pointer-events-auto cursor-pointer"
          >
            <span className="font-pixel text-[11px] sm:text-xs text-[#f2b705] whitespace-nowrap">
              PUESTO NV.{stallLevel}
            </span>
            <span className="text-xs text-[#dce6de] hidden sm:inline whitespace-nowrap">
              · {stallInfo.name}
            </span>
          </button>
        </div>

        {/* Custom Inline SVG Title Sign anchored in upper third */}
        <svg
          viewBox="0 0 560 150"
          className="w-full max-w-[460px] h-auto drop-shadow-[0_8px_0_rgba(8,12,10,0.85)]"
          role="img"
          aria-label="Feria Survivors: Las Lilis — Caos en la Feria"
        >
          <rect x="14" y="12" width="532" height="124" fill="#18241c" stroke="#f2b705" strokeWidth="6" />
          <rect x="24" y="22" width="512" height="104" fill="#213527" stroke="#2d8a4e" strokeWidth="3" />
          {Array.from({ length: 16 }).map((_, i) => (
            <rect
              key={i}
              x={22 + i * 32.25}
              y="14"
              width="32.25"
              height="12"
              fill={i % 2 === 0 ? '#d93829' : '#f5f1e1'}
            />
          ))}
          <circle cx="38" cy="42" r="5" fill="#f2b705" />
          <circle cx="522" cy="42" r="5" fill="#f2b705" />
          <circle cx="38" cy="112" r="5" fill="#f2b705" />
          <circle cx="522" cy="112" r="5" fill="#f2b705" />
          <text
            x="280"
            y="80"
            textAnchor="middle"
            fontFamily="Silkscreen, monospace"
            fontWeight="700"
            fontSize="40"
            fill="#fff9e2"
            stroke="#0d1410"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            FERIA SURVIVORS
          </text>
          <rect x="108" y="95" width="344" height="24" fill="#d93829" stroke="#0d1410" strokeWidth="3" />
          <text
            x="280"
            y="111"
            textAnchor="middle"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="14"
            letterSpacing="2"
            fill="#fffef5"
          >
            LAS LILIS — CAOS EN LA FERIA
          </text>
        </svg>
      </div>

      {/* Center stays open so the live Phaser Las Lilis stall + Marcelo & Lili shine! */}
      <div className="flex-1" />

      {/* Bottom Dock: Clean Primary CTA + Secondary Buttons + Control Hint */}
      <div className="relative z-10 flex flex-col items-center gap-3 max-w-md w-full mx-auto pointer-events-auto">
        <button
          type="button"
          data-start="true"
          onClick={onPlay}
          className="feria-btn-primary w-full py-3.5 px-6 font-pixel text-lg sm:text-xl tracking-wider cursor-pointer flex items-center justify-center gap-3"
        >
          <span>JUGAR</span>
          <span className="text-xs font-sans font-bold text-[#fff3b0] uppercase tracking-normal">
            ({selectedChar.name})
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5 w-full">
          <button
            type="button"
            onClick={() => onNavigate('character-select')}
            className="feria-btn-secondary py-2.5 px-3 font-pixel text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <CharacterPortrait
              characterId={save.lastCharacter}
              variant="face"
              className="w-6 h-6 border border-[#d4a84f]"
            />
            <span>PERSONAJES</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upgrades')}
            className="feria-btn-secondary py-2.5 px-3 font-pixel text-xs sm:text-sm cursor-pointer whitespace-nowrap"
          >
            MEJORAS
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 w-full">
          <button
            type="button"
            onClick={() => onNavigate('collection')}
            className="feria-btn-secondary py-2 px-2 text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
          >
            Colección
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stats')}
            className="feria-btn-secondary py-2 px-2 text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
          >
            Estadísticas
          </button>
          <button
            type="button"
            onClick={() => onNavigate('options')}
            className="feria-btn-secondary py-2 px-2 text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
          >
            Opciones
          </button>
        </div>

        <div className="text-center text-xs text-[#dce5de] text-stroke-sm pt-1 pointer-events-none">
          <span>WASD / Flechas o Joystick Mover</span>
          <span className="mx-1.5 text-[#f2b705]" aria-hidden="true">·</span>
          <span>Espacio Habilidad</span>
          <span className="mx-1.5 text-[#f2b705]" aria-hidden="true">·</span>
          <span>Q Cumbia</span>
          <span className="mx-1.5 text-[#f2b705]" aria-hidden="true">·</span>
          <span>Esc Pausa</span>
        </div>
      </div>
    </div>
  );
}
