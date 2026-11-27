export interface LootEntry {
  itemId: string;
  chance: number; // 0.0 to 1.0
  minQty: number;
  maxQty: number;
  upgradeLevel?: number;
}

export interface LootTable {
  id: string;
  goldMin: number;
  goldMax: number;
  entries: LootEntry[];
}

export interface RolledLoot {
  gold: number;
  items: Array<{ itemId: string; quantity: number; upgradeLevel: number }>;
}

export const ENEMY_LOOT_TABLES: Record<string, LootTable> = {
  skeleton: {
    id: 'skeleton',
    goldMin: 14,
    goldMax: 28,
    entries: [
      { itemId: 'po_ossos', chance: 0.58, minQty: 1, maxQty: 2 },
      { itemId: 'osso_amaldicoado', chance: 0.34, minQty: 1, maxQty: 1 },
      { itemId: 'minerio_ferro', chance: 0.28, minQty: 1, maxQty: 2 },
      { itemId: 'pedra_antiga', chance: 0.22, minQty: 1, maxQty: 1 },
      { itemId: 'espada_enferrujada', chance: 0.14, minQty: 1, maxQty: 1 },
      { itemId: 'soldado_luvas', chance: 0.1, minQty: 1, maxQty: 1 },
      { itemId: 'pocao_resistencia', chance: 0.12, minQty: 1, maxQty: 1 },
    ],
  },
  wolf: {
    id: 'wolf',
    goldMin: 16,
    goldMax: 32,
    entries: [
      { itemId: 'raiz_venenosa', chance: 0.52, minQty: 1, maxQty: 2 },
      { itemId: 'osso_amaldicoado', chance: 0.38, minQty: 1, maxQty: 2 },
      { itemId: 'fragmento_alma', chance: 0.24, minQty: 1, maxQty: 1 },
      { itemId: 'cristal_sangue', chance: 0.14, minQty: 1, maxQty: 1 },
      { itemId: 'antidoto', chance: 0.2, minQty: 1, maxQty: 1 },
      { itemId: 'anel_sopro_frio', chance: 0.09, minQty: 1, maxQty: 1 },
    ],
  },
};

export const RESOURCE_NODE_TABLES: Record<string, LootTable> = {
  iron_vein: {
    id: 'iron_vein',
    goldMin: 0,
    goldMax: 0,
    entries: [
      { itemId: 'minerio_ferro', chance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'pedra_antiga', chance: 0.65, minQty: 1, maxQty: 2 },
    ],
  },
  silver_vein: {
    id: 'silver_vein',
    goldMin: 0,
    goldMax: 0,
    entries: [
      { itemId: 'minerio_prata', chance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'fragmento_alma', chance: 0.5, minQty: 1, maxQty: 1 },
    ],
  },
  corrupted_root: {
    id: 'corrupted_root',
    goldMin: 0,
    goldMax: 0,
    entries: [
      { itemId: 'raiz_venenosa', chance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'essencia_sombria', chance: 0.45, minQty: 1, maxQty: 1 },
    ],
  },
  bone_pile: {
    id: 'bone_pile',
    goldMin: 12,
    goldMax: 24,
    entries: [
      { itemId: 'osso_amaldicoado', chance: 1.0, minQty: 2, maxQty: 2 },
      { itemId: 'po_ossos', chance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'cristal_sangue', chance: 0.4, minQty: 1, maxQty: 1 },
    ],
  },
};

// Boss guaranteed legendary/mythic loot tables ready for Stage 5 Boss encounters
export const BOSS_LOOT_TABLES: Record<string, LootTable> = {
  carrasco_de_cinzas: {
    id: 'carrasco_de_cinzas',
    goldMin: 400,
    goldMax: 520,
    entries: [
      { itemId: 'machado_carrasco', chance: 1.0, minQty: 1, maxQty: 1, upgradeLevel: 2 },
      { itemId: 'carrasco_peitoral', chance: 1.0, minQty: 1, maxQty: 1 },
      { itemId: 'essencia_sombria', chance: 1.0, minQty: 2, maxQty: 3 },
    ],
  },
  santa_de_sangue: {
    id: 'santa_de_sangue',
    goldMin: 680,
    goldMax: 850,
    entries: [
      { itemId: 'foice_lamentos', chance: 1.0, minQty: 1, maxQty: 1, upgradeLevel: 3 },
      { itemId: 'anel_sangue_seco', chance: 1.0, minQty: 1, maxQty: 1 },
      { itemId: 'cristal_sangue', chance: 1.0, minQty: 3, maxQty: 4 },
    ],
  },
  rei_sem_rosto: {
    id: 'rei_sem_rosto',
    goldMin: 1200,
    goldMax: 1500,
    entries: [
      { itemId: 'espada_ultimo_rei', chance: 1.0, minQty: 1, maxQty: 1, upgradeLevel: 4 },
      { itemId: 'real_peitoral', chance: 1.0, minQty: 1, maxQty: 1 },
    ],
  },
  devorador_do_abismo: {
    id: 'devorador_do_abismo',
    goldMin: 2500,
    goldMax: 3000,
    entries: [
      { itemId: 'amaldicoada_peitoral', chance: 1.0, minQty: 1, maxQty: 1, upgradeLevel: 5 },
      { itemId: 'cajado_brasas', chance: 1.0, minQty: 1, maxQty: 1, upgradeLevel: 5 },
    ],
  },
};

export function rollLootTable(table: LootTable): RolledLoot {
  const gold =
    table.goldMax > table.goldMin
      ? Math.floor(table.goldMin + Math.random() * (table.goldMax - table.goldMin + 1))
      : table.goldMin;

  const items: RolledLoot['items'] = [];
  for (const entry of table.entries) {
    if (Math.random() <= entry.chance) {
      const qty =
        entry.maxQty > entry.minQty
          ? Math.floor(entry.minQty + Math.random() * (entry.maxQty - entry.minQty + 1))
          : entry.minQty;
      items.push({
        itemId: entry.itemId,
        quantity: qty,
        upgradeLevel: entry.upgradeLevel ?? 0,
      });
    }
  }
  return { gold, items };
}
