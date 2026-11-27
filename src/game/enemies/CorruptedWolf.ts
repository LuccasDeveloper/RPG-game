import Phaser from 'phaser';
import { Enemy } from './Enemy';
import type { CombatSystem } from '../combat/CombatSystem';

export class CorruptedWolf extends Enemy {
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
      'wolf',
      {
        id,
        name,
        maxHp: 52,
        damage: 15,
        defense: 2,
        speed: 96,
        detectRange: 165,
        attackRange: 40,
        windupMs: 360,
        recoverMs: 560,
        soulsReward: 55,
        patrolRadius,
      },
      combat,
      onKilled
    );

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(18, 12);
    body.setOffset(15, 30);
  }

  protected playIdleAnim(): void {
    this.play('wolf_idle', true);
  }

  protected playMoveAnim(): void {
    this.play('wolf_run', true);
  }

  protected playWindupAnim(): void {
    this.play('wolf_windup', true);
  }

  protected playAttackAnim(): void {
    this.play('wolf_lunge', true);
  }

  protected playHurtFrame(): void {
    this.play('wolf_hurt', true);
  }

  protected playDeathFrame(): void {
    this.play('wolf_death', true);
  }
}
