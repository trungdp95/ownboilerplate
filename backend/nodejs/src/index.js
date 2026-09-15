import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import authRoutes from './features/auth/routes/authRoutes.js';
import deviceRoutes from './features/notifications/routes/deviceRoutes.js';
import notificationRoutes from './features/notifications/routes/notificationRoutes.js';
import planRoutes from './features/plans/routes/planRoutes.js';
import uploadRoutes, { startWorker, startCleanupJob } from './features/upload/index.js';
import i18nRoutes from './features/i18n/routes/i18nRoutes.js';
import profileRoutes from './features/profile/routes/profileRoutes.js';
import messageRoutes from './features/messages/routes/messageRoutes.js';
import { activityRoutes } from './features/activity/index.js';
import { blockRoutes } from './features/blocks/index.js';
import { auditRoutes } from './features/audit/index.js';
import { reportRoutes } from './features/reports/index.js';
import { ratingRoutes } from './features/ratings/index.js';
import { feedbackRoutes } from './features/feedback/index.js';
import { registerAuditEventHandlers } from './features/audit/eventHandlers.js';
import { registerNotificationEventHandlers } from './features/notifications/eventHandlers.js';
import { languageMiddleware } from './features/i18n/middleware/languageMiddleware.js';
import { errorHandler, notFoundHandler } from './core/middleware/errorHandler.js';

// Socket.io infrastructure — import feature socket handlers trước để chúng đăng ký
// event vào registry (side-effect) trước khi initSocket chạy.
import { initSocket } from './core/socket/server.js';
import './features/notifications/socket.js';
import './features/messages/socket.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Cross-feature side effects are composed here; features emit core events and
// never import each other's services.
registerAuditEventHandlers();
registerNotificationEventHandlers();

const httpServer = createServer(app);
initSocket(httpServer); // cũng gọi setIO() để mọi feature dùng getIO() được

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(languageMiddleware);

// Routes
app.use('/auth', authRoutes);
app.use('/devices', deviceRoutes);
app.use('/notifications', notificationRoutes);
app.use('/plans', planRoutes);
app.use('/upload', uploadRoutes);
app.use('/i18n', i18nRoutes);
app.use('/users', profileRoutes);
app.use('/messages', messageRoutes);
app.use('/activity', activityRoutes);
app.use('/blocks', blockRoutes);
app.use('/audit', auditRoutes);
app.use('/reports', reportRoutes);
app.use('/ratings', ratingRoutes);
app.use('/feedback', feedbackRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Frontend dùng endpoint này để lấy URL socket động (tránh hardcode URL deploy)
app.get('/api/socket-url', (_req, res) => {
  res.json({ url: process.env.SOCKET_URL || `http://localhost:${PORT}` });
});

// Error handling (must be after all routes)
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);

  // Upload feature: BullMQ worker + daily cleanup cron.
  startWorker();
  startCleanupJob();
});
