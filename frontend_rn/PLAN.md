# React Native Boilerplate — Port Plan

Nguồn: `frontend` (Next.js) + `frontend_flutter` (Flutter), bám sát HTTP contract của
`backend/nodejs` + `backend/fastapi`. Xem `../GENERIC_EXTRACTION_PLAN.md`,
`../ARCHITECTURE.md` cho bối cảnh 2 stack cũ.

## Nguyên tắc kiến trúc (bắt buộc, giữ nguyên từ 2 stack cũ)

- **Feature-based**: mỗi feature 1 thư mục độc lập dưới `src/features/<name>/`.
- **SRP trong feature**: `hooks/` (logic/state/gọi API) tách khỏi `components/` (UI),
  `components/ui/` chứa dumb/presentational con. `actions.ts` là tầng gọi API duy nhất
  của feature. `types.ts`, `config.ts`, `README.md` đi kèm mỗi feature.
- **`core/`**: hạ tầng dùng chung toàn app (api client, i18n, providers, storage, theme,
  analytics). Không chứa business logic feature nào.
- **`shared/`**: component tái sử dụng, không phụ thuộc feature nào.
- **Không đổi HTTP contract** — chỉ đổi client/transport cho phù hợp RN.

## Cấu trúc thư mục

```
frontend_rn/
  src/
    app/
      navigation/
        RootNavigator.tsx
        AuthNavigator.tsx
        MainNavigator.tsx
      App.tsx
    core/
      api/       client.ts, fetchInterceptor.ts, authTransport.ts, socket.ts
      config/    firebase.ts, env.ts
      i18n/      I18nProvider.tsx, locales/{en,vi}.json
      providers/ AuthRefreshProvider.tsx, ThemeProvider.tsx
      storage/   secureStorage.ts
      analytics/ events.ts
      theme/     colors.ts, textStyles.ts, spacing.ts
    shared/
      components/
      hooks/
    features/
      auth/
      notifications/
      payment/
      activity/ blocks/ reports/ ratings/ feedback/   # theo scope B đã chốt
```

## Khác biệt bắt buộc do đổi platform

| Web/Flutter | React Native |
|---|---|
| `localStorage` | `expo-secure-store` |
| Next.js fetch + cookies | `fetch` + token header, refresh qua `authTransport.ts` |
| Firebase Web SDK | `@react-native-firebase/app` + `/messaging` |
| Next.js routing | React Navigation (Stack/Tab) |
| Tailwind CSS | NativeWind |
| Socket.io client web | `socket.io-client` (RN-compatible) |

## Thứ tự triển khai

1. [x] Scaffold Expo + TypeScript, thư mục `core/` (api client, i18n, storage, theme)
2. [x] Port `shared/components` (Button, Toast, ConfirmDialog, Skeleton, FormField, OtpInput, BottomSheet...)
3. [x] Port feature `auth` (chuẩn mực pattern hook/component/ui + README.md)
4. [x] Port `notifications`
5. [x] Port `payment`
6. [x] Port feature B: activity, blocks, reports, ratings, feedback (đúng scope đã chốt, không thêm B7–B11/Phase C/D)
7. [x] Navigation đầy đủ + theme (port từ Flutter app_theme/app_colors/app_text_styles)
8. [x] `README.md` gốc mô tả kiến trúc, cập nhật `ARCHITECTURE.md` chung để bao gồm stack RN thứ 4

## Trạng thái

Bước 1 xong (2026-09-22): Expo blank-typescript scaffold, `core/storage/secureStorage.ts`
(async, thay `localStorage`), `core/api/{client,authTransport,fetchInterceptor}.ts`,
`core/utils/auth.ts` (async session/token, proactive refresh, `onAuthCleared` listener thay
`window.location.href` không tồn tại trong RN), `core/theme/{colors,spacing,textStyles}.ts`
(port 1:1 từ Flutter app_colors/app_sizes/app_text_styles), `core/i18n/I18nProvider.tsx` +
locales copy nguyên từ Next.js, `core/providers/AuthRefreshProvider.tsx`. `App.tsx` wire
I18nProvider + AuthRefreshProvider. `tsc --noEmit` sạch.

Bước 2 xong (2026-09-22): `shared/components/{Button,Toast,ConfirmDialog,Skeleton,
FormField,OtpInput,BottomSheet}.tsx` — port từ `frontend/src/shared/components`, style
bằng `StyleSheet` + token `core/theme` (không dùng Tailwind/NativeWind, xem lý do trong
`src/shared/README.md`). `ConfirmDialog`/`BottomSheet` dùng RN `Modal` thay `createPortal`;
`BottomSheet` dùng `Animated` + `PanResponder` cho swipe-to-close; `Skeleton` dùng
`Animated` opacity loop. `UserAvatar`, `BackButton`, `Accordion`... chưa port — pending,
port khi feature cần tới (ghi trong README). `tsc --noEmit` sạch.

Bước 3 xong (2026-09-22): `src/features/auth/{types,schema,actions,config}.ts` + `hooks/
{useLogin,useRegister,useForgotPassword,useResetPassword}.ts` + `components/ui/
{LoginFormUI,RegisterFormUI,ForgotPasswordUI,ResetPasswordUI}.tsx` + `components/
{LoginForm,RegisterForm,ForgotPasswordForm,ResetPasswordForm}.tsx` — port từ
`frontend/src/features/auth`, giữ nguyên contract `/auth/*` và 3-layer pattern
(hooks/ui/container). Khác biệt bắt buộc: hook không dùng `next/navigation`, nhận option
`onSuccess` để màn hình gọi tự điều hướng (nối React Navigation ở bước 7); thêm `zod` làm
dependency mới (chạy tốt trên RN); UI dùng `shared/components/{FormField,Button,OtpInput}`.
Chi tiết xem `src/features/auth/README.md`. `tsc --noEmit` sạch.

