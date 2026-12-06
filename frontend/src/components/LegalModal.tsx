import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export type LegalType = 'mentions' | 'privacy' | 'cookies';

export interface LegalModalProps {
  open: boolean;
  type: LegalType;
  onClose: () => void;
}

const LEGAL_TITLES: Record<LegalType, string> = {
  mentions: 'Mentions légales',
  privacy: 'Politique de confidentialité',
  cookies: 'Gestion des cookies & stockage local',
};

export function LegalModal({ open, type, onClose }: LegalModalProps) {
  const [entered, setEntered] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      setEntered(false);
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
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={LEGAL_TITLES[type]}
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
          className={`w-full max-w-2xl max-h-[80vh] flex flex-col rounded-lg bg-surface-card border border-border shadow-[var(--shadow-floating)] transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            entered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border-subtle shrink-0">
            <h2 className="font-display text-lg font-semibold text-ink-primary">
              {LEGAL_TITLES[type]}
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre légale"
              className="focus-ring h-9 w-9 rounded-sm text-ink-secondary hover:bg-surface-hover active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              <X size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-5 overflow-y-auto space-y-5 text-sm text-ink-secondary leading-relaxed">
            {type === 'mentions' && (
              <>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Éditeur
                  </h3>
                  <p>
                    Vidéalithe est édité par <strong>Semakuba David</strong>{' '}
                    (personne physique).
                  </p>
                  <p>
                    Contact :{' '}
                    <a
                      href="mailto:semakubadavid931@gmail.com"
                      className="text-primary underline hover:text-primary-hover"
                    >
                      semakubadavid931@gmail.com
                    </a>
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Hébergement
                  </h3>
                  <p>
                    Instance locale (localhost) lors de l&apos;exécution en
                    auto-hébergement. L&apos;hébergeur final sera précisé lors
                    du déploiement en ligne.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Propriété intellectuelle
                  </h3>
                  <p>
                    Le code source de Vidéalithe est distribué sous licence
                    libre <strong>AGPL-3.0</strong>. Les contenus et visuels du
                    projet sont © 2026 Semakuba David.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Responsabilité
                  </h3>
                  <p>
                    Vidéalithe est fourni tel quel, sans garantie d&apos;aucune
                    sorte, expresse ou implicite.
                  </p>
                </section>
              </>
            )}

            {type === 'privacy' && (
              <>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Données collectées
                  </h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong>Feedback utilisateur</strong> : type, message,
                      sentiment et user-agent (stockage JSON local, conservé
                      jusqu&apos;à suppression manuelle).
                    </li>
                    <li>
                      <strong>URLs et médias analysés</strong> : URL soumise,
                      horodatage et résultats d&apos;analyse (stockage JSON et
                      fichiers temporaires locaux, conservés 24 h).
                    </li>
                    <li>
                      <strong>Tracking</strong> : aucun cookie de tracking et
                      aucun outil d&apos;analytics tiers.
                    </li>
                  </ul>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Utilisation &amp; partage des données
                  </h3>
                  <p>
                    Les données servent exclusivement à analyser les vidéos
                    soumises et à améliorer Vidéalithe.
                  </p>
                  <p>
                    Pour la synthèse créative, l&apos;API{' '}
                    <strong>Google Gemini</strong> reçoit jusqu&apos;à 12 frames
                    clés extraites et la transcription résumée de la vidéo.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Base légale &amp; conservation
                  </h3>
                  <p>
                    <strong>Base légale</strong> : intérêt légitime (exécution
                    de l&apos;analyse vidéo demandée) et consentement (envoi
                    volontaire de feedback).
                  </p>
                  <p>
                    <strong>Conservation</strong> : 24 heures pour les fichiers
                    vidéo/audio et résultats d&apos;analyse ; les retours
                    feedback sont conservés localement jusqu&apos;à suppression
                    manuelle.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Vos droits (RGPD)
                  </h3>
                  <p>
                    Vous disposez d&apos;un droit d&apos;accès, de
                    rectification et de suppression de vos données. Pour
                    l&apos;exercer, contactez{' '}
                    <a
                      href="mailto:semakubadavid931@gmail.com"
                      className="text-primary underline hover:text-primary-hover"
                    >
                      semakubadavid931@gmail.com
                    </a>
                    .
                  </p>
                </section>
              </>
            )}

            {type === 'cookies' && (
              <>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Aucun cookie de tracking
                  </h3>
                  <p>
                    Vidéalithe n&apos;utilise <strong>aucun cookie</strong>{' '}
                    publicitaire, analytique ou de suivi tiers.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-ink-primary">
                    Stockage local (localStorage)
                  </h3>
                  <p>
                    Seules des données techniques strictement nécessaires au
                    fonctionnement de l&apos;interface sont enregistrées dans le{' '}
                    <code>localStorage</code> de votre navigateur :
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <code>videalithe-theme</code> : mémorisation du thème
                      clair ou sombre.
                    </li>
                    <li>
                      <code>videalithe-active-job</code> : reprise d&apos;une
                      analyse en cours après rechargement (TTL 24 h).
                    </li>
                    <li>
                      <code>feedback-prompt-&#123;jobId&#125;</code> : évite de
                      réafficher la question de satisfaction après réponse ou
                      fermeture.
                    </li>
                    <li>
                      <code>cookie-notice-dismissed</code> : mémorise la
                      fermeture de ce bandeau d&apos;information.
                    </li>
                  </ul>
                  <p>
                    Ces informations restent strictement locales sur votre
                    appareil et ne sont jamais transmises à des tiers.
                  </p>
                </section>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border-subtle flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
