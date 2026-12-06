import { useCallback, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileVideo,
  FolderOpen,
  Upload,
  X,
} from 'lucide-react';
import { useFileUpload } from '../hooks/useFileUpload';
import {
  isDragItemSupported,
  useFileValidation,
} from '../hooks/useFileValidation';
import { formatFileSize } from '../lib/fileFormat';
import type { UploadTabProps, UploadTabState } from './UploadTab.types';

export function UploadTab({
  onSubmit,
  disabled = false,
  activeJobInProgress = false,
}: UploadTabProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDragInvalid, setIsDragInvalid] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [multiFileNotice, setMultiFileNotice] = useState<string | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const isDisabled = disabled || activeJobInProgress;

  const { validateFile } = useFileValidation();

  const handleUploadSuccess = useCallback(
    (jobId: string) => {
      setIsSubmitting(false);
      onSubmit(jobId);
    },
    [onSubmit],
  );

  const handleUploadError = useCallback((message: string) => {
    setIsSubmitting(false);
    setUploadError(message);
  }, []);

  const handleUploadCancel = useCallback(() => {
    setIsSubmitting(false);
    setSelectedFile(null);
    setUploadError(null);
    setValidationError(null);
    setMultiFileNotice(null);
    setCancelNotice('Upload annulé. Déposez un autre fichier pour lancer une analyse.');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const { uploadState, progress, startUpload, cancelUpload, reset } =
    useFileUpload({
      onSuccess: handleUploadSuccess,
      onError: handleUploadError,
      onCancel: handleUploadCancel,
    });

  const isUploading = uploadState === 'uploading' || isSubmitting;
  const isSuccess = uploadState === 'success';
  const activeError = validationError ?? uploadError;

  const currentState: UploadTabState = isSuccess
    ? 'success'
    : uploadState === 'uploading'
      ? 'uploading'
      : activeError
        ? 'error'
        : isDragOver
          ? 'drag-over'
          : selectedFile
            ? 'selected'
            : 'idle';

  const processIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || isDisabled || isUploading) return;

    const firstFile = fileList[0];
    const hasMultiple = fileList.length > 1;

    // Reset de l'état d'erreur ou d'annulation précédent
    setValidationError(null);
    setUploadError(null);
    setCancelNotice(null);
    reset();

    const result = validateFile(firstFile);
    if (!result.valid) {
      setSelectedFile(null);
      setMultiFileNotice(null);
      setValidationError(result.error);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setSelectedFile(firstFile);
    setMultiFileNotice(
      hasMultiple
        ? 'Plusieurs fichiers sélectionnés. Un seul fichier vidéo peut être analysé à la fois. Le premier fichier valide a été retenu.'
        : null,
    );
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processIncomingFiles(e.target.files);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isDisabled || isUploading || isSuccess) return;

    dragDepthRef.current += 1;
    setIsDragOver(true);

    const firstItem = e.dataTransfer.items?.[0];
    setIsDragInvalid(!isDragItemSupported(firstItem));
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isDisabled || isUploading || isSuccess) {
      e.dataTransfer.dropEffect = 'none';
      return;
    }
    e.dataTransfer.dropEffect = isDragInvalid ? 'none' : 'copy';
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
      setIsDragInvalid(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    setIsDragInvalid(false);

    if (isDisabled || isUploading || isSuccess) return;
    processIncomingFiles(e.dataTransfer.files);
  };

  const handleRemoveFile = () => {
    if (isDisabled || isUploading) return;
    setSelectedFile(null);
    setValidationError(null);
    setUploadError(null);
    setMultiFileNotice(null);
    setCancelNotice(null);
    reset();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDropZoneClick = () => {
    if (isDisabled || isUploading || isSuccess || selectedFile) return;
    fileInputRef.current?.click();
  };

  const handleDropZoneKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isDisabled || isUploading || isSuccess) return;

    if (e.key === 'Escape' && selectedFile) {
      e.preventDefault();
      handleRemoveFile();
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && !selectedFile) {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const handleStartUpload = async () => {
    if (!selectedFile || isDisabled || isUploading || isSuccess) return;
    setValidationError(null);
    setUploadError(null);
    setCancelNotice(null);
    setIsSubmitting(true);
    await startUpload(selectedFile);
  };

  const dropZoneBorderClass =
    currentState === 'error'
      ? 'border-status-error border-solid'
      : currentState === 'success'
        ? 'border-status-success border-solid'
        : currentState === 'drag-over'
          ? isDragInvalid
            ? 'border-status-error border-dashed cursor-not-allowed'
            : 'border-primary border-dashed bg-surface-hover'
          : selectedFile
            ? 'border-border border-solid'
            : 'border-border border-dashed hover:border-primary/60 hover:bg-surface-hover/40';

  return (
    <div
      id="panel-upload"
      role="tabpanel"
      aria-labelledby="tab-upload"
      className={`w-full transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isDisabled ? 'opacity-60' : 'opacity-100'
      }`}
    >
      <input
        ref={fileInputRef}
        id="video-file-input"
        type="file"
        accept=".mp4,.mov,.webm,.mkv,.avi"
        hidden
        disabled={isDisabled || isUploading}
        onChange={handleFileInputChange}
      />

      {/* Drop zone */}
      <div
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label="Zone de dépôt de fichier vidéo"
        aria-disabled={isDisabled ? 'true' : 'false'}
        aria-busy={uploadState === 'uploading' ? 'true' : 'false'}
        onClick={handleDropZoneClick}
        onKeyDown={handleDropZoneKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`focus-ring rounded-lg bg-surface-card border-2 p-5 shadow-[var(--shadow-card)] transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${dropZoneBorderClass} ${
          isDisabled
            ? 'cursor-not-allowed'
            : uploadState === 'uploading'
              ? 'cursor-wait'
              : !selectedFile
                ? 'cursor-pointer'
                : ''
        }`}
      >
        {!selectedFile ? (
          /* États idle / drag-over / error sans fichier sélectionné */
          <div className="min-h-[150px] flex flex-col items-center justify-center text-center gap-3">
            <Upload
              size={28}
              strokeWidth={1.5}
              className={
                currentState === 'drag-over' && !isDragInvalid
                  ? 'text-primary transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] scale-105'
                  : currentState === 'drag-over' && isDragInvalid
                    ? 'text-status-error'
                    : 'text-ink-muted'
              }
              aria-hidden="true"
            />

            <div className="space-y-1">
              <p className="text-base font-medium text-ink-primary">
                {currentState === 'drag-over'
                  ? isDragInvalid
                    ? 'Format non pris en charge'
                    : 'Relâchez pour déposer la vidéo'
                  : 'Déposez votre vidéo'}
              </p>
              {currentState !== 'drag-over' && (
                <p className="text-sm text-ink-secondary">
                  ou cliquez pour parcourir vos fichiers
                </p>
              )}
            </div>

            {currentState !== 'drag-over' && (
              <label
                htmlFor="video-file-input"
                onClick={(e) => e.stopPropagation()}
                className={`focus-ring inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-md bg-surface-base border border-border text-sm font-medium text-ink-primary transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isDisabled
                    ? 'pointer-events-none opacity-50'
                    : 'hover:bg-surface-hover active:scale-[0.98] cursor-pointer'
                }`}
              >
                <FolderOpen size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Parcourir</span>
              </label>
            )}

            <p className="text-xs font-mono text-ink-muted tabular-nums">
              MP4, MOV, WebM, MKV, AVI · 500 Mo max
            </p>
          </div>
        ) : (
          /* États selected / uploading / success / error réseau avec fichier */
          <div className="space-y-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] scale-100">
            <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-surface-base border border-border-subtle">
              <div className="flex items-center gap-3 min-w-0">
                <span className="shrink-0 inline-flex items-center justify-center h-9 w-9 rounded-sm bg-primary/15 text-primary transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">
                  {isSuccess ? (
                    <CheckCircle2
                      size={18}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  ) : (
                    <FileVideo
                      size={18}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    title={selectedFile.name}
                    className="text-base font-medium text-ink-primary truncate"
                  >
                    {selectedFile.name}
                  </p>
                  <p className="text-xs font-mono text-ink-secondary tabular-nums">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>

              {!isUploading && !isSuccess && (
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  disabled={isDisabled}
                  aria-label="Retirer le fichier sélectionné"
                  className="focus-ring shrink-0 h-9 w-9 rounded-sm text-ink-secondary hover:bg-surface-hover active:scale-[0.98] transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] inline-flex items-center justify-center"
                >
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>

            {uploadState === 'uploading' || isSuccess ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span
                    role="status"
                    aria-live="polite"
                    className="text-sm font-mono text-ink-secondary tabular-nums"
                  >
                    {isSuccess
                      ? 'Envoi terminé · 100%'
                      : `Envoi en cours... ${progress}%`}
                  </span>

                  {uploadState === 'uploading' && (
                    <button
                      type="button"
                      onClick={cancelUpload}
                      className="focus-ring h-8 px-3 rounded-sm text-[13px] font-medium text-ink-secondary hover:bg-surface-hover active:scale-[0.98] transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    >
                      Annuler
                    </button>
                  )}
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={isSuccess ? 100 : progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progression de l'envoi vidéo"
                  className="w-full h-1.5 rounded-full bg-surface-base overflow-hidden"
                >
                  <div
                    className="h-full w-full bg-primary origin-left transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    style={{
                      transform: `scaleX(${(isSuccess ? 100 : progress) / 100})`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-mono text-ink-muted tabular-nums">
                  MP4, MOV, WebM, MKV, AVI · 500 Mo max
                </p>

                <button
                  type="button"
                  onClick={handleStartUpload}
                  disabled={isDisabled || isSubmitting}
                  aria-busy={isSubmitting ? 'true' : 'false'}
                  className={`focus-ring shrink-0 h-10 px-4 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 transition-[opacity,transform,background-color] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    isDisabled || isSubmitting
                      ? 'bg-primary text-[var(--color-text-on-primary)] opacity-40 cursor-not-allowed'
                      : 'bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] cursor-pointer'
                  }`}
                >
                  <span>Analyser</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Feedback erreur Nielsen 3 temps */}
      {activeError && (
        <div
          id="upload-input-error"
          role="alert"
          className="mt-2 flex items-start justify-between gap-3 text-[13px] text-status-error transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-start gap-2 max-w-[65ch]">
            <AlertCircle
              size={16}
              strokeWidth={1.5}
              className="shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{activeError}</span>
          </div>

          {uploadError && selectedFile && !isDisabled && (
            <button
              type="button"
              onClick={handleStartUpload}
              className="focus-ring shrink-0 h-8 px-3 rounded-sm bg-surface-card border border-border text-xs font-medium text-ink-primary hover:bg-surface-hover active:scale-[0.98] transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      {/* Notice multi-fichiers ou annulation */}
      {!activeError && !isSuccess && (multiFileNotice || cancelNotice) && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 text-xs text-ink-secondary max-w-[65ch]"
        >
          {multiFileNotice ?? cancelNotice}
        </p>
      )}

      {/* Confirmation succès */}
      {isSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2 flex items-center gap-2 text-[13px] text-status-success transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>Vidéo prête. Lancement de l&apos;analyse...</span>
        </div>
      )}
    </div>
  );
}
