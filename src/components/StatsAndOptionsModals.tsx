import React, { useState } from 'react';
import { AudioManager } from '../game/managers/AudioManager';
import { computeStallLevel, formatTimeMMSS } from '../game/rules';
import type { AudioSettings, SaveData } from '../game/types';

export function StatsModal({ save, onBack }: { save: SaveData; onBack: () => void }) {
  const stallLevel = computeStallLevel(save.upgrades);
  const rows = [
    ['Mejor tiempo sobrevivido', formatTimeMMSS(save.stats.bestTimeSeconds)],
    ['Nivel máximo alcanzado', `Nivel ${save.stats.bestLevel}`],
    ['Récord de enemigos en 1 partida', String(save.stats.bestKills)],
    ['Partidas jugadas', String(save.stats.totalRuns)],
    ['Enemigos derrotados totales', String(save.stats.totalKills)],
    ['Jefes derrotados', String(save.stats.totalBossesDefeated)],
    ['Monedas acumuladas históricamente', String(save.stats.totalCoinsEarned)],
    ['Enemigos derrotados con Tomates', String(save.stats.tomatoKills)],
    ['Enemigos derrotados con Cumbia', String(save.stats.cumbiaKills)],
    ['Nivel del Puesto Las Lilis', `Nivel ${stallLevel} / 5`],
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b100d]/88">
      <div className="feria-panel w-full max-w-xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#324739] pb-3">
          <h1 className="font-pixel text-base sm:text-lg text-[#f2b705]">
            ESTADÍSTICAS DE FERIA
          </h1>
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onBack();
            }}
            className="feria-btn-secondary px-3 py-1.5 font-pixel text-xs cursor-pointer"
          >
            VOLVER
          </button>
        </div>

        <div className="divide-y divide-[#2d3e33]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between py-2 text-sm">
              <span className="text-[#c1d0c5]">{label}</span>
              <span className="font-pixel text-xs sm:text-sm text-[#fff9e2] tabular-nums">
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OptionsModal({
  settings,
  onChange,
  onReset,
  onBack,
}: {
  settings: AudioSettings;
  onChange: (partial: Partial<AudioSettings>) => void;
  onReset: () => void;
  onBack: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b100d]/88">
      <div className="feria-panel w-full max-w-lg p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#324739] pb-3">
          <h1 className="font-pixel text-base sm:text-lg text-[#f2b705]">OPCIONES</h1>
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onBack();
            }}
            className="feria-btn-secondary px-3 py-1.5 font-pixel text-xs cursor-pointer"
          >
            VOLVER
          </button>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <label className="flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-[#dce6de] font-semibold">Volumen Música (Cumbia)</span>
              <span className="font-pixel text-xs text-[#f2b705] tabular-nums">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => onChange({ musicVolume: Number(e.target.value) })}
              className="accent-[#f2b705] cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-[#dce6de] font-semibold">Volumen Efectos (SFX)</span>
              <span className="font-pixel text-xs text-[#f2b705] tabular-nums">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => onChange({ sfxVolume: Number(e.target.value) })}
              className="accent-[#f2b705] cursor-pointer"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onChange({ muted: !settings.muted })}
              className={`py-2 px-3 text-xs font-bold cursor-pointer border-2 ${
                settings.muted
                  ? 'bg-[#6b1d1d] border-[#ef5350] text-white'
                  : 'bg-[#1f3025] border-[#4f705a] text-[#e6f0e8]'
              }`}
            >
              Sonido: {settings.muted ? 'Mudo' : 'Activo'}
            </button>
            <button
              type="button"
              onClick={() => onChange({ screenShake: !settings.screenShake })}
              className={`py-2 px-3 text-xs font-bold cursor-pointer border-2 ${
                settings.screenShake
                  ? 'bg-[#22402d] border-[#66bb6a] text-white'
                  : 'bg-[#1f2922] border-[#425548] text-[#9eb0a3]'
              }`}
            >
              Temblor: {settings.screenShake ? 'Sí' : 'No'}
            </button>
            <button
              type="button"
              onClick={() => onChange({ damageNumbers: !settings.damageNumbers })}
              className={`py-2 px-3 text-xs font-bold cursor-pointer border-2 ${
                settings.damageNumbers
                  ? 'bg-[#22402d] border-[#66bb6a] text-white'
                  : 'bg-[#1f2922] border-[#425548] text-[#9eb0a3]'
              }`}
            >
              Números: {settings.damageNumbers ? 'Sí' : 'No'}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#324739] flex items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs text-[#ef9a9a] hover:text-[#ff5252] underline cursor-pointer"
            >
              Borrar progreso guardado
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#ff8a80] font-bold">¿Reiniciar monedas y mejoras?</span>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="bg-[#c62828] text-white px-2.5 py-1 font-bold cursor-pointer"
              >
                Sí, borrar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="feria-btn-secondary px-2.5 py-1 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
