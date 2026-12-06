export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'videalithe-theme';

export function getStoredTheme(): Theme | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
}

export function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  if (!window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveInitialTheme(): Theme {
  // 1. Préférence manuelle explicite
  const stored = getStoredTheme();
  if (stored) return stored;
  // 2. Préférence système (dark en fallback si matchMedia absent)
  return getSystemTheme();
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  // Cohérence Tailwind : darkMode: ['class', '[data-theme="dark"]']
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export function setTheme(theme: Theme): void {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme(theme);
}

export function initTheme(): Theme {
  const initial = resolveInitialTheme();
  applyTheme(initial);
  return initial;
}
