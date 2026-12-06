import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronRight,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useClipboardCopy } from '../hooks/useClipboardCopy';
import {
  useJobDetails,
  type ResultsJobResponse,
} from '../hooks/useJobDetails';
import { AISynthesisPanel } from './AISynthesisPanel';
import { AllFramesModal } from './AllFramesModal';
import { AllScenesModal } from './AllScenesModal';
import { FrameGallery } from './FrameGallery';
import { FrameLightbox } from './FrameLightbox';
import { PaletteSwatchCard } from './PaletteSwatchCard';
import { ResultsHeader } from './ResultsHeader';
import { TranscriptViewer } from './TranscriptViewer';

export interface ResultsViewProps {
  jobId: string;
  initialData?: ResultsJobResponse;
  onNewAnalysis: () => void;
}

export function ResultsView({
  jobId,
  initialData,
  onNewAnalysis,
}: ResultsViewProps) {
  const { jobData, loading, error, refetch } = useJobDetails({
    jobId,
    initialData,
  });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [framesModalOpen, setFramesModalOpen] = useState(false);
  const [scenesModalOpen, setScenesModalOpen] = useState(false);
  const [feedbackPrompt, setFeedbackPrompt] = useState({
    visible: false,
    answered: false,
  });
  const { copy, copiedText } = useClipboardCopy();

  useEffect(() => {
    const key = `feedback-prompt-${jobId}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      // Ignore storage errors
    }
    const timer = window.setTimeout(
      () => setFeedbackPrompt({ visible: true, answered: false }),
      5000,
    );
    return () => window.clearTimeout(timer);
  }, [jobId]);

  const dismissPrompt = () => {
    try {
      localStorage.setItem(`feedback-prompt-${jobId}`, 'true');
    } catch {
      // Ignore storage errors
    }
    setFeedbackPrompt({ visible: false, answered: true });
  };

  const submitQuick = async (sentiment: 'positive' | 'negative') => {
    try {
      await fetch('/api/v1/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: sentiment === 'positive' ? 'praise' : 'bug',
          message: `Quick feedback: ${sentiment}`,
          sentiment,
          context: { jobId, view: 'results' },
          user_agent: navigator.userAgent,
        }),
      });
    } finally {
      dismissPrompt();
    }
  };

  if (loading) {
    return (
      <section
        role="region"
        aria-label="Résultats de l'analyse"
        className="w-full max-w-5xl rounded-lg bg-surface-card border border-border p-6 shadow-[var(--shadow-card)] space-y-4 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
      >
        <div className="h-6 w-1/3 rounded bg-surface-base animate-pulse" />
        <div className="h-4 w-2/3 rounded bg-surface-base animate-pulse" />
        <div className="h-24 w-full rounded bg-surface-base animate-pulse" />
      </section>
    );
  }

  if (error || !jobData) {
    return (
      <section
        role="region"
        aria-label="Résultats de l'analyse"
        className="w-full max-w-5xl rounded-lg bg-surface-card border border-border p-6 shadow-[var(--shadow-card)] space-y-4 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
      >
        <div
          role="alert"
          className="flex items-start gap-2.5 text-sm text-status-error max-w-[65ch]"
        >
          <AlertCircle
            size={18}
            strokeWidth={1.5}
            className="shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            {error ??
              "Impossible de charger les résultats de l'analyse. Le serveur ne répond pas ou la session a expiré. Cliquez sur Réessayer ou lancez une nouvelle analyse."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={refetch}
            className="focus-ring h-9 px-4 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-sm font-semibold transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            Réessayer
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            Nouvelle analyse
          </button>
        </div>
      </section>
    );
  }

  const frames = jobData.frame_urls ?? [];
  const scenes = jobData.scenes ?? [];

  return (
    <section
      role="region"
      aria-label="Résultats de l'analyse"
      className="w-full max-w-5xl space-y-6 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] opacity-100"
    >
      <ResultsHeader
        jobId={jobId}
        title={jobData.title ?? null}
        duration={jobData.duration ?? null}
        language={jobData.language ?? null}
        onNewAnalysis={onNewAnalysis}
      />

      {feedbackPrompt.visible && !feedbackPrompt.answered && (
        <div
          role="status"
          aria-live="polite"
          className="bg-surface-base border border-border rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <p className="text-sm text-ink-secondary">
            Cette analyse vous a-t-elle été utile ?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void submitQuick('positive')}
              className="focus-ring h-8 px-3 rounded-md bg-surface-card border border-border hover:bg-surface-hover active:scale-[0.98] text-xs font-medium text-ink-primary inline-flex items-center gap-1.5 transition-[background-color,transform] duration-100"
            >
              <ThumbsUp size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Utile</span>
            </button>
            <button
              type="button"
              onClick={() => void submitQuick('negative')}
              className="focus-ring h-8 px-3 rounded-md bg-surface-card border border-border hover:bg-surface-hover active:scale-[0.98] text-xs font-medium text-ink-primary inline-flex items-center gap-1.5 transition-[background-color,transform] duration-100"
            >
              <ThumbsDown size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Pas utile</span>
            </button>
            <button
              type="button"
              onClick={dismissPrompt}
              aria-label="Fermer la question de satisfaction"
              className="focus-ring h-8 w-8 rounded-md text-ink-muted hover:text-ink-primary hover:bg-surface-hover inline-flex items-center justify-center transition-colors duration-100"
            >
              <X size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Colonne gauche (60%) : Transcription + Palettes */}
        <div className="lg:col-span-7 space-y-4">
          <TranscriptViewer
            transcript={jobData.transcript ?? []}
            audioUrl={jobData.audio_url ?? null}
            language={jobData.language ?? null}
            duration={jobData.duration ?? null}
            dominantEasing={jobData.dominant_easing ?? null}
          />

          <AISynthesisPanel
            aiSynthesis={jobData.ai_synthesis ?? null}
            aiSkippedReason={jobData.ai_skipped_reason ?? null}
            aiModelUsed={jobData.ai_model_used ?? null}
          />

          {scenes.length > 0 && (
            <section
              aria-label="Palettes par scène"
              className="bg-surface-card border border-border rounded-lg p-5 shadow-[var(--shadow-card)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-ink-primary">
                  Palettes par scène
                </h3>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {scenes.length} scène{scenes.length > 1 ? 's' : ''}
                </span>
              </div>

              {/* 4 premières scènes (pas de scroll interne) */}
              <div className="space-y-2">
                {scenes.slice(0, 4).map((scene, idx) => (
                  <PaletteSwatchCard
                    key={`${scene.scene_index}-${idx}`}
                    scene={scene}
                    onCopy={(val) => void copy(val)}
                    imagePosition={idx % 2 === 0 ? 'left' : 'right'}
                  />
                ))}
              </div>

              {/* Bouton "Voir tout" si > 4 scènes */}
              {scenes.length > 4 && (
                <button
                  type="button"
                  onClick={() => setScenesModalOpen(true)}
                  className="focus-ring w-full h-10 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] inline-flex items-center justify-center gap-2"
                >
                  <span>Voir les {scenes.length} scènes</span>
                  <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </section>
          )}
        </div>

        {/* Colonne droite (40%) : Frames uniquement (sticky desktop) */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-4">
            <FrameGallery
              jobId={jobId}
              frames={frames}
              onFrameClick={(idx) => setLightboxIndex(idx)}
              onViewAll={() => setFramesModalOpen(true)}
            />
          </div>
        </div>
      </div>

      {framesModalOpen && frames.length > 0 && (
        <AllFramesModal
          frames={frames}
          onFrameClick={(idx) => setLightboxIndex(idx)}
          onClose={() => setFramesModalOpen(false)}
        />
      )}

      {scenesModalOpen && scenes.length > 0 && (
        <AllScenesModal
          scenes={scenes}
          onCopy={(val) => void copy(val)}
          onClose={() => setScenesModalOpen(false)}
        />
      )}

      {lightboxIndex !== null && frames.length > 0 && (
        <FrameLightbox
          frames={frames}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      {copiedText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 px-3 py-2 rounded-md bg-surface-card border border-border shadow-[var(--shadow-floating)] text-sm text-ink-primary z-50 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          Copié dans le presse-papier
        </div>
      )}
    </section>
  );
}
