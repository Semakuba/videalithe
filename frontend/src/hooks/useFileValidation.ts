import { useCallback } from 'react';
import type { FileValidationResult } from '../components/UploadTab.types';
import { formatFileSize } from '../lib/fileFormat';

export const ALLOWED_EXTENSIONS = ['.mp4', '.mov', '.webm', '.mkv', '.avi'] as const;
export const MAX_SIZE_MB = 500;
export const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

function getExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return '';
  return filename.slice(lastDot).toLowerCase();
}

function isMimeAllowed(mimeType: string): boolean {
  if (!mimeType) return true;
  if (mimeType.startsWith('video/')) return true;
  if (mimeType === 'application/octet-stream') return true;
  return false;
}

export function isDragItemSupported(item: DataTransferItem | undefined): boolean {
  if (!item || item.kind !== 'file') return true;
  return isMimeAllowed(item.type);
}

export function useFileValidation() {
  const validateFile = useCallback((file: File): FileValidationResult => {
    const ext = getExtension(file.name);
    const hasAllowedExt = (ALLOWED_EXTENSIONS as readonly string[]).includes(ext);

    if (!hasAllowedExt || !isMimeAllowed(file.type)) {
      return {
        valid: false,
        error: `Format non pris en charge. Le fichier "${file.name}" n'utilise pas une extension vidéo reconnue. Sélectionnez un fichier MP4, MOV, WebM, MKV ou AVI.`,
      };
    }

    if (file.size <= 0) {
      return {
        valid: false,
        error: `Fichier vide. Le fichier "${file.name}" ne contient aucune donnée vidéo. Sélectionnez un fichier valide.`,
      };
    }

    if (file.size > MAX_SIZE_BYTES) {
      return {
        valid: false,
        error: `Fichier trop volumineux (${formatFileSize(file.size)}). La limite d'importation est fixée à ${MAX_SIZE_MB} Mo. Compressez la vidéo ou sélectionnez un fichier plus léger.`,
      };
    }

    return { valid: true, error: null };
  }, []);

  return { validateFile };
}
