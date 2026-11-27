import Phaser from 'phaser';
import type { ParticlesQuality } from '../../types/game';

export type ParticleBurstKind =
  | 'blood'
  | 'dust'
  | 'ash'
  | 'smoke'
  | 'fire'
  | 'sparks'
  | 'magic'
  | 'energy'
  | 'fragments'
  | 'impact'
  | 'explosion'
  | 'heal'
  | 'parry';

export interface ParticleBurstOptions {
  x: number;
  y: number;
  kind: ParticleBurstKind;
  angleDeg?: number;
  spreadDeg?: number;
  countMultiplier?: number;
  tint?: number;
  depth?: number;
}

const QUALITY_MULTIPLIER: Record<ParticlesQuality, number> = {
  low: 0.45,
  medium: 0.85,
  high: 1.25,
};

/**
 * Reusable, quality-scaled pixel-art particle burst system.
 * Uses pre-generated crisp pixel textures and enforces an active emitter budget
 * so intense combat encounters remain fluid at 60 FPS.
 */
export class ParticleSystem {
  private scene: Phaser.Scene;
  private quality: ParticlesQuality = 'high';
  private activeEmitters = new Set<Phaser.GameObjects.Particles.ParticleEmitter>();
  private readonly maxConcurrentEmitters = 36;

  constructor(scene: Phaser.Scene, quality: ParticlesQuality = 'high') {
    this.scene = scene;
    this.quality = quality;
  }

  public setQuality(quality: ParticlesQuality): void {
    this.quality = quality;
  }

  public getQuality(): ParticlesQuality {
    return this.quality;
  }

