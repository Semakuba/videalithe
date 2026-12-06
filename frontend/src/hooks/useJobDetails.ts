import { useCallback, useEffect, useState } from 'react';
import type {
  JobResponse,
  ScenePalette,
} from '../components/AnalysisProgressBar.types';
import { mapBackendError } from '../lib/errorMapping';

export interface ResultsScenePalette extends ScenePalette {
  thumbnail_url?: string | null;
}

export interface ResultsJobResponse extends JobResponse {
  audio_url?: string | null;
  frame_urls?: string[] | null;
  scenes?: ResultsScenePalette[] | null;
}

export interface UseJobDetailsOptions {
  jobId: string;
  initialData?: ResultsJobResponse;
}

export interface UseJobDetailsResult {
  jobData: ResultsJobResponse | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

const FETCH_RESULTS_ERROR =
  'Impossible de charger les résultats de l\'analyse. Le serveur ne répond pas ou la session a expiré. Cliquez sur Réessayer ou lancez une nouvelle analyse.';

export function useJobDetails({
  jobId,
  initialData,
}: UseJobDetailsOptions): UseJobDetailsResult {
  const [jobData, setJobData] = useState<ResultsJobResponse | null>(
    initialData ?? null,
  );
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [fetchNonce, setFetchNonce] = useState(0);

  const refetch = useCallback(() => {
    setFetchNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (initialData && fetchNonce === 0) {
      setJobData(initialData);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/v1/jobs/${encodeURIComponent(jobId)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          let detail = '';
          try {
            const payload = (await response.json()) as { detail?: string };
            if (typeof payload?.detail === 'string') {
              detail = payload.detail;
            }
          } catch {
            detail = '';
          }
          throw new Error(detail || FETCH_RESULTS_ERROR);
        }
        return (await response.json()) as ResultsJobResponse;
      })
      .then((data) => {
        setJobData(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const raw = err instanceof Error ? err.message : '';
        setError(
          raw && raw !== FETCH_RESULTS_ERROR
            ? mapBackendError(raw)
            : FETCH_RESULTS_ERROR,
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [jobId, initialData, fetchNonce]);

  return {
    jobData,
    loading,
    error,
    refetch,
  };
}
