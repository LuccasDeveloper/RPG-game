import Phaser from 'phaser';
import type { CrtPreset, GraphicsSettings } from '../../types/game';

export const ASHEN_POSTFX_KEY = 'FilterAshenPostFX';

const FRAG_SHADER = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uTime;

// CRT & Post-processing parameters
uniform float uCurvature;
uniform float uScanlineIntensity;
uniform float uPhosphorIntensity;
uniform float uGrainIntensity;
uniform float uVignetteStrength;
uniform float uChromaticStrength;
uniform float uBloomStrength;
uniform float uColorGradeStrength;
uniform float uContrast;
uniform float uSaturation;
uniform float uBrightness;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

vec2 applyCrtCurvature(vec2 uv, float k) {
  if (k <= 0.0001) return uv;
  vec2 centered = uv * 2.0 - 1.0;
  vec2 offset = centered.yx * centered.yx * k;
  centered = centered + centered * offset;
  return centered * 0.5 + 0.5;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 sampleBase(vec2 uv) {
  if (uChromaticStrength <= 0.00001) {
    return texture2D(uMainSampler, uv).rgb;
  }
  vec2 dir = (uv - 0.5) * uChromaticStrength;
  float r = texture2D(uMainSampler, clamp(uv + dir, 0.0, 1.0)).r;
  float g = texture2D(uMainSampler, uv).g;
  float b = texture2D(uMainSampler, clamp(uv - dir, 0.0, 1.0)).b;
  return vec3(r, g, b);
}

vec3 extractBright(vec3 c) {
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  float mask = smoothstep(0.56, 0.96, luma);
  return c * mask;
}

void main() {
  vec2 uv = applyCrtCurvature(outTexCoord, uCurvature);

  // Subtle dark border outside curved CRT screen edges
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.02, 0.02, 0.03, 1.0);
    return;
  }

  vec3 color = sampleBase(uv);

  // Controlled 5-tap thresholded bloom for torches, sanctuary flames, magic & parry flashes
  if (uBloomStrength > 0.001) {
    vec2 texel = (1.6 / max(uResolution, vec2(1.0)));
    vec3 glow = extractBright(color) * 0.32;
    glow += extractBright(texture2D(uMainSampler, clamp(uv + vec2(texel.x, 0.0), 0.0, 1.0)).rgb) * 0.17;
    glow += extractBright(texture2D(uMainSampler, clamp(uv - vec2(texel.x, 0.0), 0.0, 1.0)).rgb) * 0.17;
    glow += extractBright(texture2D(uMainSampler, clamp(uv + vec2(0.0, texel.y), 0.0, 1.0)).rgb) * 0.17;
    glow += extractBright(texture2D(uMainSampler, clamp(uv - vec2(0.0, texel.y), 0.0, 1.0)).rgb) * 0.17;
    color += glow * uBloomStrength;
  }

  // Dark Fantasy Color Grading: cool slate shadows, weathered stone midtones, ember warmth in highlights
  if (uColorGradeStrength > 0.001) {
    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    vec3 coolShadow = vec3(0.92, 0.95, 1.05);
    vec3 warmHighlight = vec3(1.06, 0.99, 0.91);
    vec3 tint = mix(coolShadow, warmHighlight, smoothstep(0.18, 0.82, luma));
    vec3 graded = color * tint;
    graded = pow(max(graded, vec3(0.0)), vec3(1.03));
    color = mix(color, graded, uColorGradeStrength);
  }

  // User Brightness, Contrast & Saturation
  color *= uBrightness;
  color = (color - 0.5) * uContrast + 0.5;
  float gray = dot(color, vec3(0.299, 0.587, 0.114));
  color = mix(vec3(gray), color, uSaturation);

  // CRT Scanlines (fine horizontal lines without smearing pixel art)
  if (uScanlineIntensity > 0.001) {
    float scan = sin(uv.y * uResolution.y * 3.14159265) * 0.5 + 0.5;
    float scanFactor = 1.0 - uScanlineIntensity * (1.0 - scan * scan);
    color *= scanFactor;
  }

  // Subtle RGB phosphor triad mask
  if (uPhosphorIntensity > 0.001) {
    float triad = mod(floor(uv.x * uResolution.x), 3.0);
    vec3 mask = vec3(1.0 - uPhosphorIntensity);
    if (triad < 0.5) mask.r = 1.0 + uPhosphorIntensity * 0.4;
    else if (triad < 1.5) mask.g = 1.0 + uPhosphorIntensity * 0.4;
    else mask.b = 1.0 + uPhosphorIntensity * 0.4;
    color *= mask;
  }

  // Subtle analog grain & barely perceptible CRT flicker
  if (uGrainIntensity > 0.001) {
    float noise = hash12(uv * uResolution + fract(uTime * 19.7) * 251.0) - 0.5;
    float flicker = 1.0 + sin(uTime * 42.0) * (uGrainIntensity * 0.16);
    color = color * flicker + noise * uGrainIntensity;
  }

  // Atmospheric Dark Fantasy Vignette
  if (uVignetteStrength > 0.001) {
    vec2 vigUv = uv * (1.0 - uv.yx);
    float vig = vigUv.x * vigUv.y * 15.0;
    vig = clamp(pow(vig, 0.28), 0.0, 1.0);
    color *= mix(1.0, vig, uVignetteStrength);
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export interface CrtPresetProfile {
  curvature: number;
  scanlines: number;
  phosphor: number;
  grain: number;
  baseChromatic: number;
  baseVignette: number;
}

export const CRT_PRESET_PROFILES: Record<CrtPreset, CrtPresetProfile> = {
  off: {
    curvature: 0.0,
    scanlines: 0.0,
    phosphor: 0.0,
    grain: 0.0,
    baseChromatic: 0.0,
    baseVignette: 0.24,
  },
  light: {
    curvature: 0.04,
    scanlines: 0.14,
    phosphor: 0.035,
    grain: 0.015,
    baseChromatic: 0.0012,
    baseVignette: 0.34,
  },
  classic: {
    curvature: 0.11,
    scanlines: 0.26,
    phosphor: 0.075,
    grain: 0.028,
    baseChromatic: 0.0024,
    baseVignette: 0.46,
  },
  intense: {
    curvature: 0.19,
    scanlines: 0.38,
    phosphor: 0.125,
    grain: 0.042,
    baseChromatic: 0.0038,
    baseVignette: 0.58,
  },
};

/**
 * Phaser 4 Filter Controller holding live graphics/CRT shader uniforms.
 * Attached strictly to `cameras.main.filters.external` so the React HUD & Menus remain razor-sharp.
 */
export class AshenPostFXController extends Phaser.Filters.Controller {
  public curvature = 0;
  public scanlineIntensity = 0;
  public phosphorIntensity = 0;
  public grainIntensity = 0;
  public vignetteStrength = 0.24;
  public chromaticStrength = 0;
  public bloomStrength = 0.28;
  public colorGradeStrength = 0.65;
  public contrast = 1.04;
  public saturation = 0.96;
  public brightness = 1.02;

  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, ASHEN_POSTFX_KEY);
  }

  public applyGraphicsSettings(g: GraphicsSettings): void {
    const profile = CRT_PRESET_PROFILES[g.crtPreset] ?? CRT_PRESET_PROFILES.off;

    this.curvature = profile.curvature;
    this.phosphorIntensity = profile.phosphor;
    this.grainIntensity = profile.grain;

    // Scanlines can be enabled either by CRT preset or independently via toggle
    this.scanlineIntensity = g.scanlines ? Math.max(profile.scanlines, 0.16) : 0.0;

    // Vignette respects explicit toggle and scales with CRT preset
    this.vignetteStrength = g.vignette ? profile.baseVignette : 0.0;

    // Chromatic aberration stays very subtle and respects toggle
    this.chromaticStrength = g.chromaticAberration
      ? Math.max(profile.baseChromatic, 0.0016)
      : 0.0;

    this.bloomStrength = g.bloom ? 0.3 : 0.0;
    this.colorGradeStrength = g.colorGrading ? 0.65 : 0.0;

    this.contrast = Phaser.Math.Clamp(g.contrast, 0.75, 1.35);
    this.saturation = Phaser.Math.Clamp(g.saturation, 0.6, 1.35);
    this.brightness = Phaser.Math.Clamp(g.brightness, 0.8, 1.25);

    // Disable shader pass completely when all effects are neutral to save GPU fillrate
    const isNeutral =
      this.curvature === 0 &&
      this.scanlineIntensity === 0 &&
      this.phosphorIntensity === 0 &&
      this.grainIntensity === 0 &&
      this.vignetteStrength === 0 &&
      this.chromaticStrength === 0 &&
      this.bloomStrength === 0 &&
      this.colorGradeStrength === 0 &&
      Math.abs(this.contrast - 1) < 0.005 &&
      Math.abs(this.saturation - 1) < 0.005 &&
      Math.abs(this.brightness - 1) < 0.005;
    this.active = !isNeutral;
  }
}

