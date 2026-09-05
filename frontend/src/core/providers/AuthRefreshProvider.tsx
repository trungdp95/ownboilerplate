'use client';

import { useEffect } from 'react';

/**
 * Mount this once in the root layout to resume the proactive refresh timer
 * after a page reload. startProactiveRefresh() is idempotent — safe to call
 * multiple times (it clears any existing timer first).
 */
export default function AuthRefreshProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    import('../api/fetchInterceptor').then(({ installFetchInterceptor }) => {
      installFetchInterceptor();
    });

    const token        = localStorage.getItem('hm_token');
    const refreshToken = localStorage.getItem('hm_refresh_token');
    if (token && refreshToken) {
      import('../utils/auth').then(({ startProactiveRefresh }) => {
        startProactiveRefresh();
      });
    }
  }, []);

  return <>{children}</>;
}
