'use client';

import RegisterFormUI from './ui/RegisterFormUI';
import { useRegister } from '../hooks/useRegister';

/**
 * Container component - kết nối logic hook với UI component
 * UI component không chứa logic, chỉ nhận props và render
 */
export default function RegisterForm() {
  const registerHook = useRegister();

  return (
    <RegisterFormUI
      formData={registerHook.formData}
      setFormData={registerHook.setFormData}
      loading={registerHook.loading}
      error={registerHook.error}
      success={registerHook.success}
      onSubmit={registerHook.submit}
    />
  );
}
