import uploadRoutes from './routes/uploadRoutes.js';
import { startWorker } from './services/imageWorker.js';
import { startCleanupJob } from './services/cleanupJob.js';
import { registerAttachHandler } from './services/imageWorker.js';

export default uploadRoutes;
export { startWorker, startCleanupJob, registerAttachHandler };
