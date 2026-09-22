# Feature `reports`

Port từ `backend/nodejs/src/features/reports` (contract `/reports/*`, xem README ở đó).
Backend README ghi rõ FE (`ReportDialog`/`useReport`) **pending** vì thiếu nguồn — giữ
nguyên trạng thái đó ở RN.

```
features/reports/
├── hooks/
│   ├── useReport.ts        # user: gửi 1 report cho 1 entity
│   └── useReportsAdmin.ts  # ADMIN: list + resolve/dismiss/reviewing
├── components/README.md    # pending
├── actions.ts
├── config.ts                # REPORT_REASONS/STATUSES/ACTIONS — port 1:1 core/config/reports.js
└── types.ts
```

## Lưu ý

- `config.ts` là bản TS của `core/config/reports.js` phía backend — app mở rộng
  `REPORT_REASONS` ở đây khi cần reason riêng.
- Trùng report `open` cho cùng entity → backend trả `409`, `actions.create` để nguyên message
  lỗi từ server (`response.error`) cho UI hiển thị.

## Pending

- UI (`ReportDialog`, màn hình admin) — build khi có nguồn thiết kế/feature cần tới.
