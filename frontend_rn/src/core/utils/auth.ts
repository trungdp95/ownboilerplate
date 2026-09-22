import { getItem, setItem, removeItem } from '../storage/secureStorage';
import { refreshSession } from '../api/authTransport';

const TOKEN_KEY = 'hm_token';
const USER_KEY = 'hm_user';
const REFRESH_TOKEN_KEY = 'hm_refresh_token';

export interface AuthUser {
  id: string;
  full_name?: string;
  username?: string;
  avatar_url?: string;
  email?: string;
  role?: string;
}

export async function getToken(): Promise<string | null> {
  return getItem(TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return getItem(REFRESH_TOKEN_KEY);
}

export async function getUser(): Promise<AuthUser | null> {
  try {
    const raw = await getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function isLoggedIn(): Promise<boolean> {
  return !!(await getToken());
}

export async function persistAuth(user: AuthUser, token: string, refreshToken: string): Promise<void> {
  await setItem(TOKEN_KEY, token);
  await setItem(USER_KEY, JSON.stringify(user));
  if (refreshToken) await setItem(REFRESH_TOKEN_KEY, refreshToken);
}

/** Fired on logout/session-expiry so listeners (e.g. navigation) can react without a hard reload. */
type AuthListener = () => void;
const listeners = new Set<AuthListener>();
export function onAuthCleared(listener: AuthListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function clearAuth(): Promise<void> {
  await removeItem(TOKEN_KEY);
  await removeItem(USER_KEY);
  await removeItem(REFRESH_TOKEN_KEY);
  stopProactiveRefresh();
  listeners.forEach((l) => l());
}

export async function authHeaders(): Promise<Record<string, string>> {
  const token = await getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Navigation to the auth stack is the caller's responsibility (via onAuthCleared) — there's no `window.location` in RN. */
export async function logout(): Promise<void> {
  await clearAuth();
}

// ── Proactive token refresh ───────────────────────────────────────────────
let refreshTimer: ReturnType<typeof setInterval> | null = null;

const PROACTIVE_POLL_MS = 2 * 60 * 1000; // access token lives 15 min — poll often enough to catch it
const PROACTIVE_THRESHOLD_MS = 5 * 60 * 1000; // refresh once ≤5 min remain

function decodeJwtExp(token: string): number | null {
  try {
    const payload = JSON.parse(
      // RN has global.atob via a polyfill in Hermes/Expo; fall back to base64 decode manually if absent.
      typeof atob === 'function'
        ? atob(token.split('.')[1])
        : Buffer.from(token.split('.')[1], 'base64').toString('utf-8')
    );
    return payload.exp as number;
  } catch {
    return null;
  }
}

async function runRefreshCheck() {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    stopProactiveRefresh();
    return;
  }

  const token = await getItem(TOKEN_KEY);
  if (token) {
    const exp = decodeJwtExp(token);
    if (exp) {
      const msLeft = exp * 1000 - Date.now();
      if (msLeft > PROACTIVE_THRESHOLD_MS) return; // still plenty of time left — skip
    }
  }

  try {
    const result = await refreshSession(refreshToken);
    if (result.ok && result.data) {
      const user = await getUser();
      await setItem(TOKEN_KEY, result.data.token);
      await setItem(REFRESH_TOKEN_KEY, result.data.refresh_token);
      if (user) await setItem(USER_KEY, JSON.stringify(user));
      return;
    }

    if (result.status === 401 || result.status === 403) {
      const retryRefresh = await getRefreshToken();
      if (retryRefresh && retryRefresh !== refreshToken) {
        const retryResult = await refreshSession(retryRefresh);
        if (retryResult.ok && retryResult.data) {
          const user = await getUser();
          await setItem(TOKEN_KEY, retryResult.data.token);
          await setItem(REFRESH_TOKEN_KEY, retryResult.data.refresh_token);
          if (user) await setItem(USER_KEY, JSON.stringify(user));
          return;
        }
      }
      // Refresh token genuinely invalid/expired — log out; listeners handle navigation.
      stopProactiveRefresh();
      await clearAuth();
    }
  } catch {
    // Network error — silent, retry next tick
  }
}

export function startProactiveRefresh(): void {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }

  void runRefreshCheck();
  refreshTimer = setInterval(runRefreshCheck, PROACTIVE_POLL_MS);
}

export function stopProactiveRefresh(): void {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}
