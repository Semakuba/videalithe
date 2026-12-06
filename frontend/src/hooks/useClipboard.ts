import { useCallback, useEffect, useState } from 'react';

export interface UseClipboardResult {
  available: boolean;
  paste: () => Promise<string | null>;
  error: string | null;
}

export function useClipboard(): UseClipboardResult {
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canRead =
      typeof window !== 'undefined' &&
      window.isSecureContext &&
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard?.readText === 'function';
    setAvailable(Boolean(canRead));
  }, []);

  const paste = useCallback(async (): Promise<string | null> => {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      setError('Utilisez Ctrl+V pour coller votre lien.');
      return null;
    }

    try {
      const text = await navigator.clipboard.readText();
      return text.trim();
    } catch {
      setError('Accès au presse-papier bloqué. Utilisez Ctrl+V pour coller.');
      return null;
    }
  }, []);

  return { available, paste, error };
}
