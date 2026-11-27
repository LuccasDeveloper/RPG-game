import { useMemo, useState } from 'react';
import { ArrowUpDown, RefreshCw, Scissors, Shield, Trash2, X } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { RARITY_META, getItemById } from '../game/inventory/items';
import {
  ALL_EQUIPMENT_SLOTS,
  EQUIPMENT_SLOT_LABELS,
  checkRequirements,
  getUpgradedDamage,
  getUpgradedDefense,
  getUpgradedMagicDamage,
  getUpgradedStability,
} from '../game/inventory/InventoryManager';
import type {
  EquipmentSlot,
  InventoryCategory,
  InventoryItemInstance,
  PlayerStateSnapshot,
  SortMode,
  WeightTier,
} from '../types/game';

interface InventoryModalProps {
  hud: PlayerStateSnapshot;
  onEquip: (slotIndex: number, targetSlot?: EquipmentSlot) => void;
  onUnequip: (equipSlot: EquipmentSlot, targetSlotIndex?: number) => void;
  onMove: (fromIndex: number, toIndex: number) => void;
  onSplit: (slotIndex: number, amount?: number) => void;
  onDiscard: (slotIndex: number, amount?: number) => void;
  onSort: (mode: SortMode) => void;
  onUse: (slotIndex: number) => void;
  onSwapWeapons: () => void;
  onBindHotbar: (hotbarIndex: 0 | 1 | 2 | 3, itemId: string | null) => void;
  onClose: () => void;
}

const CATEGORY_TABS: Array<{ id: InventoryCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'weapon', label: 'Armas' },
  { id: 'armor', label: 'Armaduras' },
  { id: 'shield', label: 'Escudos' },
  { id: 'accessory', label: 'Anéis e Amuletos' },
  { id: 'consumable', label: 'Consumíveis' },
  { id: 'material', label: 'Materiais' },
  { id: 'quest', label: 'Missão' },
];

const WEIGHT_TIER_INFO: Record<WeightTier, { label: string; color: string; desc: string }> = {
  leve: {
    label: 'Carga Leve',
    color: 'text-[#84b87e]',
    desc: 'Movimentação e esquiva em plena capacidade.',
  },
  media: {
    label: 'Carga Média',
    color: 'text-[#d9be6c]',
    desc: 'Pequena redução na recuperação de Stamina (-12%).',
  },
  pesada: {
    label: 'Carga Pesada',
    color: 'text-[#d98443]',
    desc: 'Esquiva mais curta e pesada; -18% velocidade.',
  },
  sobrecarga: {
    label: 'Sobrecarga',
    color: 'text-[#d94c53]',
    desc: 'Penalidades severas de movimentação (-46%) e esquiva.',
  },
};

type SelectedSource =
  | { kind: 'inventory'; index: number }
  | { kind: 'equipped'; slot: EquipmentSlot }
  | null;

type DragPayload =
  | { kind: 'inventory'; index: number }
  | { kind: 'equipped'; slot: EquipmentSlot };

