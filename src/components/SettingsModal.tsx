import { useState } from 'react';
import { Monitor, RotateCcw, Sliders, Volume2, X } from 'lucide-react';
import { DEFAULT_GRAPHICS_SETTINGS } from '../saves/defaultSave';
import type { CrtPreset, GameSettings, GraphicsSettings, ParticlesQuality } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

type SettingsTab = 'graphics' | 'audio' | 'controls';

const HEAL_HOTKEY_OPTIONS = ['Q', 'F', 'H'] as const;

const CRT_PRESET_OPTIONS: Array<{
  id: CrtPreset;
  label: string;
  desc: string;
  patch: Partial<GraphicsSettings>;
}> = [
  {
    id: 'off',
    label: 'Desativado',
    desc: 'Pixels nítidos sem curvatura nem scanlines',
    patch: {
      crtPreset: 'off',
      scanlines: false,
      chromaticAberration: false,
      vignette: true,
    },
  },
  {
    id: 'light',
    label: 'CRT Leve',
    desc: 'Scanlines suaves, vinheta sutil e fósforo discreto',
    patch: {
      crtPreset: 'light',
      scanlines: true,
      chromaticAberration: false,
      vignette: true,
    },
  },
  {
    id: 'classic',
    label: 'CRT Clássico',
    desc: 'Monitor de tubo retrô equilibrado com curvatura leve',
    patch: {
      crtPreset: 'classic',
      scanlines: true,
      chromaticAberration: true,
      vignette: true,
    },
  },
  {
    id: 'intense',
    label: 'CRT Intenso',
    desc: 'Estética analógica sombria pronunciada com máscara RGB',
    patch: {
      crtPreset: 'intense',
      scanlines: true,
      chromaticAberration: true,
      vignette: true,
    },
  },
];

const PARTICLES_OPTIONS: Array<{ id: ParticlesQuality; label: string }> = [
  { id: 'low', label: 'Baixa' },
  { id: 'medium', label: 'Média' },
  { id: 'high', label: 'Alta' },
];

