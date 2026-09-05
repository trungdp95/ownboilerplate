const TOKEN_KEY         = 'hm_token';
const USER_KEY          = 'hm_user';
const REFRESH_TOKEN_KEY = 'hm_refresh_token';

export interface AuthUser {
  id:          string;
  full_name?:  string;
  username?:   string;
  avatar_url?: string;
  email?:      string;
  role?:       string;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

export function persistAuth(user: AuthUser, token: string, refreshToken: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  stopProactiveRefresh();
  window.dispatchEvent(new Event('storage'));
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function logout(): void {
  if (typeof window === 'undefined') return;
  clearAuth();
  window.location.href = '/auth';
}

// ── Proactive token refresh ───────────────────────────────────────────────
let refreshTimer: NodeJS.Timeout | null = null;

const PROACTIVE_POLL_MS      = 2 * 60 * 1000; // access token lives 15 min — poll often enough to catch it
const PROACTIVE_THRESHOLD_MS = 5 * 60 * 1000; // refresh once ≤5 min remain

async function runRefreshCheck() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    stopProactiveRefresh();
    return;
  }

  // Decode JWT exp without a library — just need the payload
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const msLeft = payload.exp * 1000 - Date.now();
      if (msLeft > PROACTIVE_THRESHOLD_MS) return; // still plenty of time left — skip
    } catch {
      // malformed token — fall through and refresh anyway
    }
  }

  try {
    const { authActions } = await import('../../features/auth/actions');
    const result = await authActions.refresh(refreshToken);
    if (result.ok && result.data) {
      const user = getUser();
      localStorage.setItem(TOKEN_KEY, result.data.token);
      localStorage.setItem(REFRESH_TOKEN_KEY, result.data.refresh_token);
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
      console.log('[auth] Token refreshed proactively');
      return;
    }

    if (result.status === 401 || result.status === 403) {
      // Possibly another tab already rotated the token — re-read localStorage and retry once
      const retryRefresh = getRefreshToken();
      if (retryRefresh && retryRefresh !== refreshToken) {
        const retryResult = await authActions.refresh(retryRefresh);
        if (retryResult.ok && retryResult.data) {
          const user = getUser();
          localStorage.setItem(TOKEN_KEY, retryResult.data.token);
          localStorage.setItem(REFRESH_TOKEN_KEY, retryResult.data.refresh_token);
          if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
          console.log('[auth] Token refreshed on retry');
          return;
        }
      }
      // Refresh token genuinely invalid/expired — log out
      stopProactiveRefresh();
      clearAuth();
      window.location.href = '/auth?returnTo=' + encodeURIComponent(location.pathname);
    }
  } catch {
    // Network error — silent, retry next tick
  }
}

export function startProactiveRefresh() {
  if (typeof window === 'undefined') return;

  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }

  runRefreshCheck();
  refreshTimer = setInterval(runRefreshCheck, PROACTIVE_POLL_MS);
}

export function stopProactiveRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}
