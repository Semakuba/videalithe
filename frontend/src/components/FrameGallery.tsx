import { ChevronRight } from 'lucide-react';

export interface FrameGalleryProps {
  jobId: string;
  frames: string[];
  onFrameClick: (index: number) => void;
  onViewAll: () => void;
}

export function FrameGallery({
  jobId,
  frames,
  onFrameClick,
  onViewAll,
}: FrameGalleryProps) {
  return (
    <section
      aria-label="Frames clés"
      data-job-id={jobId}
      className="relative bg-surface-card border border-border rounded-lg p-5 shadow-[var(--shadow-card)] space-y-3 overflow-hidden"
    >
      {/* Halo teal subtil en arrière-plan */}
      <div
        aria-hidden="true"
        className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-primary/10 blur-3xl pointer-events-none"
      />

      <div className="relative z-10 flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-ink-primary">
          Frames clés
        </h3>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {frames.length} frame{frames.length > 1 ? 's' : ''}
        </span>
      </div>

      {frames.length === 0 ? (
        <p className="text-sm text-ink-secondary">Aucune frame extraite.</p>
      ) : (
        <>
          {/* Frame hero (première frame, pleine largeur) */}
          <button
            type="button"
            onClick={() => onFrameClick(0)}
            aria-label="Agrandir la frame 1 (aperçu principal)"
            className="focus-ring w-full rounded-md overflow-hidden group relative bg-surface-base border border-border-subtle aspect-video block transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.01]"
          >
            <img
              src={frames[0]}
              alt="Frame 1 (aperçu principal)"
              loading="eager"
              width={640}
              height={360}
              className="w-full h-full object-cover block"
            />
            <span className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/60 text-white text-xs font-mono">
              F1
            </span>
          </button>

          {/* Grid 3×2 (frames 2-7) */}
          {frames.length > 1 && (
            <div className="grid grid-cols-3 gap-2">
              {frames.slice(1, 7).map((frameUrl, index) => {
                const realIndex = index + 1;
                return (
                  <button
                    key={`${frameUrl}-${realIndex}`}
                    type="button"
                    onClick={() => onFrameClick(realIndex)}
                    aria-label={`Agrandir la frame ${realIndex + 1}`}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className="focus-ring rounded-md overflow-hidden group relative bg-surface-base border border-border-subtle aspect-video opacity-0 animate-[fadeSlideIn_300ms_ease-out_forwards] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.02]"
                  >
                    <img
                      src={frameUrl}
                      alt={`Frame ${realIndex + 1}`}
                      loading="lazy"
                      width={320}
                      height={180}
                      className="w-full h-full object-cover block"
                    />
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono opacity-0 group-hover:opacity-100 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
                      F{realIndex + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Bouton "Voir tout" (si > 7 frames) */}
          {frames.length > 7 && (
            <button
              type="button"
              onClick={onViewAll}
              className="focus-ring w-full h-10 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] inline-flex items-center justify-center gap-2"
            >
              <span>Voir les {frames.length} frames</span>
              <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </>
      )}
    </section>
  );
}
