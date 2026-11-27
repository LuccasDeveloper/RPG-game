import {
  DEFAULT_SETTINGS,
  INVENTORY_CAPACITY,
  SAVE_VERSION,
  createEmptyEquipment,
  createEmptyInventory,
  createNewSave,
  makeItemInstance,
} from '../saves/defaultSave';
import type { GameSettings, InventoryItemInstance, SaveData } from '../types/game';

const SAVE_STORAGE_KEY = 'ashen_realms_save_v2';
const LEGACY_SAVE_KEY_V1 = 'ashen_realms_save_v1';
const SETTINGS_STORAGE_KEY = 'ashen_realms_settings_v1';

export interface SaveProvider {
  hasSave(): boolean;
  loadSave(): SaveData | null;
  writeSave(data: SaveData): void;
  deleteSave(): void;
}

function sanitizeSlots(raw: unknown): Array<InventoryItemInstance | null> {
  const slots = createEmptyInventory();
  if (!Array.isArray(raw)) return slots;
  for (let i = 0; i < Math.min(INVENTORY_CAPACITY, raw.length); i++) {
    const entry = raw[i];
    if (
      entry &&
      typeof entry === 'object' &&
      typeof (entry as InventoryItemInstance).itemId === 'string' &&
      typeof (entry as InventoryItemInstance).quantity === 'number' &&
      (entry as InventoryItemInstance).quantity > 0
    ) {
      const inst = entry as InventoryItemInstance;
      slots[i] = {
        instanceId:
          typeof inst.instanceId === 'string' && inst.instanceId.length > 0
            ? inst.instanceId
            : makeItemInstance(inst.itemId).instanceId,
        itemId: inst.itemId,
        quantity: Math.max(1, Math.floor(inst.quantity)),
        upgradeLevel: Math.max(0, Math.min(10, Math.floor(inst.upgradeLevel ?? 0))),
      };
    }
  }
  return slots;
}

function migrateV1ToV2(v1: Record<string, unknown>): SaveData {
  const base = createNewSave();
  base.regionId = (typeof v1.regionId === 'string' ? v1.regionId : 'ashenfall') as SaveData['regionId'];
  base.playerX = typeof v1.playerX === 'number' ? v1.playerX : base.playerX;
  base.playerY = typeof v1.playerY === 'number' ? v1.playerY : base.playerY;
  base.level = typeof v1.level === 'number' ? v1.level : base.level;
  base.souls = typeof v1.souls === 'number' ? v1.souls : base.souls;
  base.hp = typeof v1.hp === 'number' ? v1.hp : base.hp;
  base.mana = typeof v1.mana === 'number' ? v1.mana : base.mana;
  base.potions = typeof v1.potions === 'number' ? v1.potions : base.potions;
  base.enemiesDefeated = typeof v1.enemiesDefeated === 'number' ? v1.enemiesDefeated : 0;

  if (v1.attributes && typeof v1.attributes === 'object') {
    base.attributes = { ...base.attributes, ...(v1.attributes as SaveData['attributes']) };
  }
  if (Array.isArray(v1.discoveredLoreIds)) {
    base.discoveredLoreIds = v1.discoveredLoreIds as string[];
  }
  if (Array.isArray(v1.openedChestIds)) {
    base.openedChestIds = v1.openedChestIds as string[];
  }
  // Map legacy weapon/items if present
  if (v1.equippedWeaponId === 'espada_sentinelas') {
    base.equipped.mainWeapon = makeItemInstance('espada_bastarda', 1, 1);
  }
  return base;
}

