export interface ResultsHeaderProps {
  jobId: string;
  title: string | null;
  duration: number | null;
  language: string | null;
  onNewAnalysis: () => void;
}

const twoDigits = new Intl.NumberFormat('fr-FR', { minimumIntegerDigits: 2 });

function formatHeaderDuration(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return null;
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${twoDigits.format(mins)}:${twoDigits.format(secs)}`;
}

export function ResultsHeader({
  jobId,
  title,
  duration,
  language,
  onNewAnalysis,
}: ResultsHeaderProps) {
  const shortJobId = jobId.slice(0, 8);
  const formattedDuration = formatHeaderDuration(duration);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border-subtle">
      <div className="min-w-0 space-y-1">
        <h2 className="font-display text-xl font-semibold text-ink-primary">
          Résultats de l&apos;analyse
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-secondary">
          <span className="truncate max-w-[52ch]" title={title ?? undefined}>
            {title ?? `job #${shortJobId}`}
          </span>
          {formattedDuration && (
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {formattedDuration}
            </span>
          )}
          {language && (
            <span className="px-1.5 py-0.5 rounded bg-surface-base border border-border-subtle font-mono text-[11px] uppercase text-ink-secondary">
              {language}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="px-2.5 py-1 rounded-sm bg-surface-base border border-border-subtle font-mono text-xs text-ink-muted tabular-nums">
          job #{shortJobId}
        </span>
        <button
          type="button"
          onClick={onNewAnalysis}
          className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          Nouvelle analyse
        </button>
      </div>
    </header>
  );
}
