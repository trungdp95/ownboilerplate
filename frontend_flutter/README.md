# Flutter Frontend Boilerplate

Flutter boilerplate following the same rules as the web frontend in `ARCHITECTURE.md` — SRP + Feature-based + Reusable shared components.

## Structure

```
frontend_flutter/
├── lib/
│   ├── app/                    # Routing & root widget - chỉ import từ features/ + shared/
│   ├── features/               # CÁC BỘ TÍNH NĂNG ĐỘC LẬP
│   │   └── {feature}/          # Ví dụ: auth, payment, product
│   │       ├── controllers/    # Logic (state, API calls) - không render UI
│   │       ├── models/         # Data models
│   │       ├── repositories/   # Data access
│   │       ├── services/       # Business logic
│   │       └── views/          # UI - chỉ import từ core/ + shared/
│   ├── core/                   # HẠ TẦNG HỆ THỐNG (Ít khi chạm vào)
│   │   ├── config/             # Env, theme mode, app config
│   │   ├── api/                # Global API client (Dio)
│   │   ├── constants/          # AppSizes...
│   │   ├── providers/          # InheritedWidget / state management
│   │   ├── theme/              # AppColors, AppTextStyles, ShadThemeData
│   │   └── utils/              # Formatters, helpers
│   └── shared/                 # BỘ LINH KIỆN TÁI SỬ DỤNG (Dùng chung cho mọi feature)
│       ├── components/         # UI Atomic - widgets thuần (buttons, cards, tables...)
│       │   ├── buttons/
│       │   ├── cards/
│       │   ├── data_table/
│       │   ├── dialogs/
│       │   ├── images/
│       │   ├── indicators/
│       │   ├── inputs/
│       │   ├── layout/
│       │   ├── navigation/
│       │   ├── overlays/
│       │   └── tables/
│       └── utils/              # Format Currency, Date, Helpers...
├── pubspec.yaml
├── .env.example
├── .gitignore
└── analysis_options.yaml
```

## Rules

- **Feature-based**: Mỗi feature tự chứa trong `features/{feature}/`
- **app/** chỉ routing + root widget, không chứa logic - chỉ import từ features/
- **controllers/**: Logic layer - state + API calls, không render UI (tương đương `hooks/` bản web)
- **views/**: Chỉ render UI, nhận props/controller từ bên ngoài, không gọi API trực tiếp
- **SRP**: Each file/module has single responsibility
- **Reusable Components**: Mọi UI dùng chung đặt trong `shared/components/` — KHÔNG đặt UI dùng chung trong feature
- **Reusable Utils**: Mọi helper dùng chung đặt trong `shared/utils/`
- **Core**: Infrastructure (config, api, theme, providers) goes to `core/`

## Reusable Components

`shared/components/` chứa các widget atomic tách ra từ project TrueCart FnB — thuần UI, chỉ phụ thuộc vào `core/theme`, `core/config`, `core/constants`, `core/utils`. Tất cả widget nằm trong `shared/components/` KHÔNG được import từ `features/` hay `data/`.

Danh mục:

| Nhóm | Components |
|------|-----------|
| buttons | `AppButton`, `ActionButtonCard`, `QuantityAddButton`, `ShadButtonVariants` |
| cards | `AppCard`, `AppStatCard` |
| data_table | `AppDataTable`, `AppDataColumn`, `AppDateRangeFilter`, `AppDropdownFilter`, `AppFilterTabs`, `AppPaginationBar`, `AppTableToolbar` |
| dialogs | `AppAlertDialog`, `AppDialogHeader`, `ConfirmDialog`, `LoadingDialog`, `PinInputDialog`, `SelectOptionDialog`, `TextPromptDialog` |
| images | `AppImage`, `AppAvatar` |
| indicators | `AppBadge`, `AppProgress`, `EmptyState`, `LoadingIndicator` |
| inputs | `AppTextField`, `AppSearchField`, `AppMoneyField`, `QuantityStepper`, `ShadFloatingLabelInput` |
| layout | `AppAccordion`, `AppSheet`, `AppTabs`, `ContentHeader` |
| layouts | `AppScaffold` |
| navigation | `AppBottomNav`, `SecondarySidebar`, `SidebarDestination`, `FloorTabBar` |
| overlays | `AppTooltip`, `BannerOverlay`, `DraggableOverlay`, `InAppOverlay` |
| tables | `AddTableButton`, `InlineEditCard` |

## Quick Start

```bash
cd boilerplate/frontend_flutter
flutter pub get
cp .env.example .env
flutter run
```

## Localization

The starter ships English and Vietnamese ARB catalogs in `lib/l10n/`. The
language menu persists `system`, `vi`, or `en` locally. When the Flutter app
has an authenticated API client, provide its bearer-token callback to
`DioLocalePreferenceGateway`; it then reconciles explicit `vi`/`en` choices
with the existing `/api/i18n/user-language` endpoint. System mode remains
device-local because that endpoint stores only supported languages.

## Android release / Google Play

Android platform files and a publish workflow are included. Update
`android/app/build.gradle.kts` with your unique `applicationId` before the
first release. A signed AAB is built when a tag matching `android-v*` is
pushed, or when the workflow is run manually.

Required GitHub secrets: `ANDROID_KEYSTORE_BASE64`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`.
Set the `ANDROID_PACKAGE_NAME` repository variable and optional
`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` secret to upload to Google Play Internal
testing; without the service-account secret, the workflow retains the signed
AAB as an artifact for manual upload.

## Not extracted (domain-specific)

Các component gắn với domain FnB không được đưa vào boilerplate, giữ ở project gốc `lib/components/`:
- `payment_method_selector`, `menu_item_card`, `menu_item_grid_card`, `table_card`, `floor_item_card`
- `customer_picker`, `app_shell`, `sidebar`, `floor_item_catalog`, `floor_item_palette`
