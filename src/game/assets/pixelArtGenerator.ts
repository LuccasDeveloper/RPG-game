import Phaser from 'phaser';
import { generateCharacterSpritesheets } from './characterSprites';

const PALETTE = {
  outline: '#0b0a0e',
  voidBg: '#09090c',
  stone0: '#16171d',
  stone1: '#21232b',
  stone2: '#2e313b',
  stone3: '#3f4350',
  stone4: '#555a69',
  stone5: '#727887',
  moss0: '#1b291f',
  moss1: '#293e2e',
  moss2: '#3d5942',
  earth0: '#1a1715',
  earth1: '#26211d',
  earth2: '#362e27',
  earth3: '#473c32',
  steel0: '#353a45',
  steel1: '#596170',
  steel2: '#8993a6',
  steel3: '#bec7d6',
  steel4: '#e4ebf5',
  cloak0: '#3d1016',
  cloak1: '#691b24',
  cloak2: '#942834',
  cloak3: '#b83c47',
  bone0: '#6e675c',
  bone1: '#9c9484',
  bone2: '#c9c1b0',
  bone3: '#e8e0cf',
  wood0: '#211813',
  wood1: '#382920',
  wood2: '#523c2f',
  flame0: '#8f2914',
  flame1: '#d45a1e',
  flame2: '#f29f38',
  flame3: '#ffe596',
  gold0: '#785a26',
  gold1: '#b58b3c',
  gold2: '#e3bc68',
  shadow: 'rgba(6, 5, 9, 0.52)',
};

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

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  ox = 0,
  oy = 0
): void {
  ctx.fillStyle = color;
  ctx.fillRect(ox + Math.floor(x), oy + Math.floor(y), 1, 1);
}

function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  ox = 0,
  oy = 0
): void {
  ctx.fillStyle = color;
  ctx.fillRect(ox + Math.floor(x), oy + Math.floor(y), Math.floor(w), Math.floor(h));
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

function addSingleTexture(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) return;
  scene.textures.addCanvas(key, canvas);
}

