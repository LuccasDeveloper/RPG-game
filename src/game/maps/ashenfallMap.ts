import type { RegionId } from '../../types/game';

export const TILE_SIZE = 32;
export const MAP_WIDTH = 52;
export const MAP_HEIGHT = 38;

export type TileKind = 'flagstone' | 'cobble' | 'earth' | 'wall' | 'wall_moss';

export interface PropPlacement {
  kind:
    | 'pillar'
    | 'gravestone'
    | 'tree_dead'
    | 'fence'
    | 'torch'
    | 'altar'
    | 'catacombs_gate'
    | 'forge';
  tileX: number;
  tileY: number;
  solid: boolean;
}

export interface ChestLootItem {
  itemId: string;
  quantity: number;
  upgradeLevel?: number;
}

export interface InteractablePlacement {
  id: string;
  kind:
    | 'sanctuary'
    | 'monolith'
    | 'chest'
    | 'gate_lore'
    | 'blacksmith'
    | 'merchant'
    | 'resource_node';
  tileX: number;
  tileY: number;
  label: string;
  loreId?: string;
  rewardItems?: ChestLootItem[];
  rewardSouls?: number;
  rewardGold?: number;
  resourceType?: 'iron_vein' | 'silver_vein' | 'corrupted_root' | 'bone_pile';
}

export interface EnemySpawn {
  id: string;
  type: 'skeleton' | 'wolf';
  tileX: number;
  tileY: number;
  patrolRadius: number;
  name: string;
}

export interface SubAreaZone {
  name: string;
  minTileX: number;
  maxTileX: number;
  minTileY: number;
  maxTileY: number;
}

export interface RegionMapData {
  id: RegionId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  tiles: TileKind[][];
  props: PropPlacement[];
  interactables: InteractablePlacement[];
  enemies: EnemySpawn[];
  subAreas: SubAreaZone[];
  spawnTile: { x: number; y: number };
}

