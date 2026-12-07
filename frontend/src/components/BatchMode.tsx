import { useMemo, useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import {
  AnalysisOptions,
  type AnalysisOptionsValue,
} from './AnalysisOptions';
import {
  ALLOWED_EXTENSIONS,
  MAX_SIZE_MB,
  useFileValidation,
} from '../hooks/useFileValidation';
import { formatFileSize } from '../lib/fileFormat';

export interface BatchModeProps {
  onSubmit: (batchId: string) => void;
  disabled?: boolean;
}

type BatchSubTab = 'links' | 'files';

const MAX_URLS = 50;
const MAX_FILES = 20;
const ACTIVE_BATCH_STORAGE_KEY = 'videalithe-active-batch';
const BATCH_OPTIONS_STORAGE_KEY = 'videalithe-batch-options';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function BatchMode({ onSubmit, disabled = false }: BatchModeProps) {
  const [subTab, setSubTab] = useState<BatchSubTab>('links');
  const [rawText, setRawText] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [options, setOptions] = useState<AnalysisOptionsValue>(() => {
    try {
      const stored = localStorage.getItem(BATCH_OPTIONS_STORAGE_KEY);
      if (stored) {
        const parsedOpts = JSON.parse(stored) as { frames_per_video?: unknown };
        if (
          typeof parsedOpts.frames_per_video === 'number' &&
          parsedOpts.frames_per_video >= 3 &&
          parsedOpts.frames_per_video <= 50
        ) {
          return { frames_per_video: Math.round(parsedOpts.frames_per_video) };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return { frames_per_video: 12 };
  });

  const handleOptionsChange = (newOptions: AnalysisOptionsValue) => {
    setOptions(newOptions);
    try {
      localStorage.setItem(
        BATCH_OPTIONS_STORAGE_KEY,
        JSON.stringify(newOptions),
      );
    } catch {
      // Ignore storage errors
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { validateFile } = useFileValidation();

  const parsed = useMemo(() => {
    const lines = rawText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const invalidLines = lines
      .map((line, idx) => ({ line, lineNumber: idx + 1 }))
      .filter(({ line }) => !isValidHttpUrl(line));
    return { lines, invalidLines };
  }, [rawText]);

  const urlCount = parsed.lines.length;
  const hasInvalid = parsed.invalidLines.length > 0;
  const exceedsMaxUrls = urlCount > MAX_URLS;

  const canSubmitLinks =
    !disabled && !submitting && urlCount > 0 && !hasInvalid && !exceedsMaxUrls;
  const canSubmitFiles =
    !disabled &&
    !submitting &&
    selectedFiles.length > 0 &&
    selectedFiles.length <= MAX_FILES;

  const addFiles = (incoming: FileList | File[]) => {
    setFileError(null);
    setSubmitError(null);

    const nextFiles = [...selectedFiles];
    const errors: string[] = [];

    for (const file of Array.from(incoming)) {
      const check = validateFile(file);
      if (!check.valid) {
        if (check.error) errors.push(check.error);
        continue;
      }
      const duplicate = nextFiles.some(
        (existing) =>
          existing.name === file.name && existing.size === file.size,
      );
      if (duplicate) continue;
      if (nextFiles.length >= MAX_FILES) {
        errors.push(`Maximum ${MAX_FILES} fichiers par lot.`);
        break;
      }
      nextFiles.push(file);
    }

    setSelectedFiles(nextFiles);
    if (errors.length > 0) {
      setFileError(errors[0]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
    setFileError(null);
  };

  const handleLinksSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmitLinks) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/v1/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: parsed.lines, options }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          detail?: string;
        };
        throw new Error(
          errPayload.detail || `Erreur serveur (${res.status}).`,
        );
      }

      const data = (await res.json()) as { batch_id: string };
      try {
        localStorage.setItem(
          ACTIVE_BATCH_STORAGE_KEY,
          JSON.stringify({ batchId: data.batch_id, createdAt: Date.now() }),
        );
      } catch {
        // Ignore storage errors
      }
      onSubmit(data.batch_id);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Impossible de lancer l'analyse en lot.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilesSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmitFiles) return;

    setSubmitting(true);
    setSubmitError(null);
    setFileError(null);

    try {
      const formData = new FormData();
      for (const file of selectedFiles) {
        formData.append('files', file);
      }
      formData.append('options_json', JSON.stringify(options));

      const res = await fetch('/api/v1/batches/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          detail?: string;
        };
        throw new Error(
          errPayload.detail || `Erreur serveur (${res.status}).`,
        );
      }

      const data = (await res.json()) as { batch_id: string };
      try {
        localStorage.setItem(
          ACTIVE_BATCH_STORAGE_KEY,
          JSON.stringify({ batchId: data.batch_id, createdAt: Date.now() }),
        );
      } catch {
        // Ignore storage errors
      }
      onSubmit(data.batch_id);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Impossible d'envoyer les fichiers pour l'analyse en lot.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="panel-batch"
      role="tabpanel"
      aria-labelledby="tab-batch"
      className="w-full rounded-lg bg-surface-card border border-border p-5 shadow-[var(--shadow-card)] text-left space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-base font-semibold text-ink-primary">
          Analyser en lot
        </h2>

        <div className="inline-flex items-center gap-1 p-1 rounded-md bg-surface-base border border-border">
          <button
            type="button"
            onClick={() => {
              setSubTab('links');
              setSubmitError(null);
            }}
            className={`focus-ring min-h-[28px] px-3 rounded-sm text-xs font-medium transition-colors duration-100 ${
              subTab === 'links'
                ? 'bg-surface-card text-ink-primary shadow-[var(--shadow-card)]'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Liens
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('files');
              setSubmitError(null);
            }}
            className={`focus-ring min-h-[28px] px-3 rounded-sm text-xs font-medium transition-colors duration-100 ${
              subTab === 'files'
                ? 'bg-surface-card text-ink-primary shadow-[var(--shadow-card)]'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Fichiers
          </button>
        </div>
      </div>

      {subTab === 'links' ? (
        <form onSubmit={handleLinksSubmit} className="space-y-3">
          <div>
            <label htmlFor="batch-urls-textarea" className="sr-only">
              Liens des vidéos à analyser
            </label>
            <textarea
              id="batch-urls-textarea"
              aria-label="Liens des vidéos à analyser"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              disabled={disabled || submitting}
              placeholder="Collez vos liens (un par ligne)"
              className={`focus-ring w-full min-h-[200px] rounded-md bg-surface-base border p-3 text-sm font-mono text-ink-primary placeholder:text-ink-muted resize-y transition-colors duration-100 ${
                hasInvalid || exceedsMaxUrls
                  ? 'border-status-error text-status-error'
                  : 'border-border'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-ink-secondary">
              {urlCount} URL(s) détectée(s) · Traitement séquentiel (~
              {urlCount * 2} min estimées)
            </p>
            <span className="text-ink-muted font-mono">
              Une URL par ligne (max {MAX_URLS})
            </span>
          </div>

          {exceedsMaxUrls && (
            <p role="alert" className="text-xs text-status-error">
              Maximum 50 liens par lot.
            </p>
          )}

          {hasInvalid && (
            <p role="alert" className="text-xs text-status-error">
              Ligne(s) invalide(s) :{' '}
              {parsed.invalidLines
                .slice(0, 3)
                .map((item) => `#${item.lineNumber}`)
                .join(', ')}
              {parsed.invalidLines.length > 3
                ? ` (+${parsed.invalidLines.length - 3})`
                : ''}
              . Chaque ligne doit être une URL complète (http:// ou https://).
            </p>
          )}

          {submitError && (
            <p role="alert" className="text-xs text-status-error">
              {submitError}
            </p>
          )}

          <AnalysisOptions value={options} onChange={handleOptionsChange} />

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={!canSubmitLinks}
              className={`focus-ring h-10 px-5 rounded-md text-sm font-semibold inline-flex items-center gap-2 transition-[opacity,background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                canSubmitLinks
                  ? 'bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] cursor-pointer'
                  : 'bg-primary text-[var(--color-text-on-primary)] opacity-40 cursor-not-allowed'
              }`}
            >
              {submitting && (
                <Loader2
                  size={16}
                  strokeWidth={1.5}
                  className="animate-[spin_900ms_linear_infinite] motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              <span>Analyser tout ({urlCount})</span>
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleFilesSubmit} className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={`${ALLOWED_EXTENSIONS.join(',')},video/*`}
            onChange={(e) => {
              if (e.target.files) {
                addFiles(e.target.files);
              }
              e.target.value = '';
            }}
            className="sr-only"
          />

          <div
            role="button"
            tabIndex={0}
            aria-label="Déposer plusieurs fichiers vidéo"
            onClick={() => {
              if (!disabled && !submitting) {
                fileInputRef.current?.click();
              }
            }}
            onKeyDown={(e) => {
              if (
                (e.key === 'Enter' || e.key === ' ') &&
                !disabled &&
                !submitting
              ) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled && !submitting) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (!disabled && !submitting && e.dataTransfer.files.length > 0) {
                addFiles(e.dataTransfer.files);
              }
            }}
            className={`focus-ring rounded-md border-2 border-dashed p-6 text-center cursor-pointer transition-colors duration-150 ${
              dragOver
                ? 'border-primary bg-surface-hover'
                : 'border-border bg-surface-base hover:bg-surface-hover/60'
            }`}
          >
            <Upload
              size={28}
              strokeWidth={1.5}
              className="mx-auto text-primary mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-ink-primary">
              Déposez vos vidéos ou parcourez
            </p>
            <p className="text-xs text-ink-muted mt-1">
              MP4, MOV, WebM, MKV, AVI · {MAX_SIZE_MB} Mo max / fichier
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-ink-secondary">
              {selectedFiles.length} fichier(s) sélectionné(s) (max {MAX_FILES}
              )
            </p>
          </div>

          {selectedFiles.length > 0 && (
            <ul
              role="list"
              className="max-h-48 overflow-y-auto space-y-1.5 pr-1"
            >
              {selectedFiles.map((file, idx) => (
                <li
                  key={`${file.name}-${file.size}`}
                  role="listitem"
                  className="flex items-center justify-between gap-2 rounded-md bg-surface-base border border-border px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-ink-primary truncate font-medium">
                      {file.name}
                    </span>
                    <span className="text-ink-muted font-mono shrink-0">
                      {formatFileSize(file.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Retirer ${file.name}`}
                    className="focus-ring h-6 w-6 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-surface-hover inline-flex items-center justify-center shrink-0"
                  >
                    <X size={14} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {fileError && (
            <p role="alert" className="text-xs text-status-error">
              {fileError}
            </p>
          )}

          {submitError && (
            <p role="alert" className="text-xs text-status-error">
              {submitError}
            </p>
          )}

          <AnalysisOptions value={options} onChange={handleOptionsChange} />

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={!canSubmitFiles}
              className={`focus-ring h-10 px-5 rounded-md text-sm font-semibold inline-flex items-center gap-2 transition-[opacity,background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                canSubmitFiles
                  ? 'bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] cursor-pointer'
                  : 'bg-primary text-[var(--color-text-on-primary)] opacity-40 cursor-not-allowed'
              }`}
            >
              {submitting && (
                <Loader2
                  size={16}
                  strokeWidth={1.5}
                  className="animate-[spin_900ms_linear_infinite] motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              <span>Analyser tout ({selectedFiles.length})</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
