import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import { getItem, setItem } from '../storage/secureStorage';
import { buildTheme, Theme, ThemeMode } from '../theme/theme';

const STORAGE_KEY = 'boilerplate_theme_mode';

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  /** 'system' clears the override and follows the OS scheme again. */
  setMode: (mode: ThemeMode | 'system') => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverride] = useState<ThemeMode | null>(null);
  const [systemMode, setSystemMode] = useState<ThemeMode>(() => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'));

  useEffect(() => {
    getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark') setOverride(saved);
    });
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemMode(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, []);

  const setMode = useCallback((next: ThemeMode | 'system') => {
    if (next === 'system') {
      setOverride(null);
      void setItem(STORAGE_KEY, '');
    } else {
      setOverride(next);
      void setItem(STORAGE_KEY, next);
    }
  }, []);

  const mode = override ?? systemMode;
  const value = useMemo<ThemeContextValue>(() => ({ theme: buildTheme(mode), mode, setMode }), [mode, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