export function buildAshenfallMap(): RegionMapData {
  const tiles: TileKind[][] = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (x <= 1 || y <= 1 || x >= MAP_WIDTH - 2 || y >= MAP_HEIGHT - 2) {
        row.push((x + y) % 3 === 0 ? 'wall_moss' : 'wall');
      } else {
        row.push('earth');
      }
    }
    tiles.push(row);
  }

  const fillRect = (x0: number, y0: number, x1: number, y1: number, kind: TileKind): void => {
    for (let y = Math.max(0, y0); y <= Math.min(MAP_HEIGHT - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(MAP_WIDTH - 1, x1); x++) {
        tiles[y][x] = kind;
      }
    }
  };

  // 1. Pátio do Santuário
  fillRect(4, 13, 15, 23, 'flagstone');

  // 2. Avenida das Cinzas & ramificações
  fillRect(15, 16, 46, 20, 'cobble');
  fillRect(28, 8, 33, 16, 'cobble');
  fillRect(9, 7, 12, 13, 'cobble');
  fillRect(22, 20, 26, 33, 'cobble');

  // 3. Nave da Capela Ruída
  fillRect(26, 4, 46, 13, 'flagstone');

  // 4. Claustrão Leste & Praça do Portão das Catacumbas
  fillRect(41, 14, 48, 23, 'flagstone');

  // 5. Muralhas internas com passagens
  fillRect(4, 13, 8, 13, 'wall_moss');
  fillRect(13, 13, 16, 13, 'wall');
  fillRect(4, 23, 15, 23, 'wall_moss');
  fillRect(22, 2, 23, 11, 'wall_moss');
  fillRect(25, 13, 27, 13, 'wall');
  fillRect(34, 13, 41, 13, 'wall_moss');
  fillRect(15, 24, 21, 24, 'wall');
  fillRect(28, 24, 38, 24, 'wall_moss');
  fillRect(38, 24, 38, 30, 'wall');
  fillRect(48, 16, 49, 20, 'flagstone');

  const props: PropPlacement[] = [
    // Sanctuary courtyard torches, forge & pillars
    { kind: 'torch', tileX: 7, tileY: 16, solid: false },
    { kind: 'torch', tileX: 12, tileY: 16, solid: false },
    { kind: 'torch', tileX: 7, tileY: 20, solid: false },
    { kind: 'torch', tileX: 12, tileY: 20, solid: false },
    { kind: 'forge', tileX: 5, tileY: 18, solid: true },
    { kind: 'pillar', tileX: 5, tileY: 15, solid: true },
    { kind: 'pillar', tileX: 5, tileY: 21, solid: true },
    { kind: 'pillar', tileX: 15, tileY: 15, solid: true },
    { kind: 'pillar', tileX: 15, tileY: 21, solid: true },

    // Avenida das Cinzas
    { kind: 'pillar', tileX: 20, tileY: 15, solid: true },
    { kind: 'pillar', tileX: 25, tileY: 15, solid: true },
    { kind: 'pillar', tileX: 35, tileY: 15, solid: true },
    { kind: 'pillar', tileX: 20, tileY: 21, solid: true },
    { kind: 'pillar', tileX: 35, tileY: 21, solid: true },
    { kind: 'torch', tileX: 22, tileY: 15, solid: false },
    { kind: 'torch', tileX: 33, tileY: 21, solid: false },
    { kind: 'torch', tileX: 43, tileY: 15, solid: false },
    { kind: 'torch', tileX: 43, tileY: 21, solid: false },

    // Cemitério dos Esquecidos
    { kind: 'fence', tileX: 4, tileY: 11, solid: true },
    { kind: 'fence', tileX: 5, tileY: 11, solid: true },
    { kind: 'fence', tileX: 6, tileY: 11, solid: true },
    { kind: 'fence', tileX: 14, tileY: 11, solid: true },
    { kind: 'fence', tileX: 15, tileY: 11, solid: true },
    { kind: 'fence', tileX: 16, tileY: 11, solid: true },
    { kind: 'gravestone', tileX: 6, tileY: 5, solid: true },
    { kind: 'gravestone', tileX: 8, tileY: 5, solid: true },
    { kind: 'gravestone', tileX: 15, tileY: 5, solid: true },
    { kind: 'gravestone', tileX: 18, tileY: 5, solid: true },
    { kind: 'gravestone', tileX: 6, tileY: 8, solid: true },
    { kind: 'gravestone', tileX: 16, tileY: 8, solid: true },
    { kind: 'gravestone', tileX: 19, tileY: 9, solid: true },
    { kind: 'tree_dead', tileX: 4, tileY: 4, solid: true },
    { kind: 'tree_dead', tileX: 19, tileY: 4, solid: true },
    { kind: 'torch', tileX: 12, tileY: 9, solid: false },

    // Nave da Capela Ruída
    { kind: 'altar', tileX: 36, tileY: 5, solid: true },
    { kind: 'pillar', tileX: 29, tileY: 6, solid: true },
    { kind: 'pillar', tileX: 29, tileY: 10, solid: true },
    { kind: 'pillar', tileX: 43, tileY: 6, solid: true },
    { kind: 'pillar', tileX: 43, tileY: 10, solid: true },
    { kind: 'torch', tileX: 32, tileY: 5, solid: false },
    { kind: 'torch', tileX: 40, tileY: 5, solid: false },

    // Orla da Floresta dos Lamentos
    { kind: 'tree_dead', tileX: 7, tileY: 28, solid: true },
    { kind: 'tree_dead', tileX: 14, tileY: 31, solid: true },
    { kind: 'tree_dead', tileX: 18, tileY: 27, solid: true },
    { kind: 'tree_dead', tileX: 30, tileY: 29, solid: true },
    { kind: 'tree_dead', tileX: 35, tileY: 33, solid: true },
    { kind: 'tree_dead', tileX: 44, tileY: 29, solid: true },
    { kind: 'gravestone', tileX: 11, tileY: 27, solid: true },
    { kind: 'torch', tileX: 22, tileY: 26, solid: false },
    { kind: 'torch', tileX: 26, tileY: 32, solid: false },

    // Portão das Catacumbas
    { kind: 'catacombs_gate', tileX: 48, tileY: 18, solid: true },
  ];

  const interactables: InteractablePlacement[] = [
    // Santuário + Ferreiro + Mercador no Pátio Seguro
    {
      id: 'ashenfall_patio',
      kind: 'sanctuary',
      tileX: 9,
      tileY: 18,
      label: 'Descansar no Santuário das Cinzas',
    },
    {
      id: 'npc_bram_ferreiro',
      kind: 'blacksmith',
      tileX: 6,
      tileY: 17,
      label: 'Forja de Bram, o Ferreiro das Cinzas',
    },
    {
      id: 'npc_orin_mercador',
      kind: 'merchant',
      tileX: 12,
      tileY: 21,
      label: 'Comerciar com Orin, o Mercador Errante',
    },

    // Estelas e Lore
    {
      id: 'monolith_start',
      kind: 'monolith',
      tileX: 13,
      tileY: 15,
      label: 'Ler Estela do Primeiro Despertar',
      loreId: 'monolito_despertar',
    },
    {
      id: 'monolith_cemetery',
      kind: 'monolith',
      tileX: 12,
      tileY: 5,
      label: 'Ler Epitáfio da Guarda Sem Túmulo',
      loreId: 'lapide_cemiterio',
    },
    {
      id: 'monolith_chapel',
      kind: 'monolith',
      tileX: 36,
      tileY: 7,
      label: 'Examinar Códice Queimado da Capela',
      loreId: 'altar_capela',
    },
    {
      id: 'gate_catacombs_inspect',
      kind: 'gate_lore',
      tileX: 46,
      tileY: 18,
      label: 'Inspecionar Portão das Catacumbas',
      loreId: 'portao_catacumbas',
    },
    {
      id: 'monolith_forest',
      kind: 'monolith',
      tileX: 24,
      tileY: 34,
      label: 'Examinar Marco da Floresta dos Lamentos',
      loreId: 'trilha_floresta',
    },

    // Relicários / Baús únicos (anti-exploit salvos em openedChestIds)
    {
      id: 'chest_cemetery',
      kind: 'chest',
      tileX: 5,
      tileY: 4,
      label: 'Abrir Relicário do Cemitério',
      rewardItems: [
        { itemId: 'espada_bastarda', quantity: 1, upgradeLevel: 1 },
        { itemId: 'minerio_prata', quantity: 2 },
      ],
      rewardSouls: 95,
      rewardGold: 110,
    },
    {
      id: 'chest_chapel',
      kind: 'chest',
      tileX: 45,
      tileY: 5,
      label: 'Abrir Relicário da Sacristia',
      rewardItems: [
        { itemId: 'selo_catacumbas_fragmento', quantity: 1 },
        { itemId: 'cavaleiro_peitoral', quantity: 1 },
        { itemId: 'fragmento_alma', quantity: 2 },
      ],
      rewardSouls: 140,
      rewardGold: 160,
    },
    {
      id: 'chest_forest_hidden',
      kind: 'chest',
      tileX: 42,
      tileY: 32,
      label: 'Abrir Baú Escondido da Orla',
      rewardItems: [
        { itemId: 'anel_carga_leve', quantity: 1 },
        { itemId: 'pocao_resistencia', quantity: 2 },
        { itemId: 'cristal_sangue', quantity: 1 },
      ],
      rewardSouls: 125,
      rewardGold: 145,
    },
    {
      id: 'chest_catacombs_guard',
      kind: 'chest',
      tileX: 45,
      tileY: 22,
      label: 'Abrir Arca da Guarda das Catacumbas',
      rewardItems: [
        { itemId: 'machado_carrasco', quantity: 1 },
        { itemId: 'essencia_sombria', quantity: 2 },
      ],
      rewardSouls: 165,
      rewardGold: 180,
    },

    // Nós de recursos coletáveis no cenário (únicos por save, anti-exploit)
    {
      id: 'node_iron_avenue',
      kind: 'resource_node',
      tileX: 18,
      tileY: 14,
      label: 'Minerar Veio de Ferro',
      resourceType: 'iron_vein',
    },
    {
      id: 'node_iron_cloister',
      kind: 'resource_node',
      tileX: 34,
      tileY: 23,
      label: 'Minerar Veio de Ferro',
      resourceType: 'iron_vein',
    },
    {
      id: 'node_silver_chapel',
      kind: 'resource_node',
      tileX: 27,
      tileY: 5,
      label: 'Minerar Veio de Prata',
      resourceType: 'silver_vein',
    },
    {
      id: 'node_bones_cemetery',
      kind: 'resource_node',
      tileX: 19,
      tileY: 7,
      label: 'Vasculhar Ossos Amaldiçoados',
      resourceType: 'bone_pile',
    },
    {
      id: 'node_root_forest_1',
      kind: 'resource_node',
      tileX: 11,
      tileY: 31,
      label: 'Colher Raiz Venenosa',
      resourceType: 'corrupted_root',
    },
    {
      id: 'node_root_forest_2',
      kind: 'resource_node',
      tileX: 36,
      tileY: 28,
      label: 'Colher Raiz Venenosa',
      resourceType: 'corrupted_root',
    },
  ];

  const enemies: EnemySpawn[] = [
    {
      id: 'skel_avenue_1',
      type: 'skeleton',
      tileX: 23,
      tileY: 18,
      patrolRadius: 88,
      name: 'Esqueleto de Cinzas',
    },
    {
      id: 'skel_avenue_2',
      type: 'skeleton',
      tileX: 37,
      tileY: 18,
      patrolRadius: 96,
      name: 'Esqueleto de Cinzas',
    },
    {
      id: 'skel_cemetery_1',
      type: 'skeleton',
      tileX: 11,
      tileY: 7,
      patrolRadius: 80,
      name: 'Guarda Sem Túmulo',
    },
    {
      id: 'skel_chapel_1',
      type: 'skeleton',
      tileX: 36,
      tileY: 10,
      patrolRadius: 90,
      name: 'Sentinela da Capela',
    },
    {
      id: 'wolf_forest_1',
      type: 'wolf',
      tileX: 20,
      tileY: 29,
      patrolRadius: 110,
      name: 'Lobo Corrompido',
    },
    {
      id: 'wolf_forest_2',
      type: 'wolf',
      tileX: 31,
      tileY: 31,
      patrolRadius: 110,
      name: 'Lobo Corrompido',
    },
  ];

  const subAreas: SubAreaZone[] = [
    { name: 'Pátio do Santuário', minTileX: 2, maxTileX: 16, minTileY: 13, maxTileY: 23 },
    { name: 'Cemitério dos Esquecidos', minTileX: 2, maxTileX: 22, minTileY: 2, maxTileY: 12 },
    { name: 'Nave da Capela Ruída', minTileX: 24, maxTileX: 48, minTileY: 2, maxTileY: 13 },
    { name: 'Portão das Catacumbas', minTileX: 41, maxTileX: 50, minTileY: 14, maxTileY: 23 },
    { name: 'Orla da Floresta dos Lamentos', minTileX: 2, maxTileX: 49, minTileY: 24, maxTileY: 36 },
    { name: 'Avenida das Cinzas', minTileX: 17, maxTileX: 40, minTileY: 14, maxTileY: 23 },
  ];

  return {
    id: 'ashenfall',
    name: 'ASHENFALL',
    subtitle: 'Reino em Ruínas',
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles,
    props,
    interactables,
    enemies,
    subAreas,
    spawnTile: { x: 9, y: 20 },
  };
}

export function getSubAreaName(map: RegionMapData, worldX: number, worldY: number): string {
  const tx = Math.floor(worldX / TILE_SIZE);
  const ty = Math.floor(worldY / TILE_SIZE);
  for (const zone of map.subAreas) {
    if (tx >= zone.minTileX && tx <= zone.maxTileX && ty >= zone.minTileY && ty <= zone.maxTileY) {
      return zone.name;
    }
  }
  return map.subtitle;
}
