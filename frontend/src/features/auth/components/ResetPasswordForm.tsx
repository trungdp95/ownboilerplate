'use client';

import ResetPasswordUI from './ui/ResetPasswordUI';
import { useResetPassword } from '../hooks/useResetPassword';
import { useRouter } from 'next/navigation';

/**
 * Container component - kết nối logic hook với UI component
 * UI component không chứa logic, chỉ nhận props và render
 */
export default function ResetPasswordForm() {
  const hook = useResetPassword();
  const router = useRouter();

  const handleBackToLogin = () => {
    router.push('/auth/login');
  };

  return (
    <ResetPasswordUI
      email={hook.email}
      setEmail={hook.setEmail}
      otp={hook.otp}
      setOtp={hook.setOtp}
      newPassword={hook.newPassword}
      setNewPassword={hook.setNewPassword}
      loading={hook.loading}
      error={hook.error}
      success={hook.success}
      onSubmit={hook.submit}
      onBackToLogin={handleBackToLogin}
    />
  );
}
