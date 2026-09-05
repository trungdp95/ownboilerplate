# Feature: Upload ảnh bất đồng bộ (BullMQ + Redis + Sharp + Cloudinary)

Luồng upload ảnh/file **bất đồng bộ**: client nhận `temp_ids` **ngay lập tức**, ảnh được xử lý
(resize → watermark → upload cloud) bởi một **BullMQ worker** chạy nền. Phù hợp với app cần
upload nhiều ảnh (posts, products, avatar, KYC documents...).

## Kiến trúc

```
Client                    Server                          BullMQ              Storage
│ POST /api/upload/images │                               │                  │
│────────────────────────▶│ multer ghi file xuống disk     │                  │
│ (return temp_ids ngay)  │ createTempUploads(): insert   │                  │
│◀────────────────────────│  temp_uploads (pending)       │                  │
│                         │ enqueueImageProcessing(id) ──▶│ Queue            │
│                         │                               │ Worker (sharp):  │
│                         │                               │  resize          │
│                         │                               │  watermark (tùy) │
│                         │                               │  uploadBuffer ──▶│ Cloudinary
│                         │                               │  markDone(id)    │
│                         │                               │  attach handlers │
│                         │ markDone + (link entity)      │                  │
│                         │ status=done                   │                  │
```

## Cách dùng

### 1. Cài dependencies

```bash
npm install bullmq ioredis sharp multer cloudinary
```

### 2. Migration

Chạy file `database/migrations/013_create_upload_tables.sql` (tạo bảng `temp_uploads`).

### 3. Mount route + start worker/cleanup

Trong `src/index.js`:

```js
import uploadRoutes, { startWorker, startCleanupJob } from './features/upload/index.js';

app.use('/api/upload', uploadRoutes);

// Bắt đầu BullMQ worker + cron cleanup (chạy sau khi server listen)
startWorker();
startCleanupJob();
```

### 4. Env (xem `.env.example`)

| Var | Mô tả | Mặc định |
|---|---|---|
| `REDIS_URL` | Redis connection string (ưu tiên) | `redis://127.0.0.1:6379` |
| `REDIS_HOST` / `REDIS_PORT` | Redis host/port nếu không có REDIS_URL | `127.0.0.1:6379` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary | — |
| `CLOUDINARY_API_KEY` | Cloudinary | — |
| `CLOUDINARY_API_SECRET` | Cloudinary | — |
| `TEMP_UPLOAD_DIR` | Thư mục lưu buffer trên disk | `os.tmpdir()/boilerplate-uploads` |
| `INSTANCE_ID` | ID server (chống race khi chạy nhiều instance) | `os.hostname()` |
| `TEMP_UPLOAD_MAX_AGE_HOURS` | Tuổi tối đa của temp_uploads trước khi cleanup | `24` |
| `IMAGE_MAX_SIZE_MB` | Giới hạn mỗi file (MB) | `5` |
| `IMAGE_MAX_FILES` | Số file tối đa mỗi lần upload | `10` |
| `IMAGE_MAX_WIDTH` | Chiều rộng resize tối đa (px) | `1280` |
| `IMAGE_QUALITY` | Chất lượng JPEG sau resize | `85` |
| `WATERMARK_PATH` | Path file logo watermark (bỏ trống = không watermark) | — |
| `IMAGE_WORKER_CONCURRENCY` | Số job xử lý song song | `3` |
| `CLOUDINARY_FOLDER` | Folder trên Cloudinary | `boilerplate/uploads` |

### 5. Endpoints

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/api/upload/images?defer=true` | ✅ | Upload nhiều ảnh, trả `temp_ids`. `defer=true` → chờ gọi `/attach` mới xử lý. |
| `POST` | `/api/upload/attach` | ✅ | Link temp_ids vào entity (`entity_type`, `entity_id`) + enqueue xử lý nếu đang defer. |
| `POST` | `/api/upload/discard` | ✅ | Xoá ảnh tạm (row + buffer + cloud asset nếu đã done nhưng chưa link). |
| `GET` | `/api/upload/status/:tempId` | ✅ | Kiểm tra trạng thái xử lý (`pending/processing/done/failed`). |

Body `/attach`:
```json
{
  "temp_ids": ["<uuid>", "<uuid>"],
  "entity_type": "post",
  "entity_id": "123",
  "sort_order": 0,
  "caption": "Ảnh 1",
  "is_featured": true
}
```

### 6. Attach ảnh vào entity của bạn (hook)

Worker mặc định **không biết entity của app bạn là gì**. Khi ảnh xử lý xong, bạn
đăng ký một handler để gắn URL ảnh vào model của mình:

```js
import { registerAttachHandler } from './features/upload/index.js';
import { updatePostImages } from './models/postModel.js'; // model của bạn

registerAttachHandler(async (record, result) => {
  if (record.entity_type === 'post') {
    await updatePostImages(record.entity_id, result.url, { sort_order: record.sort_order });
    return true; // trả true → worker xoá temp_uploads row + buffer
  }
  return false;
});
```

> Khi handler trả `true`, worker xoá row `temp_uploads` + buffer trên disk. Nếu chưa có
> handler khớp, row được giữ nguyên với `status=done` + URL để bạn tự xử lý hoặc để
> cleanup job dọn sau `TEMP_UPLOAD_MAX_AGE_HOURS`.

## Multi-instance & tự phục hồi

- **INSTANCE_ID**: buffer ảnh nằm trên disk của **máy upload** (chứ không phải DB dùng chung).
  Mỗi server tự đánh `owner` cho các row nó tạo. Worker chỉ xử lý row `owner = INSTANCE_ID`,
  row của máy khác bị bỏ qua (không đánh failed) → tránh lỗi "Buffer not found" chéo máy.
- **`recoverInterruptedRows()`**: chạy khi worker boot, reset mọi row `processing` (không có
  job nào đang chạy lúc boot) về `pending` để xử lý lại.
- **`reconcilePendingUploads()`**: safety net chạy mỗi giờ trong cleanup job — nhặt các row
  `pending` chưa được enqueue (do Redis hiccup) về queue. Idempotent nhờ `jobId = process_<id>`.
- **Retry**: mỗi job thử tối đa 3 lần, backoff exponential 2s. Buffer giữ nguyên khi retry.
- **Cleanup cron**: chạy 02:00 giờ VN (UTC+7) mỗi ngày — xoá row stale (failed / done chưa
  link / pending+defer chưa link) + buffer mồ côi + asset Cloudinary không bao giờ được link.

## Lưu ý

- **Multer diskStorage**: khuyên dùng (không tốn RAM, file ghi xong trước khi handler chạy).
  `asyncUploadService.createTempUploads` cũng hỗ trợ `memoryStorage` (tự persist buffer xuống disk).
- **Defer (`defer=true`)**: dùng cho luồng cần duyệt trước (vd admin duyệt submission).
  Ảnh chỉ được xử lý + upload khi gọi `/attach`.
- Nếu chưa có Redis/Cloudinary, worker sẽ báo lỗi kết nối — không làm sập server (fail-open).
