import Phaser from 'phaser';

export interface DamagePayload {
  amount: number;
  knockbackX: number;
  knockbackY: number;
  heavy?: boolean;
  sourceX: number;
  sourceY: number;
}

export abstract class Entity extends Phaser.Physics.Arcade.Sprite {
  public maxHp: number;
  public hp: number;
  public defense: number;
  public isDead = false;
  protected hitFlashTimer = 0;
  protected knockbackTimer = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    frame: number | string,
    maxHp: number,
    defense: number
  ) {
    super(scene, x, y, texture, frame);
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.defense = defense;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
  }

  public abstract takeDamage(payload: DamagePayload): boolean;

  protected triggerHitFlash(durationMs = 130): void {
    this.hitFlashTimer = durationMs;
    this.setTint(0xffd6cc);
  }

  protected updateBaseTimers(delta: number): void {
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0) {
        this.clearTint();
      }
    }
    if (this.knockbackTimer > 0) {
      this.knockbackTimer -= delta;
    }
    // Top-down Y-sorting for convincing 2.5D depth behind pillars/trees
    this.setDepth(Math.floor(this.y));
  }
}
