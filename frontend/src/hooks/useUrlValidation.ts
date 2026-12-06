import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlatformInfo, ValidationStatus } from '../components/UrlInputBar.types';
import { detectPlatform } from '../lib/platforms';
import { validateVideoUrl } from '../lib/urlValidation';

export interface UseUrlValidationResult {
  status: ValidationStatus;
  platform: PlatformInfo | null;
  error: string | null;
  handleInputChange: (value: string) => void;
  handleImmediatePaste: (value: string) => void;
  validate: (value: string, options?: { allowEmpty?: boolean }) => boolean;
  setExternalError: (message: string | null) => void;
  reset: () => void;
}

const DEBOUNCE_MS = 300;
const SPINNER_DELAY_MS = 150;

export function useUrlValidation(): UseUrlValidationResult {
  const [status, setStatus] = useState<ValidationStatus>('idle');
  const [platform, setPlatform] = useState<PlatformInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const debounceTimerRef = useRef<number | null>(null);
  const spinnerTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (spinnerTimerRef.current !== null) {
      window.clearTimeout(spinnerTimerRef.current);
      spinnerTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const handleInputChange = useCallback(
    (value: string) => {
      // Effacement immédiat de l'erreur à la frappe (feedback positif)
      setError(null);
      clearTimers();

      const trimmed = value.trim();
      if (!trimmed) {
        setStatus('idle');
        setPlatform(null);
        return;
      }

      // Anti-flicker : le spinner n'apparaît qu'après 150ms d'attente
      spinnerTimerRef.current = window.setTimeout(() => {
        setStatus('validating');
      }, SPINNER_DELAY_MS);

      // Debounce 300ms : détection silencieuse sans erreur rouge pendant la frappe
      debounceTimerRef.current = window.setTimeout(() => {
        clearTimers();
        const detected = detectPlatform(trimmed);
        setPlatform(detected);
        setStatus(detected ? 'valid' : 'idle');
      }, DEBOUNCE_MS);
    },
    [clearTimers],
  );

  const handleImmediatePaste = useCallback(
    (value: string) => {
      setError(null);
      clearTimers();
      const trimmed = value.trim();
      if (!trimmed) {
        setStatus('idle');
        setPlatform(null);
        return;
      }
      const detected = detectPlatform(trimmed);
      setPlatform(detected);
      setStatus(detected ? 'valid' : 'idle');
    },
    [clearTimers],
  );

  const validate = useCallback(
    (value: string, options: { allowEmpty?: boolean } = {}): boolean => {
      clearTimers();
      const result = validateVideoUrl(value, options);
      setPlatform(result.platform);

      if (!result.isValid) {
        setError(result.error);
        setStatus(result.error ? 'invalid' : 'idle');
        return false;
      }

      setError(null);
      setStatus('valid');
      return true;
    },
    [clearTimers],
  );

  const setExternalError = useCallback(
    (message: string | null) => {
      clearTimers();
      setError(message);
      setStatus(message ? 'invalid' : 'idle');
    },
    [clearTimers],
  );

  const reset = useCallback(() => {
    clearTimers();
    setStatus('idle');
    setPlatform(null);
    setError(null);
  }, [clearTimers]);

  return {
    status,
    platform,
    error,
    handleInputChange,
    handleImmediatePaste,
    validate,
    setExternalError,
    reset,
  };
}
