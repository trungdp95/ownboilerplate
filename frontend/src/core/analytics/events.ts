type AnalyticsValue = string | number | boolean | null | undefined;

/** Send a product-specific GA4 event without importing Google code into features. */
export function trackEvent(name: string, params: Record<string, AnalyticsValue> = {}): void {
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', name, params);
}
