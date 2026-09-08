'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/core/api/client';
import { getToken } from '@/core/utils/auth';
import vi from './locales/vi.json';
import en from './locales/en.json';

export type Locale = 'vi' | 'en';
type Dictionary = Record<string, string>;
const dictionaries: Record<Locale, Dictionary> = { vi, en };
const STORAGE_KEY = 'boilerplate_locale';

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('vi');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') setLocaleState(saved);
  }, []);

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    // UI updates synchronously before any persistence request starts.
    setLocaleState(next);
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next;

    const token = getToken();
    if (token) {
      void apiFetch('/i18n/user-language', {
        method: 'PATCH',
        body: JSON.stringify({ language: next }),
      }, token);
    }
  }, []);

  const t = useCallback((key: string, params: Record<string, string | number> = {}) => {
    const template = dictionaries[locale][key] ?? dictionaries.vi[key] ?? key;
    return Object.entries(params).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), template
    );
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider.');
  return value;
}
