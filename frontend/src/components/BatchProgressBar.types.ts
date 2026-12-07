import type { JobResponse } from './AnalysisProgressBar.types';

export type BatchStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'PARTIAL_FAILED'
  | 'FAILED'
  | 'INTERRUPTED';

export interface BatchResponse {
  batch_id: string;
  total: number;
  status: BatchStatus;
  jobs: JobResponse[];
  options?: {
    frames_per_video: number;
  };
  created_at: string;
  updated_at: string;
}

export interface BatchExport {
  batch_id: string;
  batch_status: BatchStatus;
  total: number;
  completed: number;
  failed: number;
  created_at: string;
  exported_at: string;
  videos: JobResponse[];
}

export interface BatchProgressBarProps {
  batchId: string;
  onNewAnalysis: () => void;
}
