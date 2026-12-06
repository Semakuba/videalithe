import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface FrameLightboxProps {
  frames: string[];
  initialIndex: number;
  onClose: () => void;
}

export function FrameLightbox({
  frames,
  initialIndex,
  onClose,
}: FrameLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.min(Math.max(0, initialIndex), Math.max(0, frames.length - 1)),
  );
  const [entered, setEntered] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const prevButtonRef = useRef<HTMLButtonElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const goPrev = useCallback(() => {
    if (frames.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + frames.length) % frames.length);
  }, [frames.length]);

  const goNext = useCallback(() => {
    if (frames.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % frames.length);
  }, [frames.length]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = [
          closeButtonRef.current,
          prevButtonRef.current,
          nextButtonRef.current,
        ].filter((el): el is HTMLButtonElement => el !== null && !el.disabled);

        if (focusables.length === 0) return;
        const activeIdx = focusables.indexOf(
          document.activeElement as HTMLButtonElement,
        );
        e.preventDefault();
        if (e.shiftKey) {
          const prevIdx =
            activeIdx <= 0 ? focusables.length - 1 : activeIdx - 1;
          focusables[prevIdx].focus();
        } else {
          const nextIdx =
            activeIdx === -1 || activeIdx >= focusables.length - 1
              ? 0
              : activeIdx + 1;
          focusables[nextIdx].focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [goNext, goPrev, onClose]);

  if (frames.length === 0) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Aperçu de la frame"
      className="fixed inset-0 z-50"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Container */}
      <div
        onClick={onClose}
        className="fixed inset-0 flex items-center justify-center p-6 pointer-events-none"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full h-full flex items-center justify-center pointer-events-auto"
        >
          {/* Compteur */}
          <span className="font-mono text-sm text-white/80 tabular-nums absolute top-4 left-1/2 -translate-x-1/2">
            {currentIndex + 1} / {frames.length}
          </span>

          {/* Bouton Close */}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer l'aperçu"
            className="focus-ring absolute top-4 right-4 h-10 w-10 rounded-md bg-black/50 text-white hover:bg-black/75 active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            <X size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>

          {/* Bouton Précédent */}
          {frames.length > 1 && (
            <button
              ref={prevButtonRef}
              type="button"
              onClick={goPrev}
              aria-label="Frame précédente"
              className="focus-ring absolute left-4 h-10 w-10 rounded-md bg-black/50 text-white hover:bg-black/75 active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}

          {/* Image */}
          <img
            src={frames[currentIndex]}
            alt={`Frame ${currentIndex + 1}`}
            loading="lazy"
            className={`max-w-full max-h-full object-contain rounded-md transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              entered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          />

          {/* Bouton Suivant */}
          {frames.length > 1 && (
            <button
              ref={nextButtonRef}
              type="button"
              onClick={goNext}
              aria-label="Frame suivante"
              className="focus-ring absolute right-4 h-10 w-10 rounded-md bg-black/50 text-white hover:bg-black/75 active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              <ChevronRight size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