export function InventoryModal({
  hud,
  onEquip,
  onUnequip,
  onMove,
  onSplit,
  onDiscard,
  onSort,
  onUse,
  onSwapWeapons,
  onBindHotbar,
  onClose,
}: InventoryModalProps) {
  const [activeTab, setActiveTab] = useState<InventoryCategory>('all');
  const [selected, setSelected] = useState<SelectedSource>({ kind: 'equipped', slot: 'mainWeapon' });
  const [dragData, setDragData] = useState<DragPayload | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const selectedInstance: InventoryItemInstance | null = useMemo(() => {
    if (!selected) return null;
    if (selected.kind === 'inventory') return hud.inventorySlots[selected.index] ?? null;
    return hud.equipped[selected.slot] ?? null;
  }, [selected, hud.inventorySlots, hud.equipped]);

  const selectedDef = selectedInstance ? getItemById(selectedInstance.itemId) : undefined;

  // Determine comparison target (currently equipped item in matching slot)
  const compareTarget = useMemo(() => {
    if (!selected || selected.kind !== 'inventory' || !selectedDef?.allowedSlots?.length) return null;
    const primarySlot = selectedDef.allowedSlots[0];
    const eqInst = hud.equipped[primarySlot];
    if (!eqInst) return null;
    const eqDef = getItemById(eqInst.itemId);
    if (!eqDef) return null;
    return { slot: primarySlot, inst: eqInst, def: eqDef };
  }, [selected, selectedDef, hud.equipped]);

  const stats = hud.computedStats;
  const weightMeta = WEIGHT_TIER_INFO[stats.weightTier];
  const weightPct = Math.min(100, Math.round(stats.weightRatio * 100));
  const usedSlots = hud.inventorySlots.filter((s) => s !== null).length;

  const reqCheck = selectedDef ? checkRequirements(selectedDef, hud.attributes) : { met: true, missing: [] };

  const renderDelta = (val: number, baseVal: number, inverse = false) => {
    const diff = Math.round((val - baseVal) * 10) / 10;
    if (Math.abs(diff) < 0.05) return null;
    const isGood = inverse ? diff < 0 : diff > 0;
    return (
      <span className={`ml-1.5 font-mono-tabular text-[11px] ${isGood ? 'text-[#84b87e]' : 'text-[#d95960]'}`}>
        ({diff > 0 ? `+${diff}` : diff})
      </span>
    );
  };

  const handleDropOnInventorySlot = (targetIndex: number) => {
    if (!dragData) return;
    if (dragData.kind === 'inventory') {
      onMove(dragData.index, targetIndex);
      setSelected({ kind: 'inventory', index: targetIndex });
    } else if (dragData.kind === 'equipped') {
      onUnequip(dragData.slot, targetIndex);
      setSelected({ kind: 'inventory', index: targetIndex });
    }
    setDragData(null);
    setConfirmDiscard(false);
  };

  const handleDropOnEquipSlot = (targetSlot: EquipmentSlot) => {
    if (!dragData) return;
    if (dragData.kind === 'inventory') {
      onEquip(dragData.index, targetSlot);
      setSelected({ kind: 'equipped', slot: targetSlot });
    }
    setDragData(null);
    setConfirmDiscard(false);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#060608]/88 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Inventário e Equipamentos"
    >
      <div className="w-full max-w-[1280px] h-[90vh] bg-[#0e0e12] border border-[#3a332d] flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#262324] bg-[#0b0b0e]">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h2 className="font-display text-lg sm:text-xl tracking-[0.16em] text-[#eee5d5]">
              INVENTÁRIO E EQUIPAMENTOS
            </h2>
            <span className="text-xs text-[#9c9487] font-mono-tabular">
              Espaços: {usedSlots}/30 · Almas: {hud.souls.toLocaleString('pt-BR')} · Moedas:{' '}
              {hud.gold.toLocaleString('pt-BR')}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar inventário"
            className="p-1.5 text-[#a69e92] hover:text-[#f2eadc] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main 3-Column Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* LEFT COLUMN: 11 Equipment Slots + Weight Meter + Live Stats */}
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#242224] p-4 overflow-y-auto space-y-4 bg-[#0b0b0f]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs tracking-[0.16em] text-[#b49c74]">
                EQUIPADO (11 ESPAÇOS)
              </h3>
              <button
                type="button"
                onClick={onSwapWeapons}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] bg-[#17171d] hover:bg-[#23222b] text-[#ded5c6] border border-[#34302e] cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Trocar Armas [R]</span>
              </button>
            </div>

            {/* 11 Equipment Slots Grid */}
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_EQUIPMENT_SLOTS.map((slotKey) => {
                const inst = hud.equipped[slotKey];
                const def = inst ? getItemById(inst.itemId) : undefined;
                const rarityMeta = def ? RARITY_META[def.rarity] : null;
                const isSelected = selected?.kind === 'equipped' && selected.slot === slotKey;

                return (
                  <button
                    key={slotKey}
                    type="button"
                    draggable={Boolean(inst)}
                    onDragStart={() => inst && setDragData({ kind: 'equipped', slot: slotKey })}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnEquipSlot(slotKey)}
                    onClick={() => {
                      setSelected({ kind: 'equipped', slot: slotKey });
                      setConfirmDiscard(false);
                    }}
                    className={`flex items-center gap-2.5 p-2 text-left border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1f1b17] border-[#b89254]'
                        : rarityMeta
                          ? `${rarityMeta.bgTint} ${rarityMeta.borderColor} hover:border-[#78654b]`
                          : 'bg-[#121216] border-[#242226] hover:border-[#3d3834]'
                    }`}
                  >
                    <div className="w-8 h-8 bg-[#0a0a0d] border border-[#292629] flex items-center justify-center shrink-0">
                      {def ? (
                        <ItemIcon icon={def.icon} rarity={def.rarity} size={26} />
                      ) : (
                        <Shield className="w-3.5 h-3.5 text-[#3b383d]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] text-[#8d8579] leading-tight">
                        {EQUIPMENT_SLOT_LABELS[slotKey]}
                      </div>
                      <div
                        className={`text-xs truncate font-medium ${
                          rarityMeta ? rarityMeta.textColor : 'text-[#524d47]'
                        }`}
                      >
                        {def
                          ? `${def.name}${inst && inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}`
                          : 'Vazio'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Weight & Encumbrance Panel */}
            <div className="border border-[#282528] bg-[#111116] p-3 space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className={`font-medium ${weightMeta.color}`}>{weightMeta.label}</span>
                <span className="font-mono-tabular text-[#ded6c8]">
                  {stats.totalWeight.toFixed(1)} / {stats.maxWeight.toFixed(1)} kg ({weightPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-[#19191f] border border-[#2d2b30] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    stats.weightTier === 'sobrecarga'
                      ? 'bg-[#b82d36]'
                      : stats.weightTier === 'pesada'
                        ? 'bg-[#cc7833]'
                        : stats.weightTier === 'media'
                          ? 'bg-[#bfa345]'
                          : 'bg-[#54874e]'
                  }`}
                  style={{ width: `${weightPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#9a9285]">{weightMeta.desc}</p>
            </div>

            {/* Live Derived Combat & Resistance Stats */}
            <div className="border border-[#262428] bg-[#101015] p-3">
              <h4 className="font-display text-[11px] tracking-[0.16em] text-[#b49c74] mb-2">
                ATRIBUTOS E RESISTÊNCIAS
              </h4>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Ataque Físico</span>
                  <span className="font-mono-tabular text-[#f0cf8b]">{stats.attackPower}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Defesa Física</span>
                  <span className="font-mono-tabular text-[#c8d4e6]">{stats.physicalDef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Dano Mág./Fogo</span>
                  <span className="font-mono-tabular text-[#9dc4f5]">
                    {stats.magicAttackPower + stats.bonusFireDamage}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Res. Mágica</span>
                  <span className="font-mono-tabular text-[#b8c4d9]">{stats.magicRes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Res. Fogo</span>
                  <span className="font-mono-tabular text-[#e3a274]">{stats.fireRes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Res. Veneno</span>
                  <span className="font-mono-tabular text-[#8dc288]">{stats.poisonRes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Bloqueio Escudo</span>
                  <span className="font-mono-tabular text-[#dad2c5]">
                    {Math.round(stats.shieldBlockEfficiency * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9e9689]">Estabilidade</span>
                  <span className="font-mono-tabular text-[#dad2c5]">{stats.shieldStability}</span>
                </div>
              </div>
            </div>
          </aside>

          {/* CENTER COLUMN: 8 Category Tabs + Sort + 30-Slot Drag & Drop Grid */}
          <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#242224] p-4 flex flex-col min-h-0">
            {/* 8 Category Tabs */}
            <div className="flex flex-wrap items-center gap-1 pb-3 border-b border-[#242226]">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1.5 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-[#8c1d24] text-[#f5efe4] border-[#b83b44]/60'
                      : 'bg-[#141419] text-[#ada598] hover:text-[#ebe3d4] border-[#28262b]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Sort & Helper Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[11px] text-[#9b9386]">
              <span>Arraste itens entre espaços ou para equipar.</span>
              <div className="flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#8f8679]" />
                {(['category', 'rarity', 'weight', 'name'] as SortMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSort(mode)}
                    className="px-2 py-1 bg-[#141419] hover:bg-[#222129] text-[#cfc7b8] border border-[#2a282e] cursor-pointer whitespace-nowrap"
                  >
                    {mode === 'category'
                      ? 'Categoria'
                      : mode === 'rarity'
                        ? 'Raridade'
                        : mode === 'weight'
                          ? 'Peso'
                          : 'Nome'}
                  </button>
                ))}
              </div>
            </div>

            {/* 30-Slot Grid (6 cols x 5 rows) */}
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 overflow-y-auto pr-1 py-1">
              {hud.inventorySlots.map((inst, idx) => {
                const def = inst ? getItemById(inst.itemId) : undefined;
                const matchesFilter =
                  activeTab === 'all' || (def ? def.category === activeTab : false);
                const rarityMeta = def ? RARITY_META[def.rarity] : null;
                const isSelected = selected?.kind === 'inventory' && selected.index === idx;

                return (
                  <button
                    key={idx}
                    type="button"
                    draggable={Boolean(inst)}
                    onDragStart={() => inst && setDragData({ kind: 'inventory', index: idx })}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnInventorySlot(idx)}
                    onClick={() => {
                      setSelected({ kind: 'inventory', index: idx });
                      setConfirmDiscard(false);
                    }}
                    title={def ? `${def.name}${inst && inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}` : `Espaço ${idx + 1} (Vazio)`}
                    className={`relative aspect-square flex flex-col items-center justify-center p-1.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#221d17] border-[#d6ab60]'
                        : inst && rarityMeta
                          ? `${rarityMeta.bgTint} ${rarityMeta.borderColor} hover:border-[#857054]`
                          : 'bg-[#101014] border-[#222025] hover:border-[#3b3634]'
                    } ${inst && !matchesFilter ? 'opacity-25' : 'opacity-100'}`}
                  >
                    {def && inst ? (
                      <>
                        <ItemIcon icon={def.icon} rarity={def.rarity} size={32} />
                        {inst.upgradeLevel > 0 && (
                          <span className="absolute top-1 left-1 text-[10px] font-mono-tabular font-semibold text-[#f2cf83] bg-[#0b0b0e]/85 px-1 leading-tight">
                            +{inst.upgradeLevel}
                          </span>
                        )}
                        {inst.quantity > 1 && (
                          <span className="absolute bottom-1 right-1 text-[10px] font-mono-tabular font-semibold text-[#f0e8da] bg-[#0b0b0e]/85 px-1 leading-tight">
                            {inst.quantity}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] font-mono-tabular text-[#2f2d33]">{idx + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* RIGHT COLUMN: Detailed Item Inspector & Actions */}
          <aside className="lg:col-span-3 p-4 overflow-y-auto bg-[#0c0c10] flex flex-col justify-between gap-4">
            {selectedInstance && selectedDef ? (
              <div className="space-y-4">
                {/* Item Header */}
                <div className="flex items-start gap-3 pb-3 border-b border-[#252326]">
                  <div
                    className={`w-12 h-12 flex items-center justify-center border shrink-0 ${RARITY_META[selectedDef.rarity].bgTint} ${RARITY_META[selectedDef.rarity].borderColor}`}
                  >
                    <ItemIcon icon={selectedDef.icon} rarity={selectedDef.rarity} size={38} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm tracking-[0.08em] text-[#f0e7d8] leading-snug">
                      {selectedDef.name}
                      {selectedInstance.upgradeLevel > 0 ? ` +${selectedInstance.upgradeLevel}` : ''}
                    </h3>
                    <div className="text-xs mt-1 flex flex-wrap items-center gap-1.5 text-[#9c9487]">
                      <span className={RARITY_META[selectedDef.rarity].textColor}>
                        {RARITY_META[selectedDef.rarity].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{(selectedDef.weight * selectedInstance.quantity).toFixed(1)} kg</span>
                      {selectedDef.value > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-[#d9ba74]">
                            {selectedDef.value} Moedas
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Comparison Notice */}
                {compareTarget && (
                  <div className="text-[11px] text-[#a39a8c] bg-[#14141a] border border-[#28262c] px-2.5 py-1.5">
                    Comparando com: <span className="text-[#e6ddd0]">{compareTarget.def.name}</span>
                    {compareTarget.inst.upgradeLevel > 0 ? ` +${compareTarget.inst.upgradeLevel}` : ''}
                  </div>
                )}

                {/* Item Stats Table */}
                <div className="space-y-1.5 text-xs border border-[#242228] bg-[#111116] p-3">
                  {selectedDef.damage !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Dano Físico</span>
                      <span className="font-mono-tabular text-[#eee5d5]">
                        {getUpgradedDamage(selectedDef, selectedInstance.upgradeLevel)}
                        {compareTarget &&
                          renderDelta(
                            getUpgradedDamage(selectedDef, selectedInstance.upgradeLevel),
                            getUpgradedDamage(compareTarget.def, compareTarget.inst.upgradeLevel)
                          )}
                      </span>
                    </div>
                  )}
                  {(selectedDef.magicDamage ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Dano Mágico</span>
                      <span className="font-mono-tabular text-[#8cc0ff]">
                        {getUpgradedMagicDamage(selectedDef, selectedInstance.upgradeLevel)}
                        {compareTarget &&
                          renderDelta(
                            getUpgradedMagicDamage(selectedDef, selectedInstance.upgradeLevel),
                            getUpgradedMagicDamage(compareTarget.def, compareTarget.inst.upgradeLevel)
                          )}
                      </span>
                    </div>
                  )}
                  {selectedDef.attackSpeed !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Velocidade</span>
                      <span className="font-mono-tabular text-[#dad2c5]">
                        {selectedDef.attackSpeed.toFixed(2)}x
                        {compareTarget?.def.attackSpeed !== undefined &&
                          renderDelta(selectedDef.attackSpeed, compareTarget.def.attackSpeed)}
                      </span>
                    </div>
                  )}
                  {selectedDef.range !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Alcance</span>
                      <span className="font-mono-tabular text-[#dad2c5]">
                        {selectedDef.range}
                        {compareTarget?.def.range !== undefined &&
                          renderDelta(selectedDef.range, compareTarget.def.range)}
                      </span>
                    </div>
                  )}
                  {selectedDef.staminaCost !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Custo Stamina</span>
                      <span className="font-mono-tabular text-[#dad2c5]">
                        {selectedDef.staminaCost}
                        {compareTarget?.def.staminaCost !== undefined &&
                          renderDelta(selectedDef.staminaCost, compareTarget.def.staminaCost, true)}
                      </span>
                    </div>
                  )}
                  {selectedDef.physicalDef !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Defesa Física</span>
                      <span className="font-mono-tabular text-[#c8d4e6]">
                        {getUpgradedDefense(selectedDef, selectedInstance.upgradeLevel)}
                        {compareTarget &&
                          renderDelta(
                            getUpgradedDefense(selectedDef, selectedInstance.upgradeLevel),
                            getUpgradedDefense(compareTarget.def, compareTarget.inst.upgradeLevel)
                          )}
                      </span>
                    </div>
                  )}
                  {selectedDef.blockEfficiency !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Bloqueio</span>
                      <span className="font-mono-tabular text-[#dad2c5]">
                        {Math.round(selectedDef.blockEfficiency * 100)}%
                      </span>
                    </div>
                  )}
                  {selectedDef.stability !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[#9e9689]">Estabilidade</span>
                      <span className="font-mono-tabular text-[#dad2c5]">
                        {getUpgradedStability(selectedDef, selectedInstance.upgradeLevel)}
                      </span>
                    </div>
                  )}
                  {(selectedDef.magicRes || selectedDef.fireRes || selectedDef.poisonRes) && (
                    <div className="flex justify-between text-[11px] pt-1 border-t border-[#222026] text-[#9e9689]">
                      <span>Resist. Mág / Fogo / Ven</span>
                      <span className="font-mono-tabular text-[#dad2c5]">
                        {selectedDef.magicRes ?? 0} / {selectedDef.fireRes ?? 0} /{' '}
                        {selectedDef.poisonRes ?? 0}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-[#222026]">
                    <span className="text-[#9e9689]">Peso Unitário</span>
                    <span className="font-mono-tabular text-[#dad2c5]">
                      {selectedDef.weight.toFixed(1)} kg
                      {compareTarget && renderDelta(selectedDef.weight, compareTarget.def.weight, true)}
                    </span>
                  </div>
                </div>

                {/* Requirements check */}
                {selectedDef.requirements && (
                  <div
                    className={`text-xs px-3 py-2 border ${
                      reqCheck.met
                        ? 'bg-[#121714] border-[#293b2c] text-[#9ac297]'
                        : 'bg-[#1f1214] border-[#6e242a] text-[#e68a90]'
                    }`}
                  >
                    Requisitos:{' '}
                    {Object.entries(selectedDef.requirements)
                      .map(([k, v]) => `${k.toUpperCase()} ${v}`)
                      .join(' · ')}
                    {!reqCheck.met && ` (Falta: ${reqCheck.missing.join(', ')})`}
                  </div>
                )}

                {/* Special Passive Effect */}
                {selectedDef.specialEffect && (
                  <div className="border border-[#4f3d28] bg-[#181410] p-3 text-xs space-y-1">
                    <div className="font-display text-[11px] tracking-[0.12em] text-[#e8c376]">
                      {selectedDef.specialEffect.label}
                    </div>
                    <p className="text-[#d6cbb8]">{selectedDef.specialEffect.description}</p>
                  </div>
                )}

                {/* Description & Original Lore */}
                <div className="space-y-2 text-xs leading-relaxed">
                  <p className="text-[#cfc6b7]">{selectedDef.description}</p>
                  <p className="italic text-[#8f877b] border-t border-[#222024] pt-2">
                    "{selectedDef.lore}"
                  </p>
                </div>
              </div>
            ) : (
              <div className="my-auto text-center text-xs text-[#7d756b] py-10">
                Selecione um item ou equipamento para inspecionar atributos, comparações e lore.
              </div>
            )}

            {/* Action Buttons for Selected Item */}
            {selectedInstance && selectedDef && selected && (
              <div className="pt-3 border-t border-[#262426] space-y-2">
                {selected.kind === 'equipped' && (
                  <button
                    type="button"
                    onClick={() => onUnequip(selected.slot)}
                    className="w-full py-2.5 px-3 bg-[#1d1c22] hover:bg-[#2a2832] text-[#ece3d4] font-display tracking-[0.12em] text-xs border border-[#423d3a] cursor-pointer"
                  >
                    Desequipar
                  </button>
                )}

                {selected.kind === 'inventory' && selectedDef.allowedSlots && (
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={!reqCheck.met}
                      onClick={() => {
                        onEquip(selected.index);
                        setConfirmDiscard(false);
                      }}
                      className={`w-full py-2.5 px-3 font-display tracking-[0.12em] text-xs border transition-colors ${
                        reqCheck.met
                          ? 'bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] border-[#b83b44]/50 cursor-pointer'
                          : 'bg-[#171518] text-[#615a54] border-[#282428] cursor-not-allowed'
                      }`}
                    >
                      Equipar
                    </button>
                    {selectedDef.allowedSlots.includes('offWeapon') && (
                      <button
                        type="button"
                        disabled={!reqCheck.met}
                        onClick={() => onEquip(selected.index, 'offWeapon')}
                        className="w-full py-2 px-3 bg-[#17171d] hover:bg-[#23222b] text-[#dad1c2] text-xs border border-[#332f2e] cursor-pointer"
                      >
                        Equipar como Arma Secundária
                      </button>
                    )}
                    {selectedDef.allowedSlots.includes('ring2') && (
                      <button
                        type="button"
                        disabled={!reqCheck.met}
                        onClick={() => onEquip(selected.index, 'ring2')}
                        className="w-full py-2 px-3 bg-[#17171d] hover:bg-[#23222b] text-[#dad1c2] text-xs border border-[#332f2e] cursor-pointer"
                      >
                        Equipar no Anel 2
                      </button>
                    )}
                  </div>
                )}

                {selected.kind === 'inventory' && selectedDef.category === 'consumable' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onUse(selected.index)}
                      className="w-full py-2.5 px-3 bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] font-display tracking-[0.12em] text-xs border border-[#b83b44]/50 cursor-pointer"
                    >
                      Usar Consumível
                    </button>
                    <div className="space-y-1">
                      <div className="text-[11px] text-[#9a9285]">Vincular à Barra de Atalhos:</div>
                      <div className="grid grid-cols-4 gap-1">
                        {([0, 1, 2, 3] as const).map((hbIdx) => {
                          const active = hud.hotbar.slots[hbIdx] === selectedDef.id;
                          return (
                            <button
                              key={hbIdx}
                              type="button"
                              onClick={() =>
                                onBindHotbar(hbIdx, active ? null : selectedDef.id)
                              }
                              className={`py-1.5 text-xs font-mono-tabular border cursor-pointer ${
                                active
                                  ? 'bg-[#2b2217] border-[#b89254] text-[#f2d699]'
                                  : 'bg-[#141419] border-[#2b292e] text-[#c2bab0] hover:border-[#5c4f3d]'
                              }`}
                            >
                              [{hbIdx + 1}]
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {selected.kind === 'inventory' && selectedDef.stackable && selectedInstance.quantity >= 2 && (
                  <button
                    type="button"
                    onClick={() => onSplit(selected.index)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#16161c] hover:bg-[#22222b] text-[#d6cec0] text-xs border border-[#302d30] cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Dividir Pilha ({Math.floor(selectedInstance.quantity / 2)})</span>
                  </button>
                )}

                {selected.kind === 'inventory' && !selectedDef.protected && selectedDef.category !== 'quest' && (
                  !confirmDiscard ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(true)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-transparent hover:bg-[#211316] text-[#ba8c8e] text-xs border border-[#3b2226] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Descartar</span>
                    </button>
                  ) : (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDiscard(selected.index, 1);
                          setConfirmDiscard(false);
                        }}
                        className="flex-1 py-2 px-2 bg-[#7a1b22] hover:bg-[#96222b] text-[#f5efe4] text-xs cursor-pointer"
                      >
                        Descartar 1
                      </button>
                      {selectedInstance.quantity > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onDiscard(selected.index, selectedInstance.quantity);
                            setConfirmDiscard(false);
                          }}
                          className="flex-1 py-2 px-2 bg-[#521419] hover:bg-[#6e1a21] text-[#f5efe4] text-xs cursor-pointer"
                        >
                          Descartar Tudo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDiscard(false)}
                        className="px-2.5 py-2 bg-[#1a1a20] text-[#c4bcb0] text-xs border border-[#333036] cursor-pointer"
                      >
                        Não
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
