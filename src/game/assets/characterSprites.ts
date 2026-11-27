import Phaser from 'phaser';

/**
 * Controlled Dark Fantasy Pixel Art Palette (Hue-shifted shadows -> cool indigo/plum,
 * warm highlights -> aged bone/amber) for cohesive 16-bit/32-bit readability.
 */
export const ART_PALETTE = {
  // Deep unified outline & contact shadow
  outline: '#0c0a12',
  outlineWarm: '#171115',
  shadowSoft: 'rgba(7, 6, 12, 0.48)',
  shadowCore: 'rgba(5, 4, 9, 0.72)',

  // Knight weathered steel (cool-shifted shadows, bright moonlight bevels)
  steel0: '#1f2330',
  steel1: '#353c4f',
  steel2: '#566078',
  steel3: '#8693ad',
  steel4: '#becae0',
  steel5: '#eef4ff',

  // Crimson tattered mantle / cape
  cloak0: '#2b0b12',
  cloak1: '#4d141f',
  cloak2: '#781f2c',
  cloak3: '#a6303d',
  cloak4: '#cc4b55',

  // Leather, straps & wood
  leather0: '#1d1412',
  leather1: '#36231d',
  leather2: '#54382c',
  leather3: '#734f3c',

  // Aged gold trim & brass
  gold0: '#5e421c',
  gold1: '#946b2c',
  gold2: '#c99944',
  gold3: '#f2cf79',

  // Skin / Flesh (weathered medieval tone for blacksmith)
  skin0: '#6e4a3c',
  skin1: '#9c6e58',
  skin2: '#c29176',

  // Skeleton bone & grave cloth
  bone0: '#4a433d',
  bone1: '#756c61',
  bone2: '#a89f8e',
  bone3: '#d6cebc',
  bone4: '#f2ece0',
  shroud0: '#191a21',
  shroud1: '#282b36',
  shroud2: '#3c4150',

  // Wolf dark ash-pelt & corrupted corruption
  fur0: '#15161f',
  fur1: '#242736',
  fur2: '#393e52',
  fur3: '#575e75',
  fur4: '#7b849e',

  // Merchant moss cloak
  moss0: '#16211c',
  moss1: '#24362c',
  moss2: '#375241',
  moss3: '#52735c',

  // Embers / Glowing eyes / Magic
  ember0: '#8a1e16',
  ember1: '#cc461b',
  ember2: '#f28b2e',
  ember3: '#ffe082',
  crimsonEye: '#e83848',
};

const FRAME_SIZE = 48;
const FOOT_Y = 41; // Strict shared ground baseline across all character frames

/**
 * Pixel-exact 2D software rasterizer for a single 48x48 frame.
 * Every primitive snaps to integer pixels and supports automatic unified silhouette
 * outlining so limbs, torso, head, cloak, and weapon form one cohesive illustration.
 */
class PixelFrame {
  public readonly w: number;
  public readonly h: number;
  private grid: Array<string | null>;

  constructor(w = FRAME_SIZE, h = FRAME_SIZE) {
    this.w = w;
    this.h = h;
    this.grid = new Array<string | null>(w * h).fill(null);
  }

  public set(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.grid[iy * this.w + ix] = color;
  }

  public get(x: number, y: number): string | null {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return null;
    return this.grid[iy * this.w + ix];
  }