// ============================================================================
// 1. COMBAT & ATMOSPHERIC FX SPRITESHEETS
//    - slash_fx (56x56, 5 frames): crisp steel crescent arc
//    - slash_fx_heavy (72x72, 5 frames): wide heavy cleave arc
//    - parry_ring (48x48, 4 frames): golden shield deflect wave
//    - impact_ring (48x48, 4 frames): ground shockwave dust ring
//    - raven (24x24, 4 frames): gliding atmospheric gothic crow
// ============================================================================
function generateSlashFx(scene: Phaser.Scene): void {
  // Light crescent slash (56x56, 5 frames)
  {
    const fw = 56;
    const { canvas, ctx } = makeCanvas(fw * 5, fw);
    for (let f = 0; f < 5; f++) {
      const ox = f * fw;
      const cx = ox + 22;
      const cy = 28;
      const startAngle = -1.45 + f * 0.28;
      const endAngle = 1.35 - f * 0.08;
      const radius = 19 + f * 1.4;
      const thickness = Math.max(1, 6 - f);

      for (let a = startAngle; a <= endAngle; a += 0.03) {
        const taper = Math.sin(((a - startAngle) / Math.max(0.1, endAngle - startAngle)) * Math.PI);
        const localThick = Math.max(1, thickness * taper);
        for (let r = radius - localThick; r <= radius; r += 1) {
          const pxX = Math.round(cx + Math.cos(a) * r);
          const pxY = Math.round(cy + Math.sin(a) * r);
          ctx.fillStyle =
            r > radius - 1.3
              ? '#ffffff'
              : r > radius - 2.8
                ? PALETTE.steel4
                : r > radius - 4.2
                  ? PALETTE.steel2
                  : PALETTE.cloak3;
          ctx.fillRect(pxX, pxY, 1, 1);
        }
      }
    }
    addSlicedSheet(scene, 'slash_fx', canvas, fw, fw, 5, 1);
  }

  // Heavy cleave slash (72x72, 5 frames)
  {
    const fw = 72;
    const { canvas, ctx } = makeCanvas(fw * 5, fw);
    for (let f = 0; f < 5; f++) {
      const ox = f * fw;
      const cx = ox + 28;
      const cy = 36;
      const startAngle = -1.65 + f * 0.25;
      const endAngle = 1.65 - f * 0.1;
      const radius = 26 + f * 1.8;
      const thickness = Math.max(1.5, 9 - f * 1.5);

      for (let a = startAngle; a <= endAngle; a += 0.025) {
        const taper = Math.sin(((a - startAngle) / Math.max(0.1, endAngle - startAngle)) * Math.PI);
        const localThick = Math.max(1, thickness * taper);
        for (let r = radius - localThick; r <= radius; r += 1) {
          const pxX = Math.round(cx + Math.cos(a) * r);
          const pxY = Math.round(cy + Math.sin(a) * r);
          ctx.fillStyle =
            r > radius - 1.8
              ? '#ffffff'
              : r > radius - 4.0
                ? PALETTE.gold2
                : r > radius - 6.2
                  ? PALETTE.flame2
                  : PALETTE.cloak2;
          ctx.fillRect(pxX, pxY, 1, 1);
        }
      }
    }
    addSlicedSheet(scene, 'slash_fx_heavy', canvas, fw, fw, 5, 1);
  }

  // Golden Parry Ring (48x48, 4 frames)
  {
    const fw = 48;
    const { canvas, ctx } = makeCanvas(fw * 4, fw);
    for (let f = 0; f < 4; f++) {
      const ox = f * fw;
      const cx = ox + 24;
      const cy = 24;
      const radius = 8 + f * 4.5;
      const thick = Math.max(1, 3.5 - f * 0.7);
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        for (let r = radius - thick; r <= radius; r += 1) {
          ctx.fillStyle = r > radius - 1.2 ? PALETTE.flame3 : PALETTE.gold2;
          ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
        }
      }
      // 4-point star flare
      const flare = 12 - f * 2;
      if (flare > 3) {
        rect(ctx, 24 - flare, 23, flare * 2, 2, PALETTE.flame3, ox, 0);
        rect(ctx, 23, 24 - flare, 2, flare * 2, PALETTE.flame3, ox, 0);
      }
    }
    addSlicedSheet(scene, 'parry_ring', canvas, fw, fw, 4, 1);
  }

  // Ground Impact Dust Shockwave (48x48, 4 frames)
  {
    const fw = 48;
    const { canvas, ctx } = makeCanvas(fw * 4, fw);
    for (let f = 0; f < 4; f++) {
      const ox = f * fw;
      const cx = ox + 24;
      const cy = 26;
      const rx = 7 + f * 5.2;
      const ry = 3.5 + f * 2.4;
      for (let a = 0; a < Math.PI * 2; a += 0.08) {
        const pxX = Math.round(cx + Math.cos(a) * rx);
        const pxY = Math.round(cy + Math.sin(a) * ry);
        ctx.fillStyle = f < 2 ? PALETTE.bone2 : PALETTE.stone4;
        ctx.fillRect(pxX, pxY, 2, 1);
      }
    }
    addSlicedSheet(scene, 'impact_ring', canvas, fw, fw, 4, 1);
  }

  // Gothic Raven (24x24, 4 flapping frames)
  {
    const fw = 24;
    const { canvas, ctx } = makeCanvas(fw * 4, fw);
    const wingY = [-4, -1, 3, -1];
    for (let f = 0; f < 4; f++) {
      const ox = f * fw;
      const wy = wingY[f];
      // Sleek body
      rect(ctx, 9, 11, 7, 3, PALETTE.outline, ox, 0);
      rect(ctx, 10, 11, 5, 2, '#1f222e', ox, 0);
      rect(ctx, 16, 10, 3, 2, PALETTE.outline, ox, 0); // head & beak
      px(ctx, 19, 11, PALETTE.stone4, ox, 0);
      // Wings
      rect(ctx, 7, 11 + wy, 6, 3, PALETTE.outline, ox, 0);
      rect(ctx, 8, 11 + wy, 4, 2, '#2d3142', ox, 0);
      rect(ctx, 4, 10 + wy * 1.3, 4, 2, PALETTE.outline, ox, 0);
      // Tail feathers
      rect(ctx, 6, 12, 3, 2, PALETTE.outline, ox, 0);
    }
    addSlicedSheet(scene, 'raven', canvas, fw, fw, 4, 1);
  }
}

