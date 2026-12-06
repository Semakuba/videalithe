export interface AISynthesisPanelProps {
  aiSynthesis: string | null;
  aiSkippedReason: string | null;
  aiModelUsed: string | null;
}

export function AISynthesisPanel({
  aiSynthesis,
  aiSkippedReason,
  aiModelUsed,
}: AISynthesisPanelProps) {
  return (
    <section
      aria-label="Synthèse IA"
      className="relative bg-surface-card border border-border rounded-lg p-5 shadow-[var(--shadow-card)] overflow-hidden space-y-3"
    >
      <div
        aria-hidden="true"
        className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-primary/10 blur-2xl pointer-events-none"
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <h3 className="font-display text-lg font-semibold text-ink-primary">
          Synthèse IA
        </h3>
        {aiModelUsed && (
          <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/30 font-mono text-xs text-primary">
            {aiModelUsed}
          </span>
        )}
      </div>

      <div className="relative z-10">
        {aiSynthesis ? (
          <div className="text-sm text-ink-primary leading-relaxed whitespace-pre-line">
            {aiSynthesis}
          </div>
        ) : (
          <p className="text-sm text-ink-secondary leading-relaxed">
            Synthèse IA non disponible.{' '}
            {aiSkippedReason || "La clé API Gemini n'est pas configurée."}
          </p>
        )}
      </div>
    </section>
  );
}
