# frontend_rn — React Native (Expo) Boilerplate

Bản React Native của `frontend/` (Next.js) + `frontend_flutter/` (Flutter) — cùng quy tắc
feature-based, cùng HTTP contract với `backend/nodejs` + `backend/fastapi`. Xem
`../ARCHITECTURE.md` (mục "Frontend (React Native variant)") và
`../GENERIC_EXTRACTION_PLAN.md` cho bối cảnh 4 stack. Lịch sử port từng bước: `PLAN.md`.

## Stack

- **Expo** (blank-typescript, SDK 57) + React Native 0.86 + React 19
- **React Navigation** (`native` + `native-stack` + `bottom-tabs`) — thay Next.js routing
- **expo-secure-store** — thay `localStorage`
- **socket.io-client** — realtime notifications (RN-compatible)
- **zod** — validation (dependency mới so với `frontend/`, không có ở bản Next.js gốc)
- Không dùng Tailwind/NativeWind — style bằng `StyleSheet` + design tokens ở
  `core/theme/` (lý do: xem `src/shared/README.md`)

## Cấu trúc thư mục

```
src/
  app/
    navigation/   RootNavigator, AuthNavigator, MainNavigator, types.ts
    App.tsx
  core/
    api/          client.ts, fetchInterceptor.ts, authTransport.ts, socket.ts
    config/       env.ts, firebase.ts (FCM wrapper, no-op khi thiếu native config)
    i18n/         I18nProvider.tsx, locales/{en,vi}.json
    providers/    AuthRefreshProvider.tsx, ThemeProvider.tsx
    storage/      secureStorage.ts
    theme/        colors.ts, spacing.ts, textStyles.ts, theme.ts
    utils/        auth.ts (session/token async, proactive refresh, onAuthCleared)
  shared/
    components/   Button, Toast, ConfirmDialog, Skeleton, FormField, OtpInput, BottomSheet
    hooks/
  features/
    auth/                  chuẩn mực pattern hooks/ui/container, có UI đầy đủ
    notifications/         có UI đầy đủ (panel + realtime runtime)
    payment/                types + actions + hook, UI pending (nguồn Next.js cũng chưa có)
    activity/ blocks/ reports/ ratings/ feedback/   types + actions + hooks, UI pending
                            (backend README của 5 feature B ghi rõ FE pending, thiếu nguồn
                            frontendMVP trên máy bóc)
```

Mỗi feature giữ nguyên **3-layer pattern** từ `frontend/` (xem `../ARCHITECTURE.md`):
`hooks/` (logic) → `components/ui/` (dumb UI) → `components/` (container nối hook+UI).
`actions.ts` là tầng gọi API duy nhất; `types.ts`, `config.ts` (khi cần enum/const dùng
chung 2 backend), `README.md` đi kèm mỗi feature.

## Khác biệt bắt buộc so với `frontend/` (Next.js) và `frontend_flutter/`

| Web/Flutter | React Native (ở đây) | Lý do |
|---|---|---|
| `localStorage` | `expo-secure-store` (async) | Không có `localStorage`/`window` trong RN |
| Next.js `next/navigation` | React Navigation + `onSuccess` callback trong hook | Không có URL router; điều hướng nối ở `app/navigation/` |
| `window.location.href` khi auth hết hạn | `onAuthCleared` listener (`core/utils/auth.ts`) | Không có `window` |
| Firebase Web SDK | `@react-native-firebase/messaging` qua `require()` + try/catch, no-op khi thiếu native config | Giữ app chạy được cả khi chưa cấu hình FCM native |
| Tailwind CSS / NativeWind | `StyleSheet` + `core/theme` token | Đơn giản hoá, tránh thêm build-time dependency |
| `href` (URL) trong config feature | `route: {name, params}` | Không có URL router trong RN |
| `fetch` + `authHeaders()` đồng bộ | `apiFetch`/`getToken` async dùng chung `core/api` | Token đọc từ secure storage (async) |

## Chạy thử

```bash
npm install
npx expo start        # bấm i (iOS simulator) / a (Android emulator) / quét QR bằng Expo Go
```

## CI/CD mobile

Managed workflow (không có `ios/`/`android/` commit sẵn — 2 thư mục này bị gitignore và
sinh lại bằng `npx expo prebuild` mỗi lần build, giống cách `frontend_flutter` không commit
`build/`). 2 workflow ở `../.github/workflows/`:

- **`frontend-rn-android-publish.yml`** — tag `android-rn-v*` hoặc chạy tay. `expo prebuild`
  rồi build AAB ký bằng Gradle (không qua EAS). Cần secrets `ANDROID_KEYSTORE_BASE64`,
  `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` + var
  `ANDROID_PACKAGE_NAME` (ghi đè `expo.android.package` trong `app.json`), giống hệt secret
  name của `flutter-android-publish.yml`. `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` tuỳ chọn — thiếu
  thì chỉ build + upload artifact AAB, không publish Play.
- **`frontend-rn-ios-unsigned.yml`** — tag `ios-rn-v*`. `expo prebuild` + `pod install` +
  `xcodebuild` với code signing tắt (pattern sed trên `project.pbxproj` giống
  `~/app/codemagic.yaml`), đóng gói `.ipa` không ký (dùng cho TrollStore/sideload, không
  dùng để nộp App Store).

`app.json` đã đặt placeholder `com.example.frontendrn` cho `ios.bundleIdentifier` và
`android.package` — đổi trước khi build thật (hoặc set `ANDROID_PACKAGE_NAME` cho Android).

**iOS tối thiểu 16.4** (`expo-build-properties` plugin trong `app.json`; Expo SDK 57 tự
validate và chặn nếu đặt thấp hơn 16.4) — `ExpoModulesJSI`
của Expo SDK 57 dùng Swift String Processing/Regex, tính năng này chỉ chạy được từ iOS 16
(Apple không có back-deploy cho phiên bản cũ hơn). Đã xác nhận bằng crash log thật trên
iOS 15.7 (`Library not loaded: libswift_StringProcessing.dylib`) — không phải lỗi
build/signing, không sửa được bằng CI, chỉ có thể nâng deployment target.

## Trạng thái

Đã port xong: scaffold + core hạ tầng, `shared/components`, feature `auth`
(pattern chuẩn), `notifications` (realtime + FCM wrapper), `payment` (logic, UI pending),
5 feature B `activity/blocks/reports/ratings/feedback` (logic, UI pending), navigation đầy
đủ (Root/Auth/Main) + theme (port từ Flutter `app_theme`). `tsc --noEmit` sạch xuyên suốt.

Chưa làm: UI cho `payment` + 5 feature B (chờ nguồn `frontendMVP` không có trên máy bóc);
E2E chưa chạy được (máy bóc thiếu Expo/RN runtime thật + backend infra) — cần verify ở máy
có môi trường RN + backend chạy thật. Chi tiết từng bước xem `PLAN.md`.
