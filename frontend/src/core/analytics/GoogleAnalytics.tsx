'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const localHostname = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$|\.local$/i;

function isEnabled(): boolean {
  if (!measurementId || typeof window === 'undefined') return false;
  if (process.env.NEXT_PUBLIC_GA_ENABLE_LOCAL === 'true') return true;
  return !localHostname.test(window.location.hostname);
}

/** Optional GA4 integration. No measurement ID means no script and no tracking. */
export default function GoogleAnalytics() {
  const pathname = usePathname();
  const initialized = useRef(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const shouldEnable = isEnabled();
    setEnabled(shouldEnable);
    if (!shouldEnable || initialized.current) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = (...args: unknown[]) => { window.dataLayer.push(args); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: false });
    initialized.current = true;
  }, []);

  useEffect(() => {
    if (!initialized.current || !window.gtag) return;
    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: `${pathname}${window.location.search}`,
    });
  }, [pathname]);

  if (!measurementId) return null;

  return enabled ? (
    <Script
      id="ga4-loader"
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
      strategy="afterInteractive"
    />
  ) : null;
}
