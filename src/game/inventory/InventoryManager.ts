import {
  INVENTORY_CAPACITY,
  computeBaseMaxWeight,
  computeMaxHp,
  computeMaxMana,
  computeMaxStamina,
  makeItemInstance,
} from '../../saves/defaultSave';
import type {
  ActiveBuff,
  CharacterAttributes,
  ComputedCombatStats,
  EquipmentSlot,
  EquippedGear,
  InventoryItemInstance,
  ItemDefinition,
  SortMode,
  WeightTier,
} from '../../types/game';
import { RARITY_META, getItemById } from './items';

export const EQUIPMENT_SLOT_LABELS: Record<EquipmentSlot, string> = {
  mainWeapon: 'Arma Principal',
  offWeapon: 'Arma Secundária',
  shield: 'Escudo',
  helmet: 'Capacete',
  chest: 'Peitoral',
  gloves: 'Luvas',
  legs: 'Calças',
  boots: 'Botas',
  ring1: 'Anel 1',
  ring2: 'Anel 2',
  amulet: 'Amuleto',
};

export const ALL_EQUIPMENT_SLOTS: EquipmentSlot[] = [
  'mainWeapon',
  'offWeapon',
  'shield',
  'helmet',
  'chest',
  'gloves',
  'legs',
  'boots',
  'ring1',
  'ring2',
  'amulet',
];

export function getUpgradedDamage(def: ItemDefinition, upgradeLevel: number): number {
  const base = def.damage ?? 0;
  if (base <= 0) return 0;
  // +12% per upgrade level (up to +120% at +10)
  return Math.round(base * (1 + upgradeLevel * 0.12) + upgradeLevel * 1.5);
}

export function getUpgradedMagicDamage(def: ItemDefinition, upgradeLevel: number): number {
  const base = def.magicDamage ?? 0;
  if (base <= 0) return 0;
  return Math.round(base * (1 + upgradeLevel * 0.12) + upgradeLevel);
}

export function getUpgradedDefense(def: ItemDefinition, upgradeLevel: number): number {
  const base = def.physicalDef ?? 0;
  if (base <= 0) return 0;
  return Math.round(base * (1 + upgradeLevel * 0.1) + upgradeLevel * 0.8);
}

export function getUpgradedStability(def: ItemDefinition, upgradeLevel: number): number {
  const base = def.stability ?? 0;
  if (base <= 0) return 0;
  return Math.min(95, Math.round(base + upgradeLevel * 1.8));
}

export function checkRequirements(
  def: ItemDefinition,
  attributes: CharacterAttributes
): { met: boolean; missing: string[] } {
  const req = def.requirements;
  if (!req) return { met: true, missing: [] };
  const missing: string[] = [];
  if (req.forca && attributes.forca < req.forca) {
    missing.push(`Força ${req.forca}`);
  }
  if (req.destreza && attributes.destreza < req.destreza) {
    missing.push(`Destreza ${req.destreza}`);
  }
  if (req.inteligencia && attributes.inteligencia < req.inteligencia) {
    missing.push(`Inteligência ${req.inteligencia}`);
  }
  if (req.fe && attributes.fe < req.fe) {
    missing.push(`Fé ${req.fe}`);
  }
  return { met: missing.length === 0, missing };
}

export function getEffectiveAttributes(
  base: CharacterAttributes,
  equipped: EquippedGear
): CharacterAttributes {
  const out: CharacterAttributes = { ...base };
  for (const slot of ALL_EQUIPMENT_SLOTS) {
    const inst = equipped[slot];
    if (!inst) continue;
    const bonus = getItemById(inst.itemId)?.specialEffect?.attributeBonus;
    if (!bonus) continue;
    if (bonus.vitalidade) out.vitalidade += bonus.vitalidade;
    if (bonus.forca) out.forca += bonus.forca;
    if (bonus.resistencia) out.resistencia += bonus.resistencia;
    if (bonus.destreza) out.destreza += bonus.destreza;
    if (bonus.inteligencia) out.inteligencia += bonus.inteligencia;
    if (bonus.fe) out.fe += bonus.fe;
  }
  return out;
}

