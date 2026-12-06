import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  MinusCircle,
} from 'lucide-react';
import { useJobWebSocket } from '../hooks/useJobWebSocket';
import type {
  AnalysisProgressBarProps,
  PipelineStepKey,
  StepVisualStatus,
} from './AnalysisProgressBar.types';

const CONNECTING_SPINNER_DELAY_MS = 150;

const STEPS: readonly {
  key: PipelineStepKey;
  label: string;
  tech: string | null;
}[] = [
  { key: 'QUEUED', label: "File d'attente", tech: null },
  { key: 'DOWNLOADING', label: 'Téléchargement', tech: 'yt-dlp' },
  { key: 'EXTRACTING_AUDIO', label: 'Extraction audio', tech: 'ffmpeg · WAV 16 kHz' },
  { key: 'TRANSCODING', label: 'Transcodage 480p', tech: 'ffmpeg H.264' },
  { key: 'TRANSCRIBING', label: 'Transcription', tech: 'Whisper word-level' },
  { key: 'EXTRACTING_FRAMES', label: 'Analyse visuelle', tech: 'OpenCV scènes & palettes' },
  { key: 'ANALYZING_MOTION', label: 'Analyse du mouvement', tech: 'Farnebäck optical flow' },
  { key: 'SYNTHESIZING', label: 'Synthèse multimodale', tech: 'Gemini multimodal' },
] as const;

const STEP_STATUS_SR: Record<StepVisualStatus, string> = {
  pending: 'En attente',
  running: 'En cours',
  completed: 'Terminé',
  failed: 'Erreur',
  skipped: 'Ignoré',
};

const durationFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatStepDuration(seconds: number): string {
  const rounded = Math.round(seconds * 10) / 10;
  return `${durationFormatter.format(rounded)} s`;
}

