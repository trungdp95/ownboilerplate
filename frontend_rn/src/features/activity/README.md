# Feature `activity`

Port từ `backend/nodejs/src/features/activity` (contract `/activity/*`, xem README ở đó).
Không có nguồn Next.js/Flutter UI để port — bản Next.js nguồn cũng chưa có feature UI riêng,
`activity` chỉ được các feature khác gọi ngầm (`trackActivity`) để ghi nhận view/like/save/
share/click.

```
features/activity/
├── hooks/
│   ├── useTrackActivity.ts   # fire-and-forget track(entityId, action) cho 1 entityType cố định
│   └── useActivityStats.ts   # load { view, like, save, share, click } cho 1 entity
├── components/README.md      # pending
├── actions.ts
└── types.ts
```

## Khác biệt / lưu ý

- `activityActions.track` **không throw** (bọc try/catch) — đúng hành vi "fire-and-forget,
  tự bỏ qua nếu lỗi" như backend README mô tả. Token là optional (`POST /activity` cho phép
  ẩn danh).
- `history`/`trending`/`stats` dùng chung `assertOk` như `notifications`.

## Pending

- UI cho `trending`/`history` — chưa có nhu cầu, build khi feature cần tới (ví dụ màn hình
  "đang thịnh hành" hoặc admin analytics).