export function computeWeaponPower(
  inst: InventoryItemInstance | null,
  attrs: CharacterAttributes
): { physical: number; magic: number } {
  if (!inst) {
    // Bare fists fallback
    return { physical: Math.round(6 + attrs.forca * 0.5), magic: 0 };
  }
  const def = getItemById(inst.itemId);
  if (!def) return { physical: 8, magic: 0 };

  const basePhys = getUpgradedDamage(def, inst.upgradeLevel);
  const baseMag = getUpgradedMagicDamage(def, inst.upgradeLevel);
  const sc = def.scaling ?? {};
  const upgradeScaleBoost = 1 + inst.upgradeLevel * 0.04;

  const physScale =
    ((sc.forca ?? 0) * attrs.forca + (sc.destreza ?? 0) * attrs.destreza) *
    0.72 *
    upgradeScaleBoost;
  const magScale =
    ((sc.inteligencia ?? 0) * attrs.inteligencia + (sc.fe ?? 0) * attrs.fe) *
    0.75 *
    upgradeScaleBoost;

  const req = checkRequirements(def, attrs);
  const penalty = req.met ? 1.0 : 0.6;

  return {
    physical: Math.max(1, Math.round((basePhys + physScale) * penalty)),
    magic: Math.max(0, Math.round((baseMag + magScale) * penalty)),
  };
}

export function computeInventoryWeight(
  slots: Array<InventoryItemInstance | null>,
  equipped: EquippedGear
): number {
  let total = 0;
  for (const slot of ALL_EQUIPMENT_SLOTS) {
    const inst = equipped[slot];
    if (!inst) continue;
    const def = getItemById(inst.itemId);
    if (def) total += def.weight * inst.quantity;
  }
  // Carried backpack items contribute 35% of their weight to encumbrance so pack management matters without punishing looting
  for (const inst of slots) {
    if (!inst) continue;
    const def = getItemById(inst.itemId);
    if (def) total += def.weight * inst.quantity * 0.35;
  }
  return Math.round(total * 10) / 10;
}

