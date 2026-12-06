export type PlatformId = 'tiktok' | 'youtube' | 'instagram' | 'facebook' | 'x';

export interface PlatformInfo {
  id: PlatformId;
  label: string;
  domains: readonly string[];
}

export type ValidationStatus = 'idle' | 'validating' | 'valid' | 'invalid';

export type SubmitState = 'idle' | 'loading' | 'success' | 'error';

export type InputTab = 'url' | 'upload' | 'batch';

export interface UrlInputBarProps {
  onSubmit: (jobId: string) => void;
  onSubmitBatch?: (batchId: string) => void;
  disabled?: boolean;
  activeJobInProgress?: boolean;
}
