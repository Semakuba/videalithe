import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export type FeedbackType = 'bug' | 'feature' | 'other';

export interface FeedbackModalProps {
  open: boolean;
  initialType: FeedbackType;
  onClose: () => void;
}

const FEEDBACK_TABS: readonly { id: FeedbackType; label: string }[] = [
  { id: 'bug', label: 'Bug' },
  { id: 'feature', label: 'Fonctionnalité' },
  { id: 'other', label: 'Autre' },
] as const;

export function FeedbackModal({
  open,
  initialType,
  onClose,
}: FeedbackModalProps) {
  const [selectedType, setSelectedType] = useState<FeedbackType>(initialType);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const successTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedType(initialType);
  }, [initialType, open]);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      return;
    }

    const raf = window.requestAnimationFrame(() => setEntered(true));
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const activeIdx = focusables.indexOf(
          document.activeElement as HTMLElement,
        );
        e.preventDefault();
        if (e.shiftKey) {
          const prevIdx =
            activeIdx <= 0 ? focusables.length - 1 : activeIdx - 1;
          focusables[prevIdx].focus();
        } else {
          const nextIdx =
            activeIdx === -1 || activeIdx >= focusables.length - 1
              ? 0
              : activeIdx + 1;
          focusables[nextIdx].focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch('/api/v1/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: selectedType,
          message: trimmed,
          context: { url: window.location.href },
          user_agent: navigator.userAgent,
        }),
      });

      if (!response.ok) {
        throw new Error('Erreur serveur');
      }

      setSubmitting(false);
      setSubmitted(true);
      successTimerRef.current = window.setTimeout(() => {
        setSubmitted(false);
        setMessage('');
        setSelectedType(initialType);
        onClose();
      }, 2000);
    } catch {
      setSubmitting(false);
      setSubmitError(
        "Impossible d'envoyer votre retour. Vérifiez la connexion au serveur puis réessayez.",
      );
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Envoyer un feedback"
      className="fixed inset-0 z-50"
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        onClick={onClose}
        className="fixed inset-0 flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-md rounded-lg bg-surface-card border border-border p-6 shadow-[var(--shadow-floating)] space-y-4 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            entered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-subtle">
            <h2 className="font-display text-lg font-semibold text-ink-primary">
              Votre avis compte
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre de feedback"
              className="focus-ring h-9 w-9 rounded-sm text-ink-secondary hover:bg-surface-hover active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              <X size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          {submitted ? (
            <p
              role="status"
              aria-live="polite"
              className="py-6 text-center text-sm font-medium text-status-success"
            >
              Merci ! Votre retour a bien été reçu.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 3 onglets pill */}
              <div className="flex flex-wrap gap-2">
                {FEEDBACK_TABS.map((tab) => {
                  const active = selectedType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedType(tab.id)}
                      aria-pressed={active}
                      className={`focus-ring px-3 py-1.5 rounded-full text-xs font-medium border transition-[background-color,border-color,color] duration-100 ${
                        active
                          ? 'bg-primary/15 border-primary text-primary'
                          : 'bg-surface-base border-border text-ink-secondary hover:bg-surface-hover'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <label htmlFor="feedback-message" className="sr-only">
                  Votre message
                </label>
                <textarea
                  id="feedback-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Décrivez votre retour..."
                  maxLength={2000}
                  className="focus-ring w-full min-h-[100px] rounded-md bg-surface-base border border-border p-3 text-base font-body text-ink-primary placeholder:text-ink-muted resize-y"
                />
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-status-error">
                  {submitError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!message.trim() || submitting}
                  aria-busy={submitting ? 'true' : 'false'}
                  className={`focus-ring h-9 px-4 rounded-md text-sm font-semibold transition-[opacity,background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    !message.trim() || submitting
                      ? 'bg-primary text-[var(--color-text-on-primary)] opacity-40 cursor-not-allowed'
                      : 'bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] cursor-pointer'
                  }`}
                >
                  {submitting ? 'Envoi...' : 'Envoyer'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
