'use client';

import { useState } from 'react';
import { authActions } from '../actions';

export function useResetPassword() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const result = await authActions.resetPassword(email, otp, newPassword);
      if (!result.ok) {
        setError((result.data as any)?.error ?? 'Không thể đặt lại mật khẩu.');
        return;
      }
      setSuccess(result.data?.message ?? 'Đặt lại mật khẩu thành công.');
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return { email, setEmail, otp, setOtp, newPassword, setNewPassword, loading, error, success, submit };
}
