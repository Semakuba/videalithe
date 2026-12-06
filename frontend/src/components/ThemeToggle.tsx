import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  applyTheme,
  getStoredTheme,
  getSystemTheme,
  setTheme,
  type Theme,
} from '../lib/theme';

export function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(() => {
    return getStoredTheme() ?? getSystemTheme();
  });

  useEffect(() => {
    // Écouter les changements système SI pas de préférence manuelle
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (!getStoredTheme()) {
        const next: Theme = e.matches ? 'dark' : 'light';
        setThemeState(next);
        applyTheme(next);
      }
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setThemeState(next);
  };

  const isDark = theme === 'dark';
  const label = isDark ? 'Activer le mode clair' : 'Activer le mode sombre';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={isDark ? 'Mode clair' : 'Mode sombre'}
      className="focus-ring inline-flex items-center justify-center h-9 w-9 rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink-primary active:scale-[0.98] transition-[background-color,color,transform] duration-100 ease-[cubic-bezier(0.23,1,0.32,1)]"
    >
      <span className="inline-flex items-center justify-center transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">
        {isDark ? (
          <Sun size={18} strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <Moon size={18} strokeWidth={1.5} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
