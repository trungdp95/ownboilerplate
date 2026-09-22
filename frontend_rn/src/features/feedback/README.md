# Feature `feedback`

Port từ `backend/nodejs/src/features/feedback` (contract `/feedback/*`, xem README ở đó).
Backend README ghi FE (`FeedbackDialog`/`useFeedback`) **pending** — giữ nguyên trạng thái
ở RN.

```
features/feedback/
├── hooks/
│   ├── useFeedback.ts     # gửi góp ý (type + content + image_url?)
│   └── useMyFeedback.ts   # danh sách góp ý của chính mình
├── components/README.md   # pending
├── actions.ts
├── config.ts               # FEEDBACK_TYPES/STATUSES — port 1:1 core/config/feedback.js
└── types.ts
```

## Ảnh đính kèm

Không có endpoint upload riêng ở feature này. Client tự upload qua feature `upload`
(`POST /upload/images` → poll `GET /upload/status/:tempId`) rồi truyền `image_url` cuối cùng
vào `useFeedback().submit`.

## Pending

- UI (`FeedbackDialog`, danh sách/màn hình admin) — build khi feature `upload` port xong ở RN
  và có nhu cầu thật.
