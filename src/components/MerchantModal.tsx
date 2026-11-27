import { useMemo, useState } from 'react';
import { Coins, X } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { RARITY_META, getItemById } from '../game/inventory/items';
import { MERCHANT_STOCK, computeSellPrice } from '../game/inventory/merchantCatalog';
import {
  getUpgradedDamage,
  getUpgradedDefense,
} from '../game/inventory/InventoryManager';
import type { PlayerStateSnapshot } from '../types/game';

interface MerchantModalProps {
  merchantName: string;
  hud: PlayerStateSnapshot;
  onBuy: (itemId: string, quantity: number) => void;
  onSell: (slotIndex: number, quantity: number) => void;
  onClose: () => void;
}

export function MerchantModal({
  merchantName,
  hud,
  onBuy,
  onSell,
  onClose,
}: MerchantModalProps) {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [selectedBuyId, setSelectedBuyId] = useState<string>(MERCHANT_STOCK[0]?.itemId ?? '');
  const [selectedSellSlot, setSelectedSellSlot] = useState<number>(-1);
  const [qty, setQty] = useState<number>(1);
  const [confirmPending, setConfirmPending] = useState<boolean>(false);

  const sellableSlots = useMemo(
    () =>
      hud.inventorySlots
        .map((inst, index) => ({ inst, index }))
        .filter((e): e is { inst: NonNullable<typeof e.inst>; index: number } => e.inst !== null),
    [hud.inventorySlots]
  );

  const activeSellEntry =
    sellableSlots.find((s) => s.index === selectedSellSlot) ?? sellableSlots[0] ?? null;

  const activeBuyStock =
    MERCHANT_STOCK.find((s) => s.itemId === selectedBuyId) ?? MERCHANT_STOCK[0];
  const activeBuyDef = activeBuyStock ? getItemById(activeBuyStock.itemId) : undefined;

  const activeSellDef = activeSellEntry ? getItemById(activeSellEntry.inst.itemId) : undefined;
  const sellUnitPrice = activeSellEntry
    ? computeSellPrice(activeSellEntry.inst.itemId, activeSellEntry.inst.upgradeLevel)
    : 0;
  const isSellBlocked =
    !activeSellDef || activeSellDef.protected || activeSellDef.category === 'quest';

  // Compare buy equipment against currently equipped item
  const buyCompareEquipped = useMemo(() => {
    if (!activeBuyDef?.allowedSlots?.length) return null;
    const eq = hud.equipped[activeBuyDef.allowedSlots[0]];
    if (!eq) return null;
    const def = getItemById(eq.itemId);
    return def ? { inst: eq, def } : null;
  }, [activeBuyDef, hud.equipped]);

  const maxBuyQty =
    activeBuyDef?.stackable && activeBuyStock
      ? Math.max(1, Math.min(10, Math.floor(hud.gold / Math.max(1, activeBuyStock.buyPrice))))
      : 1;
  const clampedBuyQty = activeBuyDef?.stackable ? Math.max(1, Math.min(qty, maxBuyQty)) : 1;
  const totalBuyCost = activeBuyStock ? activeBuyStock.buyPrice * clampedBuyQty : 0;
  const canAffordBuy = hud.gold >= totalBuyCost;

  const clampedSellQty = activeSellEntry
    ? Math.max(1, Math.min(qty, activeSellEntry.inst.quantity))
    : 1;
  const totalSellGain = sellUnitPrice * clampedSellQty;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#070709]/86 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={merchantName}
    >
      <div className="w-full max-w-4xl h-[86vh] bg-[#101014] border border-[#463b2d] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#282422] bg-[#0b0b0e]">
          <div className="flex items-center gap-3">
            <Coins className="w-5 h-5 text-[#e3bc68] shrink-0" />
            <div>
              <h2 className="font-display text-lg tracking-[0.14em] text-[#f0e5d1]">
                {merchantName}
              </h2>
              <p className="text-xs text-[#9e9485]">
                "Tudo tem preço em Ashenfall — exceto aquilo que já foi perdido."
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right text-xs font-mono-tabular">
              <div className="text-[#e8c674]">
                Moedas: {hud.gold.toLocaleString('pt-BR')}
              </div>
              <div className="text-[#a89e8e]">
                Almas: {hud.souls.toLocaleString('pt-BR')}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar mercador"
              className="p-1.5 text-[#9e9689] hover:text-[#f0e8da] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Buy / Sell Mode Tabs */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-[#242224] bg-[#0d0d11]">
          <button
            type="button"
            onClick={() => {
              setMode('buy');
              setQty(1);
              setConfirmPending(false);
            }}
            className={`px-4 py-1.5 text-xs font-display tracking-[0.14em] border cursor-pointer ${
              mode === 'buy'
                ? 'bg-[#8c1d24] text-[#f5efe4] border-[#b83b44]/60'
                : 'bg-[#14141a] text-[#aca497] border-[#28262b]'
            }`}
          >
            Comprar Mercadorias
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('sell');
              setQty(1);
              setConfirmPending(false);
            }}
            className={`px-4 py-1.5 text-xs font-display tracking-[0.14em] border cursor-pointer ${
              mode === 'sell'
                ? 'bg-[#8c1d24] text-[#f5efe4] border-[#b83b44]/60'
                : 'bg-[#14141a] text-[#aca497] border-[#28262b]'
            }`}
          >
            Vender da Mochila ({sellableSlots.length})
          </button>
        </div>

        {/* Split Content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden">
          {/* Left: Stock or Backpack List */}
          <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#242224] p-4 overflow-y-auto space-y-1.5 bg-[#0c0c10]">
            {mode === 'buy'
              ? MERCHANT_STOCK.map((entry) => {
                  const def = getItemById(entry.itemId);
                  if (!def) return null;
                  const rMeta = RARITY_META[def.rarity];
                  const selected = activeBuyStock?.itemId === entry.itemId;
                  return (
                    <button
                      key={entry.itemId}
                      type="button"
                      onClick={() => {
                        setSelectedBuyId(entry.itemId);
                        setQty(1);
                        setConfirmPending(false);
                      }}
                      className={`w-full flex items-center justify-between gap-3 p-2.5 text-left border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#211b15] border-[#c4924b]'
                          : 'bg-[#121217] border-[#252328] hover:border-[#4b4238]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 flex items-center justify-center border shrink-0 ${rMeta.bgTint} ${rMeta.borderColor}`}
                        >
                          <ItemIcon icon={def.icon} rarity={def.rarity} size={24} />
                        </div>
                        <div className="min-w-0">
                          <div className={`text-xs font-medium truncate ${rMeta.textColor}`}>
                            {def.name}
                          </div>
                          <div className="text-[11px] text-[#8d8579]">
                            {rMeta.label} · {def.weight.toFixed(1)} kg
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono-tabular text-xs shrink-0 ${
                          hud.gold >= entry.buyPrice ? 'text-[#e8c674]' : 'text-[#8c595c]'
                        }`}
                      >
                        {entry.buyPrice} M
                      </span>
                    </button>
                  );
                })
              : sellableSlots.map(({ inst, index }) => {
                  const def = getItemById(inst.itemId);
                  if (!def) return null;
                  const rMeta = RARITY_META[def.rarity];
                  const unitPrice = computeSellPrice(inst.itemId, inst.upgradeLevel);
                  const blocked = def.protected || def.category === 'quest';
                  const selected = activeSellEntry?.index === index;

                  return (
                    <button
                      key={inst.instanceId}
                      type="button"
                      onClick={() => {
                        setSelectedSellSlot(index);
                        setQty(1);
                        setConfirmPending(false);
                      }}
                      className={`w-full flex items-center justify-between gap-3 p-2.5 text-left border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#211b15] border-[#c4924b]'
                          : 'bg-[#121217] border-[#252328] hover:border-[#4b4238]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 flex items-center justify-center border shrink-0 ${rMeta.bgTint} ${rMeta.borderColor}`}
                        >
                          <ItemIcon icon={def.icon} rarity={def.rarity} size={24} />
                        </div>
                        <div className="min-w-0">
                          <div className={`text-xs font-medium truncate ${rMeta.textColor}`}>
                            {def.name}
                            {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                            {inst.quantity > 1 ? ` x${inst.quantity}` : ''}
                          </div>
                          <div className="text-[11px] text-[#8d8579]">
                            {blocked ? 'Protegido (Não vendável)' : rMeta.label}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#d6b874] shrink-0">
                        {blocked ? '—' : `+${unitPrice} M`}
                      </span>
                    </button>
                  );
                })}
          </div>

          {/* Right: Transaction Inspector & Confirm */}
          <div className="md:col-span-6 p-6 overflow-y-auto flex flex-col justify-between gap-5">
            {mode === 'buy' && activeBuyDef && activeBuyStock ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 pb-3 border-b border-[#252326]">
                  <div
                    className={`w-12 h-12 flex items-center justify-center border shrink-0 ${RARITY_META[activeBuyDef.rarity].bgTint} ${RARITY_META[activeBuyDef.rarity].borderColor}`}
                  >
                    <ItemIcon icon={activeBuyDef.icon} rarity={activeBuyDef.rarity} size={36} />
                  </div>
                  <div>
                    <h3 className="font-display text-base text-[#f0e6d5]">{activeBuyDef.name}</h3>
                    <div className="text-xs text-[#9c9487] mt-0.5">
                      <span className={RARITY_META[activeBuyDef.rarity].textColor}>
                        {RARITY_META[activeBuyDef.rarity].label}
                      </span>{' '}
                      · {activeBuyDef.weight.toFixed(1)} kg · Preço:{' '}
                      <span className="font-mono-tabular text-[#e8c674]">
                        {activeBuyStock.buyPrice} Moedas
                      </span>
                    </div>
                  </div>
                </div>

                {/* Comparison with Equipped */}
                {buyCompareEquipped && (
                  <div className="border border-[#2b272c] bg-[#131318] p-3 text-xs space-y-1">
                    <div className="text-[11px] text-[#9a9285]">
                      Comparação com equipado ({buyCompareEquipped.def.name}):
                    </div>
                    {activeBuyDef.damage !== undefined && (
                      <div className="flex justify-between font-mono-tabular">
                        <span className="text-[#a89f92]">Dano Base</span>
                        <span>
                          {activeBuyDef.damage} vs{' '}
                          {getUpgradedDamage(
                            buyCompareEquipped.def,
                            buyCompareEquipped.inst.upgradeLevel
                          )}
                        </span>
                      </div>
                    )}
                    {activeBuyDef.physicalDef !== undefined && (
                      <div className="flex justify-between font-mono-tabular">
                        <span className="text-[#a89f92]">Defesa Física</span>
                        <span>
                          {activeBuyDef.physicalDef} vs{' '}
                          {getUpgradedDefense(
                            buyCompareEquipped.def,
                            buyCompareEquipped.inst.upgradeLevel
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-xs text-[#cfc6b7] leading-relaxed">{activeBuyDef.description}</p>
                <p className="text-xs italic text-[#8a8277]">"{activeBuyDef.lore}"</p>

                {activeBuyDef.stackable && (
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#242226] text-xs">
                    <span className="text-[#b5ada0]">Quantidade</span>
                    <div className="flex items-center gap-2 font-mono-tabular">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 bg-[#17171d] border border-[#302d30] text-[#ebe3d4] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center">{clampedBuyQty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(maxBuyQty, q + 1))}
                        className="w-7 h-7 bg-[#17171d] border border-[#302d30] text-[#ebe3d4] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : mode === 'sell' && activeSellEntry && activeSellDef ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 pb-3 border-b border-[#252326]">
                  <div
                    className={`w-12 h-12 flex items-center justify-center border shrink-0 ${RARITY_META[activeSellDef.rarity].bgTint} ${RARITY_META[activeSellDef.rarity].borderColor}`}
                  >
                    <ItemIcon icon={activeSellDef.icon} rarity={activeSellDef.rarity} size={36} />
                  </div>
                  <div>
                    <h3 className="font-display text-base text-[#f0e6d5]">
                      {activeSellDef.name}
                      {activeSellEntry.inst.upgradeLevel > 0
                        ? ` +${activeSellEntry.inst.upgradeLevel}`
                        : ''}
                    </h3>
                    <div className="text-xs text-[#9c9487] mt-0.5">
                      Na pilha: {activeSellEntry.inst.quantity} · Valor unitário:{' '}
                      <span className="font-mono-tabular text-[#e8c674]">
                        {isSellBlocked ? 'Protegido' : `${sellUnitPrice} Moedas`}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#cfc6b7] leading-relaxed">
                  {activeSellDef.description}
                </p>

                {isSellBlocked ? (
                  <div className="border border-[#5c2529] bg-[#1b1113] p-3 text-xs text-[#e09499]">
                    Itens de missão ou essenciais não podem ser vendidos para evitar perda
                    irreversível.
                  </div>
                ) : (
                  activeSellEntry.inst.quantity > 1 && (
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#242226] text-xs">
                      <span className="text-[#b5ada0]">Quantidade a vender</span>
                      <div className="flex items-center gap-2 font-mono-tabular">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          className="w-7 h-7 bg-[#17171d] border border-[#302d30] text-[#ebe3d4] cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-8 text-center">{clampedSellQty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setQty((q) => Math.min(activeSellEntry.inst.quantity, q + 1))
                          }
                          className="w-7 h-7 bg-[#17171d] border border-[#302d30] text-[#ebe3d4] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="my-auto text-center text-xs text-[#888076]">
                Selecione um item para negociar.
              </div>
            )}

            {/* Confirm Transaction Bar */}
            <div className="pt-4 border-t border-[#262324] flex items-center justify-between gap-3">
              {mode === 'buy' && activeBuyStock ? (
                <>
                  <div className="text-xs">
                    <span className="text-[#9e9689]">Total: </span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        canAffordBuy ? 'text-[#e8c674]' : 'text-[#d95960]'
                      }`}
                    >
                      {totalBuyCost} Moedas
                    </span>
                  </div>
                  {!confirmPending ? (
                    <button
                      type="button"
                      disabled={!canAffordBuy}
                      onClick={() => setConfirmPending(true)}
                      className={`px-5 py-2.5 font-display tracking-[0.12em] text-xs border ${
                        canAffordBuy
                          ? 'bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] border-[#b83b44]/50 cursor-pointer'
                          : 'bg-[#171518] text-[#615a54] border-[#282428] cursor-not-allowed'
                      }`}
                    >
                      Comprar
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onBuy(activeBuyStock.itemId, clampedBuyQty);
                          setConfirmPending(false);
                        }}
                        className="px-4 py-2.5 bg-[#2d5932] hover:bg-[#3a7040] text-[#f2faef] font-display tracking-[0.12em] text-xs cursor-pointer"
                      >
                        Confirmar Compra
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPending(false)}
                        className="px-3 py-2.5 bg-[#191920] text-[#c4bcb0] text-xs border border-[#323036] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </>
              ) : mode === 'sell' && activeSellEntry && !isSellBlocked ? (
                <>
                  <div className="text-xs">
                    <span className="text-[#9e9689]">Receberá: </span>
                    <span className="font-mono-tabular font-semibold text-[#e8c674]">
                      +{totalSellGain} Moedas
                    </span>
                  </div>
                  {!confirmPending ? (
                    <button
                      type="button"
                      onClick={() => setConfirmPending(true)}
                      className="px-5 py-2.5 bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] font-display tracking-[0.12em] text-xs border border-[#b83b44]/50 cursor-pointer"
                    >
                      Vender
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSell(activeSellEntry.index, clampedSellQty);
                          setConfirmPending(false);
                          setQty(1);
                        }}
                        className="px-4 py-2.5 bg-[#7a5a26] hover:bg-[#967031] text-[#fff8e8] font-display tracking-[0.12em] text-xs cursor-pointer"
                      >
                        Confirmar Venda
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPending(false)}
                        className="px-3 py-2.5 bg-[#191920] text-[#c4bcb0] text-xs border border-[#323036] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-[#7d756b]">Selecione um item negociável.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
