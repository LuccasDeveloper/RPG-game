import { Map as MapIcon, Pause, RefreshCw, User } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { RARITY_META, getItemById } from '../game/inventory/items';
import type { CombatMessage, PlayerStateSnapshot } from '../types/game';

interface HUDProps {
  hud: PlayerStateSnapshot | null;
  regionBanner: { title: string; subtitle: string } | null;
  toasts: CombatMessage[];
  showControlsHint: boolean;
  healHotkey: string;
  onOpenInventory: () => void;
  onOpenMap: () => void;
  onOpenPause: () => void;
  onUseHotbarItem: (itemId: string) => void;
  onSwapWeapons: () => void;
}

export function HUD({
  hud,
  regionBanner,
  toasts,
  showControlsHint,
  healHotkey,
  onOpenInventory,
  onOpenMap,
  onOpenPause,
  onUseHotbarItem,
  onSwapWeapons,
}: HUDProps) {
  if (!hud) return null;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const staPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const manaPct = Math.max(0, Math.min(100, (hud.mana / Math.max(1, hud.maxMana)) * 100));

  const mainWeaponInst = hud.equipped.mainWeapon;
  const offWeaponInst = hud.equipped.offWeapon;
  const shieldInst = hud.equipped.shield;
  const mainWeaponDef = mainWeaponInst ? getItemById(mainWeaponInst.itemId) : undefined;
  const offWeaponDef = offWeaponInst ? getItemById(offWeaponInst.itemId) : undefined;
  const shieldDef = shieldInst ? getItemById(shieldInst.itemId) : undefined;

  const countInInv = (itemId: string) =>
    hud.inventorySlots.reduce((sum, s) => (s && s.itemId === itemId ? sum + s.quantity : sum), 0);

  const weightTier = hud.computedStats.weightTier;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Row: Vital Bars + Active Buffs | Region & Quick Buttons */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          {/* Vital Meters */}
          <div className="gothic-panel w-64 sm:w-76 bg-[#0b0b0e]/88 border border-[#3a322b] p-3">
            <div className="flex items-baseline justify-between mb-2">
              <span className="font-display text-xs tracking-[0.14em] text-[#dfd8cb]">
                Cavaleiro Sem Nome
              </span>
              <span className="font-mono-tabular text-[11px] text-[#c0a473]">
                Nível {hud.level}
              </span>
            </div>

            {/* HP with trailing ghost bar */}
            <div className="mb-2">
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="text-[#c9b9b2]">Vida</span>
                <span className="font-mono-tabular text-[#e6ddd0]">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="relative h-2.5 w-full bg-[#161113] border border-[#442c2e] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[#d48b57]/80 transition-[width] duration-700 ease-out"
                  style={{ width: `${hpPct}%` }}
                />
                <div
                  className="relative h-full bg-gradient-to-r from-[#7d1922] via-[#a3252f] to-[#b8303b] transition-[width] duration-100"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {/* Stamina with trailing ghost bar */}
            <div className="mb-2">
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="text-[#b5bfae]">Stamina</span>
                <span className="font-mono-tabular text-[#d5dbcf]">
                  {hud.stamina}/{hud.maxStamina}
                </span>
              </div>
              <div className="relative h-2 w-full bg-[#121612] border border-[#2c3b2c] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[#a9b87c]/65 transition-[width] duration-500 ease-out"
                  style={{ width: `${staPct}%` }}
                />
                <div
                  className="relative h-full bg-gradient-to-r from-[#3e643a] to-[#5d8e55] transition-[width] duration-75"
                  style={{ width: `${staPct}%` }}
                />
              </div>
            </div>

            {/* Mana */}
            <div>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="text-[#aeb9c9]">Mana</span>
                <span className="font-mono-tabular text-[#cfd8e6]">
                  {hud.mana}/{hud.maxMana}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#11151f] border border-[#283750] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2c4e7a] to-[#4673ad] transition-[width] duration-150"
                  style={{ width: `${manaPct}%` }}
                />
              </div>
            </div>

            {/* Weight status readout when heavy or overloaded */}
            {(weightTier === 'pesada' || weightTier === 'sobrecarga') && (
              <div
                className={`mt-2 pt-1.5 border-t border-[#262326] text-[11px] font-mono-tabular flex justify-between ${
                  weightTier === 'sobrecarga' ? 'text-[#e05d64]' : 'text-[#d98e48]'
                }`}
              >
                <span>{weightTier === 'sobrecarga' ? 'SOBRECARGA' : 'CARGA PESADA'}</span>
                <span>
                  {hud.computedStats.totalWeight.toFixed(1)}/{hud.computedStats.maxWeight.toFixed(1)} kg
                </span>
              </div>
            )}
          </div>

          {/* Active Timed Buffs */}
          {hud.activeBuffs.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-w-xs">
              {hud.activeBuffs.map((buff) => (
                <div
                  key={buff.id}
                  className="bg-[#0d0d12]/92 border border-[#6b5334] px-2.5 py-1 text-[11px] text-[#ecd4a0] font-mono-tabular"
                >
                  {buff.name} · {Math.ceil(buff.remainingMs / 1000)}s
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top-Right: Sub-area + Quick Actions */}
        <div className="flex flex-col items-end gap-2">
          <div className="gothic-panel bg-[#0b0b0e]/88 border border-[#3a322b] px-3.5 py-2 text-right">
            <div className="font-display text-xs tracking-[0.16em] text-[#e2d8c7]">
              {hud.regionName}
            </div>
            <div className="text-[11px] text-[#9b9387]">{hud.subAreaName}</div>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={onOpenInventory}
              title="Inventário e Equipamentos (I)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[#0d0d11]/90 hover:bg-[#1a1a21] text-[#d4cbbd] border border-[#2e2a28] hover:border-[#6e5a42] transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-3.5 h-3.5" />
              <span>Inventário [I]</span>
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              title="Mapa de Ashenfall (M)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[#0d0d11]/90 hover:bg-[#1a1a21] text-[#d4cbbd] border border-[#2e2a28] hover:border-[#6e5a42] transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Mapa [M]</span>
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              title="Pausar (Esc)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[#0d0d11]/90 hover:bg-[#1a1a21] text-[#d4cbbd] border border-[#2e2a28] hover:border-[#6e5a42] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Region Banner */}
      {regionBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 text-center pointer-events-none">
          <div className="px-10 py-3 bg-gradient-to-r from-transparent via-[#0a0a0d]/85 to-transparent border-y border-[#5c4c3a]/55">
            <h2 className="font-display text-xl sm:text-2xl tracking-[0.24em] text-[#ede4d4]">
              {regionBanner.title}
            </h2>
            <p className="text-xs tracking-[0.16em] text-[#b4a998] mt-0.5">
              {regionBanner.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* Toasts feed */}
      {toasts.length > 0 && (
        <div className="fixed right-5 top-36 flex flex-col items-end gap-1.5 max-w-sm">
          {toasts.map((msg) => (
            <div
              key={msg.id}
              className={`px-3 py-1.5 text-xs border bg-[#0b0b0f]/92 ${
                msg.tone === 'souls'
                  ? 'border-[#7a6034] text-[#ebd096]'
                  : msg.tone === 'sanctuary'
                    ? 'border-[#8f4c24] text-[#f2be85]'
                    : msg.tone === 'danger'
                      ? 'border-[#8c1d24] text-[#eb9b9f]'
                      : 'border-[#33302d] text-[#d8d0c3]'
              }`}
            >
              {msg.text}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Row: Active Weapons & 4-Slot Hotbar | Interact Prompt | Souls & Gold */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-left: Weapon Swap + 4-Slot Consumable Hotbar */}
        <div className="flex items-end gap-2 pointer-events-auto">
          {/* Active Weapon + Shield + Swap [R] */}
          <button
            type="button"
            onClick={onSwapWeapons}
            title="Trocar entre Arma Principal e Secundária (R)"
            className="hidden sm:flex items-center gap-2.5 bg-[#0b0b0e]/88 hover:bg-[#17161c] border border-[#322d29] hover:border-[#6e5a42] px-2.5 py-2 text-left cursor-pointer"
          >
            <div className="w-9 h-9 bg-[#121216] border border-[#3a342e] flex items-center justify-center shrink-0">
              {mainWeaponDef ? (
                <ItemIcon icon={mainWeaponDef.icon} rarity={mainWeaponDef.rarity} size={28} />
              ) : (
                <span className="text-[10px] text-[#665f57]">—</span>
              )}
            </div>
            <div className="min-w-0 max-w-[140px]">
              <div className="text-[10px] text-[#9e9485] flex items-center gap-1 font-mono-tabular">
                <RefreshCw className="w-2.5 h-2.5" />
                <span>[R] {offWeaponDef ? 'Trocar' : 'Arma'}</span>
              </div>
              <div className="text-xs text-[#ece3d4] truncate font-medium">
                {mainWeaponDef
                  ? `${mainWeaponDef.name}${mainWeaponInst && mainWeaponInst.upgradeLevel > 0 ? ` +${mainWeaponInst.upgradeLevel}` : ''}`
                  : 'Punhos'}
              </div>
              <div className="text-[10px] text-[#8d8579] truncate">
                {shieldDef ? shieldDef.name : 'Sem escudo'}
                {hud.isBlocking ? ' · Guarda' : ''}
              </div>
            </div>
          </button>

          {/* 4-Slot Configurable Hotbar (Keys 1-4) */}
          <div className="flex items-end gap-1.5">
            {hud.hotbar.slots.map((itemId, idx) => {
              const def = itemId ? getItemById(itemId) : undefined;
              const qty = itemId ? countInInv(itemId) : 0;
              const rMeta = def ? RARITY_META[def.rarity] : null;
              const keyLabel =
                idx === 0 && itemId === 'frasco_cura' ? `${healHotkey}/1` : String(idx + 1);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => itemId && onUseHotbarItem(itemId)}
                  disabled={!itemId || qty <= 0}
                  title={def ? `${def.name} [${keyLabel}]` : `Atalho ${idx + 1} vazio (configure no Inventário)`}
                  className={`relative w-12 h-12 flex items-center justify-center border transition-colors ${
                    def && qty > 0 && rMeta
                      ? `${rMeta.bgTint} ${rMeta.borderColor} hover:border-[#c4924b] cursor-pointer`
                      : 'bg-[#0b0b0e]/80 border-[#262428] opacity-55 cursor-default'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[9px] font-mono-tabular text-[#b8a586]">
                    {keyLabel}
                  </span>
                  {def && <ItemIcon icon={def.icon} rarity={def.rarity} size={26} />}
                  {def && (
                    <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-tabular font-semibold text-[#f0e8da]">
                      {qty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-center: Contextual Interaction Prompt & Optional Controls */}
        <div className="flex flex-col items-center gap-2">
          {hud.interactPrompt && (
            <div className="bg-[#0d0d11]/95 border border-[#8a6d43] px-4 py-2 text-xs sm:text-sm text-[#f2e8d6] flex items-center gap-2.5">
              <span className="font-mono-tabular font-semibold px-1.5 py-0.5 bg-[#241e17] border border-[#6e5635] text-[#f0cf8b]">
                E
              </span>
              <span>{hud.interactPrompt}</span>
            </div>
          )}

          {showControlsHint && (
            <div className="hidden xl:flex items-center gap-2.5 text-[11px] text-[#9c9487] bg-[#0a0a0d]/78 border border-[#242224] px-3 py-1.5 font-mono-tabular">
              <span>WASD Mover</span>
              <span aria-hidden="true">·</span>
              <span>Esq/J Leve</span>
              <span aria-hidden="true">·</span>
              <span>Espaço Pesado</span>
              <span aria-hidden="true">·</span>
              <span>Dir/L Bloqueio</span>
              <span aria-hidden="true">·</span>
              <span>Shift Esquiva</span>
              <span aria-hidden="true">·</span>
              <span>1-4 / {healHotkey} Itens</span>
              <span aria-hidden="true">·</span>
              <span>R Trocar Arma</span>
            </div>
          )}
        </div>

        {/* Bottom-right: Souls & Moedas Counter */}
        <div className="gothic-panel bg-[#0b0b0e]/88 border border-[#3f372d] px-3.5 py-2 text-right min-w-[144px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[10px] tracking-[0.16em] text-[#a99471] font-display">ALMAS</span>
            <span className="font-mono-tabular text-base font-semibold text-[#f0e5d1]">
              {hud.souls.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-3 mt-0.5 pt-0.5 border-t border-[#221f1c]">
            <span className="text-[10px] tracking-[0.14em] text-[#9a8e78] font-display">MOEDAS</span>
            <span className="font-mono-tabular text-xs font-semibold text-[#e3bc68]">
              {hud.gold.toLocaleString('pt-BR')}
            </span>
          </div>
          {hud.droppedSouls && (
            <div className="text-[10px] text-[#c78642] font-mono-tabular mt-0.5">
              Almas Perdidas: {hud.droppedSouls.amount}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