export function computeCombatStats(
  baseAttributes: CharacterAttributes,
  equipped: EquippedGear,
  slots: Array<InventoryItemInstance | null>,
  activeBuffs: ActiveBuff[]
): ComputedCombatStats {
  const attrs = getEffectiveAttributes(baseAttributes, equipped);

  let maxWeight = computeBaseMaxWeight(attrs);
  let maxHpBonus = 0;
  let maxStaminaBonus = 0;
  let maxManaBonus = 0;
  let staminaRegenBonusPct = 0;
  let lifestealPct = 0;
  let critMultiplierBonus = 0;
  let healPowerBonusPct = 0;
  let bonusFireDamage = 0;
  let bonusMagicDamage = 0;

  let physicalDef = Math.floor(attrs.resistencia * 0.35);
  let magicRes = Math.floor(attrs.inteligencia * 0.4);
  let fireRes = Math.floor(attrs.resistencia * 0.25);
  let poisonRes = Math.floor(attrs.vitalidade * 0.35);

  let armorVisualTint: number | null = null;

  for (const slot of ALL_EQUIPMENT_SLOTS) {
    const inst = equipped[slot];
    if (!inst) continue;
    const def = getItemById(inst.itemId);
    if (!def) continue;

    if (slot !== 'mainWeapon' && slot !== 'offWeapon') {
      physicalDef += getUpgradedDefense(def, inst.upgradeLevel);
      magicRes += Math.round((def.magicRes ?? 0) * (1 + inst.upgradeLevel * 0.06));
      fireRes += Math.round((def.fireRes ?? 0) * (1 + inst.upgradeLevel * 0.06));
      poisonRes += Math.round((def.poisonRes ?? 0) * (1 + inst.upgradeLevel * 0.06));
    }

    if (slot === 'chest' && typeof def.visualTint === 'number') {
      armorVisualTint = def.visualTint;
    }

    const fx = def.specialEffect;
    if (fx) {
      if (fx.maxWeightBonus) maxWeight += fx.maxWeightBonus;
      if (fx.maxHpBonus) maxHpBonus += fx.maxHpBonus;
      if (fx.maxStaminaBonus) maxStaminaBonus += fx.maxStaminaBonus;
      if (fx.maxManaBonus) maxManaBonus += fx.maxManaBonus;
      if (fx.staminaRegenBonusPct) staminaRegenBonusPct += fx.staminaRegenBonusPct;
      if (fx.lifestealPct) lifestealPct += fx.lifestealPct;
      if (fx.critMultiplierBonus) critMultiplierBonus += fx.critMultiplierBonus;
      if (fx.healPowerBonusPct) healPowerBonusPct += fx.healPowerBonusPct;
      if (fx.bonusFireDamage) bonusFireDamage += fx.bonusFireDamage;
      if (fx.bonusMagicDamage) bonusMagicDamage += fx.bonusMagicDamage;
    }
  }

  // Main weapon stats
  const mainInst = equipped.mainWeapon;
  const mainDef = mainInst ? getItemById(mainInst.itemId) : undefined;
  const weaponPower = computeWeaponPower(mainInst, attrs);
  let attackPower = weaponPower.physical;
  const magicAttackPower = weaponPower.magic + bonusMagicDamage;

  // Apply temporary consumable buffs
  for (const buff of activeBuffs) {
    if (buff.effect === 'strength_buff') {
      attackPower = Math.round(attackPower * (1 + buff.power / 100));
    } else if (buff.effect === 'stamina_buff') {
      staminaRegenBonusPct += buff.power / 100;
      physicalDef += 8;
    } else if (buff.effect === 'weapon_oil') {
      bonusFireDamage += buff.power;
    } else if (buff.effect === 'antidote') {
      poisonRes += buff.power;
    }
  }

  // Shield stats
  const shieldInst = equipped.shield;
  const shieldDef = shieldInst ? getItemById(shieldInst.itemId) : undefined;
  const shieldBlockEfficiency = shieldDef?.blockEfficiency ?? 0.35;
  const shieldStability = shieldDef
    ? getUpgradedStability(shieldDef, shieldInst?.upgradeLevel ?? 0)
    : 22;

  // Weight & Encumbrance tier
  const totalWeight = computeInventoryWeight(slots, equipped);
  maxWeight = Math.round(maxWeight * 10) / 10;
  const weightRatio = maxWeight > 0 ? totalWeight / maxWeight : 1;

  let weightTier: WeightTier = 'leve';
  let moveSpeedMultiplier = 1.0;
  let staminaRegenWeightMult = 1.0;
  let dodgeDistanceMultiplier = 1.0;
  let dodgeStaminaMultiplier = 1.0;

  if (weightRatio > 1.0) {
    weightTier = 'sobrecarga';
    moveSpeedMultiplier = 0.54;
    staminaRegenWeightMult = 0.45;
    dodgeDistanceMultiplier = 0.42;
    dodgeStaminaMultiplier = 1.5;
  } else if (weightRatio > 0.7) {
    weightTier = 'pesada';
    moveSpeedMultiplier = 0.82;
    staminaRegenWeightMult = 0.7;
    dodgeDistanceMultiplier = 0.72;
    dodgeStaminaMultiplier = 1.25;
  } else if (weightRatio > 0.38) {
    weightTier = 'media';
    moveSpeedMultiplier = 0.94;
    staminaRegenWeightMult = 0.88;
    dodgeDistanceMultiplier = 0.92;
    dodgeStaminaMultiplier = 1.05;
  }

  const weaponSlashTint =
    bonusFireDamage > 0
      ? 0xf28b38
      : (mainDef?.visualTint ?? 0xdbe4f0);

  return {
    attackPower,
    magicAttackPower,
    bonusFireDamage,
    attackSpeed: mainDef?.attackSpeed ?? 1.05,
    attackRange: mainDef?.range ?? 34,
    attackStaminaCost: mainDef?.staminaCost ?? 14,
    weaponSubCategory: (mainDef?.subCategory as ComputedCombatStats['weaponSubCategory']) ?? 'sword',
    weaponSlashTint,

    physicalDef,
    magicRes,
    fireRes,
    poisonRes,
    shieldBlockEfficiency,
    shieldStability,

    totalWeight,
    maxWeight,
    weightRatio,
    weightTier,

    moveSpeedMultiplier,
    staminaRegenMultiplier: Math.max(0.3, staminaRegenWeightMult * (1 + staminaRegenBonusPct)),
    dodgeDistanceMultiplier,
    dodgeStaminaMultiplier,

    maxHp: computeMaxHp(attrs) + maxHpBonus,
    maxStamina: computeMaxStamina(attrs) + maxStaminaBonus,
    maxMana: computeMaxMana(attrs) + maxManaBonus,
    lifestealPct,
    critMultiplier: 1.6 + critMultiplierBonus,
    healPowerMultiplier: 1 + healPowerBonusPct,
    armorVisualTint,
  };
}

/**
 * Transactional, anti-duplication InventoryManager handling 30 slots & 11 equipment slots.
 */
export class InventoryManager {
  public slots: Array<InventoryItemInstance | null>;
  public equipped: EquippedGear;

