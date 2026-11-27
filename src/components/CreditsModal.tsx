import { X } from 'lucide-react';

interface CreditsModalProps {
  onClose: () => void;
}

export function CreditsModal({ onClose }: CreditsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#070709]/86 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Créditos"
    >
      <div className="w-full max-w-md bg-[#101014] border border-[#38332e] p-7">
        <div className="flex items-center justify-between pb-4 border-b border-[#272426]">
          <h2 className="font-display text-xl tracking-[0.16em] text-[#ebe3d4]">CRÉDITOS</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar créditos"
            className="p-1.5 text-[#a69e92] hover:text-[#f0e8da] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm text-[#c4bcb0] leading-relaxed">
          <div>
            <div className="font-display text-xs tracking-[0.18em] text-[#b49c74]">
              ASHEN REALMS
            </div>
            <p className="mt-1">
              RPG de Ação Dark Fantasy 2D Single-Player em Pixel Art original, projetado para
              exploração atmosférica e combate metódico baseado em habilidade.
            </p>
          </div>

          <div className="space-y-2 border-t border-[#242226] pt-4 text-xs text-[#9f978b]">
            <div className="flex justify-between">
              <span>Motor 2D e Física</span>
              <span className="text-[#dad2c4]">Phaser 3 · Arcade Physics</span>
            </div>
            <div className="flex justify-between">
              <span>Interface e Menus</span>
              <span className="text-[#dad2c4]">React · TypeScript · Tailwind CSS</span>
            </div>
            <div className="flex justify-between">
              <span>Spritesheets & Cenários</span>
              <span className="text-[#dad2c4]">Pixel Art Procedural Original</span>
            </div>
            <div className="flex justify-between">
              <span>Áudio & Atmosfera</span>
              <span className="text-[#dad2c4]">Síntese Web Audio API Original</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#1a1a20] hover:bg-[#26262f] text-[#e5ddd0] font-display tracking-[0.14em] text-xs border border-[#38332e] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
