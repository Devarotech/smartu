import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ReadingScale = 'sm' | 'md' | 'lg';
export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface UiPreferencesContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (next: ThemeMode) => void;
  readingScale: ReadingScale;
  setReadingScale: (scale: ReadingScale) => void;
  stemSizeClass: string;
  optionSizeClass: string;
  focusMode: boolean;
  setFocusMode: (enabled: boolean) => void;
  toggleFocusMode: () => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
}

const UiPreferencesContext = createContext<UiPreferencesContextValue | null>(null);

const THEME_STORAGE_KEY = 'smartyou_theme_v1';
const SCALE_STORAGE_KEY = 'smartyou_reading_scale_v1';

function readInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access errors
  }
  return 'light';
}

function readInitialScale(): ReadingScale {
  try {
    const saved = window.localStorage.getItem(SCALE_STORAGE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
  } catch {
    // ignore
  }
  return 'md';
}

export const UiPreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [readingScale, setReadingScaleState] = useState<ReadingScale>(readInitialScale);
  const [focusMode, setFocusMode] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setReadingScale = useCallback((scale: ReadingScale) => {
    setReadingScaleState(scale);
    try {
      window.localStorage.setItem(SCALE_STORAGE_KEY, scale);
    } catch {
      // ignore
    }
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => !prev);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const stemSizeClass =
    readingScale === 'lg'
      ? 'text-lg sm:text-xl leading-relaxed'
      : readingScale === 'sm'
        ? 'text-sm leading-relaxed'
        : 'text-base leading-relaxed';

  const optionSizeClass =
    readingScale === 'lg'
      ? 'text-base leading-relaxed'
      : readingScale === 'sm'
        ? 'text-xs leading-normal'
        : 'text-sm leading-relaxed';

  return (
    <UiPreferencesContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        readingScale,
        setReadingScale,
        stemSizeClass,
        optionSizeClass,
        focusMode,
        setFocusMode,
        toggleFocusMode,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </UiPreferencesContext.Provider>
  );
};

export function useUiPreferences(): UiPreferencesContextValue {
  const ctx = useContext(UiPreferencesContext);
  if (!ctx) {
    throw new Error('useUiPreferences must be used inside UiPreferencesProvider');
  }
  return ctx;
}
