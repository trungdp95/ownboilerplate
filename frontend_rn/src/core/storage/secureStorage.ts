import * as SecureStore from 'expo-secure-store';

/**
 * Thin async wrapper around expo-secure-store. This is the RN analogue of
 * `localStorage` in the Next.js boilerplate — every call here is async
 * (SecureStore has no sync API), which is the one contract change every
 * caller of `core/utils/auth.ts` has to account for vs. the web version.
 */
export async function getItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // best-effort — a failed write should not crash the caller
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // no-op
  }
}
