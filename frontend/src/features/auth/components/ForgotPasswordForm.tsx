'use client';

import ForgotPasswordUI from './ui/ForgotPasswordUI';
import { useForgotPassword } from '../hooks/useForgotPassword';
import { useRouter } from 'next/navigation';

/**
 * Container component - kết nối logic hook với UI component
 * UI component không chứa logic, chỉ nhận props và render
 */
export default function ForgotPasswordForm() {
  const hook = useForgotPassword();
  const router = useRouter();

  const handleBackToLogin = () => {
    router.push('/auth/login');
  };

  return (
    <ForgotPasswordUI
      email={hook.email}
      setEmail={hook.setEmail}
      loading={hook.loading}
      error={hook.error}
      success={hook.success}
      onSubmit={hook.submit}
      onBackToLogin={handleBackToLogin}
    />
  );
}