// ============================================================================
// 5. ANIMATED PROPS: SANCTUARY BRAZIER, TORCH, SOULS ECHO, CHEST
// ============================================================================
function generateAnimatedProps(scene: Phaser.Scene): void {
  // Sanctuary Brazier (32x48, 4 frames)
  {
    const { canvas, ctx } = makeCanvas(32 * 4, 48);
    for (let f = 0; f < 4; f++) {
      const ox = f * 32;
      // Base shadow
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(ox + 3, 38, 26, 8);
      // Stepped stone altar dais
      rect(ctx, 4, 34, 24, 9, PALETTE.outline, ox, 0);
      rect(ctx, 5, 35, 22, 7, PALETTE.stone2, ox, 0);
      rect(ctx, 6, 35, 20, 2, PALETTE.stone3, ox, 0);
      // Carved pedestal column
      rect(ctx, 10, 22, 12, 13, PALETTE.outline, ox, 0);
      rect(ctx, 11, 23, 10, 11, PALETTE.stone2, ox, 0);
      rect(ctx, 12, 23, 3, 11, PALETTE.stone3, ox, 0);
      // Glowing ember rune carved in center
      rect(ctx, 15, 26, 2, 5, f % 2 === 0 ? PALETTE.flame2 : PALETTE.flame1, ox, 0);
      // Iron bowl
      rect(ctx, 7, 17, 18, 6, PALETTE.outline, ox, 0);
      rect(ctx, 8, 18, 16, 4, PALETTE.steel0, ox, 0);
      rect(ctx, 9, 18, 14, 2, PALETTE.steel1, ox, 0);
      // Ember coals
      rect(ctx, 10, 17, 12, 2, PALETTE.flame0, ox, 0);
      rect(ctx, 12, 16, 8, 2, PALETTE.flame1, ox, 0);

      // Dancing sacred flame
      const sway = f === 1 ? -1 : f === 3 ? 1 : 0;
      const tall = f % 2 === 0 ? 0 : -2;
      rect(ctx, 11 + sway, 10 + tall, 10, 7 - tall, PALETTE.flame1, ox, 0);
      rect(ctx, 13 + sway, 7 + tall, 6, 9 - tall, PALETTE.flame2, ox, 0);
      rect(ctx, 14 + sway, 11, 4, 5, PALETTE.flame3, ox, 0);
      px(ctx, 15 + sway, 5 + tall, PALETTE.flame2, ox, 0);
      // Rising sparks
      px(ctx, 11 + ((f * 3) % 9), 4 - (f % 3), PALETTE.flame3, ox, 0);
      px(ctx, 18 - ((f * 2) % 7), 2 + (f % 3), PALETTE.flame2, ox, 0);
    }
    addSlicedSheet(scene, 'sanctuary', canvas, 32, 48, 4, 1);
  }

  // Iron Ground Torch (16x32, 4 frames)
  {
    const { canvas, ctx } = makeCanvas(16 * 4, 32);
    for (let f = 0; f < 4; f++) {
      const ox = f * 16;
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(ox + 4, 27, 8, 3);
      rect(ctx, 6, 13, 4, 15, PALETTE.outline, ox, 0);
      rect(ctx, 7, 14, 2, 13, PALETTE.steel0, ox, 0);
      rect(ctx, 4, 11, 8, 4, PALETTE.outline, ox, 0);
      rect(ctx, 5, 12, 6, 2, PALETTE.steel1, ox, 0);
      const sway = f === 1 ? -1 : f === 3 ? 1 : 0;
      rect(ctx, 5 + sway, 6, 6, 6, PALETTE.flame1, ox, 0);
      rect(ctx, 6 + sway, 4 + (f % 2), 4, 6, PALETTE.flame2, ox, 0);
      rect(ctx, 7 + sway, 7, 2, 3, PALETTE.flame3, ox, 0);
    }
    addSlicedSheet(scene, 'torch', canvas, 16, 32, 4, 1);
  }

  // Dropped Souls Echo Wisp (24x24, 4 frames)
  {
    const { canvas, ctx } = makeCanvas(24 * 4, 24);
    for (let f = 0; f < 4; f++) {
      const ox = f * 24;
      const lift = f % 2 === 0 ? 0 : -2;
      rect(ctx, 8, 10 + lift, 8, 9, PALETTE.gold0, ox, 0);
      rect(ctx, 9, 8 + lift, 6, 10, PALETTE.gold1, ox, 0);
      rect(ctx, 10, 10 + lift, 4, 6, PALETTE.gold2, ox, 0);
      rect(ctx, 11, 11 + lift, 2, 3, PALETTE.flame3, ox, 0);
      px(ctx, 6 + f * 3, 6 + lift, PALETTE.gold2, ox, 0);
      px(ctx, 17 - f * 2, 16, PALETTE.gold1, ox, 0);
    }
    addSlicedSheet(scene, 'souls_echo', canvas, 24, 24, 4, 1);
  }

  // Reliquary Chest (32x32, 2 frames: closed, open)
  {
    const { canvas, ctx } = makeCanvas(64, 32);
    // Closed
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(4, 24, 24, 5);
    rect(ctx, 5, 11, 22, 15, PALETTE.outline);
    rect(ctx, 6, 12, 20, 13, PALETTE.wood1);
    rect(ctx, 6, 12, 20, 4, PALETTE.wood2);
    rect(ctx, 6, 16, 20, 2, PALETTE.steel0);
    rect(ctx, 9, 12, 2, 13, PALETTE.steel1);
    rect(ctx, 21, 12, 2, 13, PALETTE.steel1);
    rect(ctx, 14, 15, 4, 4, PALETTE.gold1);
    rect(ctx, 15, 16, 2, 2, PALETTE.gold2);

    // Open
    const ox = 32;
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(ox + 4, 24, 24, 5);
    rect(ctx, 5, 8, 22, 7, PALETTE.outline, ox, 0);
    rect(ctx, 6, 9, 20, 5, PALETTE.wood0, ox, 0);
    rect(ctx, 5, 15, 22, 11, PALETTE.outline, ox, 0);
    rect(ctx, 6, 16, 20, 9, PALETTE.wood1, ox, 0);
    rect(ctx, 7, 16, 18, 3, PALETTE.stone0, ox, 0);
    rect(ctx, 9, 16, 2, 9, PALETTE.steel1, ox, 0);
    rect(ctx, 21, 16, 2, 9, PALETTE.steel1, ox, 0);

    addSlicedSheet(scene, 'chest', canvas, 32, 32, 2, 1);
  }
}