  public setDither(x: number, y: number, colA: string, colB: string, ratio = 0.5): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const checker = ((ix + iy) & 1) === 0;
    if (ratio >= 0.75) {
      this.set(ix, iy, checker || (ix & 1) === 0 ? colA : colB);
    } else if (ratio <= 0.25) {
      this.set(ix, iy, checker && (ix & 1) === 0 ? colA : colB);
    } else {
      this.set(ix, iy, checker ? colA : colB);
    }
  }

  public fillRect(x: number, y: number, w: number, h: number, color: string): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let py = y0; py < y0 + Math.round(h); py++) {
      for (let px = x0; px < x0 + Math.round(w); px++) {
        this.set(px, py, color);
      }
    }
  }

  public fillEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: string,
    highlight?: string,
    shadow?: string
  ): void {
    const minX = Math.floor(cx - rx - 1);
    const maxX = Math.ceil(cx + rx + 1);
    const minY = Math.floor(cy - ry - 1);
    const maxY = Math.ceil(cy + ry + 1);
    const invRx = rx > 0.1 ? 1 / rx : 10;
    const invRy = ry > 0.1 ? 1 / ry : 10;

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const nx = (px - cx) * invRx;
        const ny = (py - cy) * invRy;
        const d = nx * nx + ny * ny;
        if (d <= 1.0) {
          let c = color;
          // Top-left directional lighting shading
          const lightDot = nx * -0.6 + ny * -0.8;
          if (highlight && lightDot > 0.35 && d < 0.85) {
            c = highlight;
          } else if (shadow && lightDot < -0.25) {
            c = shadow;
          }
          this.set(px, py, c);
        }
      }
    }
  }

  /**
   * Draws a thick connected capsule segment between two anatomical joints.
   * Ensures shoulders->elbows->hands and hips->knees->boots stay seamlessly joined.
   */
  public drawCapsule(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radius: number,
    baseColor: string,
    highlightColor?: string,
    shadowColor?: string
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lenSq = dx * dx + dy * dy;
    const minX = Math.floor(Math.min(x0, x1) - radius - 1);
    const maxX = Math.ceil(Math.max(x0, x1) + radius + 1);
    const minY = Math.floor(Math.min(y0, y1) - radius - 1);
    const maxY = Math.ceil(Math.max(y0, y1) + radius + 1);
    const rSq = radius * radius;

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        let t = 0;
        if (lenSq > 0.001) {
          t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
        }
        const nearX = x0 + dx * t;
        const nearY = y0 + dy * t;
        const ox = px - nearX;
        const oy = py - nearY;
        const distSq = ox * ox + oy * oy;
        if (distSq <= rSq) {
          let col = baseColor;
          if (radius >= 1.2) {
            const light = (ox * -0.65 + oy * -0.75) / Math.max(0.5, radius);
            if (highlightColor && light > 0.25) col = highlightColor;
            else if (shadowColor && light < -0.22) col = shadowColor;
          }
          this.set(px, py, col);
        }
      }
    }
  }

  /**
   * Draws a tapered limb or weapon blade between two points with start/end radius.
   */
  public drawTaperedSegment(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
    baseColor: string,
    highlightColor?: string,
    shadowColor?: string
  ): void {
    const steps = Math.max(4, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      const r = r0 + (r1 - r0) * t;
      if (r <= 0.65) {
        this.set(cx, cy, highlightColor && t > 0.6 ? highlightColor : baseColor);
      } else {
        this.fillEllipse(cx, cy, r, r, baseColor, highlightColor, shadowColor);
      }
    }
  }

  /**
   * Scanline-fills an arbitrary convex/concave polygon (for flowing capes, armor skirts, shields).
   */
  public fillPolygon(
    points: Array<[number, number]>,
    baseColor: string,
    shadeFn?: (x: number, y: number, minX: number, maxX: number, minY: number, maxY: number) => string
  ): void {
    if (points.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    let minX = Infinity;
    let maxX = -Infinity;
    for (const [x, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.h - 1, Math.ceil(maxY));

    for (let y = yStart; y <= yEnd; y++) {
      const intersections: number[] = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if ((yi <= y && yj > y) || (yj <= y && yi > y)) {
          const ix = xi + ((y - yi) / (yj - yi)) * (xj - xi);
          intersections.push(ix);
        }
      }
      intersections.sort((a, b) => a - b);
      for (let k = 0; k + 1 < intersections.length; k += 2) {
        const sx = Math.max(0, Math.ceil(intersections[k]));
        const ex = Math.min(this.w - 1, Math.floor(intersections[k + 1]));
        for (let x = sx; x <= ex; x++) {
          const col = shadeFn ? shadeFn(x, y, minX, maxX, minY, maxY) : baseColor;
          this.set(x, y, col);
        }
      }
    }
  }

  public drawLine(x0: number, y0: number, x1: number, y1: number, color: string): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      this.set(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  /**
   * Wraps the entire composed silhouette in a crisp 1px pixel-art dark outline.
   */
  public applyOutline(outlineColor = ART_PALETTE.outline): void {
    const toOutline: number[] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const idx = y * this.w + x;
        if (this.grid[idx] !== null) continue;
        const hasNeighbor =
          (x > 0 && this.grid[idx - 1] !== null) ||
          (x < this.w - 1 && this.grid[idx + 1] !== null) ||
          (y > 0 && this.grid[idx - this.w] !== null) ||
          (y < this.h - 1 && this.grid[idx + this.w] !== null);
        if (hasNeighbor) toOutline.push(idx);
      }
    }
    for (const idx of toOutline) {
      this.grid[idx] = outlineColor;
    }
  }

  public blitToCanvas(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    shadowRx = 9,
    shadowRy = 3,
    shadowX = 24,
    shadowY = FOOT_Y + 1
  ): void {
    // 1. Crisp stepped pixel-art contact shadow under feet
    if (shadowRx > 0) {
      for (let py = Math.floor(shadowY - shadowRy); py <= Math.ceil(shadowY + shadowRy); py++) {
        for (let px = Math.floor(shadowX - shadowRx); px <= Math.ceil(shadowX + shadowRx); px++) {
          const nx = (px - shadowX) / shadowRx;
          const ny = (py - shadowY) / shadowRy;
          const d = nx * nx + ny * ny;
          if (d <= 1.0) {
            ctx.fillStyle = d <= 0.45 ? ART_PALETTE.shadowCore : ART_PALETTE.shadowSoft;
            ctx.fillRect(ox + px, oy + py, 1, 1);
          }
        }
      }
    }

    // 2. Blit pixel-perfect sprite
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const col = this.grid[y * this.w + x];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

// ============================================================================
// HELPER: Draw Gothic Knight Longsword anchored directly to hand coordinate
// ============================================================================
function drawSwordInHand(
  pf: PixelFrame,
  hx: number,
  hy: number,
  angleRad: number,
  bladeLen = 14,
  smearAlpha = false
): void {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const perpX = -sin;
  const perpY = cos;

  // Pommel & leather grip behind hand
  const pomX = hx - cos * 3.5;
  const pomY = hy - sin * 3.5;
  pf.drawCapsule(pomX, pomY, hx + cos * 1.5, hy + sin * 1.5, 0.9, ART_PALETTE.leather2, ART_PALETTE.leather3);
  pf.set(pomX, pomY, ART_PALETTE.gold2);

  // Crossguard at hand
  const gx = hx + cos * 1.6;
  const gy = hy + sin * 1.6;
  pf.drawCapsule(
    gx - perpX * 3.2,
    gy - perpY * 3.2,
    gx + perpX * 3.2,
    gy + perpY * 3.2,
    0.85,
    ART_PALETTE.gold1,
    ART_PALETTE.gold3,
    ART_PALETTE.gold0
  );

  // Tapered double-edged broadsword blade
  const tipX = gx + cos * bladeLen;
  const tipY = gy + sin * bladeLen;
  pf.drawTaperedSegment(
    gx + cos * 1.2,
    gy + sin * 1.2,
    1.55,
    tipX,
    tipY,
    0.45,
    ART_PALETTE.steel3,
    ART_PALETTE.steel5,
    ART_PALETTE.steel1
  );
  // Central fuller glint
  pf.drawLine(gx + cos * 2.5, gy + sin * 2.5, tipX - cos * 2, tipY - sin * 2, ART_PALETTE.steel4);
  pf.set(tipX, tipY, ART_PALETTE.steel5);

  if (smearAlpha) {
    // Subtle motion smear pixels trailing blade edge
    for (let i = 3; i < bladeLen; i += 2) {
      const mx = gx + cos * i - perpX * 2.4;
      const my = gy + sin * i - perpY * 2.4;
      pf.set(mx, my, ART_PALETTE.steel4);
    }
  }
}

function drawKiteShield(pf: PixelFrame, cx: number, cy: number, sideView: boolean, raised = false): void {
  const w = sideView ? (raised ? 4.2 : 3.2) : 5.2;
  const h = raised ? 7.5 : 6.6;
  const pts: Array<[number, number]> = [
    [cx - w, cy - h * 0.52],
    [cx + w, cy - h * 0.52],
    [cx + w * 0.92, cy + h * 0.12],
    [cx, cy + h * 0.65],
    [cx - w * 0.92, cy + h * 0.12],
  ];
  pf.fillPolygon(pts, ART_PALETTE.steel2, (x, y, minX, maxX, minY, maxY) => {
    const border = x <= minX + 1 || x >= maxX - 1 || y <= minY + 1 || y >= maxY - 1;
    if (border) return x < cx ? ART_PALETTE.steel4 : ART_PALETTE.steel1;
    if (Math.abs(x - cx) <= 0.6 && y > minY + 1 && y < maxY - 1) return ART_PALETTE.gold2;
    if (Math.abs(y - (cy - 1)) <= 0.6 && x > minX + 1 && x < maxX - 1) return ART_PALETTE.gold2;
    return x < cx ? ART_PALETTE.steel3 : ART_PALETTE.steel1;
  });
}

// ============================================================================
// 1. NAMELESS KNIGHT SPRITESHEET (48x48, 8 cols x 12 rows = 96 frames)
// ============================================================================
type KnightDir = 'down' | 'up' | 'right';
type KnightAnim =
  | 'idle'
  | 'walk'
  | 'run'
  | 'dodge'
  | 'attack1'
  | 'attack2'
  | 'heavy'
  | 'block'
  | 'parry'
  | 'interact'
  | 'hurt'
  | 'death';

function drawKnightArmoredBody(
  pf: PixelFrame,
  dir: KnightDir,
  anim: KnightAnim,
  f: number
): { shadowRx: number; shadowY: number } {
  const P = ART_PALETTE;
  const cx = 24;

  // ---- DEATH SEQUENCE (4 cohesive frames: stagger -> kneel -> fall -> fallen) ----
  if (anim === 'death') {
    if (f === 0) {
      // Staggering back, clutching chest
      drawKnightCore(pf, 'down', {
        pelvisX: cx - 1,
        pelvisY: 31,
        torsoLeanX: -2,
        torsoBobY: 1,
        headTiltX: -2,
        lFoot: [cx - 5, FOOT_Y],
        rFoot: [cx + 4, FOOT_Y],
        lHand: [cx - 4, 24],
        rHand: [cx + 6, 28],
        capeWave: -3,
        swordAngle: 1.4,
        showShield: true,
        hurtHighlight: true,
      });
      return { shadowRx: 9, shadowY: FOOT_Y + 1 };
    }
    if (f === 1) {
      // Dropping to one knee
      drawKnightCore(pf, 'down', {
        pelvisX: cx,
        pelvisY: 35,
        torsoLeanX: 1,
        torsoBobY: 5,
        headTiltX: 1,
        lFoot: [cx - 5, FOOT_Y],
        rFoot: [cx + 5, FOOT_Y],
        lHand: [cx - 7, 34],
        rHand: [cx + 7, 35],
        capeWave: -2,
        swordAngle: 1.9,
        showShield: true,
        kneeling: true,
      });
      return { shadowRx: 10, shadowY: FOOT_Y + 1 };
    }
    if (f === 2) {
      // Pitching forward onto ground
      pf.fillPolygon(
        [
          [11, 34],
          [34, 33],
          [37, 40],
          [10, 41],
        ],
        P.cloak1,
        (x, y) => ((x + y) % 2 === 0 ? P.cloak2 : P.cloak0)
      );
      pf.drawCapsule(14, 37, 29, 34, 4.2, P.steel2, P.steel3, P.steel0);
      pf.fillEllipse(32, 33, 4.2, 3.8, P.steel2, P.steel4, P.steel0); // sallet helm
      pf.drawCapsule(13, 39, 20, 38, 2.2, P.steel1, P.steel2, P.steel0);
      drawSwordInHand(pf, 29, 38, 0.15, 13);
      return { shadowRx: 14, shadowY: FOOT_Y + 1 };
    }
    // f >= 3: Fallen knight resting in cloak, dropped blade beside gauntlet
    pf.fillPolygon(
      [
        [9, 36],
        [35, 35],
        [39, 41],
        [8, 41],
      ],
      P.cloak1,
      (x, y) => (y < 38 ? P.cloak2 : P.cloak0)
    );
    pf.drawCapsule(13, 39, 28, 37, 3.6, P.steel1, P.steel3, P.steel0); // cuirass
    pf.drawCapsule(11, 40, 17, 39, 2.1, P.steel1, P.steel2, P.steel0); // greaves
    pf.fillEllipse(32, 37, 4.0, 3.4, P.steel2, P.steel4, P.steel0); // helmet
    pf.drawLine(32, 37, 35, 37, P.outline); // visor slit
    pf.fillRect(30, 34, 3, 2, P.cloak3); // fallen plume
    // Dropped sword resting on stones
    drawSwordInHand(pf, 22, 42, -0.05, 14);
    return { shadowRx: 16, shadowY: FOOT_Y + 1 };
  }

  // ---- DODGE ROLL (4 fluid acrobatic frames: crouch -> tuck tumble -> vault -> land) ----
  if (anim === 'dodge') {
    if (f === 0) {
      // Anticipation crouch leaning forward
      drawKnightCore(pf, 'right', {
        pelvisX: cx - 1,
        pelvisY: 33,
        torsoLeanX: 4,
        torsoBobY: 3,
        headTiltX: 5,
        lFoot: [cx - 5, FOOT_Y],
        rFoot: [cx + 4, FOOT_Y],
        lHand: [cx + 4, 30],
        rHand: [cx - 4, 32],
        capeWave: -6,
        swordAngle: 2.5,
        showShield: true,
      });
      return { shadowRx: 10, shadowY: FOOT_Y + 1 };
    }
    if (f === 1 || f === 2) {
      // Compact armored tuck roll spinning forward with billowing crimson cape
      const lift = f === 1 ? -3 : -1;
      const rot = f === 1 ? 0 : 1;
      // Billowing cape trail behind roll
      pf.fillPolygon(
        [
          [7, 29 + lift],
          [20, 24 + lift],
          [19, 36 + lift],
          [6, 37 + lift],
        ],
        P.cloak2,
        (x, y) => (x < 12 ? P.cloak1 : (x + y) % 2 === 0 ? P.cloak3 : P.cloak2)
      );
      // Curled armored sphere (cuirass + pauldrons + tucked greaves + helm)
      pf.fillEllipse(cx + 1, 31 + lift, 7.5, 6.8, P.steel1, P.steel3, P.steel0);
      pf.fillEllipse(cx + (rot ? -2 : 3), 28 + lift, 4.3, 4.0, P.steel2, P.steel4, P.steel0); // helm rotating
      pf.drawCapsule(cx - 4, 33 + lift, cx + 4, 35 + lift, 2.3, P.cloak2, P.cloak3, P.cloak0); // cloak wrap
      pf.fillEllipse(cx + (rot ? 4 : -3), 33 + lift, 3.2, 2.6, P.steel2, P.steel4, P.steel0); // tucked knee/pauldron
      pf.set(cx + (rot ? -4 : 5), 28 + lift, P.gold2); // belt buckle glint
      return { shadowRx: 9, shadowY: FOOT_Y + 1 };
    }
    // f === 3: Landing lunge recovery
    drawKnightCore(pf, 'right', {
      pelvisX: cx + 1,
      pelvisY: 33,
      torsoLeanX: 3,
      torsoBobY: 2,
      headTiltX: 3,
      lFoot: [cx - 6, FOOT_Y],
      rFoot: [cx + 6, FOOT_Y],
      lHand: [cx + 7, 29],
      rHand: [cx - 1, 31],
      capeWave: -5,
      swordAngle: 0.35,
      showShield: true,
    });
    return { shadowRx: 11, shadowY: FOOT_Y + 1 };
  }

  // ---- PARRY FLASH (2 crisp counter-deflect frames) ----
  if (anim === 'parry') {
    const burst = f === 0 ? 0 : 1;
    drawKnightCore(pf, 'right', {
      pelvisX: cx - 1,
      pelvisY: 30,
      torsoLeanX: 2 + burst,
      torsoBobY: 0,
      headTiltX: 2,
      lFoot: [cx - 5, FOOT_Y],
      rFoot: [cx + 6, FOOT_Y],
      lHand: [cx + 10 + burst, 22],
      rHand: [cx - 5, 27],
      capeWave: -5 - burst * 2,
      swordAngle: -2.4,
      showShield: true,
      shieldRaised: true,
      shieldPosOverride: [cx + 9 + burst, 23],
    });
    // Golden parry ring glint off shield edge
    pf.drawLine(cx + 13, 18, cx + 16, 15, P.gold3);
    pf.drawLine(cx + 14, 23, cx + 18, 23, P.steel5);
    pf.drawLine(cx + 13, 28, cx + 16, 31, P.gold2);
    return { shadowRx: 10, shadowY: FOOT_Y + 1 };
  }

  // ---- INTERACT (2 kneeling/reaching frames for Sanctuary, Chests, Loot) ----
  if (anim === 'interact') {
    const kneelDepth = f === 0 ? 2 : 4;
    drawKnightCore(pf, 'down', {
      pelvisX: cx,
      pelvisY: 30 + kneelDepth,
      torsoLeanX: 1,
      torsoBobY: kneelDepth,
      headTiltX: 0,
      lFoot: [cx - 4, FOOT_Y],
      rFoot: [cx + 5, FOOT_Y],
      lHand: [cx - 5, 29 + kneelDepth],
      rHand: [cx + 4, 31 + kneelDepth],
      capeWave: 1,
      swordAngle: 1.5,
      showShield: true,
      kneeling: f === 1,
    });
    return { shadowRx: 10, shadowY: FOOT_Y + 1 };
  }

  // ---- HURT RECOIL (2 frames) ----
  if (anim === 'hurt') {
    const recoil = f === 0 ? -3 : -1;
    drawKnightCore(pf, 'down', {
      pelvisX: cx + recoil,
      pelvisY: 30,
      torsoLeanX: recoil,
      torsoBobY: 1,
      headTiltX: recoil,
      lFoot: [cx - 4, FOOT_Y],
      rFoot: [cx + 5, FOOT_Y],
      lHand: [cx - 8 + recoil, 24],
      rHand: [cx + 9 + recoil, 25],
      capeWave: 4,
      swordAngle: 0.7,
      showShield: true,
      hurtHighlight: f === 0,
    });
    return { shadowRx: 9, shadowY: FOOT_Y + 1 };
  }

  // ---- BLOCK STANCE (2 subtle breathing guard frames) ----
  if (anim === 'block') {
    const brace = f % 2 === 0 ? 0 : 1;
    if (dir === 'right') {
      drawKnightCore(pf, 'right', {
        pelvisX: cx - 1,
        pelvisY: 31,
        torsoLeanX: 1,
        torsoBobY: 1 + brace * 0.5,
        headTiltX: 1,
        lFoot: [cx - 5, FOOT_Y],
        rFoot: [cx + 5, FOOT_Y],
        lHand: [cx + 7, 25],
        rHand: [cx - 3, 28],
        capeWave: -2 - brace,
        swordAngle: -0.9,
        showShield: true,
        shieldRaised: true,
        shieldPosOverride: [cx + 7, 25 + brace * 0.5],
      });
    } else if (dir === 'up') {
      drawKnightCore(pf, 'up', {
        pelvisX: cx,
        pelvisY: 31,
        torsoLeanX: 0,
        torsoBobY: 1 + brace * 0.5,
        headTiltX: 0,
        lFoot: [cx - 4, FOOT_Y],
        rFoot: [cx + 4, FOOT_Y],
        lHand: [cx - 6, 22],
        rHand: [cx + 7, 26],
        capeWave: brace,
        swordAngle: -1.1,
        showShield: true,
        shieldRaised: true,
      });
    } else {
      drawKnightCore(pf, 'down', {
        pelvisX: cx,
        pelvisY: 31,
        torsoLeanX: 0,
        torsoBobY: 1 + brace * 0.5,
        headTiltX: 0,
        lFoot: [cx - 5, FOOT_Y],
        rFoot: [cx + 5, FOOT_Y],
        lHand: [cx + 1, 26],
        rHand: [cx + 8, 27],
        capeWave: brace,
        swordAngle: 1.1,
        showShield: true,
        shieldRaised: true,
        shieldPosOverride: [cx - 1, 26 + brace * 0.5],
      });
    }
    return { shadowRx: 10, shadowY: FOOT_Y + 1 };
  }

  // ---- ATTACK 1, ATTACK 2 (Combo), & HEAVY ATTACK (4 frames each: Anticipation -> Strike -> Impact -> Follow-Through) ----
  if (anim === 'attack1' || anim === 'attack2' || anim === 'heavy') {
    const isHeavy = anim === 'heavy';
    const isAlt = anim === 'attack2';

    if (dir === 'right') {
      const poses = isHeavy
        ? [
            // f0: deep overhead charge
            { lean: -3, bob: 1, rHand: [cx - 2, 14], angle: -2.15, smear: false, cape: -2, lf: -6, rf: 4 },
            // f1: downward crashing cleave
            { lean: 5, bob: 1, rHand: [cx + 10, 24], angle: 0.15, smear: true, cape: -8, lf: -7, rf: 7 },
            // f2: impact slam follow-through
            { lean: 6, bob: 3, rHand: [cx + 9, 31], angle: 0.72, smear: true, cape: -9, lf: -6, rf: 8 },
            // f3: weighty recovery
            { lean: 2, bob: 1, rHand: [cx + 6, 29], angle: 0.48, smear: false, cape: -4, lf: -5, rf: 5 },
          ]
        : isAlt
          ? [
              // Attack 2: low backhand coil -> rising upward diagonal slash
              { lean: -2, bob: 2, rHand: [cx - 4, 30], angle: 1.65, smear: false, cape: -2, lf: -5, rf: 4 },
              { lean: 4, bob: 0, rHand: [cx + 10, 22], angle: -0.35, smear: true, cape: -7, lf: -6, rf: 7 },
              { lean: 3, bob: -1, rHand: [cx + 8, 17], angle: -0.95, smear: false, cape: -6, lf: -5, rf: 6 },
              { lean: 1, bob: 0, rHand: [cx + 6, 24], angle: -0.25, smear: false, cape: -3, lf: -4, rf: 5 },
            ]
          : [
              // Attack 1: high shoulder anticipation -> crisp horizontal slash
              { lean: -2, bob: 0, rHand: [cx - 2, 18], angle: -1.75, smear: false, cape: -1, lf: -5, rf: 4 },
              { lean: 4, bob: 1, rHand: [cx + 10, 25], angle: 0.08, smear: true, cape: -7, lf: -6, rf: 7 },
              { lean: 4, bob: 1, rHand: [cx + 9, 28], angle: 0.55, smear: false, cape: -6, lf: -5, rf: 6 },
              { lean: 1, bob: 0, rHand: [cx + 6, 26], angle: 0.25, smear: false, cape: -3, lf: -4, rf: 5 },
            ];
      const p = poses[f % 4];
      drawKnightCore(pf, 'right', {
        pelvisX: cx + Math.round(p.lean * 0.35),
        pelvisY: 30 + p.bob,
        torsoLeanX: p.lean,
        torsoBobY: p.bob,
        headTiltX: Math.round(p.lean * 0.6),
        lFoot: [cx + p.lf, FOOT_Y],
        rFoot: [cx + p.rf, FOOT_Y],
        lHand: [cx + 2, 26 + p.bob],
        rHand: p.rHand as [number, number],
        capeWave: p.cape,
        swordAngle: p.angle,
        swordLen: isHeavy ? 17 : 15,
        swordSmear: p.smear,
        showShield: true,
      });
      return { shadowRx: 11, shadowY: FOOT_Y + 1 };
    }

    if (dir === 'down') {
      const poses = isHeavy
        ? [
            { lean: 0, bob: -1, rHand: [cx + 6, 13], angle: -1.4, smear: false, cape: -2 },
            { lean: 1, bob: 2, rHand: [cx + 2, 31], angle: 1.55, smear: true, cape: 4 },
            { lean: 0, bob: 3, rHand: [cx - 5, 32], angle: 2.05, smear: true, cape: 3 },
            { lean: 0, bob: 1, rHand: [cx + 5, 29], angle: 1.25, smear: false, cape: 1 },
          ]
        : isAlt
          ? [
              { lean: -2, bob: 1, rHand: [cx - 7, 26], angle: 2.4, smear: false, cape: -2 },
              { lean: 2, bob: 1, rHand: [cx + 6, 30], angle: 0.72, smear: true, cape: 3 },
              { lean: 2, bob: 0, rHand: [cx + 10, 24], angle: -0.1, smear: false, cape: 2 },
              { lean: 0, bob: 0, rHand: [cx + 7, 27], angle: 0.85, smear: false, cape: 0 },
            ]
          : [
              { lean: 2, bob: 0, rHand: [cx + 10, 19], angle: -0.75, smear: false, cape: -1 },
              { lean: 0, bob: 2, rHand: [cx + 2, 31], angle: 1.48, smear: true, cape: 3 },
              { lean: -2, bob: 1, rHand: [cx - 7, 29], angle: 2.25, smear: false, cape: 2 },
              { lean: 0, bob: 0, rHand: [cx + 5, 28], angle: 1.15, smear: false, cape: 0 },
            ];
      const p = poses[f % 4];
      drawKnightCore(pf, 'down', {
        pelvisX: cx,
        pelvisY: 30 + p.bob,
        torsoLeanX: p.lean,
        torsoBobY: p.bob,
        headTiltX: p.lean,
        lFoot: [cx - 5, FOOT_Y],
        rFoot: [cx + 5, FOOT_Y],
        lHand: [cx - 8, 25 + p.bob],
        rHand: p.rHand as [number, number],
        capeWave: p.cape,
        swordAngle: p.angle,
        swordLen: isHeavy ? 17 : 15,
        swordSmear: p.smear,
        showShield: true,
      });
      return { shadowRx: 10, shadowY: FOOT_Y + 1 };
    }

    // dir === 'up'
    const poses = isHeavy
      ? [
          { lean: 0, bob: 1, rHand: [cx + 7, 24], angle: -0.45, smear: false, cape: -2 },
          { lean: 0, bob: -1, rHand: [cx + 2, 15], angle: -1.55, smear: true, cape: 4 },
          { lean: -1, bob: 0, rHand: [cx - 6, 17], angle: -2.15, smear: true, cape: 3 },
          { lean: 0, bob: 0, rHand: [cx + 6, 22], angle: -0.9, smear: false, cape: 1 },
        ]
      : isAlt
        ? [
            { lean: -2, bob: 0, rHand: [cx - 8, 21], angle: -2.5, smear: false, cape: -2 },
            { lean: 2, bob: -1, rHand: [cx + 5, 16], angle: -1.1, smear: true, cape: 3 },
            { lean: 2, bob: 0, rHand: [cx + 9, 20], angle: -0.4, smear: false, cape: 2 },
            { lean: 0, bob: 0, rHand: [cx + 7, 23], angle: -0.8, smear: false, cape: 0 },
          ]
        : [
            { lean: 2, bob: 0, rHand: [cx + 9, 24], angle: -0.35, smear: false, cape: -1 },
            { lean: 0, bob: -1, rHand: [cx + 3, 15], angle: -1.5, smear: true, cape: 3 },
            { lean: -2, bob: 0, rHand: [cx - 7, 18], angle: -2.35, smear: false, cape: 2 },
            { lean: 0, bob: 0, rHand: [cx + 6, 22], angle: -1.0, smear: false, cape: 0 },
          ];
    const p = poses[f % 4];
    drawKnightCore(pf, 'up', {
      pelvisX: cx,
      pelvisY: 30 + p.bob,
      torsoLeanX: p.lean,
      torsoBobY: p.bob,
      headTiltX: p.lean,
      lFoot: [cx - 5, FOOT_Y],
      rFoot: [cx + 5, FOOT_Y],
      lHand: [cx - 8, 24 + p.bob],
      rHand: p.rHand as [number, number],
      capeWave: p.cape,
      swordAngle: p.angle,
      swordLen: isHeavy ? 16 : 14,
      swordSmear: p.smear,
      showShield: true,
    });
    return { shadowRx: 10, shadowY: FOOT_Y + 1 };
  }

  // ---- IDLE / WALK / RUN (4-frame continuous natural cycles with grounded feet) ----
  const phase = f % 4;
  if (anim === 'idle') {
    const breath = phase === 1 || phase === 2 ? 0.8 : 0;
    const capeSway = phase === 1 ? 1.5 : phase === 3 ? -1.2 : 0;
    drawKnightCore(pf, dir, {
      pelvisX: cx,
      pelvisY: 30,
      torsoLeanX: 0,
      torsoBobY: breath,
      headTiltX: 0,
      lFoot: dir === 'right' ? [cx - 3, FOOT_Y] : [cx - 4, FOOT_Y],
      rFoot: dir === 'right' ? [cx + 3, FOOT_Y] : [cx + 4, FOOT_Y],
      lHand: dir === 'right' ? [cx + 4, 27 + breath] : [cx - 7, 26 + breath],
      rHand: dir === 'right' ? [cx + 5, 27 + breath] : [cx + 7, 26 + breath],
      capeWave: capeSway,
      swordAngle: dir === 'right' ? 0.25 : dir === 'up' ? -0.95 : 1.15,
      showShield: true,
    });
    return { shadowRx: 9, shadowY: FOOT_Y + 1 };
  }

  // Walk / Run cycle
  const isRun = anim === 'run';
  const bobTable = isRun ? [-1.5, 1.0, -1.5, 1.0] : [-1.0, 0.5, -1.0, 0.5];
  const bob = bobTable[phase];

  if (dir === 'right') {
    const stride = isRun ? 6.5 : 4.2;
    const legA = [stride, 0, -stride, 0][phase];
    const liftA = [0, -2.2, 0, 0][phase];
    const liftB = [0, 0, 0, -2.2][phase];
    const armSwing = [2.5, 0, -2.5, 0][phase];

    drawKnightCore(pf, 'right', {
      pelvisX: cx,
      pelvisY: 30 + bob * 0.5,
      torsoLeanX: isRun ? 3.2 : 1.2,
      torsoBobY: bob,
      headTiltX: isRun ? 2.5 : 1,
      lFoot: [cx - legA, FOOT_Y + liftB],
      rFoot: [cx + legA, FOOT_Y + liftA],
      lHand: [cx + 4 - armSwing * 0.5, 26 + bob],
      rHand: [cx + 5 + armSwing, 26 + bob],
      capeWave: isRun ? -6 - (phase % 2) * 2.5 : -3 - (phase % 2) * 1.5,
      swordAngle: isRun ? 0.45 + armSwing * 0.05 : 0.28 + armSwing * 0.04,
      showShield: true,
    });
    return { shadowRx: isRun ? 10 : 9, shadowY: FOOT_Y + 1 };
  }

  // Up / Down walk & run
  const stepL = [0, -2.0, 0, 0.4][phase];
  const stepR = [0, 0.4, 0, -2.0][phase];
  const armL = [0, 1.8, 0, -1.5][phase];
  const armR = [0, -1.5, 0, 1.8][phase];
  const spread = isRun ? 5 : 4;

  drawKnightCore(pf, dir, {
    pelvisX: cx,
    pelvisY: 30 + bob * 0.4,
    torsoLeanX: phase === 1 ? -0.6 : phase === 3 ? 0.6 : 0,
    torsoBobY: bob,
    headTiltX: 0,
    lFoot: [cx - spread, FOOT_Y + stepL],
    rFoot: [cx + spread, FOOT_Y + stepR],
    lHand: [cx - 7, 26 + bob + armL],
    rHand: [cx + 7, 26 + bob + armR],
    capeWave: (phase === 1 ? 2.5 : phase === 3 ? -2.5 : 0) * (isRun ? 1.5 : 1),
    swordAngle: dir === 'up' ? -1.0 + armR * 0.08 : 1.15 + armR * 0.08,
    showShield: true,
  });
  return { shadowRx: 9, shadowY: FOOT_Y + 1 };
}

interface KnightPoseSpec {
  pelvisX: number;
  pelvisY: number;
  torsoLeanX: number;
  torsoBobY: number;
  headTiltX: number;
  lFoot: [number, number];
  rFoot: [number, number];
  lHand: [number, number];
  rHand: [number, number];
  capeWave: number;
  swordAngle: number;
  swordLen?: number;
  swordSmear?: boolean;
  showShield?: boolean;
  shieldRaised?: boolean;
  shieldPosOverride?: [number, number];
  kneeling?: boolean;
  hurtHighlight?: boolean;
}

/**
 * Draws the connected anatomical gothic knight from back-to-front so every part
 * (cape, legs, tassets, torso, pauldrons, articulated arms, helmet, weapon, shield)
 * merges cleanly under a single pixel-perfect silhouette outline.
 */
function drawKnightCore(pf: PixelFrame, dir: KnightDir, p: KnightPoseSpec): void {
  const P = ART_PALETTE;
  const sMain = p.hurtHighlight ? P.steel4 : P.steel2;
  const sLight = p.hurtHighlight ? P.steel5 : P.steel4;
  const sDark = p.hurtHighlight ? P.cloak3 : P.steel0;
  const sMid = p.hurtHighlight ? P.steel3 : P.steel1;

  const chestX = p.pelvisX + p.torsoLeanX * 0.6;
  const chestY = p.pelvisY - 8 + p.torsoBobY * 0.6;
  const shoulderY = chestY - 2.5;
  const headX = chestX + p.headTiltX * 0.45;
  const headY = shoulderY - 5.5;

  const lHipX = dir === 'right' ? p.pelvisX - 1.5 : p.pelvisX - 3.2;
  const rHipX = dir === 'right' ? p.pelvisX + 1.5 : p.pelvisX + 3.2;
  const lShoulderX = dir === 'right' ? chestX - 1.5 : chestX - 5.2;
  const rShoulderX = dir === 'right' ? chestX + 2.5 : chestX + 5.2;

  // 1. BACK LAYER: Cloak behind body (down & right views)
  if (dir === 'down') {
    const hemY = Math.min(FOOT_Y - 2, p.pelvisY + 8);
    pf.fillPolygon(
      [
        [chestX - 6, shoulderY],
        [chestX + 6, shoulderY],
        [p.pelvisX + 8 + p.capeWave * 0.4, hemY],
        [p.pelvisX + p.capeWave * 0.2, hemY + 1],
        [p.pelvisX - 8 + p.capeWave * 0.4, hemY],
      ],
      P.cloak1,
      (x, y) => (y > hemY - 2 ? P.cloak0 : (x + y) % 3 === 0 ? P.cloak0 : P.cloak1)
    );
  } else if (dir === 'right') {
    const hemX = p.pelvisX - 7 + p.capeWave;
    const hemY = Math.min(FOOT_Y - 2, p.pelvisY + 7);
    pf.fillPolygon(
      [
        [chestX - 2, shoulderY - 1],
        [chestX - 5, shoulderY + 1],
        [hemX - 3, hemY - 1],
        [hemX + 2, hemY + 1],
        [p.pelvisX - 1, p.pelvisY + 3],
      ],
      P.cloak2,
      (x, y, minX, maxX) => {
        const t = (x - minX) / Math.max(1, maxX - minX);
        if (t < 0.35) return (x + y) % 2 === 0 ? P.cloak1 : P.cloak0;
        if (t > 0.72) return P.cloak3;
        return P.cloak2;
      }
    );
  }

  // In 'up' view, draw sword & shield behind cloak if pointing forward
  if (dir === 'up') {
    const rElbowX = (rShoulderX + p.rHand[0]) * 0.5 + 1.5;
    const rElbowY = (shoulderY + p.rHand[1]) * 0.5 + 1;
    pf.drawCapsule(rShoulderX, shoulderY, rElbowX, rElbowY, 2.0, sMid, sMain, sDark);
    pf.drawCapsule(rElbowX, rElbowY, p.rHand[0], p.rHand[1], 1.7, sMain, sLight, sDark);
    drawSwordInHand(pf, p.rHand[0], p.rHand[1], p.swordAngle, p.swordLen ?? 14, p.swordSmear);

    if (p.showShield) {
      drawKiteShield(pf, p.lHand[0] - 1, p.lHand[1], false, p.shieldRaised);
    }
  }

  // 2. CONNECTED ARTICULATED LEGS (Hip -> Knee -> Greave -> Sabaton Foot)
  const drawLeg = (
    hipX: number,
    hipY: number,
    footX: number,
    footY: number,
    isBackLeg: boolean
  ) => {
    const kneeBend = dir === 'right' ? 2.2 : 0;
    const kneeX = (hipX + footX) * 0.5 + kneeBend;
    const kneeY = p.kneeling ? footY - 1.5 : (hipY + footY) * 0.5 - 0.5;
    const thighCol = isBackLeg ? P.steel0 : sMid;
    const greaveCol = isBackLeg ? P.steel1 : sMain;
    const hiCol = isBackLeg ? P.steel2 : sLight;

    // Armored cuisse (thigh)
    pf.drawCapsule(hipX, hipY, kneeX, kneeY, 2.1, thighCol, greaveCol, P.steel0);
    // Poleyn (knee cop)
    pf.fillEllipse(kneeX, kneeY, 2.0, 1.8, greaveCol, hiCol, P.steel0);
    // Greave (shin)
    pf.drawCapsule(kneeX, kneeY, footX, footY - 1.5, 1.9, greaveCol, hiCol, P.steel0);
    // Sabaton boot grounded cleanly at footY
    pf.fillEllipse(
      footX + (dir === 'right' ? 1.2 : 0),
      footY - 0.5,
      dir === 'right' ? 2.6 : 2.1,
      1.4,
      P.steel1,
      P.steel3,
      P.steel0
    );
  };

  if (dir === 'right') {
    // Far leg first, near leg in front
    drawLeg(lHipX, p.pelvisY, p.lFoot[0], p.lFoot[1], true);
    drawLeg(rHipX, p.pelvisY, p.rFoot[0], p.rFoot[1], false);
  } else {
    drawLeg(lHipX, p.pelvisY, p.lFoot[0], p.lFoot[1], false);
    drawLeg(rHipX, p.pelvisY, p.rFoot[0], p.rFoot[1], false);
  }

  // 3. ARMORED TORSO, WAIST TASSETS & BELT (connected pelvis -> chest -> gorget)
  if (dir !== 'up') {
    // Tassets / armored skirt covering hip joint seamlessly
    pf.fillPolygon(
      [
        [p.pelvisX - 5, p.pelvisY - 2],
        [p.pelvisX + 5, p.pelvisY - 2],
        [p.pelvisX + 5.8, p.pelvisY + 3.2],
        [p.pelvisX, p.pelvisY + 4.0],
        [p.pelvisX - 5.8, p.pelvisY + 3.2],
      ],
      P.cloak1,
      (x, y) => (Math.abs(x - p.pelvisX) <= 1.2 ? P.cloak2 : y > p.pelvisY + 1 ? P.steel1 : P.steel2)
    );

    // Sculpted Gothic Cuirass (tapered chest wider at shoulders, narrower at waist)
    const chestW = dir === 'right' ? 4.4 : 5.6;
    const waistW = dir === 'right' ? 3.5 : 4.2;
    pf.fillPolygon(
      [
        [chestX - chestW, shoulderY - 0.5],
        [chestX + chestW, shoulderY - 0.5],
        [p.pelvisX + waistW, p.pelvisY - 1.5],
        [p.pelvisX - waistW, p.pelvisY - 1.5],
      ],
      sMain,
      (x, y, minX, maxX, minY, maxY) => {
        const nx = (x - minX) / Math.max(1, maxX - minX);
        const ny = (y - minY) / Math.max(1, maxY - minY);
        if (ny > 0.78) return P.leather2; // leather sword belt
        if (nx < 0.35 && ny < 0.55) return sLight; // chestplate moonlight ridge
        if (nx > 0.72) return sDark; // right shadow curve
        return ny < 0.45 ? P.steel3 : sMid;
      }
    );
    // Belt buckle & surcoat crest detail
    pf.fillRect(p.pelvisX - 1, p.pelvisY - 3, 2, 2, P.gold2);
    pf.set(p.pelvisX, p.pelvisY - 3, P.gold3);
    // Gorget / armored neck collar bridging torso to helmet cleanly
    pf.fillEllipse(chestX, shoulderY - 1.2, 3.6, 1.8, P.steel1, P.steel3, P.steel0);
  }

  // 4. BACK ARM / OFF-HAND SHIELD (for right view, off-hand is behind/beside)
  if (dir === 'right' && p.showShield && !p.shieldRaised) {
    drawKiteShield(pf, p.lHand[0] + 1, p.lHand[1], true, false);
  }

  // 5. PAULDRONS & CONNECTED ARMS
  if (dir !== 'up') {
    // Left arm & pauldron (shield side)
    if (dir === 'down') {
      const lElbowX = (lShoulderX + p.lHand[0]) * 0.5 - 1.2;
      const lElbowY = (shoulderY + p.lHand[1]) * 0.5 + 1;
      pf.drawCapsule(lShoulderX, shoulderY, lElbowX, lElbowY, 2.0, sMid, sMain, sDark);
      pf.drawCapsule(lElbowX, lElbowY, p.lHand[0], p.lHand[1], 1.7, sMain, sLight, sDark);
      pf.fillEllipse(lShoulderX - 0.5, shoulderY, 2.9, 2.5, sMain, sLight, sDark);
      // Crimson mantle clasp across left shoulder
      pf.drawCapsule(chestX - 4, shoulderY - 1, chestX + 4, shoulderY + 1, 1.2, P.cloak2, P.cloak3, P.cloak0);
    }

    // Right arm (sword arm: shoulder -> elbow -> gauntlet)
    const rElbowX = (rShoulderX + p.rHand[0]) * 0.5 + (dir === 'right' ? -1.2 : 1.4);
    const rElbowY = (shoulderY + p.rHand[1]) * 0.5 + 1.2;
    pf.drawCapsule(rShoulderX, shoulderY, rElbowX, rElbowY, 2.0, sMid, sMain, sDark);
    pf.drawCapsule(rElbowX, rElbowY, p.rHand[0], p.rHand[1], 1.7, sMain, sLight, sDark);
    pf.fillEllipse(p.rHand[0], p.rHand[1], 1.8, 1.7, P.steel2, P.steel4, P.steel0); // articulated gauntlet
    // Near pauldron dome
    pf.fillEllipse(rShoulderX + (dir === 'right' ? -0.8 : 0.6), shoulderY, 3.1, 2.6, sMain, sLight, sDark);
    pf.set(rShoulderX, shoulderY - 1, P.steel5); // specular rivet
  }

  // 6. FULL FLOWING CRIMSON CLOAK OVER BACK (in 'up' view)
  if (dir === 'up') {
    const hemY = Math.min(FOOT_Y - 2, p.pelvisY + 8);
    // Shoulders & pauldrons peeking above cloak mantle
    pf.fillEllipse(lShoulderX, shoulderY, 3.0, 2.4, sMain, sLight, sDark);
    pf.fillEllipse(rShoulderX, shoulderY, 3.0, 2.4, sMain, sLight, sDark);
    pf.fillPolygon(
      [
        [chestX - 6.2, shoulderY - 0.5],
        [chestX + 6.2, shoulderY - 0.5],
        [p.pelvisX + 7.5 + p.capeWave * 0.6, hemY],
        [p.pelvisX + 2.5 + p.capeWave * 0.4, hemY - 2],
        [p.pelvisX - 1.5 + p.capeWave * 0.4, hemY + 1],
        [p.pelvisX - 7.5 + p.capeWave * 0.6, hemY],
      ],
      P.cloak2,
      (x, y) => {
        const fold = Math.sin((x - chestX + p.capeWave * 0.3) * 0.75);
        if (y > hemY - 2) return P.cloak0;
        if (fold > 0.4) return P.cloak3;
        if (fold < -0.35) return P.cloak1;
        return P.cloak2;
      }
    );
    // Mantle collar trim
    pf.drawCapsule(chestX - 5, shoulderY, chestX + 5, shoulderY, 1.3, P.cloak3, P.cloak4, P.cloak1);
  }

  // 7. GOTHIC ARMET / SALLET HELMET (connected via gorget, never floating!)
  pf.drawCapsule(chestX, shoulderY - 1, headX, headY + 2, 2.6, P.steel1, P.steel2, P.steel0);
  // Cranium dome
  pf.fillEllipse(headX, headY, 4.4, 4.6, sMain, sLight, sDark);
  // Pointed visor beak / faceplate
  if (dir === 'right') {
    pf.fillPolygon(
      [
        [headX + 1, headY - 2.5],
        [headX + 5.6, headY + 0.5],
        [headX + 3.8, headY + 3.6],
        [headX - 1, headY + 3.4],
      ],
      sMain,
      (_x, y) => (y < headY ? P.steel4 : P.steel2)
    );
    // Crisp dark visor eye-slit + breath holes
    pf.drawLine(headX + 1.5, headY - 0.2, headX + 4.8, headY + 0.2, P.outline);
    pf.set(headX + 3.5, headY + 1.8, P.steel0);
    // Flowing dark crimson crest plume sweeping back
    pf.drawTaperedSegment(
      headX - 1,
      headY - 4.2,
      1.6,
      headX - 6 + p.capeWave * 0.25,
      headY - 1.5,
      0.8,
      P.cloak2,
      P.cloak4,
      P.cloak0
    );
  } else if (dir === 'down') {
    // Chin guard + center ridge
    pf.fillEllipse(headX, headY + 2.2, 3.6, 2.3, sMid, sMain, sDark);
    pf.drawLine(headX, headY - 4, headX, headY + 3, P.steel4);
    // Gothic T-visor slit
    pf.drawLine(headX - 2.8, headY - 0.2, headX + 2.8, headY - 0.2, P.outline);
    pf.drawLine(headX, headY, headX, headY + 2.2, P.outline);
    // Subtle dark crest plume atop helm
    pf.drawTaperedSegment(headX, headY - 4.6, 1.5, headX + p.capeWave * 0.15, headY - 6.8, 0.7, P.cloak2, P.cloak4, P.cloak0);
  } else {
    // Back of sallet helm with neck tail guard
    pf.fillEllipse(headX, headY + 2.5, 4.2, 2.0, sMid, sMain, sDark);
    pf.drawTaperedSegment(headX, headY - 4.2, 1.7, headX + p.capeWave * 0.2, headY + 0.5, 0.9, P.cloak2, P.cloak3, P.cloak0);
  }

  // 8. FOREGROUND WEAPON & SHIELD (strictly anchored in gauntlet)
  if (dir !== 'up') {
    drawSwordInHand(pf, p.rHand[0], p.rHand[1], p.swordAngle, p.swordLen ?? 15, p.swordSmear);
    if (p.showShield) {
      const shPos = p.shieldPosOverride ?? (dir === 'down' ? [p.lHand[0] - 0.8, p.lHand[1] + 0.5] : [p.lHand[0] + 1, p.lHand[1]]);
      if (dir === 'down' || p.shieldRaised) {
        drawKiteShield(pf, shPos[0], shPos[1], dir === 'right', p.shieldRaised);
      }
    }
  }
}

// ============================================================================
// 2. SKELETON WARRIOR SPRITESHEET (48x48, 8 cols x 3 rows = 24 frames)
// Row 0: idle (0-3), walk (4-7)
// Row 1: windup (8-11), attack (12-15)
// Row 2: hurt (16-18), death (19-23)
// ============================================================================
function drawSkeletonFrame(
  pf: PixelFrame,
  pose: 'idle' | 'walk' | 'windup' | 'attack' | 'hurt' | 'death',
  f: number
): { shadowRx: number } {
  const P = ART_PALETTE;
  const cx = 24;

  if (pose === 'death') {
    if (f === 0) {
      // Cracking spine stagger
      drawSkeletonPose(pf, { bob: 1, lean: -2, stride: 0, armAngle: 1.2, eyeHot: false, hurt: true });
      return { shadowRx: 8 };
    }
    if (f === 1) {
      // Collapsing to knees
      drawSkeletonPose(pf, { bob: 6, lean: 2, stride: 0, armAngle: 1.7, eyeHot: false, hurt: false });
      return { shadowRx: 10 };
    }
    if (f === 2) {
      // Falling apart
      pf.fillPolygon([[13, 35], [34, 34], [36, 41], [11, 41]], P.shroud0);
      pf.drawCapsule(16, 36, 26, 37, 2.2, P.bone2, P.bone3, P.bone0);
      pf.fillEllipse(29, 34, 3.6, 3.4, P.bone3, P.bone4, P.bone1);
      pf.set(28, 34, P.outline);
      pf.set(31, 34, P.outline);
      return { shadowRx: 12 };
    }
    // f === 3 or 4: Scattered bone pile, skull, tattered shroud & rusted blade
    const settle = f === 4 ? 1 : 0;
    pf.fillPolygon([[11, 37 + settle], [36, 37 + settle], [38, 41], [10, 41]], P.shroud0, (x, y) =>
      (x + y) % 2 === 0 ? P.shroud1 : P.shroud0
    );
    pf.drawCapsule(14, 39, 22, 38 + settle, 1.3, P.bone2, P.bone3, P.bone0);
    pf.drawCapsule(24, 40, 33, 39, 1.1, P.bone1, P.bone2, P.bone0);
    pf.fillEllipse(18, 37 + settle, 3.6, 3.1, P.bone2, P.bone4, P.bone0); // skull resting on ground
    pf.set(17, 37 + settle, P.outline);
    pf.set(19, 37 + settle, P.outline);
    // Rusted falchion resting on stones
    pf.drawLine(25, 41, 37, 40, P.steel2);
    pf.drawLine(26, 40, 35, 39, P.steel3);
    return { shadowRx: 14 };
  }

  if (pose === 'hurt') {
    drawSkeletonPose(pf, {
      bob: f === 0 ? 1 : 0,
      lean: f === 0 ? -3.5 : -1.5,
      stride: 0,
      armAngle: 0.7,
      eyeHot: false,
      hurt: f === 0,
    });
    return { shadowRx: 8 };
  }

  if (pose === 'windup') {
    // Progressive raising of notched falchion high overhead + flaring ember eyes
    const lift = [-0.6, -1.25, -1.85, -2.15][f % 4];
    drawSkeletonPose(pf, {
      bob: f >= 2 ? -1 : 0,
      lean: -1 - f * 0.7,
      stride: -1,
      armAngle: lift,
      eyeHot: true,
      hurt: false,
      windupGleam: f >= 2,
    });
    return { shadowRx: 9 };
  }

  if (pose === 'attack') {
    const sweep = [-0.4, 0.35, 0.95, 1.15][f % 4];
    drawSkeletonPose(pf, {
      bob: f === 1 ? 1 : 0,
      lean: [4, 5, 3, 1][f % 4],
      stride: [3, 4, 2, 1][f % 4],
      armAngle: sweep,
      eyeHot: true,
      hurt: false,
      smear: f === 0 || f === 1,
    });
    return { shadowRx: 10 };
  }

  if (pose === 'walk') {
    const phase = f % 4;
    const stride = [4, 0, -4, 0][phase];
    const bob = [-1, 0.5, -1, 0.5][phase];
    drawSkeletonPose(pf, {
      bob,
      lean: 1.5,
      stride,
      armAngle: 0.55 + stride * 0.06,
      eyeHot: false,
      hurt: false,
    });
    return { shadowRx: 9 };
  }

  // Idle (4-frame eerie hunched breathing)
  const breath = [0, 0.8, 1.0, 0.4][f % 4];
  drawSkeletonPose(pf, {
    bob: breath,
    lean: 0.8,
    stride: 0,
    armAngle: 0.75 + breath * 0.06,
    eyeHot: false,
    hurt: false,
  });
  return { shadowRx: 8 };
}

function drawSkeletonPose(
  pf: PixelFrame,
  cfg: {
    bob: number;
    lean: number;
    stride: number;
    armAngle: number;
    eyeHot: boolean;
    hurt: boolean;
    windupGleam?: boolean;
    smear?: boolean;
  }
): void {
  const P = ART_PALETTE;
  const cx = 24;
  const pelvisX = cx;
  const pelvisY = 30 + cfg.bob * 0.4;
  const chestX = pelvisX + cfg.lean * 0.7;
  const chestY = pelvisY - 8 + cfg.bob * 0.6;
  const headX = chestX + 1.2 + cfg.lean * 0.3;
  const headY = chestY - 6.5;

  const bMain = cfg.hurt ? P.bone4 : P.bone2;
  const bLight = P.bone4;
  const bDark = P.bone0;

  // Tattered funeral grave-shroud behind legs
  pf.fillPolygon(
    [
      [chestX - 4, chestY - 1],
      [chestX + 4, chestY - 1],
      [pelvisX + 5 - cfg.lean * 0.5, pelvisY + 8],
      [pelvisX - 6 - cfg.lean * 0.5, pelvisY + 7],
    ],
    P.shroud1,
    (x, y) => ((x + y) % 2 === 0 ? P.shroud0 : P.shroud1)
  );

  // Articulated skeletal legs (femur -> knee -> tibia -> bony foot)
  const drawBoneLeg = (hx: number, fx: number, back: boolean) => {
    const kx = (hx + fx) * 0.5 + 1.4;
    const ky = (pelvisY + FOOT_Y) * 0.5;
    const col = back ? P.bone1 : bMain;
    pf.drawCapsule(hx, pelvisY, kx, ky, 1.25, col, P.bone3, bDark);
    pf.fillEllipse(kx, ky, 1.4, 1.3, P.bone3, bLight, bDark);
    pf.drawCapsule(kx, ky, fx, FOOT_Y - 1, 1.15, col, P.bone3, bDark);
    pf.fillEllipse(fx + 1, FOOT_Y - 0.5, 2.0, 1.0, col, P.bone3, bDark);
  };
  drawBoneLeg(pelvisX - 1.5, cx - cfg.stride - 2, true);
  drawBoneLeg(pelvisX + 1.5, cx + cfg.stride + 2, false);

  // Pelvis + Spine + Exposed Ribcage & Rusted Half-Cuirass
  pf.fillEllipse(pelvisX, pelvisY, 3.4, 1.8, bMain, P.bone3, bDark);
  pf.drawCapsule(pelvisX, pelvisY, chestX, chestY - 1, 1.4, P.bone1, bMain, bDark);
  // Rusted tattered armor vest & ribs
  pf.fillEllipse(chestX, chestY, 4.2, 4.6, P.shroud2, P.steel2, P.shroud0);
  // Distinct curved ribs
  for (let r = -2; r <= 2; r += 2) {
    pf.drawLine(chestX - 2.5, chestY + r, chestX + 3.2, chestY + r, bMain);
    pf.set(chestX + 1, chestY + r, bLight);
  }
  // Rusted shoulder pauldron
  pf.fillEllipse(chestX - 3.5, chestY - 2.5, 2.6, 2.2, P.steel1, P.steel3, P.steel0);

  // Off-hand cracked wooden buckler
  const shX = chestX - 5;
  const shY = chestY + 3;
  pf.drawCapsule(chestX - 3, chestY - 2, shX, shY, 1.1, P.bone1, bMain, bDark);
  pf.fillEllipse(shX, shY, 3.2, 4.2, P.leather2, P.leather3, P.leather0);
  pf.fillEllipse(shX, shY, 1.3, 1.5, P.steel2, P.steel3, P.steel0);

  // Anatomical Skull (cranium + cheekbones + jaw + glowing hollow eye sockets)
  pf.drawCapsule(chestX, chestY - 3, headX, headY + 2, 1.3, P.bone1, bMain, bDark);
  pf.fillEllipse(headX, headY - 0.5, 3.8, 3.6, bMain, bLight, bDark);
  pf.fillEllipse(headX + 1.2, headY + 2.4, 2.4, 1.8, P.bone2, P.bone3, P.bone0); // jaw
  // Deep eye sockets + ember eyes
  const eyeCol = cfg.eyeHot ? P.ember3 : P.crimsonEye;
  pf.fillRect(headX, headY - 1, 2, 2, P.outline);
  pf.fillRect(headX + 3, headY - 1, 2, 2, P.outline);
  pf.set(headX + 1, headY, eyeCol);
  pf.set(headX + 3, headY, eyeCol);
  // Nasal cavity & teeth line
  pf.set(headX + 2, headY + 1, P.outline);
  pf.set(headX + 1, headY + 3, P.outline);
  pf.set(headX + 3, headY + 3, P.outline);

  // Weapon Arm anchored to shoulder -> elbow -> hand gripping curved rusted falchion
  const rShX = chestX + 3.2;
  const rShY = chestY - 2;
  const handX = rShX + Math.cos(cfg.armAngle) * 6.5;
  const handY = rShY + Math.sin(cfg.armAngle) * 6.5;
  const elbX = (rShX + handX) * 0.5 - 1;
  const elbY = (rShY + handY) * 0.5 + 1.5;
  pf.drawCapsule(rShX, rShY, elbX, elbY, 1.2, bMain, bLight, bDark);
  pf.drawCapsule(elbX, elbY, handX, handY, 1.1, bMain, bLight, bDark);

  // Curved notched falchion blade
  const cos = Math.cos(cfg.armAngle);
  const sin = Math.sin(cfg.armAngle);
  const tipX = handX + cos * 13;
  const tipY = handY + sin * 13;
  pf.drawTaperedSegment(handX, handY, 1.4, tipX, tipY, 0.7, P.steel2, P.steel4, P.steel0);
  if (cfg.windupGleam) {
    pf.fillEllipse(tipX, tipY, 2.0, 2.0, P.ember2, P.ember3, P.ember0);
  }
  if (cfg.smear) {
    pf.drawLine(handX + cos * 4 - sin * 2.5, handY + sin * 4 + cos * 2.5, tipX - sin * 3, tipY + cos * 3, P.ember2);
  }
}

// ============================================================================
// 3. CORRUPTED WOLF SPRITESHEET (48x48, 8 cols x 3 rows = 24 frames)
// Row 0: idle (0-3), run (4-7)
// Row 1: windup (8-11), lunge (12-15)
// Row 2: hurt (16-18), death (19-23)
// ============================================================================
function drawWolfFrame(
  pf: PixelFrame,
  pose: 'idle' | 'run' | 'windup' | 'lunge' | 'hurt' | 'death',
  f: number
): { shadowRx: number } {
  const P = ART_PALETTE;
  const cx = 24;

  if (pose === 'death') {
    if (f <= 1) {
      drawWolfPose(pf, { bodyY: 31 + f * 3, pitch: 2, strideA: -2, strideB: 2, jawOpen: true, eyeHot: false, hurt: f === 0 });
      return { shadowRx: 12 };
    }
    // Collapsed dark-pelt wolf carcass with exposed pale ribs
    const drop = f >= 3 ? 1 : 0;
    pf.fillEllipse(cx - 1, 37 + drop, 12.5, 4.4, P.fur1, P.fur2, P.fur0);
    pf.fillEllipse(cx + 9, 38 + drop, 4.5, 3.0, P.fur2, P.fur3, P.fur0); // head on ground
    pf.drawCapsule(cx - 14, 38 + drop, cx - 9, 37 + drop, 1.8, P.fur1, P.fur2, P.fur0); // limp tail
    // Exposed bone ribs
    pf.drawLine(cx - 3, 36 + drop, cx - 2, 39 + drop, P.bone2);
    pf.drawLine(cx, 36 + drop, cx + 1, 39 + drop, P.bone2);
    pf.drawLine(cx + 3, 36 + drop, cx + 4, 39 + drop, P.bone2);
    return { shadowRx: 15 };
  }

  if (pose === 'hurt') {
    drawWolfPose(pf, {
      bodyY: 28,
      pitch: -3,
      strideA: -3,
      strideB: 3,
      jawOpen: true,
      eyeHot: false,
      hurt: f === 0,
    });
    return { shadowRx: 12 };
  }

  if (pose === 'windup') {
    // Low predatory crouch coiling muscles, bared fangs, glowing eyes
    const crouch = [1.5, 3.0, 4.0, 4.5][f % 4];
    drawWolfPose(pf, {
      bodyY: 29 + crouch,
      pitch: 2.5,
      strideA: -4,
      strideB: 4,
      jawOpen: f >= 1,
      eyeHot: true,
      hurt: false,
      bristle: true,
    });
    return { shadowRx: 13 };
  }

  if (pose === 'lunge') {
    // Dynamic airborne leap -> mid-air bite -> landing
    const arcY = [-4.5, -5.5, -1.5, 1.5][f % 4];
    const stretch = [7, 8, 5, 2][f % 4];
    drawWolfPose(pf, {
      bodyY: 28 + arcY,
      pitch: [-2.5, 0, 2.5, 1][f % 4],
      strideA: stretch,
      strideB: -stretch,
      jawOpen: f <= 2,
      eyeHot: true,
      hurt: false,
      bristle: true,
    });
    return { shadowRx: f <= 1 ? 10 : 13 };
  }

  if (pose === 'run') {
    // Full 4-frame quadrupedal gallop: gather -> extend -> airborne -> plant
    const phase = f % 4;
    const bY = [29, 27, 26, 29][phase];
    const sA = [-5, 5, 6.5, -2][phase];
    const sB = [5, -5, -6, 2][phase];
    drawWolfPose(pf, {
      bodyY: bY,
      pitch: [1, -1.5, -1, 1.5][phase],
      strideA: sA,
      strideB: sB,
      jawOpen: phase === 1 || phase === 2,
      eyeHot: false,
      hurt: false,
      bristle: true,
    });
    return { shadowRx: 12 };
  }

  // Idle (4-frame breathing & prowling)
  const breath = [0, 0.8, 1.0, 0.4][f % 4];
  drawWolfPose(pf, {
    bodyY: 29 + breath,
    pitch: 0,
    strideA: 0,
    strideB: 0,
    jawOpen: f === 2,
    eyeHot: false,
    hurt: false,
    tailWag: f === 1 ? -2 : f === 3 ? 2 : 0,
  });
  return { shadowRx: 12 };
}

function drawWolfPose(
  pf: PixelFrame,
  cfg: {
    bodyY: number;
    pitch: number;
    strideA: number;
    strideB: number;
    jawOpen: boolean;
    eyeHot: boolean;
    hurt: boolean;
    bristle?: boolean;
    tailWag?: number;
  }
): void {
  const P = ART_PALETTE;
  const cx = 23;
  const hipX = cx - 8;
  const hipY = cfg.bodyY + 1 - cfg.pitch * 0.4;
  const shX = cx + 6;
  const shY = cfg.bodyY - 1 + cfg.pitch * 0.4;

  const fMain = cfg.hurt ? P.bone3 : P.fur2;
  const fLight = cfg.hurt ? P.bone4 : P.fur3;
  const fDark = cfg.hurt ? P.bone1 : P.fur0;
  const fMid = cfg.hurt ? P.bone2 : P.fur1;

  // Bushy tattered tail connected to rump
  const tailY = hipY - 2 + (cfg.tailWag ?? 0);
  pf.drawTaperedSegment(hipX - 1, hipY - 1, 2.4, hipX - 10, tailY - 2, 1.1, fMid, fLight, fDark);

  // Far legs (back-left & front-left)
  const drawCanineLeg = (topX: number, topY: number, stride: number, isHind: boolean, far: boolean) => {
    const col = far ? P.fur0 : fMid;
    const hi = far ? P.fur1 : fMain;
    const pawX = topX + stride;
    const pawY = Math.min(FOOT_Y, topY + 12 - Math.abs(stride) * 0.35);
    const jointX = (topX + pawX) * 0.5 + (isHind ? -2.2 : 1.5);
    const jointY = (topY + pawY) * 0.5;
    pf.drawCapsule(topX, topY, jointX, jointY, isHind ? 2.1 : 1.7, col, hi, P.fur0);
    pf.drawCapsule(jointX, jointY, pawX, pawY - 1, 1.4, col, hi, P.fur0);
    pf.fillEllipse(pawX + 1, pawY - 0.5, 2.0, 1.1, col, hi, P.fur0);
  };

  drawCanineLeg(hipX + 1, hipY + 1, -cfg.strideB * 0.7, true, true);
  drawCanineLeg(shX - 1, shY + 1, -cfg.strideA * 0.7, false, true);

  // Muscular lupine torso (arched haunches -> narrow waist -> broad deep chest)
  pf.drawTaperedSegment(hipX, hipY, 4.0, shX, shY, 5.2, fMid, fMain, fDark);
  pf.fillEllipse(shX, shY - 0.5, 5.2, 4.8, fMain, fLight, fDark); // deep ruffed chest
  pf.fillEllipse(hipX, hipY, 4.2, 3.8, fMid, fMain, fDark);

  // Jagged corrupted fur hackles along spine
  if (cfg.bristle) {
    for (let i = -5; i <= 5; i += 3) {
      pf.drawLine(cx + i, cfg.bodyY - 4, cx + i - 2, cfg.bodyY - 6.5, fLight);
    }
  }

  // Pale corrupted ribs emerging on flank
  for (let r = -3; r <= 2; r += 2.2) {
    pf.drawLine(cx + r, cfg.bodyY, cx + r - 0.5, cfg.bodyY + 2.8, P.bone2);
  }

  // Near legs (hind-right & front-right)
  drawCanineLeg(hipX, hipY + 1, cfg.strideB, true, false);
  drawCanineLeg(shX + 1, shY + 1, cfg.strideA, false, false);

  // Thick furred neck -> predatory wolf head, pointed ears & snapping jaws
  const headX = shX + 5.5;
  const headY = shY - 3.2 + cfg.pitch * 0.4;
  pf.drawCapsule(shX + 1, shY - 1, headX, headY + 1, 3.4, fMain, fLight, fDark);
  pf.fillEllipse(headX, headY, 4.2, 3.4, fMain, fLight, fDark);

  // Pointed lupine ears
  pf.fillPolygon(
    [
      [headX - 3, headY - 2],
      [headX - 1, headY - 6.8],
      [headX + 0.8, headY - 2.5],
    ],
    fMain
  );
  pf.fillPolygon(
    [
      [headX - 0.5, headY - 2.2],
      [headX + 1.5, headY - 6.2],
      [headX + 2.6, headY - 2],
    ],
    fLight
  );

  // Snout & lower jaw
  pf.drawTaperedSegment(headX + 2, headY - 0.2, 2.2, headX + 7.5, headY + 0.5, 1.1, fMain, fLight, fDark);
  if (cfg.jawOpen) {
    pf.drawTaperedSegment(headX + 1.5, headY + 1.8, 1.5, headX + 6.5, headY + 3.5, 0.8, fMid, fMain, fDark);
    pf.set(headX + 6, headY + 1.4, P.bone4); // upper fang
    pf.set(headX + 5.5, headY + 2.6, P.bone4); // lower fang
    pf.drawLine(headX + 2.5, headY + 1.2, headX + 5, headY + 1.8, P.cloak3); // dark maw
  } else {
    pf.set(headX + 6, headY + 1.5, P.bone4);
  }

  // Glowing crimson/ember predator eye
  pf.set(headX + 2, headY - 1, P.outline);
  pf.set(headX + 3, headY - 1, cfg.eyeHot ? P.ember3 : P.crimsonEye);
  if (cfg.eyeHot) pf.set(headX + 2, headY - 1, P.ember2);
}

// ============================================================================
// 4. NPCs: BRAM THE BLACKSMITH & ORIN THE MERCHANT (48x48, 4 frames each)
// ============================================================================
function drawBlacksmithFrame(pf: PixelFrame, f: number): void {
  const P = ART_PALETTE;
  const cx = 24;
  const breath = f === 1 || f === 2 ? 0.6 : 0;
  // Hammer swing cycle: rest -> raise -> high -> strike down
  const armAngle = [0.35, -0.75, -1.55, 0.25][f % 4];

  // Sturdy leather boots & dark smith trousers grounded at FOOT_Y
  pf.drawCapsule(cx - 4, 31, cx - 4.5, FOOT_Y - 1, 2.4, P.leather1, P.leather2, P.leather0);
  pf.drawCapsule(cx + 4, 31, cx + 4.5, FOOT_Y - 1, 2.4, P.leather1, P.leather2, P.leather0);
  pf.fillEllipse(cx - 4.5, FOOT_Y - 0.5, 2.6, 1.4, P.leather0, P.leather2);
  pf.fillEllipse(cx + 4.5, FOOT_Y - 0.5, 2.6, 1.4, P.leather0, P.leather2);

  // Broad muscular torso + thick riveted leather smithing apron
  pf.fillPolygon(
    [
      [cx - 7.2, 19 + breath],
      [cx + 7.2, 19 + breath],
      [cx + 6.5, 34],
      [cx - 6.5, 34],
    ],
    P.leather1,
    (x, y) => {
      if (Math.abs(x - cx) < 4.5 && y > 20) return x < cx ? P.leather3 : P.leather2;
      return P.leather1;
    }
  );
  // Heavy iron belt & tongs
  pf.fillRect(cx - 6, 27 + breath, 12, 2, P.steel1);
  pf.fillRect(cx - 1, 27 + breath, 2, 2, P.gold2);

  // Left muscular bare arm resting on hip
  pf.drawCapsule(cx - 7, 20 + breath, cx - 9, 27 + breath, 2.3, P.skin1, P.skin2, P.skin0);
  pf.fillEllipse(cx - 8.5, 28 + breath, 1.9, 1.8, P.leather2, P.leather3, P.leather0); // smithing glove

  // Head + weathered brow + thick braided ash-gray beard
  pf.fillEllipse(cx, 14 + breath, 4.4, 4.2, P.skin1, P.skin2, P.skin0);
  // Ash-iron headband/hair
  pf.fillEllipse(cx, 11 + breath, 4.6, 2.2, P.steel2, P.steel3, P.steel0);
  // Eyes under heavy brow
  pf.set(cx - 1.5, 13.5 + breath, P.outline);
  pf.set(cx + 1.5, 13.5 + breath, P.outline);
  // Full sculpted beard flowing over chest
  pf.fillPolygon(
    [
      [cx - 4.2, 15 + breath],
      [cx + 4.2, 15 + breath],
      [cx + 3.2, 22 + breath],
      [cx, 24 + breath],
      [cx - 3.2, 22 + breath],
    ],
    P.steel3,
    (x, y) => ((x + y) % 2 === 0 ? P.steel4 : P.steel2)
  );

  // Right muscular arm holding heavy forged smithing hammer
  const shX = cx + 7;
  const shY = 20 + breath;
  const handX = shX + Math.cos(armAngle) * 6.5;
  const handY = shY + Math.sin(armAngle) * 6.5;
  pf.drawCapsule(shX, shY, handX, handY, 2.3, P.skin1, P.skin2, P.skin0);
  pf.fillEllipse(handX, handY, 1.9, 1.8, P.leather2, P.leather3, P.leather0);

  // Forging hammer anchored to right hand
  const hAngle = armAngle - 0.65;
  const hx1 = handX + Math.cos(hAngle) * 9;
  const hy1 = handY + Math.sin(hAngle) * 9;
  pf.drawCapsule(handX, handY, hx1, hy1, 1.0, P.leather2, P.leather3, P.leather0);
  // Heavy iron hammerhead perpendicular to handle
  const px = -Math.sin(hAngle) * 3.2;
  const py = Math.cos(hAngle) * 3.2;
  pf.drawCapsule(hx1 - px, hy1 - py, hx1 + px, hy1 + py, 2.1, P.steel2, P.steel4, P.steel0);
}

function drawMerchantFrame(pf: PixelFrame, f: number): void {
  const P = ART_PALETTE;
  const cx = 24;
  const sway = [0, 0.8, 0, -0.8][f % 4];
  const lanternSwing = [0, 1.2, 0.4, -1.0][f % 4];

  // Travel backpack bulging behind left shoulder (scrolls, vials, cloth roll)
  pf.fillEllipse(cx - 7, 23, 5.2, 6.8, P.leather1, P.leather2, P.leather0);
  pf.fillEllipse(cx - 8, 17, 3.2, 2.2, P.bone2, P.bone3, P.bone0); // bedroll/parchment
  pf.fillRect(cx - 10, 20, 2, 4, P.gold2); // brass flask

  // Boots peeking cleanly under travel cloak at FOOT_Y
  pf.fillEllipse(cx - 3.5, FOOT_Y - 0.6, 2.3, 1.4, P.leather1, P.leather2, P.leather0);
  pf.fillEllipse(cx + 3.5, FOOT_Y - 0.6, 2.3, 1.4, P.leather1, P.leather2, P.leather0);

  // Heavy layered mossy hooded traveler mantle (cohesive sweeping silhouette)
  pf.fillPolygon(
    [
      [cx - 6.5, 18],
      [cx + 6.5, 18],
      [cx + 8.5 + sway, FOOT_Y - 2],
      [cx + sway, FOOT_Y - 1],
      [cx - 8.5 + sway, FOOT_Y - 2],
    ],
    P.moss1,
    (x, y) => {
      if (Math.abs(x - cx) < 3.2 && y > 19) return P.leather2; // inner vest
      const fold = Math.sin((x - cx) * 0.65);
      if (fold > 0.35) return P.moss2;
      if (fold < -0.4) return P.moss0;
      return P.moss1;
    }
  );
  // Cross-body leather merchant satchel strap + gold coin clasp
  pf.drawCapsule(cx - 5, 19, cx + 5, 31, 1.2, P.leather2, P.leather3, P.leather0);
  pf.fillEllipse(cx, 25, 1.6, 1.6, P.gold2, P.gold3, P.gold0);

  // Deep pointed gothic hood & shadowed face with warm glint eyes
  pf.fillPolygon(
    [
      [cx - 5.6, 18],
      [cx - 4.8, 11],
      [cx, 8.5 + sway * 0.3],
      [cx + 5.2, 11.5],
      [cx + 5.8, 18],
    ],
    P.moss1,
    (x, y) => (x < cx ? P.moss2 : y < 12 ? P.moss3 : P.moss0)
  );
  // Shadowed interior of cowl
  pf.fillEllipse(cx + 0.5, 14.5, 3.0, 2.8, P.outline);
  pf.set(cx - 0.5, 14.5, P.gold3);
  pf.set(cx + 2, 14.5, P.gold3);

  // Extended right arm holding swaying brass lantern
  const handX = cx + 9;
  const handY = 23 + sway * 0.5;
  pf.drawCapsule(cx + 5, 20, handX, handY, 1.8, P.moss1, P.moss2, P.moss0);
  // Hanging lantern chain + warm glowing glass cage
  const lx = handX + 1.5 + lanternSwing;
  const ly = handY + 5;
  pf.drawLine(handX, handY, lx, ly - 3, P.gold1);
  pf.fillRect(lx - 2, ly - 2, 5, 6, P.gold1);
  pf.fillRect(lx - 1, ly - 1, 3, 4, f % 2 === 0 ? P.ember2 : P.ember3);
  pf.set(lx, ly, P.ember3);
}

// ============================================================================
// PUBLIC GENERATOR: Registers all professional 48x48 Character Spritesheets
// ============================================================================
function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function addSlicedSheet(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement,
  fw: number,
  fh: number,
  cols: number,
  rows: number
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.addCanvas(key, canvas);
  if (!tex) return;
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tex.add(idx, 0, c * fw, r * fh, fw, fh);
      idx++;
    }
  }
}

