import { useClipboardCopy } from '../hooks/useClipboardCopy';

export interface PaletteSwatchCardProps {
  scene: {
    scene_index: number;
    start: number;
    end: number;
    colors: string[];
    thumbnail_url?: string | null;
  };
  onCopy?: (text: string) => void;
  imagePosition?: 'left' | 'right';
}

const secondsFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatTime(seconds: number): string {
  return `${secondsFormatter.format(seconds)} s`;
}

export function PaletteSwatchCard({
  scene,
  onCopy,
  imagePosition = 'left',
}: PaletteSwatchCardProps) {
  const { copy: localCopy } = useClipboardCopy();

  const handleCopy = (value: string) => {
    if (onCopy) {
      onCopy(value);
    } else {
      void localCopy(value);
    }
  };

  return (
    <article
      className={`relative bg-surface-card border border-border rounded-md p-3 flex gap-3 items-center shadow-[var(--shadow-card)] overflow-hidden ${
        imagePosition === 'right' ? 'flex-row-reverse' : ''
      }`}
    >
      {/* Barre d'accent colorée */}
      {scene.colors.length > 0 && (
        <span
          aria-hidden="true"
          className={`absolute top-0 bottom-0 w-1 ${
            imagePosition === 'right' ? 'right-0' : 'left-0'
          }`}
          style={{ backgroundColor: scene.colors[0] }}
        />
      )}
      {scene.thumbnail_url ? (
        <img
          src={scene.thumbnail_url}
          alt={`Scène ${scene.scene_index + 1}`}
          loading="lazy"
          width={80}
          height={48}
          className="w-20 h-12 object-cover rounded-sm shrink-0 border border-border-subtle"
        />
      ) : (
        <div
          aria-hidden="true"
          className="w-20 h-12 rounded-sm bg-surface-base shrink-0 border border-border-subtle"
        />
      )}

      <div className="flex-1 min-w-0">
        <p className="font-mono text-xs text-ink-muted tabular-nums">
          Scène {scene.scene_index + 1}
        </p>
        <p className="font-mono text-[11px] text-ink-secondary tabular-nums">
          {formatTime(scene.start)} – {formatTime(scene.end)}
        </p>

        {scene.colors.length === 0 ? (
          <p className="text-xs text-ink-muted mt-1">
            Palette non disponible pour cette scène.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {scene.colors.map((color, idx) => {
              const upperHex = color.toUpperCase();
              return (
                <button
                  key={`${upperHex}-${idx}`}
                  type="button"
                  onClick={() => handleCopy(upperHex)}
                  aria-label={`Copier ${upperHex}`}
                  title={upperHex}
                  style={{ backgroundColor: color }}
                  className="h-6 w-6 rounded-sm border border-border-subtle focus-ring hover:scale-110 active:scale-95 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                />
              );
            })}
          </div>
        )}
      </div>

      {scene.colors.length > 0 && (
        <button
          type="button"
          onClick={() =>
            handleCopy(scene.colors.map((c) => c.toUpperCase()).join(', '))
          }
          className="focus-ring shrink-0 px-2 py-1 rounded-sm text-xs text-ink-muted hover:text-ink-primary hover:bg-surface-hover transition-colors duration-100"
        >
          Copier HEX
        </button>
      )}
    </article>
  );
}
