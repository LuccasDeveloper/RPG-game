import { useCallback, useEffect, useRef, useState } from 'react';
import { GameCanvas } from '../components/GameCanvas';
import { MainMenu } from '../components/MainMenu';
import { HUD } from '../components/HUD';
import { PauseMenu } from '../components/PauseMenu';
import { SettingsModal } from '../components/SettingsModal';
import { CreditsModal } from '../components/CreditsModal';
import { LoreModal } from '../components/LoreModal';
import { SanctuaryModal } from '../components/SanctuaryModal';
import { InventoryModal } from '../components/InventoryModal';
import { BlacksmithModal } from '../components/BlacksmithModal';
import { MerchantModal } from '../components/MerchantModal';
import { MapModal } from '../components/MapModal';
import { DeathOverlay } from '../components/DeathOverlay';
import { gameEventBus } from '../game/eventBus';
import { audioSystem } from '../game/systems/AudioSystem';
import { saveService } from '../services/saveService';
import { createNewSave } from '../saves/defaultSave';
import type {
  AppScreen,
  CharacterAttributes,
  CombatMessage,
  EquipmentSlot,
  GameSettings,
  LoreEntry,
  OverlayModal,
  PlayerStateSnapshot,
  SaveData,
  SortMode,
} from '../types/game';

