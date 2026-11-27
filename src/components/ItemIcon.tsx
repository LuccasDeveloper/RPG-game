import type { ItemIconKind, ItemRarity } from '../types/game';

interface ItemIconProps {
  icon: ItemIconKind;
  rarity?: ItemRarity;
  size?: number;
}

const ACCENT_BY_RARITY: Record<ItemRarity, string> = {
  comum: '#b8b1a5',
  incomum: '#7db878',
  raro: '#6ea4e0',
  epico: '#b47be0',
  lendario: '#e8bc5a',
  mitico: '#e05860',
};

export function ItemIcon({ icon, rarity = 'comum', size = 32 }: ItemIconProps) {
  const accent = ACCENT_BY_RARITY[rarity];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="shrink-0"
      aria-hidden="true"
    >
      {icon === 'sword' && (
        <>
          <rect x="12" y="2" width="2" height="2" fill="#e5edf7" />
          <rect x="10" y="4" width="3" height="2" fill="#c7d1de" />
          <rect x="8" y="6" width="3" height="2" fill="#a8b4c4" />
          <rect x="6" y="8" width="3" height="2" fill="#8c97a8" />
          <rect x="4" y="8" width="2" height="2" fill={accent} />
          <rect x="6" y="10" width="2" height="2" fill={accent} />
          <rect x="5" y="9" width="2" height="2" fill="#e0b860" />
          <rect x="3" y="11" width="2" height="2" fill="#5e4332" />
          <rect x="2" y="12" width="2" height="2" fill={accent} />
        </>
      )}

      {icon === 'greatsword' && (
        <>
          <rect x="12" y="1" width="3" height="2" fill="#edf3fc" />
          <rect x="10" y="3" width="3" height="3" fill="#cfd9e6" />
          <rect x="8" y="5" width="3" height="3" fill="#aeb9c9" />
          <rect x="6" y="7" width="3" height="3" fill="#8b96a8" />
          <rect x="3" y="7" width="3" height="2" fill={accent} />
          <rect x="7" y="10" width="2" height="3" fill={accent} />
          <rect x="5" y="9" width="3" height="2" fill="#d9b057" />
          <rect x="3" y="11" width="2" height="2" fill="#4f392b" />
          <rect x="1" y="13" width="3" height="2" fill={accent} />
        </>
      )}

      {icon === 'axe' && (
        <>
          <rect x="7" y="2" width="6" height="2" fill="#cfd8e3" />
          <rect x="9" y="4" width="5" height="3" fill="#9ea8b8" />
          <rect x="11" y="7" width="3" height="2" fill={accent} />
          <rect x="7" y="4" width="2" height="10" fill="#5c4231" />
          <rect x="6" y="13" width="4" height="2" fill="#3b291e" />
          <rect x="6" y="3" width="3" height="2" fill="#6b7485" />
        </>
      )}

      {icon === 'hammer' && (
        <>
          <rect x="4" y="2" width="9" height="5" fill="#778091" />
          <rect x="5" y="3" width="7" height="3" fill="#a8b2c2" />
          <rect x="4" y="2" width="2" height="5" fill={accent} />
          <rect x="11" y="2" width="2" height="5" fill={accent} />
          <rect x="7" y="7" width="2" height="8" fill="#593f2e" />
          <rect x="6" y="13" width="4" height="2" fill="#8c96a8" />
        </>
      )}

      {icon === 'dagger' && (
        <>
          <rect x="11" y="4" width="2" height="2" fill="#edf4fc" />
          <rect x="9" y="6" width="2" height="2" fill="#c0cbd9" />
          <rect x="7" y="8" width="2" height="2" fill="#95a0b0" />
          <rect x="5" y="8" width="3" height="1" fill={accent} />
          <rect x="5" y="10" width="2" height="2" fill="#593f2e" />
          <rect x="4" y="11" width="2" height="2" fill={accent} />
        </>
      )}

      {icon === 'spear' && (
        <>
          <rect x="12" y="1" width="3" height="3" fill="#e5edf7" />
          <rect x="10" y="3" width="3" height="2" fill="#a8b4c4" />
          <rect x="9" y="5" width="2" height="2" fill={accent} />
          <rect x="7" y="7" width="2" height="2" fill="#5c4231" />
          <rect x="5" y="9" width="2" height="2" fill="#5c4231" />
          <rect x="3" y="11" width="2" height="2" fill="#5c4231" />
          <rect x="1" y="13" width="2" height="2" fill="#3d2b1f" />
        </>
      )}

      {icon === 'scythe' && (
        <>
          <rect x="4" y="2" width="8" height="2" fill="#cfd9e6" />
          <rect x="2" y="4" width="5" height="2" fill={accent} />
          <rect x="2" y="6" width="2" height="2" fill="#9aa4b5" />
          <rect x="10" y="3" width="2" height="12" fill="#4f392b" />
          <rect x="9" y="13" width="3" height="2" fill="#7c8596" />
        </>
      )}

      {icon === 'staff' && (
        <>
          <rect x="10" y="2" width="4" height="4" fill={accent} />
          <rect x="11" y="3" width="2" height="2" fill="#eef6ff" />
          <rect x="8" y="6" width="2" height="2" fill="#5e4332" />
          <rect x="6" y="8" width="2" height="2" fill="#5e4332" />
          <rect x="4" y="10" width="2" height="2" fill="#5e4332" />
          <rect x="2" y="12" width="2" height="3" fill="#3d2b1f" />
        </>
      )}

      {icon === 'shield' && (
        <>
          <rect x="3" y="2" width="10" height="8" fill="#5c6575" />
          <rect x="4" y="3" width="8" height="6" fill="#8b95a8" />
          <rect x="4" y="10" width="8" height="2" fill="#5c6575" />
          <rect x="5" y="12" width="6" height="2" fill="#48505e" />
          <rect x="7" y="14" width="2" height="1" fill="#48505e" />
          <rect x="7" y="4" width="2" height="7" fill={accent} />
          <rect x="5" y="6" width="6" height="2" fill={accent} />
        </>
      )}

      {icon === 'helmet' && (
        <>
          <rect x="5" y="2" width="6" height="2" fill={accent} />
          <rect x="4" y="4" width="8" height="8" fill="#788294" />
          <rect x="5" y="5" width="6" height="3" fill="#aab4c7" />
          <rect x="5" y="8" width="6" height="1" fill="#101014" />
          <rect x="7" y="9" width="2" height="3" fill="#101014" />
          <rect x="3" y="11" width="10" height="3" fill="#505866" />
        </>
      )}

      {icon === 'chest' && (
        <>
          <rect x="3" y="3" width="10" height="4" fill="#7f899c" />
          <rect x="4" y="4" width="8" height="8" fill="#636c7d" />
          <rect x="5" y="5" width="6" height="4" fill="#9ea8ba" />
          <rect x="6" y="2" width="4" height="2" fill="#15151a" />
          <rect x="4" y="11" width="8" height="2" fill="#593f2e" />
          <rect x="7" y="11" width="2" height="2" fill={accent} />
          <rect x="4" y="13" width="3" height="2" fill="#781d25" />
          <rect x="9" y="13" width="3" height="2" fill="#781d25" />
        </>
      )}

      {icon === 'gloves' && (
        <>
          <rect x="3" y="5" width="4" height="7" fill="#6d7687" />
          <rect x="9" y="5" width="4" height="7" fill="#6d7687" />
          <rect x="4" y="6" width="2" height="3" fill="#9aa4b5" />
          <rect x="10" y="6" width="2" height="3" fill="#9aa4b5" />
          <rect x="3" y="11" width="4" height="2" fill={accent} />
          <rect x="9" y="11" width="4" height="2" fill={accent} />
        </>
      )}

      {icon === 'legs' && (
        <>
          <rect x="4" y="2" width="8" height="3" fill="#5c4231" />
          <rect x="4" y="5" width="3" height="9" fill="#6b7485" />
          <rect x="9" y="5" width="3" height="9" fill="#6b7485" />
          <rect x="5" y="7" width="2" height="3" fill={accent} />
          <rect x="9" y="7" width="2" height="3" fill={accent} />
        </>
      )}

      {icon === 'boots' && (
        <>
          <rect x="3" y="4" width="4" height="7" fill="#5e4434" />
          <rect x="2" y="10" width="5" height="3" fill="#473326" />
          <rect x="9" y="4" width="4" height="7" fill="#5e4434" />
          <rect x="9" y="10" width="5" height="3" fill="#473326" />
          <rect x="4" y="5" width="2" height="2" fill={accent} />
          <rect x="10" y="5" width="2" height="2" fill={accent} />
        </>
      )}

      {icon === 'ring' && (
        <>
          <rect x="5" y="5" width="6" height="2" fill="#c7b07b" />
          <rect x="4" y="7" width="2" height="4" fill="#a8905e" />
          <rect x="10" y="7" width="2" height="4" fill="#a8905e" />
          <rect x="5" y="11" width="6" height="2" fill="#8a7448" />
          <rect x="7" y="4" width="2" height="3" fill={accent} />
        </>
      )}

      {icon === 'amulet' && (
        <>
          <rect x="5" y="2" width="6" height="1" fill="#a8905e" />
          <rect x="4" y="3" width="1" height="4" fill="#a8905e" />
          <rect x="11" y="3" width="1" height="4" fill="#a8905e" />
          <rect x="5" y="7" width="6" height="6" fill="#705d39" />
          <rect x="6" y="8" width="4" height="4" fill={accent} />
          <rect x="7" y="9" width="2" height="2" fill="#fff2cc" />
        </>
      )}

      {icon === 'flask_hp' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#8f6c47" />
          <rect x="7" y="4" width="2" height="2" fill="#9ea8b8" />
          <rect x="4" y="6" width="8" height="7" fill="#7d1f26" />
          <rect x="5" y="7" width="6" height="5" fill="#d96b27" />
          <rect x="6" y="8" width="3" height="3" fill="#f7c86a" />
          <rect x="5" y="13" width="6" height="1" fill="#4f161b" />
        </>
      )}

      {icon === 'potion_mana' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#8f6c47" />
          <rect x="7" y="4" width="2" height="2" fill="#b4c0d1" />
          <rect x="4" y="6" width="8" height="7" fill="#23416e" />
          <rect x="5" y="7" width="6" height="5" fill="#4378bf" />
          <rect x="6" y="8" width="2" height="3" fill="#8cc0ff" />
        </>
      )}

      {icon === 'potion_stamina' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#8f6c47" />
          <rect x="7" y="4" width="2" height="2" fill="#b4c0d1" />
          <rect x="4" y="6" width="8" height="7" fill="#27472a" />
          <rect x="5" y="7" width="6" height="5" fill="#4b854e" />
          <rect x="6" y="8" width="2" height="3" fill="#8fd48c" />
        </>
      )}

      {icon === 'elixir_str' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#c99f4f" />
          <rect x="7" y="4" width="2" height="2" fill="#b8b1a5" />
          <rect x="4" y="6" width="8" height="8" fill="#5e161d" />
          <rect x="5" y="7" width="6" height="6" fill="#b52d38" />
          <rect x="6" y="8" width="2" height="3" fill="#eb6c75" />
        </>
      )}

      {icon === 'antidote' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#705841" />
          <rect x="5" y="5" width="6" height="8" fill="#2a5948" />
          <rect x="6" y="6" width="4" height="6" fill="#56b38d" />
          <rect x="7" y="7" width="2" height="2" fill="#b2f0d5" />
        </>
      )}

      {icon === 'weapon_oil' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#5c4231" />
          <rect x="5" y="4" width="6" height="9" fill="#6b3714" />
          <rect x="6" y="6" width="4" height="6" fill="#d97121" />
          <rect x="7" y="7" width="2" height="3" fill="#ffe085" />
        </>
      )}

      {icon === 'return_stone' && (
        <>
          <rect x="6" y="2" width="4" height="12" fill="#696e7a" />
          <rect x="4" y="4" width="8" height="8" fill="#878d9c" />
          <rect x="6" y="5" width="4" height="6" fill="#e8b85a" />
          <rect x="7" y="6" width="2" height="4" fill="#fff2c2" />
        </>
      )}

      {icon === 'ore_iron' && (
        <>
          <rect x="3" y="6" width="10" height="7" fill="#3a3d47" />
          <rect x="5" y="4" width="6" height="4" fill="#505563" />
          <rect x="5" y="8" width="3" height="3" fill="#9ca6b8" />
          <rect x="9" y="7" width="3" height="3" fill="#bfc8d9" />
        </>
      )}

      {icon === 'ore_silver' && (
        <>
          <rect x="3" y="6" width="10" height="7" fill="#2e313b" />
          <rect x="5" y="4" width="6" height="4" fill="#464b59" />
          <rect x="5" y="8" width="3" height="3" fill="#d3deed" />
          <rect x="9" y="7" width="3" height="3" fill="#f2f7ff" />
        </>
      )}

      {icon === 'ancient_stone' && (
        <>
          <rect x="4" y="4" width="8" height="9" fill="#5a5c66" />
          <rect x="5" y="5" width="6" height="7" fill="#7c7f8c" />
          <rect x="6" y="7" width="4" height="1" fill="#d9b25f" />
          <rect x="7" y="9" width="3" height="1" fill="#d9b25f" />
        </>
      )}

      {icon === 'soul_shard' && (
        <>
          <rect x="7" y="2" width="2" height="12" fill="#7ab0eb" />
          <rect x="5" y="4" width="6" height="8" fill="#548bc9" />
          <rect x="6" y="5" width="4" height="6" fill="#bad8fa" />
          <rect x="7" y="6" width="2" height="3" fill="#ffffff" />
        </>
      )}

      {icon === 'dark_essence' && (
        <>
          <rect x="5" y="4" width="6" height="8" fill="#3d1e54" />
          <rect x="4" y="6" width="8" height="4" fill="#633287" />
          <rect x="6" y="6" width="4" height="4" fill="#b47be0" />
          <rect x="7" y="7" width="2" height="2" fill="#e6ccff" />
        </>
      )}

      {icon === 'cursed_bone' && (
        <>
          <rect x="3" y="4" width="3" height="3" fill="#cfc6b6" />
          <rect x="10" y="9" width="3" height="3" fill="#cfc6b6" />
          <rect x="5" y="6" width="6" height="4" fill="#b5ac9c" />
          <rect x="7" y="7" width="2" height="2" fill="#b8374a" />
        </>
      )}

      {icon === 'blood_crystal' && (
        <>
          <rect x="7" y="2" width="2" height="12" fill="#9e1f2b" />
          <rect x="5" y="5" width="6" height="6" fill="#cc2d3b" />
          <rect x="6" y="6" width="3" height="3" fill="#ff7d88" />
        </>
      )}

      {icon === 'poison_root' && (
        <>
          <rect x="6" y="3" width="3" height="10" fill="#4f392b" />
          <rect x="4" y="6" width="3" height="4" fill="#3b6e3c" />
          <rect x="9" y="7" width="3" height="4" fill="#4a8a4b" />
          <rect x="7" y="4" width="2" height="2" fill="#8ce079" />
        </>
      )}

      {icon === 'bone_dust' && (
        <>
          <rect x="4" y="10" width="8" height="3" fill="#a8a092" />
          <rect x="5" y="8" width="6" height="3" fill="#cfc8ba" />
          <rect x="6" y="6" width="4" height="2" fill="#ebe4d5" />
        </>
      )}

      {icon === 'quest_seal' && (
        <>
          <rect x="4" y="4" width="8" height="8" fill="#592026" />
          <rect x="5" y="5" width="6" height="6" fill="#9c2a35" />
          <rect x="6" y="6" width="4" height="4" fill="#e3b85b" />
          <rect x="7" y="7" width="2" height="2" fill="#fff0c2" />
        </>
      )}
    </svg>
  );
}
