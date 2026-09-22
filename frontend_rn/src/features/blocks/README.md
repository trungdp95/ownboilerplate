# Feature `blocks`

Port từ `backend/nodejs/src/features/blocks` (contract `/blocks/*`, xem README ở đó).
Không có nguồn Next.js/Flutter UI — build placeholder giống `payment`/`activity`.

```
features/blocks/
├── hooks/
│   ├── useBlockedUsers.ts   # danh sách user mình đã chặn + unblock
│   └── useBlockUser.ts      # trạng thái chặn 2 chiều của 1 user + block/unblock
├── components/README.md     # pending
├── actions.ts
└── types.ts
```

## Lưu ý

- Mọi endpoint yêu cầu đăng nhập (`requireAuth`) — `actions.ts` throw sớm nếu thiếu token,
  giống `payment`/`notifications`.
- `useBlockUser.block/unblock` cập nhật optimistic local state, không refetch lại `check`.

## Pending

- UI (`BlockedUsersList`, nút Block/Unblock trên hồ sơ) — build khi feature cần tới.
