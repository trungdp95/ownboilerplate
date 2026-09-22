import Constants from 'expo-constants';

/**
 * Reads EXPO_PUBLIC_API_URL (set via .env, loaded by Expo at build time) with
 * a fallback to app.json `extra.apiUrl` for environments that set it there.
 */
export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  'http://localhost:3001/api';

/** Socket.io origin — defaults to `API_BASE_URL` with the trailing `/api` stripped. */
export const SOCKET_URL: string =
  process.env.EXPO_PUBLIC_SOCKET_URL ||
  (Constants.expoConfig?.extra?.socketUrl as string | undefined) ||
  API_BASE_URL.replace(/\/api\/?$/, '');
