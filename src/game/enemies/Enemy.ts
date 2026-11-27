import Phaser from 'phaser';
import { Entity, type DamagePayload } from '../entities/Entity';
import { audioSystem } from '../systems/AudioSystem';
import type { Player } from '../player/Player';
import type { CombatSystem } from '../combat/CombatSystem';

export type EnemyAIState =
  | 'IDLE'
  | 'PATROL'
  | 'CHASE'
  | 'WINDUP'
  | 'ATTACK'
  | 'RECOVER'
  | 'RETREAT'
  | 'HURT'
  | 'DEAD';

export interface EnemyStatsConfig {
  id: string;
  name: string;
  maxHp: number;
  damage: number;
  defense: number;
  speed: number;
  detectRange: number;
  attackRange: number;
  windupMs: number;
  recoverMs: number;
  soulsReward: number;
  patrolRadius: number;
}

export abstract class Enemy extends Entity {
  public readonly enemyId: string;
  public readonly displayName: string;
  public readonly soulsReward: number;

  protected stats: EnemyStatsConfig;
  protected aiState: EnemyAIState = 'IDLE';
  protected stateTimer = 0;
  protected spawnX: number;
  protected spawnY: number;
  protected patrolTarget: Phaser.Math.Vector2;
  protected attackAngle = 0;
  protected hasDealtAttackHit = false;

