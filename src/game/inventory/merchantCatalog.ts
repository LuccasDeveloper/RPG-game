import { getItemById } from './items';

export interface MerchantStockItem {
  itemId: string;
  buyPrice: number;
}

export const MERCHANT_NAME = 'Orin, o Mercador Errante';

export const MERCHANT_STOCK: MerchantStockItem[] = [
  // Consumíveis essenciais
  { itemId: 'frasco_cura', buyPrice: 75 },
  { itemId: 'pocao_mana', buyPrice: 45 },
  { itemId: 'pocao_resistencia', buyPrice: 60 },
  { itemId: 'elixir_forca', buyPrice: 95 },
  { itemId: 'antidoto', buyPrice: 40 },
  { itemId: 'oleo_arma', buyPrice: 80 },
  { itemId: 'pedra_retorno', buyPrice: 120 },

  // Armas variadas
  { itemId: 'espada_curta', buyPrice: 80 },
  { itemId: 'machado_batalha', buyPrice: 135 },
  { itemId: 'martelo_guerra', buyPrice: 190 },
  { itemId: 'lanca_vigilia', buyPrice: 245 },
  { itemId: 'machado_pesado', buyPrice: 310 },
  { itemId: 'foice_lamentos', buyPrice: 490 },
  { itemId: 'espada_amaldicoada', buyPrice: 540 },
  { itemId: 'cajado_brasas', buyPrice: 920 },

  // Armaduras e Escudos
  { itemId: 'soldado_luvas', buyPrice: 55 },
  { itemId: 'soldado_calcas', buyPrice: 75 },
  { itemId: 'cavaleiro_capacete', buyPrice: 165 },
  { itemId: 'cavaleiro_peitoral', buyPrice: 270 },
  { itemId: 'cavaleiro_luvas', buyPrice: 125 },
  { itemId: 'cavaleiro_calcas', buyPrice: 175 },
  { itemId: 'cavaleiro_botas', buyPrice: 135 },
  { itemId: 'carrasco_capacete', buyPrice: 290 },
  { itemId: 'escudo_torre', buyPrice: 340 },

  // Anéis e Amuletos
  { itemId: 'anel_sopro_frio', buyPrice: 195 },
  { itemId: 'anel_carga_leve', buyPrice: 290 },
  { itemId: 'amuleto_brasa', buyPrice: 360 },

  // Materiais de forja
  { itemId: 'minerio_ferro', buyPrice: 30 },
  { itemId: 'pedra_antiga', buyPrice: 35 },
  { itemId: 'minerio_prata', buyPrice: 65 },
  { itemId: 'po_ossos', buyPrice: 24 },
  { itemId: 'fragmento_alma', buyPrice: 115 },
];

export function computeSellPrice(itemId: string, upgradeLevel = 0): number {
  const def = getItemById(itemId);
  if (!def || def.protected || def.category === 'quest') return 0;
  const upgradeBonus = 1 + upgradeLevel * 0.25;
  return Math.max(5, Math.round(def.value * 0.55 * upgradeBonus));
}
