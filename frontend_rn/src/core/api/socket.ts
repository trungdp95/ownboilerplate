import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config/env';
import { getToken } from '../utils/auth';

/**
 * `getToken` is async in RN (SecureStore has no sync API), so unlike the
 * Next.js source this returns a Promise. Callers must `await`/`.then()`.
 */
let socket: Socket | null = null;
let credentials = '';

export async function getSocket(): Promise<Socket | null> {
  const token = await getToken();
  if (!token) {
    disconnectSocket();
    return null;
  }

  const nextCredentials = `${SOCKET_URL}:${token}`;
  if (socket && credentials !== nextCredentials) disconnectSocket();
  if (!socket) {
    credentials = nextCredentials;
    socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket'] });
  }
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
  credentials = '';
}