export function AnalysisProgressBar({
  jobId,
  onComplete,
  onRetry,
}: AnalysisProgressBarProps) {
  const { connectionState, jobData, error } = useJobWebSocket({ jobId });

  const [showConnectingSpinner, setShowConnectingSpinner] = useState(false);
  const [shimmerForward, setShimmerForward] = useState(false);
  const [durations, setDurations] = useState<Partial<Record<PipelineStepKey, string>>>({});

  const stepStartRef = useRef<Partial<Record<PipelineStepKey, number>>>({});
  const disconnectedStepsRef = useRef<Set<PipelineStepKey>>(new Set());
  const prevStepStatusesRef = useRef<Partial<Record<PipelineStepKey, StepVisualStatus>>>({});
  const lastActiveIndexRef = useRef<number>(0);

  const rawStatus = jobData?.status ?? 'QUEUED';
  const isCompleted = rawStatus === 'COMPLETED';
  const isFailed = rawStatus === 'FAILED' || connectionState === 'failed';
  const isUploadSource = jobData?.source === 'upload';

  const currentStepIndex = STEPS.findIndex((s) => s.key === rawStatus);
  if (currentStepIndex >= 0) {
    lastActiveIndexRef.current = currentStepIndex;
  }

  // Anti-flicker 150ms pour le spinner "connecting"
  useEffect(() => {
    if (connectionState !== 'connecting') {
      setShowConnectingSpinner(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowConnectingSpinner(true);
    }, CONNECTING_SPINNER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [connectionState]);

  // Animation barre indéterminée (translateX uniquement, jamais width)
  useEffect(() => {
    if (isCompleted || isFailed) {
      setShimmerForward(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setShimmerForward(true);
    });
    const interval = window.setInterval(() => {
      setShimmerForward((prev) => !prev);
    }, 1400);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
    };
  }, [isCompleted, isFailed, rawStatus]);

  const getStepStatus = (stepKey: PipelineStepKey, index: number): StepVisualStatus => {
    if (isUploadSource && stepKey === 'DOWNLOADING') {
      return 'skipped';
    }
    if (isCompleted) {
      return 'completed';
    }
    if (isFailed) {
      const failedIdx = lastActiveIndexRef.current;
      if (index < failedIdx) return 'completed';
      if (index === failedIdx) return 'failed';
      return 'pending';
    }
    if (currentStepIndex === -1) {
      return index === 0 ? 'running' : 'pending';
    }
    if (index < currentStepIndex) return 'completed';
    if (index === currentStepIndex) return 'running';
    return 'pending';
  };

  // Marquer les étapes en cours comme inconnues ("—") si déconnexion WebSocket
  useEffect(() => {
    if (connectionState !== 'disconnected') return;
    STEPS.forEach((step, idx) => {
      const st = getStepStatus(step.key, idx);
      if (st === 'running') {
        disconnectedStepsRef.current.add(step.key);
      }
    });
  });

  // Calcul des durées client entre running -> completed
  useEffect(() => {
    const nextDurations: Partial<Record<PipelineStepKey, string>> = {};
    let changed = false;

    STEPS.forEach((step, idx) => {
      const nextStatus = getStepStatus(step.key, idx);
      const prevStatus = prevStepStatusesRef.current[step.key];

      if (nextStatus === 'running' && prevStatus !== 'running') {
        stepStartRef.current[step.key] = performance.now();
      }

      if (nextStatus === 'completed' && prevStatus !== 'completed') {
        if (disconnectedStepsRef.current.has(step.key)) {
          nextDurations[step.key] = '—';
          changed = true;
        } else {
          const startedAt = stepStartRef.current[step.key];
          if (typeof startedAt === 'number') {
            const elapsedSec = (performance.now() - startedAt) / 1000;
            nextDurations[step.key] = formatStepDuration(elapsedSec);
          } else {
            nextDurations[step.key] = '—';
          }
          changed = true;
        }
      }

      prevStepStatusesRef.current[step.key] = nextStatus;
    });

    if (changed) {
      setDurations((prev) => ({ ...prev, ...nextDurations }));
    }
  });

  const headerTitle = isCompleted
    ? 'Analyse terminée'
    : isFailed
      ? "Échec de l'analyse"
      : 'Analyse en cours';

  const shortJobId = jobId.slice(0, 8);
  const currentStepLabel =
    currentStepIndex >= 0 ? STEPS[currentStepIndex].label : STEPS[0].label;

  return (
    <section
      role="region"
      aria-label="Progression de l'analyse"
      className="w-full max-w-[720px] rounded-lg bg-surface-card border border-border p-5 shadow-[var(--shadow-card)] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink-primary">
            {headerTitle}
          </h2>
          <div
            role="status"
            aria-live="polite"
            className="min-h-[20px] flex items-center gap-2 text-xs"
          >
            {connectionState === 'connecting' && !isCompleted && !isFailed && (
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                {showConnectingSpinner && (
                  <Loader2
                    size={13}
                    strokeWidth={1.5}
                    className="animate-[spin_900ms_linear_infinite]"
                    aria-hidden="true"
                  />
                )}
                <span>Connexion au suivi temps réel...</span>
              </span>
            )}
            {connectionState === 'disconnected' && !isCompleted && !isFailed && (
              <span className="text-status-warning">
                Connexion perdue. Reconnexion automatique...
              </span>
            )}
            {connectionState === 'connected' && !isCompleted && !isFailed && (
              <span className="sr-only">Étape en cours : {currentStepLabel}</span>
            )}
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-sm bg-surface-base border border-border-subtle font-mono text-xs text-ink-muted tabular-nums">
          job #{shortJobId}
        </span>
      </div>

      {/* Timeline verticale des 7 étapes */}
      <ul role="list" className="space-y-2.5">
        {STEPS.map((step, index) => {
          const status = getStepStatus(step.key, index);
          const durationLabel = durations[step.key];
          const techText =
            status === 'skipped' ? 'ignoré (fichier local)' : step.tech;

          return (
            <li
              key={step.key}
              role="listitem"
              className={`rounded-md px-3 py-2.5 transition-[opacity,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                status === 'running'
                  ? 'bg-surface-base border border-border-subtle'
                  : status === 'pending'
                    ? 'opacity-60'
                    : status === 'skipped'
                      ? 'opacity-70'
                      : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-full transition-[transform,opacity,color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] scale-100 opacity-100 ${
                      status === 'running'
                        ? 'bg-primary/15 text-primary'
                        : status === 'completed'
                          ? 'text-primary'
                          : status === 'failed'
                            ? 'text-status-error'
                            : 'text-ink-muted'
                    }`}
                  >
                    {status === 'pending' && (
                      <Circle size={16} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    {status === 'running' && (
                      <Loader2
                        size={16}
                        strokeWidth={1.5}
                        className="animate-[spin_900ms_linear_infinite]"
                        aria-hidden="true"
                      />
                    )}
                    {status === 'completed' && (
                      <CheckCircle2
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    )}
                    {status === 'failed' && (
                      <AlertCircle
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    )}
                    {status === 'skipped' && (
                      <MinusCircle
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    )}
                  </span>

                  <span className="sr-only">{STEP_STATUS_SR[status]}</span>

                  <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span
                      className={`text-sm ${
                        status === 'running'
                          ? 'font-medium text-ink-primary'
                          : status === 'completed'
                            ? 'text-ink-primary'
                            : status === 'failed'
                              ? 'font-medium text-status-error'
                              : 'text-ink-muted'
                      }`}
                    >
                      {step.label}
                    </span>

                    {techText && (
                      <span className="text-xs font-mono text-ink-muted">
                        {techText}
                      </span>
                    )}
                  </div>
                </div>

                {status === 'completed' && durationLabel && (
                  <span className="shrink-0 font-mono text-xs text-ink-secondary tabular-nums transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] opacity-100">
                    {durationLabel}
                  </span>
                )}
              </div>

              {status === 'running' && (
                <div
                  role="progressbar"
                  aria-label={`Progression : ${step.label}`}
                  className="mt-2.5 ml-10 h-1 rounded-full bg-surface-card overflow-hidden"
                >
                  <div
                    className="h-full w-2/5 rounded-full bg-primary transition-transform duration-[1400ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
                    style={{
                      transform: shimmerForward
                        ? 'translateX(200%)'
                        : 'translateX(-100%)',
                    }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* État final COMPLETED */}
      {isCompleted && jobData && (
        <div
          role="status"
          aria-live="polite"
          className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-center gap-2 text-sm text-status-success">
            <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Analyse terminée. Les résultats sont prêts.</span>
          </div>

          <button
            type="button"
            onClick={() => onComplete(jobData)}
            className="focus-ring h-9 px-4 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-sm font-semibold transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            Voir les résultats
          </button>
        </div>
      )}

      {/* État final FAILED */}
      {isFailed && (
        <div
          role="alert"
          className="pt-3 border-t border-border-subtle flex flex-wrap items-start justify-between gap-3 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-start gap-2 text-[13px] text-status-error max-w-[65ch]">
            <AlertCircle
              size={16}
              strokeWidth={1.5}
              className="shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              {error ??
                "L'analyse a été interrompue. Une erreur technique est survenue. Vérifiez la vidéo source puis cliquez sur Réessayer."}
            </span>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="focus-ring shrink-0 h-9 px-4 rounded-md bg-surface-base border border-border text-sm font-medium text-ink-primary hover:bg-surface-hover active:scale-[0.98] transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Réessayer
            </button>
          )}
        </div>
      )}
    </section>
  );
}