export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('graphics');

  const update = (patch: Partial<GameSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const updateGraphics = (patch: Partial<GraphicsSettings>) => {
    onChange({
      ...settings,
      graphics: {
        ...settings.graphics,
        ...patch,
      },
    });
  };

  const g = settings.graphics;

  const controlRows: Array<[string, string]> = [
    ['W / A / S / D ou Setas', 'Movimentação em 8 direções'],
    ['Mouse Esquerdo ou J', 'Ataque Leve (combo de 2 golpes)'],
    ['Espaço ou K', 'Ataque Pesado (impacto e onda de choque)'],
    ['Mouse Direito ou L', 'Bloqueio com Escudo / Parry no instante do golpe'],
    ['Shift', 'Esquiva com invulnerabilidade e rastro fantasma'],
    ['E', 'Interagir (Santuário, Ferreiro, Mercador, Baús, Loot)'],
    ['1 / 2 / 3 / 4', 'Usar consumíveis da Barra de Atalhos'],
    [settings.healHotkey, 'Atalho rápido do Frasco de Cura'],
    ['R', 'Troca rápida entre Arma Principal e Secundária'],
    ['I / M / Esc', 'Inventário · Mapa · Menu de Pausa'],
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070709]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações"
    >
      <div className="gothic-panel w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#101014] border border-[#3d362e]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#272426]">
          <h2 className="font-display text-xl tracking-[0.16em] text-[#ebe3d4]">CONFIGURAÇÕES</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-1.5 text-[#a69e92] hover:text-[#f0e8da] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#262326] bg-[#0c0c10] px-4">
          <button
            type="button"
            onClick={() => setActiveTab('graphics')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-display tracking-[0.14em] border-b-2 transition-colors cursor-pointer ${
              activeTab === 'graphics'
                ? 'border-[#b8323b] text-[#f0e6d5]'
                : 'border-transparent text-[#948b7e] hover:text-[#d6ccbe]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>GRÁFICOS & CRT</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-display tracking-[0.14em] border-b-2 transition-colors cursor-pointer ${
              activeTab === 'audio'
                ? 'border-[#b8323b] text-[#f0e6d5]'
                : 'border-transparent text-[#948b7e] hover:text-[#d6ccbe]'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>ÁUDIO</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-display tracking-[0.14em] border-b-2 transition-colors cursor-pointer ${
              activeTab === 'controls'
                ? 'border-[#b8323b] text-[#f0e6d5]'
                : 'border-transparent text-[#948b7e] hover:text-[#d6ccbe]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>ATMOSFERA & CONTROLES</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {activeTab === 'graphics' && (
            <>
              {/* CRT Presets */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="font-display text-xs tracking-[0.18em] text-[#b49c74]">
                    MODO CRT (APENAS NO CENÁRIO — HUD PERMANECE NÍTIDO)
                  </h3>
                  <button
                    type="button"
                    onClick={() => updateGraphics({ ...DEFAULT_GRAPHICS_SETTINGS })}
                    className="inline-flex items-center gap-1.5 text-[11px] text-[#a99e8e] hover:text-[#efe6d6] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restaurar Padrão</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CRT_PRESET_OPTIONS.map((preset) => {
                    const active = g.crtPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updateGraphics(preset.patch)}
                        className={`p-2.5 text-left border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2a1518] border-[#a8323a] text-[#f5ece0]'
                            : 'bg-[#141419] border-[#2c292d] text-[#b8afa2] hover:border-[#5e503f]'
                        }`}
                      >
                        <div className="font-display text-xs tracking-[0.08em]">{preset.label}</div>
                        <div className="text-[10px] text-[#8f877b] mt-1 leading-snug">
                          {preset.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Post-processing & Lighting Toggles */}
              <div className="pt-4 border-t border-[#242226] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center justify-between gap-3 bg-[#0d0d11] border border-[#242226] px-3 py-2.5 text-xs text-[#d6cdbf] cursor-pointer">
                  <span>Scanlines (Linhas CRT)</span>
                  <input
                    type="checkbox"
                    checked={g.scanlines}
                    onChange={(e) => updateGraphics({ scanlines: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 bg-[#0d0d11] border border-[#242226] px-3 py-2.5 text-xs text-[#d6cdbf] cursor-pointer">
                  <span>Vinheta Atmosférica</span>
                  <input
                    type="checkbox"
                    checked={g.vignette}
                    onChange={(e) => updateGraphics({ vignette: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 bg-[#0d0d11] border border-[#242226] px-3 py-2.5 text-xs text-[#d6cdbf] cursor-pointer">
                  <span>Aberração Cromática Sutil</span>
                  <input
                    type="checkbox"
                    checked={g.chromaticAberration}
                    onChange={(e) => updateGraphics({ chromaticAberration: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 bg-[#0d0d11] border border-[#242226] px-3 py-2.5 text-xs text-[#d6cdbf] cursor-pointer">
                  <span>Bloom Controlado (Fogo/Magia)</span>
                  <input
                    type="checkbox"
                    checked={g.bloom}
                    onChange={(e) => updateGraphics({ bloom: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 bg-[#0d0d11] border border-[#242226] px-3 py-2.5 text-xs text-[#d6cdbf] cursor-pointer">
                  <span>Color Grading Dark Fantasy</span>
                  <input
                    type="checkbox"
                    checked={g.colorGrading}
                    onChange={(e) => updateGraphics({ colorGrading: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 bg-[#0d0d11] border border-[#242226] px-3 py-2.5 text-xs text-[#d6cdbf] cursor-pointer">
                  <span>Iluminação Dinâmica</span>
                  <input
                    type="checkbox"
                    checked={g.dynamicLighting}
                    onChange={(e) => updateGraphics({ dynamicLighting: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              {/* Particles Quality */}
              <div className="pt-4 border-t border-[#242226] flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#dfd6c7]">Qualidade de Partículas e Clima</div>
                  <div className="text-[11px] text-[#8d857a]">
                    Controla densidade de sangue, faíscas, cinzas, folhas e corvos
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {PARTICLES_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateGraphics({ particlesQuality: opt.id })}
                      className={`px-3 py-1.5 text-xs border cursor-pointer ${
                        g.particlesQuality === opt.id
                          ? 'bg-[#8c1d24] text-[#f5efe4] border-[#b83b44]'
                          : 'bg-[#15151b] text-[#b5ada0] border-[#2d2b30] hover:border-[#5c4f3d]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fine-tuning Sliders */}
              <div className="pt-4 border-t border-[#242226] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                    <span>Intensidade da Névoa</span>
                    <span className="font-mono-tabular">{Math.round(g.fogIntensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={g.fogIntensity}
                    onChange={(e) => updateGraphics({ fogIntensity: Number(e.target.value) })}
                    className="w-full accent-[#8c1d24] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                    <span>Contraste</span>
                    <span className="font-mono-tabular">{Math.round(g.contrast * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.3}
                    step={0.02}
                    value={g.contrast}
                    onChange={(e) => updateGraphics({ contrast: Number(e.target.value) })}
                    className="w-full accent-[#8c1d24] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                    <span>Saturação</span>
                    <span className="font-mono-tabular">{Math.round(g.saturation * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.3}
                    step={0.02}
                    value={g.saturation}
                    onChange={(e) => updateGraphics({ saturation: Number(e.target.value) })}
                    className="w-full accent-[#8c1d24] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                    <span>Brilho</span>
                    <span className="font-mono-tabular">{Math.round(g.brightness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.25}
                    step={0.02}
                    value={g.brightness}
                    onChange={(e) => updateGraphics({ brightness: Number(e.target.value) })}
                    className="w-full accent-[#8c1d24] cursor-pointer"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-4">
              <h3 className="font-display text-xs tracking-[0.18em] text-[#b49c74]">
                MIXAGEM DE ÁUDIO
              </h3>

              <label className="flex items-center justify-between gap-4 text-sm text-[#d4cbbd] cursor-pointer">
                <span>Silenciar Todo o Áudio</span>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => update({ muted: e.target.checked })}
                  className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                />
              </label>

              <div>
                <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                  <span>Volume Geral</span>
                  <span className="font-mono-tabular">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => update({ masterVolume: Number(e.target.value) })}
                  className="w-full accent-[#8c1d24] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                  <span>Ambiente e Música Sombria</span>
                  <span className="font-mono-tabular">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) => update({ musicVolume: Number(e.target.value) })}
                  className="w-full accent-[#8c1d24] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#b5ada0] mb-1">
                  <span>Efeitos de Combate e Passos</span>
                  <span className="font-mono-tabular">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => update({ sfxVolume: Number(e.target.value) })}
                  className="w-full accent-[#8c1d24] cursor-pointer"
                />
              </div>
            </div>
          )}

          {activeTab === 'controls' && (
            <>
              <div className="space-y-3.5">
                <h3 className="font-display text-xs tracking-[0.18em] text-[#b49c74]">
                  ATMOSFERA E ATALHOS
                </h3>

                <div className="flex items-center justify-between gap-4 text-sm text-[#d4cbbd]">
                  <span>Tecla de Atalho do Frasco de Cura</span>
                  <div className="flex items-center gap-1.5">
                    {HEAL_HOTKEY_OPTIONS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => update({ healHotkey: key })}
                        className={`px-3 py-1 text-xs font-mono-tabular border cursor-pointer ${
                          settings.healHotkey === key
                            ? 'bg-[#8c1d24] text-[#f5efe4] border-[#b83b44]'
                            : 'bg-[#15151b] text-[#b5ada0] border-[#2d2b30] hover:border-[#5c4f3d]'
                        }`}
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between gap-4 text-sm text-[#d4cbbd] cursor-pointer">
                  <span>Chuva Atmosférica e Relâmpagos Distantes</span>
                  <input
                    type="checkbox"
                    checked={settings.atmosphericRain}
                    onChange={(e) => update({ atmosphericRain: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 text-sm text-[#d4cbbd] cursor-pointer">
                  <span>Tremor de Câmera nos Impactos</span>
                  <input
                    type="checkbox"
                    checked={settings.screenShake}
                    onChange={(e) => update({ screenShake: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 text-sm text-[#d4cbbd] cursor-pointer">
                  <span>Exibir Barra de Controles no HUD</span>
                  <input
                    type="checkbox"
                    checked={settings.showControlsHint}
                    onChange={(e) => update({ showControlsHint: e.target.checked })}
                    className="accent-[#8c1d24] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-[#252326]">
                <h3 className="font-display text-xs tracking-[0.18em] text-[#b49c74] mb-3">
                  CONTROLES
                </h3>
                <div className="divide-y divide-[#1f1e22] border border-[#252328] bg-[#0c0c10]">
                  {controlRows.map(([keys, desc]) => (
                    <div
                      key={keys}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <span className="font-mono-tabular text-[#e2cfab]">{keys}</span>
                      <span className="text-[#a9a194]">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#262326] bg-[#0d0d11] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[#8c1d24] hover:bg-[#a62630] text-[#f5efe4] font-display tracking-[0.14em] text-xs cursor-pointer"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
