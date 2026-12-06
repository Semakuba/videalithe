import { useEffect, useRef, useState } from 'react';
import { ClipboardCopy, MessageCircle, X } from 'lucide-react';
import { useClipboardCopy } from '../hooks/useClipboardCopy';

export interface DonateModalProps {
  open: boolean;
  onClose: () => void;
}

type OperatorId = 'airtel' | 'mpesa' | 'orange';

const OPERATORS: readonly { id: OperatorId; label: string }[] = [
  { id: 'airtel', label: 'Airtel Money' },
  { id: 'mpesa', label: 'M-Pesa' },
  { id: 'orange', label: 'Orange Money' },
] as const;

export function DonateModal({ open, onClose }: DonateModalProps) {
  const [selectedOperator, setSelectedOperator] = useState<OperatorId>('airtel');
  const [entered, setEntered] = useState(false);
  const { copy, copiedText, reset } = useClipboardCopy();

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const phone = (import.meta.env.VITE_DONATE_PHONE as string | undefined)?.trim() ?? '';
  const whatsapp = (import.meta.env.VITE_DONATE_WHATSAPP as string | undefined)?.trim() ?? '';

  useEffect(() => {
    if (!open) {
      setEntered(false);
      reset();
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
            'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
      previouslyFocused?.focus();
    };
  }, [open, onClose, reset]);

  if (!open) return null;

  const isCopied = Boolean(copiedText);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Soutenir le projet"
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
              Soutenir Vidéalithe
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre de don"
              className="focus-ring h-9 w-9 rounded-sm text-ink-secondary hover:bg-surface-hover active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              <X size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <p className="text-sm text-ink-secondary leading-relaxed">
            Vidéalithe est gratuit et open-source. Si vous souhaitez soutenir le
            développement, envoyez un don via Mobile Money.
          </p>

          {!phone ? (
            <p className="text-sm text-ink-muted py-3 px-4 rounded-md bg-surface-base border border-border-subtle">
              Le lien de don sera bientôt disponible.
            </p>
          ) : (
            <>
              {/* Sélecteur visuel d'opérateur */}
              <div className="flex flex-wrap gap-2">
                {OPERATORS.map((op) => {
                  const active = selectedOperator === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setSelectedOperator(op.id)}
                      aria-pressed={active}
                      className={`focus-ring px-3 py-1.5 rounded-full text-xs font-medium border transition-[background-color,border-color,color] duration-100 ${
                        active
                          ? 'bg-primary/15 border-primary text-primary'
                          : 'bg-surface-base border-border text-ink-secondary hover:bg-surface-hover'
                      }`}
                    >
                      {op.label}
                    </button>
                  );
                })}
              </div>

              {/* Numéro en grand */}
              <div className="p-4 rounded-md bg-surface-base border border-border-subtle text-center">
                <p className="font-mono text-2xl font-semibold tabular-nums text-primary select-all">
                  {phone}
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void copy(phone)}
                  className="focus-ring flex-1 min-w-[150px] h-10 px-4 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
                >
                  <ClipboardCopy size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{isCopied ? 'Copié !' : 'Copier le numéro'}</span>
                </button>

                {whatsapp && (
                  <button
                    type="button"
                    onClick={() =>
                      window.open(`https://wa.me/${whatsapp}`, '_blank', 'noopener,noreferrer')
                    }
                    className="focus-ring flex-1 min-w-[150px] h-10 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  >
                    <MessageCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>Ouvrir WhatsApp</span>
                  </button>
                )}
              </div>
            </>
          )}

          <p className="text-xs text-ink-muted pt-2 border-t border-border-subtle">
            Les dons sont optionnels. Vidéalithe restera gratuit pour tous.
          </p>
        </div>
      </div>
    </div>
  );
}
