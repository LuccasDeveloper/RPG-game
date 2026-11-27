export type AppScreen = 'MENU' | 'PLAYING';

export type OverlayModal =
  | 'NONE'
  | 'PAUSE'
  | 'SETTINGS'
  | 'CREDITS'
  | 'LORE'
  | 'SANCTUARY'
  | 'INVENTORY'
  | 'BLACKSMITH'
  | 'MERCHANT'
  | 'MAP'
  | 'DEATH';

export type RegionId =
  | 'ashenfall'
  | 'floresta_dos_lamentos'
  | 'catacumbas_do_silencio'
  | 'catedral_sangrenta'
  | 'fortaleza_dos_reis_mortos'
  | 'abismo';

export type ItemRarity =
  | 'comum'
  | 'incomum'
  | 'raro'
  | 'epico'
  | 'lendario'
  | 'mitico';

export type InventoryCategory =
  | 'all'
  | 'weapon'
  | 'armor'
  | 'shield'
  | 'accessory'
  | 'consumable'
  | 'material'
  | 'quest';

export type EquipmentSlot =
  | 'mainWeapon'
  | 'offWeapon'
  | 'shield'
  | 'helmet'
  | 'chest'
  | 'gloves'
  | 'legs'
  | 'boots'
  | 'ring1'
  | 'ring2'
  | 'amulet';

export type WeaponSubCategory =
  | 'sword'
  | 'axe'
  | 'heavy'
  | 'dagger'
  | 'spear'
  | 'scythe'
  | 'staff';

export type ArmorPieceKind = 'helmet' | 'chest' | 'gloves' | 'legs' | 'boots';

export type ItemIconKind =
  | 'sword'
  | 'greatsword'
  | 'axe'
  | 'hammer'
  | 'dagger'
  | 'spear'
  | 'scythe'
  | 'staff'
  | 'shield'
  | 'helmet'
  | 'chest'
  | 'gloves'
  | 'legs'
  | 'boots'
  | 'ring'
  | 'amulet'
  | 'flask_hp'
  | 'potion_mana'
  | 'potion_stamina'
  | 'elixir_str'
  | 'antidote'
  | 'weapon_oil'
  | 'return_stone'
  | 'ore_iron'
  | 'ore_silver'
  | 'ancient_stone'
  | 'soul_shard'
  | 'dark_essence'
  | 'cursed_bone'
  | 'blood_crystal'
  | 'poison_root'
  | 'bone_dust'
  | 'quest_seal';

export interface CharacterAttributes {
  vitalidade: number;
  forca: number;
  resistencia: number;
  destreza: number;
  inteligencia: number;
  fe: number;
}

export interface AttributeScaling {
  forca?: number;
  destreza?: number;
  inteligencia?: number;
  fe?: number;
}

export interface AttributeRequirements {
  forca?: number;
  destreza?: number;
  inteligencia?: number;
  fe?: number;
}

export interface ItemSpecialEffect {
  id: string;
  label: string;
  description: string;
  lifestealPct?: number;
  bonusFireDamage?: number;
  bonusMagicDamage?: number;
  critMultiplierBonus?: number;
  maxWeightBonus?: number;
  maxHpBonus?: number;
  maxStaminaBonus?: number;
  maxManaBonus?: number;
  staminaRegenBonusPct?: number;
  healPowerBonusPct?: number;
  attributeBonus?: Partial<CharacterAttributes>;
}

export interface ItemDefinition {
  id: string;
  name: string;
  category: Exclude<InventoryCategory, 'all'>;
  subCategory?: WeaponSubCategory | ArmorPieceKind | 'ring' | 'amulet';
  allowedSlots?: EquipmentSlot[];
  rarity: ItemRarity;
  weight: number;
  stackable: boolean;
  maxStack: number;
  value: number; // Base price in Moedas de Cinza
  protected?: boolean; // Quest or essential items cannot be sold or discarded
  upgradeable?: boolean;
  icon: ItemIconKind;
  visualTint?: number; // Hex tint applied to knight armor or weapon slash FX

  description: string;
  lore: string;
  specialEffect?: ItemSpecialEffect;

  // Weapon stats
  damage?: number;
  magicDamage?: number;
  attackSpeed?: number; // Multiplier: 1.0 = normal, 1.35 = fast dagger, 0.72 = colossal
  range?: number; // Melee/spell reach in world px
  staminaCost?: number;
  scaling?: AttributeScaling;
  requirements?: AttributeRequirements;

  // Armor & Shield stats
  physicalDef?: number;
  magicRes?: number;
  fireRes?: number;
  poisonRes?: number;
  stability?: number; // Shield stamina efficiency (0-100)
  blockEfficiency?: number; // Shield damage reduction (0.4 - 0.95)

