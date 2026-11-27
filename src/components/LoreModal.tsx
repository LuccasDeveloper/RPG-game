import { X } from 'lucide-react';
import type { LoreEntry } from '../types/game';

interface LoreModalProps {
  lore: LoreEntry;
  onClose: () => void;
}

export function LoreModal({ lore, onClose }: LoreModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 bg-[#070709]/84 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lore.title}
    >
      <div className="w-full max-w-lg bg-[#101014] border border-[#443a2e] p-7">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#292522]">
          <div>
            <h2 className="font-display text-lg sm:text-xl tracking-[0.12em] text-[#ede3d2]">
              {lore.title}
            </h2>
            <p className="text-xs text-[#9c9284] mt-1">{lore.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar inscrição"
            className="p-1 text-[#9e9689] hover:text-[#f0e8da] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm sm:text-[15px] text-[#cfc6b7] leading-relaxed">
          {lore.body.map((paragraph, idx) => (
            <p key={idx} className={idx > 0 ? 'italic text-[#dcd3c4]' : ''}>
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-7 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#1c1a1c] hover:bg-[#2a2626] text-[#ebe3d4] font-display tracking-[0.14em] text-xs border border-[#4a3f32] cursor-pointer"
          >
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
}
