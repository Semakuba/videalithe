import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { ResultsScenePalette } from '../hooks/useJobDetails';
import { PaletteSwatchCard } from './PaletteSwatchCard';

export interface AllScenesModalProps {
  scenes: ResultsScenePalette[];
  onCopy: (text: string) => void;
  onClose: () => void;
}

export function AllScenesModal({
  scenes,
  onCopy,
  onClose,
}: AllScenesModalProps) {
  const [entered, setEntered] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const activeIdx = focusables.indexOf(
          document.activeElement as HTMLElement,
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
  }, [onClose]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Toutes les scènes"
      className="fixed inset-0 z-40"
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        className={`fixed inset-0 flex flex-col p-6 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 shrink-0">
          <h3 className="font-display text-lg font-semibold text-white">
            Palettes par scène ({scenes.length})
          </h3>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer toutes les scènes"
            className="focus-ring h-10 w-10 rounded-md bg-black/50 text-white hover:bg-black/75 active:scale-95 inline-flex items-center justify-center transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            <X size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 overflow-y-auto flex-1 pr-1 content-start">
          {scenes.map((scene, idx) => (
            <PaletteSwatchCard
              key={`${scene.scene_index}-${idx}`}
              scene={scene}
              onCopy={onCopy}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
