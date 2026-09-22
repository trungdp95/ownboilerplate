/**
 * Global fetch patch: any authenticated request (has an `Authorization: Bearer`
 * header) that comes back 401 gets one automatic refresh+retry.
 *
 * RN has a global `fetch` just like the browser does, so this ports 1:1 from
 * the Next.js version — only `window` becomes `global`.
 */
let installed = false;

function getHeaderValue(headers: HeadersInit | undefined, name: string): string | null {
  if (!headers) return null;
  if (headers instanceof Headers) return headers.get(name);
  if (Array.isArray(headers)) {
    const found = headers.find(([k]) => k.toLowerCase() === name.toLowerCase());
    return found ? found[1] : null;
  }
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? (headers as Record<string, string>)[key] : null;
}

function withAuthHeader(headers: HeadersInit | undefined, token: string): HeadersInit {
  const merged = new Headers(headers);
  merged.set('Authorization', `Bearer ${token}`);
  return merged;
}

export function installFetchInterceptor(): void {
  if (installed) return;
  installed = true;

  const originalFetch = global.fetch.bind(global);

  global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' || input instanceof URL ? input.toString() : input.url;
    const isAuthEndpoint = url.includes('/auth/');
    const authHeader = init
      ? getHeaderValue(init.headers, 'Authorization')
      : input instanceof Request
      ? input.headers.get('Authorization')
      : null;

    const res = await originalFetch(input, init);

    if (res.status === 401 && authHeader && !isAuthEndpoint) {
      const { getFreshToken } = await import('./client');
      const newToken = await getFreshToken();
      if (newToken) {
        const retryInit: RequestInit = { ...(init ?? {}), headers: withAuthHeader(init?.headers, newToken) };
        return originalFetch(input, retryInit);
      }
    }

    return res;
  };
}
