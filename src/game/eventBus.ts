import type {
  CharacterAttributes,
  CombatMessage,
  EquipmentSlot,
  GameSettings,
  LoreEntry,
  PlayerStateSnapshot,
  SaveData,
  SortMode,
} from '../types/game';

export interface GameEventMap {
  'hud:update': PlayerStateSnapshot;
  'region:banner': { title: string; subtitle: string };
  'message:toast': Omit<CombatMessage, 'id'>;
  'lore:open': LoreEntry;
  'sanctuary:open': { sanctuaryId: string; name: string };
  'blacksmith:open': { name: string };
  'merchant:open': { name: string };
  'player:died': { lostSouls: number };
  'save:updated': SaveData;

  // Commands from React -> Phaser
  'game:pause': boolean;
  'game:respawn': void;
  'game:sanctuary:rest': void;
  'game:sanctuary:levelup': { attribute: keyof CharacterAttributes };
  'game:settings:changed': GameSettings;
  'game:save:request': void;

  // Inventory & Equipment actions
  'inv:equip': { slotIndex: number; targetSlot?: EquipmentSlot };
  'inv:unequip': { equipSlot: EquipmentSlot; targetSlotIndex?: number };
  'inv:move': { fromIndex: number; toIndex: number };
  'inv:split': { slotIndex: number; amount?: number };
  'inv:discard': { slotIndex: number; amount?: number };
  'inv:sort': { mode: SortMode };
  'inv:use': { slotIndex?: number; itemId?: string };
  'inv:swapWeapons': void;
  'inv:bindHotbar': { hotbarIndex: 0 | 1 | 2 | 3; itemId: string | null };

  // Blacksmith & Merchant actions
  'forge:upgrade': { instanceId: string };
  'shop:buy': { itemId: string; quantity: number };
  'shop:sell': { slotIndex: number; quantity: number };
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEventMap, Set<Listener<unknown>>>();

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<unknown>);
    return () => {
      set?.delete(listener as Listener<unknown>);
    };
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => {
      (fn as Listener<GameEventMap[K]>)(payload);
    });
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const gameEventBus = new TypedEventBus();