/**
 * Phaser 4 WebGL BaseFilterShader RenderNode executing the ASHEN REALMS post-processing shader.
 */
export class AshenPostFXRenderNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(ASHEN_POSTFX_KEY, manager, undefined, FRAG_SHADER);
  }

  public override setupUniforms(
    controller: AshenPostFXController,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext
  ): void {
    const pm = this.programManager;
    pm.setUniform('uResolution', [drawingContext.width, drawingContext.height]);
    pm.setUniform('uTime', (this.manager.renderer.game.loop.time ?? 0) * 0.001);
    pm.setUniform('uCurvature', controller.curvature);
    pm.setUniform('uScanlineIntensity', controller.scanlineIntensity);
    pm.setUniform('uPhosphorIntensity', controller.phosphorIntensity);
    pm.setUniform('uGrainIntensity', controller.grainIntensity);
    pm.setUniform('uVignetteStrength', controller.vignetteStrength);
    pm.setUniform('uChromaticStrength', controller.chromaticStrength);
    pm.setUniform('uBloomStrength', controller.bloomStrength);
    pm.setUniform('uColorGradeStrength', controller.colorGradeStrength);
    pm.setUniform('uContrast', controller.contrast);
    pm.setUniform('uSaturation', controller.saturation);
    pm.setUniform('uBrightness', controller.brightness);
  }
}