  constructor(slots: Array<InventoryItemInstance | null>, equipped: EquippedGear) {
    this.slots = Array.from({ length: INVENTORY_CAPACITY }, (_, idx) =>
      slots[idx] ? { ...slots[idx]! } : null
    );
    this.equipped = { ...equipped };
    for (const key of ALL_EQUIPMENT_SLOTS) {
      if (this.equipped[key]) {
        this.equipped[key] = { ...this.equipped[key]! };
      }
    }
  }

  public countItem(itemId: string): number {
    let sum = 0;
    for (const s of this.slots) {
      if (s && s.itemId === itemId) sum += s.quantity;
    }
    return sum;
  }

  public findFirstEmptySlot(): number {
    return this.slots.findIndex((s) => s === null);
  }

  public hasSpaceFor(itemId: string, quantity = 1): boolean {
    const def = getItemById(itemId);
    if (!def) return false;
    let remaining = quantity;

    if (def.stackable) {
      for (const s of this.slots) {
        if (s && s.itemId === itemId && s.quantity < def.maxStack) {
          remaining -= def.maxStack - s.quantity;
          if (remaining <= 0) return true;
        }
      }
    }

    const emptyCount = this.slots.filter((s) => s === null).length;
    const neededSlots = def.stackable ? Math.ceil(remaining / def.maxStack) : remaining;
    return emptyCount >= neededSlots;
  }

  public hasSpaceForBatch(items: Array<{ itemId: string; quantity: number }>): boolean {
    // Simulate stack additions against a lightweight copy of slot counts
    const simSlots = this.slots.map((s) => (s ? { itemId: s.itemId, quantity: s.quantity } : null));
    for (const entry of items) {
      const def = getItemById(entry.itemId);
      if (!def || entry.quantity <= 0) continue;
      let rem = Math.floor(entry.quantity);

      if (def.stackable) {
        for (const s of simSlots) {
          if (s && s.itemId === entry.itemId && s.quantity < def.maxStack) {
            const put = Math.min(rem, def.maxStack - s.quantity);
            s.quantity += put;
            rem -= put;
            if (rem <= 0) break;
          }
        }
      }

      while (rem > 0) {
        const emptyIdx = simSlots.findIndex((s) => s === null);
        if (emptyIdx === -1) return false;
        const chunk = def.stackable ? Math.min(rem, def.maxStack) : 1;
        simSlots[emptyIdx] = { itemId: entry.itemId, quantity: chunk };
        rem -= chunk;
      }
    }
    return true;
  }

  public addItem(
    itemId: string,
    quantity = 1,
    upgradeLevel = 0
  ): { added: number; remainder: number } {
    const def = getItemById(itemId);
    if (!def || quantity <= 0) return { added: 0, remainder: quantity };

    let remaining = Math.floor(quantity);
    let added = 0;

    // 1. Fill existing stacks if stackable
    if (def.stackable) {
      for (let i = 0; i < this.slots.length && remaining > 0; i++) {
        const s = this.slots[i];
        if (s && s.itemId === itemId && s.quantity < def.maxStack) {
          const canPut = Math.min(remaining, def.maxStack - s.quantity);
          s.quantity += canPut;
          remaining -= canPut;
          added += canPut;
        }
      }
    }

    // 2. Place remaining into empty slots
    while (remaining > 0) {
      const emptyIdx = this.findFirstEmptySlot();
      if (emptyIdx === -1) break;
      const chunk = def.stackable ? Math.min(remaining, def.maxStack) : 1;
      this.slots[emptyIdx] = makeItemInstance(itemId, chunk, def.upgradeable ? upgradeLevel : 0);
      remaining -= chunk;
      added += chunk;
    }

    return { added, remainder: remaining };
  }

  public consumeItemById(itemId: string, amount = 1): boolean {
    if (this.countItem(itemId) < amount) return false;
    let remaining = amount;
    // Consume from smallest / rightmost stacks first
    for (let i = this.slots.length - 1; i >= 0 && remaining > 0; i--) {
      const s = this.slots[i];
      if (!s || s.itemId !== itemId) continue;
      const take = Math.min(s.quantity, remaining);
      s.quantity -= take;
      remaining -= take;
      if (s.quantity <= 0) {
        this.slots[i] = null;
      }
    }
    return true;
  }

