const unique = (values) => [...new Set(values.filter(Boolean))];

export const DEFAULT_LOCALE = process.env.I18N_DEFAULT_LOCALE?.trim().toLowerCase() || 'vi';
export const SUPPORTED_LOCALES = unique(
  (process.env.I18N_SUPPORTED_LOCALES || 'vi,en').split(',').map((value) => value.trim().toLowerCase())
);

if (!SUPPORTED_LOCALES.includes(DEFAULT_LOCALE)) SUPPORTED_LOCALES.unshift(DEFAULT_LOCALE);

export function normalizeLocale(locale) {
  if (typeof locale !== 'string') return null;
  const exact = locale.trim().toLowerCase();
  if (SUPPORTED_LOCALES.includes(exact)) return exact;
  const base = exact.split('-')[0];
  return SUPPORTED_LOCALES.includes(base) ? base : null;
}
