# Feature `auth`

Port từ `frontend/src/features/auth` (Next.js), giữ nguyên contract `backend/nodejs` +
`backend/fastapi` (`/auth/*`). Xem `../../../PLAN.md` cho quy ước kiến trúc chung.

```
features/auth/
├── hooks/                     # Logic layer — state, gọi actions, validate
│   ├── useLogin.ts
│   ├── useRegister.ts
│   ├── useForgotPassword.ts
│   └── useResetPassword.ts
├── components/
│   ├── ui/                    # Dumb components — chỉ render, không logic
│   │   ├── LoginFormUI.tsx
│   │   ├── RegisterFormUI.tsx
│   │   ├── ForgotPasswordUI.tsx
│   │   └── ResetPasswordUI.tsx
│   ├── LoginForm.tsx          # Container — nối hook + UI
│   ├── RegisterForm.tsx
│   ├── ForgotPasswordForm.tsx
│   └── ResetPasswordForm.tsx
├── actions.ts                 # Tầng gọi API duy nhất (apiFetch từ core/api/client)
├── schema.ts                  # Zod validation (giữ nguyên từ bản Next.js)
├── config.ts                  # Enum role + storage keys
└── types.ts
```

3 layer giống hệt bản Next.js: **hooks** (logic) → **components/ui** (dumb, pure render) →
**components** (container, nối hook với UI). Xem ví dụ chi tiết trong README gốc tại
`frontend/src/features/auth/README.md`.

## Khác biệt bắt buộc so với bản Next.js

- **Không dùng `next/navigation`**: hook không gọi `useRouter()`. Mỗi hook nhận option
  `onSuccess` (vd `useLogin({ onSuccess: (user) => ... })`) — điều hướng là trách nhiệm
  của màn hình gọi container, nối vào React Navigation khi bước 7 (navigation) hoàn tất.
- **Không có `'use client'`/`'use server'`**: RN không phân biệt server/client component,
  toàn bộ chạy trên thiết bị.
- Session persist qua `core/utils/auth.ts` (`persistAuth`, `startProactiveRefresh`) —
  dùng `expo-secure-store` (async) thay `localStorage`.
- UI dùng `shared/components/{FormField,Button,OtpInput}` + `StyleSheet` thay input/button
  HTML + Tailwind. `ResetPasswordUI` dùng `OtpInput` (6 ô) thay input text OTP đơn.
- `zod` được thêm làm dependency mới cho `frontend_rn` (pure JS, chạy tốt trên RN) để giữ
  nguyên `schema.ts` — validate hiện đang làm thủ công trong hook (giống bản gốc); dùng
  `schema.ts` khi cần validate đầy đủ trước submit.

## Pending

- Google OAuth (`googleAuth`/`googleAuthCode`/`completeGoogleSignup` trong `actions.ts`) —
  actions đã port, UI/flow (RN Google Sign-In) chưa làm — cần thư viện native riêng, để ở
  bước sau nếu cần.
- `AuthRefreshProvider` đã có sẵn ở `core/providers/` (bước 1), không đặt trong feature này.