  protected hpBarBg: Phaser.GameObjects.Rectangle;
  protected hpBarFill: Phaser.GameObjects.Rectangle;
  protected combat: CombatSystem;
  protected onKilled: (enemy: Enemy) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    stats: EnemyStatsConfig,
    combat: CombatSystem,
    onKilled: (enemy: Enemy) => void
  ) {
    super(scene, x, y, texture, 0, stats.maxHp, stats.defense);
    this.enemyId = stats.id;
    this.displayName = stats.name;
    this.soulsReward = stats.soulsReward;
    this.stats = stats;
    this.spawnX = x;
    this.spawnY = y;
    this.patrolTarget = new Phaser.Math.Vector2(x, y);
    this.combat = combat;
    this.onKilled = onKilled;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(16, 13);
    body.setOffset(16, 29);

    this.hpBarBg = scene.add
      .rectangle(x, y - 26, 28, 4, 0x0b0a0e, 0.88)
      .setDepth(8900)
      .setVisible(false);
    this.hpBarFill = scene.add
      .rectangle(x - 13, y - 26, 26, 2, 0xa8262f, 1)
      .setOrigin(0, 0.5)
      .setDepth(8901)
      .setVisible(false);

    this.stateTimer = 800 + Math.random() * 1200;
  }

  protected abstract playIdleAnim(): void;
  protected abstract playMoveAnim(): void;
  protected abstract playWindupAnim(): void;
  protected abstract playAttackAnim(): void;
  protected abstract playHurtFrame(): void;
  protected abstract playDeathFrame(): void;

  public override takeDamage(payload: DamagePayload): boolean {
    if (this.isDead) return false;

    const dmg = Math.max(1, Math.round(payload.amount - this.defense * 0.4));
    this.hp = Math.max(0, this.hp - dmg);
    this.triggerHitFlash(120);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(payload.knockbackX, payload.knockbackY);
    this.knockbackTimer = payload.heavy ? 240 : 140;

    if (this.hp <= 0) {
      this.die();
      return true;
    }

    if (payload.heavy || this.aiState !== 'ATTACK') {
      this.aiState = 'HURT';
      this.stateTimer = payload.heavy ? 320 : 190;
      this.playHurtFrame();
    }
    this.updateHpBar();
    return true;
  }

  protected die(): void {
    this.isDead = true;
    this.aiState = 'DEAD';
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    this.hpBarBg.setVisible(false);
    this.hpBarFill.setVisible(false);
    this.playDeathFrame();
    audioSystem.playEnemyDeath();
    this.combat.particles.burst({ x: this.x, y: this.y, kind: 'ash', countMultiplier: 1.4 });
    this.combat.particles.burst({ x: this.x, y: this.y + 4, kind: 'fragments', countMultiplier: 0.9 });
    this.combat.spawnFloatingText(this.x, this.y - 30, `+${this.soulsReward} Almas`, '#e3bc68');
    this.onKilled(this);

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      delay: 1450,
      duration: 900,
      onComplete: () => {
        this.setActive(false);
        this.setVisible(false);
      },
    });
  }

  public respawn(): void {
    this.scene.tweens.killTweensOf(this);
    this.setPosition(this.spawnX, this.spawnY);
    this.hp = this.maxHp;
    this.isDead = false;
    this.aiState = 'IDLE';
    this.stateTimer = 800 + Math.random() * 900;
    this.setAlpha(1);
    this.setActive(true);
    this.setVisible(true);
    this.clearTint();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setVelocity(0, 0);

    this.hpBarBg.setVisible(false);
    this.hpBarFill.setVisible(false);
    this.playIdleAnim();
  }

  private updateHpBar(): void {
    const show = !this.isDead && this.hp < this.maxHp;
    this.hpBarBg.setVisible(show).setPosition(this.x, this.y - 26);
    const ratio = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    this.hpBarFill
      .setVisible(show)
      .setPosition(this.x - 13, this.y - 26)
      .setDisplaySize(Math.max(1, Math.round(26 * ratio)), 2);
  }

  public updateAI(delta: number, player: Player, isPaused: boolean): void {
    this.updateBaseTimers(delta);
    this.updateHpBar();

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.isDead || isPaused) {
      body.setVelocity(0, 0);
      return;
    }

    if (this.knockbackTimer > 0) {
      body.setVelocity(body.velocity.x * 0.86, body.velocity.y * 0.86);
      return;
    }

    this.stateTimer -= delta;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distToPlayer = Math.hypot(dx, dy);
    const distFromSpawn = Phaser.Math.Distance.Between(this.x, this.y, this.spawnX, this.spawnY);
    const playerVisible = !player.isDead && distToPlayer <= this.stats.detectRange && distFromSpawn < 320;

    switch (this.aiState) {
      case 'HURT': {
        body.setVelocity(body.velocity.x * 0.82, body.velocity.y * 0.82);
        if (this.stateTimer <= 0) {
          this.aiState = playerVisible ? 'CHASE' : 'IDLE';
          this.stateTimer = 500;
        }
        break;
      }

      case 'IDLE': {
        body.setVelocity(0, 0);
        this.playIdleAnim();
        if (playerVisible) {
          this.aiState = 'CHASE';
          break;
        }
        if (this.stateTimer <= 0) {
          const angle = Math.random() * Math.PI * 2;
          const r = 24 + Math.random() * this.stats.patrolRadius;
          this.patrolTarget.set(
            this.spawnX + Math.cos(angle) * r,
            this.spawnY + Math.sin(angle) * r
          );
          this.aiState = 'PATROL';
          this.stateTimer = 2400;
        }
        break;
      }

      case 'PATROL': {
        if (playerVisible) {
          this.aiState = 'CHASE';
          break;
        }
        const pdx = this.patrolTarget.x - this.x;
        const pdy = this.patrolTarget.y - this.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist < 10 || this.stateTimer <= 0) {
          this.aiState = 'IDLE';
          this.stateTimer = 1100 + Math.random() * 1400;
          body.setVelocity(0, 0);
          break;
        }
        const patrolSpeed = this.stats.speed * 0.55;
        body.setVelocity((pdx / pdist) * patrolSpeed, (pdy / pdist) * patrolSpeed);
        this.setFlipX(pdx < 0);
        this.playMoveAnim();
        break;
      }

      case 'CHASE': {
        if (!playerVisible) {
          this.patrolTarget.set(this.spawnX, this.spawnY);
          this.aiState = 'PATROL';
          this.stateTimer = 2800;
          break;
        }
        if (distToPlayer <= this.stats.attackRange) {
          this.aiState = 'WINDUP';
          this.stateTimer = this.stats.windupMs;
          this.attackAngle = Math.atan2(dy, dx);
          this.hasDealtAttackHit = false;
          body.setVelocity(0, 0);
          this.setFlipX(dx < 0);
          this.playWindupAnim();
          break;
        }
        const vx = (dx / distToPlayer) * this.stats.speed;
        const vy = (dy / distToPlayer) * this.stats.speed;
        body.setVelocity(vx, vy);
        this.setFlipX(dx < 0);
        this.playMoveAnim();
        break;
      }

      case 'WINDUP': {
        body.setVelocity(0, 0);
        if (this.stateTimer <= 0) {
          this.aiState = 'ATTACK';
          this.stateTimer = 240;
          this.playAttackAnim();
          // Brief lunge forward during strike
          body.setVelocity(
            Math.cos(this.attackAngle) * (this.stats.speed * 1.45),
            Math.sin(this.attackAngle) * (this.stats.speed * 1.45)
          );
          audioSystem.playSwordSwing(false);
        }
        break;
      }

      case 'ATTACK': {
        body.setVelocity(body.velocity.x * 0.88, body.velocity.y * 0.88);
        if (!this.hasDealtAttackHit && this.stateTimer <= 170) {
          this.hasDealtAttackHit = true;
          const strikeDist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
          if (strikeDist <= this.stats.attackRange + 14) {
            const nx = Math.cos(this.attackAngle);
            const ny = Math.sin(this.attackAngle);
            const hitLanded = player.takeDamage({
              amount: this.stats.damage,
              knockbackX: nx * 135,
              knockbackY: ny * 135,
              sourceX: this.x,
              sourceY: this.y,
            });
            // If player parried (hitLanded === false while blocking), stagger this enemy!
            if (!hitLanded && player.isBlocking) {
              this.aiState = 'HURT';
              this.stateTimer = 850;
              this.playHurtFrame();
              body.setVelocity(-nx * 90, -ny * 90);
              break;
            }
          }
        }
        if (this.stateTimer <= 0) {
          // Alternate between brief tactical retreat and direct recovery
          const shouldRetreat = Math.random() < 0.4;
          this.aiState = shouldRetreat ? 'RETREAT' : 'RECOVER';
          this.stateTimer = shouldRetreat ? 480 : this.stats.recoverMs;
        }
        break;
      }

      case 'RETREAT': {
        const rx = this.x - player.x;
        const ry = this.y - player.y;
        const rdist = Math.max(1, Math.hypot(rx, ry));
        body.setVelocity((rx / rdist) * (this.stats.speed * 0.65), (ry / rdist) * (this.stats.speed * 0.65));
        this.playMoveAnim();
        if (this.stateTimer <= 0) {
          this.aiState = 'RECOVER';
          this.stateTimer = 300;
        }
        break;
      }

      case 'RECOVER': {
        body.setVelocity(0, 0);
        this.playIdleAnim();
        if (this.stateTimer <= 0) {
          this.aiState = playerVisible ? 'CHASE' : 'IDLE';
          this.stateTimer = 400;
        }
        break;
      }

      default:
        body.setVelocity(0, 0);
    }
  }

  public override destroy(fromScene?: boolean): void {
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    super.destroy(fromScene);
  }
}
