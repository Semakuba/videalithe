import { useState } from 'react';
import { AnalysisProgressBar } from './components/AnalysisProgressBar';
import { DonateModal } from './components/DonateModal';
import { FeedbackButton } from './components/FeedbackButton';
import {
  FeedbackModal,
  type FeedbackType,
} from './components/FeedbackModal';
import { Footer } from './components/Footer';
import { ResultsView } from './components/ResultsView';
import { ThemeToggle } from './components/ThemeToggle';
import { UrlInputBar } from './components/UrlInputBar';
import { ChangelogPage } from './pages/ChangelogPage';

const ACTIVE_JOB_STORAGE_KEY = 'videalithe-active-job';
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

  const [completedJobId, setCompletedJobId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<'home' | 'changelog'>('home');
  const [feedbackType, setFeedbackType] = useState<FeedbackType | null>(null);
  const [donateOpen, setDonateOpen] = useState(false);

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

  return (
    <div className="relative z-[1] min-h-screen text-ink-primary font-body flex flex-col">
      {/* Header Dual-Theme */}
      <header className="border-b border-border bg-surface-base/80 backdrop-blur-md">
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 flex flex-col items-center justify-center gap-6">
        {currentPage === 'changelog' ? (
          <ChangelogPage onNavigate={setCurrentPage} />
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
          <>
            <div className="w-full max-w-[720px] text-center space-y-2">
              <p className="text-xs font-mono uppercase tracking-widest text-primary">
                Station d&apos;Analyse Multimodale
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-ink-primary">
                Analyser une vidéo
              </h2>
              <p className="text-sm text-ink-secondary">
                Collez un lien TikTok, YouTube, Instagram, Facebook ou X pour
                extraire le transcript et l&apos;analyse des scènes.
              </p>
            </div>

            <UrlInputBar onSubmit={handleSubmit} />
          </>
        )}
      </main>

      <Footer
        onNavigate={setCurrentPage}
        onOpenFeedback={setFeedbackType}
        onOpenDonate={() => setDonateOpen(true)}
      />
      <FeedbackButton onClick={() => setFeedbackType('other')} />
      <FeedbackModal
        open={feedbackType !== null}
        initialType={feedbackType ?? 'other'}
        onClose={() => setFeedbackType(null)}
      />
      <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
    </div>
  );
}

export default App;
