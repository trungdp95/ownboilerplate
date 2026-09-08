import type { Metadata } from 'next';
import AuthRefreshProvider from '@/core/providers/AuthRefreshProvider';
import GoogleAnalytics from '@/core/analytics/GoogleAnalytics';
import { I18nProvider } from '@/core/i18n/I18nProvider';
import NotificationRuntime from '@/features/notifications/components/NotificationRuntime';
import './globals.css';

export const metadata: Metadata = {
  title: 'Boilerplate Playground',
  description: 'Standalone playground for the auth boilerplate components',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <I18nProvider>
          <GoogleAnalytics />
          <AuthRefreshProvider>
            <NotificationRuntime />
            {children}
          </AuthRefreshProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
