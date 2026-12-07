import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useBatchPolling } from '../hooks/useBatchPolling';
import type {
  BatchProgressBarProps,
  BatchStatus,
} from './BatchProgressBar.types';

function getBatchBadgeClass(status: BatchStatus): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-status-success/15 border-status-success/40 text-status-success';
    case 'FAILED':
      return 'bg-status-error/15 border-status-error/40 text-status-error';
    case 'INTERRUPTED':
    case 'PARTIAL_FAILED':
      return 'bg-status-warning/15 border-status-warning/40 text-status-warning';
    case 'RUNNING':
      return 'bg-primary/15 border-primary/40 text-primary';
    default:
      return 'bg-surface-base border-border text-ink-muted';
  }
}

export function BatchProgressBar({
  batchId,
  onNewAnalysis,
}: BatchProgressBarProps) {
  const { batchData, loading, error, resume, exportJson } = useBatchPolling({
    batchId,
  });
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, [batchId]);

  const status: BatchStatus = batchData?.status ?? 'QUEUED';
  const jobs = batchData?.jobs ?? [];
  const total = batchData?.total ?? jobs.length;
  const completedCount = jobs.filter((j) => j.status === 'COMPLETED').length;
  const failedCount = jobs.filter((j) => j.status === 'FAILED').length;
  const processedCount = completedCount + failedCount;
  const percent = total > 0 ? Math.round((processedCount / total) * 100) : 0;

  const statusMessage = (() => {
    switch (status) {
      case 'COMPLETED':
        return `Analyse terminée. ${total} vidéos analysées.`;
      case 'PARTIAL_FAILED':
        return `${completedCount} analysées, ${failedCount} échouées.`;
      case 'FAILED':
        return "Aucun job n'a pu être traité.";
      case 'INTERRUPTED':
        return `Analyse interrompue. ${completedCount}/${total} analysées avant l'interruption. Les résultats sont conservés.`;
      default:
        return 'Traitement séquentiel en cours. Vous pouvez fermer cet onglet.';
    }
  })();

  return (
    <section
      aria-label={`Progression du lot ${batchId.slice(0, 8)}`}
      className="w-full max-w-3xl mx-auto rounded-lg bg-surface-card border border-border p-6 shadow-[var(--shadow-card)] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold text-ink-primary">
            Analyse en lot #{batchId.slice(0, 8)}
          </h2>
          <p
            aria-live="polite"
            className="text-sm font-mono text-ink-secondary tabular-nums"
          >
            {completedCount}/{total} analysées ({percent}%)
          </p>
          <p className="text-xs text-ink-muted font-mono">
            {batchData?.options?.frames_per_video ?? 12} frames/vidéo · Modèle:
            base · Limite: 3 min
          </p>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full border font-mono text-xs font-semibold ${getBatchBadgeClass(status)}`}
        >
          {status}
        </span>
      </div>

      {/* Barre de progression déterminée (scaleX) */}
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progression globale du lot"
        className="w-full h-2.5 rounded-full bg-surface-base border border-border-subtle overflow-hidden"
      >
        <div
          className="h-full w-full bg-primary origin-left transition-transform duration-[250ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      </div>

      {/* Message d'état */}
      <p
        role={status === 'FAILED' ? 'alert' : undefined}
        className={`text-sm ${
          status === 'FAILED'
            ? 'text-status-error'
            : status === 'INTERRUPTED'
              ? 'text-status-warning'
              : 'text-ink-secondary'
        }`}
      >
        {loading && !batchData ? 'Chargement du lot...' : statusMessage}
      </p>

      {error && (
        <p role="alert" className="text-xs text-status-error">
          {error}
        </p>
      )}

      {/* Liste scrollable des jobs */}
      <ul
        role="list"
        className="max-h-96 overflow-y-auto space-y-2 pr-1"
      >
        {jobs.map((job, idx) => {
          const isRunning =
            job.status !== 'QUEUED' &&
            job.status !== 'COMPLETED' &&
            job.status !== 'FAILED';
          const delayMs = idx < 20 ? idx * 50 : 0;

          return (
            <li
              key={job.job_id}
              role="listitem"
              className={`rounded-md bg-surface-base border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                job.status === 'FAILED'
                  ? 'border-status-error/50'
                  : job.status === 'COMPLETED'
                    ? 'border-status-success/40'
                    : isRunning
                      ? 'border-primary/50'
                      : 'border-border'
              } ${entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'}`}
              style={{ transitionDelay: `${delayMs}ms` }}
            >
              <div className="flex items-center gap-3 min-w-0">
                {job.status === 'COMPLETED' ? (
                  <CheckCircle2
                    size={16}
                    strokeWidth={1.5}
                    className="text-status-success shrink-0"
                    aria-hidden="true"
                  />
                ) : job.status === 'FAILED' ? (
                  <AlertCircle
                    size={16}
                    strokeWidth={1.5}
                    className="text-status-error shrink-0"
                    aria-hidden="true"
                  />
                ) : isRunning ? (
                  <Loader2
                    size={16}
                    strokeWidth={1.5}
                    className="text-primary shrink-0 animate-[spin_900ms_linear_infinite] motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Clock
                    size={16}
                    strokeWidth={1.5}
                    className="text-ink-muted shrink-0"
                    aria-hidden="true"
                  />
                )}

                <div className="min-w-0">
                  <p className="text-sm text-ink-primary truncate">
                    <span className="font-mono text-xs text-ink-muted mr-2">
                      {idx + 1}.
                    </span>
                    {job.title || job.url}
                  </p>
                  {job.status === 'FAILED' && job.error && (
                    <p role="alert" className="text-xs text-status-error truncate">
                      Échec — {job.error}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {typeof job.duration === 'number' && (
                  <span className="text-xs font-mono text-ink-muted tabular-nums">
                    {Math.round(job.duration)}s
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle font-mono text-[11px] text-ink-secondary">
                  {job.status}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Actions */}
      <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-end gap-3">
        {status === 'INTERRUPTED' && (
          <>
            <button
              type="button"
              onClick={() => void exportJson()}
              className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary inline-flex items-center gap-2 transition-[background-color,transform] duration-100"
            >
              <Download size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Exporter les résultats actuels</span>
            </button>
            <button
              type="button"
              onClick={() => void resume()}
              className="focus-ring h-9 px-4 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-sm font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-100"
            >
              <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Reprendre l&apos;analyse</span>
            </button>
          </>
        )}

        {(status === 'COMPLETED' || status === 'PARTIAL_FAILED') && (
          <>
            <button
              type="button"
              onClick={onNewAnalysis}
              className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary inline-flex items-center gap-2 transition-[background-color,transform] duration-100"
            >
              <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Nouvelle analyse</span>
            </button>
            <button
              type="button"
              onClick={() => void exportJson()}
              className="focus-ring h-9 px-4 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-sm font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-100"
            >
              <Download size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Exporter le rapport JSON</span>
            </button>
          </>
        )}

        {status === 'FAILED' && (
          <button
            type="button"
            onClick={onNewAnalysis}
            className="focus-ring h-9 px-4 rounded-md bg-surface-base border border-border hover:bg-surface-hover active:scale-[0.98] text-sm font-medium text-ink-primary inline-flex items-center gap-2 transition-[background-color,transform] duration-100"
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Nouvelle analyse</span>
          </button>
        )}
      </div>
    </section>
  );
}
