# Google Analytics 4

Optional GA4 integration for the Next.js App Router.

- Nothing is loaded when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is empty.
- Localhost traffic is ignored by default.
- SPA route changes emit `page_view` events.
- Features can emit custom events through `trackEvent()` without depending on GA internals.

To verify locally, set `NEXT_PUBLIC_GA_ENABLE_LOCAL=true`, open DevTools Network and filter for `google-analytics.com` or `collect`.
