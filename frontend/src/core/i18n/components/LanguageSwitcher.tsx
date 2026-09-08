'use client';

import { useI18n, type Locale } from '../I18nProvider';

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
      {t('language.label')}
      <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
        <option value="vi">{t('language.vietnamese')}</option>
        <option value="en">{t('language.english')}</option>
      </select>
    </label>
  );
}
