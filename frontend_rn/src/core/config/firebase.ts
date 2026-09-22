/**
 * Optional push-notification capability, mirroring the backend convention of
 * "FCM absent → safe no-op" (see backend/fastapi PORT_STATUS.md). RN push
 * requires `@react-native-firebase/{app,messaging}` plus native config
 * (`google-services.json`/`GoogleService-Info.plist`) that this pure-JS
 * extraction environment cannot provide — every function below degrades to
 * a no-op when the module or its native config isn't present, so in-app
 * REST/Socket.io notifications keep working regardless. Install the package
 * and remove the try/catch once native config is wired up.
 */

async function messaging(): Promise<any | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('@react-native-firebase/messaging');
    return mod.default();
  } catch {
    return null;
  }
}

export async function getFcmToken(): Promise<string | null> {
  const instance = await messaging();
  if (!instance) return null;
  try {
    const authStatus = await instance.requestPermission();
    const enabled = authStatus === 1 /* AUTHORIZED */ || authStatus === 2 /* PROVISIONAL */;
    if (!enabled) return null;
    return await instance.getToken();
  } catch {
    return null;
  }
}

export async function listenForegroundMessages(callback: (payload: any) => void): Promise<() => void> {
  const instance = await messaging();
  if (!instance) return () => {};
  return instance.onMessage(callback);
}
