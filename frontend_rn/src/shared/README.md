# Shared Library

Bộ linh kiện tái sử dụng dùng chung cho mọi feature — tuân thủ `../../PLAN.md` và
`../../../ARCHITECTURE.md`. Port từ `frontend/src/shared` (Next.js) + theme từ
`frontend_flutter`.

```
src/shared/
├── components/
│   ├── Button.tsx
│   ├── Toast.tsx
│   ├── ConfirmDialog.tsx
│   ├── Skeleton.tsx
│   ├── FormField.tsx
│   ├── OtpInput.tsx
│   └── BottomSheet.tsx
└── hooks/
```

## Rules

- **Dumb components**: chỉ nhận props và render, không gọi API, không quản lý state phức tạp.
- **KHÔNG import từ `features/`** — shared phải hoàn toàn độc lập với business logic.
- Chỉ import từ `core/` (theme tokens) hoặc `react`/`react-native`/expo modules — không phụ thuộc feature.

## Khác biệt so với bản Next.js

- Không có Tailwind CSS — mọi style dùng `StyleSheet.create` + token từ
  `core/theme/{colors,spacing,textStyles}.ts` (chính các token này port 1:1 từ
  `frontend_flutter/lib/core/theme`).
- `BottomSheet`/`ConfirmDialog` dùng RN `Modal` thay `createPortal`; `BottomSheet` dùng
  `Animated` + `PanResponder` thay CSS transform + touch events.
- `Skeleton` dùng `Animated` opacity loop thay class CSS `.skeleton`.
- `FormField`/`OtpInput` dùng `TextInput` thay `<input>`; `OtpInput` dùng `onKeyPress`
  (RN) thay `onKeyDown` để bắt Backspace.

## Usage examples

```tsx
import Button from '@/shared/components/Button';
import BottomSheet from '@/shared/components/BottomSheet';
import { Skeleton } from '@/shared/components/Skeleton';
```

## Pending — chưa port

Các component sau của bản Next.js chưa có nhu cầu ngay (không dùng bởi feature `auth`/
`notifications`/`payment` đang port) — port khi feature cần tới:

`UserAvatar`, `BackButton`, `Accordion`, `HoverExpandCard`, `ChatBubble`, `InPagePanel`,
`InfoDialog`, `PasswordStrength`, `CountdownTimer`, `ContextMenu`, `TypingIndicator`,
`ImageGallery/*`.