Bước 4 xong (2026-09-22): thêm `core/api/socket.ts` (mới, dùng chung) — `getSocket()` async
vì `getToken` không sync trong RN; `core/config/env.ts` thêm `SOCKET_URL`; `core/config/
firebase.ts` (mới) — wrapper `@react-native-firebase/messaging` qua `require()`+try/catch,
no-op an toàn khi thiếu native config (theo quy ước "FCM optional" của fastapi). Feature
`src/features/notifications/{types,config,actions}.ts` + `hooks/{useNotifications,
useUnreadCount,useFcmRegistration,useFcmForegroundListener}.ts` + `components/ui/
{NotificationFilterBar,NotificationItem,NotificationList}.tsx` + `components/
{NotificationsPanel,NotificationRuntime}.tsx`. `config.ts`: `href` (URL) → `route`
({name,params}) vì không có URL router. Thêm dependency `socket.io-client`. Bỏ qua
`NotificationsDemo.tsx` (route demo không cần backend, không có ý nghĩa trước bước 7).
Chi tiết xem `src/features/notifications/README.md`. `tsc --noEmit` sạch.

Bước 5 xong (2026-09-22): `src/features/payment/{types,actions}.ts` + `hooks/
usePayment.ts` + `components/README.md` (pending, giống bản Next.js nguồn chưa có UI thật).
Gộp `services/paymentService.ts` + `types/payment.ts` nguồn thành 1 `types.ts`; `actions.ts`
dùng chung `apiFetch`/`getToken` thay `fetch` trực tiếp + `authHeaders()` đồng bộ. Chi tiết
xem `src/features/payment/README.md`. `tsc --noEmit` sạch.

Bước 6 xong (2026-09-22): `src/features/{activity,blocks,reports,ratings,feedback}/` — không có
nguồn Next.js/Flutter UI (backend README của cả 5 feature B ghi rõ FE **pending**, thiếu
`~/frontendMVP`), nên mỗi feature chỉ có `types.ts` + `actions.ts` + `hooks/*` + `components/
README.md` (pending), theo đúng pattern đã dùng ở bước 5 (`payment`). `reports` và `feedback`
thêm `config.ts` (port 1:1 `core/config/{reports,feedback}.js` — reasons/statuses/actions,
types/statuses) vì các enum này là hợp đồng chung 2 stack backend, không phải chi tiết UI.
`activity.track()` không throw (fire-and-forget, token optional — khớp hành vi backend "ẩn
danh được"). `ratings.upsert()` trả `{ rating, created }` để UI phân biệt tạo mới/cập nhật
(POST là upsert). Chi tiết từng feature xem README riêng. `tsc --noEmit` sạch.

Bước 7 xong (2026-09-22): thêm dependency `@react-navigation/{native,native-stack,
bottom-tabs}` + `react-native-screens`/`react-native-safe-area-context` (qua `npx expo
install` để khớp SDK 57). `src/core/theme/theme.ts` (mới) — port `AppTheme.lightTheme`/
`darkTheme` (`frontend_flutter/lib/core/theme/app_theme.dart`) thành 2 object semantic
token dùng `colors.ts`/`textStyles.ts` đã có sẵn từ bước 1. `src/core/providers/
ThemeProvider.tsx` (mới) — theo `Appearance` hệ thống mặc định, override thủ công lưu
`expo-secure-store`. `src/app/navigation/{types,AuthNavigator,MainNavigator,
RootNavigator}.tsx` (mới) — `RootNavigator` chọn `AuthNavigator`/`MainNavigator` theo
`getToken()`/`onAuthCleared()` (điểm nối navigation mà `auth`/bước 3 để lại pending);
`AuthNavigator` nối `LoginForm`→`onSuccess`, `RegisterForm`, `ForgotPasswordForm`→
`ResetPasswordForm` (truyền `email` qua route param); `MainNavigator` bottom-tab `Home`
(placeholder, boilerplate chưa có feature "home" thật) + `Notifications`
(`NotificationsPanel`, điểm nối navigation mà bước 4 để lại pending). `App.tsx` cập nhật:
`SafeAreaProvider→I18nProvider→ThemeProvider→AuthRefreshProvider→NotificationRuntime+
RootNavigator`. Chi tiết xem `src/app/README.md`. `tsc --noEmit` sạch.

Bước 8 xong (2026-09-22): `frontend_rn/README.md` (mới) — kiến trúc, stack, cấu trúc thư
mục, bảng khác biệt bắt buộc so với Next.js/Flutter, trạng thái từng feature. Cập nhật
`../ARCHITECTURE.md` — thêm mục "Frontend (React Native variant)" theo đúng format 3 biến
thể trước (backend nodejs/fastapi, frontend Next.js/Flutter).

**Kế hoạch B1–B8 hoàn tất.** Còn lại (ngoài scope B8, xem README): UI cho `payment` + 5
feature B (chờ nguồn frontendMVP), E2E trên máy có Expo/RN runtime + backend thật.
