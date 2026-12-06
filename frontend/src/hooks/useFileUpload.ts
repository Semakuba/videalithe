import { useCallback, useEffect, useRef, useState } from 'react';
import type { UploadState } from '../components/UploadTab.types';

const UPLOAD_FLICKER_DELAY_MS = 150;

const NETWORK_UPLOAD_ERROR =
  'Échec de l\'envoi vidéo. La connexion avec le serveur d\'analyse a été interrompue. Vérifiez votre réseau puis cliquez sur Réessayer.';

export interface UseFileUploadOptions {
  onSuccess?: (jobId: string) => void;
  onError?: (message: string) => void;
  onCancel?: () => void;
}

export interface UseFileUploadResult {
  uploadState: UploadState;
  progress: number;
  startUpload: (file: File) => Promise<void>;
  cancelUpload: () => void;
  reset: () => void;
}

export function useFileUpload({
  onSuccess,
  onError,
  onCancel,
}: UseFileUploadOptions = {}): UseFileUploadResult {
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);

  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const flickerTimerRef = useRef<number | null>(null);

  const clearFlickerTimer = useCallback(() => {
    if (flickerTimerRef.current !== null) {
      window.clearTimeout(flickerTimerRef.current);
      flickerTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearFlickerTimer();
      abortControllerRef.current?.abort();
    };
  }, [clearFlickerTimer]);

  const startUpload = useCallback(
    (file: File): Promise<void> => {
      clearFlickerTimer();
      abortControllerRef.current?.abort();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setProgress(0);

      // Anti-flicker : n'afficher 'uploading' qu'après 150ms
      flickerTimerRef.current = window.setTimeout(() => {
        setUploadState('uploading');
      }, UPLOAD_FLICKER_DELAY_MS);

      return new Promise<void>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        const handleAbortSignal = () => {
          xhr.abort();
        };
        controller.signal.addEventListener('abort', handleAbortSignal, {
          once: true,
        });

        xhr.open('POST', '/api/v1/jobs/upload');

        xhr.upload.onprogress = (event: ProgressEvent<EventTarget>) => {
          if (event.lengthComputable && event.total > 0) {
            const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
            setProgress(pct);
          }
        };

        xhr.onload = () => {
          clearFlickerTimer();
          controller.signal.removeEventListener('abort', handleAbortSignal);
          xhrRef.current = null;

          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const payload = JSON.parse(xhr.responseText);
              if (typeof payload?.job_id === 'string') {
                setProgress(100);
                setUploadState('success');
                onSuccess?.(payload.job_id);
                resolve();
                return;
              }
            } catch {
              // Réponse invalide traitée ci-dessous
            }
          }

          let detail = '';
          try {
            const errPayload = JSON.parse(xhr.responseText);
            if (typeof errPayload?.detail === 'string') {
              detail = errPayload.detail;
            }
          } catch {
            detail = '';
          }

          const message = detail
            ? `Échec de l'envoi vidéo. ${detail} Vérifiez le fichier puis cliquez sur Réessayer.`
            : NETWORK_UPLOAD_ERROR;

          setUploadState('error');
          onError?.(message);
          resolve();
        };

        xhr.onerror = () => {
          clearFlickerTimer();
          controller.signal.removeEventListener('abort', handleAbortSignal);
          xhrRef.current = null;
          setUploadState('error');
          onError?.(NETWORK_UPLOAD_ERROR);
          resolve();
        };

        xhr.onabort = () => {
          clearFlickerTimer();
          controller.signal.removeEventListener('abort', handleAbortSignal);
          xhrRef.current = null;
          setProgress(0);
          setUploadState('idle');
          onCancel?.();
          resolve();
        };

        const formData = new FormData();
        formData.append('file', file);
        xhr.send(formData);
      });
    },
    [clearFlickerTimer, onCancel, onError, onSuccess],
  );

  const cancelUpload = useCallback(() => {
    clearFlickerTimer();
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, [clearFlickerTimer]);

  const reset = useCallback(() => {
    clearFlickerTimer();
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    xhrRef.current = null;
    setProgress(0);
    setUploadState('idle');
  }, [clearFlickerTimer]);

  return {
    uploadState,
    progress,
    startUpload,
    cancelUpload,
    reset,
  };
}
