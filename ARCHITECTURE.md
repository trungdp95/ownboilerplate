# Architecture Rules

## Backend (SRP + MVC + Feature based + Reusable)

### Directory Structure
```
src/
├── features/
│   └── {feature}/
│       ├── controllers/  # Handle HTTP requests
│       ├── models/       # Data models/schemas
│       ├── views/        # Response formatting
│       ├── services/     # Business logic
│       └── routes/       # Route definitions
├── core/
│   ├── config/       # App configuration
│   ├── middleware/   # Global middleware
│   ├── database/     # DB connections
│   └── utils/        # Core utilities
└── shared/
    ├── constants/    # Shared constants
    ├── helpers/      # Reusable helper functions
    └── types/        # Shared type definitions
```

### Rules
- **Feature-based**: Each feature is self-contained in `features/{feature}/`
- **MVC**: Controllers → Services → Models → Views flow
- **SRP**: Each file/module has single responsibility
- **Reusable**: Common code goes to `shared/`
- **Core**: Infrastructure code goes to `core/`

---

## Backend (FastAPI variant)

Phiên bản FastAPI (Python) nằm ở `boilerplate/backend/fastapi`, cùng cấu trúc feature-based
và cùng API contract. Xem `backend/fastapi/README.md` để biết mapping đầy đủ với bản Express.

### Directory Structure
```
backend/fastapi/src/
├── main.py                    # Entry point — create_app, lifespan, include routers
├── features/
│   └── {feature}/
│       ├── controllers/       # Endpoint functions (xử lý HTTP)
│       ├── models/            # Database operations (asyncpg / ORM)
│       ├── services/          # Business logic
│       ├── schemas/           # Pydantic request/response models
│       └── routes/            # APIRouter definitions (mount limiter + requireAuth)
├── core/
│   ├── config/                # App configuration (jwt.py, payment.py)
│   ├── middleware/            # auth_deps (dependencies), rate_limiters, error_handler
│   └── database/              # asyncpg pool + get_db dependency
└── shared/
    └── helpers/               # errors.py (AppError...), request.py
```

### Rules
- **Feature-based**: Each feature is self-contained in `features/{feature}/`
- **Controller = endpoint**: controllers/ chứa hàm endpoint; routes/ chỉ map URL + middleware
- **Auth qua dependency**: `require_auth` / `optional_auth` (FastAPI Depends) thay middleware
  Express; gán `request.state.user = payload`
- **DB qua dependency**: `db: asyncpg.Connection = Depends(get_db)` — connection lấy từ pool
- **Pydantic schemas**: mọi request body khai báo trong `schemas/` (thay `req.body` thô)
- **Lỗi chuẩn hoá**: `shared/helpers/errors.py` (AppError → status + `{"error": msg}`),
  xử lý tập trung trong `core/middleware/error_handler.py`
- **SRP**: Each file/module has single responsibility
- **Reusable**: Common code goes to `shared/`
- **Core**: Infrastructure code goes to `core/`

---

## Frontend (Next.js App Router + Feature based + Reusable)

### Directory Structure
```
src/
├── app/                    # Routing (App Router / Pages) - Chỉ import từ features/
│
├── features/               # CÁC BỘ TÍNH NĂNG ĐỘC LẬP
│   └── {feature}/          # Ví dụ: auth, payment, product, dashboard
│       ├── components/     # UI riêng của tính năng này
│       │   ├── ui/          # Dumb components (chỉ render UI, không logic)
│       │   │   ├── LoginFormUI.tsx
│       │   │   └── RegisterFormUI.tsx
│       │   ├── LoginForm.tsx        # Container components (kết nối hook + UI)
│       │   └── RegisterForm.tsx
│       ├── hooks/          # Logic state/data riêng (business logic, không render UI)
│       ├── actions.ts      # (hoặc server.ts) Business logic + API/DB call (Thay cho controller/service)
│       ├── schema.ts       # Type/Validation (Zod schema)
│       └── types.ts        # Type TypeScript
│
├── core/                   # HẠ TẦNG HỆ THỐNG (Ít khi chạm vào)
│   ├── config/             # Env variables, site config
│   ├── api/                # Global API client setup
│   ├── middleware/         # Check auth, rate limit
│   └── providers/          # React Context / State Management
│
└── shared/                 # BỘ LINH KIỆN TÁI SỬ DỤNG (Dùng chung cho mọi feature)
    ├── components/         # UI Atomic (Button, Input, Modal, Table - Shadcn UI)
    ├── hooks/              # useDebounce, useLocalStorage...
    └── utils/              # Format Currency, Date, Helpers...
```

