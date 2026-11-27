import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { AshenfallScene } from './scenes/AshenfallScene';
import type { GameSettings, SaveData } from '../types/game';

export function createAshenRealmsGame(
  parent: HTMLElement,
  saveData: SaveData,
  settings: GameSettings
): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || window.innerWidth,
    height: parent.clientHeight || window.innerHeight,
    backgroundColor: '#09090c',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    callbacks: {
      preBoot: (game) => {
        game.registry.set('bootData', { saveData, settings });
      },
    },
    scene: [BootScene, AshenfallScene],
  };

  return new Phaser.Game(config);
}