export function generateCharacterSpritesheets(scene: Phaser.Scene): void {
  // 1. NAMELESS KNIGHT (48x48, 8 cols x 12 rows = 96 frames)
  {
    const cols = 8;
    const rows = 12;
    const { canvas, ctx } = makeCanvas(FRAME_SIZE * cols, FRAME_SIZE * rows);

    const renderKnightCell = (
      col: number,
      row: number,
      dir: KnightDir,
      anim: KnightAnim,
      sub: number
    ) => {
      const pf = new PixelFrame(FRAME_SIZE, FRAME_SIZE);
      const { shadowRx, shadowY } = drawKnightArmoredBody(pf, dir, anim, sub);
      pf.applyOutline(ART_PALETTE.outline);
      pf.blitToCanvas(ctx, col * FRAME_SIZE, row * FRAME_SIZE, shadowRx, 3, 24, shadowY);
    };

    // Row 0: idle_down (0-3), idle_up (4-7)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 0, 'down', 'idle', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 0, 'up', 'idle', i);

    // Row 1: idle_right (8-11), walk_down (12-15)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 1, 'right', 'idle', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 1, 'down', 'walk', i);

    // Row 2: walk_up (16-19), walk_right (20-23)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 2, 'up', 'walk', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 2, 'right', 'walk', i);

    // Row 3: run_down (24-27), run_up (28-31)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 3, 'down', 'run', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 3, 'up', 'run', i);

    // Row 4: run_right (32-35), dodge_roll (36-39)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 4, 'right', 'run', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 4, 'right', 'dodge', i);

    // Row 5: attack1_down (40-43), attack2_down (44-47)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 5, 'down', 'attack1', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 5, 'down', 'attack2', i);

    // Row 6: attack1_right (48-51), attack2_right (52-55)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 6, 'right', 'attack1', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 6, 'right', 'attack2', i);

    // Row 7: attack1_up (56-59), attack2_up (60-63)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 7, 'up', 'attack1', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 7, 'up', 'attack2', i);

    // Row 8: heavy_down (64-67), heavy_right (68-71)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 8, 'down', 'heavy', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 8, 'right', 'heavy', i);

    // Row 9: heavy_up (72-75), block_down (76-77), block_right (78-79)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 9, 'up', 'heavy', i);
    renderKnightCell(4, 9, 'down', 'block', 0);
    renderKnightCell(5, 9, 'down', 'block', 1);
    renderKnightCell(6, 9, 'right', 'block', 0);
    renderKnightCell(7, 9, 'right', 'block', 1);

    // Row 10: block_up (80-81), parry (82-83), interact (84-85), hurt (86-87)
    renderKnightCell(0, 10, 'up', 'block', 0);
    renderKnightCell(1, 10, 'up', 'block', 1);
    renderKnightCell(2, 10, 'right', 'parry', 0);
    renderKnightCell(3, 10, 'right', 'parry', 1);
    renderKnightCell(4, 10, 'down', 'interact', 0);
    renderKnightCell(5, 10, 'down', 'interact', 1);
    renderKnightCell(6, 10, 'down', 'hurt', 0);
    renderKnightCell(7, 10, 'down', 'hurt', 1);

    // Row 11: death (88-91) + extra idle padding (92-95)
    for (let i = 0; i < 4; i++) renderKnightCell(i, 11, 'down', 'death', i);
    for (let i = 0; i < 4; i++) renderKnightCell(4 + i, 11, 'down', 'idle', i);

    addSlicedSheet(scene, 'knight', canvas, FRAME_SIZE, FRAME_SIZE, cols, rows);
  }

  // 2. SKELETON WARRIOR (48x48, 8 cols x 3 rows = 24 frames)
  {
    const cols = 8;
    const rows = 3;
    const { canvas, ctx } = makeCanvas(FRAME_SIZE * cols, FRAME_SIZE * rows);
    const renderSkel = (
      col: number,
      row: number,
      pose: 'idle' | 'walk' | 'windup' | 'attack' | 'hurt' | 'death',
      sub: number
    ) => {
      const pf = new PixelFrame(FRAME_SIZE, FRAME_SIZE);
      const { shadowRx } = drawSkeletonFrame(pf, pose, sub);
      pf.applyOutline(ART_PALETTE.outline);
      pf.blitToCanvas(ctx, col * FRAME_SIZE, row * FRAME_SIZE, shadowRx, 3, 24, FOOT_Y + 1);
    };

    for (let i = 0; i < 4; i++) renderSkel(i, 0, 'idle', i);
    for (let i = 0; i < 4; i++) renderSkel(4 + i, 0, 'walk', i);
    for (let i = 0; i < 4; i++) renderSkel(i, 1, 'windup', i);
    for (let i = 0; i < 4; i++) renderSkel(4 + i, 1, 'attack', i);
    for (let i = 0; i < 3; i++) renderSkel(i, 2, 'hurt', i);
    for (let i = 0; i < 5; i++) renderSkel(3 + i, 2, 'death', i);

    addSlicedSheet(scene, 'skeleton', canvas, FRAME_SIZE, FRAME_SIZE, cols, rows);
  }

  // 3. CORRUPTED WOLF (48x48, 8 cols x 3 rows = 24 frames)
  {
    const cols = 8;
    const rows = 3;
    const { canvas, ctx } = makeCanvas(FRAME_SIZE * cols, FRAME_SIZE * rows);
    const renderWolf = (
      col: number,
      row: number,
      pose: 'idle' | 'run' | 'windup' | 'lunge' | 'hurt' | 'death',
      sub: number
    ) => {
      const pf = new PixelFrame(FRAME_SIZE, FRAME_SIZE);
      const { shadowRx } = drawWolfFrame(pf, pose, sub);
      pf.applyOutline(ART_PALETTE.outline);
      pf.blitToCanvas(ctx, col * FRAME_SIZE, row * FRAME_SIZE, shadowRx, 3, 24, FOOT_Y + 1);
    };

    for (let i = 0; i < 4; i++) renderWolf(i, 0, 'idle', i);
    for (let i = 0; i < 4; i++) renderWolf(4 + i, 0, 'run', i);
    for (let i = 0; i < 4; i++) renderWolf(i, 1, 'windup', i);
    for (let i = 0; i < 4; i++) renderWolf(4 + i, 1, 'lunge', i);
    for (let i = 0; i < 3; i++) renderWolf(i, 2, 'hurt', i);
    for (let i = 0; i < 5; i++) renderWolf(3 + i, 2, 'death', i);

    addSlicedSheet(scene, 'wolf', canvas, FRAME_SIZE, FRAME_SIZE, cols, rows);
  }

  // 4. BLACKSMITH NPC: BRAM (48x48, 4 frames)
  {
    const { canvas, ctx } = makeCanvas(FRAME_SIZE * 4, FRAME_SIZE);
    for (let f = 0; f < 4; f++) {
      const pf = new PixelFrame(FRAME_SIZE, FRAME_SIZE);
      drawBlacksmithFrame(pf, f);
      pf.applyOutline(ART_PALETTE.outline);
      pf.blitToCanvas(ctx, f * FRAME_SIZE, 0, 10, 3, 24, FOOT_Y + 1);
    }
    addSlicedSheet(scene, 'npc_blacksmith', canvas, FRAME_SIZE, FRAME_SIZE, 4, 1);
  }

  // 5. MERCHANT NPC: ORIN (48x48, 4 frames)
  {
    const { canvas, ctx } = makeCanvas(FRAME_SIZE * 4, FRAME_SIZE);
    for (let f = 0; f < 4; f++) {
      const pf = new PixelFrame(FRAME_SIZE, FRAME_SIZE);
      drawMerchantFrame(pf, f);
      pf.applyOutline(ART_PALETTE.outline);
      pf.blitToCanvas(ctx, f * FRAME_SIZE, 0, 10, 3, 24, FOOT_Y + 1);
    }
    addSlicedSheet(scene, 'npc_merchant', canvas, FRAME_SIZE, FRAME_SIZE, 4, 1);
  }
}