### Rules
- **Feature-based**: Each feature is self-contained in `features/{feature}/`
- **app/** chỉ routing, không chứa logic - chỉ import từ features/
- **actions.ts**: Gom business logic + API/DB call (Server Actions pattern)
- **schema.ts**: Validation schemas (Zod) tách biệt
- **SRP**: Each file/module has single responsibility
- **Reusable Components**: Common UI components go to `shared/components/`
- **Reusable Hooks**: Common hooks go to `shared/hooks/`
- **Core**: Infrastructure (config, api, middleware, providers) goes to `core/`

### Component Architecture Pattern (UI/Container/Hook)

Tách biệt rõ ràng giữa **Logic** và **UI** để dễ thay đổi giao diện:

#### 3 Layers:
1. **Hooks (`hooks/`)** - Logic Layer
   - Chứa business logic (state, API calls, validation)
   - Không render UI
   - Trả về props cho UI component

2. **UI Components (`components/ui/`)** - Presentation Layer
   - Chỉ nhận props và render
   - Không chứa logic (không gọi API, không quản lý state)
   - Pure functions - cùng props → cùng output
   - Dễ thay thế giao diện

3. **Container Components (`components/`)** - Integration Layer
   - Kết nối hook với UI component
   - Truyền props từ hook xuống UI
   - Xử lý navigation, routing
   - Không chứa UI code

#### Ví dụ:
```tsx
// hooks/useLogin.ts - Logic
export function useLogin() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  // ... business logic
  return { email, setEmail, loading, submit };
}

// components/ui/LoginFormUI.tsx - UI (dumb)
interface Props { email: string; setEmail: (v: string) => void; loading: boolean; onSubmit: () => void; }
export default function LoginFormUI(props: Props) {
  return <form onSubmit={props.onSubmit}>{/* UI only */}</form>;
}

// components/LoginForm.tsx - Container
export default function LoginForm() {
  const hook = useLogin();
  return <LoginFormUI {...hook} />;
}
```

#### Lợi ích:
- Thay đổi giao diện chỉ cần sửa file `components/ui/`
- Logic giữ nguyên vì hook không đổi
- Dễ test: Hook test riêng, UI test riêng
- Dùng lại: Hook có thể dùng với UI khác

---

## Frontend (Flutter variant)

Bản Flutter (Dart) của `frontend/` — cùng quy tắc feature-based + shared components. Xem `frontend_flutter/README.md`.

### Directory Structure
```
frontend_flutter/lib/
├── main.dart                # Entry point
├── app/                     # Root widget + routing - chỉ import từ features/ + shared/
├── features/                # CÁC BỘ TÍNH NĂNG ĐỘC LẬP
│   └── {feature}/
│       ├── controllers/     # Logic (state + API calls) - không render UI (tương đương hooks/)
│       ├── models/          # Data models
│       ├── repositories/    # Data access
│       ├── services/        # Business logic
│       └── views/           # UI - chỉ import từ core/ + shared/
├── core/                    # HẠ TẦNG HỆ THỐNG (Ít khi chạm vào)
│   ├── config/              # Env, theme mode, app config
│   ├── api/                 # Global API client (Dio)
│   ├── constants/           # AppSizes...
│   ├── providers/           # InheritedWidget / state management
│   ├── theme/               # AppColors, AppTextStyles, AppTheme
│   └── utils/               # Formatters, helpers
└── shared/                  # BỘ LINH KIỆN TÁI SỬ DỤNG (Dùng chung cho mọi feature)
    ├── components/          # UI Atomic (buttons, cards, tables, dialogs, inputs...)
    └── utils/               # Format Currency, Date, Helpers...
