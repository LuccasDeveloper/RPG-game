interface PauseMenuProps {
  onResume: () => void;
  onOpenCharacter: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onSave: () => void;
  onReturnToMenu: () => void;
}

export function PauseMenu({
  onResume,
  onOpenCharacter,
  onOpenMap,
  onOpenSettings,
  onSave,
  onReturnToMenu,
}: PauseMenuProps) {
  return (
    <div
      className="fixed inset-0 z-40 bg-[#070709]/80 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Menu de Pausa"
    >
      <div className="w-full max-w-sm bg-[#101014] border border-[#35302c] p-7">
        <h2 className="font-display text-2xl tracking-[0.18em] text-[#ebe3d4] text-center">
          PAUSADO
        </h2>
        <div className="w-12 h-px bg-[#8c1d24] mx-auto mt-3 mb-6" />

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] font-display tracking-[0.14em] text-sm border border-[#b83b44]/40 transition-colors cursor-pointer"
          >
            Retomar Jornada
          </button>

          <button
            type="button"
            onClick={onOpenCharacter}
            className="w-full py-2.5 px-4 bg-[#17171d] hover:bg-[#22222b] text-[#dcd3c4] font-display tracking-[0.12em] text-sm border border-[#2f2c2b] transition-colors cursor-pointer"
          >
            Personagem e Inventário
          </button>

          <button
            type="button"
            onClick={onOpenMap}
            className="w-full py-2.5 px-4 bg-[#17171d] hover:bg-[#22222b] text-[#dcd3c4] font-display tracking-[0.12em] text-sm border border-[#2f2c2b] transition-colors cursor-pointer"
          >
            Mapa das Regiões
          </button>

          <button
            type="button"
            onClick={onSave}
            className="w-full py-2.5 px-4 bg-[#17171d] hover:bg-[#22222b] text-[#dcd3c4] font-display tracking-[0.12em] text-sm border border-[#2f2c2b] transition-colors cursor-pointer"
          >
            Salvar Progresso
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 px-4 bg-[#17171d] hover:bg-[#22222b] text-[#dcd3c4] font-display tracking-[0.12em] text-sm border border-[#2f2c2b] transition-colors cursor-pointer"
          >
            Configurações
          </button>

          <div className="h-px bg-[#262426] my-1" />

          <button
            type="button"
            onClick={onReturnToMenu}
            className="w-full py-2.5 px-4 bg-transparent hover:bg-[#1e1518] text-[#b89f9a] hover:text-[#ebd0cb] font-display tracking-[0.12em] text-sm border border-[#3a2528] transition-colors cursor-pointer"
          >
            Voltar ao Menu Inicial
          </button>
        </div>
      </div>
    </div>
  );
}