  // Consumable stats
  consumableEffect?:
    | 'heal'
    | 'mana'
    | 'stamina_buff'
    | 'strength_buff'
    | 'antidote'
    | 'weapon_oil'
    | 'return_sanctuary';
  effectPower?: number;
  effectDurationSec?: number;
  cooldownSec?: number;
}

export interface InventoryItemInstance {
  instanceId: string;
  itemId: string;
  quantity: number;
  upgradeLevel: number; // 0 to 10
}

export type EquippedGear = Record<EquipmentSlot, InventoryItemInstance | null>;

export type WeightTier = 'leve' | 'media' | 'pesada' | 'sobrecarga';

export interface ActiveBuff {
  id: string;
  name: string;
  effect: 'stamina_buff' | 'strength_buff' | 'antidote' | 'weapon_oil';
  remainingMs: number;
  durationMs: number;
  power: number;
}

export interface ComputedCombatStats {
  attackPower: number;
  magicAttackPower: number;
  bonusFireDamage: number;
  attackSpeed: number;
  attackRange: number;
  attackStaminaCost: number;
  weaponSubCategory: WeaponSubCategory;
  weaponSlashTint: number;

  physicalDef: number;
  magicRes: number;
  fireRes: number;
  poisonRes: number;
  shieldBlockEfficiency: number;
  shieldStability: number;

  totalWeight: number;
  maxWeight: number;
  weightRatio: number;
  weightTier: WeightTier;

  moveSpeedMultiplier: number;
  staminaRegenMultiplier: number;
  dodgeDistanceMultiplier: number;
  dodgeStaminaMultiplier: number;

  maxHp: number;
  maxStamina: number;
  maxMana: number;
  lifestealPct: number;
  critMultiplier: number;
  healPowerMultiplier: number;
  armorVisualTint: number | null;
}

export interface DroppedSouls {
  x: number;
  y: number;
  amount: number;
  regionId: RegionId;
}

export interface HotbarConfig {
  slots: [string | null, string | null, string | null, string | null]; // itemIds bound to keys 1-4
}

export interface PlayerStateSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  souls: number;
  gold: number;
  level: number;
  potions: number;
  maxPotions: number;
  isBlocking: boolean;
  isDodging: boolean;
  isDead: boolean;
  regionId: RegionId;
  regionName: string;
  subAreaName: string;
  x: number;
  y: number;
  attributes: CharacterAttributes;
  inventorySlots: Array<InventoryItemInstance | null>;
  equipped: EquippedGear;
  hotbar: HotbarConfig;
  activeBuffs: ActiveBuff[];
  computedStats: ComputedCombatStats;
  droppedSouls: DroppedSouls | null;
  enemiesDefeated: number;
  interactPrompt: string | null;
}

export interface LoreEntry {
  id: string;
  title: string;
  subtitle: string;
  body: string[];
  regionId: RegionId;
}

export type CrtPreset = 'off' | 'light' | 'classic' | 'intense';
export type ParticlesQuality = 'low' | 'medium' | 'high';

export interface GraphicsSettings {
  crtPreset: CrtPreset;
  scanlines: boolean;
  vignette: boolean;
  chromaticAberration: boolean;
  bloom: boolean;
  colorGrading: boolean;
  dynamicLighting: boolean;
  particlesQuality: ParticlesQuality;
  fogIntensity: number; // 0.0 to 1.0
  contrast: number; // 0.75 to 1.35
  saturation: number; // 0.6 to 1.35
  brightness: number; // 0.8 to 1.25
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  screenShake: boolean;
  atmosphericRain: boolean;
  showControlsHint: boolean;
  healHotkey: string; // e.g. 'Q', 'F', 'H'
  graphics: GraphicsSettings;
}

export interface SaveData {
  version: number;
  savedAt: string;
  regionId: RegionId;
  sanctuaryId: string;
  playerX: number;
  playerY: number;
  level: number;
  souls: number;
  gold: number;
  hp: number;
  mana: number;
  potions: number;
  attributes: CharacterAttributes;
  inventorySlots: Array<InventoryItemInstance | null>;
  equipped: EquippedGear;
  hotbar: HotbarConfig;
  discoveredLoreIds: string[];
  unlockedSanctuaries: string[];
  openedChestIds: string[];
  gatheredNodeIds: string[];
  defeatedBossIds: string[];
  droppedSouls: DroppedSouls | null;
  enemiesDefeated: number;
}

export interface CombatMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'souls' | 'lore' | 'danger' | 'sanctuary';
}

export type SortMode = 'category' | 'rarity' | 'weight' | 'name';
