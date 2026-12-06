export type UploadState = 'idle' | 'uploading' | 'success' | 'error';

export type UploadTabState =
  | 'idle'
  | 'drag-over'
  | 'selected'
  | 'uploading'
  | 'error'
  | 'success';

export interface UploadTabProps {
  onSubmit: (jobId: string) => void;
  disabled?: boolean;
  activeJobInProgress?: boolean;
}

export interface FileValidationResult {
  valid: boolean;
  error: string | null;
}
