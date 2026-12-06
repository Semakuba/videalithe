import { useState } from 'react';

const COOKIE_NOTICE_STORAGE_KEY = 'cookie-notice-dismissed';

export interface CookieNoticeProps {
  onLearnMore: () => void;
}

export function CookieNotice({ onLearnMore }: CookieNoticeProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  return (
    <aside
      aria-label="Information sur le stockage local"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface-card/95 backdrop-blur-md px-6 py-3 shadow-[var(--shadow-floating)]"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-ink-secondary">
        <p className="leading-relaxed">
          Vidéalithe utilise <code>localStorage</code> pour mémoriser vos
          préférences. Aucun cookie de tracking.{' '}
          <button
            type="button"
            onClick={onLearnMore}
            className="focus-ring rounded-sm underline text-primary hover:text-primary-hover font-medium"
          >
            En savoir plus
          </button>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="focus-ring h-8 px-3.5 rounded-md bg-primary text-[var(--color-text-on-primary)] hover:bg-primary-hover active:scale-[0.98] text-xs font-semibold transition-[background-color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)] shrink-0"
        >
          J&apos;ai compris
        </button>
      </div>
    </aside>
  );
}