  public removeFromSlot(
    slotIndex: number,
    amount = 1,
    allowProtected = false
  ): { ok: boolean; error?: string; removedItem?: InventoryItemInstance } {
    if (slotIndex < 0 || slotIndex >= this.slots.length) {
      return { ok: false, error: 'Espaço inválido.' };
    }
    const inst = this.slots[slotIndex];
    if (!inst) return { ok: false, error: 'Espaço vazio.' };
    const def = getItemById(inst.itemId);
    if (!allowProtected && (def?.protected || def?.category === 'quest')) {
      return { ok: false, error: 'Itens essenciais ou de missão não podem ser descartados.' };
    }

    const qtyToRemove = Math.min(inst.quantity, Math.max(1, Math.floor(amount)));
    const removedItem: InventoryItemInstance = { ...inst, quantity: qtyToRemove };
    inst.quantity -= qtyToRemove;
    if (inst.quantity <= 0) {
      this.slots[slotIndex] = null;
    }
    return { ok: true, removedItem };
  }

  public moveOrSwapSlot(fromIndex: number, toIndex: number): boolean {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= this.slots.length ||
      toIndex >= this.slots.length
    ) {
      return false;
    }
    const source = this.slots[fromIndex];
    if (!source) return false;
    const target = this.slots[toIndex];

    if (!target) {
      this.slots[toIndex] = source;
      this.slots[fromIndex] = null;
      return true;
    }

    // Merge identical stackables without duplication
    const def = getItemById(source.itemId);
    if (def?.stackable && target.itemId === source.itemId && target.quantity < def.maxStack) {
      const space = def.maxStack - target.quantity;
      const moved = Math.min(space, source.quantity);
      target.quantity += moved;
      source.quantity -= moved;
      if (source.quantity <= 0) {
        this.slots[fromIndex] = null;
      }
      return true;
    }

