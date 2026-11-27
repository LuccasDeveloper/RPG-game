import { Flame, X } from 'lucide-react';
import { computeSoulCostForLevel } from '../saves/defaultSave';
import type { CharacterAttributes, PlayerStateSnapshot } from '../types/game';

interface SanctuaryModalProps {
  sanctuaryName: string;
  hud: PlayerStateSnapshot;
  onRest: () => void;
  onLevelUp: (attr: keyof CharacterAttributes) => void;
  onClose: () => void;
}

const ATTRIBUTE_META: Array<{
  key: keyof CharacterAttributes;
  label: string;
  effect: string;
}> = [
  { key: 'vitalidade', label: 'Vitalidade', effect: '+6 Vida Máxima' },
  { key: 'forca', label: 'Força', effect: '+Dano Físico Pesado' },
  { key: 'resistencia', label: 'Resistência', effect: '+5 Stamina e Defesa' },
  { key: 'destreza', label: 'Destreza', effect: '+Escala de Lâminas' },
  { key: 'inteligencia', label: 'Inteligência', effect: '+4 Mana Máxima' },
  { key: 'fe', label: 'Fé', effect: '+2 Mana e Milagres' },
];

export function SanctuaryModal({
  sanctuaryName,
  hud,
  onRest,
  onLevelUp,
  onClose,
}: SanctuaryModalProps) {
  const nextCost = computeSoulCostForLevel(hud.level);
  const canAfford = hud.souls >= nextCost;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#070709]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={sanctuaryName}
    >
      <div className="w-full max-w-xl bg-[#101014] border border-[#5a422a] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#2b2520]">
          <div className="flex items-center gap-3">
            <Flame className="w-5 h-5 text-[#d98438] shrink-0" />
            <div>
              <h2 className="font-display text-lg tracking-[0.14em] text-[#f0e5d1]">
                {sanctuaryName}
              </h2>
              <p className="text-xs text-[#a59987] mt-0.5">
                A brasa antiga aquece suas armas e preserva sua memória.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Levantar do santuário"
            className="p-1 text-[#9e9689] hover:text-[#f0e8da] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Level & Souls summary */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 bg-[#0b0b0e] border border-[#272426] px-4 py-3 text-xs">
          <div>
            <span className="text-[#9f978b]">Nível Atual: </span>
            <span className="font-mono-tabular text-[#ece3d5] font-semibold">{hud.level}</span>
          </div>
          <div>
            <span className="text-[#9f978b]">Almas Carregadas: </span>
            <span className="font-mono-tabular text-[#e3bc68] font-semibold">
              {hud.souls.toLocaleString('pt-BR')}
            </span>
          </div>
          <div>
            <span className="text-[#9f978b]">Custo Próximo Nível: </span>
            <span
              className={`font-mono-tabular font-semibold ${
                canAfford ? 'text-[#e3bc68]' : 'text-[#8c6b66]'
              }`}
            >
              {nextCost.toLocaleString('pt-BR')}
            </span>
          </div>
        </div>

        {/* Attributes Upgrade Grid */}
        <div className="mt-5">
          <h3 className="font-display text-xs tracking-[0.16em] text-[#b49c74] mb-2.5">
            EVOLUIR ATRIBUTOS COM ALMAS
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ATTRIBUTE_META.map((attr) => (
              <div
                key={attr.key}
                className="flex items-center justify-between gap-3 bg-[#141419] border border-[#272529] px-3 py-2.5"
              >
                <div>
                  <div className="text-sm text-[#e6ddd0] flex items-center gap-2">
                    <span>{attr.label}</span>
                    <span className="font-mono-tabular text-xs text-[#d6b676]">
                      {hud.attributes[attr.key]}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8d867b]">{attr.effect}</div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onLevelUp(attr.key)}
                  className={`px-3 py-1.5 text-xs font-mono-tabular border transition-colors whitespace-nowrap ${
                    canAfford
                      ? 'bg-[#2a2118] hover:bg-[#3c2d1f] text-[#f2d699] border-[#7a5d36] cursor-pointer'
                      : 'bg-[#121216] text-[#55504a] border-[#222024] cursor-not-allowed'
                  }`}
                >
                  +1
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Sanctuary Actions */}
        <div className="mt-6 pt-4 border-t border-[#272426] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onRest}
            className="px-4 py-2.5 bg-[#241b15] hover:bg-[#33251c] text-[#f2cba0] font-display tracking-[0.12em] text-xs border border-[#6e4c2e] cursor-pointer"
          >
            Descansar e Salvar
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] font-display tracking-[0.14em] text-xs cursor-pointer"
          >
            Levantar-se
          </button>
        </div>
      </div>
    </div>
  );
}
