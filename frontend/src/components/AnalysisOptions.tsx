import { useState } from 'react';
import { Microscope, Scale, Settings, Zap } from 'lucide-react';

export interface AnalysisOptionsValue {
  frames_per_video: number;
}

export interface AnalysisOptionsProps {
  value: AnalysisOptionsValue;
  onChange: (value: AnalysisOptionsValue) => void;
}

const PRESETS = [
  { frames: 5, label: 'Rapide (5)', icon: Zap },
  { frames: 12, label: 'Équilibré (12)', icon: Scale },
  { frames: 30, label: 'Approfondi (30)', icon: Microscope },
] as const;

export function AnalysisOptions({ value, onChange }: AnalysisOptionsProps) {
  const [customOpen, setCustomOpen] = useState(
    () => !PRESETS.some((preset) => preset.frames === value.frames_per_video),
  );

  const clampFrames = (n: number) => Math.max(3, Math.min(50, Math.round(n)));

  return (
    <div className="rounded-md bg-surface-base border border-border-subtle p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-secondary">
          Paramètres avancés
        </span>

        <button
          type="button"
          onClick={() => setCustomOpen((prev) => !prev)}
          aria-expanded={customOpen}
          className="focus-ring h-7 px-2.5 rounded-sm text-xs font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-hover inline-flex items-center gap-1.5 transition-colors duration-100"
        >
          <Settings size={13} strokeWidth={1.5} aria-hidden="true" />
          <span>Personnaliser</span>
        </button>
      </div>

      {/* 3 presets pill */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => {
          const Icon = preset.icon;
          const active = value.frames_per_video === preset.frames;
          return (
            <button
              key={preset.frames}
              type="button"
              onClick={() => onChange({ frames_per_video: preset.frames })}
              aria-pressed={active}
              className={`focus-ring h-8 px-3 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-[background-color,border-color,color,transform] duration-100 active:scale-[0.98] motion-reduce:transition-none ${
                active
                  ? 'bg-primary border-primary text-[var(--color-text-on-primary)]'
                  : 'bg-surface-card border-border text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
              }`}
            >
              <Icon size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>

      {customOpen && (
        <div className="pt-2 border-t border-border-subtle space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="batch-frames-slider"
              className="font-medium text-ink-primary"
            >
              Frames envoyées à l&apos;IA
            </label>
            <span className="font-mono text-primary tabular-nums font-semibold">
              {value.frames_per_video} frames
            </span>
          </div>
          <input
            id="batch-frames-slider"
            type="range"
            min={3}
            max={50}
            step={1}
            value={value.frames_per_video}
            aria-label="Nombre de frames par vidéo"
            aria-valuemin={3}
            aria-valuemax={50}
            aria-valuenow={value.frames_per_video}
            onChange={(e) =>
              onChange({
                frames_per_video: clampFrames(Number(e.target.value)),
              })
            }
            className="focus-ring w-full accent-primary cursor-pointer"
          />
          <p className="text-[11px] text-ink-muted">
            Plus de frames = analyse plus détaillée mais plus lente
          </p>
        </div>
      )}
    </div>
  );
}
