import { useMemo, useState } from 'react';
import { Hammer, X } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { RARITY_META, getItemById } from '../game/inventory/items';
import { ALL_EQUIPMENT_SLOTS } from '../game/inventory/InventoryManager';
import { MAX_UPGRADE_LEVEL, buildUpgradePreview } from '../game/inventory/upgradeSystem';
import type { InventoryItemInstance, PlayerStateSnapshot } from '../types/game';

interface BlacksmithModalProps {
  blacksmithName: string;
  hud: PlayerStateSnapshot;
  onUpgrade: (instanceId: string) => void;
  onClose: () => void;
}

interface UpgradeableEntry {
  instance: InventoryItemInstance;
  isEquipped: boolean;
}

export function BlacksmithModal({
  blacksmithName,
  hud,
  onUpgrade,
  onClose,
}: BlacksmithModalProps) {
  const upgradeableItems = useMemo<UpgradeableEntry[]>(() => {
    const list: UpgradeableEntry[] = [];
    for (const slot of ALL_EQUIPMENT_SLOTS) {
      const inst = hud.equipped[slot];
      if (!inst) continue;
      const def = getItemById(inst.itemId);
      if (def?.upgradeable) {
        list.push({ instance: inst, isEquipped: true });
      }
    }
    for (const inst of hud.inventorySlots) {
      if (!inst) continue;
      const def = getItemById(inst.itemId);
      if (def?.upgradeable) {
        list.push({ instance: inst, isEquipped: false });
      }
    }
    return list;
  }, [hud.equipped, hud.inventorySlots]);

  const [selectedId, setSelectedId] = useState<string>(
    upgradeableItems[0]?.instance.instanceId ?? ''
  );

  const selectedEntry =
    upgradeableItems.find((e) => e.instance.instanceId === selectedId) ?? upgradeableItems[0];

  const countMaterial = (itemId: string) =>
    hud.inventorySlots.reduce((acc, s) => (s && s.itemId === itemId ? acc + s.quantity : acc), 0);

  const preview = selectedEntry
    ? buildUpgradePreview(selectedEntry.instance, hud.souls, countMaterial)
    : null;
  const selectedDef = selectedEntry ? getItemById(selectedEntry.instance.itemId) : undefined;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#070709]/86 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={blacksmithName}
    >
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#101014] border border-[#59402b] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#2b241f] bg-[#0b0b0e]">
          <div className="flex items-center gap-3">
            <Hammer className="w-5 h-5 text-[#d98438] shrink-0" />
            <div>
              <h2 className="font-display text-lg tracking-[0.14em] text-[#f0e5d1]">
                {blacksmithName}
              </h2>
              <p className="text-xs text-[#9e9485]">
                Aprimoramento de armas, armaduras e escudos (+0 até +10) · Almas:{' '}
                <span className="font-mono-tabular text-[#e3bc68]">
                  {hud.souls.toLocaleString('pt-BR')}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar forja"
            className="p-1.5 text-[#9e9689] hover:text-[#f0e8da] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden">
          {/* Left: Equipment List */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#262220] p-4 overflow-y-auto space-y-1.5 bg-[#0c0c10]">
            <div className="font-display text-[11px] tracking-[0.16em] text-[#b49c74] mb-2">
              EQUIPAMENTOS APRIMORÁVEIS ({upgradeableItems.length})
            </div>

            {upgradeableItems.map(({ instance, isEquipped }) => {
              const def = getItemById(instance.itemId);
              if (!def) return null;
              const active = selectedEntry?.instance.instanceId === instance.instanceId;
              const rMeta = RARITY_META[def.rarity];

              return (
                <button
                  key={instance.instanceId}
                  type="button"
                  onClick={() => setSelectedId(instance.instanceId)}
                  className={`w-full flex items-center gap-3 p-2.5 text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#211a14] border-[#c4924b]'
                      : 'bg-[#121216] border-[#262428] hover:border-[#4d4238]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 flex items-center justify-center border shrink-0 ${rMeta.bgTint} ${rMeta.borderColor}`}
                  >
                    <ItemIcon icon={def.icon} rarity={def.rarity} size={28} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-medium truncate ${rMeta.textColor}`}>
                      {def.name}{' '}
                      <span className="font-mono-tabular text-[#f0cf8b]">
                        +{instance.upgradeLevel}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8d8579]">
                      {isEquipped ? 'Equipado' : 'Na Mochila'} · {rMeta.label}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Upgrade Preview & Material Recipe */}
          <div className="md:col-span-7 p-6 overflow-y-auto flex flex-col justify-between gap-5">
            {selectedEntry && selectedDef && preview ? (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 flex items-center justify-center border shrink-0 ${RARITY_META[selectedDef.rarity].bgTint} ${RARITY_META[selectedDef.rarity].borderColor}`}
                  >
                    <ItemIcon icon={selectedDef.icon} rarity={selectedDef.rarity} size={44} />
                  </div>
                  <div>
                    <h3 className="font-display text-base tracking-[0.1em] text-[#f2e8d6]">
                      {selectedDef.name}
                    </h3>
                    <div className="text-xs text-[#b5a998] font-mono-tabular mt-1">
                      Nível Atual: +{preview.currentLevel} / +{MAX_UPGRADE_LEVEL}
                      {preview.recipe && (
                        <span className="text-[#f0c76e]"> → +{preview.nextLevel}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Before -> After Stat Preview */}
                <div className="border border-[#2b2624] bg-[#0c0c10] p-4 space-y-2 text-xs">
                  <div className="font-display text-[11px] tracking-[0.16em] text-[#b49c74] mb-1">
                    PREVISÃO DE ATRIBUTOS
                  </div>
                  {preview.before.damage > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#a69d90]">Dano Físico</span>
                      <span className="font-mono-tabular">
                        <span className="text-[#cfc6b7]">{preview.before.damage}</span>
                        <span className="text-[#787066] mx-2">→</span>
                        <span className="text-[#84c27e] font-semibold">{preview.after.damage}</span>
                      </span>
                    </div>
                  )}
                  {preview.before.magicDamage > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#a69d90]">Dano Mágico</span>
                      <span className="font-mono-tabular">
                        <span className="text-[#cfc6b7]">{preview.before.magicDamage}</span>
                        <span className="text-[#787066] mx-2">→</span>
                        <span className="text-[#8cc0ff] font-semibold">
                          {preview.after.magicDamage}
                        </span>
                      </span>
                    </div>
                  )}
                  {preview.before.physicalDef > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#a69d90]">Defesa Física</span>
                      <span className="font-mono-tabular">
                        <span className="text-[#cfc6b7]">{preview.before.physicalDef}</span>
                        <span className="text-[#787066] mx-2">→</span>
                        <span className="text-[#84c27e] font-semibold">
                          {preview.after.physicalDef}
                        </span>
                      </span>
                    </div>
                  )}
                  {preview.before.stability > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#a69d90]">Estabilidade</span>
                      <span className="font-mono-tabular">
                        <span className="text-[#cfc6b7]">{preview.before.stability}</span>
                        <span className="text-[#787066] mx-2">→</span>
                        <span className="text-[#84c27e] font-semibold">
                          {preview.after.stability}
                        </span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Material & Souls Requirements */}
                {preview.recipe ? (
                  <div className="border border-[#2b2624] bg-[#0c0c10] p-4 space-y-2.5">
                    <div className="font-display text-[11px] tracking-[0.16em] text-[#b49c74]">
                      MATERIAIS E CUSTO DE FORJA
                    </div>

                    <div className="flex items-center justify-between text-xs py-1 border-b border-[#1f1d20]">
                      <span className="text-[#cfc6b7]">Almas Necessárias</span>
                      <span
                        className={`font-mono-tabular font-semibold ${
                          hud.souls >= preview.recipe.soulsCost
                            ? 'text-[#e3bc68]'
                            : 'text-[#d95960]'
                        }`}
                      >
                        {hud.souls.toLocaleString('pt-BR')} /{' '}
                        {preview.recipe.soulsCost.toLocaleString('pt-BR')}
                      </span>
                    </div>

                    {preview.recipe.materials.map((mat) => {
                      const mDef = getItemById(mat.itemId);
                      const owned = countMaterial(mat.itemId);
                      const ok = owned >= mat.quantity;
                      return (
                        <div
                          key={mat.itemId}
                          className="flex items-center justify-between text-xs py-1"
                        >
                          <div className="flex items-center gap-2">
                            {mDef && <ItemIcon icon={mDef.icon} rarity={mDef.rarity} size={20} />}
                            <span className="text-[#dad2c4]">{mDef?.name ?? mat.itemId}</span>
                          </div>
                          <span
                            className={`font-mono-tabular font-semibold ${
                              ok ? 'text-[#84c27e]' : 'text-[#d95960]'
                            }`}
                          >
                            {owned} / {mat.quantity}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="border border-[#594426] bg-[#1a1510] p-4 text-xs text-[#e8c67d]">
                    Este equipamento já atingiu a perfeição máxima (+10) nas forjas de Ashenfall.
                  </div>
                )}

                {!preview.canUpgrade && preview.reason && preview.recipe && (
                  <p className="text-xs text-[#d9777c]">{preview.reason}</p>
                )}
              </div>
            ) : (
              <div className="my-auto text-center text-xs text-[#888076]">
                Nenhum equipamento aprimorável disponível.
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#262324]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-[#17171d] hover:bg-[#23232c] text-[#d6cec0] font-display tracking-[0.12em] text-xs border border-[#302d30] cursor-pointer"
              >
                Sair da Forja
              </button>
              {selectedEntry && preview?.recipe && (
                <button
                  type="button"
                  disabled={!preview.canUpgrade}
                  onClick={() => onUpgrade(selectedEntry.instance.instanceId)}
                  className={`px-5 py-2.5 font-display tracking-[0.12em] text-xs border transition-colors ${
                    preview.canUpgrade
                      ? 'bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] border-[#c2414c]/50 cursor-pointer'
                      : 'bg-[#171518] text-[#615a54] border-[#282428] cursor-not-allowed'
                  }`}
                >
                  Aprimorar para +{preview.nextLevel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
