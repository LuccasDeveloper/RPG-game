interface DeathOverlayProps {
  lostSouls: number;
  onRespawn: () => void;
}

export function DeathOverlay({ lostSouls, onRespawn }: DeathOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#070506]/88 flex flex-col items-center justify-center p-6 text-center"
      role="dialog"
      aria-modal="true"
      aria-label="Você Pereceu"
    >
      <div className="w-full max-w-xl border-y border-[#781b23]/75 bg-gradient-to-r from-transparent via-[#14090b]/90 to-transparent py-10 px-6">
        <h2 className="font-display text-4xl sm:text-5xl tracking-[0.26em] text-[#b52b36]">
          VOCÊ PERECEU
        </h2>

        <p className="mt-4 text-sm text-[#bfb6a8]">
          {lostSouls > 0
            ? `${lostSouls.toLocaleString('pt-BR')} almas permaneceram no local da sua queda. Retorne para recuperá-las antes de morrer novamente.`
            : 'A brasa do santuário o chama de volta ao reino em ruínas.'}
        </p>

        <button
          type="button"
          onClick={onRespawn}
          className="mt-8 px-7 py-3 bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] font-display tracking-[0.16em] text-sm border border-[#c2414c]/45 transition-colors cursor-pointer"
        >
          Despertar no Santuário
        </button>
      </div>
    </div>
  );
}
