import { createTempUploads } from '../services/asyncUploadService.js';
import { enqueueImageProcessing } from '../config/queue.js';
import { deleteAsset } from '../config/storage.js';
import {
  getTempUpload,
  getTempUploadsByIds,
  linkTempUpload,
  deleteTempUpload as deleteRow,
} from '../models/uploadModel.js';
import { deleteBuffer } from '../services/asyncUploadService.js';

/**
 * POST /api/upload/images?defer=true
 * Nhận 1-nhiều ảnh từ multer, lưu vào temp_uploads, trả temp_ids NGAY.
 * Nếu không defer → enqueue worker xử lý nền.
 */
export async function uploadImages(req, res) {
  if (!req.files?.length) {
    return res.status(400).json({ error: 'Không có file nào.' });
  }

  const defer = req.query.defer === 'true';
  try {
    const tempIds = await createTempUploads(req.files, req.user.id, { defer });
    if (!defer) await enqueueImageProcessing(tempIds);
    res.status(201).json({
      message: `Đã nhận ${tempIds.length} ảnh, đang xử lý.`,
      temp_ids: tempIds,
    });
  } catch (err) {
    console.error('[upload] uploadImages error:', err.message);
    res.status(500).json({ error: 'Lỗi nhận ảnh.' });
  }
}

/**
 * POST /api/upload/attach
 * Link temp_uploads vào entity. Body: { temp_ids, entity_type, entity_id, sort_order?, caption?, is_featured? }
 * Chỉ đính được các row chưa bị link. Nếu đã defer → enqueue xử lý luôn.
 */
export async function attachImages(req, res) {
  const { temp_ids, entity_type, entity_id, sort_order, caption, is_featured } = req.body || {};
  if (!Array.isArray(temp_ids) || !temp_ids.length || !entity_type || !entity_id) {
    return res.status(400).json({ error: 'temp_ids, entity_type, entity_id là bắt buộc.' });
  }

  try {
    const rows = await getTempUploadsByIds(temp_ids, req.user.id);
    const linked = [];
    let needProcess = [];

    for (const row of rows) {
      if (row.entity_type || row.entity_id) continue; // đã link trước đó
      const updated = await linkTempUpload(row.id, {
        entityType: entity_type,
        entityId: entity_id,
        sortOrder: sort_order,
        caption,
        isFeatured,
      });
      linked.push(updated);
      if (updated.defer_processing) needProcess.push(updated.id);
    }

    if (needProcess.length) await enqueueImageProcessing(needProcess);

    res.json({ message: `Đã link ${linked.length} ảnh vào ${entity_type}:${entity_id}.`, linked });
  } catch (err) {
    console.error('[upload] attachImages error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

/**
 * POST /api/upload/discard
 * Xoá temp_uploads (row + buffer + cloud asset nếu đã done nhưng chưa link).
 */
export async function discardImages(req, res) {
  const { temp_ids } = req.body;
  if (!Array.isArray(temp_ids) || temp_ids.length === 0) {
    return res.status(400).json({ error: 'temp_ids là bắt buộc.' });
  }

  let deleted = 0;
  for (const id of temp_ids) {
    if (!id) continue;

    const rec = await getTempUpload(id, { userId: req.user.id });
    if (!rec || rec.entity_type || rec.entity_id) continue;

    if (rec.status === 'done' && rec.result_public_id) {
      try {
        await deleteAsset(rec.result_public_id);
      } catch { /* không quan trọng */ }
    }

    await deleteRow(id);
    deleteBuffer(id);
    deleted++;
  }

  res.json({ message: `Đã xoá ${deleted} ảnh tạm.`, deleted });
}

/**
 * GET /api/upload/status/:tempId
 * Trả trạng thái xử lý hiện tại của một temp_uploads.
 */
export async function getUploadStatus(req, res) {
  try {
    const rec = await getTempUpload(req.params.tempId, { userId: req.user.id });
    if (!rec) return res.status(404).json({ error: 'Not found' });

    res.json({
      data: {
        id: rec.id,
        status: rec.status,
        result_url: rec.result_url,
        result_thumb: rec.result_thumb,
        error: rec.error,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
