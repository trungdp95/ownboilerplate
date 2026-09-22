import React, { useEffect } from 'react';
import { installFetchInterceptor } from '../api/fetchInterceptor';
import { getToken, getRefreshToken, startProactiveRefresh } from '../utils/auth';

/**
 * Mount this once at the app root to resume the proactive refresh timer
 * after a cold start. startProactiveRefresh() is idempotent — safe to call
 * multiple times (it clears any existing timer first).
 */
export default function AuthRefreshProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    installFetchInterceptor();

    void (async () => {
      const [token, refreshToken] = await Promise.all([getToken(), getRefreshToken()]);
      if (token && refreshToken) {
        startProactiveRefresh();
      }
    })();
  }, []);

  return <>{children}</>;
}
