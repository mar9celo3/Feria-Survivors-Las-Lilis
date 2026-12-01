import React, { useEffect, useState } from 'react';
import { ACHIEVEMENTS, CHARACTERS, WEAPONS } from '../game/data/catalog';
import { AudioManager } from '../game/managers/AudioManager';
import { formatTimeMMSS } from '../game/rules';
import type {
  AudioSettings,
  ChestReward,
  LevelUpOption,
  PassiveId,
  RunSummary,
  WeaponId,
} from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';
import { CoinIcon, PassiveIcon, WeaponIcon } from './PixelIcons';

export function LevelUpModal({
  level,
  options,
  onChoose,
}: {
  level: number;
  options: LevelUpOption[];
  onChoose: (option: LevelUpOption) => void;
}) {
  // Support quick 1-3 keyboard selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const idx = e.key === '1' ? 0 : e.key === '2' ? 1 : e.key === '3' ? 2 : -1;
      if (idx >= 0 && options[idx]) {
        e.preventDefault();
        AudioManager.playSfx('buy');
        onChoose(options[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, onChoose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#0a0f0c]/85 overflow-y-auto">
      <div className="feria-panel w-full max-w-3xl p-4 sm:p-6 my-auto">
        <div className="text-center mb-4">
          <div className="font-pixel text-xs text-[#8ed1a4] tracking-wider">
            ¡SUBIDA DE NIVEL!
          </div>
          <h2 className="font-pixel text-lg sm:text-2xl text-[#f2b705] mt-1">
            NIVEL {level} — ELIGE UNA MEJORA
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {options.map((opt, idx) => (
            <button
              key={`${opt.kind}-${opt.id}`}
              type="button"
              onClick={() => {
                AudioManager.playSfx('buy');
                onChoose(opt);
              }}
              className="feria-card p-4 text-left flex flex-col gap-2.5 hover:border-[#f2b705] hover:bg-[#2a3b30] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-11 h-11 flex items-center justify-center border-2 bg-[#141d17]"
                  style={{ borderColor: opt.color }}
                >
                  {(opt.kind === 'weapon_new' || opt.kind === 'weapon_upgrade') && (
                    <WeaponIcon id={opt.id as WeaponId} size={28} />
                  )}
                  {(opt.kind === 'passive_new' || opt.kind === 'passive_upgrade') && (
                    <PassiveIcon id={opt.id as PassiveId} size={26} />
                  )}
                  {opt.kind === 'bonus_heal' && (
                    <span className="font-pixel text-base text-[#66bb6a]">+HP</span>
                  )}
                  {opt.kind === 'bonus_coins' && <CoinIcon size={24} />}
                </div>
                <span
                  className="font-pixel text-[10px] px-2 py-0.5 border text-[#fffef5]"
                  style={{ borderColor: opt.color, backgroundColor: '#141d17' }}
                >
                  {opt.badge}
                </span>
              </div>

              <div>
                <h3 className="font-pixel text-xs sm:text-sm text-[#fff9e2] group-hover:text-[#f2b705]">
                  {opt.title}
                </h3>
                <div className="text-[11px] font-bold text-[#8ed1a4] mt-0.5">{opt.subtitle}</div>
              </div>

              <p className="text-xs text-[#d0ddd4] flex-1">{opt.description}</p>

              {opt.evolutionHint && (
                <div className="text-[11px] text-[#f2b705] pt-1.5 border-t border-[#32463a]">
                  {opt.evolutionHint}
                </div>
              )}

              <div className="text-[10px] text-[#8fa396] font-bold uppercase pt-1">
                Tecla [{idx + 1}] o tocar para elegir
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ChestModal({
  reward,
  onCollect,
}: {
  reward: ChestReward;
  onCollect: () => void;
}) {
  const [opened, setOpened] = useState(false);

  const rarityConfig = {
    comun: { label: 'COFRE COMÚN', color: '#cfd8dc', bg: '#272320' },
    poco_comun: { label: 'COFRE POCO COMÚN', color: '#66bb6a', bg: '#16291c' },
    epico: { label: 'COFRE ÉPICO', color: '#ce93d8', bg: '#241430' },
    legendario: { label: 'COFRE LEGENDARIO', color: '#f2b705', bg: '#2e2208' },
  }[reward.rarity];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0a0f0c]/88">
      <div
        className="w-full max-w-md p-6 border-4 text-center flex flex-col items-center gap-4 shadow-[0_8px_0_#0b100d]"
        style={{ backgroundColor: rarityConfig.bg, borderColor: rarityConfig.color }}
      >
        <div className="font-pixel text-sm sm:text-base" style={{ color: rarityConfig.color }}>
          {rarityConfig.label}
        </div>

        {!opened ? (
          <>
            <svg viewBox="0 0 80 68" className="w-28 h-24 pixelated" aria-hidden="true">
              <rect x="8" y="16" width="64" height="44" fill="#4e342e" stroke="#0d1410" strokeWidth="4" />
              <rect x="12" y="20" width="56" height="36" fill={rarityConfig.color} opacity="0.7" />
              <rect x="8" y="32" width="64" height="8" fill="#f2b705" />
              <rect x="34" y="28" width="12" height="16" fill="#fff9c4" stroke="#0d1410" strokeWidth="2" />
            </svg>
            <p className="text-sm text-[#e6efe8]">
              ¡Un tesoro escondido entre los cajones de la feria!
            </p>
            <button
              type="button"
              onClick={() => {
                AudioManager.playSfx('chest');
                setOpened(true);
              }}
              className="feria-btn-primary w-full py-3 font-pixel text-sm cursor-pointer"
            >
              ABRIR COFRE
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 font-pixel text-base text-[#f2b705]">
              <CoinIcon size={22} />
              <span>+{reward.coins} MONEDAS</span>
            </div>

            <div className="w-full flex flex-col gap-2">
              {reward.items.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="bg-[#141d17] border-2 p-3 flex items-center gap-3 text-left"
                  style={{ borderColor: item.color }}
                >
                  <div className="w-10 h-10 bg-[#0d1410] flex items-center justify-center shrink-0">
                    {item.kind === 'evolution' || item.kind === 'weapon_upgrade' ? (
                      <WeaponIcon id={item.id as WeaponId} evolved={item.kind === 'evolution'} size={26} />
                    ) : item.kind === 'passive_upgrade' ? (
                      <PassiveIcon id={item.id as PassiveId} size={24} />
                    ) : (
                      <CoinIcon size={22} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-xs text-[#fffef5]">{item.title}</div>
                    <div className="text-xs font-bold" style={{ color: item.color }}>
                      {item.subtitle}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                AudioManager.playSfx('click');
                onCollect();
              }}
              className="feria-btn-primary w-full py-3 font-pixel text-sm cursor-pointer"
            >
              RECOGER Y CONTINUAR
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function PauseModal({
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onMainMenu,
}: {
  settings: AudioSettings;
  onUpdateSettings: (partial: Partial<AudioSettings>) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0a0f0c]/82">
      <div className="feria-panel w-full max-w-sm p-5 flex flex-col gap-4">
        <h2 className="font-pixel text-xl text-[#f2b705] text-center">PAUSA</h2>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onResume();
            }}
            className="feria-btn-primary py-3 font-pixel text-sm cursor-pointer"
          >
            CONTINUAR
          </button>
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onRestart();
            }}
            className="feria-btn-secondary py-2.5 font-pixel text-xs cursor-pointer"
          >
            REINICIAR PARTIDA
          </button>
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onMainMenu();
            }}
            className="feria-btn-secondary py-2.5 font-pixel text-xs cursor-pointer"
          >
            MENÚ PRINCIPAL
          </button>
        </div>

        <div className="pt-3 border-t border-[#324739] flex flex-col gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-[#d4e0d8]">
              <span>Música</span>
              <span className="tabular-nums text-[#f2b705]">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
              className="accent-[#f2b705]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-[#d4e0d8]">
              <span>Efectos</span>
              <span className="tabular-nums text-[#f2b705]">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
              className="accent-[#f2b705]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal({
  summary,
  onPlayAgain,
  onUpgradeStall,
  onMainMenu,
}: {
  summary: RunSummary;
  onPlayAgain: () => void;
  onUpgradeStall: () => void;
  onMainMenu: () => void;
}) {
  const char = CHARACTERS[summary.characterId];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#090d0a]/88 overflow-y-auto">
      <div className="feria-panel w-full max-w-xl p-5 sm:p-6 my-auto flex flex-col gap-4">
        <div className="flex items-center gap-4 border-b-2 border-[#324739] pb-4">
          <CharacterPortrait
            characterId={summary.characterId}
            variant="face"
            className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-[#d4a84f] shrink-0"
          />
          <div className="min-w-0">
            <div
              className={`font-pixel text-lg sm:text-2xl ${
                summary.victory ? 'text-[#f2b705]' : 'text-[#ef5350]'
              }`}
            >
              {summary.victory ? '¡FERIA CONQUISTADA!' : '¡SE ACABÓ LA JORNADA!'}
            </div>
            <p className="text-sm font-semibold text-[#fff9e2] mt-1">
              {summary.defeatMessage}
            </p>
            <div className="text-xs text-[#9cb5a5] mt-0.5">
              Feriante: {char.name}
              {summary.isNewBestTime ? ' · ¡NUEVO RÉCORD PERSONAL!' : ''}
            </div>
          </div>
        </div>

        {/* Core Run Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="feria-card p-2.5">
            <div className="text-[11px] text-[#9eb5a6]">Tiempo</div>
            <div className="font-pixel text-sm sm:text-base text-[#fffef5] tabular-nums mt-0.5">
              {formatTimeMMSS(summary.elapsedSeconds)}
            </div>
          </div>
          <div className="feria-card p-2.5">
            <div className="text-[11px] text-[#9eb5a6]">Enemigos</div>
            <div className="font-pixel text-sm sm:text-base text-[#fffef5] tabular-nums mt-0.5">
              {summary.kills}
            </div>
          </div>
          <div className="feria-card p-2.5">
            <div className="text-[11px] text-[#9eb5a6]">Nivel Máx</div>
            <div className="font-pixel text-sm sm:text-base text-[#8ed1a4] tabular-nums mt-0.5">
              Nv.{summary.level}
            </div>
          </div>
          <div className="feria-card p-2.5">
            <div className="text-[11px] text-[#9eb5a6]">Jefes</div>
            <div className="font-pixel text-sm sm:text-base text-[#f2b705] tabular-nums mt-0.5">
              {summary.bossesDefeated}
            </div>
          </div>
        </div>

        {/* Coins Reward Summary */}
        <div className="bg-[#152119] border-2 border-[#d4a84f] p-3 flex items-center justify-between">
          <div className="text-xs sm:text-sm text-[#dce6de]">
            <div>Monedas ganadas esta jornada</div>
            <div className="text-[11px] text-[#9eb5a6]">
              Recogidas: {summary.coinsCollected} · Bono de feria: +{summary.bonusCoins} · Récord:{' '}
              {formatTimeMMSS(summary.bestTimeSeconds)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-pixel text-lg text-[#f2b705] tabular-nums">
            <CoinIcon size={22} />+{summary.totalCoinsAwarded}
          </div>
        </div>

        {/* Weapons Used */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#9eb5a6] mr-1">Arsenal:</span>
          {summary.weapons.map((w) => (
            <div
              key={w.id}
              className="flex items-center gap-1.5 bg-[#19241d] border border-[#3d5445] px-2 py-1 text-xs"
            >
              <WeaponIcon id={w.id} evolved={w.evolved} size={16} />
              <span className="text-[#eef5ef]">
                {w.evolved ? WEAPONS[w.id].evolvedName : WEAPONS[w.id].name}
              </span>
              <span className="text-[#f2b705] font-bold">
                {w.evolved ? '★' : `Nv.${w.level}`}
              </span>
            </div>
          ))}
        </div>

        {/* Newly Unlocked Achievements */}
        {summary.newAchievements.length > 0 && (
          <div className="bg-[#233627] border border-[#f2b705] p-2.5 text-xs">
            <div className="font-pixel text-[11px] text-[#f2b705] mb-1">
              ¡NUEVOS LOGROS DESBLOQUEADOS!
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.newAchievements.map((id) => {
                const a = ACHIEVEMENTS.find((x) => x.id === id);
                return a ? (
                  <span key={id} className="text-[#fffef5] font-bold">
                    {a.name} (+{a.rewardCoins} monedas)
                  </span>
                ) : null;
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              AudioManager.playSfx('click');
              onPlayAgain();
            }}
            className="feria-btn-primary py-3 px-3 font-pixel text-xs cursor-pointer whitespace-nowrap"
          >
            VOLVER A JUGAR
          </button>
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onUpgradeStall();
            }}
            className="feria-btn-secondary py-3 px-3 font-pixel text-xs cursor-pointer whitespace-nowrap border-[#d4a84f]"
          >
            MEJORAR PUESTO
          </button>
          <button
            type="button"
            onClick={() => {
              AudioManager.playSfx('click');
              onMainMenu();
            }}
            className="feria-btn-secondary py-3 px-3 font-pixel text-xs cursor-pointer whitespace-nowrap"
          >
            MENÚ PRINCIPAL
          </button>
        </div>
      </div>
    </div>
  );
}
