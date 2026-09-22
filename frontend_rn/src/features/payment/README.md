# Feature `payment`

Port từ `frontend/src/features/payment` (Next.js) — thanh toán chuyển khoản ngân hàng
(SePay) qua QR + polling trạng thái. Giữ nguyên contract `backend/nodejs`/`backend/fastapi`
`/payments/*`.

```
features/payment/
├── hooks/
│   └── usePayment.ts     # state machine idle→creating→pending→paid/expired/error + polling
├── components/
│   └── README.md         # pending — chưa có UI, xem gợi ý bên trong
├── actions.ts            # tầng gọi API duy nhất (gộp services/paymentService.ts nguồn)
└── types.ts
```

## Khác biệt bắt buộc so với bản Next.js

- **`actions.ts` thay `services/paymentService.ts`**: dùng chung `apiFetch` (`core/api/
  client.ts`) thay `fetch('/api/payments', ...)` trực tiếp — nhất quán với `auth`/
  `notifications`. Token lấy qua `core/utils/auth.getToken()` (bất đồng bộ trong RN) rồi
  truyền vào `apiFetch(..., token)` thay `authHeaders()` đồng bộ của bản web.
- Gộp `services/paymentService.ts` + `types/payment.ts` (2 bản định nghĩa `PaymentRequest`/
  `PaymentStatus` trùng nhau trong nguồn) thành 1 `types.ts` duy nhất — giữ bản `qr_url:
  string | null` (từ `types/payment.ts`, chặt hơn service file thiếu `| null`).
- `usePayment.ts` giữ nguyên logic 1:1 (polling `setInterval` 5s) — **không** thêm cleanup
  `useEffect` unmount vì bản gốc cũng không có (biết trước: nếu component unmount giữa lúc
  đang poll, phải tự gọi `reset()`/`cancelPayment()` trước, giống bản web).

## Pending

- UI components (`PaymentQR`, `PaymentStatus`, `PaymentForm`, `PaymentHistory`) — bản
  Next.js nguồn cũng chưa có, chỉ để placeholder. Build khi feature cần tới.
