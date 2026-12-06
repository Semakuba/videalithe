import type { FeedbackType } from './FeedbackModal';
import type { LegalType } from './LegalModal';

export interface FooterProps {
  onNavigate: (page: 'home' | 'changelog') => void;
  onOpenFeedback: (type: FeedbackType) => void;
  onOpenDonate: () => void;
  onOpenLegal: (type: LegalType) => void;
}

export function Footer({
  onNavigate,
  onOpenFeedback,
  onOpenDonate,
  onOpenLegal,
}: FooterProps) {
  return (
    <footer className="border-t border-border-subtle bg-surface-base py-8 mt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Col 1 : Identité */}
        <div className="space-y-1">
          <p className="font-display text-base font-semibold text-ink-primary">
            Vidéalithe
          </p>
          <p className="text-xs font-mono text-ink-muted">
            v0.6.3 · Open source · AGPL-3.0
          </p>
        </div>

        {/* Col 2 : Liens */}
        <nav aria-label="Liens du pied de page" className="flex flex-col items-start gap-2 text-sm text-ink-secondary">
          <a
            href="https://github.com/Semakuba/videalithe#readme"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100"
          >
            Documentation
          </a>
          <button
            type="button"
            onClick={() => onNavigate('changelog')}
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100 text-left"
          >
            Changelog
          </button>
          <button
            type="button"
            onClick={() => onOpenFeedback('bug')}
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100 text-left"
          >
            Signaler un bug
          </button>
          <button
            type="button"
            onClick={() => onOpenFeedback('feature')}
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100 text-left"
          >
            Proposer une fonctionnalité
          </button>
        </nav>

        {/* Col 3 : Soutenir le projet */}
        <div className="space-y-2.5 flex flex-col items-start">
          <p className="font-display text-sm font-semibold text-ink-primary">
            Soutenir le projet
          </p>
          <button
            type="button"
            onClick={onOpenDonate}
            className="focus-ring h-9 px-4 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-sm font-semibold transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            Soutenir via Mobile Money
          </button>
          <a
            href="https://github.com/Semakuba/videalithe"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring rounded-sm text-xs text-ink-muted hover:text-ink-secondary transition-colors duration-100"
          >
            github.com/Semakuba/videalithe
          </a>
        </div>

        {/* Col 4 : Légal */}
        <nav aria-label="Informations légales" className="flex flex-col items-start gap-2 text-sm text-ink-secondary">
          <p className="font-display text-sm font-semibold text-ink-primary">
            Légal
          </p>
          <button
            type="button"
            onClick={() => onOpenLegal('mentions')}
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100 text-left"
          >
            Mentions légales
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100 text-left"
          >
            Politique de confidentialité
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('cookies')}
            className="focus-ring rounded-sm hover:text-ink-primary transition-colors duration-100 text-left"
          >
            Cookies
          </button>
        </nav>
      </div>
    </footer>
  );
}
