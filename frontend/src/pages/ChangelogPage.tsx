export interface ChangelogPageProps {
  onNavigate: (page: 'home' | 'changelog') => void;
}

interface ReleaseEntry {
  version: string;
  date: string;
  badge: 'Added' | 'Fixed';
  notes: string;
}

const RELEASES: readonly ReleaseEntry[] = [
  {
    version: 'v0.6.3',
    date: '6 décembre 2026',
    badge: 'Added',
    notes:
      'Feedback modal, mini-prompt, DonateModal Mobile Money, Changelog page, POST /api/v1/feedback',
  },
  {
    version: 'v0.6.0',
    date: '5 décembre 2026',
    badge: 'Added',
    notes:
      'AnalysisProgressBar WebSocket, AISynthesisPanel Gemini 3.5, ResultsView, media endpoints, Whisper int8, transcodage 480p',
  },
  {
    version: 'v0.5.0',
    date: '4 décembre 2026',
    badge: 'Added',
    notes: 'UploadTab',
  },
  {
    version: 'v0.4.0',
    date: '4 décembre 2026',
    badge: 'Added',
    notes: 'UrlInputBar, logo adaptatif, thème dark/light',
  },
  {
    version: 'v0.3.0',
    date: '3 décembre 2026',
    badge: 'Added',
    notes: 'Backend complet, WebSocket, 15 tests',
  },
  {
    version: 'v0.2.0',
    date: '2 décembre 2026',
    badge: 'Added',
    notes: 'Documentation, CI/CD, design system',
  },
  {
    version: 'v0.1.0',
    date: '1 décembre 2026',
    badge: 'Added',
    notes: 'Initial commit',
  },
] as const;

export function ChangelogPage({ onNavigate }: ChangelogPageProps) {
  return (
    <section
      aria-label="Changelog"
      className="w-full max-w-3xl mx-auto p-6 space-y-6"
    >
      <div className="space-y-1 pb-4 border-b border-border-subtle">
        <h2 className="font-display text-3xl font-bold text-ink-primary">
          Changelog
        </h2>
        <p className="text-sm text-ink-secondary">
          Historique des versions de Vidéalithe
        </p>
      </div>

      <div className="space-y-4">
        {RELEASES.map((release) => (
          <article
            key={release.version}
            className="bg-surface-card border border-border rounded-lg p-5 shadow-[var(--shadow-card)] space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-semibold text-ink-primary">
                  {release.version}
                </span>
                <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/30 font-mono text-xs text-primary">
                  {release.badge}
                </span>
              </div>
              <span className="font-mono text-xs text-ink-muted">
                {release.date}
              </span>
            </div>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {release.notes}
            </p>
          </article>
        ))}
      </div>

      <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          Merci à tous les contributeurs.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          Retour à l&apos;accueil
        </button>
      </div>
    </section>
  );
}
