import { useCallback, useEffect, useState } from 'react';
import type {
  BatchExport,
  BatchResponse,
  BatchStatus,
} from '../components/BatchProgressBar.types';

export interface UseBatchPollingOptions {
  batchId: string | null;
  pollIntervalMs?: number;
}

export interface UseBatchPollingResult {
  batchData: BatchResponse | null;
  loading: boolean;
  error: string | null;
  resume: () => Promise<void>;
  exportJson: () => Promise<void>;
}

const TERMINAL_STATUSES = new Set<BatchStatus>([
  'COMPLETED',
  'FAILED',
  'PARTIAL_FAILED',
  'INTERRUPTED',
]);

export function useBatchPolling({
  batchId,
  pollIntervalMs = 2000,
}: UseBatchPollingOptions): UseBatchPollingResult {
  const [batchData, setBatchData] = useState<BatchResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(batchId));
  const [error, setError] = useState<string | null>(null);
  const [pollNonce, setPollNonce] = useState(0);

  useEffect(() => {
    if (!batchId) {
      setLoading(false);
      setBatchData(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let intervalId: number | null = null;
    setLoading(true);
    setError(null);

    const stopPolling = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const fetchBatch = async () => {
      try {
        const res = await fetch(`/api/v1/batches/${batchId}`);
        if (!res.ok) {
          throw new Error(`Erreur serveur (${res.status})`);
        }
        const data = (await res.json()) as BatchResponse;
        if (cancelled) return;
        setBatchData(data);
        setLoading(false);
        setError(null);
        if (TERMINAL_STATUSES.has(data.status)) {
          stopPolling();
        }
      } catch (err) {
        if (cancelled) return;
        setLoading(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de récupérer le statut du lot.',
        );
      }
    };

    void fetchBatch();
    intervalId = window.setInterval(() => {
      void fetchBatch();
    }, pollIntervalMs);

    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [batchId, pollIntervalMs, pollNonce]);

  const resume = useCallback(async () => {
    if (!batchId) return;
    setError(null);
    try {
      const res = await fetch(`/api/v1/batches/${batchId}/resume`, {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error(`Impossible de reprendre le lot (${res.status}).`);
      }
      setPollNonce((n) => n + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur lors de la reprise du lot.',
      );
    }
  }, [batchId]);

  const exportJson = useCallback(async () => {
    if (!batchId) return;
    setError(null);
    try {
      const res = await fetch(`/api/v1/batches/${batchId}/export`);
      if (!res.ok) {
        throw new Error(`Impossible d'exporter le lot (${res.status}).`);
      }
      const data = (await res.json()) as BatchExport;
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `videalithe-batch-${batchId.slice(0, 8)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erreur lors de l'export JSON.",
      );
    }
  }, [batchId]);

  return { batchData, loading, error, resume, exportJson };
}
