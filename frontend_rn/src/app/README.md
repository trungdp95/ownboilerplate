# `src/app`

Navigation root — wires the features built in bước 3–6 into screens. No business logic here,
only routing glue (đúng nguyên tắc kiến trúc ở `PLAN.md`).

```
app/
  navigation/
    types.ts            # AuthStackParamList / MainTabParamList / RootRoute
    AuthNavigator.tsx    # Stack: Login → Register / ForgotPassword → ResetPassword
    MainNavigator.tsx    # Bottom tabs: Home (placeholder) / Notifications
    RootNavigator.tsx    # NavigationContainer + Auth vs Main switch theo trạng thái đăng nhập
```

`App.tsx` (ở root) mount theo thứ tự `SafeAreaProvider → I18nProvider → ThemeProvider →
AuthRefreshProvider → NotificationRuntime + RootNavigator`.

## Auth vs Main switch

`RootNavigator` đọc `getToken()` 1 lần lúc mount để quyết định `AuthNavigator` hay
`MainNavigator`; `onAuthCleared` (từ `core/utils/auth.ts`, bắn khi logout/session hết hạn)
chuyển về `AuthNavigator` không cần reload — đây chính là điểm nối navigation mà `auth`
(bước 3) và `payment`/`blocks`/... để lại "pending, nối ở bước 7".

`LoginForm`/`RegisterForm` nhận `onSuccess` → set `authed = true` trong `RootNavigator`
(không dùng `next/navigation` như bản Next.js nguồn, đúng khác biệt đã ghi ở bước 3).

## Theme

`core/theme/theme.ts` (mới, bước 7) là bản build 2 theme semantic (`light`/`dark`) từ
`colors.ts`/`textStyles.ts` đã port ở bước 1 — tương đương `AppTheme.lightTheme`/
`darkTheme` bên `frontend_flutter/lib/core/theme/app_theme.dart`. `core/providers/
ThemeProvider.tsx` (mới) theo hệ thống (`Appearance`) mặc định, cho override thủ công lưu
`expo-secure-store`; `RootNavigator` map `theme` sang `NavigationContainer`'s `Theme` (header/
tab bar theo đúng màu).

## Pending

- `MainNavigator` chỉ có `Home` (placeholder) + `Notifications` — chưa có feature "home" thật
  và feature B (activity/blocks/reports/ratings/feedback) chưa có UI (bước 6) nên chưa có tab/
  screen riêng. `onUnhandledRoute` trong `MainNavigator` là điểm nối khi các UI đó được build.
- `payment` chưa có UI (bước 5 pending) nên cũng chưa có screen — nối khi UI xong.