class LocalSaveService implements SaveProvider {
  hasSave(): boolean {
    try {
      const rawV2 = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<SaveData>;
        if (typeof parsed.version === 'number' && typeof parsed.regionId === 'string') return true;
      }
      const rawV1 = window.localStorage.getItem(LEGACY_SAVE_KEY_V1);
      if (rawV1) {
        const parsed = JSON.parse(rawV1) as Partial<SaveData>;
        return typeof parsed.regionId === 'string';
      }
      return false;
    } catch {
      return false;
    }
  }

  loadSave(): SaveData | null {
    try {
      const rawV2 = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<SaveData>;
        if (!parsed || typeof parsed.regionId !== 'string') return null;

        const fallback = createNewSave();
        const emptyEq = createEmptyEquipment();
        const rawEq = (parsed.equipped ?? {}) as Record<string, unknown>;
        const mergedEq = { ...emptyEq };
        for (const key of Object.keys(emptyEq) as Array<keyof typeof emptyEq>) {
          const entry = rawEq[key];
          if (
            entry &&
            typeof entry === 'object' &&
            typeof (entry as InventoryItemInstance).itemId === 'string'
          ) {
            const inst = entry as InventoryItemInstance;
            mergedEq[key] = {
              instanceId:
                typeof inst.instanceId === 'string' && inst.instanceId.length > 0
                  ? inst.instanceId
                  : makeItemInstance(inst.itemId).instanceId,
              itemId: inst.itemId,
              quantity: 1,
              upgradeLevel: Math.max(0, Math.min(10, Math.floor(inst.upgradeLevel ?? 0))),
            };
          }
        }

        return {
          ...fallback,
          ...parsed,
          version: SAVE_VERSION,
          gold: typeof parsed.gold === 'number' ? parsed.gold : fallback.gold,
          attributes: {
            ...fallback.attributes,
            ...(parsed.attributes ?? {}),
          },
          inventorySlots: sanitizeSlots(parsed.inventorySlots),
          equipped: mergedEq,
          hotbar: {
            slots:
              parsed.hotbar && Array.isArray(parsed.hotbar.slots) && parsed.hotbar.slots.length === 4
                ? (parsed.hotbar.slots as [string | null, string | null, string | null, string | null])
                : fallback.hotbar.slots,
          },
          discoveredLoreIds: Array.isArray(parsed.discoveredLoreIds)
            ? parsed.discoveredLoreIds
            : [],
          unlockedSanctuaries: Array.isArray(parsed.unlockedSanctuaries)
            ? parsed.unlockedSanctuaries
            : fallback.unlockedSanctuaries,
          openedChestIds: Array.isArray(parsed.openedChestIds) ? parsed.openedChestIds : [],
          gatheredNodeIds: Array.isArray(parsed.gatheredNodeIds) ? parsed.gatheredNodeIds : [],
          defeatedBossIds: Array.isArray(parsed.defeatedBossIds) ? parsed.defeatedBossIds : [],
        };
      }

      // Automatic migration from v1 save
      const rawV1 = window.localStorage.getItem(LEGACY_SAVE_KEY_V1);
      if (rawV1) {
        const parsedV1 = JSON.parse(rawV1) as Record<string, unknown>;
        const migrated = migrateV1ToV2(parsedV1);
        this.writeSave(migrated);
        return migrated;
      }

      return null;
    } catch {
      return null;
    }
  }

  writeSave(data: SaveData): void {
    try {
      const payload: SaveData = {
        ...data,
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore restricted storage errors
    }
  }

  deleteSave(): void {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_SAVE_KEY_V1);
    } catch {
      // Ignore storage errors
    }
  }

  loadSettings(): GameSettings {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        return {
          ...DEFAULT_SETTINGS,
          graphics: { ...DEFAULT_SETTINGS.graphics },
        };
      }
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        graphics: {
          ...DEFAULT_SETTINGS.graphics,
          ...(parsed.graphics ?? {}),
        },
      };
    } catch {
      return {
        ...DEFAULT_SETTINGS,
        graphics: { ...DEFAULT_SETTINGS.graphics },
      };
    }
  }

  saveSettings(settings: GameSettings): void {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }
}

export const saveService = new LocalSaveService();
