import { useState } from 'react';
import { authActions } from '../actions';

export interface UseForgotPasswordOptions {
  onSuccess?: (email: string) => void;
}

export function useForgotPassword(options: UseForgotPasswordOptions = {}) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const result = await authActions.forgotPassword(email);
      if (!result.ok) {
        setError((result.data as any)?.error ?? 'Không thể gửi email.');
        return;
      }
      setSuccess(result.data?.message ?? 'Đã gửi mã OTP đến email của bạn.');
      options.onSuccess?.(email);
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return { email, setEmail, loading, error, success, submit };
}
