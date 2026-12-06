export type PipelineStepKey =
  | 'QUEUED'
  | 'DOWNLOADING'
  | 'EXTRACTING_AUDIO'
  | 'TRANSCODING'
  | 'TRANSCRIBING'
  | 'EXTRACTING_FRAMES'
  | 'ANALYZING_MOTION'
  | 'SYNTHESIZING';

export type JobStatus = PipelineStepKey | 'COMPLETED' | 'FAILED';

export type StepVisualStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'skipped';

export type ConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'failed';

export interface TranscriptSegment {
  word: string;
  start: number;
  end: number;
  probability: number;
}

export interface ScenePalette {
  scene_index: number;
  start: number;
  end: number;
  frame_path: string;
  colors: string[];
}

export interface MotionSegment {
  start: number;
  end: number;
  motion_type: string;
  magnitude: number;
  confidence: number;
}

export interface JobResponse {
  job_id: string;
  status: JobStatus | string;
  url: string;
  source: 'url' | 'upload' | string;
  original_filename?: string | null;
  created_at: string;
  title?: string | null;
  file_path?: string | null;
  audio_path?: string | null;
  transcript?: TranscriptSegment[] | null;
  language?: string | null;
  duration?: number | null;
  frames?: string[] | null;
  scenes?: ScenePalette[] | null;
  scene_count?: number | null;
  motion_segments?: MotionSegment[] | null;
  dominant_easing?: string | null;
  ai_synthesis?: string | null;
  ai_model_used?: string | null;
  ai_skipped_reason?: string | null;
  error?: string | null;
}

export interface AnalysisProgressBarProps {
  jobId: string;
  onComplete: (jobData: JobResponse) => void;
  onRetry?: () => void;
}
