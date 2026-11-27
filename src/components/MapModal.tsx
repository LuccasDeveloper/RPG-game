import { X } from 'lucide-react';
import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE } from '../game/maps/ashenfallMap';
import type { PlayerStateSnapshot } from '../types/game';

interface MapModalProps {
  hud: PlayerStateSnapshot;
  onClose: () => void;
}

const WORLD_REGIONS = [
  { id: 'ashenfall', name: '1. Ashenfall — Reino em Ruínas', status: 'Região Atual' },
  { id: 'floresta_dos_lamentos', name: '2. Floresta dos Lamentos', status: 'Fronteira Sul · Em Breve' },
  { id: 'catacumbas_do_silencio', name: '3. Catacumbas do Silêncio', status: 'Portão Selado · Em Breve' },
  { id: 'catedral_sangrenta', name: '4. Catedral Sangrenta', status: 'Desconhecida' },
  { id: 'fortaleza_dos_reis_mortos', name: '5. Fortaleza dos Reis Mortos', status: 'Desconhecida' },
  { id: 'abismo', name: '6. Abismo', status: 'Origem da Maldição' },
];

export function MapModal({ hud, onClose }: MapModalProps) {
  const worldW = MAP_WIDTH * TILE_SIZE;
  const worldH = MAP_HEIGHT * TILE_SIZE;
  const pxPct = Math.max(2, Math.min(98, (hud.x / worldW) * 100));
  const pyPct = Math.max(2, Math.min(98, (hud.y / worldH) * 100));

  const lostPct = hud.droppedSouls
    ? {
        x: Math.max(2, Math.min(98, (hud.droppedSouls.x / worldW) * 100)),
        y: Math.max(2, Math.min(98, (hud.droppedSouls.y / worldH) * 100)),
      }
    : null;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#070709]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mapa de Ashenfall"
    >
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-[#101014] border border-[#38332e] p-6 sm:p-7">
        <div className="flex items-center justify-between pb-4 border-b border-[#272426]">
          <div>
            <h2 className="font-display text-xl tracking-[0.16em] text-[#ebe3d4]">
              MAPA DE ASHENFALL
            </h2>
            <p className="text-xs text-[#9c9487] mt-0.5">
              Localização atual: {hud.regionName} — {hud.subAreaName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mapa"
            className="p-1.5 text-[#9e9689] hover:text-[#f0e8da] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Schematic Cartographic View of Ashenfall */}
        <div className="mt-5 relative aspect-[52/38] w-full bg-[#0b0b0e] border border-[#2f2b27] overflow-hidden">
          {/* Sub-area silhouettes */}
          <div
            className="absolute border border-[#3a342e] bg-[#191a20]/85 flex items-center justify-center text-[10px] text-[#cfc5b5] text-center p-1"
            style={{ left: '8%', top: '34%', width: '23%', height: '27%' }}
          >
            Pátio do Santuário
          </div>
          <div
            className="absolute border border-[#2f362f] bg-[#151a17]/85 flex items-center justify-center text-[10px] text-[#9eb3a0] text-center p-1"
            style={{ left: '6%', top: '7%', width: '36%', height: '24%' }}
          >
            Cemitério dos Esquecidos
          </div>
          <div
            className="absolute border border-[#3e2b2e] bg-[#1c1618]/85 flex items-center justify-center text-[10px] text-[#c9a7ab] text-center p-1"
            style={{ left: '48%', top: '8%', width: '44%', height: '27%' }}
          >
            Nave da Capela Ruída
          </div>
          <div
            className="absolute border border-[#313138] bg-[#16171d]/80 flex items-center justify-center text-[10px] text-[#b3b0a8] text-center p-1"
            style={{ left: '31%', top: '42%', width: '48%', height: '14%' }}
          >
            Avenida das Cinzas
          </div>
          <div
            className="absolute border border-[#4f392c] bg-[#1b1615]/90 flex items-center justify-center text-[10px] text-[#d6b292] text-center p-1"
            style={{ left: '79%', top: '37%', width: '16%', height: '24%' }}
          >
            Portão das Catacumbas
          </div>
          <div
            className="absolute border border-[#29342b] bg-[#121714]/85 flex items-center justify-center text-[10px] text-[#8fa892] text-center p-1"
            style={{ left: '12%', top: '65%', width: '76%', height: '26%' }}
          >
            Orla da Floresta dos Lamentos
          </div>

          {/* Sanctuary Marker */}
          <div
            title="Santuário das Cinzas"
            className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 bg-[#e3923b] border border-[#fff0c4]"
            style={{ left: '18.2%', top: '48.6%' }}
          />

          {/* Blacksmith Bram Marker */}
          <div
            title="Forja de Bram, o Ferreiro"
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 bg-[#c96238] border border-[#f5d0b5]"
            style={{ left: '12.5%', top: '46.0%' }}
          />

          {/* Merchant Orin Marker */}
          <div
            title="Orin, o Mercador Errante"
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 bg-[#5d9666] border border-[#d6f5da]"
            style={{ left: '24.0%', top: '56.5%' }}
          />

          {/* Dropped Souls Marker */}
          {lostPct && (
            <div
              title="Almas Perdidas"
              className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 bg-[#d9b85b] border border-[#0b0a0e]"
              style={{ left: `${lostPct.x}%`, top: `${lostPct.y}%` }}
            />
          )}

          {/* Player Live Position */}
          <div
            title="Sua Posição"
            className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 bg-[#f5efe4] border-2 border-[#8c1d24]"
            style={{ left: `${pxPct}%`, top: `${pyPct}%` }}
          />
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-5 text-xs text-[#a59d90]">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f5efe4] border border-[#8c1d24] inline-block" />
            Cavaleiro
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#e3923b] inline-block" />
            Santuário
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#c96238] inline-block" />
            Ferreiro Bram
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#5d9666] inline-block" />
            Mercador Orin
          </span>
          {lostPct && (
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#d9b85b] inline-block" />
              Almas Perdidas ({hud.droppedSouls?.amount})
            </span>
          )}
        </div>

        {/* World Regions Overview */}
        <div className="mt-6 pt-5 border-t border-[#252326]">
          <h3 className="font-display text-xs tracking-[0.18em] text-[#b49c74] mb-3">
            REGIÕES DO REINO
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {WORLD_REGIONS.map((reg) => (
              <div
                key={reg.id}
                className={`flex items-center justify-between gap-3 px-3 py-2 border ${
                  reg.id === hud.regionId
                    ? 'bg-[#19171a] border-[#6e5638] text-[#efe6d6]'
                    : 'bg-[#0c0c10] border-[#222024] text-[#847c71]'
                }`}
              >
                <span>{reg.name}</span>
                <span className="text-[11px]">{reg.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
