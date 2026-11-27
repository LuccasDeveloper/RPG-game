import Phaser from 'phaser';
import type { GraphicsSettings, ParticlesQuality } from '../../types/game';

export type LightKind = 'fire' | 'sanctuary' | 'magic' | 'curse' | 'crimson' | 'moon';

const LIGHT_TINT: Record<LightKind, number> = {
  fire: 0xff943d,
  sanctuary: 0xffcc6b,
  magic: 0x6eaef7,
  curse: 0x9b5de5,
  crimson: 0xd94848,
  moon: 0xa7bed9,
};

interface GlowLight {
  sprite: Phaser.GameObjects.Image;
  kind: LightKind;
  baseScale: number;
  baseAlpha: number;
  phase: number;
  flickerSpeed: number;
  flickerAmp: number;
}

interface FogWisp {
  sprite: Phaser.GameObjects.Image;
  speedX: number;
  baseY: number;
  bobPhase: number;
  baseAlpha: number;
}

interface RavenFlier {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
  vy: number;
}

interface BiomeMoodProfile {
  darknessColor: number;
  darknessAlpha: number;
  fogMultiplier: number;
  leafRate: number;
  dropRate: number;
}

const DEFAULT_MOOD: BiomeMoodProfile = {
  darknessColor: 0x090b13,
  darknessAlpha: 0.28,
  fogMultiplier: 1.0,
  leafRate: 0.5,
  dropRate: 0.25,
};

/**
 * Manages multi-color dynamic lighting, player lantern aura, ground fog wisps,
 * biome-specific ambient particles (ash, withered leaves, catacomb drips, gothic rain),
 * subtle distant lightning, and gliding gothic ravens.
 */
export class AtmosphereSystem {
  private scene: Phaser.Scene;
  private worldWidth = 1280;
  private worldHeight = 960;

  private lights: GlowLight[] = [];
  private playerLight: Phaser.GameObjects.Image | null = null;
  private darknessOverlay: Phaser.GameObjects.Rectangle | null = null;
  private lightningOverlay: Phaser.GameObjects.Rectangle | null = null;

  private fogWisps: FogWisp[] = [];
  private ravens: RavenFlier[] = [];
  private ashEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private leafEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private dropEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private rainEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  private dynamicLightingEnabled = true;
  private rainEnabled = true;
  private fogIntensity = 0.55;
  private particlesQuality: ParticlesQuality = 'high';
  private mood: BiomeMoodProfile = { ...DEFAULT_MOOD };

