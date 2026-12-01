import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { CollectionModal } from './components/CollectionModal';
import { GameHUD } from './components/GameHUD';
import { ChestModal, GameOverModal, LevelUpModal, PauseModal } from './components/GameplayModals';
import { OptionsModal, StatsModal } from './components/StatsAndOptionsModals';
import { TitleOverlay } from './components/TitleOverlay';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { createFeriaGame } from './game/createGame';
import { AudioManager } from './game/managers/AudioManager';
import { EventBus } from './game/managers/EventBus';
import { SaveManager } from './game/managers/SaveManager';
import { computeStallLevel } from './game/rules';
import type {
  AchievementId,
  AppScreen,
  AudioSettings,
  CharacterId,
  ChestReward,
  HUDState,
  LevelUpOption,
  PermanentUpgradeId,
  RunSummary,
  SaveData,
} from './game/types';

function createInitialHud(characterId: CharacterId, stallLevel: number): HUDState {
  return {
    hp: 115,
    maxHp: 115,
    level: 1,
    xp: 0,
    xpToNext: 18,
    elapsedSeconds: 0,
    kills: 0,
    coins: 0,
    characterId,
    weapons: [],
    passives: [],
    specialCooldown: 0,
    specialMaxCooldown: 35,
    cumbiaCharge: 35,
    cumbiaActive: false,
    activeBoss: null,
    banner: null,
    infiniteMode: false,
    stallLevel,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [save, setSave] = useState<SaveData>(() => SaveManager.getData());
  const [screen, setScreen] = useState<AppScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [hud, setHud] = useState<HUDState>(() =>
    createInitialHud(SaveManager.getData().lastCharacter, SaveManager.getStallLevel()),
  );
  const [levelUpOptions, setLevelUpOptions] = useState<LevelUpOption[]>([]);
  const [chestReward, setChestReward] = useState<ChestReward | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [achievementToast, setAchievementToast] = useState<AchievementId | null>(null);
  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;

  const stallLevel = computeStallLevel(save.upgrades);

  // Mirror state machine to document.body.dataset.state ('title' | 'playing' | 'paused' | 'gameover')
  useEffect(() => {
    const mapped =
      screen === 'playing'
        ? 'playing'
        : screen === 'paused' || screen === 'levelup' || screen === 'chest'
          ? 'paused'
          : screen === 'gameover'
            ? 'gameover'
            : 'title';
    document.body.dataset.state = mapped;
  }, [screen]);

  // Mount Phaser 3 canvas ONCE and never tear down on React HUD updates
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const game = createFeriaGame(el);

    const unsubSave = SaveManager.subscribe((next) => setSave(next));
    const unsubHud = EventBus.on('hud:update', (nextHud) => setHud(nextHud));
    const unsubLevel = EventBus.on('game:levelup', (opts) => {
      setLevelUpOptions(opts);
      setScreen('levelup');
    });
    const unsubChest = EventBus.on('game:chest', (reward) => {
      setChestReward(reward);
      setScreen('chest');
    });
    const unsubPause = EventBus.on('game:paused', (isPaused) => {
      setScreen((prev) => {
        if (prev === 'levelup' || prev === 'chest' || prev === 'gameover') return prev;
        return isPaused ? 'paused' : 'playing';
      });
    });
    const unsubGameOver = EventBus.on('game:gameover', (summary) => {
      setRunSummary(summary);
      setScreen('gameover');
    });
    const unsubAch = EventBus.on('game:achievement', (achId) => {
      setAchievementToast(achId);
      window.setTimeout(() => setAchievementToast((cur) => (cur === achId ? null : cur)), 3800);
    });

    return () => {
      unsubSave();
      unsubHud();
      unsubLevel();
      unsubChest();
      unsubPause();
      unsubGameOver();
      unsubAch();
      AudioManager.stopMusicLoop();
      game.destroy(true);
    };
  }, []);

  const startRun = useCallback((characterId: CharacterId) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    AudioManager.unlock();
    AudioManager.playSfx('click');
    SaveManager.setLastCharacter(characterId);
    setRunSummary(null);
    setChestReward(null);
    setLevelUpOptions([]);
    document.body.dataset.state = 'playing';
    setScreen('playing');
    EventBus.emit('ui:start-run', { characterId });
  }, []);

  const returnToMenu = useCallback((target: AppScreen = 'title') => {
    AudioManager.stopMusicLoop();
    setRunSummary(null);
    setChestReward(null);
    setLevelUpOptions([]);
    setScreen(target);
    EventBus.emit('ui:return-menu', undefined);
  }, []);

  // Enter / Space starts immediately from Title Screen; M toggles mute anywhere
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startRun(SaveManager.getData().lastCharacter);
      } else if (e.code === 'KeyM') {
        const cur = SaveManager.getData().settings;
        SaveManager.updateSettings({ muted: !cur.muted });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startRun]);

  const handleBuyUpgrade = (id: PermanentUpgradeId) => {
    if (SaveManager.buyUpgrade(id)) {
      const nextStall = SaveManager.getStallLevel();
      EventBus.emit('ui:stall-updated', nextStall);
    }
  };

  const handleUpdateSettings = (partial: Partial<AudioSettings>) => {
    SaveManager.updateSettings(partial);
  };

  const inActiveRun =
    screen === 'playing' || screen === 'paused' || screen === 'levelup' || screen === 'chest';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#121814]">
      {/* Isolated Phaser 3 Canvas Container */}
      <div
        ref={mountRef}
        data-testid="phaser-stage"
        className="fixed inset-0 w-full h-full z-0"
      />

      {/* Title Screen over live animated Avenida Argentina MenuScene */}
      {screen === 'title' && (
        <TitleOverlay
          save={save}
          stallLevel={stallLevel}
          onPlay={() => startRun(save.lastCharacter)}
          onNavigate={(next) => {
            AudioManager.playSfx('click');
            setScreen(next);
          }}
        />
      )}

      {/* Character Select */}
      {screen === 'character-select' && (
        <CharacterSelectModal
          selected={save.lastCharacter}
          onSelect={(id) => SaveManager.setLastCharacter(id)}
          onPlay={(id) => startRun(id)}
          onBack={() => setScreen('title')}
        />
      )}

      {/* Permanent Upgrade Shop + Las Lilis Stall Evolution */}
      {screen === 'upgrades' && (
        <UpgradeShopModal
          save={save}
          onBuyUpgrade={handleBuyUpgrade}
          onBack={() => setScreen('title')}
        />
      )}

      {/* Collection & Achievements Codex */}
      {screen === 'collection' && (
        <CollectionModal save={save} onBack={() => setScreen('title')} />
      )}

      {/* Career Stats */}
      {screen === 'stats' && <StatsModal save={save} onBack={() => setScreen('title')} />}

      {/* Audio & Gameplay Options */}
      {screen === 'options' && (
        <OptionsModal
          settings={save.settings}
          onChange={handleUpdateSettings}
          onReset={() => {
            SaveManager.resetProgress();
            EventBus.emit('ui:stall-updated', 1);
          }}
          onBack={() => setScreen('title')}
        />
      )}

      {/* Active Gameplay HUD */}
      {inActiveRun && (
        <GameHUD
          hud={hud}
          muted={save.settings.muted}
          achievementToast={achievementToast}
          onTogglePause={() => EventBus.emit('ui:toggle-pause', undefined)}
          onToggleMute={() => SaveManager.updateSettings({ muted: !save.settings.muted })}
          onJoystickMove={(x, y) => EventBus.emit('input:joystick', { x, y })}
          onTriggerSpecial={() => EventBus.emit('input:special', undefined)}
          onTriggerCumbia={() => EventBus.emit('input:cumbia', undefined)}
        />
      )}

      {/* Level Up Choice Modal */}
      {screen === 'levelup' && (
        <LevelUpModal
          level={hud.level}
          options={levelUpOptions}
          onChoose={(option) => {
            setScreen('playing');
            EventBus.emit('ui:choose-levelup', option);
          }}
        />
      )}

      {/* Treasure Chest Opening Modal */}
      {screen === 'chest' && chestReward && (
        <ChestModal
          reward={chestReward}
          onCollect={() => {
            setChestReward(null);
            setScreen('playing');
            EventBus.emit('ui:close-chest', undefined);
          }}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          settings={save.settings}
          onUpdateSettings={handleUpdateSettings}
          onResume={() => EventBus.emit('ui:toggle-pause', false)}
          onRestart={() => startRun(hud.characterId)}
          onMainMenu={() => returnToMenu('title')}
        />
      )}

      {/* Game Over / Victory Summary Modal */}
      {screen === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          onPlayAgain={() => startRun(runSummary.characterId)}
          onUpgradeStall={() => returnToMenu('upgrades')}
          onMainMenu={() => returnToMenu('title')}
        />
      )}
    </main>
  );
}
