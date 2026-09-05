import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwt.js';
import { markOnline, markOffline, getPresence, markOffMessagesTab } from './presence.js';
import { setIO } from './index.js';

// Feature socket handlers: feature layer đăng ký event riêng của mình qua
// registerSocketHandler() khi module được import (side-effect). Core không biết
// gì về event của feature → không có circular dependency.
const featureHandlers = [];

export function registerSocketHandler(handler) {
  featureHandlers.push(handler);
}

/**
 * Tạo Socket.io server gắn vào httpServer, xác thực JWT khi connect, quản lý
 * presence (online/offline + heartbeat + watch_status) và gọi các feature handler.
 * Trả về io instance (đồng thời set vào singleton qua setIO).
 */
export function initSocket(httpServer) {
  const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:3001'];

  const io = new Server(httpServer, {
    cors: { origin: ALLOWED_ORIGINS, credentials: true },
  });

  // Redis Socket.io adapter cho multi-instance/PM2 cluster (optional).
  // Chỉ attach nếu REDIS_URL được set.
  if (process.env.REDIS_URL) {
    setupRedisAdapter(io).catch((err) => {
      console.error('[socket] Redis adapter failed (fallback to in-memory):', err.message);
    });
  }

  // Xác thực JWT khi connect — client phải gửi token qua auth.token hoặc query.token
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      socket.userId = payload.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const uid = String(socket.userId);
    markOnline(uid, socket.id);
    socket.join(`user:${uid}`);
    console.log(`🔌 User ${uid} connected`);

    // Báo cho những ai đang watch user này rằng họ vừa online
    io.to(`watching:${uid}`).emit('user:online_status', { userId: uid, online: true });

    // Heartbeat: client gửi mỗi 30s để refresh lastActive
    socket.on('user:heartbeat', () => {
      markOnline(uid, socket.id);
    });

    // Theo dõi trạng thái online của một user khác
    socket.on('user:watch_status', (targetId) => {
      socket.join(`watching:${String(targetId)}`);
      const { online, lastActive } = getPresence(String(targetId));
      socket.emit('user:online_status', { userId: String(targetId), online, lastActive });
    });

    socket.on('user:unwatch_status', (targetId) => {
      socket.leave(`watching:${String(targetId)}`);
    });

    socket.on('disconnect', () => {
      markOffline(uid, socket.id, (offlineUid, lastActive) => {
        io.to(`watching:${offlineUid}`).emit('user:online_status', {
          userId: offlineUid,
          online: false,
          lastActive: lastActive.toISOString(),
        });
        console.log(`📴 User ${offlineUid} offline (after debounce)`);
      });
      markOffMessagesTab(uid, socket.id);
      console.log(`❌ User disconnected: ${socket.id}`);
    });

    // Feature-specific events (message:send, typing, game:*, ...)
    featureHandlers.forEach((handler) => handler(io, socket));
  });

  setIO(io);
  return io;
}

async function setupRedisAdapter(io) {
  const { default: Redis } = await import('ioredis');
  const { createAdapter } = await import('@socket.io/redis-adapter');
  const redisUrl = process.env.REDIS_URL;
  const pub = new Redis(redisUrl);
  const sub = new Redis(redisUrl);
  io.adapter(createAdapter(pub, sub));
  console.log('[socket] Redis adapter attached');
}
