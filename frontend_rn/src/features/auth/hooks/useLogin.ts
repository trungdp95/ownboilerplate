import { useState } from 'react';
import { authActions } from '../actions';
import { persistAuth, startProactiveRefresh } from '../../../core/utils/auth';
import type { AuthUser } from '../types';

export interface UseLoginOptions {
  /** Navigation is the caller's responsibility (no router in this layer, unlike the Next.js source). */
  onSuccess?: (user: AuthUser) => void;
}

export function useLogin(options: UseLoginOptions = {}) {
  const [identifier, setIdentifier] = useState('');
  const [password,   setPassword]   = useState('');
  const [showPw,     setShowPw]     = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ identifier?: string; password?: string }>({});

  async function submit() {
    setError(null);
    setFieldError({});

    const id = identifier.trim().replace(/\s/g, '');
    if (!id)       { setFieldError({ identifier: 'Vui lòng nhập email hoặc số điện thoại.' }); return; }
    if (!password) { setError('Vui lòng nhập mật khẩu.'); return; }

    setLoading(true);
    try {
      const result = await authActions.login({ identifier: id, password });
      if (!result.ok || !result.data?.token) {
        setError((result.data as any)?.error ?? 'Đăng nhập thất bại.');
        return;
      }
      await persistAuth(result.data.user, result.data.token, result.data.refresh_token);
      startProactiveRefresh();
      options.onSuccess?.(result.data.user);
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return { identifier, setIdentifier, password, setPassword, showPw, setShowPw, loading, error, fieldError, submit };
}
