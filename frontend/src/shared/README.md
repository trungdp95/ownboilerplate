# Shared Library

Bộ linh kiện tái sử dụng dùng chung cho mọi feature — tuân thủ `boilerplate/ARCHITECTURE.md`.

```
src/shared/
├── components/          # UI Atomic (dumb, dependency-free, reusable)
│   ├── BackButton.tsx
│   ├── BottomSheet.tsx
│   ├── ConfirmDialog.tsx
│   ├── ContextMenu.tsx
│   ├── HoverExpandCard.tsx
│   ├── ImageGallery/
│   │   ├── ImageGalleryModal.tsx
│   │   └── index.ts
│   ├── InPagePanel.tsx
│   ├── InfoDialog.tsx
│   ├── Skeleton.tsx
│   └── UserAvatar.tsx
└── hooks/               # Reusable hooks
    └── useImageNavigation.ts
```

## Rules
- **Dumb components**: chỉ nhận props và render, không gọi API, không quản lý state phức tạp.
- **KHÔNG import từ `features/`** — shared phải hoàn toàn độc lập với business logic.
- Chỉ import từ `core/` hoặc thư viện bên ngoài (`next`, `react`, `react-dom`...).

## Dependencies
- Các component dùng **Tailwind CSS** — dự án cần cấu hình Tailwind (xem `tailwind.config` + `globals.css` của app nguồn).
- Cần định nghĩa các utility class tuỳ chỉnh sau trong `globals.css`:
  - `.skeleton` (dùng bởi `Skeleton.tsx`)
  - `.pb-safe` (dùng bởi `BottomSheet.tsx`)
  - `.animate-slide-in-right` (dùng bởi `InPagePanel.tsx`)

## Usage examples

```tsx
import BottomSheet from '@/shared/components/BottomSheet';
import UserAvatar from '@/shared/components/UserAvatar';
import { ImageGalleryModal, useImageNavigation } from '@/shared/components/ImageGallery';
```

## Extracted from QuetNha (frontendMVP)

Các component đã được bóc từ `frontendMVP/components/shared` + `frontendMVP/components/ui`
sang đây, đảm bảo không còn phụ thuộc vào feature/domain cụ thể (đã sửa import path).

## Pending — chờ bóc ở các phase sau (cần tổng quát hoá / tách domain)

Các component này hiện vẫn dính logic/dữ liệu app cụ thể, cần refactor trước khi đưa vào shared:

| Component | Lý do chưa bóc | Gợi ý tổng quát hoá |
|---|---|---|
| `Header` | Dính `useSearch` (features/search), logo "QuẹtNhà" | Tách `SearchBar` (generic) vào shared |
| `Navigator` | Nav items/routes hard-code + `useIsGameHost` | Nhận `items` + `routes` qua props |
| `SwipeCard` / `CardStack` | Dính `Property`, `formatPrice`, `buildPropertyUrl`, framer-motion | Nhận generic `TItem` + `renderContent` |
| `LeadCaptureDialog` | Dính `guestSession`, submit lead | Nhận `onSubmit` qua props |
| `LocationCascade` | Dính API `/api/locations/*`, nhãn VN | Tách `SearchableSelect` (generic) |
| `SearchFilterPanel` / `SmartSearchMenu` | Dính `SearchFilters` (features/search) | — |
