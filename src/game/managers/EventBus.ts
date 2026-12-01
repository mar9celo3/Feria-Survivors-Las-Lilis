import type {
  AchievementId,
  CharacterId,
  ChestReward,
  HUDState,
  LevelUpOption,
  RunSummary,
} from '../types';

export interface GameEvents {
  'hud:update': HUDState;
  'game:levelup': LevelUpOption[];
  'game:chest': ChestReward;
  'game:gameover': RunSummary;
  'game:achievement': AchievementId;
  'game:paused': boolean;
  'input:joystick': { x: number; y: number };
  'input:special': void;
  'input:cumbia': void;
  'ui:choose-levelup': LevelUpOption;
  'ui:close-chest': void;
  'ui:start-run': { characterId: CharacterId };
  'ui:return-menu': void;
  'ui:toggle-pause': boolean | undefined;
  'ui:stall-updated': number;
}

type Handler<T> = (payload: T) => void;

class EventBusImpl {
  private listeners = new Map<string, Set<Handler<unknown>>>();

  on<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => {
      set?.delete(handler as Handler<unknown>);
    };
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => fn(payload));
  }
}

export const EventBus = new EventBusImpl();
