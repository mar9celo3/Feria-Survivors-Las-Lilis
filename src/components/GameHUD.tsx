import React, { useEffect, useRef, useState } from 'react';
import { ACHIEVEMENTS, CHARACTERS, PASSIVES, WEAPONS } from '../game/data/catalog';
import { formatTimeMMSS } from '../game/rules';
import type { AchievementId, HUDState } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';
import { CoinIcon, PassiveIcon, WeaponIcon } from './PixelIcons';

interface GameHUDProps {
  hud: HUDState;
  muted: boolean;
  achievementToast: AchievementId | null;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onTriggerSpecial: () => void;
  onTriggerCumbia: () => void;
}

export function GameHUD({
  hud,
  muted,
  achievementToast,
  onTogglePause,
  onToggleMute,
  onJoystickMove,
  onTriggerSpecial,
  onTriggerCumbia,
}: GameHUDProps) {
  const char = CHARACTERS[hud.characterId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const lowHp = hpPct <= 28;

  // Delayed trailing damage ghost bar for HP
  const [ghostPct, setGhostPct] = useState(hpPct);
  useEffect(() => {
    if (hpPct >= ghostPct) {
      setGhostPct(hpPct);
      return;
    }
    const t = window.setTimeout(() => setGhostPct(hpPct), 280);
    return () => window.clearTimeout(t);
  }, [hpPct, ghostPct]);

  // Analog Virtual Joystick state (stays visible while dragging)
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0, active: false });

  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobPos({ x: dx, y: dy, active: true });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setKnobPos({ x: 0, y: 0, active: false });
    onJoystickMove(0, 0);
  };

  const specialReady = hud.specialCooldown <= 0.05;
  const specialPct = specialReady
    ? 100
    : Math.max(0, Math.min(100, (1 - hud.specialCooldown / Math.max(1, hud.specialMaxCooldown)) * 100));
  const cumbiaReady = hud.cumbiaCharge >= 100 && !hud.cumbiaActive;

  const achDef = achievementToast ? ACHIEVEMENTS.find((a) => a.id === achievementToast) : null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Low-HP peripheral red warning vignette */}
      {lowHp && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 80px rgba(217, 56, 41, 0.55)',
          }}
        />
      )}

      {/* TOP XP BAR (Full Width, Ultra Compact) */}
      <div className="w-full bg-[#0d1410] border-b-2 border-[#354c3d] h-4 relative">
        <div
          className="h-full bg-[#26a69a] transition-transform duration-100 origin-left"
          style={{ transform: `scaleX(${xpPct / 100})` }}
        />
        <div className="absolute inset-0 flex items-center justify-between px-2.5 text-[10px] font-pixel text-[#fffef5] text-stroke-sm">
          <span data-testid="hud-level">NV.{hud.level}</span>
          {hud.infiniteMode && <span className="text-[#f2b705]">MODO INFINITO</span>}
          <span className="tabular-nums">
            {hud.xp}/{hud.xpToNext} XP
          </span>
        </div>
      </div>

      {/* TOP PERIMETER ROW: Left = Character + HP | Center = Timer & Kills | Right = Coins + Utility */}
      <div className="flex items-start justify-between gap-2 px-2.5 sm:px-4 pt-2">
        {/* Top-Left: Character Portrait & HP Bar */}
        <div className="flex items-center gap-2 bg-[#141e18]/90 border-2 border-[#476351] p-1.5 shadow-[0_3px_0_#0b100d]">
          <CharacterPortrait
            characterId={hud.characterId}
            variant="face"
            className="w-10 h-10 sm:w-11 sm:h-11 border border-[#d4a84f] shrink-0"
          />
          <div className="w-28 sm:w-36">
            <div className="flex items-center justify-between text-[11px] leading-none mb-1">
              <span className="font-pixel text-[#fffef5]">{char.name}</span>
              <span className="font-bold text-[#dce6de] tabular-nums" data-testid="hud-hp">
                {Math.round(hud.hp)}/{Math.round(hud.maxHp)}
              </span>
            </div>
            <div className="h-3 bg-[#101613] border border-[#2f4236] relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#f2b705]/70 transition-all duration-300"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 transition-all duration-100"
                style={{
                  width: `${hpPct}%`,
                  backgroundColor: lowHp ? '#e53935' : '#43a047',
                }}
              />
            </div>
            <div className="text-[10px] text-[#9eb5a6] mt-0.5 leading-none">
              Puesto Nv.{hud.stallLevel}
            </div>
          </div>
        </div>

        {/* Top-Center: Survival Clock + Kills */}
        <div className="flex flex-col items-center">
          <div
            className="font-pixel text-base sm:text-xl text-[#fff9e2] text-stroke tabular-nums leading-none"
            data-testid="hud-timer"
          >
            {formatTimeMMSS(hud.elapsedSeconds)}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs font-bold text-[#e2ece4] text-stroke-sm tabular-nums">
            <span data-testid="hud-kills">KO {hud.kills}</span>
            <span className="flex items-center gap-1 text-[#f2b705]" data-testid="hud-coins">
              <CoinIcon size={14} />
              {hud.coins}
            </span>
          </div>
        </div>

        {/* Top-Right: Square Utility Buttons (Mute & Pause) */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 bg-[#17231b]/95 border-2 border-[#4d6956] hover:border-[#f2b705] flex items-center justify-center text-[#f5f1e1] cursor-pointer shadow-[0_3px_0_#0b100d]"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
              {muted ? (
                <>
                  <line x1="23" y1="9" x2="17" y2="15" stroke="#ef5350" />
                  <line x1="17" y1="9" x2="23" y2="15" stroke="#ef5350" />
                </>
              ) : (
                <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pausar partida"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className="w-10 h-10 bg-[#17231b]/95 border-2 border-[#d4a84f] hover:bg-[#23362a] flex items-center justify-center text-[#f2b705] cursor-pointer shadow-[0_3px_0_#0b100d]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="4" width="5" height="16" />
              <rect x="14" y="4" width="5" height="16" />
            </svg>
          </button>
        </div>
      </div>

      {/* BOSS HP BAR (Conditional) */}
      {hud.activeBoss && (
        <div className="max-w-md w-[88%] mx-auto mt-2 bg-[#1a1014]/92 border-2 border-[#ef5350] px-3 py-1.5 shadow-[0_4px_0_#0b0709]">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-pixel text-[#ffca28] truncate">
              {hud.activeBoss.name}
              {hud.activeBoss.phase > 1 ? ` · FASE ${hud.activeBoss.phase}` : ''}
            </span>
            <span className="text-[11px] font-bold text-[#ffcdd2] tabular-nums">
              {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
            </span>
          </div>
          <div className="h-3 bg-[#10080a] border border-[#6e2226] overflow-hidden">
            <div
              className="h-full bg-[#e53935] transition-all duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* EVENT BANNER */}
      {hud.banner && (
        <div className="flex justify-center mt-2 px-4">
          <div
            key={hud.banner.id}
            className="px-4 py-1.5 border-2 text-center shadow-[0_4px_0_#0b100d]"
            style={{
              backgroundColor:
                hud.banner.tone === 'red'
                  ? 'rgba(127, 29, 29, 0.94)'
                  : hud.banner.tone === 'purple'
                    ? 'rgba(74, 20, 140, 0.94)'
                    : hud.banner.tone === 'green'
                      ? 'rgba(27, 94, 32, 0.94)'
                      : 'rgba(28, 38, 30, 0.94)',
              borderColor: hud.banner.tone === 'red' ? '#ff8a80' : '#f2b705',
            }}
          >
            <div className="font-pixel text-xs sm:text-sm text-[#fff9e2]">{hud.banner.text}</div>
            {hud.banner.subtext && (
              <div className="text-[11px] text-[#e8f0ea] font-semibold">{hud.banner.subtext}</div>
            )}
          </div>
        </div>
      )}

      {/* ACHIEVEMENT TOAST */}
      {achDef && (
        <div className="fixed top-20 right-3 z-30 bg-[#1c2b21] border-2 border-[#f2b705] px-3 py-2 shadow-[0_4px_0_#0b100d] max-w-xs">
          <div className="font-pixel text-[10px] text-[#f2b705]">¡LOGRO DESBLOQUEADO!</div>
          <div className="font-bold text-xs text-[#fffef5] mt-0.5">{achDef.name}</div>
          <div className="text-[11px] text-[#8ed1a4]">+{achDef.rewardCoins} monedas</div>
        </div>
      )}

      {/* BOTTOM-LEFT: Analog Virtual Joystick (Touch & Pointer Drag) */}
      <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 pointer-events-auto">
        <div
          ref={joyBaseRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          role="application"
          aria-label="Joystick de movimiento"
          className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full border-3 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition-opacity ${
            knobPos.active
              ? 'bg-[#17241c]/75 border-[#f2b705]'
              : 'bg-[#141f18]/48 border-[#6d8f79]/65'
          }`}
        >
          <div
            className="w-12 h-12 rounded-full border-2 border-[#f2b705] bg-[#2d8a4e]/90 shadow-[0_3px_0_#0d1410] pointer-events-none"
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
          />
        </div>
      </div>

      {/* BOTTOM-CENTER: Compact Equipped Weapons & Passives Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-1">
        <div className="flex items-center gap-1 bg-[#131c16]/88 border border-[#3d5646] px-1.5 py-1">
          {Array.from({ length: 6 }).map((_, idx) => {
            const w = hud.weapons[idx];
            return (
              <div
                key={`w-${idx}`}
                title={w ? `${w.evolved ? WEAPONS[w.id].evolvedName : WEAPONS[w.id].name} (Nv ${w.level})` : 'Espacio de arma'}
                className={`w-8 h-8 relative flex items-center justify-center border ${
                  w?.evolved
                    ? 'bg-[#36290b] border-[#f2b705]'
                    : w
                      ? 'bg-[#1b2920] border-[#4e6d58]'
                      : 'bg-[#0f1612]/70 border-[#26352b]'
                }`}
              >
                {w && (
                  <>
                    <WeaponIcon id={w.id} evolved={w.evolved} size={22} />
                    <span className="absolute -bottom-0.5 right-0.5 font-pixel text-[8px] text-[#fff9e2] text-stroke-sm">
                      {w.evolved ? '★' : w.level}
                    </span>
                  </>
                )}
              </div>
            );
          })}
          <div className="w-px h-6 bg-[#3d5646] mx-0.5" />
          {Array.from({ length: 6 }).map((_, idx) => {
            const p = hud.passives[idx];
            return (
              <div
                key={`p-${idx}`}
                title={p ? `${PASSIVES[p.id].name} (Nv ${p.level})` : 'Espacio pasivo'}
                className={`w-7 h-7 relative flex items-center justify-center border ${
                  p ? 'bg-[#1b2920] border-[#4e6d58]' : 'bg-[#0f1612]/70 border-[#26352b]'
                }`}
              >
                {p && (
                  <>
                    <PassiveIcon id={p.id} size={18} />
                    <span className="absolute -bottom-0.5 right-0.5 font-pixel text-[8px] text-[#f2b705] text-stroke-sm">
                      {p.level}
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* MOBILE COMPACT WEAPON BAR (tucked cleanly under top-left HP box so thumb zones stay clear) */}
      <div className="fixed top-[76px] left-2.5 flex sm:hidden items-center gap-1 bg-[#131c16]/85 border border-[#3d5646] px-1.5 py-0.5">
        {hud.weapons.map((w) => (
          <div
            key={w.id}
            className={`w-6 h-6 relative flex items-center justify-center border ${
              w.evolved ? 'border-[#f2b705] bg-[#36290b]' : 'border-[#4e6d58] bg-[#1b2920]'
            }`}
          >
            <WeaponIcon id={w.id} evolved={w.evolved} size={17} />
            <span className="absolute -bottom-0.5 right-0 font-pixel text-[7px] text-white">
              {w.evolved ? '★' : w.level}
            </span>
          </div>
        ))}
      </div>

      {/* BOTTOM-RIGHT: Character Special & Ultimate Cumbia Buttons */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-col sm:flex-row items-end gap-2.5 pointer-events-auto">
        {/* Cumbia Ultimate Button */}
        <button
          type="button"
          tabIndex={-1}
          disabled={!cumbiaReady}
          aria-label="Activar Cumbia a Todo Volumen"
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerCumbia();
          }}
          className={`relative w-16 h-16 sm:w-18 sm:h-18 rounded-full border-3 overflow-hidden flex flex-col items-center justify-center shadow-[0_4px_0_#0b100d] ${
            cumbiaReady
              ? 'bg-[#6a1b9a] border-[#ffeb3b] cursor-pointer animate-pulse'
              : hud.cumbiaActive
                ? 'bg-[#ab47bc] border-[#00e5ff]'
                : 'bg-[#1a1622]/90 border-[#514266] cursor-not-allowed'
          }`}
        >
          <div
            className="absolute inset-x-0 bottom-0 bg-[#9c27b0]/55 transition-all duration-150 pointer-events-none"
            style={{ height: `${hud.cumbiaCharge}%` }}
          />
          <span className="relative z-10 font-pixel text-[9px] text-[#fff9e2] leading-tight text-center px-1">
            {hud.cumbiaActive ? '¡CUMBIA!' : 'CUMBIA'}
          </span>
          <span className="relative z-10 text-[10px] font-bold text-[#ffeb3b] tabular-nums">
            {cumbiaReady ? '[Q]' : `${hud.cumbiaCharge}%`}
          </span>
        </button>

        {/* Character Special Ability Button */}
        <button
          type="button"
          tabIndex={-1}
          disabled={!specialReady}
          aria-label={`Activar habilidad especial ${char.specialName}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerSpecial();
          }}
          className={`relative w-20 h-20 rounded-full border-3 overflow-hidden flex flex-col items-center justify-center shadow-[0_4px_0_#0b100d] ${
            specialReady
              ? 'bg-[#2d8a4e] border-[#f2b705] cursor-pointer'
              : 'bg-[#16211a]/90 border-[#42594a] cursor-not-allowed'
          }`}
        >
          <div
            className="absolute inset-x-0 bottom-0 bg-[#43a047]/45 transition-all duration-150 pointer-events-none"
            style={{ height: `${specialPct}%` }}
          />
          <span className="relative z-10 font-pixel text-[9px] text-[#fffef5] leading-tight text-center px-1">
            {hud.characterId === 'marcelo' ? 'OFERTA' : 'CASEROS'}
          </span>
          <span className="relative z-10 text-[11px] font-bold text-[#f2b705] tabular-nums mt-0.5">
            {specialReady ? 'LISTO' : `${Math.ceil(hud.specialCooldown)}s`}
          </span>
          <span className="relative z-10 text-[9px] text-[#dce6de] hidden sm:inline">[ESPACIO]</span>
        </button>
      </div>
    </div>
  );
}
