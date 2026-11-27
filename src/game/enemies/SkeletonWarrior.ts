import Phaser from 'phaser';
import { Enemy } from './Enemy';
import type { CombatSystem } from '../combat/CombatSystem';

export class SkeletonWarrior extends Enemy {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    id: string,
    name: string,
    patrolRadius: number,
    combat: CombatSystem,
    onKilled: (enemy: Enemy) => void
  ) {
    super(
      scene,
      x,
      y,
      'skeleton',
      {
        id,
        name,
        maxHp: 68,
        damage: 18,
        defense: 5,
        speed: 66,
        detectRange: 145,
        attackRange: 34,
        windupMs: 470,
        recoverMs: 680,
        soulsReward: 48,
        patrolRadius,
      },
      combat,
      onKilled
    );
  }

  protected playIdleAnim(): void {
    this.play('skeleton_idle', true);
  }

  protected playMoveAnim(): void {
    this.play('skeleton_walk', true);
  }

  protected playWindupAnim(): void {
    this.play('skeleton_windup', true);
  }

  protected playAttackAnim(): void {
    this.play('skeleton_attack', true);
  }

  protected playHurtFrame(): void {
    this.play('skeleton_hurt', true);
  }

  protected playDeathFrame(): void {
    this.play('skeleton_death', true);
  }
}
