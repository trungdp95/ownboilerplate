'use client';

import LoginFormUI from './ui/LoginFormUI';
import { useLogin } from '../hooks/useLogin';

/**
 * Container component - kết nối logic hook với UI component
 * UI component không chứa logic, chỉ nhận props và render
 */
export default function LoginForm() {
  const loginHook = useLogin();

  return (
    <LoginFormUI
      identifier={loginHook.identifier}
      setIdentifier={loginHook.setIdentifier}
      password={loginHook.password}
      setPassword={loginHook.setPassword}
      showPw={loginHook.showPw}
      setShowPw={loginHook.setShowPw}
      loading={loginHook.loading}
      error={loginHook.error}
      fieldError={loginHook.fieldError}
      onSubmit={loginHook.submit}
    />
  );
}
