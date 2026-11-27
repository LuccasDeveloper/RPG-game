import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { GameSettings, SaveData } from '../types/game';

interface MainMenuProps {
  existingSave: SaveData | null;
  settings: GameSettings;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onToggleMute: () => void;
}

const TITLE_BACKDROP_URL = '/src/assets/images/title_ashenfall_ruins_1795164973034.jpg';

export function MainMenu({
  existingSave,
  settings,
  onNewGame,
  onContinue,
  onOpenSettings,
  onOpenCredits,
  onToggleMute,
}: MainMenuProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const ashCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Subtle drifting ash embers canvas over the title backdrop
  useEffect(() => {
    const canvas = ashCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 48 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: -0.25 - Math.random() * 0.45,
      vy: 0.25 + Math.random() * 0.55,
      size: Math.random() > 0.7 ? 3 : 2,
      ember: Math.random() > 0.84,
      alpha: 0.22 + Math.random() * 0.5,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.x += f.vx;
        f.y += f.vy;
        if (f.x < -10) f.x = canvas.width + 10;
        if (f.y > canvas.height + 10) {
          f.y = -10;
          f.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = f.ember
          ? `rgba(226, 140, 58, ${f.alpha})`
          : `rgba(206, 198, 186, ${f.alpha * 0.7})`;
        ctx.fillRect(Math.floor(f.x), Math.floor(f.y), f.size, f.size);
      }
      animId = window.requestAnimationFrame(tick);
    };
    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#09090b] text-[#dfd8cb] flex flex-col justify-between">
      {/* Bespoke generated dark fantasy pixel-art backdrop with resilient CSS fallback */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={TITLE_BACKDROP_URL}
            alt="Ruínas de Ashenfall sob céu cinzento com braseiro do santuário aceso"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-75"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#15171e] via-[#0e0f14] to-[#08080a]" />
        )}
        {/* Measured gothic readability scrims */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#08080b]/92 via-[#08080b]/62 to-[#08080b]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08080b]/95 via-transparent to-[#08080b]/55" />
      </div>

      {/* Ambient ash & ember particles */}
      <canvas
        ref={ashCanvasRef}
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top bar minimal mute affordance */}
      <header className="relative z-10 flex items-center justify-between px-8 md:px-14 pt-7">
        <span className="text-xs tracking-[0.22em] text-[#9e9689] font-display">
          CRÔNICAS DA RUÍNA CINZENTA
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={settings.muted ? 'Ativar áudio' : 'Silenciar áudio'}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs text-[#b8b0a2] hover:text-[#f0e8da] border border-[#2b2826] bg-[#0d0d10]/80 hover:border-[#594b3c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{settings.muted ? 'Áudio Silenciado' : 'Áudio Ativo'}</span>
        </button>
      </header>

      {/* Main Title & Vertical Action Menu */}
      <section className="relative z-10 px-8 md:px-14 max-w-2xl my-auto">
        <div className="w-16 h-px bg-[#8c1d24] mb-6" />

        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[0.14em] text-[#ebe3d4] leading-tight text-balance">
          ASHEN REALMS
        </h1>

        <p className="mt-4 max-w-lg text-sm sm:text-base text-[#b3aba0] leading-relaxed">
          O reino de Ashenfall sucumbiu à Ruína Cinzenta. Sem memória de quem foi, desperte junto à
          última brasa e enfrente o silêncio das ruínas.
        </p>

        <nav aria-label="Menu principal" className="mt-10 flex flex-col gap-3 w-full max-w-xs">
          <button
            type="button"
            onClick={onNewGame}
            className="w-full text-left px-5 py-3.5 bg-[#8c1d24] hover:bg-[#a5252e] text-[#f5efe4] font-display tracking-[0.14em] text-sm font-semibold border border-[#b83b44]/50 transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            Novo Jogo
          </button>

          <button
            type="button"
            onClick={onContinue}
            disabled={!existingSave}
            className={`w-full text-left px-5 py-3.5 font-display tracking-[0.14em] text-sm border transition-colors duration-150 whitespace-nowrap ${
              existingSave
                ? 'bg-[#141418]/90 hover:bg-[#1e1d23] text-[#e5ddd0] border-[#38332e] hover:border-[#8a7254] cursor-pointer'
                : 'bg-[#101014]/55 text-[#5b564f] border-[#222024] cursor-not-allowed'
            }`}
          >
            <span className="flex items-center justify-between gap-4">
              <span>Continuar</span>
              {existingSave && (
                <span className="text-[11px] font-mono-tabular tracking-normal text-[#b0966b]">
                  Nível {existingSave.level} · {existingSave.souls} Almas
                </span>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full text-left px-5 py-3 bg-[#111115]/85 hover:bg-[#1a1a20] text-[#cfc7b8] hover:text-[#f2eadc] font-display tracking-[0.14em] text-sm border border-[#29272b] hover:border-[#4b453e] transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            Configurações
          </button>

          <button
            type="button"
            onClick={onOpenCredits}
            className="w-full text-left px-5 py-3 bg-[#111115]/85 hover:bg-[#1a1a20] text-[#cfc7b8] hover:text-[#f2eadc] font-display tracking-[0.14em] text-sm border border-[#29272b] hover:border-[#4b453e] transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            Créditos
          </button>
        </nav>
      </section>

      {/* Quiet bottom footer */}
      <footer className="relative z-10 px-8 md:px-14 pb-7 flex flex-wrap items-center justify-between gap-4 text-xs text-[#888076]">
        <span>Single-Player Action RPG · Salvamento Local</span>
        <span className="font-mono-tabular">WASD Mover · Mouse Atacar/Bloquear · Shift Esquivar · E Interagir</span>
      </footer>
    </main>
  );
}