  private elapsed = 0;
  private lightningCooldown = 9000;
  private ravenCooldown = 5500;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public init(
    worldWidth: number,
    worldHeight: number,
    rainEnabled: boolean,
    graphics: GraphicsSettings
  ): void {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.rainEnabled = rainEnabled;
    this.dynamicLightingEnabled = graphics.dynamicLighting;
    this.fogIntensity = graphics.fogIntensity;
    this.particlesQuality = graphics.particlesQuality;

    // Subtle atmospheric dusk veil (never over-darkens readability)
    this.darknessOverlay = this.scene.add
      .rectangle(
        worldWidth / 2,
        worldHeight / 2,
        worldWidth,
        worldHeight,
        this.mood.darknessColor,
        this.mood.darknessAlpha
      )
      .setDepth(9000);

    // Subtle distant lightning sheet (only visible briefly during rain)
    this.lightningOverlay = this.scene.add
      .rectangle(worldWidth / 2, worldHeight / 2, worldWidth, worldHeight, 0xc8daf0, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(9180);

    // Subtle rim light around player so the knight silhouette stays legible in dark corners
    this.playerLight = this.scene.add
      .image(worldWidth / 2, worldHeight / 2, 'light_glow')
      .setTint(0xd8c8a8)
      .setScale(0.72)
      .setAlpha(0.24)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(9048);

    // Drifting translucent ground fog wisps across ruins & forest
    const wispCount = 16;
    for (let i = 0; i < wispCount; i++) {
      const fx = Math.random() * worldWidth;
      const fy = Math.random() * worldHeight;
      const scale = 1.2 + Math.random() * 1.4;
      const baseAlpha = 0.12 + Math.random() * 0.14;
      const sprite = this.scene.add
        .image(fx, fy, 'fog_wisp')
        .setScale(scale, scale * 0.78)
        .setAlpha(baseAlpha * this.fogIntensity)
        .setTint(0x9fb0c7)
        .setDepth(8980);
      this.fogWisps.push({
        sprite,
        speedX: 5 + Math.random() * 10,
        baseY: fy,
        bobPhase: Math.random() * Math.PI * 2,
        baseAlpha,
      });
    }

    // Drifting pale ash across the ruins
    this.ashEmitter = this.scene.add
      .particles(0, 0, 'particle_ash', {
        x: { min: 0, max: worldWidth },
        y: { min: 0, max: worldHeight },
        lifespan: { min: 4500, max: 8500 },
        speedX: { min: -16, max: -4 },
        speedY: { min: 5, max: 15 },
        scale: { start: 0.95, end: 0.3 },
        alpha: { start: 0.45, end: 0 },
        quantity: 2,
        frequency: 115,
      })
      .setDepth(9100);

    // Withered drifting leaves (accentuated in Dead Grove & Cemetery)
    this.leafEmitter = this.scene.add
      .particles(0, 0, 'particle_leaf', {
        x: { min: 0, max: worldWidth },
        y: { min: -20, max: worldHeight },
        lifespan: { min: 4200, max: 7600 },
        speedX: { min: -26, max: -10 },
        speedY: { min: 14, max: 28 },
        rotate: { min: 0, max: 360 },
        scale: { start: 1.0, end: 0.65 },
        alpha: { start: 0.6, end: 0 },
        quantity: 1,
        frequency: 260,
      })
      .setDepth(9115);

    // Subtle moisture droplets (accentuated near Catacombs & Chapel)
    this.dropEmitter = this.scene.add
      .particles(0, 0, 'particle_drop', {
        x: { min: 0, max: worldWidth },
        y: { min: 0, max: worldHeight },
        lifespan: { min: 900, max: 1600 },
        speedX: { min: -4, max: 4 },
        speedY: { min: 65, max: 115 },
        alpha: { start: 0.35, end: 0 },
        quantity: 1,
        frequency: 360,
      })
      .setDepth(9120);

    // Subtle diagonal gothic rain
    this.rainEmitter = this.scene.add
      .particles(0, 0, 'particle_rain', {
        x: { min: 0, max: worldWidth },
        y: { min: -40, max: worldHeight },
        lifespan: 950,
        speedX: -72,
        speedY: 270,
        alpha: { start: 0.32, end: 0.04 },
        quantity: 5,
        frequency: 45,
      })
      .setDepth(9150);

    this.applyGraphicsSettings(graphics, rainEnabled);
  }

  public addColoredLight(
    x: number,
    y: number,
    kind: LightKind = 'fire',
    scale = 1.25,
    alpha = 0.65
  ): Phaser.GameObjects.Image {
    const img = this.scene.add
      .image(x, y, 'light_glow')
      .setTint(LIGHT_TINT[kind])
      .setScale(scale)
      .setAlpha(this.dynamicLightingEnabled ? alpha : 0)
      .setVisible(this.dynamicLightingEnabled)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(9050);

    const isFlame = kind === 'fire' || kind === 'sanctuary';
    this.lights.push({
      sprite: img,
      kind,
      baseScale: scale,
      baseAlpha: alpha,
      phase: Math.random() * Math.PI * 2,
      flickerSpeed: isFlame ? 2.8 : 1.35,
      flickerAmp: isFlame ? 0.065 : 0.035,
    });

    return img;
  }

  /** Backward-compatible helper for warm torch/sanctuary lights */
  public addWarmLight(x: number, y: number, scale = 1.25, alpha = 0.72): void {
    this.addColoredLight(x, y, 'fire', scale, alpha);
  }

  public setBiomeMood(subAreaName: string): void {
    const lower = subAreaName.toLowerCase();
    if (lower.includes('bosque') || lower.includes('floresta')) {
      this.mood = {
        darknessColor: 0x091112,
        darknessAlpha: 0.3,
        fogMultiplier: 1.3,
        leafRate: 1.4,
        dropRate: 0.3,
      };
    } else if (lower.includes('cemitério') || lower.includes('túmulo')) {
      this.mood = {
        darknessColor: 0x0a0d16,
        darknessAlpha: 0.33,
        fogMultiplier: 1.45,
        leafRate: 0.7,
        dropRate: 0.45,
      };
    } else if (lower.includes('catacumbas') || lower.includes('portão')) {
      this.mood = {
        darknessColor: 0x100a18,
        darknessAlpha: 0.36,
        fogMultiplier: 1.25,
        leafRate: 0.2,
        dropRate: 1.3,
      };
    } else if (lower.includes('capela') || lower.includes('altar')) {
      this.mood = {
        darknessColor: 0x120b0e,
        darknessAlpha: 0.31,
        fogMultiplier: 0.9,
        leafRate: 0.25,
        dropRate: 0.6,
      };
    } else {
      // Pátio do Santuário
      this.mood = {
        darknessColor: 0x0a0b11,
        darknessAlpha: 0.24,
        fogMultiplier: 0.85,
        leafRate: 0.45,
        dropRate: 0.2,
      };
    }
    this.refreshAmbientIntensities();
  }

  public applyGraphicsSettings(graphics: GraphicsSettings, rainEnabled: boolean): void {
    this.dynamicLightingEnabled = graphics.dynamicLighting;
    this.fogIntensity = Phaser.Math.Clamp(graphics.fogIntensity, 0, 1);
    this.particlesQuality = graphics.particlesQuality;
    this.rainEnabled = rainEnabled;

    for (const light of this.lights) {
      light.sprite.setVisible(this.dynamicLightingEnabled);
    }
    if (this.playerLight) {
      this.playerLight.setVisible(this.dynamicLightingEnabled);
    }

    this.refreshAmbientIntensities();
  }

  public setRainEnabled(enabled: boolean): void {
    this.rainEnabled = enabled;
    this.refreshAmbientIntensities();
  }

  private refreshAmbientIntensities(): void {
    if (this.darknessOverlay) {
      const targetAlpha = this.dynamicLightingEnabled
        ? this.mood.darknessAlpha
        : this.mood.darknessAlpha * 0.42;
      this.darknessOverlay.setFillStyle(this.mood.darknessColor, targetAlpha);
    }

    const qFreqFactor =
      this.particlesQuality === 'low' ? 2.4 : this.particlesQuality === 'medium' ? 1.35 : 0.9;

    if (this.ashEmitter) {
      this.ashEmitter.frequency = Math.round(125 * qFreqFactor);
    }
    if (this.leafEmitter) {
      const rate = Math.max(0.15, this.mood.leafRate);
      this.leafEmitter.frequency = Math.round((280 / rate) * qFreqFactor);
    }
    if (this.dropEmitter) {
      const rate = Math.max(0.15, this.mood.dropRate);
      this.dropEmitter.frequency = Math.round((390 / rate) * qFreqFactor);
    }
    if (this.rainEmitter) {
      this.rainEmitter.frequency = Math.round(48 * qFreqFactor);
      if (this.rainEnabled) {
        this.rainEmitter.start();
        this.rainEmitter.setVisible(true);
      } else {
        this.rainEmitter.stop();
        this.rainEmitter.setVisible(false);
      }
    }

    const fogVis = this.fogIntensity > 0.02;
    for (const w of this.fogWisps) {
      w.sprite.setVisible(fogVis);
    }
  }

  private spawnRaven(camCenterX: number, camCenterY: number): void {
    if (this.ravens.length >= 2) return;
    const fromLeft = Math.random() < 0.5;
    const startX = camCenterX + (fromLeft ? -290 : 290);
    const startY = camCenterY - 120 + Math.random() * 190;
    const vx = (fromLeft ? 1 : -1) * (54 + Math.random() * 24);
    const vy = -6 + Math.random() * 12;

    const sprite = this.scene.add
      .sprite(startX, startY, 'raven', 0)
      .setFlipX(!fromLeft)
      .setAlpha(0.78)
      .setDepth(9165);
    sprite.play('raven_fly');

    this.ravens.push({ sprite, vx, vy });
  }

  private triggerSubtleLightning(): void {
    if (!this.lightningOverlay || !this.rainEnabled) return;
    this.scene.tweens.killTweensOf(this.lightningOverlay);
    this.lightningOverlay.setAlpha(0.11);
    this.scene.tweens.add({
      targets: this.lightningOverlay,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
    });
  }

  public update(delta: number, playerX?: number, playerY?: number): void {
    this.elapsed += delta * 0.005;

    // Player subtle rim aura follows knight smoothly
    if (this.playerLight && typeof playerX === 'number' && typeof playerY === 'number') {
      this.playerLight.setPosition(playerX, playerY - 2);
      if (this.dynamicLightingEnabled) {
        const pulse = Math.sin(this.elapsed * 1.4) * 0.04;
        this.playerLight.setScale(0.72 * (1 + pulse));
        this.playerLight.setAlpha(0.22 + pulse * 0.35);
      }
    }

    // Flicker colored world lights
    if (this.dynamicLightingEnabled) {
      for (const light of this.lights) {
        const flicker =
          Math.sin(this.elapsed * light.flickerSpeed + light.phase) * light.flickerAmp +
          Math.sin(this.elapsed * (light.flickerSpeed * 2.3) + light.phase * 1.7) *
            (light.flickerAmp * 0.55);
        light.sprite.setScale(light.baseScale * (1 + flicker));
        light.sprite.setAlpha(
          Phaser.Math.Clamp(light.baseAlpha + flicker * 0.65, 0.16, 0.94)
        );
      }
    }

    // Drift ground fog wisps
    if (this.fogIntensity > 0.02) {
      const dtSec = delta * 0.001;
      for (const w of this.fogWisps) {
        w.sprite.x += w.speedX * dtSec;
        if (w.sprite.x > this.worldWidth + 100) {
          w.sprite.x = -100;
        }
        w.sprite.y = w.baseY + Math.sin(this.elapsed * 0.45 + w.bobPhase) * 6;
        const alpha = Phaser.Math.Clamp(
          w.baseAlpha * this.fogIntensity * this.mood.fogMultiplier,
          0,
          0.38
        );
        w.sprite.setAlpha(alpha);
      }
    }

    // Subtle distant lightning during gothic rain
    if (this.rainEnabled) {
      this.lightningCooldown -= delta;
      if (this.lightningCooldown <= 0) {
        this.triggerSubtleLightning();
        this.lightningCooldown = 14000 + Math.random() * 18000;
      }
    }

    // Periodic gliding ravens across the ruins
    if (this.particlesQuality !== 'low' && typeof playerX === 'number' && typeof playerY === 'number') {
      this.ravenCooldown -= delta;
      if (this.ravenCooldown <= 0) {
        this.spawnRaven(playerX, playerY);
        this.ravenCooldown = 11000 + Math.random() * 14000;
      }
    }

    const dtSec = delta * 0.001;
    for (let i = this.ravens.length - 1; i >= 0; i--) {
      const r = this.ravens[i];
      r.sprite.x += r.vx * dtSec;
      r.sprite.y += r.vy * dtSec + Math.sin(this.elapsed * 2 + i) * 0.2;
      if (
        r.sprite.x < -120 ||
        r.sprite.x > this.worldWidth + 120 ||
        r.sprite.y < -120 ||
        r.sprite.y > this.worldHeight + 120
      ) {
        r.sprite.destroy();
        this.ravens.splice(i, 1);
      }
    }
  }

  public destroy(): void {
    this.lights.forEach((l) => l.sprite.destroy());
    this.lights = [];
    this.fogWisps.forEach((w) => w.sprite.destroy());
    this.fogWisps = [];
    this.ravens.forEach((r) => r.sprite.destroy());
    this.ravens = [];
    this.playerLight?.destroy();
    this.ashEmitter?.destroy();
    this.leafEmitter?.destroy();
    this.dropEmitter?.destroy();
    this.rainEmitter?.destroy();
    this.darknessOverlay?.destroy();
    this.lightningOverlay?.destroy();
  }
}
