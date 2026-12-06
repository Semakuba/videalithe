import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Link,
  Loader2,
  X,
} from 'lucide-react';
import { useClipboard } from '../hooks/useClipboard';
import { useUrlValidation } from '../hooks/useUrlValidation';
import { renderPlatformIcon } from '../lib/platforms';
import { URL_ERRORS } from '../lib/urlValidation';
import type { SubmitState, UrlInputBarProps } from './UrlInputBar.types';

const POST_SPINNER_DELAY_MS = 150;

export function UrlPanel({
  onSubmit,
  disabled = false,
  activeJobInProgress = false,
}: UrlInputBarProps) {
  const [url, setUrl] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [showPostSpinner, setShowPostSpinner] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const postSpinnerTimerRef = useRef<number | null>(null);

  const isDisabled = disabled || activeJobInProgress;
  const isLoading = submitState === 'loading';
  const isSuccess = submitState === 'success';

  const {
    status,
    platform,
    error,
    handleInputChange,
    handleImmediatePaste,
    validate,
    setExternalError,
    reset,
  } = useUrlValidation();

  const { available: clipboardAvailable, paste, error: clipboardHint } =
    useClipboard();

  useEffect(() => {
    return () => {
      if (postSpinnerTimerRef.current !== null) {
        window.clearTimeout(postSpinnerTimerRef.current);
      }
    };
  }, []);

  const clearPostSpinner = () => {
    if (postSpinnerTimerRef.current !== null) {
      window.clearTimeout(postSpinnerTimerRef.current);
      postSpinnerTimerRef.current = null;
    }
    setShowPostSpinner(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    setUrl(nextValue);
    if (submitState !== 'idle') {
      setSubmitState('idle');
    }
    handleInputChange(nextValue);
  };

  const handlePasteEvent = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    e.preventDefault();
    const cleaned = pasted.trim();
    setUrl(cleaned);
    setSubmitState('idle');
    handleImmediatePaste(cleaned);
  };

  const handleClipboardClick = async () => {
    if (isDisabled || isLoading) return;
    const pasted = await paste();
    if (pasted !== null) {
      setUrl(pasted);
      setSubmitState('idle');
      handleImmediatePaste(pasted);
      inputRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  };

  const handleClear = () => {
    if (isDisabled || isLoading) return;
    setUrl('');
    setSubmitState('idle');
    reset();
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && !isLoading) {
      e.preventDefault();
      handleClear();
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (isDisabled || isLoading) return;
    validate(url, { allowEmpty: true });
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isDisabled || isLoading) return;

    const isValid = validate(url, { allowEmpty: false });
    if (!isValid) {
      setSubmitState('error');
      inputRef.current?.focus();
      return;
    }

    setSubmitState('loading');
    postSpinnerTimerRef.current = window.setTimeout(() => {
      setShowPostSpinner(true);
    }, POST_SPINNER_DELAY_MS);

    try {
      const response = await fetch('/api/v1/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      clearPostSpinner();

      if (!response.ok) {
        let apiDetail = '';
        try {
          const errPayload = await response.json();
          if (typeof errPayload?.detail === 'string') {
            apiDetail = errPayload.detail;
          }
        } catch {
          apiDetail = '';
        }

        if (response.status >= 500) {
          setExternalError(URL_ERRORS.SERVICE_UNAVAILABLE);
        } else {
          setExternalError(
            apiDetail
              ? `Lien refusé par le serveur. ${apiDetail} Vérifiez l'adresse puis réessayez.`
              : URL_ERRORS.UNSUPPORTED_DOMAIN,
          );
        }
        setSubmitState('error');
        return;
      }

      const data = await response.json();
      setSubmitState('success');
      onSubmit(data.job_id);
    } catch {
      clearPostSpinner();
      setExternalError(URL_ERRORS.SERVICE_UNAVAILABLE);
      setSubmitState('error');
    }
  };

  const hasError = Boolean(error) && !isLoading && !isSuccess;
  const canAnalyze = !isDisabled && !isLoading && status === 'valid';
  const showClearButton = Boolean(url.trim()) && !isDisabled && !isLoading;
  const showPasteButton =
    !url.trim() && clipboardAvailable && !isDisabled && !isLoading;

  const borderClass = hasError
    ? 'border-status-error'
    : isSuccess
      ? 'border-status-success'
      : isFocused
        ? 'border-primary'
        : 'border-border';

  return (
    <div id="panel-url" role="tabpanel" aria-labelledby="tab-url">
      <form
        onSubmit={handleFormSubmit}
        noValidate
        className={`flex items-center gap-2 min-h-[54px] p-1.5 pl-3.5 rounded-lg bg-surface-card border shadow-[var(--shadow-card)] transition-[border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-within:outline focus-within:outline-2 focus-within:outline-primary focus-within:outline-offset-2 ${borderClass}`}
      >
        <label htmlFor="video-url-input" className="sr-only">
          URL de la vidéo à analyser
        </label>

        {/* Icône état / Badge plateforme */}
        <div className="shrink-0 flex items-center">
          {hasError ? (
            <AlertCircle
              size={18}
              strokeWidth={1.5}
              className="text-status-error"
              aria-hidden="true"
            />
          ) : status === 'validating' ? (
            <Loader2
              size={16}
              strokeWidth={1.5}
              className="text-ink-muted animate-[spin_900ms_linear_infinite]"
              aria-hidden="true"
            />
          ) : platform ? (
            <span className="inline-flex items-center gap-1.5 h-7 px-2 rounded-sm bg-primary/15 text-primary text-xs font-medium transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">
              {renderPlatformIcon(platform.id)}
              <span>{platform.label}</span>
            </span>
          ) : (
            <Link
              size={18}
              strokeWidth={1.5}
              className="text-ink-muted"
              aria-hidden="true"
            />
          )}
        </div>

        <input
          ref={inputRef}
          id="video-url-input"
          type="url"
          inputMode="url"
          autoComplete="url"
          value={url}
          onChange={handleChange}
          onPaste={handlePasteEvent}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          readOnly={isLoading}
          aria-label="URL de la vidéo à analyser"
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={
            hasError
              ? 'url-input-error'
              : clipboardHint
                ? 'url-clipboard-hint'
                : undefined
          }
          placeholder={
            isDisabled
              ? 'Une analyse est déjà en cours...'
              : 'Collez un lien TikTok, YouTube ou Reels...'
          }
          className={`flex-1 min-w-0 min-h-[40px] bg-transparent text-base font-body outline-none placeholder:text-ink-muted ${
            isLoading ? 'text-ink-secondary' : 'text-ink-primary'
          } ${isDisabled ? 'cursor-not-allowed' : ''}`}
        />

        {/* Bouton Coller */}
        {showPasteButton && (
          <button
            type="button"
            onClick={handleClipboardClick}
            aria-label="Coller le lien depuis le presse-papier"
            className="focus-ring shrink-0 h-9 px-2.5 rounded-sm text-[13px] font-medium text-ink-secondary hover:bg-surface-hover active:scale-[0.98] transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] inline-flex items-center gap-1.5"
          >
            <ClipboardPaste size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Coller</span>
          </button>
        )}

        {/* Bouton Effacer */}
        {showClearButton && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Effacer le lien"
            className="focus-ring shrink-0 h-9 w-9 rounded-sm text-ink-secondary hover:bg-surface-hover active:scale-[0.98] transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] inline-flex items-center justify-center"
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}

        {/* CTA Analyser */}
        <button
          type="submit"
          disabled={!canAnalyze && !isLoading}
          aria-busy={isLoading ? 'true' : 'false'}
          aria-label="Lancer l'analyse de la vidéo"
          className={`focus-ring shrink-0 h-10 px-4 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 transition-[opacity,transform,background-color] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            isLoading
              ? 'bg-primary text-[var(--color-text-on-primary)] opacity-90 cursor-wait'
              : canAnalyze
                ? 'bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] cursor-pointer'
                : 'bg-primary text-[var(--color-text-on-primary)] opacity-40 cursor-not-allowed'
          }`}
        >
          {isLoading && showPostSpinner && (
            <Loader2
              size={16}
              strokeWidth={1.5}
              className="animate-[spin_900ms_linear_infinite]"
              aria-hidden="true"
            />
          )}
          <span>{isLoading ? 'Analyse en cours...' : 'Analyser'}</span>
        </button>
      </form>

      {/* Feedback erreur Nielsen 3 temps */}
      {hasError && (
        <div
          id="url-input-error"
          role="alert"
          className="mt-2 flex items-start gap-2 text-[13px] text-status-error max-w-[65ch] transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <AlertCircle
            size={16}
            strokeWidth={1.5}
            className="shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {/* Hint non-bloquant si clipboard refusé */}
      {!hasError && !isSuccess && clipboardHint && (
        <p id="url-clipboard-hint" className="mt-2 text-xs text-ink-muted">
          {clipboardHint}
        </p>
      )}

      {/* Confirmation succès */}
      {isSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2 flex items-center gap-2 text-[13px] text-status-success transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>Analyse lancée. Connexion au suivi temps réel...</span>
        </div>
      )}
    </div>
  );
}
