import { useEffect, useRef, useState } from 'react';
import type {
  ConnectionState,
  JobResponse,
} from '../components/AnalysisProgressBar.types';
import { mapBackendError } from '../lib/errorMapping';

const HEARTBEAT_INTERVAL_MS = 25_000;
const BASE_RECONNECT_DELAY_MS = 1_000;
const MAX_RECONNECT_DELAY_MS = 5_000;
const ACTIVE_JOB_STORAGE_KEY = 'videalithe-active-job';

const JOB_NOT_FOUND_ERROR =
  "Session d'analyse introuvable. Ce traitement a expiré ou n'existe plus. Lancez une nouvelle analyse.";

export interface UseJobWebSocketOptions {
  jobId: string | null;
  onJobState?: (payload: JobResponse) => void;
  onJobProgress?: (payload: JobResponse) => void;
  onJobFailed?: (error: string) => void;
  onJobCompleted?: (payload: JobResponse) => void;
}

export interface UseJobWebSocketResult {
  connectionState: ConnectionState;
  jobData: JobResponse | null;
  error: string | null;
}

interface WsIncomingMessage {
  event?: string;
  job_id?: string;
  status?: string;
  error?: string;
  payload?: JobResponse;
}

function clearStoredActiveJob(): void {
  try {
    localStorage.removeItem(ACTIVE_JOB_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function useJobWebSocket({
  jobId,
  onJobState,
  onJobProgress,
  onJobFailed,
  onJobCompleted,
}: UseJobWebSocketOptions): UseJobWebSocketResult {
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    jobId ? 'connecting' : 'idle',
  );
  const [jobData, setJobData] = useState<JobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const callbacksRef = useRef({
    onJobState,
    onJobProgress,
    onJobFailed,
    onJobCompleted,
  });
  callbacksRef.current = {
    onJobState,
    onJobProgress,
    onJobFailed,
    onJobCompleted,
  };

  useEffect(() => {
    if (!jobId) {
      setConnectionState('idle');
      setJobData(null);
      setError(null);
      return;
    }

    let isDisposed = false;
    let isTerminal = false;
    let attempt = 0;
    let ws: WebSocket | null = null;
    let heartbeatTimer: number | null = null;
    let reconnectTimer: number | null = null;

    const cleanup = (closeSocket = true) => {
      if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (closeSocket && ws) {
        const current = ws;
        ws = null;
        if (
          current.readyState === WebSocket.OPEN ||
          current.readyState === WebSocket.CONNECTING
        ) {
          current.close(1000);
        }
      }
    };

    const connect = () => {
      if (isDisposed || isTerminal) return;

      setConnectionState((prev) =>
        prev === 'disconnected' ? 'disconnected' : 'connecting',
      );

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/v1/ws/jobs/${encodeURIComponent(jobId)}`;
      const socket = new WebSocket(wsUrl);
      ws = socket;

      socket.onopen = () => {
        if (isDisposed || isTerminal) {
          socket.close(1000);
          return;
        }
        attempt = 0;
        setConnectionState('connected');

        if (heartbeatTimer !== null) {
          window.clearInterval(heartbeatTimer);
        }
        heartbeatTimer = window.setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send('PING');
          }
        }, HEARTBEAT_INTERVAL_MS);
      };

      socket.onmessage = (event: MessageEvent<string>) => {
        if (isDisposed) return;

        let data: WsIncomingMessage;
        try {
          data = JSON.parse(event.data) as WsIncomingMessage;
        } catch {
          return;
        }

        if (data.event === 'PONG') {
          return;
        }

        const payload = data.payload;
        if (payload) {
          setJobData(payload);
        }

        const currentStatus = payload?.status ?? data.status;

        if (data.event === 'JOB_FAILED' || currentStatus === 'FAILED') {
          isTerminal = true;
          clearStoredActiveJob();
          const rawErr = payload?.error ?? data.error ?? '';
          const mappedError = mapBackendError(rawErr);
          setError(mappedError);
          setConnectionState('failed');
          callbacksRef.current.onJobFailed?.(mappedError);
          // Cleanup obligatoire sur état terminal FAILED
          cleanup(true);
          return;
        }

        if (currentStatus === 'COMPLETED' && payload) {
          isTerminal = true;
          clearStoredActiveJob();
          setError(null);
          setConnectionState('connected');
          callbacksRef.current.onJobCompleted?.(payload);
          // Cleanup obligatoire sur état terminal COMPLETED
          cleanup(true);
          return;
        }

        if (data.event === 'JOB_STATE' && payload) {
          callbacksRef.current.onJobState?.(payload);
        } else if (
          (data.event === 'JOB_PROGRESS' || data.event === 'JOB_QUEUED') &&
          payload
        ) {
          callbacksRef.current.onJobProgress?.(payload);
        }
      };

      socket.onclose = (closeEvent: CloseEvent) => {
        if (heartbeatTimer !== null) {
          window.clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }

        if (isDisposed || isTerminal) {
          return;
        }

        // Cleanup obligatoire sur code 4004 (job introuvable) : arrêt définitif
        if (closeEvent.code === 4004) {
          isTerminal = true;
          clearStoredActiveJob();
          setError(JOB_NOT_FOUND_ERROR);
          setConnectionState('failed');
          callbacksRef.current.onJobFailed?.(JOB_NOT_FOUND_ERROR);
          cleanup(false);
          return;
        }

        // Fermeture inattendue : reconnexion avec backoff 1s -> 5s max + jitter
        setConnectionState('disconnected');
        const expDelay = Math.min(
          MAX_RECONNECT_DELAY_MS,
          BASE_RECONNECT_DELAY_MS * 2 ** attempt,
        );
        const jitter = 0.5 + Math.random() * 0.5;
        const delay = Math.round(expDelay * jitter);
        attempt += 1;

        reconnectTimer = window.setTimeout(() => {
          connect();
        }, delay);
      };

      socket.onerror = () => {
        // onclose gère la reconnexion et le passage en disconnected
      };
    };

    connect();

    // Cleanup obligatoire au démontage du composant
    return () => {
      isDisposed = true;
      cleanup(true);
    };
  }, [jobId]);

  return {
    connectionState,
    jobData,
    error,
  };
}
