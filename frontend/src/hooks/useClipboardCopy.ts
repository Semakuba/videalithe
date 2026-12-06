import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseClipboardCopyResult {
  copy: (text: string) => Promise<boolean>;
  copiedText: string | null;
  reset: () => void;
}

const TOAST_DURATION_MS = 2000;

function normalizeClipboardText(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('#')) {
    return trimmed.toUpperCase();
  }
  return trimmed;
}

function fallbackExecCommandCopy(value: string): boolean {
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return success;
}

export function useClipboardCopy(): UseClipboardCopyResult {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setCopiedText(null);
  }, [clearTimer]);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      const normalized = normalizeClipboardText(text);
      let ok = false;

      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(normalized);
          ok = true;
        } catch {
          ok = fallbackExecCommandCopy(normalized);
        }
      } else {
        ok = fallbackExecCommandCopy(normalized);
      }

      if (ok) {
        clearTimer();
        setCopiedText(normalized);
        timerRef.current = window.setTimeout(() => {
          setCopiedText(null);
          timerRef.current = null;
        }, TOAST_DURATION_MS);
      }

      return ok;
    },
    [clearTimer],
  );

  return { copy, copiedText, reset };
}
