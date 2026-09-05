# Auth Components Structure

## Architecture Pattern

Components được chia làm 3 layer để tách biệt logic và giao diện:

```
features/auth/
├── hooks/              # Business logic (state, API calls, validation)
│   ├── useLogin.ts
│   ├── useRegister.ts
│   ├── useForgotPassword.ts
│   └── useResetPassword.ts
├── components/
│   ├── ui/             # Dumb components (chỉ render UI, không logic)
│   │   ├── LoginFormUI.tsx
│   │   ├── RegisterFormUI.tsx
│   │   ├── ForgotPasswordUI.tsx
│   │   └── ResetPasswordUI.tsx
│   ├── LoginForm.tsx           # Container components (kết nối hook + UI)
│   ├── RegisterForm.tsx
│   ├── ForgotPasswordForm.tsx
│   ├── ResetPasswordForm.tsx
│   └── AuthRefreshProvider.tsx
├── actions.ts          # Server actions / API calls
├── schema.ts           # Zod validation
└── types.ts            # TypeScript types
```

## Cách hoạt động

### 1. Hooks (Logic Layer)
- Chứa toàn bộ business logic
- Quản lý state (form data, loading, error, success)
- Gọi API actions
- Validate input
- **Không render UI**

### 2. UI Components (Presentation Layer)
- Chỉ nhận props và render
- Không chứa logic (không gọi API, không quản lý state)
- Pure functions - cùng props → cùng output
- **Dễ thay thế giao diện**

### 3. Container Components (Integration Layer)
- Kết nối hook với UI component
- Truyền props từ hook xuống UI
- Xử lý navigation, routing
- **Không chứa UI code**

## Ví dụ

### UI Component (Dumb)
```tsx
// components/ui/LoginFormUI.tsx
interface LoginFormUIProps {
  identifier: string;
  setIdentifier: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  loading: boolean;
  error: string | null;
  onSubmit: () => void;
}

export default function LoginFormUI(props: LoginFormUIProps) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); props.onSubmit(); }}>
      <input value={props.identifier} onChange={(e) => props.setIdentifier(e.target.value)} />
      <input value={props.password} onChange={(e) => props.setPassword(e.target.value)} />
      {props.error && <div>{props.error}</div>}
      <button disabled={props.loading}>Login</button>
    </form>
  );
}
```

### Hook (Logic)
```tsx
// hooks/useLogin.ts
export function useLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    try {
      await authActions.login({ identifier, password });
    } catch {
      setError('Login failed');
    } finally {
      setLoading(false);
    }
  }

  return { identifier, setIdentifier, password, setPassword, loading, error, submit };
}
```

### Container Component
```tsx
// components/LoginForm.tsx
export default function LoginForm() {
  const hook = useLogin();
  return <LoginFormUI {...hook} />;
}
```

## Thay đổi giao diện

Để thay đổi giao diện, chỉ cần sửa file trong `components/ui/`:

```tsx
// Ví dụ: Thay đổi style của LoginFormUI
export default function LoginFormUI(props: LoginFormUIProps) {
  return (
    <div className="my-custom-style">
      {/* UI code mới */}
    </div>
  );
}
```

Logic vẫn giữ nguyên vì hook không thay đổi.

## Tạo component mới

1. **Tạo UI component** trong `components/ui/`:
```tsx
// components/ui/MyFormUI.tsx
interface MyFormUIProps {
  // props nhận từ hook
  value: string;
  setValue: (v: string) => void;
  loading: boolean;
  onSubmit: () => void;
}

export default function MyFormUI(props: MyFormUIProps) {
  return <div>{/* UI code */}</div>;
}
```

2. **Tạo hook** trong `hooks/`:
```tsx
// hooks/useMyForm.ts
export function useMyForm() {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    // logic
  }

  return { value, setValue, loading, submit };
}
```

3. **Tạo container component** trong `components/`:
```tsx
// components/MyForm.tsx
export default function MyForm() {
  const hook = useMyForm();
  return <MyFormUI {...hook} />;
}
```

## Lợi ích

- **Tách biệt rõ ràng**: Logic và UI độc lập
- **Dễ test**: Hook test riêng, UI test riêng
- **Dùng lại**: Hook có thể dùng với UI khác
- **Dễ thay đổi**: Thay UI không ảnh hưởng logic
- **Dễ maintain**: Mỗi file có trách nhiệm duy nhất
