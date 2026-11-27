import type { InventoryItemInstance, ItemDefinition } from '../../types/game';
import { getItemById } from './items';
import {
  getUpgradedDamage,
  getUpgradedDefense,
  getUpgradedMagicDamage,
  getUpgradedStability,
} from './InventoryManager';

export const MAX_UPGRADE_LEVEL = 10;

export interface UpgradeMaterialReq {
  itemId: string;
  quantity: number;
}

export interface UpgradeRecipe {
  targetLevel: number;
  soulsCost: number;
  materials: UpgradeMaterialReq[];
}

export interface UpgradePreview {
  canUpgrade: boolean;
  reason?: string;
  currentLevel: number;
  nextLevel: number;
  recipe: UpgradeRecipe | null;
  before: {
    damage: number;
    magicDamage: number;
    physicalDef: number;
    stability: number;
  };
  after: {
    damage: number;
    magicDamage: number;
    physicalDef: number;
    stability: number;
  };
}

export function getUpgradeRecipe(currentLevel: number): UpgradeRecipe | null {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return null;
  const next = currentLevel + 1;

  if (next <= 3) {
    return {
      targetLevel: next,
      soulsCost: 60 + next * 45,
      materials: [
        { itemId: 'minerio_ferro', quantity: next },
        { itemId: 'pedra_antiga', quantity: Math.max(1, next - 1) },
      ],
    };
  }

  if (next <= 6) {
    const tier = next - 3;
    return {
      targetLevel: next,
      soulsCost: 190 + tier * 85,
      materials: [
        { itemId: 'minerio_prata', quantity: tier },
        { itemId: 'osso_amaldicoado', quantity: tier },
        ...(next >= 5 ? [{ itemId: 'fragmento_alma', quantity: 1 }] : []),
      ],
    };
  }

  if (next <= 9) {
    const tier = next - 6;
    return {
      targetLevel: next,
      soulsCost: 460 + tier * 150,
      materials: [
        { itemId: 'minerio_prata', quantity: 2 },
        { itemId: 'essencia_sombria', quantity: tier },
        { itemId: 'cristal_sangue', quantity: tier },
      ],
    };
  }

  // +10 Masterwork
  return {
    targetLevel: 10,
    soulsCost: 1100,
    materials: [
      { itemId: 'fragmento_alma', quantity: 3 },
      { itemId: 'essencia_sombria', quantity: 3 },
      { itemId: 'cristal_sangue', quantity: 3 },
    ],
  };
}

export function buildUpgradePreview(
  inst: InventoryItemInstance,
  soulsAvailable: number,
  countMaterial: (itemId: string) => number
): UpgradePreview {
  const def: ItemDefinition | undefined = getItemById(inst.itemId);
  const currentLevel = inst.upgradeLevel;
  const nextLevel = Math.min(MAX_UPGRADE_LEVEL, currentLevel + 1);

  const before = {
    damage: def ? getUpgradedDamage(def, currentLevel) : 0,
    magicDamage: def ? getUpgradedMagicDamage(def, currentLevel) : 0,
    physicalDef: def ? getUpgradedDefense(def, currentLevel) : 0,
    stability: def ? getUpgradedStability(def, currentLevel) : 0,
  };

  if (!def || !def.upgradeable) {
    return {
      canUpgrade: false,
      reason: 'Este equipamento não pode ser aprimorado na forja.',
      currentLevel,
      nextLevel: currentLevel,
      recipe: null,
      before,
      after: before,
    };
  }

  const recipe = getUpgradeRecipe(currentLevel);
  if (!recipe) {
    return {
      canUpgrade: false,
      reason: 'Nível máximo (+10) já alcançado.',
      currentLevel,
      nextLevel: currentLevel,
      recipe: null,
      before,
      after: before,
    };
  }

  const after = {
    damage: getUpgradedDamage(def, nextLevel),
    magicDamage: getUpgradedMagicDamage(def, nextLevel),
    physicalDef: getUpgradedDefense(def, nextLevel),
    stability: getUpgradedStability(def, nextLevel),
  };

  if (soulsAvailable < recipe.soulsCost) {
    return {
      canUpgrade: false,
      reason: `Almas insuficientes (${soulsAvailable}/${recipe.soulsCost}).`,
      currentLevel,
      nextLevel,
      recipe,
      before,
      after,
    };
  }

  for (const mat of recipe.materials) {
    const owned = countMaterial(mat.itemId);
    if (owned < mat.quantity) {
      const matDef = getItemById(mat.itemId);
      return {
        canUpgrade: false,
        reason: `Falta ${matDef?.name ?? mat.itemId} (${owned}/${mat.quantity}).`,
        currentLevel,
        nextLevel,
        recipe,
        before,
        after,
      };
    }
  }

  return {
    canUpgrade: true,
    currentLevel,
    nextLevel,
    recipe,
    before,
    after,
  };
}
