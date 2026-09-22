# Payment Components — pending

Bản Next.js nguồn (`frontend/src/features/payment/components/README.md`) cũng chỉ để
placeholder — chưa có UI components thật, chỉ có `hooks/usePayment.ts` +
`services/paymentService.ts`. Port sang RN giữ nguyên phạm vi: build UI khi có nhu cầu.

Gợi ý component (dumb, đặt trong `ui/` theo pattern của feature `auth`/`notifications`
khi triển khai):

- `PaymentQRUI.tsx` — hiển thị QR (`Image` từ `request.qr_url`) + `ref_code`/`amount`.
- `PaymentStatusUI.tsx` — badge trạng thái (`pending`/`paid`/`expired`).
- `PaymentPlanListUI.tsx` — chọn `PaymentPlan`.

Container tương ứng nối `usePayment()` với các UI trên, theo đúng 3-layer pattern
(xem `../../auth/README.md`).