```

### Rules
- **Feature-based**: Mỗi feature tự chứa trong `features/{feature}/`
- **app/** chỉ root widget + routing, không chứa logic
- **controllers/**: Logic layer — state + API calls, không render UI
- **views/**: Chỉ render UI, nhận props/controller, không gọi API trực tiếp
- **Reusable Components**: UI dùng chung đặt trong `shared/components/` — KHÔNG import từ `features/` hay `data/`
- **Core**: Infrastructure (config, api, theme, providers) goes to `core/`

---

## Frontend (React Native variant)

Bản React Native (Expo) của `frontend/` — cùng quy tắc feature-based + 3-layer pattern
(hooks/ui/container), cùng HTTP contract với 2 backend. Xem `frontend_rn/README.md` cho
mapping đầy đủ và `frontend_rn/PLAN.md` cho lịch sử port từng bước.

### Directory Structure
```
frontend_rn/src/
├── app/
│   ├── navigation/          # RootNavigator, AuthNavigator, MainNavigator (thay Next.js routing)
│   └── App.tsx
├── features/                # CÁC BỘ TÍNH NĂNG ĐỘC LẬP
│   └── {feature}/
│       ├── components/
│       │   ├── ui/          # Dumb components (chỉ render UI, không logic)
│       │   └── *.tsx        # Container components (kết nối hook + UI)
│       ├── hooks/           # Logic state/data (business logic, không render UI)
│       ├── actions.ts       # Tầng gọi API duy nhất của feature
│       ├── config.ts        # Enum/const là hợp đồng chung 2 backend (khi cần)
│       └── types.ts
├── core/                    # HẠ TẦNG HỆ THỐNG
│   ├── api/                 # client.ts, fetchInterceptor.ts, authTransport.ts, socket.ts
│   ├── config/               # env.ts, firebase.ts (FCM wrapper, no-op khi thiếu native config)
│   ├── i18n/                # I18nProvider + locales (copy nguyên từ Next.js)
│   ├── providers/            # AuthRefreshProvider, ThemeProvider
│   ├── storage/              # secureStorage.ts (expo-secure-store, thay localStorage)
│   ├── theme/                # colors/spacing/textStyles/theme.ts (port từ Flutter app_theme)
│   └── utils/                # auth.ts (session/token async, onAuthCleared)
└── shared/
    ├── components/            # Button, Toast, ConfirmDialog, Skeleton, FormField, OtpInput, BottomSheet
    └── hooks/
```

### Rules
- **Feature-based + 3-layer pattern**: giống hệt bản Next.js (hooks/ → components/ui/ →
  components/), chỉ đổi transport/platform cho phù hợp RN
- **Không có URL router**: hook nhận `onSuccess` callback thay `next/navigation`; feature
  `config.ts` dùng `route: {name, params}` thay `href`; điều hướng thật nối ở
  `app/navigation/`
- **Token/session luôn async**: `core/storage/secureStorage.ts` (expo-secure-store) thay
  `localStorage`; mọi nơi dùng `getToken()`/`apiFetch()` async, không có `authHeaders()`
  đồng bộ
- **Không dùng Tailwind/NativeWind**: style bằng `StyleSheet` + token `core/theme/`
- **FCM optional**: `core/config/firebase.ts` wrap `@react-native-firebase/messaging` qua
  `require()` + try/catch, no-op khi thiếu native config (khớp quy ước fastapi)
- **Core**: Infrastructure (api, config, theme, providers, storage) goes to `core/`
- **Reusable**: Common UI đặt trong `shared/components/`, không phụ thuộc feature nào

---

## General Rules
- Always follow the directory structure
- Keep features independent and loosely coupled
- Shared code must be truly reusable across features
- Core code is for infrastructure only
- No circular dependencies
- Use clear, descriptive names
