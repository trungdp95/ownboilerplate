# Feature `ratings`

Port từ `backend/nodejs/src/features/ratings` (contract `/ratings/*`, xem README ở đó).
Backend README ghi FE (`StarRating`/`useRatings`) **pending** — giữ nguyên trạng thái ở RN.

```
features/ratings/
├── hooks/
│   ├── useRatings.ts        # list + summary + remove (đánh giá của chính mình)
│   └── useSubmitRating.ts   # gửi/đè đánh giá (POST là upsert)
├── components/README.md     # pending
├── actions.ts
└── types.ts
```

## Lưu ý

- `POST /ratings` là **upsert** (1 người 1 đánh giá / subject) — `ratingActions.upsert` trả
  `{ rating, created }` để UI phân biệt "tạo mới" vs "cập nhật".
- `useRatings` load song song `list` + `summary` (`Promise.all`).

## Pending

- UI (`StarRating` đọc/nhập, danh sách review) — build khi feature cần tới.