  public burst(opts: ParticleBurstOptions): void {
    if (!this.scene || !this.scene.add) return;

    // Prevent runaway emitter buildup during rapid multi-hit combos
    if (this.activeEmitters.size >= this.maxConcurrentEmitters) {
      const oldest = this.activeEmitters.values().next().value;
      if (oldest) {
        this.activeEmitters.delete(oldest);
        oldest.destroy();
      }
    }

    const qMult = QUALITY_MULTIPLIER[this.quality];
    const scaleCount = (base: number) =>
      Math.max(2, Math.round(base * qMult * (opts.countMultiplier ?? 1)));

    const hasDir = typeof opts.angleDeg === 'number';
    const spread = opts.spreadDeg ?? 55;
    const angleRange = hasDir
      ? { min: opts.angleDeg! - spread, max: opts.angleDeg! + spread }
      : { min: 0, max: 360 };

    const depth = opts.depth ?? 9220;

    switch (opts.kind) {
      case 'blood': {
        this.spawnEmitter(opts.x, opts.y, 'particle_blood', {
          speed: { min: 45, max: 135 },
          angle: angleRange,
          gravityY: 140,
          lifespan: { min: 220, max: 440 },
          scale: { start: 1.15, end: 0.35 },
          alpha: { start: 0.95, end: 0 },
          tint: opts.tint,
          emitting: false,
        }, scaleCount(10), 480, depth);
        break;
      }

      case 'dust': {
        this.spawnEmitter(opts.x, opts.y, 'particle_dust', {
          speed: { min: 14, max: 52 },
          angle: hasDir ? angleRange : { min: 190, max: 350 },
          lifespan: { min: 260, max: 520 },
          scale: { start: 0.9, end: 1.4 },
          alpha: { start: 0.58, end: 0 },
          tint: opts.tint,
          emitting: false,
        }, scaleCount(7), 560, depth - 150);
        break;
      }

      case 'ash': {
        this.spawnEmitter(opts.x, opts.y, 'particle_ash', {
          speed: { min: 22, max: 80 },
          angle: { min: 0, max: 360 },
          gravityY: -22,
          lifespan: { min: 420, max: 900 },
          scale: { start: 1.1, end: 0.25 },
          alpha: { start: 0.85, end: 0 },
          tint: opts.tint,
          emitting: false,
        }, scaleCount(12), 950, depth);
        break;
      }

      case 'smoke': {
        this.spawnEmitter(opts.x, opts.y, 'particle_smoke', {
          speed: { min: 10, max: 34 },
          angle: { min: 230, max: 310 },
          lifespan: { min: 520, max: 980 },
          scale: { start: 0.85, end: 1.85 },
          alpha: { start: 0.45, end: 0 },
          tint: opts.tint,
          emitting: false,
        }, scaleCount(6), 1040, depth - 80);
        break;
      }

      case 'fire': {
        this.spawnEmitter(opts.x, opts.y, 'particle_fire', {
          speed: { min: 26, max: 95 },
          angle: hasDir ? angleRange : { min: 210, max: 330 },
          gravityY: -45,
          lifespan: { min: 220, max: 520 },
          scale: { start: 1.25, end: 0.2 },
          alpha: { start: 0.95, end: 0 },
          blendMode: Phaser.BlendModes.ADD,
          tint: opts.tint,
          emitting: false,
        }, scaleCount(11), 560, depth + 20);
        break;
      }

      case 'sparks': {
        this.spawnEmitter(opts.x, opts.y, 'particle_spark', {
          speed: { min: 65, max: 175 },
          angle: angleRange,
          gravityY: 160,
          lifespan: { min: 150, max: 340 },
          scale: { start: 1.2, end: 0.2 },
          alpha: { start: 1, end: 0 },
          blendMode: Phaser.BlendModes.ADD,
          tint: opts.tint,
          emitting: false,
        }, scaleCount(12), 380, depth + 30);
        break;
      }

      case 'magic': {
        this.spawnEmitter(opts.x, opts.y, 'particle_magic', {
          speed: { min: 24, max: 90 },
          angle: { min: 0, max: 360 },
          lifespan: { min: 320, max: 660 },
          scale: { start: 1.15, end: 0.15 },
          alpha: { start: 0.95, end: 0 },
          blendMode: Phaser.BlendModes.ADD,
          tint: opts.tint,
          emitting: false,
        }, scaleCount(12), 700, depth + 30);
        break;
      }

      case 'energy': {
        this.spawnEmitter(opts.x, opts.y, 'particle_energy', {
          speed: { min: 30, max: 110 },
          angle: { min: 0, max: 360 },
          gravityY: -35,
          lifespan: { min: 340, max: 700 },
          scale: { start: 1.2, end: 0.2 },
          alpha: { start: 0.95, end: 0 },
          blendMode: Phaser.BlendModes.ADD,
          tint: opts.tint,
          emitting: false,
        }, scaleCount(12), 760, depth + 30);
        break;
      }

      case 'fragments': {
        this.spawnEmitter(opts.x, opts.y, 'particle_fragment', {
          speed: { min: 40, max: 130 },
          angle: angleRange,
          gravityY: 220,
          rotate: { min: 0, max: 360 },
          lifespan: { min: 300, max: 620 },
          scale: { start: 1.1, end: 0.5 },
          alpha: { start: 1, end: 0 },
          tint: opts.tint,
          emitting: false,
        }, scaleCount(10), 680, depth);
        break;
      }

      case 'impact': {
        this.burst({ ...opts, kind: 'dust', countMultiplier: 1.2 });
        this.burst({ ...opts, kind: 'fragments', countMultiplier: 0.7 });
        this.burst({ ...opts, kind: 'sparks', countMultiplier: 0.85 });
        break;
      }

      case 'explosion': {
        this.burst({ ...opts, kind: 'fire', countMultiplier: 1.5 });
        this.burst({ ...opts, kind: 'smoke', countMultiplier: 1.3 });
        this.burst({ ...opts, kind: 'sparks', countMultiplier: 1.4 });
        this.burst({ ...opts, kind: 'fragments', countMultiplier: 1.1 });
        break;
      }

      case 'heal': {
        this.spawnEmitter(opts.x, opts.y + 4, 'particle_energy', {
          speed: { min: 18, max: 56 },
          angle: { min: 235, max: 305 },
          gravityY: -30,
          lifespan: { min: 420, max: 820 },
          scale: { start: 1.0, end: 0.2 },
          alpha: { start: 0.95, end: 0 },
          blendMode: Phaser.BlendModes.ADD,
          tint: opts.tint ?? 0xf2c96b,
          emitting: false,
        }, scaleCount(14), 880, depth + 30);
        break;
      }

      case 'parry': {
        this.spawnEmitter(opts.x, opts.y, 'particle_spark', {
          speed: { min: 85, max: 210 },
          angle: { min: 0, max: 360 },
          lifespan: { min: 180, max: 380 },
          scale: { start: 1.35, end: 0.2 },
          alpha: { start: 1, end: 0 },
          blendMode: Phaser.BlendModes.ADD,
          tint: 0xffe49e,
          emitting: false,
        }, scaleCount(18), 420, depth + 40);
        break;
      }
    }
  }

  private spawnEmitter(
    x: number,
    y: number,
    textureKey: string,
    config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig,
    count: number,
    cleanupDelayMs: number,
    depth: number
  ): void {
    const emitter = this.scene.add.particles(x, y, textureKey, config).setDepth(depth);
    this.activeEmitters.add(emitter);
    emitter.explode(count);
    this.scene.time.delayedCall(cleanupDelayMs, () => {
      this.activeEmitters.delete(emitter);
      if (emitter.scene) {
        emitter.destroy();
      }
    });
  }

  public destroy(): void {
    for (const emitter of this.activeEmitters) {
      if (emitter.scene) emitter.destroy();
    }
    this.activeEmitters.clear();
  }
}