export function GamePage() {
  const [screen, setScreen] = useState<AppScreen>('MENU');
  const [modal, setModal] = useState<OverlayModal>('NONE');
  const [existingSave, setExistingSave] = useState<SaveData | null>(() => saveService.loadSave());
  const [activeSave, setActiveSave] = useState<SaveData>(() => createNewSave());
  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = saveService.loadSettings();
    audioSystem.updateSettings(loaded);
    return loaded;
  });

  const [hud, setHud] = useState<PlayerStateSnapshot | null>(null);
  const [regionBanner, setRegionBanner] = useState<{ title: string; subtitle: string } | null>(
    null
  );
  const [toasts, setToasts] = useState<CombatMessage[]>([]);
  const [activeLore, setActiveLore] = useState<LoreEntry | null>(null);
  const [sanctuaryName, setSanctuaryName] = useState<string>('Santuário das Cinzas');
  const [blacksmithName, setBlacksmithName] = useState<string>('Bram, o Ferreiro das Cinzas');
  const [merchantName, setMerchantName] = useState<string>('Orin, o Mercador Errante');
  const [lostSoulsOnDeath, setLostSoulsOnDeath] = useState(0);
  const [gameSessionKey, setGameSessionKey] = useState(0);

  const toastIdRef = useRef(1);
  const bannerTimeoutRef = useRef<number | null>(null);

  const pushToast = useCallback((msg: Omit<CombatMessage, 'id'>) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { ...msg, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    if (screen !== 'PLAYING') return;
    gameEventBus.emit('game:pause', modal !== 'NONE');
  }, [modal, screen]);

  useEffect(() => {
    const offs = [
      gameEventBus.on('hud:update', (snapshot) => {
        setHud(snapshot);
      }),
      gameEventBus.on('region:banner', (banner) => {
        setRegionBanner(banner);
        if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
        bannerTimeoutRef.current = window.setTimeout(() => {
          setRegionBanner(null);
        }, 3200);
      }),
      gameEventBus.on('message:toast', (msg) => {
        pushToast(msg);
      }),
      gameEventBus.on('lore:open', (entry) => {
        setActiveLore(entry);
        setModal('LORE');
      }),
      gameEventBus.on('sanctuary:open', ({ name }) => {
        setSanctuaryName(name);
        setModal('SANCTUARY');
      }),
      gameEventBus.on('blacksmith:open', ({ name }) => {
        setBlacksmithName(name);
        setModal('BLACKSMITH');
      }),
      gameEventBus.on('merchant:open', ({ name }) => {
        setMerchantName(name);
        setModal('MERCHANT');
      }),
      gameEventBus.on('player:died', ({ lostSouls }) => {
        setLostSoulsOnDeath(lostSouls);
        setModal('DEATH');
      }),
      gameEventBus.on('save:updated', (saved) => {
        setExistingSave(saved);
      }),
    ];

    return () => {
      offs.forEach((off) => off());
      if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
    };
  }, [pushToast]);

  // Global keyboard shortcuts while in-game (Esc, I, M)
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (modal === 'DEATH') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setModal((curr) => (curr === 'NONE' ? 'PAUSE' : 'NONE'));
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setModal((curr) => (curr === 'INVENTORY' ? 'NONE' : curr === 'NONE' ? 'INVENTORY' : curr));
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setModal((curr) => (curr === 'MAP' ? 'NONE' : curr === 'NONE' ? 'MAP' : curr));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, modal]);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    saveService.saveSettings(next);
    audioSystem.updateSettings(next);
    gameEventBus.emit('game:settings:changed', next);
  }, []);

  const handleToggleMute = useCallback(() => {
    handleSettingsChange({ ...settings, muted: !settings.muted });
  }, [handleSettingsChange, settings]);

  const handleNewGame = useCallback(() => {
    audioSystem.startAmbient();
    const fresh = createNewSave();
    saveService.writeSave(fresh);
    setActiveSave(fresh);
    setExistingSave(fresh);
    setHud(null);
    setModal('NONE');
    setGameSessionKey((k) => k + 1);
    setScreen('PLAYING');
  }, []);

  const handleContinue = useCallback(() => {
    const loaded = saveService.loadSave();
    if (!loaded) return;
    audioSystem.startAmbient();
    setActiveSave(loaded);
    setExistingSave(loaded);
    setHud(null);
    setModal('NONE');
    setGameSessionKey((k) => k + 1);
    setScreen('PLAYING');
  }, []);

  const handleReturnToMenu = useCallback(() => {
    gameEventBus.emit('game:save:request', undefined);
    setExistingSave(saveService.loadSave());
    setModal('NONE');
    setScreen('MENU');
    audioSystem.stopAmbient();
  }, []);

  // Inventory, Forge & Shop dispatchers
  const handleEquip = useCallback((slotIndex: number, targetSlot?: EquipmentSlot) => {
    gameEventBus.emit('inv:equip', { slotIndex, targetSlot });
  }, []);
  const handleUnequip = useCallback((equipSlot: EquipmentSlot, targetSlotIndex?: number) => {
    gameEventBus.emit('inv:unequip', { equipSlot, targetSlotIndex });
  }, []);
  const handleMoveSlot = useCallback((fromIndex: number, toIndex: number) => {
    gameEventBus.emit('inv:move', { fromIndex, toIndex });
  }, []);
  const handleSplitStack = useCallback((slotIndex: number, amount?: number) => {
    gameEventBus.emit('inv:split', { slotIndex, amount });
  }, []);
  const handleDiscard = useCallback((slotIndex: number, amount?: number) => {
    gameEventBus.emit('inv:discard', { slotIndex, amount });
  }, []);
  const handleSort = useCallback((mode: SortMode) => {
    gameEventBus.emit('inv:sort', { mode });
  }, []);
  const handleUseSlot = useCallback((slotIndex: number) => {
    gameEventBus.emit('inv:use', { slotIndex });
  }, []);
  const handleUseHotbarItem = useCallback((itemId: string) => {
    gameEventBus.emit('inv:use', { itemId });
  }, []);
  const handleSwapWeapons = useCallback(() => {
    gameEventBus.emit('inv:swapWeapons', undefined);
  }, []);
  const handleBindHotbar = useCallback((hotbarIndex: 0 | 1 | 2 | 3, itemId: string | null) => {
    gameEventBus.emit('inv:bindHotbar', { hotbarIndex, itemId });
  }, []);
  const handleForgeUpgrade = useCallback((instanceId: string) => {
    gameEventBus.emit('forge:upgrade', { instanceId });
  }, []);
  const handleShopBuy = useCallback((itemId: string, quantity: number) => {
    gameEventBus.emit('shop:buy', { itemId, quantity });
  }, []);
  const handleShopSell = useCallback((slotIndex: number, quantity: number) => {
    gameEventBus.emit('shop:sell', { slotIndex, quantity });
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#09090b]">
      {screen === 'MENU' && (
        <MainMenu
          existingSave={existingSave}
          settings={settings}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenSettings={() => setModal('SETTINGS')}
          onOpenCredits={() => setModal('CREDITS')}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'PLAYING' && (
        <>
          <GameCanvas key={gameSessionKey} saveData={activeSave} settings={settings} />

          <HUD
            hud={hud}
            regionBanner={regionBanner}
            toasts={toasts}
            showControlsHint={settings.showControlsHint}
            healHotkey={settings.healHotkey}
            onOpenInventory={() => setModal('INVENTORY')}
            onOpenMap={() => setModal('MAP')}
            onOpenPause={() => setModal('PAUSE')}
            onUseHotbarItem={handleUseHotbarItem}
            onSwapWeapons={handleSwapWeapons}
          />

          {modal === 'PAUSE' && (
            <PauseMenu
              onResume={() => setModal('NONE')}
              onOpenCharacter={() => setModal('INVENTORY')}
              onOpenMap={() => setModal('MAP')}
              onOpenSettings={() => setModal('SETTINGS')}
              onSave={() => {
                gameEventBus.emit('game:save:request', undefined);
                setModal('NONE');
              }}
              onReturnToMenu={handleReturnToMenu}
            />
          )}

          {modal === 'LORE' && activeLore && (
            <LoreModal lore={activeLore} onClose={() => setModal('NONE')} />
          )}

          {modal === 'SANCTUARY' && hud && (
            <SanctuaryModal
              sanctuaryName={sanctuaryName}
              hud={hud}
              onRest={() => gameEventBus.emit('game:sanctuary:rest', undefined)}
              onLevelUp={(attribute: keyof CharacterAttributes) =>
                gameEventBus.emit('game:sanctuary:levelup', { attribute })
              }
              onClose={() => setModal('NONE')}
            />
          )}

          {modal === 'INVENTORY' && hud && (
            <InventoryModal
              hud={hud}
              onEquip={handleEquip}
              onUnequip={handleUnequip}
              onMove={handleMoveSlot}
              onSplit={handleSplitStack}
              onDiscard={handleDiscard}
              onSort={handleSort}
              onUse={handleUseSlot}
              onSwapWeapons={handleSwapWeapons}
              onBindHotbar={handleBindHotbar}
              onClose={() => setModal('NONE')}
            />
          )}

          {modal === 'BLACKSMITH' && hud && (
            <BlacksmithModal
              blacksmithName={blacksmithName}
              hud={hud}
              onUpgrade={handleForgeUpgrade}
              onClose={() => setModal('NONE')}
            />
          )}

          {modal === 'MERCHANT' && hud && (
            <MerchantModal
              merchantName={merchantName}
              hud={hud}
              onBuy={handleShopBuy}
              onSell={handleShopSell}
              onClose={() => setModal('NONE')}
            />
          )}

          {modal === 'MAP' && hud && <MapModal hud={hud} onClose={() => setModal('NONE')} />}

          {modal === 'DEATH' && (
            <DeathOverlay
              lostSouls={lostSoulsOnDeath}
              onRespawn={() => {
                setModal('NONE');
                gameEventBus.emit('game:respawn', undefined);
              }}
            />
          )}
        </>
      )}

      {modal === 'SETTINGS' && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setModal(screen === 'PLAYING' ? 'PAUSE' : 'NONE')}
        />
      )}

      {modal === 'CREDITS' && <CreditsModal onClose={() => setModal('NONE')} />}
    </div>
  );
}
