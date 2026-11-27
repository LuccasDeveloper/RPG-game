import type {
  CharacterAttributes,
  EquippedGear,
  GameSettings,
  InventoryItemInstance,
  SaveData,
} from '../types/game';

export const SAVE_VERSION = 2;
export const INVENTORY_CAPACITY = 30;

export const INITIAL_ATTRIBUTES: CharacterAttributes = {
  vitalidade: 12,
  forca: 12,
  resistencia: 12,
  destreza: 11,
  inteligencia: 9,
  fe: 9,
};

export function computeMaxHp(attrs: CharacterAttributes): number {
  return 76 + attrs.vitalidade * 6;
}

export function computeMaxStamina(attrs: CharacterAttributes): number {
  return 64 + attrs.resistencia * 5;
}

export function computeMaxMana(attrs: CharacterAttributes): number {
  return 34 + attrs.inteligencia * 4 + attrs.fe * 2;
}

export function computeBaseMaxWeight(attrs: CharacterAttributes): number {
  return Math.round((24 + attrs.resistencia * 1.8 + attrs.forca * 0.6) * 10) / 10;
}

export function computeSoulCostForLevel(level: number): number {
  return Math.round(120 + (level - 1) * 85 + Math.pow(level - 1, 1.45) * 28);
}

export const DEFAULT_GRAPHICS_SETTINGS = {
  crtPreset: 'off' as const,
  scanlines: false,
  vignette: true,
  chromaticAberration: false,
  bloom: true,
  colorGrading: true,
  dynamicLighting: true,
  particlesQuality: 'high' as const,
  fogIntensity: 0.65,
  contrast: 1.06,
  saturation: 0.96,
  brightness: 1.02,
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.72,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  screenShake: true,
  atmosphericRain: true,
  showControlsHint: true,
  healHotkey: 'Q',
  graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
};

let uidCounter = 1;
export function createInstanceId(prefix = 'itm'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function makeItemInstance(
  itemId: string,
  quantity = 1,
  upgradeLevel = 0
): InventoryItemInstance {
  return {
    instanceId: createInstanceId(itemId.slice(0, 5)),
    itemId,
    quantity,
    upgradeLevel,
  };
}

export function createEmptyEquipment(): EquippedGear {
  return {
    mainWeapon: null,
    offWeapon: null,
    shield: null,
    helmet: null,
    chest: null,
    gloves: null,
    legs: null,
    boots: null,
    ring1: null,
    ring2: null,
    amulet: null,
  };
}

export function createEmptyInventory(): Array<InventoryItemInstance | null> {
  return Array.from({ length: INVENTORY_CAPACITY }, () => null);
}

// Spawn in Ashenfall Sanctuary Courtyard just south of the Sanctuary Brazier (tile 9, 20)
export function createNewSave(): SaveData {
  const maxHp = computeMaxHp(INITIAL_ATTRIBUTES);
  const maxMana = computeMaxMana(INITIAL_ATTRIBUTES);

  const equipped = createEmptyEquipment();
  equipped.mainWeapon = makeItemInstance('espada_longa', 1, 0);
  equipped.offWeapon = makeItemInstance('adaga_cinzas', 1, 0);
  equipped.shield = makeItemInstance('escudo_vigia', 1, 0);
  equipped.helmet = makeItemInstance('soldado_capacete', 1, 0);
  equipped.chest = makeItemInstance('soldado_peitoral', 1, 0);
  equipped.boots = makeItemInstance('soldado_botas', 1, 0);

  const inventorySlots = createEmptyInventory();
  inventorySlots[0] = makeItemInstance('frasco_cura', 3, 0);
  inventorySlots[1] = makeItemInstance('pocao_mana', 2, 0);
  inventorySlots[2] = makeItemInstance('elixir_forca', 1, 0);
  inventorySlots[3] = makeItemInstance('oleo_arma', 2, 0);
  inventorySlots[4] = makeItemInstance('pedra_retorno', 1, 0);
  inventorySlots[5] = makeItemInstance('minerio_ferro', 3, 0);
  inventorySlots[6] = makeItemInstance('pedra_antiga', 2, 0);
  inventorySlots[7] = makeItemInstance('cinzas_juramento', 1, 0);

  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    regionId: 'ashenfall',
    sanctuaryId: 'ashenfall_patio',
    playerX: 9 * 32 + 16,
    playerY: 20 * 32 + 16,
    level: 1,
    souls: 150,
    gold: 180,
    hp: maxHp,
    mana: maxMana,
    potions: 3,
    attributes: { ...INITIAL_ATTRIBUTES },
    inventorySlots,
    equipped,
    hotbar: {
      slots: ['frasco_cura', 'pocao_mana', 'oleo_arma', 'elixir_forca'],
    },
    discoveredLoreIds: [],
    unlockedSanctuaries: ['ashenfall_patio'],
    openedChestIds: [],
    gatheredNodeIds: [],
    defeatedBossIds: [],
    droppedSouls: null,
    enemiesDefeated: 0,
  };
}
