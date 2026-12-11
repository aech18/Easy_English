export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'easyenglish_theme';

function getSystemTheme(): ThemeMode {
  try {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Tema elegido explícitamente por el usuario, o `null` si sigue al sistema. */
export function getSavedTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
}

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return getSavedTheme() ?? getSystemTheme();
}

/** Aplica el tema al documento. Solo se guarda cuando el usuario lo elige. */
export function applyTheme(mode: ThemeMode, persist = false): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
  if (!persist) return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
}

/** Sigue los cambios del sistema mientras el usuario no haya elegido un tema. */
export function subscribeSystemTheme(onChange: (mode: ThemeMode) => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => {
    if (getSavedTheme() === null) onChange(mql.matches ? 'dark' : 'light');
  };
  mql.addEventListener('change', handler);
  return () => mql.removeEventListener('change', handler);
}
