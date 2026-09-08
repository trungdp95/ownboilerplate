'use client';

import { getApps, initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage, type MessagePayload } from 'firebase/messaging';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

function configured(): boolean {
  return Boolean(config.apiKey && config.projectId && config.messagingSenderId && config.appId);
}

async function messaging() {
  if (!configured() || typeof window === 'undefined' || !(await isSupported())) return null;
  return getMessaging(getApps()[0] ?? initializeApp(config));
}

export async function getFcmToken(): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (permission !== 'granted') return null;
  const instance = await messaging();
  if (!instance) return null;

  const params = new URLSearchParams(Object.entries(config).flatMap(([key, value]) => value ? [[key, value]] : []));
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params}`);
  return getToken(instance, {
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
}

export async function listenForegroundMessages(callback: (payload: MessagePayload) => void) {
  const instance = await messaging();
  return instance ? onMessage(instance, callback) : () => {};
}
