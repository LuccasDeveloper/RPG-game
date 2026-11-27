import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { createAshenRealmsGame } from '../game/config';
import type { GameSettings, SaveData } from '../types/game';

interface GameCanvasProps {
  saveData: SaveData;
  settings: GameSettings;
}

export function GameCanvas({ saveData, settings }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const initialSaveRef = useRef<SaveData>(saveData);
  const initialSettingsRef = useRef<GameSettings>(settings);
  const [isCanvasFallback, setIsCanvasFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const game = createAshenRealmsGame(
      container,
      initialSaveRef.current,
      initialSettingsRef.current
    );
    gameRef.current = game;

    const checkRenderer = () => {
      setIsCanvasFallback(game.renderer?.type === Phaser.CANVAS);
    };
    if (game.isBooted) {
      checkRenderer();
    } else {
      game.events.once(Phaser.Core.Events.READY, checkRenderer);
    }

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    container.addEventListener('contextmenu', handleContextMenu);

    return () => {
      container.removeEventListener('contextmenu', handleContextMenu);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  const g = settings.graphics;
  const fallbackFilter = isCanvasFallback
    ? `contrast(${g.contrast}) saturate(${g.saturation}) brightness(${g.brightness})`
    : undefined;

  const fallbackScanOpacity =
    !isCanvasFallback || !g.scanlines
      ? 0
      : g.crtPreset === 'intense'
        ? 0.32
        : g.crtPreset === 'classic'
          ? 0.22
          : 0.14;

  const fallbackVignetteOpacity =
    !isCanvasFallback || !g.vignette
      ? 0
      : g.crtPreset === 'intense'
        ? 0.72
        : g.crtPreset === 'classic'
          ? 0.58
          : g.crtPreset === 'light'
            ? 0.44
            : 0.34;

  return (
    <div
      className="fixed inset-0 w-full h-full bg-[#09090c] overflow-hidden cursor-crosshair"
      aria-label="Tela de jogo ASHEN REALMS"
    >
      <div
        ref={containerRef}
        className="w-full h-full"
        style={fallbackFilter ? { filter: fallbackFilter } : undefined}
      />

      {/* Lightweight Canvas-renderer fallback overlay (strictly on the world canvas, never on React UI) */}
      {isCanvasFallback && fallbackScanOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: fallbackScanOpacity,
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.65) 3px)',
          }}
        />
      )}
      {isCanvasFallback && fallbackVignetteOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: fallbackVignetteOpacity,
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(4,4,8,0.92) 100%)',
          }}
        />
      )}
    </div>
  );
}
