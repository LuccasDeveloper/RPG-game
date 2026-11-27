import Phaser from 'phaser';
import { audioSystem } from '../systems/AudioSystem';
import { ParticleSystem, type ParticleBurstKind } from '../systems/ParticleSystem';
import type { Enemy } from '../enemies/Enemy';

export interface MeleeHitOptions {
  originX: number;
  originY: number;
  angleRad: number;
  range: number;
  arcHalfRad: number;
  physicalDamage: number;
  magicDamage?: number;
  fireDamage?: number;
  heavy: boolean;
  enemies: Enemy[];
}

export interface MeleeHitResult {
  hitCount: number;
  totalDamageDealt: number;
}

export class CombatSystem {
  private scene: Phaser.Scene;
  public readonly particles: ParticleSystem;
  private screenShakeEnabled = true;
  private hitStopTimer = 0;

  constructor(scene: Phaser.Scene, particles?: ParticleSystem) {
    this.scene = scene;
    this.particles = particles ?? new ParticleSystem(scene);
  }

  public setScreenShake(enabled: boolean): void {
    this.screenShakeEnabled = enabled;
  }

  public isHitStopped(): boolean {
    return this.hitStopTimer > 0;
  }

  public update(delta: number): void {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - delta);
    }
  }

  public triggerHitStop(durationMs: number): void {
    this.hitStopTimer = Math.max(this.hitStopTimer, durationMs);
  }

  public spawnSlashEffect(
    x: number,
    y: number,
    angleRad: number,
    heavy: boolean,
    tintColor = 0xdbe4f0,
    scaleMultiplier = 1.0,
    comboStep: 1 | 2 = 1
  ): void {
    const clampedScale = Math.min(1.4, Math.max(0.78, scaleMultiplier));
    const dist = (heavy ? 20 : 16) * clampedScale;
    const tex = heavy ? 'slash_fx_heavy' : 'slash_fx';
    const anim = heavy ? 'slash_fx_heavy_arc' : 'slash_fx_arc';

    const fx = this.scene.add
      .sprite(x + Math.cos(angleRad) * dist, y + Math.sin(angleRad) * dist + 2, tex, 0)
      .setRotation(angleRad)
      .setFlipY(!heavy && comboStep === 2)
      .setScale((heavy ? 1.12 : 0.96) * clampedScale)
      .setTint(tintColor)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(Math.floor(y) + 28);

    fx.play(anim);
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      fx.destroy();
    });

    if (heavy) {
      this.spawnImpactRing(
        x + Math.cos(angleRad) * (dist + 8),
        y + Math.sin(angleRad) * (dist + 8) + 10,
        0xd8cfc0,
        0.92
      );
      this.particles.burst({
        x: x + Math.cos(angleRad) * (dist + 6),
        y: y + Math.sin(angleRad) * (dist + 6) + 10,
        kind: 'dust',
        angleDeg: Phaser.Math.RadToDeg(angleRad),
        spreadDeg: 90,
        countMultiplier: 1.15,
      });
    }
  }

  public spawnParryRing(x: number, y: number): void {
    const ring = this.scene.add
      .sprite(x, y, 'parry_ring', 0)
      .setScale(1.15)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(Math.floor(y) + 36);
    ring.play('parry_ring_fx');
    ring.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ring.destroy());

    this.particles.burst({ x, y, kind: 'parry' });
    this.triggerHitStop(65);
    if (this.screenShakeEnabled) {
      this.scene.cameras.main.shake(110, 0.0042);
    }
  }

  public spawnImpactRing(x: number, y: number, tint = 0xcac2b4, scale = 0.85): void {
    const ring = this.scene.add
      .sprite(x, y, 'impact_ring', 0)
      .setScale(scale)
      .setTint(tint)
      .setAlpha(0.82)
      .setDepth(Math.floor(y) - 6);
    ring.play('impact_ring_fx');
    ring.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ring.destroy());
  }

  public spawnDodgeGhost(source: Phaser.GameObjects.Sprite, tint = 0x8ea4bf): void {
    const ghost = this.scene.add
      .image(source.x, source.y, source.texture.key, source.frame.name)
      .setFlipX(source.flipX)
      .setTint(tint)
      .setAlpha(0.42)
      .setDepth(source.depth - 1);

    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: 0.96,
      scaleY: 0.96,
      duration: 210,
      ease: 'Quad.easeOut',
      onComplete: () => ghost.destroy(),
    });
  }

  public performPlayerMeleeHitCheck(opts: MeleeHitOptions): MeleeHitResult {
    let hitCount = 0;
    let totalDamageDealt = 0;
    const elemental = (opts.magicDamage ?? 0) + (opts.fireDamage ?? 0);
    const combinedRaw = opts.physicalDamage + elemental;

    for (const enemy of opts.enemies) {
      if (enemy.isDead || !enemy.active) continue;
      const dx = enemy.x - opts.originX;
      const dy = enemy.y - opts.originY;
      const dist = Math.hypot(dx, dy);
      if (dist > opts.range + 16) continue;

      const angleToEnemy = Math.atan2(dy, dx);
      const diff = Math.abs(Phaser.Math.Angle.Wrap(angleToEnemy - opts.angleRad));
      if (diff <= opts.arcHalfRad || dist < 20) {
        const nx = dist > 0.01 ? dx / dist : Math.cos(opts.angleRad);
        const ny = dist > 0.01 ? dy / dist : Math.sin(opts.angleRad);
        const kb = opts.heavy ? 210 : 128;

        const landed = enemy.takeDamage({
          amount: combinedRaw,
          knockbackX: nx * kb,
          knockbackY: ny * kb,
          heavy: opts.heavy,
          sourceX: opts.originX,
          sourceY: opts.originY,
        });

        if (landed) {
          hitCount++;
          const net = Math.max(1, Math.round(combinedRaw - enemy.defense * 0.4));
          totalDamageDealt += net;

          const hitAngleDeg = Phaser.Math.RadToDeg(angleToEnemy);
          const hasFire = (opts.fireDamage ?? 0) > 0;
          const hasMagic = (opts.magicDamage ?? 0) > 0;

          this.particles.burst({
            x: enemy.x,
            y: enemy.y - 2,
            kind: 'blood',
            angleDeg: hitAngleDeg,
            spreadDeg: 48,
            countMultiplier: opts.heavy ? 1.35 : 0.95,
          });

          if (hasFire) {
            this.particles.burst({
              x: enemy.x,
              y: enemy.y - 4,
              kind: 'fire',
              angleDeg: hitAngleDeg,
              spreadDeg: 65,
            });
          } else if (hasMagic) {
            this.particles.burst({
              x: enemy.x,
              y: enemy.y - 4,
              kind: 'magic',
            });
          } else if (opts.heavy) {
            this.particles.burst({
              x: enemy.x,
              y: enemy.y - 4,
              kind: 'sparks',
              angleDeg: hitAngleDeg,
              spreadDeg: 60,
            });
          }

          this.spawnFloatingText(
            enemy.x,
            enemy.y - 26,
            `-${net}`,
            hasFire
              ? '#f29f38'
              : hasMagic
                ? '#8ec0ff'
                : opts.heavy
                  ? '#f0cf8b'
                  : '#e6ddd0'
          );
        }
      }
    }

    if (hitCount > 0) {
      audioSystem.playHit(opts.heavy);
      this.triggerHitStop(opts.heavy ? 52 : 24);
      if (this.screenShakeEnabled) {
        this.scene.cameras.main.shake(opts.heavy ? 135 : 80, opts.heavy ? 0.0052 : 0.0024);
      }
    }

    return { hitCount, totalDamageDealt };
  }

  public spawnImpactSparks(
    x: number,
    y: number,
    kind: 'blood' | 'spark' | 'ash' | ParticleBurstKind
  ): void {
    const mapped: ParticleBurstKind = kind === 'spark' ? 'sparks' : kind;
    this.particles.burst({ x, y, kind: mapped });
  }

  public spawnFloatingText(x: number, y: number, text: string, color = '#dfd8cb'): void {
    const label = this.scene.add
      .text(x, y, text, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        color,
        stroke: '#09090c',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(9500);

    this.scene.tweens.add({
      targets: label,
      y: y - 18,
      alpha: 0,
      duration: 640,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }
}
