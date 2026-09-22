import { useState } from 'react';
import { authActions } from '../actions';
import type { RegisterInput } from '../schema';

export interface UseRegisterOptions {
  onSuccess?: () => void;
}

export function useRegister(options: UseRegisterOptions = {}) {
  const [formData, setFormData] = useState<RegisterInput>({
    full_name: '',
    email: '',
    password: '',
    role: 'BUYER',
    username: '',
    phone: '',
    province_code: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const result = await authActions.register(formData);
      if (!result.ok) {
        setError((result.data as any)?.error ?? 'Đăng ký thất bại.');
        return;
      }
      setSuccess((result.data as any)?.message ?? 'Đăng ký thành công.');
      options.onSuccess?.();
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return { formData, setFormData, loading, error, success, submit };
}
