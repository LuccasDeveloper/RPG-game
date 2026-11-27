import Phaser from 'phaser';
import { generateAllPixelArtAssets } from '../assets/pixelArtGenerator';
import type { GameSettings, SaveData } from '../../types/game';

export interface BootSceneData {
  saveData: SaveData;
  settings: GameSettings;
}

export class BootScene extends Phaser.Scene {
  private bootData!: BootSceneData;

  constructor() {
    super('BootScene');
  }

  public init(data?: BootSceneData): void {
    const fromRegistry = this.registry.get('bootData') as BootSceneData | undefined;
    this.bootData = data?.saveData ? data : (fromRegistry as BootSceneData);
  }

  public create(): void {
    generateAllPixelArtAssets(this);
    this.registerAnimations();
    this.scene.start('AshenfallScene', this.bootData);
  }

  private registerAnimations(): void {
    const createAnim = (
      key: string,
      texture: string,
      frames: number[],
      frameRate: number,
      repeat = -1
    ): void => {
      if (this.anims.exists(key)) return;
      this.anims.create({
        key,
        frames: frames.map((frame) => ({ key: texture, frame })),
        frameRate,
        repeat,
      });
    };

    // ---- NAMELESS KNIGHT (48x48, 8 cols x 12 rows = 96 frames) ----
    // Idle (4 frames each)
    createAnim('knight_idle_down', 'knight', [0, 1, 2, 3], 4.5);
    createAnim('knight_idle_up', 'knight', [4, 5, 6, 7], 4.5);
    createAnim('knight_idle_right', 'knight', [8, 9, 10, 11], 4.5);

    // Walk (4 frames each)
    createAnim('knight_walk_down', 'knight', [12, 13, 14, 15], 8.5);
    createAnim('knight_walk_up', 'knight', [16, 17, 18, 19], 8.5);
    createAnim('knight_walk_right', 'knight', [20, 21, 22, 23], 8.5);

    // Run / Sprint (4 frames each)
    createAnim('knight_run_down', 'knight', [24, 25, 26, 27], 12);
    createAnim('knight_run_up', 'knight', [28, 29, 30, 31], 12);
    createAnim('knight_run_right', 'knight', [32, 33, 34, 35], 12);

    // Dodge Roll (4 frames)
    createAnim('knight_dodge', 'knight', [36, 37, 38, 39], 14, 0);

    // Attack 1 & Attack 2 Combo (4 frames each)
    createAnim('knight_attack1_down', 'knight', [40, 41, 42, 43], 16, 0);
    createAnim('knight_attack2_down', 'knight', [44, 45, 46, 47], 16, 0);
    createAnim('knight_attack1_right', 'knight', [48, 49, 50, 51], 16, 0);
    createAnim('knight_attack2_right', 'knight', [52, 53, 54, 55], 16, 0);
    createAnim('knight_attack1_up', 'knight', [56, 57, 58, 59], 16, 0);
    createAnim('knight_attack2_up', 'knight', [60, 61, 62, 63], 16, 0);

    // Heavy Attack (4 frames each)
    createAnim('knight_heavy_down', 'knight', [64, 65, 66, 67], 11, 0);
    createAnim('knight_heavy_right', 'knight', [68, 69, 70, 71], 11, 0);
    createAnim('knight_heavy_up', 'knight', [72, 73, 74, 75], 11, 0);

    // Block, Parry, Interact, Hurt, Death
    createAnim('knight_block_down', 'knight', [76, 77], 3.5);
    createAnim('knight_block_right', 'knight', [78, 79], 3.5);
    createAnim('knight_block_up', 'knight', [80, 81], 3.5);
    createAnim('knight_parry', 'knight', [82, 83], 12, 0);
    createAnim('knight_interact', 'knight', [84, 85], 7, 0);
    createAnim('knight_hurt', 'knight', [86, 87], 10, 0);
    createAnim('knight_death', 'knight', [88, 89, 90, 91], 6, 0);

    // ---- SKELETON WARRIOR (48x48, 8x3 = 24 frames) ----
    createAnim('skeleton_idle', 'skeleton', [0, 1, 2, 3], 4.5);
    createAnim('skeleton_walk', 'skeleton', [4, 5, 6, 7], 8);
    createAnim('skeleton_windup', 'skeleton', [8, 9, 10, 11], 9, 0);
    createAnim('skeleton_attack', 'skeleton', [12, 13, 14, 15], 14, 0);
    createAnim('skeleton_hurt', 'skeleton', [16, 17, 18], 12, 0);
    createAnim('skeleton_death', 'skeleton', [19, 20, 21, 22, 23], 8, 0);

    // ---- CORRUPTED WOLF (48x48, 8x3 = 24 frames) ----
    createAnim('wolf_idle', 'wolf', [0, 1, 2, 3], 4.5);
    createAnim('wolf_run', 'wolf', [4, 5, 6, 7], 12);
    createAnim('wolf_windup', 'wolf', [8, 9, 10, 11], 10, 0);
    createAnim('wolf_lunge', 'wolf', [12, 13, 14, 15], 14, 0);
    createAnim('wolf_hurt', 'wolf', [16, 17, 18], 12, 0);
    createAnim('wolf_death', 'wolf', [19, 20, 21, 22, 23], 8, 0);

    // ---- COMBAT FX & ANIMATED WORLD PROPS ----
    createAnim('slash_fx_arc', 'slash_fx', [0, 1, 2, 3, 4], 26, 0);
    createAnim('slash_fx_heavy_arc', 'slash_fx_heavy', [0, 1, 2, 3, 4], 22, 0);
    createAnim('parry_ring_fx', 'parry_ring', [0, 1, 2, 3], 20, 0);
    createAnim('impact_ring_fx', 'impact_ring', [0, 1, 2, 3], 18, 0);
    createAnim('raven_fly', 'raven', [0, 1, 2, 3], 9);

    createAnim('sanctuary_flame', 'sanctuary', [0, 1, 2, 3], 7);
    createAnim('torch_flame', 'torch', [0, 1, 2, 3], 8);
    createAnim('souls_echo_pulse', 'souls_echo', [0, 1, 2, 3], 6);
    createAnim('npc_blacksmith_idle', 'npc_blacksmith', [0, 1, 2, 3], 3.2);
    createAnim('npc_merchant_idle', 'npc_merchant', [0, 1, 2, 3], 2.8);
    createAnim('prop_forge_glow', 'prop_forge', [0, 1], 4);
    createAnim('loot_drop_gleam', 'loot_drop', [0, 1, 2, 3], 6);
  }
}
