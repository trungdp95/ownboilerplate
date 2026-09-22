import { useFcmForegroundListener } from '../hooks/useFcmForegroundListener';
import { useFcmRegistration } from '../hooks/useFcmRegistration';

export interface NotificationRuntimeProps {
  onForegroundMessage?: (payload: any) => void;
}

/** Mount once near the navigation root — same role as the Next.js source's <NotificationRuntime />. */
export default function NotificationRuntime({ onForegroundMessage }: NotificationRuntimeProps) {
  useFcmRegistration();
  useFcmForegroundListener(onForegroundMessage);
  return null;
}
