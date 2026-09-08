'use client';

import { io, type Socket } from 'socket.io-client';
import { getToken } from '@/core/utils/auth';

let socket: Socket | null = null;
let credentials = '';

export function getSocket(): Socket | null {
  if (typeof window === 'undefined') return null;
  const token = getToken();
  if (!token) {
    disconnectSocket();
    return null;
  }

  const url = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, '') || window.location.origin;
  const nextCredentials = `${url}:${token}`;
  if (socket && credentials !== nextCredentials) disconnectSocket();
  if (!socket) {
    credentials = nextCredentials;
    socket = io(url, { auth: { token }, transports: ['websocket', 'polling'] });
  }
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
  credentials = '';
}