// ============================================================================
// 6. TILES & STATIC ENVIRONMENT PROPS
// ============================================================================
function generateTilesAndProps(scene: Phaser.Scene): void {
  // Floor: Cracked Gothic Flagstones (4 subtle variations)
  for (let v = 0; v < 4; v++) {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 0, 32, 32, PALETTE.stone0);
    // Large stone slab layout
    rect(ctx, 1, 1, 14, 14, PALETTE.stone1);
    rect(ctx, 17, 1, 14, 14, PALETTE.stone1);
    rect(ctx, 1, 17, 14, 14, PALETTE.stone1);
    rect(ctx, 17, 17, 14, 14, PALETTE.stone1);
    // Subtle top bevel highlights
    rect(ctx, 2, 1, 12, 1, PALETTE.stone2);
    rect(ctx, 18, 1, 12, 1, PALETTE.stone2);
    rect(ctx, 2, 17, 12, 1, PALETTE.stone2);
    rect(ctx, 18, 17, 12, 1, PALETTE.stone2);

    if (v === 1) {
      // Diagonal crack + pebble
      px(ctx, 5, 5, PALETTE.stone0);
      px(ctx, 6, 6, PALETTE.stone0);
      px(ctx, 7, 6, PALETTE.stone0);
      px(ctx, 8, 7, PALETTE.stone0);
      rect(ctx, 22, 22, 3, 2, PALETTE.stone2);
    } else if (v === 2) {
      // Moss creeping in mortar
      rect(ctx, 14, 13, 4, 5, PALETTE.moss0);
      rect(ctx, 15, 14, 2, 3, PALETTE.moss1);
      px(ctx, 16, 15, PALETTE.moss2);
      rect(ctx, 1, 29, 5, 2, PALETTE.moss0);
    } else if (v === 3) {
      // Ash dusting & weathered slab
      rect(ctx, 18, 2, 12, 12, '#252730');
      px(ctx, 6, 22, PALETTE.stone3);
      px(ctx, 9, 25, PALETTE.stone3);
      px(ctx, 24, 9, PALETTE.stone3);
    }
    addSingleTexture(scene, `tile_flagstone_${v}`, canvas);
  }

  // Floor: Mossy Cobblestone Causeway (2 variations)
  for (let v = 0; v < 2; v++) {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 0, 32, 32, PALETTE.earth0);
    const stones = [
      [2, 2, 8, 6],
      [12, 1, 9, 7],
      [23, 2, 7, 6],
      [1, 10, 10, 6],
      [13, 10, 8, 6],
      [23, 10, 8, 7],
      [2, 18, 8, 6],
      [12, 18, 10, 6],
      [24, 19, 7, 5],
      [1, 26, 9, 5],
      [12, 26, 8, 5],
      [22, 26, 9, 5],
    ];
    stones.forEach(([x, y, w, h], idx) => {
      rect(ctx, x, y, w, h, (idx + v) % 3 === 0 ? PALETTE.stone2 : PALETTE.stone1);
      rect(ctx, x + 1, y, w - 2, 1, PALETTE.stone3);
    });
    if (v === 1) {
      rect(ctx, 10, 15, 3, 3, PALETTE.moss1);
      rect(ctx, 21, 23, 3, 2, PALETTE.moss0);
    }
    addSingleTexture(scene, `tile_cobble_${v}`, canvas);
  }

  // Floor: Ashen Dead Earth & Withered Grass (3 variations)
  for (let v = 0; v < 3; v++) {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 0, 32, 32, PALETTE.earth0);
    for (let i = 0; i < 24; i++) {
      const rx = (i * 13 + v * 7) % 30;
      const ry = (i * 19 + v * 11) % 30;
      rect(ctx, rx, ry, 2, 2, i % 3 === 0 ? PALETTE.earth1 : '#1e1b18');
    }
    if (v === 1) {
      // Withered dark moss tuft
      rect(ctx, 6, 10, 4, 2, PALETTE.moss0);
      px(ctx, 7, 9, PALETTE.moss1);
      px(ctx, 9, 9, PALETTE.moss1);
      rect(ctx, 21, 23, 5, 2, PALETTE.moss0);
      px(ctx, 23, 22, PALETTE.moss1);
    } else if (v === 2) {
      // Scattered pebbles & ash
      rect(ctx, 12, 8, 2, 2, PALETTE.stone2);
      rect(ctx, 22, 16, 3, 2, PALETTE.stone1);
      px(ctx, 8, 24, PALETTE.bone0);
    }
    addSingleTexture(scene, `tile_earth_${v}`, canvas);
  }

  // Gothic Stone Wall (32x32)
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 0, 32, 32, PALETTE.outline);
    // Top cap
    rect(ctx, 0, 0, 32, 10, PALETTE.stone3);
    rect(ctx, 1, 1, 30, 8, PALETTE.stone2);
    rect(ctx, 0, 9, 32, 1, PALETTE.stone4);
    // Brick masonry front face
    rect(ctx, 0, 10, 32, 22, PALETTE.stone0);
    const bricks = [
      [1, 11, 14, 6],
      [16, 11, 15, 6],
      [1, 18, 9, 6],
      [11, 18, 13, 6],
      [25, 18, 6, 6],
      [1, 25, 15, 6],
      [17, 25, 14, 6],
    ];
    bricks.forEach(([x, y, w, h], idx) => {
      rect(ctx, x, y, w, h, idx % 2 === 0 ? PALETTE.stone1 : PALETTE.stone2);
      rect(ctx, x, y, w, 1, PALETTE.stone3);
    });
    addSingleTexture(scene, 'tile_wall', canvas);
  }

  // Mossy Ruined Stone Wall (32x32)
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 0, 32, 32, PALETTE.outline);
    rect(ctx, 0, 0, 32, 10, PALETTE.stone3);
    rect(ctx, 1, 1, 30, 8, PALETTE.stone2);
    rect(ctx, 0, 9, 32, 1, PALETTE.stone4);
    rect(ctx, 0, 10, 32, 22, PALETTE.stone0);
    rect(ctx, 1, 11, 14, 6, PALETTE.stone1);
    rect(ctx, 16, 11, 15, 6, PALETTE.stone2);
    rect(ctx, 1, 18, 10, 6, PALETTE.stone2);
    rect(ctx, 12, 18, 19, 6, PALETTE.stone1);
    rect(ctx, 1, 25, 15, 6, PALETTE.stone1);
    rect(ctx, 17, 25, 14, 6, PALETTE.stone2);
    // Hanging moss vine
    rect(ctx, 6, 7, 7, 8, PALETTE.moss0);
    rect(ctx, 7, 8, 5, 6, PALETTE.moss1);
    rect(ctx, 8, 14, 3, 5, PALETTE.moss1);
    px(ctx, 9, 19, PALETTE.moss2);
    rect(ctx, 22, 24, 6, 6, PALETTE.moss0);
    rect(ctx, 23, 25, 4, 4, PALETTE.moss1);
    addSingleTexture(scene, 'tile_wall_moss', canvas);
  }

  // Gothic Stone Pillar (32x56)
  {
    const { canvas, ctx } = makeCanvas(32, 56);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(3, 46, 28, 8);
    // Base plinth
    rect(ctx, 4, 40, 24, 12, PALETTE.outline);
    rect(ctx, 5, 41, 22, 10, PALETTE.stone2);
    rect(ctx, 6, 41, 20, 2, PALETTE.stone4);
    // Fluted shaft
    rect(ctx, 7, 10, 18, 31, PALETTE.outline);
    rect(ctx, 8, 11, 16, 29, PALETTE.stone2);
    rect(ctx, 9, 11, 4, 29, PALETTE.stone3);
    rect(ctx, 15, 11, 2, 29, PALETTE.stone1);
    rect(ctx, 20, 11, 3, 29, PALETTE.stone1);
    // Broken capital
    rect(ctx, 5, 4, 22, 8, PALETTE.outline);
    rect(ctx, 6, 5, 20, 6, PALETTE.stone3);
    rect(ctx, 7, 5, 14, 2, PALETTE.stone4);
    // Moss touch
    rect(ctx, 8, 34, 6, 4, PALETTE.moss1);
    addSingleTexture(scene, 'prop_pillar', canvas);
  }

  // Weathered Gravestone (24x32)
  {
    const { canvas, ctx } = makeCanvas(24, 32);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(3, 26, 18, 4);
    rect(ctx, 5, 7, 14, 21, PALETTE.outline);
    rect(ctx, 7, 5, 10, 3, PALETTE.outline);
    rect(ctx, 6, 8, 12, 19, PALETTE.stone2);
    rect(ctx, 8, 6, 8, 2, PALETTE.stone3);
    rect(ctx, 7, 8, 2, 18, PALETTE.stone3);
    // Carved cross
    rect(ctx, 11, 11, 2, 9, PALETTE.stone0);
    rect(ctx, 9, 13, 6, 2, PALETTE.stone0);
    // Moss base
    rect(ctx, 6, 23, 5, 4, PALETTE.moss1);
    addSingleTexture(scene, 'prop_gravestone', canvas);
  }

  // Dead Gnarled Gothic Tree (64x64)
  {
    const { canvas, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(14, 52, 36, 9);
    // Roots & twisted trunk
    rect(ctx, 25, 28, 14, 28, PALETTE.outline);
    rect(ctx, 26, 29, 12, 26, PALETTE.wood0);
    rect(ctx, 28, 30, 5, 24, PALETTE.wood1);
    rect(ctx, 30, 31, 2, 22, PALETTE.wood2);
    // Spreading roots
    rect(ctx, 18, 51, 9, 5, PALETTE.wood0);
    rect(ctx, 37, 52, 10, 4, PALETTE.wood0);
    // Skeletal branches
    const branches = [
      [14, 18, 13, 5],
      [9, 12, 8, 7],
      [18, 10, 6, 12],
      [37, 20, 14, 5],
      [46, 12, 8, 9],
      [35, 8, 6, 14],
      [28, 12, 8, 18],
      [22, 6, 5, 8],
      [40, 5, 5, 8],
    ];
    branches.forEach(([x, y, w, h]) => {
      rect(ctx, x, y, w, h, PALETTE.outline);
      rect(ctx, x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), PALETTE.wood1);
    });
    // Hanging dead moss wisps
    rect(ctx, 12, 23, 2, 6, PALETTE.moss0);
    rect(ctx, 48, 24, 2, 7, PALETTE.moss0);
    addSingleTexture(scene, 'prop_tree_dead', canvas);
  }

  // Iron Cemetery Fence (32x32)
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 10, 32, 3, PALETTE.outline);
    rect(ctx, 0, 22, 32, 3, PALETTE.outline);
    rect(ctx, 0, 11, 32, 1, PALETTE.steel1);
    rect(ctx, 0, 23, 32, 1, PALETTE.steel1);
    for (let x = 2; x < 32; x += 6) {
      rect(ctx, x, 4, 3, 26, PALETTE.outline);
      rect(ctx, x + 1, 5, 1, 24, PALETTE.steel2);
      px(ctx, x + 1, 3, PALETTE.steel3);
    }
    addSingleTexture(scene, 'prop_fence', canvas);
  }

  // Locked Iron Catacombs Portcullis Gate (96x48)
  {
    const { canvas, ctx } = makeCanvas(96, 48);
    // Stone arch frame
    rect(ctx, 0, 0, 16, 48, PALETTE.stone2);
    rect(ctx, 80, 0, 16, 48, PALETTE.stone2);
    rect(ctx, 0, 0, 96, 12, PALETTE.stone3);
    rect(ctx, 2, 2, 92, 8, PALETTE.stone2);
    // Dark abyss behind bars
    rect(ctx, 16, 12, 64, 36, PALETTE.voidBg);
    // Heavy wrought iron portcullis bars
    for (let x = 20; x < 78; x += 8) {
      rect(ctx, x, 12, 3, 36, PALETTE.steel0);
      rect(ctx, x + 1, 12, 1, 36, PALETTE.steel2);
    }
    rect(ctx, 16, 22, 64, 3, PALETTE.steel1);
    rect(ctx, 16, 36, 64, 3, PALETTE.steel1);
    // Heavy chains & crimson wax seal lock
    rect(ctx, 43, 20, 10, 10, PALETTE.outline);
    rect(ctx, 44, 21, 8, 8, PALETTE.cloak1);
    rect(ctx, 46, 23, 4, 4, PALETTE.cloak3);
    addSingleTexture(scene, 'prop_catacombs_gate', canvas);
  }

  // Lore Monolith / Engraved Stone Tablet (32x40)
  {
    const { canvas, ctx } = makeCanvas(32, 40);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(5, 33, 22, 5);
    rect(ctx, 7, 5, 18, 30, PALETTE.outline);
    rect(ctx, 9, 3, 14, 3, PALETTE.outline);
    rect(ctx, 8, 6, 16, 28, PALETTE.stone2);
    rect(ctx, 10, 4, 12, 2, PALETTE.stone3);
    rect(ctx, 9, 6, 2, 27, PALETTE.stone3);
    // Faint glowing pale-gold engraved runes
    rect(ctx, 12, 10, 8, 1, PALETTE.gold1);
    rect(ctx, 11, 14, 10, 1, PALETTE.gold2);
    rect(ctx, 13, 18, 6, 1, PALETTE.gold1);
    rect(ctx, 12, 22, 8, 1, PALETTE.gold1);
    addSingleTexture(scene, 'prop_monolith', canvas);
  }

  // Bloodstained Chapel Altar (64x36)
  {
    const { canvas, ctx } = makeCanvas(64, 36);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(4, 28, 56, 7);
    rect(ctx, 6, 8, 52, 22, PALETTE.outline);
    rect(ctx, 7, 9, 50, 20, PALETTE.stone2);
    rect(ctx, 8, 9, 48, 5, PALETTE.stone3);
    // Torn crimson altar cloth
    rect(ctx, 20, 10, 24, 18, PALETTE.cloak0);
    rect(ctx, 22, 10, 20, 16, PALETTE.cloak1);
    rect(ctx, 24, 12, 16, 12, PALETTE.cloak2);
    // Fallen chalice & wax candles
    rect(ctx, 12, 6, 3, 5, PALETTE.bone2);
    px(ctx, 13, 5, PALETTE.flame2);
    rect(ctx, 49, 6, 3, 5, PALETTE.bone2);
    px(ctx, 50, 5, PALETTE.flame2);
    rect(ctx, 30, 7, 4, 4, PALETTE.gold1);
    addSingleTexture(scene, 'prop_altar', canvas);
  }

  // Full Particle Palette (crisp pixel-art particles)
  {
    const { canvas, ctx } = makeCanvas(4, 4);
    rect(ctx, 1, 1, 2, 2, '#cdc7bc');
    addSingleTexture(scene, 'particle_ash', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(4, 4);
    rect(ctx, 0, 1, 4, 2, PALETTE.flame2);
    rect(ctx, 1, 0, 2, 4, PALETTE.flame3);
    addSingleTexture(scene, 'particle_spark', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(4, 4);
    rect(ctx, 1, 1, 2, 2, PALETTE.cloak2);
    px(ctx, 1, 1, PALETTE.cloak3);
    addSingleTexture(scene, 'particle_blood', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(5, 5);
    rect(ctx, 1, 1, 3, 3, '#7e786d');
    px(ctx, 2, 1, '#a69f90');
    addSingleTexture(scene, 'particle_dust', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(6, 6);
    rect(ctx, 1, 1, 4, 4, '#2a2c36');
    rect(ctx, 2, 1, 2, 2, '#434654');
    addSingleTexture(scene, 'particle_smoke', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(5, 5);
    rect(ctx, 1, 1, 3, 3, PALETTE.flame1);
    rect(ctx, 2, 1, 2, 2, PALETTE.flame2);
    px(ctx, 2, 2, PALETTE.flame3);
    addSingleTexture(scene, 'particle_fire', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(5, 5);
    rect(ctx, 1, 2, 3, 1, '#68b5ff');
    rect(ctx, 2, 1, 1, 3, '#68b5ff');
    px(ctx, 2, 2, '#e3f4ff');
    addSingleTexture(scene, 'particle_magic', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(4, 4);
    rect(ctx, 1, 1, 2, 2, '#a755eb');
    px(ctx, 1, 1, '#e0b3ff');
    addSingleTexture(scene, 'particle_energy', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(4, 4);
    rect(ctx, 0, 1, 3, 2, PALETTE.stone3);
    px(ctx, 1, 1, PALETTE.stone5);
    addSingleTexture(scene, 'particle_fragment', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(5, 4);
    rect(ctx, 1, 1, 3, 2, '#5c3c24');
    px(ctx, 2, 1, '#825634');
    addSingleTexture(scene, 'particle_leaf', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(3, 5);
    rect(ctx, 1, 1, 1, 3, '#7294b5');
    px(ctx, 1, 3, '#b8d4ed');
    addSingleTexture(scene, 'particle_drop', canvas);
  }
  {
    const { canvas, ctx } = makeCanvas(2, 11);
    rect(ctx, 0, 0, 1, 11, 'rgba(176, 192, 214, 0.52)');
    addSingleTexture(scene, 'particle_rain', canvas);
  }

  // Pure White Soft Radial Glow Texture (supports accurate color tinting per light source)
  {
    const { canvas, ctx } = makeCanvas(256, 256);
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.36)');
    grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.11)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    addSingleTexture(scene, 'light_glow', canvas);
  }

  // Ground Mist / Atmospheric Fog Wisp (160x64)
  {
    const { canvas, ctx } = makeCanvas(160, 64);
    const grad = ctx.createRadialGradient(80, 32, 8, 80, 32, 76);
    grad.addColorStop(0, 'rgba(176, 186, 206, 0.24)');
    grad.addColorStop(0.55, 'rgba(140, 152, 174, 0.10)');
    grad.addColorStop(1, 'rgba(120, 130, 150, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 64);
    addSingleTexture(scene, 'fog_wisp', canvas);
  }
}

function generateInventoryWorldAssets(scene: Phaser.Scene): void {
  // Blacksmith Forge & Anvil (48x40, 2 frames)
  {
    const { canvas, ctx } = makeCanvas(96, 40);
    for (let f = 0; f < 2; f++) {
      const ox = f * 48;
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(ox + 3, 30, 42, 7);
      // Stone hearth on left
      rect(ctx, 4, 10, 22, 22, PALETTE.outline, ox, 0);
      rect(ctx, 5, 11, 20, 20, PALETTE.stone2, ox, 0);
      rect(ctx, 8, 14, 14, 9, PALETTE.flame0, ox, 0);
      rect(ctx, 10, 13 - f, 10, 8, PALETTE.flame1, ox, 0);
      rect(ctx, 12, 15 - f, 6, 5, f === 0 ? PALETTE.flame2 : PALETTE.flame3, ox, 0);
      // Heavy iron anvil on right
      rect(ctx, 28, 22, 16, 10, PALETTE.outline, ox, 0);
      rect(ctx, 29, 23, 14, 4, PALETTE.steel2, ox, 0);
      rect(ctx, 31, 27, 10, 4, PALETTE.steel0, ox, 0);
      rect(ctx, 27, 23, 3, 2, PALETTE.steel3, ox, 0);
    }
    addSlicedSheet(scene, 'prop_forge', canvas, 48, 40, 2, 1);
  }

  // World Loot Drop (20x20, 4 frames)
  {
    const { canvas, ctx } = makeCanvas(80, 20);
    for (let f = 0; f < 4; f++) {
      const ox = f * 20;
      const lift = f % 2 === 0 ? 0 : -1;
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(ox + 5, 14, 10, 3);
      rect(ctx, 6, 8 + lift, 8, 7, PALETTE.outline, ox, 0);
      rect(ctx, 7, 9 + lift, 6, 5, PALETTE.wood2, ox, 0);
      rect(ctx, 8, 7 + lift, 4, 2, PALETTE.gold1, ox, 0);
      // Gleam sparkle above pouch
      px(ctx, 10, 3 + lift, PALETTE.flame3, ox, 0);
      if (f % 2 === 1) {
        px(ctx, 9, 4 + lift, PALETTE.gold2, ox, 0);
        px(ctx, 11, 4 + lift, PALETTE.gold2, ox, 0);
      }
    }
    addSlicedSheet(scene, 'loot_drop', canvas, 20, 20, 4, 1);
  }

  // Gatherable Resource Nodes (32x32 each)
  // 1. Iron Vein
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(4, 23, 24, 6);
    rect(ctx, 6, 12, 20, 14, PALETTE.outline);
    rect(ctx, 7, 13, 18, 12, PALETTE.stone2);
    rect(ctx, 9, 9, 13, 6, PALETTE.stone3);
    rect(ctx, 10, 15, 4, 4, PALETTE.steel2);
    rect(ctx, 18, 14, 5, 4, PALETTE.steel3);
    rect(ctx, 14, 20, 4, 3, PALETTE.steel2);
    addSingleTexture(scene, 'node_iron', canvas);
  }

  // 2. Silver Vein
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(4, 23, 24, 6);
    rect(ctx, 6, 11, 20, 15, PALETTE.outline);
    rect(ctx, 7, 12, 18, 13, PALETTE.stone1);
    rect(ctx, 10, 8, 12, 6, PALETTE.stone2);
    rect(ctx, 9, 14, 5, 4, PALETTE.steel3);
    rect(ctx, 17, 13, 5, 5, PALETTE.steel4);
    px(ctx, 19, 14, '#ffffff');
    rect(ctx, 13, 19, 4, 3, PALETTE.steel4);
    addSingleTexture(scene, 'node_silver', canvas);
  }

  // 3. Corrupted Poison Root
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(6, 24, 20, 5);
    rect(ctx, 10, 15, 12, 11, PALETTE.outline);
    rect(ctx, 11, 16, 10, 9, PALETTE.moss0);
    rect(ctx, 12, 10, 3, 12, PALETTE.moss1);
    rect(ctx, 17, 12, 3, 10, PALETTE.moss2);
    rect(ctx, 8, 19, 5, 3, PALETTE.wood2);
    rect(ctx, 19, 20, 5, 3, PALETTE.wood2);
    px(ctx, 13, 11, '#78cc68');
    px(ctx, 18, 13, '#78cc68');
    addSingleTexture(scene, 'node_root', canvas);
  }

  // 4. Cursed Bone Pile
  {
    const { canvas, ctx } = makeCanvas(32, 32);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(4, 23, 24, 5);
    rect(ctx, 6, 17, 20, 9, PALETTE.outline);
    rect(ctx, 7, 18, 18, 7, PALETTE.stone1);
    rect(ctx, 9, 14, 7, 6, PALETTE.bone2);
    px(ctx, 11, 16, PALETTE.outline);
    px(ctx, 14, 16, PALETTE.outline);
    rect(ctx, 17, 17, 6, 3, PALETTE.bone1);
    rect(ctx, 11, 21, 9, 2, PALETTE.bone3);
    px(ctx, 19, 16, PALETTE.cloak3);
    addSingleTexture(scene, 'node_bones', canvas);
  }
}

export function generateAllPixelArtAssets(scene: Phaser.Scene): void {
  generateCharacterSpritesheets(scene);
  generateSlashFx(scene);
  generateAnimatedProps(scene);
  generateTilesAndProps(scene);
  generateInventoryWorldAssets(scene);
}
