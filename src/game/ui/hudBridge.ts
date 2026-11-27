import { gameEventBus } from '../eventBus';
import type { DroppedSouls, PlayerStateSnapshot, RegionId } from '../../types/game';
import type { Player } from '../player/Player';

export function emitHudSnapshot(
  player: Player,
  regionId: RegionId,
  regionName: string,
  subAreaName: string,
  droppedSouls: DroppedSouls | null,
  enemiesDefeated: number,
  interactPrompt: string | null
): void {
  const snapshot: PlayerStateSnapshot = {
    hp: Math.round(player.hp),
    maxHp: Math.round(player.maxHp),
    stamina: Math.round(player.stamina),
    maxStamina: Math.round(player.maxStamina),
    mana: Math.round(player.mana),
    maxMana: Math.round(player.maxMana),
    souls: player.souls,
    gold: player.gold,
    level: player.level,
    potions: player.inventory.countItem('frasco_cura'),
    maxPotions: player.maxPotions,
    isBlocking: player.isBlocking,
    isDodging: player.isDodging,
    isDead: player.isDead,
    regionId,
    regionName,
    subAreaName,
    x: Math.round(player.x),
    y: Math.round(player.y),
    attributes: { ...player.attributes },
    inventorySlots: player.inventory.cloneSlots(),
    equipped: player.inventory.cloneEquipped(),
    hotbar: { slots: [...player.hotbar.slots] as [string | null, string | null, string | null, string | null] },
    activeBuffs: player.activeBuffs.map((b) => ({ ...b })),
    computedStats: { ...player.computedStats },
    droppedSouls,
    enemiesDefeated,
    interactPrompt,
  };
  gameEventBus.emit('hud:update', snapshot);
}
