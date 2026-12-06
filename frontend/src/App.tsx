import { useEffect, useState } from 'react';
import { AnalysisProgressBar } from './components/AnalysisProgressBar';
import { BatchProgressBar } from './components/BatchProgressBar';
import { CookieNotice } from './components/CookieNotice';
import { DonateModal } from './components/DonateModal';
import { FeaturesGrid } from './components/FeaturesGrid';
import { FeedbackButton } from './components/FeedbackButton';
import {
  FeedbackModal,
  type FeedbackType,
} from './components/FeedbackModal';
import { Footer } from './components/Footer';
import { HowItWorks } from './components/HowItWorks';
import { LegalModal, type LegalType } from './components/LegalModal';
import { ResultsView } from './components/ResultsView';
import { ThemeToggle } from './components/ThemeToggle';
import { UrlInputBar } from './components/UrlInputBar';
import { ChangelogPage } from './pages/ChangelogPage';

const ACTIVE_JOB_STORAGE_KEY = 'videalithe-active-job';
const ACTIVE_BATCH_STORAGE_KEY = 'videalithe-active-batch';
const ACTIVE_JOB_TTL_MS = 24 * 60 * 60 * 1000;

export function App() {
  const [activeJobId, setActiveJobId] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(ACTIVE_JOB_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as {
          jobId?: unknown;
          createdAt?: unknown;
        };
        if (
          typeof parsed.jobId === 'string' &&
          parsed.jobId.length > 0 &&
          typeof parsed.createdAt === 'number' &&
          Date.now() - parsed.createdAt < ACTIVE_JOB_TTL_MS
        ) {
          return parsed.jobId;
        }
        localStorage.removeItem(ACTIVE_JOB_STORAGE_KEY);
      }
    } catch {
      // Ignore malformed localStorage entries
    }
    return null;
  });

  const [activeBatchId, setActiveBatchId] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(ACTIVE_BATCH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as {
          batchId?: unknown;
          createdAt?: unknown;
        };
        if (
          typeof parsed.batchId === 'string' &&
          parsed.batchId.length > 0 &&
          typeof parsed.createdAt === 'number' &&
          Date.now() - parsed.createdAt < ACTIVE_JOB_TTL_MS
        ) {
          return parsed.batchId;
        }
        localStorage.removeItem(ACTIVE_BATCH_STORAGE_KEY);
      }
    } catch {
      // Ignore malformed localStorage entries
    }
    return null;
  });

  const [completedJobId, setCompletedJobId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<'home' | 'changelog'>('home');
  const [feedbackType, setFeedbackType] = useState<FeedbackType | null>(null);
  const [donateOpen, setDonateOpen] = useState(false);
  const [legalType, setLegalType] = useState<LegalType | null>(null);
  const [heroEntered, setHeroEntered] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setHeroEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleSubmit = (jobId: string) => {
    setActiveJobId(jobId);
    try {
      localStorage.setItem(
        ACTIVE_JOB_STORAGE_KEY,
        JSON.stringify({
          jobId,
          createdAt: Date.now(),
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const clearActiveJob = () => {
    try {
      localStorage.removeItem(ACTIVE_JOB_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setActiveJobId(null);
  };

  const handleSubmitBatch = (batchId: string) => {
    setActiveBatchId(batchId);
    try {
      localStorage.setItem(
        ACTIVE_BATCH_STORAGE_KEY,
        JSON.stringify({
          batchId,
          createdAt: Date.now(),
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const clearActiveBatch = () => {
    try {
      localStorage.removeItem(ACTIVE_BATCH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setActiveBatchId(null);
  };

  return (
    <>
      <div className="relative z-[1] min-h-screen text-ink-primary font-body flex flex-col">
        {/* Header Dual-Theme */}
        <header className="sticky top-0 z-30 border-b border-border bg-surface-base/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo-horizontal.svg"
              alt="Vidéalithe"
              className="hidden dark:block h-7 w-auto"
            />
            <img
              src="/logo-horizontal-light.svg"
              alt="Vidéalithe"
              className="block dark:hidden h-7 w-auto"
            />
            <span className="px-2 py-0.5 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-full bg-primary/15 text-primary border border-primary/40">
              alpha
            </span>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 flex flex-col items-center gap-6">
        {currentPage === 'changelog' ? (
          <ChangelogPage onNavigate={setCurrentPage} />
        ) : activeBatchId !== null ? (
          <BatchProgressBar
            batchId={activeBatchId}
            onNewAnalysis={clearActiveBatch}
          />
        ) : activeJobId !== null ? (
          <AnalysisProgressBar
            jobId={activeJobId}
            onComplete={() => {
              const finishedId = activeJobId;
              clearActiveJob();
              setCompletedJobId(finishedId);
            }}
            onRetry={clearActiveJob}
          />
        ) : completedJobId !== null ? (
          <ResultsView
            jobId={completedJobId}
            onNewAnalysis={() => setCompletedJobId(null)}
          />
        ) : (
          <div className="w-full">
            {/* Hero compact avec formulaire intégré */}
            <section
              aria-label="Présentation de Vidéalithe"
              className="relative overflow-hidden w-full px-6 pt-12 pb-10"
            >
              {/* Background décoratif : grid pattern + gradient radial subtil */}
              <div aria-hidden="true" className="absolute inset-0 -z-10">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,color-mix(in_oklch,var(--color-primary)_10%,transparent),transparent_70%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.15]" />
              </div>

              <div className="relative max-w-3xl mx-auto text-center space-y-5">
                {/* Badge */}
                <div
                  className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                    heroEntered
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-4'
                  }`}
                  style={{ transitionDelay: '0ms' }}
                >
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-semibold bg-primary/10 border border-primary/30 text-primary">
                    v0.6.3 — Alpha
                  </span>
                </div>

                {/* Titre */}
                <h1
                  className={`font-display text-4xl md:text-5xl font-bold tracking-tight text-ink-primary leading-[1.1] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                    heroEntered
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-4'
                  }`}
                  style={{ transitionDelay: '100ms' }}
                >
                  Analysez vos vidéos.
                  <br />
                  Comprenez leur impact.
                </h1>

                {/* Sous-titre */}
                <p
                  className={`text-base md:text-lg text-ink-secondary max-w-xl mx-auto leading-relaxed transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                    heroEntered
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-4'
                  }`}
                  style={{ transitionDelay: '200ms' }}
                >
                  Transcription, palettes, mouvement, synthèse IA. En quelques
                  minutes.
                </p>

                {/* FORMULAIRE INTÉGRÉ */}
                <div
                  id="url-input-bar"
                  className={`pt-2 max-w-2xl mx-auto transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                    heroEntered
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-4'
                  }`}
                  style={{ transitionDelay: '300ms' }}
                >
                  <UrlInputBar
                    onSubmit={handleSubmit}
                    onSubmitBatch={handleSubmitBatch}
                  />
                </div>

                {/* Lien GitHub */}
                <p className="text-sm text-ink-muted">
                  Open source ·{' '}
                  <a
                    href="https://github.com/Semakuba/videalithe"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="focus-ring rounded-sm underline hover:text-ink-primary transition-colors duration-150"
                  >
                    Voir sur GitHub
                  </a>
                </p>
              </div>
            </section>

            {/* Sections sous le hero */}
            <HowItWorks />
            <FeaturesGrid />
          </div>
        )}
      </main>

        <Footer
          onNavigate={setCurrentPage}
          onOpenFeedback={setFeedbackType}
          onOpenDonate={() => setDonateOpen(true)}
          onOpenLegal={setLegalType}
        />
      </div>

      {/* Modals et overlays hors du wrapper flex */}
      <FeedbackButton onClick={() => setFeedbackType('other')} />
      <CookieNotice onLearnMore={() => setLegalType('cookies')} />
      <FeedbackModal
        open={feedbackType !== null}
        initialType={feedbackType ?? 'other'}
        onClose={() => setFeedbackType(null)}
      />
      <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
      <LegalModal
        open={legalType !== null}
        type={legalType ?? 'mentions'}
        onClose={() => setLegalType(null)}
      />
    </>
  );
}

export default App;