    // Atomic swap
    this.slots[toIndex] = source;
    this.slots[fromIndex] = target;
    return true;
  }

  public splitStack(
    slotIndex: number,
    splitAmount?: number
  ): { ok: boolean; error?: string } {
    const inst = this.slots[slotIndex];
    if (!inst) return { ok: false, error: 'Espaço vazio.' };
    const def = getItemById(inst.itemId);
    if (!def?.stackable || inst.quantity < 2) {
      return { ok: false, error: 'Apenas pilhas com 2 ou mais unidades podem ser divididas.' };
    }
    const emptyIdx = this.findFirstEmptySlot();
    if (emptyIdx === -1) {
      return { ok: false, error: 'Sem espaço livre no inventário para dividir a pilha.' };
    }
    const moveQty =
      typeof splitAmount === 'number'
        ? Math.max(1, Math.min(inst.quantity - 1, Math.floor(splitAmount)))
        : Math.floor(inst.quantity / 2);

    inst.quantity -= moveQty;
    this.slots[emptyIdx] = makeItemInstance(inst.itemId, moveQty, inst.upgradeLevel);
    return { ok: true };
  }

  public sortInventory(mode: SortMode): void {
    // Step 1: Compact & merge partial stacks
    const merged: InventoryItemInstance[] = [];
    for (const s of this.slots) {
      if (!s) continue;
      const def = getItemById(s.itemId);
      if (def?.stackable) {
        let rem = s.quantity;
        for (const existing of merged) {
          if (existing.itemId === s.itemId && existing.quantity < def.maxStack) {
            const add = Math.min(rem, def.maxStack - existing.quantity);
            existing.quantity += add;
            rem -= add;
            if (rem <= 0) break;
          }
        }
        while (rem > 0) {
          const chunk = Math.min(rem, def.maxStack);
          merged.push(makeItemInstance(s.itemId, chunk, s.upgradeLevel));
          rem -= chunk;
        }
      } else {
        merged.push({ ...s });
      }
    }

    const catOrder: Record<string, number> = {
      weapon: 1,
      shield: 2,
      armor: 3,
      accessory: 4,
      consumable: 5,
      material: 6,
      quest: 7,
    };

    merged.sort((a, b) => {
      const da = getItemById(a.itemId);
      const db = getItemById(b.itemId);
      if (!da || !db) return 0;

      if (mode === 'category') {
        const diff = (catOrder[da.category] ?? 9) - (catOrder[db.category] ?? 9);
        if (diff !== 0) return diff;
        return RARITY_META[db.rarity].rank - RARITY_META[da.rarity].rank;
      }
      if (mode === 'rarity') {
        const diff = RARITY_META[db.rarity].rank - RARITY_META[da.rarity].rank;
        if (diff !== 0) return diff;
        return da.name.localeCompare(db.name);
      }
      if (mode === 'weight') {
        const diff = db.weight * b.quantity - da.weight * a.quantity;
        if (Math.abs(diff) > 0.01) return diff;
        return da.name.localeCompare(db.name);
      }
      return da.name.localeCompare(db.name);
    });

    this.slots = Array.from({ length: INVENTORY_CAPACITY }, (_, i) => merged[i] ?? null);
  }

  public equipFromSlot(
    slotIndex: number,
    attributes: CharacterAttributes,
    explicitTargetSlot?: EquipmentSlot
  ): { ok: boolean; error?: string; equippedSlot?: EquipmentSlot } {
    const inst = this.slots[slotIndex];
    if (!inst) return { ok: false, error: 'Espaço vazio.' };
    const def = getItemById(inst.itemId);
    if (!def || !def.allowedSlots || def.allowedSlots.length === 0) {
      return { ok: false, error: 'Este item não pode ser equipado.' };
    }

    const req = checkRequirements(def, attributes);
    if (!req.met) {
      return {
        ok: false,
        error: `Requisitos não atendidos: ${req.missing.join(', ')}.`,
      };
    }

    let targetSlot: EquipmentSlot | undefined = explicitTargetSlot;
    if (targetSlot && !def.allowedSlots.includes(targetSlot)) {
      return { ok: false, error: 'Item incompatível com este espaço de equipamento.' };
    }

    if (!targetSlot) {
      // Pick first empty allowed slot (e.g. ring1 then ring2; mainWeapon then offWeapon if main occupied?)
      if (def.allowedSlots.includes('ring1') && def.allowedSlots.includes('ring2')) {
        targetSlot = !this.equipped.ring1 ? 'ring1' : !this.equipped.ring2 ? 'ring2' : 'ring1';
      } else {
        targetSlot = def.allowedSlots[0];
      }
    }

    const previous = this.equipped[targetSlot];
    this.equipped[targetSlot] = { ...inst, quantity: 1 };
    // Place displaced equipment right back into the exact vacated inventory slot (zero item loss!)
    this.slots[slotIndex] = previous ? { ...previous } : null;

    return { ok: true, equippedSlot: targetSlot };
  }

  public unequipSlot(
    equipSlot: EquipmentSlot,
    targetInventorySlot?: number
  ): { ok: boolean; error?: string } {
    const current = this.equipped[equipSlot];
    if (!current) return { ok: false, error: 'Espaço de equipamento já está vazio.' };

    if (
      typeof targetInventorySlot === 'number' &&
      targetInventorySlot >= 0 &&
      targetInventorySlot < this.slots.length &&
      this.slots[targetInventorySlot] === null
    ) {
      this.slots[targetInventorySlot] = { ...current };
      this.equipped[equipSlot] = null;
      return { ok: true };
    }

    const emptyIdx = this.findFirstEmptySlot();
    if (emptyIdx === -1) {
      return { ok: false, error: 'Inventário cheio! Libere um espaço antes de desequipar.' };
    }

    this.slots[emptyIdx] = { ...current };
    this.equipped[equipSlot] = null;
    return { ok: true };
  }

  public swapActiveWeapons(): boolean {
    if (!this.equipped.mainWeapon && !this.equipped.offWeapon) return false;
    const temp = this.equipped.mainWeapon;
    this.equipped.mainWeapon = this.equipped.offWeapon;
    this.equipped.offWeapon = temp;
    return true;
  }

  public findInstanceById(instanceId: string): {
    location: 'equipped' | 'inventory';
    slotKey: EquipmentSlot | number;
    instance: InventoryItemInstance;
  } | null {
    for (const key of ALL_EQUIPMENT_SLOTS) {
      const inst = this.equipped[key];
      if (inst && inst.instanceId === instanceId) {
        return { location: 'equipped', slotKey: key, instance: inst };
      }
    }
    for (let i = 0; i < this.slots.length; i++) {
      const inst = this.slots[i];
      if (inst && inst.instanceId === instanceId) {
        return { location: 'inventory', slotKey: i, instance: inst };
      }
    }
    return null;
  }

  public cloneSlots(): Array<InventoryItemInstance | null> {
    return this.slots.map((s) => (s ? { ...s } : null));
  }

  public cloneEquipped(): EquippedGear {
    const out = { ...this.equipped };
    for (const k of ALL_EQUIPMENT_SLOTS) {
      if (out[k]) out[k] = { ...out[k]! };
    }
    return out;
  }
}
