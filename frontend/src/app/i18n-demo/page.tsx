'use client';

import LanguageSwitcher from '@/core/i18n/components/LanguageSwitcher';
import { useI18n } from '@/core/i18n/I18nProvider';

export default function I18nDemoPage() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-6">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8 flex justify-end"><LanguageSwitcher /></div>
        <h1 className="text-2xl font-bold">{t('demo.title')}</h1>
        <p className="mt-3 text-slate-600">{t('demo.description')}</p>
        <div className="mt-8 flex gap-3"><button className="rounded-lg bg-primary-600 px-4 py-2 text-white">{t('common.save')}</button><button className="rounded-lg border border-slate-300 px-4 py-2">{t('common.cancel')}</button></div>
      </section>
    </main>
  );
}
