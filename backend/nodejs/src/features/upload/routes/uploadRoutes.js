import express from 'express';
import multer from 'multer';
import crypto from 'crypto';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import { getTmpDir } from '../services/asyncUploadService.js';
import {
  uploadImages,
  attachImages,
  discardImages,
  getUploadStatus,
} from '../controllers/uploadController.js';

const router = express.Router();

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic'];

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, getTmpDir()),
    filename: (_req, _file, cb) => cb(null, crypto.randomUUID() + '.bin'),
  }),
  limits: { fileSize: parseInt(process.env.IMAGE_MAX_SIZE_MB || '5', 10) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    ALLOWED_IMAGE_TYPES.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error('Chỉ hỗ trợ ảnh JPG, PNG, WebP, HEIC.'));
  },
});

router.post('/images', requireAuth, imageUpload.array('images', parseInt(process.env.IMAGE_MAX_FILES || '10', 10)), uploadImages);
router.post('/attach', requireAuth, attachImages);
router.post('/discard', requireAuth, discardImages);
router.get('/status/:tempId', requireAuth, getUploadStatus);

export default router;
